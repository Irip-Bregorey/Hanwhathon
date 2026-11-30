import { resolveVisitorSlides } from '../visitor-ticket.js';

export const specialistModes = Object.freeze({
  explain: '쉬운 설명', scenario: '상황 체험', work: '직무체험', interview: '모의면접',
});
export const explanationLevels = { simple: '쉽게', standard: '보통', detailed: '자세히' };

const usable = text => typeof text === 'string' && text.trim() && !/^(?:전시 자료를 준비하고 있습니다[.]?|준비 중[.]?)$/.test(text.trim());
const safeSource = source => source?.label && /^https:\/\//i.test(source.url ?? '');

export function boothMaterials(booth, type) {
  return resolveVisitorSlides(booth, type)
    .filter(slide => usable(slide.summary) || slide.points?.some(point => usable(point.text)))
    .map((slide, id) => ({
      id: id + 1, title: slide.title, summary: slide.summary ?? '',
      points: (slide.points ?? []).filter(point => usable(point.text)),
      ...(safeSource(slide.source) ? { source: { label: slide.source.label, url: slide.source.url } } : {}),
    }));
}

export function chooseIntroduction(materials, focus) {
  const words = (focus ?? '').toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  return materials.find(item => words.some(word => (item.title + ' ' + item.summary).toLowerCase().includes(word))) ?? materials[0];
}

const initialTopic = material => '‘' + material.title + '’에서는 무엇을 소개하나요?';
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function meaning(text) {
  const q = normalize(text);
  if (/가족|부모님|일상|예시|사례/.test(q)) return 'example';
  if (/고객|도움|편의|장점/.test(q)) return 'customer';
  if (/직무|업무|과제/.test(q)) return 'work';
  if (/면접|꼬리질문/.test(q)) return 'interview';
  if (/용어|쉽게|쉬운/.test(q)) return 'easy';
  return q;
}

export function specialistQuestions(materials, turns, proposed = [], mode = 'explain') {
  const asked = new Set(turns.map(turn => meaning(turn.question)));
  const recent = turns.at(-1);
  const contextual = mode === 'work' ? ['이 과제에서 무엇을 개선하면 좋을까요?', '경험 수준을 낮춰 다시 해 볼까요?'] :
    mode === 'interview' ? ['제 답변에 어떤 근거를 더 넣을까요?', '이 경험으로 꼬리질문을 해 주세요'] :
      recent ? ['일상적인 사례로 설명해 주세요', '고객은 어떤 도움을 받나요?', '어려운 용어를 쉽게 풀어 주세요'] : [];
  const choices = [...proposed, ...contextual, ...materials.slice(0, 4).map(initialTopic)];
  return choices.filter(text => {
    if (typeof text !== 'string' || !text.trim() || text.length > 120) return false;
    const key = meaning(text);
    if (asked.has(key)) return false;
    asked.add(key);
    return true;
  }).slice(0, 3);
}

export function createSpecialistHistory() {
  const booths = new Map();
  let preferredLevel;
  return {
    open(key, type) {
      if (!booths.has(key)) booths.set(key, {
        level: preferredLevel ?? (type === 'jobseeker' ? 'standard' : 'simple'),
        focus: '', turns: [], mode: 'explain', draft: '', started: false,
      });
      return booths.get(key);
    },
    rememberLevel(level) { preferredLevel = level; },
  };
}
