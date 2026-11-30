import contract from '../../config/floor-contract.json' with { type: 'json' };

export { contract };
export const kioskSize = { width: 3.5, depth: 2 };
export const lobbyBounds = [-1, 19, -8, 14];
export const lobbyElevator = { ...contract.elevator, anchor: [14, 0, -5.9], arrival: [14, 0, -3.9] };

export function walkAreas(id) {
  if (id === '1f') return [
    lobbyBounds,
    [18, 20, 0.2, 3.8],
    [19, 39, -11, 11],
  ];
  return id === 'roof' ? [[-17, 17, -12, 12]] : [[-16, 16, -14, 14]];
}

export function canWalk(areas, x, z, radius) {
  return areas.some(([left, right, near, far]) =>
    x - radius >= left && x + radius <= right &&
    z - radius >= near && z + radius <= far);
}

// Compact kiosks for the whitebox. Keep the eastern elevator corridor clear.
const industrialSlots = [[-10, 5], [-3, 5], [4, 5], [-10, -3], [-3, -3], [4, -3]];
const playgroundSlots = [[24, 6], [30, 6], [36, 6], [24, -5], [30, -5], [36, -5]];

export function placeBooths(id, booths) {
  const slots = id === '1f' ? playgroundSlots : industrialSlots;
  if (!Array.isArray(booths) || booths.length > slots.length) {
    throw new Error(`${id}: use up to ${slots.length} whitebox booth slots`);
  }
  const ids = new Set();
  return booths.map((booth, index) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(booth.id) || ids.has(booth.id)
      || typeof booth.name !== 'string' || !booth.name.trim()) {
      throw new Error(`${id}: booth ${index + 1} needs a unique kebab-case id and name`);
    }
    ids.add(booth.id);
    const [x, z] = slots[index];
    return { ...booth, x, z };
  });
}
