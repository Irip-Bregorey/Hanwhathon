import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { createInterviewHandler } from '../../server/interview.js';

export const config = { path: ['/api/interview', '/api/interview/*'] };

export default async function interview(request) {
  const url = new URL(request.url);
  const path = url.pathname.slice('/api/interview'.length) || '/';
  const token = request.headers.get('cookie')?.match(/(?:^|;\s*)expo-interview=([a-f0-9]{64})(?:;|$)/)?.[1];
  const owner = token && createHash('sha256').update(token).digest('hex');
  const store = owner && getStore({ name: 'interview-sessions', consistency: 'strong' });
  const dir = await mkdtemp(join(tmpdir(), 'expo-interview-'));
  const database = join(dir, 'session.sqlite');
  try {
    const previous = store && await store.getWithMetadata(owner, { type: 'arrayBuffer' });
    if (previous) await writeFile(database, Buffer.from(previous.data));
    const handler = createInterviewHandler({
      database, key: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      sttKey: process.env.OPENAI_INTERVIEW_STT_API_KEY?.trim() || undefined,
      sttBaseUrl: process.env.OPENAI_INTERVIEW_STT_BASE_URL?.trim() ||
        (process.env.OPENAI_INTERVIEW_STT_API_KEY?.trim() ? 'https://api.openai.com/v1' : undefined),
      sttModel: process.env.OPENAI_INTERVIEW_STT_MODEL || undefined,
      referenceFile: join(process.env.LAMBDA_TASK_ROOT || process.cwd(), 'consultation-evidence/1f/interview-reference.md'),
      logger: event => console.info('[interview]', event),
    });
    const headers = new Headers();
    let status, body;
    try {
      const req = request.body ? Readable.fromWeb(request.body) : Readable.from([]);
      Object.assign(req, { method: request.method, url: path, socket: { encrypted: url.protocol === 'https:' }, headers: Object.fromEntries(request.headers) });
      await handler.handle(req, {
        setHeader(name, value) { headers.set(name, value); },
        writeHead(code, values) {
          status = code;
          for (const [name, value] of Object.entries(values)) headers.set(name, value);
        },
        end(value) { body = value; },
      });
    } finally {
      handler.close();
    }
    if (store && ['POST', 'DELETE'].includes(request.method) && !path.endsWith('/transcribe')) {
      const data = await readFile(database);
      if ((previous && !data.equals(Buffer.from(previous.data))) || (!previous && status < 300)) {
        const saved = await store.set(owner, data, previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true });
        if (!saved.modified) return Response.json({ message: '다른 요청이 먼저 저장되었습니다. 새로고침해 주세요.' }, { status: 409, headers });
      }
    }
    return new Response(body, { status, headers });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
