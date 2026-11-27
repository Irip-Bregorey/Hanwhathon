import { button, element } from '../../../exhibit.js';
import { events, tally, valueInfo, values } from './history.ts';
import { getDemoMessages, setDemoMessages, starPosition, validateMessage } from './wall-data.ts';
if (import.meta.env) void import('./style.css');

const title = text => element('h3', text, { tabIndex: -1 });
const action = (label, run) => button(label, run, { className: 'experience-control' });

function activity(chapter, summary, render) {
  return {
    startLabel: chapter + ' 시작',
    slide: { chapter, title: chapter, summary, points: [] },
    render({ returnToSlides, closeBooth }) {
      const area = element('section', '', { className: 'floor-experience' });
      const body = element('div', '', { className: 'experience-body' });
      const footer = element('div', '', { className: 'experience-actions' });
      footer.append(action('부스 소개', returnToSlides), action('1F로 돌아가기', closeBooth));
      area.append(body, footer);
      render(body);
      return area;
    },
  };
}
function focus(node) {
  queueMicrotask(() => node.isConnected && node.focus());
}

export const timeActivity = activity('TIME TRAVEL', '한화의 역사 속 다섯 순간에서 선택을 내려보세요.', body => {
  let index = 0;
  const picked = {};
  function render(view = 'story', moveFocus = true) {
    const event = events[index];
    const completed = Object.keys(picked).length;
    const navigation = element('nav', '', { className: 'experience-timeline', ariaLabel: '역사 연도' });
    events.forEach((entry, i) => {
      const step = action(String(entry.year) + (Object.hasOwn(picked, entry.year) ? ' ✓' : ''), () => { index = i; render(); });
      if (i === index && ['story', 'mission'].includes(view)) step.setAttribute('aria-current', 'step');
      navigation.append(step);
    });
    navigation.append(action('현재', () => render('present')));
    const card = element('section', '', { className: 'experience-panel' });
    const heading = title(view === 'result' ? '나만의 한화 탐험 기록' : view === 'present' ? '다음 선택은 지금부터' :
      view === 'mission' ? '당신이라면 어떤 선택을 하겠습니까?' : event.title);
    const toNext = () => {
      const ordered = [...events.slice(index + 1), ...events.slice(0, index + 1)];
      const next = ordered.find(entry => !Object.hasOwn(picked, entry.year));
      if (!next) render('result');
      else { index = events.indexOf(next); render(); }
    };
    card.append(heading);
    if (view === 'story') {
      card.prepend(element('div', String(event.year), { className: 'experience-year', ariaHidden: 'true' }));
      card.append(element('p', event.era + ' · ' + event.intro), action('가상 미션 시작', () => render('mission')));
    } else if (view === 'mission') {
      card.prepend(element('p', '가상 체험 시나리오', { className: 'experience-label' }));
      card.append(element('p', event.scenario));
      const choices = element('div', '', { className: 'experience-choices' });
      const explanation = element('div', '', { className: 'experience-answer' });
      function reveal() {
        const selection = event.choices[picked[event.year]];
        if (!selection) return;
        const link = element('a', '한화 공식 자료 ↗', { href: event.source, target: '_blank', rel: 'noopener noreferrer' });
        explanation.replaceChildren(element('strong', selection.value), element('p', selection.reasoning),
          element('strong', '실제 역사'), element('p', event.fact + ' ' + event.meaning), link,
          action(Object.keys(picked).length === events.length ? '탐험 결과 보기' : '다음 미션', toNext));
      }
      event.choices.forEach((choice, i) => {
        const option = action(choice.label, () => {
          picked[event.year] = i;
          for (const item of choices.children) item.setAttribute('aria-pressed', String(item === option));
          progress.textContent = '미션 ' + Object.keys(picked).length + ' / ' + events.length;
          navigation.children[index].textContent = event.year + ' ✓';
          reveal();
        });
        option.setAttribute('aria-pressed', String(picked[event.year] === i));
        choices.append(option);
      });
      explanation.setAttribute('aria-live', 'polite');
      reveal();
      card.append(choices, explanation);
    } else if (view === 'present') {
      card.append(element('p', '지금의 선택을 도전, 헌신, 정도 중 어떤 가치로 이어가고 싶나요?'),
        action(completed === events.length ? '탐험 결과 보기' : '남은 미션 시작', toNext));
    } else {
      const counts = tally(picked);
      const best = values.filter(value => counts[value] === Math.max(...Object.values(counts)));
      card.append(element('p', best.join(' · ') + '의 관점을 가장 자주 선택했습니다.'));
      for (const value of values) card.append(element('p', value + ' ' + counts[value] + '회 · ' + valueInfo[value].description));
      card.append(action('타임라인으로 돌아가기', () => render()),
        action('처음부터 다시 체험', () => {
          for (const year of Object.keys(picked)) delete picked[year];
          index = 0;
          render();
        }));
    }
    const progress = element('p', '미션 ' + completed + ' / ' + events.length, { role: 'status' });
    body.replaceChildren(navigation, progress, card);
    if (moveFocus) focus(heading);
  }
  render('story', false);
});

