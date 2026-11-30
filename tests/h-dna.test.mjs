import test from 'node:test';
import assert from 'node:assert/strict';
import { questions, guides } from '../ai-expo/src/floors/1f/h-dna/data.js';
import { createSession, scoreAnswers, storageKey } from '../ai-expo/src/floors/1f/h-dna/model.js';
const storage = () => { const data = new Map(); return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }; };
const answersFor = types => Object.fromEntries(questions.map((q, i) => [q.id, q.options.find(o => o.type === types[i]).id]));

test('H-DNA has nine scenarios, stable unique option IDs and exactly three occurrences per action', () => {
  assert.equal(questions.length, 9);
  assert.equal(new Set(questions.flatMap(q => q.options.map(o => o.id))).size, 27);
  for (const id of Object.keys(guides)) assert.equal(questions.flatMap(q => q.options).filter(o => o.guide === id).length, 3);
  for (const q of questions) assert.deepEqual(q.options.map(o => o.type), ['A', 'B', 'C']);
});
test('all three types score independently and action counts are recomputed, not accumulated', () => {
  for (const type of ['A', 'B', 'C']) {
    const result = scoreAnswers(answersFor(type.repeat(9)));
    assert.equal(result.winner, type); assert.equal(result.ratios[type], 100);
    for (const [id, value] of Object.entries(result.actions)) assert.equal(value, id.startsWith(type) ? 3 : 0);
  }
  const session = createSession({ storage: storage() });
  session.answer('q1', 'q1-A1'); session.answer('q1', 'q1-B1'); session.answer('q1', 'q1-B1');
  assert.equal(session.result.total, 1); assert.equal(session.result.actions.A1, 0); assert.equal(session.result.actions.B1, 1);
  assert.throws(() => session.answer('q1', 'q2-A2'));
});
test('two-way and three-way ties require a separate valid decision without changing base ratios', () => {
  for (const sequence of ['AAAABBBBC', 'AAABBBCCC']) {
    const answers = answersFor(sequence); const result = scoreAnswers(answers);
    assert.equal(result.winner, null); assert.equal(Object.values(result.ratios).reduce((a, b) => a + b), 100);
    for (const id of result.tied) {
      const chosen = scoreAnswers(answers, id); assert.equal(chosen.winner, id);
      assert.deepEqual(chosen.scores, result.scores); assert.deepEqual(chosen.ratios, result.ratios); assert.deepEqual(chosen.actions, result.actions);
    }
    const session = createSession({ storage: storage() });
    for (const [qid, id] of Object.entries(answers)) session.answer(qid, id);
    session.breakTie('A'); session.answer('q1', 'q1-C3'); assert.equal(session.state.tieChoice, null);
    if (sequence.endsWith('BC')) assert.throws(() => createSession({ storage: storage() }).breakTie('C'));
  }
  const result = scoreAnswers(answersFor('AAABBBCCC'));
  assert.equal(result.topActions.length, 3);
  const chosen = scoreAnswers(answersFor('AAABBBCCC'), 'C');
  assert.deepEqual(chosen.topActions, ['C1', 'C2', 'C3']);
  const ranked = scoreAnswers(answersFor('AABAABCCC'));
  assert.equal(ranked.topActions.length, 3);
  assert.ok(ranked.topActions.every((id, i, list) => i === 0 || ranked.actions[list[i - 1]] >= ranked.actions[id]));
});
test('session restores shuffled order and edit position, persists action scores, and resets everything', () => {
  const store = storage(); const session = createSession({ storage: store, random: () => .1 });
  for (const q of questions) session.answer(q.id, q.options[0].id);
  session.move(2);
  const restored = createSession({ storage: store, random: () => .9 });
  assert.deepEqual(restored.state.orders, session.state.orders); assert.equal(restored.state.cursor, 2); assert.equal(restored.state.stage, 'question');
  assert.deepEqual(JSON.parse(store.getItem(storageKey)).actions, session.result.actions);
  restored.restart(); assert.equal(restored.result.total, 0); assert.equal(restored.state.tieChoice, null); assert.deepEqual(restored.state.answers, {});
  assert.equal(Object.values(restored.result.actions).reduce((a, b) => a + b), 0);
});
test('corrupt and unavailable storage retain a usable session', () => {
  const store = storage(); store.setItem(storageKey, '{bad'); assert.equal(createSession({ storage: store }).result.total, 0);
  const session = createSession({ storage: { getItem() { throw Error(); }, setItem() { throw Error(); } } });
  session.answer('q1', 'q1-A1'); assert.equal(session.result.total, 1);
  store.setItem(storageKey, JSON.stringify({ version: 1, cursor: 900, answers: { q1: 'q2-A2' }, orders: { q1: ['x', 'x', 'x'] } }));
  const restored = createSession({ storage: store }); assert.equal(restored.state.cursor, 0); assert.equal(restored.result.total, 0); assert.equal(new Set(restored.state.orders.q1).size, 3);
});
