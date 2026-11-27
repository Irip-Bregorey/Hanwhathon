import { cropPhoto, drawStrip, frames, loadFrameMarks, pngName } from './four-cut-frames.js';

const get = id => document.getElementById(id);
const video = get('camera');
const status = get('status');
const capture = get('capture');
const retry = get('retry');
const flip = get('switch');
const thumbnails = [...get('shots').children];
const preview = get('preview');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const countdownSetting = Number(document.body.dataset.countdownSeconds);
const countdownSeconds = Number.isInteger(countdownSetting) && countdownSetting > 0 ? countdownSetting : 3;
const idleResetSeconds = Number(document.body.dataset.idleResetSeconds) || 0;
const ordinals = ['첫 번째', '두 번째', '세 번째', '네 번째'];
const photos = [];
const cameraErrors = {
  NotAllowedError: '카메라 접근이 거부됐어요. 브라우저에서 카메라를 허용한 뒤 다시 시도해 주세요.',
  NotFoundError: '카메라를 찾을 수 없어요. 기기에 카메라가 연결되어 있는지 확인해 주세요.',
  NotReadableError: '카메라를 사용할 수 없어요. 카메라를 사용하는 다른 앱을 닫고 다시 시도해 주세요.',
};
let state = 'idle';
let selected = 0;
let retake = null;
let nextIndex = 0;
let facing = 'user';
let mirror = true;
let canSwitch = false;
let stream;
let pendingPermission;
let cameraVersion = 0;
let session = 0;
let timer;
let idleTimer;
let savingUrl;
let savingUrlTimer;

function show(id, focusId) {
  for (const section of document.querySelectorAll('main > section')) section.hidden = section.id !== id;
  get(focusId).focus();
}

function resetIdleTimer() {
  clearTimeout(idleTimer);
  if (state !== 'idle' && idleResetSeconds > 0) idleTimer = setTimeout(reset, idleResetSeconds * 1000);
}

function stopTimer() {
  clearTimeout(timer);
  const number = get('countdown');
  number.textContent = '';
  number.classList.remove('tick');
  get('flash').classList.remove('active', 'last-shot');
}

function stopCamera() {
  cameraVersion++;
  video.srcObject = null;
  stream?.getTracks().forEach(track => track.stop());
  stream = undefined;
  canSwitch = false;
}

function cameraControls() {
  const shooting = state === 'countdown' || state === 'capture';
  capture.disabled = state !== 'preview';
  capture.hidden = state === 'permission';
  capture.textContent = retake !== null ? '이 사진 촬영하기' : nextIndex ? '이어서 촬영하기' : '촬영하기';
  flip.hidden = !canSwitch || state !== 'preview';
  get('stop').hidden = !shooting;
  get('redo').hidden = retake !== null || (!shooting && nextIndex === 0);
  get('cancel').textContent = retake !== null ? '재촬영 취소' : '처음으로';
}

function setProgress(index) {
  const position = String(index + 1).padStart(2, '0');
  get('progress').textContent = 'PHOTO ' + position + ' / 04';
  get('shot-label').textContent = ordinals[index] + ' 순간을 기록합니다.';
}

function paintThumbnails() {
  thumbnails.forEach((slot, index) => {
    slot.replaceChildren(photos[index] ?? String(index + 1));
  });
}

function cameraFailure(message) {
  stopTimer();
  stopCamera();
  state = 'permission';
  retry.hidden = false;
  status.textContent = message;
  cameraControls();
  if (!document.hidden) retry.focus();
}

async function openCamera(mode, fallback) {
  stopCamera();
  const version = cameraVersion;
  state = 'permission';
  retry.hidden = true;
  cameraControls();
  status.textContent = '카메라를 연결하고 있어요.';
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    cameraFailure('카메라는 HTTPS 또는 localhost에서 사용할 수 있어요.');
    return;
  }
  try {
    // Finish any earlier browser permission prompt before opening another stream.
    if (pendingPermission) await pendingPermission.catch(() => {});
    if (version !== cameraVersion) return;
    const request = navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: fallback ? { exact: mode } : { ideal: mode },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    });
    pendingPermission = request;
    let granted;
    try {
      granted = await request;
    } finally {
      if (pendingPermission === request) pendingPermission = undefined;
    }
    if (version !== cameraVersion) {
      granted.getTracks().forEach(track => track.stop());
      return;
    }
    stream = granted;
    const track = stream.getVideoTracks()[0];
    facing = track.getSettings().facingMode ?? mode;
    mirror = facing !== 'environment';
    video.classList.toggle('mirror', mirror);
    track.addEventListener('ended', () => {
      if (version === cameraVersion) cameraFailure('카메라 연결이 끊겼어요. 다시 연결해 주세요.');
    }, { once: true });
    video.srcObject = stream;
    await video.play();
    if (version !== cameraVersion) return;
    const devices = await navigator.mediaDevices.enumerateDevices?.().catch(() => []) ?? [];
    if (version !== cameraVersion) return;
    const otherFacing = facing === 'environment' ? 'user' : 'environment';
    canSwitch = devices.filter(device => device.kind === 'videoinput').length > 1
      || Boolean(track.getCapabilities?.()?.facingMode?.includes(otherFacing));
    state = 'preview';
    cameraControls();
    status.textContent = '화면에서 모두의 얼굴을 확인한 뒤 촬영하기를 눌러 주세요.';
    capture.focus();
  } catch (error) {
    if (version !== cameraVersion) return;
    if (fallback) {
      await openCamera(fallback);
      if (state === 'preview') status.textContent = '전환할 카메라를 열 수 없어 이전 카메라를 다시 연결했어요.';
    } else {
      cameraFailure(cameraErrors[error.name] ?? '카메라를 열지 못했어요. 다시 시도해 주세요.');
    }
  }
}

