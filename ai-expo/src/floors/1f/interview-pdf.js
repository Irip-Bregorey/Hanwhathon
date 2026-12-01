import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { wrapReportText } from '../../favorites-report-pdf.js';

import { reportHeadings, reportTitle, practiceTasks, feedbackParts, evaluationParts } from './interview-report.js';

export async function createInterviewPdf(session, fontBytes) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(reportTitle);
  // The existing Nanum Gothic font renders reliably with its original glyph IDs.
  const font = await pdf.embedFont(fontBytes);
  const supported = new Set(font.getCharacterSet());
  const ink = rgb(.09, .16, .26);
  let page, y;

  function newPage() {
    page = pdf.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 834, width: 596, height: 8, color: rgb(1, .41, .07) });
    y = 795;
  }

  function paragraph(value, size = 11, keepTogether = false) {
    const leading = size * 1.5;
    const lines = String(value).normalize('NFC').split('\n').flatMap(part => {
      const safe = [...part].map(char => supported.has(char.codePointAt(0)) ? char : ' ').join('');
      return wrapReportText(safe, font, size, 507);
    });
    const height = (lines.length - 1) * leading;
    if (keepTogether && height <= 745 && y - height < 50) newPage();
    for (const line of lines) {
      if (y < 50) newPage();
      page.drawText(line, { x: 44, y, size, font, color: ink });
      y -= leading;
    }
    y -= 8;
  }

  function heading(value) {
    if (y < 115) newPage();
    paragraph(value, 15);
  }

  newPage();
  paragraph(reportTitle, 24);
  paragraph('면접 날짜  ' + new Date(session.created).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }));
  paragraph('지원 직무  ' + (session.profile.role || '미지정'));
  if (session.mode === 'practice') paragraph('기본 연습 모드');
  paragraph('완료 문항  ' + session.turns.length + '문항');
  heading(reportHeadings[0]);
  paragraph('핵심 내용  ' + session.result.summary);
  for (const [label, items] of [[reportHeadings[1], session.result.strengths], [reportHeadings[2], session.result.improvements]]) {
    heading(label);
    for (const item of items) {
      heading(item.title || item.number + '번 답변 평가');
      for (const [label, value] of evaluationParts(item, session.turns)) paragraph(label + '  ' + value, 11, label.endsWith('근거'));
    }
  }
  heading(reportHeadings[3]);
  for (const task of practiceTasks(session.result)) paragraph('• ' + task);
  session.turns.forEach((turn, index) => {
    heading((index + 1) + '번 질문');
    paragraph(turn.question);
    for (const [label, value] of feedbackParts(turn.feedback)) paragraph(label + '  ' + value);
    if (turn.answer) paragraph((index + 1) + '번 답변 근거  ' + turn.answer);
  });
  const pages = pdf.getPages();
  pages.forEach((item, index) => item.drawText((index + 1) + ' / ' + pages.length, { x: 510, y: 25, size: 9, font, color: ink }));
  return pdf.save();
}
