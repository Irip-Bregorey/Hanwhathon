import * as THREE from 'three';
import { box } from '../room.js';
import content from '../../../public/floors/2f/wall-content.json' with { type: 'json' };

const palette = { navy: '#172a43', gold: '#d99a51', orange: '#ff6a13', blue: '#92c9ff' };

function panelTexture(panel) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 640;
  const draw = canvas.getContext('2d');
  draw.fillStyle = '#1b304b';
  draw.fillRect(0, 0, 1280, 640);
  draw.fillStyle = '#223e5c';
  for (let x = 900; x < 1280; x += 52) draw.fillRect(x, 0, 1, 640);
  draw.fillStyle = palette.orange;
  draw.fillRect(44, 38, 7, 88);
  draw.font = 'bold 25px system-ui';
  draw.fillStyle = '#ffbd84';
  draw.fillText(panel.eyebrow, 76, 65);
  draw.font = 'bold 58px "Malgun Gothic", sans-serif';
  draw.fillStyle = '#fff9f4';
  draw.fillText(panel.title, 76, 134, 1120);
  draw.font = '31px "Malgun Gothic", sans-serif';
  draw.fillStyle = '#c6d8eb';
  draw.fillText(panel.subtitle, 76, 184);

  if (panel.id === 'connections') {
    // A relationship diagram, not a prescribed operational or production flow.
    draw.fillStyle = '#d99a51';
    draw.fillRect(323, 287, 632, 5);
    draw.fillRect(323, 456, 632, 5);
    draw.fillRect(321, 288, 5, 170);
    draw.fillRect(953, 288, 5, 170);
    panel.items.forEach(([title, description], index) => {
      const x = index % 2 === 0 ? 74 : 676;
      const y = index < 2 ? 233 : 402;
      draw.fillStyle = '#294765';
      draw.fillRect(x, y, 526, 122);
      draw.fillStyle = index % 2 === 0 ? palette.orange : palette.blue;
      draw.fillRect(x, y, 5, 122);
      draw.fillStyle = '#fff9f4';
      draw.font = 'bold 40px "Malgun Gothic", sans-serif';
      draw.fillText(title, x + 24, y + 49, 475);
      draw.fillStyle = '#d2deed';
      draw.font = '27px "Malgun Gothic", sans-serif';
      draw.fillText(description, x + 24, y + 94, 475);
    });
  } else {
    const rowHeight = panel.items.length === 5 ? 61 : 76;
    panel.items.forEach(([title, description], index) => {
      const y = 226 + index * rowHeight;
      draw.fillStyle = '#29435f';
      draw.fillRect(74, y, 1128, rowHeight - 9);
      draw.fillStyle = panel.id === 'aerospace' ? palette.orange : palette.blue;
      draw.fillRect(74, y, 5, rowHeight - 9);
      draw.font = 'bold 35px "Malgun Gothic", sans-serif';
      draw.fillStyle = '#ffce9d';
      draw.fillText(title, 100, y + 39, 210);
      draw.font = '31px "Malgun Gothic", sans-serif';
      draw.fillStyle = '#eef4fc';
      draw.fillText(description, 330, y + 39, 835);
    });
  }
  draw.font = '27px "Malgun Gothic", sans-serif';
  draw.fillStyle = '#ffce9d';
  draw.fillText(panel.footer, 76, 580, 1128);
  draw.font = '22px "Malgun Gothic", sans-serif';
  draw.fillStyle = '#bacbdf';
  draw.fillText('공식 공개 사업 자료 기준 · ' + content.checked, 76, 618);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createDefenseWall(group, block) {
  block(-1, 2.3, -13.7, 28, 4.6, .22, palette.navy);
  box(-1, 4.55, -13.54, 28, .06, .12, palette.gold, group);
  box(-1, .09, -13.54, 28, .04, .12, palette.gold, group);
  for (const x of [-14.85, -5.65, 3.65, 12.85]) box(x, 2.3, -13.54, .05, 4.4, .08, palette.gold, group);
  content.panels.forEach((panel, index) => {
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(8.75, 4.375),
      new THREE.MeshBasicMaterial({ map: panelTexture(panel) }));
    screen.name = '2f-defense-wall-' + panel.id;
    screen.position.set(-10.3 + index * 9.3, 2.3, -13.55);
    group.add(screen);
  });
}
