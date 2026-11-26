import { decorateAerospaceHall } from './exhibition.js';
import { placeDivisionBooths } from './divisions.js';

export default {
  name: '우주항공·방산 존',
  decorate(context) {
    context.booths.push(...placeDivisionBooths());
    decorateAerospaceHall(context);
  },
  arrivalYaw: Math.PI / 2,
  // The nine-stand custom plan is registered by decorate; no whitebox kiosks.
  booths: [],
};
