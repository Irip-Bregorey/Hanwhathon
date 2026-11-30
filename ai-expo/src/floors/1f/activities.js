import { button, element } from '../../exhibit.js';
import { createProfileForm } from '../../visitor-profile-form.js';
import { getVisitorProfile, setVisitorProfile, profileSignature } from '../../visitor-profile.js';
export { photoActivity } from './photo-activity.js';

if (import.meta.env) void import('./activities.css');

function returnButton(returnToSlides) {
  return button('소개자료로 돌아가기', returnToSlides);
}

export const ticketActivity = {
  startLabel: '입장권 발급·관심 정보 변경',
  slide: {
    chapter: '입장권 발급',
    title: '디지털 입장권 받기',
    summary: '모든 방문객에게 취업준비생 입장권을 발급합니다. 관심 정보와 설명 깊이를 설정하고 이 데스크에서 변경할 수 있습니다.',
    points: [],
  },
  render({ visitorTicket, returnToSlides, closeBooth, admission = false }) {
    const area = element('section', '', { className: admission ? 'lobby-activity admission-ticket' : 'lobby-activity' });
    const form = element('form', '', { className: 'ticket-form' });
    const status = element('output', '', { className: 'ticket-result' });
    status.setAttribute('aria-live', 'polite');
    const current = visitorTicket.getType();
    const selected = 'jobseeker';
    let draft = (visitorTicket.getProfile || getVisitorProfile)();
    let savedSignature = profileSignature(draft);
    draft = { ...draft, readingLevel: draft.readingLevel || 'career' };
    const submit = element('button', admission ? '전시 입장' : current ? '입장권 변경' : '입장권 발급', {
      type: 'submit', className: 'primary', disabled: !admission && selected === current && profileSignature(draft) === savedSignature,
    });

    const exit = button('리셉션으로 돌아가기', closeBooth);
    const actions = element('div', '', { className: 'lobby-actions' });
    actions.append(submit);
    if (!admission) actions.append(returnButton(returnToSlides), exit);
    form.append(createProfileForm(draft, value => {
      draft = value;
      submit.disabled = !admission && selected === visitorTicket.getType() && profileSignature(draft) === savedSignature;
    }));
    if (!admission) form.append(status);
    form.append(actions);
    area.append(form);

    function showTicket(id, message) {
      status.replaceChildren(element('span', message), element('strong', visitorTicket.types[id]));
    }

    if (current) showTicket(current, '현재 입장권');
    else status.textContent = '아직 발급된 입장권이 없습니다.';

    form.addEventListener('submit', event => {
      event.preventDefault();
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
