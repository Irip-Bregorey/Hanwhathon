import { avatarColors, avatarHair, avatarPresets, normalizeAppearance, presetAppearance } from './avatar.js';

const storageKey = 'hanwha-universe:avatar';
export function readAppearance() {
  try {
    return normalizeAppearance(JSON.parse(localStorage.getItem(storageKey)));
  } catch {
    return normalizeAppearance();
  }
}

export function installAvatarProfile(hud, apply) {
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'avatar-profile-button';
  launcher.textContent = '프로필 꾸미기';
  launcher.setAttribute('aria-expanded', 'false');
  launcher.setAttribute('aria-controls', 'avatar-profile');
  const controls = document.createElement('section');
  controls.className = 'avatar-profile-controls';
  hud.append(controls);

  const dialog = document.createElement('dialog');
  dialog.id = 'avatar-profile';
  dialog.setAttribute('aria-labelledby', 'avatar-profile-title');
  dialog.innerHTML = `
    <header><h2 id="avatar-profile-title">프로필 꾸미기</h2><button type="button" data-close>닫기</button></header>
    <label>아바타 프리셋 <select name="preset"></select></label>
    <label>헤어 <select name="hair"></select></label>
    <label>상의 포인트 색상 <select name="accent"></select></label>
    <div class="avatar-accessories">
      <label><input name="glasses" type="checkbox"> 안경</label>
      <label><input name="cap" type="checkbox"> 볼캡</label>
    </div>
    <p data-cap-note hidden>볼캡을 벗으면 선택한 헤어로 돌아갑니다.</p>
    <p role="status"></p>`;
  controls.append(launcher, dialog);
  const fields = Object.fromEntries([...dialog.querySelectorAll('[name]')].map(input => [input.name, input]));
  const status = dialog.querySelector('[role="status"]');
  let appearance = readAppearance();
  let version = 0;
  for (const [key, options] of Object.entries({ preset: avatarPresets, hair: avatarHair, accent: avatarColors })) {
    for (const [value, name] of Object.entries(options)) fields[key].add(new Option(name, value));
  }

  function sync() {
    for (const [key, input] of Object.entries(fields)) {
      if (input.type === 'checkbox') input.checked = appearance[key];
      else input.value = appearance[key];
    }
    fields.hair.disabled = appearance.cap;
    dialog.querySelector('[data-cap-note]').hidden = !appearance.cap;
  }

  function close() {
    dialog.close();
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
  }

  sync();
  launcher.addEventListener('click', () => {
    if (dialog.open) { close(); return; }
    dialog.show();
    launcher.setAttribute('aria-expanded', 'true');
    fields.preset.focus();
  });
  dialog.querySelector('[data-close]').addEventListener('click', close);
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  });
  dialog.addEventListener('change', async ({ target }) => {
    const key = target.name;
    if (!Object.hasOwn(fields, key)) return;
    appearance = key === 'preset' ? presetAppearance(target.value, appearance.accent) :
      { ...appearance, [key]: target.type === 'checkbox' ? target.checked : target.value };
    sync();
    let saved = true;
    try { localStorage.setItem(storageKey, JSON.stringify(appearance)); } catch { saved = false; }
    const request = ++version;
    status.textContent = '아바타 적용 중…';
    const applied = await apply(appearance);
    if (request !== version) return;
    status.textContent = applied ? (saved ? '' : '현재 화면에 적용했습니다. 브라우저에 저장할 수 없습니다.') :
      '모델을 불러오지 못해 기본 아바타를 표시합니다.';
  });
}
