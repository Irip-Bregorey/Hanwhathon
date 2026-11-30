import { button, element } from '../../../exhibit.js';
import { questions, types, guides, development, tieOptions, disclaimer, sourceUrl } from './data.js';
import { createSession } from './model.js';
import { saveResultImage } from './image.js';
if (import.meta.env) void import('./style.css');

export function createHdnaExperience({ onHome = () => {}, session = createSession() } = {}) {
  const root = element('section', '', { className: 'hdna' });
  const timers = new Set();
  let busy = false;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); if (root.isConnected) fn(); }, reduced ? 0 : ms); timers.add(id); }
  function clear() { for (const id of timers) clearTimeout(id); timers.clear(); busy = false; }
  root.dispose = clear;
  function heading(text) { const h = element('h2', text, { tabIndex: -1 }); root.append(h); queueMicrotask(() => { if (root.isConnected) h.focus({ preventScroll: true }); }); }
  function home() { clear(); onHome(); }
  function restart() { clear(); session.restart(); render(); }
  function footer() {
    root.append(element('p', disclaimer, { className: 'hdna-disclaimer' }));
    root.append(element('a', '한화 공식 인재상 ↗', { href: sourceUrl, target: '_blank', rel: 'noopener noreferrer' }));
  }
  function intro() {
    root.append(element('p', '나의 가능성을 발견하는 9개의 선택', { className: 'hdna-eyebrow' }));
    heading('FIND YOUR H-DNA');
    root.append(element('h3', '내 안에 숨겨진 한화 DNA를 찾아서'), element('p', '당신의 선택 속에 숨겨진 가능성. 한화의 세 가지 인재상 중 당신과 가장 닮은 유형을 발견해 보세요.'));
    const trio = element('div', '', { className: 'hdna-trio' });
    for (const data of Object.values(types)) trio.append(character(data), element('span', data.label));
    root.append(trio, element('p', '약 2~3분 · 정답 없는 상황형 질문 · 이 브라우저 세션에서 이어하기'));
    root.append(button('나의 인재 유형 알아보기', () => { session.stage('question'); render(); }, { className: 'primary' }));
    footer();
  }
  function finish() {
    const result = session.result;
    if (result.total !== 9) return;
    if (!result.winner) { session.stage('tie'); render(); return; }
    clear(); root.replaceChildren(); heading('당신의 선택을 분석하고 있습니다.');
    root.append(element('div', '', { className: 'hdna-loader', ariaHidden: 'true' }));
    later(() => { root.querySelector('h2').textContent = '당신 안의 GREAT CHALLENGER를 발견했습니다.'; }, 500);
    later(() => { session.stage('result'); render(); }, 1200);
  }
  function question() {
    const state = session.state;
    const q = questions[state.cursor];
    const progress = element('progress', '', { max: 9, value: state.cursor + 1 }); progress.setAttribute('aria-label', '설문 진행률');
    root.append(element('p', `${String(state.cursor + 1).padStart(2, '0')} / 09`, { className: 'hdna-eyebrow' }), progress);
    heading(q.text);
    root.append(element('p', '평소의 나와 가장 가까운 선택을 골라 주세요.'));
    const options = element('div', '', { className: 'hdna-options' }); options.setAttribute('role', 'group'); options.setAttribute('aria-label', '응답 선택');
    for (const id of state.orders[q.id]) {
      const option = q.options.find(o => o.id === id);
      const choice = button(option.text, () => {
        if (busy) return;
        session.answer(q.id, id); busy = true;
        for (const node of options.children) node.setAttribute('aria-pressed', String(node === choice));
        later(() => { busy = false; if (state.cursor === 8) finish(); else { session.move(state.cursor + 1); render(); } }, 240);
      }, { className: 'hdna-choice' });
      choice.setAttribute('aria-pressed', String(state.answers[q.id] === id)); options.append(choice);
    }
    root.append(options);
    const nav = element('div', '', { className: 'hdna-actions' });
    nav.append(button('이전 문항', () => { clear(); if (state.cursor > 0) session.move(state.cursor - 1); else session.stage('intro'); render(); }), button('다음', () => { clear(); if (state.cursor === 8) finish(); else { session.move(state.cursor + 1); render(); } }, { disabled: !state.answers[q.id] }));
    root.append(nav);
  }
  function tie() {
    heading('마지막으로, 더 가까운 나의 모습을 골라 주세요.');
    root.append(element('p', '선택 성향이 같게 나타났습니다. 이 질문은 대표 유형만 결정하며 앞선 9문항의 점수와 비율에는 반영되지 않습니다.'));
    const options = element('div', '', { className: 'hdna-options' });
    // Use the already shuffled last-question order, restricted to tied types.
    for (const optionId of session.state.orders.q9) {
      const id = questions[8].options.find(o => o.id === optionId).type;
      if (session.result.tied.includes(id)) options.append(button(tieOptions[id], () => { session.breakTie(id); finish(); }, { className: 'hdna-choice' }));
    }
    root.append(options, button('이전 문항 수정', () => { session.move(8); render(); }));
  }
  function bar(label, value, max, color, index, suffix) {
    const row = element('div', '', { className: 'hdna-bar' }); row.style.setProperty('--color', color); row.style.setProperty('--delay', `${index * 70}ms`);
    row.append(element('span', label), element('strong', `${value}${suffix}`));
    const track = element('div', '', { className: 'hdna-track' });
    const fill = element('span', ''); fill.style.width = `${value / max * 100}%`; track.append(fill); row.append(track); return row;
  }
  function result() {
    const score = session.result;
    if (!score.winner) { session.stage('tie'); tie(); return; }
    const data = types[score.winner];
    root.append(element('p', `TYPE 0${Object.keys(types).indexOf(score.winner) + 1} · ${data.label}`, { className: 'hdna-eyebrow' }), character(data));
    heading(data.title); root.append(element('h3', data.english), element('p', data.description));
    const tags = element('div', '', { className: 'hdna-tags' }); for (const keyword of data.keywords) tags.append(element('span', keyword)); root.append(tags);
    const charts = element('div', '', { className: 'hdna-charts' });
    const primary = element('section', ''); primary.append(element('h3', '나의 선택 성향 비율'));
    Object.entries(types).forEach(([id, type], index) => primary.append(bar(type.label, score.ratios[id], 100, type.color, index, '%')));
    primary.append(element('p', '선택 성향 비율이며, 적합도나 능력 평가 점수가 아닙니다.'));
    const detail = element('section', '', { className: 'hdna-top-guides' }); detail.append(element('h3', '나의 액션 가이드 TOP 3'));
    for (const id of score.topActions) {
      const card = element('article', '', { className: 'hdna-guide-card' });
      card.append(element('small', types[id[0]].label), element('p', guides[id])); detail.append(card);
    }
    charts.append(primary, detail); root.append(charts);
    const story = development[score.winner];
    const growth = element('section', '', { className: 'hdna-growth' });
    growth.append(element('h3', '이 유형의 강점 이해하기'), element('p', story.insight), element('h3', '앞으로 더 발전시키는 방법'));
    for (const item of story.grow) {
      const card = element('article', '', { className: 'hdna-growth-card' });
      card.append(element('h4', item.title), element('p', item.text)); growth.append(card);
    }
    root.append(growth);
    root.append(element('blockquote', data.message));
    const actions = element('div', '', { className: 'hdna-actions' });
    const status = element('p', ''); status.setAttribute('role', 'status');
    const save = button('결과 이미지 저장', async () => {
      save.disabled = true; status.textContent = '이미지를 만들고 있습니다.';
      try { await saveResultImage(score); status.textContent = '결과 이미지를 저장했습니다.'; } catch { status.textContent = '이미지 저장을 완료하지 못했습니다. 다시 시도해 주세요.'; } finally { save.disabled = false; }
    }, { className: 'primary' });
    actions.append(save, button('다시 테스트하기', restart), button('메인 화면으로 돌아가기', home));
    root.append(actions, status); footer();
  }
  function render() { clear(); root.replaceChildren(); ({ intro, question, tie, result }[session.state.stage] || intro)(); }
  render(); return root;
}
function character(data) {
  const visual = element('div', '', { className: `hdna-character hdna-${data.icon}` });
  visual.setAttribute('role', 'img'); visual.setAttribute('aria-label', `${data.label} ${data.icon === 'shield' ? '미래를 지키는 가디언' : data.icon === 'spark' ? '새로운 기준을 만드는 스파크' : '기회를 찾는 탐험가'}`);
  visual.style.setProperty('--character-color', data.color);
  const body = element('span', '', { className: 'hdna-emblem' }); body.append(element('i', '')); visual.append(body); return visual;
}
