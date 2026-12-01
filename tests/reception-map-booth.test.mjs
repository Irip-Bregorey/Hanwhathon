import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../ai-expo/node_modules/three/build/three.module.js';
import floor from '../ai-expo/src/floors/1f/index.js';
import { ticketActivity } from '../ai-expo/src/floors/1f/activities.js';
import { createSharedRoom } from '../ai-expo/src/shared-room.js';
import { findWalkRoute } from '../ai-expo/src/navigation.js';
import { createFloorMap } from '../ai-expo/src/floor-map.js';
import { getVisitorType, setVisitorType, receptionTicketTypes, resolveVisitorSlides } from '../ai-expo/src/visitor-ticket.js';
import { getVisitorProfile, setVisitorProfile, hasVisitorSelections } from '../ai-expo/src/visitor-profile.js';
import { placeDivisionBooths } from '../ai-expo/src/floors/2f/divisions.js';
import { activateBooth } from '../ai-expo/src/world.js';

class Element {
  constructor(tagName) { this.tagName = tagName; this.children = []; this.listeners = {}; this.style = {}; this.isConnected = true; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute() {}
  addEventListener(name, callback) { this.listeners[name] = callback; }
  focus() {}
}
const all = root => [root, ...root.children.flatMap(all)];
function setup(t) {
  const originalDocument = globalThis.document;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  t.after(() => { globalThis.document = originalDocument; if (originalStorage) Object.defineProperty(globalThis, 'sessionStorage', originalStorage); else delete globalThis.sessionStorage; });
  const values = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) } });
  const noop = () => {};
  const draw = new Proxy({ createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), measureText: text => ({ width: text.length * 10 }) }, { get: (target, key) => target[key] ?? noop });
  globalThis.document = { hidden: false, querySelector: () => null, createElement(tag) { const node = new Element(tag); if (tag === 'canvas') node.getContext = () => draw; return node; } };
}

test('ticket office opens the digital ticket, supports later edits and preserves booth personalization', t => {
  setup(t);
  const reception = floor.booths.find(b => b.id === 'reception');
  assert.equal(reception.activity, ticketActivity, 'the production floor must actually register the survey');
  assert.equal(reception.name, '매표소');
  assert.equal(reception.slides, undefined);
  assert.equal(reception.slidesByVisitorType, undefined);
  assert.equal(reception.activity.slide.title, '디지털 입장권 받기');
  assert.equal(reception.activity.slide.summary, '나만의 입장권을 발급받고 한화를 만나보세요.');
  const room = createSharedRoom('1f', floor);
  let closed = 0;
  const visitorTicket = { types: receptionTicketTypes, getType: getVisitorType, issue(id) { setVisitorType(id); room.admission.setAdmitted(true); }, getProfile: getVisitorProfile, setProfile: setVisitorProfile };
  const render = admission => reception.activity.render({ visitorTicket, admission, closeBooth() { closed++; }, returnToSlides() {} });
  let root = render(true);
  assert.equal(all(root).some(n => n.name === 'visitor-type'), false);
  all(root).find(n => n.name === 'profile-major-search').listeners.click();
  all(root).find(n => n.tagName === 'button' && n.textContent === '컴퓨터·데이터').listeners.click();
  for (const [name, value] of [['profile-roles', 'research'], ['profile-companies', 'hanwha-systems']]) {
    const input = all(root).find(n => n.name === name && n.value === value); input.checked = true; input.listeners.change();
  }
  const depth = all(root).find(n => n.name === 'profile-reading-level'); depth.value = 'intro'; depth.listeners.change();
  all(root).find(n => n.tagName === 'form').listeners.submit({ preventDefault() {} });
  assert.equal(closed, 1); assert.equal(getVisitorType(), 'jobseeker');
  assert.deepEqual(getVisitorProfile().companies, ['hanwha-systems']); assert.equal(getVisitorProfile().readingLevel, 'intro');
  const companyBooth = placeDivisionBooths().find(b => b.id === 'systems-space');
  const originalGuide = resolveVisitorSlides(companyBooth, getVisitorType())[0]; assert.match(originalGuide.title, /기초부터 쉽게/);
  root = render(false);
  const updatedDepth = all(root).find(n => n.name === 'profile-reading-level'); updatedDepth.value = 'detail'; updatedDepth.listeners.change();
  all(root).find(n => n.tagName === 'form').listeners.submit({ preventDefault() {} });
  assert.equal(getVisitorProfile().readingLevel, 'detail'); assert.equal(closed, 1);
  assert.match(resolveVisitorSlides(companyBooth, getVisitorType())[0].title, /사업·기술을 자세히/);
  assert.ok(room.admission.allowsInteraction(room.booths.find(b => b.id === 'floor-map-guide')));
});

