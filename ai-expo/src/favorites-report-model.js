import { canFavoriteFloor, favoriteKey, favoriteLimit } from './booth-favorites.js';
import { resolveVisitorSlides, visitorTypes } from './visitor-ticket.js';
import { reportProse } from './report-prose.js';
import { presentationDeck } from './booth-slide-data.js';

const clean = text => String(text ?? '').replace(/\s+/g, ' ').trim();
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
    const slides = presentationDeck(resolveVisitorSlides(booth, type), booth).slides;
    const sections = slides.map(slide => ({
      chapter: clean(slide.chapter), title: clean(slide.title),
      sourceSummary: clean(slide.summary), summary: reportProse(slide.summary, slide.chapter),
      points: (slide.points ?? []).map(point => ({ title: clean(point.title), sourceText: clean(point.text),
        text: reportProse(point.text, point.title), source: official(point.source) })),
      caption: reportProse(slide.image?.caption), note: reportProse(slide.note), source: official(slide.source),
    }));
    const cards = slides.find(slide => slide.chapter === '카드뉴스') ?? slides.find(slide => slide.points?.length);
    const next = slides.find(slide => /공식 다음 행동|다음 행동/.test(slide.chapter));
    const intro = slides[0];
    const points = cards?.points ?? [];
    const focus = [...new Set(points.map(point => `${clean(point.title)}: ${clean(point.text)}`))].join(' ');
    const overview = clean(intro?.points?.[0]?.text || intro?.summary || booth.content);
    const source = official(cards?.source) ?? slides.map(slide => official(slide.source)).find(Boolean);
    const common = booth.slides ?? [];
    const businessSlide = common.find(slide => /사업부 소개|회사 소개|사업 소개|^소개$/.test(slide.chapter)) ?? common[0];
    const businessPoints = [...(businessSlide?.points ?? []), ...common.filter(slide => /전시 관람|전시·FAQ|기초 용어/.test(slide.chapter)).flatMap(slide => slide.points ?? [])];
    const businesses = [...new Map(businessPoints.filter(point => clean(point.text) !== overview && !/^(대표 사업|전시물|관람 포인트)$/.test(point.title))
      .map(point => [clean(point.text), { title: clean(point.title), text: clean(point.text) }])).values()].slice(0, 4);
    const faqSlide = slides.find(slide => slide.chapter === 'FAQ');
    const termsSlide = common.find(slide => /기초 용어|전시 관람|전시·FAQ/.test(slide.chapter));
    const terms = (termsSlide?.points ?? []).filter(point => !businesses.some(item => item.text === clean(point.text))).slice(0, 3).map(point => ({ title: clean(point.title), text: clean(point.text) }));
    const focusPoints = points.filter(point => clean(point.text) !== overview)
      .map(point => ({ title: clean(point.title), text: clean(point.text) }));
    const sources = [...new Map([source, official(next?.source), ...common.map(slide => official(slide.source))]
      .filter(Boolean).map(item => [item.url, item])).values()].slice(0, 3);
    entries.push({ id: booth.id ?? booth.name, floorId: floor.id, name: booth.name,
      overview,
      focus: focus || overview,
      businesses, terms,
      focusPoints,
      faq: faqSlide?.points?.filter(point => clean(point.text) !== overview && !focusPoints.some(item => item.text === clean(point.text))).slice(0, 2).map(point => ({ title: clean(point.title), text: clean(point.text) })) ?? [],
      action: focusPoints.some(point => point.text === clean(next?.summary)) ? '' : clean(next?.summary), sources,
      diagram: businesses.slice(0, 3).map(point => point.title),
      source, next: official(next?.source), sections,
    });
    if (entries.length === favoriteLimit) break;
  }
  const day = date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  return { title: '나만의 한화 종합 보고서', type, typeLabel: visitorTypes[type] ?? '공통 관람', day,
    focusLabel: type === 'jobseeker' ? '직무·업무 결과물' : '생활 사례·관람 포인트',
    entries, missing, filename: `HANWHA-UNIVERSE-report-${day}.pdf` };
}
