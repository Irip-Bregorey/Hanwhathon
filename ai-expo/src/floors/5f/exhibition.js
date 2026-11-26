import * as THREE from 'three';
import { addInteractiveBoothSign } from '../../booth-sign.js';
import { box, sign } from '../room.js';

const navy = '#17324a';
const ivory = '#ede7da';
const orange = '#ff813b';
const teal = '#78d7d4';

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

export function decorateTechHall({ group, booths, block, kioskSize }) {
  box(0, -.025, 0, 31.9, .016, 27.9, ivory, group);
  block(-.7, 1.65, -13.45, 30, 3.3, .3, navy);
  sign(group, '5F 테크·라이프', -.7, 2.36, -13.29, 9, 1.15, teal);
  for (const booth of booths) {
    const isRobot = booth.id === 'hanwha-robotics';
    const accent = isRobot ? orange : teal;
    const firstMesh = group.children.length;
    const { x, z } = booth;
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, navy);
    box(x, 1.11, z, kioskSize.width, .14, kioskSize.depth, ivory, group);
    box(x, .11, z, kioskSize.width, .11, kioskSize.depth, accent, group);
    addInteractiveBoothSign(group, booth, accent, kioskSize, navy);
    if (isRobot) robot(group, booth);
    else camera(group, booth);
    booth.interaction.meshes = group.children.slice(firstMesh).filter(mesh => mesh.isMesh && mesh.visible);
  }
}
