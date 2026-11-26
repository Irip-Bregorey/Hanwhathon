import companies from '../../../public/floors/2f/companies.json' with { type: 'json' };
import allocation from '../../../public/floors/2f/divisions.json' with { type: 'json' };

export const divisions = allocation.divisions;
export const positions = divisions.map((_, index) => ({ x: [-10, -3, 4][index % 3], z: [-7, 0, 7][Math.floor(index / 3)] }));

export function divisionSlides(division) {
  const company = companies.companies.find(item => item.id === division.companyId);
  const source = { ...division.source, label: division.source.title + ' · 확인 ' + allocation.checked };
  const eventUrl = '/floors/2f/event.html?company=' + company.id + '&division=' + division.id;
  return [
    { chapter: '사업부 소개', title: company.name + ' · ' + division.name, summary: division.intro,
      points: division.business.map(([title, text]) => ({ title, text })), source },
    { chapter: '전시 관찰', title: division.topic, summary: division.caption,
      points: [{ title: '볼 포인트', text: division.observe }, { title: '전시 구분', text: '사업 분야별로 구성한 학습 공간입니다. 실제 조직도·제품 구조를 재현하지 않으며 전시물은 자체 제작 개념 모형입니다.' }], source },
    { chapter: '기초 용어', title: division.topic + ' 이해하기', summary: '기초 용어를 익히고 전시 모형에 연결해 보세요.',
      points: division.terms.map(([title, text]) => ({ title, text })), source },
    { chapter: '회사 공통', title: company.name, summary: company.common.intro,
      points: company.common.faqs.map(({ question, answer }) => ({ title: question, text: answer })),
      source: { label: '공식 회사 소개', url: company.sources.find(item => item.id === 'S01').url } },
    { chapter: '방문 목적', title: '사업부에서 회사 전체로', summary: division.name + '의 전시를 본 뒤 목적별 회사 공통 원고를 비교해 보세요.',
      points: [{ title: '관점별 회사 원고', text: '고객은 문의, 방문객은 사례, 취업준비생은 직무, 신규입사자는 공개 업무 흐름을 읽습니다. 사업부별 내부 직무·절차를 확정한 자료는 아닙니다.' },
        { title: '현재 표시 상태', text: '현재 부스는 공통 소개입니다. 1F 공통 입장권 계약이 연결되면 유형을 적용할 수 있습니다. 검토 화면에서 고른 관점은 입장권을 변경하지 않습니다.' }],
      source: { label: '방문 목적별 회사 원고 · 새 탭', url: '/floors/2f/review.html?company=' + company.id + '&division=' + division.id } },
    { chapter: '체험', title: division.event.title, summary: division.event.intro + ' · 약 30초 · 제한 시간 없음',
      points: [{ title: '체험의 의미', text: division.event.connection },
        { title: '가상 체험 안내', text: '실제 제품의 성능·설계·조립·정비·운용 절차와 무관한 학습용 체험입니다. 새 탭에서 시작하고 소개로 복귀를 누르세요.' }],
      source: { label: division.event.title + ' 시작 · 새 탭', url: eventUrl } },
  ];
}

// Explicit 2F custom floor plan. The common decorator receives the same mutable
// room booth registry that the world uses for raycasts, proximity and seating.
// We populate it here instead of changing the six-kiosk whitebox auto-layout.
export function placeDivisionBooths() {
  const ids = new Set();
  return divisions.map((division, index) => {
    if (ids.has(division.id)) throw Error('Duplicate 2F division: ' + division.id);
    ids.add(division.id);
    const company = companies.companies.find(item => item.id === division.companyId);
    if (!company) throw Error('Unknown 2F parent company');
    return { id: division.id, companyId: company.id, name: company.name + ' · ' + division.name,
      division, content: division.intro, slides: divisionSlides(division), ...positions[index] };
  });
}
