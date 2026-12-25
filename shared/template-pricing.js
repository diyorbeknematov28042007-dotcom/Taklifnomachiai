import { editionById } from './editions.js';

const minimumPrice = 19000;
const minimumStars = 90;

// Prices follow the amount of custom illustration, interaction and content in each design.
const pricesByTier = {
  19000: ['w1', 'b1', 'e2', 'l1', 'l8'],
  25000: ['w2', 'w9', 'b2', 'e3', 'l3', 'l4'],
  29000: ['w3', 'w4', 'w8', 'w10', 'w14', 'e1', 'l2', 'l7'],
  35000: ['w5', 'w7', 'w12', 'l6', 'l11'],
  39000: ['w11', 'w13', 'w15', 'l5', 'l9', 'l12'],
  49000: ['w6', 'l10', 'l13'],
};
const prices = new Map(Object.entries(pricesByTier).flatMap(([price, ids]) =>
  ids.map(id => [id, Number(price)]),
));

export function withTemplatePricing(template) {
  const configuredPrice = Number(template.price);
  const price = editionById.get(template.id)?.price ?? prices.get(template.id) ?? (
    Number.isSafeInteger(configuredPrice) && configuredPrice >= minimumPrice ? configuredPrice : minimumPrice
  );
  const stars = Math.round((price / minimumPrice) * (minimumStars / 5)) * 5;
  return { ...template, price, stars };
}
