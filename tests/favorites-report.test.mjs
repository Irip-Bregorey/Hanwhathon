import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildFavoritesReport } from '../ai-expo/src/favorites-report-model.js';
import { createFavoritesPdf, wrapReportText } from '../ai-expo/src/favorites-report-pdf.js';
import { placeDivisionBooths } from '../ai-expo/src/floors/2f/divisions.js';
import { booths as third } from '../ai-expo/src/floors/3f/booths.js';
import fourth from '../ai-expo/src/floors/4f/index.js';
import fifth from '../ai-expo/src/floors/5f/index.js';
import { createReportDownload } from '../ai-expo/src/report-download.js';
import { reportProse } from '../ai-expo/src/report-prose.js';
import { resolveVisitorSlides as resolveForTest } from '../ai-expo/src/visitor-ticket.js';
import { presentationDeck } from '../ai-expo/src/booth-slide-data.js';

const floors = [{ id: '2f', booths: placeDivisionBooths() }, { id: '3f', booths: third },
  { id: '4f', booths: fourth.booths }, { id: '5f', booths: fifth.booths }];
const selected = [
  { floorId: '2f', id: 'aerospace-ls' }, { floorId: '2f', id: 'systems-space' },
  { floorId: '3f', id: 'hanwha-ocean' }, { floorId: '4f', id: 'hanwha-life' }, { floorId: '5f', id: 'hanwha-robotics' },
];
const date = new Date('2026-11-30T00:00:00Z');

test('report contains only exact saved booths, ignores duplicates/excluded floors and never expands a company', () => {
  const report = buildFavoritesReport([...selected.slice(0, 2), selected[0], { floorId: '1f', id: 'reception' }], floors, 'visitor', date);
  assert.deepEqual(report.entries.map(entry => entry.id), ['aerospace-ls', 'systems-space']);
  assert.ok(report.entries.every(entry => entry.overview && entry.focus && entry.source));
  assert.doesNotMatch(JSON.stringify(report), /PGM 사업부|한화오션|한화비전/);
  assert.equal(report.filename, 'HANWHA-UNIVERSE-report-2026-11-30.pdf');
  assert.equal(buildFavoritesReport([], floors, null, date).entries.length, 0);
  assert.equal(buildFavoritesReport([{ floorId: '3f', id: 'removed' }], floors, null, date).missing, 1);
});

test('ticket choices produce different interests from the actual slides and preserve official links', () => {
  const visitor = buildFavoritesReport(selected, floors, 'visitor', date);
  const jobs = buildFavoritesReport(selected, floors, 'jobseeker', date);
  for (let i = 0; i < 5; i++) {
    assert.notEqual(visitor.entries[i].focus, jobs.entries[i].focus);
    assert.match(jobs.entries[i].next.url, /^https:\/\//);
  }
});

test('report keeps product relationships, whole audience cards and useful FAQs instead of first sentences only', () => {
  const report = buildFavoritesReport(selected.slice(0, 1), floors, 'jobseeker', date);
  const [entry] = report.entries;
  assert.match(entry.overview, /K9.*K10/);
  assert.ok(entry.businesses.some(point => /K9에 탄약을 보급/.test(point.text)));
  assert.ok(entry.focusPoints.some(point => /구성도·비교표·질문 목록/.test(point.text)));
  assert.ok(entry.faq.some(point => /K9.*K10/.test(point.title)));
  assert.ok(entry.sources.every(source => source.url.startsWith('https://')));
});

test('download button handles empty selection, uses a click-time snapshot, and recovers after errors', async t => {
  const original = globalThis.document;
  t.after(() => { globalThis.document = original; });
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.events = {}; }
    append(...children) { this.children.push(...children); }
    setAttribute(key, value) { this.attrs[key] = value; }
    removeAttribute(key) { delete this.attrs[key]; }
    addEventListener(key, handler) { this.events[key] = handler; }
  }
  globalThis.document = { createElement: tag => new Element(tag) };
  let current = [];
  let releases;
  let fail = false;
  let loads = 0;
  let generated;
  const saves = [];
  const ui = createReportDownload({ favorites: { list: () => current.map(item => ({ ...item })) },
    getType: () => 'jobseeker', readFloors: async () => floors,
    loadAssets: async () => { loads++; await new Promise(resolve => { releases = resolve; });
      if (fail) throw Error('network');
      return { fontBytes: new Uint8Array(), createPdf: async report => { generated = report; return new Uint8Array([37, 80, 68, 70]); } }; },
    save: (bytes, filename) => saves.push({ bytes, filename }),
  });
  const [button, status] = ui.children;
  await button.events.click();
  assert.match(status.textContent, /부스를 찜/);
  assert.equal(loads, 0);
  current = selected.slice(0, 1);
  const downloading = button.events.click();
  assert.equal(button.disabled, true);
  current = selected.slice(0, 5);
  releases();
  await downloading;
  assert.equal(generated.entries.length, 1, 'changes during generation do not leak extra booths');
  assert.equal(generated.type, 'jobseeker');
  assert.equal(saves.length, 1);
  assert.match(saves[0].filename, /\.pdf$/);
  assert.equal(button.disabled, false);
  fail = true;
  const failing = button.events.click(); releases(); await failing;
  assert.match(status.textContent, /다시 눌러/);
  assert.equal(button.disabled, false);
  assert.equal(saves.length, 1, 'no invalid file on error');
});

