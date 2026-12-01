import assert from 'node:assert/strict';
import test from 'node:test';
import { createConsultationPreparation, createConsultationPreview } from '../ai-expo/src/consultation-preview.js';
import { consultationProfile } from '../ai-expo/src/insurance-consultation.js';

class Element extends EventTarget {
  constructor(tagName) {
    super();
    this.tagName = tagName;
    this.children = [];
    this.classList = { add() {} };
  }

  append(...children) {
    this.children.push(...children);
    for (const child of children) child.parent = this;
  }
  replaceChildren(...children) { this.children = children; }
  replaceWith(node) { this.parent.children[this.parent.children.indexOf(this)] = node; }
  contains(node) { return Boolean(this.find(child => child === node)); }
  querySelector(tagName) { return this.find(node => node.tagName === tagName); }
  setAttribute() {}
  focus() { document.activeElement = this; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  find(predicate) {
    if (predicate(this)) return this;
    return this.children.map(child => child.find(predicate)).find(Boolean);
  }
}

test('each consultation topic opens from the same chat and advances after every return', t => {
  const original = globalThis.document;
  t.after(() => { globalThis.document = original; });
  globalThis.document = { createElement: tag => new Element(tag) };
  const root = createConsultationPreview();
  const [chat, deck] = root.children;
  const [viewport, navigation] = deck.children;
  const [back, previous, count, next] = navigation.children;
  const options = chat.find(node => node.className === 'consultation-menu').children;
  assert.equal(options.length, 6);
  assert.equal(deck.hidden, true);

  for (const index of [2, 1, 0, 3, 4, 5, 2]) {
    options[index].click();
    const pages = index === 2 ? 6 : 3;
    assert.equal(chat.hidden, true);
    assert.equal(deck.hidden, false);
    assert.equal(count.textContent, `1 / ${pages}`);
    assert.equal(previous.disabled, true);

    for (let page = 2; page <= pages; page++) {
      const oldFrame = viewport.children[0];
      next.click();
      assert.equal(count.textContent, `${page} / ${pages}`);
      assert.notEqual(viewport.children[0], oldFrame);
      assert.ok(viewport.children[0].find(node => node.tagName === 'h3').textContent);
    }
    assert.equal(next.textContent, '읽기 완료');
    previous.click();
    assert.equal(count.textContent, `${pages - 1} / ${pages}`);
    next.click();
    (index === 1 ? back : next).click();
    assert.equal(deck.hidden, true);
    assert.equal(chat.hidden, false);
    assert.equal(chat.find(node => node.tagName === 'h3').textContent, '이런 것도 같이 알아볼까요?');
    assert.equal(document.activeElement, options[index]);
  }
});

test('the preparation message stays visible until the consultation is ready and does not reopen after closing', async t => {
  const original = globalThis.document;
  t.after(() => { globalThis.document = original; });
  globalThis.document = { createElement: tag => new Element(tag) };
  for (const closeBeforeReady of [false, true]) {
    const controller = new AbortController();
    const { promise, resolve } = Promise.withResolvers();
    const parent = new Element('div');
    const pending = createConsultationPreparation({ prepare: () => promise, signal: controller.signal });
    parent.append(pending);
    const title = pending.querySelector('h3');
    title.focus();
    assert.equal(title.textContent, '당신을 위한 AI 맞춤형 취업 상담을 준비 중입니다');
    assert.equal(pending.querySelector('ul').children.length, 4);
    if (closeBeforeReady) controller.abort();
    const ready = createConsultationPreview();
    resolve(ready);
    await promise;
    assert.equal(parent.children[0], closeBeforeReady ? pending : ready);
    if (!closeBeforeReady) assert.equal(document.activeElement, ready.querySelector('button'));
  }
});

test('live consultation displays the generated body and its validated source', t => {
  const original = globalThis.document;
  t.after(() => { globalThis.document = original; });
  globalThis.document = { createElement: tag => new Element(tag) };
  const root = createConsultationPreview({ context: { ...consultationProfile({}, 'marketing'), company: '한화비전' }, generated: {
    roles: {
      title: '위험 정보를 검토하는 언더라이터',
      summary: '개인화된 자료입니다.',
      points: [['인수 조건', '사례에서 확인한 업무입니다.']],
      sources: [{ label: '한화손보 직무 안내', url: 'https://example.com/evidence' }],
    },
  } });
  const [chat, deck] = root.children;
  chat.find(node => node.className === 'consultation-menu').children[2].click();
  const [viewport, nav] = deck.children;
  assert.equal(viewport.find(node => node.className === 'report-brand').textContent, '한화비전');
  assert.equal(viewport.find(node => node.className === 'report-cover-keyword').textContent, 'JOB ROLE');
  nav.children[3].click();
  assert.equal(viewport.find(node => node.className === 'report-side-keyword').textContent, 'JOB ROLE');
  assert.equal(nav.children[2].textContent, '2 / 2');
  assert.equal(viewport.querySelector('h3').textContent, '위험 정보를 검토하는 언더라이터');
  assert.equal(viewport.querySelector('a').href, 'https://example.com/evidence');
});
