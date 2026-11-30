import * as THREE from 'three';
import { box, sign } from './floors/room.js';
import { createElevator } from './elevator.js';
import { addKioskInteraction } from './kiosk-interaction.js';
import { canWalk, contract, kioskSize, lobbyElevator, placeBooths, walkAreas } from './layout.js';
import { createAmbientVisitors } from './ambient-visitors.js';

export function createSharedRoom(id, floor) {
  const group = new THREE.Group();
  const colliders = [];
  const areas = walkAreas(id);
  const block = (x, y, z, width, height, depth, color) => {
    const mesh = box(x, y, z, width, height, depth, color, group);
    mesh.updateMatrixWorld();
    colliders.push(new THREE.Box3().setFromObject(mesh));
  };
  const floorSurfaces = id === '1f' ? [areas[2]] : areas;
  for (const [left, right, near, far] of floorSurfaces) {
    box((left + right) / 2, -.12, (near + far) / 2, right - left, .2, far - near,
      '#eae2d8', group);
  }
  if (id === '1f') {
    const [gateX, , gateZ] = contract.firstFloor.playgroundGate;
    box(gateX, .01, gateZ, 2, .02, 3.6, '#f7bc8e', group);
    sign(group, 'Hanwha Playground', gateX, 2.8, gateZ, 3.6, .65, '#ff6a13')
      .rotation.y = -Math.PI / 2;
  }
  const label = contract.floors.find(floor => floor.id === id).label;
  const elevatorLayout = id === '1f' ? lobbyElevator : contract.elevator;
  const [arrivalX, , arrivalZ] = elevatorLayout.arrival;
  const elevator = createElevator(group, colliders, label, elevatorLayout);
  const lineStart = elevator.z + .6;
  const lineLength = id === '1f' ? 6.5 - lineStart : 15;
  box(elevator.x, .015, 6.5 - lineLength / 2, .14, .03, lineLength, '#ff6a13', group);

  const booths = placeBooths(id, floor.booths);
  let decoration;
  if (floor.decorate) {
    decoration = floor.decorate({ group, booths, block, kioskSize, addKioskInteraction });
  } else {
    for (const booth of booths) {
      block(booth.x, .55, booth.z, kioskSize.width, 1.1, kioskSize.depth, '#49454b');
      box(booth.x, 1.12, booth.z, kioskSize.width, .09, kioskSize.depth, '#ff6a13', group);
      sign(group, booth.name, booth.x, 1.8, booth.z + 1.02, kioskSize.width, .8, '#ff6a13');
    }
  }
  const [entryX, , entryZ] = contract.firstFloor.entry;
  const room = {
    group, colliders, booths,
    admission: decoration?.admission,
    portals: decoration?.portals,
    seats: decoration?.seats,
    adoption: decoration?.adoption,
    update: decoration?.update,
    view: decoration?.view,
    leave: decoration?.leave,
    canWalk: (x, z, radius) => canWalk(areas, x, z, radius),
    footOffset: contract.avatarFootOffset,
    elevator,
    arrival: { x: arrivalX, z: arrivalZ },
    arrivalYaw: floor.arrivalYaw ?? Math.PI,
    arrivalPitch: floor.arrivalPitch,
    spawn: id === '1f' ? { x: entryX, z: entryZ } : { x: arrivalX, z: arrivalZ },
  };
  if (id === '1f') return { ...room, visitors: [] };
  const ambient = createAmbientVisitors(room, id);
  room.visitors = ambient.visitors;
  room.update = (now, context) => { decoration?.update?.(now, context); ambient.update(now, context); };
  room.leave = () => { ambient.leave(); decoration?.leave?.(); };
  return room;
}
