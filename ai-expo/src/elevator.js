import * as THREE from 'three';
import { box, sign } from './floors/room.js';
import { createAvatar } from './world.js';

export function createElevator(group, colliders, label, { anchor, doorWidth, doorHeight }) {
  const [x, , z] = anchor;
  const start = group.children.length;
  const frameWidth = doorWidth + .45;
  const barrier = new THREE.Box3(new THREE.Vector3(x - frameWidth / 2, 0, z - .175),
    new THREE.Vector3(x + frameWidth / 2, doorHeight, z + .175));
  colliders.push(barrier);

  const bronze = '#a99175';
  const cabin = '#253448';
  box(x, doorHeight / 2, z - 1.65, frameWidth, doorHeight, .16, cabin, group);
  box(x, .016, z - .73, doorWidth, .032, 1.8, '#555961', group);
  box(x, doorHeight - .16, z - .74, 1.66, .04, .22, '#fff0cc', group);
  for (const side of [-1, 1]) {
    box(x + side * (doorWidth / 2 + .08), doorHeight / 2, z - .75,
      .16, doorHeight, 1.72, cabin, group);
    box(x + side * (doorWidth / 2 + .42), doorHeight / 2, z + .31,
      .84, doorHeight, .32, bronze, group);
  }
  box(x, doorHeight + .045, z + .3, doorWidth + 1.68, .16, .34, bronze, group);
  const doors = [-1, 1].map(side => box(x + side * doorWidth / 4, doorHeight / 2, z + .19,
    doorWidth / 2 - .035, doorHeight - .12, .08, '#b9a48b', group));
  sign(group, `${label} 엘리베이터`, x, doorHeight + .46, z + .49, 3.3, .65, '#ff6a13');
  const meshes = group.children.slice(start);

  const glow = new THREE.Group();
  const blue = new THREE.MeshBasicMaterial({ color: '#67d9ff', toneMapped: false });
  const halo = new THREE.MeshBasicMaterial({ color: '#259aff', transparent: true, opacity: .19,
    depthWrite: false, blending: THREE.AdditiveBlending });
  for (const [material, thickness, offset] of [[halo, .23, .49], [blue, .045, .51]]) {
    for (const side of [-1, 1]) {
      box(x + side * (doorWidth / 2 + .06), doorHeight / 2, z + offset,
        thickness, doorHeight, .035, '#67d9ff', glow).material = material;
    }
    box(x, doorHeight + .02, z + offset, doorWidth + .18, thickness, .035, '#67d9ff', glow).material = material;
  }
  const light = new THREE.PointLight('#2da8ff', 13, 5);
  light.position.set(x, 1.75, z + .8);
  glow.add(light);
  glow.visible = false;
  group.add(glow);

  const attendants = [-1, 1].map(side => {
    const { avatar, limbs } = createAvatar(box, '#172439');
    avatar.name = '엘리베이터 도어맨';
    avatar.position.set(x + side * (doorWidth / 2 + .55), 0, z + .73);
    avatar.rotation.y = Math.PI - side * .13;
    // The front of the shared avatar faces local -Z.
    box(0, 1.105, -.196, .21, .28, .018, '#fff6e8', avatar);
    box(0, 1.092, -.21, .065, .21, .025, '#e58c47', avatar);
    box(.17, 1.15, -.203, .095, .045, .022, '#e8c782', avatar);
    const usherArm = limbs.find(limb => limb.sign === side).arm;
    group.add(avatar);
    return { avatar, usherArm, side };
  });

  let hovered = false;
  let escorting = false;
  let ambientOpening = 0;
  let playerOpening = 0;
  function updateDoors() {
    const opening = Math.max(ambientOpening, playerOpening);
    doors.forEach((door, index) => {
      const side = index === 0 ? -1 : 1;
      door.position.x = x + side * (doorWidth / 4 + .86 * opening);
    });
  }
  return {
    x, z, barrier,
    cabin: { x, z: z - .9 },
    canBoard(position) {
      const distanceAhead = position.z - z;
      return Math.abs(position.x - x) <= doorWidth / 2 && distanceAhead > 0 && distanceAhead <= 2.55;
    },
    interaction: {
      meshes,
      setHovered(value) { hovered = value; glow.visible = hovered || escorting; },
    },
    setEscort(progress, opening) {
      escorting = progress > 0 || opening > 0;
      glow.visible = hovered || escorting;
      playerOpening = opening;
      updateDoors();
      for (const { avatar, usherArm, side } of attendants) {
        avatar.rotation.y = Math.PI - side * (.13 + .24 * progress);
        usherArm.rotation.z = side * 1.18 * progress;
        usherArm.rotation.x = -.23 * progress;
      }
    },
    setAmbientOpening(value) {
      ambientOpening = THREE.MathUtils.clamp(value, 0, 1);
      updateDoors();
    },
  };
}
