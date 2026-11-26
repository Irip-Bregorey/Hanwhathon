import assert from 'node:assert/strict';
import test from 'node:test';
import { createSharedRoom } from '../ai-expo/src/shared-room.js';
import { npcCanMove } from '../ai-expo/src/ambient-visitors.js';
import { clearWalkPath, findWalkRoute } from '../ai-expo/src/navigation.js';
import { contract } from '../ai-expo/src/layout.js';

function canvasFixture(t) {
  const original = globalThis.document;
  t.after(() => { globalThis.document = original; });
  const noop = () => {};
  const draw = new Proxy({ createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }), measureText: text => ({ width: text.length * 10 }) },
  { get: (target, key) => target[key] ?? noop });
  globalThis.document = { hidden: false, createElement: () => ({ width: 1, height: 1,
    getContext: () => draw, style: {}, setAttribute: noop, append: noop, remove: noop }) };
}

test('shared navigation goes around obstacles and rejects unreachable destinations', () => {
  const canMove = (x, z) => Math.abs(x) < 6 && Math.abs(z) < 6 && !(Math.abs(x) < 1 && Math.abs(z) < 3);
  const start = { x: -4, z: 0 }, goal = { x: 4, z: 0 };
  const route = findWalkRoute(start, goal, canMove);
  assert.ok(route.length > 1);
  let previous = start;
  for (const point of route) { assert.ok(clearWalkPath(previous, point, canMove)); previous = point; }
  assert.deepEqual(previous, goal);
  assert.deepEqual(findWalkRoute(start, { x: 0, z: 0 }, canMove), []);
  assert.deepEqual(findWalkRoute(start, { x: 30, z: 0 }, canMove), []);
});

test('visitors yield the booth seat to the player and do not add movement blockers', async t => {
  canvasFixture(t);
  const floor = (await import('../ai-expo/src/floors/2f/index.js')).default;
  const room = createSharedRoom('2f', floor);
  assert.equal(room.colliders.length, 11, 'existing walls, kiosks and lift only');
  const visitor = room.visitors[0];
  assert.equal(visitor.phase, 'seated');
  const start = visitor.avatar.position.clone();
  const playerPosition = { x: start.x + .2, z: start.z + .2 };
  room.update(0, { active: true, playerPosition });
  room.update(50, { active: true, playerPosition });
  assert.equal(visitor.chair.visible, false);
  assert.equal(visitor.avatar.position.y, room.footOffset);
  assert.ok(Math.hypot(visitor.avatar.position.x - playerPosition.x, visitor.avatar.position.z - playerPosition.z) > Math.hypot(start.x - playerPosition.x, start.z - playerPosition.z));
});

test('ambient door requests never close doors being used by the player', t => {
  canvasFixture(t);
  const room = createSharedRoom('2f', { name: 'test', booths: [] });
  const width = contract.elevator.doorWidth;
  const doors = room.elevator.interaction.meshes.filter(mesh => Math.abs(mesh.scale.x - (width / 2 - .035)) < .0001);
  assert.equal(doors.length, 2);
  room.elevator.setAmbientOpening(1);
  room.elevator.setEscort(1, .8);
  room.elevator.setAmbientOpening(0);
  for (const door of doors) assert.ok(Math.abs(Math.abs(door.position.x - room.elevator.x) - (width / 4 + .86 * .8)) < .0001);
  room.elevator.setEscort(0, 0);
  for (const door of doors) assert.ok(Math.abs(Math.abs(door.position.x - room.elevator.x) - width / 4) < .0001);
});

for (const id of ['1f', '2f', '3f', '4f', '5f', 'roof']) {
  test(id + ': five visitors keep to walkable space, sit, board, disappear and reappear', async t => {
    canvasFixture(t);
    const floor = (await import('../ai-expo/src/floors/' + id + '/index.js')).default;
    const room = createSharedRoom(id, floor);
    assert.equal(room.visitors.length, 5);
    assert.equal(room.visitors.filter(visitor => visitor.style === 'suit').length, 2);
    const phases = new Set();
    let sawHidden = false, sawReturn = false;
    const departing = room.visitors[4];
    for (let now = 0; now <= 65000; now += 50) {
      room.update(now, { active: true, playerPosition: { x: 100, z: 100 }, reducedMotion: false });
      for (const visitor of room.visitors) {
        phases.add(visitor.phase);
        if (visitor.avatar.visible && visitor.phase !== 'boarding') {
          assert.ok(npcCanMove(room, visitor.avatar.position.x, visitor.avatar.position.z), id + ':' + visitor.index + ':' + visitor.phase);
        }
      }
      if (!departing.avatar.visible) sawHidden = true;
      else if (sawHidden) sawReturn = true;
    }
    for (const phase of ['walking', 'seated', 'boarding', 'hidden']) assert.ok(phases.has(phase), id + ': ' + phase);
    assert.ok(sawHidden && sawReturn, 'elevator visitor returns after a quiet interval');
    const snapshot = room.visitors.map(visitor => visitor.avatar.position.clone());
    room.update(66000, { active: false });
    room.visitors.forEach((visitor, index) => assert.ok(visitor.avatar.position.equals(snapshot[index])));
    room.update(67000, { active: true, reducedMotion: true });
    room.visitors.forEach((visitor, index) => assert.ok(visitor.avatar.position.equals(snapshot[index])));
    room.leave();
    room.update(900000, { active: true });
    room.visitors.forEach((visitor, index) => assert.ok(visitor.avatar.position.equals(snapshot[index]), 'no catch-up movement after revisiting floor'));
  });
}
