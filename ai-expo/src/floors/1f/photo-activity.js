import { button, element } from '../../exhibit.js';
import { createBadgeCamera } from './badge-camera.js';
import { badgeChoices, drawBadge } from './badge.js';

export const photoActivity = {
  startLabel: '포토부스 체험 시작',
  slide: {
    chapter: '포토부스 체험',
    title: '나만의 한화인 사원증 만들기',
    summary: '기기 카메라로 사진을 찍거나 아바타를 고르세요. 희망 회사와 직무를 담은 기념 카드를 만들 수 있습니다.',
    points: [],
  },
  render({ returnToSlides, closeBooth }) {
    const area = element('section', '', { className: 'lobby-activity photo-activity' });
    const preview = element('div', '', { className: 'badge-preview-area' });
    const canvas = element('canvas', '', { width: 900, height: 560, className: 'badge-preview' });
    canvas.setAttribute('role', 'img');
    const privacy = element('p', '사진은 이 화면에서만 처리됩니다. 카드 PNG는 내려받기를 선택할 때 기기에 저장됩니다.', { className: 'badge-privacy' });
    const form = element('form', '', { className: 'badge-form' });
    const fields = element('div', '', { className: 'badge-fields' });
    const status = element('p', '', { className: 'badge-status' });
    status.setAttribute('role', 'status');
    const actions = element('div', '', { className: 'lobby-actions' });
    const finish = element('button', '기념 카드 완성', { type: 'submit', className: 'primary', disabled: true });
    const back = button('소개자료로 돌아가기', returnToSlides);
    let photo = null;
    let complete = false;
    const camera = createBadgeCamera(area, portrait => {
      photo = portrait;
      updatePreview();
    });
    const choices = Object.fromEntries(badgeChoices.map(({ key, title, options }) => {
      const select = element('select', '', { name: key, required: true });
      select.append(element('option', '선택해 주세요', { value: '', disabled: true, defaultSelected: true }));
      options.forEach((option, index) => select.append(element('option', option.label, { value: String(index) })));
      const label = element('label', title);
      label.append(select);
      fields.append(label);
      return [key, select];
    }));
    const logo = new Image();
    logo.addEventListener('load', updatePreview, { once: true });
    logo.src = `${import.meta.env.BASE_URL}floors/1f/hanwha-ci.jpg`;

    function updatePreview() {
      const selected = Object.fromEntries(badgeChoices.map(({ key, options }) => [
        key, choices[key].value === '' && ['company', 'role'].includes(key) ? null : options[Number(choices[key].value)],
      ]));
      choices.avatar.disabled = complete || Boolean(photo);
      drawBadge(canvas, { ...selected, photo, logo });
      const portraitLabel = photo ? '촬영한 사진' : selected.avatar.label;
      canvas.setAttribute('aria-label', `${portraitLabel}, ${selected.company?.label ?? '회사 선택 전'}, ${selected.role?.label ?? '직무 선택 전'}, ${selected.value.label} 기념 카드`);
      finish.disabled = Object.values(choices).some(select => !select.disabled && select.value === '');
      return selected.value;
    }

    function edit() {
      complete = false;
      for (const choice of Object.values(choices)) choice.disabled = false;
      camera.root.hidden = false;
      actions.replaceChildren(finish, back);
      status.textContent = '희망 회사와 직무는 탐색용 선택지입니다.';
      updatePreview();
    }

    form.addEventListener('change', updatePreview);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (complete || finish.disabled || !form.reportValidity()) return;
      const value = updatePreview();
      complete = true;
      camera.stop();
      camera.root.hidden = true;
      for (const choice of Object.values(choices)) choice.disabled = true;
      const download = element('a', 'PNG 내려받기', {
        href: canvas.toDataURL('image/png'), download: 'hanwha-universe-souvenir.png', className: 'badge-download',
      });
      download.addEventListener('click', () => { download.href = canvas.toDataURL('image/png'); });
      actions.replaceChildren(download, button('다시 만들기', () => {
        form.reset();
        camera.reset();
        edit();
        choices.avatar.focus();
      }), button('포토부스로 돌아가기', closeBooth), back);
      status.textContent = `기념 카드 완성. ${value.description}`;
      download.focus();
    });
    form.append(fields, status, actions);
    preview.append(canvas, camera.root, privacy);
    area.append(preview, form);
    edit();
    return area;
  },
};
