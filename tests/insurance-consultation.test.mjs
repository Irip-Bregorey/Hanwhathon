import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import test from 'node:test';
import { createInsuranceConsultationHandler } from '../ai-expo/server/insurance-consultation.js';
import { generatedTopics, insuranceBoothId } from '../ai-expo/src/insurance-consultation.js';
import { chooseEvidence, chooseExercise, outputFormat, validateDecks } from '../ai-expo/server/career-consultation.js';

function submit(handler, value) {
  const req = Readable.from([Buffer.from(JSON.stringify(value))]);
  Object.assign(req, { method: 'POST', headers: { 'content-type': 'application/json' } });
  const res = new EventEmitter();
  res.writeHead = status => { res.status = status; };
  res.end = body => { res.body = JSON.parse(body); };
  return handler(req, res).then(() => ({ status: res.status, body: res.body }));
}

const sample = { boothId: insuranceBoothId, sample: 'underwriter' };

test('only the insurance booth and an eligible profile can trigger one generation request', async () => {
  let called = 0;
  const handler = createInsuranceConsultationHandler({
    key: 'test', model: 'test', allowSample: true,
    async fetchAI(_url, options) {
      called++;
      const body = JSON.parse(options.body);
      const input = JSON.parse(body.input);
      assert.equal(body.store, false);
      assert.deepEqual(input.profile.roles, ['언더라이터']);
      assert.ok(input.evidence.roles.some(card => card.id === 'uw-general'));
      assert.ok(!JSON.stringify(input).includes('discard this'));
      const slides = Object.fromEntries(generatedTopics.map(topic => [topic, {
        title: '맞춤 안내', summary: '선택하신 정보와 연결한 안내입니다.',
        points: [{ label: '주요 업무', text: '자료에서 확인한 내용입니다.', evidenceId: input.evidence[topic][0].id }],
      }]));
      slides.preparation = { reason: '추천 이유', action: '학습용 과제', deliverable: '검토표',
        evidenceId: input.evidence.skills[0].id };
      return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(slides) }] }] });
    },
  });
  assert.equal((await submit(handler, { ...sample, boothId: 'other' })).status, 404);
  assert.equal((await submit(handler, { ...sample, sample: undefined, profile: { roles: ['unknown'] } })).status, 422);
  assert.equal(called, 0);
  const result = await submit(handler, { ...sample, profile: { name: 'discard this' } });
  assert.equal(result.status, 200);
  assert.equal(called, 1);
  assert.deepEqual(Object.keys(result.body.decks), generatedTopics);
  assert.match(result.body.decks.roles.sources[0].url, /^https:\/\//);
  assert.equal(result.body.decks.skills.preparation.deliverable, '검토표');
  assert.equal(result.body.decks.employeeVoice, undefined);
});

test('normal tickets expose only known profile fields and invented evidence is rejected', async () => {
  const handler = createInsuranceConsultationHandler({
    key: 'test', model: 'test',
    async fetchAI(_url, options) {
      const { profile } = JSON.parse(JSON.parse(options.body).input);
      assert.deepEqual(profile.roles, ['SW·데이터']);
      assert.deepEqual(profile.majors, ['컴퓨터·데이터']);
      assert.ok(!JSON.stringify(profile).includes('discard this'));
      return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({
        company: { title: '안내', summary: '요약', points: [{ label: '항목', text: '내용', evidenceId: 'unknown' }] },
      }) }] }] });
    },
  });
  assert.equal((await submit(handler, sample)).status, 422);
  assert.deepEqual(await submit(handler, { boothId: insuranceBoothId, profile: {
    roles: ['software'], majors: ['software'], name: 'discard this',
  } }), { status: 502, body: { code: 'generation-failed' } });
});

test('a different industry can use the same evidence selectors, exercise contract and validation', () => {
  const source = { id: 'guide', publisher: '가상 에너지 회사', title: '공개 직무 안내', url: 'https://example.com/engineering' };
  const cards = generatedTopics.flatMap(topic => ['battery', 'grid'].map(business => ({
    id: topic + '-' + business, topics: [topic], roleIds: ['design'], businessIds: [business],
    scope: 'archived_role', sourceId: source.id, fact: business,
  })));
  const dataset = { cards, sources: [source], exercises: [
    { roleId: 'design', businessId: 'grid', level: 'beginner', brief: '가상 설계 검토표' },
  ] };
  const selectors = { roles: ['design'], businesses: ['grid'] };
  const selected = chooseEvidence(dataset, selectors);
  assert.equal(selected.roles[0].id, 'roles-grid');
  assert.equal(chooseExercise(dataset, selectors, 'beginner'), '가상 설계 검토표');
  assert.equal(chooseExercise(dataset, selectors, 'experienced'), undefined);
  const schema = outputFormat(selected).schema;
  assert.deepEqual(schema.properties.preparation.properties.evidenceId.enum, ['skills-grid', 'skills-battery', 'roles-grid', 'roles-battery']);
  const result = Object.fromEntries(generatedTopics.map(topic => [topic, {
    title: '설계 직무', summary: '전력망 관심 반영', points: [{ label: '설계', text: '가상 설명', evidenceId: selected[topic][0].id }],
  }]));
  result.preparation = { reason: '전력망 관심', action: '자료 비교', deliverable: '설계 검토표', evidenceId: 'roles-grid' };
  assert.match(validateDecks(result, selected, '가상 에너지 회사').roles.points[0][1], /가상 에너지 회사/);
  result.preparation.evidenceId = 'trends-grid';
  assert.throws(() => validateDecks(result, selected, '가상 에너지 회사'), /Invalid preparation/);
});
