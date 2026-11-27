import { button, element } from './exhibit.js';
import { box } from './floors/room.js';
import { contract } from './layout.js';
import { createSharedRoom } from './shared-room.js';
import { createWorld } from './world.js';
import { createGuideChat } from './guide-chat.js';
import { createAdoptionForm } from './robot-adoption-ui.js';
import { boothKey, createVisitJournal } from './visit-journal.js';
import { companyFor } from './content/personal-guide.js';
import { robotCharacters, getRobotCharacter } from './robot-characters.js';
import { createRobotSession } from './robot-session.js';
import { createBoothPresentation } from './booth-presentation.js';
import { getVisitorType, resolveVisitorSlides, setVisitorType, visitorTypes } from './visitor-ticket.js';

const modules = import.meta.glob('./floors/*/index.js', { import: 'default' });
const rooms = new Map();
const $ = selector => document.querySelector(selector);
const canvas = $('#view');
const panel = $('#panel');
const body = $('#panel-body');
const hint = $('#hint');
const lift = $('#lift');
const boothButton = $('#booth');
const adoptionButton = button('분양받기', openAdoption, { hidden: true });
boothButton.after(adoptionButton);
const robotSession = createRobotSession();
const journal = createVisitJournal();
const exit = button('퇴장·보고서', () => guideChat?.open('report'));
boothButton.parentElement.append(exit);
let routeDestination;
const routeStatus = element('small', '', { hidden: true });
routeStatus.setAttribute('role', 'status');
hint.after(routeStatus);
const careerCafeEntry = $('#career-cafe-entry');
const ticketStatus = element('span', '', { className: 'visitor-ticket-status' });
ticketStatus.setAttribute('role', 'status');
$('#location').after(ticketStatus);
const welcome = element('section', '', { className: 'booth-welcome', hidden: true });
const welcomeMessage = element('p', '');
const sit = button('착석하기', () => sitAtBooth());
const elevatorFade = element('div', '', { className: 'elevator-fade', hidden: true });
elevatorFade.setAttribute('aria-hidden', 'true');
welcome.append(welcomeMessage, sit);
document.querySelector('main').append(welcome, elevatorFade);
let world;
let guideChat;
let current;
let nearbyBooth;
let portalBooth;
let welcomeTimer;
let dismissedBooth;
let seating = false;
let moving = false;
const boothRevealDelay = 1000;

function updateTicketStatus() {
  ticketStatus.textContent = `입장권 · ${visitorTypes[getVisitorType()] ?? '미발급'}`;
}

const visitorTicket = {
  types: visitorTypes,
  getType: getVisitorType,
  issue(id) {
    setVisitorType(id);
    updateTicketStatus();
    guideChat?.refresh();
    const label = body.querySelector('.presentation-visitor');
    if (label) label.textContent = `방문 유형 · ${visitorTypes[id]}`;
  },
};

async function readGuideFloors() {
  const [{ placeDivisionBooths }, { booths: industryBooths }] = await Promise.all([
    import('./floors/2f/divisions.js'),
    import('./floors/3f/booths.js'),
  ]);
  const custom = { '2f': placeDivisionBooths, '3f': () => industryBooths };
  return Promise.all([...contract.floors].reverse().map(async ({ id, label }) => {
    const floor = await modules[`./floors/${id}/index.js`]();
    return { id, label, name: floor.name, booths: custom[id]?.() ?? floor.booths };
  }));
}

async function loadFloor(id) {
  if (!rooms.has(id)) {
    const floor = await modules[`./floors/${id}/index.js`]();
    rooms.set(id, { id, name: floor.name, careerCafeUrl: floor.careerCafeUrl, room: createSharedRoom(id, floor) });
  }
  return rooms.get(id);
}

function installFloor(floor, arriving) {
  setPortal(null);
  dismissedBooth = null;
  current = floor;
  floor.room.adoption?.sync(robotSession.current?.id);
  world.setRoom(floor.room, arriving);
  const { label } = contract.floors.find(item => item.id === floor.id);
  $('#location').textContent = `${label} · ${floor.name}`;
  careerCafeEntry.hidden = !floor.careerCafeUrl;
  if (floor.careerCafeUrl) careerCafeEntry.href = floor.careerCafeUrl;
  else careerCafeEntry.removeAttribute('href');
  updateTicketStatus();
}

function setPortal(booth) {
  if (portalBooth === booth) return;
  clearTimeout(welcomeTimer);
  welcome.hidden = true;
  portalBooth?.interaction.setNearby(false);
  portalBooth = booth;
  if (!booth) return;
  booth.interaction.setNearby(true);
  welcomeMessage.textContent = `${booth.name} 부스에 오신 걸 환영합니다.`;
  welcomeTimer = setTimeout(() => { welcome.hidden = false; }, boothRevealDelay);
}

