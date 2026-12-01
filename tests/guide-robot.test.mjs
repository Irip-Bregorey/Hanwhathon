import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerQuestion, suggestions } from '../ai-expo/src/content/robot-guide.js';
import { hanwhaInsuranceVisitorSlides } from '../ai-expo/src/floors/4f/hanwha-insurance-visitor-slides.js';
import { createRobotSession } from '../ai-expo/src/robot-session.js';
import { createGuideRobot } from '../ai-expo/src/guide-robot.js';
import { guideReply } from '../ai-expo/src/guide-provider.js';
import { createRobotGuideHandler } from '../ai-expo/server/robot-guide.js';

const floors = [
  { id: '3f', label: '3F', name: '에너지·해양·소재 존', booths: [{ id: 'hanwha-ocean', name: '한화오션' }] },
  { id: '4f', label: '4F', name: '금융 존', booths: [
    { id: 'hanwha-general-insurance', name: '한화손해보험', slidesByVisitorType: hanwhaInsuranceVisitorSlides },
  ] },
  { id: '5f', label: '5F', name: '테크·라이프 존', booths: [{ id: 'hanwha-vision', name: '한화비전' }] },
];
const ask = (question, options) => answerQuestion(question, { floors, ...options });

test('guide handles variants, locations, conversation targets and unsupported questions', () => {
  for (const q of ['엘리베이터 어떻게 타요', '엘베 어케 타']) assert.equal(ask(q).topic, 'elevator');
  assert.equal(ask('엘레베이터 어딨어?').topic, 'elevator-location');
  assert.equal(ask('승강기 눌렀는데 안 움직여').topic, 'elevator-problem');
  assert.match(ask('오층에 뭐 있음').answer, /5F.*한화비전/);
  const company = ask('한화오션 어디 있어?');
  assert.match(company.answer, /3F/);
  assert.match(ask('  거기 어케 가? ', { previous: company.target }).answer, /3F.*한화오션/);
  assert.match(ask('한화비젼 어디야').answer, /5F/);
  assert.match(ask('한화오션 연봉 알려줘').answer, /확인할 수 없어요/);
  assert.match(ask('오늘 날씨').answer, /답변하기 어려워요/);
  assert.match(ask('나에게 어느 곳이 어울릴까').answer, /답변하기 어려워요/);
  assert.match(ask('!@#$').answer, /입력해 주세요/);
});

test('guide reads each real ticket example and distinguishes an unissued ticket', () => {
  for (const [type, [first, faq]] of Object.entries(hanwhaInsuranceVisitorSlides)) {
    const answer = ask('내 입장권으로 한화손해보험에서 뭘 봐?', { type }).answer;
    assert.ok(answer.includes(first.title));
    assert.ok(answer.includes(first.points[0].title));
    assert.ok(answer.includes(faq.points[0].title));
    assert.ok(ask(suggestions(type).at(-1), { type }).answer.includes(first.title));
  }
  assert.match(ask('내 입장권은 뭐야').answer, /미발급.*1F/);
  assert.match(ask('입장권을 바꿨는데 그대로야', { type: 'jobseeker' }).answer, /자료를 닫고 다시/);
  assert.match(ask('고객이랑 일반 방문객은 뭐가 달라?').answer, /사고 후.*보험은 사고 전후/s);
});

test('robot interpolates toward valid positions and resets across teleports', () => {
  const withinFloor = (x, z) => x >= -1 && z > -2;
  const companion = createGuideRobot(withinFloor, () => true);
  companion.update({ x: 0, z: 0 }, 0, 0, true);
  const { robot } = companion;
  const origin = robot.position.clone();
  companion.update({ x: 2, z: 0 }, 0, .1);
  assert.ok(robot.position.x > origin.x && robot.position.x < origin.x + 2);
  companion.update({ x: 30, z: 0 }, Math.PI, 0);
  assert.ok(Math.abs(robot.position.x - 30) < 2);
  companion.update({ x: -10, z: -10 }, 0, 0, true);
  assert.equal(robot.visible, false);
  companion.dispose();
});

