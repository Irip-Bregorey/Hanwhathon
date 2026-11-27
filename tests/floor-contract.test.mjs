import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const contract = JSON.parse(readFileSync(new URL('../config/floor-contract.json', import.meta.url), 'utf8'));

test('elevator lists the six standard floors in display order', () => {
  const labels = ['ROOF', '5F', '4F', '3F', '2F', '1F'];
  assert.deepEqual(contract.floors, labels.map(label => ({ id: label.toLowerCase(), label })));
});

test('common portals and the playground stay on the agreed walking plane', () => {
  const { elevator, firstFloor, walkingY } = contract;
  assert.equal(walkingY, 0);
  assert.deepEqual(firstFloor.zoneIds, ['lobby', 'career-playground']);
  assert.deepEqual(elevator.anchor, [14, walkingY, -9]);
  assert.deepEqual(elevator.arrival, [14, walkingY, -7]);
  assert.equal(elevator.doorFaces, '+Z');
  assert.equal(elevator.arrivalFaces, elevator.doorFaces);
  assert.deepEqual(firstFloor.entry, [0, walkingY, 13]);
  assert.deepEqual(firstFloor.playgroundGate, [18.5, walkingY, 2]);
  assert.deepEqual(firstFloor.playgroundCenter, [34, walkingY, 0]);
  assert.deepEqual(firstFloor.playgroundBounds, [19, 49, -11, 11]);
});

test('all standard booths use the same menus and translator contract', () => {
  const { booth } = contract;
  assert.deepEqual(booth.menuIds, ['intro', 'tech-translator', 'mission', 'careers']);
  assert.deepEqual(booth.translatorTabs, ['WHAT', 'WHY', 'VALUE', 'CAREER']);
  assert.deepEqual(booth.translatorLevels, ['beginner', 'jobseeker', 'expert']);
});
