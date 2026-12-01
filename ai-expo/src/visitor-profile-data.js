// Keep IDs stable: existing sessions may contain these broad background choices.
const legacyMajors = [
  ['mechanical', '기계·항공·조선'], ['electrical', '전기·전자'], ['software', '컴퓨터·데이터'],
  ['science', '화학·소재·환경'], ['business', '경영·경제·금융'], ['humanities', '인문·사회·디자인'], ['exploring', '탐색 중'],
];
const majorGroups = {
  mechanical: [
    ['mechanical-engineering', '기계공학', '기계설계 기계시스템'], ['aerospace-engineering', '항공우주공학', '항공 우주 항공운항'],
    ['naval-architecture', '조선해양공학', '선박 해양 조선'], ['automotive-engineering', '자동차공학', '모빌리티 자동차'],
    ['industrial-engineering', '산업공학', '산업경영 시스템 최적화'], ['mechatronics', '메카트로닉스공학', '로봇 기계전자'],
    ['robot-engineering', '로봇공학', '자동화 로보틱스'], ['precision-engineering', '정밀기계공학', '정밀 제조'],
    ['civil-engineering', '토목공학', '건설 사회기반'], ['architectural-engineering', '건축공학', '건설 구조'],
    ['architecture', '건축학', '건축 설계'], ['ocean-engineering', '해양공학', '해양 해상'],
    ['safety-engineering', '안전공학', '산업안전 재난'], ['nuclear-engineering', '원자력공학', '원자력 에너지'],
    ['defense-engineering', '국방공학', '방위 방산 무기'], ['logistics', '물류학', '유통 물류 공급망'],
  ],
  electrical: [
    ['electrical-engineering', '전기공학', '전력 전기'], ['electronic-engineering', '전자공학', '회로 전자'],
    ['electrical-electronics', '전기전자공학', '전기 전자'], ['semiconductor-engineering', '반도체공학', '칩 반도체'],
    ['information-communication', '정보통신공학', '통신 네트워크'], ['control-instrumentation', '제어계측공학', '제어 센서 계측'],
    ['optical-engineering', '광학공학', '광전자 레이저'], ['display-engineering', '디스플레이공학', '디스플레이 영상'],
  ],
  software: [
    ['computer-science', '컴퓨터공학', '컴퓨터 전산 computer cs'], ['software-engineering', '소프트웨어공학', '소프트웨어 소프트웨어학 sw'],
    ['artificial-intelligence', '인공지능학', '인공지능 ai 머신러닝 딥러닝'], ['data-science', '데이터사이언스', '데이터과학 빅데이터 분석'],
    ['information-security', '정보보호학', '정보보안 사이버보안'], ['information-systems', '정보시스템학', '정보시스템 it'],
    ['computer-education', '컴퓨터교육', '컴퓨터 정보교육'], ['game-engineering', '게임공학', '게임 콘텐츠'],
    ['statistics', '통계학', '통계 데이터 분석'], ['mathematics', '수학', '수리 응용수학'],
    ['computational-science', '계산과학', '전산 계산 시뮬레이션'],
  ],
  science: [
    ['chemical-engineering', '화학공학', '화공 화학 공정'], ['chemistry', '화학', '화학 응용화학'],
    ['materials-engineering', '신소재공학', '재료 소재 금속'], ['polymer-engineering', '고분자공학', '고분자 플라스틱'],
    ['energy-engineering', '에너지공학', '신재생 태양광 발전'], ['environmental-engineering', '환경공학', '환경 대기 수질'],
    ['physics', '물리학', '물리 응용물리'], ['biotechnology', '생명공학', '바이오 생명'],
    ['life-sciences', '생명과학', '생물 생명'], ['earth-sciences', '지구과학', '지질 지구'],
    ['ocean-sciences', '해양과학', '해양 수산'], ['agricultural-sciences', '농학', '농업 식물 농생명'],
    ['food-engineering', '식품공학', '식품 영양'], ['forest-sciences', '산림과학', '산림 자원'],
    ['nursing', '간호학', '보건 간호'], ['pharmacy', '약학', '제약 약학'],
    ['medicine', '의학', '의료 의예'], ['public-health', '보건학', '보건 위생'],
    ['veterinary-medicine', '수의학', '수의 동물'], ['biomedical-engineering', '의공학', '의료기기 바이오메디컬'],
  ],
  business: [
    ['business-administration', '경영학', '경영 기업'], ['economics', '경제학', '경제 거시 미시'],
    ['accounting', '회계학', '회계 세무'], ['finance-insurance', '금융보험학', '금융 보험 리스크'],
    ['international-trade', '무역학', '무역 통상 국제통상'], ['management-information', '경영정보학', '경영정보 mis'],
    ['real-estate', '부동산학', '부동산 자산'], ['hotel-management', '호텔경영학', '호텔 리조트 관광'],
    ['tourism-management', '관광학', '관광 여행'], ['marketing', '마케팅학', '마케팅 브랜드'],
    ['public-administration', '행정학', '행정 정책 공공'], ['law', '법학', '법률 법무'],
  ],
  humanities: [
    ['korean-language', '국어국문학', '국문 국어 한국어'], ['english-language', '영어영문학', '영문 영어'],
    ['chinese-language', '중어중문학', '중국 중국어'], ['japanese-language', '일어일문학', '일본 일본어'],
    ['foreign-languages', '외국어학', '독어 불어 스페인어 러시아어 언어'], ['history', '사학', '역사 한국사 세계사'],
    ['philosophy', '철학', '철학 윤리'], ['psychology', '심리학', '심리 상담'],
    ['sociology', '사회학', '사회 사회조사'], ['political-science', '정치외교학', '정치 외교 국제관계'],
    ['media-communication', '미디어커뮤니케이션학', '언론 방송 미디어 신문'], ['advertising-pr', '광고홍보학', '광고 홍보 pr'],
    ['education', '교육학', '교육 사범'], ['early-childhood-education', '유아교육', '유아 아동'],
    ['social-welfare', '사회복지학', '복지 사회서비스'], ['library-information', '문헌정보학', '도서관 문헌 기록'],
    ['visual-design', '시각디자인', '시각 그래픽 디자인'], ['industrial-design', '산업디자인', '제품 디자인'],
    ['ux-design', 'UX·UI 디자인', '사용자경험 ux ui hci 인터랙션'], ['fine-arts', '미술학', '미술 회화 조형'],
    ['music', '음악학', '음악 작곡 공연'], ['film-theatre', '연극영화학', '영상 영화 연극'],
    ['sports-science', '체육학', '체육 스포츠 운동'], ['fashion-design', '패션디자인', '의류 의상 패션'],
  ],
};
export const majorCatalog = [
  ...Object.entries(majorGroups).flatMap(([group, entries]) => entries.map(([id, label, aliases]) => ({ id, label, aliases, group }))),
  ...legacyMajors.map(([id, label]) => ({ id, label, aliases: '전공 계열 배경', group: id })),
];
export const majorOptions = Object.fromEntries(majorCatalog.map(major => [major.id, major.label]));

