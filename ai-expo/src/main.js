import { installAvatarProfile } from './avatar-profile.js';
import { button, createChat, createDeck, element } from './exhibit.js';
import { floorLabel, floors, npcName, pamphlet } from './content/lobby.js';
import { defaultLevels, levels, purposes } from './content/templates.js';

const $ = (selector) => document.querySelector(selector);
const entry = $('#entry');
const canvas = $('#view');
const panel = $('#panel');
const body = $('#panel-body');
const guideButton = $('#guide');
const liftButton = $('#lift');
const entryStatus = $('#entry-status');
const storageKey = 'ai-expo-visitor';
const launchButton = $('#launch');
const launchStatus = $('#launch-status');
async function loadFloorFile(number, file) {
  const response = await fetch(import.meta.env.BASE_URL + 'content/floor-' + number + '/' + file + '.json', {
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('Floor file unavailable: ' + file);
  return response.json();
}
const roomCache = new Map();
let world, current, visitor, preparation;
let busy = false;
let guideNear = false;
let liftNear = false;
let guideRequest;

function saveVisitor() {
  sessionStorage.setItem(storageKey, JSON.stringify(visitor));
}
function savedVisitor() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey));
    if (purposes.includes(stored?.purpose) && Object.hasOwn(levels, stored.level)
      && (stored.purpose !== '일반' || ['under19', '19plus'].includes(stored.ageGroup))) return stored;
  } catch {
    // A session with no valid profile starts at the entry form.
  }
}
function updateProfile() {
  $('#profile').textContent = visitor.purpose + ' · ' + levels[visitor.level];
}

async function loadGuide(number, signal = AbortSignal.timeout(12000)) {
  const response = await fetch('/api/guide/' + number, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('Floor guide unavailable');
  return response.json();
}

async function buildFloor(number) {
  if (roomCache.has(number)) return roomCache.get(number);
  let room;
  if (number === 1) {
    room = (await import('./floors/1.js')).build();
  } else if (number === 6) {
    room = (await import('./floors/roof.js')).build();
  } else {
    const [{ createRoom }, model] = await Promise.all([
      import('./floors/room.js'), loadFloorFile(number, 'model'),
    ]);
    room = createRoom(number, model);
  }
  roomCache.set(number, room);
  return room;
}

async function getFloor(number) {
  const [content, room] = await Promise.all([
    number === 1 ? null : loadGuide(number),
    buildFloor(number),
  ]);
  return { number, room, content };
}

function updatePosition(position) {
  const near = (point, range) => Math.hypot(position.x - point.x, position.z - point.z) <= range;
  guideNear = near(current.room.guide, 4.5);
  liftNear = near(current.room.elevator, 2.55);
  guideButton.disabled = !guideNear;
  liftButton.disabled = !liftNear;
  const launch = current.room.launch;
  launchButton.hidden = !launch;
  launchButton.disabled = !launch || launch.running || !near(launch.point, 5.4);
  const status = launch?.status ?? '';
  if (launchStatus.textContent !== status) launchStatus.textContent = status;
  launchStatus.hidden = !status;
  $('#hint').textContent = guideNear ? 'E · 안내 이용' : liftNear ? 'E · 엘리베이터 이용' :
    '바닥 클릭 이동 · 드래그 회전 · 휠 확대/축소';
}

function installFloor(next, arriving) {
  current?.room.launch?.reset();
  current = next;
  world.setRoom(next.room, arriving);
  $('#location').textContent = floorLabel(next.number);
}

function prepareLobby() {
  if (preparation) return preparation;
  entryStatus.textContent = '1층 로비 준비 중…';
  const start = performance.now();
  preparation = Promise.all([import('./world.js'), import('./floors/room.js'), getFloor(1)])
    .then(([engine, fixtures, lobby]) => {
      world = engine.createWorld(canvas, fixtures.box, updatePosition);
      installFloor(lobby, false);
      installAvatarProfile($('#hud'), world.setAvatarAppearance);
      performance.measure('expo:lobby-ready', { start, end: performance.now() });
      entryStatus.textContent = '';
      return true;
    }).catch((error) => {
      console.error(error);
      preparation = null;
      entryStatus.textContent = '로비를 준비할 수 없습니다. 입장 버튼으로 다시 시도해 주세요. WebGL 2 지원이 필요합니다.';
      return false;
    });
  return preparation;
}

async function enter(profile) {
  if (busy) return;
  const start = performance.now();
  busy = true;
  entry.querySelector('button').disabled = true;
  const ready = await prepareLobby();
  busy = false;
  entry.querySelector('button').disabled = false;
  if (!ready) return;
  visitor = profile;
  saveVisitor();
  entry.reset();
  updateProfile();
  $('#welcome').hidden = true;
  $('#hud').hidden = false;
  canvas.focus();
  world.setActive(true);
  recordTime('expo:entry', '1층 로비 입장', start);
}

function recordTime(name, label, start) {
  const measurement = performance.measure(name, { start, end: performance.now() });
  $('#timing').textContent = label + ' · ' + measurement.duration.toFixed(1) + ' ms';
}

entry.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!entry.reportValidity()) return;
  const { age, purpose } = entry.elements;
  const value = age.valueAsNumber;
  if (!Number.isInteger(value) || value < 0 || value > 130 || !purposes.includes(purpose.value)) return;
  const profile = { purpose: purpose.value };
  if (profile.purpose === '일반') profile.ageGroup = value < 19 ? 'under19' : '19plus';
  profile.level = defaultLevels[profile.purpose] ?? (profile.ageGroup === 'under19' ? 'intro' : 'standard');
  void enter(profile);
});

