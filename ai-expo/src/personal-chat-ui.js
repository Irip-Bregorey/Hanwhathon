import { button, element } from './exhibit.js';
import { shareDraft } from './content/personal-guide.js';

export function addBoothCards(container, cards, favorites, onRoute, { directory = false } = {}) {
  const controls = element('div', '', { className: 'personal-directory-controls' });
  const list = element('ul', '', { className: 'personal-booth-list' });
  const pager = element('div', '', { className: 'personal-directory-pager' });
  const status = element('span', '');
  status.setAttribute('role', 'status');
  const floors = new Map(cards.map(({ floor }) => [floor.id, floor]));
  const floorButtons = new Map();
  let selectedFloor;
  let page = 0;
  if (directory) {
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', '부스 층 선택');
    for (const [id, floor] of floors) {
      const category = button([floor.label, floor.name].filter(Boolean).join(' · '), () => {
        selectedFloor = selectedFloor === id ? undefined : id;
        page = 0;
        render();
      });
      floorButtons.set(id, category);
      controls.append(category);
    }
  }
  const size = directory ? 4 : 3;
  const previous = button('이전', () => { page--; render(); });
  const next = button('다음', () => { page++; render(); });
  pager.append(previous, status, next);

  function cardFor(item) {
    const card = element('li', '', { className: 'personal-booth-card' });
    const label = item.floor.label + ' · ' + item.name;
    const content = directory ? element('details', '') : card;
    if (directory) {
      content.append(element('summary', label));
      card.append(content);
    } else content.append(element('strong', label));
    if (item.reason) content.append(element('p', item.reason));
    if (item.reward?.description) content.append(element('p', item.reward.description));
    const actions = element('div', '', { className: 'row' });
    const favorite = button('', () => {
      const result = favorites.toggle(item.floor.id, item);
      feedback.textContent = result.ok ? '' : '부스는 최대 5개까지 찜할 수 있어요.';
      sync();
    });
    const feedback = element('small', '');
    feedback.setAttribute('role', 'status');
    function sync() {
      const saved = favorites.has(item.floor.id, item);
      favorite.textContent = saved ? '찜 해제' : '부스 찜하기';
      favorite.setAttribute('aria-pressed', String(saved));
    }
    sync();
    actions.append(favorite, button('부스 길 안내', () => onRoute(item)));
    content.append(actions, feedback);
    return card;
  }

  function render() {
    for (const [id, category] of floorButtons) category.setAttribute('aria-pressed', String(id === selectedFloor));
    const filtered = directory ? cards.filter(item => item.floor.id === selectedFloor) : cards;
    list.hidden = filtered.length === 0;
    const start = page * size;
    list.replaceChildren(...filtered.slice(start, start + size).map(cardFor));
    status.textContent = (start + 1) + '–' + Math.min(start + size, filtered.length) + ' / ' + filtered.length;
    previous.disabled = page === 0;
    next.disabled = start + size >= filtered.length;
    pager.hidden = filtered.length <= size;
  }
  container.append(controls, list, pager);
  render();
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
    card.replaceChildren(element('strong', draft.title), element('p', draft.names.length > 4 ? draft.names.slice(0, 4).join(' · ') + ' 외 ' + (draft.names.length - 4) + '곳' : draft.names.join(' · ') || '아직 기록이 없어요.'));
    buttons.forEach((control, i) => control.setAttribute('aria-pressed', String(channels[i][0] === channel)));
  }

  form.append(choices, card, preview, copy, status);
  container.append(form);
  render('instagram');
}
