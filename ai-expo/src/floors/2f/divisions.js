import companies from '../../../public/floors/2f/companies.json' with { type: 'json' };
import allocation from '../../../public/floors/2f/divisions.json' with { type: 'json' };
import { getVisitorType, visitorTypes } from '../../visitor-ticket.js';

// Editorial manuscripts predate the shared ticket ID for new hires.
const manuscriptType = id => id === 'new-hire' ? 'newcomer' : id;

export const divisions = allocation.divisions;
export const positions = divisions.map((_, index) => ({ x: [-10, -3, 4][index % 3], z: [-7, 0, 7][Math.floor(index / 3)] }));

export function divisionSlides(division, visitorType = null) {
  const company = companies.companies.find(item => item.id === division.companyId);
  const source = { ...division.source, label: division.source.title + ' · 확인 ' + allocation.checked };
  const eventUrl = '/floors/2f/event.html?company=' + company.id + '&division=' + division.id
    + (Object.hasOwn(visitorTypes, visitorType) ? '&type=' + manuscriptType(visitorType) : '');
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
    { chapter: '방문 목적', title: '입장권에 맞춰 살펴보기', summary: '1F 리셉션에서 선택한 방문 유형에 맞는 설명이 부스 소개 앞부분에 표시됩니다.',
      points: [{ title: '목적별 안내', text: '고객은 공식 문의, 방문객은 사례, 취업준비생은 직무와 결과물, 신규입사자는 공개 사업 흐름과 첫 학습 질문을 살펴봅니다.' },
        { title: '유형 변경', text: '방문 목적이 바뀌면 1F 리셉션에서 입장권 유형을 변경한 뒤 다시 방문하세요. 미발급 상태에서는 공통 회사·사업부 소개를 볼 수 있습니다.' }],
      source: { label: '공식 회사 소개', url: company.sources.find(item => item.id === 'S01').url } },
    { chapter: '체험', title: division.event.title, summary: division.event.intro + ' · 약 30초 · 제한 시간 없음',
      points: [{ title: '체험의 의미', text: division.event.connection },
        { title: '가상 체험 안내', text: '실제 제품의 성능·설계·조립·정비·운용 절차와 무관한 학습용 체험입니다. 새 탭에서 시작하고 소개로 복귀를 누르세요.' }],
      source: { label: division.event.title + ' 시작 · 새 탭', url: eventUrl } },
  ];
}

export function divisionVisitorSlides(division, visitorType) {
  if (!Object.hasOwn(visitorTypes, visitorType)) return [];
  const company = companies.companies.find(item => item.id === division.companyId);
  const profile = company.profiles[manuscriptType(visitorType)];
  const official = id => {
    const source = company.sources.find(item => item.id === id);
    return { label: source.title + ' · 공식 자료', url: source.url };
  };
  const evidence = claims => {
    const ids = claims.flatMap(id => company.facts.find(([key]) => key === id)?.[2] ?? []);
    return official(ids[0] ?? profile.cta.source);
  };
  return [
    { chapter: '맞춤 안내', title: profile.title, summary: profile.summary,
      points: [{ title: company.name + ' · ' + division.name, text: division.intro },
        { title: '이번 관람의 관점', text: visitorTypes[visitorType] + ' 관점의 회사 안내입니다. 아래 사업부 전시와 연결해 읽어 보세요.' }],
      source: { label: profile.cta.label, url: official(profile.cta.source).url } },
    ...profile.cards.map((card, index) => ({ chapter: '맞춤 카드 ' + (index + 1), title: card.title,
      summary: card.text, points: [], source: evidence(card.claims) })),
    ...profile.faqs.map((faq, index) => ({ chapter: '맞춤 FAQ ' + (index + 1), title: faq.question,
      summary: faq.answer, points: [], source: evidence(faq.claims) })),
    { chapter: '공식 다음 행동', title: profile.cta.label,
      summary: visitorTypes[visitorType] + ' 관점에서 더 확인할 내용은 아래 회사 공식 안내에서 살펴보세요.',
      points: [{ title: '확인 범위', text: '사업부별 계약 조건·채용 상태·사내 절차를 확정하지 않습니다. 회사 공개 자료와 학습용 예시를 구분해 읽어 주세요.' }],
      source: { label: profile.cta.label, url: official(profile.cta.source).url } },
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
      division, content: division.intro,
      get slides() { return divisionSlides(division, getVisitorType()); },
      slidesByVisitorType: Object.fromEntries(Object.keys(visitorTypes).map(type => [type, divisionVisitorSlides(division, type)])),
      ...positions[index] };
  });
}
