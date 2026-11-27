export const values = ['도전', '헌신', '정도'] as const;
export type Value = typeof values[number];
export const valueInfo: Record<Value, { color: string; symbol: string; description: string }> = {
  도전: { color: '#ff9253', symbol: '✦', description: '낯선 가능성에 첫걸음을 내딛습니다.' },
  헌신: { color: '#9cc9ff', symbol: '✧', description: '함께 이루는 성과를 위해 힘을 보탭니다.' },
  정도: { color: '#ffe1a5', symbol: '✷', description: '일관된 기준과 신뢰를 지킵니다.' },
};
const milestones = 'https://www.hanwha.com/profile/hanwha_overview/milestones.html';
type Choice = { label: string; value: Value; reasoning: string };
type Event = {
  year: number; era: string; title: string; intro: string; scenario: string;
  fact: string; meaning: string; source: string; art: string;
  choices: [Choice, Choice] | [Choice, Choice, Choice];
};
export const events: Event[] = [
  {
    year: 1952, era: '창업기', title: '재건의 출발점', art: 'origin',
    intro: '전쟁으로 산업 기반이 크게 흔들리던 시기에 한화의 역사가 시작됩니다.',
    scenario: '당신은 재건을 준비하는 신생 기업의 기획자입니다. 제한된 자원으로 첫 사업을 준비한다면 무엇을 우선하시겠습니까?',
    fact: '1952년 김종희 창업회장이 한국화약주식회사(현 ㈜한화)를 설립했습니다.',
    meaning: '공식 연혁은 창업 이후의 사업을 전쟁으로 훼손된 산업 기반을 복구하는 과정과 연결합니다.',
    source: milestones,
    choices: [
      { label: '필요한 기술을 직접 익힐 작은 팀을 꾸린다', value: '도전', reasoning: '작게 실험하면 배움을 쌓을 수 있습니다. 그 과정에서 필요한 자원과 실패 비용을 함께 고려해야 합니다.' },
      { label: '재건 현장에 꼭 필요한 일을 먼저 조사한다', value: '헌신', reasoning: '현장의 우선순위를 알면 자원을 가장 필요한 곳에 집중할 수 있습니다.' },
      { label: '사업 초기부터 품질과 책임 범위를 정한다', value: '정도', reasoning: '업무 기준을 먼저 공유하면 빠른 성장이 필요한 때에도 신뢰를 지키기 쉽습니다.' },
    ],
  },
  {
    year: 1986, era: '제2의 창업', title: '유통으로 넓어진 무대', art: 'city',
    intro: '기존 산업에서 쌓은 경험을 바탕으로, 일상에서 고객을 만나는 영역으로 사업이 넓어집니다.',
    scenario: '당신의 팀이 처음 유통 사업을 맡았습니다. 새 고객을 만나는 첫 달에는 무엇을 가장 먼저 해보고 싶습니까?',
    fact: '한화는 1986년 한양유통(현 한화갤러리아)을 인수했습니다.',
    meaning: '이 인수는 그룹이 유통 분야로 사업을 확장하는 계기였습니다.',
    source: milestones,
    choices: [
      { label: '소규모 매장에서 새 쇼핑 경험을 실험한다', value: '도전', reasoning: '한정된 범위에서 새 아이디어를 실험하면 고객 반응을 바탕으로 개선할 수 있습니다.' },
      { label: '매장 직원과 고객이 겪는 불편부터 듣는다', value: '헌신', reasoning: '현장에 가까운 사람들의 경험을 반영하면 실제로 필요한 변화를 찾기 쉽습니다.' },
    ],
  },
  {
    year: 2002, era: '새로운 도약', title: '금융과의 만남', art: 'network',
    intro: '사업을 다각화하던 한화가 사람들의 오랜 미래 계획과 맞닿은 생명보험으로 영역을 넓힙니다.',
    scenario: '당신은 새로 편입된 생명보험사의 전환 팀에 있습니다. 고객의 신뢰를 지키기 위해 무엇부터 확인하시겠습니까?',
    fact: '한화는 2002년 대한생명(현 한화생명)을 인수했습니다.',
    meaning: '생명보험 인수로 한화의 금융 사업 범위가 넓어졌습니다.',
    source: milestones,
    choices: [
      { label: '기존 고객에게 계약과 문의 절차를 명확히 알린다', value: '정도', reasoning: '장기간 유지되는 약속인 만큼 변하는 절차와 고객의 권리를 정확히 알려야 합니다.' },
      { label: '상담팀과 현장의 어려움을 함께 해결한다', value: '헌신', reasoning: '고객과 직접 소통하는 팀을 지원하면 전환기에 문의가 몰려도 대응을 이어갈 수 있습니다.' },
    ],
  },
  {
    year: 2021, era: '신성장 동력', title: '우주 역량을 한곳에', art: 'orbit',
    intro: '여러 조직에 흩어져 있던 우주 사업 역량을 연결하는 구상이 등장합니다.',
    scenario: '우주 연구를 하는 여러 팀이 처음 한자리에 모였습니다. 다음 공동 과제를 고를 때 무엇을 우선하시겠습니까?',
    fact: '한화는 2021년 그룹 내 우주 사업 역량을 모으기 위해 스페이스 허브를 출범했습니다.',
    meaning: '조직별 경험을 연결해 우주 분야 과제를 공동으로 추진할 기반을 마련했습니다.',
    source: milestones,
    choices: [
      { label: '팀이 함께 작은 개념 검증에 도전한다', value: '도전', reasoning: '공동 실험은 협업에 대한 가정을 확인하고 다음 과제의 난이도를 가늠하는 데 도움이 됩니다.' },
      { label: '팀마다 필요한 지원과 지식을 먼저 나눈다', value: '헌신', reasoning: '정보를 나누면 반복 작업을 줄이고 서로의 강점을 살릴 수 있습니다.' },
      { label: '공동 과제의 검증 기준과 의사결정 규칙을 정한다', value: '정도', reasoning: '합의한 기준은 여러 조직이 같은 결과를 일관되게 평가하도록 돕습니다.' },
    ],
  },
  {
    year: 2025, era: '오늘로 이어지는 발걸음', title: '누리호, 네 번째 비행', art: 'star',
    intro: '민간 기업과 공공 연구기관의 협업이 국내 우주 발사 경험을 넓혀갑니다.',
    scenario: '여러 조직이 참여한 프로젝트를 마쳤습니다. 다음 팀이 이번 경험을 잘 이어받도록 어떤 일을 먼저 하시겠습니까?',
    fact: '한화에어로스페이스는 한국항공우주연구원과 협력해 2025년 누리호 4차 발사에 참여했습니다.',
    meaning: '한화는 한국형 발사체 고도화 사업의 체계종합기업으로 공공 연구기관과 협력하고 있습니다.',
    source: 'https://www.hanwha.com/companies/hanwha-aerospace.do',
    choices: [
      { label: '판단 근거와 확인이 필요한 내용을 정리한다', value: '정도', reasoning: '검증된 내용과 확인이 필요한 내용을 구분해 기록하면 다음 팀이 판단 근거를 검토할 수 있습니다.' },
      { label: '팀 간 회고를 열어 실제 경험을 전한다', value: '헌신', reasoning: '직접 경험을 나누면 문서에 담기 어려운 협업 상황을 다음 팀에 전달할 수 있습니다.' },
    ],
  },
];

export function tally(selected: Record<number, number>) {
  const counts: Record<Value, number> = { 도전: 0, 헌신: 0, 정도: 0 };
  for (const event of events) {
    const choice = event.choices[selected[event.year]];
    if (choice) counts[choice.value]++;
  }
  return counts;
}
