import { element, button } from './exhibit.js';
import { profileOptions, readingLevels, normalizeProfile } from './visitor-profile.js';
import { createMajorFields } from './visitor-major-fields.js';
import { createCompanyTree } from './visitor-company-tree.js';
if (import.meta.env) void import('./visitor-profile-form.css');
export function createProfileForm(initial, onChange, { footerAction } = {}) {
  let profile = normalizeProfile(initial);
  const area = element('section', '', { className: 'visitor-profile-form profile-form-v2' });
  const majors = createMajorFields(profile.majors, values => { profile = normalizeProfile({ ...profile, majors: values }); onChange(profile); });
  area.append(majors);
  const titles = { roles: '관심 직무' };
  const inputs = [];
  for (const key of ['roles']) {
    const options = profileOptions[key];
    const field = element('fieldset', '', { className: 'profile-field' }); field.append(element('legend', titles[key]));
    const choices = element('div', '', { className: 'profile-choices' });
    for (const [id, label] of Object.entries(options)) {
      const input = element('input', '', { type: 'checkbox', name: `profile-${key}`, value: id, checked: profile[key].includes(id) });
      input.addEventListener('change', () => { profile[key] = input.checked ? [...new Set([...profile[key], id])] : profile[key].filter(value => value !== id); onChange(normalizeProfile(profile)); });
      const row = element('label', ''); row.append(input, element('span', label)); choices.append(row); inputs.push(input);
    }
    field.append(choices); area.append(field);
  }
  const companies = createCompanyTree(profile, value => { profile = normalizeProfile({ ...profile, companies: value.companies }); onChange(profile); });
  area.append(companies);
  const label = element('label', '설명 깊이 ');
  const select = element('select', '', { name: 'profile-reading-level' });
  for (const [id, text] of Object.entries(readingLevels)) select.append(element('option', text, { value: id }));
  select.value = profile.readingLevel || 'career';
  select.addEventListener('change', () => { profile.readingLevel = select.value; onChange(normalizeProfile(profile)); });
  const reset = button('관심 선택 초기화', () => { profile = normalizeProfile({ readingLevel: profile.readingLevel || 'career' }); for (const input of inputs) input.checked = false; majors.reset(); companies.sync(profile); onChange(profile); });
  label.append(select); area.append(label, footerAction || reset);
  area.resetButton = reset;
  area.validate = () => majors.validate();
  return area;
}
