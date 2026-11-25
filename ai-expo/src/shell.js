import { button, element } from './exhibit.js';
import { box } from './floors/room.js';
import { contract } from './layout.js';
import { createSharedRoom } from './shared-room.js';
import { createWorld } from './world.js';

const modules = import.meta.glob('./floors/*/index.js', { import: 'default' });
const rooms = new Map();
const $ = selector => document.querySelector(selector);
const canvas = $('#view');
const panel = $('#panel');
const body = $('#panel-body');
const hint = $('#hint');
const lift = $('#lift');
const boothButton = $('#booth');
let world;
let current;
let nearbyBooth;
let moving = false;

async function loadFloor(id) {
  if (!rooms.has(id)) {
    const floor = await modules[`./floors/${id}/index.js`]();
    rooms.set(id, { id, name: floor.name, room: createSharedRoom(id, floor) });
  }
  return rooms.get(id);
}

function installFloor(floor, arriving) {
  current = floor;
  world.setRoom(floor.room, arriving);
  const { label } = contract.floors.find(item => item.id === floor.id);
  $('#location').textContent = `${label} · ${floor.name}`;
}

function updatePosition(position) {
  const near = (point, radius) => Math.hypot(position.x - point.x, position.z - point.z) <= radius;
  lift.disabled = !near(current.room.elevator, 2.55);
  nearbyBooth = current.room.booths.find(booth => near({ x: booth.x, z: booth.z + 1.45 }, 1.5));
  boothButton.hidden = !nearbyBooth;
  const message = !lift.disabled ? 'E · 엘리베이터 열기' :
    nearbyBooth ? `E · ${nearbyBooth.name} 보기` : 'WASD / 방향키 이동 · 드래그 시점 회전';
  if (hint.textContent !== message) hint.textContent = message;
}

function openPanel(title) {
  $('#panel-title').textContent = title;
  body.replaceChildren();
  world.setActive(false);
  panel.showModal();
}

panel.addEventListener('close', () => {
  world.setActive(true);
  canvas.focus();
});
panel.addEventListener('cancel', event => { if (moving) event.preventDefault(); });
$('#close').addEventListener('click', () => { if (!moving) panel.close(); });

function openLift() {
  if (lift.disabled || panel.open) return;
  openPanel('엘리베이터');
  const choices = element('div', '', { className: 'lift-grid' });
  const status = element('p', '');
  status.setAttribute('role', 'status');
  for (const { id, label } of contract.floors) {
    const choice = button(id === current.id ? `${label} · 현재 층` : label,
      () => moveFloor(id, choices, status), { disabled: id === current.id });
    choice.dataset.floor = id;
    choices.append(choice);
  }
  body.append(choices, status);
}

async function moveFloor(id, choices, status) {
  if (moving || id === current.id) return;
  moving = true;
  $('#close').disabled = true;
  for (const choice of choices.children) choice.disabled = true;
  status.textContent = '이동할 층을 불러오는 중…';
  try {
    const floor = await loadFloor(id);
    installFloor(floor, true);
    panel.close();
  } catch (error) {
    console.error(error);
    status.textContent = '층을 불러오지 못했습니다. 다른 층을 선택하거나 새로고침 후 다시 시도해 주세요.';
    for (const choice of choices.children) choice.disabled = choice.dataset.floor === current.id;
    choices.querySelector(`[data-floor="${id}"]`).focus();
  } finally {
    moving = false;
    $('#close').disabled = false;
  }
}

function openBooth() {
  if (!nearbyBooth || panel.open) return;
  openPanel(nearbyBooth.name);
  const content = nearbyBooth.content;
  const description = element('p', content || '전시 자료를 준비하고 있습니다.');
  description.style.whiteSpace = 'pre-wrap';
  body.append(description);
}

lift.addEventListener('click', openLift);
boothButton.addEventListener('click', openBooth);
addEventListener('keydown', event => {
  if (event.code !== 'KeyE' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || panel.open) return;
  if (!lift.disabled) openLift();
  else openBooth();
});

async function start() {
  const requested = import.meta.env.DEV && new URLSearchParams(location.search).get('floor');
  const id = contract.floors.some(floor => floor.id === requested) ? requested : '1f';
  try {
    const floor = await loadFloor(id);
    world = createWorld(canvas, box, updatePosition);
    installFloor(floor, id !== '1f');
    world.setActive(true);
  } catch (error) {
    console.error(error);
    hint.textContent = '공간을 열지 못했습니다. WebGL 2 지원과 개발 콘솔을 확인한 뒤 새로고침해 주세요.';
  }
}

void start();
