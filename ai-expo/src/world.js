import * as THREE from 'three';
import { createGuideRobot } from './guide-robot.js';
import { clearWalkPath, findWalkRoute } from './navigation.js';
import { AvatarVisual, presetAppearance } from './avatar.js';
import { readAppearance } from './avatar-profile.js';

export function createAvatar(box, coat = '#ff6a13', preset = 'classic', appearance = presetAppearance(preset, coat)) {
  const fallback = new THREE.Group();
  box(0, 0.96, 0, 0.56, 0.63, 0.38, coat, fallback);
  box(0, 0.76, 0, 0.57, 0.085, 0.39, '#dceeff', fallback);
  box(0, 1.42, -0.018, 0.35, 0.38, 0.32, '#e6b28a', fallback);
  box(0, 1.61, -0.015, 0.39, 0.16, 0.36, '#33382e', fallback);
  box(0, 1.48, 0.144, 0.37, 0.22, 0.08, '#33382e', fallback);
  box(0, 1.02, 0.215, 0.3, 0.38, 0.12, '#243859', fallback);
  const limbs = [];
  for (const sign of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sign * 0.34, 1.22, 0);
    fallback.add(arm);
    box(0, -0.22, 0, 0.17, 0.47, 0.23, coat, arm);
    box(0, -0.46, 0, 0.15, 0.13, 0.19, '#e6b28a', arm);
    const leg = new THREE.Group();
    leg.position.set(sign * 0.15, 0.69, 0);
    fallback.add(leg);
    box(0, -0.29, 0, 0.21, 0.53, 0.26, '#555b51', leg);
    box(0, -0.61, -0.047, 0.23, 0.16, 0.35, '#353931', leg);
    limbs.push({ sign, arm, leg });
  }

  const avatar = new AvatarVisual(fallback, limbs);
  const appearanceReady = avatar.setAppearance(appearance);
  return { avatar, limbs, appearanceReady };
}

// Direct-open exhibits keep the player's position; regular booths retain approach movement.
export function activateBooth(booth, { open, approach, stop }) {
  if (!booth) return false;
  if (booth.openOnClick && open) { stop(); open(booth); }
  else approach(booth);
  return true;
}

