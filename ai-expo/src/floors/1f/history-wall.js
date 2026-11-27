import * as THREE from 'three';
import { box } from '../room.js';
import { button, element } from '../../exhibit.js';
import { timeActivity, dreamActivity } from './experiences/index.js';

const x = -12.25;
const width = 5.45;
const height = 3.18;
const centreY = 2.8;
const title = '한화의 역사와 미래';

function makePanel() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 714;
  const draw = canvas.getContext('2d');
  draw.fillStyle = '#172a43';
  draw.fillRect(0, 0, 1280, 714);
  draw.strokeStyle = '#597087';
  draw.lineWidth = 2;
  draw.strokeRect(25, 25, 1230, 664);
  draw.fillStyle = '#f7a065';
  draw.fillRect(75, 87, 52, 5);
  draw.font = '700 30px "Malgun Gothic", sans-serif';
  draw.fillText('역사월', 145, 101);
  draw.fillStyle = '#fff8ec';
  draw.font = '800 98px "Malgun Gothic", sans-serif';
  draw.fillText(title, 71, 248, 1130);
  draw.fillStyle = '#dce9f7';
  draw.font = '400 40px "Malgun Gothic", sans-serif';
  draw.fillText('TIME TRAVEL · DREAM WALL', 76, 320);

  draw.strokeStyle = '#6b8095';
  draw.lineWidth = 3;
  draw.beginPath();
  draw.moveTo(84, 402);
  draw.lineTo(1190, 402);
  draw.stroke();
  draw.font = '600 37px "Malgun Gothic", sans-serif';
  for (const [index, label] of ['시작', '성장', '도전', '미래'].entries()) {
    const left = 84 + index * 321;
    draw.fillStyle = '#f7a065';
    draw.beginPath();
    draw.arc(left, 402, 8, 0, 2 * Math.PI);
    draw.fill();
    draw.fillStyle = '#eaf1f7';
    draw.fillText(label, left, 476);
  }

  draw.fillStyle = '#ff9f58';
  draw.fillRect(76, 541, 410, 83);
  draw.fillStyle = '#172a43';
  draw.font = '800 38px "Malgun Gothic", sans-serif';
  draw.fillText('전시 열기', 106, 595, 350);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  panel.name = '1f-history-wall';
  return panel;
}

export function addHistoryWall(group, wallFaceZ) {
  const frameDepth = .14;
  box(x, centreY, wallFaceZ + frameDepth / 2, width + .24, height + .24, frameDepth, '#575049', group);
  const panel = makePanel();
  panel.position.set(x, centreY, wallFaceZ + frameDepth + .011);
  group.add(panel);

  const canvas = document.querySelector('#view');
  const dialog = element('dialog', '', { className: 'history-wall-dialog', ariaLabel: title });
  const content = element('div', '');
  const close = () => dialog.close();
  const opener = button(title + ' 전시 열기', () => {
    document.body.append(dialog);
    choose();
    dialog.showModal();
  }, { className: 'history-wall-shortcut' });
  function choose() {
    const choices = element('div', '', { className: 'floor-experience experience-actions' });
    for (const activity of [timeActivity, dreamActivity]) {
      choices.append(button(activity.startLabel, () => {
        content.replaceChildren(activity.render({ returnToSlides: choose, closeBooth: close }));
        content.querySelector('button')?.focus();
      }, { className: 'experience-control' }));
    }
    content.replaceChildren(choices);
    choices.querySelector('button')?.focus();
  }
  dialog.append(element('h2', title), button('닫기', close), content);
  dialog.addEventListener('close', () => {
    content.replaceChildren();
    dialog.remove();
    if (opener.isConnected) opener.focus();
  });
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let camera;
  let listeners;
  let start;

  function hitsWall(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.intersectObject(panel, false).length) return false;
    const nearest = raycaster.intersectObjects(group.children, true).find(hit => hit.object.visible);
    return nearest?.object === panel;
  }

  function stop() {
    listeners?.abort();
    listeners = null;
    start = null;
    canvas.classList.remove('history-wall-hover');
    if (dialog.open) close();
    opener.remove();
  }

  return {
    view(currentCamera, position, active) {
      if (!active) {
        if (listeners) stop();
        return;
      }
      camera = currentCamera;
      if (listeners) return;
      listeners = new AbortController();
      const options = { capture: true, signal: listeners.signal };
      document.querySelector('#hud nav').append(opener);
      canvas.addEventListener('pointermove', event => {
        if (start && event.pointerId === start.id
          && Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 6) start = null;
        canvas.classList.toggle('history-wall-hover', !event.buttons && hitsWall(event));
      }, options);
      canvas.addEventListener('pointerdown', event => {
        if (event.isPrimary && event.button === 0 && hitsWall(event)) {
          start = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }
      }, options);
      canvas.addEventListener('pointerup', event => {
        if (event.pointerId !== start?.id) return;
        const tap = Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6;
        start = null;
        if (tap && hitsWall(event)) {
          event.stopImmediatePropagation();
          opener.click();
        }
      }, options);
      canvas.addEventListener('lostpointercapture', () => { start = null; }, options);
      canvas.addEventListener('pointerleave', () => canvas.classList.remove('history-wall-hover'), options);
    },
    leave: stop,
  };
}
