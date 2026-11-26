import { floorLabel, npcName } from './content/lobby.js';
import { findAnswer } from './content/templates.js';

const feedbackKey = 'ai-expo-feedback';
const transcripts = new Map();

export function element(tag, text, props = {}) {
  return Object.assign(document.createElement(tag), { textContent: text }, props);
}

export function button(text, action, props) {
  const node = element('button', text, { type: 'button', ...props });
  node.addEventListener('click', action);
  return node;
}

export function createDeck(floor, content, visitor, setLevel) {
  const deck = element('section', '', { className: 'exhibit-deck' });
  const switches = element('div', '', { className: 'deck-switches' });
  const modes = element('div', '', { className: 'row' });
  const options = element('div', '', { className: 'row' });
  const card = element('article', '');
  card.setAttribute('aria-live', 'polite');
  const navigation = element('div', '', { className: 'row deck-nav' });
  let mode = 'cards';
  let index = 0;
  let imageIndex = 0;
  let files;
  let listPending = false;
  let listFailed = false;
  const imageBase = '/api/cards/' + floor;
  const formats = { cards: '카드 보기', slides: '슬라이드 보기' };
  if (floor > 1) formats.images = '카드뉴스';
  const modeButtons = Object.entries(formats).map(([value, label]) =>
    [value, button(label, () => {
      mode = value;
      render();
      if (value === 'images' && !files) void loadImageList();
    })]);
  const levelButtons = Object.entries({ easy: '쉽게 보기', detail: '자세히 보기' }).map(([value, label]) =>
    [value, button(label, () => { setLevel(value === 'easy' ? 'intro' : 'detail'); render(); })]);
  function turnPage(step) {
    if (mode === 'images') imageIndex += step;
    else index += step;
    render();
  }
  const previous = button('이전', () => turnPage(-1));
  const next = button('다음', () => turnPage(1));
  const count = element('span', '');
  navigation.append(previous, count, next);

  async function loadImageList() {
    if (listPending) return;
    listPending = true;
    listFailed = false;
    render();
    try {
      const response = await fetch(imageBase, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Card list unavailable');
      files = (await response.json()).cards;
    } catch {
      listFailed = true;
    } finally {
      listPending = false;
      if (mode === 'images') render();
    }
  }

  function renderImage() {
    card.className = 'deck png-deck';
    const file = files?.[imageIndex];
    if (!file) {
      const message = listFailed ? '카드뉴스 목록을 불러오지 못했습니다.' : files ?
        '이 층에 등록된 카드뉴스가 없습니다.' : '카드뉴스 목록을 불러오는 중…';
      card.replaceChildren(element('p', message));
      if (listFailed) card.append(button('다시 시도', loadImageList));
      return;
    }

    const status = element('p', '이미지를 불러오는 중…');
    const image = element('img', '', {
      alt: floorLabel(floor) + ' 카드뉴스 ' + (imageIndex + 1) + '페이지',
      hidden: true, decoding: 'async', width: 1280, height: 720,
    });
    image.addEventListener('load', () => {
      status.hidden = true;
      image.hidden = false;
    }, { once: true });
    image.addEventListener('error', () => {
      status.textContent = '이 페이지의 이미지를 불러오지 못했습니다.';
      status.append(' ', button('다시 시도', renderImage));
    }, { once: true });
    card.replaceChildren(image, status);
    image.src = imageBase + '/' + encodeURIComponent(file);
  }

  function render() {
    const images = mode === 'images';
    const level = ['intro', 'concise'].includes(visitor.level) ? 'easy' : 'detail';
    if (images) {
      renderImage();
    } else {
      const page = content.cards[index];
      card.className = mode === 'slides' ? 'deck slide' : 'deck';
      card.replaceChildren(element('span', floorLabel(floor), { className: 'eyebrow' }),
        element('h3', page.title), element('p', page[level]));
    }
    const pages = images ? (files?.length ?? 0) : content.cards.length;
    const activeIndex = images ? imageIndex : index;
    options.hidden = images;
    navigation.hidden = pages === 0;
    count.textContent = (activeIndex + 1) + ' / ' + pages;
    previous.disabled = activeIndex === 0;
    next.disabled = activeIndex + 1 >= pages;
    for (const [value, node] of modeButtons) node.setAttribute('aria-pressed', mode === value);
    for (const [value, node] of levelButtons) node.setAttribute('aria-pressed', level === value);
  }
  modes.append(...modeButtons.map(([, node]) => node));
  options.append(...levelButtons.map(([, node]) => node));
  switches.append(modes, options);
  deck.append(switches, card, navigation);
  render();
  return deck;
}

function feedbackForm(floor, turn) {
  const area = element('div', '', { className: 'feedback' });
  if (turn.feedback) {
    area.append(element('small', '의견을 이 브라우저에 저장했습니다.'));
    return area;
  }
  const form = element('form', '', { hidden: true });
  const label = element('label', '답변에 대한 의견');
  const input = element('input', '', { required: true, maxLength: 300 });
  const status = element('small', '');
  status.setAttribute('role', 'status');
  const toggle = button('의견 제출', () => {
    form.hidden = !form.hidden;
    toggle.setAttribute('aria-expanded', !form.hidden);
    if (!form.hidden) input.focus();
  });
  toggle.setAttribute('aria-expanded', 'false');
  label.append(input);
  form.append(label, element('button', '의견 저장', { type: 'submit', className: 'primary' }), status);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const comment = input.value.trim();
    if (!comment) return;
    try {
      const records = JSON.parse(localStorage.getItem(feedbackKey) ?? '[]');
      records.push({ floor, question: turn.question, answer: turn.answer, comment });
      localStorage.setItem(feedbackKey, JSON.stringify(records));
      turn.feedback = comment;
      area.replaceChildren(element('small', '의견을 이 브라우저에 저장했습니다.'));
    } catch {
      status.textContent = '브라우저에 의견을 저장할 수 없습니다.';
    }
  });
  area.append(toggle, form);
  return area;
}

