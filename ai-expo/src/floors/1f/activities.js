import { element } from '../../exhibit.js';
import { createProfileForm } from '../../visitor-profile-form.js';
import { getVisitorProfile, setVisitorProfile, profileSignature, hasVisitorSelections } from '../../visitor-profile.js';

if (import.meta.env) void import('./activities.css');

export const ticketActivity = {
  startLabel: '입장권 발급·관심 정보 변경',
  slide: {
    chapter: '입장권 발급',
    title: '디지털 입장권 받기',
    summary: '나만의 입장권을 발급받고 한화를 만나보세요.',
    points: [],
  },
  render({ visitorTicket, closeBooth, admission = false }) {
    const area = element('section', '', { className: admission ? 'lobby-activity admission-ticket' : 'lobby-activity' });
    const form = element('form', '', { className: 'ticket-form' });
    const status = element('output', '', { className: 'ticket-result', tabIndex: -1, hidden: true });
    status.setAttribute('aria-live', 'polite');
    const current = visitorTicket.getType();
    const selected = 'jobseeker';
    let draft = (visitorTicket.getProfile || getVisitorProfile)();
    let savedSignature = profileSignature(draft);
    draft = { ...draft, readingLevel: draft.readingLevel || 'career' };
    const submit = element('button', admission ? '입장권 발급 후 입장' : current ? '입장권 변경' : '입장권 발급', {
      type: 'submit', className: 'primary ticket-issue', disabled: true,
    });
    const requirement = element('p', '전공·관심 직무·관심 계열사를 각각 하나 이상 선택해 주세요.', { className: 'ticket-requirement', tabIndex: -1 });
    requirement.setAttribute('role', 'status');
    const issueArea = element('div', '', { className: 'ticket-issue-area' }); issueArea.append(requirement, submit);
    function updateEligibility() {
      const complete = hasVisitorSelections(draft);
      submit.disabled = !complete || (!admission && selected === visitorTicket.getType() && profileSignature(draft) === savedSignature);
      requirement.hidden = complete;
    }

    const actions = element('div', '', { className: 'lobby-actions' });
    const profileFields = createProfileForm(draft, value => {
      draft = value;
      updateEligibility();
    }, { footerAction: issueArea });
    updateEligibility();
    actions.append(profileFields.resetButton);
    form.append(profileFields);
    form.append(status);
    form.append(actions);
    area.append(form);

    function showTicket(message) {
      status.textContent = message;
      status.hidden = false;
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!hasVisitorSelections(draft)) { updateEligibility(); requirement.focus?.(); return; }
      if (!profileFields.validate()) return;
      const previous = visitorTicket.getType();
      if (!admission && selected === previous && profileSignature(draft) === savedSignature) return;
      if (profileSignature(draft) !== savedSignature) (visitorTicket.setProfile || setVisitorProfile)(draft);
      savedSignature = profileSignature(draft);
      if (visitorTicket.issue(selected) === false) { showTicket('관심 정보를 확인한 뒤 다시 발급해 주세요.'); return; }
      if (admission) {
        closeBooth();
        return;
      }
      showTicket(previous ? '입장권 변경 완료' : '입장권 발급 완료');
      submit.textContent = '입장권 변경';
      submit.disabled = true;
      status.focus();
    });
    return area;
  },
};
