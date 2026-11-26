import { decorateAerospaceHall } from './exhibition.js';
import { commonSlides } from './slides.js';
import data from '../../../public/floors/2f/companies.json' with { type: 'json' };

export default {
  name: '우주항공·방산 존',
  decorate: decorateAerospaceHall,
  arrivalYaw: Math.PI / 2,
  booths: data.companies.map(company => ({
    id: company.id,
    name: company.name,
    content: company.common.intro,
    slides: commonSlides(company),
  })),
};
