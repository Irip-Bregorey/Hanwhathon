import { button, element } from './exhibit.js';
import { consultationProfile, generatedTopics } from './insurance-consultation.js';

const roleGuide = 'https://stat.yonsei.ac.kr/stat/board/job.do?articleNo=48266&attachNo=34916&mode=download';
const companyGuide = 'https://www.hanwha.com/companies/hanwha-insurance.do';
const esgGuide = 'https://www.hanwha.co.kr/assets/data/philosophy/Hanwha_General_Insurance_Sustainability_Report_2025.pdf';
const peerGuide = 'https://www.samsungfire.com/v2/html/company/08/M_080_020_001.html';
const sources = {
  hanwha: ['한화손보 과거 신입 직무 안내', roleGuide],
  company: ['한화그룹 계열사 소개', companyGuide],
  esg: ['한화손보 2025 지속가능경영보고서', esgGuide],
  peer: ['삼성화재 직무 소개', peerGuide],
};

const topics = [
  ['한화손보는 어떤 회사예요?', '회사 소개', [
    ['한화손보, 기업의 위험도 다룹니다', '한화손보는 장기·자동차·일반보험을 다루는 손해보험사입니다. 기업보험에 관심 있다면 일반보험에서 어떤 위험을 다루는지부터 살펴보세요.', ['장기보험', '자동차보험', '일반보험'], 'company'],
    ['기업보험을 볼 때 던질 질문', '사업을 멈추게 할 수 있는 사고는 무엇일까요? 업종과 사업장에 따라 위험이 어떻게 달라지는지 생각해보면 인수심사와 연결됩니다.', ['업종', '사업장', '위험'], 'esg'],
  ]],
  ['기업보험에서는 어떤 사업을 하나요?', '사업 분야', [
    ['공장, 화물, 사업장의 위험', '한화손보 지속가능경영보고서는 화재·해상·특종보험을 사업 영역으로 소개합니다. 기업마다 사업장과 운송 방식이 다르므로 심사에서 확인할 정보도 달라질 수 있습니다.', ['화재', '해상', '특종'], 'esg'],
    ['하나의 사업장을 읽는 세 가지 질문', '학습 예시입니다. 공장이라면 무엇을 생산하는지, 사고가 발생했을 때 어디까지 손실이 이어지는지, 위험을 줄이는 조치가 무엇인지 정리해 보세요.', ['위험 대상', '손실 범위', '안전 조치'], 'esg'],
  ]],
  ['언더라이터는 실제로 무슨 일을 해요?', '직무와 실제 업무', [
    ['위험을 읽고, 인수 조건을 판단합니다', '한화손보의 과거 직무 안내에서 일반보험 언더라이터는 계약을 심사해 인수 여부와 조건을 판단하고, 재보험 방식도 검토합니다.', ['위험 정보 파악', '인수 여부 판단', '조건·재보험 검토'], 'hanwha'],
    ['컴퓨터 전공이라면, 심사 근거부터 구조화해 보세요', '학습 예시입니다. 가상의 공장 자료에서 업종·시설·사고 이력을 표로 만들고, 확인된 사실과 누락된 데이터를 구분해 보세요. 마지막으로 판단 전에 필요한 추가 질문을 세 개 적어 보세요.', ['입력 항목 정의', '누락값 표시', '추가 확인 요청'], 'hanwha'],
    ['인수심사와 계약관리의 경계', '삼성화재는 계약심사에 인수 결정과 손해율 관리를, 계약보전관리에는 청약 절차와 계약시스템 관리를 소개합니다. 채용 자료에서 어느 단계의 일을 맡는지 비교해 보세요.', ['경쟁사 사례', '인수심사', '계약시스템'], 'peer'],
  ]],
  ['현직자의 이야기도 들을 수 있나요?', '현업의 목소리', [
    ['기업보험 현직자에게 묻고 싶은 것', '이 샘플에는 검증된 기업보험 언더라이터 인터뷰가 아직 없습니다. 실제 상담에서는 경험담의 출처와 시점을 함께 보여줄 수 있습니다.', ['자료 확인 중'], null],
    ['상담에서 물어볼 질문 세 가지', '첫 심사에서 실수가 나기 쉬운 부분은 무엇인가요? 위험 정보가 부족할 때는 누구에게 무엇을 요청하나요? 검토 의견을 공유할 때 가장 중요하게 남기는 근거는 무엇인가요?', ['실수', '협업', '판단 근거'], null],
  ]],
  ['컴퓨터 전공으로 어떻게 준비하면 좋을까요?', '업무에 필요한 역량', [
    ['데이터 처리에서 위험 설명까지', '한화손보의 과거 안내는 일반보험 약관 기초, 위험 평가와 분석, 의사소통을 관련 역량으로 제시합니다. 컴퓨터 전공에서 배운 데이터 정리 역량을 근거가 명확한 설명으로 연결해 보세요.', ['약관 읽기', '위험 분석', '판단 설명'], 'hanwha'],
    ['한 장짜리 모의 심사 메모', '학습 예시입니다. 가상 사업장 하나를 고르고, 확인한 사실·자료의 한계·추가 질문을 한 장에 요약하세요. 결론을 내리기 전에 어떤 정보가 더 필요한지 설명하면 좋습니다.', ['확인한 사실', '자료의 한계', '추가 질문'], null],
  ]],
  ['요즘 인수심사에서 뭘 눈여겨봐야 해요?', '직무 관련 트렌드', [
    ['AI가 심사 업무에 들어오면', '삼성화재는 공식 직무 소개에서 계약심사와 청구서류 인식 등을 AI 활용 사례로 듭니다. 한화손보의 도입 현황과는 별개인 업계 비교 사례입니다.', ['계약심사', '문서 인식', 'AI 활용'], 'peer'],
    ['자동으로 읽은 자료를 어떻게 검증할까요?', '학습 예시입니다. 문서에서 시설 정보를 자동으로 추출했다면, 원문 위치와 누락 항목을 함께 남겨 사람이 다시 확인할 수 있도록 설계해 보세요.', ['원문 위치', '누락 알림', '검토 기록'], null],
  ]],
];