export function createChat(floor, content, visitor, signal) {
  if (!transcripts.has(floor)) transcripts.set(floor, []);
  const history = transcripts.get(floor);
  const chat = element('section', '', { className: 'chat' });
  const log = element('div', '', { className: 'chat-log' });
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', '안내 대화');
  const form = element('form', '', { className: 'chat-form' });
  const label = element('label', '질문 입력');
  const input = element('input', '', { required: true, maxLength: 500, placeholder: content.faq[0].question });
  label.append(input);
  form.append(label, element('button', '질문 보내기', { type: 'submit', className: 'primary' }));

  function appendTurn(turn) {
    const pair = element('div', '', { className: 'chat-turn' });
    const question = element('p', '', { className: 'my-question' });
    question.append(element('strong', '나'), element('span', turn.question));
    const reply = element('div', '', { className: 'npc-reply' });
    reply.append(element('strong', npcName(floor)), element('p', turn.answer), feedbackForm(floor, turn));
    if (turn.missing && content.aiEnabled) {
      const aiStatus = element('small', '');
      aiStatus.setAttribute('role', 'status');
      const ask = button('선택 기능 · 외부 AI에 질문 보내기', async () => {
        ask.disabled = true;
        try {
          const response = await fetch('/api/ask', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
            body: JSON.stringify({ floor, question: turn.question, purpose: visitor.purpose, level: visitor.level }),
          });
          const data = await response.json();
          if (!response.ok || !data.answer) throw Error(data.message);
          const aiTurn = { question: turn.question, answer: data.answer, ai: true };
          history.push(aiTurn);
          appendTurn(aiTurn);
          log.scrollTop = log.scrollHeight;
        } catch {
          if (!signal.aborted) aiStatus.textContent = '외부 AI 답변을 가져오지 못했습니다.';
        } finally {
          ask.disabled = false;
        }
      });
      reply.append(ask, aiStatus);
    }
    if (turn.ai) reply.firstChild.textContent = npcName(floor) + ' · 외부 AI';
    pair.append(question, reply);
    log.append(pair);
  }

  for (const turn of history) appendTurn(turn);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    const answer = findAnswer(content, question);
    const examples = content.faq.slice(0, 2).map((entry) => '“' + entry.question + '”').join(' / ');
    const turn = { question, answer: answer ?? '이 층의 안내 자료에서 답을 찾지 못했습니다. ' + examples + '처럼 질문해 보세요.', missing: !answer };
    history.push(turn);
    appendTurn(turn);
    log.scrollTop = log.scrollHeight;
    input.value = '';
    input.focus();
  });
  chat.append(element('h3', '안내 대화'), log, form);
  return chat;
}