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
      { label: '오렌지 리본', background: '#fae5d1', accent: '#da4c12' },
      { label: '블루 아트리움', background: '#d7e6f6', accent: '#195492' },
      { label: '그린 플레이그라운드', background: '#dbebe1', accent: '#246b57' },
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

function portrait(draw, avatar, palette, photo) {
  rounded(draw, 45, 142, 260, 305, 28, '#ffffffab');
  if (photo) {
    draw.save();
    draw.beginPath();
    draw.roundRect(56, 153, 238, 283, 21);
    draw.clip();
    draw.drawImage(photo, 56, 153, 238, 283);
    draw.restore();
    return;
  }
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
    rounded(draw, 96, 227, 158, 12, 6, palette.accent);
  } else {
    rounded(draw, 171, 173, 8, 22, 4, avatar.body);
    rounded(draw, 164, 165, 22, 17, 7, palette.accent);
  }
  for (const x of [150, 192]) rounded(draw, x, 250, 11, 18, 5, '#182b43');
  rounded(draw, 166, 285, 18, 6, 3, '#182b43');
  rounded(draw, 165, 343, 20, 44, 8, '#ffffffa2');
}

export function drawBadge(canvas, { avatar, background: palette, value, company, role, photo, logo }) {
  const draw = canvas.getContext('2d');
  draw.fillStyle = palette.background;
  draw.fillRect(0, 0, canvas.width, canvas.height);
  rounded(draw, 0, 0, 900, 116, 0, '#fffaf3');
  rounded(draw, 0, 112, 900, 6, 0, palette.accent);
  draw.strokeStyle = palette.accent + '40';
  draw.lineWidth = 12;
  for (const [x, y, r] of [[851, 171, 99], [834, 162, 71], [818, 157, 45]]) {
    draw.beginPath();
    draw.arc(x, y, r, 0, 2 * Math.PI);
    draw.stroke();
  }
  portrait(draw, avatar, palette, photo);
  draw.fillStyle = '#172a43';
  draw.font = '800 31px Arial, sans-serif';
  if (logo?.complete && logo.naturalWidth) {
    const scale = Math.min(245 / logo.naturalWidth, 68 / logo.naturalHeight);
    const height = logo.naturalHeight * scale;
    draw.drawImage(logo, 45, (112 - height) / 2, logo.naturalWidth * scale, height);
    draw.textAlign = 'right';
    draw.fillText('HANWHA UNIVERSE', 855, 67);
    draw.textAlign = 'left';
  } else {
    draw.fillText('HANWHA UNIVERSE', 45, 67);
  }
  draw.font = '800 43px "Malgun Gothic", sans-serif';
  draw.fillText('나만의 한화인', 350, 203);
  for (const [label, choice, y] of [['희망 회사', company, 242], ['희망 직무', role, 326]]) {
    draw.fillStyle = palette.accent;
    draw.font = '700 21px "Malgun Gothic", sans-serif';
    draw.fillText(label, 350, y);
    draw.fillStyle = '#172a43';
    draw.font = '800 34px "Malgun Gothic", sans-serif';
    draw.fillText(choice?.label ?? '선택 전', 350, y + 42, 500);
  }
  draw.fillStyle = palette.accent;
  draw.font = '800 27px "Malgun Gothic", sans-serif';
  draw.fillText('선택한 가치  ' + value.label, 350, 428);
  rounded(draw, 45, 480, 810, 43, 12, '#172a43');
  draw.fillStyle = '#fff3e9';
  draw.font = '700 20px "Malgun Gothic", sans-serif';
  draw.fillText('가상 전시 기념용  ·  출입 및 신분 확인 불가', 63, 508);
}
