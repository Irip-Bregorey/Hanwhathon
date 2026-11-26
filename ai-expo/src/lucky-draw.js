import { element } from './exhibit.js';

export const luckyDrawSlide = {
  chapter: '럭키드로우',
  title: '럭키드로우',
  summary: '방문해주셔서 감사합니다. 럭키드로우 행사에 참여하여 당첨의 행운을 누려보세요!',
  points: [
    { title: '1등', text: '포르쉐 911' },
    { title: '2등', text: '아이맥 프로' },
    { title: '3등', text: '다이슨 헤어드라이어' },
  ],
  event: true,
};

export function createLuckyDrawForm() {
  const form = element('form', '', { className: 'lucky-draw-form', autocomplete: 'off' });
  const notice = element('p', '해커톤 시연용이며 실제 추첨과 경품 지급은 없습니다. 예시 번호 010-0000-0000을 사용해 주세요. 입력값은 저장하거나 전송하지 않습니다.');
  const phoneLabel = element('label', '전화번호 (시연용)');
  const phone = element('input', '', { type: 'tel', inputMode: 'tel', autocomplete: 'off',
    placeholder: '010-0000-0000', required: true, maxLength: 13 });
  phone.pattern = '010-?[0-9]{4}-?[0-9]{4}';
  phone.title = '010-0000-0000 형식으로 입력해 주세요.';
  phoneLabel.append(phone);
  const consentLabel = element('label', '', { className: 'lucky-draw-consent' });
  const consent = element('input', '', { type: 'checkbox', required: true });
  consentLabel.append(consent, element('span', '개인정보 수집 동의 (시연용)'));
  const status = element('p', '', { className: 'lucky-draw-status' });
  status.setAttribute('role', 'status');
  const submit = element('button', '제출', { type: 'submit', className: 'primary' });
  form.append(notice, phoneLabel, consentLabel, submit, status);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    form.reset();
    status.textContent = '시연 제출을 완료했습니다.';
  });
  form.addEventListener('input', () => { status.textContent = ''; });
  return form;
}
