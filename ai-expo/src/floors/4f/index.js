import { decorateFinanceHall } from './exhibition.js';
import { hanwhaInsuranceSlides } from './hanwha-insurance-slides.js';
import { hanwhaInsuranceVisitorSlides } from './hanwha-insurance-visitor-slides.js';
import { createAudienceSlides } from '../../audience-slides.js';
import { financeAudience } from './audience-content.js';

export default {
  name: '금융 존',
  decorate: decorateFinanceHall,
  arrivalYaw: Math.PI / 2,
  // 한화그룹 그룹사현황의 Finance 분류: https://www.hanwha.co.kr/business/group.do
  booths: [
    { id: 'hanwha-life', name: '한화생명', content: '생명보험 전시 · 생활 속 위험에 어떻게 대비하는지 살펴보는 공간입니다.' },
    {
      id: 'hanwha-general-insurance',
      name: '한화손해보험',
      slides: hanwhaInsuranceSlides,
      slidesByVisitorType: hanwhaInsuranceVisitorSlides,
      luckyDraw: true,
    },
    { id: 'hanwha-life-financial-service', name: '한화생명금융서비스', content: '보험 상담 전시 · 보험을 알아볼 때 어떤 정보를 확인하고 질문할지 살펴보는 공간입니다.' },
    { id: 'hanwha-investment-securities', name: '한화투자증권', content: '증권 전시 · 시장에서 거래되는 금융상품과 투자 정보의 기본 개념을 살펴보는 공간입니다.' },
    { id: 'hanwha-asset-management', name: '한화자산운용', content: '자산운용 전시 · 여러 자산으로 포트폴리오를 구성하는 기본 개념을 살펴보는 공간입니다.' },
    { id: 'hanwha-savings-bank', name: '한화저축은행', content: '저축 전시 · 예금과 적금의 기본 개념을 살펴보는 공간입니다.' },
  ].map(booth => ({ ...booth,
    slides: (booth.slides ?? [{ chapter: '사업 소개', title: booth.name,
      summary: financeAudience[booth.id].summary,
      points: [{ title: financeAudience[booth.id].term[0], text: financeAudience[booth.id].term[1] },
        { title: '관람 포인트', text: financeAudience[booth.id].observation }],
      source: financeAudience[booth.id].source,
    }]).map(slide => ({ ...slide, layout: slide.chapter.includes('FAQ') ? 'faq' : 'cardnews' })),
    slidesByVisitorType: {
    ...booth.slidesByVisitorType,
    ...createAudienceSlides({ name: booth.name, ...financeAudience[booth.id] }),
  } })),
};
