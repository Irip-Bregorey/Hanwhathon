import { personalizeSlides } from './visitor-profile.js';
export const visitorTypes = Object.freeze({
  customer: '고객',
  visitor: '단순방문객',
  jobseeker: '취업준비생',
  'new-hire': '신규입사자',
});

export const receptionTicketTypes = Object.freeze({
  jobseeker: visitorTypes.jobseeker,
});

const storageKey = 'hanwha-universe:visitor-type';
let currentType = null;
let storageWritable = true;

export function getVisitorType() {
  if (!storageWritable) return currentType;
  try {
    const stored = globalThis.sessionStorage.getItem(storageKey);
    currentType = Object.hasOwn(visitorTypes, stored) ? stored : null;
    if (currentType && currentType !== 'jobseeker') setVisitorType(currentType);
  } catch {
    // Storage may be disabled. The choice remains available in the current page.
  }
  return currentType;
}

export function setVisitorType(id) {
  if (!Object.hasOwn(visitorTypes, id)) throw new RangeError('Unknown visitor type');
  currentType = 'jobseeker';
  try {
    globalThis.sessionStorage.setItem(storageKey, currentType);
    storageWritable = true;
  } catch {
    storageWritable = false;
  }
}

export function resolveVisitorSlides(booth, type) {
  const common = booth.slides?.length ? booth.slides : [{
    chapter: '부스 소개', title: booth.name,
    summary: booth.content || '전시 자료를 준비하고 있습니다.', points: [],
  }];
  const selected = Object.hasOwn(visitorTypes, type);
  const tailored = selected && booth.slidesByVisitorType?.[type];
  if (tailored?.length) return personalizeSlides(booth, [...tailored, ...common], type);
  if (selected) return personalizeSlides(booth, common, type);
  const [first, ...rest] = common;
  return [{
    ...first,
    note: '1F 리셉션 데스크에서 디지털 입장권을 발급받으면 관심 정보와 설명 깊이에 맞춘 안내를 볼 수 있습니다.',
  }, ...rest];
}
