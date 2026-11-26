// The shared renderer remains the sole runtime slide/seat implementation.
// Four visitor manuscripts are reviewed separately until the shared ticket contract exists.
const point = ({ title, text }) => ({ title, text });
export function commonSlides(company) {
  const { common, sources, event } = company;
  const official = (id, label = '공식 자료 보기') => ({
    label, url: sources.find(source => source.id === id).url,
  });
  return [
    { chapter: '기업 소개', title: company.name, summary: common.intro,
      points: common.businesses.map(point), source: official(common.link, '공식 회사 소개 · 확인 2026-11-26') },
    { chapter: '전시 관찰', title: common.exhibit.title, summary: common.exhibit.caption,
      points: [{ title: '관찰 포인트', text: common.exhibit.observation },
        { title: '공개 사례', text: common.exhibit.case }],
      source: official(company.id === 'hanwha-aerospace' ? 'S04' : 'S03', '공식 공개 사례 보기') },
    { chapter: '기초 용어', title: '두 가지 용어로 이해하기', summary: '개념을 익히고 전시물과 연결해 보세요.',
      points: common.terms.map(point), source: official(company.id === 'hanwha-aerospace' ? 'S04' : 'S02') },
    { chapter: '공통 FAQ', title: '회사와 전시가 궁금하다면', summary: '공개 사업과 자체 제작 모형을 구별해서 읽어 주세요.',
      points: common.faqs.map(({ question, answer }) => ({ title: question, text: answer })),
      source: official('S01') },
    { chapter: '방문 목적', title: '내 목적에 맞는 질문 찾기',
      summary: '현재는 공통 소개입니다. 입장권 유형 선택·변경은 1F 공통 안내가 연결된 뒤 적용됩니다.',
      points: [{ title: '네 가지 관점', text: '고객은 공식 문의, 방문객은 생활 속 사례, 취업준비생은 직무, 신규입사자는 공개 업무 흐름을 살펴봅니다.' },
        { title: '원고 비교', text: '유형별 원고는 별도 검토 화면에서 비교할 수 있습니다. 검토 화면의 선택은 입장권 발급이나 변경이 아닙니다.' }],
      source: { label: '방문 목적별 원고 검토 · 새 탭', url: '/floors/2f/review.html?company=' + company.id } },
    { chapter: '체험', title: event.title, summary: event.intro + ' · ' + event.duration,
      points: [{ title: '가상 체험 안내', text: event.disclosure },
        { title: '시작과 복귀', text: '아래 체험 시작 링크에서 전용 새 탭을 엽니다. 완료 후 ‘소개로 복귀’를 누르면 이 마지막 장으로 돌아옵니다. 자동 복귀가 막히면 체험 탭을 닫아 주세요.' }],
      source: { label: event.title + ' 시작 · 새 탭', url: '/floors/2f/event.html?company=' + company.id } },
  ];
}
