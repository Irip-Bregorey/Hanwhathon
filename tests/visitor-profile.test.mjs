import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProfile, profileSignature, personalizeSlides, getVisitorProfile, setVisitorProfile } from '../ai-expo/src/visitor-profile.js';
import { resolveVisitorSlides } from '../ai-expo/src/visitor-ticket.js';
import { placeDivisionBooths } from '../ai-expo/src/floors/2f/divisions.js';
import { booths as industryBooths } from '../ai-expo/src/floors/3f/booths.js';
import finance from '../ai-expo/src/floors/4f/index.js';
import tech from '../ai-expo/src/floors/5f/index.js';

test('profile allows multiple validated selections, order-independent signatures and session persistence', () => {
  const value = normalizeProfile({ majors: ['mechanical', 'software', 'mechanical', 'invented'], roles: ['research', 'quality'], readingLevel: 'detail' });
  assert.deepEqual(value.majors, ['mechanical', 'software']); assert.deepEqual(value.roles, ['research', 'quality']);
  assert.equal(profileSignature(value), profileSignature({ ...value, majors: ['software', 'mechanical'] }));
  const data = new Map(); globalThis.sessionStorage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  setVisitorProfile(value); assert.deepEqual(getVisitorProfile(), value);
  setVisitorProfile({});
});
test('all 28 company booths use only their own live points and retain all original cards and official sources', () => {
  for (const booth of [...placeDivisionBooths(), ...industryBooths, ...finance.booths, ...tech.booths]) {
    for (const type of ['visitor', 'jobseeker']) {
      const original = [...booth.slidesByVisitorType[type], ...booth.slides];
      const profile = { majors: ['software'], roles: ['quality'], sectors: ['finance'], readingLevel: 'detail' };
      const tailored = personalizeSlides(booth, original, type, profile);
      assert.equal(tailored.length, original.length + 1, booth.name);
      const ownPoints = new Set(original.flatMap(slide => slide.points));
      for (const point of tailored[0].points) assert.ok(ownPoints.has(point), booth.name);
      assert.equal(tailored[0].chapter, '나의 관심 가이드');
      assert.ok(tailored[0].points.length > 0);
      for (let i = 0; i < original.length; i++) { assert.equal(tailored[i + 1].title, original[i].title); assert.deepEqual(tailored[i + 1].source, original[i].source); }
      assert.deepEqual(personalizeSlides(booth, original, type, {}), original);
    }
  }
});
test('major, role and reading depth change actual facts shown in the first guide; original card edits flow through', () => {
  let differences = 0;
  for (const booth of placeDivisionBooths()) {
    const slides = resolveVisitorSlides(booth, 'jobseeker');
    const engineering = personalizeSlides(booth, slides, 'jobseeker', { majors: ['mechanical-engineering'], roles: ['production'], readingLevel: 'detail' });
    const software = personalizeSlides(booth, slides, 'jobseeker', { majors: ['computer-science'], roles: ['software'], readingLevel: 'career' });
    if (JSON.stringify(engineering[0].points) !== JSON.stringify(software[0].points)) differences++;
    const intro = personalizeSlides(booth, slides, 'visitor', { readingLevel: 'intro' });
    assert.notEqual(intro[0].title, software[0].title);
  }
  assert.ok(differences >= 5, `${differences} genuinely different guides`);
  const booth = { id: 'hanwha-vision', name: '한화비전' };
  const slide = { chapter: '사업 소개', title: '분석', summary: '사업', points: [{ title: '변경 내용', text: '새롭게 수정한 영상 데이터 분석 정보', source: { label: '공식', url: 'https://www.hanwhavision.com/' } }] };
  assert.equal(personalizeSlides(booth, [slide], 'visitor', { majors: ['software'] })[0].points[0], slide.points[0]);
  assert.deepEqual(personalizeSlides({ id: 'reception' }, [slide], 'visitor', { majors: ['software'] }), [slide]);
});
