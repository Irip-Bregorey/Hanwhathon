import { button, element } from '../../exhibit.js';
import { createBadgeCamera } from './badge-camera.js';
import { initialCrop, portraitCrop } from './badge-crop.js';
import { makeBadgeDownload } from './badge-png.js';
import { badgeChoices, badgePortraitFrame, badgeSize, drawBadge } from './badge.js';

const assetBase = () => `${import.meta.env.BASE_URL}floors/1f/`;
let badgeFont;

function loadBadgeFont() {
  if (typeof FontFace === 'undefined') return Promise.resolve();
  badgeFont ??= new FontFace('Badge Pretendard', `url("${assetBase()}PretendardVariable.woff2")`, {
    weight: '45 920',
  }).load().then(face => document.fonts.add(face));
  return badgeFont;
}

function labelled(text, control) {
  const label = element('label', text);
  label.append(control);
  return label;
}

function makeChoice({ key, required, options, initial = '' }) {
  const select = element('select', '', { name: key, required });
  select.append(element('option', required ? '선택해 주세요' : '선택 안 함', {
    value: '', disabled: required, defaultSelected: initial === '',
  }));
  options.forEach((option, index) => {
    const value = String(index);
    select.append(element('option', option.label, { value, defaultSelected: value === initial }));
  });
  return select;
}