function startShoot(index = null) {
  retake = index;
  paintThumbnails();
  setProgress(index ?? nextIndex);
  show('shoot', 'shoot-title');
  return openCamera(index === null ? 'user' : facing);
}

function flash() {
  const layer = get('flash');
  layer.classList.remove('active');
  void layer.offsetWidth;
  layer.classList.add('active');
}

function countDown(seconds) {
  const number = get('countdown');
  state = 'countdown';
  cameraControls();
  number.textContent = String(seconds);
  number.classList.remove('tick');
  void number.offsetWidth;
  number.classList.add('tick');
  timer = setTimeout(seconds > 1 ? () => countDown(seconds - 1) : takeShot, 1000);
}

function beginCountdown() {
  if (state !== 'preview') return;
  setProgress(retake ?? nextIndex);
  status.textContent = ordinals[retake ?? nextIndex] + ' 사진을 준비해 주세요.';
  resetIdleTimer();
  countDown(countdownSeconds);
}

function takeShot() {
  state = 'capture';
  get('countdown').textContent = '';
  let photo;
  try {
    photo = cropPhoto(video, mirror, document.createElement('canvas'));
  } catch {
    cameraFailure('사진을 찍지 못했어요. 카메라를 다시 연결해 주세요.');
    return;
  }
  if (!photo) {
    cameraFailure('카메라 영상이 멈췄어요. 다시 연결해 주세요.');
    return;
  }
  const index = retake ?? nextIndex;
  photos[index] = photo;
  paintThumbnails();
  flash();
  status.textContent = ordinals[index] + ' 사진을 찍었어요.';
  if (retake === null) nextIndex++;
  if (retake !== null || nextIndex === 4) {
    stopCamera();
    get('flash').classList.add('last-shot');
    timer = setTimeout(retake !== null ? reviewPhotos : printStrip, 430);
    return;
  }
  timer = setTimeout(() => {
    setProgress(nextIndex);
    countDown(countdownSeconds);
  }, 630);
}

function interrupt() {
  if (state !== 'countdown' && state !== 'capture') return;
  if (retake !== null || nextIndex === 4) {
    if (stream) return cancelShoot();
    stopTimer();
    return retake !== null ? reviewPhotos() : printStrip();
  }
  stopTimer();
  state = 'preview';
  cameraControls();
  status.textContent = '촬영을 멈췄어요. 준비되면 이어서 촬영할 수 있어요.';
  capture.focus();
}

function reviewPhotos() {
  stopTimer();
  stopCamera();
  retake = null;
  state = 'review';
  const list = get('review-shots');
  list.replaceChildren(...photos.map((photo, index) => {
    const item = document.createElement('li');
    const action = document.createElement('button');
    const label = String(index + 1).padStart(2, '0') + '번 사진 다시 찍기';
    action.type = 'button';
    action.textContent = label;
    action.addEventListener('click', () => {
      if (state === 'review') void startShoot(index);
    });
    item.append(photo, action);
    return item;
  }));
  show('review', 'review-title');
  resetIdleTimer();
}

function cancelShoot() {
  if (retake !== null) reviewPhotos();
  else reset();
}

function showResult() {
  stopTimer();
  state = 'frameSelection';
  drawStrip(preview, frames[selected], photos);
  get('save-status').textContent = '';
  show('result', 'result-title');
  resetIdleTimer();
}

function printStrip() {
  stopTimer();
  stopCamera();
  state = 'printing';
  drawStrip(get('print-strip'), frames[0], photos);
  const progress = get('print-progress');
  const label = get('print-status');
  progress.value = 0;
  label.textContent = '인화 준비 중';
  show('printing', 'print-title');
  if (reducedMotion.matches) {
    progress.value = 4;
    label.textContent = '인화 완료';
    timer = setTimeout(showResult, 250);
    return;
  }
  const started = performance.now();
  const milestones = [1570, 2410, 3250, 4120, 5200];
  function advance() {
    const count = progress.value;
    if (count === 4) {
      showResult();
      return;
    }
    progress.value = count + 1;
    label.textContent = progress.value === 4 ? '인화 완료' : progress.value + ' / 4 인화 중';
    timer = setTimeout(advance, Math.max(0, started + milestones[count + 1] - performance.now()));
  }
  timer = setTimeout(advance, milestones[0]);
}

