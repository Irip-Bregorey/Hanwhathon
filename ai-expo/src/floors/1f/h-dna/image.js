import { types, guides, development, disclaimer } from './data.js';
export async function saveResultImage(result) {
  if (!result.winner) throw new Error('Complete the test first');
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 4800;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image export unavailable');
  const type = types[result.winner];
  ctx.fillStyle = '#fffaf5'; ctx.fillRect(0, 0, 1080, canvas.height);
  ctx.fillStyle = type.color; ctx.fillRect(0, 0, 1080, 20);
  let y = 90;
  function text(value, size = 30, color = '#233047', bold = false) {
    ctx.font = `${bold ? '700' : '400'} ${size}px sans-serif`; ctx.fillStyle = color;
    let line = '';
    for (const char of value) {
      if (ctx.measureText(line + char).width > 930) { ctx.fillText(line, 75, y); y += size * 1.6; line = ''; }
      line += char;
    }
    ctx.fillText(line, 75, y); y += size * 1.6;
  }
  text('FIND YOUR H-DNA', 48, type.color, true);
  text(type.english, 36, type.color, true);
  text(type.title, 42, '#172a43', true);
  text(type.keywords.join(' · '), 28, type.color);
  y += 20;
  // Three distinct emblems use the same geometry as the screen character.
  ctx.save(); ctx.translate(540, y + 95); ctx.fillStyle = type.color;
  const paths = { A: 'M0 -90 L75 -60 L65 25 Q45 75 0 95 Q-45 75 -65 25 L-75 -60 Z', B: 'M0 -95 L25 -30 L90 0 L25 30 L0 95 L-25 30 L-90 0 L-25 -30 Z', C: 'M0 -95 L75 75 L0 40 L-75 75 Z' };
  ctx.fill(new Path2D(paths[result.winner])); ctx.restore(); y += 240;
  text(type.description, 30); y += 20;
  text('선택 성향 비율', 32, '#172a43', true);
  for (const [id, data] of Object.entries(types)) {
    text(`${data.label}   ${result.ratios[id]}%`, 28);
    ctx.fillStyle = '#e7e8ec'; ctx.fillRect(75, y - 12, 930, 16);
    ctx.fillStyle = data.color; ctx.fillRect(75, y - 12, 930 * result.ratios[id] / 100, 16); y += 30;
  }
  text('비율은 선택 성향이며 적합도나 능력 평가 점수가 아닙니다.', 23);
  text('나의 액션 가이드 TOP 3', 32, '#172a43', true);
  for (const id of result.topActions) { text(types[id[0]].label, 24, types[id[0]].color, true); text(guides[id], 28); y += 12; }
  const story = development[result.winner];
  text('이 유형의 강점 이해하기', 32, '#172a43', true); text(story.insight, 28); y += 18;
  text('앞으로 더 발전시키는 방법', 32, '#172a43', true);
  for (const item of story.grow) { text(item.title, 30, type.color, true); text(item.text, 28); y += 18; }
  text(type.message, 30, type.color, true);
  text(disclaimer, 21, '#626a77');
  const output = document.createElement('canvas'); output.width = 1080; output.height = Math.ceil(y + 60);
  output.getContext('2d').drawImage(canvas, 0, 0);
  const blob = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Image export failed');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = `HANWHA-H-DNA-${type.english.replaceAll(' ', '-')}.png`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
