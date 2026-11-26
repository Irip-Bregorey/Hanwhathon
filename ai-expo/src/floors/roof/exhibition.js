import * as THREE from 'three';
import { box, sign } from '../room.js';
import { addLaunchPad, addVikingShip } from './attractions.js';
import { createLaunchShow } from './launch-show.js';
import { addNightSky } from './sky.js';

const roseGold = '#d89d82';
const apricot = '#ff9b62';

function exhibitModel(id, x, z, accent) {
  const model = new THREE.Group();
  model.position.set(x, 1.3, z);
  const material = new THREE.MeshStandardMaterial({ color: accent, metalness: .24, roughness: .32 });
  if (id === 'fireworks') {
    const positions = [];
    for (let i = 0; i < 48; i++) {
      const y = 1 - (i + .5) * 2 / 48;
      const radius = Math.sqrt(1 - y * y);
      const angle = i * 2.399963;
      const direction = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      positions.push(...direction.clone().multiplyScalar(.36).toArray());
      positions.push(...direction.multiplyScalar(.63 + .14 * (i % 2)).toArray());
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const bloom = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: accent }));
    bloom.position.y = .78;
    model.add(bloom);
    const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(.19, 1), material);
    spark.position.y = .78;
    model.add(spark);
  } else {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.23, .26, .9, 24), material);
    body.position.y = .52;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.23, .42, 24), material);
    nose.position.y = 1.18;
    const band = new THREE.Mesh(new THREE.TorusGeometry(.238, .024, 8, 24),
      new THREE.MeshBasicMaterial({ color: apricot }));
    band.rotation.x = Math.PI / 2;
    band.position.y = .74;
    model.add(body, nose, band);
  }
  return model;
}

function addTerrace(group, block) {
  box(0, -.017, 0, 33.98, .02, 23.98, '#5d485e', group);
  box(-.65, -.003, 0, 23.65, .015, 2.72, '#796077', group);
  for (const side of [-1, 1]) {
    box(-.65, .008, side * 1.37, 23.65, .017, .037, apricot, group);
  }

  const glass = new THREE.MeshPhysicalMaterial({
    color: '#d8afcf', transparent: true, opacity: .23, roughness: .3, depthWrite: false,
  });
  for (const [x, z, width, depth] of [
    [0, -11.84, 33.8, .14], [0, 11.84, 33.8, .14],
    [-16.84, 0, .14, 23.8], [16.84, 0, .14, 23.8],
  ]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(width, 1.06, depth), glass);
    panel.position.set(x, .56, z);
    group.add(panel);
    box(x, 1.1, z, width, .073, depth, roseGold, group);
  }
  for (const [x, z] of [[-13.4, -10], [-13.4, 10.4], [6.7, 10], [5.7, -10], [12.2, 9.9]]) {
    block(x, .26, z, 2.12, .52, .89, '#553d55');
    for (const offset of [-.66, 0, .66]) {
      const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(.39, 1),
        new THREE.MeshStandardMaterial({ color: offset === 0 ? '#789087' : '#516e66' }));
      plant.scale.set(1, 1.4, .85);
      plant.position.set(x + offset, .72, z);
      group.add(plant);
    }
  }
  sign(group, '한화 불꽃놀이 쇼', -15.1, 2.18, .05, 5.5, .85,
    apricot, '#281d38', '#ffe0cd').rotation.y = Math.PI / 2;
}

function addAudience(group, block) {
  const seats = [];
  const regular = new THREE.MeshStandardMaterial({ color: '#9d554b', roughness: .53 });
  const highlight = new THREE.MeshStandardMaterial({
    color: '#ed8b64', roughness: .43, emissive: '#ff824b', emissiveIntensity: .28,
  });
  box(5.6, .014, -.5, 6.42, .032, 9, '#67516b', group);
  for (const x of [3.9, 7.05]) {
    box(x, .031, -.5, 1.48, .02, 8.65, '#594358', group);
    for (const z of [-3.8, -2.15, -.5, 1.15, 2.8]) {
      block(x, .145, z, .48, .29, .69, '#514450');
      const cushion = box(x, .40, z, .8, .17, .91, '#9d554b', group);
      const back = box(x + .36, .73, z, .17, .59, .91, '#9d554b', group);
      cushion.material = back.material = regular;
      for (const armZ of [z - .47, z + .47]) {
        box(x + .025, .61, armZ, .69, .078, .095, '#df9b79', group);
      }
      seats.push({
        id: 'roof-seat-' + seats.length,
        x, z, yaw: Math.PI / 2,
        approach: { x: x - .92, z },
        interaction: {
          meshes: [cushion, back],
          setHovered(value) { cushion.material = back.material = value ? highlight : regular; },
        },
      });
    }
  }
  sign(group, '관람석 · 좌석을 눌러 착석', 7.85, 1.3, 6.6, 4.32, .65,
    apricot, '#2a2038', '#ffe3d6').rotation.y = Math.PI / 2;
  sign(group, '일어나려면 바닥을 누르세요', 7.84, .76, 6.6, 4.32, .48,
    '#bd86ad', '#2a2038', '#ffe3d6').rotation.y = Math.PI / 2;
  return seats;
}

function addShowBooths({ group, booths, block, kioskSize, addKioskInteraction }) {
  const positions = [[-1.8, 6.6], [4.6, 6.6]];
  booths.forEach((booth, index) => {
    const [x, z] = positions[index];
    Object.assign(booth, { x, z });
    const accent = booth.id === 'fireworks' ? '#ffa861' : '#d3c2fa';
    const firstMesh = group.children.length;
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, '#302844');
    box(x, 1.13, z, kioskSize.width, .12, kioskSize.depth, '#f5dfd3', group);
    const model = exhibitModel(booth.id, x, z, accent);
    group.add(model);
    addKioskInteraction(group, booth, kioskSize, accent, firstMesh, '#302844');
    booth.interaction.meshes.push(...model.children);
  });
}

export function decorateRoof(options) {
  const { group, block } = options;
  addTerrace(group, block);
  const launch = createLaunchShow(addLaunchPad(group, block));
  const animate = [addNightSky(group), launch.update, addVikingShip(group, block)];
  const seats = addAudience(group, block);
  addShowBooths(options);
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let start;
  return {
    seats,
    view: launch.view,
    leave: launch.leave,
    update(now) {
      start ??= now;
      const elapsed = (now - start) / 1000;
      for (const update of animate) update(elapsed, Boolean(reducedMotion?.matches));
    },
  };
}
