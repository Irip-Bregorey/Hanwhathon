import test from 'node:test';
import assert from 'node:assert/strict';
import { followUpQuestions, initialQuestions, questionTopic, rememberQuestion, resolveFollowUp } from '../ai-expo/src/content/chat-follow-ups.js';
import { answerQuestion } from '../ai-expo/src/content/robot-guide.js';

test('initial chips use the real ticket label and contextual chips replace the previous topic', () => {
  assert.deepEqual(initialQuestions, ['엘리베이터는 어디에 있나요?', '각 층에는 무엇이 있나요?', '단순방문객 입장권은 어떻게 사용하나요?']);
  const floors = [{ id: '5f', name: '5층', label: '5F', booths: [] }];
  const seen = new Set();
  const location = questionTopic('엘레베이터 어딨어?', answerQuestion('엘레베이터 어딨어?', { floors }));
  rememberQuestion(seen, '엘레베이터 어딨어?', location);
  const first = followUpQuestions(location, { answered: seen, floors });
  assert.ok(first.includes('엘리베이터로 5층에 갈 수 있나요?'));
  assert.ok(!first.some(q => /어디/.test(q)));
  const ticket = questionTopic(initialQuestions[2]);
  rememberQuestion(seen, initialQuestions[2], ticket);
  const next = followUpQuestions(ticket, { answered: seen, floors });
  assert.ok(next.every(q => q.includes('입장권')));
  assert.ok(!next.some(q => /사용/.test(q)));
});

test('vague questions use the last confirmed topic or ask for clarification', () => {
  assert.equal(resolveFollowUp('어떻게 하죠?').choices.length, 3);
  assert.equal(resolveFollowUp('어떻게 하죠?', { key: 'elevator-location' }).question, '엘리베이터는 어떻게 타나요?');
  assert.equal(resolveFollowUp('어떻게 하죠?', { key: 'ticket-change' }).question, '입장권은 어떻게 사용하나요?');
  const result = answerQuestion('단순방문객 입장권은 어떻게 사용하나요?', { floors: [], type: 'visitor' });
  assert.match(result.answer, /자동으로 표시/);
});

test('all-floor question describes the registered floors', () => {
  const floors = [{id:'1f',label:'1F',name:'웰컴 로비',booths:[]},{id:'roof',label:'ROOF',name:'전망대',booths:[]}];
  const { answer } = answerQuestion(initialQuestions[1], { floors });
  assert.match(answer, /1F · 웰컴 로비/);
  assert.match(answer, /ROOF · 전망대/);
});