test('the separate map booth is walkable and clickable on four sides without obstructing elevator or NPCs', t => {
  setup(t);
  const room = createSharedRoom('1f', floor); room.group.updateMatrixWorld(true);
  const map = room.booths.find(b => b.id === 'floor-map-guide');
  assert.ok(map); assert.equal(map.standing, true); assert.equal(room.booths.length, 7);
  const rightAttendant = room.group.children.filter(n => n.name === '엘리베이터 도어맨').sort((a, b) => b.position.x - a.position.x)[0];
  assert.ok(map.x > rightAttendant.position.x, 'rack is to the right of the right-hand attendant');
  assert.ok(Math.abs(map.z - rightAttendant.position.z) < .01, 'rack sits beside the attendant');
  assert.ok(map.x - rightAttendant.position.x < 2, 'rack remains next to the attendant');
  assert.ok(Math.hypot(map.x - room.elevator.x, map.z - room.elevator.z) < 6, 'beside the elevator approach');
  assert.deepEqual([room.elevator.x, room.elevator.z], [14, -9], 'PR29 elevator position');
  assert.equal(room.admission.allowsInteraction(map), false, 'map cannot bypass the admission survey');
  const canMove = (x, z) => room.canWalk(x, z, .32) && room.colliders.every(c => c.distanceToPoint(new THREE.Vector3(x, .55, z)) > .32);
  const { min, max } = map.interaction.bounds;
  assert.ok(max.x - min.x > .8 && max.x - min.x < .9 && max.z - min.z < .6 && max.y < 2, 'rack enlarged slightly while retaining a small footprint');
  const visualBounds = new THREE.Box3();
  for (const mesh of map.interaction.meshes) visualBounds.union(new THREE.Box3().setFromObject(mesh));
  assert.ok(visualBounds.max.y < 2 && visualBounds.max.x - visualBounds.min.x < 1, 'no full-size desk or overhead booth banner');
  for (const [x, z] of [[min.x - .65, map.z], [max.x + .65, map.z], [map.x, min.z - .65], [map.x, max.z + .65]]) {
    assert.ok(canMove(x, z), `walkable approach ${x}, ${z}: ${room.colliders.filter(c => c.distanceToPoint(new THREE.Vector3(x, .55, z)) <= .32).map(c => JSON.stringify({ min: c.min, max: c.max })).join('; ')}`);
    assert.ok(findWalkRoute({ x: .85, z: 6.4 }, { x, z }, canMove).length, 'reachable from restored reception');
    const origin = new THREE.Vector3(x, .6, z);
    assert.ok(new THREE.Raycaster(origin, new THREE.Vector3(map.x, .6, map.z).sub(origin).normalize()).intersectObjects(map.interaction.meshes, false).length);
  }
  for (let z = room.arrival.z; z < 8; z += .2) assert.ok(canMove(room.elevator.x, z), 'elevator corridor remains open');
  for (let now = 0; now < 120000; now += 100) {
    room.update(now, { active: true, playerPosition: { x: 14, z: 3 } });
    for (const npc of room.group.children.filter(n => n.name === '1f-interview-npc')) assert.ok(map.interaction.bounds.distanceToPoint(npc.position) > .4);
  }
});

