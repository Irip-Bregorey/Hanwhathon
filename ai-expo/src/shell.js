import { installAvatarProfile } from './avatar-profile.js';
import { button, element } from './exhibit.js';
import { box } from './floors/room.js';
import { contract } from './layout.js';
import { createSharedRoom } from './shared-room.js';
import { createWorld } from './world.js';
import { createFloorMap } from './floor-map.js';
import { createGuideChat } from './guide-chat.js';
import { readBoothFloors } from './booth-catalog.js';
import { createBoothSpecialist } from './booth-specialist.js';
import { createSpecialistHistory } from './content/booth-specialist.js';
import { createAdoptionForm } from './robot-adoption-ui.js';
import { boothKey, createVisitJournal } from './visit-journal.js';
import { companyFor } from './content/personal-guide.js';
import { robotCharacters, getRobotCharacter } from './robot-characters.js';
import { createRobotSession } from './robot-session.js';
import { createBoothPresentation } from './booth-presentation.js';
import { createConsultationPreparation, createConsultationPreview } from './consultation-preview.js';
import { consultationProfile, consultationSamples, hasConsultationProfile, insuranceBoothId, requestInsuranceConsultation } from './insurance-consultation.js';
import './consultation-preview.css';
import './booth-info-modal.css';
import { getVisitorType, receptionTicketTypes, resolveVisitorSlides, setVisitorType, visitorTypes } from './visitor-ticket.js';
import { getVisitorProfile, setVisitorProfile, profileOptions, profileSignature, hasVisitorSelections } from './visitor-profile.js';
import { createBoothFavorites, favoriteLimit, canFavoriteFloor } from './booth-favorites.js';
import { createFavoriteMarkers } from './favorite-markers.js';
import { createReportDownload } from './report-download.js';

