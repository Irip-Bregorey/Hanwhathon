import * as THREE from 'three';
import { box } from '../room.js';

const wall = '#18332f';
const ivory = '#f4f2e6';
const orange = '#f8a36b';

function stroke(draw, points, color, width = 3, close = false) {
  draw.beginPath();
  points.forEach(([x, y], index) => index ? draw.lineTo(x, y) : draw.moveTo(x, y));
  if (close) draw.closePath();
  draw.strokeStyle = color;
  draw.lineWidth = width;
  draw.stroke();
}

function energy(draw, color) {
  for (let index = 0; index < 3; index++) {
    const x = 32 + index * 142;
    draw.strokeStyle = color;
    draw.lineWidth = 3;
    draw.strokeRect(x, 36, 85, 66);
    if (index < 2) {
      stroke(draw, [[x + 85, 70], [x + 142, 70]], color);
      stroke(draw, [[x + 124, 62], [x + 135, 70], [x + 124, 78]], color);
    }
  }
  for (const y of [55, 70, 85]) stroke(draw, [[45, y], [104, y]], color, 1.8);
  for (const x of [57, 76, 95]) stroke(draw, [[x, 48], [x, 93]], color, 1.8);
  draw.fillStyle = color;
  draw.fillRect(260, 58, 5, 22);
  draw.strokeRect(189, 51, 70, 36);
  draw.fillRect(195, 57, 36, 24);
  for (let index = 0; index < 4; index++) {
    const h = [18, 30, 24, 42][index];
    draw.fillRect(331 + 17 * index, 89 - h, 8, h);
  }
}

function marine(draw, color) {
  stroke(draw, [[30, 78], [93, 113], [326, 113], [396, 78]], color, 4, true);
  for (let index = 0; index < 4; index++) {
    draw.strokeStyle = color;
    draw.lineWidth = 2;
    draw.strokeRect(115 + index * 48, 54, 39, 23);
  }
  stroke(draw, [[61, 77], [61, 42], [106, 42], [106, 77]], color);
  stroke(draw, [[78, 42], [78, 25], [100, 25]], color);
  stroke(draw, [[22, 123], [405, 123]], color, 2);
  stroke(draw, [[48, 131], [363, 131]], color, 1);
}

function materials(draw, color) {
  for (let layer = 0; layer < 4; layer++) {
    const y = 31 + layer * 20;
    stroke(draw, [[65, y + 22], [175, y], [365, y + 13], [256, y + 36]], color, 3, true);
  }
  stroke(draw, [[53, 46], [32, 46], [32, 113], [51, 113]], color, 2);
  stroke(draw, [[365, 93], [397, 93], [397, 53], [377, 53]], color, 2);
}

export function addIndustryWall(group, block) {
  const x = -3.1;
  const z = -13.65;
  block(x, 3.65, z, 24.3, 7.3, .24, wall);
  box(x, .23, z + .14, 24.3, .057, .08, orange, group);
  box(x, 7.17, z + .14, 24.3, .065, .08, orange, group);

  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 450;
  const draw = canvas.getContext('2d');
  draw.fillStyle = wall;
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.fillStyle = orange;
  draw.font = '700 22px system-ui, sans-serif';
  draw.fillText('HANWHA UNIVERSE  /  3F', 54, 36);
  draw.fillStyle = ivory;
  draw.font = 'bold 48px "Malgun Gothic", sans-serif';
  draw.fillText('에너지·해양·소재 존', 52, 91);
  draw.fillStyle = '#a8c1b7';
  draw.font = '700 19px "Malgun Gothic", sans-serif';
  draw.textAlign = 'right';
  draw.fillText('전시 개념도', 1865, 84);
  draw.textAlign = 'left';

  const panels = [
    ['에너지', '태양광 발전  →  전력 저장  →  공급', '#8fccc1', energy],
    ['해양', '선체  ·  화물 구획  ·  추진부', '#92becb', marine],
    ['소재', '원료  →  가공  →  경량 복합소재', '#e2c3a0', materials],
  ];
  panels.forEach(([name, subtitle, color, diagram], index) => {
    const left = 52 + index * 609;
    draw.fillStyle = '#23403a';
    draw.fillRect(left, 119, 594, 288);
    draw.fillStyle = color;
    draw.fillRect(left, 119, 594, 4);
    draw.font = 'bold 30px "Malgun Gothic", sans-serif';
    draw.fillText(name, left + 25, 166);
    draw.save();
    draw.translate(left + 79, 184);
    diagram(draw, color);
    draw.restore();
    stroke(draw, [[left + 25, 345], [left + 569, 345]], '#526e61', 1);
    draw.fillStyle = ivory;
    draw.font = '22px "Malgun Gothic", sans-serif';
    draw.fillText(subtitle, left + 25, 384);
  });

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(23.8, 5.58), new THREE.MeshBasicMaterial({ map }));
  screen.position.set(x, 4.35, z + .132);
  group.add(screen);
}
