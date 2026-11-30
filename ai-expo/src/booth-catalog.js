import { contract } from './layout.js';

const modules = {
  '1f': () => import('./floors/1f/index.js'),
  '2f': () => import('./floors/2f/index.js'),
  '3f': () => import('./floors/3f/index.js'),
  '4f': () => import('./floors/4f/index.js'),
  '5f': () => import('./floors/5f/index.js'),
  roof: () => import('./floors/roof/index.js'),
};

export async function readBoothFloors() {
  const [{ placeDivisionBooths }, { booths: industryBooths }] = await Promise.all([
    import('./floors/2f/divisions.js'), import('./floors/3f/booths.js'),
  ]);
  const custom = { '2f': placeDivisionBooths, '3f': () => industryBooths };
  return Promise.all([...contract.floors].reverse().map(async ({ id, label }) => {
    const { default: floor } = await modules[id]();
    return { id, label, name: floor.name, booths: custom[id]?.() ?? floor.booths };
  }));
}