const modules = import.meta.glob('./floors/*/index.js', { import: 'default' });
const rooms = new Map();
const $ = selector => document.querySelector(selector);
const canvas = $('#view');
const panel = $('#panel');
const closeButton = $('#close');
const body = $('#panel-body');
const hint = $('#hint');
const lift = $('#lift');
const liftPrompt = $('#lift-confirmation');
const liftStatus = element('p', '', { hidden: true });
liftStatus.setAttribute('role', 'status');
liftPrompt.append(liftStatus);
const boothButton = $('#booth');
const nearbyActions = $('#nearby-actions');
const nearbyStatus = element('p', '', { hidden: true });
nearbyStatus.setAttribute('role', 'status');
nearbyActions.prepend(nearbyStatus);
const adoptionButton = button('분양받기', openAdoption, { hidden: true, className: 'robot-adopt-action' });
const adoptionIcon = element('span', '✦', { className: 'robot-adopt-icon' });
adoptionIcon.setAttribute('aria-hidden', 'true');
adoptionButton.prepend(adoptionIcon);
nearbyActions.append(adoptionButton);
const travelButton = button('', useTravelPortal, { hidden: true });
boothButton.after(travelButton);
const robotSession = createRobotSession();
const journal = createVisitJournal();
const specialistHistory = createSpecialistHistory();
let routeDestination;
const routeStatus = element('small', '', { hidden: true });
routeStatus.setAttribute('role', 'status');
nearbyActions.prepend(routeStatus);
const favorites = createBoothFavorites();
$('#hud').prepend(createReportDownload({ favorites, readFloors: readGuideFloors, getType: getVisitorType }));
let favoriteBooth;
let favoriteFloor;
const favoriteButton = button('', toggleFavorite, { hidden: true, className: 'booth-favorite' });
const favoriteIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
favoriteIcon.setAttribute('viewBox', '1 2 22 20');
favoriteIcon.setAttribute('aria-hidden', 'true');
favoriteIcon.setAttribute('focusable', 'false');
const favoritePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
favoritePath.setAttribute('d', 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z');
favoritePath.setAttribute('stroke', 'currentColor');
favoritePath.setAttribute('stroke-width', '1.6');
favoritePath.setAttribute('stroke-linejoin', 'round');
favoriteIcon.append(favoritePath);
favoriteButton.append(favoriteIcon, element('span', '찜하기', { className: 'booth-favorite-label' }));
favoriteButton.setAttribute('aria-label', '부스 찜하기');
const titleLine = element('div', '', { className: 'booth-title-line' });
$('#panel-title').before(titleLine);
const titleText = element('span', '');
$('#panel-title').append(titleText, favoriteButton);
// Match the ink bounds of a Hangul glyph instead of the font's line box.
const titleMeasure = document.createElement('canvas').getContext('2d');
function alignFavoriteWithTitle() {
  if (favoriteButton.hidden || !panel.open) return;
  const font = getComputedStyle(titleText);
  titleMeasure.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
  const metrics = titleMeasure.measureText('부');
  const ascent = metrics.actualBoundingBoxAscent;
  const descent = metrics.actualBoundingBoxDescent;
  const height = ascent + descent;
  if (!height) return;
  const box = favoritePath.getBBox();
  const width = box.width + 1.6;
  const depth = box.height + 1.6;
  favoriteIcon.setAttribute('viewBox', `${box.x - .8} ${box.y - .8} ${width} ${depth}`);
  const offset = ((metrics.fontBoundingBoxAscent ?? ascent) - (metrics.fontBoundingBoxDescent ?? descent) - ascent + descent) / 2;
  favoriteIcon.style.setProperty('--favorite-glyph-height', `${height}px`);
  favoriteIcon.style.setProperty('--favorite-glyph-width', `${height * width / depth}px`);
  favoriteIcon.style.setProperty('--favorite-glyph-offset', `${offset}px`);
}
addEventListener('resize', alignFavoriteWithTitle);
document.fonts?.ready.then(alignFavoriteWithTitle);
titleLine.append($('#panel-title'));
const favoriteStatus = element('span', '', { className: 'booth-favorite-status', hidden: true });
favoriteStatus.setAttribute('role', 'status');
titleLine.append(favoriteStatus);
let specialistTarget;
const specialistButton = button('AI에게 물어보기', () => {
  if (!specialistTarget || !panel.open || document.querySelector('.booth-specialist[open]')) return;
  const { floorId, booth } = specialistTarget;
  const { dialog, scrollToEnd } = createBoothSpecialist({
    floorId, booth, type: getVisitorType(), history: specialistHistory, opener: specialistButton,
    onView(material) {
      if (companyFor(floorId, booth)) journal.recordView(boothKey(floorId, booth), material);
    },
  });
  document.querySelector('main').append(dialog);
  dialog.showModal();
  scrollToEnd();
}, { hidden: true, className: 'booth-specialist-open' });
if (import.meta.env.VITE_BOOTH_SPECIALIST_AVAILABLE === 'true') titleLine.append(specialistButton);
function syncFavoriteButton() {
  if (!favoriteBooth) return;
  const selected = favorites.has(favoriteFloor, favoriteBooth);
  favoritePath.setAttribute('fill', selected ? 'currentColor' : 'none');
  favoriteButton.setAttribute('aria-pressed', String(selected));
  favoriteButton.setAttribute('aria-label', favoriteBooth.name + (selected ? ' 찜 해제' : ' 찜하기'));
  favoriteStatus.textContent = `찜 ${favorites.list().length}/${favoriteLimit}`;
}
function toggleFavorite() {
  if (!favoriteBooth) return;
  const result = favorites.toggle(favoriteFloor, favoriteBooth);
  syncFavoriteButton();
  if (!result.ok) favoriteStatus.textContent = '최대 5개까지 찜할 수 있어요. 기존 찜을 해제해 주세요.';
  else favoriteStatus.textContent += result.selected ? ' · 찜했어요' : ' · 해제했어요';
}
const mapButton = button('', () => {
  if (!admitted || moving || seating || document.querySelector('dialog[open]')) return;
  showFloorMap(mapButton);
}, { className: 'floor-map-launch', hidden: true, title: '층별 안내도' });
mapButton.setAttribute('aria-label', '층별 안내도 열기');
const mapIcon = element('span', '', { className: 'floor-map-icon', 'aria-hidden': 'true' });
mapIcon.append(element('i', ''), element('i', ''), element('i', ''));
mapButton.append(mapIcon);
document.querySelector('main').append(mapButton);
const favoritesLaunch = button('', showFavorites, {
  className: 'floor-map-launch favorites-launch', hidden: true, title: '찜한 기업',
});
favoritesLaunch.setAttribute('aria-label', '찜한 기업 보기');
const favoritesLaunchIcon = favoriteIcon.cloneNode(true);
favoritesLaunchIcon.querySelector('path').setAttribute('fill', 'currentColor');
favoritesLaunch.append(favoritesLaunchIcon);
document.querySelector('main').append(favoritesLaunch);

function showFavorites() {
  if (!admitted || moving || seating || document.querySelector('dialog[open]')) return;
  openPanel('찜한 기업');
  panelTrigger = favoritesLaunch;
  const entries = favorites.list();
  if (!entries.length) {
    body.append(element('p', '아직 찜한 기업이 없어요. 계열사 부스에서 하트를 눌러 추가할 수 있어요.'));
    return;
  }
  const list = element('ul', '', { className: 'favorites-launch-list' });
  for (const entry of entries) {
    const floorLabel = contract.floors.find(floor => floor.id === entry.floorId)?.label ?? entry.floorId;
    const item = element('li', '');
    item.append(element('span', floorLabel), element('strong', entry.name));
    list.append(item);
  }
  body.append(list);
}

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
let boardedElevator = false;
let liftDeclined = false;
let liftError = '';
let admitted = false;
let onboardingReception;
let panelTrigger;
let nearbyTravel;
let travelError = '';
const boothRevealDelay = 1000;
const previewSelection = new URLSearchParams(location.search).get('preview');
const previewSample = import.meta.env.DEV && Object.hasOwn(consultationSamples, previewSelection) ? previewSelection : undefined;

function updateTicketStatus() {
  ticketStatus.textContent = `입장권 · ${admitted ? visitorTypes[getVisitorType()] ?? '미발급' : '미발급'}`;
}

let playerMapPosition;

function showFloorMap(trigger) {
  openPanel('층별 안내도');
  panelTrigger = trigger;
  body.append(createFloorMap(current.id, playerMapPosition, loadFloor));
}

const visitorTicket = {
  getProfile: getVisitorProfile,
  setProfile: setVisitorProfile,
  types: receptionTicketTypes,
  getType() {
    const type = getVisitorType();
    return Object.hasOwn(receptionTicketTypes, type) ? type : null;
  },
  issue(id) {
    if (!hasVisitorSelections(getVisitorProfile())) return false;
    setVisitorType(id);
    admitted = true;
    current.room.admission?.setAdmitted(true);
    mapButton.hidden = favoritesLaunch.hidden = false;
    updateTicketStatus();
    guideChat?.refresh();
    const label = body.querySelector('.presentation-visitor');
    if (label) label.textContent = `방문 유형 · ${visitorTypes[id]}`;
    return true;
  },
};

async function readGuideFloors() {
  return (await readBoothFloors()).map(floor => ({
    ...floor, booths: rooms.get(floor.id)?.room.booths ?? floor.booths,
  }));
}

async function loadFloor(id) {
  if (!rooms.has(id)) {
    if (id === 'eagles-park') {
      const { createEaglesPark } = await import('./floors/1f/eagles-park.js');
      rooms.set(id, { id, name: '한화 이글스 야구장', label: '야외', room: createEaglesPark() });
      return rooms.get(id);
    }
    const floor = await modules[`./floors/${id}/index.js`]();
    const room = createSharedRoom(id, floor);
    const favoriteMarkers = createFavoriteMarkers(room, id, favorites, matchMedia('(prefers-reduced-motion: reduce)').matches);
    const updateRoom = room.update;
    room.update = (now, context) => { updateRoom?.(now, context); favoriteMarkers.update(now); };
    rooms.set(id, { id, name: floor.name, room, favoriteMarkers });
  }
  return rooms.get(id);
}

function installFloor(floor, arriving, entry) {
  setPortal(null);
  liftDeclined = arriving;
  liftError = '';
  nearbyTravel?.interaction.setNearby(false);
  nearbyTravel = null;
  dismissedBooth = null;
  current = floor;
  floor.room.adoption?.sync(robotSession.current?.id);
  floor.room.admission?.setAdmitted(admitted);
  world.setRoom(floor.room, arriving, entry);
  const label = floor.label ?? contract.floors.find(item => item.id === floor.id).label;
  $('#location').textContent = `${label} · ${floor.name}`;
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
  playerMapPosition = { x: position.x, z: position.z };
  if (onboardingReception && !walking) {
    const reception = onboardingReception;
    onboardingReception = null;
    canvas.inert = false;
    openBooth(reception);
    return;
  }
  const near = (point, radius) => Math.hypot(position.x - point.x, position.z - point.z) <= radius;
  const closeTo = ({ interaction: { bounds: { min, max } } }) => {
    const dx = Math.max(min.x - position.x, position.x - max.x, 0);
    const dz = Math.max(min.z - position.z, position.z - max.z, 0);
    return Math.hypot(dx, dz) <= 1.05;
  };
  const atLift = current.room.elevator?.canBoard(position);
  if (!atLift) {
    liftDeclined = false;
    liftError = '';
  }
  liftPrompt.hidden = !admitted || walking || moving || seating || boardedElevator || !atLift || liftDeclined;
  const [travel] = current.room.portals ?? [];
  const nextTravel = admitted && travel && closeTo(travel) ? travel : null;
  if (nearbyTravel !== nextTravel) {
    nearbyTravel?.interaction.setNearby(false);
    nearbyTravel = nextTravel;
    nearbyTravel?.interaction.setNearby(true);
  }
  travelButton.hidden = !nearbyTravel || walking || moving;
  if (nearbyTravel) {
    const title = nearbyTravel.name + ' 포털 이용';
    if (travelButton.textContent !== title) travelButton.textContent = title;
  }
  const adoption = current.room.adoption;
  adoptionButton.hidden = !admitted || walking || moving || Boolean(robotSession.current) || !adoption || !near(adoption, adoption.radius);
  nearbyBooth = current.room.booths.find(booth => {
    if (!admitted && booth.id !== 'reception') return false;
    if (!booth.interaction) return near({ x: booth.x, z: booth.z + 1.45 }, 1.5);
    return closeTo(booth);
  });
  if (nearbyBooth !== dismissedBooth) dismissedBooth = null;
  setPortal(admitted && !walking && !moving && !panel.open && !seating && liftPrompt.hidden && travelButton.hidden && adoptionButton.hidden && nearbyBooth?.interaction && !nearbyBooth.standing && nearbyBooth !== dismissedBooth ? nearbyBooth : null);
  const hasSeatPrompt = nearbyBooth && supportsCareerConsultation(nearbyBooth) && nearbyBooth.interaction && !nearbyBooth.standing;
  boothButton.hidden = !admitted || walking || moving || !nearbyBooth || Boolean(nearbyBooth.openOnClick) || supportsCareerConsultation(nearbyBooth);
  const boothLabel = nearbyBooth?.openLabel ?? (nearbyBooth?.standing ? '체험 열기' : '부스 보기');
  if (boothButton.textContent !== boothLabel) boothButton.textContent = boothLabel;
  const controls = '바닥 클릭 이동 · 드래그 회전 · 휠 확대/축소';
  const message = travelError || liftError || current.room.statusMessage?.() || (!admitted ? '매표소로 이동하는 중…' :
    nearbyTravel ? `E · ${nearbyTravel.name} 포털 이용 | ${controls}` :
    !liftPrompt.hidden ? `E · 엘리베이터 탑승 | ${controls}` :
    !adoptionButton.hidden ? `E · 동행 로봇 분양 | ${controls}` : nearbyBooth ? `E · ${nearbyBooth.name} ${hasSeatPrompt ? '착석' : '보기'} | ${controls}` : controls);
  if (hint.textContent !== message) hint.textContent = message;
  liftStatus.hidden = !liftError;
  if (liftStatus.textContent !== liftError) liftStatus.textContent = liftError;
  const feedback = travelError || (liftPrompt.hidden ? liftError : '') || current.room.statusMessage?.() || '';
  nearbyStatus.hidden = !feedback;
  if (nearbyStatus.textContent !== feedback) nearbyStatus.textContent = feedback;
}

function openPanel(title, presentation = false, boothInfo = false) {
  specialistTarget = undefined;
  specialistButton.hidden = true;
  favoriteBooth = null;
  favoriteButton.hidden = favoriteStatus.hidden = true;
  panelTrigger = null;
  liftPrompt.hidden = true;
  setPortal(null);
  titleText.textContent = title;
  panel.classList.toggle('presentation-dialog', presentation);
  panel.classList.toggle('booth-info-dialog', boothInfo);
  panel.classList.remove('consultation-dialog');
  closeButton.textContent = boothInfo ? '×' : '닫기';
  closeButton.setAttribute('aria-label', boothInfo ? '팝업 닫기' : '닫기');
  body.replaceChildren();
  closeButton.hidden = !admitted;
  panel.setAttribute('closedby', admitted ? 'closerequest' : 'none');
  world.setActive(false);
  if (!panel.open) panel.showModal();
}

let interviewFrame;

function closeInterview() {
  if (interviewFrame && panel.open) panel.close();
}

window.addEventListener('message', event => {
  if (event.origin === location.origin && interviewFrame && event.source === interviewFrame.contentWindow &&
      event.data === 'interview:return') closeInterview();
});
window.addEventListener('popstate', closeInterview);

panel.addEventListener('close', () => {
  if (interviewFrame) {
    interviewFrame = undefined;
    panel.classList.remove('interview-dialog');
    if (history.state?.interviewOpen) history.back();
  }
  for (const child of body.querySelectorAll('.booth-presentation')) child.dispose?.();
  if (moving || panel.open) return;
  if (!admitted) {
    openBooth(current.room.booths.find(booth => booth.id === 'reception'));
    return;
  }
  body.replaceChildren();
  if (boardedElevator) {
    boardedElevator = false;
    world.exitElevator();
  }
  if (document.body.classList.contains('consultation-seated')) {
    world.setBoothView(null);
    document.body.classList.remove('consultation-seated');
  } else world.setSeated(null);
  world.setActive(true);
  if (admitted && robotSession.current && guideChat?.launcher.hidden) enableCompanion();
  const trigger = panelTrigger;
  panelTrigger = null;
  if (trigger instanceof HTMLElement && trigger.isConnected && !trigger.closest('[hidden]')) trigger.focus();
  if (!trigger || document.activeElement !== trigger) canvas.focus();
});
panel.addEventListener('cancel', event => { if (!admitted || moving) event.preventDefault(); });
closeButton.addEventListener('click', () => { if (admitted && !moving) panel.close(); });

async function boardElevator() {
  if (!admitted || liftPrompt.hidden || moving || document.querySelector('dialog[open]')) return;
  moving = true;
  liftPrompt.hidden = true;
  liftError = '';
  boothButton.hidden = true;
  adoptionButton.hidden = true;
  setPortal(null);
  world.setActive(false);
  hint.textContent = '도어맨의 안내에 따라 엘리베이터에 탑승합니다.';
  try {
    await world.enterElevator(matchMedia('(prefers-reduced-motion: reduce)').matches);
    boardedElevator = true;
    showLiftChoices();
  } catch (error) {
    console.error(error);
    boardedElevator = false;
    world.exitElevator();
    liftError = '엘리베이터에 탑승하지 못했습니다. 다시 시도해 주세요.';
    world.setActive(true);
    canvas.focus();
  } finally {
    moving = false;
  }
}

function showLiftChoices(message = '') {
  if (!admitted) return;
  openPanel('이동할 층을 선택하세요');
  const choices = element('div', '', { className: 'lift-grid' });
  const status = element('p', message);
  status.setAttribute('role', 'status');
  const destinations = {
    '1f': 'LOBBY',
    '2f': '2F · 우주항공·방산 존',
    '3f': '3F · 에너지·해양·소재 존',
    '4f': '4F · 금융 존',
    '5f': '5F · 테크·라이프 존',
    roof: 'ROOF · 불꽃 전망대',
  };
  for (const { id, label } of contract.floors) {
    const destination = destinations[id] ?? label;
    const choice = button(destination,
      () => moveFloor(id), { disabled: id === current.id });
    choice.dataset.floor = id;
    choices.append(choice);
  }
  body.append(choices, status);
  choices.querySelector('button:enabled')?.focus();
}

async function fadeTransition(from, to, duration) {
  elevatorFade.hidden = false;
  elevatorFade.style.opacity = String(to);
  if (duration > 0) {
    await elevatorFade.animate([{ opacity: from }, { opacity: to }], { duration, easing: 'ease-in-out' }).finished;
  }
}

async function useTravelPortal() {
  if (!admitted || moving || seating || panel.open || guideChat?.dialog.open) return;
  const travel = nearbyTravel;
  if (!travel) return;
  travelError = '';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  moving = true;
  travelButton.disabled = true;
  world.setActive(false);
  setPortal(null);
  hint.textContent = `${travel.name}으로 이동하는 중…`;
  elevatorFade.classList.add('portal-fade');
  try {
    const next = await loadFloor(travel.destination);
    await fadeTransition(0, 1, reducedMotion ? 0 : 270);
    installFloor(next, false, travel.arrival);
    await fadeTransition(1, 0, reducedMotion ? 0 : 340);
  } catch (error) {
    console.error(error);
    travelError = '포털을 열지 못했습니다. 다시 시도해 주세요.';
  } finally {
    elevatorFade.hidden = true;
    elevatorFade.classList.remove('portal-fade');
    moving = false;
    travelButton.disabled = false;
    world.setActive(true);
    canvas.focus();
  }
  if (!travelError && routeDestination && current.id === '1f') routeToBooth(routeDestination);
}

async function moveFloor(id) {
  if (!admitted || !boardedElevator || moving || id === current.id) return;
  moving = true;
  const source = current;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  panel.close();
  hint.textContent = '엘리베이터로 이동하는 중…';
  try {
    const floor = await loadFloor(id);
    await fadeTransition(0, 1, reducedMotion ? 0 : 380);
    installFloor(floor, true);
    boardedElevator = false;
    await fadeTransition(1, 0, reducedMotion ? 0 : 420);
  } catch (error) {
    console.error(error);
    if (current === source) showLiftChoices('층을 이동하지 못했습니다. 목적지를 다시 선택해 주세요.');
  } finally {
    elevatorFade.hidden = true;
    moving = false;
    if (!boardedElevator) {
      world.setActive(true);
      canvas.focus();
    }
  }
  if (!boardedElevator && routeDestination?.floor.id === current.id) {
    const destination = routeDestination;
    routeDestination = undefined;
    routeToBooth(destination);
  }
}

function supportsCareerConsultation(booth) {
  return ['2f', '3f', '4f', '5f'].includes(current.id)
    && Object.hasOwn(profileOptions.companies, booth.companyId ?? booth.id);
}

async function sitAtBooth(booth = portalBooth) {
  if (!booth?.interaction || seating || moving || panel.open || welcome.hidden) return;
  seating = true;
  const trigger = document.activeElement === sit ? boothButton : canvas;
  dismissedBooth = booth;
  setPortal(null);
  world.setActive(false);
  const profile = supportsCareerConsultation(booth) ? getVisitorProfile() : undefined;
  const sample = profile ? previewSample : undefined;
  if (!profile || (!sample && !hasConsultationProfile(profile))) {
    world.setSeated(booth, () => {
      setTimeout(() => {
        seating = false;
        openBooth(booth, trigger);
      }, boothRevealDelay);
    });
    return;
  }
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 230;
  try {
    await fadeTransition(0, 1, duration);
    world.setBoothView(booth);
    document.body.classList.add('consultation-seated');
    await fadeTransition(1, 0, duration);
  } catch (error) {
    console.error(error);
    world.setBoothView(booth);
    document.body.classList.add('consultation-seated');
  } finally {
    elevatorFade.hidden = true;
    seating = false;
  }
  openBooth(booth, trigger, { profile, sample });
}

function openBooth(booth = nearbyBooth, trigger = document.activeElement, consultation) {
  if (!booth || panel.open || seating || moving) return;
  if (booth.id === 'reception') {
    dismissedBooth = booth;
    if (!admitted) hint.textContent = '매표소에서 디지털 입장권을 받고 입장하세요.';
    openPanel(booth.activity.slide.title);
    panelTrigger = trigger;
    body.append(booth.activity.render({ visitorTicket, admission: !admitted, closeBooth: () => panel.close() }));
    (body.querySelector('input:checked') ?? body.querySelector('input'))?.focus();
    return;
  }
  if (!admitted) return;
  if (booth.id === 'floor-map-guide') {
    dismissedBooth = booth;
    showFloorMap(trigger);
    return;
  }
  if (!consultation && supportsCareerConsultation(booth)) {
    const profile = getVisitorProfile();
    if (hasConsultationProfile(profile)) consultation = { profile };
  }
  dismissedBooth = booth;
  if (booth.id === 'interview-booth') {
    openPanel('모의 면접');
    panelTrigger = canvas;
    panel.classList.add('interview-dialog');
    history.pushState({ ...history.state, interviewOpen: true }, '');
    interviewFrame = element('iframe', '', {
      title: '모의 면접 체험', src: import.meta.env.BASE_URL + 'interview.html',
      allow: 'camera; microphone',
    });
    body.append(interviewFrame);
    interviewFrame.focus();
    return;
  }
  const { slides, content, activity } = booth;
  const type = getVisitorType();
  const boothInfo = ['2f', '3f', '4f', '5f', 'roof'].includes(current.id);
  const presentation = Boolean(slides?.length || booth.interaction || activity);
  openPanel(booth.name, presentation, boothInfo);
  if (boothInfo) panelTrigger = trigger;
  if (booth.id !== 'employee-badge-photo' && booth.id !== 'benson-career-cafe') {
    specialistTarget = { floorId: current.id, booth };
    specialistButton.hidden = false;
  }
  favoriteBooth = canFavoriteFloor(current.id) ? booth : null;
  favoriteFloor = current.id;
  favoriteButton.hidden = favoriteStatus.hidden = !favoriteBooth;
  syncFavoriteButton();
  alignFavoriteWithTitle();
  if (consultation) {
    panel.classList.add('consultation-dialog');
    const controller = new AbortController();
    const context = { ...consultationProfile(consultation.profile, consultation.sample), company: booth.name };
    panel.addEventListener('close', () => controller.abort(), { once: true });
    body.append(createConsultationPreparation({
      signal: controller.signal,
      context,
      async prepare({ signal }) {
        const generated = await requestInsuranceConsultation({ ...consultation, floorId: current.id, boothId: booth.id, signal });
        return createConsultationPreview({ context, generated });
      },
      fallback() {
        controller.abort();
        panel.classList.remove('consultation-dialog');
        document.body.classList.remove('consultation-seated');
        world.setBoothView(null);
        body.replaceChildren(boothPresentation(booth, type, resolveVisitorSlides(booth, type), undefined, boothInfo));
        closeButton.focus();
      },
    }));
    body.querySelector('h3').focus();
    return;
  }
  const selectedSlides = resolveVisitorSlides(booth, type);
  if (presentation) {
    body.append(boothPresentation(booth, type, selectedSlides, undefined, boothInfo));
    return;
  }
  const description = element('p', content || '전시 자료를 준비하고 있습니다.');
  description.style.whiteSpace = 'pre-wrap';
  recordBoothView(booth, { title: booth.name, summary: content });
  const contentArea = boothInfo ? element('div', '', { className: 'booth-info-scroll' }) : body;
  contentArea.append(description);
  if (selectedSlides[0]?.note) contentArea.append(element('p', selectedSlides[0].note));
  if (boothInfo) body.append(contentArea);
}

function recordBoothView(booth, slide) {
  if (companyFor(current.id, booth)) journal.recordView(boothKey(current.id, booth), slide);
}

function boothPresentation(booth, type, slides, initialChapter, embedded = false) {
  const initialProfile = profileSignature();
  return createBoothPresentation(slides, {
    onView: slide => recordBoothView(booth, slide),
    luckyDraw: booth.luckyDraw,
    activity: booth.activity,
    activityContext: { visitorTicket, closeBooth: () => panel.close() },
    visitorLabel: booth.slidesByVisitorType?.[type]?.length ? visitorTypes[type] : '',
    initialChapter,
    embedded,
    refreshForChapter(chapter) {
      const updated = getVisitorType();
      if (updated === type && initialProfile === profileSignature()) return false;
      body.replaceChildren(boothPresentation(booth, updated, resolveVisitorSlides(booth, updated), chapter, embedded));
      panel.scrollTo(0, 0);
      body.querySelector('.presentation-contents [aria-current=step]')?.focus();
      return true;
    },
  });
}

function routeToBooth(destination) {
  if (destination.floor.id !== current.id) {
    routeDestination = destination;
    if (current.id === 'eagles-park') {
      const [portal] = current.room.portals ?? [];
      if (portal) world.approachBooth(portal);
      routeStatus.textContent = destination.name + ' 안내 · 플레이그라운드 복귀 포털을 이용하세요.';
      routeStatus.hidden = false;
      return;
    }
    world.approachElevator();
    routeStatus.textContent = destination.name + ' 안내 · 엘리베이터에 탑승한 뒤 ' + destination.floor.label + '를 선택하세요.';
    routeStatus.hidden = false;
    return;
  }
  routeDestination = undefined;
  routeStatus.hidden = true;
  const booth = current.room.booths.find(item => item.id === destination.id);
  if (booth?.interaction) world.approachExhibit(booth);
}

function enterNearbyBooth() {
  if (!admitted) return;
  if (!nearbyBooth?.interaction || nearbyBooth.standing) openBooth();
  else if (portalBooth === nearbyBooth) sitAtBooth(nearbyBooth);
}

lift.addEventListener('click', () => void boardElevator());
$('#lift-decline').addEventListener('click', () => {
  liftDeclined = true;
  liftPrompt.hidden = true;
  canvas.focus();
});
boothButton.addEventListener('click', enterNearbyBooth);
addEventListener('keydown', event => {
  if (event.code !== 'KeyE' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || moving) return;
  if (!liftPrompt.hidden) {
    event.preventDefault();
    void boardElevator();
  } else if (!travelButton.hidden) void useTravelPortal();
  else if (!adoptionButton.hidden) openAdoption();
  else enterNearbyBooth();
});

function openAdoptionHelp() {
  if (!admitted || moving || seating || onboardingReception || document.querySelector('dialog[open]')) return;
  openPanel('동행 로봇 분양 안내');
  body.append(element('p', robotSession.current
    ? '이미 동행 로봇과 함께하고 계시네요. 오른쪽 아래 AI 동행에서 질문하거나 다음 부스를 추천받아 보세요. 채팅에서 동행 로봇을 잠시 숨길 수도 있어요.'
    : '안녕하세요! 함께 전시를 둘러볼 로봇을 골라 보시겠어요? 울타리 앞에서 ‘분양받기’를 누르고 마음에 드는 로봇을 선택해 주세요.'));
  if (!robotSession.current) {
    body.append(element('p', '분양이 끝나면 오른쪽 아래 AI 동행에서 질문하고 부스 추천도 받아 보실 수 있어요.'));
    if (!adoptionButton.hidden) body.append(button('로봇 고르기', () => {
      panel.close();
      openAdoption();
    }, { className: 'primary' }));
  }
}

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
  guideChat.launcher.hidden = false;
}

