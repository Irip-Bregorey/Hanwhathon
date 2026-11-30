// Turn exhibition prompts into explicitly labelled report items, not claims about
// company procedures. The meaning stays traceable to the displayed card text.
const endings = [
  ['생각해 보세요', '검토하는 것'], ['떠올려 보세요', '정리하는 것'],
  ['가리켜 보세요', '구분하는 것'], ['찾아보세요', '찾는 것'],
  ['살펴보세요', '살펴보는 것'], ['알아보세요', '알아보는 것'],
  ['읽어 보세요', '읽는 것'], ['읽어보세요', '읽는 것'],
  ['읽으세요', '읽는 것'],
  ['만들어 보세요', '만드는 것'], ['만들어보세요', '만드는 것'],
  ['만드세요', '만드는 것'],
  ['붙이세요', '추가하는 것'],
  ['보내세요', '전달하는 것'],
  ['그려 보세요', '그리는 것'], ['그려보세요', '그리는 것'],
  ['그리세요', '그리는 것'], ['메모해 두세요', '메모하는 것'],
  ['적어 보세요', '기록하는 것'], ['적으세요', '기록하는 것'],
  ['나눠 보세요', '구분하는 것'], ['열어 보세요', '열람하는 것'],
  ['나누세요', '구분하는 것'],
  ['해 보세요', '하는 것'], ['해보세요', '하는 것'],
  ['확인해 주세요', '확인하는 것'], ['해 주세요', '하는 것'],
  ['구별해 보세요', '구별하는 것'], ['찾으세요', '찾는 것'],
  ['고르세요', '선택하는 것'], ['누르세요', '누르는 것'],
  ['기다리세요', '기다리는 것'], ['돌아오세요', '돌아오는 것'],
  ['하세요', '하는 것'], ['보세요', '보는 것'],
];

export function reportProse(value, context = '') {
  const parts = String(value ?? '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/);
  return parts.map(part => {
    const sentence = part.trim();
    const core = sentence.replace(/[.!?]+$/, '').trim();
    for (const [ending, noun] of endings) {
      if (!core.endsWith(ending)) continue;
      const subject = /관람|관찰|모형|전시|볼 포인트/.test(context) ? '관람 항목' : '학습·검토 항목';
      return `${subject}은 ${core.slice(0, -ending.length)}${noun}입니다.`;
    }
    if (sentence.endsWith('?')) return `검토 질문은 “${core}”입니다.`;
    return sentence.replace(/있어요[.!]?$/, '있습니다.').replace(/없어요[.!]?$/, '없습니다.')
      .replace(/이에요[.!]?$/, '입니다.').replace(/예요[.!]?$/, '입니다.');
  }).join(' ');
}
