import test from 'node:test';
import assert from 'node:assert/strict';
import { boothKey, createVisitJournal } from '../ai-expo/src/visit-journal.js';
import { buildVisitReport, exhibitionCatalog, recommendationOptions, recommendBooths, renderVisitReport, shareDraft } from '../ai-expo/src/content/personal-guide.js';

const floors = [{ id: '5f', label: '5F', booths: [
  { id: 'vision', name: '한화비전', slides: [{ title: '영상 분석', summary: '카메라 영상으로 매장을 분석하는 사례입니다.' }] },
  { id: 'robotics', name: '한화로보틱스', slides: [{ title: '데이터를 활용한 로봇 실습', summary: '데이터를 활용합니다.' }] },
  { id: 'hotel', name: '한화호텔앤드리조트', slides: [{ title: '휴양', summary: '휴양 서비스' }] },
] }];
const catalog = exhibitionCatalog(floors);
const key = id => boothKey('5f', { id });

test('follow-up recommendations preserve interest and filter actual viewed booths', () => {
  const journal = createVisitJournal(() => undefined);
  const first = recommendationOptions('데이터 관련 직무를 보고 싶어').next;
  const career = recommendBooths(catalog, journal.read(), first, 'jobseeker');
  const visitor = recommendBooths(catalog, journal.read(), first, 'visitor');
  assert.equal(career.cards[0].id, visitor.cards[0].id);
  assert.match(career.cards[0].reason, /업무/);
  assert.match(visitor.cards[0].reason, /일상/);
  journal.recordView(key('vision'), { title: '영상 분석' });
  const { next } = recommendationOptions('이미 방문한 곳은 빼고 한 곳만 추천해줘', first);
  assert.deepEqual(next, { interest: 'data', unvisited: true, count: 1 });
  assert.deepEqual(recommendBooths(catalog, journal.read(), next, 'visitor').cards.map(x => x.id), ['robotics']);
  journal.recordView(key('robotics'), { title: '데이터를 활용한 로봇 실습' });
  assert.match(recommendBooths(catalog, journal.read(), next, 'visitor').answer, /모두 방문/);
});

test('report snapshots favorites and the material actually viewed, share uses actual separate records', () => {
  const values = new Map();
  const storage = () => ({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) });
  const journal = createVisitJournal(storage);
  assert.match(renderVisitReport(buildVisitReport(catalog, journal.read())), /찜한 계열사가 없어요/);
  journal.toggleFavorite('vision');
  journal.toggleFavorite('hotel');
  journal.recordView(key('vision'), { title: '맞춤 슬라이드', summary: '영상 활용 사례를 확인했습니다.' });
  journal.recordView(key('vision'), { title: '맞춤 슬라이드' });
  journal.recordView(key('robotics'), { title: '로봇 실습' });
  const restored = createVisitJournal(storage);
  assert.equal(restored.read().stamps.get(key('vision')).length, 1);
  const report = buildVisitReport(catalog, restored.read(), { type: 'jobseeker', interest: 'data' });
  restored.toggleFavorite('robotics');
  const revision = renderVisitReport(report, '차이를 쉽게 설명해줘');
  assert.match(revision, /영상 활용 사례/);
  assert.match(revision, /자료 기록이 아직 없어요/);
  assert.doesNotMatch(revision, /로보틱스/);
  const stamped = shareDraft(catalog, restored.read(), 'stamps', 'x');
  assert.deepEqual(stamped.names, ['한화비전', '한화로보틱스']);
  assert.doesNotMatch(stamped.text, /맞춤 슬라이드|호텔/);
});
