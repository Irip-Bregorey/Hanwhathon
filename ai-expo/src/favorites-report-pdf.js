import { PDFDocument, PDFString, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const ink = rgb(.10, .16, .24);
const muted = rgb(.35, .39, .44);
const orange = rgb(.94, .36, .06);
const border = rgb(.89, .90, .91);
const blue = rgb(.12, .33, .53);

// No line limit: every line flows onto the following page when necessary.
export function wrapReportText(text, font, size, width) {
  const lines = [];
  let line = '';
  for (const char of String(text).replace(/\s+/g, ' ').trim()) {
    if (line && font.widthOfTextAtSize(line + char, size) > width) {
      const space = line.lastIndexOf(' ');
      if (space > line.length * .45) { lines.push(line.slice(0, space).trim()); line = line.slice(space + 1); }
      else { lines.push(line.trim()); line = ''; }
    }
    line += char;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export async function createFavoritesPdf(report, fontBytes, boldFontBytes) {
  if (!report.entries.length || report.entries.length > 5) throw new RangeError('Select one to five booths');
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(fontBytes);
  const boldFont = boldFontBytes ? await pdf.embedFont(boldFontBytes) : font;
  const supported = new Set(font.getCharacterSet());
  const safe = text => [...String(text ?? '')].map(char => supported.has(char.codePointAt(0))
    ? char : `[U+${char.codePointAt(0).toString(16).toUpperCase()}]`).join('');
  pdf.setTitle(report.title);
  pdf.setAuthor('HANWHA UNIVERSE');
  pdf.setSubject('찜한 부스의 현재 카드 내용에 기반한 관람 보고서');
  let page, cursor, entry, number;
  const draw = (text, x, y, size = 10.5, color = ink, face = font) => page.drawText(safe(text), { x, y, size, font: face, color });
  const newPage = (continuation = false) => {
    page = pdf.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 833, width: 595.28, height: 9, color: orange });
    draw('HANWHA UNIVERSE / MY EXHIBITION REPORT', 40, 798, 9, orange);
    draw(report.title, 40, 766, 26, ink, boldFont);
    draw(`${report.typeLabel} 관점  |  찜한 부스 ${report.entries.length}곳  |  ${report.day}`, 40, 740, 9.5, muted);
    const lines = wrapReportText(safe(entry.name), boldFont, 17, 485);
    const bandHeight = 32 + lines.length * 23;
    page.drawRectangle({ x: 32, y: 66, width: 531, height: 660,
      color: rgb(.99, .98, .965), borderColor: rgb(.90, .88, .85), borderWidth: .7 });
    page.drawRectangle({ x: 32, y: 726 - bandHeight, width: 531, height: bandHeight, color: rgb(1, .92, .85) });
    page.drawRectangle({ x: 32, y: 726 - bandHeight, width: 4, height: bandHeight, color: orange });
    draw(`${String(number).padStart(2, '0')} / ${entry.floorId.toUpperCase()}${continuation ? '  ·  계속' : ''}`, 50, 710, 8.5, orange, boldFont);
    lines.forEach((line, i) => draw(line, 50, 686 - i * 23, 17, ink, boldFont));
    cursor = 726 - bandHeight - 24;
  };
  const ensure = height => { if (cursor - height < 80) newPage(true); };
  const paragraph = (text, { size = 10.5, color = ink, leading = 15.5, gap = 7, bold = false } = {}) => {
    const face = bold ? boldFont : font;
    const lines = wrapReportText(safe(text), face, size, 495);
    for (const line of lines) {
      ensure(leading);
      page.drawText(line, { x: 50, y: cursor, size, font: face, color });
      cursor -= leading;
    }
    if (lines.length) cursor -= gap;
  };
  const sourceLink = source => {
    const lines = wrapReportText(safe(`${source.label} | ${source.url}`), font, 8.5, 495);
    for (const line of lines) {
      ensure(13);
      page.drawText(line, { x: 50, y: cursor, size: 8.5, font, color: blue });
      page.node.addAnnot(pdf.context.register(pdf.context.obj({
        Type: 'Annot', Subtype: 'Link', Rect: [50, cursor - 2, 50 + font.widthOfTextAtSize(line, 8.5), cursor + 10],
        Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(source.url) },
      })));
      cursor -= 13;
    }
    cursor -= 5;
  };
  for (const [index, item] of report.entries.entries()) {
    entry = item;
    number = index + 1;
    newPage();
    const sources = new Map();
    const collect = source => { if (source) sources.set(source.url, source); };
    for (const [sectionIndex, section] of entry.sections.entries()) {
      ensure(65);
      page.drawLine({ start: { x: 50, y: cursor + 5 }, end: { x: 545, y: cursor + 5 }, thickness: .5, color: border });
      paragraph(`${sectionIndex + 1}. ${section.chapter}`, { size: 8.5, color: orange, leading: 13, gap: 2 });
      paragraph(section.title, { size: 13, leading: 18, gap: 8, bold: true });
      paragraph(section.summary);
      for (const point of section.points) {
        ensure(40);
        paragraph(point.title, { size: 10.5, color: orange, leading: 15.5, gap: 2, bold: true });
        paragraph(point.text);
        collect(point.source);
      }
      if (section.caption) paragraph(section.caption, { size: 9, color: muted, leading: 13 });
      if (section.note) paragraph(section.note, { size: 9, color: muted, leading: 13 });
      collect(section.source);
      cursor -= 10;
    }
    if (sources.size) {
      ensure(50);
      paragraph('공식 출처', { size: 13, color: orange, leading: 18, gap: 8, bold: true });
      for (const source of sources.values()) sourceLink(source);
    }
  }
  const pages = pdf.getPages();
  pages.forEach((footerPage, index) => {
    page = footerPage;
    page.drawLine({ start: { x: 40, y: 53 }, end: { x: 555, y: 53 }, thickness: .5, color: border });
    draw('현재 부스 카드의 내용과 출처를 반영한 보고서입니다.', 40, 36, 8, muted);
    draw(`${index + 1} / ${pages.length}`, 514, 36, 8, muted);
  });
  return pdf.save();
}