function request(handler, method, value) {
  const input = Readable.from(method === 'GET' ? [] : [Buffer.from(JSON.stringify(value))]);
  input.method = method;
  input.headers = { 'content-type': 'application/json' };
  const response = new EventEmitter();
  return new Promise((resolve, reject) => {
    response.writeHead = status => { response.status = status; };
    response.end = body => resolve({ status: response.status, ...JSON.parse(body) });
    handler(input, response).catch(reject);
  });
}

test('server uses explicit activation and a key, rejects unrelated questions, and handles simulated failures', async () => {
  let requests = 0;
  const fetchAI = async (_url, options) => {
    requests++;
    const payload = JSON.parse(options.body);
    assert.match(payload.input, /엘리베이터.*표지판/);
    assert.equal(payload.store, false);
    return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: '모의 답변' }] }] });
  };
  const question = { question: '엘베 어디야?' };
  for (const settings of [{}, { enabled: true }, { enabled: false, key: 'mock' }]) {
    const handler = createRobotGuideHandler({ ...settings, fetchAI });
    assert.equal((await request(handler, 'GET')).enabled, false);
    assert.equal((await request(handler, 'POST', question)).status, 503);
  }
  assert.equal(requests, 0);
  const handler = createRobotGuideHandler({ enabled: true, key: 'mock', fetchAI });
  assert.equal((await request(handler, 'POST', { question: '맛집 알려줘' })).status, 422);
  assert.equal((await request(handler, 'POST', question)).answer, '모의 답변');
  assert.equal(requests, 1);
  const failure = createRobotGuideHandler({ enabled: true, key: 'mock', fetchAI: async () => {
    throw new DOMException('Mock timeout', 'TimeoutError');
  } });
  assert.equal((await request(failure, 'POST', question)).status, 502);
});

test('client uses local answers when disabled, out of scope, or on API failure', async () => {
  const local = ask('엘베 어디야');
  let calls = 0;
  const fetchReply = async () => { calls++; return Response.json({ answer: '모의 답변' }); };
  assert.equal(await guideReply(local, '엘베 어디야', { enabled: false, fetchReply }), local);
  const unrelated = ask('날씨 어때');
  assert.equal(await guideReply(unrelated, '날씨 어때', { enabled: true, fetchReply }), unrelated);
  assert.equal(calls, 0);
  assert.equal((await guideReply(local, '엘베 어디야', { enabled: true, fetchReply })).answer, '모의 답변');
  assert.equal(await guideReply(local, '엘베 어디야', { enabled: true, fetchReply: async () => {
    throw new DOMException('Mock timeout', 'TimeoutError');
  } }), local);
});

test('small talk preserves a following exhibition question and gives concrete choices', () => {
  for (const question of ['안녕', '안녕하세요!', '하이']) {
    assert.match(ask(question).answer, /^안녕하세요/);
  }
  for (const question of ['안녕하세요, 5층 뭐 있어요?', '하이! 5F 뭐 있어요?', '안녕, 오층에 뭐 있어?']) {
    assert.match(ask(question).answer, /5F.*한화비전/);
  }
  assert.match(ask('감사합니다').answer, /천만에요/);
  assert.match(ask('고마워').answer, /천만에요/);
  assert.equal(ask('뭘 물어볼 수 있어?').choices.length, 4);
  assert.equal(ask('티켓').choices.length, 3);
  assert.match(ask('취준생으로 바꾸면 뭐가 달라요?').answer, /상품개발과 자동차보상/);
  assert.match(ask('오늘 저녁 뭐 먹을까?').answer, /답변하기 어려워요/);
  assert.match(ask('로봇 어디서 받아?').answer, /분양받기.*분양 확정/);
  assert.match(ask('옆에 로봇 숨기는 법').answer, /동행 로봇 숨기기/);
  assert.match(ask('다시 보이게 하려면?').answer, /동행 로봇 표시/);
});

