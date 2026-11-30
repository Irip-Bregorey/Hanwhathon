import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { wrapReportText } from '../../favorites-report-pdf.js';

export async function createInterviewPdf(session, fontBytes) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle('면접부스 결과');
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

  function paragraph(value, size = 11) {
    const leading = size * 1.5;
    for (const part of String(value).normalize('NFC').split('\n')) {
      const safe = [...part].map(char => supported.has(char.codePointAt(0)) ? char : ' ').join('');
      for (const line of wrapReportText(safe, font, size, 507)) {
        if (y < 50) newPage();
        page.drawText(line, { x: 44, y, size, font, color: ink });
        y -= leading;
      }
    }
    y -= 8;
  }

  function heading(value) {
    if (y < 115) newPage();
    paragraph(value, 15);
  }

  newPage();
  paragraph('면접부스 결과', 24);
  paragraph('면접 날짜  ' + new Date(session.created).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }));
  paragraph('지원 직무  ' + (session.profile.role || '미지정'));
  if (session.mode === 'practice') paragraph('기본 연습 모드');
  heading('최종 피드백');
  paragraph(session.result.summary);
  for (const [label, items] of [['강점', session.result.strengths], ['개선점', session.result.improvements]]) {
    heading(label);
    for (const item of items) {
      paragraph(item.comment);
      paragraph(item.number + '번 답변 근거  “' + item.quote + '”');
      if (item.example) paragraph('보완 예시  ' + item.example);
    }
  }
  session.turns.forEach((turn, index) => {
    heading((index + 1) + '번 질문');
    paragraph(turn.question);
    paragraph(turn.answer);
    paragraph('문항 피드백  ' + turn.feedback);
  });
  const pages = pdf.getPages();
  pages.forEach((item, index) => item.drawText((index + 1) + ' / ' + pages.length, { x: 510, y: 25, size: 9, font, color: ink }));
  return pdf.save();
}