const keywords = ['COMPANY', 'BUSINESS', 'JOB ROLE', 'INTERVIEW', 'SKILLS', 'TRENDS'];
const underwritingPages = [
  ['위험을 읽고, 인수 조건을 판단합니다', [
    ['01', '사업장 파악', '업종과 보험 대상의 위험을 확인합니다.'],
    ['02', '인수 검토', '추가 정보가 필요한지 확인하고 인수 여부를 검토합니다.'],
    ['03', '조건 검토', '인수 조건과 요율을 검토합니다.'],
    ['04', '재보험 검토', '위험을 나눌 방법을 검토합니다.'],
  ]],
  ['인수심사와 계약관리의 경계', [
    ['계약심사', '위험 검토', '계약 대상의 위험을 살핍니다.'],
    ['계약심사', '인수 결정', '인수 후 손해율 관리도 업무에 포함됩니다.'],
    ['계약관리', '청약 절차', '신계약의 청약 절차를 관리합니다.'],
    ['계약관리', '시스템', '신상품이나 제도 적용을 위한 시스템을 관리합니다.'],
  ]],
  ['컴퓨터 전공이라면, 심사 근거부터 구조화해 보세요', [
    ['01', '입력 항목 정의', '업종·시설·사고 이력을 공통 항목으로 정리합니다.'],
    ['02', '누락값 표시', '확인된 사실과 미제출 항목을 구분합니다.'],
    ['03', '근거 연결', '검토자가 원문을 다시 찾을 수 있도록 위치를 기록합니다.'],
    ['04', '추가 확인 요청', '판단 전에 받아야 할 자료를 요청합니다.'],
  ]],
  ['모의 심사 메모에 판단 근거를 남겨 보세요', [
    ['01', '사실', '사업장 자료에서 확인된 문장만 옮깁니다.'],
    ['02', '판단', '학습 예시입니다. 우선 검토할 위험과 이유를 적습니다.'],
    ['03', '한계', '확인되지 않은 부분과 후속 질문을 남깁니다.'],
    ['04', '산출물', '검토자가 이어서 볼 수 있는 한 장짜리 메모를 완성합니다.'],
  ]],
  ['지원 전에 확인할 질문을 정리해 보세요', [
    ['자료', '최근 공식 공고', '해당 공고가 다루는 보험 분야와 담당 업무를 확인합니다.'],
    ['업무 범위', '인수심사와 인수기획', '개별 계약 판단과 기준·시스템 개선 업무를 구분해 봅니다.'],
    ['포트폴리오', '모의 심사 메모', '확인한 사실과 추정, 추가 확인 항목을 명확히 표시합니다.'],
  ]],
];

