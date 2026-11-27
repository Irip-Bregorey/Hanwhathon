import { getRobotCharacter } from './robot-characters.js';

const storageKey = 'hanwha-universe:companion-robot';

export function createRobotSession(readStorage = () => globalThis.sessionStorage) {
  let state;
  try {
    const stored = JSON.parse(readStorage()?.getItem(storageKey));
    if (getRobotCharacter(stored?.id)) state = { id: stored.id, hidden: stored.hidden === true };
  } catch {
    // Continue with an in-memory session if storage is unavailable.
  }

  function save(next) {
    state = next;
    try { readStorage()?.setItem(storageKey, JSON.stringify(state)); } catch { /* Keep the in-memory choice. */ }
  }

  return {
    get current() { return state; },
    adopt(id) {
      if (state || !getRobotCharacter(id)) return false;
      save({ id, hidden: false });
      return true;
    },
    setHidden(hidden) {
      if (state) save({ ...state, hidden: hidden === true });
    },
  };
}
