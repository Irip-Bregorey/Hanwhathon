import { portraitCrop } from './badge-crop.js';

export const badgeSize = Object.freeze({ width: 1080, height: 1712, pixelsPerMetre: 20000 });
export const badgePortraitFrame = Object.freeze({ x: 102, y: 126, width: 336, height: 420 });
const font = '"Badge Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif';
const ink = '#21262c';
const muted = '#4d555e';
const orange = '#f37321';

export const badgeChoices = [
  {
    key: 'avatar', title: '아바타',
    options: [
      { label: '불꽃이', body: '#f16c28', face: '#ffdeb5', shape: 'flame' },
      { label: '탐험가', body: '#689be0', face: '#e5b287', shape: 'helmet' },
      { label: '로봇 친구', body: '#508b7c', face: '#e2fbf0', shape: 'robot' },
    ],
  },
  {
    key: 'background', title: '배경',
    options: [
      { label: '스톤', surface: '#eceae6', portrait: '#eceae7' },
      { label: '웜 그레이', surface: '#e6e2db', portrait: '#eeeae3' },
      { label: '쿨 그레이', surface: '#e2e6ea', portrait: '#e8ecf0' },
    ],
  },
  {
    key: 'value', title: '한화의 핵심가치',
    options: [
      { label: '도전', description: '도전은 기존 방식에서 한 걸음 나아가 새로운 해결책을 시도하는 가치입니다.' },
      { label: '헌신', description: '헌신은 동료와 고객의 약속을 소중히 여기며 공동의 목표를 위해 힘쓰는 가치입니다.' },
      { label: '정도', description: '정도는 원칙에 따라 공정하게 판단하고 행동하는 가치입니다.' },
    ],
  },
  {
    key: 'company', title: '희망 회사',
    options: [
      '한화에어로스페이스', '한화시스템', '한화솔루션', '한화오션', '한화생명',
      '한화손해보험', '한화투자증권', '한화로보틱스', '한화비전',
    ].map(label => ({ label })),
  },
  {
    key: 'role', title: '희망 직무',
    options: [
      '연구개발', '소프트웨어·데이터', '생산·공정', '품질·안전',
      '영업·마케팅', '사업기획', '재무·금융', '경영지원', '고객서비스',
    ].map(label => ({ label })),
  },
];

function rounded(draw, x, y, w, h, radius, color) {
  draw.fillStyle = color;
  draw.beginPath();
  draw.roundRect(x, y, w, h, radius);
  draw.fill();
}

function drawAvatar(draw, avatar) {
  rounded(draw, 92, 297, 166, 117, [52, 52, 20, 20], avatar.body);
  rounded(draw, 111, 191, 128, 128, avatar.shape === 'robot' ? 28 : 55, avatar.face);
  if (avatar.shape === 'flame') {
    draw.fillStyle = avatar.body;
    draw.beginPath();
    draw.moveTo(111, 239);
    draw.quadraticCurveTo(125, 185, 173, 157);
    draw.lineTo(175, 191);
    draw.quadraticCurveTo(201, 180, 220, 171);
    draw.quadraticCurveTo(239, 193, 239, 235);
    draw.closePath();
    draw.fill();
  } else if (avatar.shape === 'helmet') {
    rounded(draw, 103, 190, 144, 47, [27, 27, 8, 8], avatar.body);
    rounded(draw, 96, 227, 158, 12, 6, ink);
  } else {
    rounded(draw, 171, 173, 8, 22, 4, avatar.body);
    rounded(draw, 164, 165, 22, 17, 7, ink);
  }
  for (const x of [150, 192]) rounded(draw, x, 250, 11, 18, 5, '#182b43');
  rounded(draw, 166, 285, 18, 6, 3, '#182b43');
  rounded(draw, 165, 343, 20, 44, 8, '#ffffffa2');
}

function drawPortrait(draw, { avatar, background, photo, crop }) {
  const frame = badgePortraitFrame;
  draw.save();
  draw.beginPath();
  draw.roundRect(frame.x, frame.y, frame.width, frame.height, 6);
  draw.clip();
  if (photo) {
    const source = portraitCrop(photo.width, photo.height, crop);
    draw.drawImage(photo, source.x, source.y, source.width, source.height,
      frame.x, frame.y, frame.width, frame.height);
  } else {
    draw.fillStyle = background.portrait;
    draw.fillRect(frame.x, frame.y, frame.width, frame.height);
    draw.translate(270, 350);
    draw.scale(1.32, 1.32);
    draw.translate(-175, -300);
    drawAvatar(draw, avatar);
  }
  draw.restore();
}

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;

