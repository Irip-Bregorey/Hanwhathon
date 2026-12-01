import { createInsuranceConsultationHandler } from '../../server/insurance-consultation.js';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import floors from './catalog.json' with { type: 'json' };
import { createGuideHandler, readFloor } from '../../server/guide.js';
import { serveCards } from '../../server/cards.js';
import { createAskHandler } from '../../server/ask.js';
import { createRobotGuideHandler } from '../../server/robot-guide.js';
import { createBoothSpecialistHandler } from '../../server/booth-specialist.js';

const key = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const active = flag => Boolean(key) && process.env[flag] !== 'false';
const shared = { key, model, readFloors: async () => floors };
const routes = {
  'insurance-consultation': createInsuranceConsultationHandler({ key, model }),
  guide: createGuideHandler(active('EXPO_AI_ENABLED')),
  cards: serveCards,
  ask: createAskHandler({ key: active('EXPO_AI_ENABLED') ? key : undefined, model, readContent: readFloor }),
  'robot-guide': createRobotGuideHandler({ ...shared, enabled: active('EXPO_ROBOT_AI_ENABLED') }),
  'booth-specialist': createBoothSpecialistHandler({ ...shared, enabled: active('EXPO_BOOTH_AI_ENABLED') }),
};

export default async function expo(request) {
  const url = new URL(request.url);
  const [, , route, ...parts] = url.pathname.split('/');
  if (!Object.hasOwn(routes, route)) return new Response(null, { status: 404 });
  const req = request.body ? Readable.fromWeb(request.body) : Readable.from([]);
  Object.assign(req, { url: '/' + parts.join('/') + url.search, method: request.method, headers: Object.fromEntries(request.headers) });
  let init;
  let response;
  await routes[route](req, Object.assign(new EventEmitter(), {
    writeHead(status, headers) { init = { status, headers }; },
    end(body) { response = new Response(body, init); },
  }));
  return response;
}

export const config = { path: ['/api/guide/*', '/api/cards/*', '/api/insurance-consultation', '/api/ask', '/api/robot-guide', '/api/booth-specialist'] };