export function createWorld(canvas, box, onPosition, onBoothApproach, onAdoptionHelp, onBoothActivate) {
  const motionPreference = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const scene = new THREE.Scene();
  const indoorBackground = new THREE.Color('#101b2b');
  scene.background = indoorBackground;
  scene.add(new THREE.HemisphereLight('#e6f4ff', '#71869b', 2));
  const light = new THREE.DirectionalLight('#e2f4ff', 2);
  light.position.set(2, 8, 4);
  scene.add(light);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 70);
  const { avatar, limbs, appearanceReady: avatarReady } = createAvatar(box, undefined, undefined, readAppearance());
  scene.add(avatar);
  let room;
  let companion;
  let companionDeparture;
  let companionHidden = false;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let active = false;
  const radius = .32;
  const picker = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundHit = new THREE.Vector3();
  const marker = new THREE.Mesh(new THREE.RingGeometry(.24, .32, 32),
    new THREE.MeshBasicMaterial({ color: '#ff6a13', side: THREE.DoubleSide }));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);
  let route = [];
  let hoveredTarget = null;
  const chair = new THREE.Group();
  box(0, .33, 0, .62, .16, .64, '#233d59', chair);
  box(0, .68, .29, .62, .67, .12, '#233d59', chair);
  box(0, .14, 0, .16, .28, .16, '#b69064', chair);
  chair.visible = false;
  scene.add(chair);
  let seatingAnimation;
  let boothView;
  let audienceSeat;
  let pendingSeat;
  let elevatorRide;
  let insideElevator = false;
  const look = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const cameraAnchor = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  let orbitYaw = 0;
  let orbitPitch = .37;
  let zoom = 1;
  let activePointer = null;
  let dragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let facing = 0;
  let walkPhase = 0;
  let stride = 0;

  function canMove(x, z) {
    const withinFloor = room.canWalk ? room.canWalk(x, z, radius) :
      Math.abs(x) + radius <= 12 && Math.abs(z) + radius <= 10; // Legacy floors are 24 × 20.
    return withinFloor && (room.admission?.canEnter(z, radius) ?? true) && room.colliders.every(({ min, max }) => {
      const nearestX = THREE.MathUtils.clamp(x, min.x, max.x);
      const nearestZ = THREE.MathUtils.clamp(z, min.z, max.z);
      return (nearestX - x) ** 2 + (nearestZ - z) ** 2 >= radius ** 2;
    });
  }

  function walkHeight(z) {
    return room.admission?.heightAt(z) ?? 0;
  }

  function avoidBuilding(position) {
    direction.subVectors(position, cameraAnchor);
    let distance = direction.length();
    ray.set(cameraAnchor, direction.normalize());
    for (const obstacle of room.colliders) {
      if (insideElevator && obstacle === room.elevator.barrier) continue;
      const intersection = ray.intersectBox(obstacle, hit);
      if (intersection) distance = Math.min(distance, cameraAnchor.distanceTo(hit) - .16);
    }
    ray.at(Math.max(.13, distance), position);
  }

  function clearRoute() {
    pendingSeat = null;
    route = [];
    marker.visible = false;
  }

  function findRoute(goal) {
    return findWalkRoute(avatar.position, goal, canMove);
  }

  function setPointerRay(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set(2 * (event.clientX - bounds.left) / bounds.width - 1,
      1 - 2 * (event.clientY - bounds.top) / bounds.height);
    if (Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1) return false;
    picker.setFromCamera(pointer, camera);
    return true;
  }

  function targetUnderPointer() {
    let nearest = Infinity;
    let selected = null;
    for (const target of [room.elevator, ...(room.portals ?? []), ...(room.booths ?? []), ...(room.seats ?? []), ...(room.adoption ? [room.adoption.npc] : [])]) {
      if (!target?.interaction || room.admission?.allowsInteraction(target) === false) continue;
      const [intersection] = picker.intersectObjects(target === room.adoption?.npc
        ? target.interaction.meshes.filter(mesh => mesh.visible) : target.interaction.meshes, false);
      if (!intersection) continue;
      const distance = intersection.distance ** 2;
      if (distance < nearest) { nearest = distance; selected = target; }
    }
    if (selected && room.colliders.some(obstacle => picker.ray.intersectBox(obstacle, hit)
      && picker.ray.origin.distanceToSquared(hit) < nearest - .01)) return null;
    return selected;
  }

  function hoverTarget(target) {
    if (hoveredTarget === target) return;
    hoveredTarget?.interaction.setHovered(false);
    hoveredTarget = target;
    hoveredTarget?.interaction.setHovered(true);
    canvas.classList.toggle('booth-hover', Boolean(target));
  }

  function approachBooth(booth) {
    const { min, max } = booth.interaction.bounds;
    const { x, z } = avatar.position;
    const nearX = THREE.MathUtils.clamp(x, min.x, max.x);
    const nearZ = THREE.MathUtils.clamp(z, min.z, max.z);
    const candidates = [
      { x: min.x - .65, z: nearZ }, { x: max.x + .65, z: nearZ },
      { x: nearX, z: min.z - .65 }, { x: nearX, z: max.z + .65 },
    ];
    const distance = point => Math.hypot(point.x - x, point.z - z);
    candidates.sort((a, b) => distance(a) - distance(b));
    for (const point of candidates) {
      if (!canMove(point.x, point.z)) continue;
      const path = findRoute(point);
      if (!path.length) continue;
      clearRoute();
      route = path;
      onBoothApproach?.(booth);
      return true;
    }
    return false;
  }

  function resetSeatPose() {
    seatingAnimation = null;
    avatar.position.y = walkHeight(avatar.position.z) + (room.footOffset ?? 0);
    for (const { leg, arm } of limbs) {
      leg.rotation.x = 0;
      arm.rotation.x = 0;
    }
  }

  function leaveAudienceSeat() {
    if (!audienceSeat) return;
    const { x, z } = audienceSeat.approach;
    audienceSeat = null;
    avatar.position.x = x;
    avatar.position.z = z;
    resetSeatPose();
  }

  function takeAudienceSeat(seat) {
    pendingSeat = null;
    audienceSeat = seat;
    avatar.position.x = seat.x;
    avatar.position.z = seat.z;
    facing = avatar.rotation.y = orbitYaw = seat.yaw;
    orbitPitch = .18;
    seatingAnimation = { elapsed: 0 };
  }

  function moveToPointer(event) {
    if (!setPointerRay(event)) return;
    const target = targetUnderPointer();
    if (target && target === room.adoption?.npc) { onAdoptionHelp?.(); return; }
    const sameSeat = target && target === audienceSeat;
    leaveAudienceSeat();
    if (sameSeat) return;
    if (room.seats?.includes(target)) {
      const path = findRoute(target.approach);
      if (path.length) {
        clearRoute();
        route = path;
        pendingSeat = target;
      }
      return;
    }
    if (target && target === room.elevator) {
      const path = findRoute(room.arrival);
      if (path.length) { clearRoute(); route = path; }
      return;
    }
    if (activateBooth(target, { open: onBoothActivate, approach: approachBooth, stop: clearRoute })) return;
    const hitLevel = picker.ray.intersectPlane(ground, groundHit) && walkHeight(groundHit.z) === 0;
    if (room.admission) {
      const [step] = picker.intersectObjects(room.admission.steps, false);
      if (step && (!hitLevel || step.distance < picker.ray.origin.distanceTo(groundHit))) groundHit.copy(step.point);
      else if (!hitLevel) return;
    } else if (!hitLevel) return;
    if (!canMove(groundHit.x, groundHit.z)) return;
    for (const obstacle of room.colliders) {
      if (picker.ray.intersectBox(obstacle, hit) &&
        picker.ray.origin.distanceToSquared(hit) < picker.ray.origin.distanceToSquared(groundHit)) return;
    }
    const nextRoute = findRoute({ x: groundHit.x, z: groundHit.z });
    if (!nextRoute.length) return;
    clearRoute();
    route = nextRoute;
    marker.position.set(groundHit.x, walkHeight(groundHit.z) + .035, groundHit.z);
    marker.visible = true;
  }

  function updateCamera() {
    if (boothView) {
      camera.position.copy(boothView.eye);
      camera.lookAt(boothView.target);
      return;
    }
    const distance = (camera.aspect < 0.8 ? 6.0 : 4.9) * zoom;
    const horizontalDistance = Math.cos(orbitPitch) * distance;
    const offset = 0.85;
    const rise = Math.sin(orbitPitch) * (distance + 0.55);
    const { x, z } = avatar.position;
    look.set(x - Math.sin(orbitYaw) * offset, 1.1 + walkHeight(z), z - Math.cos(orbitYaw) * offset);
    // Shorten the camera arm along its line of sight so obstacles never rotate the view.
    cameraAnchor.set(x, look.y + rise * offset / (horizontalDistance + offset), z);
    desired.set(
      x + Math.sin(orbitYaw) * horizontalDistance,
      look.y + rise,
      z + Math.cos(orbitYaw) * horizontalDistance,
    );
    avoidBuilding(desired);
    camera.position.copy(desired);
    camera.lookAt(look);
  }

  function updatePlayer(dt) {
    let moved = 0;
    const { position } = avatar;
    let remaining = 4.2 * dt;
    while (route.length && remaining > 0) {
      const [goal] = route;
      const dx = goal.x - position.x;
      const dz = goal.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 1e-6) { route.shift(); continue; }
      const step = Math.min(remaining, distance);
      position.x += dx * step / distance;
      position.z += dz * step / distance;
      position.y = walkHeight(position.z) + (room.footOffset ?? 0);
      moved += step;
      remaining -= step;
      if (step === distance) route.shift();
      const target = Math.atan2(-dx, -dz);
      const delta = Math.atan2(Math.sin(target - facing), Math.cos(target - facing));
      facing += delta * (1 - Math.exp(-12 * dt));
      avatar.rotation.y = facing;
    }
    if (!route.length) marker.visible = false;
    walkPhase += moved * 2.7;
    stride = THREE.MathUtils.lerp(stride, moved > 0 ? 0.55 : 0, 1 - Math.exp(-15 * dt));
    for (const { sign, arm, leg } of limbs) {
      leg.rotation.x = Math.sin(walkPhase) * sign * stride;
      arm.rotation.x = -leg.rotation.x * 0.82;
    }
  }

  function updateSeating(dt) {
    if (!seatingAnimation) return;
    seatingAnimation.elapsed += dt;
    const progress = THREE.MathUtils.smoothstep(seatingAnimation.elapsed, 0, .26);
    avatar.position.y = walkHeight(avatar.position.z) + (room.footOffset ?? 0) - .29 * progress;
    for (const { leg, arm } of limbs) {
      leg.rotation.x = Math.PI / 2 * progress;
      arm.rotation.x = .25 * progress;
    }
    if (progress === 1) {
      const { onComplete } = seatingAnimation;
      seatingAnimation = null;
      onComplete?.();
    }
  }

  function updateElevatorRide(dt) {
    const ride = elevatorRide;
    ride.elapsed += dt;
    const { elevator } = room;
    const straighten = THREE.MathUtils.smoothstep(ride.elapsed, 0, .38);
    orbitYaw = ride.startYaw * (1 - straighten);
    const gesture = THREE.MathUtils.smoothstep(ride.elapsed, 0, .48);
    const opening = THREE.MathUtils.smoothstep(ride.elapsed, .18, .76);
    elevator.setEscort(gesture, opening);
    if (!route.length && opening === 1 && !ride.boarding) {
      route = [elevator.cabin];
      ride.boarding = true;
      insideElevator = true;
    }
    updatePlayer(dt);
    if (ride.boarding && !route.length) {
      elevatorRide = null;
      ride.finish();
    }
  }



  function resize() {
    camera.aspect = canvas.clientWidth / Math.max(canvas.clientHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  }

  addEventListener('resize', resize, { signal });
  canvas.addEventListener('keydown', event => {
    if (active && event.key === 'Escape') leaveAudienceSeat();
  }, { signal });
  canvas.addEventListener('pointerdown', (event) => {
    if (!active || event.button !== 0 || activePointer !== null) return;
    activePointer = event.pointerId;
    dragging = false;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    canvas.setPointerCapture(activePointer);
  }, { signal });
  canvas.addEventListener('pointermove', (event) => {
    if (!active || !room) return;
    if (activePointer === null) {
      hoverTarget(setPointerRay(event) ? targetUnderPointer() : null);
      return;
    }
    if (activePointer !== event.pointerId) return;
    if (!dragging && Math.hypot(event.clientX - lastPointerX, event.clientY - lastPointerY) < 6) return;
    dragging = true;
    hoverTarget(null);
    canvas.classList.add('dragging');
    orbitYaw -= (event.clientX - lastPointerX) * 0.006;
    orbitPitch = THREE.MathUtils.clamp(orbitPitch + (event.clientY - lastPointerY) * 0.005, 0.16, 0.68);
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
  }, { signal });
  canvas.addEventListener('pointerleave', () => hoverTarget(null), { signal });
  canvas.addEventListener('pointerup', (event) => {
    if (active && room && activePointer === event.pointerId && !dragging &&
      Math.hypot(event.clientX - lastPointerX, event.clientY - lastPointerY) < 6) moveToPointer(event);
  }, { signal });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (activePointer !== event.pointerId) return;
    activePointer = null;
    canvas.classList.remove('dragging');
  }, { signal });
  canvas.addEventListener('wheel', (event) => {
    if (!active || event.ctrlKey) return;
    event.preventDefault();
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    zoom = THREE.MathUtils.clamp(zoom * Math.exp(event.deltaY * scale * .0015), .55, 2.2);
  }, { passive: false, signal });


  resize();
  let previous = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(Math.max((now - previous) / 1000, 0), .05);
    previous = now;
    if (!room) return;
    if (elevatorRide) updateElevatorRide(dt);
    else if (active && !audienceSeat) updatePlayer(dt);
    if (pendingSeat && !route.length) takeAudienceSeat(pendingSeat);
    updateSeating(dt);
    if (companion && !companionHidden) {
      if (elevatorRide || insideElevator) companion.robot.visible = false;
      else if (companionDeparture) {
        const { position } = companion.robot;
        position.z = Math.min(companionDeparture.exitZ, position.z + 2.8 * dt);
        if (position.z === companionDeparture.exitZ) companionDeparture = undefined;
      } else {
        companion.update(avatar.position, facing, dt);
        companion.robot.position.y = walkHeight(companion.robot.position.z);
      }
    }
    for (const booth of room.booths ?? []) booth.interaction?.update(now);
    for (const portal of room.portals ?? []) portal.interaction.update(now, motionPreference?.matches);
    room.update?.(now, { playerPosition: avatar.position, active,
      audienceSeatId: audienceSeat?.id,
      elevatorRiding: Boolean(elevatorRide),
      reducedMotion: Boolean(motionPreference?.matches) });
    updateCamera();
    const firstPerson = room.view?.(camera, avatar.position,
      active && (room.admission?.allowsInteraction(room.elevator) ?? true),
      seatingAnimation ? null : audienceSeat) === true;
    avatar.idle(now, !route.length && stride < .01 && !motionPreference?.matches);
    const avatarVisible = avatar.visible;
    if (firstPerson) avatar.visible = false;
    renderer.render(scene, camera);
    avatar.visible = avatarVisible;
    if (active) onPosition(avatar.position, route.length > 0);
  });

  return {
    avatarReady,
    setAvatarAppearance: config => avatar.setAppearance(config),
    approachExhibit(booth) {
      leaveAudienceSeat();
      approachBooth(booth);
    },
    approachElevator() {
      leaveAudienceSeat();
      const nextRoute = findRoute(room.arrival);
      if (nextRoute.length) { clearRoute(); route = nextRoute; }
    },
    approachBooth,
    dispose() {
      lifetime.abort();
      renderer.setAnimationLoop(null);
      room?.leave?.();
      companion?.dispose();
      renderer.dispose();
    },
    setCompanion(character, hidden, departure) {
      if (!companion) {
        companion = createGuideRobot(canMove, (from, to) => clearWalkPath(from, to, canMove), character);
        companion.robot.userData.character = character.id;
        scene.add(companion.robot);
      }
      companionHidden = hidden;
      companionDeparture = hidden ? undefined : departure;
      companion.robot.visible = false;
      if (companionDeparture) {
        companion.robot.position.set(departure.x, .03, departure.z);
        companion.robot.rotation.y = Math.PI;
        companion.robot.visible = true;
      } else if (!hidden && room && !insideElevator && !elevatorRide) {
        companion.update(avatar.position, facing, 0, true);
      }
    },
    enterElevator(reducedMotion) {
      const { elevator, arrival } = room;
      leaveAudienceSeat();
      if (reducedMotion) {
        elevator.setEscort(1, 1);
        insideElevator = true;
        avatar.position.set(elevator.cabin.x, room.footOffset ?? 0, elevator.cabin.z);
        orbitYaw = facing = avatar.rotation.y = 0;
        return Promise.resolve();
      }
      const approach = findRoute(arrival);
      const alreadyAtArrival = Math.hypot(avatar.position.x - arrival.x, avatar.position.z - arrival.z) < .15;
      if (!approach.length && !alreadyAtArrival) return Promise.reject(new Error('엘리베이터 입구로 이동할 수 없습니다.'));
      route = approach;
      return new Promise(finish => {
        elevatorRide = { elapsed: 0, startYaw: Math.atan2(Math.sin(orbitYaw), Math.cos(orbitYaw)), finish };
      });
    },
    exitElevator() {
      if (!insideElevator) return;
      const { x, z } = room.arrival;
      insideElevator = false;
      room.elevator.setEscort(0, 0);
      avatar.position.set(x, walkHeight(z) + (room.footOffset ?? 0), z);
      orbitYaw = facing = avatar.rotation.y = room.arrivalYaw ?? Math.PI;
    },
    setActive(value) {
      active = value;
      if (!value) { clearRoute(); hoverTarget(null); }
    },
    setSeated(booth, onComplete) {
      seatingAnimation = null;
      chair.visible = Boolean(booth);
      if (booth) {
        const { x, z } = avatar.position;
        facing = Math.atan2(x - booth.x, z - booth.z);
        avatar.rotation.y = chair.rotation.y = facing;
        chair.position.set(x, walkHeight(z), z);
        seatingAnimation = { elapsed: 0, onComplete };
        return;
      }
      resetSeatPose();
    },
    setBoothView(booth) {
      boothView = undefined;
      avatar.visible = !booth;
      if (booth) {
        const { min, max } = booth.interaction.bounds;
        const { x, z } = avatar.position;
        const centerX = (min.x + max.x) / 2;
        const centerZ = (min.z + max.z) / 2;
        const sideX = x < min.x ? min.x - .52 : x > max.x ? max.x + .52 : undefined;
        const sideZ = z < min.z ? min.z - .52 : z > max.z ? max.z + .52 : undefined;
        const alongX = sideX !== undefined && (sideZ === undefined || Math.abs(x - sideX) < Math.abs(z - sideZ));
        const eyeX = alongX ? sideX : centerX;
        const eyeZ = alongX ? centerZ : sideZ ?? max.z + .52;
        const height = walkHeight(eyeZ);
        boothView = {
          eye: new THREE.Vector3(eyeX, height + 1.28, eyeZ),
          target: new THREE.Vector3(centerX, height + 1.28 + .12, centerZ),
        };
      }
      updateCamera();
    },
    setRoom(next, arriving, entry) {
      clearRoute();
      hoverTarget(null);
      seatingAnimation = null;
      boothView = undefined;
      avatar.visible = true;
      audienceSeat = null;
      chair.visible = false;
      elevatorRide = null;
      insideElevator = false;
      room?.elevator?.setEscort?.(0, 0);
      room?.leave?.();
      if (room) scene.remove(room.group);
      room = next;
      scene.background = room.background ?? indoorBackground;
      scene.add(room.group);
      const { x, z } = entry ?? (arriving ? (room.arrival ?? room.elevator) : room.spawn);
      avatar.position.set(x, walkHeight(z) + (next.footOffset ?? 0), z);
      orbitYaw = entry?.yaw ?? (arriving ? (next.arrivalYaw ?? 0) : 0);
      orbitPitch = entry?.pitch ?? (arriving ? (next.arrivalPitch ?? .37) : .37);
      facing = orbitYaw;
      stride = 0;
      avatar.rotation.y = facing;
      companionDeparture = undefined;
      if (!companionHidden) companion?.update(avatar.position, facing, 0, true);
      updateCamera();
      renderer.render(scene, camera);
      onPosition(avatar.position);
    },
  };
}
