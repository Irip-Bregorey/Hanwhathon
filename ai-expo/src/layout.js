import contract from '../../config/floor-contract.json' with { type: 'json' };

export { contract };
export const kioskSize = { width: 3.5, depth: 2 };
export const lobbyBounds = [-21.4, 19, -16, 16];
const playgroundBounds = [19, 52, -11, 11];
const [west, east, north, south] = playgroundBounds;
const previousEast = 39;
const middleX = (west + previousEast) / 2;
const middleZ = (north + south) / 2;
export const playgroundZones = [
  { id: 'employee-badge-photo', bounds: [west, middleX, north, middleZ], color: '#cfdfec' },
  { id: 'benson-career-cafe', bounds: [middleX, previousEast, north, middleZ], color: '#e8d9b9' },
  { bounds: [west, middleX, middleZ, south], color: '#ecd6c9' },
  { id: 'hanwha-four-cut', bounds: [middleX, previousEast, middleZ, south], color: '#e8d5df' },
  { bounds: [previousEast, east, north, south], color: '#cbd7cb' },
];
export const lobbyElevator = contract.elevator;

export function walkAreas(id) {
  if (id === '1f') return [
    lobbyBounds,
    [18, 20, 0.2, 3.8],
    playgroundBounds,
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
