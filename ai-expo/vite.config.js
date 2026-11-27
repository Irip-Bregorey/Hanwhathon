import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { createAskHandler } from './server/ask.js';
import { createRobotGuideHandler } from './server/robot-guide.js';
import { serveCards } from './server/cards.js';
import { createGuideHandler, readFloor } from './server/guide.js';

export default defineConfig(({ mode }) => {
  const local = loadEnv(mode, process.cwd(), '');
  const key = process.env.OPENAI_API_KEY ?? local.OPENAI_API_KEY;
  const enabled = (process.env.EXPO_AI_ENABLED ?? local.EXPO_AI_ENABLED) === 'true' && Boolean(key);
  const model = process.env.OPENAI_MODEL ?? local.OPENAI_MODEL ?? 'gpt-4.1-mini';
  const guide = createGuideHandler(enabled);
  const ask = createAskHandler({
    key: enabled ? key : undefined,
    readContent: readFloor,
    model,
  });
  const robotGuide = createRobotGuideHandler({
    enabled: (process.env.EXPO_ROBOT_AI_ENABLED ?? local.EXPO_ROBOT_AI_ENABLED) === 'true',
    key,
    model,
  });
  const configure = ({ middlewares }) => {
    middlewares.use('/api/guide', guide);
    middlewares.use('/api/cards', serveCards);
    middlewares.use('/api/ask', ask);
    middlewares.use('/api/robot-guide', robotGuide);
  };
  const configureCafe = async ({ config, middlewares, httpServer }) => {
    if ((process.env.VITE_CAREER_CAFE_URL ?? local.VITE_CAREER_CAFE_URL)?.trim()) return;
    const { createCafe } = await import('./src/floors/1f/career-cafe/server.mjs');
    const mount = `${config.base}career-cafe`;
    const database = process.env.DATABASE_PATH || fileURLToPath(new URL('./src/floors/1f/career-cafe/cafe.sqlite', import.meta.url));
    const cafe = createCafe({ database, env: 'development', basePath: mount, universe: `${config.base}?floor=1f` });
    const handle = cafe.listeners('request')[0];
    middlewares.use(mount, (req, res) => handle(req, res));
    httpServer?.once('close', () => cafe.close());
  };
  return {
    build: { rollupOptions: { input: {
      index: fileURLToPath(new URL('./index.html', import.meta.url)),
      legacy: fileURLToPath(new URL('./legacy.html', import.meta.url)),
    } } },
    plugins: [
      { name: 'expo-guide-api', configureServer: configure, configurePreviewServer: configure },
      { name: 'expo-career-cafe', configureServer: configureCafe, configurePreviewServer: configureCafe },
    ],
  };
});
