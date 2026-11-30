import { luckyDrawSlide } from './lucky-draw.js';

// The screen and downloadable report consume the same final deck.
export function presentationDeck(introduction, { activity, luckyDraw } = {}) {
  const eventSlide = activity?.slide ?? (luckyDraw ? { ...luckyDrawSlide,
    note: '해커톤 시연용 이벤트이며 실제 추첨과 경품 지급은 없습니다.',
  } : null);
  return { eventSlide, slides: eventSlide ? [...introduction, eventSlide] : introduction };
}