test('actual Korean PDFs flow all booth cards onto as many pages as needed', async () => {
  const { PDFDocument } = createRequire(new URL('../ai-expo/package.json', import.meta.url))('pdf-lib');
  const font = readFileSync(new URL('../ai-expo/public/fonts/NanumGothic-Regular.ttf', import.meta.url));
  const bold = readFileSync(new URL('../ai-expo/public/fonts/NanumGothic-Bold.ttf', import.meta.url));
  for (let count = 1; count <= 5; count++) {
    const report = buildFavoritesReport(selected.slice(0, count), floors, 'jobseeker', date);
    const bytes = await createFavoritesPdf(report, font, bold);
    assert.equal(Buffer.from(bytes).subarray(0, 4).toString(), '%PDF');
    const document = await PDFDocument.load(bytes);
    assert.ok(document.getPageCount() >= count);
    assert.equal(document.getTitle(), '나만의 한화 종합 보고서');
    assert.ok(document.getPages().reduce((n, page) => n + page.node.Annots().size(), 0) >= count * 2);
    assert.ok(bytes.byteLength < 3000000, 'PDF remains bounded with a complete Korean font');
  }
  await assert.rejects(createFavoritesPdf({ entries: [] }, font), RangeError);
});

test('card edits, additions and removals are reflected on the next report without separate report manuscripts', () => {
  const booth = { id: 'live', name: '실시간 카드', slides: [{ chapter: '사업 소개', title: '회사 개요',
    summary: '현재 제품에 대한 설명입니다.', points: [{ title: '제품', text: '변경 전 제품입니다.' }] }] };
  const catalog = [{ id: '2f', booths: [booth] }];
  const saved = [{ floorId: '2f', id: 'live' }];
  assert.equal(buildFavoritesReport(saved, catalog, 'visitor', date).entries[0].sections[0].points[0].text, '변경 전 제품입니다.');
  booth.slides[0].points[0].text = '변경된 카드 본문입니다. 마지막 문장까지 유지되는 내용입니다.';
  booth.slides.push({ chapter: '추가 카드', title: '새로운 제목', summary: '새로 추가된 문단입니다.', points: [] });
  const next = buildFavoritesReport(saved, catalog, 'visitor', date).entries[0];
  assert.equal(next.sections.length, 2);
  assert.match(next.sections[0].points[0].text, /마지막 문장까지/);
  assert.equal(next.sections[1].summary, '새로 추가된 문단입니다.');
  booth.slides.splice(0, 1);
  assert.equal(buildFavoritesReport(saved, catalog, 'visitor', date).entries[0].sections[0].title, '새로운 제목');
});

test('report narration removes visitor instructions while preserving them as labelled learning items', () => {
  assert.equal(reportProse('측정값은 5.5kg입니다. 공정 버전은 v2.1입니다.'), '측정값은 5.5kg입니다. 공정 버전은 v2.1입니다.');
  assert.equal(reportProse('K9과 K10을 나란히 비교해 보세요.'), '학습·검토 항목은 K9과 K10을 나란히 비교하는 것입니다.');
  assert.equal(reportProse('차체와 이동부를 살펴보세요.', '전시 관람'), '관람 항목은 차체와 이동부를 살펴보는 것입니다.');
  for (const floor of floors) for (const booth of floor.booths) for (const type of ['visitor', 'jobseeker']) {
    const [entry] = buildFavoritesReport([{ floorId: floor.id, id: booth.id }], floors, type, date).entries;
    const displayed = entry.sections.flatMap(section => [section.summary, section.note, section.caption, ...section.points.map(point => point.text)]).join('\n');
    assert.deepEqual(displayed.match(/[가-힣]+세요/g) ?? [], [], booth.id);
    const original = presentationDeck(resolveForTest(booth, type), booth).slides;
    assert.equal(entry.sections.length, original.length);
    assert.equal(entry.sections.reduce((n, section) => n + section.points.length, 0), original.reduce((n, slide) => n + slide.points.length, 0));
  }
});

test('long paragraphs preserve their ending and flow past two pages without ellipses', async () => {
  const { PDFDocument } = createRequire(new URL('../ai-expo/package.json', import.meta.url))('pdf-lib');
  const font = readFileSync(new URL('../ai-expo/public/fonts/NanumGothic-Regular.ttf', import.meta.url));
  const body = '현재 카드의 상세 사업 설명과 업무 결과물에 대한 본문입니다. '.repeat(500) + '마지막 문장까지 포함된 내용입니다.';
  const lines = wrapReportText(body, { widthOfTextAtSize: value => value.length * 6 }, 10, 500);
  assert.equal(lines.join('').replace(/\s/g, ''), body.replace(/\s/g, ''));
  assert.ok(!lines.some(line => line.includes('…')));
  const report = buildFavoritesReport(selected.slice(0, 1), floors, 'visitor', date);
  report.entries[0].sections = [{ chapter: '긴 카드', title: '전체 본문 검증', summary: body, points: [] }];
  const document = await PDFDocument.load(await createFavoritesPdf(report, font));
  assert.ok(document.getPageCount() > 2);
});
