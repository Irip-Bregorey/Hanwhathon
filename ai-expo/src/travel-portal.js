import * as THREE from 'three';
import { sign } from './floors/room.js';
import { addLightColumn } from './light-column.js';

export const playgroundPortal = Object.freeze({ x: 22.5, z: -5.3 });
export const ballparkPortal = Object.freeze({ x: 0, z: 24 });

export function addTravelPortal(group, { x, z, name, destination, arrival }) {
  const orange = '#ff6a13';
  const ink = '#26354b';
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.38, .12, 64),
    new THREE.MeshStandardMaterial({ color: ink, metalness: .45, roughness: .48 }));
  platform.position.set(x, .055, z);
  group.add(platform);

  const trim = new THREE.Mesh(new THREE.RingGeometry(1.96, 2.1, 64),
    new THREE.MeshBasicMaterial({ color: orange }));
  trim.rotation.x = -Math.PI / 2;
  trim.position.set(x, .119, z);
  group.add(trim);

  const column = addLightColumn(group, x, z);
  column.material.uniforms.power.value = .68;
  const front = sign(group, name, x, 3.92, z + .15, 3.8, .56, orange, ink, '#fff1dc');
  const back = front.clone();
  back.rotation.y = Math.PI;
  back.position.z = z - .15;
  group.add(back);

  let hovered = false;
  let nearby = false;
  const illuminate = () => {
    column.material.uniforms.power.value = hovered || nearby ? 1 : .68;
  };
  return {
    id: 'portal-to-' + destination, name, destination, arrival, x, z,
    interaction: {
      meshes: [platform, trim, column, front, back],
      bounds: new THREE.Box3(new THREE.Vector3(x - 1.87, 0, z - .49),
        new THREE.Vector3(x + 1.87, 4.5, z + .49)),
      setHovered(value) { hovered = value; illuminate(); },
      setNearby(value) { nearby = value; illuminate(); },
      update(now, reducedMotion) { column.material.uniforms.time.value = reducedMotion ? 0 : now / 1000; },
    },
  };
}
