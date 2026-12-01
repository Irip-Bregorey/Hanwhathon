import * as THREE from 'three';
import { showBoothExterior } from '../booth-exterior.js';
import { techExteriors } from './exteriors.js';
import { box, sign } from '../room.js';

const navy = '#17324a';
const ivory = '#ede7da';
const orange = '#ff813b';
const teal = '#78d7d4';
const blue = '#9eb9ff';
const gold = '#e6bd78';

function robot(group, { x, z }) {
  const joints = [[-.86, 1.35], [-.73, 1.94], [-.12, 2.27], [.49, 1.94]]
    .map(([offset, y]) => new THREE.Vector3(x + offset, y, z));
  const arm = new THREE.MeshStandardMaterial({ color: orange, roughness: .42 });
  const joint = new THREE.MeshStandardMaterial({ color: navy, metalness: .35 });
  box(x - .86, 1.24, z, .59, .19, .58, navy, group);
  joints.forEach((point, index) => {
    const pivot = new THREE.Mesh(new THREE.SphereGeometry(.125, 20, 12), joint);
    pivot.position.copy(point);
    group.add(pivot);
    const next = joints[index + 1];
    if (!next) return;
    const direction = next.clone().sub(point);
    const link = new THREE.Mesh(new THREE.CylinderGeometry(.083, .109, direction.length(), 16), arm);
    link.position.copy(point).lerp(next, .5);
    link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    group.add(link);
  });
  for (const offset of [-.085, .085]) box(x + .49 + offset, 1.79, z, .045, .23, .15, navy, group);
  box(x + .49, 1.46, z, .23, .22, .24, '#ce985e', group);
  box(x + .9, 1.28, z, .68, .19, .64, teal, group);
}

function camera(group, { x, z }) {
  box(x - .84, 1.5, z, .13, .65, .13, navy, group);
  box(x - .75, 1.86, z, .46, .3, .6, ivory, group);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, .12, 24),
    new THREE.MeshStandardMaterial({ color: navy, metalness: .45 }));
  lens.position.set(x - .75, 1.86, z + .34);
  lens.rotation.x = Math.PI / 2;
  group.add(lens);
  box(x + .65, 1.6, z, .95, .6, .13, navy, group);
  sign(group, '영상 → 관제', x + .65, 1.6, z + .071, .88, .48, teal);
}

function bonder(group, { x, z }) {
  box(x, 1.25, z, 2.36, .17, 1.15, navy, group);
  for (const offset of [-.83, .83]) box(x + offset, 1.82, z - .24, .15, 1.02, .27, ivory, group);
  box(x, 2.27, z - .24, 1.82, .2, .38, ivory, group);
  box(x, 1.89, z, .34, .59, .35, blue, group);
  box(x, 1.37, z, 1.12, .06, .76, teal, group);
  for (const offset of [-.32, 0, .32]) box(x + offset, 1.42, z, .17, .045, .2, gold, group);
}

function resort(group, { x, z }) {
  box(x, 1.28, z, 2.64, .22, 1.32, teal, group);
  box(x - .37, 1.43, z - .16, 1.62, .13, .95, gold, group);
  for (const [offset, height] of [[-.9, .51], [-.39, .75], [.12, .91]]) {
    box(x + offset, 1.5 + height / 2, z - .2, .46, height, .61, ivory, group);
    for (let y = 1.61; y < 1.5 + height - .06; y += .135) {
      box(x + offset, y, z + .111, .35, .046, .02, navy, group);
    }
  }
  box(x + .74, 1.48, z + .27, .78, .1, .55, gold, group);
  box(x + .74, 1.57, z + .27, .6, .07, .35, ivory, group);
}

const exhibits = {
  'hanwha-semitech': { name: '한화세미텍', theme: '반도체 패키징 · SMT', accent: blue, model: bonder },
  'hanwha-vision': { name: '한화비전', theme: '카메라 · 영상 관제', accent: teal, model: camera },
  'hanwha-robotics': { name: '한화로보틱스', theme: '협동로봇 · 물류 자동화', accent: orange, model: robot },
  'hanwha-hotels-resorts': { name: '한화호텔&리조트', theme: '호텔 · 리조트 · 레저', accent: gold, model: resort },
};

