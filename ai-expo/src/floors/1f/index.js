import { photoActivity, ticketActivity } from './activities.js';
import { photoSlides, photoVisitorSlides, receptionSlides, receptionVisitorSlides } from './slides.js';
import { decorateWelcomeFloor } from './exhibition.js';
import { diningBooths } from './dining.js';

export default {
  name: '웰컴 로비 & Hanwha Playground',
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
    ...diningBooths,
  ],
};
