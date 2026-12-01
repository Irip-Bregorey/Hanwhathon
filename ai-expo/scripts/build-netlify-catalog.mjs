import { writeFile } from 'node:fs/promises';
import { readBoothFloors } from '../src/booth-catalog.js';

await writeFile(new URL('../netlify/functions/catalog.json', import.meta.url), JSON.stringify(await readBoothFloors()));
