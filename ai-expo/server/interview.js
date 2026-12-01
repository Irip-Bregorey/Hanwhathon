import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { audioFormats, createInterviewAI } from './interview-ai.js';

const referencePath = new URL('../../docs/booths/1f/interview-reference.md', import.meta.url);
const hash = token => createHash('sha256').update(token).digest('hex');
const sessionId = /^[a-f0-9-]{36}$/;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      req.resume();
      throw new RequestError(413, '요청 크기가 너무 큽니다.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new RequestError(415, '지원하지 않는 요청 형식입니다.');
  const bytes = await readBody(req, 32768);
  try { return JSON.parse(bytes.toString()); }
  catch { throw new RequestError(400, '입력 내용을 확인해 주세요.'); }
}

export function createInterviewHandler({ database, key, model, sttModel, sttKey = key, sttBaseUrl, fetchAI, logger, referenceFile = referencePath }) {
  if (database !== ':memory:') mkdirSync(dirname(database), { recursive: true });
  const db = new DatabaseSync(database);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS interview_sessions (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, created TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 5),
      state TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS interview_active ON interview_sessions(owner) WHERE progress < 5;
    CREATE INDEX IF NOT EXISTS interview_history ON interview_sessions(owner, created);
  `);
  const active = db.prepare('SELECT * FROM interview_sessions WHERE owner = ? AND progress < 5');
  const find = db.prepare('SELECT * FROM interview_sessions WHERE owner = ? AND id = ?');
  const list = db.prepare('SELECT id, created, state FROM interview_sessions WHERE owner = ? AND progress = 5 ORDER BY COALESCE(json_extract(state, \'$.completedAt\'), created) DESC, rowid DESC');
  const last = db.prepare('SELECT * FROM interview_sessions WHERE owner = ? ORDER BY created DESC, rowid DESC LIMIT 1');
  const deleteResult = db.prepare('DELETE FROM interview_sessions WHERE owner = ? AND id = ? AND progress = 5');
  const discard = db.prepare('DELETE FROM interview_sessions WHERE owner = ? AND id = ? AND progress < 5');
  const insert = db.prepare('INSERT OR IGNORE INTO interview_sessions (id, owner, created, state) VALUES (?, ?, ?, ?)');
  const update = db.prepare('UPDATE interview_sessions SET progress = ?, state = ? WHERE owner = ? AND id = ? AND progress = ?');
  const running = new Map();
  const ai = createInterviewAI({ key, model, sttModel, sttKey, sttBaseUrl, fetchAI });
  const unpack = row => row ? { id: row.id, created: row.created, ...JSON.parse(row.state) } : null;

  async function once(id, operation) {
    if (!running.has(id)) {
      const task = Promise.resolve().then(operation).finally(() => running.delete(id));
      running.set(id, task);
    }
    return running.get(id);
  }

  async function handle(req, res) {
    const requestId = randomUUID();
    const record = entry => logger?.({ requestId, ...entry });
    async function generate(stages, operation, source = ai.mode) {
      try {
        const result = await operation();
        for (const stage of stages) record({ stage, source, outcome: 'generated',
          ...(source === 'practice' ? { reason: 'missing_key' } : {}) });
        return result;
      } catch (error) {
        for (const stage of stages) record({ stage, source, outcome: 'failed',
          failure: error.failureType || (error.providerStatus ? 'provider_http' : 'processing'),
          ...(error.providerStatus ? { providerStatus: error.providerStatus } : {}) });
        throw error;
      }
    }
    const reply = (body, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Interview-Request-Id': requestId });
      res.end(JSON.stringify(body));
    };
    try {
      const site = req.headers['sec-fetch-site'];
      if (site && site !== 'same-origin' && site !== 'none') {
        throw new RequestError(403, '면접부스에서 다시 시도해 주세요.');
      }
      const path = new URL(req.url, 'http://localhost').pathname.replace(/\/$/, '');
      const [, id, action] = path.split('/');
      let token = req.headers.cookie?.match(/(?:^|;\s*)expo-interview=([a-f0-9]{64})(?:;|$)/)?.[1];
      if (!path && req.method === 'GET') {
        if (!token) {
          token = randomBytes(32).toString('hex');
          const secure = req.socket.encrypted || req.headers.origin?.startsWith('https:');
          res.setHeader('Set-Cookie', 'expo-interview=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000' + (secure ? '; Secure' : ''));
        }
        const owner = hash(token);
        const history = list.all(owner).map(row => {
          const { completedAt, profile } = JSON.parse(row.state);
          return { id: row.id, created: row.created, completedAt, role: profile.role };
        });
        const previous = last.get(owner);
        const profile = previous ? JSON.parse(previous.state).profile : null;
        return reply({ active: unpack(active.get(owner)), latest: history[0] ?? null, history, profile, mode: ai.mode });
      }
      if (!token) throw new RequestError(401, '면접부스를 새로 열어 주세요.');
      const owner = hash(token);
      if (['POST', 'DELETE'].includes(req.method) && req.headers['x-expo-interview'] !== '1') throw new RequestError(403, '면접부스에서 다시 시도해 주세요.');
      if (!path && req.method === 'POST') {
        const input = await readJson(req);
        const restartId = input?.restartId;
        if (restartId !== undefined && (typeof restartId !== 'string' || !sessionId.test(restartId))) {
          throw new RequestError(400, '초기화할 면접을 확인해 주세요.');
        }
        const profile = Object.fromEntries(Object.entries({ role: 100, level: 100, experience: 1200, competency: 160 })
          .map(([field, max]) => [field, typeof input?.[field] === 'string' ? input[field].trim().slice(0, max) : '']));
        return reply(await once(owner + ':start', async () => {
          const existing = active.get(owner);
          if (!restartId && existing) return unpack(existing);
          const checkCurrent = () => {
            if (restartId && (active.get(owner) ?? last.get(owner))?.id !== restartId) {
              throw new RequestError(409, '다른 화면에서 면접이 변경되었습니다. 새로고침해 현재 면접을 확인해 주세요.');
            }
          };
          checkCurrent();
          const reference = await readFile(referenceFile, 'utf8');
          const { question, topics } = await generate(['first_question'], () => ai.first(profile, reference));
          const state = JSON.stringify({ profile, topics, mode: ai.mode, ...(key ? {} : { practiceReason: 'missing_key' }), turns: [{ question }] });
          db.exec('BEGIN IMMEDIATE');
          try {
            checkCurrent();
            if (restartId) discard.run(owner, restartId);
            insert.run(randomUUID(), owner, new Date().toISOString(), state);
            db.exec('COMMIT');
          } catch (error) {
            db.exec('ROLLBACK');
            throw error;
          }
          return unpack(active.get(owner));
        }));
      }
      const row = sessionId.test(id ?? '') && find.get(owner, id);
      if (!row) throw new RequestError(404, '면접 기록을 찾을 수 없습니다.');
      if (req.method === 'DELETE' && path === '/' + id) {
        if (!deleteResult.run(owner, id).changes) throw new RequestError(409, '완료된 결과만 삭제할 수 있습니다.');
        return reply({ deleted: id });
      }
      const state = unpack(row);
      if (req.method === 'GET' && path === '/' + id) return reply(state);
      if (req.method === 'POST' && path === '/' + id + '/transcribe') {
        if (row.progress >= 5) throw new RequestError(409, '이미 완료된 면접입니다.');
        if (!sttKey) {
          record({ stage: 'transcription', outcome: 'skipped', reason: 'missing_key' });
          throw new RequestError(503, '서버에 AI 설정이 없어 음성 변환을 사용할 수 없습니다. 텍스트로 답해 주세요.');
        }
        const type = req.headers['content-type']?.split(';')[0];
        if (!Object.hasOwn(audioFormats, type)) throw new RequestError(415, '지원하지 않는 녹음 형식입니다. 텍스트로 답해 주세요.');
        const bytes = await readBody(req, 10 * 1024 * 1024);
        if (!bytes.length) throw new RequestError(400, '녹음이 비어 있습니다.');
        const transcript = await generate(['transcription'], () => ai.transcribe(bytes, type));
        if (!transcript) throw new RequestError(422, '변환된 텍스트가 없습니다. 다시 녹음하거나 직접 입력해 주세요.');
        return reply({ transcript });
      }
      async function finishReport() {
        return once(id + ':5', async () => {
          const latest = find.get(owner, id);
          if (!latest) throw new RequestError(404, '면접 기록을 찾을 수 없습니다.');
          const current = unpack(latest);
          if (current.result) return current;
          if (latest.progress !== 4 || !current.turns[4]?.answer) {
            throw new RequestError(409, '마지막 답변을 먼저 제출해 주세요.');
          }
          if (current.mode === 'ai' && !key) throw new RequestError(503, 'AI 설정을 복구한 뒤 다시 생성해 주세요.');
          const reference = await readFile(referenceFile, 'utf8');
          const { feedback, result } = await generate(['feedback', 'report'], () => ai.next(current, reference));
          current.turns[4].feedback = feedback;
          current.turns[4].source = current.mode = ai.mode;
          current.result = result;
          current.completedAt = new Date().toISOString();
          const { id: ignoredId, created, ...stored } = current;
          if (!update.run(5, JSON.stringify(stored), owner, id, 4).changes) {
            throw new RequestError(409, '면접 상태가 변경되었습니다. 다시 열어 주세요.');
          }
          record({ stage: 'report', outcome: 'saved', source: ai.mode });
          return current;
        });
      }
      if (req.method === 'POST' && path === '/' + id + '/report') return reply(await finishReport());
      if (req.method === 'POST' && path === '/' + id + '/answer') {
        const { number, answer: raw } = (await readJson(req)) ?? {};
        if (!Number.isInteger(number) || number < 1 || number > 5) throw new RequestError(400, '문항 번호가 올바르지 않습니다.');
        const answer = typeof raw === 'string' ? raw.trim() : '';
        if (!answer || answer.length > 4000) throw new RequestError(400, '답변을 1~4000자로 입력해 주세요.');
        if (number === 5) {
          if (row.progress < 4) throw new RequestError(409, '현재 문항부터 답변해 주세요.');
          if (row.progress === 4 && !state.turns[4].answer) {
            state.turns[4].answer = answer;
            const { id: ignoredId, created, ...stored } = state;
            update.run(4, JSON.stringify(stored), owner, id, 4);
            record({ stage: 'last_answer', outcome: 'saved' });
          }
          return reply(await finishReport());
        }
        await once(id + ':' + number, async () => {
          const latest = find.get(owner, id);
          if (!latest) throw new RequestError(409, '이 면접은 초기화되었습니다. 새로고침해 현재 면접을 확인해 주세요.');
          if (latest.progress >= number) return;
          if (latest.progress + 1 !== number) throw new RequestError(409, '현재 문항부터 답변해 주세요.');
          const current = unpack(latest);
          const turns = current.turns;
          turns.at(-1).answer = answer;
          const reference = await readFile(referenceFile, 'utf8');
          const stages = ['feedback', 'next_question'];
          if (current.mode === 'ai' && ai.mode === 'practice') {
            for (const stage of stages) record({ stage, outcome: 'skipped', reason: 'missing_key' });
            throw new RequestError(503, '서버의 AI 설정을 복구한 뒤 다시 제출해 주세요.');
          }
          const { feedback, question } = await generate(stages, () => ai.next(current, reference));
          current.mode = ai.mode;
          if (key) delete current.practiceReason;
          else current.practiceReason = 'missing_key';
          turns.at(-1).feedback = feedback;
          turns.at(-1).source = ai.mode;
          turns.push({ question });
          const { id: ignoredId, created, ...stored } = current;
          update.run(number, JSON.stringify(stored), owner, id, number - 1);
        });
        const saved = unpack(find.get(owner, id));
        if (!saved) throw new RequestError(409, '이 면접은 초기화되었습니다. 새로고침해 현재 면접을 확인해 주세요.');
        record({ stage: 'answer', outcome: 'served', source: saved.turns[number - 1]?.source || saved.mode, number });
        if (saved.turns[number - 1]?.answer !== answer) {
          return reply({ ...saved, notice: '이 문항은 먼저 제출된 답변으로 저장되어 있습니다.' });
        }
        return reply(saved);
      }
      throw new RequestError(404, '요청한 기능을 찾을 수 없습니다.');
    } catch (error) {
      const providerMessage = error.providerCode === 'insufficient_quota'
        ? 'OpenAI API 사용 한도에 도달했습니다. 결제 설정과 사용 한도를 확인해 주세요.'
        : error.providerStatus === 401 || error.providerStatus === 403
          ? 'OpenAI API 인증에 실패했습니다. 서버의 API 키와 프로젝트 권한을 확인해 주세요.'
          : error.providerStatus === 429 ? 'OpenAI API 요청이 일시적으로 제한되었습니다. 잠시 후 다시 시도해 주세요.' : '';
      const message = error.status ? error.message : providerMessage || (req.url?.includes('/transcribe')
        ? '음성 변환에 실패했습니다. 다시 녹음하거나 텍스트로 답해 주세요.'
        : '면접 데이터를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      if (!res.headersSent) reply({ message }, error.status ?? 502);
    }
  }

  return { handle, close: () => db.close() };
}
