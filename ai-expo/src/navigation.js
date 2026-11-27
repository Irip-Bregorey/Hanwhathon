// Shared by the player and ambient visitors; all segments respect the caller's
// floor boundary and collision predicate, including the 1F connecting passage.
export function clearWalkPath(from, to, canMove) {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .15));
  for (let step = 1; step <= steps; step++) {
    if (!canMove(from.x + (to.x - from.x) * step / steps, from.z + (to.z - from.z) * step / steps)) return false;
  }
  return true;
}

export function findWalkRoute(start, goal, canMove) {
  if (!canMove(goal.x, goal.z)) return [];
  if (clearWalkPath(start, goal, canMove)) return [{ ...goal }];
  const origin = { x: start.x, z: start.z, column: 0, row: 0 };
  const queue = [origin];
  const visited = new Set(['0,0']);
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    if (Math.hypot(current.x - goal.x, current.z - goal.z) <= 1 && clearWalkPath(current, goal, canMove)) {
      const path = [{ ...goal }];
      for (let node = current; node.parent; node = node.parent) path.push({ x: node.x, z: node.z });
      return path.reverse();
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const column = current.column + dx, row = current.row + dz;
      const key = column + ',' + row;
      if (visited.has(key)) continue;
      const next = { column, row, x: origin.x + column * .5, z: origin.z + row * .5, parent: current };
      if (clearWalkPath(current, next, canMove)) { visited.add(key); queue.push(next); }
    }
  }
  return [];
}
