import { button, element } from './exhibit.js';
import { majorKey, majorLabel, normalizeMajorId, normalizeMajors, searchMajors } from './visitor-profile-data.js';

let sequence = 0;
export function createMajorFields(initial, onChange) {
  const prefix = `major-picker-${++sequence}`;
  const area = element('fieldset', '', { className: 'profile-field major-field' });
  const legend = element('legend', '전공·배경');
  const help = element('p', '전공을 검색해 선택하세요. 전공이 더 있다면 +로 추가할 수 있습니다.', { className: 'profile-help' });
  const list = element('div', '', { className: 'major-rows' });
  area.append(legend, help, list);
  let serial = 0;
  const newRow = value => ({ key: ++serial, value, custom: value.startsWith('custom:'), draft: value.startsWith('custom:') ? majorLabel(value) : '', search: '', open: false });
  let rows = (initial.length ? initial : ['']).map(newRow);
  const notify = () => onChange(normalizeMajors(rows.map(row => row.value)));
  function render(focusKey, customFocus = false) {
    list.replaceChildren();
    rows.forEach((row, index) => {
      row.open = false;
      const wrapper = element('div', '', { className: 'major-row' });
      const label = element('label', `전공 ${index + 1}`, { htmlFor: `${prefix}-${row.key}` });
      const line = element('div', '', { className: 'major-line' });
      const picker = element('div', '', { className: 'major-picker' });
      const input = element('input', '', { type: 'text', name: 'profile-major-search', id: `${prefix}-${row.key}`, value: row.custom ? '기타(직접 입력)' : row.value ? majorLabel(row.value) : row.search, placeholder: '전공명 또는 키워드 검색', autoComplete: 'off' });
      input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', `${input.id}-list`);
      const panel = element('div', '', { className: 'major-menu', hidden: true });
      const options = element('div', '', { id: `${input.id}-list`, className: 'major-options' }); options.setAttribute('role', 'listbox'); options.setAttribute('aria-label', `전공 ${index + 1} 검색 결과`);
      const count = element('p', '', { className: 'major-result-count' }); count.setAttribute('role', 'status');
      panel.append(count, options); picker.append(input, panel);
      const error = element('p', '', { className: 'profile-error', id: `${input.id}-error` }); error.setAttribute('aria-live', 'polite'); input.setAttribute('aria-describedby', error.id);
      let active = -1;
      let enabled = [];
      function showError(message, control = input) {
        error.textContent = message; control.setCustomValidity?.(message); control.setAttribute('aria-invalid', String(Boolean(message)));
      }
      function close() {
        row.open = false; panel.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute?.('aria-activedescendant');
        input.value = row.custom ? '기타(직접 입력)' : row.value ? majorLabel(row.value) : row.search;
        if (row.value) row.search = '';
      }
      function choose(id) {
        if (id === 'other') {
          row.custom = true; row.value = ''; row.draft = ''; row.search = ''; notify(); render(row.key, true); return;
        }
        if (rows.some(other => other !== row && other.value === id)) { showError('이미 선택한 전공입니다.'); return; }
        row.value = id; row.custom = false; row.search = ''; showError(''); close(); notify();
        if (custom) { custom.hidden = true; custom.disabled = true; custom.setCustomValidity?.(''); }
      }
      function highlight(next) {
        if (!enabled.length) return;
        active = Math.max(0, Math.min(enabled.length - 1, next));
        enabled.forEach((option, i) => option.setAttribute('data-active', String(i === active)));
        input.setAttribute('aria-activedescendant', enabled[active].id);
        enabled[active].scrollIntoView?.({ block: 'nearest' });
      }
      function filter() {
        options.replaceChildren(); enabled = []; active = -1;
        input.removeAttribute?.('aria-activedescendant');
        const matches = searchMajors(row.search);
        count.textContent = matches.length ? `검색 결과 ${matches.length}개` : '검색 결과가 없습니다. 기타(직접 입력)를 이용하세요.';
        const taken = new Set(rows.filter(other => other !== row).map(other => other.value));
        for (const major of [...matches, { id: 'other', label: '기타(직접 입력)' }]) {
          const disabled = taken.has(major.id);
          const option = button(major.label + (disabled ? ' · 이미 선택됨' : ''), () => choose(major.id), { className: 'major-option', disabled, tabIndex: -1, id: `${input.id}-option-${major.id}` });
          option.setAttribute('role', 'option'); option.setAttribute('aria-selected', String(row.value === major.id)); option.setAttribute('aria-disabled', String(disabled));
          option.addEventListener('mousedown', event => event.preventDefault());
          options.append(option); if (!disabled) enabled.push(option);
        }
      }
      function open() {
        if (row.open) return;
        row.open = true; input.value = row.value || row.custom ? '' : row.search;
        row.search = input.value; panel.hidden = false; input.setAttribute('aria-expanded', 'true'); filter();
      }
      input.addEventListener('focus', open); input.addEventListener('click', open);
      input.addEventListener('input', () => {
        row.search = input.value; row.open = true; panel.hidden = false; input.setAttribute('aria-expanded', 'true'); filter();
        showError('');
      });
      input.addEventListener('keydown', event => {
        if (event.key === 'Escape') { if (row.open) { event.preventDefault(); event.stopPropagation(); } close(); return; }
        if (event.key === 'Tab') { close(); return; }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); open(); highlight(active < 0 ? 0 : active + (event.key === 'ArrowDown' ? 1 : -1)); }
        else if (event.key === 'Enter') {
          event.preventDefault();
          if (!row.open) open(); else if (enabled.length) enabled[Math.max(0, active)].click();
        } else if (row.open && (event.key === 'Home' || event.key === 'End')) { event.preventDefault(); highlight(event.key === 'Home' ? 0 : enabled.length - 1); }
      });
      const addOrRemove = index === 0
        ? button('+', () => { const next = newRow(''); rows.push(next); render(next.key); }, { className: 'major-row-action', title: '전공 추가' })
        : button('−', () => { rows = rows.filter(other => other !== row); notify(); render(rows[Math.max(0, index - 1)].key); }, { className: 'major-row-action', title: `전공 ${index + 1} 삭제` });
      addOrRemove.setAttribute('aria-label', index === 0 ? '전공 추가' : `전공 ${index + 1} 삭제`);
      line.append(picker, addOrRemove); wrapper.append(label, line);
      let custom;
      function customError() {
        const value = normalizeMajorId(`custom:${row.draft}`);
        return !row.draft.trim() ? '전공명을 입력하세요.' : !value ? '전공명은 60자 이내의 텍스트로 입력하세요.' : rows.some(other => other !== row && other.value && majorKey(majorLabel(other.value)) === majorKey(majorLabel(value))) ? '이미 선택한 전공입니다.' : '';
      }
      if (row.custom) {
        custom = element('input', '', { type: 'text', name: 'profile-major-custom', value: row.draft, placeholder: '전공명을 직접 입력하세요', maxLength: 60, required: true });
        custom.setAttribute('aria-label', `전공 ${index + 1} 직접 입력`); custom.setAttribute('aria-describedby', error.id);
        custom.addEventListener('input', () => { row.draft = custom.value; const message = customError(); row.value = message ? '' : normalizeMajorId(`custom:${row.draft}`); showError(message, custom); notify(); });
        wrapper.append(custom);
      }
      wrapper.append(error); list.append(wrapper);
      wrapper.addEventListener('focusout', event => { if (!wrapper.contains?.(event.relatedTarget)) close(); });
      row.validate = () => {
        const message = row.custom ? customError() : row.search.trim() && !row.value ? '목록에서 전공을 선택하거나 기타(직접 입력)를 선택하세요.' : '';
        const control = row.custom ? custom : input;
        showError(message, control);
        if (message) { control.focus(); control.reportValidity?.(); }
        return !message;
      };
      if (row.key === focusKey) queueMicrotask(() => (customFocus ? custom : input)?.focus());
    });
  }
  area.validate = () => rows.every(row => row.validate());
  area.reset = () => { rows = [newRow('')]; render(); };
  render(); return area;
}
