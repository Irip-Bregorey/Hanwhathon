import { button, element } from './exhibit.js';
import './booth-presentation.css';
import { createLuckyDrawForm, luckyDrawSlide } from './lucky-draw.js';

export function createBoothPresentation(introduction, { luckyDraw = false, onReturn } = {}) {
  const slides = luckyDraw ? [...introduction, luckyDrawSlide] : introduction;
  const root = element('div', '', { className: 'booth-presentation' });
  const contents = element('nav', '', { className: 'presentation-contents' });
  contents.setAttribute('aria-label', '소개자료 목차');
  const slide = element('article', '', { className: 'presentation-slide' });
  const heading = element('h3', '');
  heading.id = 'booth-slide-title';
  slide.setAttribute('aria-labelledby', heading.id);
  const summary = element('p', '', { className: 'presentation-summary' });
  const points = element('ul', '', { className: 'presentation-points' });
  const source = element('a', '', { className: 'presentation-source' });
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  slide.append(heading, summary, points, source);

  const controls = element('nav', '', { className: 'presentation-controls' });
  controls.setAttribute('aria-label', '슬라이드 이동');
  const previous = button('← 이전', () => show(current - 1));
  const next = button('다음 →', () => show(current + 1));
  const position = element('span', '', { className: 'presentation-position' });
  position.setAttribute('role', 'status');
  controls.append(previous, position, next);
  const chapters = slides.map(({ chapter }, index) => button(chapter, () => show(index)));
  contents.append(...chapters);
  root.append(contents, slide, controls);

  let current = 0;
  let interactiveContent;
  function show(index) {
    if (index < 0 || index >= slides.length) return;
    current = index;
    const data = slides[index];
    heading.textContent = data.title;
    summary.textContent = data.summary;
    points.replaceChildren(...data.points.map(({ title, text }) => {
      const point = element('li', '');
      point.append(element('strong', title), element('span', text));
      return point;
    }));
    points.hidden = data.points.length === 0;
    interactiveContent?.remove();
    interactiveContent = data.createActivity?.(onReturn) ?? (data.event ? createLuckyDrawForm() : null);
    if (interactiveContent) slide.append(interactiveContent);
    slide.classList.toggle('presentation-event', Boolean(interactiveContent));
    source.hidden = !data.source;
    if (data.source) {
      source.href = data.source.url;
      source.textContent = `${data.source.label} ↗`;
    } else {
      source.removeAttribute('href');
    }
    for (const [chapterIndex, chapter] of chapters.entries()) {
      if (chapterIndex === index) chapter.setAttribute('aria-current', 'step');
      else chapter.removeAttribute('aria-current');
    }
    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    position.textContent = `${index + 1} / ${slides.length}`;
    position.setAttribute('aria-label', `${slides.length}장 중 ${index + 1}번째, ${data.chapter}`);
  }
  show(0);
  return root;
}
