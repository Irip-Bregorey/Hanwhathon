export const reportTitle = '모의 면접 결과';
export const reportHeadings = ['01 종합 평가', '02 잘한 점', '03 개선할 점', '04 다음 면접 연습 과제'];

export function practiceTasks(result) {
  return result.improvements.map(item => item.task || item.number + '번 질문에 다시 답해 보세요.');
}

export function feedbackParts(value, legacyLabel = '상세 피드백') {
  if (typeof value === 'string') return value.trim() ? [[legacyLabel, value.trim()]] : [];
  const seen = new Set();
  return [['핵심 평가', value?.headline], ['상세 피드백', value?.detail], ['다음 답변 팁', value?.tip]]
    .filter(([, text]) => text && !seen.has(text) && seen.add(text));
}

export function evaluationParts(item, turns) {
  const details = item.comment === item.headline ? '' : item.comment;
  const turn = turns[item.number - 1];
  const quote = item.quote?.trim();
  const evidence = quote && (turn?.question?.trim() === quote ? item.number + '번 질문'
    : turn?.answer?.includes(quote) ? item.number + '번 답변 근거' : '');
  return [['핵심 내용', item.headline], ['상세 피드백', details], [evidence, quote], ['보완 예시', item.example]]
    .filter(([label, value]) => label && value);
}
