import assert from 'node:assert/strict';
import test from 'node:test';
import floor, { materialsBooths } from '../ai-expo/src/floors/3f/index.js';
import { booths, companies } from '../ai-expo/src/floors/3f/booths.js';
import { events } from '../ai-expo/public/floors/3f/event-catalog.js';
import { canWalk, contract, kioskSize, placeBooths, walkAreas } from '../ai-expo/src/layout.js';

const names = [
  '한화에너지', '한화솔루션 큐셀 부문', '한화임팩트', '한화파워', '한화오션', '한화엔진',
  '한화첨단소재', '한화토탈에너지스', '여천NCC',
];

test('3F assigns nine named booths with clear routes to each of four sides', () => {
  const registered = [...placeBooths('3f', floor.booths), ...materialsBooths];
  assert.deepEqual(registered.map(({ name }) => name), names);
  assert.equal(new Set(registered.map(({ id }) => id)).size, 9);
  const { width, depth } = kioskSize;
  for (const { id, x, z } of registered) {
    const distances = [[width / 2 + .65, 0], [-width / 2 - .65, 0], [0, depth / 2 + .65], [0, -depth / 2 - .65]];
    assert.ok(distances.every(([dx, dz]) => canWalk(walkAreas('3f'), x + dx, z + dz, .32)), id);
    assert.ok(x + width / 2 < 9, id);
    for (const other of registered.filter(item => item.id !== id)) {
      const eitherAxisIsClear = Math.abs(other.x - x) - width >= contract.minWalkwayWidth ||
        Math.abs(other.z - z) - depth >= contract.minWalkwayWidth;
      assert.ok(eitherAxisIsClear, id + '/' + other.id);
    }
  }
});

test('each 3F booth has four distinct audience drafts and its own event link', () => {
  for (const [index, booth] of booths.entries()) {
    const company = companies[index];
    assert.equal(booth.name, names[index]);
    assert.equal(events[booth.id].name, booth.name);
    const profiles = Object.values(company.profiles);
    assert.equal(profiles.length, 4);
    assert.equal(new Set(profiles.map(item => item.summary)).size, 4);
    for (const profile of profiles) {
      assert.equal(profile.cards.length, 3);
      assert.equal(profile.faq.length, 3);
      assert.match(profile.action.url, /^https:\/\//);
    }
    for (const slides of [booth.slides, ...Object.values(booth.profileSlides)]) {
      const last = slides.at(-1);
      assert.equal(last.source.url, '/floors/3f/event.html?booth=' + booth.id);
      assert.equal(last.title, booth.name + ' · ' + events[booth.id].title);
    }
  }
});