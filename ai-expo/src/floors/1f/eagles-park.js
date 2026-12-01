import * as THREE from 'three';
import { button, element } from '../../exhibit.js';
import { contract } from '../../layout.js';
import { addTravelPortal, ballparkPortal, playgroundPortal } from '../../travel-portal.js';
import { box, sign } from '../room.js';
import { addEaglesCheerleaders, addEaglesScoreboard } from './eagles-scoreboard.js';

if (import.meta.env) void import('./eagles-park.css');

const orange = '#ff6a13';
const ink = '#20272f';
const chalk = '#fff4de';
const clay = '#a85e37';
const wallBlue = '#213547';
const outfieldRadius = 29.5;
const home = { x: 0, z: 15 };
const mound = { x: 0, z: 7.4 };
const bases = [{ x: 8.4, z: 6.6 }, { x: 0, z: -1.8 }, { x: -8.4, z: 6.6 }];

function groundShape(group, points, y, color) {
  const shape = new THREE.Shape();
  for (const [index, { x, z }] of points.entries()) {
    if (index === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  shape.closePath();
  const surface = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color }));
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = y;
  group.add(surface);
}

function segment(group, from, to, y, thickness, height, color) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const mesh = box((from.x + to.x) / 2, y, (from.z + to.z) / 2, Math.hypot(dx, dz), height, thickness, color, group);
  mesh.rotation.y = Math.atan2(-dz, dx);
  return mesh;
}

function disc(group, { x, z }, radius, y, color) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, .022, 56),
    new THREE.MeshStandardMaterial({ color }));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function drawDiamond(group, colliders) {
  box(0, -.12, 4, 54, .2, 46, '#9b9790', group);
  box(0, -.012, 1.8, 44, .02, 36.4, '#3e6f4e', group);
  box(0, -.008, 21.65, 44, .025, 8.3, '#bbb6ab', group);
  box(0, .007, 20.75, 4.8, .012, 10, '#ded2bd', group);
  for (const x of [-16.6, 16.6]) {
    box(x, .008, 22.3, 8.3, .014, .08, '#f9e7c8', group);
  }
  const arc = Array.from({ length: 33 }, (_, index) => {
    const angle = (index / 32 - .5) * Math.PI / 2;
    return { x: Math.sin(angle) * outfieldRadius, z: home.z - Math.cos(angle) * outfieldRadius };
  });
  const outfieldZ = home.z - outfieldRadius;
  const mowingWidth = 3.3;
  const bands = Array.from({ length: Math.floor(outfieldRadius / mowingWidth) },
    (_, index) => outfieldZ + (index + 1) * mowingWidth);
  const stripeZ = [...new Set([...arc.map(point => +point.z.toFixed(5)), ...bands, home.z])].sort((a, b) => a - b);
  const halfWidth = z => Math.min(home.z - z, Math.sqrt(Math.max(0, outfieldRadius ** 2 - (home.z - z) ** 2)));
  for (const [index, z] of stripeZ.slice(0, -1).entries()) {
    const nextZ = stripeZ[index + 1];
    const nearWidth = halfWidth(z);
    const farWidth = halfWidth(nextZ);
    const band = Math.floor(((z + nextZ) / 2 - outfieldZ) / mowingWidth);
    groundShape(group, [
      { x: -nearWidth, z }, { x: nearWidth, z },
      { x: farWidth, z: nextZ }, { x: -farWidth, z: nextZ },
    ], .004, band % 2 ? '#539052' : '#477e49');
  }
  arc.slice(1).forEach((to, index) => {
    segment(group, arc[index], to, .012, 2.1, .02, '#a87351');
    const fence = segment(group, arc[index], to, .7, .22, 1.4, index % 2 ? wallBlue : '#273d50');
    colliders.push(new THREE.Box3().setFromObject(fence));
    segment(group, arc[index], to, 1.43, .24, .085, orange);
  });

  groundShape(group, [{ x: 0, z: 17.1 }, { x: 10.15, z: 6.6 }, { x: 0, z: -4.2 }, { x: -10.15, z: 6.6 }], .024, clay);
  groundShape(group, [{ x: 0, z: 12.4 }, { x: 5.8, z: 6.6 }, { x: 0, z: .8 }, { x: -5.8, z: 6.6 }], .031, '#57925d');
  for (const end of [arc[0], arc.at(-1)]) {
    segment(group, home, end, .052, .075, .012, chalk);
    box(end.x, 2.9, end.z, .11, 5.8, .11, '#ffb228', group);
  }
  bases.forEach(({ x, z }) => { box(x, .095, z, .40, .10, .40, chalk, group).rotation.y = Math.PI / 4; });
  disc(group, mound, 1.48, .047, '#b87448');
  box(mound.x, .07, mound.z, .64, .034, .15, chalk, group);
  disc(group, home, 1.54, .065, '#b87448');
  groundShape(group, [
    { x: -.28, z: 14.78 }, { x: .28, z: 14.78 }, { x: .28, z: 15.06 },
    { x: 0, z: 15.32 }, { x: -.28, z: 15.06 },
  ], .083, chalk);
  for (const x of [-.88, .88]) {
    for (const z of [14.45, 15.67]) box(x, .09, z, .67, .01, .038, chalk, group);
    for (const side of [-1, 1]) box(x + side * .335, .09, 15.06, .038, .01, 1.22, chalk, group);
  }
}

