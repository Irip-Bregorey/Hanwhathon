import { button, element } from '../../exhibit.js';
import { createProfileForm } from '../../visitor-profile-form.js';
import { getVisitorProfile, setVisitorProfile, profileSignature } from '../../visitor-profile.js';
export { photoActivity } from './photo-activity.js';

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
  render({ visitorTicket, returnToSlides, closeBooth, admission = false }) {
    const area = element('section', '', { className: admission ? 'lobby-activity admission-ticket' : 'lobby-activity' });
    const options = element('fieldset', '', { className: 'ticket-options' });
    options.append(element('legend', '방문 유형을 선택하세요'));
    const form = element('form', '', { className: 'ticket-form' });
    const status = element('output', '', { className: 'ticket-result' });
    status.setAttribute('aria-live', 'polite');
    const current = visitorTicket.getType();
    let selected = current;
    let draft = (visitorTicket.getProfile || getVisitorProfile)();
    let savedSignature = profileSignature(draft);
    const submit = element('button', admission ? '전시 입장' : current ? '입장권 변경' : '입장권 발급', {
      type: 'submit', className: 'primary', disabled: !selected || (!admission && selected === current),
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
    actions.append(submit);
    if (!admission) actions.append(returnButton(returnToSlides), exit);
    form.append(createProfileForm(draft, value => {
      draft = value;
      submit.disabled = !Object.hasOwn(visitorTicket.types, selected)
        || (!admission && selected === visitorTicket.getType() && profileSignature(draft) === savedSignature);
    }, { visitorOptions: options }));
    if (!admission) form.append(status);
    form.append(actions);
    area.append(form);

    function showTicket(id, message) {
      status.replaceChildren(element('span', message), element('strong', visitorTicket.types[id]));
    }

    if (current) showTicket(current, '현재 입장권');
    else status.textContent = '아직 발급된 입장권이 없습니다.';

    form.addEventListener('change', event => {
      if (event.target.name?.startsWith('profile-')) return;
      selected = event.target.value;
      submit.disabled = !Object.hasOwn(visitorTicket.types, selected)
        || (!admission && selected === visitorTicket.getType() && profileSignature(draft) === savedSignature);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!Object.hasOwn(visitorTicket.types, selected)) return;
      const previous = visitorTicket.getType();
      if (!admission && selected === previous && profileSignature(draft) === savedSignature) return;
      if (profileSignature(draft) !== savedSignature) (visitorTicket.setProfile || setVisitorProfile)(draft);
      savedSignature = profileSignature(draft);
      visitorTicket.issue(selected);
      if (admission) {
        closeBooth();
        return;
      }
      showTicket(selected, previous ? '입장권 변경 완료' : '입장권 발급 완료');
      submit.textContent = '입장권 변경';
      submit.disabled = true;
      exit.focus();
    });
    return area;
  },
};