const pad = value => String(value).padStart(2, '0');
const sampleContext = { ...consultationProfile({}, 'underwriter'), company: '한화손해보험' };
const topicIds = [...generatedTopics.slice(0, 3), 'employeeVoice', ...generatedTopics.slice(3)];
const generalQuestions = ['회사를 소개해 주세요.', '어떤 사업을 하나요?', '관심 있는 직무는 무슨 일을 하나요?',
  '현직자의 이야기도 들을 수 있나요?', '어떤 역량을 준비하면 좋을까요?', '요즘 어떤 변화를 눈여겨봐야 하나요?'];

export function createConsultationPreparation({ prepare, signal, context = sampleContext, fallback }) {
  const root = element('section', '', { className: 'consultation-preview' });
  const loading = element('div', '', { className: 'consultation-preparing' });
  const status = element('div', '');
  status.setAttribute('role', 'status');
  const title = element('h3', '', { tabIndex: -1 });
  const guidance = element('p', '');
  status.append(title, guidance);
  const profile = element('ul', '', { className: 'consultation-preparing-profile' });
  profile.setAttribute('aria-label', '상담에 반영하는 정보');
  profile.append(...context.labels.map(value => element('li', value)));

  const skeleton = element('div', '', { className: 'consultation-skeleton' });
  skeleton.setAttribute('aria-hidden', 'true');
  skeleton.append(element('span', ''), element('span', ''), element('span', ''));
  const retry = button('다시 준비하기', () => void load(true));
  const actions = element('div', '', { className: 'row' });
  actions.append(retry);
  if (fallback) actions.append(button('기본 부스 자료 보기', fallback));
  actions.hidden = true;
  loading.append(status, profile, skeleton, actions);
  root.append(loading);
  void load();
  return root;

  async function load(refocus = false) {
    title.textContent = '당신을 위한 AI 맞춤형 취업 상담을 준비 중입니다';
    guidance.textContent = context === sampleContext
      ? '컴퓨터 전공에서 배운 내용이 기업보험 언더라이터 업무에 어떻게 쓰이는지 보여드릴게요.'
      : context.company + '의 사업과 직무 자료에서 관심 분야에 맞는 내용을 고르고 있어요.';
    skeleton.hidden = false;
    actions.hidden = true;
    if (refocus) title.focus();
    try {
      const consultation = await prepare({ signal });
      if (signal.aborted) return;
      const shouldFocus = loading.contains(document.activeElement);
      root.replaceWith(consultation);
      if (shouldFocus) consultation.querySelector('button')?.focus();
    } catch {
      if (signal.aborted) return;
      title.textContent = '맞춤 상담을 준비하지 못했어요';
      guidance.textContent = '잠시 후 다시 시도해 주세요.';
      skeleton.hidden = true;
      actions.hidden = false;
    }
  }
}

