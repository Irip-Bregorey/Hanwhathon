import { button, element } from './exhibit.js';
import { shareDraft } from './content/personal-guide.js';

export function addBoothCards(container, cards, favorites, onRoute) {
  const list = element('ul', '', { className: 'personal-booth-list' });
  for (const item of cards) {
    const card = element('li', '', { className: 'personal-booth-card' });
    card.append(element('strong', item.floor.label + ' · ' + item.name));
    if (item.reason) card.append(element('p', item.reason));
    if (item.reward?.description) card.append(element('p', item.reward.description));
    const actions = element('div', '', { className: 'row' });
    const favorite = button('', () => {
      const result = favorites.toggle(item.floor.id, item);
      status.textContent = result.ok ? '' : '부스는 최대 5개까지 찜할 수 있어요.';
      sync();
    });
    const status = element('small', '');
    status.setAttribute('role', 'status');
    function sync() {
      const saved = favorites.has(item.floor.id, item);
      favorite.textContent = saved ? '찜 해제' : '부스 찜하기';
      favorite.setAttribute('aria-pressed', String(saved));
    }
    sync();
    actions.append(favorite, button('부스 길 안내', () => onRoute(item)));
    card.append(actions, status);
    list.append(card);
  }
  container.append(list);
}

export function addShareDraft(container, catalog, readJournal, subject) {
  const form = element('section', '', { className: 'personal-share' });
  const choices = element('div', '', { className: 'row' });
  const card = element('div', '', { className: 'personal-share-card' });
  const preview = element('textarea', '', { readOnly: true, rows: 4 });
  preview.setAttribute('aria-label', '공유 문구 미리보기');
  const status = element('p', '');
  status.setAttribute('role', 'status');
  const copy = button('문구 복사', async () => {
    try {
      await navigator.clipboard.writeText(preview.value);
      status.textContent = '복사했어요.';
    } catch {
      preview.focus();
      preview.select();
      status.textContent = '선택된 문구를 복사해 주세요.';
    }
  });
  const channels = [['instagram', '인스타그램'], ['x', 'X'], ['email', '이메일']];
  const buttons = channels.map(([id, label]) => button(label, () => render(id)));
  choices.append(...buttons);

  function render(channel) {
    const draft = shareDraft(catalog, readJournal(), subject, channel);
    status.textContent = '';
    preview.value = draft.text;
    copy.disabled = !draft.names.length;
    card.hidden = channel !== 'instagram';
    card.replaceChildren(element('strong', draft.title), element('p', draft.names.join(' · ') || '아직 기록이 없어요.'));
    buttons.forEach((control, i) => control.setAttribute('aria-pressed', String(channels[i][0] === channel)));
  }

  form.append(choices, card, preview, copy, status);
  container.append(form);
  render('instagram');
}
