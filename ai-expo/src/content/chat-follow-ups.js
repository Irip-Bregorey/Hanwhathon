import { visitorTypes } from '../visitor-ticket.js';

const simplify = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const vague = /^(?:(?:그럼|그래서)?(?:이제)?어떻게(?:해야해요|해야하죠|하죠|해요|하면돼요|하면되나요|해|하나요)?|어케(?:해요|해)?)$/;
const elevator = /엘리베이터|엘레베이터|엘베|승강기/;
const ticket = /입장권|티켓|방문유형/;
const floors = /([1-5일이삼사오])(?:층|f)|옥상|roof/;
const digits = { 일: '1', 이: '2', 삼: '3', 사: '4', 오: '5' };
const option = (key, text) => ({ key, text });

export const initialQuestions = [
  '엘리베이터는 어디에 있나요?',
  '각 층에는 무엇이 있나요?',
  visitorTypes.visitor + ' 입장권은 어떻게 사용하나요?',
];

const clarify = [
  option('browse', '부스는 어떻게 찾나요?'),
  option('ticket-use', '입장권은 어떻게 사용하나요?'),
  option('floor-list', '층별 부스를 알려 주세요'),
];

export function questionTopic(question, answer = {}) {
  const q = simplify(question);
  const floorMatch = q.match(floors);
  const floor = floorMatch ? digits[floorMatch[1]] ?? floorMatch[1] ?? 'roof' : undefined;
  if (/부스는어떻게찾|부스찾기/.test(q)) return { key: 'browse' };
  if (elevator.test(q) || answer.topic?.startsWith('elevator')) {
    if (/안움직|안열|안돼|실패/.test(q)) return { key: 'elevator-problem', floor };
    if (floor) return { key: 'elevator-floor-' + floor, floor };
    if (/어디|어딨|위치/.test(q)) return { key: 'elevator-location' };
    if (/이용|타|사용|어떻|어케|층선택/.test(q)) return { key: 'elevator-use' };
    return { key: 'elevator' };
  }
  if (ticket.test(q)) {
    if (/발급|뽑|받|어디서발/.test(q)) return { key: 'ticket-issue' };
    if (/바꾸|변경/.test(q)) return { key: 'ticket-change' };
    if (/차이|유형별/.test(q)) return { key: 'ticket-types' };
    if (/사용|이용|적용/.test(q)) return { key: 'ticket-use' };
    return { key: 'ticket' };
  }
  if (answer.target?.booth) return { key: 'booth-' + answer.target.booth, floor: answer.target.id?.replace(/f$/, '') };
  if (floor && (/뭐|어떤|무엇|부스|어디/.test(q) || answer.target)) return { key: 'floor-' + floor, floor };
  if (/각층|층별|층목록/.test(q)) return { key: 'floor-list' };
  if (/보고서/.test(q) || /^AI 관람 보고서|^관람 기록으로 본/.test(answer.answer ?? '')) return { key: /쉽게|짧게/.test(q) ? 'report-short' : 'report' };
  if (/부스추천|다음부스|추천해/.test(q) || answer.cards?.some(item => item.reason)) {
    if (/미방문|방문한곳.*빼/.test(q)) return { key: 'recommend-unvisited' };
    if (/한곳|1곳/.test(q)) return { key: 'recommend-one' };
    return { key: 'recommend' };
  }
  if (/찜|즐겨찾기/.test(q)) return { key: /방법|어떻게/.test(q) ? 'favorites-help' : 'favorites' };
  return {};
}

export function resolveFollowUp(question, context) {
  if (!vague.test(simplify(question))) return { question };
  const key = context?.key;
  if (key?.startsWith('elevator')) return { question: '엘리베이터는 어떻게 타나요?' };
  if (key?.startsWith('ticket')) return { question: '입장권은 어떻게 사용하나요?' };
  if (context?.floor) {
    const floor = context.floor === 'roof' ? '옥상' : context.floor + '층';
    return { question: '엘리베이터로 ' + floor + '에 갈 수 있나요?' };
  }
  if (key?.startsWith('favorites')) return { question: '부스 찜은 어떻게 하나요?' };
  return { choices: clarify.map(item => item.text) };
}

export function followUpQuestions(context, { answered, choices = [], floors: available = [] }) {
  const { key, floor } = context;
  const floorName = floor === 'roof' ? '옥상' : (floor ?? '5') + '층';
  const elevatorToFloor = option('elevator-floor-' + (floor ?? '5'), '엘리베이터로 ' + floorName + '에 갈 수 있나요?');
  let items = choices.map(text => option(questionTopic(text).key ?? simplify(text), text));
  if (key?.startsWith('elevator')) {
    items = [...items, option('elevator-use', '엘리베이터는 어떻게 타나요?'),
      ...(available.some(item => item.id === (floor === 'roof' ? 'roof' : (floor ?? '5') + 'f')) ? [elevatorToFloor] : []),
      option('elevator-problem', '엘리베이터 버튼이 안 열리면 어떻게 하나요?')];
    if (floor) items.push(option('floor-' + floor, floorName + '에는 어떤 부스가 있나요?'));
  } else if (key?.startsWith('ticket')) {
    items = [...items, option('ticket-use', '입장권은 어디에서 사용하나요?'),
      option('ticket-issue', '입장권은 어디에서 발급받나요?'), option('ticket-change', '입장권 유형은 어떻게 바꾸나요?'),
      option('ticket-types', '입장권 유형마다 어떤 차이가 있나요?')];
  } else if (floor && (key?.startsWith('floor-') || key?.startsWith('booth-'))) {
    items = [...items, elevatorToFloor, option('floor-list', '층별 부스를 알려 주세요')];
  } else if (key === 'floor-list') {
    for (const id of ['2f', '3f', '5f']) {
      if (available.some(item => item.id === id)) items.push(option('floor-' + id[0], id[0] + '층에는 어떤 부스가 있나요?'));
    }
  } else if (key?.startsWith('recommend')) {
    items.push(option('recommend-unvisited', '이미 방문한 곳은 빼고 추천해 주세요'), option('recommend-one', '한 곳만 추천해 주세요'));
  } else if (key === 'report') {
    items.push(option('report-short', '보고서를 짧고 쉽게 설명해 주세요'));
  } else if (key === 'favorites') {
    items.push(option('favorites-help', '부스 찜은 어떻게 하나요?'));
  }
  if (!items.length && !key) items = clarify;
  const seen = new Set(answered);
  return items.filter(item => {
    if (seen.has(item.key) || seen.has(simplify(item.text))) return false;
    seen.add(item.key);
    return true;
  }).slice(0, 3).map(item => item.text);
}

export const rememberQuestion = (answered, question, context) => {
  answered.add(simplify(question));
  if (context.key) answered.add(context.key);
};
