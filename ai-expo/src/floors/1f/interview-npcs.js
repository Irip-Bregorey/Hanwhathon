import * as THREE from 'three';
import { createAvatar } from '../../world.js';
import { box, sign } from '../room.js';

const interviews = [
  { company: '한화에어로스페이스', topic: '인재개발팀', video: 'iaEWW-RqSaI', x: 4.1, z: 8.9, width: .8, depth: .65, pace: .57, color: '#f26d34' },
  { company: '한화호텔앤드리조트', topic: '사내 크리에이터', video: '_2S0u3JT73s', x: 1.2, z: 9.1, width: .65, depth: .75, pace: .52, color: '#8867ad' },
  { company: '한화오션', topic: '전공과 직무 이야기', video: 'vtBUEXYMHtw', x: 1.2, z: 1.8, width: .8, depth: .8, pace: .64, color: '#297fbc' },
  { company: '한화솔루션', topic: 'PE생산팀 엔지니어', video: 'U5G8oNgGc_4', x: 1.8, z: -1.5, width: .65, depth: 1, pace: .55, color: '#348464' },
  { company: '한화에어로스페이스', topic: '신입사원 이야기', video: '4qZCmIud4vM', x: 4.3, z: -4.5, width: .7, depth: .7, pace: .60, color: '#b45a47' },
];

export function addInterviewNpcs(group) {
  const targets = new Map();
  const walkers = interviews.map((interview, index) => {
    const { company, topic, video, color } = interview;
    const { avatar, limbs } = createAvatar(box, color);
    const npc = new THREE.Group();
    npc.name = '1f-interview-npc';
    const signs = new THREE.Group();
    npc.add(avatar, signs);
    group.add(npc);
    const label = sign(signs, company, 0, 2.18, 0, 2.8, .42, color);
    const action = sign(signs, `▶ ${topic}`, 0, 1.83, 0, 2.8, .28, color);
    const url = `https://www.youtube.com/watch?v=${video}`;
    for (const plate of [label, action]) targets.set(plate, url);
    avatar.traverse(object => {
      if (object.isMesh) targets.set(object, url);
    });
    return { interview, npc, avatar, limbs, signs, angle: index * 1.9, stride: index };
  });
  const targetMeshes = [...targets.keys()];
  let lastFrame;

  function update(now) {
    const dt = lastFrame === undefined ? 0 : Math.min((now - lastFrame) / 1000, .2);
    lastFrame = now;
    for (const walker of walkers) {
      const { interview, npc, avatar, limbs } = walker;
      const { x, z, width, depth, pace } = interview;
      // Each curved route occupies its own open patch of floor.
      const speed = pace * (1 + .25 * Math.sin(walker.angle * 2));
      walker.angle += dt * speed;
      const sin = Math.sin(walker.angle);
      const cos = Math.cos(walker.angle);
      const dx = -width * sin;
      const dz = depth * cos;
      npc.position.set(x + width * cos, 0, z + depth * sin);
      // The shared avatar model faces negative Z.
      avatar.rotation.y = Math.atan2(-dx, -dz);
      walker.stride += dt * speed * Math.hypot(dx, dz) * 6.8;
      const swing = Math.sin(walker.stride);
      avatar.position.y = .025 * Math.abs(swing);
      for (const { sign: side, leg, arm } of limbs) {
        leg.rotation.x = side * swing * .34;
        arm.rotation.x = -side * swing * .26;
      }
    }
  }

  const canvas = document.querySelector('#view');
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let camera;
  let listeners;
  let press;

  function videoAt(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height);
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.intersectObjects(targetMeshes, false).length) return;
    const hit = raycaster.intersectObject(group, true).find(({ object }) => {
      for (let parent = object; parent; parent = parent.parent) {
        if (!parent.visible) return false;
      }
      return true;
    });
    return targets.get(hit?.object);
  }

  function leave() {
    listeners?.abort();
    listeners = null;
    press = null;
    canvas.classList.remove('interview-npc-hover');
  }

  return {
    update,
    view(currentCamera, active) {
      if (!active) {
        if (listeners) leave();
        return;
      }
      camera = currentCamera;
      for (const { npc, signs } of walkers) {
        signs.rotation.y = Math.atan2(camera.position.x - npc.position.x, camera.position.z - npc.position.z);
      }
      if (listeners) return;
      listeners = new AbortController();
      const options = { capture: true, signal: listeners.signal };
      canvas.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        const url = videoAt(event);
        if (url) press = { id: event.pointerId, x: event.clientX, y: event.clientY, url };
      }, options);
      canvas.addEventListener('pointermove', event => {
        if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 6) {
          press = null;
        }
        canvas.classList.toggle('interview-npc-hover', !event.buttons && Boolean(videoAt(event)));
      }, options);
      canvas.addEventListener('pointerup', event => {
        if (press?.id !== event.pointerId) return;
        const { x, y, url } = press;
        press = null;
        if (Math.hypot(event.clientX - x, event.clientY - y) < 6) {
          event.stopImmediatePropagation();
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }, options);
      canvas.addEventListener('lostpointercapture', () => { press = null; }, options);
      canvas.addEventListener('pointerleave', () => canvas.classList.remove('interview-npc-hover'), options);
    },
    leave,
  };
}
