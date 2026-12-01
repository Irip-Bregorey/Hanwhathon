import { button, element } from './exhibit.js';
import { contract, kioskSize, playgroundZones, walkAreas } from './layout.js';
if (import.meta.env) void import('./floor-map.css');

const mapFloors = [...contract.floors].reverse().concat({ id: 'eagles-park', label: '야외' });
const outdoorAreas = [[-21.7, 21.7, -13.7, 25.5]];

function drawMap(floor, position) {
  const { id, room } = floor;
  const areas = id === 'eagles-park' ? outdoorAreas : walkAreas(id);
  const left = Math.min(...areas.map(area => area[0])) - 1.2;
  const right = Math.max(...areas.map(area => area[1])) + 1.2;
  const top = Math.min(...areas.map(area => area[2])) - 1.2;
  const bottom = Math.max(...areas.map(area => area[3])) + 1.2;
  const width = right - left;
  const depth = bottom - top;
  const xAt = x => `${100 * (x - left) / width}%`;
  const zAt = z => `${100 * (z - top) / depth}%`;
  const result = element('div', '', { className: 'floor-map-result' });
  const board = element('div', '', { className: 'floor-map-board' });
  board.style.maxWidth = `calc(var(--floor-map-board-height) * ${width / depth})`;
  board.style.aspectRatio = `${width} / ${depth}`;
  board.setAttribute('aria-hidden', 'true');
  const drawArea = ([x, endX, z, endZ], color) => {
    const area = element('div', '', { className: 'floor-map-area' });
    if (color) area.style.background = color;
    Object.assign(area.style, { left: xAt(x), top: zAt(z),
      width: `${100 * (endX - x) / width}%`, height: `${100 * (endZ - z) / depth}%` });
    board.append(area);
  };
  if (id === '1f') {
    drawArea(areas[0]);
    for (const { bounds, color } of playgroundZones) drawArea(bounds, color);
    drawArea(areas[1], '#ffe6cf');
  } else {
    for (const area of areas) drawArea(area);
  }
  const legend = element('ol', '', { className: 'floor-map-key' });
  const landmarks = [
    ...room.booths,
    ...(room.landmarks ?? []),
    ...(room.elevator ? [{ ...room.elevator, name: '엘리베이터' }] : []),
    ...(room.adoption ? [{ ...room.adoption, name: '동행 로봇 분양소' }] : []),
    ...(room.portals ?? []).map(portal => ({ ...portal, name: portal.name + ' 포털' })),
  ];
  for (const [index, place] of landmarks.entries()) {
    const pin = element('span', String(index + 1), {
      className: 'floor-map-pin floor-map-booth',
    });

    const bounds = place.interaction?.bounds;
    const boothWidth = bounds ? bounds.max.x - bounds.min.x : place.mapWidth ?? kioskSize.width;
    const boothDepth = bounds ? bounds.max.z - bounds.min.z : place.mapDepth ?? kioskSize.depth;
    Object.assign(pin.style, {
      left: xAt(bounds ? (bounds.min.x + bounds.max.x) / 2 : place.x),
      top: zAt(bounds ? (bounds.min.z + bounds.max.z) / 2 : place.z),
      width: `${100 * boothWidth / width}%`,
      height: `${100 * boothDepth / depth}%`,
    });
    board.append(pin);
    legend.append(element('li', place.name));
  }
  if (position) {
    const here = element('span', '', { className: 'floor-map-here' });
    Object.assign(here.style, { left: xAt(position.x), top: zAt(position.z) });
    board.append(here);
  }
  const diagram = element('figure', '', { className: 'floor-map-figure' });
  diagram.append(board);
  if (position) diagram.append(element('figcaption', '● 현재 위치'));
  result.append(diagram, legend);
  return result;
}

export function createFloorMap(currentId, position, loadFloor) {
  const root = element('section', '', { className: 'floor-map' });
  const navigation = element('nav', '', { className: 'floor-map-nav' });
  navigation.setAttribute('aria-label', '안내도 층 선택');
  const heading = element('h3', '');
  const content = element('div', '');
  const options = mapFloors.map(({ id, label }) => {
    const item = button(label, () => { void show(id); });
    navigation.append(item);
    return item;
  });
  root.append(navigation, heading, content);
  let revision = 0;

  async function show(id) {
    const request = ++revision;
    for (const [index, item] of options.entries()) item.setAttribute('aria-pressed', String(mapFloors[index].id === id));
    heading.textContent = mapFloors.find(floor => floor.id === id).label;
    content.replaceChildren(element('p', '안내도를 불러오는 중…', { role: 'status' }));
    try {
      const floor = await loadFloor(id);
      if (request !== revision || !root.isConnected) return;
      heading.textContent = floor.name;
      content.replaceChildren(drawMap(floor, id === currentId ? position : null));
    } catch {
      if (request !== revision || !root.isConnected) return;
      content.replaceChildren(element('p', '안내도를 불러오지 못했습니다.', { role: 'status' }),
        button('다시 시도', () => { void show(id); }));
    }
  }

  void show(currentId);
  return root;
}
