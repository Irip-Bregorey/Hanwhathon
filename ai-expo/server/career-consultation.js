import { generatedTopics } from '../src/career-consultation-contract.js';

const evidenceIds = cards => [...new Set(cards.map(card => card.id))];

export function outputFormat(evidence) {
  if (!generatedTopics.every(topic => evidence[topic].length)) throw Error('Missing topic evidence');
  return {
  type: 'json_schema', name: 'career_consultation', strict: true,
  schema: {
    type: 'object', additionalProperties: false, required: [...generatedTopics, 'preparation'],
    properties: { ...Object.fromEntries(generatedTopics.map(topic => [topic, {
      type: 'object', additionalProperties: false, required: ['title', 'summary', 'points'],
      properties: {
        title: { type: 'string' }, summary: { type: 'string' },
        points: {
          type: 'array', items: {
            type: 'object', additionalProperties: false, required: ['label', 'text', 'evidenceId'],
            properties: { label: { type: 'string' }, text: { type: 'string' },
              evidenceId: { type: 'string', enum: evidenceIds(evidence[topic]) } },
          },
        },
      },
    }])), preparation: {
      type: 'object', additionalProperties: false, required: ['reason', 'action', 'deliverable', 'evidenceId'],
      properties: {
        reason: { type: 'string' }, action: { type: 'string' }, deliverable: { type: 'string' },
        evidenceId: { type: 'string', enum: evidenceIds([...evidence.skills, ...evidence.roles]) },
      },
    } },
  },
  };
}

export function chooseEvidence(dataset, { roles = [], businesses = [], majorRoles = [] } = {}) {
  const sources = new Map(dataset.sources.map(source => [source.id, source]));
  return Object.fromEntries(generatedTopics.map(topic => {
    let available = dataset.cards.filter(card => card.topics.includes(topic) && card.scope !== 'source_pointer');
    if (!available.length && (topic === 'roles' || topic === 'skills')) {
      available = dataset.cards.filter(card => card.topics.includes('business') && card.scope === 'company_fact')
        .map(card => ({ ...card, relatedBusinessOnly: true }));
    }
    const relevant = available.filter(card => card.roleIds.some(role => roles.includes(role)));
    const cards = roles.length && relevant.length && (topic === 'roles' || topic === 'skills') ? relevant : available;
    const score = card => (card.roleIds.some(role => roles.includes(role)) ? 8 : 0)
      + (card.roleIds.some(role => majorRoles.includes(role)) ? 2 : 0)
      + (card.roleIds.length === 0 ? 3 : 0)
      + (card.businessIds?.some(id => businesses.includes(id)) ? 5 : 0)
      - (card.scope === 'peer_example' ? 2 : 0)
      - (card.scope === 'historical_recruitment' ? 5 : 0);
    return [topic, cards.sort((a, b) => score(b) - score(a)).slice(0, 4).map(card => ({
      ...card, source: sources.get(card.sourceId),
    }))];
  }));
}

export function validateDecks(result, evidence, company) {
  const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const collected = {};
  for (const topic of generatedTopics) {
    const slide = result?.[topic];
    const title = clean(slide?.title, 48);
    const summary = clean(slide?.summary, 160);
    if (!title || !summary || !Array.isArray(slide.points)) throw Error('Invalid slide');
    const sources = new Map();
    const points = slide.points.slice(0, 3).map(point => {
      const card = evidence[topic].find(item => item.id === point?.evidenceId);
      const label = clean(point?.label, 18);
      const text = clean(point?.text, 88);
      if (!card || !label || !text) throw Error('Invalid evidence reference');
      sources.set(card.sourceId, { label: card.source.title, url: card.source.url });
      const attribution = {
        peer_example: card.source.publisher + ' 사례',
        archived_role: company + ' 과거 직무 자료',
        historical_recruitment: '마감된 과거 채용',
        industry_update: card.source.publisher + ' 산업 자료',
      }[card.scope];
      return [label, attribution ? `[${attribution}] ${text}` : text];
    });
    if (!points.length) throw Error('Missing points');
    collected[topic] = { title, summary, points, sources: [...sources.values()] };
  }
  const preparation = result?.preparation;
  const card = [...evidence.skills, ...evidence.roles].find(item => item.id === preparation?.evidenceId);
  const reason = clean(preparation?.reason, 150);
  const action = clean(preparation?.action, 180);
  const deliverable = clean(preparation?.deliverable, 90);
  if (!card || !reason || !action || !deliverable) throw Error('Invalid preparation');
  collected.skills.preparation = {
    reason, action, deliverable, source: { label: card.source.title, url: card.source.url },
  };
  return collected;
}

export const consultationInstructions = [
  'Write Korean career consultation copy for the input company.',
  'Each topic needs a title (35 Korean characters), summary (80 characters) and two concise points (65 characters each). Use only evidence IDs provided for that topic.',
  'Connect business interest and role where supported. Distinguish company facts, archived roles, peer examples and industry facts.',
  'Do not infer internal processes, hiring, reporting lines or employee statements. Summaries must stay within cited points.',
  'Explain how the provided major, role, business and experience relate to preparation.reason. Do not infer work history.',
  'Keep preparation.reason under 110 characters and action under 140 characters. Name exactly one reviewable work product in deliverable.',
  'Use fictional or public cases for no experience. With experience, invite the visitor to reuse any task they actually performed. Do not assume its subject, language or results.',
  'Use a skills or roles evidenceId for preparation. Describe the exercise as a learning suggestion. Follow exerciseBrief when supplied.',
  'For evidence marked relatedBusinessOnly, say that role or skills evidence is unavailable and present the cited business context only. Do not infer job duties or qualifications from it.',
  'Do not invent a major or experience level when missing.',
].join(' ');

export function chooseExercise(dataset, { roles, businesses }, level) {
  if (!level) return undefined;
  return (dataset.exercises ?? []).find(item => item.level === level &&
    roles.includes(item.roleId) && businesses.includes(item.businessId))?.brief;
}
