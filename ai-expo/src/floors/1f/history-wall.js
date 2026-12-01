import * as THREE from 'three';
import { box, sign } from '../room.js';
import { button, element } from '../../exhibit.js';
import { timeActivity, dreamActivity } from './experiences/index.js';

const x = -12.25;
const width = 5.45;
const height = 3.18;
const centreY = 2.8;
const title = '한화의 역사와 미래';

const exhibits = [
  { activity: timeActivity, scene: 'time', icon: '◷', title: 'TIME TRAVEL', label: '과거 탐험', description: '역사의 중요한 순간에서 당신의 선택을 남겨보세요.',
    action: '타임라인 탐험', glow: '#9b3a21', accent: '#ffad72', rotation: -.27 },
  { activity: dreamActivity, scene: 'dream', icon: '✧', title: 'DREAM WALL', label: '미래 참여', description: '한화와 함께 만들고 싶은 미래를 별로 띄워보세요.',
    action: '나만의 별 띄우기', glow: '#44367b', accent: '#c2b4ff', rotation: -.55 },
];

function drawScene(draw, x, y, w, h, exhibit) {
  const cx = x + w * .59;
  const cy = y + h * .47;
  const glow = draw.createRadialGradient(cx, cy, 0, cx, cy, w * .57);
  glow.addColorStop(0, exhibit.glow);
  glow.addColorStop(1, '#101423');
  draw.fillStyle = glow;
  draw.fillRect(x, y, w, h);

  for (let i = 0; i < 46; i++) {
    draw.globalAlpha = .2 + (i % 7) * .1;
    draw.fillStyle = '#fff7ea';
    draw.beginPath();
    draw.arc(x + (i * 163 + 19) % 937 / 937 * w,
      y + (i * 359 + 21) % 881 / 881 * h, i % 13 === 0 ? 2 : .8, 0, Math.PI * 2);
    draw.fill();
  }
  draw.globalAlpha = .68;
  draw.strokeStyle = exhibit.accent;
  draw.lineWidth = 2;
  draw.shadowColor = exhibit.accent;
  draw.shadowBlur = 13;
  for (const [scale, offset] of [[1, 0], [.82, .43], [.69, -.38]]) {
    draw.beginPath();
    draw.ellipse(cx, cy, w * .34 * scale, h * .18 * scale, exhibit.rotation + offset, 0, Math.PI * 2);
    draw.stroke();
  }
  draw.globalAlpha = 1;
  draw.fillStyle = '#fff5dd';
  draw.beginPath();
  draw.arc(cx, cy, 5, 0, Math.PI * 2);
  draw.fill();
  draw.shadowBlur = 0;
}

// Port the original kiosk card artwork to the in-lobby exhibit picker.
function exhibitArt(scene) {
  const art = element('span', '', { className: 'art art-' + scene });
  art.setAttribute('aria-hidden', 'true');
  const orbits = element('span', '', { className: 'orbits' });
  for (let i = 0; i < 4; i++) orbits.append(element('i', ''));
  orbits.append(element('b', ''));
  const details = element('span', '', { className: scene === 'time' ? 'light-track' : 'art-glints' });
  for (let i = 0; i < (scene === 'time' ? 5 : 3); i++) details.append(element('i', ''));
  if (scene === 'time') details.append(element('b', ''));
  const dust = element('span', '', { className: 'dust' });
  for (let i = 0; i < 46; i++) {
    const star = element('i', '');
    star.style.left = ((i * 163 + 19) % 937) / 9.37 + '%';
    star.style.top = ((i * 359 + 21) % 881) / 8.81 + '%';
    star.style.width = (i % 13 === 0 ? 3 : i % 4 === 0 ? 2 : 1) + 'px';
    star.style.opacity = .2 + (i % 7) * .1;
    dust.append(star);
  }
  art.append(element('span', '', { className: 'art-grid' }), orbits, details, dust);
  return art;
}

function makePanel() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 744;
  const draw = canvas.getContext('2d');
  draw.fillStyle = '#101522';
  draw.fillRect(0, 0, 1280, 744);
  draw.strokeStyle = '#515972';
  draw.lineWidth = 2;
  draw.strokeRect(22, 22, 1236, 700);
  draw.fillStyle = '#ffad72';
  draw.font = '700 26px "Malgun Gothic", sans-serif';
  draw.fillText('HANWHA UNIVERSE', 66, 88);
  draw.fillStyle = '#fff6ec';
  draw.font = '800 79px "Malgun Gothic", sans-serif';
  draw.fillText(title, 63, 180);
  draw.fillStyle = '#c6cde0';
  draw.font = '400 30px "Malgun Gothic", sans-serif';
  draw.fillText('과거를 만나고, 미래를 만들다', 68, 234);

  exhibits.forEach((exhibit, index) => {
    const x = 66 + index * 585;
    drawScene(draw, x, 276, 565, 339, exhibit);
    draw.fillStyle = '#101423';
    draw.fillRect(x, 524, 565, 91);
    draw.fillStyle = exhibit.accent;
    draw.font = '700 24px "Malgun Gothic", sans-serif';
    draw.fillText(exhibit.label, x + 24, 558);
    draw.fillStyle = '#fff6ec';
    draw.font = '800 42px Arial, sans-serif';
    draw.fillText(exhibit.title, x + 23, 601);
  });
  draw.fillStyle = '#ffad72';
  draw.font = '700 27px "Malgun Gothic", sans-serif';
  draw.fillText('전시 열기  →', 66, 677);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  panel.name = '1f-history-wall';
  return panel;
}

