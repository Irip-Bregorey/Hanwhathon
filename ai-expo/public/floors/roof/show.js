const stage = document.querySelector('canvas');
const context = stage.getContext('2d');
const controls = document.querySelector('#controls');
const progress = document.querySelector('#progress');
const back = document.querySelector('#back');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const launch = location.hash === '#launch';
const embedded = new URLSearchParams(location.search).get('embed') === '1' && window.parent !== window;
const title = launch ? '가상 관측 임무' : '밤하늘 연출하기';
document.querySelector('h1').textContent = title;
document.title = title;
document.querySelector('#instructions').textContent = launch
  ? '세 카드의 순서를 고르세요. 발사쇼가 끝나면 위성 소식을 확인해 임무를 마칩니다.'
  : '오프닝 모양과 피날레 색을 고른 뒤 두 장면을 이어서 공연하세요.';
back.hidden = embedded;
back.onclick = () => {
  window.close();
  progress.textContent = '이 탭을 닫으면 소개자료의 마지막 장으로 돌아갑니다.';
};

const palette = { 복숭아빛: '#ffb37e', 라일락: '#d3bcff' };
const opening = ['별꽃', '원형 물결'];
const mission = ['임무 소개', '가상 발사쇼', '위성 소식 확인'];
const sky = context.createLinearGradient(0, 0, 0, stage.height);
sky.addColorStop(0, '#17132f');
sky.addColorStop(1, '#76475d');

function drawCity() {
  context.fillStyle = sky;
  context.fillRect(0, 0, stage.width, stage.height);
  context.fillStyle = '#f9a88d';
  context.beginPath();
  context.arc(570, 173, 49, 0, Math.PI * 2);
  context.fill();
  for (let column = 0; column < 24; column++) {
    const x = column * 31;
    const height = 18 + (column * 19 % 62);
    context.fillStyle = column % 2 ? '#241d3a' : '#32243f';
    context.fillRect(x, stage.height - height, 27, height);
    context.fillStyle = '#d08b80';
    for (let y = stage.height - height + 8; y < 282; y += 11) {
      context.fillRect(x + 7, y, 3, 3);
      context.fillRect(x + 16, y, 3, 3);
    }
  }
}

function paintBloom(x, y, age, color, shape) {
  if (age < 0 || age > 1) return;
  context.strokeStyle = color;
  context.globalAlpha = 1 - age * .74;
  const spokes = shape === opening[0] ? 15 : 28;
  for (let index = 0; index < spokes; index++) {
    const angle = index * Math.PI * 2 / spokes;
    const distance = (shape === opening[0] && index % 3 ? 60 : 94) * (.22 + age * .78);
    context.beginPath();
    context.moveTo(x + Math.cos(angle) * distance * .62, y + Math.sin(angle) * distance * .62);
    context.lineTo(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
    context.stroke();
  }
  context.globalAlpha = 1;
}

function drawLaunch(t) {
  const y = 226 - 176 * t;
  context.fillStyle = '#ffab7d';
  if (t > 0 && t < 1) context.fillRect(346, y + 27, 8, 19);
  context.fillStyle = '#f8e8f4';
  context.beginPath();
  context.moveTo(350, y - 20);
  context.lineTo(365, y + 26);
  context.lineTo(335, y + 26);
  context.closePath();
  context.fill();
  if (t === 1) {
    context.fillStyle = '#d6c7ff';
    context.fillRect(490, 54, 38, 15);
    context.fillStyle = '#f8e8f4';
    context.fillRect(503, 47, 12, 28);
  }
}

function action(label, callback, { disabled = false, pressed } = {}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.disabled = disabled;
  if (pressed !== undefined) button.setAttribute('aria-pressed', pressed);
  button.onclick = callback;
  controls.append(button);
  return button;
}

function update(message) {
  controls.replaceChildren();
  progress.textContent = message;
}

function animate(draw, finish) {
  update(launch ? '가상 발사쇼 진행 중' : '불꽃 공연 재생 중');
  if (reducedMotion.matches) {
    draw(1);
    finish();
    return;
  }
  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - start) / 3400);
    draw(t);
    if (t < 1) requestAnimationFrame(frame);
    else finish();
  }
  requestAnimationFrame(frame);
}

function result(message) {
  update(message);
  action('다시 하기', reset).focus();
}

function compose(shape, color, change) {
  update(`오프닝: ${shape ?? '미선택'} · 피날레: ${color ?? '미선택'}`);
  drawCity();
  if (shape) paintBloom(238, 105, .57, '#ffe1a5', shape);
  if (color) paintBloom(475, 111, .67, palette[color], opening[1]);
  for (const option of opening) {
    const choice = action(option, () => compose(option, color, option), { pressed: shape === option });
    if (option === change) choice.focus();
  }
  for (const option of Object.keys(palette)) {
    const choice = action(option, () => compose(shape, option, option), { pressed: color === option });
    if (option === change) choice.focus();
  }
  action('공연 재생', () => {
    animate(t => {
      drawCity();
      paintBloom(238, 105, t === 1 ? .57 : t * 1.32, '#ffe1a5', shape);
      paintBloom(475, 111, t === 1 ? .67 : (t - .31) * 1.43, palette[color], opening[1]);
    }, () => result(`공연 완료. ${shape}로 시작해 ${color} 피날레로 마쳤어요. 같은 빛도 등장 순서와 대비에 따라 다른 장면이 됩니다.`));
  }, { disabled: !shape || !color });
}

function plan(confirmed, message) {
  update(message ?? `${confirmed} / 3 장면 배치 · 다음 장면을 고르세요.`);
  for (const [index, step] of mission.entries()) {
    action(step, () => {
      if (index !== confirmed) {
        progress.textContent = '아직 차례가 아니에요. 임무를 소개한 뒤 공연을 보고, 마지막에 위성 소식을 확인합니다.';
        return;
      }
      if (confirmed < 2) {
        plan(confirmed + 1);
        return;
      }
      update('세 장면의 순서를 완성했습니다.');
      action('가상 발사쇼 재생', () => animate(t => {
        drawCity();
        drawLaunch(t);
      }, () => {
        update('발사쇼가 끝났습니다. 이제 위성 소식을 확인하세요.');
        action('가상 위성 소식 열기', () => result(
          '임무 완료. 가상 위성의 첫 신호를 확인했어요. 실제 공개 기록에서도 발사 결과와 위성 교신 결과를 따로 확인할 수 있습니다.',
        )).focus();
      })).focus();
    }, { disabled: index < confirmed, pressed: index < confirmed });
  }
  if (confirmed) controls.querySelector('button:not(:disabled)')?.focus();
}

function reset() {
  drawCity();
  if (launch) drawLaunch(0);
  update('준비가 되면 체험을 시작하세요.');
  action('시작하기', () => {
    if (launch) plan(0);
    else compose();
    controls.querySelector('button:not(:disabled)')?.focus();
  }).focus();
}

reset();
