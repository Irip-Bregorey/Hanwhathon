import assert from 'node:assert/strict';
import test from 'node:test';
import { canWalk, contract, kioskSize, placeBooths, playgroundZones, walkAreas } from '../ai-expo/src/layout.js';

const radius = .32;
const floorIds = contract.floors.map(({ id }) => id);

test('all six floors reserve a walkable arrival and elevator approach', async () => {
  const [x, , z] = contract.elevator.arrival;
  for (const id of floorIds) {
    const { default: floor } = await import(`../ai-expo/src/floors/${id}/index.js`);
    assert.ok(floor.name, id);
    assert.ok(canWalk(walkAreas(id), x, z, radius), id);
    for (const booth of placeBooths(id, floor.booths)) {
      assert.ok(canWalk(walkAreas(id), booth.x, booth.z + 1.45, radius), booth.id);
    }
  }
});

test('1F has a continuous pedestrian gate and rejects shortcuts and the outer edge', () => {
  const areas = walkAreas('1f');
  const area = ([left, right, front, back]) => (right - left) * (back - front);
  assert.deepEqual(areas[0], [-21.4, 19, -16, 16]);
  assert.equal(area(areas[0]), 1292.8);
  assert.equal(canWalk(areas, -21, 2, radius), true);
  assert.equal(canWalk(areas, -21.4, 2, radius), false);
  assert.equal(canWalk(areas, -26, 2, radius), false);
  assert.deepEqual(playgroundZones.map(zone => zone.bounds), [
    [19, 29, -11, 0], [29, 39, -11, 0], [19, 29, 0, 11], [29, 39, 0, 11], [39, 52, -11, 11],
  ]);
  assert.deepEqual(playgroundZones.map(zone => area(zone.bounds)), [110, 110, 110, 110, 286]);
  assert.equal(canWalk(areas, -10, 2, radius), true);
  for (let x = 18; x <= 20; x += .05) assert.ok(canWalk(areas, x, 2, radius));
  assert.equal(canWalk(areas, 19, 8, radius), false);
  assert.equal(canWalk(areas, 39, 2, radius), true);
  assert.equal(canWalk(areas, 52, 2, radius), false);
});

test('six kiosks fit with aisle clearance and keep the elevator corridor free', () => {
  const booths = Array.from({ length: 6 }, (_, i) => ({ id: `kiosk-${i}`, name: `Kiosk ${i}` }));
  for (const floor of ['1f', '3f', 'roof']) {
    const placed = placeBooths(floor, booths);
    for (const booth of placed) {
      assert.ok(canWalk(walkAreas(floor), booth.x, booth.z + 1.45, radius));
      for (const other of placed.filter(item => item !== booth)) {
        assert.ok(Math.abs(booth.x - other.x) - kioskSize.width >= contract.minWalkwayWidth ||
          Math.abs(booth.z - other.z) - kioskSize.depth >= contract.minWalkwayWidth);
      }
    }
  }
  assert.throws(() => placeBooths('3f', [booths[0], booths[0]]), /unique/);
  assert.throws(() => placeBooths('3f', [...booths, booths[0]]), /up to 6/);
});