function cover(theme, keyword, total, context) {
  const page = element('div', '', { className: 'report-cover' });
  const left = element('section', '', { className: 'report-cover-left' });
  const title = element('h3', context.company, { tabIndex: -1 });
  title.append(element('span', theme));
  left.append(element('p', context.company, { className: 'report-brand' }),
    element('p', 'FOR JOB SEEKERS', { className: 'report-eyebrow' }), title,
    element('p', context === sampleContext
      ? '컴퓨터 전공에서 익힌 데이터 사고를 기업보험의 위험 판단과 연결합니다.'
      : context.company + '의 공개 자료를 바탕으로 관심 분야를 살펴봅니다.', { className: 'report-lead' }));
  const facts = element('div', '', { className: 'report-cover-facts' });
  facts.append(...context.labels.slice(0, 3).map(label => element('span', label)));
  left.append(facts);
  const right = element('section', '', { className: 'report-cover-right' });
  right.append(element('p', `CAREER GUIDE · 01 / ${pad(total)}`, { className: 'report-cover-page' }),
    element('p', keyword, { className: 'report-cover-keyword' }),
    element('p', 'CAREER GUIDE', { className: 'report-cover-sub' }),
    element('p', context.labels.slice(0, 3).join(' · '), { className: 'report-cover-meta' }));
  page.append(left, right);
  return page;
}

function renderRows(rows) {
  const list = element('div', '', { className: 'report-rows' });
  for (const [number, title, description] of rows) {
    const row = element('div', '', { className: 'report-row' });
    row.append(element('span', number), element('strong', title), element('p', description));
    list.append(row);
  }
  return list;
}

function reportBody({ title, text, tags, source, citations, page, total, theme, keyword, layout, rows, context }) {
  const report = element('div', '', { className: `report-body report-${layout}` });
  if (layout === 'detail' && page % 2) report.classList.add('report-detail-alternate');
  const header = element('header', '', { className: 'report-header' });
  const heading = element('h3', title, { tabIndex: -1 });
  const meta = element('p', context?.sectors[0] || context?.company, { className: 'report-meta' });
  meta.append(element('span', context?.roles[0] ?? context?.depth ?? '직무 탐색'));
  header.append(element('span', `${pad(page)} - ${keyword}`, { className: 'report-eyebrow' }), heading, meta);
  const main = element('div', '', { className: 'report-content' });
  if (layout === 'compare') {
    const pair = element('div', '', { className: 'report-pair' });
    const panels = ['계약심사', '계약관리'].map((label, index) => {
      const panel = element('section', '', { className: index ? 'report-dark' : 'report-light' });
      panel.append(element('h4', label), renderRows(rows.filter(row => row[0] === label).map(row => ['', ...row.slice(1)])));
      return panel;
    });
    pair.append(panels[0], element('span', '→', { className: 'report-connector' }), panels[1]);
    main.append(pair, element('p', text, { className: 'report-strip' }));
  } else if (layout === 'table') {
    const table = element('div', '', { className: 'report-table' });
    table.append(renderRows([['구분', '확인 항목', '살펴볼 점'], ...rows]));
    main.append(table, element('p', text, { className: 'report-strip report-dark' }));
  } else if (layout === 'overview') {
    const photo = element('figure', '', { className: 'report-photo' });
    photo.append(element('img', '', { src: '/floors/4f/consultation-industrial.webp', alt: '가상의 제조 시설 내부' }),
      element('figcaption', '기업보험 위험을 살펴볼 가상의 제조 시설'));
    const overview = element('section', '', { className: 'report-details' });
    for (const [value, label, description] of [
      ['인수', '보험사가 맡을 위험인지 검토', '대상과 사업장 정보를 파악하고 인수 조건을 살핍니다.'],
      ['재보험', '위험을 나누는 방식 검토', '과거 직무 안내는 재보험 방법 검토도 업무에 포함합니다.'],
    ]) {
      const card = element('div', '', { className: 'report-overview-card' });
      const explanation = element('div', '');
      explanation.append(element('strong', label), element('p', description));
      card.append(element('span', value), explanation);
      overview.append(card);
    }
    const flow = element('div', '', { className: 'report-flow' });
    for (const [number, title, description] of rows) {
      const step = element('div', '');
      step.append(element('span', number), element('strong', title), element('p', description));
      flow.append(step);
    }
    overview.append(element('span', 'REVIEW FLOW', { className: 'report-eyebrow' }), flow,
      element('p', text, { className: 'report-strip report-overview-summary' }));
    main.append(photo, overview);
  } else {
    const feature = element('section', '', { className: 'report-side report-dark' });
    feature.append(element('span', theme, { className: 'report-eyebrow' }),
      element('strong', keyword, { className: 'report-side-keyword' }), element('p', text));
    const details = element('section', '', { className: 'report-details' });
    details.append(element('span', layout === 'overview' ? 'WORKFLOW' : 'KEY POINTS', { className: 'report-eyebrow' }), renderRows(rows));
    if (tags.length) details.append(element('p', tags.join('  ·  '), { className: 'report-strip' }));
    main.append(feature, details);
  }
  const footer = element('footer', '', { className: 'report-footer' });
  const note = source ? element('a', sources[source][0] + ' ↗', {
    href: sources[source][1], target: '_blank', rel: 'noopener noreferrer',
  }) : element('span', context.company + ' · 직무 상담');
  const count = element('span', `${pad(page)} / `);
  count.append(element('b', pad(total)));
  if (citations?.length) {
    const links = element('span', '');
    links.append(...citations.map(({ label, url }, index) => element('a', `출처 ${index + 1} ↗  `, {
      title: label, href: url, target: '_blank', rel: 'noopener noreferrer',
    })));
    footer.append(links, count);
  } else footer.append(note, count);
  report.append(header, main, footer);
  return report;
}

