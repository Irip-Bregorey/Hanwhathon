import { button, element } from '../../exhibit.js';
import { getVisitorProfile, profileOptions } from '../../visitor-profile.js';
import './interview-page.css';

const base = import.meta.env.BASE_URL;
const stage = document.querySelector('#stage');
const message = document.querySelector('#message');
const report = text => { message.textContent = text; };
const stop = stream => stream?.getTracks().forEach(track => track.stop());
let releaseDevices = () => {};
let screen = 0;

async function api(path = '', options = {}) {
  const response = await fetch(base + 'api/interview' + path, {
    ...options,
    headers: { ...(options.method ? { 'x-expo-interview': '1' } : {}), ...options.headers },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || '요청을 완료하지 못했습니다.');
  return data;
}

function post(path, value) {
  return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
}

function show(...children) {
  releaseDevices();
  releaseDevices = () => {};
  screen += 1;
  stage.replaceChildren(...children);
  report('');
}

function date(value) {
  return new Date(value).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
}

function action(label, operation, primary = false) {
  return button(label, async event => {
    const control = event.currentTarget;
    const current = screen;
    control.disabled = true;
    try { await operation(); }
    catch (error) { if (screen === current) report(error.message || '다시 시도해 주세요.'); }
    finally { control.disabled = false; }
  }, { className: primary ? 'primary' : '' });
}

async function startInterview(restartId) {
  const role = getVisitorProfile().roles.map(id => profileOptions.roles[id]).join(' · ');
  report('첫 질문을 준비 중입니다.');
  return post('', { role, restartId });
}

function restartButton(session) {
  return action('면접 새로 시작', async () => {
    if (!session.result && !window.confirm('진행 중인 면접의 답변과 진행 상태를 초기화하고 새 면접을 시작할까요?')) return;
    const at = screen;
    releaseDevices();
    stage.inert = true;
    try {
      const started = await startInterview(session.id);
      if (at === screen) renderSession(started);
    } finally {
      stage.inert = false;
      if (at === screen) stage.querySelector('.interview-footer button:last-child')?.focus();
    }
  });
}

function interviewFooter(...buttons) {
  const footer = element('footer', '', { className: 'actions interview-footer' });
  footer.append(...buttons);
  return footer;
}

function historyPage(data) {
  const history = element('section');
  history.append(element('h2', '저장된 결과'));
  if (!data.history.length) history.append(element('p', '완료된 면접이 없습니다.'));
  for (const item of data.history) history.append(action(date(item.created) + ' · ' + (item.role || '직무 미지정'), async () => {
    resultPage(await api('/' + item.id), !data.active && item.id === data.latest?.id);
  }));
  show(history, interviewFooter(action('면접으로 돌아가기', () => load(), true)));
}

function renderSession(session, previousCamera) {
  if (session.result) return resultPage(session);
  const number = session.turns.length;
  const current = session.turns.at(-1);
  const question = element('div', '', { className: 'question' });
  question.append(element('p', (session.mode === 'practice' ? '기본 연습' : 'AI 면접관') + ' · ' + number + ' / 5'),
    element('h2', current.question, { tabIndex: -1 }));
  const lastFeedback = session.turns[number - 2]?.feedback;

  const preview = element('div', '', { className: 'preview' });
  const video = element('video');
  video.autoplay = video.muted = video.playsInline = video.hidden = true;
  let camera, microphone, recorder, timeout, captureVersion = 0, cameraVersion = 0;
  const status = element('span', '', { role: 'status' });
  const cameraToggle = action('카메라 켜기', async () => {
    if (camera) return releaseCamera();
    const version = ++cameraVersion;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (version !== cameraVersion) return stop(stream);
      camera = stream;
      video.srcObject = stream;
      video.hidden = false;
      cameraToggle.textContent = '카메라 끄기';
    } catch {
      if (version === cameraVersion) report('카메라를 사용할 수 없습니다. 면접은 계속 진행할 수 있습니다.');
    }
  });
  function releaseCamera() {
    cameraVersion += 1;
    stop(camera);
    camera = undefined;
    video.srcObject = null;
    video.hidden = true;
    cameraToggle.textContent = '카메라 켜기';
  }
  preview.append(video, cameraToggle);

  const field = element('textarea', '', { rows: 5, maxLength: 4000, placeholder: '직접 입력하거나 변환된 답변을 확인하고 수정하세요.' });
  const label = element('label', '제출할 답변');
  label.append(field);
  let audioPending = false;
  let submitting = false;

  function refreshControls() {
    begin.disabled = audioPending || submitting || Boolean(recorder);
    finish.disabled = !recorder || audioPending;
    submit.disabled = submitting || audioPending || Boolean(recorder);
    field.readOnly = submitting;
    restart.disabled = submitting;
  }

  async function startRecording() {
    const version = ++captureVersion;
    audioPending = true;
    refreshControls();
    report('');
    status.textContent = '마이크 권한을 확인하는 중입니다.';
    try {
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(type => globalThis.MediaRecorder?.isTypeSupported(type));
      if (!mimeType) throw new Error('이 브라우저에서 녹음할 수 없습니다.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (version !== captureVersion) return stop(stream);
      microphone = stream;
      const chunks = [];
      const recording = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64000 });
      recording.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recording.onerror = () => {
        if (version !== captureVersion) return;
        releaseAudio();
        report('녹음에 실패했습니다. 다시 녹음하거나 텍스트로 답해 주세요.');
      };
      recording.onstop = async () => {
        if (version !== captureVersion) return;
        try {
          const type = recording.mimeType.split(';')[0];
          const { transcript } = await api('/' + session.id + '/transcribe', {
            method: 'POST', headers: { 'Content-Type': type }, body: new Blob(chunks, { type }),
          });
          if (version !== captureVersion) return;
          field.value = transcript;
          field.focus();
          status.textContent = '변환이 끝났습니다. 답변을 확인하고 수정한 뒤 제출하세요.';
        } catch (error) {
          if (version === captureVersion) {
            status.textContent = '';
            report(error.message || '음성 변환에 실패했습니다. 텍스트로 답해 주세요.');
          }
        } finally {
          if (version === captureVersion) {
            audioPending = false;
            refreshControls();
          }
        }
      };
      recording.start();
      recorder = recording;
      const started = Date.now();
      status.textContent = '녹음 중 · 0초';
      timeout = setInterval(() => {
        const elapsed = Math.floor((Date.now() - started) / 1000);
        status.textContent = '녹음 중 · ' + elapsed + '초';
        if (elapsed >= 180) finishRecording();
      }, 250);
    } catch {
      if (version !== captureVersion) return;
      stop(microphone);
      microphone = undefined;
      status.textContent = '';
      report('마이크 권한을 사용할 수 없거나 녹음을 시작하지 못했습니다. 텍스트로 답해 주세요.');
    } finally {
      if (version === captureVersion) {
        audioPending = false;
        refreshControls();
      }
    }
  }

  function finishRecording() {
    if (!recorder) return;
    audioPending = true;
    clearInterval(timeout);
    recorder.stop();
    recorder = undefined;
    stop(microphone);
    microphone = undefined;
    status.textContent = '한국어 텍스트로 변환 중입니다.';
    refreshControls();
  }

  function releaseAudio() {
    captureVersion += 1;
    clearInterval(timeout);
    if (recorder?.state === 'recording') recorder.stop();
    recorder = undefined;
    stop(microphone);
    microphone = undefined;
    audioPending = false;
    status.textContent = '';
    refreshControls();
  }

  const begin = button('녹음 시작', startRecording);
  const finish = button('답변 완료', finishRecording);
  const submit = button('답변 제출', async () => {
    const answer = field.value.trim();
    if (!answer) { report('답변을 입력해 주세요.'); field.focus(); return; }
    submitting = true;
    refreshControls();
    report('답변을 제출하고 피드백을 준비 중입니다.');
    const at = screen;
    try {
      const saved = await post('/' + session.id + '/answer', { number, answer });
      if (at !== screen) return;
      if (saved.result) resultPage(saved);
      else {
        // Keep the local camera preview while advancing to the next question.
        const stream = camera;
        camera = undefined;
        renderSession(saved, stream);
      }
      if (saved.notice) report(saved.notice);
    } catch (error) {
      if (at === screen) report(error.message);
    } finally {
      submitting = false;
      refreshControls();
    }
  }, { className: 'primary' });
  const controls = element('div', '', { className: 'actions' });
  controls.append(begin, finish, status);
  const answers = element('div', '', { className: 'answers' });
  answers.append(element('p', '녹음은 한국어 텍스트 변환을 위해 OpenAI로 전송되며 앱에 저장되지 않습니다. 제출한 답변은 면접 기록에 저장되고 AI 피드백에 사용됩니다.', { className: 'privacy-note' }), controls, label, submit);
  preview.append(element('small', '카메라는 내 화면에만 표시됩니다.'));
  const restart = restartButton(session);
  refreshControls();
  show(...(lastFeedback ? [element('p', '직전 답변 피드백 · ' + lastFeedback)] : []),
    question, answers, preview, interviewFooter(action('저장된 결과', () => load('history')), restart));
  releaseDevices = () => { releaseCamera(); releaseAudio(); };
  if (previousCamera) {
    camera = previousCamera;
    video.srcObject = camera;
    video.hidden = false;
    cameraToggle.textContent = '카메라 끄기';
  }
  question.querySelector('h2').focus();
}