const PAGE_SIZE = 24;

export const dreamActivity = activity('DREAM WALL', '함께 만들고 싶은 미래를 60자 메시지와 별로 남겨보세요.', body => {
  let page = 0;
  let activeId;
  let gallery = false;
  let timer;
  let newest;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stop = () => { clearTimeout(timer); gallery = false; };
  const read = () => getDemoMessages();
  const layout = element('div', '', { className: 'experience-wall' });
  body.append(layout);

  function show() {
    clearTimeout(timer);
    let approved;
    try { approved = read().filter(message => message.status === 'approved'); }
    catch { layout.replaceChildren(element('p', '별을 불러올 수 없습니다.', { role: 'alert' }), action('다시 시도', show)); return; }
    page = Math.min(page, Math.max(0, Math.ceil(approved.length / PAGE_SIZE) - 1));
    const heading = title('한화와 함께 만들고 싶은 미래');
    const notice = element('p', '로컬 데모 · 가상 예시 포함 · 이 브라우저에 저장되며 다른 기기와 동기화되지 않습니다.');
    const field = element('div', '', { className: 'experience-stars' });
    const status = element('p', '', { className: 'experience-message', role: 'status' });
    const actions = element('div', '', { className: 'experience-actions' });
    function reveal(item) {
      activeId = item.id;
      status.textContent = item.value + '의 별 · ' + item.text + (item.sample ? ' (가상 데모 데이터)' : '');
      for (const star of field.children) star.setAttribute('aria-pressed', String(star.dataset.id === activeId));
    }
    approved.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).forEach((item, i) => {
      const star = action(valueInfo[item.value].symbol, () => { stop(); galleryButton.textContent = '자동 감상'; reveal(item); });
      star.dataset.id = item.id;
      star.setAttribute('aria-label', item.value + ' 별 ' + (page * PAGE_SIZE + i + 1));
      star.classList.add('experience-star');
      if (newest === item.id) star.classList.add('experience-new-star');
      Object.assign(star.style, starPosition(i), { color: valueInfo[item.value].color });
      field.append(star);
    });
    const active = approved.find(item => item.id === activeId);
    if (active) reveal(active);
    else status.textContent = approved.length ? '별을 선택하면 메시지가 열립니다.' : '공개된 별이 아직 없습니다.';
    const galleryButton = action(gallery ? '자동 감상 종료' : '자동 감상', () => {
      gallery = !gallery;
      if (!gallery) { stop(); galleryButton.textContent = '자동 감상'; return; }
      galleryButton.textContent = '자동 감상 종료';
      cycle();
    });
    galleryButton.disabled = !approved.length;
    function cycle() {
      clearTimeout(timer);
      if (!gallery || !body.isConnected || !approved.length) return;
      const next = (approved.findIndex(item => item.id === activeId) + 1) % approved.length;
      activeId = approved[next].id;
      const nextPage = Math.floor(next / PAGE_SIZE);
      if (nextPage !== page) { page = nextPage; show(); return; }
      reveal(approved[next]);
      timer = setTimeout(cycle, motion.matches ? 8000 : 5500);
    }
    actions.append(action('메시지 남기기', () => { stop(); compose(); }), galleryButton);
    actions.append(action('데모 승인함', () => { stop(); moderation(); }));
    if (approved.length > PAGE_SIZE) {
      const previous = action('이전 별', () => { stop(); page--; show(); });
      const next = action('다음 별', () => { stop(); page++; show(); });
      previous.disabled = page === 0;
      next.disabled = (page + 1) * PAGE_SIZE >= approved.length;
      actions.append(previous, next);
    }
    layout.replaceChildren(heading, notice, field, status, actions);
    if (gallery) timer = setTimeout(cycle, 5500);
  }

  function moderation() {
    const heading = title('로컬 데모 승인함');
    const list = element('div', '', { className: 'experience-choices' });
    const feedback = element('p', '', { role: 'status' });
    try {
      const pending = read().filter(item => item.status === 'pending');
      if (!pending.length) list.append(element('p', '승인 대기 메시지가 없습니다.'));
      for (const item of pending) {
        const row = element('div', '', { className: 'experience-answer' });
        function review(status) {
          try {
            setDemoMessages(read().map(message => message.id === item.id && message.status === 'pending'
              ? { ...message, status } : message));
            row.remove();
            if (!list.children.length) list.append(element('p', '승인 대기 메시지가 없습니다.'));
            feedback.textContent = status === 'approved' ? '이 브라우저의 우주에 별이 공개되었습니다.' : '메시지를 거절했습니다.';
            focus(heading);
          } catch { feedback.textContent = '메시지 상태를 변경할 수 없습니다.'; }
        }
        row.append(element('p', item.value + ' · ' + item.text),
          action('승인', () => review('approved')), action('거절', () => review('rejected')));
        list.append(row);
      }
    } catch { feedback.textContent = '승인 대기 목록을 불러올 수 없습니다.'; }
    layout.replaceChildren(heading, element('p', '이 화면은 같은 브라우저의 데모 저장소를 시연합니다.'), list, feedback,
      action('우주로 돌아가기', () => { show(); focus(layout.querySelector('h3')); }));
    focus(heading);
  }

  function compose() {
    const heading = title('당신은 한화와 함께 어떤 미래를 만들고 싶나요?');
    const form = element('form', '', { className: 'experience-form' });
    const editor = element('textarea', '', { rows: 3, required: true });
    const label = element('label', '미래 메시지 ');
    const count = element('span', '0 / 60자');
    const legend = element('legend', '별에 담을 핵심가치');
    const options = element('fieldset', '', { className: 'experience-actions' });
    const preview = element('p', '', { role: 'status' });
    const feedback = element('p', '', { role: 'alert' });
    let value = values[0];
    const updatePreview = () => {
      preview.textContent = valueInfo[value].symbol + ' ' + value + ' 별 · ' + valueInfo[value].description;
      preview.style.color = valueInfo[value].color;
    };
    options.append(legend);
    for (const name of values) {
      const input = element('input', '', { type: 'radio', name: 'dream-value', value: name, checked: name === value });
      const item = element('label', '');
      item.append(input, document.createTextNode(' ' + name));
      options.append(item);
      input.addEventListener('change', () => { value = name; updatePreview(); });
    }
    editor.addEventListener('input', () => {
      const characters = Array.from(editor.value).slice(0, 60);
      if (characters.join('') !== editor.value) editor.value = characters.join('');
      count.textContent = characters.length + ' / 60자';
    });
    function save(approved) {
      try {
        const entry = validateMessage({ text: editor.value, value });
        const messages = read();
        if (messages.length >= 200) throw new Error('이 브라우저의 데모 메시지 저장 공간이 가득 찼습니다.');
        const id = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random();
        const status = approved ? 'approved' : 'pending';
        setDemoMessages([{ ...entry, id, status, created_at: new Date().toISOString() }, ...messages]);
        newest = approved ? id : undefined;
        activeId = newest;
        page = 0;
        show();
        if (!approved) layout.querySelector('.experience-message').textContent = '메시지가 승인 대기 상태로 저장되었습니다.';
        focus(layout.querySelector('h3'));
      } catch (error) { feedback.textContent = error.message; }
    }
    form.addEventListener('submit', event => { event.preventDefault(); save(false); });
    const submit = element('button', '승인 요청', { type: 'submit', className: 'experience-control' });
    const actions = element('div', '', { className: 'experience-actions' });
    label.append(count, editor);
    actions.append(submit, action('데모 별 즉시 띄우기', () => save(true)), action('우주로 돌아가기', () => { show(); focus(layout.querySelector('h3')); }));
    updatePreview();
    form.append(label, options, preview, feedback, actions);
    layout.replaceChildren(heading, element('p', '실명, 전화번호, 이메일 등 개인정보는 입력을 자제해 주세요.'), form);
    focus(editor);
  }

  show();
});
