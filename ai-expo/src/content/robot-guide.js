import { receptionTicketTypes, visitorTypes } from '../visitor-ticket.js';

export const ticketHelp = '접속하면 1F 리셉션으로 자동 이동해 관심 정보와 설명 깊이를 설정하고 입장권을 발급받을 수 있어요. 이후 리셉션의 입장권 발급 탭에서 설정을 변경할 수 있어요. 층별 안내도는 엘리베이터 옆 안내도 부스나 오른쪽 아래 지도 버튼에서 확인하세요.';
const elevatorHelp = '엘리베이터 문 바로 앞으로 가세요. 화면 가운데 ‘다른 층으로 이동하시겠습니까?’가 뜨면 ‘예’를 눌러 탑승하세요. 탑승을 마치면 이동할 층을 고를 수 있어요.';
const boothHelp = '부스에 가까이 가서 멈추세요. 착석 안내가 뜨는 부스에서는 ‘착석하기’를 누르면 소개자료가 열려요. 착석 안내가 없는 부스는 가까이에서 ‘부스 보기’ 또는 E 키를 사용하세요.';

const elevatorSources = ['config/floor-contract.json', 'ai-expo/src/shell.js'];
const topics = [
  { id: 'elevator-location', answer: '엘리베이터는 전시장 오른쪽 뒤편에 있어요. 문 위에 현재 층과 ‘엘리베이터’가 적힌 표지판을 찾으세요.', sources: elevatorSources },
  { id: 'elevator', answer: elevatorHelp, sources: elevatorSources },
  { id: 'elevator-problem', answer: '이동 확인창이 보이지 않으면 엘리베이터 문 바로 앞으로 가세요. ‘아니오’를 눌렀다면 잠시 문 앞에서 벗어났다가 다시 다가오세요. 이동 실패 메시지가 나오면 목적지를 다시 선택해 보세요.', sources: elevatorSources },
  { id: 'ballpark', answer: '1F Hanwha Playground에서 ‘야외 야구장’ 포털을 이용해 보세요. 야구장에서 1F로 돌아올 때는 ‘Hanwha Playground 복귀’ 포털을 이용하시면 돼요.', sources: ['ai-expo/src/floors/1f/exhibition.js', 'ai-expo/src/floors/1f/eagles-park.js'] },
  { id: 'adoption', answer: '1F에서 엘리베이터를 정면으로 볼 때 왼쪽에 있는 동행 로봇 분양소로 가세요. 가까이에서 ‘분양받기’를 누르고 로봇 한 대를 골라 ‘분양 확정’을 누르세요.', sources: ['ai-expo/src/floors/1f/robot-adoption.js'] },
  { id: 'robot-hide', answer: '오른쪽 아래 로봇 얼굴을 눌러 채팅창을 열고 ‘동행 로봇 숨기기’를 누르세요. 채팅은 계속 사용할 수 있어요.', sources: ['ai-expo/src/guide-chat.js'] },
  { id: 'robot-show', answer: '채팅창에서 ‘동행 로봇 표시’를 누르세요. 로봇이 지금 있는 위치 근처에서 다시 따라와요.', sources: ['ai-expo/src/guide-chat.js'] },
  { id: 'start', answer: ticketHelp + ' 엘리베이터로 산업 존을 둘러보거나 같은 층의 포토부스로 이동하세요.', sources: ['ai-expo/src/shell.js'] },
  { id: 'controls', answer: 'PC에서는 바닥 클릭으로 이동, 드래그로 시점 회전, 휠로 확대·축소해요. 모바일에서는 바닥을 탭해 이동하고 한 손가락을 드래그해 시점을 돌려요. 시설 이용은 화면 버튼을 누르세요. 핀치 확대와 WASD 이동은 이 탐험 화면에서 지원하지 않아요.', sources: ['ai-expo/src/world.js'] },
  { id: 'booth', answer: boothHelp + ' 앉은 직후에는 소개자료가 열릴 때까지 잠시 기다리세요.', sources: ['ai-expo/src/shell.js', 'ai-expo/src/world.js'] },
  { id: 'slides', answer: '소개자료의 목차에서 원하는 장을 누르세요. 아래 ‘이전’과 ‘다음’으로 한 장씩 이동하고, 화면에 표시된 공식 자료 링크에서 출처를 확인할 수 있어요.', sources: ['ai-expo/src/booth-presentation.js'] },
  { id: 'events', answer: '부스 목차의 ‘체험’ 또는 이벤트 장을 열고 화면의 목표와 버튼을 확인하세요. 2F와 3F는 체험 링크로 새 탭이 열려요. 5F 한화비전·한화로보틱스는 부스 안에서 진행하며 ‘다시 시작’과 ‘부스로 돌아가기’를 쓸 수 있어요. 4F 한화손해보험에는 시연용 럭키드로우가 있고, 옥상에는 불꽃놀이와 발사쇼 관람이 있어요.', sources: ['Events.md', 'docs/booths/2f/events.md', 'docs/booths/roof/launch.md', 'ai-expo/src/floors/5f/activities.js'] },
  { id: 'group', answer: '한화그룹은 1952년에 출범했어요. 이 전시에서는 우주항공·방산, 에너지·해양·소재, 금융, 테크·라이프 분야를 살펴봐요. 1F 리셉션 소개자료에서 사업 분야를 확인할 수 있어요.', sources: ['README.md', 'docs/booths/1f/reception.md'], link: { label: '한화그룹 기업 소개', url: 'https://www.hanwha.co.kr/company/introduce.do' } },
];
const topicPatterns = [
  ['ballpark', /야구장|이글스파크|이글스야구/],
  ['robot-show', /^(?:다시보이게|다시표시|다시보려면)|(?:동행|옆에)?로봇.*(?:다시보|표시|나오게)/],
  ['robot-hide', /(?:동행|옆에)?로봇.*(?:숨기|숨겨|가리)|숨긴로봇/],
  ['adoption', /분양(?:소|받|장소|어디|방법)|로봇.*(?:어디서받|어디서얻|받는법|데려오)|(?:어디서|어떻게|어케)로봇받/],
  ['start', /처음.*(뭐|어디|시작)|뭐부터|시작.*(어디|어떻)|첫방문/],
  ['controls', /조작법|조작방법|(?:클릭|탭|터치|드래그|휠|키보드|모바일|핀치|wasd).*(?:이동|조작|움직|줌|회전|확대|축소|되나|되요|돼요|돼|안돼)|(?:어떻게|어케)이동|이동방법|이동법|시점회전|휠줌/],
  ['booth', /부스.*(들어|입장|열|접근|앉|착석)|착석|앉았|클릭해도안열|소개자료.*(열|보는법)/],
  ['slides', /목차|슬라이드.*(다음|이전|넘기|첫장)|다음장|이전장|소개자료.*(넘기|다음|이전)/],
  ['events', /(?:게임|이벤트|체험|미션).*(?:다시|시작|방법|어케|어떻|완료|복귀|돌아|뭐있|할래)|(?:다시|시작).*(?:게임|이벤트|체험|미션)|럭키드로우|불꽃놀이|발사쇼/],
  ['group', /^(?:한화|한화그룹)(?:은|이|에대해|소개|역사|뭐해|뭐하는|알려|설명|어떤회사|언제창립)/],
];
const smallTalk = {
  greeting: /^(?:안녕|안녕하세요|안녕하십니까|하이|반가워요|반가워|hello|hi)$/,
  thanks: /^(?:고마워|고마워요|고맙습니다|감사해요|감사합니다|감사|땡큐|thanks|thankyou)$/,
  help: /^(?:뭘|뭐|무엇을|어떤질문을?)(?:물어볼수있|물어보면|물어봐도|물어봐|질문할수있).*$/,
};
const elevatorWord = /엘리베이터|엘레베이터|엘베|승강기/;
const ticketChoices = ['입장권 어디서 발급해?', '입장권 변경 방법', '입장권 유형별 차이'];
const elevatorChoices = ['엘리베이터 어디야?', '엘베 어케 타?', '엘베가 안 움직여'];

