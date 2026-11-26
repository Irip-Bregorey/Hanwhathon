import { button, element } from '../../exhibit.js';
import { createActivity } from './activities.js';

function slide(chapter, title, summary, points, source) {
  return { chapter, title, summary, points: points.map(([title, text]) => ({ title, text })), source };
}

function chipAlignment(onReturn) {
  return createActivity(onReturn, ({ grid, controls, status, complete }) => {
    let x = 0;
    let y = 2;
    grid.classList.add('tech-alignment');
    grid.setAttribute('aria-label', '3행 3열 칩 정렬 판');
    function render() {
      grid.replaceChildren(...Array.from({ length: 9 }, (_, index) => {
        const active = index === y * 3 + x;
        const cell = element('span', [active && '칩', index === 4 && '목표'].filter(Boolean).join(' · ') || '—');
        cell.dataset.active = active;
        return cell;
      }));
      status.textContent = '칩 위치 · ' + (y + 1) + '행 ' + (x + 1) + '열';
    }
    function move(dx, dy) {
      x = Math.min(2, Math.max(0, x + dx));
      y = Math.min(2, Math.max(0, y + dy));
      render();
    }
    controls.append(button('↑ 위', () => move(0, -1)), button('↓ 아래', () => move(0, 1)),
      button('← 왼쪽', () => move(-1, 0)), button('→ 오른쪽', () => move(1, 0)),
      button('정렬 확인', () => {
        if (x === 1 && y === 1) complete('완료 · 칩과 목표 위치가 일치합니다. 반도체 접합 장비에서 위치 정렬은 접합 전 확인하는 단계입니다.');
        else status.textContent = '칩이 목표와 어긋나 있습니다. 가운데 칸으로 이동하세요.';
      }));
    render();
  });
}

const menus = [
  ['스타터', [['토마토 샐러드', '산뜻한 산미'], ['버섯 수프', '부드러운 식감']]],
  ['메인', [['구운 닭고기', '담백한 구이'], ['채소 리소토', '크리미한 식감']]],
  ['디저트', [['과일 컵', '가벼운 단맛'], ['요거트 무스', '부드럽고 상큼한 맛']]],
];

function tastingLounge(onReturn) {
  return createActivity(onReturn, ({ grid, controls, status, complete }) => {
    grid.classList.add('tech-menu');
    let occasion = '';
    const courses = [];
    function chooseStage() {
      const course = menus[courses.length];
      if (!course) {
        grid.replaceChildren(...courses.map(name => element('span', name)));
        complete('완료 · ' + occasion + ' 코스를 구성했습니다. 식사 목적과 각 코스의 맛·식감이 라운지 경험을 구성합니다.');
        return;
      }
      const [stage, options] = course;
      status.textContent = occasion + ' · ' + stage + '를 선택하세요.';
      controls.replaceChildren(...options.map(([name, detail]) => button(name, () => {
        courses.push(name + ' · ' + detail);
        grid.replaceChildren(...courses.map(choice => element('span', choice)));
        chooseStage();
      })));
      controls.querySelector('button').focus();
    }
    status.textContent = '라운지를 방문한 상황을 고르세요.';
    controls.append(...['가족 식사', '레저 후 휴식'].map(label => button(label, () => {
      occasion = label;
      chooseStage();
    })));
  });
}

export const semitechBooth = {
  id: 'hanwha-semitech',
  name: '한화세미텍',
  slides: [
    slide('소개', '정밀하게 놓고 연결하는 장비', '한화세미텍은 반도체 장비, SMT 장비와 제조 소프트웨어를 제공합니다. 방문 유형별 안내는 1F 안내데스크 연동 후 제공됩니다.', [
      ['반도체 후공정', 'TC 본더는 열과 압력을 이용하는 접합 장비입니다.'],
      ['SMT', '칩마운터는 인쇄회로기판 위에 전자 부품을 배치하는 장비입니다.'],
    ], { label: '한화그룹 한화세미텍 소개', url: 'https://www.hanwha.com/companies/hanwha-semitech.do' }),
    slide('전시·FAQ', '접합 전에 위치를 맞추는 이유', '전시 모형의 헤드 아래에 있는 칩과 기판을 살펴보세요.', [
      ['후공정은 어떤 단계인가요?', '제조된 칩을 패키징하고 테스트하는 단계입니다.'],
      ['체험은 무엇을 보여주나요?', '칩과 목표 위치를 맞추는 관계를 단순한 격자로 표시합니다.'],
    ], { label: '공식 TC 본더 소개', url: 'https://www.hanwhasemitech.com/ko/product/semiconductor/tcbonder.asp' }),
    { ...slide('체험', '칩 정렬 미션', '방향 버튼으로 칩을 가운데 목표 칸에 놓고 정렬을 확인하세요.', []), createActivity: chipAlignment },
  ],
};

export const resortBooth = {
  id: 'hanwha-hotels-resorts',
  name: '한화호텔&리조트',
  slides: [
    slide('소개', '머무름과 여가를 설계하는 공간', '한화호텔&리조트는 호텔·리조트·레저 사업을 운영합니다. 방문 유형별 안내는 1F 안내데스크 연동 후 제공됩니다.', [
      ['호텔', '더 플라자는 서울 도심의 호텔입니다.'],
      ['리조트', '거제 벨버디어는 해양 마리나 콘셉트의 리조트입니다.'],
    ], { label: '한화그룹 한화호텔&리조트 소개', url: 'https://www.hanwha.co.kr/business/service/hotel_resort.do' }),
    slide('전시·FAQ', '객실부터 라운지까지', '해안 리조트와 라운지 모형에서 숙박과 식음, 여가가 한 여행에 어떻게 이어지는지 살펴보세요.', [
      ['라운지는 어떤 공간인가요?', '휴식이나 식음 경험을 제공하는 공간입니다. 제공 서비스는 시설마다 다릅니다.'],
      ['실제 객실은 어디서 찾아보나요?', '공식 한화리조트에서 시설별 객실과 이용 안내를 확인하세요.'],
    ], { label: '한화리조트 시설 안내', url: 'https://www.hanwharesort.co.kr/irsweb/resort3/index.do' }),
    { ...slide('체험', '가상 테이스팅 라운지', '방문 상황을 고르고 스타터·메인·디저트를 구성하세요. 가상 메뉴입니다.', []), createActivity: tastingLounge },
  ],
};
