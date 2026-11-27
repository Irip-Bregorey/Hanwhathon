import { divisionProfile } from '../../../public/floors/2f/division-profile.mjs';
import companies from '../../../public/floors/2f/companies.json' with { type: 'json' };
import allocation from '../../../public/floors/2f/divisions.json' with { type: 'json' };
import editorial from '../../../public/floors/2f/division-content.json' with { type: 'json' };
import { getVisitorType, visitorTypes } from '../../visitor-ticket.js';

// Editorial manuscripts predate the shared ticket ID for new hires.
const manuscriptType = id => id === 'new-hire' ? 'newcomer' : id;
const readingGuides = {
  customer: '도입·이용을 검토하는 관점에서 적용 범위, 확인할 조건과 공식 문의 경로를 한 번에 살펴보세요.',
  visitor: '처음 접하는 분도 읽을 수 있도록 일상·산업 사례에서 시작합니다. 낯선 용어는 공통 기초 용어에서도 풀어 볼 수 있습니다.',
  jobseeker: '전공 지식이 없어도 사업의 문제 → 맡는 역할 → 업무 결과물 순서로 직무를 탐색할 수 있습니다.',
  'new-hire': '사업의 입력과 결과, 협업 접점과 첫 학습 질문을 정리합니다.',
};
const exhibitImage = division => ({ src: '/floors/2f/illustrations/' + division.model + '.svg',
  alt: division.topic + '을 표현한 자체 제작 개념 일러스트', caption: division.name + ' · 사업 이해를 위한 개념 이미지' });

export const divisions = allocation.divisions.map(division => ({ ...division,
  ...Object.fromEntries(['intro', 'business', 'terms', 'observe'].map(key => [key, editorial.divisions[division.id][key]])),
  source: editorial.divisions[division.id].sources[0],
}));
export const positions = divisions.map((_, index) => ({ x: [-10, -3, 4][index % 3], z: [-7, 0, 7][Math.floor(index / 3)] }));

export function divisionSlides(division, visitorType = null) {
  const company = companies.companies.find(item => item.id === division.companyId);
  const content = editorial.divisions[division.id];
  const source = { ...division.source, label: division.source.title + ' · 확인 ' + editorial.checked };
  const eventUrl = '/floors/2f/event.html?company=' + company.id + '&division=' + division.id
    + (Object.hasOwn(visitorTypes, visitorType) ? '&type=' + manuscriptType(visitorType) : '');
  return [
    { chapter: '사업부 소개', title: company.name + ' · ' + division.name, summary: division.intro,
      points: division.business.map(([title, text]) => ({ title, text })), source },
    { chapter: '전시 관찰', title: division.topic, summary: division.caption,
      image: exhibitImage(division),
      points: [{ title: '모형에서 볼 포인트', text: division.observe }, { title: '사업을 이해하는 사례', text: content.example }], source },
    { chapter: '기초 용어', title: division.topic + ' 이해하기', summary: '기초 용어를 익히고 전시 모형에 연결해 보세요.',
      points: division.terms.map(([title, text]) => ({ title, text })), source },
    { chapter: '사업 흐름', title: division.name + ' · 사업의 연결', summary: content.subject + '의 역할과 협업 접점을 순서대로 살펴보세요.',
      points: content.flow.map(([title, text]) => ({ title, text })), source },
    { chapter: '체험', title: division.event.title, summary: division.event.intro + ' · 약 30초 · 제한 시간 없음',
      points: [{ title: '사업과 연결해 보기', text: content.example },
        { title: '참여 방법', text: '아래 시작 링크에서 안내를 읽고 카드를 선택하세요. 완료 후 결과를 확인하고 다시 도전하거나 소개로 돌아올 수 있습니다.' }],
      source: { label: division.event.title + ' 시작 · 새 탭', url: eventUrl } },
  ].map(slide => ({ ...slide, layout: 'cardnews' }));
}

export function divisionVisitorSlides(division, visitorType) {
  if (!Object.hasOwn(visitorTypes, visitorType)) return [];
  const company = companies.companies.find(item => item.id === division.companyId);
  const profile = company.profiles[manuscriptType(visitorType)];
  const content = editorial.divisions[division.id];
  const source = { label: content.sources[0].title, url: content.sources[0].url };
  const point = ([title, text]) => ({ title, text, source });
  const role = divisionProfile(content, visitorType);
  const actionSource = visitorType === 'jobseeker'
    ? company.sources.find(item => item.id === profile.cta.source) : content.sources[0];
  return [
    { chapter: '맞춤 안내', title: division.name + ' · ' + visitorTypes[visitorType], summary: role.summary,
      points: [{ title: company.name + ' · ' + division.name, text: division.intro },
        { title: '대표 사업의 핵심', text: content.example }], source },
    { chapter: '카드뉴스', title: '카드뉴스 · ' + visitorTypes[visitorType], summary: readingGuides[visitorType],
      layout: 'cardnews', image: exhibitImage(division),
      points: role.cards.map(point), source },
    { chapter: 'FAQ', title: 'FAQ', summary: visitorTypes[visitorType] + ' 관점에서 자주 묻는 질문을 모았습니다.', layout: 'faq',
      points: role.faqs.map(point), source },
    { chapter: '공식 다음 행동', title: role.action[0], summary: role.action[1],
      points: content.sources.map(item => ({ title: item.title, text: content.subject + '의 제품과 사업 설명을 공식 원문에서 이어서 확인하세요.', source: { label: '공식 자료 열기', url: item.url } })),
      source: { label: role.action[0], url: actionSource.url } },
  ].map(slide => ({ ...slide, layout: slide.layout ?? 'cardnews' }));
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