// Existing project floor assignments: two 2F companies, nine 3F, six 4F, four 5F.
export const sectorCompanies = {
  defense: ['hanwha-aerospace', 'hanwha-systems'],
  energy: ['hanwha-energy', 'qcells', 'hanwha-impact', 'hanwha-power', 'hanwha-ocean', 'hanwha-engine', 'hanwha-advanced-materials', 'hanwha-totalenergies', 'yeocheon-ncc'],
  finance: ['hanwha-life', 'hanwha-general-insurance', 'hanwha-life-financial-service', 'hanwha-investment-securities', 'hanwha-asset-management', 'hanwha-savings-bank'],
  life: ['hanwha-semitech', 'hanwha-vision', 'hanwha-robotics', 'hanwha-hotels-resorts'],
};

export const majorKey = text => String(text).normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
export function normalizeMajorId(id) {
  if (typeof id !== 'string') return '';
  if (Object.hasOwn(majorOptions, id)) return id;
  if (!id.startsWith('custom:')) return '';
  const label = id.slice(7).normalize('NFKC').replace(/\s+/gu, ' ').trim();
  if (!label || label.length > 60 || /[<>\u0000-\u001f\u007f]/u.test(label)) return '';
  const known = majorCatalog.find(major => majorKey(major.label) === majorKey(label));
  return known?.id || `custom:${label}`;
}
export function majorLabel(id) { return majorOptions[id] || (id.startsWith('custom:') ? id.slice(7) : ''); }
export function majorGroup(id) { return majorCatalog.find(major => major.id === id)?.group; }
export function normalizeMajors(values) {
  const seen = new Set();
  return (Array.isArray(values) ? values : []).map(normalizeMajorId).filter(id => {
    const key = id && majorKey(majorLabel(id));
    if (!key || seen.has(key)) return false;
    seen.add(key); return true;
  });
}
export function searchMajors(query) {
  const tokens = String(query).normalize('NFKC').toLowerCase().trim().split(/\s+/u).filter(Boolean);
  return majorCatalog.filter(major => tokens.every(token => majorKey(`${major.label} ${major.aliases}`).includes(majorKey(token))));
}
