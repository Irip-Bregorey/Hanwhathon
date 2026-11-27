import * as THREE from 'three';
import { box, sign } from '../room.js';

const wood = '#996746';
const cream = '#ffe9c6';
const green = '#315e55';
const deepGreen = '#21483e';

function cylinder(group, x, y, z, radius, height, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
}

export function addCareerCafe(group, block, booth) {
  const firstMesh = group.children.length;
  const { x, z } = booth;
  box(x, .012, -4.4, 12.8, .015, 10.1, '#e9cfaa', group);
  for (const offset of [-6.3, 6.3]) box(x + offset, .026, -4.4, .05, .01, 10.1, green, group);

  const banner = sign(group, booth.name, x, 2.83, z, 4.15, .65, '#f0bd7e', deepGreen, cream);
  const rear = banner.clone();
  rear.rotation.y = Math.PI;
  rear.position.z -= .025;
  group.add(rear);
  box(x, 3.22, z, 4.45, .10, .18, wood, group);

  block(x, .48, -8.7, 5.6, .96, .85, green);
  box(x, 1, -8.7, 5.8, .11, 1.05, wood, group);
  box(x + 1.85, 1.23, -8.7, .85, .36, .50, '#d9c6a9', group);
  for (let stripe = 0; stripe < 10; stripe++) {
    box(x + (stripe - 4.5) * .59, 2.52, -8.7, .59, .12, 1.45, stripe % 2 ? cream : green, group);
  }
  sign(group, '커리어 메뉴 · FAQ · HR 질문', x, 1.9, -10.53, 4.5, .50, wood, deepGreen, cream);

  const tabletop = new THREE.MeshStandardMaterial({ color: '#c0885c' });
  const cups = ['#fff2d7', '#e49a91', '#a0bca7', '#edbe77'].map(color => new THREE.MeshStandardMaterial({ color }));
  for (const [index, [tableX, tableZ]] of [[28.5, -2.2], [35.5, -2.2], [28.5, -6.1], [35.5, -6.1]].entries()) {
    block(tableX, .45, tableZ, 1.4, .90, 1.4, deepGreen);
    group.children.at(-1).visible = false;
    box(tableX, .41, tableZ, .25, .82, .25, deepGreen, group);
    cylinder(group, tableX, .85, tableZ, .79, .11, tabletop);
    cylinder(group, tableX - .24, .97, tableZ + .18, .092, .14, cups[index]);
    box(tableX + .22, .913, tableZ - .16, .29, .015, .21, cream, group).rotation.y = .24;
    for (const side of [-1, 1]) {
      const chairX = tableX + side * 1.10;
      block(chairX, .24, tableZ, .48, .48, .48, wood);
      box(chairX, .49, tableZ, .55, .11, .53, green, group);
      box(chairX + side * .23, .72, tableZ, .09, .48, .52, green, group);
    }
  }

  const normal = banner.material;
  const lit = sign(group, booth.name, x, 2.83, z, 4.15, .65, '#fff4c9', '#3b7666', '#fff3d8');
  group.remove(lit);
  lit.geometry.dispose();
  let hovered = false;
  let nearby = false;
  const updateSign = () => { banner.material = rear.material = hovered || nearby ? lit.material : normal; };
  booth.interaction = {
    meshes: group.children.slice(firstMesh).filter(mesh => mesh.isMesh && mesh.visible && mesh.position.y > .1),
    bounds: new THREE.Box3(new THREE.Vector3(x - 1, 0, z - .6), new THREE.Vector3(x + 1, 3.3, z + .6)),
    setHovered(value) { hovered = value; updateSign(); },
    setNearby(value) { nearby = value; updateSign(); },
    update() {},
  };
}
