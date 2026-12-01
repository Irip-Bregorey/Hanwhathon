import { button, element } from './exhibit.js';
import { profileOptions, sectorState, selectCompany, selectSector } from './visitor-profile.js';
import { sectorCompanies } from './visitor-profile-data.js';

let sequence = 0;
export function createCompanyTree(initial, onChange) {
  const prefix = `company-tree-${++sequence}`;
  let profile = initial;
  const area = element('fieldset', '', { className: 'profile-field company-tree-field' });
  area.append(element('legend', '관심 부문 및 계열사'));
  const status = element('p', '', { className: 'profile-help' }); status.setAttribute('role', 'status');
  const scroller = element('div', '', { className: 'company-tree' });
  const nodes = [];
  for (const [sector, companies] of Object.entries(sectorCompanies)) {
    const group = element('section', '', { className: 'company-group' });
    const header = element('div', '', { className: 'company-group-header' });
    const parent = element('input', '', { type: 'checkbox', name: 'profile-sectors', value: sector });
    const label = element('label', '', { className: 'company-parent' }); label.append(parent, element('strong', profileOptions.sectors[sector]));
    const count = element('span', '', { className: 'company-count' });
    const children = element('div', '', { className: 'company-children', id: `${prefix}-${sector}` });
    const toggle = button('접기', () => { children.hidden = !children.hidden; toggle.textContent = children.hidden ? '펼치기' : '접기'; toggle.setAttribute('aria-expanded', String(!children.hidden)); }, { className: 'company-toggle' });
    toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-controls', children.id); toggle.setAttribute('aria-label', `${profileOptions.sectors[sector]} 계열사 접기·펼치기`);
    parent.addEventListener('change', () => { profile = selectSector(profile, sector, parent.checked); sync(); onChange(profile); });
    const inputs = [];
    for (const id of companies) {
      const input = element('input', '', { type: 'checkbox', name: 'profile-companies', value: id });
      input.addEventListener('change', () => { profile = selectCompany(profile, id, input.checked); sync(); onChange(profile); });
      const item = element('label', '', { className: 'company-child' }); item.append(input, element('span', profileOptions.companies[id])); children.append(item); inputs.push(input);
    }
    header.append(label, count, toggle); group.append(header, children); scroller.append(group); nodes.push({ sector, parent, count, inputs });
  }
  area.append(status, scroller);
  function sync(value = profile) {
    profile = value;
    const selected = new Set(profile.companies);
    for (const { sector, parent, count, inputs } of nodes) {
      const state = sectorState(profile, sector);
      parent.checked = state.checked; parent.indeterminate = state.indeterminate;
      parent.setAttribute('aria-checked', state.indeterminate ? 'mixed' : String(state.checked));
      count.textContent = `${state.count} / ${state.total}개`;
      for (const input of inputs) input.checked = selected.has(input.value);
    }
    status.textContent = `계열사 ${selected.size}곳 선택`;
  }
  area.sync = sync;
  sync(); return area;
}
