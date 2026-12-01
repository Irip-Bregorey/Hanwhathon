import * as THREE from 'three';
import { box, sign } from '../room.js';
import { addIndustryWall } from './industry-wall.js';
import { showBoothExterior } from '../booth-exterior.js';
import { industryExteriors } from './exteriors.js';

const ink = '#203734';
const teal = '#207770';
const light = '#a0d2cc';
const stone = '#ebe7df';
const bronze = '#e8a05b';
const water = '#3d7586';

function cylinder(group, x, y, z, radius, height, color, angle = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 16),
    new THREE.MeshStandardMaterial({ color, roughness: .58 }));
  mesh.position.set(x, y, z);
  mesh.rotation.z = angle;
  group.add(mesh);
}
function arrayOf(count, callback) {
  for (let i = 0; i < count; i++) callback(i);
}
const models = {
  'hanwha-energy'(group, { x, z }) {
    arrayOf(3, i => {
      const left = x - .72 + i * .72;
      box(left, 1.49, z, .56, .44, .52, i === 1 ? teal : light, group);
      box(left, 1.72, z, .42, .035, .4, bronze, group);
    });
    box(x, 1.29, z + .32, 2.1, .06, .055, teal, group);
  },
  qcells(group, { x, z }) {
    const panel = new THREE.Group();
    panel.position.set(x, 1.47, z);
    panel.rotation.x = -.32;
    box(0, 0, 0, 1.85, .07, .77, '#245371', panel);
    arrayOf(6, i => box((i - 2.5) * .3, .043, 0, .027, .015, .73, light, panel));
    arrayOf(3, i => box(0, .043, (i - 1) * .25, 1.82, .015, .02, light, panel));
    group.add(panel);
  },
  'hanwha-impact'(group, { x, z }) {
    cylinder(group, x - .58, 1.55, z, .22, .62, light);
    cylinder(group, x + .58, 1.55, z, .22, .62, bronze);
    box(x, 1.5, z, 1.1, .12, .12, teal, group);
    box(x, 1.7, z, .37, .37, .37, ink, group);
  },
  'hanwha-power'(group, { x, z }) {
    cylinder(group, x, 1.52, z, .27, 1.47, ink, Math.PI / 2);
    arrayOf(5, i => cylinder(group, x + (i - 2) * .28, 1.52, z, .37, .073, i % 2 ? light : bronze, Math.PI / 2));
  },
  'hanwha-ocean'(group, { x, z }) {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(.44, .29, 1.85, 5),
      new THREE.MeshStandardMaterial({ color: water }));
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(.65, 1, 1);
    hull.position.set(x, 1.37, z);
    group.add(hull);
    arrayOf(3, i => box(x + (i - 1) * .43, 1.58, z, .35, .22, .49, light, group));
    box(x -.76, 1.67, z, .29, .31, .44, stone, group);
  },
  'hanwha-engine'(group, { x, z }) {
    box(x, 1.33, z, 1.86, .25, .62, ink, group);
    arrayOf(4, i => cylinder(group, x + (i - 1.5) * .36, 1.63, z, .15, .41, i % 2 ? light : teal));
    cylinder(group, x, 1.36, z + .38, .065, 1.9, bronze, Math.PI / 2);
  },
  'hanwha-advanced-materials'(group, { x, z }) {
    arrayOf(5, i => box(x + i * .055 - .15, 1.2 + i * .09, z, 1.4, .075, .67,
      i % 2 ? teal : light, group));
    box(x + .84, 1.37, z, .5, .3, .56, bronze, group);
  },
  'hanwha-totalenergies'(group, { x, z }) {
    arrayOf(3, i => cylinder(group, x + (i - 1) * .59, 1.38, z, .23, .21 + .1 * i, i % 2 ? bronze : light));
    arrayOf(6, i => cylinder(group, x + (i - 2.5) * .2, 1.25, z + .35, .057, .09, teal));
  },
  'yeocheon-ncc'(group, { x, z }) {
    arrayOf(3, i => {
      const tower = x + (i - 1) * .6;
      cylinder(group, tower, 1.51, z, .17, .54 + i * .15, i % 2 ? light : teal);
      box(tower, 1.3, z + .31, .09, .09, .46, bronze, group);
    });
    box(x, 1.3, z + .51, 1.45, .09, .09, bronze, group);
  },
};

export function decorateExhibit({ group, booths, kioskSize, block }, decorateBooth) {
  const zoneColors = { 에너지: '#8fccc1', 해양: '#92becb', 소재: '#e2c3a0' };
  box(0, -.035, 0, 31.8, .025, 27.8, '#e0e0da', group);
  addIndustryWall(group, block);
  for (const booth of booths) {
    const first = group.children.length;
    const { x, z } = booth;
    const tone = zoneColors[booth.zone];
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, ink);
    box(x, .02, z, kioskSize.width + .3, .022, kioskSize.depth + .38, tone, group);
    box(x, 1.1, z, kioskSize.width, .12, kioskSize.depth, stone, group);
    models[booth.id](group, booth);
    sign(group, booth.theme, x, 2.12, z + .18, 2.7, .48, tone);
    decorateBooth(group, booth, tone, kioskSize);
    booth.interaction.meshes = group.children.slice(first).filter(mesh => mesh.isMesh && mesh.visible);
    showBoothExterior(group, booth, industryExteriors[booth.id]);
  }
}
