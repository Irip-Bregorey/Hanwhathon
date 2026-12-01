import * as THREE from 'three';
import { box, sign } from './floors/room.js';
import { addLightColumn } from './light-column.js';

export const playgroundPortal = Object.freeze({ x: 22.5, z: -2.8 });
export const ballparkPortal = Object.freeze({ x: 0, z: 24 });

const orange = '#ff6a13';
const ink = '#26354b';
const chalk = '#fff4de';

function addBallparkEntrance(group, x, z) {
  const turf = new THREE.Mesh(new THREE.CircleGeometry(1.94, 64),
    new THREE.MeshStandardMaterial({ color: '#43804f' }));
  turf.rotation.x = -Math.PI / 2;
  turf.position.set(x, .118, z);
  group.add(turf);
  box(x, .123, z, 1.86, .009, 1.86, '#b4764c', group).rotation.y = Math.PI / 4;
  for (const side of [-1, 1]) {
    box(x + side * .65, .135, z + .65, 1.84, .009, .04, chalk, group).rotation.y = side * Math.PI / 4;
    box(x + side * 1.3, .149, z, .23, .04, .23, chalk, group).rotation.y = Math.PI / 4;
  }
  box(x, .149, z - 1.3, .23, .04, .23, chalk, group).rotation.y = Math.PI / 4;

  const outline = new THREE.Shape();
  outline.moveTo(-.26, .18);
  outline.lineTo(.26, .18);
  outline.lineTo(.26, -.02);
  outline.lineTo(0, -.25);
  outline.lineTo(-.26, -.02);
  outline.closePath();
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(outline), new THREE.MeshBasicMaterial({ color: chalk }));
  plate.name = 'ballpark-home-plate';
  plate.rotation.x = -Math.PI / 2;
  plate.position.set(x, .151, z + 1.3);
  group.add(plate);

  box(x, 4.2, z, 4.36, 1.2, .29, ink, group);
  box(x, 4.83, z, 4.43, .10, .34, orange, group);
  for (const side of [-1, 1]) {
    const marquee = sign(group, 'HANWHA EAGLES', x, 4.47, z + side * .153, 3.8, .47, orange, ink, chalk);
    marquee.rotation.y = side === 1 ? 0 : Math.PI;
    for (const edge of [-1, 1]) box(x + edge * 2.03, 4.47, z + side * .151, .13, .25, .026, chalk, group);
  }
}

export function addTravelPortal(group, { x, z, name, destination, arrival }) {
  const firstMesh = group.children.length;
  const ballparkEntrance = destination === 'eagles-park';
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.38, .12, 64),
    new THREE.MeshStandardMaterial({ color: ink, metalness: .45, roughness: .48 }));
  platform.position.set(x, .055, z);
  group.add(platform);

  const trim = new THREE.Mesh(new THREE.RingGeometry(1.96, 2.1, 64),
    new THREE.MeshBasicMaterial({ color: orange }));
  trim.rotation.x = -Math.PI / 2;
  trim.position.set(x, .119, z);
  group.add(trim);

  if (ballparkEntrance) addBallparkEntrance(group, x, z);

  const column = addLightColumn(group, x, z);
  column.material.uniforms.power.value = .68;
  const faceOffset = ballparkEntrance ? .164 : .15;
  const front = sign(group, name, x, 3.92, z + faceOffset, 3.8, .56, orange, ink, '#fff1dc');
  const back = front.clone();
  back.rotation.y = Math.PI;
  back.position.z = z - faceOffset;
  group.add(back);

  let hovered = false;
  let nearby = false;
  const illuminate = () => {
    column.material.uniforms.power.value = hovered || nearby ? 1 : .68;
  };
  return {
    id: 'portal-to-' + destination, name, destination, arrival, x, z,
    interaction: {
      meshes: group.children.slice(firstMesh),
      bounds: new THREE.Box3(new THREE.Vector3(x - 1.87, 0, z - .49),
        new THREE.Vector3(x + 1.87, 4.5, z + .49)),
      setHovered(value) { hovered = value; illuminate(); },
      setNearby(value) { nearby = value; illuminate(); },
      update(now, reducedMotion) { column.material.uniforms.time.value = reducedMotion ? 0 : now / 1000; },
    },
  };
}
