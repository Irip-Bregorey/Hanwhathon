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
  globalThis.document = { hidden: false, querySelector: () => null, createElement: () => ({ width: 1, height: 1,
    getContext: () => draw, style: {}, setAttribute: noop, addEventListener: noop, append: noop, remove: noop }) };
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

test('roof spectators face the fireworks, reserve unique seats and share the three-person limit with the player', async t => {
  canvasFixture(t);
  const floor = (await import('../ai-expo/src/floors/roof/index.js')).default;
  const room = createSharedRoom('roof', floor);
  const seated = () => room.visitors.filter(visitor => visitor.phase === 'seated' && visitor.goal?.audienceSeatId);
  assert.equal(seated().length, 3);
  for (const visitor of seated()) {
    const seat = room.seats.find(seat => seat.id === visitor.goal.audienceSeatId);
    assert.equal(visitor.avatar.position.x, seat.x);
    assert.equal(visitor.avatar.position.z, seat.z);
    assert.equal(visitor.avatar.rotation.y, seat.yaw);
    assert.equal(visitor.chair.visible, false, 'uses the existing chair');
  }
  const playerSeat = room.seats[0];
  for (let now = 0; now <= 45000; now += 50) {
    room.update(now, { active: true, audienceSeatId: playerSeat.id,
      playerPosition: { x: playerSeat.x, z: playerSeat.z } });
    assert.ok(seated().length + 1 <= 3);
    const reserved = room.visitors.filter(visitor => visitor.goal?.audienceSeatId && ['walking', 'seated'].includes(visitor.phase));
    assert.ok(reserved.length <= 2);
    assert.equal(new Set(reserved.map(visitor => visitor.goal.audienceSeatId)).size, reserved.length);
    assert.ok(reserved.every(visitor => visitor.goal.audienceSeatId !== playerSeat.id));
  }
  room.update(45050, { active: true });
  assert.ok(seated().length <= 3);
});

test('1F animates five interview NPCs in the left zone with no background crowd', async t => {
  canvasFixture(t);
  const floor = (await import('../ai-expo/src/floors/1f/index.js')).default;
  const room = createSharedRoom('1f', floor);
  const interviews = room.group.children.filter(object => object.name === '1f-interview-npc');
  assert.equal(room.visitors.length, 0);
  assert.equal(interviews.length, 5);
  room.update(0);
  const positions = interviews.map(npc => npc.position.clone());
  room.update(100);
  interviews.forEach((npc, index) => {
    assert.ok(npc.position.x < 6 && room.canWalk(npc.position.x, npc.position.z, .3));
    assert.ok(!npc.position.equals(positions[index]));
  });
});

test('the three lowered entrance levels lead to reception before allowing access to the exhibition', async t => {
  canvasFixture(t);
  const floor = (await import('../ai-expo/src/floors/1f/index.js')).default;
  const room = createSharedRoom('1f', floor);
  const { admission, spawn } = room;
  const reception = room.booths.find(booth => booth.id === 'reception');
  const approach = { x: spawn.x, z: reception.interaction.bounds.max.z + .65 };
  const radius = .32;
  const canMove = (x, z) => npcCanMove(room, x, z, radius) && admission.canEnter(z, radius);
  assert.deepEqual([9.95, 10.7, 11.2, spawn.z].map(admission.heightAt), [0, -.17, -.34, -.51]);
  assert.equal(admission.steps.length, 3);
  assert.ok(findWalkRoute(spawn, approach, canMove).length);
  assert.deepEqual(findWalkRoute(spawn, room.arrival, canMove), []);
  assert.equal(admission.allowsInteraction(reception), true);
  assert.equal(admission.allowsInteraction(room.elevator), false);
  admission.setAdmitted(true);
  assert.ok(findWalkRoute(approach, room.arrival, canMove).length);
  const [playground] = room.portals;
  assert.ok(findWalkRoute(room.arrival, { x: playground.x, z: playground.z + 1.45 }, canMove).length);
  assert.equal(admission.allowsInteraction(room.elevator), true);
  const { elevator } = room;
  assert.ok(elevator.canBoard(room.arrival), 'the marked arrival point offers boarding');
  assert.ok(!elevator.canBoard(elevator.cabin), 'the prompt stays hidden inside the cabin');
  assert.ok(!elevator.canBoard({ x: elevator.x + 1.6, z: room.arrival.z }), 'the prompt requires facing the doorway');
  assert.ok(!elevator.canBoard({ x: elevator.x, z: elevator.z + 3 }), 'the prompt stays hidden farther down the aisle');
});

