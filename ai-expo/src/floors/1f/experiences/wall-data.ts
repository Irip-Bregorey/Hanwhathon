import { values, type Value } from './history.ts';

export type Status = 'pending' | 'approved' | 'rejected';
export type Message = {
  id: string; text: string; value: Value; status: Status;
  created_at: string; sample?: boolean; reports?: number;
};
export const demoKey = 'hu.1f.dream-wall.v1';
export const samples: Message[] = [
  '실패를 기록하고 다음 도전의 출발점으로 삼고 싶어요.',
  '도움이 필요한 이웃이 기술을 쉽게 사용할 수 있으면 좋겠어요.',
  '작은 약속도 끝까지 지키는 팀을 만들고 싶어요.',
  '더 깨끗한 에너지가 일상이 되는 미래를 만들고 싶어요.',
  '서로 다른 팀의 아이디어가 만나는 기회를 만들고 싶어요.',
  '누구든 안전하게 새 기술을 배울 수 있으면 좋겠어요.',
  '어린이들이 밤하늘을 보고 과학자를 꿈꾸면 좋겠어요.',
  '일상에서 자원을 덜 쓰는 방법을 동료와 찾고 싶어요.',
  '어려운 결과도 투명하게 공유하는 문화를 만들고 싶어요.',
  '작은 실험을 꾸준히 이어 더 나은 제품을 만들고 싶어요.',
  '처음 온 사람도 편하게 의견을 내는 팀을 만들고 싶어요.',
  '모두에게 같은 기준을 적용하는 기술을 만들고 싶어요.',
].map((text, index) => ({
  id: 'demo-' + index, text, value: values[index % values.length], status: 'approved',
  created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, index)).toISOString(), sample: true,
}));

export function validateMessage(input: unknown): { text: string; value: Value } {
  if (!input || typeof input !== 'object') throw new Error('메시지를 입력해 주세요.');
  const { text, value } = input as {text?: unknown; value?: unknown};
  if (typeof text !== 'string' || !values.includes(value as Value)) {
    throw new Error('메시지를 입력하고 가치를 선택해 주세요.');
  }
  const content = text.trim().normalize('NFC');
  if (Array.from(content).length < 1 || Array.from(content).length > 60) {
    throw new Error('메시지는 1~60자로 입력해 주세요.');
  }
  if (/[<>\p{Cc}\p{Cf}]/u.test(content) || /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\d[\s().+-]*){8,}|https?:\/\/|www\./i.test(content)) {
    throw new Error('연락처, 링크, 특수 제어 문자를 제외하고 입력해 주세요.');
  }
  return { text: content, value: value as Value };
}

export function getDemoMessages(): Message[] {
  const raw = localStorage.getItem(demoKey);
  return raw ? JSON.parse(raw) as Message[] : samples;
}

export function setDemoMessages(messages: Message[]) {
  localStorage.setItem(demoKey, JSON.stringify(messages));
  window.dispatchEvent(new Event('hu-wall'));
}

export function starPosition(index: number) {
  // Six columns, four rows. Every star owns one cell on each page.
  const cell = (index * 11 + 7) % 24;
  const x = ((cell % 6) + .5) * 100 / 6 + ((cell * 7 % 5) - 2) * .8;
  const y = (Math.floor(cell / 6) + .5) * 25 + ((cell * 3 % 7) - 3) * .9;
  return { left: x + '%', top: y + '%' };
}
