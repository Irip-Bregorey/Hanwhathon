import { decorateRoof } from './exhibition.js';
import { createShowBooth } from './shows.js';

export default {
  name: '불꽃 전망대',
  arrivalYaw: 1.82,
  arrivalPitch: .16,
  decorate: decorateRoof,
  booths: [createShowBooth('fireworks'), createShowBooth('launch')],
};
