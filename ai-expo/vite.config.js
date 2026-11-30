import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { createAskHandler } from './server/ask.js';
import { createBoothSpecialistHandler } from './server/booth-specialist.js';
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
  async function readFloors() {
    const url = new URL('./src/booth-catalog.js', import.meta.url);
    return (await import(url.href)).readBoothFloors();
  }
  const robotEnabled = (process.env.EXPO_ROBOT_AI_ENABLED ?? local.EXPO_ROBOT_AI_ENABLED) === 'true';
  const boothEnabled = (process.env.EXPO_BOOTH_AI_ENABLED ?? local.EXPO_BOOTH_AI_ENABLED) === 'true';
  const robotGuide = createRobotGuideHandler({
    readFloors,
    enabled: robotEnabled,
    key,
    model,
  });
  const boothSpecialist = createBoothSpecialistHandler({
    enabled: boothEnabled,
    key, model,
    readFloors,
  });
  const configure = ({ middlewares, config, httpServer }) => {
    httpServer?.once('listening', () => {
      const state = flag => flag && key ? '설정됨' : '미설정';
      config.logger.info('챗봇 API 설정 · AI 동행 ' + state(robotEnabled) + ' / 부스 전문 AI ' + state(boothEnabled));
      config.logger.info('설정 방법 · README.md의 챗봇 API 키 설정 참조. 담당자에게 키 발급을 문의하고 ai-expo/.env.local에 설정한 뒤 서버를 재시작하세요.');
    });
    middlewares.use('/api/guide', guide);
    middlewares.use('/api/cards', serveCards);
    middlewares.use('/api/ask', ask);
    middlewares.use('/api/robot-guide', robotGuide);
    middlewares.use('/api/booth-specialist', boothSpecialist);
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
