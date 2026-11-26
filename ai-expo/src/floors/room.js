import * as THREE from 'three';
import { createAvatar } from '../world.js';
import { floorLabel } from '../content/lobby.js';

const cube = new THREE.BoxGeometry(1, 1, 1);
const materials = new Map();

export function box(x, y, z, w, h, d, color, group) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color }));
  const mesh = new THREE.Mesh(cube, materials.get(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  group.add(mesh);
  return mesh;
}

export function sign(group, label, x, y, z, width, height, accent, background = '#292927', textColor = '#eaf4ff') {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const draw = canvas.getContext('2d');
  draw.fillStyle = background;
  draw.fillRect(0, 0, 768, 192);
  draw.fillStyle = accent;
  draw.fillRect(0, 0, 14, 192);
  draw.textAlign = 'center';
  draw.textBaseline = 'middle';
  draw.font = 'bold 76px "Malgun Gothic", system-ui';
  draw.fillStyle = textColor;
  draw.fillText(label, 384, 96, 715);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map }));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

export function createRoom(floor, { displayZ = 1.7 } = {}) {
  const accent = '#f3712c';
  const group = new THREE.Group();
  const colliders = [];
  const block = (x, y, z, w, h, d, color) => {
    box(x, y, z, w, h, d, color, group);
    colliders.push(new THREE.Box3(
      new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2),
      new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2),
    ));
  };
  box(0, -.16, 0, 24, .3, 20, '#bdbbb6', group);
  block(0, 2.65, -10, 24, 5.3, .35, '#373633');
  block(0, 2.65, 10, 24, 5.3, .35, '#373633');
  for (const x of [-12, 12]) block(x, 2.65, 0, .35, 5.3, 20, '#464440');
  box(0, 5.45, 0, 24, .22, 20, '#57544f', group);
  for (const x of [-8, -3, 3, 8]) {
    box(x, 5.28, 0, .18, .1, 19.5, '#d9f7ff', group);
    box(x, .008, 0, .035, .015, 19.5, '#adc2d2', group);
  }
  box(5, .012, -6.5, 3.8, .025, 6.3, '#807a72', group);
  block(5, 1.7, -9.56, 3.8, 3.4, .35, '#2c2b29');
  for (const x of [4.22, 5.78]) box(x, 1.45, -9.35, 1.48, 2.9, .09, '#a5a19c', group);
  sign(group, '엘리베이터', 5, 3.48, -9.3, 3.65, .8, accent);

  const guide = { x: -4, z: -6 };
  const elevator = { x: 5, z: -7.65 };
  block(-4, .55, -4.55, 4, 1.1, 1.15, '#302f2d');
  box(-4, 1.15, -4.55, 4.16, .14, 1.3, '#dbe9f2', group);
  box(-4, .54, -3.96, 3.6, .13, .04, accent, group);
  const npc = createAvatar(box, accent).avatar;
  npc.position.set(guide.x, 0, guide.z);
  npc.rotation.y = Math.PI;
  group.add(npc);
  sign(group, floor === 1 ? '안내데스크' : '전시 안내 NPC', -4, 2.54, -9.7, 5.5, .88, accent);
  sign(group, floorLabel(floor), -4, 3.85, -9.72, 8.8, 1.32, accent);
  for (const x of [-10.6, -8.9, 1.55, 8.5, 10.6]) {
    box(x, 2.6, -9.79, .12, 5.2, .12, '#4e6881', group);
  }
  for (const x of [-6.15, -1.85]) {
    box(x, .013, -3.05, .045, .026, 1.25, accent, group);
  }
  for (const x of [-8.8, 8.8]) {
    block(x, .42, displayZ, 2.8, .84, 3.1, '#4c4843');
    box(x, .87, displayZ, 2.7, .09, 3, accent, group);
    box(x, 1.5, displayZ, 1.74, 1.15, .32, '#2d2c2a', group);
  }
  return { group, colliders, guide, elevator, spawn: floor === 1 ? { x: -4, z: -1.8 } : elevator };
}
