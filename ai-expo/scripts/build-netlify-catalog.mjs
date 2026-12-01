import { mkdir, copyFile, readdir, writeFile } from 'node:fs/promises';
import { readBoothFloors } from '../src/booth-catalog.js';

await writeFile(new URL('../netlify/functions/catalog.json', import.meta.url), JSON.stringify(await readBoothFloors()));

for (const floor of ['2f', '3f', '4f', '5f']) {
  const source = new URL('../../docs/booths/' + floor + '/', import.meta.url);
  const target = new URL('../consultation-evidence/' + floor + '/', import.meta.url);
  await mkdir(target, { recursive: true });
  for (const name of await readdir(source)) {
    if (name.endsWith('-evidence.json')) await copyFile(new URL(name, source), new URL(name, target));
  }
}

const interviewDir = new URL('../consultation-evidence/1f/', import.meta.url);
await mkdir(interviewDir, { recursive: true });
await copyFile(new URL('../../docs/booths/1f/interview-reference.md', import.meta.url), new URL('interview-reference.md', interviewDir));
