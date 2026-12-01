import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../ai-expo/node_modules/three/build/three.module.js';
import floor from '../ai-expo/src/floors/1f/index.js';
import { createSharedRoom } from '../ai-expo/src/shared-room.js';
import { findWalkRoute } from '../ai-expo/src/navigation.js';
import { kioskSize, playgroundZones } from '../ai-expo/src/layout.js';
import { adoptionPoint } from '../ai-expo/src/floors/1f/robot-adoption.js';

test('H-DNA is left of reception, reachable from all four sides, and clear of interview routes', t => {
  const original = globalThis.document; t.after(() => { globalThis.document = original; });
  const noop = () => {};
  const draw = new Proxy({ createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), measureText: text => ({ width: text.length * 10 }) }, { get: (target, key) => target[key] ?? noop });
  globalThis.document = { hidden: false, querySelector: () => null, createElement: () => ({ width: 1, height: 1, getContext: () => draw, style: {}, setAttribute: noop, addEventListener: noop, append: noop, remove: noop }) };
  const room = createSharedRoom('1f', floor); room.group.updateMatrixWorld(true);
  const booth = room.booths.find(b => b.id === 'h-dna'); const reception = room.booths.find(b => b.id === 'reception');
  assert.ok(booth.x < reception.x); assert.ok(booth.z > 0);
  const canMove = (x, z) => room.canWalk(x, z, .32) && room.colliders.every(c => c.distanceToPoint(new THREE.Vector3(x, .55, z)) > .32);
  const lobbyApproach = { x: reception.x, z: 6.4 };
  assert.ok(canMove(lobbyApproach.x, lobbyApproach.z), 'lobby approach is clear');
  const interview = room.booths.find(b => b.id === 'interview-booth');
  for (const [kiosk, depth] of [[booth, kioskSize.depth], [interview, 1.3]]) {
    const size = kiosk.interaction.bounds.getSize(new THREE.Vector3());
    assert.ok(Math.abs(size.x - kioskSize.width * 1.3) < 1e-6);
    assert.ok(Math.abs(size.z - depth * 1.3) < 1e-6);
    assert.ok(!canMove(kiosk.x + kioskSize.width * .62, kiosk.z), 'expanded base blocks walking');
  }
  const model = room.group.getObjectByName('1f-incheon-factory-miniature');
  const panel = room.group.getObjectByName('1f-history-wall');
  assert.ok(model.position.z > panel.position.z);
  assert.ok(!canMove(model.position.x, model.position.z), 'miniature display has a collider');
  assert.ok(findWalkRoute(lobbyApproach, { x: model.position.x, z: model.position.z + 2 }, canMove).length);
  const interviewFront = { x: interview.x, z: interview.interaction.bounds.max.z + .65 };
  assert.equal(room.adoption.x, adoptionPoint.x);
  assert.equal(room.adoption.z, adoptionPoint.z);
  assert.ok(interview.x < room.adoption.x && room.adoption.x - interview.x < 6);
  assert.ok(findWalkRoute(lobbyApproach, interviewFront, canMove).length);
  assert.ok(findWalkRoute(interviewFront, room.adoption, canMove).length);
  assert.ok(findWalkRoute(interviewFront, room.arrival, canMove).length);
  const photo = room.booths.find(item => item.id === 'employee-badge-photo');
  assert.ok(photo.interaction.bounds.max.z > 10.5);
  assert.ok(room.colliders.some(collider => collider.containsPoint(new THREE.Vector3(photo.x, .55, 10.7))),
    'the booth has a backdrop on the opposite edge');
  const photoApproach = { x: photo.x, z: photo.interaction.bounds.min.z - .65 };
  assert.ok(findWalkRoute(lobbyApproach, photoApproach, canMove).length);
  const photoRay = new THREE.Raycaster(new THREE.Vector3(photoApproach.x, 1.58, photoApproach.z), new THREE.Vector3(0, 0, 1));
  assert.ok(photoRay.intersectObjects(photo.interaction.meshes, false).some(({ object }) =>
    object.geometry.type === 'CylinderGeometry' && object.position.z < photo.z), 'camera faces the aisle');
  const chapel = room.landmarks.find(item => item.name === '성 디도 채플');
  const chapelDoor = { x: chapel.x, z: chapel.z + 6.2 };
  assert.ok(chapel.x > 39 && findWalkRoute(lobbyApproach, chapelDoor, canMove).length);
  assert.ok(findWalkRoute(chapelDoor, chapel, canMove).length, 'open door and central aisle admit visitors');
  assert.ok(findWalkRoute(chapel, chapelDoor, canMove).length, 'visitors can walk back out');
  assert.ok(!canMove(chapel.x + 3.7, chapel.z), 'wall blocks walking');
  for (const { id, bounds: [left, right, back, front] } of playgroundZones) {
    if (!id) continue;
    const activity = room.booths.find(item => item.id === id);
    const { min, max } = activity.interaction.bounds;
    assert.ok(min.x > left && max.x < right && min.z > back && max.z < front, id);
    const approaches = [
      { x: min.x - .65, z: activity.z }, { x: max.x + .65, z: activity.z },
      { x: activity.x, z: min.z - .65 }, { x: activity.x, z: max.z + .65 },
    ];
    assert.ok(approaches.some(point => canMove(point.x, point.z) &&
      findWalkRoute(lobbyApproach, point, canMove).length), `${id} is reachable from reception`);
  }
  assert.equal(reception.x, .85);
  assert.deepEqual([booth.x, booth.z], [-6.925, 6.2]);
  assert.ok(interview.interaction.meshes.length);
  const { min, max } = booth.interaction.bounds;
  for (const [x, z] of [[min.x - .65, booth.z], [max.x + .65, booth.z], [booth.x, min.z - .65], [booth.x, max.z + .65]]) {
    assert.ok(canMove(x, z), `${x}, ${z} is clear`);
    assert.ok(findWalkRoute(lobbyApproach, { x, z }, canMove).length, 'reachable from admitted lobby');
    const origin = new THREE.Vector3(x, .6, z);
    assert.ok(new THREE.Raycaster(origin, new THREE.Vector3(booth.x, .6, booth.z).sub(origin).normalize()).intersectObjects(booth.interaction.meshes, false).length);
  }
  for (let now = 0; now <= 120000; now += 100) {
    room.update(now, { active: true, playerPosition: { x: 0, z: 5 } });
    for (const npc of room.group.children.filter(n => n.name === '1f-interview-npc')) {
      assert.ok(booth.interaction.bounds.distanceToPoint(npc.position) > .4, 'NPC does not cross the new stand');
    }
  }
});
