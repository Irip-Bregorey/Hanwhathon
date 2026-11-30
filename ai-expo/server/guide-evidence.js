import { ticketHelp, normalize } from '../src/content/robot-guide.js';
import { mentionedBooths } from '../src/content/guide-synthesis.js';
import { resolveVisitorSlides } from '../src/visitor-ticket.js';

export function guideEvidence(floors, question, previousQuestion, type) {
  const explicit = mentionedBooths(question, floors);
  const q = normalize(question);
  const context = !explicit.length || /^(?:그럼|그러면)|(?:앞서|방금|이전|아까)/.test(q)
    ? mentionedBooths(previousQuestion, floors) : [];
  const relevant = [...new Map([...explicit, ...context].map(item => [item.floor.id + ':' + item.booth.id, item])).values()];
  const selected = relevant.length ? relevant : floors.filter(floor => q.includes(normalize(floor.label)) ||
    q.includes(floor.id === 'roof' ? '옥상' : floor.id[0] + '층')).flatMap(floor => floor.booths.map(booth => ({ floor, booth })));
  const materials = selected.slice(0, 6).map(({floor, booth}) => ({
    floor: floor.label, booth: booth.name,
    slides: resolveVisitorSlides(booth, type).slice(0, 4).map(slide => ({
      title: slide.title, summary: (slide.summary ?? '').slice(0, 360),
      points: (slide.points ?? []).slice(0, 2).map(point => ({ title: point.title, text: (point.text ?? '').slice(0, 180) })),
    })),
  }));
  const overview = floors.map(floor => ({ floor: floor.label, theme: floor.name, booths: floor.booths.map(booth => booth.name) }));
  return { overview, materials, site: {
    name: 'HANWHA UNIVERSE',
    introduction: '한화의 사업과 직무를 층별 부스와 체험으로 알아보는 가상 전시장입니다.',
    ticket: ticketHelp + ' 방문 유형에 맞는 부스 자료가 자동 표시됩니다.',
    controls: '바닥 클릭이나 탭으로 이동하고, 드래그로 시점을 돌리며, PC 휠로 확대·축소합니다. 엘리베이터 앞에서 층을 선택합니다.',
    chat: '1F 분양소에서 로봇을 선택하면 오른쪽 아래 AI 동행에서 전시 안내와 부스 추천을 받을 수 있습니다. 각 부스의 AI에게 물어보기는 해당 부스 전문 안내입니다.',
    examples: '각 층에는 무엇이 있나요? 입장권은 어디서 받나요? 부스는 어떻게 찾나요?',
  } };
}
