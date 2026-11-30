import assert from 'node:assert/strict';
import test from 'node:test';
import { placeDivisionBooths } from '../ai-expo/src/floors/2f/divisions.js';
import { booths as third } from '../ai-expo/src/floors/3f/booths.js';
import fourth from '../ai-expo/src/floors/4f/index.js';
import fifth from '../ai-expo/src/floors/5f/index.js';
import { resolveVisitorSlides, getVisitorType, setVisitorType } from '../ai-expo/src/visitor-ticket.js';

const floors = [{ id: '2f', booths: placeDivisionBooths() }, { id: '3f', booths: third },
  { id: '4f', booths: fourth.booths }, { id: '5f', booths: fifth.booths }];
const text = slides => slides.map(slide => [slide.summary, ...slide.points.map(point => point.text)].join('\n')).join('\n');

test('all 28 booths provide substantive and different visitor/jobseeker pages with official actions', () => {
  assert.equal(floors.reduce((n, floor) => n + floor.booths.length, 0), 28);
  for (const floor of floors) for (const booth of floor.booths) {
    const visitor = resolveVisitorSlides(booth, 'visitor');
    const jobs = resolveVisitorSlides(booth, 'jobseeker');
    assert.notEqual(visitor[0].title, jobs[0].title, booth.id);
    assert.notEqual(text(visitor), text(jobs), booth.id);
    for (const slides of [visitor, jobs]) {
      const cards = slides.find(slide => slide.chapter === '카드뉴스');
      const faq = slides.find(slide => slide.chapter === 'FAQ');
      assert.equal(cards.points.length, 3, booth.id);
      assert.equal(faq.points.length, 3, booth.id);
      assert.ok(cards.points.every(point => point.text.length >= 30), booth.id);
      assert.ok(faq.points.every(point => point.text.length >= 30), booth.id);
      assert.ok(slides.slice(0, 4).every(slide => ['cardnews', 'faq'].includes(slide.layout)), booth.id);
      assert.doesNotMatch(text(slides), /연동 후 제공|입장권이 연결되면/, booth.id);
    }
    const next = jobs.find(slide => slide.chapter === '공식 다음 행동');
    assert.match(next.source.url, /^https:\/\//);
    assert.match(next.title + next.summary, /채용|직무/);
    assert.match(text(visitor), /모형|관람|전시/);
    assert.match(text(jobs), /결과물|학습|작성|설계/);
  }
});

test('changing the common ticket updates cached booth data across floors and missing types keep reception help', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  t.after(() => { if (original) Object.defineProperty(globalThis, 'sessionStorage', original); else delete globalThis.sessionStorage; });
  const values = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true,
    value: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) } });
  for (const type of ['jobseeker', 'visitor', 'jobseeker']) {
    setVisitorType(type);
    for (const floor of floors) for (const booth of floor.booths) {
      assert.equal(getVisitorType(), 'jobseeker');
      assert.equal(resolveVisitorSlides(booth, getVisitorType())[0].title, booth.slidesByVisitorType.jobseeker[0].title);
    }
    assert.deepEqual([...values.keys()], ['hanwha-universe:visitor-type']);
  }
  for (const floor of floors) for (const booth of floor.booths) {
    assert.match(resolveVisitorSlides(booth, null)[0].note, /1F/);
  }
});
