import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { createAskHandler } from './server/ask.js';
import { serveCards } from './server/cards.js';
import { createGuideHandler, readFloor } from './server/guide.js';

export default defineConfig(({ mode }) => {
  const local = loadEnv(mode, process.cwd(), '');
  const key = process.env.OPENAI_API_KEY ?? local.OPENAI_API_KEY;
  const enabled = (process.env.EXPO_AI_ENABLED ?? local.EXPO_AI_ENABLED) === 'true' && Boolean(key);
  const guide = createGuideHandler(enabled);
  const ask = createAskHandler({
    key: enabled ? key : undefined,
    readContent: readFloor,
    model: process.env.OPENAI_MODEL ?? local.OPENAI_MODEL ?? 'gpt-4.1-mini',
  });
  const configure = ({ middlewares }) => {
    middlewares.use('/api/guide', guide);
    middlewares.use('/api/cards', serveCards);
    middlewares.use('/api/ask', ask);
  };
  return {
    build: { rollupOptions: { input: {
      index: fileURLToPath(new URL('./index.html', import.meta.url)),
      legacy: fileURLToPath(new URL('./legacy.html', import.meta.url)),
    } } },
    plugins: [{ name: 'expo-guide-api', configureServer: configure, configurePreviewServer: configure }],
  };
});
