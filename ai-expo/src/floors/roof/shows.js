import { button, element } from '../../exhibit.js';
import { scripts } from './show-content.js';

const hasActivityHook = import.meta.env && Object.keys(import.meta.glob('../../visitor-ticket.js')).length > 0;

const showDetails = {
  fireworks: {
    name: '한화 불꽃놀이 공연',
    title: '밤하늘 연출하기',
    summary: '첫 장면과 피날레를 고르고 완성된 디지털 공연을 봅니다. 약 30초.',
    startLabel: '불꽃 공연 체험 시작',
  },
  launch: {
    name: '우주선 발사쇼',
    title: '가상 관측 임무',
    summary: '세 장면의 순서를 맞추고 발사쇼와 위성 소식 확인을 체험합니다. 약 30초.',
    startLabel: '가상 관측 임무 시작',
  },
};

export function createShowBooth(id) {
  const { name, title, summary, startLabel } = showDetails[id];
  const { common, visitors } = scripts[id];
  const activityPath = `${import.meta.env?.BASE_URL ?? '/'}floors/roof/show.html`;
  const event = {
    chapter: '체험', title, summary, points: [],
  };
  return {
    id,
    name,
    slides: hasActivityHook ? common : [
      { ...common[0], summary: `${common[0].summary} 방문 유형별 자료는 1F 안내데스크의 입장권 연동 뒤 제공됩니다.` },
      ...common.slice(1),
      { ...event, source: { label: `${startLabel} (새 탭)`, url: `${activityPath}#${id}` } },
    ],
    slidesByVisitorType: visitors,
    activity: {
      slide: event,
      startLabel,
      render({ returnToSlides }) {
        const root = element('section', '');
        const frame = element('iframe', '', { title, src: `${activityPath}?embed=1#${id}` });
        frame.style.cssText = 'display:block;width:100%;height:min(56vh,520px);min-height:300px;border:0;border-radius:12px';
        root.append(frame, button('소개자료로 돌아가기', returnToSlides));
        return root;
      },
    },
  };
}
