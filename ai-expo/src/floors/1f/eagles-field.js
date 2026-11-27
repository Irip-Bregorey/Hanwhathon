import * as THREE from 'three';
import { button, element } from '../../exhibit.js';
import { box, sign } from '../room.js';
if (import.meta.env) void import('./eagles-field.css');

const teamOrange = '#ff6a13';
const teamInk = '#20232a';
const lineColor = '#fff5e5';
const home = { x: 47.5, z: 9.6 };
const baseline = 5.8;
const diagonal = 2.58;
const mound = { x: home.x - diagonal, z: home.z - diagonal };

const batting = {
  id: 'eagles-batting', name: '한화 이글스 시타', label: '스윙',
  description: '홈플레이트에서 타석에 서세요. 타이밍을 맞춰 공을 쳐 보세요.',
  ready: '투구 받기', early: '스윙이 빨랐어요.', late: '스윙이 늦었어요.',
  good: '안타! 공을 정확히 맞혔어요.', duration: 1250,
};
const pitching = {
  id: 'eagles-pitching', name: '한화 이글스 시구', label: '던지기',
  description: '투구대에서 홈플레이트를 향해 공을 던져 보세요.',
  ready: '투구 준비', early: '릴리스가 빨랐어요.', late: '릴리스가 늦었어요.',
  good: '스트라이크! 공이 스트라이크 존에 들어갔어요.', duration: 1550,
};

function timingActivity(mode) {
  return {
    startLabel: mode.name + ' 시작',
    slide: { chapter: '체험', title: mode.name, summary: '공이 주황색 구간에 들어오는 순간 버튼을 누르세요.', points: [] },
    render({ returnToSlides, closeBooth }) {
      const area = element('section', '', { className: 'lobby-activity eagles-activity' });
      const meter = element('div', '', { className: 'eagles-meter' });
      const zone = element('span', '', { className: 'eagles-zone' });
      const ball = element('span', '⚾', { className: 'eagles-ball' });
      meter.setAttribute('aria-hidden', 'true');
      meter.append(zone, ball);
      const status = element('p', '준비 버튼을 눌러 주세요.', { role: 'status' });
      const actions = element('div', '', { className: 'lobby-actions' });
      let motion;
      const finish = message => {
        motion.onfinish = null;
        motion.cancel();
        motion = null;
        status.textContent = message;
        control.textContent = mode.ready;
      };
      const control = button(mode.ready, () => {
        if (motion) {
          const progress = motion.currentTime / mode.duration;
          finish(progress < .65 ? mode.early : progress > .85 ? mode.late : mode.good);
          return;
        }
        status.textContent = '공이 움직입니다.';
        motion = ball.animate([{ left: '0%' }, { left: '100%' }], { duration: mode.duration, fill: 'forwards' });
        motion.onfinish = () => finish(mode.late);
        control.textContent = mode.label;
      }, { className: 'primary' });
      actions.append(control, button('경기장 안내', returnToSlides), button('체험 나가기', closeBooth));
      area.append(meter, status, actions);
      return area;
    },
  };
}

function fieldWedge(group, radius, y, color) {
  const geometry = new THREE.CircleGeometry(radius, 40, 0, Math.PI / 2);
  const sector = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color }));
  // The sector extends along the negative X and Z baselines from home.
  sector.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ');
  sector.position.set(home.x, y, home.z);
  group.add(sector);
}

function station(group, point, mode, firstMesh, signOffsetX) {
  const { x, z } = point;
  const signX = x + signOffsetX;
  const signZ = z + .45;
  box(signX, .54, signZ, .09, 1.08, .09, teamInk, group);
  const label = sign(group, mode.name, signX, 1.15, signZ, 1.7, .39, teamOrange, teamInk);
  label.rotation.y = Math.PI;
  const reverse = label.clone();
  reverse.rotation.y = 0;
  reverse.position.z += .015;
  group.add(reverse);
  const lamp = new THREE.PointLight(teamOrange, 9, 3.4);
  lamp.position.set(x, .85, z);
  lamp.visible = false;
  group.add(lamp);
  let hovered = false;
  let nearby = false;
  return {
    id: mode.id, name: mode.name, x, z,
    slides: [{ chapter: '경기장', title: mode.name, summary: mode.description, points: [] }],
    activity: timingActivity(mode),
    interaction: {
      meshes: group.children.slice(firstMesh).filter(mesh => mesh.isMesh),
      bounds: new THREE.Box3(new THREE.Vector3(x - .4, 0, z - .4), new THREE.Vector3(x + .4, 1.4, z + .4)),
      setHovered(value) { hovered = value; lamp.visible = hovered || nearby; },
      setNearby(value) { nearby = value; lamp.visible = hovered || nearby; },
      update() {},
    },
  };
}

export function addEaglesField(group) {
  fieldWedge(group, baseline + .3, .033, '#eef0d9');
  fieldWedge(group, baseline + .24, .037, '#457958');
  // First base lies to the batter's right when facing the mound.
  for (const [dx, dz, number] of [[-baseline, 0, '3루'], [0, -baseline, '1루']]) {
    box(home.x + dx / 2, .045, home.z + dz / 2, dx ? baseline : .07, .012,
      dz ? baseline : .07, lineColor, group);
    const base = box(home.x + dx, .07, home.z + dz, .35, .08, .35, lineColor, group);
    base.rotation.y = Math.PI / 4;
    const baseLabel = sign(group, number, home.x + dx, .045, home.z + dz + .49, .63, .24, teamOrange, teamInk);
    baseLabel.rotation.x = -Math.PI / 2;
  }

  let firstMesh = group.children.length;
  const plateShape = new THREE.Shape().moveTo(0, -.24).lineTo(.23, -.04)
    .lineTo(.23, .21).lineTo(-.23, .21).lineTo(-.23, -.04).closePath();
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(plateShape), new THREE.MeshStandardMaterial({ color: lineColor }));
  plate.rotation.set(-Math.PI / 2, Math.PI / 4, 0, 'YXZ');
  plate.position.set(home.x, .065, home.z);
  group.add(plate);
  const batter = station(group, home, batting, firstMesh, -.9);

  firstMesh = group.children.length;
  const rubber = new THREE.Mesh(new THREE.CylinderGeometry(.67, .76, .09, 36),
    new THREE.MeshStandardMaterial({ color: '#b97451' }));
  rubber.position.set(mound.x, .075, mound.z);
  group.add(rubber);
  box(mound.x, .14, mound.z, .49, .045, .15, lineColor, group).rotation.y = Math.PI / 4;
  const pitcher = station(group, mound, pitching, firstMesh, -.9);
  return [batter, pitcher];
}
