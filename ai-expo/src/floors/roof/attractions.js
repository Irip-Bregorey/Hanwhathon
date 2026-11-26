import * as THREE from 'three';
import { box, sign } from '../room.js';

const orange = '#ff793e';
const metal = '#594558';
const pale = '#f7d6c6';

function cylinder(group, top, bottom, height, y, color, glowing = false) {
  const material = glowing
    ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .83 })
    : new THREE.MeshStandardMaterial({ color, roughness: .43, metalness: .18 });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 22), material);
  mesh.position.y = y;
  group.add(mesh);
  return mesh;
}

function beam(group, from, to, width, color) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const center = new THREE.Vector3().lerpVectors(start, end, .5);
  const bar = box(center.x, center.y, center.z, width, start.distanceTo(end), width, color, group);
  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
  return bar;
}

function markerBar(group, x, y, z, w, h, d, color) {
  const mesh = box(x, y, z, w, h, d, color, group);
  mesh.material = new THREE.MeshBasicMaterial({ color });
  return mesh;
}

function arena(group, block, x, z, width, depth) {
  block(x, .17, z, width, .34, depth, '#382c46');
  for (const side of [-1, 1]) {
    markerBar(group, x + side * (width / 2 - .12), .35, z, .055, .03, depth - .22, orange);
    markerBar(group, x, .35, z + side * (depth / 2 - .12), width - .22, .03, .055, orange);
  }
}

export function addLaunchPad(group, block) {
  const x = -8.7;
  const z = -5.7;
  arena(group, block, x, z, 6, 5.9);
  const pad = new THREE.Group();
  pad.position.set(x, .35, z);
  group.add(pad);
  cylinder(pad, 2.1, 2.1, .36, .18, '#746477');
  cylinder(pad, 1.51, 1.68, .19, .44, '#a98a92');
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.76, 44),
    new THREE.MeshBasicMaterial({ color: '#ffb274', side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = .37;
  pad.add(ring);

  for (const side of [-1, 1]) {
    const towerZ = side * 1.95;
    beam(pad, [-1.34, 0, towerZ], [-.98, 4.5, towerZ], .17, metal);
    beam(pad, [-1.34, 0, towerZ + .43], [-.98, 4.5, towerZ], .12, '#88798a');
    markerBar(pad, -.98, 4.5, towerZ, .22, .12, .22, orange);
  }
  const rocket = new THREE.Group();
  rocket.name = 'roof-launch-vehicle';
  pad.add(rocket);
  cylinder(rocket, .49, .57, 2.35, 1.42, pale);
  cylinder(rocket, .5, .503, .28, 1.78, orange);
  cylinder(rocket, .32, .49, .55, 2.84, '#efb287');
  cylinder(rocket, 0, .32, .62, 3.42, pale);
  cylinder(rocket, .39, .34, .27, .14, '#554156');
  for (const side of [-1, 1]) {
    const fin = box(0, .57, side * .57, .18, .69, .41, '#c3684b', rocket);
    fin.rotation.x = side * -.32;
  }
  const exhaust = cylinder(rocket, .26, .045, 1.16, -.57, '#ff8e4e', true);
  const exhaustCore = cylinder(rocket, .14, .025, .8, -.41, '#fff0b7', true);

  sign(group, '우주 발사대', x + 2.63, 1.39, z, 3.62, .68, orange, '#2b203b', '#ffe1cd').rotation.y = Math.PI / 2;
  function updateVehicle(cycle, now, calm) {
    const flight = Math.max(0, (cycle - 3.4) / 4.5);
    rocket.visible = flight < 1;
    rocket.position.set(-1.9 * flight, .54 + 18 * flight ** 1.38, 0);
    const lighting = rocket.visible && cycle >= 3.4;
    exhaust.visible = exhaustCore.visible = lighting;
    if (lighting) {
      const pulse = calm ? .9 : .88 + .12 * Math.sin(now * 19);
      exhaust.scale.y = pulse;
      exhaustCore.scale.y = 1.8 - pulse;
    }
  }
  return { x, z, updateVehicle };
}

function addHull(ship) {
  const profile = new THREE.Shape();
  profile.moveTo(-2.55, .32);
  profile.quadraticCurveTo(-2.1, -.82, -1.3, -.94);
  profile.quadraticCurveTo(0, -1.26, 1.33, -.9);
  profile.quadraticCurveTo(2.22, -.56, 2.6, .38);
  profile.quadraticCurveTo(1.81, .15, 1.36, .15);
  profile.lineTo(-1.58, .15);
  profile.quadraticCurveTo(-2.1, .17, -2.55, .32);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(profile, {
    depth: 1.26, bevelThickness: .09, bevelSize: .08, bevelSegments: 2, curveSegments: 13,
  }), new THREE.MeshStandardMaterial({ color: '#9d422d', roughness: .48, metalness: .12 }));
  hull.rotation.y = Math.PI / 2;
  hull.position.x = -.63;
  ship.add(hull);
  box(0, .18, 0, 1.34, .12, 3.68, pale, ship);
  box(0, .51, .44, .86, .6, .84, '#f8c098', ship);
  box(0, .86, .44, 1.03, .12, .9, '#752b33', ship);
  for (const side of [-1, 1]) {
    for (const z of [-1.32, -.78, -.24, .3, .84, 1.38]) {
      cylinderWindow(ship, side, z);
    }
  }
  markerBar(ship, .73, -.44, 0, .04, .037, 3.44, '#ffd492');
  sign(ship, '한화함선', .751, -.25, 0, 2.86, .37, orange, '#65283b', '#fff4e2').rotation.y = Math.PI / 2;
}

const portGeometry = new THREE.CylinderGeometry(.083, .083, .035, 14);
const portMaterial = new THREE.MeshBasicMaterial({ color: '#ffcd8b' });

function cylinderWindow(ship, side, z) {
  const window = new THREE.Mesh(portGeometry, portMaterial);
  window.rotation.z = Math.PI / 2;
  window.position.set(side * .68, -.59, z);
  ship.add(window);
}

export function addVikingShip(group, block) {
  const x = -8.9;
  const z = 5.5;
  arena(group, block, x, z, 5.8, 9.9);
  for (const side of [-1, 1]) {
    const frameX = x + side * 1.78;
    for (const foot of [-1, 1]) {
      beam(group, [frameX, .36, z + foot * 2.76], [frameX, 5.8, z], .19, '#aa6b72');
    }
  }
  beam(group, [x - 2.03, 5.8, z], [x + 2.03, 5.8, z], .27, '#ed9c76');
  const pendulum = new THREE.Group();
  pendulum.name = 'roof-viking-pendulum';
  pendulum.position.set(x, 5.75, z);
  group.add(pendulum);
  for (const side of [-1, 1]) {
    beam(pendulum, [0, 0, 0], [side * .55, -3.92, 0], .09, '#f4ac85');
    beam(pendulum, [0, 0, 0], [0, -3.91, side * 1.54], .078, '#f4ac85');
  }
  const ship = new THREE.Group();
  ship.position.y = -4.02;
  pendulum.add(ship);
  addHull(ship);
  sign(group, '한화함선 바이킹', x + 2.64, 1.45, z, 3.87, .67, orange, '#2b203b', '#ffe1cd').rotation.y = Math.PI / 2;
  return (now, calm) => { pendulum.rotation.x = calm ? .18 : Math.sin(now * Math.PI * 2 / 5.9) * .62; };
}
