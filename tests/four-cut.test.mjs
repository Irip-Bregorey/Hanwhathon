import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import * as art from '../ai-expo/public/floors/1f/four-cut-frames.js';

const root = new URL('../ai-expo/public/floors/1f/', import.meta.url);
const html = readFileSync(new URL('four-cut.html', root), 'utf8');
const source = readFileSync(new URL('four-cut.js', root), 'utf8').replace(/^import .*\r?\n/, '');

function mockBooth() {
  const shots = [];
  const downloads = [];
  const permissions = [];
  const timers = new Map();
  let time = 0;
  let nextTimer = 0;
  let stopped = 0;
  let denied = false;
  let encode = true;

  function element(tag = 'div') {
    const listeners = new Map();
    const node = {
      children: [], hidden: false, checked: false, dataset: {}, textContent: '',
      style: { setProperty() {} },
      classList: { add() {}, remove() {}, toggle() {} },
      focus() {},
      remove() {},
      setAttribute() {},
      getAnimations: () => [],
      animate() {},
      replaceChildren(...items) { node.children = items; },
      append(...items) { node.children.push(...items); },
      querySelector() { return node.children[0].children[0]; },
      addEventListener(type, listener) { listeners.set(type, listener); },
      emit(type) { return listeners.get(type)?.(); },
      click() {
        if (tag === 'a') downloads.push(node.download);
        return node.emit('click');
      },
      getContext() {
        return new Proxy({}, {
          get(_, key) {
            if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
            if (key === 'drawImage') return (image, ...args) => {
              if (image === nodes.camera) shots.push({ photo: node, args });
              else if (node === nodes.preview || node === nodes['print-strip']) node.photos.push(image);
            };
            if (key === 'setTransform') return () => { node.photos = []; };
            return () => {};
          },
        });
      },
    };
    return node;
  }

  const nodes = Object.fromEntries([...html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"/g)].map(([, tag, id]) => [id, element(tag)]));
  const views = ['intro', 'shoot', 'printing', 'review', 'result'].map(id => Object.assign(nodes[id], { id, hidden: id !== 'intro' }));
  nodes.shots.children = Array.from({ length: 4 }, () => element());
  Object.assign(nodes.camera, { videoWidth: 1920, videoHeight: 1080, readyState: 4, play: async () => {} });
  Object.assign(nodes.preview, {
    width: 1200, height: 3600,
    toBlob(callback, type) {
      assert.equal(type, 'image/png');
      callback(encode ? new Blob(['png test'], { type }) : null);
    },
  });
  const document = Object.assign(element(), {
    body: Object.assign(element(), { dataset: { countdownSeconds: '3', idleResetSeconds: '180' } }),
    getElementById: id => nodes[id],
    querySelectorAll: () => views,
    createElement: element,
    fonts: { load: async () => [] },
  });
  const window = Object.assign(element(), { isSecureContext: true });
  const navigator = { mediaDevices: {
    async getUserMedia({ video }) {
      const mode = video.facingMode.exact ?? video.facingMode.ideal;
      permissions.push(mode);
      if (denied) throw Object.assign(new Error(), { name: 'NotAllowedError' });
      return {
        getTracks: () => [{ stop() { stopped++; } }],
        getVideoTracks: () => [{ getSettings: () => ({ facingMode: mode }), addEventListener() {} }],
      };
    },
    async enumerateDevices() { return [{ kind: 'videoinput' }, { kind: 'videoinput' }]; },
  } };

  runInNewContext(source, {
    ...art, document, window, navigator, URL, matchMedia: () => ({ matches: false }),
    performance: { now: () => time },
    setTimeout(callback, delay) {
      timers.set(++nextTimer, { callback, at: time + delay });
      return nextTimer;
    },
    clearTimeout(id) { timers.delete(id); },
  });

  return {
    nodes, shots, downloads, permissions, window, document,
    stopped: () => stopped,
    deny(value) { denied = value; },
    encode(value) { encode = value; },
    async settle() { for (let i = 0; i < 12; i++) await Promise.resolve(); },
    tick() {
      const [id, { callback, at }] = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      timers.delete(id);
      time = at;
      callback();
    },
  };
}

test('four ordered countdowns, print reveal, isolated retake and identical frame output', async () => {
  const booth = mockBooth();
  const { nodes, shots } = booth;
  nodes.start.click();
  await booth.settle();
  assert.deepEqual(booth.permissions, ['user']);
  nodes.switch.click();
  await booth.settle();
  assert.deepEqual(booth.permissions, ['user', 'environment']);
  nodes.capture.click();
  nodes.capture.click();
  for (let i = 0; i < 4; i++) {
    const display = nodes.countdown;
    assert.equal(display.textContent, '3');
    booth.tick();
    assert.equal(display.textContent, '2');
    booth.tick();
    assert.equal(display.textContent, '1');
    booth.tick();
    assert.equal(shots.length, i + 1);
    booth.tick();
  }
  const originals = shots.map(shot => shot.photo);
  assert.equal(new Set(originals).size, 4);
  assert.deepEqual(shots[0].args, [96, 0, 1728, 1080, 0, 0, 1056, 660]);
  assert.equal(booth.stopped(), 2);
  assert.equal(nodes.printing.hidden, false);
  assert.deepEqual(nodes['print-strip'].photos, originals);
  for (let count = 1; count <= 4; count++) {
    booth.tick();
    assert.equal(nodes['print-progress'].value, count);
  }
  booth.tick();
  assert.equal(nodes.result.hidden, false);
  nodes.restart.click();
  nodes['review-shots'].children[1].children[1].click();
  await booth.settle();
  nodes.capture.click();
  for (let i = 0; i < 4; i++) booth.tick();
  assert.equal(shots.length, 5);
  const revised = [originals[0], shots[4].photo, originals[2], originals[3]];
  nodes['review-done'].click();
  for (const card of nodes.frames.children) {
    card.children[0].emit('change');
    assert.deepEqual(nodes.preview.photos, revised);
  }
  assert.equal(nodes.frames.children.length, 3);
  assert.deepEqual([nodes.preview.width, nodes.preview.height], [1200, 3600]);
  booth.encode(false);
  await nodes.download.click();
  assert.match(nodes['save-status'].textContent, /다시 시도/);
  booth.encode(true);
  await nodes.download.click();
  assert.match(booth.downloads[0], /^HANWHA_FOURCUT_\d{8}_\d{6}\.png$/);
  nodes['result-home'].click();
  assert.equal(nodes.intro.hidden, false);
  assert.equal(nodes['review-shots'].children.length, 0);
  assert.equal(nodes.shots.children[0].children[0], '1');
});

test('permission denial, interrupt and backgrounding preserve only the current session', async () => {
  const booth = mockBooth();
  const { nodes } = booth;
  booth.deny(true);
  nodes.start.click();
  await booth.settle();
  assert.equal(nodes.retry.hidden, false);
  assert.match(nodes.status.textContent, /거부/);
  booth.deny(false);
  nodes.retry.click();
  await booth.settle();
  nodes.capture.click();
  nodes.stop.click();
  assert.equal(nodes.capture.disabled, false);
  assert.equal(booth.shots.length, 0);
  nodes.capture.click();
  booth.tick();
  booth.document.hidden = true;
  booth.document.emit('visibilitychange');
  assert.equal(booth.stopped(), 1);
  assert.equal(nodes.retry.hidden, false);
  assert.equal(nodes.countdown.textContent, '');
  booth.tick();
  assert.equal(nodes.intro.hidden, false);
});