function drawGrandstand(group, colliders) {
  const seats = [];
  for (const side of [-1, 1]) {
    const x = side * 25.25;
    box(x, 4.45, 1, 5.4, .19, 25.8, wallBlue, group);
    box(side * 22.5, 4.39, 1, .14, .28, 25.82, orange, group);
    for (const z of [-10.7, .9, 12.7]) box(side * 27.66, 2.19, z, .2, 4.38, .2, wallBlue, group);
    const banner = sign(group, 'HANWHA EAGLES', side * 22.38, 3.93, 2.4, 10, .55, orange, wallBlue, chalk);
    banner.rotation.y = -side * Math.PI / 2;
  }
  for (let row = 0; row < 5; row++) {
    const y = .43 + row * .68;
    for (const x of [-16, -8, 0, 8, 16]) {
      box(x, y / 2, -16.4 - row * .85, 7.75, y, .85, '#3e4953', group);
      for (let seat = 0; seat < 8; seat++) {
        seats.push([x + (seat - 3.5) * .88, y + .14, -16.6 - row * .85, .63, .28, .27,
          row < 2 ? '#f46a21' : '#c75020']);
      }
    }
    for (const side of [-1, 1]) {
      const x = side * (23 + row * .8);
      box(x, y / 2, 2, .8, y, 23, '#3e4953', group);
      for (let seat = 0; seat < 22; seat++) {
        seats.push([x, y + .13, seat - 8.5, .27, .26, .68, row % 2 ? '#d4521d' : '#f7823e']);
      }
    }
  }
  const seating = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial(), seats.length);
  const matrix = new THREE.Matrix4();
  seats.forEach(([x, y, z, width, height, depth, color], index) => {
    seating.setMatrixAt(index, matrix.makeScale(width, height, depth).setPosition(x, y, z));
    seating.setColorAt(index, new THREE.Color(color));
  });
  group.add(seating);
  for (const x of [-22, 22]) {
    for (const z of [-13, 12]) {
      box(x, 4.3, z, .21, 8.6, .21, '#536472', group);
      box(x, 8.55, z, 2.4, .86, .28, '#29343e', group);
      for (const offset of [-.8, 0, .8]) {
        box(x + offset, 8.55, z + .16, .56, .54, .05, '#ffffe9', group);
      }
    }
    const side = Math.sign(x);
    const dugoutX = x * .61;
    colliders.push(new THREE.Box3(
      new THREE.Vector3(dugoutX - 2.7, 0, 10.9), new THREE.Vector3(dugoutX + 2.7, 2, 13.1),
    ));
    box(dugoutX, .11, 12, 5.4, .22, 2.2, '#696d6c', group);
    box(dugoutX, 1.05, 13, 5.4, 1.9, .15, wallBlue, group);
    for (const edge of [-1, 1]) box(dugoutX + edge * 2.63, 1.05, 12, .14, 1.9, 2.12, wallBlue, group);
    box(dugoutX, .52, 12.56, 4.85, .14, .48, '#e0672b', group);
    box(dugoutX, 2.08, 12, 5.65, .19, 2.46, orange, group);
    const label = sign(group, side > 0 ? 'EAGLES DUGOUT' : 'VISITOR DUGOUT', dugoutX, 1.78, 10.82,
      4.65, .36, orange, wallBlue, chalk);
    label.rotation.y = Math.PI;
  }
}