function clearDownload() {
  clearTimeout(savingUrlTimer);
  if (savingUrl) URL.revokeObjectURL(savingUrl);
  savingUrl = undefined;
}

function reset() {
  session++;
  stopTimer();
  stopCamera();
  clearTimeout(idleTimer);
  clearDownload();
  state = 'idle';
  retake = null;
  nextIndex = 0;
  selected = 0;
  facing = 'user';
  photos.length = 0;
  paintThumbnails();
  get('review-shots').replaceChildren();
  get('frames').querySelector('input').checked = true;
  get('save-status').textContent = '';
  savingControls(false);
  preview.getAnimations().forEach(animation => animation.cancel());
  for (const canvas of [preview, get('print-strip')]) canvas.width = canvas.width;
  show('intro', 'start');
}

function restart() {
  reset();
  void startShoot();
  resetIdleTimer();
}

function savingControls(busy) {
  get('download').disabled = busy;
  get('download').textContent = busy ? '사진 저장 중…' : '사진 저장하기';
  get('restart').disabled = busy;
  get('frame-picker').disabled = busy;
}

async function save() {
  if (state !== 'frameSelection' && state !== 'complete') return;
  const current = session;
  const feedback = get('save-status');
  state = 'saving';
  savingControls(true);
  feedback.textContent = '고해상도 PNG를 만들고 있어요.';
  try {
    const blob = await new Promise((resolve, reject) => {
      preview.toBlob(value => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png');
    });
    if (current !== session) return;
    clearDownload();
    savingUrl = URL.createObjectURL(blob);
    savingUrlTimer = setTimeout(clearDownload, 30000);
    const link = document.createElement('a');
    link.href = savingUrl;
    link.download = pngName();
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
    }
    feedback.textContent = 'PNG 다운로드를 시작했어요.';
    if (state === 'saving') state = 'complete';
  } catch {
    if (current !== session) return;
    feedback.textContent = '파일을 저장하지 못했어요. 다시 시도해 주세요.';
    if (state === 'saving') state = 'frameSelection';
  } finally {
    if (current === session) savingControls(false);
  }
}

for (const [index, frame] of frames.entries()) {
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'frame';
  radio.checked = index === 0;
  const chip = document.createElement('span');
  chip.style.setProperty('--swatch', frame.color);
  chip.setAttribute('aria-hidden', 'true');
  label.append(radio, chip, frame.name);
  get('frames').append(label);
  radio.addEventListener('change', () => {
    selected = index;
    drawStrip(preview, frame, photos);
    if (state !== 'saving') get('save-status').textContent = '';
    preview.getAnimations().forEach(animation => animation.cancel());
    if (!reducedMotion.matches) preview.animate([{ opacity: .7 }, { opacity: 1 }], { duration: 180 });
  });
}

get('start').addEventListener('click', () => {
  if (state !== 'idle') return;
  void startShoot();
  resetIdleTimer();
});
capture.addEventListener('click', beginCountdown);
retry.addEventListener('click', () => { if (!retry.hidden) void openCamera(facing); });
flip.addEventListener('click', () => {
  if (state === 'preview') void openCamera(facing === 'environment' ? 'user' : 'environment', facing);
});
get('stop').addEventListener('click', interrupt);
get('redo').addEventListener('click', restart);
get('cancel').addEventListener('click', cancelShoot);
get('review-restart').addEventListener('click', restart);
get('review-done').addEventListener('click', showResult);
get('review-home').addEventListener('click', reset);
get('result-home').addEventListener('click', reset);
get('restart').addEventListener('click', () => {
  if (state === 'frameSelection' || state === 'complete') reviewPhotos();
});
get('download').addEventListener('click', save);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (state === 'printing' || state === 'capture' && nextIndex === 4 && retake === null) showResult();
  else if (state === 'capture' && retake !== null && !stream) reviewPhotos();
  else if (['permission', 'preview', 'countdown', 'capture'].includes(state)) {
    cameraFailure('카메라를 일시 중지했어요. 돌아오면 카메라를 다시 켜 주세요.');
  }
});
window.addEventListener('pagehide', reset);
window.addEventListener('pointerdown', resetIdleTimer);
window.addEventListener('keydown', resetIdleTimer);

function paintCovers() {
  drawStrip(get('cover-back'), frames[2]);
  drawStrip(get('cover-front'), frames[0]);
}
paintCovers();
void Promise.all([loadFrameMarks(), document.fonts.load('750 70px Pretendard')]).then(() => {
  paintCovers();
  if (state === 'printing') drawStrip(get('print-strip'), frames[0], photos);
  if (['frameSelection', 'saving', 'complete'].includes(state)) drawStrip(preview, frames[selected], photos);
}).catch(() => {});