function resultPage(session, isCurrent = true) {
  const { result } = session;
  const children = [element('h2', '면접 완료 · 5 / 5', { tabIndex: -1 }),
    element('p', date(session.created) + ' · ' + (session.profile.role || '직무 미지정')),
    ...(session.mode === 'practice' ? [element('p', '기본 연습 모드 결과')] : []),
    element('p', result.summary, { className: 'result-text' })];
  for (const [label, items] of [['강점', result.strengths], ['개선점', result.improvements]]) {
    children.push(element('h3', label));
    for (const item of items) {
      children.push(element('p', item.comment), element('blockquote', item.number + '번 답변 · “' + item.quote + '”'));
      if (item.example) children.push(element('p', '보완 예시 · ' + item.example));
    }
  }
  for (const [index, turn] of session.turns.entries()) {
    const details = element('details');
    details.append(element('summary', (index + 1) + '번 · ' + turn.question), element('p', turn.answer), element('p', turn.feedback));
    children.push(details);
  }
  children.push(action('한글 PDF 다운로드', async () => {
    report('PDF를 만드는 중입니다.');
    const [{ createInterviewPdf }, response] = await Promise.all([
      import('./interview-pdf.js'), fetch(base + 'fonts/NanumGothic-Regular.ttf'),
    ]);
    if (!response.ok) throw new Error('한글 글꼴을 불러오지 못했습니다.');
    const bytes = await createInterviewPdf(session, await response.arrayBuffer());
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const day = new Date(session.created).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
    const link = element('a', '', { href: url, download: '면접부스-' + day + '.pdf' });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    report('PDF 다운로드를 시작했습니다.');
  }, true), interviewFooter(action('저장된 결과', () => load('history')),
    isCurrent ? restartButton(session) : action('현재 면접으로 돌아가기', () => load())));
  show(...children);
  stage.querySelector('h2').focus();
}

async function load(destination = 'start') {
  show();
  const at = screen;
  report('면접 기록을 불러오는 중입니다.');
  try {
    const data = await api();
    if (screen !== at) return;
    if (destination === 'history') return historyPage(data);
    const session = data.active ?? (data.latest ? await api('/' + data.latest.id) : await startInterview());
    if (screen === at) renderSession(session);
  } catch (error) {
    if (screen !== at) return;
    show(action('다시 시도', () => load(destination)), action('저장된 결과', () => load('history')));
    report(error.message || '면접 서버에 연결하지 못했습니다.');
  }
}

window.addEventListener('pagehide', () => releaseDevices());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseDevices();
});
load();