export function createConsultationPreview({ context = sampleContext, generated } = {}) {
  const root = element('section', '', { className: 'consultation-preview' });
  const chat = element('div', '', { className: 'consultation-chat' });
  const profile = element('p', context.labels.join('  ·  ') || context.depth, { className: 'consultation-profile' });
  const prompt = element('h3', context.company + '에서 어떤 일이 궁금하세요?');
  const guidance = element('p', generated
    ? '입장권의 관심 정보를 바탕으로 맞춤 자료를 준비했어요. 궁금한 주제를 골라 보세요.'
    : '기업보험과 언더라이팅에 관심 있으시군요. 궁금한 것부터 하나씩 같이 볼까요?');
  const reply = element('div', '', { className: 'consultation-reply' });
  const menu = element('div', '', { className: 'consultation-menu' });
  menu.setAttribute('aria-label', '상담원에게 보낼 질문');
  reply.append(prompt, guidance);
  chat.append(profile, reply, menu);

  const article = element('article', '', { className: 'consultation-slide', hidden: true });
  const viewport = element('div', '', { className: 'consultation-slide-viewport' });
  const navigation = element('nav', '', { className: 'consultation-slide-nav' });
  const count = element('span', '');
  count.setAttribute('aria-live', 'polite');
  navigation.setAttribute('aria-label', '슬라이드 이동');
  let activeDeck;
  let page = 0;
  const previous = button('이전', () => renderPage(page - 1));
  const next = button('다음 →', () => {
    if (page + 1 === activeDeck.total) showChat();
    else renderPage(page + 1);
  });
  navigation.append(button('← 상담으로 돌아가기', showChat), previous, count, next);
  article.append(viewport, navigation);
  article.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!offset || page + offset < 0 || page + offset >= activeDeck.total) return;
    event.preventDefault();
    renderPage(page + offset);
  });
  const choices = topics.map(([question], index) => button(context === sampleContext ? question : generalQuestions[index], () => openDeck(index), { className: 'consultation-topic' }));
  menu.append(...choices);
  root.append(chat, article);

  function showChat() {
    const selected = activeDeck.topicIndex;
    prompt.textContent = '이런 것도 같이 알아볼까요?';
    guidance.textContent = '궁금한 주제를 골라 상담을 이어갈 수 있어요.';
    article.hidden = true;
    chat.hidden = false;

    choices[selected].focus();
  }

  function openDeck(topicIndex) {
    const topic = topicIds[topicIndex];
    const custom = generated?.[topic];
    const voice = generated && topic === 'employeeVoice';
    activeDeck = { topicIndex, custom, voice, total: custom?.preparation ? 3 : custom || voice ? 2
      : topicIndex === 2 ? underwritingPages.length + 1 : topics[topicIndex][2].length + 1 };
    renderPage(0);
    chat.hidden = true;
    article.hidden = false;
    viewport.scrollTop = 0;
    viewport.scrollLeft = 0;
    next.focus();
  }

  function renderPage(index) {
    const { total } = activeDeck;
    if (index < 0 || index >= total) return;
    viewport.replaceChildren(slideFrame(index));
    page = index;
    viewport.scrollTop = 0;
    viewport.scrollLeft = 0;
    count.textContent = `${page + 1} / ${total}`;
    next.textContent = page + 1 === total ? '읽기 완료' : '다음 →';
    if (page === 0 && document.activeElement === previous) next.focus();
    previous.disabled = page === 0;
  }

  function slideFrame(page) {
    const { topicIndex, total, custom, voice } = activeDeck;
    const [, theme, slides] = topics[topicIndex];
    const keyword = topicIndex === 2 && context.roles[0] === '언더라이터' ? 'UNDERWRITE' : keywords[topicIndex];
    const frame = element('div', '', { className: 'report-frame' });
    if (page === 0) {
      frame.append(cover(theme, keyword, total, context));
      return frame;
    }

    const meta = { page: page + 1, total, theme, keyword, context };
    const bodyIndex = page - 1;
    if (custom?.preparation && page === 2) {
      const { reason, action, deliverable, source } = custom.preparation;
      frame.append(reportBody({ ...meta, title: '나에게 맞는 준비 과제',
        text: reason, tags: ['학습용 제안'], citations: [source], layout: 'detail',
        rows: [['01', '지금 해볼 일', action], ['02', '완성할 결과물', deliverable]],
      }));
    } else if (custom) {
      const rows = custom.points.map(([label, description], index) => [pad(index + 1), label, description]);
      frame.append(reportBody({ ...meta, title: custom.title, text: custom.summary,
        tags: [], rows, citations: custom.sources, layout: topicIds[topicIndex] === 'skills' ? 'table' : 'detail' }));
    } else if (voice) {
      frame.append(reportBody({ ...meta, title: '현직자에게 무엇을 물어볼까요?',
        text: '현재 상담에 제공할 수 있는 이 직무의 검증된 인터뷰가 없습니다. 아래 질문을 현직자와 대화할 때 활용해 보세요.',
        tags: [], rows: [
          ['01', '실제 업무', '입사 초기에 어떤 자료를 받아 어떤 결과물을 만들었나요?'],
          ['02', '협업', '판단에 필요한 정보가 부족할 때 누구와 확인하나요?'],
        ], layout: 'detail' }));
    } else if (topicIndex === 2) {
      const [title, rows] = underwritingPages[bodyIndex];
      const underwritingText = [slides[0][1], slides[2][1], slides[1][1],
        '학습용 결과물입니다. 데이터 구조를 정리한 뒤 가상의 심사 메모로 연결합니다.',
        '연습한 내용을 최근 공고의 담당 업무와 연결해 설명해 보세요.'];
      frame.append(reportBody({
        ...meta, title, rows, text: underwritingText[bodyIndex], tags: [],
        source: ['hanwha', 'peer', null, null, null][bodyIndex],
        layout: ['overview', 'compare', 'detail', 'detail', 'table'][bodyIndex],
      }));
    } else {
      const [title, text, tags, source] = slides[bodyIndex];
      const rows = tags.map((tag, index) => [pad(index + 1), tag, '']);
      frame.append(reportBody({ ...meta, title, text, tags, source, rows, layout: 'detail' }));
    }
    return frame;
  }

  return root;
}
