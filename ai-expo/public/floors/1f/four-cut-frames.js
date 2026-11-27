export const stripSize = { width: 1200, height: 3600 };
export const photoSize = { width: 1056, height: 660 };

// Set logo to the approved, same-origin artwork path for each background variant.
export const frames = [
  { id: 'classic', name: 'HANWHA CLASSIC', color: '#ffffff', accent: '#ff6a13', logo: null, x: 72, top: 300, step: 704 },
  { id: 'moment', name: 'HANWHA MOMENT', color: '#ff6a13', accent: '#fff0df', x: 72, top: 282, step: 702 },
  { id: 'future', name: 'HANWHA FUTURE', color: '#191d25', accent: '#ff7735', logo: null, x: 72, top: 304, step: 702 },
];

const marks = new Map();

export async function loadFrameMarks() {
  await Promise.all(frames.filter(frame => frame.logo).map(async frame => {
    const image = new Image();
    image.src = new URL(frame.logo, import.meta.url);
    try {
      await image.decode();
      if (image.naturalWidth && image.naturalHeight) marks.set(frame.id, image);
    } catch {
      // Keep the reserved space when a configured mark is unavailable.
    }
  }));
}

function mark(ctx, frame, x, y, width, height) {
  const image = marks.get(frame.id);
  if (!image) return;
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
}

function text(ctx, value, x, y, font, style, align = 'center') {
  ctx.fillStyle = style;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function line(ctx, color, x1, y1, x2, y2, width = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function classic(ctx, frame) {
  mark(ctx, frame, 420, 52, 360, 124);
  line(ctx, frame.accent, 550, 211, 650, 211, 7);
  text(ctx, 'HANWHA FOUR CUT', 600, 3295, '700 79px Pretendard, Arial, sans-serif', '#24201e');
  text(ctx, 'H A N W H A   U N I V E R S E', 600, 3380, '550 32px Pretendard, Arial, sans-serif', '#655952');
}

function moment(ctx, frame) {
  ctx.fillStyle = frame.accent;
  ctx.beginPath();
  ctx.ellipse(1060, 70, 330, 125, -.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 3570, 560, 232, .23, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'HANWHA MOMENT', 76, 170, 'italic 800 74px Pretendard, Arial, sans-serif', '#331a10', 'left');
  text(ctx, 'OUR MOMENT, OUR HANWHA', 600, 3290, 'italic 800 66px Pretendard, Arial, sans-serif', '#331a10');
  text(ctx, 'HANWHA FOUR CUT', 600, 3372, '750 36px Pretendard, Arial, sans-serif', '#331a10');
}

function future(ctx, frame) {
  for (let x = 48; x <= 1152; x += 48) {
    line(ctx, '#ffffff16', x, 44, x, 255, 1);
    line(ctx, '#ffffff16', x, 3110, x, 3548, 1);
  }
  for (let y = 3130; y <= 3548; y += 46) line(ctx, '#ffffff16', 48, y, 1152, y, 1);
  mark(ctx, frame, 815, 87, 290, 100);
  text(ctx, 'H A N W H A   F U T U R E', 72, 169, '600 48px Pretendard, Arial, sans-serif', '#fff', 'left');
  line(ctx, frame.accent, 72, 217, 252, 217, 5);
  line(ctx, '#ffffff55', 252, 217, 1128, 217, 2);
  text(ctx, 'CHALLENGE THE FUTURE', 72, 3310, '750 68px Pretendard, Arial, sans-serif', '#fff', 'left');
  text(ctx, 'HANWHA FOUR CUT  /  UNIVERSE', 72, 3390, '550 31px Pretendard, Arial, sans-serif', frame.accent, 'left');
}

const artwork = { classic, moment, future };

function sample(ctx, x, y, index) {
  const { width, height } = photoSize;
  const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, ['#edb59a', '#f8c5a0', '#d77852', '#f2ac7c'][index]);
  gradient.addColorStop(1, ['#9d4a36', '#aa492e', '#6c382e', '#7c4231'][index]);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.strokeStyle = '#fff4dc88';
  ctx.lineWidth = 5;
  for (let ring = 0; ring < 3; ring++) {
    ctx.beginPath();
    ctx.ellipse(x + width * .5, y + height * .5, 342 - ring * 50, 188 + ring * 26, index * .4 + ring * .2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStrip(canvas, frame, photos = []) {
  const { width, height } = stripSize;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  ctx.fillStyle = frame.color;
  ctx.fillRect(0, 0, width, height);
  artwork[frame.id](ctx, frame);
  for (let i = 0; i < 4; i++) {
    const y = frame.top + i * frame.step;
    const { x } = frame;
    if (frame.id === 'moment') {
      ctx.fillStyle = frame.accent;
      ctx.fillRect(x - 10, y - 10, photoSize.width + 20, photoSize.height + 20);
    }
    if (photos[i]) ctx.drawImage(photos[i], x, y, photoSize.width, photoSize.height);
    else sample(ctx, x, y, i);
    if (frame.id === 'future') {
      line(ctx, frame.accent, x - 15, y, x - 15, y + 55);
      line(ctx, frame.accent, x + photoSize.width + 15, y + photoSize.height - 55, x + photoSize.width + 15, y + photoSize.height);
    }
  }
}

export function cropPhoto(video, mirror, canvas) {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight || video.readyState < 2) return null;
  const { width, height } = photoSize;
  const ratio = width / height;
  const cropWidth = Math.min(videoWidth, videoHeight * ratio);
  const cropHeight = cropWidth / ratio;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, (videoWidth - cropWidth) / 2, (videoHeight - cropHeight) / 2,
    cropWidth, cropHeight, 0, 0, width, height);
  return canvas;
}

export function pngName(date = new Date()) {
  const year = date.getFullYear();
  const [month, day, hour, minute, second] = [
    date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds(),
  ].map(value => String(value).padStart(2, '0'));
  return `HANWHA_FOURCUT_${year}${month}${day}_${hour}${minute}${second}.png`;
}
