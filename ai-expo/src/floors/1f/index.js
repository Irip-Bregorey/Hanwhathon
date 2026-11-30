import { ticketActivity } from './activities.js';
import { photoExperience } from './photo-activity.js';
import { receptionSlides, receptionVisitorSlides } from './slides.js';
import { decorateWelcomeFloor } from './exhibition.js';
import { createHdnaExperience } from './h-dna/ui.js';

const { VITE_CAREER_CAFE_URL, BASE_URL = '/' } = import.meta.env ?? {};
const careerCafeUrl = VITE_CAREER_CAFE_URL?.trim() || `${BASE_URL}career-cafe/`;

export default {
  name: '웰컴 로비 & 커리어 플레이그라운드',
  arrivalYaw: Math.PI / 2,
  decorate: decorateWelcomeFloor,
  careerCafeUrl,
  booths: [
    // Reception remains first because the entrance and existing decorators use its slot.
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
      slides: [photoExperience],
    },
    {
      id: 'hanwha-four-cut',
      name: '한화네컷',
      slides: [{
        chapter: '한화네컷',
        title: '우리의 순간을, 한화네컷으로.',
        summary: '동기들과 사진 네 장을 찍고, 한화 프레임을 골라 기념 포토스트립을 저장하세요.',
        points: [],
        createActivity() {
          const link = document.createElement('a');
          link.className = 'presentation-source';
          link.href = `${BASE_URL}floors/1f/four-cut.html`;
          link.textContent = '한화네컷 열기 →';
          return link;
        },
      }],
    },
    {
      id: 'h-dna',
      name: 'FIND YOUR H-DNA',
      slides: [{ chapter: 'H-DNA 인재 유형 테스트', title: 'FIND YOUR H-DNA', summary: '내 안에 숨겨진 한화 DNA를 찾아서', points: [], createActivity(closeBooth) { return createHdnaExperience({ onHome: closeBooth }); } }],
    },
    {
      id: 'interview-booth',
      name: '면접부스',
      slides: [{
        chapter: '1F 커리어 체험',
        title: '면접부스',
        summary: '지원 직무에 맞춘 한국어 모의 면접을 다섯 문항으로 연습하고 피드백을 받아 보세요.',
        points: [],
        createActivity() {
          const link = document.createElement('a');
          link.className = 'presentation-source';
          link.href = `${BASE_URL}interview.html`;
          link.textContent = '면접부스 입장 →';
          return link;
        },
      }],
    },
    {
      id: 'benson-career-cafe',
      name: 'BENSON CAREER CAFÉ',
      slides: [{
        chapter: '커리어 카페',
        title: '오늘의 커리어 고민, 한 스쿱 어때?',
        summary: '관심 있는 커리어 메뉴에서 답을 찾거나 HR에 질문을 남겨보세요.',
        points: [],
        createActivity() {
          const link = document.createElement('a');
          link.className = 'presentation-source';
          if (careerCafeUrl) {
            link.href = careerCafeUrl;
            link.textContent = '벤슨 커리어 카페 입장 →';
          } else {
            link.textContent = '카페 주소 미설정';
          }
          return link;
        },
      }],
    },
  ],
};
