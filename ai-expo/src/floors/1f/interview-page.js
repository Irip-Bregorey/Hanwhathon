import { button, element } from '../../exhibit.js';
import { getVisitorProfile, profileOptions } from '../../visitor-profile.js';
import './interview-page.css';

import { reportTitle, reportHeadings, practiceTasks, feedbackParts, evaluationParts } from './interview-report.js';

if (window.parent !== window) {
  function returnToFloor() { window.parent.postMessage('interview:return', location.origin); }
  document.querySelector('#lobby').addEventListener('click', event => {
    event.preventDefault();
    returnToFloor();
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) returnToFloor();
  });
}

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
  return new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'medium' });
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

function deleteButton(item, iconOnly = false) {
  const control = button(iconOnly ? '🗑' : '보고서 삭제', () => {
    const dialog = element('dialog', '', { className: 'delete-confirm', ariaLabel: '보고서 삭제 확인' });
    const cancel = button('취소', () => dialog.close());
    const confirm = action('삭제', async () => {
      cancel.disabled = true;
      try {
        await api('/' + item.id, { method: 'DELETE' });
      } catch (error) {
        errorText.textContent = error.message + ' 삭제 버튼을 눌러 다시 시도하세요.';
        return;
      } finally { cancel.disabled = false; }
      dialog.close();
      await load('history');
    });
    const errorText = element('p', '', { role: 'alert' });
    dialog.append(element('h2', '보고서를 삭제할까요?'),
      element('p', date(item.completedAt || item.created) + ' · ' + (item.role || item.profile?.role || '직무 미지정')),
      errorText, cancel, confirm);
    dialog.addEventListener('cancel', event => { if (confirm.disabled) event.preventDefault(); });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
  }, { ariaLabel: '보고서 삭제', className: iconOnly ? 'trash' : '' });
  return control;
}

function historyPage(data) {
  const history = element('section');
  history.append(element('h2', '저장된 결과'));
  if (!data.history.length) history.append(element('p', '저장된 면접 결과가 없습니다'));
  const list = element('ol', '', { className: 'history-list' });
  data.history.forEach((item, index) => {
    const row = element('li');
    const open = action((index + 1) + '. ' + date(item.completedAt || item.created) + ' · ' + (item.role || '직무 미지정'), async () => {
      resultPage(await api('/' + item.id), !data.active && item.id === data.latest?.id);
    });
    row.append(open, deleteButton(item, true));
    list.append(row);
  });
  history.append(list);
  show(history, interviewFooter(action('면접으로 돌아가기', () => load(), true)));
}

