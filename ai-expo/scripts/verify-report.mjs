// Produce repeatable visual QA samples from the production PDF implementation.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildFavoritesReport } from '../src/favorites-report-model.js';
import { createFavoritesPdf } from '../src/favorites-report-pdf.js';
import { placeDivisionBooths } from '../src/floors/2f/divisions.js';
import { booths as third } from '../src/floors/3f/booths.js';
import fourth from '../src/floors/4f/index.js';
import fifth from '../src/floors/5f/index.js';
const floors = [{ id: '2f', booths: placeDivisionBooths() }, { id: '3f', booths: third },
  { id: '4f', booths: fourth.booths }, { id: '5f', booths: fifth.booths }];
const favorites = [{ floorId: '2f', id: 'aerospace-ls' }, { floorId: '2f', id: 'systems-space' },
  { floorId: '3f', id: 'hanwha-ocean' }, { floorId: '4f', id: 'hanwha-life' }, { floorId: '5f', id: 'hanwha-robotics' }];
const dir = new URL('../../output/pdf/', import.meta.url);
mkdirSync(dir, { recursive: true });
const font = readFileSync(new URL('../public/fonts/NanumGothic-Regular.ttf', import.meta.url));
const bold = readFileSync(new URL('../public/fonts/NanumGothic-Bold.ttf', import.meta.url));
for (const [label, count, type] of [['one-booth', 1, 'visitor'], ['five-booths', 5, 'jobseeker'], ['three-booths', 3, 'visitor']]) {
  const report = buildFavoritesReport(favorites.slice(0, count), floors, type);
  writeFileSync(new URL(`report-${label}.pdf`, dir), await createFavoritesPdf(report, font, bold));
  writeFileSync(new URL(`report-${label}.json`, dir), JSON.stringify(report));
  console.log(`report-${label}.pdf: ${count} booths, ${type}`);
}