function updatePosition(position, walking) {
  const near = (point, radius) => Math.hypot(position.x - point.x, position.z - point.z) <= radius;
  lift.disabled = !near(current.room.elevator, 2.55);
  const adoption = current.room.adoption;
  adoptionButton.hidden = Boolean(robotSession.current) || !adoption || !near(adoption, adoption.radius);
  nearbyBooth = current.room.booths.find(booth => {
    if (!booth.interaction) return near({ x: booth.x, z: booth.z + 1.45 }, 1.5);
    const { min, max } = booth.interaction.bounds;
    const dx = Math.max(min.x - position.x, position.x - max.x, 0);
    const dz = Math.max(min.z - position.z, position.z - max.z, 0);
    return Math.hypot(dx, dz) <= 1.05;
  });
  if (nearbyBooth !== dismissedBooth) dismissedBooth = null;
  setPortal(!walking && !panel.open && !seating && nearbyBooth?.interaction && nearbyBooth !== dismissedBooth ? nearbyBooth : null);
  boothButton.hidden = !nearbyBooth;
  const controls = '바닥 클릭 이동 · 드래그 회전 · 휠 확대/축소';
  const message = !lift.disabled ? `E · 엘리베이터 열기 | ${controls}` :
    !adoptionButton.hidden ? `E · 동행 로봇 분양 | ${controls}` : nearbyBooth ? `E · ${nearbyBooth.name} 보기 | ${controls}` : controls;
  if (hint.textContent !== message) hint.textContent = message;
}

function openPanel(title, presentation = false) {
  setPortal(null);
  $('#panel-title').textContent = title;
  panel.classList.toggle('presentation-dialog', presentation);
  body.replaceChildren();
  world.setActive(false);
  panel.showModal();
}

panel.addEventListener('close', () => {
  if (moving || panel.open) return;
  body.replaceChildren();
  world.setSeated(null);
  world.setActive(true);
  canvas.focus();
});
panel.addEventListener('cancel', event => { if (moving) event.preventDefault(); });
$('#close').addEventListener('click', () => { if (!moving) panel.close(); });

function openLift(message = '') {
  if (lift.disabled || panel.open || seating || moving) return;
  openPanel('엘리베이터');
  const choices = element('div', '', { className: 'lift-grid' });
  const status = element('p', message);
  status.setAttribute('role', 'status');
  for (const { id, label } of contract.floors) {
    const choice = button(id === current.id ? `${label} · 현재 층` : label,
      () => moveFloor(id), { disabled: id === current.id });
    choice.dataset.floor = id;
    choices.append(choice);
  }
  body.append(choices, status);
}

async function fadeElevator(from, to, duration) {
  elevatorFade.hidden = false;
  elevatorFade.style.opacity = String(to);
  if (duration > 0) {
    await elevatorFade.animate([{ opacity: from }, { opacity: to }], { duration, easing: 'ease-in-out' }).finished;
  }
}

async function moveFloor(id) {
  if (moving || id === current.id) return;
  moving = true;
  const source = current;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let boarding = false;
  let failure = '';
  panel.close();
  lift.disabled = true;
  boothButton.hidden = true;
  adoptionButton.hidden = true;
  hint.textContent = '엘리베이터 탑승을 준비하는 중…';
  try {
    const floor = await loadFloor(id);
    boarding = true;
    hint.textContent = '도어맨의 안내에 따라 엘리베이터에 탑승합니다.';
    await world.enterElevator(reducedMotion);
    await fadeElevator(0, 1, reducedMotion ? 0 : 380);
    installFloor(floor, true);
    await fadeElevator(1, 0, reducedMotion ? 0 : 420);
  } catch (error) {
    console.error(error);
    if (boarding) installFloor(source, true);
    lift.disabled = false;
    failure = '층을 이동하지 못했습니다. 목적지를 다시 선택해 주세요.';
  } finally {
    elevatorFade.hidden = true;
    moving = false;
    world.setActive(true);
    canvas.focus();
  }
  if (!failure && routeDestination?.floor.id === current.id) {
    const destination = routeDestination;
    routeDestination = undefined;
    routeToBooth(destination);
  }
  if (failure) openLift(failure);
}

function sitAtBooth(booth = portalBooth) {
  if (!booth?.interaction || seating || moving || panel.open || welcome.hidden) return;
  seating = true;
  dismissedBooth = booth;
  setPortal(null);
  world.setActive(false);
  world.setSeated(booth, () => {
    setTimeout(() => {
      seating = false;
      openBooth(booth);
    }, boothRevealDelay);
  });
}

function openBooth(booth = nearbyBooth) {
  if (!booth || panel.open || seating || moving) return;
  dismissedBooth = booth;
  const { slides, content, activity } = booth;
  const type = getVisitorType();
  const presentation = Boolean(slides?.length || booth.interaction || activity);
  openPanel(booth.name, presentation);
  const selectedSlides = resolveVisitorSlides(booth, type);
  if (presentation) {
    body.append(boothPresentation(booth, type, selectedSlides));
    return;
  }
  const description = element('p', content || '전시 자료를 준비하고 있습니다.');
  description.style.whiteSpace = 'pre-wrap';
  recordBoothView(booth, { title: booth.name, summary: content });
  body.append(description);
  if (selectedSlides[0]?.note) body.append(element('p', selectedSlides[0].note));
}

