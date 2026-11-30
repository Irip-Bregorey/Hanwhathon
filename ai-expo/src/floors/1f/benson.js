import { button, element } from '../../exhibit.js';

if (import.meta.env) void import('./benson.css');

export const bensonFlavors = [
  { name: '저지밀크 & 말돈솔트', color: '#f1dfb9', shade: '#be9769', detail: '부드러운 저지 우유와 말돈 소금' },
  { name: '초콜릿칩 쿠키도우', color: '#d69e64', shade: '#8f563c', detail: '쫀득한 쿠키도우와 초콜릿칩' },
  { name: '다크초콜릿 브라우니', color: '#805043', shade: '#46251d', detail: '진한 다크초콜릿과 브라우니' },
  { name: '쿠키 & 크림', color: '#eadbc6', shade: '#9a7d68', detail: '바닐라 아이스크림과 크림 샌드 쿠키' },
  { name: '민트초콜릿 & 쿠키', color: '#96d1b0', shade: '#4b8d70', detail: '산뜻한 민트와 바삭한 초콜릿 쿠키' },
  { name: '라즈베리 루즈 소르베', color: '#e38499', shade: '#b43a61', detail: '라즈베리와 체리의 상큼한 소르베' },
];

function swatch(flavor, className) {
  const scoop = element('span', '', { className });
  scoop.setAttribute('aria-hidden', 'true');
  scoop.style.setProperty('--scoop-color', flavor.color);
  scoop.style.setProperty('--scoop-shade', flavor.shade);
  return scoop;
}

export const bensonExperience = {
  chapter: '벤슨 아이스크림 체험',
  title: '나만의 벤슨 아이스크림 만들기',
  summary: '컵 또는 콘을 고르고 아이스크림 맛을 한 가지 또는 두 가지 담아 보세요.',
  points: [],
  source: { label: '벤슨 공식 메뉴', url: 'https://www.bensonicecream.com/' },
  createActivity() {
    const base = import.meta.env?.BASE_URL ?? '/';
    const selected = [];
    let container = '컵';
    let finished = false;
    const root = element('section', '', { className: 'benson-experience' });
    const preview = element('div', '', { className: 'benson-preview' });
    const cup = element('div', '', { className: 'benson-cup' });
    const scoops = element('div', '', { className: 'benson-scoops' });
    const cupBody = element('div', '', { className: 'benson-cup-body' });
    cupBody.append(element('img', '', { src: `${base}floors/1f/benson-logo.png`, alt: 'Benson' }));
    cup.append(scoops, cupBody);
    const status = element('p', '', { className: 'benson-status', role: 'status' });
    preview.append(cup, status);

    const choices = element('fieldset', '', { className: 'benson-flavors' });
    choices.append(element('legend', '아이스크림 맛 선택'));
    const actions = element('div', '', { className: 'benson-actions' });
    const finish = button('아이스크림 완성', () => {
      if (!selected.length || finished) return;
      finished = true;
      update();
      reset.focus();
    }, { className: 'primary' });
    const reset = button('다시 고르기', () => {
      selected.length = 0;
      container = '컵';
      finished = false;
      update();
      options[0].focus();
    });
    actions.append(finish, reset);
    const containers = element('fieldset', '', { className: 'benson-containers' });
    containers.append(element('legend', '담을 용기'));
    const containerButtons = ['컵', '콘'].map(name => {
      const option = button(name, () => { container = name; update(); });
      containers.append(option);
      return option;
    });

    const options = bensonFlavors.map((flavor, index) => {
      const option = button('', () => {
        const previous = selected.indexOf(index);
        if (previous !== -1) selected.splice(previous, 1);
        else if (selected.length < 2) selected.push(index);
        update();
      }, { className: 'benson-flavor' });
      const description = element('span', '');
      description.append(element('strong', flavor.name), element('small', flavor.detail));
      option.append(swatch(flavor, 'benson-swatch'), description);
      choices.append(option);
      return option;
    });
    const menu = element('div', '', { className: 'benson-menu' });
    menu.append(containers, choices, actions);
    root.append(preview, menu);

    function update() {
      const flavors = selected.map(index => bensonFlavors[index]);
      cup.classList.toggle('benson-cup--cone', container === '콘');
      containerButtons.forEach(option => {
        option.setAttribute('aria-pressed', String(option.textContent === container));
        option.disabled = finished;
      });
      options.forEach((option, index) => {
        const chosen = selected.includes(index);
        option.setAttribute('aria-pressed', String(chosen));
        option.disabled = finished || (!chosen && selected.length === 2);
      });
      scoops.replaceChildren(...flavors.map(flavor => swatch(flavor, 'benson-scoop')));
      const names = flavors.map(flavor => flavor.name).join(' · ');
      status.textContent = finished ? `벤슨 ${container} 완성! ${names}` : names || '아직 선택한 맛이 없습니다.';
      finish.disabled = finished || !selected.length;
      reset.disabled = !selected.length;
    }

    update();
    return root;
  },
};
