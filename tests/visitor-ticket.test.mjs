import assert from 'node:assert/strict';
import test from 'node:test';
import { hanwhaInsuranceVisitorSlides } from '../ai-expo/src/floors/4f/hanwha-insurance-visitor-slides.js';
import { resolveVisitorSlides, visitorTypes } from '../ai-expo/src/visitor-ticket.js';

test('visitor types persist, reject unknown IDs and fall back when writes fail', async () => {
  const { getVisitorType, setVisitorType } = await import('../ai-expo/src/visitor-ticket.js');
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', { value: storage, configurable: true });
  try {
    assert.equal(getVisitorType(), null);
    setVisitorType('customer');
    assert.equal(values.get('hanwha-universe:visitor-type'), 'jobseeker');
    assert.equal(getVisitorType(), 'jobseeker');
    for (const legacy of ['customer', 'visitor', 'new-hire']) {
      values.set('hanwha-universe:visitor-type', legacy);
      assert.equal(getVisitorType(), 'jobseeker');
      assert.equal(values.get('hanwha-universe:visitor-type'), 'jobseeker');
    }
    assert.throws(() => setVisitorType('toString'), RangeError);
    values.set('hanwha-universe:visitor-type', 'legacy');
    assert.equal(getVisitorType(), null);
    storage.setItem = () => { throw new Error('Storage blocked'); };
    setVisitorType('new-hire');
    assert.equal(getVisitorType(), 'jobseeker');
  } finally {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  }
});

test('the insurance pilot selects unique visitor intros and keeps common slides available', () => {
  const common = { title: '공통 소개', points: [] };
  const booth = { slides: [common], slidesByVisitorType: hanwhaInsuranceVisitorSlides };
  const titles = new Set();
  for (const id of Object.keys(visitorTypes)) {
    const [intro, faq, overview] = resolveVisitorSlides(booth, id);
    assert.equal(intro.points.length, 3);
    assert.equal(faq.points.length, 3);
    assert.ok(intro.source.url.startsWith('https://'));
    assert.equal(overview, common);
    titles.add(intro.title);
  }
  assert.equal(titles.size, 4);
  assert.match(resolveVisitorSlides(booth, null)[0].note, /1F/);
  assert.equal(common.note, undefined);
});
