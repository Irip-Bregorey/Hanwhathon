import { button, element } from '../../exhibit.js';
if (import.meta.env) void import('./activity.css');

export function createActivity(onReturn, init) {
  const root = element('section', '', { className: 'tech-activity' });
  function start() {
    root.replaceChildren();
    const controls = element('div', '', { className: 'tech-controls' });
    const status = element('p', '');
    status.setAttribute('role', 'status');
    const grid = element('div', '', { className: 'tech-grid' });
    const reset = button('다시 시작', start);
    root.append(grid, controls, status, reset, button('부스로 돌아가기', onReturn));
    const complete = (result) => {
      controls.querySelectorAll('button').forEach(control => { control.disabled = true; });
      status.textContent = result;
      reset.focus();
    };
    init({ grid, controls, status, complete });
    controls.querySelector('button').focus();
  }
  root.append(button('체험 시작', start, { className: 'primary' }));
  return root;
}

export function createDockActivity(onReturn) {
  return createActivity(onReturn, ({ grid, controls, status, complete }) => {
    const tiles = ['출발', '상자 A', '통행 금지', '적재대', '상자 B', '통로', '통로', '통로', '통로', '통로', '통행 금지', '통로'];
    const boxes = new Set([1, 4]);
    let position = 0;
    let carrying = false;
    let delivered = 0;

    function render(message) {
      grid.replaceChildren(...tiles.map((tile, index) => {
        const label = index === 1 || index === 4 ? (boxes.has(index) ? tile : '빈 작업대') : tile;
        const cell = element('span', position === index ? '로봇 · ' + label : label);
        cell.dataset.active = position === index;
        cell.dataset.blocked = tile === '통행 금지';
        return cell;
      }));
      status.textContent = '적재 ' + delivered + '/2 · ' + (carrying ? '상자 운반 중 · ' : '') + message;
    }
    function move(dx, dy) {
      const x = position % 4 + dx;
      const y = Math.floor(position / 4) + dy;
      const next = y * 4 + x;
      if (x < 0 || x > 3 || y < 0 || y > 2) return render('격자 끝입니다.');
      if (tiles[next] === '통행 금지') return render((y + 1) + '행 ' + (x + 1) + '열은 통행 금지입니다.');
      position = next;
      render('한 칸 이동했습니다.');
    }
    controls.append(
      button('↑ 위', () => move(0, -1)),
      button('← 왼쪽', () => move(-1, 0)),
      button('↓ 아래', () => move(0, 1)),
      button('→ 오른쪽', () => move(1, 0)),
      button('집기', () => {
        if (carrying || !boxes.delete(position)) return render('빈손으로 상자가 있는 작업대에 서세요.');
        carrying = true;
        render('상자를 집었습니다.');
      }),
      button('놓기', () => {
        if (!carrying || position !== 3) return render('상자를 운반해 적재대에서 내려놓으세요.');
        carrying = false;
        delivered += 1;
        render('상자를 내려놓았습니다.');
        if (delivered === 2) complete('완료 · 상자 2개를 적재했습니다. 물류 자동화에서는 집기와 놓기 순서, 작업자 통행 공간을 함께 고려합니다.');
      }),
    );
    render('두 상자를 적재대로 옮기세요.');
  });
}

export function createViewActivity(onReturn) {
  return createActivity(onReturn, ({ grid, controls, status, complete }) => {
    const zones = ['입구', '전시물 A', '전시물 B', '휴게 구역'];
    let direction = 3;
    function render() {
      const visible = [direction, (direction + 1) % zones.length, (direction + 2) % zones.length];
      grid.replaceChildren(...zones.map((zone, index) => {
        const cell = element('span', zone + (visible.includes(index) ? ' · 시야 안' : ' · 시야 밖'));
        cell.dataset.active = visible.includes(index);
        return cell;
      }));
      status.textContent = '현재 방향 · ' + zones[direction] + '부터 세 구역이 보입니다.';
    }
    function rotate(step) {
      direction = (direction + step + zones.length) % zones.length;
      render();
    }
    controls.append(button('↶ 왼쪽 회전', () => rotate(-1)), button('↷ 오른쪽 회전', () => rotate(1)),
      button('시야 확인', () => {
        if (direction === 0) {
          complete('완료 · 입구와 전시물 두 곳을 확인했습니다. 카메라의 방향과 시야각이 관제 화면에 들어오는 범위를 결정합니다.');
        } else {
          status.textContent = '시야 밖에 있는 목표 구역을 확인한 뒤 카메라를 돌려보세요.';
        }
      }));
    render();
  });
}
