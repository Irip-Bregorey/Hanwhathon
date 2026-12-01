import { majorOptions, majorLabel, majorGroup, normalizeMajors, sectorCompanies } from './visitor-profile-data.js';
export const profileOptions = {
  majors: majorOptions,
  roles: { research: '연구·설계', software: 'SW·데이터', production: '생산·공정', quality: '품질·안전', planning: '기획·사업관리', sales: '영업·고객지원', finance: '금융·투자' },
  sectors: { defense: '우주항공·방산', energy: '에너지·해양·소재', finance: '금융', life: '테크·라이프' },
  companies: {
    'hanwha-aerospace': '한화에어로스페이스', 'hanwha-systems': '한화시스템', 'hanwha-energy': '한화에너지', qcells: '한화큐셀', 'hanwha-impact': '한화임팩트', 'hanwha-power': '한화파워', 'hanwha-ocean': '한화오션', 'hanwha-engine': '한화엔진', 'hanwha-advanced-materials': '한화첨단소재', 'hanwha-totalenergies': '한화토탈에너지스', 'yeocheon-ncc': '여천NCC', 'hanwha-life': '한화생명', 'hanwha-general-insurance': '한화손해보험', 'hanwha-life-financial-service': '한화생명금융서비스', 'hanwha-investment-securities': '한화투자증권', 'hanwha-asset-management': '한화자산운용', 'hanwha-savings-bank': '한화저축은행', 'hanwha-semitech': '한화세미텍', 'hanwha-vision': '한화비전', 'hanwha-robotics': '한화로보틱스', 'hanwha-hotels-resorts': '한화호텔앤드리조트',
  },
};
export const readingLevels = { intro: '기초부터 쉽게', detail: '사업·기술을 자세히', career: '직무·결과물 중심' };
export const profileStorageKey = 'hanwha-universe:visitor-profile';
let memory;
let writable = true;
export function normalizeProfile(value = {}) {
  const ids = (key, options) => [...new Set(Array.isArray(value?.[key]) ? value[key].filter(id => Object.hasOwn(options, id)) : [])];
  let companies = ids('companies', profileOptions.companies);
  if (value?.version !== 2) {
    // Legacy sector checkboxes were independent. Preserve their intent as whole groups once.
    companies = [...new Set([...companies, ...ids('sectors', profileOptions.sectors).flatMap(id => sectorCompanies[id])])];
  }
  const selected = new Set(companies);
  return {
    version: 2,
    majors: normalizeMajors(value?.majors),
    roles: ids('roles', profileOptions.roles),
    sectors: Object.keys(sectorCompanies).filter(id => sectorCompanies[id].some(company => selected.has(company))),
    companies,
    readingLevel: Object.hasOwn(readingLevels, value?.readingLevel) ? value.readingLevel : '',
  };
}
export function sectorState(profile, sector) {
  const children = sectorCompanies[sector] || [];
  const selected = new Set(profile.companies || []);
  const count = children.filter(id => selected.has(id)).length;
  return { count, total: children.length, checked: count > 0 && count === children.length, indeterminate: count > 0 && count < children.length };
}
export function hasVisitorSelections(value) {
  const profile = normalizeProfile(value);
  return profile.majors.length > 0 && profile.roles.length > 0 && profile.companies.length > 0;
}
export function selectSector(profile, sector, checked) {
  const current = normalizeProfile(profile);
  const children = sectorCompanies[sector] || [];
  return normalizeProfile({ ...current, companies: checked ? [...current.companies, ...children] : current.companies.filter(id => !children.includes(id)) });
}
export function selectCompany(profile, company, checked) {
  const current = normalizeProfile(profile);
  return normalizeProfile({ ...current, companies: checked ? [...current.companies, company] : current.companies.filter(id => id !== company) });
}
export function getVisitorProfile() {
  if (writable) { try { memory = normalizeProfile(JSON.parse(globalThis.sessionStorage.getItem(profileStorageKey) || '{}')); } catch { /* Keep memory when storage is unavailable. */ } }
  return normalizeProfile(memory);
}
export function setVisitorProfile(value) {
  memory = normalizeProfile(value);
  try { globalThis.sessionStorage.setItem(profileStorageKey, JSON.stringify(memory)); writable = true; } catch { writable = false; }
}
export function profileSignature(value = getVisitorProfile()) {
  const profile = normalizeProfile(value);
  return JSON.stringify({ ...profile, ...Object.fromEntries(Object.keys(profileOptions).map(key => [key, [...profile[key]].sort()])) });
}
const keywords = {
  mechanical: /기계|엔진|추진|항공|선박|설계|구조|기체/, electrical: /전자|전기|센서|레이더|회로|반도체|통신/, software: /소프트웨어|SW|데이터|AI|알고리즘|제어|영상|분석/, science: /소재|화학|환경|탄소|수소|에너지|공정/, business: /금융|투자|고객|사업|수익|리스크|계약/, humanities: /서비스|고객|경험|운영|기획|소통/, research: /연구|설계|시험|개발|검증/, production: /생산|제조|공정|조립|운영/, quality: /품질|안전|검사|신뢰|검증|위험/, planning: /사업|일정|관리|협업|기획/, sales: /고객|지원|계약|상담|서비스/, finance: /투자|금융|자산|보험|보장|운용/,
};
export function personalizeSlides(booth, slides, type, rawProfile = getVisitorProfile()) {
  const profile = normalizeProfile(rawProfile);
  const active = Object.keys(profileOptions).some(key => profile[key].length) || profile.readingLevel;
  const company = Object.entries(profileOptions.companies).find(([id, name]) => booth.id === id || booth.id?.startsWith(id + '-') || booth.name?.startsWith(name));
  if (!active || !company) return slides;
  const interests = [...profile.majors.map(majorGroup), ...profile.roles].map(id => keywords[id]).filter(Boolean);
  const sectorPatterns = { defense: /항공|우주|방산|엔진|위성|레이더|국방/, energy: /에너지|해양|소재|선박|화학|발전|탄소/, finance: /금융|보험|투자|자산|보장|금리/, life: /서비스|로봇|반도체|영상|호텔|고객/ };
  interests.push(...profile.sectors.map(id => sectorPatterns[id]));
  const depth = profile.readingLevel || (type === 'jobseeker' ? 'career' : 'intro');
  const material = slides.filter(s => !s.createActivity && !/FAQ|이벤트|체험|출처|다음 행동/.test(s.chapter || ''));
  const candidates = material.flatMap((slide, si) => (slide.points || []).map((point, pi) => {
    const text = typeof point === 'string' ? point : `${point.title || ''} ${point.text || point.description || ''}`;
    const chapter = `${slide.chapter || ''} ${slide.title || ''}`;
    let score = interests.reduce((sum, pattern) => sum + (pattern.test(text) ? 3 : 0), 0);
    if (depth === 'intro' && /용어|기초|사례|생활/.test(chapter)) score += 2;
    if (depth === 'detail' && /사업|기술|흐름|소개/.test(chapter)) score += 2;
    if (depth === 'career' && /직무|업무|결과|카드뉴스/.test(chapter + text)) score += 2;
    return { point, slide, score, order: si * 100 + pi, text };
  })).filter(c => c.text.trim());
  const unique = [...new Map(candidates.map(c => [c.text, c])).values()].sort((a, b) => b.score - a.score || a.order - b.order).slice(0, 3);
  if (!unique.length) return slides;
  const selections = [...profile.majors.map(majorLabel), ...profile.roles.map(id => profileOptions.roles[id]), ...profile.sectors.map(id => profileOptions.sectors[id])];
  const interested = profile.companies.includes(company[0]);
  const guide = {
    ...unique[0].slide, chapter: '나의 관심 가이드', title: `${booth.name} · ${readingLevels[depth]}`,
    summary: `${type === 'jobseeker' ? '취업준비생의 직무 이해' : '방문객의 사업 이해'}를 중심으로 ${selections.length ? selections.join(' · ') + ' 관심과 연결되는' : '선택한 읽기 방식에 맞는'} 내용을 모았습니다.${interested ? ' 관심 계열사로 선택한 기업입니다.' : ''}`,
    points: unique.map(c => c.point),
    sources: [...new Map(unique.flatMap(c => c.slide.sources || []).map(s => [typeof s === 'string' ? s : s.url, s])).values()],
    note: '입장권 발권 시 선택한 관심 정보에 따른 구성입니다. 리셉션에서 변경할 수 있습니다.',
  };
  // Preserve every original card; the guide contains only facts belonging to this booth.
  return [guide, ...slides.map(slide => {
    if (!/카드뉴스/.test(slide.chapter || '') || !slide.points?.length) return slide;
    const ranked = [...slide.points].map((point, index) => ({ point, index, score: interests.reduce((n, re) => n + (re.test(typeof point === 'string' ? point : JSON.stringify(point)) ? 1 : 0), 0) })).sort((a, b) => b.score - a.score || a.index - b.index);
    return { ...slide, points: ranked.map(item => item.point) };
  })];
}