test('the playground and outdoor baseball portals connect walkable landings', async t => {
  canvasFixture(t);
  const floor = (await import('../ai-expo/src/floors/1f/index.js')).default;
  const { createEaglesPark } = await import('../ai-expo/src/floors/1f/eagles-park.js');
  const first = createSharedRoom('1f', floor);
  const park = createEaglesPark();
  const [outbound] = first.portals;
  const [inbound] = park.portals;
  assert.equal(outbound.destination, 'eagles-park');
  assert.equal(inbound.destination, '1f');
  assert.ok(outbound.interaction.meshes.some(mesh => mesh.name === 'ballpark-home-plate'));
  assert.ok(inbound.interaction.meshes.every(mesh => mesh.name !== 'ballpark-home-plate'));
  assert.ok(first.admission.allowsInteraction(outbound) === false);
  first.admission.setAdmitted(true);
  assert.ok(first.admission.allowsInteraction(outbound));
  assert.ok(npcCanMove(first, inbound.arrival.x, inbound.arrival.z));
  assert.ok(npcCanMove(park, outbound.arrival.x, outbound.arrival.z));
  for (const booth of park.booths) {
    assert.ok(booth.standing && booth.activity);
    const canMove = (x, z) => npcCanMove(park, x, z);
    assert.ok(findWalkRoute(outbound.arrival, { x: booth.x, z: booth.z }, canMove).length);
  }
});

test('batting has only home run and out replays and places three cheerleaders by the scoreboard', async t => {
  canvasFixture(t);
  const { createEaglesPark } = await import('../ai-expo/src/floors/1f/eagles-park.js');
  const createElement = document.createElement;
  const videos = [];
  document.createElement = tag => {
    if (tag === 'canvas') return createElement(tag);
    const node = {
      children: [], listeners: {}, isConnected: true,
      append(...children) { this.children.push(...children); },
      addEventListener(type, listener) { this.listeners[type] = listener; },
      setAttribute() {},
      animate() { return this.motion = { currentTime: 0, cancel() {} }; },
    };
    if (tag === 'video') {
      node.play = async () => {};
      node.pause = () => {};
      node.load = () => {};
      node.removeAttribute = () => {};
      videos.push(node);
    }
    return node;
  };
  const park = createEaglesPark();
  assert.equal(park.group.children.filter(child => child.name === 'eagles-cheerleader').length, 3);
  assert.ok(park.group.children.some(child => child.scale.x === 26.4 && child.scale.y === 9.06));
  const batting = park.booths.find(booth => booth.id === 'eagles-batting');

  for (const [swingTime, result] of [[950, 'home-run'], [200, 'out'], [1200, 'out'], [null, 'out']]) {
    let closed = false;
    const drill = batting.activity.render({ closeBooth() { closed = true; }, returnToSlides() {} });
    const ball = drill.children[0].children[1];
    const button = drill.children[2].children[0];
    button.listeners.click();
    if (swingTime === null) ball.motion.onfinish();
    else {
      ball.motion.currentTime = swingTime;
      button.listeners.click();
    }
    assert.ok(closed);
    assert.ok(videos.at(-1).src.endsWith(`/${result}.mp4`));
    assert.ok(park.statusMessage());
    videos.at(-1).onended();
    assert.equal(park.statusMessage(), '');
  }
});

for (const id of ['2f', '3f', '4f', '5f', 'roof']) {
  test(id + ': floor-specific crowd keeps to walkable space, sits, boards and reappears', async t => {
    canvasFixture(t);
    const floor = (await import('../ai-expo/src/floors/' + id + '/index.js')).default;
    const room = createSharedRoom(id, floor);
    assert.equal(room.visitors.length, 12);
    assert.equal(room.visitors.filter(visitor => visitor.style === 'suit').length, 5);
    if (['2f', '3f', '4f', '5f'].includes(id)) {
      const initialListeners = room.visitors.filter(visitor => visitor.phase === 'seated' && visitor.goal?.boothId);
      assert.equal(initialListeners.length, 8, 'eight listeners are seated on arrival');
      assert.ok(new Set(initialListeners.map(visitor => visitor.goal.boothId)).size >= Math.min(room.booths.length, 8));
      assert.ok(initialListeners.every(visitor => visitor.wait >= 30 && visitor.chair.visible));
    }
    const phases = new Set();
    let sawHidden = false, sawReturn = false;
    const departing = room.visitors[4];
    for (let now = 0; now <= 65000; now += 50) {
      room.update(now, { active: true, playerPosition: { x: 100, z: 100 }, reducedMotion: false });
      for (const visitor of room.visitors) {
        phases.add(visitor.phase);
        if (visitor.avatar.visible && visitor.phase !== 'boarding' && !(visitor.phase === 'seated' && visitor.goal?.audienceSeatId)) {
          assert.ok(npcCanMove(room, visitor.avatar.position.x, visitor.avatar.position.z), id + ':' + visitor.index + ':' + visitor.phase);
        }
      }
      assert.ok(room.visitors.filter(visitor => visitor.phase === 'seated' && visitor.goal?.audienceSeatId).length <= 3);
      if (['2f', '3f', '4f', '5f'].includes(id)) {
        const listeners = room.visitors.filter(visitor => visitor.goal?.boothId && ['walking', 'seated'].includes(visitor.phase));
        assert.ok(listeners.length <= 8);
        assert.equal(new Set(listeners.map(visitor => visitor.goal.boothSeatId)).size, listeners.length);
        for (const booth of room.booths) assert.ok(listeners.filter(visitor => visitor.goal.boothId === booth.id).length <= 2);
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
