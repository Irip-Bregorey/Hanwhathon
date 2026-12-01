import test from 'node:test';
import assert from 'node:assert/strict';
import { majorCatalog, searchMajors, normalizeMajors, majorLabel, sectorCompanies } from '../ai-expo/src/visitor-profile-data.js';
import { normalizeProfile, profileOptions, sectorState, selectSector, selectCompany, getVisitorProfile, setVisitorProfile, hasVisitorSelections } from '../ai-expo/src/visitor-profile.js';
import { createProfileForm } from '../ai-expo/src/visitor-profile-form.js';
import { ticketActivity } from '../ai-expo/src/floors/1f/activities.js';
import { placeDivisionBooths } from '../ai-expo/src/floors/2f/divisions.js';
import { booths as thirdFloor } from '../ai-expo/src/floors/3f/booths.js';
import fourthFloor from '../ai-expo/src/floors/4f/index.js';
import fifthFloor from '../ai-expo/src/floors/5f/index.js';

class Element {
  constructor(tagName) { this.tagName = tagName; this.children = []; this.listeners = {}; this.attributes = {}; this.style = {}; this.isConnected = true; }
  append(...nodes) { this.children.push(...nodes); for (const node of nodes) node.parentElement = this; }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  removeAttribute(key) { delete this.attributes[key]; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  dispatch(name, props = {}) { this.listeners[name]?.({ target: this, preventDefault() {}, stopPropagation() {}, ...props }); }
  click() {
    if (this.disabled) return;
    if (this.type === 'checkbox') { this.checked = !this.checked; this.indeterminate = false; this.dispatch('change'); }
    else this.dispatch('click');
  }
  focus() { if (globalThis.document.activeElement !== this) { globalThis.document.activeElement = this; this.dispatch('focus'); } }
  contains(node) { return all(this).includes(node); }
  setCustomValidity(message) { this.validationMessage = message; }
  reportValidity() { return !this.validationMessage && !(this.required && !this.value); }
  scrollIntoView() {}
}
const all = root => [root, ...root.children.flatMap(all)];
const find = (root, predicate) => all(root).find(predicate);
const inputs = root => all(root).filter(node => node.name === 'profile-major-search');
const button = (root, text) => { const node = find(root, node => node.tagName === 'button' && node.textContent === text); assert.ok(node, text); return node; };
const checkbox = (root, key, value) => { const node = find(root, node => node.name === `profile-${key}` && node.value === value); assert.ok(node, `${key}: ${value}`); return node; };
const text = root => all(root).map(node => node.textContent || '').join('\n');
function chooseMajor(root, name, index = 0) { inputs(root)[index].click(); button(root, name).click(); }
function setup(t) {
  const document = globalThis.document;
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  t.after(() => { globalThis.document = document; if (storage) Object.defineProperty(globalThis, 'sessionStorage', storage); else delete globalThis.sessionStorage; });
  globalThis.document = { createElement: tag => new Element(tag) };
  const values = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) } });
  return values;
}

