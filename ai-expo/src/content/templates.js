export const purposes = ['고객', '채용', '신규입사자', '일반'];
export const levels = { intro: '쉽게 보기', standard: '자세히 보기', concise: '쉽게 보기', detail: '자세히 보기' };
export const defaultLevels = { 고객: 'concise', 채용: 'standard', 신규입사자: 'detail' };

const normalize = (text) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const unsupported = /채용|공고|연봉|실적|매출|주가|정책|가입조건|가입가능|보험료|보장금액|약관|할인|가격|일정|정확한날짜|언제발사/u;

export function findAnswer(content, question) {
  const key = normalize(question);
  if (!key) return undefined;
  const scored = content.faq.map((entry) => {
    const phrases = [entry.question, ...entry.aliases].map(normalize);
    if (phrases.includes(key)) return { entry, score: 100 };
    if (unsupported.test(key)) return { entry, score: 0 };
    const phraseScore = Math.max(0, ...phrases.map((phrase) =>
      phrase.length >= 4 && key.includes(phrase) ? 8 + Math.min(phrase.length, 15) : 0));
    const keywordScore = entry.keywords.map(normalize).filter((term) => term.length >= 2 && key.includes(term))
      .reduce((score, term) => score + (term.length === 2 ? 2 : 4), 0);
    const onTopic = /뭐|알려|설명|소개|무엇|어떻|과정|차이|종류|체험|있나|들려|보여/u.test(key);
    const justKeyword = entry.keywords.some((term) => normalize(term) === key);
    return { entry, score: phraseScore + (onTopic || justKeyword ? keywordScore + (keywordScore ? 2 : 0) : keywordScore) };
  }).sort((a, b) => b.score - a.score);
  const [best, next] = scored;
  return best?.score >= 4 && best.score > (next?.score ?? 0) ? best.entry.answer : undefined;
}