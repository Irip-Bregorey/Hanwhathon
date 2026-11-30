import { element, button } from './exhibit.js';
import { profileOptions, readingLevels, normalizeProfile } from './visitor-profile.js';
export function createProfileForm(initial, onChange, { visitorOptions } = {}) {
  let profile = normalizeProfile(initial);
  const area = element('section', '', { className: 'visitor-profile-form' });
  area.append(element('h3', '나에게 맞는 부스 안내'), element('p', '관심 항목을 선택하면 맞춤 안내에 반영됩니다. 선택하지 않으면 입장권 유형에 따른 기본 안내를 제공합니다. 이름·연락처는 받지 않습니다.'));
  if (visitorOptions) area.append(visitorOptions);
  const titles = { majors: '전공·배경', roles: '관심 직무', sectors: '관심 부문', companies: '관심 계열사' };
  const inputs = [];
  for (const [key, options] of Object.entries(profileOptions)) {
    const field = element('fieldset', '', { className: 'profile-field' }); field.append(element('legend', titles[key]));
    const choices = element('div', '', { className: 'profile-choices' });
    for (const [id, label] of Object.entries(options)) {
      const input = element('input', '', { type: 'checkbox', name: `profile-${key}`, value: id, checked: profile[key].includes(id) });
      input.addEventListener('change', () => { profile[key] = input.checked ? [...new Set([...profile[key], id])] : profile[key].filter(value => value !== id); onChange(normalizeProfile(profile)); });
      const row = element('label', ''); row.append(input, element('span', label)); choices.append(row); inputs.push(input);
    }
    field.append(choices); area.append(field);
  }
  const label = element('label', '설명 깊이 ');
  const select = element('select', '', { name: 'profile-reading-level' });
  select.append(element('option', '입장권에 맞춰 자동', { value: '' }));
  for (const [id, text] of Object.entries(readingLevels)) select.append(element('option', text, { value: id }));
  select.value = profile.readingLevel;
  select.addEventListener('change', () => { profile.readingLevel = select.value; onChange(normalizeProfile(profile)); });
  label.append(select); area.append(label, button('관심 선택 초기화', () => { profile = normalizeProfile(); for (const input of inputs) input.checked = false; select.value = ''; onChange(profile); }));
  return area;
}
