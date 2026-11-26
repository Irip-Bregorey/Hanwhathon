export const pamphlet = [
  '바닥을 클릭해 이동하고, 드래그로 시점을 돌리고, 마우스 휠로 확대하거나 축소합니다.',
  '안내 NPC 가까이에서 안내 버튼 또는 E 키를 누릅니다.',
  '엘리베이터 앞에서 엘리베이터 버튼 또는 E 키를 누르고 층을 선택합니다.',
  '6층 옥상 발사대 가까이에서 누리호 발사 시연 버튼을 사용할 수 있습니다.',
];
export const floors = [
  { number: 1, title: '로비' },
  { number: 2, title: '한화생명' },
  { number: 3, title: '한화오션' },
  { number: 4, title: '한화시스템' },
  { number: 5, title: '한화손보' },
  { number: 6, title: '한화에어로스페이스 · 옥상' },
];
export const floorLabel = (number) => number + '층 ' + floors[number - 1].title;
export const npcName = (number) => floorLabel(number) + (number === 1 ? ' 안내데스크' : ' 안내 NPC');
