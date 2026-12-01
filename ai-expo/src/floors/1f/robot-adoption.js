import { box, sign } from '../room.js';
import { createAvatar } from '../../world.js';
import { createRobotModel } from '../../guide-robot.js';
import { robotCharacters } from '../../robot-characters.js';

export const adoptionPoint = { x: 8, z: -6.6, radius: 2 };
const rail = '#9b7959';

export function decorateRobotAdoption(group, block) {
  const display = new Map();
  box(8, .013, -9.05, 4.3, .027, 2.9, '#e4c6a7', group);
  block(8, .27, -10.5, 4.3, .54, .11, rail);
  for (const x of [5.85, 10.15]) {
    block(x, .27, -9.05, .11, .54, 2.9, rail);
    for (const z of [-10.5, -9.05, -7.6]) box(x, .34, z, .18, .68, .18, '#b48859', group);
  }
  for (const x of [6.06, 9.94]) block(x, .27, -7.6, .43, .54, .11, rail);
  // The opening is for the robot's departure animation. Keep the public aisle outside.
  block(8, .35, -7.59, 3.5, .7, .1, rail);
  group.children.at(-1).visible = false;
  block(8, .45, -12, 4.35, .9, 3, rail);
  group.children.at(-1).visible = false;
  sign(group, '동행 로봇 분양소', 8, 2.18, -10.35, 3.8, .58, '#ff6a13', '#172a43', '#fff3e6');

  const { avatar } = createAvatar(box, '#a14b26');
  avatar.position.set(10.65, .02, -6.65);
  avatar.rotation.y = Math.PI;
  avatar.name = '로봇 분양 안내 NPC';
  group.add(avatar);
  block(10.65, .07, -6.65, .61, .14, .61, '#b48859');
  const prompt = sign(group, '동행 로봇을 만나 보시겠어요?', 10.65, 2.11, -6.48, 2.55, .48,
    '#ff6a13', '#fff3e6', '#172a43');
  const meshes = [prompt];
  function updateAvatarTargets() {
    meshes.length = 1;
    avatar.traverseVisible(object => { if (object.isMesh) meshes.push(object); });
  }
  updateAvatarTargets();
  avatar.addEventListener('appearancechange', updateAvatarTargets);

  Object.values(robotCharacters).forEach((character, index) => {
    const model = createRobotModel(character);
    const x = 6.72 + index * 1.28;
    const z = -9.15;
    model.robot.name = 'adoption-' + character.id;
    model.robot.position.set(x, .03, z);
    model.robot.rotation.y = Math.PI;
    group.add(model.robot);
    display.set(character.id, { ...model, departure: { x, z, exitZ: -7.2 } });
  });

  return {
    ...adoptionPoint, mapWidth: 4.35, mapDepth: 5.9,
    npc: { interaction: { meshes, setHovered() {} } },
    sync(adoptedId) {
      prompt.visible = !adoptedId;
      for (const [id, { robot }] of display) robot.visible = id !== adoptedId;
    },
    departure(id) { return display.get(id)?.departure; },
    dispose() { for (const model of display.values()) model.dispose(); },
  };
}
