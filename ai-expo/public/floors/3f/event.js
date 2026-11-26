import { events } from './event-catalog.js';

const root = document.querySelector('#event');
const id = new URLSearchParams(location.search).get('booth');
const event = Object.hasOwn(events, id) ? events[id] : null;

function node(tag, text, props) {
  return Object.assign(document.createElement(tag), { textContent: text }, props);
}
function button(text, action, props) {
  const control = node('button', text, { type: 'button', ...props });
  control.addEventListener('click', action);
  return control;
}
function returnToBooth() {
  // The introduction intentionally stays open in the original tab.
  window.close();
  if (!window.closed && history.length > 1) history.back();
  else if (!window.closed) location.href = '../../?floor=3f';
}
function controls(...buttons) {
  const row = node('div', '', { className: 'controls' });
  row.append(...buttons);
  return row;
}
function play(activeEvent) {
  const header = node('header', '');
  header.append(node('p', '3F · 예시 전시 · ' + activeEvent.name), node('h1', activeEvent.title));
  document.title = activeEvent.name + ' · ' + activeEvent.title;
  const stage = node('section', '');
  const status = node('p', '', { className: 'result' });
  status.setAttribute('role', 'status');
  const goBack = () => button('부스 복귀', returnToBooth);
  function complete(success, explanation) {
    stage.replaceChildren(node('h2', success ? '체험 완료' : '다시 배치해 보세요'),
      node('p', explanation, { className: 'result' }),
      controls(button('재시도', start, { className: 'primary' }), goBack()));
    stage.querySelector('button').focus();
  }
  function start() {
    status.textContent = '';
    stage.replaceChildren(status);
    if (activeEvent.kind === 'solar') mountSolar(stage, status, complete);
    else if (activeEvent.kind === 'ocean') mountOcean(stage, status, complete);
    else mountSequence(stage, status, activeEvent, complete);
    stage.append(controls(button('재시도', start), goBack()));
    stage.querySelector('button').focus();
  }
  stage.append(node('p', activeEvent.description), controls(button('체험 시작', start, { className: 'primary' }), goBack()));
  root.append(header, stage);
}
function mountSequence(stage, status, item, complete) {
  let step = 0;
  const order = node('ol', '', { className: 'sequence' });
  const choices = item.options.map((option, index) => button(option, () => {
    if (index !== item.order[step]) {
      status.textContent = '아직 이 단계가 아닙니다. 현재 단계에 먼저 필요한 작업을 찾아보세요.';
      return;
    }
    choices[index].disabled = true;
    order.append(node('li', option, { className: 'done' }));
    step++;
    if (step === item.order.length) complete(true, item.result);
    else {
      status.textContent = step + ' / ' + item.order.length + ' 단계';
      choices.find(choice => !choice.disabled).focus();
    }
  }));
  status.textContent = '0 / ' + item.order.length + ' 단계';
  stage.append(controls(...choices), order);
}
function mountSolar(stage, status, complete) {
  const light = [3, 1, 2, 1, 0, 3, 3, 2, 0];
  const selected = new Set();
  const grid = node('div', '', { className: 'grid' });
  const finish = button('배치 확인', () => {
    const score = [...selected].reduce((sum, index) => sum + light[index], 0);
    complete(score >= 7, '가상 햇빛 점수 ' + score + ' / 9. ' + events.qcells.result);
  }, { disabled: true, className: 'primary' });
  light.forEach((score, index) => {
    const cell = button((index + 1) + '번 · ' + (score === 0 ? '그늘' : '햇빛 ' + score), () => {
      if (selected.has(index)) selected.delete(index);
      else if (selected.size < 3) selected.add(index);
      else { status.textContent = '패널은 세 개까지 놓습니다. 먼저 하나를 빼 주세요.'; return; }
      cell.setAttribute('aria-pressed', String(selected.has(index)));
      status.textContent = '배치한 패널 ' + selected.size + ' / 3';
      finish.disabled = selected.size !== 3;
    });
    cell.setAttribute('aria-pressed', 'false');
    grid.append(cell);
  });
  status.textContent = '배치한 패널 0 / 3';
  stage.append(grid, finish);
}
function mountOcean(stage, status, complete) {
  const checkpoints = [[2, 3], [4, 2]];
  const dock = [6, 2];
  const buoys = new Set(['3,3', '3,1', '5,3', '6,1']);
  const vectors = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const arrows = ['→', '↓', '←', '↑'];
  const board = node('div', '', { className: 'water' });
  board.setAttribute('aria-label', '가상 항만');
  let position = [0, 3];
  let direction = 0;
  let cleared = 0;
  function render(message = '') {
    const cells = [];
    for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
      const key = [col, row].join(',');
      const checkpoint = checkpoints.findIndex(point => point.join(',') === key);
      const label = position.join(',') === key ? arrows[direction] : buoys.has(key) ? '●' :
        dock.join(',') === key ? '부두' : checkpoint < 0 ? '' : ['①', '②'][checkpoint];
      cells.push(node('span', label, { className: position.join(',') === key ? 'boat' :
        buoys.has(key) ? 'buoy' : dock.join(',') === key ? 'dock' : '' }));
    }
    board.replaceChildren(...cells);
    status.textContent = (message ? message + ' · ' : '') + '선박 ' + (position[0] + 1) + '열 ' +
      (position[1] + 1) + '행 ' + arrows[direction] + ' · 체크포인트 ' + cleared + ' / 2';
  }
  function forward() {
    const [dx, dy] = vectors[direction];
    const next = [position[0] + dx, position[1] + dy];
    if (next[0] < 0 || next[0] > 6 || next[1] < 0 || next[1] > 4 || buoys.has(next.join(','))) {
      position = checkpoints[cleared - 1] ?? [0, 3];
      direction = 0;
      render('장애물에 닿아 이전 지점으로 돌아왔습니다');
      return;
    }
    position = next;
    if (checkpoints[cleared]?.join(',') === position.join(',')) cleared++;
    render();
  }
  function stop() {
    if (cleared === 2 && position.join(',') === dock.join(',')) complete(true, events['hanwha-ocean'].result);
    else render('두 지점을 순서대로 지나 부두에서 정지해야 합니다');
  }
  stage.append(board, controls(button('좌회전', () => { direction = (direction + 3) % 4; render(); }),
    button('우회전', () => { direction = (direction + 1) % 4; render(); }),
    button('전진', forward, { className: 'primary' }), button('정지', stop)));
  render();
}
if (event) play(event);
else root.append(node('h1', '체험을 찾을 수 없습니다'), button('부스 복귀', returnToBooth));