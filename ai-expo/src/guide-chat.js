import { button, element } from './exhibit.js';
import { answerQuestion, suggestions } from './content/robot-guide.js';
import { robotFace } from './robot-adoption-ui.js';
import './guide-chat.css';

import { buildVisitReport, exhibitionCatalog, recommendationOptions, recommendBooths, renderVisitReport } from './content/personal-guide.js';
import { addBoothCards, addShareDraft } from './personal-chat-ui.js';
import { endpoint, guidePreferences, guideReply } from './guide-provider.js';
import { answerFavorites } from './booth-favorites.js';

export function createGuideChat({ character, isCompanionHidden, setCompanionHidden, readFloors, getType, getFloor, journal, favorites, getFavorites, onRoute, onOpen, onClose }) {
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
  const tools = element('nav', '', { className: 'personal-tools' });
  tools.setAttribute('aria-label', '개인 관람 기능');
  for (const [label, action] of [['다음 부스 추천', 'recommend'], ['부스 찾기', 'browse'], ['AI 관람 보고서 만들기', 'report'], ['오늘 모은 방문 도장', 'stamps'], ['내가 찜한 계열사', 'favorites']]) {
    tools.append(button(label, () => void ask(label, action)));
  }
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
  robotReply('안녕하세요! 함께 전시를 둘러봐요. 관심 있는 분야를 골라도 좋고, 보고 싶은 것을 편하게 말씀해 주세요.');
  const form = element('form', '', { className: 'robot-chat-form' });
  const input = element('input', '', { placeholder: '한국어로 질문하기', maxLength: 300, required: true });
  input.setAttribute('aria-label', '질문');
  const send = element('button', '전송', { type: 'submit', className: 'primary' });
  form.append(input, send);
  dialog.append(header, tools, prompts, log, form);
  const launcher = button('', () => open(), { className: 'robot-chat-launch personal-launch' });
  launcher.setAttribute('aria-label', 'AI 동행');
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.append(robotFace(character), element('span', 'AI 동행'));

  let previous;
  let catalog;
  let capabilities;
  let session;
  let pending = false;
  let composing = false;
  let quickQuestions;
  let activeReply;
  let companion = false;
  let closeForRoute;
  let options = {};
  let recommending = false;
  let report;
  const firstPrompts = ['데이터·AI 부스 추천해줘', '금융·보험 부스 추천해줘', '생활 서비스 부스 추천해줘'];

  function showPrompts() {
    prompts.replaceChildren(...(quickQuestions ?? (log.children.length === 1 ? firstPrompts : suggestions(getType()))).map(question =>
      button(question, () => void ask(question), { disabled: pending })));
  }

  function getCatalog() {
    catalog ??= readFloors().catch(error => { catalog = undefined; throw error; });
    return catalog;
  }

  function open(action) {
    if (session || !onOpen()) return;
    session = new AbortController();

    capabilities ??= fetch(endpoint, { signal: AbortSignal.timeout(2500) })
      .then(async response => response.ok && (await response.json()).enabled === true)
      .catch(() => false);
    toggle.hidden = !companion;
    updateToggle();
    showPrompts();
    dialog.showModal();
    launcher.setAttribute('aria-expanded', 'true');
    close.focus();
    if (action === 'report') void ask('AI 관람 보고서 만들기', action);
  }

  function resetPending() {
    pending = false;
    send.disabled = false;
    form.removeAttribute('aria-busy');
    showPrompts();
  }

  async function buildAnswer(question, action, floors, signal) {
    const compact = question.replace(/\s+/g, '');
    const entries = exhibitionCatalog(floors);
    const record = journal.read();
    const savedBooths = getFavorites();
    record.favorites = new Set(entries.filter(item => savedBooths.some(saved => saved.id === item.id && saved.floorId === item.floor.id)).map(item => item.company.id));
    if (action === 'browse') return { answer: '마음에 드는 전시가 있으면 찜해 두거나 길 안내를 받아 보세요.', cards: entries };
    const share = action === 'stamps' || action === 'favorites' ? action : /공유|초안|인스타/.test(compact) ? /도장/.test(compact) ? 'stamps' : /찜/.test(compact) ? 'favorites' : undefined : undefined;
    if (share) return { answer: '어디에 공유하고 싶으세요? 형식을 고르면 초안을 보여드릴게요.', share };
    const reportRequest = action === 'report' || /보고서.*(?:만들|생성|정리)|관람보고서/.test(compact);
    const revision = report && /쉽게|짧게|간단|비교|차이|다시|수정|요약|자세히/.test(question) &&
      !/추천|엘베|엘리베이터/.test(question);
    if (reportRequest || revision) {
      if (reportRequest) report = buildVisitReport(entries, record, { type: getType(), interest: options.interest });
      return {
        answer: renderVisitReport(report, reportRequest ? '' : question),
        emptyReport: !report.companies.length,
      };
    }

    const favoriteAnswer = !action && !revision && answerFavorites(question, savedBooths);
    if (favoriteAnswer && !/추천|보고서/.test(compact)) return { answer: favoriteAnswer, choices: ['내가 찜한 부스는 어디야?', '찜은 어떻게 해?'] };
    const local = answerQuestion(question, { floors, type: getType(), floorId: getFloor(), previous });
    const { next, targeted } = recommendationOptions(question, options);
    const explicit = action === 'recommend' || /추천|관심.*(?:봐|보고|찾)|(?:직무|서비스|상품).*(?:보고싶|체험하고싶)|다음부스/.test(question.replace(/\s+/g, ''));
    const followUp = (recommending || /^(?:데이터|금융|보험|설계|로봇|일상|환경|에너지)$/.test(compact)) && targeted && !local.topic && !local.target;
    if (explicit || followUp) {
      let retry = false;
      if (action !== 'recommend' && await capabilities && !signal.aborted) {
        const remote = await guidePreferences(question, { signal });
        retry = remote.failed;
        if (!targeted && remote.preferences) Object.assign(next, remote.preferences);
      }
      options = next;
      recommending = true;
      return { ...recommendBooths(entries, record, options, getType()), retry };
    }
    if (local.target) previous = local.target;
    return guideReply(local, question, { enabled: local.topic && await capabilities, signal });
  }

  async function ask(value, action) {
    const question = value.trim();
    if (!question || pending || !dialog.open) return;
    const { signal } = session;
    pending = true;
    send.disabled = true;
    form.setAttribute('aria-busy', 'true');
    showPrompts();
    input.value = '';
    log.append(element('p', question, { className: 'robot-chat-question' }));
    const reply = robotReply('답변을 확인하는 중…');
    activeReply = reply;
    log.scrollTop = log.scrollHeight;
    try {
      const floors = await getCatalog();
      if (signal.aborted) return;
      if (!floors.length) throw Error('Catalog unavailable');
      const answer = await buildAnswer(question, action, floors, signal);
      if (signal.aborted) return;
      quickQuestions = answer.choices;
      reply.textContent = answer.answer;
      if (answer.cards?.length) addBoothCards(reply, answer.cards, favorites, item => {
        closeForRoute = item;
        dialog.close();
      });
      if (answer.emptyReport) reply.append(button('부스 찾기', () => void ask('부스 찾기', 'browse')));
      if (answer.share) addShareDraft(reply, exhibitionCatalog(floors), () => {
        const record = journal.read();
        record.favorites = new Set(exhibitionCatalog(floors).filter(item => favorites.has(item.floor.id, item)).map(item => item.company.id));
        return record;
      }, answer.share);
      if (answer.retry) {
        input.value = question;
        reply.append(element('p', 'AI에 잠시 연결되지 않아 확인된 전시 자료를 먼저 보여드렸어요.'), button('AI 다시 시도', () => void ask(question, action)));
      }
      if (answer.link) {
        reply.append(element('a', answer.link.label, {
          href: answer.link.url, target: '_blank', rel: 'noopener noreferrer',
        }));
      }
    } catch {
      if (!signal.aborted) {
        input.value = question;
        reply.textContent = '잠시 답변이 어려워요. 질문을 남겨 두었으니 다시 시도해 주세요.';
        reply.append(button('다시 시도', () => void ask(question, action)));
      }
    } finally {
      if (!signal.aborted) {
        resetPending();
        log.scrollTop = log.scrollHeight;
      }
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
    if (closeForRoute) {
      const destination = closeForRoute;
      closeForRoute = undefined;
      onRoute(destination);
    } else launcher.focus({ preventScroll: true });
  });

  return { dialog, launcher, open, setCharacter(next) {
    character = next;
    companion = true;
    title.textContent = next.name;
    for (const root of [launcher, header, log]) {
      for (const face of root.querySelectorAll('.robot-face')) face.replaceWith(robotFace(next));
    }
    toggle.hidden = false;
    updateToggle();
  }, refresh() { quickQuestions = undefined; showPrompts(); } };
}
