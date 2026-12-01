const countdown = 3;
const flightTime = 4.5;
const end = countdown + flightTime + 1;

export function createLaunchShow({ x, z, updateVehicle }) {
  const panel = document.createElement('section');
  panel.className = 'roof-launch-prompt';
  panel.setAttribute('aria-label', '우주 발사 관람');
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '우주 발사 카운트다운 보기';
  panel.append(status, button);

  let started;
  let now = 0;
  button.onclick = () => {
    started ??= now;
    button.hidden = true;
  };

  function leave() {
    started = undefined;
    updateVehicle(0, now, true);
    panel.remove();
  }

  return {
    update(elapsed, reduceMotion) {
      now = elapsed;
      if (started !== undefined && now - started >= end) started = undefined;
      const time = started === undefined ? 0 : now - started;
      const cycle = time < countdown ? 0 : 3.4 + time - countdown;
      updateVehicle(cycle, now, reduceMotion);
    },
    view(camera, position, active, seat) {
      if (!active || !seat) {
        if (panel.isConnected || started !== undefined) leave();
        return false;
      }
      if (!panel.isConnected) document.querySelector('main').append(panel);
      const elapsed = started === undefined ? null : now - started;
      button.hidden = elapsed !== null;
      const message = elapsed === null ? '' : elapsed < countdown
        ? String(Math.ceil(countdown - elapsed))
        : elapsed < countdown + flightTime ? '발사!' : '관람 완료';
      if (status.textContent !== message) status.textContent = message;
      if (elapsed === null) return false;

      const flight = Math.min(1, Math.max(0, (elapsed - countdown) / flightTime));
      camera.position.set(seat.x, position.y + 1.2, seat.z);
      camera.lookAt(x - 1.9 * flight, 2.5 + 18 * flight ** 1.38, z);
      camera.updateMatrixWorld();
      return true;
    },
    leave,
  };
}
