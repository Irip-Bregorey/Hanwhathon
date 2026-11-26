export const targets = ['harbor', 'river'];
export const mapTiles = [
  { id: 'cloud-north', label: '구름 · 관측 불가', kind: 'cloud' },
  { id: 'harbor', label: '항구 · 부두와 배', kind: 'harbor' },
  { id: 'forest', label: '숲 · 나무', kind: 'land' },
  { id: 'field', label: '들판 · 밭', kind: 'land' },
  { id: 'cloud-center', label: '구름 · 관측 불가', kind: 'cloud' },
  { id: 'river', label: '하천 · 굽이치는 물길', kind: 'river' },
  { id: 'sea', label: '바다 · 넓은 수면', kind: 'land' },
  { id: 'town', label: '마을 · 건물', kind: 'land' },
  { id: 'cloud-south', label: '구름 · 관측 불가', kind: 'cloud' },
];

export function rocketState() { return { phase: 'intro', checks: [], message: '' }; }
export function rocketStep(state, action) {
  if (action === 'restart') return rocketState();
  if (action === 'start' && state.phase === 'intro') return { ...state, phase: 'prepare' };
  if (action.startsWith('check:') && state.phase === 'prepare') {
    const id = action.slice(6);
    if (!['scene', 'path', 'return'].includes(id)) return state;
    const checks = state.checks.includes(id) ? state.checks.filter(item => item !== id) : [...state.checks, id];
    return { ...state, checks, message: checks.length + ' / 3 점검 카드 확인' };
  }
  if (action === 'launch' && state.phase === 'prepare') {
    if (state.checks.length !== 3) return { ...state, message: '세 점검 카드를 모두 확인해 주세요.' };
    return { ...state, phase: 'flight', message: '가상 비행 중입니다. 회수 화면을 기다려 주세요.' };
  }
  if (action === 'land' && state.phase === 'flight') return { ...state, phase: 'recover', message: '가상 비행이 끝났습니다. 회수를 확인하세요.' };
  if (action === 'recover' && state.phase === 'recover') return { ...state, phase: 'complete', message: '체험 완료 · 준비와 결과 확인을 모두 마쳤습니다.' };
  return state;
}
export function observationState() { return { phase: 'intro', found: [], message: '' }; }
export function observationStep(state, action) {
  if (action === 'restart') return observationState();
  if (action === 'start' && state.phase === 'intro') return { ...state, phase: 'playing', message: '항구와 하천을 찾아 선택하세요.' };
  if (state.phase !== 'playing') return state;
  const tile = mapTiles.find(item => item.id === action);
  if (!tile || state.found.includes(action)) return state;
  if (tile.kind === 'cloud') return { ...state, message: '가상 광학 관측에서 구름에 가려진 칸입니다. 다른 칸을 선택하세요. SAR의 관측 조건과는 다릅니다.' };
  if (!targets.includes(action)) return { ...state, message: '목표가 아닙니다. 부두가 있는 항구와 굽이치는 하천을 찾아보세요.' };
  const found = [...state.found, action];
  return { ...state, found, phase: found.length === targets.length ? 'complete' : 'playing',
    message: found.length === targets.length ? '체험 완료 · 항구와 하천을 모두 찾았습니다.' : '찾았습니다! 남은 목표도 찾아보세요.' };
}

export function sequenceState() { return { phase: 'intro', index: 0, message: '' }; }
export function sequenceStep(state, action, stages) {
  if (action === 'restart') return sequenceState();
  if (action === 'start' && state.phase === 'intro') return { ...state, phase: 'playing' };
  if (state.phase !== 'playing' || !/^choose:[0-9]+$/.test(action)) return state;
  const choice = Number(action.slice(7));
  const stage = stages[state.index];
  if (!stage || choice >= stage.choices.length) return state;
  if (choice !== stage.answer) return { ...state, message: '다른 카드를 골라 보세요. ' + stage.question };
  const index = state.index + 1;
  return { phase: index === stages.length ? 'complete' : 'playing', index,
    message: stage.explanation + (index === stages.length ? ' · 체험 완료' : ' · 다음 질문으로 이어집니다.') };
}
