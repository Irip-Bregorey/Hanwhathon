import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import data from '../ai-expo/public/floors/2f/companies.json' with { type: 'json' };
import floor from '../ai-expo/src/floors/2f/index.js';
import { divisions, divisionSlides, placeDivisionBooths } from '../ai-expo/src/floors/2f/divisions.js';
import { rocketState, rocketStep, observationState, observationStep, mapTiles } from '../ai-expo/public/floors/2f/event-model.mjs';
import { resultExplanation } from '../ai-expo/public/floors/2f/results.mjs';

test('2F custom plan registers all nine divisions with their own final event links', () => {
  assert.deepEqual(floor.booths, [], 'common whitebox slots are not used');
  const booths = placeDivisionBooths();
  assert.equal(booths.length, 9);
  assert.equal(booths.filter(item => item.companyId === 'hanwha-aerospace').length, 4);
  assert.equal(booths.filter(item => item.companyId === 'hanwha-systems').length, 5);
  assert.equal(new Set(booths.map(item => item.id)).size, 9);
  assert.equal(new Set(booths.map(item => item.x + ',' + item.z)).size, 9);
  for (const division of divisions) {
    const slides = divisionSlides(division);
    assert.equal(slides.length, 6);
    assert.equal(slides.at(-1).title, division.event.title);
    const destination = new URL(slides.at(-1).source.url, 'http://local');
    assert.equal(destination.searchParams.get('company'), division.companyId);
    assert.equal(destination.searchParams.get('division'), division.id);
    assert.ok(slides[0].title.includes(division.name));
    assert.ok(slides.every(slide => slide.title && slide.summary && Array.isArray(slide.points)));
  }
});

test('each company has independent profiles, traceable claims and eight or more read official sources', () => {
  for (const company of data.companies) {
    assert.ok(company.sources.length >= 8);
    assert.ok(company.facts.length >= 9);
    assert.equal(new Set(company.sources.map(source => source.url)).size, company.sources.length);
    const sourceIds = new Set(company.sources.map(source => source.id));
    const factIds = new Set(company.facts.map(([id]) => id));
    const checkClaims = claims => claims.forEach(id => assert.ok(factIds.has(id), company.id + ': ' + id));
    for (const source of company.sources) {
      assert.equal(source.checked, '2026-11-26');
      assert.ok(['www.hanwhaaerospace.com', 'www.hanwhasystems.com', 'www.hanwha.com'].includes(new URL(source.url).hostname));
      assert.ok(source.location && source.scope);
    }
    for (const [, , ids] of company.facts) ids.forEach(id => assert.ok(sourceIds.has(id)));
    assert.deepEqual(Object.keys(company.profiles), Object.keys(data.typeLabels));
    assert.equal(new Set(Object.values(company.profiles).map(profile => profile.title)).size, 4);
    assert.equal(new Set(Object.values(company.profiles).map(profile => JSON.stringify(profile.faqs))).size, 4);
    for (const profile of Object.values(company.profiles)) {
      assert.equal(profile.cards.length, 3);
      assert.equal(profile.faqs.length, 3);
      assert.ok(sourceIds.has(profile.cta.source));
      profile.cards.forEach(card => { assert.ok(card.text.length >= 65); checkClaims(card.claims); });
      profile.faqs.forEach(faq => { assert.equal(faq.aliases.length, 2); checkClaims(faq.claims); });
    }
    checkClaims(company.common.exhibit.claims);
    company.common.businesses.concat(company.common.terms).forEach(entry => checkClaims(entry.claims));
    const doc = readFileSync(new URL('../docs/booths/2f/' + company.id + '.md', import.meta.url), 'utf8');
    for (const profile of Object.values(company.profiles)) {
      assert.ok(doc.includes(profile.summary));
      profile.cards.forEach(card => assert.ok(doc.includes(card.text)));
      profile.faqs.forEach(faq => assert.ok(doc.includes(faq.answer)));
    }
    assert.deepEqual(Object.keys(company.common.translator), ['beginner', 'jobseeker', 'expert']);
    Object.values(company.common.translator).forEach(entries => assert.deepEqual(entries.map(([key]) => key), ['WHAT', 'WHY', 'VALUE', 'CAREER']));
  }
});

test('rocket rejects missing checks, premature recovery and duplicate actions', () => {
  let state = rocketState();
  assert.equal(rocketStep(state, 'recover'), state);
  state = rocketStep(state, 'start');
  assert.equal(rocketStep(state, 'launch').phase, 'prepare');
  for (const id of ['scene', 'path', 'return']) state = rocketStep(state, 'check:' + id);
  assert.equal(state.checks.length, 3);
  state = rocketStep(state, 'launch');
  assert.equal(state.phase, 'flight');
  assert.equal(rocketStep(state, 'recover'), state);
  assert.equal(rocketStep(state, 'launch'), state);
  state = rocketStep(state, 'land');
  assert.equal(state.phase, 'recover');
  state = rocketStep(state, 'recover');
  assert.equal(state.phase, 'complete');
  assert.equal(rocketStep(state, 'recover'), state);
  assert.deepEqual(rocketStep(state, 'restart'), rocketState());
});

test('rocket checks can be toggled and cannot be invented', () => {
  let state = rocketStep(rocketState(), 'start');
  assert.equal(rocketStep(state, 'check:unknown'), state);
  state = rocketStep(state, 'check:scene');
  state = rocketStep(state, 'check:scene');
  assert.deepEqual(state.checks, []);
  assert.equal(rocketStep(state, 'launch').phase, 'prepare');
});

test('map provides cloud/wrong-target feedback, both goal orders and clean retries', () => {
  assert.equal(mapTiles.length, 9);
  assert.equal(new Set(mapTiles.map(tile => tile.id)).size, 9);
  for (const order of [['harbor', 'river'], ['river', 'harbor']]) {
    let state = observationStep(observationState(), 'start');
    state = observationStep(state, 'cloud-center');
    assert.match(state.message, /SAR/);
    assert.deepEqual(state.found, []);
    state = observationStep(state, 'forest');
    assert.match(state.message, /목표가 아닙니다/);
    state = observationStep(state, order[0]);
    assert.equal(state.phase, 'playing');
    assert.equal(observationStep(state, order[0]), state);
    state = observationStep(state, order[1]);
    assert.equal(state.phase, 'complete');
    assert.equal(observationStep(state, 'cloud-center'), state);
    assert.deepEqual(observationStep(state, 'restart'), observationState());
  }
});

test('event result explanations differ by company and review viewpoint without global storage', () => {
  for (const company of data.companies) {
    assert.equal(new Set(Object.keys(data.typeLabels).map(type => resultExplanation(company.id, type))).size, 4);
    assert.ok(resultExplanation(company.id, 'invalid'));
  }
  for (const file of ['event.js', 'review.js', 'event-model.mjs', 'results.mjs']) {
    const source = readFileSync(new URL('../ai-expo/public/floors/2f/' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /localStorage|sessionStorage|sendBeacon|XMLHttpRequest|method:\s*['"]POST/);
  }
});
