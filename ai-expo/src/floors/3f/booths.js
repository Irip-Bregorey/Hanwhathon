import hanwhaEnergy from './content/hanwha-energy.json' with { type: 'json' };
import qcells from './content/qcells.json' with { type: 'json' };
import hanwhaImpact from './content/hanwha-impact.json' with { type: 'json' };
import hanwhaPower from './content/hanwha-power.json' with { type: 'json' };
import hanwhaOcean from './content/hanwha-ocean.json' with { type: 'json' };
import hanwhaEngine from './content/hanwha-engine.json' with { type: 'json' };
import hanwhaAdvancedMaterials from './content/hanwha-advanced-materials.json' with { type: 'json' };
import hanwhaTotalenergies from './content/hanwha-totalenergies.json' with { type: 'json' };
import yeocheonNcc from './content/yeocheon-ncc.json' with { type: 'json' };
import { createAudienceSlides } from '../../audience-slides.js';
import { audienceExamples } from './audience-content.js';

export const companies = [hanwhaEnergy, qcells, hanwhaImpact, hanwhaPower, hanwhaOcean, hanwhaEngine, hanwhaAdvancedMaterials, hanwhaTotalenergies, yeocheonNcc];
const eventLabels = [
  '낮에 만든 전기를 저녁에 쓰려면', '우리 지붕의 태양광 배치', '에너지 전환 실증 계획 고르기',
  '발전 설비 점검 카드', '배 조종해보기 · 항만 접안', '엔진에서 추진축까지',
  '가벼운 부품의 단면 설계', '수지에서 생활용품까지', '석유화학 기초원료 흐름 맞추기',
];

function slide(chapter, name, heading, summary, points, source) {
  return { chapter, title: name + ' · ' + heading, summary, points, source };
}

export const booths = companies.map(({ id, name, zone, theme, exhibit, common, profiles }, index) => {
  const companySource = common.sources[0];
  const caseSource = common.sources[1];
  const event = slide('체험 시작', name, eventLabels[index], '예시 전시 체험을 열어 보세요. 체험 후 부스로 돌아올 수 있습니다.', [],
    { label: '체험 시작', url: '/floors/3f/event.html?booth=' + id });
  const slides = [
    slide('회사 소개', name, theme, common.summary, common.cards.slice(0, 2), companySource),
    slide('전시 관람', name, '사례와 기초 용어', exhibit, common.cards.slice(2), caseSource),
    slide('공통 FAQ', name, '자주 묻는 질문', '', common.faq, companySource),
    event,
  ];
  const profileSlides = Object.fromEntries(Object.entries(profiles).map(([profile, item]) => [
    profile, [
      slide('맞춤 소개', name, item.title, item.summary, [], item.action),
      slide('주요 카드', name, item.title, '', item.cards, item.action),
      slide('맞춤 FAQ', name, '자주 묻는 질문', '', item.faq, item.action),
      slide('다음 행동', name, item.action.label, '회사 공식 페이지에서 최신 정보와 적용 범위를 확인하세요.', [], item.action),
      event,
    ],
  ]));
  const [example, job, task] = audienceExamples[id];
  const tailored = createAudienceSlides({ name, summary: common.summary, example, job, task,
    observation: profiles.visitor.cards[1].text,
    term: [profiles.visitor.cards[2].title.replace('기초 용어 · ', ''), profiles.visitor.cards[2].text +
      (id === 'hanwha-ocean' ? ' 선박의 크기뿐 아니라 어떤 화물을 운송하는지 구분하는 이름입니다.' : '')],
    workflow: profiles.newHire.summary + ' ' + profiles.newHire.cards.map(card => card.text).join(' '),
    source: companySource, career: profiles.jobseeker.action });
  return { id, name, zone, theme, content: common.summary, slides: slides.map(item => ({ ...item, layout: item.chapter.includes('FAQ') ? 'faq' : 'cardnews' })), profileSlides,
    slidesByVisitorType: { ...profileSlides, 'new-hire': profileSlides.newHire, ...tailored } };
});
