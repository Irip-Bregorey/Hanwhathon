import { questions, guides } from './data.js';
export const storageKey = 'hanwha-universe:h-dna';
export function scoreAnswers(answers = {}, tieChoice = null) {
  const scores = { A: 0, B: 0, C: 0 };
  const actions = Object.fromEntries(Object.keys(guides).map(id => [id, 0]));
  for (const q of questions) {
    const option = q.options.find(o => o.id === answers[q.id]);
    if (option) { scores[option.type]++; actions[option.guide]++; }
  }
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  const ratios = Object.fromEntries(Object.entries(scores).map(([id, n]) => [id, total ? Math.round(n / total * 100) : 0]));
  if (total) {
    const difference = 100 - Object.values(ratios).reduce((a, b) => a + b, 0);
    const largest = Object.keys(scores).sort((a, b) => scores[b] - scores[a])[0];
    ratios[largest] += difference;
  }
  const tied = total === 9 ? Object.keys(scores).filter(id => scores[id] === Math.max(...Object.values(scores))) : [];
  const winner = tied.length === 1 ? tied[0] : tied.includes(tieChoice) ? tieChoice : null;
  const topActions = Object.keys(actions).filter(id => actions[id] > 0).sort((a, b) =>
    actions[b] - actions[a] || Number(b[0] === winner) - Number(a[0] === winner) || a.localeCompare(b)).slice(0, 3);
  return { scores, actions, ratios, total, tied, winner, topActions };
}
function shuffle(list, random) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export function createSession({ storage, random = Math.random } = {}) {
  if (storage === undefined) { try { storage = globalThis.sessionStorage; } catch { storage = null; } }
  let state;
  function fresh() { return { version: 1, answers: {}, cursor: 0, tieChoice: null, stage: 'intro', orders: Object.fromEntries(questions.map(q => [q.id, shuffle(q.options.map(o => o.id), random)])) }; }
  try {
    const saved = JSON.parse(storage?.getItem(storageKey) || 'null');
    state = fresh();
    if (saved?.version === 1) {
      for (const q of questions) {
        if (q.options.some(o => o.id === saved.answers?.[q.id])) state.answers[q.id] = saved.answers[q.id];
        const order = saved.orders?.[q.id];
        if (Array.isArray(order) && order.length === 3 && new Set(order).size === 3 && order.every(id => q.options.some(o => o.id === id))) state.orders[q.id] = order;
      }
      const firstMissing = questions.findIndex(q => !state.answers[q.id]);
      state.cursor = Math.max(0, Math.min(Number.isInteger(saved.cursor) ? saved.cursor : 0, firstMissing < 0 ? 8 : firstMissing));
      state.tieChoice = saved.tieChoice;
      const score = scoreAnswers(state.answers, state.tieChoice);
      if (!score.tied.includes(state.tieChoice)) state.tieChoice = null;
      state.stage = score.total === 9 ? (score.winner ? 'result' : 'tie') : Object.keys(state.answers).length ? 'question' : 'intro';
      if (saved.stage === 'question' && state.cursor < 8) state.stage = 'question';
    }
  } catch { state = fresh(); }
  function save() { try { storage?.setItem(storageKey, JSON.stringify({ ...state, ...scoreAnswers(state.answers, state.tieChoice) })); } catch { /* In-memory participation remains available. */ } }
  return {
    get state() { return structuredClone(state); },
    get result() { return scoreAnswers(state.answers, state.tieChoice); },
    answer(qid, optionId) {
      const q = questions.find(q => q.id === qid);
      if (!q?.options.some(o => o.id === optionId)) throw new RangeError('Invalid answer');
      state.answers[qid] = optionId; state.tieChoice = null; state.stage = 'question'; save();
    },
    move(cursor) { state.cursor = Math.max(0, Math.min(8, cursor)); state.stage = 'question'; save(); },
    stage(value) { if (!['intro', 'question', 'tie', 'result'].includes(value)) throw new RangeError('Invalid stage'); state.stage = value; save(); },
    breakTie(type) { const result = scoreAnswers(state.answers); if (result.tied.length < 2 || !result.tied.includes(type)) throw new RangeError('Invalid tie choice'); state.tieChoice = type; save(); },
    restart() { state = fresh(); save(); },
  };
}
