import { PDFDocument, PDFString, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const ink = rgb(.10, .16, .24);
const muted = rgb(.35, .39, .44);
const orange = rgb(.94, .36, .06);
const pale = rgb(.98, .97, .95);
const border = rgb(.89, .90, .91);
const blue = rgb(.12, .33, .53);

export function wrapReportText(text, font, size, width, maxLines = Infinity) {
  const lines = [];
  let line = '';
  for (const char of String(text).replace(/\s+/g, ' ').trim()) {
    if (line && font.widthOfTextAtSize(line + char, size) > width) { lines.push(line.trim()); line = ''; }
    line += char;
  }
  if (line.trim()) lines.push(line.trim());
  if (lines.length <= maxLines) return lines;
  const visible = lines.slice(0, maxLines);
  let last = visible.at(-1);
  while (last && font.widthOfTextAtSize(last + '…', size) > width) last = last.slice(0, -1);
  visible[visible.length - 1] = last.trimEnd() + '…';
  return visible;
}

export async function createFavoritesPdf(report, fontBytes) {
  if (!report.entries.length || report.entries.length > 5) throw new RangeError('Select one to five booths');
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Embed the full Korean font: composite Hangul glyphs can disappear in small subsets.
  const font = await pdf.embedFont(fontBytes);
  const supported = new Set(font.getCharacterSet());
  const safe = text => [...String(text)].map(char => supported.has(char.codePointAt(0)) ? char : ' ').join('');
  pdf.setTitle(report.title);
  pdf.setAuthor('HANWHA UNIVERSE');
  pdf.setSubject('찜한 부스만 모은 입장권별 관람 요약');
  const pages = [];
  if (report.entries.length <= 2) pages.push(report.entries);
  else {
    const first = Math.ceil(report.entries.length / 2);
    pages.push(report.entries.slice(0, first), report.entries.slice(first));
  }
  const draw = (page, text, x, y, size = 10, color = ink) => page.drawText(safe(text), { x, y, size, font, color });
  const link = (page, text, url, x, y) => {
    draw(page, text, x, y, 8.5, blue);
    const annotation = pdf.context.register(pdf.context.obj({
      Type: 'Annot', Subtype: 'Link', Rect: [x, y - 2, x + font.widthOfTextAtSize(safe(text), 8.5), y + 10],
      Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) },
    }));
    page.node.addAnnot(annotation);
  };
  let itemNumber = 0;
  pages.forEach((entries, pageIndex) => {
    const page = pdf.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 833, width: 595.28, height: 9, color: orange });
    draw(page, 'HANWHA UNIVERSE / MY EXHIBITION NOTES', 40, 798, 9, orange);
    draw(page, report.title, 40, 770, 23);
    draw(page, `${report.typeLabel} 관점  |  찜한 부스 ${report.entries.length}곳  |  ${report.day}`, 40, 747, 9.5, muted);
    const count = entries.length;
    const cardHeight = (650 - (count - 1) * 14) / count;
    const size = count === 1 ? 10.6 : count === 2 ? 10.2 : 9.6;
    const leading = count === 1 ? 14.6 : count === 2 ? 13 : 11.8;
    entries.forEach((entry, index) => {
      const top = 720 - index * (cardHeight + 14);
      const bottom = top - cardHeight;
      page.drawRectangle({ x: 40, y: bottom, width: 515.28, height: cardHeight, color: pale, borderColor: border, borderWidth: .6 });
      draw(page, `${String(++itemNumber).padStart(2, '0')}  /  ${entry.floorId.toUpperCase()}`, 55, top - 17, 8.5, orange);
      let titleSize = 14;
      while (font.widthOfTextAtSize(safe(entry.name), titleSize) > 481 && titleSize > 9) titleSize -= .5;
      draw(page, entry.name, 55, top - 38, titleSize);
      // A source-derived keyword infographic, rather than an unrelated stock image.
      const diagram = entry.diagram ?? [];
      const diagramY = count === 1 ? top - 72 : top - 17;
      const diagramX = count === 1 ? 55 : 244;
      const diagramWidth = count === 1 ? 483 : 294;
      diagram.forEach((label, i) => {
        const width = diagramWidth / diagram.length - 5;
        const x = diagramX + i * diagramWidth / diagram.length;
        page.drawRectangle({ x, y: diagramY - 4, width, height: 16, color: rgb(1, .90, .81) });
        const text = wrapReportText(safe(label), font, 7.2, width - 10, 1)[0] ?? '';
        draw(page, text, x + 5, diagramY + 1, 7.2, orange);
      });
      let cursor = top - (count === 1 ? 98 : 57);
      const section = (label, text, maxLines) => {
        if (!text || !maxLines) return;
        const available = Math.floor((cursor - (bottom + 26) - 14) / leading);
        if (available < 1) return;
        draw(page, label, 55, cursor, 8, muted);
        const lines = wrapReportText(safe(text), font, size, 483, Math.min(maxLines, available));
        lines.forEach((line, i) => draw(page, line, 55, cursor - 12 - i * leading, size));
        cursor -= 14 + lines.length * leading;
      };
      section('회사·사업부 이해', entry.overview, count === 1 ? 4 : count === 2 ? 3 : 2);
      section('대표 사업·제품과 중요한 개념', (entry.businesses ?? []).map(point => `${point.title}: ${point.text}`).join(' '), count === 1 ? 6 : count === 2 ? 3 : 2);
      let focused = entry.focusPoints ?? [];
      if (count === 3 && report.type === 'jobseeker' && focused.length > 2) focused = [focused[0], focused.at(-1)];
      if (focused.length) {
        draw(page, report.focusLabel, 55, cursor, 8, muted);
        cursor -= 12;
        const totalLines = count === 1 ? 11 : count === 2 ? 6 : 4;
        const perPoint = Math.max(1, Math.floor(totalLines / focused.length));
        for (const point of focused) {
          const title = /결과|과제/.test(point.title) ? '결과물' : point.title;
          const lines = wrapReportText(safe(`${title}: ${point.text}`), font, size, 483, perPoint);
          lines.forEach((line, i) => draw(page, line, 55, cursor - i * leading, size));
          cursor -= lines.length * leading;
        }
        cursor -= 2;
      } else section(report.focusLabel, entry.focus, count === 1 ? 11 : count === 2 ? 6 : 4);
      section('꼭 알아둘 질문', (entry.faq ?? []).map(point => `${point.title} ${point.text}`).join(' '), count === 1 ? 4 : count === 2 ? 2 : 0);
      section('기초 용어·관람 메모', (entry.terms ?? []).map(point => `${point.title}: ${point.text}`).join(' '), count === 1 ? 3 : 0);
      section('다음에 확인할 내용', entry.action, count === 1 ? 2 : 0);
      if (entry.source) link(page, '공식 사업 자료', entry.source.url, 55, bottom + 12);
      if (entry.next) link(page, report.type === 'jobseeker' ? '공식 채용·직무 정보' : '공식 사례 더 알아보기', entry.next.url, 174, bottom + 12);
      const extra = entry.sources?.find(item => item.url !== entry.source?.url && item.url !== entry.next?.url);
      if (extra) link(page, '추가 제품·사례 출처', extra.url, 344, bottom + 12);
    });
    page.drawLine({ start: { x: 40, y: 53 }, end: { x: 555, y: 53 }, thickness: .5, color: border });
    draw(page, '찜한 부스 소개자료 기반 요약 · 상세 정보는 공식 출처에서 확인하세요.', 40, 36, 8, muted);
    draw(page, `${pageIndex + 1} / ${pages.length}`, 524, 36, 8, muted);
  });
  return pdf.save();
}
