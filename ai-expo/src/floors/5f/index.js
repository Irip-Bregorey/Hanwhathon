import { decorateTechHall } from './exhibition.js';
import { createDockActivity, createViewActivity } from './activities.js';
import { roboticsSlides, visionSlides } from './slides.js';
import { semitechBooth, resortBooth } from './additional-booths.js';
import { createAudienceSlides } from '../../audience-slides.js';
import { techAudience } from './audience-content.js';

export default {
  name: '테크·라이프 존',
  decorate: decorateTechHall,
  arrivalYaw: Math.PI / 2,
  booths: [
    semitechBooth,
    {
      id: 'hanwha-vision',
      name: '한화비전',
      slides: [...visionSlides, {
        chapter: '체험',
        title: '전시장 사각지대 찾기',
        summary: '가상 카메라를 돌려 입구와 전시물 두 곳을 모두 시야 안에 넣고 확인하세요. 도형은 가상 전시장의 구역을 나타냅니다.',
        points: [],
        createActivity: createViewActivity,
      }],
    },
    {
      id: 'hanwha-robotics',
      name: '한화로보틱스',
      slides: [...roboticsSlides, {
        chapter: '체험',
        title: '물류 도크의 협동로봇',
        summary: '방향 버튼으로 이동하고, 집기·놓기로 상자 두 개를 적재대에 보내세요. 통행 금지 칸이 있는 가상 창고입니다.',
        points: [],
        createActivity: createDockActivity,
      }],
    },
    resortBooth,
  ].map(booth => ({ ...booth,
    slides: booth.slides.map(slide => ({ ...slide,
      summary: slide.summary.replace(' 방문 유형별 안내는 1F 안내데스크 연동 후 제공됩니다.', ''),
      layout: slide.chapter.includes('FAQ') ? 'faq' : 'cardnews',
    })),
    slidesByVisitorType: createAudienceSlides({ name: booth.name, ...techAudience[booth.id] }),
  })),
};