test('empty/default-only information cannot open the exhibition; preferences plus explicit issuance are required on every entry', t => {
  setup(t);
  const reception = floor.booths.find(b => b.id === 'reception');
  let room = createSharedRoom('1f', floor); let issued = 0; let closed = 0;
  const visitorTicket = { types: receptionTicketTypes, getType: getVisitorType, getProfile: getVisitorProfile, setProfile: setVisitorProfile,
    issue(id) { if (!hasVisitorSelections(getVisitorProfile())) return false; setVisitorType(id); issued++; room.admission.setAdmitted(true); return true; } };
  const render = () => reception.activity.render({ visitorTicket, admission: true, closeBooth() { closed++; } });
  let root = render();
  const submit = () => all(root).find(n => n.tagName === 'form').listeners.submit({ preventDefault() {} });
  const locked = () => {
    assert.equal(room.admission.canEnter(8, .32), false);
    assert.equal(room.admission.allowsInteraction(room.elevator), false);
    assert.equal(room.admission.allowsInteraction(room.booths.find(b => b.id === 'floor-map-guide')), false);
    assert.equal(room.admission.allowsInteraction(room.portals[0]), false);
  };
  assert.equal(all(root).find(n => n.type === 'submit').disabled, true); submit(); locked(); assert.equal(issued, 0); assert.equal(closed, 0);
  const depth = all(root).find(n => n.name === 'profile-reading-level'); depth.value = 'detail'; depth.listeners.change();
  submit(); locked(); assert.equal(issued, 0);
  const interest = all(root).find(n => n.name === 'profile-roles' && n.value === 'research'); interest.checked = true; interest.listeners.change();
  assert.equal(all(root).find(n => n.type === 'submit').disabled, true); submit(); locked(); assert.equal(issued, 0);
  all(root).find(n => n.name === 'profile-major-search').listeners.click();
  all(root).find(n => n.tagName === 'button' && n.textContent === '컴퓨터공학').listeners.click();
  assert.equal(all(root).find(n => n.type === 'submit').disabled, true); submit(); locked(); assert.equal(issued, 0);
  const company = all(root).find(n => n.name === 'profile-companies' && n.value === 'hanwha-systems'); company.checked = true; company.listeners.change();
  assert.equal(all(root).find(n => n.type === 'submit').disabled, false); locked();
  submit(); assert.equal(issued, 1); assert.equal(closed, 1); assert.equal(room.admission.canEnter(8, .32), true); assert.equal(room.admission.allowsInteraction(room.elevator), true);
  room = createSharedRoom('1f', floor); root = render(); locked();
  all(root).find(n => n.tagName === 'button' && n.textContent === '관심 선택 초기화').listeners.click();
  assert.equal(all(root).find(n => n.type === 'submit').disabled, true); submit(); locked(); assert.equal(closed, 1);
  root = render(); locked(); submit(); assert.equal(issued, 2); assert.equal(closed, 2); assert.equal(room.admission.allowsInteraction(room.elevator), true);
});

test('clicking the rack opens the map without movement; map navigation preserves ticket and profile', async t => {
  setup(t); const room = createSharedRoom('1f', floor);
  setVisitorType('jobseeker'); setVisitorProfile({ roles: ['quality'], readingLevel: 'detail' });
  room.admission.setAdmitted(true);
  const profile = getVisitorProfile(); const requests = [];
  const position = { x: 14, z: 3 }; let root; let stopped = false; let approached;
  const map = room.booths.find(b => b.id === 'floor-map-guide');
  activateBooth(map, {
    stop() { stopped = true; },
    approach() { assert.fail('direct map click must not start approach movement'); },
    open(target) {
      assert.equal(target, map);
      root = createFloorMap('1f', position, async id => { requests.push(id); return { id, name: id, room: id === '1f' ? room : { booths: [] } }; });
    },
  });
  assert.ok(root, 'popup content is created immediately'); assert.equal(stopped, true); assert.deepEqual(position, { x: 14, z: 3 });
  const reception = room.booths.find(b => b.id === 'reception');
  activateBooth(reception, { stop() { assert.fail('regular booth keeps movement'); }, open() { assert.fail('regular booth must approach first'); }, approach(target) { approached = target; } });
  assert.equal(approached, reception);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(all(root).some(n => n.tagName === 'li' && n.textContent === '층별 안내도'));
  for (const item of root.children[0].children) { item.listeners.click(); await new Promise(resolve => setImmediate(resolve)); }
  assert.deepEqual(new Set(requests), new Set(['1f', '2f', '3f', '4f', '5f', 'roof', 'eagles-park']));
  assert.equal(getVisitorType(), 'jobseeker'); assert.deepEqual(getVisitorProfile(), profile);
});
