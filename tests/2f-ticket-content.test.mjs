import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import data from '../ai-expo/public/floors/2f/companies.json' with { type: 'json' };
import editorial from '../ai-expo/public/floors/2f/division-content.json' with { type: 'json' };
import { placeDivisionBooths } from '../ai-expo/src/floors/2f/divisions.js';
import { getVisitorType, receptionTicketTypes, setVisitorType, resolveVisitorSlides, visitorTypes } from '../ai-expo/src/visitor-ticket.js';
import { ticketActivity } from '../ai-expo/src/floors/1f/activities.js';

class Element {
  constructor(tag) { this.tagName = tag; this.children = []; this.listeners = {}; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute() {}
  addEventListener(name, callback) { this.listeners[name] = callback; }
  focus() {}
}
function find(root, predicate) {
  if (predicate(root)) return root;
  for (const child of root.children) { const match = find(child, predicate); if (match) return match; }
}

test('first admission issues a jobseeker ticket without a type selector and keeps exactly three reading depths', t => {
  const savedDocument = globalThis.document;
  t.after(() => { globalThis.document = savedDocument; });
  globalThis.document = { createElement: tag => new Element(tag) };
  let type = null;
  let profile = {};
  let admissions = 0;
  const render = () => ticketActivity.render({
    admission: true,
    visitorTicket: { types: receptionTicketTypes, getType: () => type, getProfile: () => profile, setProfile: value => { profile = value; }, issue: id => { type = id; } },
    closeBooth() { admissions++; },
  });
  const form = find(render(), node => node.tagName === 'form');
  assert.equal(find(form, node => node.name === 'visitor-type'), undefined);
  const depth = find(form, node => node.name === 'profile-reading-level');
  assert.deepEqual(depth.children.map(node => node.value), ['intro', 'detail', 'career']);
  assert.equal(depth.value, 'career');
  assert.equal(find(form, node => node.type === 'submit').disabled, true);
  const event = { preventDefault() {} };
  form.listeners.submit(event);
  assert.equal(admissions, 0);
  const interest = find(form, node => node.name === 'profile-roles' && node.value === 'research');
  interest.checked = true; interest.listeners.change();
  assert.equal(find(form, node => node.type === 'submit').disabled, true);
  find(form, node => node.name === 'profile-major-search').listeners.click();
  find(form, node => node.tagName === 'button' && node.textContent === '컴퓨터·데이터').listeners.click();
  const company = find(form, node => node.name === 'profile-companies' && node.value === 'hanwha-systems'); company.checked = true; company.listeners.change();
  assert.equal(find(form, node => node.type === 'submit').disabled, false);
  form.listeners.submit(event);
  assert.equal(type, 'jobseeker');
  assert.equal(admissions, 1);
  const refreshed = find(render(), node => node.tagName === 'form');
  assert.equal(find(refreshed, node => node.type === 'submit').disabled, false);
  refreshed.listeners.submit(event);
  assert.equal(admissions, 2);
});

test('1F ticket issuance and changes drive all nine cached 2F booth decks and survive session reloads', async t => {
  const savedDocument = globalThis.document;
  const savedStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  t.after(() => {
    globalThis.document = savedDocument;
    if (savedStorage) Object.defineProperty(globalThis, 'sessionStorage', savedStorage);
    else delete globalThis.sessionStorage;
  });
  const values = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true,
    value: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } });
  globalThis.document = { createElement: tag => new Element(tag) };
  const booths = placeDivisionBooths();
  const snapshots = new Map();
  for (const type of ['jobseeker']) {
    const activity = ticketActivity.render({ visitorTicket: { types: visitorTypes, getType: getVisitorType, issue: setVisitorType },
      returnToSlides() {}, closeBooth() {} });
    const form = find(activity, node => node.tagName === 'form');
    const interest = find(form, node => node.name === 'profile-roles' && node.value === 'research');
    interest.checked = true; interest.listeners.change();
    find(form, node => node.name === 'profile-major-search').listeners.click();
    find(form, node => node.tagName === 'button' && node.textContent === '컴퓨터·데이터').listeners.click();
    const selectedCompany = find(form, node => node.name === 'profile-companies' && node.value === 'hanwha-systems'); selectedCompany.checked = true; selectedCompany.listeners.change();
    form.listeners.submit({ preventDefault() {} });
    assert.equal(getVisitorType(), type);
    const reloaded = await import('../ai-expo/src/visitor-ticket.js?2f-reload=' + type);
    assert.equal(reloaded.getVisitorType(), type, 'same session after reloading');
    assert.deepEqual([...values.keys()].sort(), ['hanwha-universe:visitor-profile', 'hanwha-universe:visitor-type'], 'uses shared ticket and profile keys');
    for (const booth of booths) {
      const company = data.companies.find(company => company.id === booth.companyId);
      const profileId = type === 'new-hire' ? 'newcomer' : type;
      const profile = company.profiles[profileId];
      const deck = resolveVisitorSlides(booth, getVisitorType());
      assert.equal(deck[0].chapter, '나의 관심 가이드');
      const slides = deck.slice(1);
      assert.equal(slides.length, 9);
      const manuscript = editorial.divisions[booth.id];
      assert.ok(slides[0].title.includes(booth.division.name));
      assert.ok(slides[0].summary.includes(manuscript.subject));
      assert.ok(slides[0].points.some(point => point.title.includes(booth.division.name)));
      assert.equal(slides[1].chapter, '카드뉴스');
      assert.equal(slides[2].chapter, 'FAQ');
      assert.equal(slides[1].points.length, 3);
      assert.equal(slides[2].points.length, 3);
      assert.ok(slides.every(slide => ['cardnews', 'faq'].includes(slide.layout)));
      assert.ok(slides[1].points.every(point => point.text.length >= 40));
      assert.equal(slides[2].points[0].text, manuscript.faq[1]);
      assert.ok(slides[1].points.concat(slides[2].points).every(point => point.source.url.startsWith('https://')));
      assert.ok(!slides.some(slide => slide.chapter === '방문목적' || slide.chapter === '방문 목적'));
      const image = slides[1].image;
      assert.ok(image.alt && image.caption);
      assert.match(readFileSync(new URL('../ai-expo/public' + image.src, import.meta.url), 'utf8'), /<svg[^>]+viewBox="0 0 1200 480"/);
      assert.equal(slides[3].source.url, type === 'jobseeker'
        ? company.sources.find(source => source.id === profile.cta.source).url : manuscript.sources[0].url);
      assert.equal(slides[4].title, booth.name, 'common division introduction remains available');
      const event = new URL(slides.at(-1).source.url, 'http://local');
      assert.equal(event.searchParams.get('division'), booth.id);
      assert.equal(event.searchParams.get('type'), profileId);
      assert.ok(slides.slice(0, 4).every(slide => slide.source.url.startsWith('https://')));
      const previous = snapshots.get(booth.id);
      if (previous) assert.notEqual(slides[0].summary, previous);
      snapshots.set(booth.id, slides[0].summary);
    }
    const fourth = (await import('../ai-expo/src/floors/4f/index.js')).default;
    const insurance = fourth.booths.find(booth => booth.id === 'hanwha-general-insurance');
    assert.ok(resolveVisitorSlides(insurance, getVisitorType())[0].title);
    assert.equal(getVisitorType(), type, 'visiting another floor preserves selection');
    assert.equal(resolveVisitorSlides(booths[0], getVisitorType())[1].summary, snapshots.get(booths[0].id));
  }
});

test('2F direct entry and invalid ticket IDs keep common descriptions with the 1F reception hint', () => {
  for (const booth of placeDivisionBooths()) {
    assert.deepEqual(Object.keys(booth.slidesByVisitorType), Object.keys(visitorTypes));
    for (const type of [null, undefined, 'invalid', 'newcomer']) {
      const slides = resolveVisitorSlides(booth, type);
      assert.equal(slides.length, 5);
      assert.equal(slides[0].title, booth.name);
      assert.match(slides[0].note, /1F 매표소/);
    }
    assert.equal(new Set(Object.values(booth.slidesByVisitorType).map(slides => slides[0].title)).size, 4);
  }
});