export const aliases = {
  'hanwha-ocean': ['한화오션', '오션'],
  'hanwha-vision': ['한화비전', '비전', '한화비젼'],
  'hanwha-general-insurance': ['한화손보', '한화손해보험'],
  'hanwha-robotics': ['로보틱스', '한화로봇'],
  'hanwha-aerospace': ['한화에어로', '에어로스페이스'],
  'hanwha-systems': ['한화시스템', '한화시스탬'],
  qcells: ['큐셀', '큐셀즈', 'qcells', '한화솔루션'],
  reception: ['안내데스크', '리셉션'],
};
const typePatterns = {
  customer: /고객/,
  visitor: /일반(?:대중|방문객)?|방문객/,
  jobseeker: /취준생|취업준비생|구직자/,
  'new-hire': /신규입사자|신입(?:사원)?/,
};
const goals = {
  customer: '이용·도입 전 확인과 공식 문의',
  visitor: '생활 속 사례와 전시 관람',
  jobseeker: '직무와 업무 결과물, 공식 채용정보',
  'new-hire': '사업 흐름과 협업 접점, 첫 학습 질문',
};
export const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const ticket = /입장권|티켓|방문유형/;
const follow = /^(?:거기|그곳|그부스|그층)(?:에|는|로)?(?:어떻게|어케)?(?:가|이동|찾)/;
const location = /어디|어딨|몇층|위치|가는법|어떻게가|어케가/;
const companyIntent = /어디|몇층|위치|뭐|무엇|알려|어떤|소개|전시|부스|어떻게가|어케가|업무|사업|체험|게임|이벤트|미션/;
const unknownDetail = /주가|연봉|매출|채용일정|채용공고|전화번호|연락처|보험료|영업시간|사장|오늘날씨|날씨|주문|맛집|추천종목/;
const floorPattern = /(?<![0-9])([1-5일이삼사오])(?:층|f)|옥상|roof|6층|육층/;
const number = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5 };
const supportedScope = /로봇|분양|티켓|승강기|엘레베이터|한화|박람회|전시장|부스|입장권|엘리베이터|엘베|체험|행사|관람|슬라이드/;

