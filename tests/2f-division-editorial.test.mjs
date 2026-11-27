import assert from 'node:assert/strict';
import test from 'node:test';
import { divisions, divisionSlides, divisionVisitorSlides } from '../ai-expo/src/floors/2f/divisions.js';

const prohibited = {
  'aerospace-ls': /항공엔진|누리호|SAR|위성통신|함정전투체계/,
  'aerospace-pgm': /누리호|SAR|위성통신|임무컴퓨터|함정전투체계/,
  'aerospace-mro': /K9|K10|누리호|SAR|위성통신|함정전투체계|IPS/,
  'aerospace-air-space': /K9|K10|CMS|ECS|수리부속|임무컴퓨터/,
  'systems-de': /K9|K10|누리호|가스터빈|함정전투체계|천무/,
  'systems-space': /K9|K10|누리호|가스터빈|CMS|ECS|임무컴퓨터/,
  'systems-air': /K9|K10|누리호|가스터빈|CMS|ECS|수리부속|SAR/,
  'systems-naval': /K9|K10|누리호|가스터빈|SAR|천무|임무컴퓨터/,
  'systems-mro': /K9|K10|누리호|가스터빈|항공엔진|SAR|천무|임무컴퓨터/,
};
const visible = slides => slides.map(slide => [slide.title, slide.summary,
  ...slide.points.flatMap(point => [point.title, point.text])].join('\n')).join('\n');

test('all nine division decks stay within their subject across all ticket types', () => {
  const types = ['customer', 'visitor', 'jobseeker', 'new-hire'];
  const allCopy = [];
  for (const division of divisions) {
    const common = divisionSlides(division);
    assert.equal(common.find(slide => slide.chapter === '사업 흐름').points.length, 3);
    assert.equal(common.find(slide => slide.chapter === '기초 용어').points.length, 3);
    const versions = types.map(type => divisionVisitorSlides(division, type));
    for (const slides of [common, ...versions]) {
      const copy = visible(slides);
      assert.doesNotMatch(copy, prohibited[division.id], division.id);
      assert.doesNotMatch(copy, /공개 직무 설명이며|현재 채용 진행|채용 상태를|내부 업무 매뉴얼|실제 제품의 성능/);
      assert.ok(slides.every(slide => ['cardnews', 'faq'].includes(slide.layout)));
    }
    assert.equal(new Set(versions.map(slides => visible(slides))).size, 4);
    assert.equal(new Set(versions.map(slides => JSON.stringify(slides[1].points))).size, 4);
    assert.equal(new Set(versions.map(slides => JSON.stringify(slides[2].points))).size, 4);
    allCopy.push(visible(versions[0]));
  }
  assert.equal(new Set(allCopy).size, 9);
});

test('LS terms explain its actual product categories instead of generic filler', () => {
  const terms = divisionSlides(divisions.find(division => division.id === 'aerospace-ls'))
    .find(slide => slide.chapter === '기초 용어').points;
  assert.deepEqual(terms.map(point => point.title), ['자주포', '탄약운반장갑차', '보병전투장갑차']);
});
