import * as THREE from 'three';
import { box } from '../room.js';

const x = -8;
const z = 2.4;
const width = 5.7;
const height = 3.18;
const centreY = 1.92;
const title = '한화의 역사와 미래';

function exhibitUrl() {
  const configured = import.meta.env?.VITE_1F_HISTORY_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured, location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    return `http://${location.hostname}:3001/`;
  }
  return null;
}

function makePanel(openable) {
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

  draw.fillStyle = openable ? '#ff9f58' : '#dcd9d3';
  draw.fillRect(76, 541, 410, 83);
  draw.fillStyle = '#172a43';
  draw.font = '800 38px "Malgun Gothic", sans-serif';
  draw.fillText(openable ? '전시 열기 ↗' : '전시 연결 준비 중', 106, 595, 350);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  panel.name = '1f-history-wall';
  panel.position.set(x, centreY, z + .171);
  return panel;
}

export function addHistoryWall(group, block) {
  const url = exhibitUrl();
  block(x, 1.85, z, width + .3, 3.7, .32, '#575049');
  box(x, .1, z, width + .16, .2, .5, '#c6996d', group);
  const panel = makePanel(Boolean(url));
  group.add(panel);
  if (!url) return;

  const canvas = document.querySelector('#view');
  const link = document.createElement('a');
  link.className = 'history-wall-shortcut';
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = `${title} 전시 열기 (새 탭)`;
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
    const nearest = raycaster.intersectObjects(group.children, false).find(hit => hit.object.visible);
    return nearest?.object === panel;
  }

  function stop() {
    listeners?.abort();
    listeners = null;
    start = null;
    canvas.classList.remove('history-wall-hover');
    link.remove();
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
      document.querySelector('#hud nav').append(link);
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
          link.click();
        }
      }, options);
      canvas.addEventListener('lostpointercapture', () => { start = null; }, options);
      canvas.addEventListener('pointerleave', () => canvas.classList.remove('history-wall-hover'), options);
    },
    leave: stop,
  };
}