function installGuideChat() {
  guideChat = createGuideChat({
    character: robotCharacters.spark,
    journal,
    favorites,
    onRoute: routeToBooth,
    isCompanionHidden: () => Boolean(robotSession.current?.hidden),
    setCompanionHidden(value) {
      robotSession.setHidden(value);
      world.setCompanion(getRobotCharacter(robotSession.current.id), value);
    },
    readFloors: readGuideFloors,
    getType: getVisitorType,
    getFloor: () => current.id,
    getFavorites: () => favorites.list(),
    onOpen() {
      if (!admitted || !robotSession.current || document.querySelector('dialog[open]') || moving || seating || onboardingReception) return false;
      liftPrompt.hidden = true;
      setPortal(null);
      world.setActive(false);
      return true;
    },
    onClose() { world.setActive(true); },
  });
  document.querySelector('main').append(guideChat.launcher, guideChat.dialog);
  guideChat.launcher.hidden = true;
}

async function start() {
  try {
    world = createWorld(canvas, box, updatePosition, booth => {
      if (dismissedBooth === booth) dismissedBooth = null;
    }, openAdoptionHelp, booth => openBooth(booth, canvas));
    const [floor] = await Promise.all([loadFloor('1f'), world.avatarReady]);
    installFloor(floor, false);
    installAvatarProfile($('#hud'), world.setAvatarAppearance);
    world.setActive(true);
    installGuideChat();
    const reception = floor.room.booths.find(booth => booth.id === 'reception');
    if (world.approachBooth(reception)) {
      onboardingReception = reception;
      canvas.inert = true;
    } else openBooth(reception);
  } catch (error) {
    console.error(error);
    hint.textContent = '공간을 열지 못했습니다. WebGL 2 지원과 개발 콘솔을 확인한 뒤 새로고침해 주세요.';
  }
}

addEventListener('pagehide', event => {
  if (event.persisted) return;
  world?.dispose();
  for (const floor of rooms.values()) floor.favoriteMarkers?.dispose();
  for (const { room } of rooms.values()) room.adoption?.dispose();
});


void start();
