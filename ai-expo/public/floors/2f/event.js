import { rocketState, rocketStep, observationState, observationStep, mapTiles, sequenceState, sequenceStep } from './event-model.mjs';
import { resultExplanation } from './results.mjs';

const root = document.querySelector('#event');
let animation;
let generation = 0;
const el = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const button = (label, action) => {
  const node = el('button', label);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
};
const params = new URLSearchParams(location.search);
const companyId = params.get('company');
let company;
let state;
let division;
let rocket = companyId === 'hanwha-aerospace';
let sequence = false;
const step = action => {
  state = sequence ? sequenceStep(state, action, division.event.stages) : (rocket ? rocketStep : observationStep)(state, action);
  render();
};
const sourceLinks = () => {
  const ids = rocket ? ['S06'] : ['S02', 'S03'];
  const links = el('nav', '', 'sources');
  links.setAttribute('aria-label', '체험의 공식 근거');
  if (division) {
    const link = el('a', division.source.title + ' · 공식 자료');
    Object.assign(link, { href: division.source.url, target: '_blank', rel: 'noopener noreferrer' });
    links.append(link);
    return links;
  }
  for (const id of ids) {
    const source = company.sources.find(item => item.id === id);
    const link = el('a', source.title + ' · 공식 자료');
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    links.append(link);
  }
  return links;
};
function render() {
  animation?.cancel();
  animation = null;
  const token = ++generation;
  root.replaceChildren(el('h2', company.event.title));
  const status = el('p', state.message, 'status');
  status.setAttribute('role', 'status');
  root.append(status);
  if (state.phase === 'intro') {
    root.append(el('p', company.event.intro), el('p', company.event.duration + ' · 제한 시간 없음'),
      button('시작하기', () => step('start')));
  } else if (sequence && state.phase === 'playing') {
    const stage = division.event.stages[state.index];
    root.append(el('p', (state.index + 1) + ' / ' + division.event.stages.length), el('h3', stage.question));
    const choices = el('div', '', 'cards');
    stage.choices.forEach((label, index) => choices.append(button(label, () => step('choose:' + index))));
    root.append(choices);
  } else if (rocket) {
    if (state.phase === 'prepare') {
      root.append(el('h3', '발사 준비 · 점검 카드 3개'));
      const checks = [
        ['scene', '가상 장면 확인', '이 체험이 실제 제작이나 발사 안내가 아님을 확인합니다.'],
        ['path', '화면 경로 확인', '화면에 표시된 가상 비행 경로를 확인합니다.'],
        ['return', '회수 화면 확인', '비행 뒤 회수 확인 버튼이 나타나는 위치를 확인합니다.'],
      ];
      const grid = el('div', '', 'cards');
      for (const [id, title, text] of checks) {
        const control = button(title + (state.checks.includes(id) ? ' · 확인함' : ' · 확인하기'), () => step('check:' + id));
        control.setAttribute('aria-pressed', String(state.checks.includes(id)));
        const card = el('article', '', 'card');
        card.append(control, el('p', text));
        grid.append(card);
      }
      const launch = button('가상 발사', () => step('launch'));
      launch.setAttribute('aria-describedby', 'launch-hint');
      const hint = el('p', '점검 카드 세 개를 확인한 뒤 발사할 수 있습니다.');
      hint.id = 'launch-hint';
      root.append(grid, hint, launch);
    } else if (state.phase === 'flight') {
      const stage = el('div', '', 'flight-stage');
      stage.setAttribute('aria-label', '정해진 경로를 따라 움직이는 가상 물로켓 애니메이션');
      const craft = el('span', '↑', 'rocket');
      stage.append(craft, el('p', '가상 비행 경로 · 실제 성능과 무관'));
      root.append(stage, el('p', '회수 화면은 비행이 끝난 뒤 나타납니다.'));
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        queueMicrotask(() => { if (token === generation) step('land'); });
      } else {
        animation = craft.animate([
          { transform: 'translateY(0) rotate(0deg)' },
          { transform: 'translateY(-140px) rotate(10deg)', offset: .5 },
          { transform: 'translateY(0) rotate(0deg)' },
        ], { duration: 1800, easing: 'ease-in-out' });
        animation.finished.then(() => { if (token === generation) step('land'); }).catch(() => {});
      }
    } else if (state.phase === 'recover') {
      root.append(el('p', '가상 물로켓이 돌아왔습니다. 회수 결과를 확인하면 완료됩니다.'),
        button('회수 확인', () => step('recover')));
    }
  } else if (!sequence && state.phase === 'playing') {
    root.append(el('p', '관측 목표: 항구 / 하천 · 구름 타일은 가려진 상태입니다.'),
      el('p', '마우스·터치로 선택하거나 Tab으로 이동하고 Enter 또는 Space로 선택하세요.'));
    const grid = el('div', '', 'map-grid');
    grid.setAttribute('aria-label', '가상 해안 지도 3행 3열');
    mapTiles.forEach((tile, index) => {
      const control = button(tile.label + (state.found.includes(tile.id) ? ' · 찾음' : ''), () => step(tile.id));
      control.dataset.kind = tile.kind;
      control.setAttribute('aria-label', Math.floor(index / 3) + 1 + '행 ' + (index % 3 + 1) + '열 · ' + control.textContent);
      control.disabled = state.found.includes(tile.id);
      grid.append(control);
    });
    root.append(grid, el('p', '찾은 목표 ' + state.found.length + ' / 2'));
  }
  if (state.phase === 'complete') {
    const result = el('section', '', 'result');
    result.append(el('h3', '결과 해설'), el('p', company.event.connection),
      el('p', resultExplanation(company.id, params.get('type'))),
      button('다시 하기', () => step('restart')));
    root.append(result);
  } else if (state.phase !== 'intro') {
    root.append(button('처음부터 다시 하기', () => step('restart')));
  }
  root.append(sourceLinks());
  // Keep keyboard focus within the newly rendered state, including dynamic map updates.
  const focus = root.querySelector('button:not(:disabled)') ?? root.querySelector('h2');
  focus.tabIndex = focus.matches('h2') ? -1 : 0;
  focus.focus({ preventScroll: true });
}
document.querySelector('#return').addEventListener('click', () => {
  generation++;
  animation?.cancel();
  window.close();
  document.querySelector('#return-status').textContent = '자동 복귀가 막혔다면 이 체험 탭을 닫고 원래 부스 탭으로 돌아가세요. 소개자료의 마지막 장이 그대로 열려 있습니다.';
});
addEventListener('pagehide', () => { generation++; animation?.cancel(); });
try {
  const response = await fetch('./companies.json');
  if (!response.ok) throw Error('자료 로딩 실패');
  const data = await response.json();
  company = data.companies.find(item => item.id === companyId);
  if (!company) throw Error('등록된 2층 회사를 선택해 주세요.');
  const divisionId = params.get('division');
  if (divisionId) {
    const response = await fetch('./divisions.json');
    if (!response.ok) throw Error('사업부 체험 자료를 가져오지 못했습니다.');
    const allocation = await response.json();
    division = allocation.divisions.find(item => item.id === divisionId && item.companyId === company.id);
    if (!division) throw Error('회사와 사업부를 확인해 주세요.');
    rocket = division.event.mode === 'rocket';
    sequence = division.event.mode === 'sequence';
    company = { ...company, name: company.name + ' · ' + division.name,
      event: { ...division.event, duration: '약 30초', disclosure: '자체 제작 가상 체험입니다. 실제 설계·제작·정비·운용 절차를 재현하지 않습니다. ' + (division.event.mode === 'map' ? '가상 광학 지도이며 SAR의 관측 조건과 다릅니다.' : '') } };
  }
  document.title = company.name + ' · ' + company.event.title;
  document.querySelector('#company').textContent = company.name;
  document.querySelector('#disclosure').textContent = company.event.disclosure;
  document.querySelector('#review').href = './review.html?company=' + company.id + (division ? '&division=' + division.id : '');
  state = sequence ? sequenceState() : rocket ? rocketState() : observationState();
  render();
} catch (error) {
  root.replaceChildren(el('h2', '체험을 열지 못했습니다'), el('p', error.message),
    button('다시 불러오기', () => location.reload()));
}
