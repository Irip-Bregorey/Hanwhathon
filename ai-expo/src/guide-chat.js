import { button, element } from './exhibit.js';
import { answerQuestion, suggestions } from './content/robot-guide.js';
import { robotFace } from './robot-adoption-ui.js';
import './guide-chat.css';

import { endpoint, guideReply } from './guide-provider.js';
import { answerFavorites } from './booth-favorites.js';

export function createGuideChat({ character, isCompanionHidden, setCompanionHidden, readFloors, getType, getFloor, getFavorites = () => [], onOpen, onClose }) {
  const dialog = element('dialog', '', { className: 'robot-chat' });
  dialog.setAttribute('aria-labelledby', 'robot-chat-title');
  const title = element('h2', character.name, { id: 'robot-chat-title' });
  const identity = element('div', '', { className: 'robot-chat-identity' });
  identity.append(robotFace(character), title);
  const close = button('닫기', () => dialog.close());
  const header = element('header', '', { className: 'robot-chat-header' });
  const toggle = button('', () => {
    setCompanionHidden(!isCompanionHidden());
    updateToggle();
  }, { className: 'robot-chat-toggle' });
  function updateToggle() {
    toggle.textContent = isCompanionHidden() ? '동행 로봇 표시' : '동행 로봇 숨기기';
  }
  header.append(identity, close, toggle);
  const prompts = element('div', '', { className: 'robot-chat-prompts' });
  const log = element('div', '', { className: 'robot-chat-log', tabIndex: 0 });
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', '안내 대화');
  function robotReply(text) {
    const row = element('div', '', { className: 'robot-chat-reply' });
    const content = element('div', text, { className: 'robot-chat-answer' });
    row.append(robotFace(character), content);
    log.append(row);
    return content;
  }
  robotReply(`안녕하세요! 동행 로봇 ${character.name}예요. 층별 전시, 입장권, 이용 방법을 물어보세요.`);
  const form = element('form', '', { className: 'robot-chat-form' });
  const input = element('input', '', { placeholder: '한국어로 질문하기', maxLength: 300, required: true });
  input.setAttribute('aria-label', '질문');
  const send = element('button', '전송', { type: 'submit', className: 'primary' });
  form.append(input, send);
  dialog.append(header, prompts, log, form);
  const launcher = button('', open, { className: 'robot-chat-launch' });
  launcher.setAttribute('aria-label', '안내 로봇에게 질문하기');
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.append(robotFace(character));

  let previous;
  let catalog;
  let capabilities;
  let session;
  let pending = false;
  let composing = false;
  let quickQuestions;
  let activeReply;

  function showPrompts() {
    prompts.replaceChildren(...(quickQuestions ?? [...suggestions(getType()), '내가 찜한 부스는 어디야?']).map(question =>
      button(question, () => void ask(question), { disabled: pending })));
  }

  function open() {
    if (session || !onOpen()) return;
    session = new AbortController();
    catalog ??= readFloors().catch(() => {
      catalog = undefined;
      return [];
    });
    capabilities ??= fetch(endpoint, { signal: AbortSignal.timeout(2500) })
      .then(async response => response.ok && (await response.json()).enabled === true)
      .catch(() => false);
    updateToggle();
    showPrompts();
    dialog.showModal();
    launcher.setAttribute('aria-expanded', 'true');
    close.focus();
  }

  function resetPending() {
    pending = false;
    send.disabled = false;
    form.removeAttribute('aria-busy');
    showPrompts();
  }

  async function ask(value) {
    const question = value.trim();
    if (!question || pending || !dialog.open) return;
    const { signal } = session;
    pending = true;
    send.disabled = true;
    form.setAttribute('aria-busy', 'true');
    showPrompts();
    input.value = '';
    const questionLine = element('p', question, { className: 'robot-chat-question' });
    log.append(questionLine);
    const reply = robotReply('답변을 확인하는 중…');
    activeReply = reply;
    log.scrollTop = log.scrollHeight;
    try {
      const favoriteAnswer = answerFavorites(question, getFavorites());
      if (favoriteAnswer) {
        quickQuestions = ['내가 찜한 부스는 어디야?', '찜은 어떻게 해?'];
        reply.textContent = favoriteAnswer;
        log.scrollTop = log.scrollHeight;
        return;
      }
      const floors = await catalog;
      if (signal.aborted) return;
      const local = answerQuestion(question, { floors, type: getType(), floorId: getFloor(), previous });
      if (local.target) previous = local.target;
      const answer = await guideReply(local, question, { enabled: local.topic && await capabilities, signal });
      if (signal.aborted) return;
      quickQuestions = answer.choices;
      reply.textContent = answer.answer;
      if (answer.link) {
        reply.append(element('a', answer.link.label, {
          href: answer.link.url, target: '_blank', rel: 'noopener noreferrer',
        }));
      }
      log.scrollTop = log.scrollHeight;
    } finally {
      if (!signal.aborted) resetPending();
    }
  }

  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (composing || event.isComposing || event.keyCode === 229)) event.preventDefault();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!composing) void ask(input.value);
  });
  dialog.addEventListener('close', () => {
    session.abort();
    session = undefined;
    if (pending) {
      activeReply.textContent = '질문을 취소했어요. 다시 물어보세요.';
      resetPending();
    }
    composing = false;
    launcher.setAttribute('aria-expanded', 'false');
    onClose();
    launcher.focus({ preventScroll: true });
  });

  return { dialog, launcher, refresh() { quickQuestions = undefined; showPrompts(); } };
}