export function suggestions(type) {
  const label = visitorTypes[type];
  return ['엘베 어디야?', '5층 뭐 있어?', label ? `${label} 입장권으로 한화손해보험에서 뭘 봐?` : '입장권 어디서 뽑아?'];
}

export function matchTopic(q) {
  if (unknownDetail.test(q)) return undefined;
  const id = elevatorWord.test(q) && /안움직|안열|안되|안돼|눌렀는데|멈췄|실패/.test(q) ? 'elevator-problem' :
    elevatorWord.test(q) && location.test(q) ? 'elevator-location' :
    (elevatorWord.test(q) && /타|이용|사용|열|눌러|버튼|가요|갈수|가려|이동|내리|층선택|어떻|어케/.test(q)) ||
      /층(?:이동|선택|바꾸).*(?:어떻|어케|방법)/.test(q) ? 'elevator' :
      topicPatterns.find(([, pattern]) => pattern.test(q))?.[0];
  return topics.find(topic => topic.id === id);
}

function typeExample(booth, type) {
  const [first, ...rest] = booth.slidesByVisitorType[type];
  const faq = rest.find(slide => slide.chapter.includes('FAQ'));
  return `${visitorTypes[type]}은 ‘${first.title}’로 시작해요. 주요 카드에서는 ${first.points.map(point => point.title).join('·')}을 살펴봐요. FAQ 예시는 ‘${faq.points[0].title}’예요. 다음으로 ${first.points.at(-1).text}`;
}