function drawMotif(draw, index) {
  draw.lineWidth = 5;
  if (index === 0) {
    draw.strokeRect(80, 30, 85, 67);
    draw.strokeRect(102, 47, 41, 33);
    for (const x of [90, 110, 130, 150]) {
      draw.fillRect(x, 13, 4, 17);
      draw.fillRect(x, 97, 4, 17);
    }
  } else if (index === 1) {
    draw.strokeRect(55, 26, 145, 77);
    draw.beginPath();
    draw.arc(127, 64, 25, 0, Math.PI * 2);
    draw.stroke();
    draw.fillRect(162, 37, 14, 6);
  } else if (index === 2) {
    draw.beginPath();
    draw.moveTo(60, 106);
    draw.lineTo(92, 106);
    draw.lineTo(100, 62);
    draw.lineTo(150, 27);
    draw.lineTo(184, 60);
    draw.lineTo(184, 79);
    draw.stroke();
    for (const [x, y] of [[100, 62], [150, 27], [184, 60]]) {
      draw.beginPath();
      draw.arc(x, y, 7, 0, Math.PI * 2);
      draw.fill();
    }
    draw.strokeRect(171, 91, 26, 18);
  } else {
    draw.strokeRect(67, 53, 38, 41);
    draw.strokeRect(105, 28, 45, 66);
    draw.strokeRect(150, 44, 36, 50);
    for (const y of [43, 58, 73]) draw.fillRect(117, y, 21, 4);
    draw.beginPath();
    draw.moveTo(50, 109);
    draw.bezierCurveTo(78, 89, 100, 128, 131, 109);
    draw.bezierCurveTo(156, 90, 185, 125, 207, 107);
    draw.stroke();
  }
}

function displayWall(group, block) {
  block(-.7, 2.1, -13.45, 30, 4.2, .3, navy);
  box(-.7, 4.15, -13.28, 30, .06, .09, gold, group);
  box(-.7, .28, -13.28, 30, .05, .09, gold, group);
  block(-15.7, 1.85, 0, .3, 3.7, 26.1, navy);
  for (const z of [-10, -5, 0, 5, 10]) box(-15.53, 1.85, z, .06, 3.65, .065, gold, group);

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 350;
  const draw = canvas.getContext('2d');
  const background = draw.createLinearGradient(0, 0, 1280, 350);
  background.addColorStop(0, '#14283d');
  background.addColorStop(1, '#294a60');
  draw.fillStyle = background;
  draw.fillRect(0, 0, 1280, 350);
  draw.fillStyle = gold;
  draw.font = 'bold 25px system-ui';
  draw.fillText('5F  /  TECH & LIFE', 42, 49);
  draw.fillStyle = ivory;
  draw.font = 'bold 45px "Malgun Gothic", sans-serif';
  draw.fillText('테크·라이프 존', 40, 102);
  Object.values(exhibits).forEach(({ name, theme, accent }, index) => {
    const x = 40 + 304 * index;
    draw.fillStyle = '#0c1e31';
    draw.fillRect(x, 129, 288, 190);
    draw.fillStyle = accent;
    draw.fillRect(x, 129, 288, 4);
    draw.save();
    draw.translate(x + 13, 142);
    draw.strokeStyle = accent;
    drawMotif(draw, index);
    draw.restore();
    draw.fillStyle = ivory;
    draw.font = 'bold 25px "Malgun Gothic", sans-serif';
    draw.fillText(name, x + 16, 280);
    draw.fillStyle = accent;
    draw.font = '19px "Malgun Gothic", sans-serif';
    draw.fillText(theme, x + 16, 304);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(14.3, 3.55), new THREE.MeshBasicMaterial({ map }));
  mural.position.set(-.7, 2.16, -13.28);
  const entranceMural = mural.clone();
  entranceMural.position.set(-15.50, 1.88, 1);
  entranceMural.rotation.y = Math.PI / 2;
  entranceMural.scale.set(1.42, .92, 1);
  group.add(mural, entranceMural);
}

export function decorateTechHall({ group, booths, block, kioskSize, addKioskInteraction }) {
  box(0, -.025, 0, 31.9, .016, 27.9, ivory, group);
  displayWall(group, block);
  for (const booth of booths) {
    const { accent, model } = exhibits[booth.id];
    const firstMesh = group.children.length;
    const { x, z } = booth;
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, navy);
    box(x, 1.11, z, kioskSize.width, .14, kioskSize.depth, ivory, group);
    box(x, .11, z, kioskSize.width, .11, kioskSize.depth, accent, group);
    model(group, booth);
    addKioskInteraction(group, booth, kioskSize, accent, firstMesh, navy);
    showBoothExterior(group, booth, techExteriors[booth.id]);
  }
}
