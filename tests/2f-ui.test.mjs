import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../ai-expo/public/floors/2f/companies.json' with { type: 'json' };
import allocation from '../ai-expo/public/floors/2f/divisions.json' with { type: 'json' };
import editorial from '../ai-expo/public/floors/2f/division-content.json' with { type: 'json' };

// A small DOM fixture tests the production event/review modules without pretending
// to be a browser. CSS layout, WebGL and native keyboard/touch still require QA.
class Node {
  constructor(tag, document) { this.tagName = tag; this.document = document; this.children = []; this.listeners = {}; this.dataset = {}; this.attributes = {}; this._text = ''; }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this._text = ''; this.children = nodes; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  addEventListener(name, action) { this.listeners[name] = action; }
  focus() { this.document.activeElement = this; }
  matches(selector) { return selector === this.tagName || (selector === 'button:not(:disabled)' && this.tagName === 'button' && !this.disabled); }
  querySelector(selector) { return descendants(this).find(node => node.matches(selector)); }
  click() { if (!this.disabled) this.listeners.click?.(); }
}
function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }
function fixture(t, search) {
  const saved = new Map(['document', 'location', 'window', 'matchMedia', 'fetch', 'addEventListener'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => { for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
  const document = { elements: {}, createElement(tag) { return new Node(tag, this); }, querySelector(selector) { return this.elements[selector]; } };
  for (const id of ['event', 'company', 'division', 'disclosure', 'return', 'return-status', 'review', 'manuscript', 'type']) document.elements['#' + id] = new Node(id === 'type' || id === 'company' || id === 'division' ? 'select' : 'section', document);
  document.elements['#company'].value = data.companies[0].id;
  document.elements['#type'].value = '';
  const requests = [];
  let closed = 0;
  Object.assign(globalThis, {
    document, location: { search, reload() {} }, window: { close() { closed++; } },
    matchMedia: () => ({ matches: true }), addEventListener() {},
    fetch: async url => { requests.push(url); return { ok: true, json: async () => url === './divisions.json' ? allocation : url === './division-content.json' ? editorial : data }; },
  });
  return { document, requests, get closed() { return closed; } };
}
const findButton = (root, label) => {
  const result = descendants(root).find(node => node.tagName === 'button' && node.textContent.startsWith(label));
  assert.ok(result, label);
  return result;
};

test('rocket production UI completes, retries and returns without transmitting input', async t => {
  const ui = fixture(t, '?company=hanwha-aerospace&type=jobseeker');
  await import('../ai-expo/public/floors/2f/event.js?rocket-test');
  const root = ui.document.elements['#event'];
  findButton(root, '시작하기').click();
  findButton(root, '가상 발사').click();
  assert.match(root.textContent, /세 점검 카드를 모두 확인/);
  for (const label of ['가상 장면 확인', '화면 경로 확인', '회수 화면 확인']) findButton(root, label).click();
  findButton(root, '가상 발사').click();
  await new Promise(resolve => setImmediate(resolve));
  findButton(root, '회수 확인').click();
  assert.match(root.textContent, /체험 완료/);
  assert.match(root.textContent, /직무 관점/);
  findButton(root, '다시 하기').click();
  assert.ok(findButton(root, '시작하기'));
  ui.document.elements['#return'].click();
  assert.equal(ui.closed, 1);
  assert.deepEqual(ui.requests, ['./companies.json']);
});

test('map production UI gives feedback, completes and can leave mid-game', async t => {
  const ui = fixture(t, '?company=hanwha-systems');
  await import('../ai-expo/public/floors/2f/event.js?map-test');
  const root = ui.document.elements['#event'];
  findButton(root, '시작하기').click();
  findButton(root, '구름').click();
  assert.match(root.textContent, /SAR의 관측 조건과는 다릅니다/);
  findButton(root, '숲').click();
  assert.match(root.textContent, /목표가 아닙니다/);
  findButton(root, '항구').click();
  assert.equal(findButton(root, '항구').disabled, true);
  findButton(root, '하천').click();
  assert.match(root.textContent, /항구와 하천을 모두 찾았습니다/);
  assert.match(root.textContent, /결과 해설/);
  findButton(root, '다시 하기').click();
  findButton(root, '시작하기').click();
  ui.document.elements['#return'].click();
  assert.equal(ui.closed, 1);
  assert.deepEqual(ui.requests, ['./companies.json']);
});

test('review UI switches both companies across all four distinct manuscripts and official actions', async t => {
  const ui = fixture(t, '?company=hanwha-systems');
  await import('../ai-expo/public/floors/2f/review.js?review-test');
  const root = ui.document.elements['#manuscript'];
  const companySelect = ui.document.elements['#company'];
  const typeSelect = ui.document.elements['#type'];
  for (const company of data.companies) {
    companySelect.value = company.id;
    companySelect.listeners.change();
    for (const [type, profile] of Object.entries(company.profiles)) {
      typeSelect.value = type;
      typeSelect.listeners.change();
      assert.ok(root.textContent.includes(profile.summary));
      profile.cards.forEach(card => assert.ok(root.textContent.includes(card.text)));
      profile.faqs.forEach(faq => assert.ok(root.textContent.includes(faq.answer)));
      const action = descendants(root).find(node => node.tagName === 'a' && node.textContent === profile.cta.label);
      assert.ok(action);
      assert.equal(action.href, company.sources.find(source => source.id === profile.cta.source).url);
      const event = descendants(root).find(node => node.className === 'event-link');
      assert.ok(event.href.includes('company=' + company.id));
      assert.ok(event.href.includes('type=' + type));
      for (const [otherType, otherProfile] of Object.entries(company.profiles)) {
        if (otherType !== type) assert.ok(!root.textContent.includes(otherProfile.summary));
      }
    }
  }
  const divisionSelect = ui.document.elements['#division'];
  for (const division of allocation.divisions) {
    companySelect.value = division.companyId;
    companySelect.listeners.change();
    divisionSelect.value = division.id;
    divisionSelect.listeners.change();
    assert.ok(root.textContent.includes(division.topic));
    assert.ok(root.textContent.includes(division.event.title));
    const event = descendants(root).find(node => node.className === 'event-link');
    assert.ok(event.href.includes('division=' + division.id));
  }
  assert.deepEqual(ui.requests, ['./companies.json', './divisions.json', './division-content.json']);
});

test('unknown event company has a readable retry instead of the wrong company game', async t => {
  const ui = fixture(t, '?company=unknown');
  await import('../ai-expo/public/floors/2f/event.js?invalid-test');
  assert.match(ui.document.elements['#event'].textContent, /체험을 열지 못했습니다/);
  assert.ok(findButton(ui.document.elements['#event'], '다시 불러오기'));
});

test('each division opens its own production event and completes with its own explanation', async t => {
  for (const division of allocation.divisions) {
    await t.test(division.id, async t => {
      const ui = fixture(t, '?company=' + division.companyId + '&division=' + division.id);
      await import('../ai-expo/public/floors/2f/event.js?division=' + division.id);
      const root = ui.document.elements['#event'];
      assert.ok(root.textContent.includes(division.event.title));
      findButton(root, '시작하기').click();
      if (division.event.mode === 'sequence') {
        for (const stage of division.event.stages) {
          findButton(root, stage.choices[(stage.answer + 1) % stage.choices.length]).click();
          assert.match(root.textContent, /다른 카드를/);
          findButton(root, stage.choices[stage.answer]).click();
        }
      } else if (division.event.mode === 'rocket') {
        for (const label of ['가상 장면 확인', '화면 경로 확인', '회수 화면 확인']) findButton(root, label).click();
        findButton(root, '가상 발사').click();
        await new Promise(resolve => setImmediate(resolve));
        findButton(root, '회수 확인').click();
      } else {
        findButton(root, '구름').click();
        assert.match(root.textContent, /SAR/);
        findButton(root, '항구').click();
        findButton(root, '하천').click();
      }
      assert.match(root.textContent, /체험 완료/);
      assert.ok(root.textContent.includes(division.event.connection));
      findButton(root, '다시 하기').click();
      assert.ok(findButton(root, '시작하기'));
      ui.document.elements['#return'].click();
      assert.equal(ui.closed, 1);
      assert.ok(ui.document.elements['#review'].href.includes('division=' + division.id));
    });
  }
});
