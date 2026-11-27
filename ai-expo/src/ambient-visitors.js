import * as THREE from 'three';
import { createAvatar } from './world.js';
import { box } from './floors/room.js';
import { findWalkRoute } from './navigation.js';

const outfits = [
  { kind: 'suit', coat: '#263b56', trousers: '#263344', skin: '#dba47c', hair: '#292621' },
  { kind: 'casual', coat: '#c67c51', trousers: '#365476', skin: '#edc5a5', hair: '#563c2b' },
  { kind: 'casual', coat: '#6d9385', trousers: '#454b58', skin: '#a46c49', hair: '#272323' },
  { kind: 'suit', coat: '#56505c', trousers: '#45404a', skin: '#f0c9a9', hair: '#332d2c' },
  { kind: 'casual', coat: '#d9bd83', trousers: '#3c5976', skin: '#c68a66', hair: '#45312a' },
];
export const visitorCount = 12;
export const lobbyVisitorCount = 30;
export const visitorCountForFloor = floorId => floorId === '1f' ? lobbyVisitorCount : visitorCount;
export const roofAudienceLimit = 3;
const listeningFloors = new Set(['2f', '3f', '4f', '5f']);

export function npcCanMove(room, x, z, radius = .3) {
  return room.canWalk(x, z, radius) && room.colliders.every(({ min, max }) => {
    const dx = Math.max(min.x - x, x - max.x, 0);
    const dz = Math.max(min.z - z, z - max.z, 0);
    return dx * dx + dz * dz >= radius * radius;
  });
}

function character(style, index) {
  const { avatar, limbs } = createAvatar(box, style.coat);
  // Replace only this visitor's materials. The shared primitive material cache
  // also belongs to the player, staff and exhibits and must not be recolored.
  const recolor = (mesh, color) => { mesh.material = mesh.material.clone(); mesh.material.color.set(color); };
  for (const mesh of avatar.children.filter(child => child.isMesh)) {
    if (mesh.position.y > 1.53 || mesh.position.z > .1 && mesh.position.y > 1.35) recolor(mesh, style.hair);
    else if (mesh.position.y > 1.3) recolor(mesh, style.skin);
    if (mesh.position.z > .2) mesh.visible = style.kind === 'casual';
  }
  for (const { leg, arm } of limbs) {
    recolor(leg.children[0], style.trousers);
    recolor(arm.children[1], style.skin);
  }
  if (style.kind === 'suit') {
    box(0, 1.09, -.199, .2, .31, .025, '#f7f2eb', avatar);
    box(0, 1.06, -.216, .055, .23, .015, index === 0 ? '#bd7351' : '#587e9b', avatar);
    for (const side of [-1, 1]) {
      const lapel = box(side * .125, 1.13, -.217, .07, .27, .018, style.coat, avatar);
      lapel.rotation.z = side * .28;
    }
  } else {
    box(0, 1.16, -.2, .22, .035, .018, '#f3e9da', avatar);
  }
  avatar.scale.setScalar([.98, .94, 1.03, .96, 1][index % 5]);
  return { avatar, limbs };
}

function visitorChair() {
  const chair = new THREE.Group();
  box(0, .33, 0, .62, .16, .64, '#596b7a', chair);
  box(0, .68, .29, .62, .67, .12, '#596b7a', chair);
  box(0, .14, 0, .16, .28, .16, '#b69064', chair);
  chair.visible = false;
  return chair;
}

