import * as THREE from 'three';
import { robotCharacters } from './robot-characters.js';

export function createRobotModel(character) {
  const robot = new THREE.Group();
  robot.name = 'guide-robot';
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map();
  function box(x, y, z, width, height, depth, color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    robot.add(mesh);
  }
  const { shell, accent, face, eyes, eyeWidth, eyeHeight, headWidth } = character;
  box(0, .29, 0, .43, .33, .37, shell);
  box(0, .3, -.2, .18, .12, .045, accent);
  box(0, .38, .19, .29, .065, .025, accent);
  box(0, .56, -.015, headWidth, .31, .42, shell);
  box(0, .55, -.235, .42, .21, .045, face);
  for (const side of [-1, 1]) {
    box(side * .105, .56, -.263, eyeWidth, eyeHeight, .012, eyes);
    box(side * .27, .53, 0, .06, .15, .18, accent);
    box(side * .15, .09, 0, .14, .11, .27, face);
  }
  box(0, .76, .035, .055, .11, .055, face);
  box(0, .82, .035, .1, .075, .1, accent);
  function dispose() {
    robot.removeFromParent();
    geometry.dispose();
    for (const material of materials.values()) material.dispose();
  }

  return { robot, dispose };
}

export function createGuideRobot(canMove, clearPath, character = robotCharacters.spark) {
  const { robot, dispose } = createRobotModel(character);
  robot.visible = false;
  const target = { x: 0, z: 0 };
  const offsets = [[1.05, .85], [-1.05, .85], [0, 1.32], [1.23, 0], [-1.23, 0]];

  function update(position, facing, dt, reset = false) {
    const { x, z } = position;
    const gap = Math.hypot(x - robot.position.x, z - robot.position.z);
    const anchor = reset || !robot.visible || gap > 4 || !canMove(robot.position.x, robot.position.z);
    const start = anchor ? position : robot.position;
    const cos = Math.cos(facing);
    const sin = Math.sin(facing);
    for (const [side, back] of offsets) {
      target.x = x + side * cos + back * sin;
      target.z = z - side * sin + back * cos;
      if (!canMove(target.x, target.z) || !clearPath(position, target) ||
        (!anchor && !clearPath(start, target))) continue;
      if (anchor) {
        robot.position.set(target.x, 0, target.z);
        robot.rotation.y = facing;
      } else {
        const blend = 1 - Math.exp(-5 * dt);
        robot.position.x += (target.x - robot.position.x) * blend;
        robot.position.z += (target.z - robot.position.z) * blend;
        const turn = facing - robot.rotation.y;
        robot.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend;
      }
      robot.visible = true;
      return;
    }
    if (anchor) robot.visible = false;
  }

  return { robot, update, dispose };
}
