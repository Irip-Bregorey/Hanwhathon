import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { readBoothFloors } from '../ai-expo/src/booth-catalog.js';
import { boothMaterials, createSpecialistHistory, specialistQuestions } from '../ai-expo/src/content/booth-specialist.js';
import { createBoothSpecialistHandler } from '../ai-expo/server/booth-specialist.js';

const readFloors = readBoothFloors;
const request = (handler, value) => new Promise((resolve, reject) => {
  const req = Readable.from([Buffer.from(JSON.stringify(value))]);
  req.method = 'POST';
  req.headers = { 'content-type': 'application/json' };
  const res = {
    writeHead(status) { this.status = status; },
    end(body) { resolve({ status: this.status, body: JSON.parse(body) }); },
  };
  handler(req, res).catch(reject);
});
const base = { floorId: '5f', boothId: 'hanwha-vision', type: 'visitor', level: 'simple', mode: 'scenario', question: '가족의 이용 편의성을 보고 싶어요' };

test('specialist catalog uses actual current booth materials for each audience', async () => {
  const floors = await readFloors();
  const vision = floors.find(floor => floor.id === '5f').booths.find(booth => booth.id === 'hanwha-vision');
  const insurance = floors.find(floor => floor.id === '4f').booths.find(booth => booth.id === 'hanwha-general-insurance');
  assert.notEqual(boothMaterials(vision, 'visitor')[0].title, boothMaterials(insurance, 'visitor')[0].title);
  assert.notDeepEqual(specialistQuestions(boothMaterials(vision, 'visitor'), []), specialistQuestions(boothMaterials(insurance, 'visitor'), []));
  assert.ok(floors.find(floor => floor.id === '2f').booths.length > 0);
  assert.deepEqual(boothMaterials({ name: '자료 준비 중' }, 'visitor'), []);
});

test('server rejects unknown and empty booths without calling AI', async () => {
  const handler = createBoothSpecialistHandler({ enabled: true, key: 'mock', readFloors: async () => [
    { id: '5f', booths: [{ id: 'empty', name: '자료 준비 중' }] },
  ], fetchAI: () => assert.fail('AI should not be called') });
  assert.equal((await request(handler, base)).status, 404);
  assert.equal((await request(handler, { ...base, boothId: 'empty' })).status, 422);
});

test('real AI adapter supplies one booth, filters history by mode, and validates citations', async () => {
  let payload;
  const handler = createBoothSpecialistHandler({ enabled: true, key: 'mock', model: 'mock', readFloors,
    fetchAI: async (_url, options) => {
      payload = JSON.parse(options.body);
      return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text',
        text: JSON.stringify({ answer: '편의성을 중심으로 설명해 볼게요.', citations: [999, 1, 1], followups: ['다른 사례는요?'] }),
      }] }] });
    } });
  const { status, body } = await request(handler, { ...base, history: [
    { floorId: '5f', boothId: 'hanwha-vision', mode: 'scenario', question: '가족 사례', answer: '첫 설명' },
    { floorId: '5f', boothId: 'hanwha-vision', mode: 'work', question: '과제를 주세요', answer: '과제' },
    { floorId: '4f', boothId: 'hanwha-general-insurance', mode: 'scenario', question: '다른 부스', answer: '비포함' },
  ] });
  assert.equal(status, 200);
  assert.equal(payload.store, false);
  const input = JSON.parse(payload.input);
  assert.equal(input.responseFormat, 'JSON object');
  assert.equal(input.booth, '한화비전');
  assert.equal(input.question, base.question);
  assert.deepEqual(input.history.map(turn => turn.question), ['가족 사례']);
  assert.deepEqual(body.citations.map(item => item.id), [1]);
  assert.ok(!JSON.stringify(input.materials).includes('한화손해보험'));
});

test('specialist session separates booth records and keeps selected difficulty across booths', () => {
  const history = createSpecialistHistory();
  const vision = history.open('5f:hanwha-vision', 'visitor');
  vision.turns.push({ question: '가족에게 설명해 주세요' });
  history.rememberLevel('detailed');
  const insurance = history.open('4f:hanwha-general-insurance', 'jobseeker');
  assert.deepEqual(insurance.turns, []);
  assert.equal(insurance.level, 'detailed');
  assert.equal(history.open('5f:hanwha-vision', 'visitor'), vision);
  assert.ok(!specialistQuestions([], vision.turns).some(q => q.includes('일상적인 사례')));
});