export function createAmbientVisitors(room, floorId) {
  const listeningHall = listeningFloors.has(floorId);
  const canMove = (x, z) => npcCanMove(room, x, z);
  const points = [];
  const { arrival } = room;
  for (let x = -14; x <= 37; x += 3) for (let z = -10; z <= 11; z += 3) {
    if (canMove(x, z) && Math.hypot(x - arrival.x, z - arrival.z) > 2.6) points.push({ x, z });
  }
  const boothSeats = room.booths.flatMap(booth => {
    const { min, max } = booth.interaction?.bounds ?? {
      min: { x: booth.x - 1.75, z: booth.z - 1 }, max: { x: booth.x + 1.75, z: booth.z + 1 },
    };
    const positions = listeningHall ? [
      { x: booth.x - .72, z: max.z + .95 }, { x: booth.x + .72, z: max.z + .95 },
      { x: min.x - .95, z: booth.z }, { x: max.x + .95, z: booth.z },
    ] : [
      { x: booth.x, z: max.z + .95 }, { x: booth.x, z: min.z - .95 },
      { x: min.x - .95, z: booth.z }, { x: max.x + .95, z: booth.z },
    ];
    return positions.map((point, index) => ({ ...point, boothSeatId: booth.id + '-listener-' + index }))
      .filter(point => canMove(point.x, point.z)).map(point => ({ ...point,
        yaw: Math.atan2(point.x - booth.x, point.z - booth.z), boothId: booth.id }));
  });
  const audienceSeats = floorId === 'roof' ? (room.seats ?? []).filter(seat => canMove(seat.approach.x, seat.approach.z)).map(seat => ({
    x: seat.approach.x, z: seat.approach.z, seatX: seat.x, seatZ: seat.z,
    yaw: seat.yaw, audienceSeatId: seat.id,
  })) : [];
  const seats = [...audienceSeats, ...boothSeats];
  const visitors = [];
  const group = new THREE.Group();
  group.name = floorId + '-ambient-visitors';
  room.group.add(group);
  let previous;
  let liftOwner = null;
  let closing = 0;
  let audienceCapacity = roofAudienceLimit;
  let playerSeatId;
  let cursor = [...floorId].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const nearest = (target, candidates = points) => [...candidates].sort((a, b) =>
    Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z))[0];

  function stand(visitor) {
    if (visitor.phase === 'seated' && visitor.goal?.audienceSeatId) {
      visitor.avatar.position.x = visitor.goal.x;
      visitor.avatar.position.z = visitor.goal.z;
    }
    visitor.goal = null;
    visitor.chair.visible = false;
    visitor.avatar.position.y = room.footOffset ?? 0;
    for (const { leg, arm } of visitor.limbs) leg.rotation.x = arm.rotation.x = 0;
  }
  function sit(visitor, seat) {
    visitor.goal = seat;
    visitor.phase = 'seated';
    visitor.wait = listeningHall ? 30 + (visitor.index % 6) * 4 : 12 + (visitor.index % 12) * 3;
    visitor.avatar.rotation.y = seat.yaw;
    visitor.avatar.position.set(seat.seatX ?? seat.x, (room.footOffset ?? 0) - .29, seat.seatZ ?? seat.z);
    visitor.chair.position.set(seat.x, 0, seat.z);
    visitor.chair.rotation.y = seat.yaw;
    visitor.chair.visible = !seat.audienceSeatId;
    for (const { leg, arm } of visitor.limbs) { leg.rotation.x = Math.PI / 2; arm.rotation.x = .25; }
  }
  function travel(visitor, target, purpose) {
    const start = visitor.phase === 'seated' && visitor.goal?.audienceSeatId ? visitor.goal : visitor.avatar.position;
    const route = findWalkRoute(start, target, canMove);
    if (!route.length) return false;
    stand(visitor);
    visitor.route = route;
    visitor.goal = target;
    visitor.purpose = purpose;
    visitor.phase = 'walking';
    return true;
  }
  function next(visitor) {
    visitor.trip++;
    if ((visitor.index === 4 || visitor.trip % 4 === 0) && !liftOwner) {
      if (travel(visitor, { x: arrival.x, z: arrival.z + .55 }, 'elevator')) return;
    }
    const listeners = visitors.filter(other => other !== visitor && other.goal?.boothId && ['walking', 'seated'].includes(other.phase));
    const seekSeat = listeningHall ? listeners.length < 8 : visitor.index % 3 === 0 || visitor.trip % 2 === 0;
    if (seats.length && seekSeat) {
      for (let attempt = 0; attempt < seats.length; attempt++) {
        const seat = seats[(cursor++ + visitor.index) % seats.length];
        if (seat.audienceSeatId) {
          const reserved = visitors.filter(other => other !== visitor && other.goal?.audienceSeatId && ['walking', 'seated'].includes(other.phase));
          if (seat.audienceSeatId === playerSeatId || reserved.length >= audienceCapacity || reserved.some(other => other.goal.audienceSeatId === seat.audienceSeatId)) continue;
        } else if (listeningHall) {
          const atBooth = listeners.filter(other => other.goal.boothId === seat.boothId);
          if (atBooth.length >= 2 || atBooth.some(other => other.goal.boothSeatId === seat.boothSeatId)) continue;
        } else if (visitors.some(other => other !== visitor && other.goal?.boothId === seat.boothId && other.phase !== 'hidden')) continue;
        if (travel(visitor, seat, 'booth')) return;
      }
    }
    for (let attempt = 0; attempt < Math.min(points.length, 12); attempt++) {
      if (travel(visitor, points[(cursor++ * 7 + visitor.index) % points.length], 'wander')) return;
    }
    visitor.phase = 'idle';
    visitor.wait = 4;
  }
  const anchors = [{ x: -6, z: 4 }, { x: 2, z: 8 }, { x: 7, z: 1 }, { x: -3, z: -6 }, { x: 10, z: -4 },
    { x: -12, z: 1 }, { x: -7, z: 9 }, { x: 8, z: 8 }, { x: -8, z: -9 },
    { x: 0, z: -4 }, { x: 10, z: 3 }, { x: -2, z: 10 }];
  if (floorId === '1f') anchors.push(
    ...[-10, -4, 2, 8, 14].flatMap(x => [{ x, z: -7 }, { x, z: 6 }]),
    ...[23, 27, 31, 35].flatMap(x => [{ x, z: -5 }, { x, z: 6 }]),
  );
  Array.from({ length: visitorCountForFloor(floorId) }, (_, index) => outfits[index % outfits.length]).forEach((style, index) => {
    const spawn = nearest(anchors[index], points.filter(point =>
      (floorId !== '1f' || (anchors[index].x > 19 ? point.x > 20 : point.x < 18)) && visitors.every(other =>
      Math.hypot(other.avatar.position.x - point.x, other.avatar.position.z - point.z) > 1.3)));
    if (!spawn) return;
    const { avatar, limbs } = character(style, index);
    const chair = visitorChair();
    avatar.name = floorId + '-visitor-' + index + '-' + style.kind;
    avatar.position.set(spawn.x, room.footOffset ?? 0, spawn.z);
    group.add(avatar, chair);
    visitors.push({ index, style: style.kind, avatar, limbs, chair, phase: 'idle',
      route: [], wait: floorId === '1f' ? 1 + (index % 8) * .6 : 1 + index * 1.4,
      trip: 0, walkPhase: index, speed: .95 + (index % 12) * .08, yieldTime: 0 });
  });
  if (audienceSeats.length) {
    for (let index = 0; index < Math.min(roofAudienceLimit, visitors.length, audienceSeats.length); index++) sit(visitors[index], audienceSeats[index * 2 % audienceSeats.length]);
  } else if (listeningHall) {
    const initialSeats = [];
    // First fill different booths, then add a second listener at smaller halls.
    for (let round = 0; round < 2; round++) for (const booth of room.booths) {
      const seat = boothSeats.filter(seat => seat.boothId === booth.id)[round];
      if (seat) initialSeats.push(seat);
    }
    const listeners = visitors.filter(visitor => visitor.index !== 4).slice(0, 8);
    listeners.forEach((visitor, index) => { if (initialSeats[index]) sit(visitor, initialSeats[index]); });
  } else if (visitors[0] && seats[0]) sit(visitors[0], seats[0]);

  function update(now, context = {}) {
    const dt = previous === undefined ? 0 : Math.max(0, Math.min((now - previous) / 1000, .05));
    previous = now;
    playerSeatId = context.audienceSeatId;
    audienceCapacity = roofAudienceLimit - (playerSeatId ? 1 : 0);
    const reserved = visitors.filter(visitor => visitor.goal?.audienceSeatId && ['walking', 'seated'].includes(visitor.phase));
    for (const visitor of reserved.filter(visitor => visitor.goal.audienceSeatId === playerSeatId)) {
      stand(visitor); visitor.phase = 'idle'; visitor.wait = 3;
    }
    const remaining = visitors.filter(visitor => visitor.goal?.audienceSeatId && ['walking', 'seated'].includes(visitor.phase));
    for (const visitor of remaining.slice(audienceCapacity)) { stand(visitor); visitor.phase = 'idle'; visitor.wait = 3; }
    if (context.elevatorRiding && liftOwner) {
      liftOwner.phase = 'hidden'; liftOwner.wait = 12; liftOwner.avatar.visible = false;
      liftOwner = null;
      closing = 0;
      room.elevator.setAmbientOpening?.(0);
    }
    if (context.active === false || context.reducedMotion || globalThis.document?.hidden) return;
    if (!liftOwner && closing > 0) {
      closing = Math.max(0, closing - dt * 2);
      room.elevator.setAmbientOpening?.(closing);
    }
    const player = context.playerPosition;
    for (const visitor of visitors) {
      const { avatar } = visitor;
      const nearPlayer = player && Math.hypot(avatar.position.x - player.x, avatar.position.z - player.z) < 1.05;
      if (visitor.phase === 'hidden') {
        visitor.wait -= dt;
        if (visitor.wait <= 0) {
          const spawn = nearest(anchors[visitor.index]);
          if (!spawn || player && Math.hypot(spawn.x - player.x, spawn.z - player.z) < 1.5) continue;
          avatar.position.set(spawn.x, room.footOffset ?? 0, spawn.z);
          avatar.visible = true;
          visitor.phase = 'idle'; visitor.wait = 2;
        }
        continue;
      }
      if (visitor.phase === 'boarding') {
        visitor.wait += dt;
        room.elevator.setAmbientOpening?.(Math.min(visitor.wait * 2, 1));
        if (visitor.wait > .6) {
          const goal = room.elevator.cabin;
          const dx = goal.x - avatar.position.x, dz = goal.z - avatar.position.z;
          const distance = Math.hypot(dx, dz);
          if (distance < .08) {
            avatar.visible = false; visitor.phase = 'hidden'; visitor.wait = 15 + visitor.index * 2;
            closing = 1; liftOwner = null;
          } else {
            const step = Math.min(distance, dt * 1.3);
            avatar.position.x += dx / distance * step; avatar.position.z += dz / distance * step;
            avatar.rotation.y = Math.atan2(-dx, -dz);
            pose(visitor, step);
          }
        }
        continue;
      }
      if (nearPlayer) {
        if (visitor.phase === 'seated') { stand(visitor); visitor.phase = 'idle'; visitor.wait = 0; }
        // Visitors are not player colliders. Step away where possible instead
        // of trapping the player near a booth or occupying the interaction UI.
        const dx = avatar.position.x - player.x, dz = avatar.position.z - player.z;
        const distance = Math.hypot(dx, dz) || 1;
        const x = avatar.position.x + (dx / distance || .7) * dt;
        const z = avatar.position.z + dz / distance * dt;
        if (canMove(x, z)) { avatar.position.x = x; avatar.position.z = z; visitor.route = []; visitor.phase = 'idle'; visitor.wait = .5; }
        continue;
      }
      if (visitor.phase === 'seated' || visitor.phase === 'idle') {
        visitor.wait -= dt;
        if (visitor.wait <= 0) next(visitor);
        continue;
      }
      if (visitor.phase !== 'walking') continue;
      const goal = visitor.route[0];
      if (!goal) {
        if (visitor.purpose === 'booth') sit(visitor, visitor.goal);
        else if (visitor.purpose === 'elevator' && !liftOwner && closing === 0 && !context.elevatorRiding &&
          (!player || Math.hypot(player.x - arrival.x, player.z - arrival.z) > 2.5)) {
          liftOwner = visitor; visitor.phase = 'boarding'; visitor.wait = 0;
        } else { stand(visitor); visitor.phase = 'idle'; visitor.wait = 3 + (floorId === '1f' ? visitor.index % 6 : visitor.index); }
        continue;
      }
      const dx = goal.x - avatar.position.x, dz = goal.z - avatar.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < .025) { visitor.route.shift(); continue; }
      const step = Math.min(distance, visitor.speed * dt);
      const x = avatar.position.x + dx / distance * step, z = avatar.position.z + dz / distance * step;
      const occupied = visitors.some(other => other !== visitor && other.avatar.visible &&
        other.index < visitor.index && Math.hypot(x - other.avatar.position.x, z - other.avatar.position.z) < .7);
      if (occupied) {
        visitor.yieldTime += dt;
        if (visitor.yieldTime > 2) { visitor.phase = 'idle'; visitor.wait = .5; visitor.yieldTime = 0; }
        continue;
      }
      if (!canMove(x, z)) { visitor.phase = 'idle'; visitor.wait = .5; continue; }
      avatar.position.x = x; avatar.position.z = z;
      const yaw = Math.atan2(-dx, -dz);
      avatar.rotation.y += Math.atan2(Math.sin(yaw - avatar.rotation.y), Math.cos(yaw - avatar.rotation.y)) * Math.min(dt * 9, 1);
      pose(visitor, step);
    }
  }
  function pose(visitor, distance) {
    visitor.walkPhase += distance * 5;
    for (const { leg, arm, sign } of visitor.limbs) {
      leg.rotation.x = Math.sin(visitor.walkPhase) * sign * .4;
      arm.rotation.x = -leg.rotation.x * .75;
    }
  }
  return { visitors, group, update, leave() { previous = undefined; closing = 0; room.elevator.setAmbientOpening?.(0); } };
}
