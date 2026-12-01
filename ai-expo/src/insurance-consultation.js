import { normalizeProfile, profileOptions, readingLevels } from './visitor-profile.js';
import { generatedTopics } from './career-consultation-contract.js';
export { generatedTopics } from './career-consultation-contract.js';

export const insuranceBoothId = 'hanwha-general-insurance';

export const consultationSamples = {
  underwriter: { major: '컴퓨터 전공', business: '기업보험(일반보험)', role: '언더라이터', experience: '경력 없음', roleId: 'underwriting', businessId: 'general-insurance', level: 'beginner' },
  'asset-management': { major: '경영학과', business: '장기보험', role: '자산운용', experience: '경력 없음', roleId: 'investment', businessId: 'long-term-insurance', level: 'beginner' },
  marketing: { major: '영어영문학과', business: '장기보험', role: '마케팅', experience: '관련 경력 1년', roleId: 'crm', businessId: 'long-term-insurance', level: 'experienced' },
};

export function consultationProfile(raw, sample) {
  if (Object.hasOwn(consultationSamples, sample)) {
    const { major, business, role, experience } = consultationSamples[sample];
    return {
      majors: [major], sectors: [business], roles: [role], experience,
      labels: [major, business + ' 관심', role + ' 희망', experience], depth: readingLevels.career,
    };
  }
  const { majors, sectors, roles, readingLevel } = normalizeProfile(raw);
  const interests = {
    majors: majors.map(id => profileOptions.majors[id]),
    sectors: sectors.map(id => profileOptions.sectors[id]),
    roles: roles.map(id => profileOptions.roles[id]),
  };
  return { ...interests, labels: [...interests.majors, ...interests.sectors, ...interests.roles], depth: readingLevels[readingLevel] };
}

export function hasConsultationProfile(raw) {
  const profile = normalizeProfile(raw);
  return Boolean(profile.majors.length || profile.roles.length || profile.sectors.length || profile.companies.length || profile.readingLevel);
}

const prepared = new Map();

export async function requestInsuranceConsultation({ profile, sample, signal, floorId, boothId = insuranceBoothId }) {
  const input = { boothId, floorId, profile: sample ? undefined : normalizeProfile(profile), sample };
  const key = JSON.stringify(input);
  if (prepared.has(key)) return prepared.get(key);
  const response = await fetch(import.meta.env.BASE_URL + 'api/insurance-consultation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  });
  if (!response.ok) throw new Error('Consultation generation failed');
  const { decks } = await response.json();
  if (signal.aborted || !generatedTopics.every(topic => decks?.[topic])) throw new Error('Missing consultation content');
  if (prepared.size >= 16) prepared.delete(prepared.keys().next().value);
  prepared.set(key, decks);
  return decks;
}
