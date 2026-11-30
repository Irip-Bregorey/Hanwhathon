import { button, element } from './exhibit.js';
import './booth-presentation.css';
import { createLuckyDrawForm } from './lucky-draw.js';
import { presentationDeck } from './booth-slide-data.js';

export function createBoothPresentation(introduction, {
  luckyDraw = false, activity, activityContext, visitorLabel, initialChapter, refreshForChapter, onView, embedded = false,
} = {}) {
  const { eventSlide, slides } = presentationDeck(introduction, { activity, luckyDraw });
  const root = element('div', '', { className: 'booth-presentation' });
  const contents = element('nav', '', { className: 'presentation-contents' });
  contents.setAttribute('aria-label', '소개자료 목차');
  const slide = element('article', '', { className: 'presentation-slide' });
  const heading = element('h3', '');
  heading.id = 'booth-slide-title';
  slide.setAttribute('aria-labelledby', heading.id);
  const summary = element('p', '', { className: 'presentation-summary' });
  const points = element('ul', '', { className: 'presentation-points' });
  const figure = element('figure', '', { className: 'presentation-figure', hidden: true });
  const picture = element('img', '', { loading: 'lazy', decoding: 'async', width: 1200, height: 480 });
  const caption = element('figcaption', '');
  figure.append(picture, caption);
  picture.addEventListener('error', () => {
    picture.hidden = true;
    caption.textContent = '이미지를 불러오지 못했습니다. 아래 설명과 공식 자료를 확인해 주세요.';
  });
  const source = element('a', '', { className: 'presentation-source' });
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  const note = element('p', '', { className: 'presentation-note', hidden: true });
  const activityArea = element('section', '', { className: 'presentation-activity', hidden: true });
  root.dispose = () => { for (const child of activityArea.children) child.dispose?.(); };
  slide.append(heading, summary, figure, points, source, note, activityArea);

  const controls = element('nav', '', { className: 'presentation-controls' });
  controls.setAttribute('aria-label', '슬라이드 이동');
  const previous = button('← 이전', () => show(current - 1));
  const next = button('다음 →', () => show(current + 1));
  const position = element('span', '', { className: 'presentation-position' });
  position.setAttribute('role', 'status');
  controls.append(previous, position, next);
  const chapters = slides.map(({ chapter }, index) => button(chapter, () => {
    if (slides.length > 1) show(index);
  }));
  contents.append(...chapters);
  if (visitorLabel) root.append(element('p', `방문 유형 · ${visitorLabel}`, { className: 'presentation-visitor' }));
  root.append(contents, slide, controls);
  controls.hidden = slides.length === 1;
  if (embedded) {
    const scroller = element('div', '', { className: 'booth-info-scroll', tabIndex: 0 });
    scroller.setAttribute('aria-label', '소개 자료');
    scroller.append(...root.childNodes);
    root.append(scroller, controls);
  }

  let current = 0;
  function startActivity() {
    activityArea.replaceChildren(activity.render({
      ...activityContext,
      returnToSlides() {
        show(current);
        activityArea.querySelector('button')?.focus();
      },
    }));
    activityArea.querySelector('input, select, button:not(:disabled)')?.focus();
  }

  function show(index, allowRefresh = true) {
    if (index < 0 || index >= slides.length) return;
    const data = slides[index];
    onView?.(data);
    if (allowRefresh && refreshForChapter?.(data.chapter)) return;
    current = index;
    heading.textContent = data.title;
    summary.textContent = data.summary;
    slide.classList.toggle('presentation-cardnews', data.layout === 'cardnews');
    slide.classList.toggle('presentation-faq', data.layout === 'faq');
    figure.hidden = !data.image;
    if (data.image) {
      picture.hidden = false;
      picture.alt = data.image.alt;
      picture.src = data.image.src;
      caption.textContent = data.image.caption ?? '';
    } else picture.removeAttribute('src');
    note.textContent = data.note ?? '';
    note.hidden = !data.note;
    points.replaceChildren(...data.points.map(({ title, text, source }) => {
      const point = element('li', '');
      point.append(element('strong', title), element('span', text));
      if (source) {
        const link = element('a', source.label, { href: source.url, target: '_blank', rel: 'noopener noreferrer', className: 'presentation-point-source' });
        point.append(link);
      }
      return point;
    }));
    points.hidden = data.points.length === 0;
    const hasEvent = data === eventSlide || Boolean(data.createActivity);
    activityArea.hidden = !hasEvent;
    root.dispose();
    activityArea.replaceChildren();
    if (hasEvent) {
      if (data.createActivity) {
        activityArea.append(data.createActivity(activityContext?.closeBooth));
      } else if (activity) {
        activityArea.append(button(activity.startLabel, startActivity, { className: 'primary' }));
      } else {
        activityArea.append(createLuckyDrawForm());
      }
    }
    slide.classList.toggle('presentation-event', hasEvent);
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
    if (embedded) root.querySelector('.booth-info-scroll').scrollTop = 0;
    else root.closest('dialog')?.scrollTo(0, 0);
  }
  show(Math.max(0, slides.findIndex(slide => slide.chapter === initialChapter)), false);
  return root;
}