test('adoption allows one valid character and restores its hidden setting independently of tickets', () => {
  const data = new Map([['hanwha-universe:visitor-type', 'jobseeker']]);
  const storage = () => ({ getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) });
  const session = createRobotSession(storage);
  assert.equal(session.current, undefined);
  session.setHidden(true);
  assert.equal(session.current, undefined);
  assert.equal(session.adopt('constructor'), false);
  assert.equal(session.adopt('wave'), true);
  assert.equal(session.adopt('sprout'), false);
  session.setHidden(true);
  const reloaded = createRobotSession(storage);
  assert.deepEqual(reloaded.current, { id: 'wave', hidden: true });
  assert.equal(reloaded.adopt('spark'), false);
  reloaded.setHidden(false);
  assert.deepEqual(createRobotSession(storage).current, { id: 'wave', hidden: false });
  assert.equal(data.get('hanwha-universe:visitor-type'), 'jobseeker');
});

test('corrupt and unavailable session storage do not prevent in-page adoption', () => {
  const corrupt = createRobotSession(() => ({ getItem: () => '{' }));
  assert.equal(corrupt.current, undefined);
  const blocked = createRobotSession(() => { throw Error('Storage denied'); });
  assert.equal(blocked.adopt('spark'), true);
  blocked.setHidden(true);
  assert.deepEqual(blocked.current, { id: 'spark', hidden: true });
});

test('personal AI preferences accept validated filters and discard model-generated booth IDs', async () => {
  const handler = createRobotGuideHandler({ enabled: true, key: 'mock', fetchAI: async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.deepEqual(JSON.parse(payload.input), { responseFormat: 'JSON object', question: '한 곳만 추천해줘' });
    assert.equal(payload.store, false);
    return Response.json({ output: [{ type: 'message', content: [{
      type: 'output_text', text: JSON.stringify({ interest: 'data', count: 1, unvisited: true, boothIds: ['invented'] }),
    }] }] });
  } });
  const answer = await request(handler, 'POST', { question: '한 곳만 추천해줘', mode: 'preferences' });
  assert.deepEqual(answer.preferences, { interest: 'data', count: 1, unvisited: true });
});

test('synthesis answers basic site questions and blocks clearly unrelated requests', async () => {
  const floors = [{ id: '5f', label: '5F', name: '테크·라이프', booths: [
    { id: 'hanwha-vision', name: '한화비전', content: '영상 보안', slides: [] },
    { id: 'hanwha-robotics', name: '한화로보틱스', content: '협동 로봇', slides: [] },
  ] }];
  let calls = 0;
  const handler = createRobotGuideHandler({ enabled: true, key: 'mock', readFloors: async () => floors,
    fetchAI: async (_url, options) => {
      calls++;
      const payload = JSON.parse(options.body);
      const input = JSON.parse(payload.input);
      assert.equal(payload.store, false);
      assert.equal(input.site.name, 'HANWHA UNIVERSE');
      if (/비교/.test(input.question)) assert.deepEqual(input.materials.map(item => item.booth), ['한화비전', '한화로보틱스']);
      return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: '확인된 자료를 비교한 답변입니다.' }] }] });
    },
  });
  for (const question of ['삼성전자 주가 알려줘', '저녁 메뉴를 비교해줘', '어디서 받나요?']) {
    assert.equal((await request(handler, 'POST', { mode: 'synthesis', question })).status, 422);
  }
  assert.equal(calls, 0);
  const result = await request(handler, 'POST', { mode: 'synthesis', question: '한화비전과 한화로보틱스의 차이를 비교해줘' });
  assert.equal(result.answer, '확인된 자료를 비교한 답변입니다.');
  const followUp = await request(handler, 'POST', { mode: 'synthesis', question: '두 부스를 고객 관점에서 비교해줘',
    previousQuestion: '한화비전과 한화로보틱스의 차이' });
  assert.equal(followUp.status, 200);
  assert.equal(calls, 2);
  for (const question of ['이 공간을 간단히 설명해 주세요', '어떤 질문을 하면 좋을까요?', '삼성과 협업한 전시가 있나요?', '입장권은 어떻게 쓰나요?', '어디서 받나요?']) {
    assert.equal((await request(handler, 'POST', { mode: 'synthesis', question, previousQuestion: '입장권 안내' })).status, 200);
  }
});