function wrapText(draw, glyphs, width) {
  const lines = [];
  let line = '';
  for (const glyph of glyphs) {
    if (line && draw.measureText(line + glyph).width > width) {
      lines.push(line.trimEnd());
      line = '';
    }
    if (line || glyph.trim()) line += glyph;
  }
  if (line) lines.push(line);
  return lines;
}

function drawFitted(draw, text, x, y, { width, size, weight, min, wrappedSize = 0 }) {
  const glyphs = segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);
  let lines = [text];
  for (let current = size; current >= min; current--) {
    draw.font = `${weight} ${current}px ${font}`;
    lines = wrapText(draw, glyphs, width);
    if (lines.length <= (current <= wrappedSize ? 2 : 1)) {
      lines.forEach((line, index) => draw.fillText(line, x, y + index * current * 1.1));
      return;
    }
  }
  const visible = lines.slice(0, wrappedSize ? 2 : 1);
  const last = Array.from(visible.at(-1));
  while (last.length && draw.measureText(last.join('') + '…').width > width) last.pop();
  visible[visible.length - 1] = last.join('') + '…';
  visible.forEach((line, index) => draw.fillText(line, x, y + index * min * 1.1));
}

function drawBrand(draw, logo) {
  if (logo?.complete && logo.naturalWidth) {
    const scale = Math.min(255 / logo.naturalWidth, 82 / logo.naturalHeight);
    const width = logo.naturalWidth * scale;
    const height = logo.naturalHeight * scale;
    draw.drawImage(logo, (540 - width) / 2, 55 - height / 2, width, height);
  } else {
    draw.fillStyle = ink;
    draw.textAlign = 'center';
    draw.font = `750 25px ${font}`;
    draw.fillText('HANWHA UNIVERSE', 270, 47);
    draw.textAlign = 'left';
  }
  draw.fillStyle = orange;
  draw.fillRect(80, 98, 44, 3);
  draw.fillStyle = '#e3e5e7';
  draw.fillRect(124, 99, 336, 1);
}

export function drawBadge(canvas, { name, englishName, company, role, value, logo, ...portrait }) {
  const draw = canvas.getContext('2d');
  draw.setTransform(2, 0, 0, 2, 0, 0);
  draw.textBaseline = 'top';
  draw.textAlign = 'left';
  draw.imageSmoothingQuality = 'high';
  draw.fillStyle = '#fff';
  draw.fillRect(0, 0, 540, 856);
  drawBrand(draw, logo);
  drawPortrait(draw, portrait);

  draw.fillStyle = name ? ink : muted;
  drawFitted(draw, name || '이름', 80, 579, { width: 380, size: 57, weight: 700, min: 18, wrappedSize: 31 });
  if (englishName) {
    draw.fillStyle = muted;
    drawFitted(draw, englishName, 80, 649, { width: 380, size: 22, weight: 500, min: 11, wrappedSize: 15 });
  }

  const details = [['희망 회사', company], ['희망 직무', role], ['핵심가치', value]].filter(([, choice]) => choice);
  if (details.length) {
    draw.fillStyle = '#e3e5e7';
    draw.fillRect(80, 695, 380, 1);
    details.forEach(([label, choice], index) => {
      const y = 707 + index * 27;
      draw.fillStyle = muted;
      draw.font = `550 18px ${font}`;
      draw.fillText(label, 80, y + 2);
      draw.fillStyle = ink;
      drawFitted(draw, choice.label, 178, y, { width: 282, size: 22, weight: 550, min: 14 });
    });
  }

  draw.fillStyle = '#252b32';
  draw.fillRect(0, 797, 540, 59);
  draw.fillStyle = '#fff';
  draw.font = `650 21px ${font}`;
  draw.textAlign = 'center';
  draw.fillText('체험용 · NOT VALID FOR ACCESS', 270, 816);
  draw.textAlign = 'left';
}
