import * as THREE from 'three';
import { button, element } from '../../exhibit.js';
import { box, sign } from '../room.js';

const benson = {
  id: 'benson',
  name: '벤슨 아이스크림 카페',
  x: 32.5, z: 8.25,
  accent: '#7fade3', ink: '#253746', counter: '#f1e6b2',
  menu: '벤슨 우유 아이스크림',
  tasting: '부드러운 질감과 국산 원유·유크림의 고소한 풍미를 상상해 보세요.',
  summary: '벤슨 블루와 웜 옐로로 꾸민 크리머리에서 아이스크림을 가상으로 시식해 보세요.',
  url: 'https://bensonicecream.com/benson/identity.php',
};

const restaurants = [
  {
    id: 'touch-the-sky', name: 'Touch The Sky', x: 23,
    accent: '#d6b785', ink: '#38313a', counter: '#e9dfd0',
    menu: '바닷가재 비스크', portion: '#df8546',
    tasting: '겉의 파이를 떠서 바닷가재의 진한 풍미가 밴 크림 수프에 곁들여 보세요.',
    summary: '63빌딩 58층의 프라이빗 다이닝에서 영감을 받은 팝업입니다.',
    url: 'https://www.63skylinedining.com/r63/images/ko/intro/tts_service_lunch.pdf',
  },
  {
    id: 'walking-on-the-cloud', name: 'Walking On The Cloud', x: 29,
    accent: '#bad7bb', ink: '#284638', counter: '#eaf0e4',
    menu: '한우 안심 스테이크', portion: '#83462e',
    tasting: '부드러운 안심에 비프 주를 곁들이고 계절 가니시의 맛을 상상해 보세요.',
    summary: '63빌딩 59층 유러피언 레스토랑의 정원 분위기를 담았습니다.',
    url: 'https://m.63skylinedining.com/reservation/packageView.r63?egood_cd=01601214660001',
  },
  {
    id: 'baekrihyang', name: '백리향', x: 35,
    accent: '#e3bd78', ink: '#701f29', counter: '#f2dbc3',
    menu: '동파육', portion: '#9b4d37',
    tasting: '천천히 익힌 돼지고기의 부드러운 결에 진한 소스가 스며든 한입을 상상해 보세요.',
    summary: '63빌딩 57층 중식당 백리향의 시그니처 요리를 소개합니다.',
    url: 'https://m.63skylinedining.com/introduction/introduction.r63?shop_idrest=31020',
  },
];

export const diningBooths = [benson, ...restaurants].map(({ id, name, menu, summary, tasting, url }) => ({
  id,
  name,
  slides: [{
    chapter: '메뉴', title: menu, summary,
    points: [{ title: '가상 시식', text: '바 카운터에서 대표 메뉴 한입을 체험해 보세요.' }],
    source: { label: name + ' 공식 자료', url },
  }],
  activity: {
    startLabel: '가상 시식 시작',
    slide: { chapter: '가상 시식', title: menu, summary: '한입 시식해 보세요.', points: [] },
    render({ returnToSlides, closeBooth }) {
      const area = element('section', '', { className: 'lobby-activity' });
      const result = element('p', '');
      result.setAttribute('aria-live', 'polite');
      const taste = button('한입 맛보기', () => {
        result.textContent = tasting;
        taste.disabled = true;
      });
      const actions = element('div', '', { className: 'lobby-actions' });
      actions.append(taste, button('메뉴로 돌아가기', returnToSlides), button('시식 마치기', closeBooth));
      area.append(actions, result);
      return area;
    },
  },
}));

function cylinder(group, x, y, z, top, bottom, height, color) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 24),
    new THREE.MeshStandardMaterial({ color }));
  mesh.position.set(x, y, z);
  group.add(mesh);
}

function drawCafe(group, { x, z }, block) {
  // 11 × 5 m is one eighth of the 20 × 22 m playground footprint.
  const width = 11;
  const depth = 5;
  box(x, .018, z - .5, width, .016, depth, benson.counter, group);
  block(x, 1.65, 10.14, width, 3.3, .18, benson.accent);
  for (const side of [-1, 1]) {
    block(x + side * 5.38, .5, 8.8, .18, 1, 2.7, benson.accent);
  }
  const logo = new THREE.TextureLoader().load(`${import.meta.env?.BASE_URL ?? '/'}floors/1f/benson-logo.png`);
  logo.colorSpace = THREE.SRGBColorSpace;
  const logoPanel = new THREE.Mesh(new THREE.PlaneGeometry(3.55, .9),
    new THREE.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false }));
  logoPanel.position.set(x, 2.78, 10.03);
  logoPanel.rotation.y = Math.PI;
  group.add(logoPanel);
  for (let i = 0; i < 11; i++) {
    box(x + i - 5, 3.26, 9.36, 1, .13, 1.36, i % 2 ? '#fff9e9' : benson.counter, group);
  }
  for (const [i, color] of ['#fff8e8', '#aeb97b', '#e8a6a1'].entries()) {
    const scoopX = x + (i - 1) * .65;
    cylinder(group, scoopX, 1.36, z, .19, .13, .29, benson.accent);
    const scoop = new THREE.Mesh(new THREE.SphereGeometry(.18, 20, 12),
      new THREE.MeshStandardMaterial({ color }));
    scoop.position.set(scoopX, 1.58, z);
    group.add(scoop);
  }
}

function drawPopup(group, { x, z }, theme) {
  box(x, 1.78, z - .69, 4.5, 1.42, .13, theme.ink, group);
  box(x, 2.57, z - .69, 4.54, .10, .19, theme.accent, group);
  sign(group, theme.menu, x, 1.95, z - .61, 4.18, .55, theme.accent, theme.ink);
  cylinder(group, x, 1.195, z, .42, .39, .075, '#fffaf3');
  box(x, 1.28, z, .43, .14, .34, theme.portion, group);
  box(x + .2, 1.26, z - .19, .14, .07, .15, '#708350', group);
}

export function decorateDining({ group, booths, block, addKioskInteraction }) {
  for (const [index, theme] of [benson, ...restaurants].entries()) {
    const booth = booths[index];
    const isCafe = theme === benson;
    const size = { width: isCafe ? 5.6 : 4.5, depth: isCafe ? 1.4 : 1.65 };
    const { width, depth } = size;
    const x = theme.x;
    const z = theme.z ?? -6.5;
    Object.assign(booth, { x, z });
    const firstMesh = group.children.length;
    block(x, .55, z, width, 1.1, depth, theme.ink);
    box(x, 1.1, z, width + .12, .12, depth + .1, theme.counter, group);
    box(x, .18, z, width + .06, .1, depth + .06, theme.accent, group);
    if (isCafe) {
      drawCafe(group, booth, block);
    } else {
      drawPopup(group, booth, theme);
    }
    addKioskInteraction(group, booth, size, theme.accent, firstMesh, theme.ink);
  }
}
