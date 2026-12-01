import * as THREE from 'three';
import { box, sign } from '../room.js';
import { bensonFlavors } from './benson.js';

const wood = '#996746';
const cream = '#f1e6b2';
const blue = '#7fade3';
const ink = '#253746';

function cylinder(group, x, y, z, radius, height, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
}

export function addBensonCafe(group, block, booth) {
  const firstMesh = group.children.length;
  const { x, z } = booth;
  const counterZ = z - 3.2;
  const logoZ = z - 5.03;
  box(x, .012, z, 8.6, .015, 9.6, '#e9cfaa', group);
  for (const offset of [-4.25, 4.25]) box(x + offset, .026, z, .05, .01, 9.6, blue, group);

  const banner = sign(group, booth.name, x, 2.83, z, 4.15, .65, cream, ink, cream);
  const rear = banner.clone();
  rear.rotation.y = Math.PI;
  rear.position.z -= .025;
  group.add(rear);
  box(x, 3.22, z, 4.45, .10, .18, wood, group);

  block(x, .48, counterZ, 5.6, .96, .85, blue);
  box(x, 1, counterZ, 5.8, .11, 1.05, wood, group);
  const display = box(x, 1.36, counterZ, 4.56, .61, .81, '#c3e0fb', group);
  display.material = new THREE.MeshPhysicalMaterial({ color: '#b6d8f2', transparent: true, opacity: .31, depthWrite: false });
  for (const [index, flavor] of bensonFlavors.entries()) {
    const scoopX = x + (index - 2.5) * .69;
    box(scoopX, 1.13, counterZ, .57, .14, .64, ink, group);
    const scoop = new THREE.Mesh(new THREE.SphereGeometry(.24, 18, 12), new THREE.MeshStandardMaterial({ color: flavor.color }));
    scoop.position.set(scoopX, 1.26, counterZ);
    group.add(scoop);
  }
  for (let stripe = 0; stripe < 10; stripe++) {
    box(x + (stripe - 4.5) * .59, 2.52, counterZ, .59, .12, 1.45, stripe % 2 ? cream : blue, group);
  }
  box(x, 1.9, logoZ, 3.7, .85, .07, blue, group);
  if (import.meta.env) {
    const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}floors/1f/benson-logo.png`);
    map.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(2.98, .755),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    logo.position.set(x, 1.9, logoZ + .042);
    group.add(logo);
  }

  const tabletop = new THREE.MeshStandardMaterial({ color: '#c0885c' });
  const cups = ['#fff2d7', '#e49a91'].map(color => new THREE.MeshStandardMaterial({ color }));
  for (const [index, offset] of [-2.35, 2.35].entries()) {
    const tableX = x + offset;
    const tableZ = z + 2.65;
    block(tableX, .45, tableZ, 1.4, .90, 1.4, ink);
    group.children.at(-1).visible = false;
    box(tableX, .41, tableZ, .25, .82, .25, ink, group);
    cylinder(group, tableX, .85, tableZ, .79, .11, tabletop);
    cylinder(group, tableX - .24, .97, tableZ + .18, .092, .14, cups[index]);
    box(tableX + .22, .913, tableZ - .16, .29, .015, .21, cream, group).rotation.y = .24;
    for (const side of [-1, 1]) {
      const chairX = tableX + side * 1.10;
      block(chairX, .24, tableZ, .48, .48, .48, wood);
      box(chairX, .49, tableZ, .55, .11, .53, blue, group);
      box(chairX + side * .23, .72, tableZ, .09, .48, .52, blue, group);
    }
  }

  const normal = banner.material;
  const lit = sign(group, booth.name, x, 2.83, z, 4.15, .65, '#fff4c9', '#415b77', '#fff3d8');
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
