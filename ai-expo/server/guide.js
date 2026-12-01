import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';

const contentRoot = process.env.LAMBDA_TASK_ROOT ? pathToFileURL(process.env.LAMBDA_TASK_ROOT + '/content/') : new URL('../content/', import.meta.url);
const lobbyGuide = new URL('expo-guide.md', contentRoot);
const list = (text = '') => text.split('|').map((item) => item.trim()).filter(Boolean);

export async function readFloor(floor) {
  const file = floor === 1 ? lobbyGuide : new URL('floor-' + floor + '/guide.md', contentRoot);
  const markdown = await readFile(file, 'utf8');
  const sections = [...markdown.matchAll(/^## (\d+)층 (.+)\r?$/gm)];
  const index = sections.findIndex((section) => Number(section[1]) === floor);
  if (index === -1) throw new Error('Floor missing from expo guide');
  const start = sections[index].index + sections[index][0].length;
  const section = markdown.slice(start, sections[index + 1]?.index).trim();
  const blocks = section.split(/^### /gm);
  const guide = blocks.shift().trim();
  const cards = [];
  const faq = [];
  for (const block of blocks) {
    const [heading, ...lines] = block.trim().split(/\r?\n/);
    const fields = new Map(lines.flatMap((line) => {
      const match = line.match(/^- ([^:]+):\s*(.+)$/);
      return match ? [[match[1], match[2].trim()]] : [];
    }));
    if (heading.startsWith('카드 · ') && fields.has('쉽게') && fields.has('자세히')) {
      cards.push({ title: heading.slice(5), easy: fields.get('쉽게'), detail: fields.get('자세히') });
    }
    if (heading.startsWith('FAQ · ') && fields.has('답변')) {
      faq.push({ question: heading.slice(6), aliases: list(fields.get('유사 표현')),
        keywords: list(fields.get('핵심어')), answer: fields.get('답변') });
    }
  }
  if (!guide || !cards.length || !faq.length) throw new Error('Incomplete floor guide');
  return { guide, cards, faq };
}

export function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

export function createGuideHandler(aiEnabled) {
  return async (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET 요청을 사용해 주세요.' });
    const floor = Number(req.url.split('?')[0].slice(1));
    if (!Number.isInteger(floor) || floor < 1 || floor > 6) {
      return sendJson(res, 404, { message: '층을 찾을 수 없습니다.' });
    }
    try {
      return sendJson(res, 200, { ...(await readFloor(floor)), aiEnabled });
    } catch (error) {
      console.error(error);
      return sendJson(res, 500, { message: '층별 안내 자료를 불러오지 못했습니다.' });
    }
  };
}