test('major catalog supports keyword search, legacy IDs, custom text normalization and duplicate prevention', () => {
  assert.ok(majorCatalog.length >= 90); assert.equal(new Set(majorCatalog.map(major => major.id)).size, majorCatalog.length);
  assert.ok(searchMajors('컴퓨터').some(major => major.id === 'computer-science'));
  assert.ok(searchMajors('AI').some(major => major.id === 'artificial-intelligence'));
  assert.ok(searchMajors('항공 우주').some(major => major.id === 'aerospace-engineering'));
  assert.equal(searchMajors('존재하지않는전공12345').length, 0);
  assert.deepEqual(normalizeMajors(['software', 'computer-science', 'custom: 컴퓨터공학 ', 'custom:융합 국방학', 'custom:융합국방학', 'custom:<script>', 'custom:' + '가'.repeat(61), 'missing']), ['software', 'computer-science', 'custom:융합 국방학']);
  assert.equal(majorLabel('custom:융합 국방학'), '융합 국방학');
});
test('admission requires all three categories; every incomplete combination is rejected', () => {
  for (const value of [{}, { readingLevel: 'career' }, { readingLevel: 'detail' }, { majors: ['missing'], roles: ['missing'], companies: ['missing'] }]) assert.equal(hasVisitorSelections(value), false);
  for (let mask = 0; mask < 8; mask++) {
    const value = { majors: mask & 1 ? ['computer-science'] : [], roles: mask & 2 ? ['research'] : [], companies: mask & 4 ? ['hanwha-systems'] : [], readingLevel: 'career' };
    assert.equal(hasVisitorSelections(value), mask === 7, `selection combination ${mask}`);
  }
  assert.equal(hasVisitorSelections({ majors: ['custom:융합학'], roles: ['research'], companies: ['hanwha-systems'] }), true);
  for (const key of ['majors', 'roles', 'companies']) assert.equal(hasVisitorSelections({ majors: ['computer-science'], roles: ['research'], companies: ['hanwha-systems'], [key]: ['missing'] }), false);
});
test('company hierarchy exactly matches the existing four floor assignments without additions or duplicates', () => {
  assert.deepEqual(new Set(sectorCompanies.defense), new Set(placeDivisionBooths().map(booth => booth.companyId)));
  for (const [sector, booths] of [['energy', thirdFloor], ['finance', fourthFloor.booths], ['life', fifthFloor.booths]]) assert.deepEqual(new Set(sectorCompanies[sector]), new Set(booths.map(booth => booth.id)));
  const companies = Object.values(sectorCompanies).flat(); assert.equal(companies.length, 21); assert.equal(new Set(companies).size, 21);
  assert.deepEqual(new Set(companies), new Set(Object.keys(profileOptions.companies)));
});
test('sector transitions support mixed states, select-all and clear-all without affecting other sectors', () => {
  let profile = normalizeProfile({});
  profile = selectCompany(profile, 'hanwha-life', true);
  profile = selectCompany(profile, 'hanwha-systems', true);
  assert.deepEqual(sectorState(profile, 'defense'), { count: 1, total: 2, checked: false, indeterminate: true });
  profile = selectSector(profile, 'defense', true); assert.equal(sectorState(profile, 'defense').checked, true);
  profile = selectSector(profile, 'defense', false); assert.equal(sectorState(profile, 'defense').count, 0);
  assert.deepEqual(profile.companies, ['hanwha-life']);
  profile = selectCompany(profile, 'hanwha-life', false); assert.deepEqual(profile.sectors, []);
});
test('legacy sector-only preferences migrate once and version-2 partial choices remain partial across reloads', t => {
  setup(t);
  const migrated = normalizeProfile({ sectors: ['finance'], majors: ['electrical'], companies: ['hanwha-systems'] });
  assert.equal(migrated.version, 2); assert.equal(sectorState(migrated, 'finance').count, 6);
  assert.equal(sectorState(migrated, 'defense').count, 1);
  const partial = selectCompany(migrated, 'hanwha-life', false);
  setVisitorProfile(partial);
  for (let i = 0; i < 4; i++) { const restored = normalizeProfile(getVisitorProfile()); assert.equal(sectorState(restored, 'finance').count, 5); assert.ok(!restored.companies.includes('hanwha-life')); }
});
test('major UI filters, handles no results, supports keyboard selection and prevents duplicates across added rows', async t => {
  setup(t); let value;
  const root = createProfileForm({}, profile => { value = profile; });
  assert.equal(inputs(root).length, 1);
  const first = inputs(root)[0]; first.focus(); first.value = '컴퓨터'; first.dispatch('input');
  assert.equal(first.attributes['aria-expanded'], 'true'); assert.ok(text(root).includes('컴퓨터공학'));
  first.dispatch('keydown', { key: 'ArrowDown' }); first.dispatch('keydown', { key: 'Enter' });
  assert.deepEqual(value.majors, ['computer-science']); assert.equal(first.attributes['aria-expanded'], 'false');
  first.click(); let escapeHandled = false;
  first.dispatch('keydown', { key: 'Escape', preventDefault() { escapeHandled = true; } });
  assert.equal(escapeHandled, true, 'Escape closes the dropdown without closing the admission dialog'); assert.equal(first.attributes['aria-expanded'], 'false');
  button(root, '+').click(); await Promise.resolve();
  const second = inputs(root)[1]; second.value = '컴퓨터공학'; second.dispatch('input');
  assert.equal(button(root, '컴퓨터공학 · 이미 선택됨').disabled, true);
  second.value = '존재하지않는전공12345'; second.dispatch('input'); assert.match(text(root), /검색 결과가 없습니다/);
  button(root, '기타(직접 입력)').click(); await Promise.resolve();
  const custom = find(root, node => node.name === 'profile-major-custom');
  custom.value = '컴퓨터공학'; custom.dispatch('input'); assert.match(custom.validationMessage, /이미 선택/); assert.equal(root.validate(), false);
  custom.value = '국방융합콘텐츠학'; custom.dispatch('input'); assert.equal(root.validate(), true);
  assert.deepEqual(value.majors, ['computer-science', 'custom:국방융합콘텐츠학']);
  button(root, '+').click(); await Promise.resolve(); chooseMajor(root, '기타(직접 입력)', 2); await Promise.resolve();
  const third = all(root).filter(node => node.name === 'profile-major-custom')[1];
  third.value = '국방 융합 콘텐츠학'; third.dispatch('input'); assert.equal(root.validate(), false); assert.match(third.validationMessage, /이미 선택/);
  find(root, node => node.attributes['aria-label'] === '전공 3 삭제').click(); assert.equal(root.validate(), true);
  button(root, '−').click(); assert.equal(inputs(root).length, 1); assert.deepEqual(value.majors, ['computer-science']);
});
test('tree UI exposes checked and indeterminate states, counts, collapse state and isolated selection', t => {
  setup(t); let value;
  const root = createProfileForm({}, profile => { value = profile; });
  const defense = checkbox(root, 'sectors', 'defense'); const life = checkbox(root, 'sectors', 'life');
  checkbox(root, 'companies', 'hanwha-systems').click();
  assert.equal(defense.checked, false); assert.equal(defense.indeterminate, true); assert.equal(defense.attributes['aria-checked'], 'mixed'); assert.match(text(root), /1 \/ 2개/);
  defense.click(); assert.equal(defense.checked, true); assert.equal(defense.indeterminate, false); assert.equal(value.companies.length, 2);
  life.click(); assert.equal(value.companies.length, 6);
  const collapse = all(root).find(node => node.attributes['aria-controls']?.endsWith('-defense'));
  collapse.click(); assert.equal(collapse.attributes['aria-expanded'], 'false'); assert.equal(checkbox(root, 'companies', 'hanwha-systems').checked, true);
  defense.click(); assert.equal(defense.checked, false); assert.equal(value.companies.length, 4); assert.equal(life.checked, true);
  checkbox(root, 'companies', 'hanwha-vision').click(); assert.equal(life.indeterminate, true); life.click(); assert.equal(life.checked, true);
  collapse.click(); assert.equal(collapse.attributes['aria-expanded'], 'true'); assert.equal(defense.checked, false);
});
test('admission blocks unfinished custom majors, preserves all field edits, saves arrays and restores them', async t => {
  setup(t); let issued = 0; let closed = 0;
  const visitorTicket = { types: { jobseeker: '취업준비생' }, getType: () => issued ? 'jobseeker' : null, issue: () => issued++, getProfile: getVisitorProfile, setProfile: setVisitorProfile };
  const render = () => ticketActivity.render({ visitorTicket, admission: true, closeBooth() { closed++; } });
  const root = render();
  assert.ok(find(root, node => node.type === 'submit').parentElement.parentElement.className.includes('visitor-profile-form'));
  assert.equal(button(root, '관심 선택 초기화').parentElement.className, 'lobby-actions');
  assert.doesNotMatch(text(root), /현재 입장권/);
  chooseMajor(root, '컴퓨터공학'); button(root, '+').click(); await Promise.resolve();
  chooseMajor(root, '기타(직접 입력)', 1); await Promise.resolve();
  const submit = () => find(root, node => node.tagName === 'form').dispatch('submit');
  submit(); assert.equal(issued, 0); assert.equal(closed, 0);
  const custom = find(root, node => node.name === 'profile-major-custom'); custom.value = '융합안전학'; custom.dispatch('input');
  checkbox(root, 'roles', 'research').click();
  const depth = find(root, node => node.name === 'profile-reading-level'); depth.value = 'detail'; depth.dispatch('change');
  checkbox(root, 'companies', 'hanwha-systems').click();
  submit(); assert.equal(issued, 1); assert.equal(closed, 1);
  const saved = getVisitorProfile(); assert.deepEqual(saved.majors, ['computer-science', 'custom:융합안전학']); assert.deepEqual(saved.roles, ['research']); assert.equal(saved.readingLevel, 'detail'); assert.deepEqual(saved.sectors, ['defense']);
  const restored = render(); assert.equal(inputs(restored).length, 2); assert.equal(inputs(restored)[0].value, '컴퓨터공학'); assert.equal(find(restored, node => node.name === 'profile-major-custom').value, '융합안전학'); assert.equal(checkbox(restored, 'sectors', 'defense').indeterminate, true);
});
test('reset clears majors, custom values and hierarchy while keeping the selected reading depth', t => {
  setup(t); let value;
  const root = createProfileForm({ majors: ['custom:융합안전학', 'electrical-engineering'], roles: ['quality'], sectors: ['defense'], readingLevel: 'intro' }, profile => { value = profile; });
  button(root, '관심 선택 초기화').click();
  assert.equal(inputs(root).length, 1); assert.equal(inputs(root)[0].value, ''); assert.equal(all(root).filter(node => node.name === 'profile-major-custom').length, 0);
  assert.deepEqual(value, normalizeProfile({ readingLevel: 'intro' }));
  assert.ok(all(root).filter(node => node.type === 'checkbox').every(node => !node.checked && !node.indeterminate));
});
