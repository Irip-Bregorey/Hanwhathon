import * as THREE from 'three';
export function createAvatar(box, coat = '#397bc5') {
  const avatar = new THREE.Group();


  box(0, 0.96, 0, 0.56, 0.63, 0.38, coat, avatar);
  box(0, 0.76, 0, 0.57, 0.085, 0.39, '#dceeff', avatar);
  box(0, 1.42, -0.018, 0.35, 0.38, 0.32, '#e6b28a', avatar);
  box(0, 1.61, -0.015, 0.39, 0.16, 0.36, '#33382e', avatar);
  box(0, 1.48, 0.144, 0.37, 0.22, 0.08, '#33382e', avatar);
  box(0, 1.02, 0.215, 0.3, 0.38, 0.12, '#243859', avatar);
  const limbs = [];
  for (const sign of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sign * 0.34, 1.22, 0);
    avatar.add(arm);
    box(0, -0.22, 0, 0.17, 0.47, 0.23, coat, arm);
    box(0, -0.46, 0, 0.15, 0.13, 0.19, '#e6b28a', arm);
    const leg = new THREE.Group();
    leg.position.set(sign * 0.15, 0.69, 0);
    avatar.add(leg);
    box(0, -0.29, 0, 0.21, 0.53, 0.26, '#555b51', leg);
    box(0, -0.61, -0.047, 0.23, 0.16, 0.35, '#353931', leg);
    limbs.push({ sign, arm, leg });
  }

  return { avatar, limbs };
}

export function createWorld(canvas, box, onPosition) {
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
  const { avatar, limbs } = createAvatar(box);
  scene.add(avatar);
  let room;
  let active = false;
  const radius = .32;
  const keys = new Set();
  const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
  const look = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const cameraAnchor = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  let orbitYaw = 0;
  let orbitPitch = .37;
  let activePointer = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let facing = 0;
  let walkPhase = 0;
  let stride = 0;

  function canMove(x, z) {
    return (!room.canWalk || room.canWalk(x, z, radius)) && room.colliders.every(({ min, max }) => {
      const nearestX = THREE.MathUtils.clamp(x, min.x, max.x);
      const nearestZ = THREE.MathUtils.clamp(z, min.z, max.z);
      return (nearestX - x) ** 2 + (nearestZ - z) ** 2 >= radius ** 2;
    });
  }

  function avoidBuilding(position) {
    direction.subVectors(position, cameraAnchor);
    let distance = direction.length();
    ray.set(cameraAnchor, direction.normalize());
    for (const obstacle of room.colliders) {
      const intersection = ray.intersectBox(obstacle, hit);
      if (intersection) distance = Math.min(distance, cameraAnchor.distanceTo(hit) - .16);
    }
    ray.at(Math.max(.13, distance), position);
  }

    function pressed(first, second) {
    return Number(keys.has(first) || keys.has(second));
  }

  function updateCamera() {
    const distance = camera.aspect < 0.8 ? 6.0 : 4.9;
    const horizontalDistance = Math.cos(orbitPitch) * distance;
    const offset = 0.85;
    const rise = Math.sin(orbitPitch) * (distance + 0.55);
    const { x, z } = avatar.position;
    look.set(x - Math.sin(orbitYaw) * offset, 1.1, z - Math.cos(orbitYaw) * offset);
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
    const right = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft');
    const back = pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp');
    let moved = 0;
    if (right || back) {
      const dx = Math.cos(orbitYaw) * right + Math.sin(orbitYaw) * back;
      const dz = Math.cos(orbitYaw) * back - Math.sin(orbitYaw) * right;
      const { position } = avatar;
      const step = (4.2 * dt) / Math.hypot(right, back);
      const x = position.x + dx * step;
      const z = position.z + dz * step;
      if (canMove(x, position.z)) {
        position.x = x;
        moved += Math.abs(dx * step);
      }
      if (canMove(position.x, z)) {
        position.z = z;
        moved += Math.abs(dz * step);
      }
      const target = Math.atan2(-dx, -dz);
      const delta = Math.atan2(Math.sin(target - facing), Math.cos(target - facing));
      facing += delta * (1 - Math.exp(-12 * dt));
      avatar.rotation.y = facing;
    }
    walkPhase += moved * 2.7;
    stride = THREE.MathUtils.lerp(stride, moved > 0 ? 0.55 : 0, 1 - Math.exp(-15 * dt));
    for (const { sign, arm, leg } of limbs) {
      leg.rotation.x = Math.sin(walkPhase) * sign * stride;
      arm.rotation.x = -leg.rotation.x * 0.82;
    }
  }



  function resize() {
    camera.aspect = canvas.clientWidth / Math.max(canvas.clientHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  }

    addEventListener('resize', resize);
  addEventListener('keydown', (event) => {
    if (active && movementKeys.has(event.code) && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      keys.add(event.code);
    }
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => keys.clear());
  canvas.addEventListener('pointerdown', (event) => {
    if (!active || event.button !== 0 || activePointer !== null) return;
    activePointer = event.pointerId;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    canvas.setPointerCapture(activePointer);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (activePointer !== event.pointerId) return;
    orbitYaw -= (event.clientX - lastPointerX) * 0.006;
    orbitPitch = THREE.MathUtils.clamp(orbitPitch + (event.clientY - lastPointerY) * 0.005, 0.16, 0.68);
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (activePointer !== event.pointerId) return;
    activePointer = null;
    canvas.classList.remove('dragging');
  });


  resize();
  let previous = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(Math.max((now - previous) / 1000, 0), .05);
    previous = now;
    if (!room) return;
    if (active) updatePlayer(dt);
    room.update?.(now);
    updateCamera();
    renderer.render(scene, camera);
    if (active) onPosition(avatar.position);
  });

  return {
    setActive(value) { active = value; keys.clear(); },
    setRoom(next, arriving) {
      if (room) scene.remove(room.group);
      room = next;
      scene.background = room.background ?? indoorBackground;
      scene.add(room.group);
      const { x, z } = arriving ? (room.arrival ?? room.elevator) : room.spawn;
      avatar.position.set(x, next.footOffset ?? 0, z);
      orbitYaw = arriving ? (next.arrivalYaw ?? 0) : 0;
      orbitPitch = .37;
      facing = orbitYaw;
      stride = 0;
      avatar.rotation.y = facing;
      updateCamera();
      renderer.render(scene, camera);
      onPosition(avatar.position);
    },
  };
}
