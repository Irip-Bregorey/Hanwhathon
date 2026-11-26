import { photoActivity, ticketActivity } from './activities.js';
import { photoSlides, photoVisitorSlides, receptionSlides, receptionVisitorSlides } from './slides.js';
import { decorateWelcomeFloor } from './exhibition.js';
import { timeActivity, dreamActivity } from './experiences/index.js';

export default {
  name: '웰컴 로비 & 커리어 플레이그라운드',
  arrivalYaw: Math.PI / 2,
  decorate: decorateWelcomeFloor,
  booths: [
    {
      id: 'reception',
      name: '리셉션 데스크',
      slides: receptionSlides,
      slidesByVisitorType: receptionVisitorSlides,
      activity: ticketActivity,
    },
    {
      id: 'employee-badge-photo',
      name: '나만의 한화인 사원증 만들기 포토부스',
      slides: photoSlides,
      slidesByVisitorType: photoVisitorSlides,
      activity: photoActivity,
    },
    {
      id: 'time-travel',
      name: 'HANWHA TIME TRAVEL',
      content: '역사의 중요한 순간에서 당신의 선택을 남겨보세요.',
      activity: timeActivity,
    },
    {
      id: 'dream-wall',
      name: 'HANWHA DREAM WALL',
      content: '한화와 함께 만들고 싶은 미래를 별로 남겨보세요.',
      activity: dreamActivity,
    },
  ],
};