function renderSession(session, previousCamera) {
  if (session.result) return resultPage(session);
  if (session.turns.length === 5 && session.turns[4].answer) {
    const retry = action('보고서 다시 생성', async () => {
      report('저장된 답변으로 보고서를 생성하는 중입니다.');
      const saved = await post('/' + session.id + '/report', {});
      resultPage(saved);
    }, true);
    show(element('h2', '보고서 생성 대기'), element('p', '5번 답변까지 저장되었습니다.'),
      retry, interviewFooter(action('저장본 다시 불러오기', () => load()), restartButton(session)));
    return;
  }
  const number = session.turns.length;
  const current = session.turns.at(-1);
  const question = element('div', '', { className: 'question' });
  question.append(element('p', (session.mode === 'practice' ? '기본 연습' : 'AI 면접관') + ' · ' + number + ' / 5'),
    element('h2', current.question, { tabIndex: -1 }));
  if (session.mode === 'practice') question.append(element('small', session.practiceReason === 'missing_key'
    ? '서버에 AI 키가 설정되지 않아 기본 연습 질문을 사용합니다.'
    : '이 면접은 기본 연습 모드에서 시작했습니다.'));
  const lastFeedback = feedbackParts(session.turns[number - 2]?.feedback, '핵심 평가');
  const previous = element('section', '', { className: 'previous-feedback' });
  previous.append(element('h3', '직전 답변 피드백'), element('small', (number - 1) + '번 답변'));
  appendFeedback(previous, lastFeedback);

  const preview = element('div', '', { className: 'preview' });
  const video = element('video');
  video.autoplay = video.muted = video.playsInline = video.hidden = true;
  let camera, microphone, recorder, timeout, captureVersion = 0, cameraVersion = 0;
  const recordingError = element('p', '', { className: 'recording-error', role: 'alert', hidden: true });
  const reportRecording = text => { recordingError.textContent = text; recordingError.hidden = !text; };
  const status = element('span', '', { role: 'status' });
  const cameraToggle = action('카메라 켜기', async () => {
    reportRecording('');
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
      if (version === cameraVersion) reportRecording('카메라를 사용할 수 없습니다. 면접은 계속 진행할 수 있습니다.');
    }
  });
  cameraToggle.classList.add('camera-toggle');
  function releaseCamera() {
    cameraVersion += 1;
    stop(camera);
    camera = undefined;
    video.srcObject = null;
    video.hidden = true;
    cameraToggle.textContent = '카메라 켜기';
  }
  preview.append(video, element('small', '카메라는 내 화면에만 표시됩니다.'));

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
    reportRecording('');
    status.textContent = '마이크 권한을 확인하는 중입니다.';
    try {
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(type => globalThis.MediaRecorder?.isTypeSupported(type));
      if (!globalThis.MediaRecorder) throw new Error('이 브라우저에서 녹음할 수 없습니다.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (version !== captureVersion) return stop(stream);
      microphone = stream;
      const chunks = [];
      const recording = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 });
      recording.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recording.onerror = () => {
        if (version !== captureVersion) return;
        releaseAudio();
        reportRecording('녹음에 실패했습니다. 다시 녹음하거나 텍스트로 답해 주세요.');
      };
      recording.onstop = async () => {
        stop(stream);
        if (microphone === stream) microphone = undefined;
        if (version !== captureVersion) return;
        try {
          const type = (recording.mimeType || chunks[0]?.type || '').split(';')[0];
          if (!chunks.length) throw new Error('녹음이 비어 있습니다. 다시 녹음해 주세요.');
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
            reportRecording(error.message || '음성 변환에 실패했습니다. 텍스트로 답해 주세요.');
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
      reportRecording('마이크 권한을 사용할 수 없거나 녹음을 시작하지 못했습니다. 텍스트로 답해 주세요.');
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
    if (!answer) { reportRecording('답변을 입력해 주세요.'); field.focus(); return; }
    submitting = true;
    reportRecording('');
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
      if (at === screen) {
        if (number === 5) {
          const saved = await api('/' + session.id).catch(() => null);
          if (at !== screen) return;
          if (saved?.turns[4]?.answer) {
            renderSession(saved);
            if (!saved.result) report(error.message);
            return;
          }
        }
        report('');
        reportRecording(error.message + ' 입력한 답변을 유지했습니다. 다시 시도해 주세요.');
        submit.textContent = number === 5 ? '보고서 생성 다시 시도' : '답변 제출 다시 시도';
      }
    } finally {
      submitting = false;
      refreshControls();
    }
  }, { className: 'primary' });
  const controls = element('div', '', { className: 'actions' });
  controls.append(begin, cameraToggle, finish, status);
  const answers = element('div', '', { className: 'answers' });
  answers.append(element('p', '녹음은 한국어 텍스트 변환을 위해 OpenAI로 전송되며 앱에 저장되지 않습니다. 제출한 답변은 면접 기록에 저장되고 AI 피드백에 사용됩니다.', { className: 'privacy-note' }), controls, recordingError, preview, label, submit);
  const restart = restartButton(session);
  refreshControls();
  show(...(lastFeedback.length ? [previous] : []),
    question, answers, interviewFooter(action('저장된 결과', () => load('history')), restart));
  releaseDevices = () => { releaseCamera(); releaseAudio(); };
  if (previousCamera) {
    camera = previousCamera;
    video.srcObject = camera;
    video.hidden = false;
    cameraToggle.textContent = '카메라 끄기';
  }
  question.querySelector('h2').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function appendFeedback(parent, parts) {
  for (const [label, value] of parts) {
    const block = element(label.endsWith('근거') ? 'blockquote' : 'div', '', { className: 'feedback-block' });
    block.append(element('strong', label), element('p', value));
    parent.append(block);
  }
}

function resultPage(session, isCurrent = true) {
  const { result } = session;
  const header = element('header', '', { className: 'report-head' });
  header.append(element('h2', reportTitle, { tabIndex: -1 }),
    element('p', [date(session.created), session.profile.role || '직무 미지정',
      session.turns.length + '문항 완료', session.mode === 'practice' ? '기본 연습' : 'AI 면접'].join(' · ')));
  const grid = element('div', '', { className: 'report-grid' });
  const sections = reportHeadings.map(title => {
    const section = element('section');
    section.append(element('h3', title));
    grid.append(section);
    return section;
  });
  appendFeedback(sections[0], [['핵심 내용', result.summary]]);
  [result.strengths, result.improvements].forEach((items, index) => {
    for (const item of items) {
      const card = element('article');
      card.append(element('h4', item.title || item.number + '번 답변 평가'));
      appendFeedback(card, evaluationParts(item, session.turns));
      sections[index + 1].append(card);
    }
  });
  const tasks = element('ul');
  for (const task of practiceTasks(result)) tasks.append(element('li', task));
  sections[3].append(tasks);
  for (const [index, turn] of session.turns.entries()) {
    if (!turn.feedback) continue;
    const details = element('details');
    details.append(element('summary', (index + 1) + '번 질문별 피드백'), element('p', (index + 1) + '번 질문 · ' + turn.question));
    appendFeedback(details, [...feedbackParts(turn.feedback), [(index + 1) + '번 답변 근거', turn.answer]]);
    sections[3].append(details);
  }
  header.append(action('PDF 다운로드', async () => {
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
  }, true));
  show(header, grid, interviewFooter(deleteButton(session), action('저장된 결과', () => load('history')),
    isCurrent ? restartButton(session) : action('현재 면접으로 돌아가기', () => load())));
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
