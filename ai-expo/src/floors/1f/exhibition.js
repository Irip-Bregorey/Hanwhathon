import * as THREE from 'three';
import { box, sign } from '../room.js';
import { decorateRobotAdoption } from './robot-adoption.js';
import { addRibbonSculpture } from './ribbon-sculpture.js';
import { addBensonCafe } from './cafe-space.js';
import { addFourCutBooth } from './four-cut-booth.js';
import { addHistoryWall } from './history-wall.js';
import { addInterviewNpcs } from './interview-npcs.js';
import { addReceptionEntry, lobbyEdge } from './reception-entry.js';
import { addTravelPortal, ballparkPortal, playgroundPortal } from '../../travel-portal.js';
import { lobbyBounds, playgroundZones } from '../../layout.js';
import { addFloorMapStand } from './map-booth.js';
import { addDidoChapel } from './dido-chapel.js';

const receptionPosition = { x: .85, z: 8.3 };
const interviewPosition = { x: 2.55, z: -9.05 };
const playgroundRearWallZ = -10.7;
const photoBackdropZ = 10.7;
const photoBackdropDepth = .22;

const ivory = '#fff3e6';
const navy = '#172a43';
const gold = '#d49b66';
const orange = '#ff6a13';
const blue = '#72afef';

function lobby(group, block) {
  const [left, right, back] = lobbyBounds;
  const floorCenter = (lobbyEdge + back) / 2;
  const floorDepth = lobbyEdge - back;
  const width = right - left;
  const centre = (left + right) / 2;
  box(centre, -.105, floorCenter, width, .21, floorDepth, '#eee4d8', group);
  for (let x = 16; x > left; x -= 6) {
    box(x, .002, floorCenter, .022, .004, floorDepth, '#dbcebd', group);
  }
  for (const z of [-12, -6, 0, 6]) {
    box(centre, .002, z, width - .4, .004, .022, '#dbcebd', group);
  }
  const backWallZ = -13.7;
  const backWallDepth = .35;
  const wallFaceZ = backWallZ + backWallDepth / 2;
  const wallLeft = left + 2.75;
  const wallRight = 10.5;
  const wallCenter = (wallLeft + wallRight) / 2;
  block(wallCenter, 2.8, backWallZ, wallRight - wallLeft, 5.6, backWallDepth, '#d6c7ba');
  box(wallCenter, 4.85, wallFaceZ + .06, wallRight - wallLeft - 1, .045, .12, gold, group);
  sign(group, 'HANWHA UNIVERSE', .9, 3.45, wallFaceZ + .025, 12, 1.3, ivory, navy, ivory);
  sign(group, '1F 웰컴 로비', .9, 2.1, wallFaceZ + .045, 5, .67, ivory, navy, ivory);
  for (const x of [-15.65, -9.15, 7.5, 10]) {
    box(x, 2.9, wallFaceZ + .07, .045, 4.4, .05, '#f9eee2', group);
  }
  addRibbonSculpture(group, block);
  return addHistoryWall(group, block, wallFaceZ);
}

function playground(group, block) {
  for (const { bounds: [left, right, back, front], color } of playgroundZones) {
    box((left + right) / 2, -.022, (back + front) / 2,
      right - left - .08, .044, front - back - .08, color, group);
  }
  for (const z of [.65, 3.35]) box(23, .004, z, 8.8, .012, .045, '#77a6d2', group);
  for (const z of [-.05, 4.05]) block(19, 1.6, z, .2, 3.2, .2, gold);
  box(19, 3.18, 2, .22, .16, 4.2, ivory, group);
  block(30, 2, playgroundRearWallZ, 17, 4, .22, '#cfdae3');
  sign(group, 'Hanwha Playground', 30, 2.55, -10.55, 12, 1, '#d7eafe', navy, ivory);
}

function describeExhibit(group, booth, name, accent, facing = 1) {
  const { x, z } = booth;
  box(x, 2.7, z - facing * .57, 3.3, .44, .21, navy, group);
  sign(group, name, x, 2.7, z - facing * .453, 3.1, .37, accent, navy, ivory)
    .rotation.y = facing < 0 ? Math.PI : 0;
}

function addTicketOffice(group, block, { x, z }, { width, depth }) {
  block(x, .55, z, width, 1.1, depth, navy);
  box(x, 1.13, z, width + .16, .12, depth + .06, ivory, group);
  box(x, .22, z + depth / 2 + .013, width - .24, .12, .02, orange, group);
  box(x, 1.99, z - .77, width, 1.65, .15, navy, group);
  for (const offset of [-1.62, 0, 1.62]) {
    box(x + offset, 1.96, z + .61, .13, 1.64, .15, '#a76e48', group);
  }
  for (const offset of [-.82, .82]) {
    box(x + offset, 2.09, z + .58, 1.48, .92, .065, '#467083', group);
    box(x + offset, 2.08, z + .62, 1.48, .035, .048, '#a0bfca', group);
    box(x + offset, 1.24, z + .64, .70, .10, .46, '#343d4c', group);
    box(x + offset, 1.303, z + .67, .42, .014, .042, orange, group);
  }
  box(x, 2.81, z, width + .24, .24, depth + .34, orange, group);
  sign(group, '디지털 입장권', x, 2.82, z + depth / 2 + .19, 2.15, .20, orange, navy, ivory);
}

