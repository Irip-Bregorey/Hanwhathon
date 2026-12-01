import test from 'node:test';
import assert from 'node:assert/strict';
import { createHdnaExperience } from '../ai-expo/src/floors/1f/h-dna/ui.js';
import { createSession } from '../ai-expo/src/floors/1f/h-dna/model.js';
import { questions, types, development, disclaimer } from '../ai-expo/src/floors/1f/h-dna/data.js';
import { ticketActivity } from '../ai-expo/src/floors/1f/activities.js';
import { normalizeProfile } from '../ai-expo/src/visitor-profile.js';
import { receptionTicketTypes } from '../ai-expo/src/visitor-ticket.js';
import { saveResultImage } from '../ai-expo/src/floors/1f/h-dna/image.js';

class Element {
  constructor(tagName) { this.tagName = tagName; this.children = []; this.listeners = {}; this.attributes = {}; this.style = { setProperty() {} }; this.isConnected = true; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  focus() {}
  querySelector(tag) { return all(this).find(node => node !== this && node.tagName === tag); }
}
const all = root => [root, ...root.children.flatMap(all)];
const text = root => all(root).map(node => node.textContent || '').join('\n');
const click = (root, label) => { const node = all(root).find(node => node.tagName === 'button' && node.textContent === label); assert.ok(node, label); assert.ok(!node.disabled); node.listeners.click(); return node; };
const flush = () => new Promise(resolve => setTimeout(resolve, 20));
function setup(t) {
  const old = { document: globalThis.document, matchMedia: globalThis.matchMedia };
  globalThis.document = { createElement: tag => new Element(tag) };
  globalThis.matchMedia = () => ({ matches: true });
  t.after(() => Object.assign(globalThis, old));
}

test('production H-DNA UI supports resume, all nine questions, previous edits, result, home and restart', async t => {
  setup(t);
  const session = createSession({ storage: null, random: () => .25 }); let homes = 0;
  const root = createHdnaExperience({ session, onHome: () => homes++ });
  assert.match(text(root), /FIND YOUR H-DNA/);
  click(root, '나의 인재 유형 알아보기');
  for (let i = 0; i < 9; i++) {
    assert.match(text(root), new RegExp(`${String(i + 1).padStart(2, '0')} / 09`));
    assert.equal(all(root).filter(n => n.className === 'hdna-choice').length, 3);
    click(root, questions[i].options[0].text); await flush();
    if (i === 1) {
      click(root, '이전 문항'); assert.equal(session.state.cursor, 1);
      click(root, '이전 문항'); click(root, questions[0].options[1].text); await flush();
      assert.equal(session.result.total, 2); assert.equal(session.result.actions.A1, 0);
      click(root, '다음');
    }
  }
  await flush();
  assert.equal(session.result.winner, 'A');
  assert.match(text(root), /THE OWNER/); assert.ok(text(root).includes(disclaimer));
  assert.equal(all(root).filter(n => n.className === 'hdna-bar').length, 3);
  assert.equal(all(root).filter(n => n.className === 'hdna-guide-card').length, 3);
  assert.doesNotMatch(text(root), /가장 두드러진 선택|9가지 액션 가이드|\d \/ 3/);
  assert.ok(text(root).includes(development.A.insight));
  for (const item of development.A.grow) assert.ok(text(root).includes(item.text));
  assert.doesNotMatch(text(root), /이번 주의 작은 연습/);
  const resumed = createHdnaExperience({ session }); assert.match(text(resumed), /THE OWNER/);
  click(root, '메인 화면으로 돌아가기'); assert.equal(homes, 1);
  click(root, '다시 테스트하기'); assert.equal(session.result.total, 0); assert.match(text(root), /나의 인재 유형 알아보기/);
});
test('tie UI contains only tied options, calculates first, and preserves nine-answer scores', async t => {
  setup(t);
  const session = createSession({ storage: null });
  for (let i = 0; i < 9; i++) session.answer(questions[i].id, questions[i].options.find(o => o.type === 'AAAABBBBC'[i]).id);
  session.stage('tie'); const root = createHdnaExperience({ session });
  const options = all(root).filter(n => n.className === 'hdna-choice'); assert.equal(options.length, 2);
  const scores = session.result.scores;
  options[0].listeners.click(); assert.ok(session.result.winner); assert.deepEqual(session.result.scores, scores);
  assert.match(text(root), /당신의 선택을 분석하고 있습니다/); await flush(); assert.match(text(root), new RegExp(types[session.result.winner].english));
});
test('ticket form saves multiple selections, supports profile-only changes and ignores checkbox bubbling', () => {
  const original = globalThis.document; globalThis.document = { createElement: tag => new Element(tag) };
  try {
    let type = null; let profile = normalizeProfile(); let issued = 0;
    const visitorTicket = { types: receptionTicketTypes, getType: () => type, issue: value => { type = value; issued++; }, getProfile: () => profile, setProfile: value => { profile = value; } };
    function render() { return ticketActivity.render({ visitorTicket, returnToSlides() {}, closeBooth() {} }); }
    let root = render(); let form = all(root).find(n => n.tagName === 'form');
    assert.equal(all(root).some(n => n.name === 'visitor-type'), false);
    const depth = all(root).find(n => n.name === 'profile-reading-level');
    assert.deepEqual(depth.children.map(n => n.value), ['intro', 'detail', 'career']);
    assert.equal(depth.value, 'career');
    all(root).find(n => n.name === 'profile-major-search').listeners.click();
    click(root, '컴퓨터·데이터'); click(root, '+');
    all(root).filter(n => n.name === 'profile-major-search')[1].listeners.click();
    click(root, '전기·전자');
    for (const [name, value] of [['profile-roles', 'research'], ['profile-companies', 'hanwha-systems']]) {
      const input = all(root).find(n => n.name === name && n.value === value); input.checked = true; input.listeners.change();
    }
    form.listeners.submit({ preventDefault() {} });
    assert.equal(type, 'jobseeker'); assert.equal(issued, 1); assert.deepEqual(profile.majors, ['software', 'electrical']); assert.deepEqual(profile.roles, ['research']);
    root = render(); form = all(root).find(n => n.tagName === 'form'); assert.equal(all(root).find(n => n.type === 'submit').disabled, true);
    click(root, '관심 선택 초기화'); assert.equal(all(root).find(n => n.type === 'submit').disabled, true);
    form.listeners.submit({ preventDefault() {} }); assert.equal(issued, 1);
    const interest = all(root).find(n => n.name === 'profile-roles' && n.value === 'quality'); interest.checked = true; interest.listeners.change();
    assert.equal(all(root).find(n => n.type === 'submit').disabled, true);
    all(root).find(n => n.name === 'profile-major-search').listeners.click(); click(root, '컴퓨터·데이터');
    const company = all(root).find(n => n.name === 'profile-companies' && n.value === 'hanwha-systems'); company.checked = true; company.listeners.change();
    form.listeners.submit({ preventDefault() {} }); assert.equal(issued, 2); assert.deepEqual(profile, normalizeProfile({ majors: ['software'], roles: ['quality'], companies: ['hanwha-systems'], readingLevel: 'career' }));
    for (const level of ['intro', 'detail', 'career']) {
      root = render(); form = all(root).find(n => n.tagName === 'form');
      const selector = all(root).find(n => n.name === 'profile-reading-level');
      selector.value = level; selector.listeners.change();
      assert.equal(all(root).find(n => n.type === 'submit').disabled, false);
      form.listeners.submit({ preventDefault() {} });
      assert.equal(profile.readingLevel, level); assert.equal(type, 'jobseeker');
    }
  } finally { globalThis.document = original; }
});
test('image export includes top three guides without action scores and all growth advice without clipping', async t => {
  const original = { document: globalThis.document, Path2D: globalThis.Path2D, setTimeout: globalThis.setTimeout };
  t.after(() => Object.assign(globalThis, original));
  const written = []; const canvases = []; let download;
  globalThis.Path2D = class {};
  const context = { fillRect() {}, save() {}, restore() {}, translate() {}, fill() {}, drawImage() {}, measureText: text => ({ width: [...text].length * 25 }), fillText(value, x, y) { written.push({ value, y }); } };
  globalThis.document = { fonts: { ready: Promise.resolve() }, createElement(tag) {
    if (tag === 'canvas') { const canvas = { getContext: () => context, toBlob: fn => fn(new Blob(['png'], { type: 'image/png' })) }; canvases.push(canvas); return canvas; }
    return { click() { download = this.download; } };
  } };
  globalThis.setTimeout = fn => { fn(); return 0; };
  const session = createSession({ storage: null });
  for (let i = 0; i < 9; i++) session.answer(questions[i].id, questions[i].options.find(o => o.type === 'AAABBBCCC'[i]).id);
  session.breakTie('C'); await saveResultImage(session.result);
  assert.match(download, /THE-PIONEER.png$/); assert.equal(session.result.topActions.length, 3);
  assert.ok(Math.max(...written.map(item => item.y)) < canvases[0].height);
  assert.ok(Math.max(...written.map(item => item.y)) < canvases[1].height);
  assert.ok(written.some(item => item.value.includes('본 테스트')));
  const outputText = written.map(item => item.value).join('');
  assert.doesNotMatch(outputText, /가장 두드러진 선택|9가지 액션 가이드|\d \/ 3/);
  assert.ok(outputText.includes(development.C.insight));
  for (const item of development.C.grow) assert.ok(outputText.includes(item.text));
  assert.doesNotMatch(outputText, /이번 주의 작은 연습/);
});

test('each result type has distinct detailed strengths and two growth directions without a weekly exercise', t => {
  setup(t);
  for (const id of ['A', 'B', 'C']) {
    const session = createSession({ storage: null });
    for (const q of questions) session.answer(q.id, q.options.find(o => o.type === id).id);
    session.stage('result');
    const root = createHdnaExperience({ session }); const story = development[id];
    assert.ok(story.insight.length > 100); assert.equal(story.grow.length, 2);
    assert.ok(text(root).includes(story.insight));
    for (const item of story.grow) { assert.ok(item.text.length > 70); assert.ok(text(root).includes(item.text)); }
    assert.doesNotMatch(text(root), /이번 주의 작은 연습/);
    assert.equal(all(root).filter(n => n.className === 'hdna-guide-card').length, 3);
  }
});
