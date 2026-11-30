import { canFavoriteFloor, favoriteKey, favoriteLimit } from './booth-favorites.js';
import { resolveVisitorSlides, visitorTypes } from './visitor-ticket.js';

const clean = text => String(text ?? '').replace(/\s+/g, ' ').trim();
const firstSentence = text => clean(text).match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() || clean(text);
const official = source => {
  try { return new URL(source?.url).protocol === 'https:' ? { label: source.label || '공식 자료', url: source.url } : null; }
  catch { return null; }
};

// Select exact booth IDs, never the whole company or the list of visited booths.
export function buildFavoritesReport(favorites, floors, type, date = new Date()) {
  const catalog = new Map(floors.filter(floor => canFavoriteFloor(floor.id)).flatMap(floor =>
    floor.booths.map(booth => [favoriteKey(floor.id, booth), { floor, booth }])));
  const seen = new Set();
  const entries = [];
  let missing = 0;
  for (const saved of favorites) {
    if (!canFavoriteFloor(saved.floorId)) continue;
    const key = favoriteKey(saved.floorId, saved);
    if (seen.has(key)) continue;
    seen.add(key);
    const found = catalog.get(key);
    if (!found) { missing++; continue; }
    const { floor, booth } = found;
    const slides = resolveVisitorSlides(booth, type);
    const cards = slides.find(slide => slide.chapter === '카드뉴스') ?? slides.find(slide => slide.points?.length);
    const next = slides.find(slide => /공식 다음 행동|다음 행동/.test(slide.chapter));
    const intro = slides[0];
    const points = cards?.points ?? [];
    const focusPoints = type === 'jobseeker' ? [points[1], points[2]] : [points[0], points[2] ?? points[1]];
    const focus = [...new Set(focusPoints.filter(Boolean).map(point => `${clean(point.title)}: ${firstSentence(point.text)}`))].join(' ');
    const overview = clean(intro?.points?.[0]?.text || intro?.summary || booth.content);
    const source = official(cards?.source) ?? slides.map(slide => official(slide.source)).find(Boolean);
    entries.push({ id: booth.id ?? booth.name, floorId: floor.id, name: booth.name,
      overview: [firstSentence(overview), firstSentence(points[0]?.text)].filter((value, index, all) => value && all.indexOf(value) === index).join(' '),
      focus: focus || overview,
      source, next: official(next?.source),
    });
    if (entries.length === favoriteLimit) break;
  }
  const day = date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  return { title: '나만의 한화 종합 보고서', type, typeLabel: visitorTypes[type] ?? '공통 관람', day,
    focusLabel: type === 'jobseeker' ? '직무·업무 결과물' : '생활 사례·관람 포인트',
    entries, missing, filename: `HANWHA-UNIVERSE-report-${day}.pdf` };
}
