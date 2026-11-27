import { boothKey, visitDay } from '../visit-journal.js';
import { resolveVisitorSlides } from '../visitor-ticket.js';

export const interests = {
  data: { label: '데이터·AI', request: /데이터|인공지능|\bai\b|분석|영상|컴퓨터|코딩/i, evidence: /데이터|인공지능|영상|분석|카메라|\bAI\b/i },
  engineering: { label: '엔지니어링', request: /엔지니어|설계|기계|로봇|제조|연구/, evidence: /설계|기계|로봇|제조|엔진|연구/ },
  finance: { label: '금융·보험', request: /금융|보험|투자|재테크/, evidence: /금융|보험|투자|증권|저축/ },
  sustainability: { label: '에너지·환경', request: /에너지|환경|태양|친환경/, evidence: /에너지|환경|태양|전력/ },
  life: { label: '일상·생활 서비스', request: /일상|생활|호텔|여행|안전/, evidence: /생활|호텔|여행|안전|리조트|일상/ },
};

export function companyFor(floorId, booth) {
  if (!['2f', '3f', '4f', '5f'].includes(floorId)) return undefined;
  return { id: booth.companyId ?? booth.id, name: booth.companyId ? booth.name.split(' · ')[0] : booth.name };
}

export function exhibitionCatalog(floors, type) {
  return floors.flatMap(floor => floor.booths.map(booth => {
    const company = companyFor(floor.id, booth);
    const slides = type ? resolveVisitorSlides(booth, type) : booth.slides ?? [];
    const evidence = slides.flatMap(slide => [
      { title: slide.title, text: slide.summary },
      ...(slide.points ?? []),
    ]).filter(item => item.title && item.text);
    if (booth.content) evidence.unshift({ title: booth.name, text: booth.content });
    return { key: boothKey(floor.id, booth), id: booth.id, name: booth.name, floor, company, evidence };
  }).filter(item => item.company));
}

function typeReason(item, interest, type) {
  const match = interest && item.evidence.find(e => interest.evidence.test(e.title + ' ' + e.text));
  const evidence = match ?? item.evidence[0];
  if (!evidence) return '관심 기업의 전시 소개를 열어 보세요.';
  const subject = '‘' + evidence.title + '’';
  if (type === 'jobseeker') return subject + '에서 어떤 업무와 기술을 연결할 수 있는지 살펴보세요.';
  if (type === 'visitor') return subject + '에서 상품·서비스가 일상에 쓰이는 사례를 살펴보세요.';
  return subject + '을 중심으로 전시가 다루는 사업과 체험을 살펴보세요.';
}

export function recommendationOptions(question, previous = {}) {
  const text = question.normalize('NFKC').replace(/\s+/g, '');
  const interest = Object.keys(interests).find(id => interests[id].request.test(question));
  const exclude = /미방문|안가본|안가봤|(?:이미)?(?:방문|가본|본)한?곳.*(?:빼|제외)|방문하지않/.test(text);
  const include = /(?:방문|가본)한?곳.*(?:포함|다시)|조건초기화|전체다시/.test(text);
  const count = text.match(/([1-5])(?:곳|개|부스)|([한두세네])(?:곳|개|부스)/);
  const numbers = { 한: 1, 두: 2, 세: 3, 네: 4 };
  const reset = /조건초기화|전체다시|관심조건빼|주제상관없이/.test(text);
  const next = {
    interest: interest ?? (reset ? undefined : previous.interest),
    unvisited: !include && (exclude || !reset && Boolean(previous.unvisited)),
    count: count ? Number(count[1] ?? numbers[count[2]]) : reset ? 3 : previous.count ?? 3,
  };
  return { next, targeted: Boolean(interest || exclude || include || count || reset) };
}

export function recommendBooths(catalog, journal, options, type) {
  const interest = interests[options.interest];
  const relevant = interest ? catalog.filter(item => item.evidence.some(e => interest.evidence.test(e.title + ' ' + e.text))) : catalog;
  const eligible = options.unvisited ? relevant.filter(item => !journal.stamps.has(item.key)) : relevant;
  const ranked = [...eligible].sort((a, b) => Number(journal.stamps.has(a.key)) - Number(journal.stamps.has(b.key)));
  const cards = ranked.slice(0, options.count).map(item => ({ ...item, reason: typeReason(item, interest, type), reward: journal.rewards?.get(item.key) }));
  if (!cards.length) return {
    answer: '지금 조건에 꼭 맞는 부스를 찾지 못했어요. ' + (options.unvisited && relevant.length
      ? '관심 주제와 맞는 부스는 모두 방문했어요. 괜찮으시면 방문한 부스도 함께 살펴볼까요?'
      : '전시 자료에서 관심 주제와 연결되는 부스를 찾지 못했어요. 다른 주제나 전체 부스를 살펴보세요.'),
    choices: ['방문한 곳도 포함해서 추천해줘', '조건 초기화하고 추천해줘'],
  };
  const filters = [interest?.label, options.unvisited ? '미방문 부스만' : null].filter(Boolean);
  return { answer: (filters.length ? filters.join(' · ') + ' 조건으로 ' : '') + cards.length + '곳을 골라 봤어요.', cards };
}

