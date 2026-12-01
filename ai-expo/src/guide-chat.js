import { button, element } from './exhibit.js';
import { answerQuestion } from './content/robot-guide.js';
import { followUpQuestions, initialQuestions, questionTopic, rememberQuestion, resolveFollowUp } from './content/chat-follow-ups.js';
import { robotFace } from './robot-adoption-ui.js';
import './guide-chat.css';

import { buildVisitReport, exhibitionCatalog, recommendationOptions, recommendBooths, renderVisitReport } from './content/personal-guide.js';
import { addBoothCards, addShareDraft } from './personal-chat-ui.js';
import { guideScope, classifyGuideQuestion } from './content/guide-synthesis.js';
import { endpoint, guideSynthesis } from './guide-provider.js';
import { answerFavorites } from './booth-favorites.js';

export function createGuideChat({ character, isCompanionHidden, setCompanionHidden, readFloors, getType, getFloor, journal, favorites, getFavorites, onRoute, onOpen, onClose }) {
  const dialog = element('dialog', '', { className: 'robot-chat' });
  dialog.setAttribute('aria-labelledby', 'robot-chat-title');
  const title = element('h2', character.name, { id: 'robot-chat-title' });
  const identity = element('div', '', { className: 'robot-chat-identity' });
  identity.append(title);
  const close = button('닫기', () => dialog.close());
  const header = element('header', '', { className: 'robot-chat-header' });
  const toggle = button('', () => {
    setCompanionHidden(!isCompanionHidden());
    updateToggle();
  }, { className: 'robot-chat-toggle' });
  function updateToggle() {
    const hidden = isCompanionHidden();
    toggle.setAttribute('aria-label', hidden ? '동행 로봇 표시' : '동행 로봇 숨기기');
    toggle.setAttribute('aria-pressed', String(hidden));
    toggle.title = toggle.getAttribute('aria-label');
  }
  toggle.append(robotFace(character));
  identity.prepend(toggle);
  header.append(identity, close);
  const tools = element('nav', '', { className: 'personal-tools' });
  tools.setAttribute('aria-label', '개인 관람 기능');
  for (const [icon, label, fullLabel, action] of [
    ['➜', '다음 부스', '다음 부스 추천', 'recommend'],
    ['⌕', '부스 찾기', '부스 찾기', 'browse'],
    ['▤', '관람 보고서', 'AI 관람 보고서 만들기', 'report'],
    ['◆', '방문 도장', '오늘 모은 방문 도장', 'stamps'],
    ['♥', '찜한 계열사', '내가 찜한 계열사', 'favorites'],
  ]) {
    const control = button('', () => void ask(fullLabel, action));
    control.setAttribute('aria-label', fullLabel);
    const glyph = element('span', icon, { className: 'personal-tool-icon' });
    glyph.setAttribute('aria-hidden', 'true');
    control.append(glyph, element('span', label));
    tools.append(control);
  }
  const prompts = element('div', '', { className: 'robot-chat-prompts' });
  prompts.setAttribute('role', 'group');
  prompts.setAttribute('aria-label', '추천 질문');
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
  dialog.append(header, tools, log, prompts, form);
  const launcher = button('', () => open(), { className: 'robot-chat-launch personal-launch' });
  launcher.setAttribute('aria-label', 'AI 동행');
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.append(robotFace(character), element('span', 'AI 동행'));

  let previous;
  let previousGuideQuestion = '';
  let previousAiAnswer = '';
  let catalog;
  let capabilities;
  let session;
  let pending = false;
  let composing = false;
  let quickQuestions = initialQuestions;
  let topicContext;
  const answeredQuestions = new Set();
  let activeReply;
  let companion = false;
  let closeForRoute;
  let options = {};
  let recommending = false;
  let report;

  function showPrompts() {
    prompts.replaceChildren(...quickQuestions.map(question => button(question, () => {
      input.value = question;
      input.focus();
      input.setSelectionRange(question.length, question.length);
    }, { disabled: pending, className: 'robot-question-chip' })));
    prompts.hidden = quickQuestions.length === 0;
  }

  function getCatalog() {
    catalog ??= readFloors().catch(error => { catalog = undefined; throw error; });
    return catalog;
  }

  function open(action) {
    if (session || !onOpen()) return;
    session = new AbortController();

    capabilities = fetch(endpoint, { signal: AbortSignal.timeout(2500) })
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
    const entries = exhibitionCatalog(floors, getType());
    const record = journal.read();
    const priorQuestion = previousGuideQuestion;
    const route = action ? null : classifyGuideQuestion(question, floors, priorQuestion);
    const useSynthesis = route === 'guide';
    if (route === 'outside') return answerQuestion(question, { floors, type: getType(), floorId: getFloor(), previous });
    if (!action && guideScope(question, floors)) previousGuideQuestion = question;
    const savedBooths = getFavorites();
    record.favorites = new Set(entries.filter(item => savedBooths.some(saved => saved.id === item.id && saved.floorId === item.floor.id)).map(item => item.company.id));
    if (action === 'saved-list') return { answer: savedBooths.length ? '찜한 부스에서 다시 보고 싶은 곳을 골라 보세요.' : '아직 찜한 부스가 없어요.', cards: entries.filter(item => favorites.has(item.floor.id, item)), browse: true };
    if (action === 'browse') return { browse: true, answer: '어느 층을 둘러보고 싶으세요? 층을 고르면 부스 목록을 보여드릴게요.', cards: entries };
    const share = action === 'stamps' || action === 'favorites' ? action : /공유|초안|인스타/.test(compact) ? /도장/.test(compact) ? 'stamps' : /찜/.test(compact) ? 'favorites' : undefined : undefined;
    if (share) return { answer: '어디에 공유하고 싶으세요? 형식을 고르면 초안을 보여드릴게요.', share };
    const reportRequest = action === 'report' || /보고서.*(?:만들|생성|정리)|관람보고서/.test(compact);
    const revision = report && !useSynthesis && /쉽게|짧게|간단|비교|차이|다시|수정|요약|자세히/.test(question) &&
      !/추천|엘베|엘리베이터/.test(question);
    if (reportRequest || revision) {
      if (reportRequest) report = buildVisitReport(entries, record, { type: getType(), interest: options.interest });
      return {
        answer: renderVisitReport(report, reportRequest ? '' : question),
        emptyReport: !report.companies.length,
      };
    }

    const favoriteAnswer = !action && !revision && answerFavorites(question, savedBooths);
    if (favoriteAnswer && !/추천|보고서/.test(compact)) return { browse: true, cards: /어디|목록|보여/.test(compact) ? entries.filter(item => favorites.has(item.floor.id, item)) : [], answer: /어디|목록|보여/.test(compact) && savedBooths.length ? '찜한 부스 목록을 보여드릴게요.' : favoriteAnswer, choices: ['내가 찜한 부스는 어디야?', '찜은 어떻게 해?'] };
    const local = answerQuestion(question, { floors, type: getType(), floorId: getFloor(), previous });
    if (useSynthesis && !(await capabilities)) return { ...local, source: 'local' };
    if (useSynthesis && !signal.aborted) {
      if (local.target) previous = local.target;
      const answer = await guideSynthesis(local, question,
        { previousQuestion: priorQuestion, previousAnswer: previousAiAnswer, type: getType(), signal });
      if (answer.source === 'ai') previousAiAnswer = answer.answer;
      return answer;
    }
    const { next, targeted } = recommendationOptions(question, options);
    const explicit = action === 'recommend' || /추천|관심.*(?:봐|보고|찾)|(?:직무|서비스|상품).*(?:보고싶|체험하고싶)|다음부스/.test(question.replace(/\s+/g, ''));
    const followUp = (recommending || /^(?:데이터|금융|보험|설계|로봇|일상|환경|에너지)$/.test(compact)) && targeted && !local.topic && !local.target;
    if (explicit || followUp) {
      options = next;
      recommending = true;
      return recommendBooths(entries, record, options, getType());
    }
    if (local.target) previous = local.target;
    if (!action && /이 질문에는 답변하기 어려워요/.test(local.answer)) {
      return { answer: route === 'clarify'
        ? '전시에서 어떤 점이 궁금하세요? 공간 소개, 층별 부스, 입장권 중에서 골라 주셔도 좋아요.'
        : '현재 전시 자료에서 그 내용을 확인하기 어려워요. 어떤 부스나 기능을 말씀하시는지 알려주시겠어요?',
        choices: ['이 공간을 간단히 설명해 주세요', '각 층에는 무엇이 있나요?', '입장권은 어디서 받나요?'] };
    }
    return local;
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
      const resolved = action ? { question } : resolveFollowUp(question, topicContext);
      const answer = resolved.choices
        ? { answer: '어떤 이용 방법이 궁금하세요? 아래에서 골라 보셔도 좋아요.', choices: resolved.choices }
        : await buildAnswer(resolved.question, action, floors, signal);
      if (signal.aborted) return;
      const context = questionTopic(resolved.question ?? question, answer);
      topicContext = context;
      rememberQuestion(answeredQuestions, resolved.question ?? question, context);
      try {
        quickQuestions = followUpQuestions(context, { answered: answeredQuestions, choices: answer.choices, floors });
      } catch {
        quickQuestions = [];
      }
      reply.textContent = answer.answer;
      if (answer.source === 'local') reply.append(element('p', '기본 전시 안내 · AI 연결을 사용할 수 없습니다.'));
      if (answer.cards?.length) addBoothCards(reply, answer.cards, favorites, item => {
        closeForRoute = item;
        dialog.close();
      }, { directory: answer.browse });
      if (answer.emptyReport) reply.append(button('부스 찾기', () => void ask('부스 찾기', 'browse')));
      if (answer.share === 'favorites') reply.append(button('찜한 부스 목록 보기', () => void ask('찜한 부스 목록', 'saved-list')));
      if (answer.share) addShareDraft(reply, exhibitionCatalog(floors, getType()), () => {
        const record = journal.read();
        record.favorites = new Set(exhibitionCatalog(floors, getType()).filter(item => favorites.has(item.floor.id, item)).map(item => item.company.id));
        return record;
      }, answer.share);
      if (answer.retry) {
        input.value = question;
        reply.append(element('p', '질문을 입력창에 남겨 두었어요.'), button('AI 다시 시도', () => void ask(question, action)));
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
  }, refresh() { showPrompts(); } };
}
