export const robotCharacters = Object.freeze({
  spark: Object.freeze({ id: 'spark', name: '불꽃이', shell: '#f7f0e4', accent: '#e65b16', face: '#18304b', eyes: '#a4f6ee', eyeWidth: .06, eyeHeight: .085, headWidth: .51 }),
  wave: Object.freeze({ id: 'wave', name: '물결이', shell: '#c9e6fb', accent: '#2866b8', face: '#133457', eyes: '#f2fbff', eyeWidth: .105, eyeHeight: .05, headWidth: .55 }),
  sprout: Object.freeze({ id: 'sprout', name: '새싹이', shell: '#e3edc8', accent: '#36815c', face: '#224637', eyes: '#ffec8a', eyeWidth: .075, eyeHeight: .102, headWidth: .47 }),
});

export function getRobotCharacter(id) {
  return Object.hasOwn(robotCharacters, id) ? robotCharacters[id] : undefined;
}
