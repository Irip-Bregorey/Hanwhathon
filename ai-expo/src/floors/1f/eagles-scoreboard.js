import * as THREE from 'three';
import { box, sign } from '../room.js';
import { createAvatar } from '../../world.js';

const orange = '#ff6a13';
const ink = '#20272f';
const position = { y: 8.79, z: -20.65 };
const width = 26.4;
const height = 9.06;
const clipLength = 7000;
const clips = {
  'home-run': { title: 'HOME RUN', status: '홈런! 전광판에서 홈런송을 재생합니다.', color: orange },
  out: { title: 'OUT', status: '아웃! 전광판에서 아웃송을 재생합니다.', color: '#8db7e1' },
};

export function addEaglesScoreboard(group) {
  const { y, z } = position;
  const face = z + .26;
  for (const x of [-9.8, 9.8]) box(x, 3.55, z, .65, 7.1, .72, ink, group);
  box(0, y, z, width, height, .48, ink, group);
  box(0, y + height / 2 + .12, z, width + .3, .23, .56, orange, group);
  for (const x of [-11.35, 11.35]) {
    box(x, y, face, 3.1, height - .4, .045, '#293541', group);
    box(x, y - 3.7, face + .026, 2.42, .14, .02, orange, group);
  }
  const heading = sign(group, 'HANWHA EAGLES', 0, y + 1.02, face, 15.6, 3.46, orange, '#171e26', '#fff0de');
  const venue = sign(group, '야외 야구장', 0, y - 2.36, face, 15.6, 1.76, orange, '#242f3b', '#ffd0ae');
  const fallbacks = Object.fromEntries(Object.entries(clips).map(([id, clip]) => {
    const mesh = sign(group, clip.title, 0, y, face + .018, 15.6, 6.8, clip.color, '#171e26', clip.color);
    mesh.visible = false;
    return [id, mesh];
  }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 15.6 * 9 / 16),
    new THREE.MeshBasicMaterial({ toneMapped: false }));
  screen.position.set(0, y, face + .035);
  screen.visible = false;
  group.add(screen);

  let replay;
  function stop() {
    if (!replay) return;
    const { id, video, texture } = replay;
    replay = null;
    if (video) {
      video.onended = video.onplaying = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    screen.material.map = null;
    screen.material.needsUpdate = true;
    texture?.dispose();
    screen.visible = fallbacks[id].visible = false;
    heading.visible = venue.visible = true;
  }

  function play(id) {
    stop();
    const clip = replay = { id, started: performance.now(), playing: false };
    heading.visible = venue.visible = false;
    fallbacks[id].visible = true;
    const video = clip.video = document.createElement('video');
    video.playsInline = true;
    video.preload = 'auto';
    video.volume = .62;
    video.onended = stop;
    video.onplaying = () => {
      if (replay !== clip || clip.playing) return;
      clip.playing = true;
      const texture = clip.texture = new THREE.VideoTexture(video);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      screen.material.map = texture;
      screen.material.needsUpdate = true;
      fallbacks[id].visible = false;
      screen.visible = true;
    };
    video.src = `${import.meta.env?.BASE_URL ?? '/'}floors/1f/eagles-results/${id}.mp4`;
    video.play().catch(error => {
      if (replay !== clip || error.name !== 'NotAllowedError') return;
      video.muted = true;
      video.play().catch(() => {});
    });
  }

  return {
    play,
    stop,
    get result() { return replay?.id; },
    status() { return replay ? clips[replay.id].status : ''; },
    update(now) {
      if (!replay) return;
      const elapsed = now - replay.started;
      if ((!replay.playing && elapsed >= clipLength) || elapsed >= clipLength + 4500) stop();
    },
    view(camera) {
      if (!replay) return;
      const visibleWidth = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      const distance = THREE.MathUtils.clamp((width + 3.5) / visibleWidth, 18.1, 61);
      camera.position.set(0, 6.05, z + distance);
      camera.lookAt(0, 6.82, z);
    },
  };
}

function cheerleader(group, x, preset) {
  const { avatar: dancer, limbs } = createAvatar(box, orange, preset);
  dancer.name = 'eagles-cheerleader';
  dancer.position.set(x, .92, -12.8);
  dancer.rotation.y = Math.PI;
  group.add(dancer);
  const arms = limbs.map(({ sign: side, arm }) => {
    const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(.15, 1),
      new THREE.MeshStandardMaterial({ color: side > 0 ? '#ff863b' : '#fff0d7', roughness: .48 }));
    pom.position.y = -.46;
    arm.add(pom);
    dancer.addEventListener('appearancechange', () => {
      const joint = dancer.getObjectByName(side > 0 ? 'Arm_L' : 'Arm_R');
      if (!joint) return;
      const accessory = pom.clone();
      accessory.position.set(-side * .052, -.405, .017);
      joint.add(accessory);
    });
    return { side, arm };
  });
  return { dancer, arms };
}

export function addEaglesCheerleaders(group, colliders) {
  const stage = box(0, .45, -12.8, 8.1, .9, 2.28, ink, group);
  colliders.push(new THREE.Box3().setFromObject(stage));
  box(0, .88, -12.8, 8.13, .10, 2.3, orange, group);
  const performers = [
    cheerleader(group, -2.55, 'bun'),
    cheerleader(group, 0, 'wavy'),
    cheerleader(group, 2.55, 'cap'),
  ];
  return (now, result, reducedMotion) => {
    performers.forEach(({ dancer, arms }, index) => {
      const phase = reducedMotion ? 0 : now / 160 + index * .5;
      const homeRun = result === 'home-run';
      dancer.position.y = .92 + (homeRun && !reducedMotion ? Math.max(0, Math.sin(phase)) * .25 : 0);
      dancer.rotation.z = reducedMotion ? 0 : Math.sin(phase) * (result ? .085 : .023);
      for (const { side, arm } of arms) {
        const raise = homeRun ? 2.26 : result === 'out' ? .94 : .33;
        arm.rotation.z = side * (raise + Math.sin(phase + side * .6) * (result ? .25 : .08));
      }
    });
  };
}
