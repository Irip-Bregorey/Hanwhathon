import * as THREE from 'three';
import { button, element } from '../../exhibit.js';
import { box, sign } from '../room.js';

const name = '현암 김종희 디도 기념 성당';
const brick = '#8e4436';
const roofTile = '#694439';
const timber = '#563830';
const cream = '#ead9b7';
const blue = '#273a50';
const gold = '#e0b367';

const prayer = {
  startLabel: '소원 적고 기도하기',
  slide: { chapter: '기도', title: '소원을 담은 기도', summary: '마음에 품은 소원을 적고 잠시 조용히 기도해 보세요.', points: [] },
  render({ returnToSlides, closeBooth }) {
    const area = element('section', '', { className: 'lobby-activity' });
    const form = element('form', '');
    const label = element('label', '나의 소원', { htmlFor: 'chapel-wish' });
    const wish = element('textarea', '', { id: 'chapel-wish', rows: 5, maxLength: 500, required: true });
    wish.style.display = 'block';
    wish.style.width = '100%';
    const status = element('p', '', { role: 'status' });
    const actions = element('div', '', { className: 'lobby-actions' });
    const submit = element('button', '촛불 켜고 기도하기', { type: 'submit', className: 'primary', disabled: true });
    actions.append(submit, button('성당 소개로 돌아가기', returnToSlides), button('성당 나가기', closeBooth));
    form.append(label, wish, element('small', '소원은 이 화면에서만 볼 수 있습니다.'), actions, status);
    wish.addEventListener('input', () => {
      submit.disabled = !wish.value.trim();
      status.textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!wish.value.trim()) return;
      status.textContent = '🕯️ 촛불이 켜졌습니다. 적은 소원을 마음에 담고 잠시 기도해 보세요.';
      submit.disabled = true;
    });
    area.append(form);
    return area;
  },
};

function gabledRoof(group, x, z, width, depth, eaves, rise) {
  const angle = Math.atan2(rise, width / 2);
  for (const side of [-1, 1]) {
    const panel = box(x + side * width / 4, eaves + rise / 2, z,
      Math.hypot(width / 2, rise), .18, depth, roofTile, group);
    panel.rotation.z = -side * angle;
  }
  const shape = new THREE.Shape().moveTo(-width / 2, 0).lineTo(width / 2, 0).lineTo(0, rise).closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  const material = new THREE.MeshStandardMaterial({ color: brick, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const gable = new THREE.Mesh(geometry, material);
    gable.position.set(x, eaves, z + side * (depth / 2 - .2));
    group.add(gable);
  }
}

export function addDidoChapel(group, block) {
  const x = 43.5;
  const z = -3.5;
  const entranceZ = z + 4;
  const firstMesh = group.children.length;
  box(x, .021, z, 7.2, .03, 8.3, '#bb9978', group);
  box(x, .018, entranceZ + 2, 2.7, .025, 4, '#d4c5b2', group);
  block(x, 1.55, z - 4, 7, 3.1, .24, brick);
  for (const side of [-1, 1]) {
    block(x + side * 3.5, 1.55, z, .24, 3.1, 8, brick);
    block(x + side * 2.34, 1.55, entranceZ, 2.32, 3.1, .24, brick);
    box(x + side * 1.07, 1.05, entranceZ + .36, .13, 2.1, .72, blue, group);
    for (const offsetZ of [-2.5, 0, 2.5]) {
      box(x + side * 3.635, 1.86, z + offsetZ, .032, 1.35, .76, cream, group);
      for (const [index, color] of ['#de835c', '#5f99c7', '#e0b05b'].entries()) {
        box(x + side * 3.365, 1.86, z + offsetZ + (index - 1) * .22, .035, 1.2, .20, color, group);
      }
    }
    for (const offsetZ of [-.5, 1, 2.5]) {
      block(x + side * 2, .28, z + offsetZ, 1.85, .56, .45, timber);
      box(x + side * 2, .58, z + offsetZ + .18, 1.85, .32, .10, timber, group);
    }
  }
  box(x, 2.71, entranceZ, 2.42, .78, .24, brick, group);
  gabledRoof(group, x, z, 7.45, 8.45, 3.1, 1.55);
  gabledRoof(group, x, entranceZ + .22, 3.05, .95, 2.72, .69);
  box(x, 4.39, entranceZ + .19, .13, 1.16, .15, cream, group);
  box(x, 4.62, entranceZ + .19, .67, .12, .15, cream, group);
  const entranceSign = sign(group, '성 디도 채플', x, 2.52, entranceZ + .14, 1.68, .35, gold, blue);
  const regular = entranceSign.material;
  const lit = regular.clone();
  lit.color.set('#f4cc83');

  const altarZ = z - 2.6;
  block(x, .51, altarZ, 2.65, 1.02, .87, timber);
  box(x, 1.03, altarZ, 2.78, .10, .98, cream, group);
  box(x, 2.18, z - 3.85, .12, 1.08, .085, cream, group);
  box(x, 2.38, z - 3.85, .58, .11, .085, cream, group);
  for (const side of [-1, 1]) {
    box(x + side * .95, 1.19, altarZ, .12, .24, .12, cream, group);
    box(x + side * .95, 1.34, altarZ, .055, .09, .055, gold, group);
  }
  const light = new THREE.PointLight('#ffca8a', 16, 8);
  light.position.set(x, 2.7, altarZ + 1);
  group.add(light);

  return {
    id: 'dido-chapel', name, x, z: altarZ,
    slides: [{
      chapter: '성당 소개',
      title: name,
      summary: '한화기념관의 성 디도 채플은 임직원의 안전을 기도하던 작은 예배 공간입니다. 디도는 한화 창업주 현암 김종희 회장의 세례명입니다.',
      points: [],
      source: {
        label: '한화기념관 현장 취재 · 성 디도 채플',
        url: 'https://www.g-enews.com/article/Industry/2023/10/2023100610303324527bdb7041ec_1',
      },
    }],
    activity: prayer,
    interaction: {
      meshes: group.children.slice(firstMesh).filter(mesh => mesh.isMesh),
      bounds: new THREE.Box3(new THREE.Vector3(x - 1.3, 0, altarZ - .42),
        new THREE.Vector3(x + 1.3, 2.4, altarZ + .42)),
      setHovered(value) { entranceSign.material = value ? lit : regular; },
      setNearby() {},
      update() {},
    },
  };
}