function openPanel(title) {
  $('#panel-title').textContent = title;
  body.replaceChildren();
  world.setActive(false);
  panel.showModal();
}
function closePanel() {
  guideRequest?.abort();
  panel.close();
  world.setActive(true);
  canvas.focus();
}
$('#close').addEventListener('click', () => { if (!busy) closePanel(); });
panel.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (!busy) closePanel();
});

function openLift() {
  if (!liftNear || panel.open) return;
  openPanel('엘리베이터');
  const location = element('p', '현재 층 · ' + floorLabel(current.number), { className: 'current-floor' });
  const choices = element('div', '', { className: 'lift-grid' });
  const status = element('p', '');
  status.setAttribute('role', 'status');
  for (const { number } of floors) {
    const choice = button(floorLabel(number), () => moveFloor(number, choices, status), {
      disabled: number === current.number,
    });
    choice.dataset.floor = number;
    if (number === current.number) choice.setAttribute('aria-current', 'location');
    choices.append(choice);
  }
  body.append(location, choices, status);
}

async function moveFloor(number, choices, status) {
  if (busy || current.number === number) return;
  const from = current.number;
  const start = performance.now();
  busy = true;
  $('#close').disabled = true;
  for (const choice of choices.children) choice.disabled = true;
  status.textContent = '이동할 층 · ' + floorLabel(number) + ' 준비 중…';
  try {
    // Let the status paint before constructing the next room, including on a cache hit.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const next = await getFloor(number);
    installFloor(next, true);
    recordTime('expo:floor:' + from + '-' + number, floorLabel(number) + ' 이동', start);
    closePanel();
  } catch (error) {
    console.error(error);
    status.textContent = floorLabel(number) + ' 불러오기 실패. ' + floorLabel(from) + '에 머무릅니다. 같은 층 버튼을 눌러 재시도하세요.';
    for (const choice of choices.children) choice.disabled = Number(choice.dataset.floor) === from;
    choices.querySelector('[data-floor="' + number + '"]').focus();
  } finally {
    busy = false;
    $('#close').disabled = false;
  }
}

async function openGuide() {
  if (!guideNear || panel.open) return;
  const { number, content } = current;
  openPanel(npcName(number));
  if (number === 1) {
    const details = element('ul', '', { className: 'pamphlet' });
    for (const line of [...pamphlet, ...floors.map(({ number }) => floorLabel(number))]) {
      details.append(element('li', line));
    }
    body.append(element('h3', '박람회 팜플릿'), details);
  }
  const request = new AbortController();
  guideRequest = request;
  const area = element('div', '안내 자료를 불러오는 중…');
  body.append(area);
  function render(guide) {
    area.replaceChildren(element('p', guide.guide, { className: 'guide-intro' }),
      createDeck(number, guide, visitor, (level) => {
        visitor.level = level;
        saveVisitor();
        updateProfile();
      }),
      createChat(number, guide, visitor, request.signal));
  }
  try {
    const guide = await loadGuide(number, AbortSignal.any([request.signal, AbortSignal.timeout(8000)]));
    current.content = guide;
    render(guide);
  } catch {
    if (request.signal.aborted) return;
    if (content) render(content);
    else area.textContent = '안내 자료를 불러오지 못했습니다. 안내창을 다시 열어 주세요.';
  }
}

launchButton.addEventListener('click', () => {
  if (launchButton.disabled) return;
  current.room.launch.start(performance.now());
  launchButton.disabled = true;
});
guideButton.addEventListener('click', openGuide);
liftButton.addEventListener('click', openLift);
addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || event.repeat || event.ctrlKey || event.altKey || event.metaKey
    || $('#hud').hidden || panel.open) return;
  if (guideNear) openGuide();
  else if (liftNear) openLift();
});
const saved = savedVisitor();
if (saved) void enter(saved);
else void prepareLobby();
