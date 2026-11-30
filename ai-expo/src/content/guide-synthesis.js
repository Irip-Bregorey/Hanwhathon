import { aliases, normalize } from './robot-guide.js';

const scope = /hanwhauniverse|한화|박람회|전시장|전시|부스|계열사|엘리베이터|입장권|티켓|챗봇|불꽃이|ai동행|이글스파크|야구장|플레이그라운드|옥상|[1-5](?:층|f)/;
const implicit = /이공간|이곳|여기|이사이트|어떤질문|뭘물어|무엇을물어|질문추천|뭐물어|뭘할수|처음왔|어디부터|이용방법/;
const unrelated = /주가|주식가격|비트코인|날씨|저녁메뉴|맛집|추천종목|복권번호/;
const followUp = /^(?:그럼|그러면|그래서|두부스|둘다|좀더|그것|그건|거기|어디서|어디에|어떻게|얼마나|왜|같은|방금|앞서|구체적으로)/;

export function mentionedBooths(text, floors) {
  const question = normalize(text);
  return floors.flatMap(floor => floor.booths.flatMap(booth => {
    const names = [booth.name, booth.name.split(' · ')[0], ...(aliases[booth.companyId ?? booth.id] ?? [])];
    return names.some(name => {
      const token = normalize(name);
      return token.length >= 3 && question.includes(token);
    }) ? [{ floor, booth }] : [];
  }));
}

export function guideScope(question, floors) {
  return scope.test(normalize(question)) || implicit.test(normalize(question)) || mentionedBooths(question, floors).length > 0;
}

export function classifyGuideQuestion(question, floors, previousQuestion = '') {
  const q = normalize(question);
  if (unrelated.test(q) && !/전시|박람회|부스|공간/.test(q)) return 'outside';
  if (guideScope(question, floors)) return 'guide';
  if (followUp.test(q) && guideScope(previousQuestion, floors)) return 'guide';
  return 'clarify';
}

export function needsGuideSynthesis(question, floors, previousQuestion = '') {
  return classifyGuideQuestion(question, floors, previousQuestion) === 'guide';
}
