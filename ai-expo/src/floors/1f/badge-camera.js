import { button, element } from '../../exhibit.js';

const cameraErrors = {
  NotAllowedError: '카메라 권한을 사용할 수 없습니다. 브라우저 설정에서 허용하거나 아바타를 선택하세요.',
  NotFoundError: '사용할 카메라를 찾지 못했습니다. 아바타로 체험할 수 있습니다.',
  NotReadableError: '카메라를 열 수 없습니다. 다른 앱에서 사용 중인지 확인하거나 아바타를 선택하세요.',
};

export function createBadgeCamera(area, onPortrait) {
  const video = element('video', '', {
    className: 'badge-camera-video', muted: true, playsInline: true, hidden: true,
  });
  video.setAttribute('aria-label', '촬영 전 카메라 미리보기');
  const status = element('p', '', { className: 'badge-status' });
  status.setAttribute('role', 'status');
  const open = button('카메라 켜기', start);
  const capture = button('사진 찍기', takePhoto, { disabled: true, hidden: true, className: 'primary' });
  const cancel = button('카메라 끄기', () => {
    stop();
    status.textContent = '카메라를 껐습니다.';
    open.focus();
  }, { hidden: true });
  const clear = button('아바타로 바꾸기', () => {
    reset();
    open.focus();
  }, { hidden: true });
  const controls = element('div', '', { className: 'lobby-actions' });
  controls.append(open, capture, cancel, clear);
  const root = element('section', '', { className: 'badge-camera' });
  root.setAttribute('aria-label', '사원증 사진');
  root.append(video, controls, status);
  let request;
  let stream;
  let observer;

  function stop() {
    request?.abort();
    request = null;
    observer?.disconnect();
    observer = null;
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    video.hidden = capture.hidden = cancel.hidden = true;
    capture.disabled = true;
    open.hidden = false;
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = '카메라는 HTTPS 또는 로컬 주소에서 사용할 수 있습니다. 아바타로도 계속할 수 있습니다.';
      return;
    }
    const dialog = area.closest('dialog');
    const pending = new AbortController();
    request = pending;
    open.hidden = true;
    cancel.hidden = false;
    status.textContent = '카메라 권한을 기다리고 있습니다.';
    observer = new MutationObserver(() => {
      if (!area.isConnected || (dialog && !dialog.open)) stop();
    });
    observer.observe(dialog ?? document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    window.addEventListener('pagehide', stop, { signal: pending.signal });
    try {
      const granted = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      if (pending.signal.aborted) {
        granted.getTracks().forEach(track => track.stop());
        return;
      }
      stream = granted;
      for (const track of stream.getVideoTracks()) {
        track.addEventListener('ended', () => {
          stop();
          status.textContent = '카메라 연결이 끊겼습니다. 다시 켜거나 아바타를 선택하세요.';
        }, { signal: pending.signal });
      }
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      if (pending.signal.aborted) return;
      capture.hidden = capture.disabled = false;
      status.textContent = '얼굴을 가운데에 맞추고 사진을 찍으세요.';
      capture.focus();
    } catch (error) {
      if (pending.signal.aborted) return;
      stop();
      status.textContent = cameraErrors[error.name] ?? '촬영을 시작하지 못했습니다. 다시 시도하거나 아바타를 선택하세요.';
      open.focus();
    }
  }

  function takePhoto() {
    const { videoWidth, videoHeight } = video;
    if (!videoWidth || !videoHeight) return;
    const photo = element('canvas', '', { width: 476, height: 566 });
    const draw = photo.getContext('2d');
    const scale = Math.max(photo.width / videoWidth, photo.height / videoHeight);
    const width = videoWidth * scale;
    const height = videoHeight * scale;
    draw.translate(photo.width, 0);
    draw.scale(-1, 1);
    draw.drawImage(video, (photo.width - width) / 2, (photo.height - height) / 2, width, height);
    stop();
    open.textContent = '다시 촬영';
    clear.hidden = false;
    status.textContent = '사진이 카드 미리보기에 들어갔습니다.';
    onPortrait(photo);
    open.focus();
  }

  function reset() {
    stop();
    open.textContent = '카메라 켜기';
    clear.hidden = true;
    status.textContent = '';
    onPortrait(null);
  }

  return { root, stop, reset };
}
