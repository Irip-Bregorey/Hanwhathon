import * as THREE from 'three';
import { sign } from './room.js';

const cube = new THREE.BoxGeometry(1, 1, 1);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 24);
const cone = new THREE.ConeGeometry(1, 1, 24);
const sphere = new THREE.SphereGeometry(1, 24, 12);
const hemisphere = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const geometries = new Map();
const materials = new Map();
const up = new THREE.Vector3(0, 1, 0);

function surface(color, finish) {
  const key = color + finish;
  if (!materials.has(key)) {
    const material = finish === 'glow'
      ? new THREE.MeshBasicMaterial({ color })
      : new THREE.MeshStandardMaterial({
        color, metalness: finish === 'metal' ? .62 : .06, roughness: finish === 'metal' ? .34 : .68,
        ...(finish === 'glass' ? { transparent: true, opacity: .46, depthWrite: false, side: THREE.DoubleSide } : {}),
      });
    materials.set(key, material);
  }
  return materials.get(key);
}

export function showBoothExterior(group, booth, draw) {
  // Retain the original pick meshes and their transforms. Raycaster tests these explicit
  // meshes even when hidden. The replacement geometry is never registered for picking.
  for (const mesh of booth.interaction.meshes) {
    if (mesh.position.y < 3.1) mesh.visible = false;
  }
  const display = new THREE.Group();
  display.name = `booth-exterior:${booth.id}`;
  display.position.set(booth.x, 0, booth.z);
  group.add(display);

  const add = (geometry, x, y, z, sx, sy, sz, color, finish = '') => {
    const mesh = new THREE.Mesh(geometry, surface(color, finish));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    display.add(mesh);
    return mesh;
  };
  draw({
    box: (...args) => add(cube, ...args),
    label: (x, y, z, width, height, accent, backing, name = booth.name) =>
      sign(display, name, x, y, z, width, height, accent, backing),
    drum: (x, y, z, r, h, color, finish) => add(cylinder, x, y, z, r, h, r, color, finish),
    cone: (x, y, z, r, h, color, finish) => add(cone, x, y, z, r, h, r, color, finish),
    orb: (x, y, z, r, color, finish) => add(sphere, x, y, z, r, r, r, color, finish),
    dome: (x, y, z, r, color) => add(hemisphere, x, y, z, r, r, r, color),
    ring(x, y, z, r, thickness, color, finish = '', arc = Math.PI * 2) {
      const key = `ring:${r}:${thickness}:${arc}`;
      if (!geometries.has(key)) geometries.set(key, new THREE.TorusGeometry(r, thickness, 8, 40, arc));
      return add(geometries.get(key), x, y, z, 1, 1, 1, color, finish);
    },
    sector(x, y, z, radius, height, start, arc, color) {
      const key = `sector:${start}:${arc}`;
      if (!geometries.has(key)) geometries.set(key, new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, start, arc));
      return add(geometries.get(key), x, y, z, radius, height, radius, color);
    },
    beam(from, to, radius, color, finish = '') {
      const start = new THREE.Vector3(...from);
      const direction = new THREE.Vector3(...to).sub(start);
      const length = direction.length();
      const center = start.addScaledVector(direction, .5);
      const mesh = add(cylinder, center.x, center.y, center.z, radius, length, radius, color, finish);
      mesh.quaternion.setFromUnitVectors(up, direction.normalize());
      return mesh;
    },
  });
}