function drawBackstop(group, colliders) {
  const bottom = .64;
  const top = 3.85;
  const z = 18.6;
  const lines = [];
  for (const [left, right] of [[-12, -3.05], [3.05, 12]]) {
    const padding = box((left + right) / 2, bottom / 2, z, right - left, bottom, .21, wallBlue, group);
    colliders.push(new THREE.Box3().setFromObject(padding));
    box((left + right) / 2, top, z, right - left, .08, .08, wallBlue, group);
    for (const x of [left, (left + right) / 2, right]) box(x, top / 2, z, .085, top, .085, wallBlue, group);
    for (let x = left; x <= right; x += .24) lines.push(x, bottom, z, x, top, z);
    for (let y = bottom; y < top; y += .24) lines.push(left, y, z, right, y, z);
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  group.add(new THREE.LineSegments(mesh, new THREE.LineBasicMaterial({ color: '#263845', opacity: .46, transparent: true })));
}

function timingDrill({ title, ready, action, duration, onResult }) {
  return {
    startLabel: title + ' 시작',
    slide: { chapter: '체험', title, summary: '공이 주황색 구간에 들어오면 버튼을 누르세요.', points: [] },
    render({ closeBooth, returnToSlides }) {
      const content = element('section', '', { className: 'eagles-drill' });
      const meter = element('div', '', { className: 'eagles-meter' });
      const ball = element('span', '⚾', { className: 'eagles-ball' });
      meter.setAttribute('aria-hidden', 'true');
      meter.append(element('span', '', { className: 'eagles-zone' }), ball);
      const result = element('p', '준비 버튼을 눌러 주세요.', { role: 'status' });
      let motion;
      const finish = position => {
        motion.onfinish = null;
        motion.cancel();
        motion = null;
        const success = position >= .63 && position <= .84;
        if (!content.isConnected) return;
        onResult(success ? 'home-run' : 'out');
        closeBooth();
      };
      const control = button(ready, () => {
        if (motion) {
          const position = Number(motion.currentTime) / duration;
          finish(position);
          return;
        }
        motion = ball.animate([{ left: '0%' }, { left: '100%' }], { duration, fill: 'forwards' });
        motion.onfinish = () => finish(1);
        control.textContent = action;
        result.textContent = '공이 움직입니다.';
      }, { className: 'primary' });
      const actions = element('div', '', { className: 'eagles-actions' });
      actions.append(control, button('안내 보기', returnToSlides), button('경기장으로', closeBooth));
      content.append(meter, result, actions);
      return content;
    },
  };
}

function addStation(group, point, id, name, summary, drill) {
  const { x, z } = point;
  const placard = sign(group, name, x + 1.53, 1.06, z + .39, 1.9, .41, orange, ink);
  const reverse = placard.clone();
  reverse.rotation.y = Math.PI;
  reverse.position.z -= .018;
  group.add(reverse);
  box(x + 1.53, .48, z + .38, .08, .96, .08, ink, group);
  const target = disc(group, point, .65, .025, orange);
  target.visible = false;
  let hovered = false;
  let nearby = false;
  return {
    id, name, x, z, standing: true,
    slides: [{ chapter: '경기장', title: name, summary, points: [] }],
    activity: timingDrill({ title: name, ...drill }),
    interaction: {
      meshes: [placard, reverse],
      bounds: new THREE.Box3(new THREE.Vector3(x - .55, 0, z - .45), new THREE.Vector3(x + 2.33, 1.35, z + .5)),
      setHovered(value) { hovered = value; target.visible = hovered || nearby; },
      setNearby(value) { nearby = value; target.visible = hovered || nearby; },
      update() {},
    },
  };
}

export function createEaglesPark() {
  const group = new THREE.Group();
  const colliders = [];
  drawDiamond(group, colliders);
  drawGrandstand(group, colliders);
  drawBackstop(group, colliders);
  const scoreboard = addEaglesScoreboard(group);
  const updateCheerleaders = addEaglesCheerleaders(group, colliders);
  const returnGate = addTravelPortal(group, {
    ...ballparkPortal, name: 'Hanwha Playground 복귀', destination: '1f',
    arrival: { x: playgroundPortal.x + 2.3, z: playgroundPortal.z + .95, yaw: Math.PI - .16, pitch: .39 },
  });
  const booths = [
    addStation(group, home, 'eagles-batting', '시타 체험', '홈플레이트에서 스윙하고, 전광판에서 홈런이나 아웃 결과를 확인하세요.', {
      ready: '투구 받기', action: '스윙', duration: 1280, onResult: scoreboard.play,
    }),
  ];
  return {
    group, booths, portals: [returnGate], colliders,
    background: new THREE.Color('#adcfe9'),
    spawn: { x: ballparkPortal.x + 2.35, z: ballparkPortal.z - .95 },
    canWalk: (x, z, radius) => Math.abs(x) + radius <= 21.7 && z - radius >= -13.7 && z + radius <= 25.5,
    footOffset: contract.avatarFootOffset,
    statusMessage: scoreboard.status,
    update(now, { reducedMotion } = {}) {
      scoreboard.update(now);
      updateCheerleaders(now, scoreboard.result, reducedMotion);
    },
    view: scoreboard.view,
    leave: scoreboard.stop,
  };
}