function cameraDisplay(group, { x, z }) {
  box(x, 1.56, z, 1.08, .53, .54, navy, group);
  box(x - .32, 1.89, z, .25, .16, .3, '#8fb9e4', group);
  for (const [radius, color, front] of [[.29, '#343f57', .33], [.215, blue, .41], [.145, '#193a59', .48]]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, .15, 36),
      new THREE.MeshStandardMaterial({ color, metalness: .25, roughness: .3 }));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(x + .06, 1.58, z - front);
    group.add(lens);
  }
  for (const side of [-1, 1]) box(x + side * 1.25, 1.92, z + .63, .18, 1.54, .12, blue, group);
  box(x, 2.51, z + .63, 2.66, .1, .14, blue, group);
}

export function decorateWelcomeFloor({ group, booths, block, kioskSize, addKioskInteraction }) {
  const historyWall = lobby(group, block);
  const admission = addReceptionEntry(group);
  playground(group, block);
  const chapel = addDidoChapel(group, block);
  const [reception, photo, fourCut] = booths;
  const cafe = booths.find(booth => booth.id === 'benson-career-cafe');
  const hdna = booths.find(booth => booth.id === 'h-dna');
  if (hdna) Object.assign(hdna, { x: -6.925, z: 6.2 });
  const interview = booths.find(booth => booth.id === 'interview-booth');
  if (interview) Object.assign(interview, interviewPosition);
  Object.assign(reception, receptionPosition);
  for (const { id, bounds: [left, right, back, front] } of playgroundZones) {
    if (!id) continue;
    const booth = booths.find(item => item.id === id);
    if (booth) Object.assign(booth, { x: (left + right) / 2, z: (back + front) / 2 });
  }
  photo.z = photoBackdropZ - photoBackdropDepth / 2 - kioskSize.depth / 2 - .02;
  block(photo.x, 1.6, photoBackdropZ, 4.7, 3.2, photoBackdropDepth, '#cfdae3');

  for (const booth of booths) {
    if (booth.id === 'floor-map-guide') {
      addFloorMapStand(group, block, booth);
      continue;
    }
    if (booth === cafe) {
      addBensonCafe(group, block, booth);
      continue;
    }
    if (booth === fourCut) {
      addFourCutBooth(group, block, booth);
      continue;
    }
    const { x, z } = booth;
    const isReception = booth === reception;
    const isHdna = booth === hdna;
    const isInterview = booth === interview;
    const size = isInterview ? { ...kioskSize, depth: 1.3 } : kioskSize;
    const scale = isHdna || isInterview ? 1.3 : 1;
    const accent = isHdna || isInterview ? orange : blue;
    const firstMesh = group.children.length;
    if (isReception) {
      addTicketOffice(group, block, booth, kioskSize);
      addKioskInteraction?.(group, booth, kioskSize, orange, firstMesh);
      continue;
    }
    block(x, .55 * scale, z, size.width * scale, 1.1 * scale, size.depth * scale, navy);
    box(x, 1.08, z, size.width, .13, size.depth, ivory, group);
    box(x, .14, z, size.width + .06, .085, size.depth + .06, accent, group);
    const description = isInterview ? booth.name : isHdna ? 'FIND YOUR H-DNA' : '아바타 · 기념 사원증';
    describeExhibit(group, booth, description, accent, booth === photo ? -1 : 1);
    if (isHdna) {
      for (let i = 0; i < 12; i++) {
        const height = 1.4 + i * .11;
        const offset = Math.sin(i * .65) * .65;
        box(x + offset, height, z, .16, .13, .16, orange, group);
        box(x - offset, height, z, .16, .13, .16, blue, group);
        box(x, height, z, Math.max(.12, Math.abs(offset) * 2), .035, .035, gold, group);
      }
    } else if (isInterview) {
      box(x, 1.62, z - .27, 1.7, .85, .16, navy, group);
      sign(group, 'AI 모의 면접', x, 1.62, z - .17, 1.58, .72, ivory, navy, ivory);
    } else cameraDisplay(group, booth);
    if (addKioskInteraction) {
      addKioskInteraction(group, booth, size, accent, firstMesh);
    } else {
      // Keep the common slide deck discoverable on main while the integration PR is reviewed.
      const facing = booth === photo ? -1 : 1;
      sign(group, booth === photo ? '한화인 사원증 포토부스' : booth.name, x, 3.65, z + facing * .5, 3.8, .65, accent, navy, ivory)
        .rotation.y = facing < 0 ? Math.PI : 0;
    }
    if (scale !== 1) {
      const origin = new THREE.Vector3(x, 0, z);
      // The base was already sized when registering its collider.
      for (const part of group.children.slice(firstMesh + 1)) {
        part.position.sub(origin).multiplyScalar(scale).add(origin);
        part.scale.multiplyScalar(scale);
      }
      const bounds = booth.interaction?.bounds;
      bounds?.min.sub(origin).multiplyScalar(scale).add(origin);
      bounds?.max.sub(origin).multiplyScalar(scale).add(origin);
    }
  }
  const interviews = addInterviewNpcs(group);
  const parkGate = addTravelPortal(group, {
    ...playgroundPortal, name: '야외 야구장', destination: 'eagles-park',
    arrival: { x: ballparkPortal.x + 2.35, z: ballparkPortal.z - .95, yaw: .09, pitch: .29 },
  });
  return {
    admission,
    portals: [parkGate],
    landmarks: [chapel],
    adoption: decorateRobotAdoption(group, block),
    update: interviews.update,
    view(camera, position, active) {
      historyWall.view(camera, position, active);
      interviews.view(camera, active);
    },
    leave() {
      historyWall.leave();
      interviews.leave();
    },
  };
}
