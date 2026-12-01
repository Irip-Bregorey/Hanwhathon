import { pathToFileURL } from 'node:url';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { sendJson } from './guide.js';

const contentRoot = process.env.LAMBDA_TASK_ROOT ? pathToFileURL(process.env.LAMBDA_TASK_ROOT + '/content/') : new URL('../content/', import.meta.url);
const numberedPng = /^slide-(\d+)\.png$/i;
const directory = (floor) => new URL('floor-' + floor + '/cards/', contentRoot);

export async function serveCards(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET 요청을 사용해 주세요.' });

  const route = /^\/([2-6])(?:\/([^/]+))?\/?$/.exec(req.url.split('?')[0]);
  if (!route || (route[2] && !numberedPng.test(route[2]))) {
    return sendJson(res, 404, { message: '카드 경로를 찾을 수 없습니다.' });
  }
  const [, floor, filename] = route;
  const folder = directory(floor);
  try {
    if (!filename) {
      const files = await readdir(folder, { withFileTypes: true });
      const cards = files.filter((file) => file.isFile() && numberedPng.test(file.name))
        .map(({ name }) => name)
        .sort((a, b) => Number(a.match(numberedPng)[1]) - Number(b.match(numberedPng)[1]) || a.localeCompare(b));
      return sendJson(res, 200, { cards });
    }
    const file = new URL(filename, folder);
    if (!(await lstat(file)).isFile()) return sendJson(res, 404, { message: '카드를 찾을 수 없습니다.' });
    const png = await readFile(file);
    res.writeHead(200, {
      'Content-Type': 'image/png',
      'Content-Length': png.length,
      'Cache-Control': 'no-store',
    });
    res.end(png);
  } catch (error) {
    if (error.code === 'ENOENT') {
      if (!filename) return sendJson(res, 200, { cards: [] });
      return sendJson(res, 404, { message: '카드를 찾을 수 없습니다.' });
    }
    console.error(error);
    return sendJson(res, 500, { message: '카드를 불러오지 못했습니다.' });
  }
}