export const photoExperience = {
  chapter: '포토부스 체험',
  title: '나만의 한화인 사원증 만들기',
  summary: '사진을 찍거나 아바타를 고른 뒤, 이름과 담고 싶은 정보를 선택해 세로형 기념 카드를 만드세요.',
  points: [],
  createActivity(closeBooth) {
    const area = element('section', '', { className: 'lobby-activity photo-activity' });
    const stage = element('figure', '', { className: 'badge-preview-area' });
    const matte = element('div', '', { className: 'badge-preview-matte' });
    const canvas = element('canvas', '', { width: badgeSize.width, height: badgeSize.height, className: 'badge-preview' });
    canvas.setAttribute('role', 'img');
    const preview = element('div', '', { className: 'badge-preview-card' });
    preview.append(canvas);
    matte.append(preview);
    stage.append(matte, element('figcaption', '54 × 85.6 mm · 1080 × 1712 px · 508 DPI', {
      className: 'badge-print-spec',
    }));

    const form = element('form', '', { className: 'badge-form' });
    const nameInput = element('input', '', {
      name: 'name', required: true, maxLength: 40, type: 'text', autocomplete: 'off', spellcheck: false,
      placeholder: '이름 또는 별명',
    });
    const englishInput = element('input', '', {
      name: 'englishName', maxLength: 64, type: 'text', autocomplete: 'off', spellcheck: false,
    });
    const fields = element('div', '', { className: 'badge-fields' });
    fields.append(labelled('이름', nameInput), labelled('영문 이름 (선택)', englishInput));
    const choices = Object.fromEntries(badgeChoices.map(choice => {
      const select = makeChoice({
        ...choice, required: choice.key === 'avatar', initial: choice.key === 'background' ? '0' : '',
      });
      if (choice.key !== 'avatar') fields.append(labelled(choice.title, select));
      return [choice.key, select];
    }));

    const cropFields = element('fieldset', '', { className: 'badge-crop-fields', hidden: true });
    cropFields.append(element('legend', '사진 위치'));
    const ranges = Object.fromEntries([
      ['zoom', '확대', 100, 200],
      ['x', '좌우 위치', 0, 100],
      ['y', '상하 위치', 0, 100],
    ].map(([key, label, min, max]) => {
      const range = element('input', '', { type: 'range', name: key, min, max, step: 1 });
      cropFields.append(labelled(label, range));
      return [key, range];
    }));
    cropFields.append(button('사진 위치 초기화', () => {
      resetCrop();
      updatePreview();
    }));

    const status = element('p', '', { className: 'badge-status' });
    status.setAttribute('role', 'status');
    const actions = element('div', '', { className: 'lobby-actions' });
    const finish = element('button', '기념 카드 완성', { type: 'submit', className: 'primary', disabled: true });
    let photo = null;
    let locked = false;
    const camera = createBadgeCamera(area, portrait => {
      photo = portrait;
      resetCrop();
      updatePreview();
    });
    const { x, y, width, height } = badgePortraitFrame;
    Object.assign(camera.video.style, {
      left: `${200 * x / badgeSize.width}%`,
      top: `${200 * y / badgeSize.height}%`,
      width: `${200 * width / badgeSize.width}%`,
      height: `${200 * height / badgeSize.height}%`,
    });
    preview.append(camera.video);
    const portraitEditor = element('fieldset', '', { className: 'badge-portrait-editor' });
    portraitEditor.append(element('legend', '인물 사진'), camera.root, labelled('아바타', choices.avatar), cropFields);
    const logo = new Image();
    logo.src = `${assetBase()}hanwha-ci.jpg`;
    const assets = Promise.allSettled([loadBadgeFont(), logo.decode()]);
    void assets.then(() => { if (area.isConnected) updatePreview(); });

    function resetCrop() {
      for (const [key, range] of Object.entries(ranges)) range.value = String(initialCrop[key] * 100);
    }

    function updatePreview() {
      const selected = Object.fromEntries(badgeChoices.map(({ key, options }) => {
        const value = choices[key].value;
        const option = value === '' && ['company', 'role', 'value'].includes(key) ? null : options[Number(value)];
        return [key, option];
      }));
      const name = nameInput.value.normalize('NFC').trim().replace(/\s+/g, ' ');
      const englishName = englishInput.value.normalize('NFC').trim().replace(/\s+/g, ' ');
      const crop = Object.fromEntries(Object.entries(ranges).map(([key, range]) => [key, Number(range.value) / 100]));
      cropFields.hidden = locked || !photo;
      choices.avatar.disabled = locked || Boolean(photo);
      if (photo) {
        const { roomX, roomY } = portraitCrop(photo.width, photo.height, crop);
        ranges.x.disabled = roomX < .5;
        ranges.y.disabled = roomY < .5;
      }
      matte.style.backgroundColor = selected.background.surface;
      drawBadge(canvas, { ...selected, name, englishName, photo, crop, logo });
      const subject = photo ? '촬영한 사진' : selected.avatar.label;
      canvas.setAttribute('aria-label', [subject, name, englishName, selected.company?.label,
        selected.role?.label, '체험용 사원증'].filter(Boolean).join(', '));
      finish.disabled = locked || !name || (!photo && !choices.avatar.value);
      return selected;
    }

    function setLocked(value) {
      locked = value;
      for (const control of [nameInput, englishInput, ...Object.values(choices)]) control.disabled = value;
      camera.root.hidden = value;
      updatePreview();
    }

    function edit(message = '') {
      setLocked(false);
      actions.replaceChildren(finish);
      status.textContent = message;
    }

    form.addEventListener('input', updatePreview);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (finish.disabled || !form.reportValidity()) return;
      camera.stop();
      setLocked(true);
      status.textContent = 'PNG를 만드는 중입니다.';
      try {
        await assets;
        if (!area.isConnected) return;
        const { value } = updatePreview();
        const href = await makeBadgeDownload(canvas, badgeSize.pixelsPerMetre);
        if (!area.isConnected) return;
        const download = element('a', 'PNG 내려받기', {
          href, download: 'hanwha-universe-souvenir.png', className: 'badge-download',
        });
        actions.replaceChildren(download, button('다시 만들기', () => {
          form.reset();
          camera.reset();
          edit();
          nameInput.focus();
        }), button('포토부스로 돌아가기', closeBooth));
        status.textContent = value ? `기념 카드 완성. ${value.description}` : '기념 카드가 완성되었습니다.';
        download.focus();
      } catch {
        edit('PNG를 만들지 못했습니다. 기념 카드 완성을 다시 눌러 주세요.');
      }
    });
    form.append(portraitEditor, fields, element('p', '사진과 입력 정보는 브라우저에서 처리됩니다. PNG는 내려받기를 선택할 때 기기에 저장됩니다.', {
      className: 'badge-privacy',
    }), status, actions);
    area.append(stage, form);
    resetCrop();
    edit();
    queueMicrotask(() => { void camera.start(); });
    return area;
  },
};
