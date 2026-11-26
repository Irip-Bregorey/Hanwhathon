import * as THREE from 'three';

const countdown = 3;
const flightTime = 4.5;
const end = countdown + flightTime + 1;

export function createLaunchShow({ x, z, updateVehicle }) {
  const panel = document.createElement('section');
  panel.setAttribute('aria-label', '우주 발사쇼');
  panel.style.cssText = 'position:fixed;z-index:5;right:16px;bottom:max(20px,env(safe-area-inset-bottom));max-width:calc(100vw - 32px);padding:12px 16px;border:1px solid #f2a27c;border-radius:12px;background:#241b34;color:#fff1e4;text-align:center';
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'font-size:1.4rem;font-weight:800';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '카운트다운 시작';
  button.style.cssText = 'min-height:44px;padding:8px 16px;background:#ffae83;color:#251726;border:0;border-radius:8px;font-weight:800;cursor:pointer';
  panel.append(status, button);

  let started;
  let now = 0;
  let automaticFrom = 0;
  let calm = false;
  const closePosition = new THREE.Vector3();
  const target = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);

  button.onclick = () => {
    started ??= now;
    button.hidden = true;
  };

  function leave() {
    started = undefined;
    panel.remove();
  }

  return {
    update(elapsed, reduceMotion) {
      now = elapsed;
      calm = reduceMotion;
      if (started !== undefined && now - started >= end) {
        started = undefined;
        automaticFrom = now;
      }
      const manual = started === undefined ? null : now - started;
      const cycle = manual === null ? (calm ? 4.75 : (now - automaticFrom) % 13.5)
        : Math.max(0, manual - countdown) + (manual >= countdown ? 3.4 : 0);
      updateVehicle(cycle, now, calm);
    },
    view(camera, position, active) {
      if (!active) { leave(); return; }
      const near = Math.hypot(Math.max(0, Math.abs(position.x - x) - 3),
        Math.max(0, Math.abs(position.z - z) - 2.95)) <= 2.2;
      if (!near && started === undefined) { panel.remove(); return; }
      if (!panel.isConnected) document.querySelector('main').append(panel);
      const elapsed = started === undefined ? null : now - started;
      button.hidden = elapsed !== null;
      const message = elapsed === null ? '' : elapsed < countdown ? String(Math.ceil(countdown - elapsed))
        : elapsed < countdown + flightTime ? '발사!' : '발사쇼 완료';
      if (status.textContent !== message) status.textContent = message;
      if (elapsed === null || calm) return;

      const flight = THREE.MathUtils.clamp((elapsed - countdown) / flightTime, 0, 1);
      const height = 18 * flight ** 1.38;
      const blend = THREE.MathUtils.smoothstep(elapsed, 0, .6)
        * (1 - THREE.MathUtils.smoothstep(elapsed, countdown + flightTime - .25, end));
      closePosition.set(x + 7.6, 3.1 + height * .73, z + 3.3);
      target.set(x - 1.9 * flight, 2.5 + height, z);
      matrix.lookAt(closePosition, target, up);
      rotation.setFromRotationMatrix(matrix);
      camera.position.lerp(closePosition, blend);
      camera.quaternion.slerp(rotation, blend);
      camera.updateMatrixWorld();
    },
    leave,
  };
}
