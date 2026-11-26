import test from 'node:test';
import assert from 'node:assert/strict';
import floor from '../ai-expo/src/floors/1f/index.js';
import { placeBooths, canWalk, walkAreas } from '../ai-expo/src/layout.js';
import { events, tally } from '../ai-expo/src/floors/1f/experiences/history.ts';
import { samples, starPosition, validateMessage } from '../ai-expo/src/floors/1f/experiences/wall-data.ts';

test('both experiences register as playable booths alongside the original 1F booths', () => {
  const booths = placeBooths('1f', floor.booths);
  assert.deepEqual(booths.map(booth => booth.id), ['reception', 'employee-badge-photo', 'time-travel', 'dream-wall']);
  for (const booth of booths.slice(2)) {
    assert.equal(typeof booth.activity.render, 'function');
    assert.ok(canWalk(walkAreas('1f'), booth.x, booth.z + 2, .32));
  }
});

test('missions link to Hanwha and count one choice per year', () => {
  assert.equal(events.length, 5);
  assert.ok(events.every(event => new URL(event.source).hostname === 'www.hanwha.com' && event.choices.length >= 2));
  assert.equal(Object.values(tally(Object.fromEntries(events.map(event => [event.year, 0])))).reduce((sum, n) => sum + n, 0), 5);
});

test('dream messages enforce length and contact restrictions and stars use unique cells', () => {
  assert.equal(validateMessage({ text: '함께 만들 미래', value: '헌신' }).text, '함께 만들 미래');
  for (const text of ['<script>', 'mail@example.test', '가'.repeat(61)]) assert.throws(() => validateMessage({ text, value: '도전' }));
  assert.equal(samples.filter(item => item.sample && item.status === 'approved').length, 12);
  assert.equal(new Set(Array.from({ length: 24 }, (_, i) => JSON.stringify(starPosition(i)))).size, 24);
});
