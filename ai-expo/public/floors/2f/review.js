import { divisionProfile } from './division-profile.mjs';
const root = document.querySelector('#manuscript');
const companySelect = document.querySelector('#company');
const typeSelect = document.querySelector('#type');
const divisionSelect = document.querySelector('#division');
const el = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
let data;
let allocation;
let editorial;
function divisionOptions(selected = '') {
  divisionSelect.replaceChildren(Object.assign(el('option', '회사 공통'), { value: '' }));
  for (const division of allocation.divisions.filter(item => item.companyId === companySelect.value)) {
    divisionSelect.append(Object.assign(el('option', division.name), { value: division.id }));
  }
  divisionSelect.value = selected;
}
function link(source, label) {
  return Object.assign(el('a', label ?? source.title), { href: source.url, target: '_blank', rel: 'noopener noreferrer' });
}
function evidence(company, claims = []) {
  const ids = new Set(claims.flatMap(id => company.facts.find(([key]) => key === id)?.[2] ?? []));
  const nav = el('nav', '', 'sources');
  nav.setAttribute('aria-label', '관련 공식 출처');
  company.sources.filter(source => ids.has(source.id)).forEach(source => nav.append(link(source, source.id + ' · ' + source.title)));
  return nav;
}
function cards(company, entries) {
  const grid = el('section', '', 'cards');
  for (const entry of entries) {
    const card = el('article', '', 'card');
    card.append(el('h3', entry.title), el('p', entry.text), evidence(company, entry.claims));
    grid.append(card);
  }
  return grid;
}
function faqs(company, entries) {
  const section = el('section', '', 'faq-list');
  for (const entry of entries) {
    const detail = document.createElement('details');
    detail.append(el('summary', entry.question), el('p', entry.answer), evidence(company, entry.claims));
    section.append(detail);
  }
  return section;
}
function render() {
  const company = data.companies.find(item => item.id === companySelect.value);
  const type = typeSelect.value;
  const profile = company.profiles[type];
  const division = allocation.divisions.find(item => item.id === divisionSelect.value && item.companyId === company.id);
  root.replaceChildren(el('p', company.name + ' / ' + (data.typeLabels[type] ?? '공통 소개'), 'eyebrow'));
  if (division) {
    const content = editorial.divisions[division.id];
    const viewpoint = divisionProfile(content, type === 'newcomer' ? 'new-hire' : type);
    root.append(el('h2', division.name + ' · ' + division.topic), el('p', content.intro, 'lead'));
    const entries = (title, items) => {
      const section = el('section', '', 'cards');
      section.append(el('h2', title));
      for (const [heading, text] of items) {
        const card = el('article', '', 'card');
        card.append(el('h3', heading), el('p', text));
        section.append(card);
      }
      root.append(section);
    };
    if (viewpoint) {
      root.append(el('p', viewpoint.summary, 'lead'));
      entries('카드뉴스', viewpoint.cards);
      entries('FAQ', viewpoint.faqs);
      root.append(el('h2', viewpoint.action[0]), el('p', viewpoint.action[1]));
      if (type === 'jobseeker') root.append(link(company.sources.find(source => source.id === profile.cta.source), '공식 채용정보'));
    }
    entries('사업부 소개', content.business);
    entries('기초 용어', content.terms);
    entries('사업 흐름', content.flow);
    content.sources.forEach(source => root.append(link(source)));
    root.append(el('h2', division.event.title), el('p', division.event.intro),
      Object.assign(link({ url: './event.html?company=' + company.id + '&division=' + division.id + (profile ? '&type=' + type : '') }, division.event.title + ' 시작 · 새 탭'), { className: 'event-link' }));
    return;
  }
  if (profile) {
    root.append(el('h2', profile.title), el('p', profile.summary, 'lead'),
      link(company.sources.find(source => source.id === profile.cta.source), profile.cta.label),
      cards(company, profile.cards), el('h2', '이 관점의 FAQ'), faqs(company, profile.faqs));
  }
  const common = company.common;
  const section = el('section', '', 'common');
  section.append(el('h2', '회사·전시 공통 안내'), el('p', common.intro, 'lead'),
    cards(company, common.businesses), el('h3', common.exhibit.title), el('p', common.exhibit.caption),
    el('p', common.exhibit.observation), el('p', common.exhibit.case), evidence(company, common.exhibit.claims),
    cards(company, common.terms), faqs(company, common.faqs),
    link(company.sources.find(source => source.id === common.link), '공식 회사 소개 보기'));
  const translation = el('section', '', 'common');
  translation.append(el('h2', '기술 번역 원고 · 설명 수준별'));
  for (const [level, entries] of Object.entries(common.translator)) {
    const detail = document.createElement('details');
    const labels = { beginner: '초보자', jobseeker: '취업준비생 수준', expert: '전공자' };
    detail.append(el('summary', labels[level]));
    entries.forEach(([key, text]) => detail.append(el('h3', key), el('p', text)));
    translation.append(detail);
  }
  section.append(translation);
  root.append(section);
  const event = el('section', '', 'result');
  const experience = division?.event ?? company.event;
  event.append(el('h2', experience.title), el('p', experience.intro), el('p', experience.disclosure ?? experience.connection));
  const launch = el('a', experience.title + ' 시작 · 새 탭', 'event-link');
  launch.href = './event.html?company=' + company.id + (division ? '&division=' + division.id : '') + (profile ? '&type=' + type : '');
  launch.target = '_blank';
  launch.rel = 'noopener noreferrer';
  event.append(launch);
  root.append(event);
  const sourceList = el('section', '', 'source-list');
  sourceList.append(el('h2', '공식 원문과 확인 범위'));
  for (const source of company.sources) {
    const item = el('p', '');
    item.append(link(source, source.id + ' · ' + source.title), el('span', ' — ' + source.location + ' / ' + source.scope + ' / 확인 ' + source.checked));
    sourceList.append(item);
  }
  root.append(sourceList);
}
companySelect.addEventListener('change', () => { divisionOptions(); render(); });
typeSelect.addEventListener('change', render);
divisionSelect.addEventListener('change', render);
try {
  const response = await fetch('./companies.json');
  if (!response.ok) throw Error('원고를 가져오지 못했습니다.');
  data = await response.json();
  const divisionsResponse = await fetch('./divisions.json');
  if (!divisionsResponse.ok) throw Error('사업부 원고를 가져오지 못했습니다.');
  allocation = await divisionsResponse.json();
  const editorialResponse = await fetch('./division-content.json');
  if (!editorialResponse.ok) throw Error('사업부별 설명을 가져오지 못했습니다.');
  editorial = await editorialResponse.json();
  for (const company of data.companies) companySelect.append(Object.assign(el('option', company.name), { value: company.id }));
  for (const [id, label] of Object.entries(data.typeLabels)) typeSelect.append(Object.assign(el('option', label), { value: id }));
  const requested = new URLSearchParams(location.search).get('company');
  if (data.companies.some(company => company.id === requested)) companySelect.value = requested;
  const requestedDivision = new URLSearchParams(location.search).get('division');
  divisionOptions(allocation.divisions.some(item => item.id === requestedDivision && item.companyId === companySelect.value) ? requestedDivision : '');
  render();
} catch (error) {
  root.append(el('h2', '원고를 열지 못했습니다'), el('p', error.message));
}
