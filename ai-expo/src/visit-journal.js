const key = 'hanwha-universe:visit-journal';

export const visitDay = () => new Date().toLocaleDateString('sv-SE');

export const boothKey = (floor, booth) => floor + ':' + booth.id;

export function createVisitJournal(storage = () => globalThis.sessionStorage) {
  let favorites = new Set();
  let stamps = new Map();
  try {
    const saved = JSON.parse(storage()?.getItem(key));
    if (Array.isArray(saved?.favorites)) favorites = new Set(saved.favorites.filter(id => typeof id === 'string'));
    if (Array.isArray(saved?.stamps)) stamps = new Map(saved.stamps.filter(record =>
      typeof record?.key === 'string' && Array.isArray(record.viewed) && record.viewed.every(view => typeof view?.title === 'string' && typeof view.day === 'string'))
      .map(record => [record.key, record.viewed]));
  } catch { /* Use this page's journal when storage is unavailable. */ }

  function save() {
    try {
      storage()?.setItem(key, JSON.stringify({
        favorites: [...favorites],
        stamps: [...stamps].map(([key, viewed]) => ({ key, viewed })),
      }));
    } catch { /* Keep the in-page journal. */ }
  }

  return {
    hasFavorite(id) { return favorites.has(id); },
    toggleFavorite(id) {
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
      save();
      return favorites.has(id);
    },
    recordView(id, { title, summary = '' }) {
      const viewed = stamps.get(id) ?? [];
      const day = visitDay();
      if (viewed.some(item => item.title === title && item.day === day)) return;
      stamps.set(id, [...viewed, { title, summary, day }]);
      save();
    },
    read() { return { favorites: new Set(favorites), stamps: new Map(stamps), rewards: new Map() }; },
  };
}