function addFactoryMiniature(group, block, wallFaceZ) {
  const model = new THREE.Group();
  model.name = '1f-incheon-factory-miniature';
  model.position.set(x - 2.1, 0, wallFaceZ + 3.55);
  group.add(model);
  block(model.position.x, .31, model.position.z, 4.1, .62, 2.48, '#433a36');

  const timber = '#685249';
  const siding = ['#b4a18d', '#bba893', '#ab9784'];
  const roof = '#454345';
  box(0, .651, 0, 4.15, .08, 2.53, '#72574b', model);
  box(0, .716, -.12, 3.67, .08, 2.12, '#8a8173', model);
  // Leave the front and its roof slope open so visitors can see the empty room.
  for (let row = 0; row < 7; row++) {
    const y = .82 + row * .128;
    const tint = siding[row % siding.length];
    box(0, y, -1.04, 3.57, .118, .11, tint, model);
    for (const side of [-1, 1]) {
      box(side * 1.73, y, -.1, .11, .118, 1.88, tint, model);
    }
  }
  for (const side of [-1, 1]) {
    box(side * 1.74, 1.2, .84, .13, .91, .14, timber, model);
    const window = box(side * 1.79, 1.27, -.36, .05, .52, .69, timber, model);
    const glassX = window.position.x + side * .033;
    for (const offset of [-.15, .15]) {
      box(glassX, 1.27, -.36 + offset, .018, .41, .245, '#718181', model);
    }
  }
  box(0, 1.85, -.56, 3.86, .08, 1.23, roof, model).rotation.x = -.31;
  for (const beamX of [-1.52, 0, 1.52]) {
    box(beamX, 1.66, -.07, .075, .08, 2.06, timber, model);
    box(beamX, 1.84, .42, .07, .075, 1.02, timber, model).rotation.x = .31;
  }
  sign(model, '인천화약공장 공실', 0, .409, 1.25, 3.38, .28, '#cb804d', '#392f2d', '#fff1db');
  sign(model, '1955년 인수·복구 · 전시용 모형', 0, .179, 1.25, 3.38, .17, '#cb804d', '#392f2d', '#eee1cd');
  return model;
}

export function addHistoryWall(group, block, wallFaceZ) {
  const frameDepth = .14;
  box(x, centreY, wallFaceZ + frameDepth / 2, width + .24, height + .24, frameDepth, '#575049', group);
  const panel = makePanel();
  panel.position.set(x, centreY, wallFaceZ + frameDepth + .011);
  group.add(panel);
  const miniature = addFactoryMiniature(group, block, wallFaceZ);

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
    const choices = element('div', '', { className: 'exhibits' });
    for (const exhibit of exhibits) {
      const card = button('', () => {
        content.replaceChildren(exhibit.activity.render({ returnToSlides: choose, closeBooth: close }));
        content.querySelector('button')?.focus();
      }, { className: 'exhibit ' + exhibit.scene });
      const top = element('span', exhibit.label, { className: 'exhibit-top' });
      const icon = element('span', exhibit.icon);
      icon.setAttribute('aria-hidden', 'true');
      top.append(icon);

      const info = element('span', '', { className: 'exhibit-info' });
      const name = element('strong', '', { className: 'exhibit-title' });
      name.append(element('span', 'HANWHA'), document.createTextNode(exhibit.title));
      info.append(name, element('span', exhibit.description, { className: 'exhibit-description' }),
        element('span', exhibit.action + ' →', { className: 'enter' }));
      card.append(exhibitArt(exhibit.scene), top, info);
      choices.append(card);
    }
    content.replaceChildren(choices);
    choices.querySelector('button')?.focus();
  }
  const heading = element('header', '', { className: 'history-wall-heading' });
  heading.append(element('h2', title), button('닫기', close));
  dialog.append(heading, element('p', '과거를 만나고, 미래를 만들다', { className: 'history-wall-subtitle' }), content);
  dialog.addEventListener('close', () => {
    content.replaceChildren();
    dialog.remove();
    if (opener.isConnected && !opener.hidden) opener.focus();
  });
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let camera;
  let listeners;
  let start;

  function hitsExhibit(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.intersectObjects([panel, miniature], true).length) return false;
    const nearest = raycaster.intersectObjects(group.children, true).find(hit => hit.object.visible);
    return nearest?.object === panel || nearest?.object.parent === miniature;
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
      const nearPanel = Math.abs(position.x - x) <= width / 2 + 1 && Math.abs(position.z - wallFaceZ) <= 4;
      const nearModel = Math.abs(position.x - miniature.position.x) <= 3 && Math.abs(position.z - miniature.position.z) <= 2.8;
      opener.hidden = !nearPanel && !nearModel;
      if (listeners) return;
      listeners = new AbortController();
      const options = { capture: true, signal: listeners.signal };
      document.querySelector('#nearby-actions').append(opener);
      canvas.addEventListener('pointermove', event => {
        if (start && event.pointerId === start.id
          && Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 6) start = null;
        canvas.classList.toggle('history-wall-hover', !event.buttons && hitsExhibit(event));
      }, options);
      canvas.addEventListener('pointerdown', event => {
        if (event.isPrimary && event.button === 0 && hitsExhibit(event)) {
          start = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }
      }, options);
      canvas.addEventListener('pointerup', event => {
        if (event.pointerId !== start?.id) return;
        const tap = Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6;
        start = null;
        if (tap && hitsExhibit(event)) {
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
