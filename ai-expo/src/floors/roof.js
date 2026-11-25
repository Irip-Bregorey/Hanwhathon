import * as THREE from 'three';
import { box, sign } from './room.js';
import { createAvatar } from '../world.js';
import { floorLabel } from '../content/lobby.js';

const accent = '#ff793e';

function addSkyline(group) {
  const districts = [
    [-29,-34,7,15], [-19,-26,6,20], [-9,-36,8,22], [2,-31,7,16], [13,-39,9,24],
    [24,-29,8,20], [31,-17,7,22], [30,-5,6,13], [34,7,8,23], [22,20,7,16],
    [10,29,8,17], [-7,31,6,21], [-22,22,8,24], [-31,8,8,17], [-31,-10,7,20],
  ];
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const matrix = new THREE.Matrix4();
  const blocks = new THREE.InstancedMesh(
    geometry, new THREE.MeshStandardMaterial({ color: '#7895aa' }), districts.length * 3,
  );
  districts.forEach(([x, z, w, h], i) => {
    blocks.setMatrixAt(i * 3, matrix.makeScale(w, h, w).setPosition(x, -18 + h / 2, z));
    blocks.setColorAt(i * 3, new THREE.Color(i % 2 ? '#ffffff' : '#b1c6d1'));
    for (let stripe = 1; stripe <= 2; stripe++) {
      blocks.setMatrixAt(i * 3 + stripe, matrix.makeScale(w + .04, .75, w + .04).setPosition(x, -18 + h - stripe * 2, z));
      blocks.setColorAt(i * 3 + stripe, new THREE.Color('#d1eaf1'));
    }
  });
  group.add(blocks);
  box(0, -18.35, 0, 108, .65, 108, '#809ba4', group);
}

function makeRocket() {
  const rocket = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f3f7fb' });
  const trim = new THREE.MeshStandardMaterial({ color: accent });
  const body = (height, top, bottom, y, material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 12), material);
    mesh.position.y = y;
    rocket.add(mesh);
    return mesh;
  };
  body(2.65, .44, .44, 1.5, white);
  body(.22, .445, .445, 1.9, trim);
  body(.52, .32, .44, 3.085, white);
  body(.78, 0, .32, 3.735, white);
  body(.22, .34, .31, .16, trim);
  const flame = body(1.25, .25, 0, -.57, new THREE.MeshBasicMaterial({ color: '#ffae45' }));
  flame.visible = false;
  return { rocket, flame };
}

export function build() {
  const group = new THREE.Group();
  const colliders = [];
  const block = (x, y, z, w, h, d, color) => {
    box(x, y, z, w, h, d, color, group);
    colliders.push(new THREE.Box3(
      new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2),
      new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2),
    ));
  };
  addSkyline(group);
  box(0, -9.05, 0, 23.5, 17.8, 19.5, '#344d65', group);
  for (let floor = 0; floor < 5; floor++) {
    const y = -16.2 + floor * 3.4;
    box(0, y, 0, 23.65, 1.5, 19.65, '#638ea8', group);
    box(0, y + .85, 0, 23.75, .16, 19.75, '#9cb8ca', group);
  }
  box(13.2, -10.1, -3, 4.8, 15.8, 11.5, '#344d65', group);
  box(13.2, -2.2, -3, 5.15, .25, 11.85, '#adc2d1', group);
  for (const y of [-4, -7.4, -10.8, -14.2]) {
    box(13.2, y, -3, 4.92, 1.3, 11.62, '#638ea8', group);
  }
  box(0, -.18, 0, 24, .36, 20, '#b0bfca', group);
  for (const x of [-11.9, 11.9]) block(x, .39, 0, .22, .78, 20, '#466179');
  for (const z of [-9.9, 9.9]) block(0, .39, z, 24, .78, .22, '#466179');
  box(0, .012, 2.05, 1.5, .025, 9.6, '#d8e2e9', group);

  const elevator = { x: 0, z: 5.6 };
  block(0, 1.65, 8.35, 4.5, 3.3, 2.5, '#294257');
  for (const x of [-.74, .74]) box(x, 1.24, 7.06, 1.42, 2.48, .08, '#8aa6b8', group);
  const elevatorSign = new THREE.Group();
  elevatorSign.position.z = 7;
  elevatorSign.rotation.y = Math.PI;
  group.add(elevatorSign);
  sign(elevatorSign, '엘리베이터', 0, 2.84, 0, 3.22, .55, '#83e5ff');

  const guide = { x: -4.7, z: 1.35 };
  block(guide.x, .55, .1, 2.9, 1.1, .78, '#253e53');
  box(guide.x, 1.12, .1, 3, .1, .88, '#e2eaf0', group);
  const npc = createAvatar(box, accent).avatar;
  npc.position.set(guide.x, 0, -.45);
  npc.rotation.y = Math.PI;
  group.add(npc);
  sign(group, floorLabel(6), guide.x, 2.85, -.6, 6, 1, accent);
  sign(group, '전시 안내 NPC', guide.x, 1.95, -.6, 2.9, .52, accent);

  const pad = { x: 1.2, z: -4.7 };
  block(pad.x, .17, pad.z, 4.6, .34, 4.1, '#33465a');
  box(pad.x, .35, pad.z + 2, 4.5, .045, .12, accent, group);
  const { rocket, flame } = makeRocket();
  rocket.position.set(pad.x, .35, pad.z);
  group.add(rocket);
  sign(group, '한화에어로스페이스 · 누리호', pad.x + 4.5, 1.4, pad.z, 4.1, .9, accent);

  let started;
  const launch = {
    point: pad,
    status: '',
    get running() { return started !== undefined; },
    start(now) {
      started = now;
      this.status = '발사 준비 · 2';
    },
    reset() {
      started = undefined;
      flame.visible = false;
      rocket.position.y = .35;
      this.status = '';
    },
  };
  return {
    group, colliders, guide, elevator, launch, arrival: { x: 0, z: 4.1 },
    background: new THREE.Color('#acd0e5'),
    update(now) {
      if (!launch.running) return;
      const elapsed = (now - started) / 1000;
      if (elapsed >= 6) {
        launch.reset();
        launch.status = '발사 시연 완료';
        return;
      }
      flame.visible = elapsed >= 1.5;
      rocket.position.y = .35 + 1.7 * Math.max(0, elapsed - 1.5) ** 2;
      launch.status = flame.visible ? '누리호 이륙' : '발사 준비 · ' + Math.ceil(1.5 - elapsed);
    },
  };
}