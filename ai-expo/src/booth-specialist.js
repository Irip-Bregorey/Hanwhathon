import { button, element } from './exhibit.js';
import { boothMaterials, chooseIntroduction, explanationLevels, specialistModes, specialistQuestions } from './content/booth-specialist.js';
import { boothKey } from './visit-journal.js';
import './booth-specialist.css';

const endpoint = '/api/booth-specialist';
const starters = {
  explain: '이 부스의 상품이나 서비스가 어떤 문제를 해결하는지 쉽게 설명해 주세요.',
  scenario: '제 상황은 ',
  work: '관심 직무와 경험 수준은 ',
  interview: '관심 직무와 이야기해 보고 싶은 경험은 ',
};

function addSources(parent, materials) {
  if (!materials.length) return;
  const list = element('ul', '', { className: 'specialist-sources' });
  for (const material of materials) {
    const row = element('li', material.title);
    if (material.source) {
      row.append(' · ', element('a', material.source.label, {
        href: material.source.url, target: '_blank', rel: 'noopener noreferrer',
      }));
    }
    list.append(row);
  }
  parent.append(list);
}

export function createBoothSpecialist({ floorId, booth, type, history, opener, onView }) {
  const key = boothKey(floorId, booth);
  const state = history.open(key, type);
  const materials = boothMaterials(booth, type);
  const dialog = element('dialog', '', { className: 'booth-specialist' });
  const heading = element('h2', booth.name + ' · AI 가이드', { id: 'booth-specialist-title' });
  dialog.setAttribute('aria-labelledby', heading.id);
  const header = element('header', '', { className: 'specialist-header' });
  header.append(heading, button('닫기', () => dialog.close()));
  const tools = element('nav', '', { className: 'specialist-tools' });
  tools.setAttribute('aria-label', '부스 AI 체험');
  const log = element('div', '', { className: 'specialist-log', tabIndex: 0 });
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', '부스 AI 대화');
  const chips = element('div', '', { className: 'specialist-chips' });
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', '추천 질문');
  const form = element('form', '', { className: 'specialist-form' });
  const input = element('input', '', { required: true, maxLength: 500, placeholder: '이 부스에 대해 질문해 보세요' });
  input.setAttribute('aria-label', '부스 AI 질문');
  const send = element('button', '전송', { type: 'submit', className: 'primary' });
  form.append(input, send);
  const requestStatus = element('div', '', { className: 'specialist-status', hidden: true });
  requestStatus.setAttribute('aria-live', 'polite');

  const preferences = element('details', '', { className: 'specialist-preferences', open: !state.started && materials.length > 0 });
  preferences.append(element('summary', '관심사와 설명 난이도'));
  const preferenceForm = element('form', '');
  const focusLabel = element('label', '무엇이 궁금한가요?');
  const focus = element('input', '', {
    maxLength: 160, value: state.focus || (!state.started ? (type === 'jobseeker' ? '관심 직무와 업무' : '상품·서비스와 일상 속 활용') : ''),
  });
  focusLabel.append(focus);
  const levelLabel = element('label', '어느 정도로 설명해 드릴까요?');
  const level = element('select', '');
  for (const [id, label] of Object.entries(explanationLevels)) level.append(element('option', label, { value: id }));
  level.value = state.level;
  levelLabel.append(level);
  const settingsActions = element('div', '', { className: 'row' });
  settingsActions.append(element('button', '맞춤 소개 보기', { type: 'submit', className: 'primary' }),
    button('건너뛰기', () => applyPreferences(false)));
  preferenceForm.append(focusLabel, levelLabel, settingsActions);
  preferences.append(preferenceForm);
  preferenceForm.addEventListener('submit', event => {
    event.preventDefault();
    applyPreferences(true);
  });
  dialog.append(header, tools, preferences, log, requestStatus, chips, form);
  const lifetime = new AbortController();
  let sending = false;

  function scrollToEnd() { log.scrollTop = log.scrollHeight; }
  function addReply(answer, citations = []) {
    const message = element('article', answer, { className: 'specialist-reply' });
    addSources(message, citations);
    log.append(message);
  }

  let introduction;
  function showIntroduction(record = false) {
    introduction?.remove();
    introduction = element('article', '', { className: 'specialist-reply' });
    const selected = chooseIntroduction(materials, state.focus);
    if (!selected) {
      introduction.textContent = '이 부스의 AI 안내 자료는 준비 중이에요. 채팅을 닫고 기존 부스 안내를 이용해 주세요.';
    } else {
      const detail = state.level === 'detailed' ? selected.points : selected.points.slice(0, state.level === 'simple' ? 1 : 2);
      introduction.append(element('strong', selected.title), element('p', selected.summary),
        ...detail.map(point => element('p', point.title + ' · ' + point.text)));
      addSources(introduction, [selected]);
      if (record) onView(selected);
    }
    log.prepend(introduction);
  }

  function applyPreferences(save, record = save) {
    if (save) {
      state.focus = focus.value.trim();
      state.level = level.value;
      history.rememberLevel(state.level);
    }
    state.started = true;
    preferences.open = false;
    showIntroduction(record);
    if (!state.turns.length) refreshChips();
    input.focus();
  }

  function fill(value) {
    input.value = state.draft = value;
    input.focus();
    input.setSelectionRange(value.length, value.length);
  }

  const order = type === 'jobseeker' ? ['work', 'interview', 'explain', 'scenario'] : ['explain', 'scenario', 'work', 'interview'];
  const controls = order.map(mode => {
    const control = button(specialistModes[mode], () => {
      state.mode = mode;
      requestStatus.hidden = true;
      if (!state.started) applyPreferences(false);
      setControls();
      refreshChips();
      fill(starters[mode]);
    });
    tools.append(control);
    return [mode, control];
  });

  function setControls() {
    for (const [mode, control] of controls) {
      control.disabled = sending || !materials.length;
      control.setAttribute('aria-pressed', String(mode === state.mode));
    }
    send.disabled = sending || !materials.length;
    input.readOnly = sending || !materials.length;
  }

  function refreshChips() {
    const previous = state.turns.findLast(turn => turn.mode === state.mode);
    const proposed = specialistQuestions(materials, state.turns, previous?.followups, state.mode);
    chips.replaceChildren(...proposed.map(question => button(question, () => fill(question), {
      className: 'robot-question-chip', disabled: sending || !materials.length,
    })));
  }

  async function ask() {
    const question = input.value.trim();
    if (!question || sending || !materials.length) return;
    if (!state.started) applyPreferences(true, false);
    state.draft = question;
    const mode = state.mode;
    sending = true;
    setControls();
    refreshChips();
    requestStatus.hidden = false;
    requestStatus.textContent = '부스 자료를 바탕으로 답변을 준비하고 있어요…';
    scrollToEnd();
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(20000)]),
        body: JSON.stringify({ floorId, boothId: booth.id, type, level: state.level, focus: state.focus, mode, question,
          history: state.turns.slice(-6).map(turn => ({ floorId, boothId: booth.id, mode: turn.mode, question: turn.question, answer: turn.answer.slice(0, 1200) })),
        }),
      });
      const result = await response.json();
      if (lifetime.signal.aborted || !dialog.open) return;
      if (!response.ok) {
        if (result.code === 'disabled') {
          requestStatus.textContent = 'AI 연결이 꺼져 있어요. 위의 부스 소개를 읽거나 창을 닫고 관람을 이어갈 수 있어요.';
          return;
        }
        throw Error('Booth specialist unavailable');
      }
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw Error('Empty answer');
      const turn = { question, mode, answer: result.answer, source: result.source,
        citations: result.citations ?? [], followups: result.followups ?? [] };
      state.turns.push(turn);
      log.append(element('p', question, { className: 'specialist-question' }));
      addReply(result.source === 'local' ? '기본 부스 안내 · ' + turn.answer : turn.answer, turn.citations);
      if (mode === 'explain') for (const material of turn.citations) onView(material);
      state.draft = '';
      input.value = '';
      requestStatus.hidden = true;
    } catch {
      if (lifetime.signal.aborted || !dialog.open) return;
      requestStatus.replaceChildren('지금은 답변을 가져오지 못했어요. 질문을 남겨 두었으니 다시 시도해 주세요. ',
        button('다시 시도', () => void ask()));
    } finally {
      if (!lifetime.signal.aborted && dialog.open) {
        sending = false;
        setControls();
        refreshChips();
        scrollToEnd();
      }
    }
  }

  let composing = false;
  input.addEventListener('input', () => { state.draft = input.value; });
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (composing || event.isComposing || event.keyCode === 229)) event.preventDefault();
  });
  form.addEventListener('submit', event => { event.preventDefault(); if (!composing) void ask(); });
  dialog.addEventListener('close', () => {
    lifetime.abort();
    dialog.remove();
    if (opener.isConnected) opener.focus();
  }, { once: true });

  if (!materials.length) preferences.hidden = chips.hidden = true;
  input.value = state.draft;
  showIntroduction();
  for (const turn of state.turns) {
    log.append(element('p', turn.question, { className: 'specialist-question' }));
    addReply(turn.source === 'local' ? '기본 부스 안내 · ' + turn.answer : turn.answer, turn.citations);
  }
  refreshChips();
  setControls();
  return { dialog, scrollToEnd };
}
