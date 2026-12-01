import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { responsesEndpoint } from './openai-url.js';
import { sendJson } from './guide.js';
import { consultationProfile, consultationSamples, hasConsultationProfile, insuranceBoothId } from '../src/insurance-consultation.js';
import { normalizeProfile, profileOptions } from '../src/visitor-profile.js';
import { chooseEvidence, chooseExercise, consultationInstructions, outputFormat, validateDecks } from './career-consultation.js';

async function indexEvidence() {
  const byBooth = new Map();
  for (const floor of ['2f', '3f', '4f', '5f']) {
    const directory = process.env.LAMBDA_TASK_ROOT ? pathToFileURL(process.env.LAMBDA_TASK_ROOT + '/consultation-evidence/' + floor + '/') : new URL('../../docs/booths/' + floor + '/', import.meta.url);
    for (const filename of await readdir(directory)) {
      if (!filename.endsWith('-evidence.json')) continue;
      const data = JSON.parse((await readFile(new URL(filename, directory), 'utf8')).replace(/^\uFEFF/, ''));
      byBooth.set(data.booth.boothId, { data });
      for (const division of data.booth.divisions ?? []) {
        byBooth.set(division.boothId, { data, division });
      }
    }
  }
  return byBooth;
}
const rolePatterns = {
  research: /engineer|design|research|product|연구|설계|개발/i,
  software: /software|digital|data|^ai$|^it$|디지털|데이터|소프트웨어/i,
  production: /process|production|manufactur|operation|생산|공정|운영/i,
  quality: /quality|safety|risk|compliance|품질|안전|위험|준법/i,
  planning: /strategy|planning|management|기획|전략|경영/i,
  sales: /sales|marketing|customer|영업|마케팅|고객/i,
  finance: /finance|investment|trading|risk|금융|투자|운용|재무/i,
};
const roleMatches = {
  finance: ['actuarial', 'risk', 'underwriting', 'investment', 'finance'],
  software: ['digital', 'crm'], sales: ['sales'], planning: ['product', 'finance'],
  quality: ['risk', 'claims'],
};
const lifeRoleMatches = {
  finance: ['actuarial', 'risk', 'investment', 'pension'],
  software: ['it', 'ai', 'data'],
  sales: ['sales', 'marketing', 'consumer'],
  planning: ['management', 'product', 'global'],
  quality: ['risk', 'claims', 'underwriting'],
  research: ['product', 'actuarial', 'data'],
  production: ['management', 'it', 'claims'],
};
const lifeMajorMatches = {
  mechanical: ['risk', 'management'],
  electrical: ['it', 'data'],
  software: ['it', 'ai', 'data'],
  science: ['risk', 'data'],
  business: ['management', 'investment', 'pension'],
  humanities: ['marketing', 'consumer', 'sales'],
};
export function createInsuranceConsultationHandler({ key, model, allowSample = false, fetchAI = fetch }) {
  let evidenceIndex;
  return async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, {});
    if (!key) return sendJson(res, 503, { code: 'not-configured' });
    if (!req.headers['content-type']?.startsWith('application/json')) return sendJson(res, 415, {});
    let input;
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size <= 4096) chunks.push(chunk);
      }
      if (size > 4096) return sendJson(res, 413, {});
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch { return sendJson(res, 400, {}); }
    const life = input?.boothId === 'hanwha-life';
    let entry;
    try {
      entry = (await (evidenceIndex ??= indexEvidence())).get(input?.boothId);
    } catch {
      evidenceIndex = undefined;
      return sendJson(res, 503, { code: 'evidence-unavailable' });
    }
    if (!entry || (input.floorId && input.floorId !== entry.data.booth.floorId)) return sendJson(res, 404, {});
    if (allowSample && input.sample != null &&
        (typeof input.sample !== 'string' || !Object.hasOwn(consultationSamples, input.sample))) return sendJson(res, 400, {});
    const sample = input.boothId === insuranceBoothId && allowSample && input.sample != null ? input.sample : undefined;
    const profile = normalizeProfile(input.profile);
    if (!sample && !hasConsultationProfile(profile)) return sendJson(res, 422, { code: 'missing-profile' });

    const controller = new AbortController();
    const abort = () => { if (!res.writableEnded) controller.abort(); };
    res.once('close', abort);
    try {
      const { data: dataset, division } = entry;
      const visitor = consultationProfile(profile, sample);
      const scenario = consultationSamples[sample];
      const matches = life ? lifeRoleMatches : input.boothId === insuranceBoothId ? roleMatches : {};
      const matchingRoles = profile.roles.flatMap(role => matches[role] ?? Object.entries(dataset.roles)
        .filter(([id, value]) => rolePatterns[role]?.test([id, value.label, ...(value.aliases ?? [])].join(' ')))
        .map(([id]) => id));
      const selectors = {
        roles: scenario ? [scenario.roleId] : matchingRoles,
        businesses: scenario ? [scenario.businessId] : division?.businessIds ?? [],
        majorRoles: life ? profile.majors.flatMap(major => lifeMajorMatches[major] ?? [])
          : profile.majors.includes('software') ? Object.entries(dataset.roles)
            .filter(([id, value]) => rolePatterns.software.test(id + ' ' + value.label)).map(([id]) => id) : [],
      };
      const evidence = chooseEvidence(dataset, selectors);
      const company = dataset.booth.company;
      const response = await fetchAI(responsesEndpoint(), {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(55000)]),
        body: JSON.stringify({
          model, store: false, max_output_tokens: 3600, text: { format: { type: 'json_object' } },
          instructions: consultationInstructions + ' Return only one JSON object conforming to the supplied schema. Copy the exact evidence IDs.',
          input: JSON.stringify({
            jsonSchema: outputFormat(evidence).schema, company, division: division?.label, profile: !sample && input.boothId !== insuranceBoothId ? { ...visitor, companies: profile.companies.map(id => profileOptions.companies[id]) } : visitor,
            exerciseBrief: chooseExercise(dataset, selectors, scenario?.level),
            evidence: Object.fromEntries(Object.entries(evidence).map(([topic, cards]) => [topic, cards.map(card => ({
              id: card.id, fact: card.fact, scope: card.scope, relatedBusinessOnly: card.relatedBusinessOnly, publisher: card.source.publisher, published: card.source.published,
            }))])),
          }),
        }),
      });
      if (controller.signal.aborted) return;
      if (!response.ok) return sendJson(res, 502, { code: 'upstream', status: response.status });
      const data = await response.json();
      const output = data.output?.filter(item => item.type === 'message').flatMap(item => item.content ?? [])
        .filter(part => part.type === 'output_text').map(part => part.text).join('');
      const decks = validateDecks(JSON.parse(output || ''), evidence, company);
      if (!controller.signal.aborted) sendJson(res, 200, { decks });
    } catch (error) {
      console.error('Consultation generation failed', error.name);
      if (!controller.signal.aborted) sendJson(res, 502, { code: 'generation-failed' });
    } finally {
      res.off('close', abort);
    }
  };
}