export function buildVisitReport(catalog, journal, { type, interest } = {}) {
  const companies = new Map();
  for (const item of catalog) {
    if (!journal.favorites.has(item.company.id)) continue;
    if (!companies.has(item.company.id)) companies.set(item.company.id, { name: item.company.name, booths: [] });
    companies.get(item.company.id).booths.push(item);
  }
  return { type, interest, companies: [...companies.values()].map(company => ({
    name: company.name,
    entries: company.booths.flatMap(item => {
      const viewed = journal.stamps.get(item.key);
      return viewed?.length ? [{ name: item.name, viewed: [...new Set(viewed.map(view => view.title))], evidence: [...new Set(viewed.map(view => view.summary).filter(Boolean))].join(' ') }] : [];
    }),
  })) };
}

export function renderVisitReport(report, revision = '') {
  if (!report.companies.length) return '찜한 계열사가 없어요. 부스 찾기에서 관심 있는 전시를 찜해 두면 보고서를 만들어 드릴게요.';
  const query = revision.replace(/\s+/g, '');
  const mentioned = report.companies.filter(company => query.includes(company.name.replace(/\s+/g, '')));
  const companies = mentioned.length ? mentioned : report.companies;
  if (!mentioned.length && /두기업|두회사/.test(query) && companies.length > 2) {
    return '비교할 두 회사를 골라 주세요. 보고서에 포함된 회사는 ' + companies.map(company => company.name).join(', ') + '예요.';
  }
  const simple = /쉽게|짧게|간단|차이|비교/.test(revision);
  const career = report.type === 'jobseeker';
  const heading = /차이|비교/.test(revision) ? '관람 기록으로 본 계열사 차이' : 'AI 관람 보고서';
  const focus = interests[report.interest]?.label;
  return [heading, ...companies.map(company => {
    if (!company.entries.length) return company.name + '\n찜해 둔 기업이에요. 열린 부스 자료 기록이 아직 없어요.';
    const records = company.entries.map(item => item.name + ' · ' + item.viewed.join(', ') +
      (item.evidence ? '\n' + (simple ? item.evidence.split(/(?<=[.!?요다])\s+/)[0].slice(0, 130) : item.evidence) : ''));
    if (simple) return company.name + '\n' + records.join('\n');
    const question = career
      ? (focus ? '관심 분야는 ' + focus + '예요. ' : '') + '더 알아볼 질문 · 이 전시에서 소개한 기술을 어떤 직무에서 다루나요?'
      : '더 알아볼 질문 · 전시에서 본 상품이나 서비스는 일상에서 언제 활용할 수 있나요?';
    return company.name + '\n' + records.join('\n') + '\n' + question;
  })].join('\n\n');
}

export function shareDraft(catalog, journal, subject, channel) {
  const accepted = subject === 'stamps' ? catalog.filter(item => journal.stamps.get(item.key)?.some(view => view.day === visitDay())).map(item => item.name)
    : catalog.filter(item => journal.favorites.has(item.company.id)).map(item => item.company.name);
  const names = [...new Set(accepted)];
  const title = subject === 'stamps' ? '오늘 모은 방문 도장' : '내가 찜한 계열사';
  if (!names.length) return { title, names, text: title + ' 기록이 아직 없어요.' };
  const complete = title + ' · ' + names.join(', ');
  const compact = complete.length <= 130 || names.length <= 3 ? complete : title + ' · ' + names.slice(0, 3).join(', ') + ' 외 ' + (names.length - 3) + '곳';
  return { title, names, text: channel === 'email' ? 'HANWHA UNIVERSE 관람 메모\n\n' + title + '\n' + names.map(name => '• ' + name).join('\n')
    : (channel === 'x' ? compact : complete) + '\n#HANWHAUNIVERSE' };
}
