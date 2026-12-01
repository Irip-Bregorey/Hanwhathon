import * as THREE from 'three';
import { box, sign } from '../room.js';
import { addKioskInteraction } from '../../kiosk-interaction.js';
import { showBoothExterior } from '../booth-exterior.js';
import { financeExteriors } from './exteriors.js';

const navy = '#172a43';
const ivory = '#f3e8d8';
const gold = '#d99a51';
const orange = '#ff6a13';

const exhibits = {
  'hanwha-life': { label: '생명보험', color: '#f4a36b', bars: [2, 4, 6, 4, 2] },
  'hanwha-general-insurance': { label: '손해보험', color: '#e0b97a', bars: [3, 5, 6, 5, 3] },
  'hanwha-life-financial-service': { label: '보험 상담', color: '#82c5c6', bars: [2, 2, 4, 4, 6] },
  'hanwha-investment-securities': { label: '증권', color: '#80b4ef', bars: [2, 4, 3, 5, 6] },
  'hanwha-asset-management': { label: '자산운용', color: '#bcb2e5', bars: [5, 2, 6, 3, 4] },
  'hanwha-savings-bank': { label: '저축', color: '#eac27e', bars: [1, 2, 3, 4, 5] },
};

function addExhibit(group, booth, exhibit) {
  const { x, z, id } = booth;
  const material = new THREE.MeshStandardMaterial({ color: exhibit.color, metalness: .28, roughness: .38 });
  if (id === 'hanwha-life' || id === 'hanwha-general-insurance') {
    const outline = id === 'hanwha-life' ? 48 : 6;
    for (const radius of [.4, .26]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .047, 12, outline), material);
      ring.position.set(x, 1.8, z);
      ring.rotation.y = radius === .4 ? -.23 : .35;
      group.add(ring);
    }
    return;
  }
  if (id === 'hanwha-savings-bank' || id === 'hanwha-asset-management') {
    for (let stack = 0; stack < 3; stack++) {
      const count = exhibit.bars[stack];
      for (let coin = 0; coin < count; coin++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .072, 24), material);
        disc.position.set(x + (stack - 1) * .62, 1.39 + coin * .082, z);
        group.add(disc);
      }
    }
    return;
  }
  exhibit.bars.forEach((value, index) => {
    const height = value * .14;
    box(x - .88 + index * .44, 1.345 + height / 2, z, .29, height, .53, exhibit.color, group);
  });
}

function displayWall(group, block) {
  block(-.7, 2.15, -13.4, 30, 4.3, .35, navy);
  box(-.7, 4.28, -13.16, 30, .07, .3, gold, group);
  box(-.7, .38, -13.16, 30, .05, .15, gold, group);
  for (const x of [-13, -7, -1, 5, 11]) {
    box(x, 2.25, -13.14, .045, 3.7, .05, '#455b71', group);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 384;
  const draw = canvas.getContext('2d');
  const background = draw.createLinearGradient(0, 0, 1280, 384);
  background.addColorStop(0, '#152a45');
  background.addColorStop(1, '#263e5e');
  draw.fillStyle = background;
  draw.fillRect(0, 0, 1280, 384);
  draw.strokeStyle = '#526783';
  draw.lineWidth = 1;
  for (let x = 630; x < 1240; x += 50) {
    draw.beginPath(); draw.moveTo(x, 60); draw.lineTo(x, 290); draw.stroke();
  }
  for (let y = 70; y <= 290; y += 44) {
    draw.beginPath(); draw.moveTo(610, y); draw.lineTo(1220, y); draw.stroke();
  }
  draw.strokeStyle = '#ffad67';
  draw.lineWidth = 7;
  draw.beginPath();
  [[618, 246], [720, 220], [800, 241], [904, 150], [994, 169], [1090, 114], [1210, 88]]
    .forEach(([x, y]) => draw.lineTo(x, y));
  draw.stroke();
  draw.fillStyle = '#f4ac6c';
  draw.font = 'bold 30px system-ui';
  draw.fillText('4F  /  FINANCE', 64, 105);
  draw.fillStyle = '#fff7ed';
  draw.font = 'bold 78px "Malgun Gothic", sans-serif';
  draw.fillText('한화 금융 존', 60, 207);
  draw.font = '29px "Malgun Gothic", sans-serif';
  draw.fillText('보험 · 투자 · 자산운용 · 저축', 66, 277);
  draw.font = '20px "Malgun Gothic", sans-serif';
  draw.fillText('개념 그래프', 1120, 327);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(13.3, 3.2), new THREE.MeshBasicMaterial({ map }));
  screen.position.set(-1, 2.22, -13.18);
  group.add(screen);
}

export function decorateFinanceHall({ group, booths, block, kioskSize }) {
  box(0, -.024, 0, 31.9, .016, 27.9, ivory, group);
  // Floor inlays frame the stands and keep the shared east corridor open.
  for (const z of [-3, 5]) {
    box(-3, -.009, z, 20.4, .014, 4.8, '#cbd2d8', group);
    box(-3, .001, z + 2.45, 20.4, .008, .045, gold, group);
    box(-3, .001, z - 2.45, 20.4, .008, .045, gold, group);
  }
  for (const x of [-14, 10]) box(x, -.009, 0, .07, .014, 25.6, gold, group);
  displayWall(group, block);
  block(-15.65, 1.85, 0, .35, 3.7, 26.1, navy);
  for (const z of [-10, -5, 0, 5, 10]) {
    box(-15.44, 1.85, z, .06, 3.65, .065, gold, group);
  }
  for (const booth of booths) {
    const firstMesh = group.children.length;
    const { x, z } = booth;
    const exhibit = exhibits[booth.id];
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, navy);
    box(x, .065, z, 3.42, .13, 1.95, gold, group);
    box(x, 1.1, z, 3.48, .13, 1.97, ivory, group);

    for (const side of [-1, 1]) {
      box(x + side * 1.58, 2, z - .8, .14, 1.76, .14, gold, group);
    }
    box(x, 2.85, z - .31, 3.48, .24, 1.34, ivory, group);
    box(x, 2.75, z + .37, 3.42, .045, .05, orange, group);
    box(x, 2.43, z - .6, 3.37, .57, .26, navy, group);
    sign(group, exhibit.label, x, 2.43, z - .459, 2.66, .58, exhibit.color);

    box(x, 1.26, z, 2.65, .17, .98, navy, group);
    addExhibit(group, booth, exhibit);
    addKioskInteraction(group, booth, kioskSize, exhibit.color, firstMesh);
    showBoothExterior(group, booth, financeExteriors[booth.id]);
  }
}
