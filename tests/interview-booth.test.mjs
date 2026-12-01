import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createInterviewHandler } from '../ai-expo/server/interview.js';

test('interview stores exactly five confirmed answers across retries and isolates browser records', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'expo-interview-'));
  const database = join(folder, 'interview.sqlite');
  const calls = [];
  let failAnswer = true;
  let failAudio = true;
  let failReport = true;
  const upstream = async (url, request) => {
    if (url.endsWith('/audio/transcriptions')) {
      assert.equal(url, 'https://speech.example.test/v1/audio/transcriptions');
      assert.equal(request.headers.Authorization, 'Bearer test-speech');
      assert.equal(request.body.get('model'), 'gpt-transcribe');
      assert.equal(request.body.get('languages[]'), 'ko');
      assert.equal(request.body.get('file').name, 'answer.webm');
      assert.equal(await request.body.get('file').text(), 'fixture audio');
      if (failAudio) { failAudio = false; return new Response(null, { status: 502 }); }
      return Response.json({ text: '데이터 오류를 찾았습니다.' });
    }
    assert.ok(url.endsWith('/responses'));
    const payload = JSON.parse(request.body);
    assert.equal(payload.store, false);
    assert.match(payload.input, /^JSON/);
    const input = JSON.parse(payload.input.slice(payload.input.indexOf('\n') + 1));
    assert.match(input.reference, /직무별 핵심 역량/);
    calls.push(input);
    const turns = input.turns;
    let output;
    if (!turns) {
      if (input.profile.role === '실패 테스트') return new Response(null, { status: 502 });
      output = { question: input.profile.role + ' 직무에서 중요한 판단을 소개해 주세요.', topics: ['판단'] };
    } else {
      if (failAnswer) { failAnswer = false; return new Response(null, { status: 502 }); }
      if (turns.length === 5 && failReport) { failReport = false; return new Response(null, { status: 503 }); }
      const answer = turns.at(-1).answer;
      const item = { number: turns.length, quote: answer, comment: '실제 답변 근거' };
      output = turns.length < 5
        ? { question: answer + ' 그 결과를 어떻게 확인했나요?', feedback: '답변 피드백' }
        : { summary: '전체 피드백', feedback: '마지막 피드백', strengths: [item], improvements: [{ ...item, example: '[확인한 결과]를 제시하세요.' }] };
    }
    return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(output) }] }] });
  };
  const options = { database, key: 'test-fixture', model: 'test-fixture', sttKey: 'test-speech', sttBaseUrl: 'https://speech.example.test/v1/', fetchAI: upstream };
  let service = createInterviewHandler(options);
  const server = createServer((req, res) => service.handle(req, res));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    service.close();
    await rm(folder, { recursive: true, force: true });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const guest = async () => (await fetch(base)).headers.get('set-cookie').split(';')[0];
  async function request(cookie, path = '', value, audio = false) {
    const headers = { Cookie: cookie };
    if (value === undefined) return fetch(base + path, { headers });
    headers['x-expo-interview'] = '1';
    headers['content-type'] = audio ? 'audio/webm' : 'application/json';
    return fetch(base + path, { method: 'POST', headers, body: audio ? value : JSON.stringify(value) });
  }

  const [owner, other] = await Promise.all([guest(), guest()]);
  const start = async (cookie, role) => (await request(cookie, '', { role })).json();
  const [first, alternative] = await Promise.all([start(owner, 'SW·데이터'), start(other, '품질·안전')]);
  const path = '/' + first.id;
  assert.notEqual(first.turns[0].question, alternative.turns[0].question);
  assert.equal((await request(other, path)).status, 404);
  assert.equal((await request(owner, path + '/answer', { number: 1, answer: '  ' })).status, 400);
  assert.equal((await request(owner, path + '/answer', { number: 2, answer: '순서 건너뛰기' })).status, 409);
  assert.equal((await request(owner, path + '/transcribe', 'fixture audio', true)).status, 502);
  const transcript = await (await request(owner, path + '/transcribe', 'fixture audio', true)).json();
  assert.equal(transcript.transcript, '데이터 오류를 찾았습니다.');
  const edited = { number: 1, answer: '검증표로 데이터 오류를 찾았습니다.' };
  assert.equal((await request(owner, path + '/answer', edited)).status, 502);
  assert.equal((await (await request(owner, path)).json()).turns.length, 1);
  const [saved, duplicate] = await Promise.all([
    request(owner, path + '/answer', edited), request(owner, path + '/answer', edited),
  ]);
  const next = await saved.json();
  assert.deepEqual(await duplicate.json(), next);
  assert.equal(calls.filter(call => call.turns?.length === 1).length, 2);
  assert.match(next.turns[1].question, /검증표로/);
  assert.equal(next.turns[0].answer, edited.answer);
  service.close();
  service = createInterviewHandler(options);
  assert.deepEqual((await (await request(owner)).json()).active, next);

  for (let number = 2; number <= 4; number++) {
    assert.equal((await request(owner, path + '/answer', { number, answer: number + '번 답변입니다.' })).status, 200);
  }
  assert.equal((await request(owner, path + '/answer', { number: 5, answer: '5번 답변입니다.' })).status, 502);
  assert.equal((await (await request(owner, path)).json()).turns[4].answer, '5번 답변입니다.');
  service.close();
  service = createInterviewHandler(options);
  const [retryOne, retryTwo] = await Promise.all([request(owner, path + '/report', {}), request(owner, path + '/report', {})]);
  assert.deepEqual(await retryOne.json(), await retryTwo.json());
  const completed = await (await request(owner, path)).json();
  assert.equal(completed.turns.length, 5);
  assert.equal(completed.result.improvements[0].quote, '5번 답변입니다.');
  assert.equal((await request(owner, path + '/answer', { number: 6, answer: '추가 답변' })).status, 400);
  assert.equal(calls.filter(call => call.turns?.length === 5).length, 2);
  const history = await (await request(owner)).json();
  assert.equal(history.active, null);
  assert.equal(history.latest.id, first.id);
  assert.equal(history.profile.role, 'SW·데이터');
  assert.deepEqual(history.history.map(item => item.id), [first.id]);
  assert.deepEqual((await (await request(other)).json()).history, []);

  const previous = await (await request(other, '/' + alternative.id + '/answer', {
    number: 1, answer: '품질 검사 기준을 검토했습니다.',
  })).json();
  const oldId = alternative.id;
  assert.equal(previous.turns.length, 2);
  assert.equal((await request(owner, '', { restartId: oldId })).status, 409);
  assert.equal((await request(other, '', { restartId: oldId, role: '실패 테스트' })).status, 502);
  assert.deepEqual((await (await request(other)).json()).active, previous);
  const restarted = await (await request(other, '', { restartId: oldId, role: '연구·설계' })).json();
  assert.notEqual(restarted.id, oldId);
  assert.equal(restarted.turns.length, 1);
  assert.match(restarted.turns[0].question, /연구·설계/);
  assert.equal((await request(other, '/' + oldId)).status, 404);
  assert.equal((await request(other, '', { restartId: oldId })).status, 409);
  assert.deepEqual((await (await request(other)).json()).active, restarted);

  const afterCompletion = await (await request(owner, '', { restartId: first.id, role: '금융·투자' })).json();
  assert.equal(afterCompletion.turns.length, 1);
  assert.deepEqual((await (await request(owner, path)).json()), completed);
  const remove = (cookie, id) => fetch(base + '/' + id, {
    method: 'DELETE', headers: { Cookie: cookie, 'x-expo-interview': '1' },
  });
  assert.equal((await remove(other, first.id)).status, 404);
  assert.equal((await remove(owner, afterCompletion.id)).status, 409);
  assert.equal((await remove(owner, first.id)).status, 200);
  const remaining = await (await request(owner)).json();
  assert.equal(remaining.active.id, afterCompletion.id);
  assert.deepEqual(remaining.history, []);
});
