import { occasionById } from './occasion-collection.js';
import { editionById } from './editions.js';

const classicArt = new Set(['w1','w2','w3','w4','w5','w13','w14','e1','e2','e3','b1','b2',
  'l1','l2','l3','l4','l5','l6','l7','l8','l9','l10','l11','l12','l13']);

export function coverFor(id) {
  if (editionById.has(id) || classicArt.has(id)) return '/media/edition/' + id + '.webp';
  const art = occasionById.get(id)?.image;
  return art ? '/media/occasion/' + art + '.webp' : '/media/studio/envelope.webp';
}
