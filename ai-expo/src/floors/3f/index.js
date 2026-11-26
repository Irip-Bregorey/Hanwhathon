import { placeBooths } from '../../layout.js';
import { booths } from './booths.js';
import { decorateBooth } from './booth-visuals.js';
import { decorateExhibit } from './exhibits.js';

const automaticSlots = 6;
const standardBooths = booths.slice(0, automaticSlots);
export const materialsBooths = placeBooths('3f', booths.slice(automaticSlots)).map(booth => ({
  ...booth, z: -9.5,
}));

export default {
  name: '에너지·해양·소재 존',
  arrivalYaw: Math.PI / 2,
  booths: standardBooths,
  decorate(context) {
    // Keep the standard six-slot layout and reserve a dedicated materials row.
    context.booths.push(...materialsBooths.map(booth => ({ ...booth })));
    decorateExhibit(context, decorateBooth);
  },
};