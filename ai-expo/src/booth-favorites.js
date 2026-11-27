export const favoriteLimit = 5;
export const favoritesStorageKey = 'hanwha-universe:booth-favorites';
const floors = new Set(['2f', '3f', '4f', '5f']);
export const canFavoriteFloor = floorId => floors.has(floorId);
export const favoriteKey = (floorId, booth) => JSON.stringify([floorId, booth.id ?? booth.name]);

export function createBoothFavorites(readStorage = () => globalThis.sessionStorage) {
  let entries = [];
  const listeners = new Set();
  try {
    const saved = JSON.parse(readStorage()?.getItem(favoritesStorageKey));
    if (Array.isArray(saved)) {
      for (const item of saved) {
        if (entries.length === favoriteLimit) break;
        if (!floors.has(item?.floorId) || typeof item.id !== 'string' || !item.id ||
          typeof item.name !== 'string' || !item.name || item.name.length > 300) continue;
        if (!entries.some(entry => favoriteKey(entry.floorId, entry) === favoriteKey(item.floorId, item))) {
          entries.push({ floorId: item.floorId, id: item.id, name: item.name });
        }
      }
    }
  } catch { /* Storage restrictions do not prevent favorites in this session. */ }
  const has = (floorId, booth) => entries.some(entry => favoriteKey(entry.floorId, entry) === favoriteKey(floorId, booth));
  return {
    list: () => entries.map(entry => ({ ...entry })),
    has,
    toggle(floorId, booth) {
      if (!floors.has(floorId) || !booth?.name) return { ok: false, reason: 'invalid' };
      if (has(floorId, booth)) entries = entries.filter(entry => favoriteKey(entry.floorId, entry) !== favoriteKey(floorId, booth));
      else {
        if (entries.length >= favoriteLimit) return { ok: false, reason: 'limit' };
        entries.push({ floorId, id: booth.id ?? booth.name, name: booth.name });
      }
      try { readStorage()?.setItem(favoritesStorageKey, JSON.stringify(entries)); } catch { /* In-memory fallback. */ }
      listeners.forEach(listener => listener());
      return { ok: true, selected: has(floorId, booth) };
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}

export function answerFavorites(question, entries) {
  const q = question.normalize('NFKC').replace(/\s/g, '');
  if (!/찜|즐겨찾기|좋아요|하트|관심부스/.test(q)) return null;
  if (/어떻게|누르는|누르려|추가방법|찜하는|최대|몇개까지|취소방법/.test(q)) {
    return '2~5층 부스에 착석해 소개자료를 열고 최상단 제목 옆 하트를 누르세요. 최대 5개까지 찜할 수 있고, 주황색 하트를 다시 누르면 해제돼요. 찜한 부스 위에도 주황색 하트가 보여요.';
  }
  if (!entries.length) return '아직 찜한 부스가 없어요. 부스 소개자료의 제목 옆 하트를 눌러 최대 5개를 골라 보세요.';
  return `찜한 부스는 ${entries.length}개예요.\n` + entries.map((entry, index) =>
    `${index + 1}. ${entry.floorId === 'roof' ? 'ROOF' : entry.floorId.toUpperCase()} · ${entry.name}`).join('\n') +
    '\n다른 부스를 담으려면 기존 부스의 주황색 하트를 다시 눌러 해제할 수 있어요.';
}
