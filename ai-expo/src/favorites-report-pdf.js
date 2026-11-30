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
  for (let i = 0; i < report.entries.length; i += 3) pages.push(report.entries.slice(i, i + 3));
  const draw = (page, text, x, y, size = 10, color = ink) => page.drawText(safe(text), { x, y, size, font, color });
  const paragraph = (page, text, x, y, width, maxLines, size = 10.2) => {
    const lines = wrapReportText(safe(text), font, size, width, maxLines);
    lines.forEach((line, i) => draw(page, line, x, y - i * 14.5, size));
  };
  const link = (page, text, url, x, y) => {
    draw(page, text, x, y, 8.5, blue);
    const annotation = pdf.context.register(pdf.context.obj({
      Type: 'Annot', Subtype: 'Link', Rect: [x, y - 2, x + font.widthOfTextAtSize(safe(text), 8.5), y + 10],
      Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) },
    }));
    page.node.addAnnot(annotation);
  };
  pages.forEach((entries, pageIndex) => {
    const page = pdf.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 833, width: 595.28, height: 9, color: orange });
    draw(page, 'HANWHA UNIVERSE / MY EXHIBITION NOTES', 40, 798, 9, orange);
    draw(page, report.title, 40, 764, 24);
    draw(page, `${report.typeLabel} 관점  |  찜한 부스 ${report.entries.length}곳  |  ${report.day}`, 40, 740, 10, muted);
    draw(page, '선택한 부스의 핵심 소개와 관심 내용을 한눈에 정리했습니다.', 40, 718, 10, muted);
    entries.forEach((entry, index) => {
      const top = 695 - index * 199;
      page.drawRectangle({ x: 40, y: top - 185, width: 515.28, height: 185, color: pale, borderColor: border, borderWidth: .6 });
      draw(page, `${String(pageIndex * 3 + index + 1).padStart(2, '0')}  /  ${entry.floorId.toUpperCase()}`, 55, top - 18, 8.5, orange);
      let titleSize = 14;
      while (font.widthOfTextAtSize(safe(entry.name), titleSize) > 481 && titleSize > 9) titleSize -= .5;
      draw(page, entry.name, 55, top - 40, titleSize);
      paragraph(page, entry.overview, 55, top - 62, 483, 2);
      draw(page, report.focusLabel, 55, top - 103, 8.5, muted);
      paragraph(page, entry.focus, 55, top - 120, 483, 3);
      if (entry.source) link(page, '공식 사업 자료', entry.source.url, 55, top - 174);
      if (entry.next) link(page, report.type === 'jobseeker' ? '공식 채용·직무 정보' : '사례 더 알아보기', entry.next.url, 174, top - 174);
    });
    if (entries.length < 3) {
      const top = 695 - entries.length * 199;
      draw(page, '다음 탐험을 위한 메모', 40, top - 12, 12, orange);
      paragraph(page, report.type === 'jobseeker'
        ? '관심 직무의 업무·역량·지원 요건을 공식 채용정보에서 비교하고, 부스에서 살펴본 결과물 중 직접 만들어 볼 것을 하나 골라 보세요.'
        : '관심 있는 제품이나 서비스가 생활 속 어디에서 쓰이는지 떠올려 보세요. 다시 보고 싶은 부스의 공식 사례 링크를 열어 전시 모형과 비교해 보세요.',
      40, top - 34, 515, 3);
    }
    page.drawLine({ start: { x: 40, y: 53 }, end: { x: 555, y: 53 }, thickness: .5, color: border });
    draw(page, '찜한 부스 소개자료 기반 요약 · 상세 정보는 공식 출처에서 확인하세요.', 40, 36, 8, muted);
    draw(page, `${pageIndex + 1} / ${pages.length}`, 524, 36, 8, muted);
  });
  return pdf.save();
}
