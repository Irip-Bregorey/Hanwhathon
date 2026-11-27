import { element } from './exhibit.js';
import { robotCharacters } from './robot-characters.js';

export function robotFace(character) {
  const face = element('span', '', { className: 'robot-face' });
  face.setAttribute('aria-hidden', 'true');
  face.dataset.character = character.id;
  for (const color of ['shell', 'accent', 'face', 'eyes']) {
    face.style.setProperty('--robot-' + color, character[color]);
  }
  face.style.setProperty('--robot-eye-width', character.eyeWidth * 1.35 + 'em');
  face.style.setProperty('--robot-eye-height', character.eyeHeight * 1.35 + 'em');
  const visor = element('span', '', { className: 'robot-face-visor' });
  visor.append(element('i', ''), element('i', ''));
  face.append(visor);
  return face;
}

export function createAdoptionForm(adopt) {
  const form = element('form', '', { className: 'robot-adoption-form' });
  const choices = element('fieldset', '', { className: 'robot-adoption-choices' });
  choices.append(element('legend', '함께 전시장을 둘러볼 로봇 한 대를 선택하세요.'));
  for (const character of Object.values(robotCharacters)) {
    const label = element('label', '', { className: 'robot-adoption-choice' });
    const input = element('input', '', {
      type: 'radio', name: 'companion', value: character.id, required: true,
    });
    label.append(input, robotFace(character), element('strong', character.name));
    choices.append(label);
  }
  const submit = element('button', '분양 확정', { type: 'submit', className: 'primary', disabled: true });
  form.append(choices, submit);
  form.addEventListener('change', () => { submit.disabled = !form.elements.companion.value; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    adopt(form.elements.companion.value);
  });
  return form;
}
