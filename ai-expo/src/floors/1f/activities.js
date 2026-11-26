import { button, element } from '../../exhibit.js';
import { drawBadge, badgeChoices } from './badge.js';

if (import.meta.env) void import('./activities.css');

const descriptions = {
  customer: '이용 전 확인 사항과 공식 문의 경로',
  visitor: '생활 속 사례와 전시 관람 포인트',
  jobseeker: '직무, 업무 결과물과 공식 채용정보',
  'new-hire': '공개 사업 흐름과 첫 학습 질문',
};

function returnButton(returnToSlides) {
  return button('소개자료로 돌아가기', returnToSlides);
}

export const ticketActivity = {
  startLabel: '입장권 선택하기',
  slide: {
    chapter: '입장권 발급',
    title: '디지털 입장권 받기',
    summary: '방문 목적을 선택하면 입장권에 유형이 표시됩니다. 이 데스크에서 유형을 변경할 수 있습니다.',
    points: [],
  },
  render({ visitorTicket, returnToSlides, closeBooth }) {
    const area = element('section', '', { className: 'lobby-activity' });
    const options = element('fieldset', '', { className: 'ticket-options' });
    options.append(element('legend', '방문 유형을 선택하세요'));
    const form = element('form', '', { className: 'ticket-form' });
    const status = element('output', '', { className: 'ticket-result' });
    status.setAttribute('aria-live', 'polite');
    const current = visitorTicket.getType();
    let selected = current;
    const submit = element('button', current ? '입장권 변경' : '입장권 발급', {
      type: 'submit', className: 'primary', disabled: !selected || selected === current,
    });

    for (const [id, label] of Object.entries(visitorTicket.types)) {
      const choice = element('input', '', { type: 'radio', name: 'visitor-type', value: id, checked: current === id });
      const text = element('span', '');
      text.append(element('strong', label), element('small', descriptions[id]));
      const option = element('label', '', { className: 'ticket-option' });
      option.append(choice, text);
      options.append(option);
    }
    const exit = button('리셉션으로 돌아가기', closeBooth);
    const actions = element('div', '', { className: 'lobby-actions' });
    actions.append(submit, returnButton(returnToSlides), exit);
    form.append(options, status, actions);
    area.append(form);

    function showTicket(id, message) {
      status.replaceChildren(element('span', message), element('strong', visitorTicket.types[id]));
    }

    if (current) showTicket(current, '현재 입장권');
    else status.textContent = '아직 발급된 입장권이 없습니다.';

    form.addEventListener('change', event => {
      selected = event.target.value;
      submit.disabled = selected === visitorTicket.getType();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!Object.hasOwn(visitorTicket.types, selected) || selected === visitorTicket.getType()) return;
      const previous = visitorTicket.getType();
      visitorTicket.issue(selected);
      showTicket(selected, previous ? '입장권 변경 완료' : '입장권 발급 완료');
      submit.textContent = '입장권 변경';
      submit.disabled = true;
      exit.focus();
    });
    return area;
  },
};

export const photoActivity = {
  startLabel: '포토부스 체험 시작',
  slide: {
    chapter: '포토부스 체험',
    title: '나만의 한화인 사원증 만들기',
    summary: '가상 아바타와 배경, 오늘 기억할 한화의 가치를 선택하세요. 완성한 기념 카드를 기기에 내려받을 수 있습니다.',
    points: [],
  },
  render({ returnToSlides, closeBooth }) {
    const area = element('section', '', { className: 'lobby-activity photo-activity' });
    const canvas = element('canvas', '', { width: 900, height: 560, className: 'badge-preview' });
    canvas.setAttribute('role', 'img');
    const form = element('form', '', { className: 'badge-form' });
    const fields = element('div', '', { className: 'badge-fields' });
    const status = element('p', '', { className: 'badge-status' });
    status.setAttribute('role', 'status');
    const actions = element('div', '', { className: 'lobby-actions' });
    const finish = element('button', '기념 카드 완성', { type: 'submit', className: 'primary', disabled: true });
    const back = returnButton(returnToSlides);
    const choices = [];
    badgeChoices.forEach(({ key, title, options }) => {
      const select = element('select', '', { name: key, required: true });
      select.append(element('option', '선택해 주세요', { value: '', disabled: true, defaultSelected: true }));
      options.forEach((option, index) => select.append(element('option', option.label, { value: String(index) })));
      const label = element('label', title);
      label.append(select);
      fields.append(label);
      choices.push(select);
    });

    function updatePreview() {
      const [avatar, background, value] = choices.map((choice, index) =>
        badgeChoices[index].options[Number(choice.value)]);
      drawBadge(canvas, avatar, background, value);
      canvas.setAttribute('aria-label', `${avatar.label}, ${background.label}, ${value.label} 조합의 기념 카드`);
      finish.disabled = choices.some(choice => choice.value === '');
      return value;
    }

    function edit() {
      for (const choice of choices) choice.disabled = false;
      actions.replaceChildren(finish, back);
      status.textContent = '세 항목을 선택하면 미리보기가 바뀝니다.';
      updatePreview();
    }

    form.addEventListener('change', updatePreview);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (finish.disabled || !form.reportValidity()) return;
      const value = updatePreview();
      for (const choice of choices) choice.disabled = true;
      const download = element('a', 'PNG 내려받기', {
        href: canvas.toDataURL('image/png'), download: 'hanwha-universe-souvenir.png', className: 'badge-download',
      });
      actions.replaceChildren(download, button('다시 만들기', () => {
        form.reset();
        edit();
        choices[0].focus();
      }), button('포토부스로 돌아가기', closeBooth), back);
      status.textContent = `기념 카드 완성. ${value.description}`;
      download.focus();
    });
    form.append(fields, status, actions);
    area.append(canvas, form);
    edit();
    return area;
  },
};
