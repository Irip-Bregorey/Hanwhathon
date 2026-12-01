import * as THREE from 'three';
import { box, sign } from '../room.js';

const brick = '#8e493b';
const tile = '#694137';
const plaster = '#ede2cf';
const wood = '#644333';
const green = '#345447';
const gold = '#d7ad67';

function gabledRoof(group, x, z, width, depth, eaves, rise) {
  const slope = Math.atan2(rise, width / 2);
  const length = Math.hypot(width / 2, rise);
  for (const side of [-1, 1]) {
    box(x + side * width / 4, eaves + rise / 2, z, length, .16, depth, tile, group).rotation.z = -side * slope;
    box(x + side * width / 2, eaves, z, .13, .14, depth, '#423737', group);
  }
  const outline = new THREE.Shape().moveTo(-width / 2, 0).lineTo(width / 2, 0).lineTo(0, rise).closePath();
  const geometry = new THREE.ShapeGeometry(outline);
  const material = new THREE.MeshStandardMaterial({ color: brick, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const gable = new THREE.Mesh(geometry, material);
    gable.position.set(x, eaves, z + side * (depth / 2 - .25));
    group.add(gable);
  }
}

function stainedGlass(group, x, y, z) {
  const colors = ['#dd9f48', '#bc513f', '#588dba', '#6c9d77', '#e4ca72'];
  box(x, y, z, .76, 1.66, .06, wood, group);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      box(x + (col - 1) * .218, y + (row - 2) * .295, z + .037,
        .204, .279, .02, colors[(row + col * 2) % colors.length], group);
    }
  }
}

export function addDidoChapel(group, block) {
  const name = '성 디도 채플';
  const x = 45.5;
  const z = -3.25;
  const front = z + 4.65;
  const back = z - 4.65;
  const eaves = 3.8;
  const halfWidth = 3.7;
  const porch = front + 1.05;
  box(x, .002, 0, 12.72, .012, 21.72, '#68856a', group).name = '1f-dido-chapel-garden';
  box(x, .012, (porch + 10.92) / 2, 2.48, .02, 10.92 - porch, '#d0c1a5', group);
  box(x, .025, z, 7.4, .022, 9.3, '#bfab8d', group);
  box(x, .038, z + .55, 2.18, .02, 8.1, '#b5a48a', group);

  block(x, eaves / 2, back, halfWidth * 2, eaves, .24, brick);
  box(x, eaves / 2, back + .126, 7.12, eaves, .022, plaster, group);
  for (const side of [-1, 1]) {
    block(x + side * halfWidth, eaves / 2, z, .24, eaves, 9.3, brick);
    box(x + side * (halfWidth - .126), eaves / 2, z, .022, eaves, 9.04, plaster, group);
    block(x + side * 2.41, eaves / 2, front, 2.58, eaves, .24, brick);
    block(x + side * 1.22, 1.38, front + .48, .10, 2.76, .95, green);
    block(x + side * 1.43, 1.4, porch - .52, .22, 2.8, 1.2, brick);

    for (const offset of [-2.65, 0, 2.65]) {
      for (const face of [-1, 1]) {
        const windowX = x + side * (halfWidth + face * .138);
        box(windowX, 2.26, z + offset, .022, 1.65, .83, '#eee3cf', group);
        box(windowX + side * face * .017, 2.26, z + offset, .018, 1.51, .675, '#e4bc72', group);
        for (const y of [2, 2.51]) box(windowX + side * face * .032, y, z + offset, .018, .045, .73, '#ede6cf', group);
      }
    }

    for (const offset of [-1.2, .15, 1.5, 2.85]) {
      const pewX = x + side * 2.19;
      block(pewX, .3, z + offset, 1.92, .60, .49, wood);
      box(pewX, .76, z + offset + .23, 1.96, .38, .095, wood, group);
    }
    stainedGlass(group, x + side * 2.24, 2.23, back + .16);
  }
  box(x, 3.36, front, 2.51, .88, .24, brick, group);
  gabledRoof(group, x, z, 7.92, 9.8, eaves, 1.71);
  gabledRoof(group, x, porch - .42, 3.25, 1.76, 2.77, .61);

  for (const beamZ of [z - 2.6, z + .45, z + 3.1]) {
    box(x, 3.43, beamZ, 7.1, .14, .14, wood, group);
    for (const side of [-1, 1]) {
      box(x + side * 1.6, 4.36, beamZ, 3.57, .095, .11, wood, group).rotation.z = -side * .43;
    }
  }
  box(x, 5.67, front + .19, .12, .95, .13, '#e9dbbf', group);
  box(x, 5.84, front + .19, .62, .10, .13, '#e9dbbf', group);
  sign(group, name, x, 2.95, porch + .46, 2.72, .36, gold, green, plaster);
  sign(group, '현암 김종희의 세례명을 딴 예배당', x + 2.46, 1.22, porch + .1, 1.75, .38, gold, green, plaster);

  box(x, .084, back + 1.05, 5.15, .087, 1.81, '#a89174', group);
  block(x, .47, back + 1.08, 2.52, .94, .76, wood);
  box(x, .98, back + 1.08, 2.64, .10, .85, plaster, group);
  box(x, 2.37, back + .17, .105, 1.26, .085, gold, group);
  box(x, 2.63, back + .17, .70, .096, .085, gold, group);
  for (const side of [-1, 1]) box(x + side * .89, 1.146, back + 1.08, .078, .24, .078, '#ffecd1', group);
  const light = new THREE.PointLight('#ffdaaa', 17, 8);
  light.position.set(x, 3.24, back + 1.55);
  group.add(light);
  return { name, x, z, mapWidth: halfWidth * 2, mapDepth: 9.3 };
}