export function answerQuestion(question, { floors = [], type, previous, floorId } = {}) {
  const text = question.normalize('NFKC').trim();
  const raw = normalize(text);
  const greetingPrefix = /^(?:안녕하세요|안녕하십니까|반가워요|안녕(?=[\s,.!?])|하이(?=[\s,.!?])|hello\b|hi\b)[\s,.!?~:·…]*/i;
  const q = smallTalk.greeting.test(raw) ? raw : normalize(text.replace(greetingPrefix, ''));
  const result = (answer, options) => ({ answer, ...options });
  if (!q) return result('층, 회사 또는 이용 방법을 입력해 주세요.');
  if (smallTalk.greeting.test(q)) return result('안녕하세요! 함께 둘러볼까요? 궁금한 점을 편하게 물어보세요.');
  if (smallTalk.thanks.test(q)) return result('천만에요! 전시를 둘러보다 궁금한 점이 생기면 물어보세요.');
  if (smallTalk.help.test(q)) return result('층과 부스 위치, 엘리베이터 이용, 입장권, 동행 로봇에 관해 물어볼 수 있어요.', {
    choices: ['5층에 뭐 있어?', '한화비전 몇 층이야?', '입장권 유형별 차이', '로봇 숨기는 법'],
  });
  if (/^(?:입장권|티켓|방문유형)(?:요|은|이요|이야)?$/.test(q)) {
    return result('입장권 발급, 유형 변경, 유형별 차이 중 무엇이 궁금한가요?', { choices: ticketChoices });
  }
  if (/^(?:엘리베이터|엘레베이터|엘베|승강기)(?:요|은|이요)?$/.test(q)) {
    return result('엘리베이터 위치, 타는 방법, 이용 중 문제 중 무엇이 궁금한가요?', { choices: elevatorChoices });
  }
  const routeTopic = matchTopic(q);
  if (routeTopic && /^(?:elevator|robot-|adoption)/.test(routeTopic.id) &&
    (!/한화로보틱스|한화로봇/.test(q) || /^elevator/.test(routeTopic.id))) {
    const target = routeTopic.id === 'adoption' ? { id: '1f', label: '1F', booth: '동행 로봇 분양소' } : undefined;
    return result(routeTopic.answer, { sources: routeTopic.sources, topic: routeTopic.id, target });
  }
  const entries = floors.flatMap(floor => floor.booths.map(booth => ({ floor, booth })));
  const names = entries.flatMap(item => {
    const { booth } = item;
    return [booth.name, booth.name.split(' · ')[0], ...(aliases[booth.companyId ?? booth.id] ?? [])]
      .map(normalize).filter(Boolean).map(name => ({ name, item }));
  }).filter(({ name }) => q.includes(name) && (name.length > 2 || q === name || q.startsWith(name) && location.test(q)) &&
    (q === name || companyIntent.test(q) || ticket.test(q) || unknownDetail.test(q)))
    .sort((a, b) => b.name.length - a.name.length);
  const found = names[0]?.item;
  const related = found ? entries.filter(({ booth }) => (booth.companyId ?? booth.id) === (found.booth.companyId ?? found.booth.id)) : [];
  const requestedTypes = Object.keys(typePatterns).filter(id => typePatterns[id].test(q));
  const example = entries.find(({ booth }) => booth.id === 'hanwha-general-insurance' || booth.name === '한화손해보험');
  const onTicket = ticket.test(q) || (/안내데스크|리셉션/.test(q) && /발급|티켓|유형/.test(q)) || (requestedTypes.length && /바꾸|변경|차이|유형|같은부스|맞아|뭐가달라/.test(q));
  if (!onTicket && /층.*(?:직접접속|바로열|직접열)/.test(q)) {
    return result('1F 리셉션에서 입장한 뒤 엘리베이터로 원하는 층을 골라 주세요. ' + ticketHelp);
  }
  if (onTicket) {
    const current = type ? `현재 입장권은 ${visitorTypes[type]}이에요.` : '현재 입장권은 미발급이에요.';
    if (/사용|이용|적용/.test(q) && !/발급|바꾸|변경/.test(q)) {
      return result('입장권은 전시 입장과 방문 유형별 부스 소개에 쓰여요. 유형별 자료가 있는 부스를 열면 현재 입장권에 맞는 내용이 자동으로 표시돼요. ' + current);
    }
    if (/없이|안고르|미선택|없으면|없어도/.test(q)) {
      return result('전시를 둘러보려면 리셉션에서 입장권을 먼저 선택해 주세요. ' + ticketHelp);
    }
    if (/어디|발급|뽑|받는|바꾸는법|변경방법|그대로|안바뀌|(?:바꾸|변경).*(?:어케|어떻게)/.test(q) && !/달라|차이|뭘볼|뭘봐/.test(q)) {
      return result(`${current} ${ticketHelp}` + (/그대로|안바뀌/.test(q) ? ' 자료를 닫고 다시 열어 보세요. 맞춤 자료가 등록된 부스에서만 첫 화면이 달라져요.' : ''));
    }
    if (/차이|달라|뭘볼|뭘봐|맞아|추천|종류|유형별|네가지|같은부스/.test(q)) {
      const selected = requestedTypes.length ? requestedTypes : type && /내입장권/.test(q) ? [type] : Object.keys(receptionTicketTypes);
      const overview = selected.map(id => `${visitorTypes[id]}은 ${goals[id]}`).join(', ') + '에 맞아요.';
      const wantsFit = /나한테|나에게|맞아|추천/.test(q) && !/차이|달라|뭘봐|뭘볼/.test(q);
      const details = example && !wantsFit ? '\n\n4F 한화손해보험 예시\n' + selected.map(id => typeExample(example.booth, id)).join('\n\n') : '';
      const sameBooth = found && found !== example && !found.booth.slidesByVisitorType ? `${found.booth.name}에는 공통 소개가 표시돼요. ` : '';
      const change = /바꾸|변경/.test(q) ? ' 현재 행사에서는 기본 입장권을 발급해요.' : '';
      const next = wantsFit ? ' 원하는 관점을 골라 1F 리셉션에서 발급받으세요.' : '';
      return result(`${current} ${overview}${change}${next} ${sameBooth}${details}`.trim(), { sources: ['Contents.md', 'docs/booths/4f/hanwha-general-insurance.md'] });
    }
    return result(`${current} ${type ? '화면 상단에도 현재 유형이 표시돼요.' : ticketHelp}`);
  }
  if (/부스는어떻게찾|부스찾는법/.test(q)) return result('AI 동행 상단의 ‘부스 찾기’에서 층을 고르고 부스 목록을 펼쳐 보세요. ‘부스 길 안내’로 이동을 시작할 수 있어요.');
  const floorMatch = q.match(floorPattern);
  const floorKey = floorMatch ? floorMatch[1] ? `${number[floorMatch[1]] ?? floorMatch[1]}f` : 'roof' : /(?:현재|지금|이)층|여기.*뭐/.test(q) ? floorId : undefined;
  const floor = floors.find(item => item.id === floorKey);
  if (unknownDetail.test(q)) return result(found || supportedScope.test(q)
    ? `전시 자료에서 그 정보는 확인할 수 없어요.${found ? ` ${found.floor.label} ${found.booth.name} 부스의 공식 자료를 확인해 보세요.` : ''}` : outOfScope, { link: found?.booth.slides?.find(slide => slide.source?.url?.startsWith('https://'))?.source });
  if (follow.test(q) && previous) {
    if (previous.id === floorId) return result(previous.booth ? `이미 ${previous.label}에 있어요. ‘${previous.booth}’ 표지 앞에 가까이 가세요.` : `이미 ${previous.label}에 있어요. 관심 있는 부스 표지로 이동해 보세요.`, { target: previous });
    return result(`${previous.label}로 이동하세요. ${elevatorHelp}${previous.booth ? ` 도착한 뒤 ‘${previous.booth}’ 표지 쪽으로 가세요.` : ''}`, { target: previous });
  }
  if (found && /(?:게임|이벤트|체험|미션).*(?:다시|시작|방법|어케|어떻|완료|복귀|돌아|할래)/.test(q)) {
    const details = found.booth.slides?.find(slide =>
      (slide.chapter === '체험' || slide.chapter === '체험 시작') && slide.source?.url?.startsWith('/floors/'));
    const specific = found.booth.id === 'hanwha-vision' ? '5F 한화비전 소개자료의 ‘체험’에서 방향 버튼으로 가상 카메라를 돌려 입구와 전시물을 시야에 넣고 확인하세요. ‘다시 시작’으로 재시도하고 ‘부스로 돌아가기’로 나올 수 있어요.' :
      found.booth.id === 'hanwha-robotics' ? '5F 한화로보틱스 소개자료의 ‘체험’에서 방향 버튼과 ‘집기·놓기’를 사용해 상자 두 개를 적재대에 보내세요. ‘다시 시작’과 ‘부스로 돌아가기’를 사용할 수 있어요.' :
      details ? `${found.floor.label} ${found.booth.name}의 소개자료에서 ‘${details.chapter}’ 링크를 열고 화면의 목표를 따라가세요. 체험 화면에서 부스나 소개자료로 돌아갈 수 있어요.` : null;
    if (specific) return result(specific);
  }
  if (found) {
    const { booth } = found;
    const groupName = related.length > 1 ? booth.name.split(' · ')[0] : booth.name;
    const slide = booth.slides?.find(item => item.chapter === '회사 공통') ?? booth.slides?.[0];
    const details = related.length > 1 ? ` 전시 부스는 ${related.map(({ booth: item }) => item.name.split(' · ').at(-1)).join(', ')}예요.` : '';
    const topic = slide?.summary || booth.content;
    const source = slide?.source?.url?.startsWith('https://') ? slide.source : undefined;
    return result(`${groupName}은 ${found.floor.label} ${found.floor.name}에 있어요.${details}${!location.test(q) && topic ? ' ' + topic : ''} 부스 표지 쪽으로 이동해 소개를 열어 보세요.`, { target: { id: found.floor.id, label: found.floor.label, booth: groupName }, link: source });
  }
  if (floor) return result(location.test(q) ? `${floor.label} ${floor.name}은 엘리베이터에서 선택할 수 있어요. ${elevatorHelp}` :
    `${floor.label} ${floor.name}에는 ${floor.booths.map(booth => booth.name).join(', ')}이 있어요. 시설 표지 쪽으로 이동해 소개를 열어 보세요.`, { target: { id: floor.id, label: floor.label } });
  if (/^(?:전체층|층별안내|층목록|층별부스|어떤층|각층)/.test(q)) return result(floors.map(item => `${item.label} · ${item.name}`).join('\n') + '\n\n' + elevatorHelp);
  const topic = routeTopic;
  if (topic) return result(topic.answer, { sources: topic.sources, topic: topic.id, link: topic.link });
  if (/^(?:어디|어떻|어케|거기|뭐|무엇|부스|설명|체험|도움|알려)(?:야|요|가|해|줘|있어)?$/.test(q)) return result('찾고 계신 층이나 회사가 있을까요? ‘한화오션 어디 있어?’ 또는 ‘5층 뭐 있어?’처럼 물어보세요.');
  return result(supportedScope.test(q) ? '현재 전시 자료에서 답을 확인할 수 없어요. 회사명이나 층 번호와 함께 다시 질문해 주세요.' : outOfScope);
}
const outOfScope = '이 질문에는 답변하기 어려워요. HANWHA UNIVERSE의 층별 부스, 입장권, 전시 이용 방법을 물어보세요.';
