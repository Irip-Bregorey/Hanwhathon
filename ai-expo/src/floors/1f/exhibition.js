import * as THREE from 'three';
import { box, sign } from '../room.js';
import { addHistoryWall } from './history-wall.js';

const receptionPosition = { x: 2, z: 7 };
const photoPosition = { x: 24, z: 6 };

const ivory = '#fff3e6';
const navy = '#172a43';
const gold = '#d49b66';
const orange = '#ff6a13';
const blue = '#72afef';

function ribbon(group, block) {
  const x = -5;
  const z = -1.5;
  block(x, .18, z, 5.4, .36, 3.8, '#d0bdaa');
  box(x, .39, z, 5.25, .07, 3.65, '#ffeece', group);
  const material = new THREE.MeshStandardMaterial({
    color: orange, emissive: '#d04e12', emissiveIntensity: .27, metalness: .28, roughness: .32,
  });
  for (const [rx, ry, rz] of [[.18, .4, -.42], [-.38, -.62, .4], [.52, .72, .06]]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(1.41, .104, 12, 72), material);
    loop.scale.set(1.08, 1.52, .65);
    loop.position.set(x, 2.5, z);
    loop.rotation.set(rx, ry, rz);
    group.add(loop);
  }
}

function lobby(group, block) {
  box(0, -.017, 0, 37.8, .03, 31.8, '#eee4d8', group);
  for (const x of [-14, -8, -2, 4, 10, 16]) {
    box(x, -.001, 0, .022, .006, 31.6, '#dbcebd', group);
  }
  for (const z of [-12, -6, 0, 6, 12]) {
    box(0, -.001, z, 37.6, .006, .022, '#dbcebd', group);
  }
  block(-1, 2.8, -13.7, 23, 5.6, .35, '#d6c7ba');
  box(-1, 4.8, -13.46, 20, .045, .12, gold, group);
  sign(group, 'HANWHA UNIVERSE', -1, 3.45, -13.5, 13, 1.3, ivory, navy, ivory);
  sign(group, '1F 웰컴 로비', -1, 2.1, -13.48, 5, .67, ivory, navy, ivory);
  for (const x of [-12, -8, 6, 10]) {
    box(x, 2.9, -13.44, .045, 4.4, .05, '#f9eee2', group);
  }
  ribbon(group, block);
}

function playground(group, block) {
  box(29, -.017, 0, 19.8, .03, 21.8, '#e5e9eb', group);
  for (const z of [.65, 3.35]) box(23, .004, z, 8.8, .012, .045, '#77a6d2', group);
  for (const z of [-.05, 4.05]) block(19, 1.6, z, .2, 3.2, .2, gold);
  box(19, 3.18, 2, .22, .16, 4.2, ivory, group);
  box(29.5, .007, 6, 15.2, .015, 4.7, '#cddfeb', group);
  block(30, 2, -10.7, 17, 4, .22, '#cfdae3');
  sign(group, 'CAREER PLAYGROUND', 30, 2.55, -10.55, 12, 1, '#d7eafe', navy, ivory);
}

function describeExhibit(group, booth, name, accent) {
  const { x, z } = booth;
  box(x, 2.7, z - .57, 3.3, .44, .21, navy, group);
  sign(group, name, x, 2.7, z - .453, 3.1, .37, accent, navy, ivory);
}

function ticketDisplay(group, { x, z }) {
  box(x, 1.31, z, 1.5, .22, .85, navy, group);
  for (const [i, color] of [orange, gold, '#71a9da', '#f0d9bb'].entries()) {
    const card = box(x + (i - 1.5) * .36, 1.64, z, .27, .44, .07, color, group);
    card.rotation.y = (i - 1.5) * .13;
  }
}

function cameraDisplay(group, { x, z }) {
  box(x, 1.56, z, 1.08, .53, .54, navy, group);
  box(x + .32, 1.89, z, .25, .16, .3, '#8fb9e4', group);
  for (const [radius, color, front] of [[.29, '#343f57', .33], [.215, blue, .41], [.145, '#193a59', .48]]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, .15, 36),
      new THREE.MeshStandardMaterial({ color, metalness: .25, roughness: .3 }));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(x - .06, 1.58, z + front);
    group.add(lens);
  }
  for (const side of [-1, 1]) box(x + side * 1.25, 1.92, z - .63, .18, 1.54, .12, blue, group);
  box(x, 2.51, z - .63, 2.66, .1, .14, blue, group);
}

export function decorateWelcomeFloor({ group, booths, block, kioskSize, addKioskInteraction }) {
  lobby(group, block);
  playground(group, block);
  const [reception, photo, time, dream] = booths;
  Object.assign(reception, receptionPosition);
  Object.assign(photo, photoPosition);
  Object.assign(time, { x: 30, z: 6 });
  Object.assign(dream, { x: 36, z: 6 });

  for (const booth of booths) {
    const { x, z } = booth;
    const isReception = booth === reception;
    const isPhoto = booth === photo;
    const accent = isReception ? gold : booth.id === 'time-travel' ? orange : blue;
    const firstMesh = group.children.length;
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, navy);
    box(x, 1.08, z, kioskSize.width, .13, kioskSize.depth, ivory, group);
    box(x, .14, z, kioskSize.width + .06, .085, kioskSize.depth + .06, accent, group);
    describeExhibit(group, booth, isReception ? '방문 유형 · 입장권' : isPhoto ? '아바타 · 기념 사원증' : booth.activity.slide.chapter, accent);
    if (isReception) ticketDisplay(group, booth);
    else if (isPhoto) cameraDisplay(group, booth);
    else {
      const screen = box(x, 1.52, z - .44, 1.75, .76, .15, navy, group);
      sign(group, booth.activity.slide.chapter, x, screen.position.y, z - .35, 1.68, .64, accent, navy, ivory);
    }
    if (addKioskInteraction) {
      addKioskInteraction(group, booth, kioskSize, accent, firstMesh);
    } else {
      // Keep the common slide deck discoverable on main while the integration PR is reviewed.
      sign(group, isPhoto ? '한화인 사원증 포토부스' : booth.name, x, 3.65, z + .5, 3.8, .65, accent, navy, ivory);
    }
  }
  return addHistoryWall(group, block);
}