function recordBoothView(booth, slide) {
  if (companyFor(current.id, booth)) journal.recordView(boothKey(current.id, booth), slide);
}

function boothPresentation(booth, type, slides, initialChapter) {
  const deck = createBoothPresentation(slides, {
    onView: slide => recordBoothView(booth, slide),
    luckyDraw: booth.luckyDraw,
    activity: booth.activity,
    activityContext: { visitorTicket, closeBooth: () => panel.close() },
    visitorLabel: booth.slidesByVisitorType?.[type]?.length ? visitorTypes[type] : '',
    initialChapter,
    refreshForChapter(chapter) {
      const updated = getVisitorType();
      if (updated === type) return false;
      body.replaceChildren(boothPresentation(booth, updated, resolveVisitorSlides(booth, updated), chapter));
      panel.scrollTo(0, 0);
      body.querySelector('.presentation-contents [aria-current=step]')?.focus();
      return true;
    },
  });
  const company = companyFor(current.id, booth);
  if (company) {
    const actions = element('div', '', { className: 'booth-journal' });
    const favorite = button('', () => { journal.toggleFavorite(company.id); sync(); });
    function sync() {
      const saved = journal.hasFavorite(company.id);
      favorite.textContent = saved ? '계열사 찜 해제' : '계열사 찜하기';
      favorite.setAttribute('aria-pressed', String(saved));
    }
    sync();
    actions.append(favorite, element('small', '방문 도장 기록됨'));
    deck.prepend(actions);
  }
  return deck;
}

function routeToBooth(destination) {
  if (destination.floor.id !== current.id) {
    routeDestination = destination;
    world.approachElevator();
    routeStatus.textContent = destination.name + ' 안내 · 엘리베이터에서 ' + destination.floor.label + '를 선택하세요.';
    routeStatus.hidden = false;
    return;
  }
  routeDestination = undefined;
  routeStatus.hidden = true;
  const booth = current.room.booths.find(item => item.id === destination.id);
  if (booth?.interaction) world.approachExhibit(booth);
}

function enterNearbyBooth() {
  if (!nearbyBooth?.interaction) openBooth();
  else if (portalBooth === nearbyBooth) sitAtBooth(nearbyBooth);
}

lift.addEventListener('click', () => openLift());
boothButton.addEventListener('click', enterNearbyBooth);
addEventListener('keydown', event => {
  if (event.code !== 'KeyE' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || moving) return;
  if (!lift.disabled) openLift();
  else if (!adoptionButton.hidden) openAdoption();
  else enterNearbyBooth();
});

function openAdoption() {
  if (adoptionButton.hidden || robotSession.current || panel.open || seating || moving || guideChat?.dialog.open) return;
  const adoption = current.room.adoption;
  openPanel('동행 로봇 분양');
  body.append(createAdoptionForm(id => {
    if (!robotSession.adopt(id)) return;
    adoption.sync(id);
    adoptionButton.hidden = true;
    enableCompanion(adoption.departure(id));
    panel.close();
  }));
}

function enableCompanion(departure) {
  const { id, hidden } = robotSession.current;
  const character = getRobotCharacter(id);
  world.setCompanion(character, hidden, departure);
  guideChat.setCharacter(character);
}

function installGuideChat() {
  guideChat = createGuideChat({
    character: robotCharacters.spark,
    journal,
    onRoute: routeToBooth,
    isCompanionHidden: () => Boolean(robotSession.current?.hidden),
    setCompanionHidden(value) {
      robotSession.setHidden(value);
      world.setCompanion(getRobotCharacter(robotSession.current.id), value);
    },
    readFloors: readGuideFloors,
    getType: getVisitorType,
    getFloor: () => current.id,
    onOpen() {
      if (document.querySelector('dialog[open]') || moving || seating) return false;
      setPortal(null);
      world.setActive(false);
      return true;
    },
    onClose() { world.setActive(true); },
  });
  document.querySelector('main').append(guideChat.launcher, guideChat.dialog);
}

async function start() {
  const requested = import.meta.env.DEV && new URLSearchParams(location.search).get('floor');
  const id = contract.floors.some(floor => floor.id === requested) ? requested : '1f';
  try {
    const floor = await loadFloor(id);
    world = createWorld(canvas, box, updatePosition, booth => {
      if (dismissedBooth === booth) dismissedBooth = null;
    });
    installFloor(floor, id !== '1f');
    world.setActive(true);
    installGuideChat();
    if (robotSession.current) enableCompanion();
  } catch (error) {
    console.error(error);
    hint.textContent = '공간을 열지 못했습니다. WebGL 2 지원과 개발 콘솔을 확인한 뒤 새로고침해 주세요.';
  }
}

addEventListener('pagehide', event => {
  if (event.persisted) return;
  world?.dispose();
  for (const { room } of rooms.values()) room.adoption?.dispose();
});

document.addEventListener('hanwha:request-visit-report', () => guideChat?.open('report'));

void start();
