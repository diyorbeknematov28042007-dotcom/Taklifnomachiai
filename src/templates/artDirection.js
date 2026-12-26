import { coverColors } from './coverColors.js';

// Composition, moving detail, trajectory and density for each invitation cover.
export const scenes = {
  w1: ['bands', 'spark', 'glint', 8],
  w2: ['vine', 'flower', 'sway', 6],
  w3: ['eclipse', 'diamond', 'glint', 7],
  w4: ['bloom', 'rose', 'petals', 7],
  w5: ['paris', 'spark', 'glint', 12],
  w6: ['gate', 'tile', 'glint', 6],
  w7: ['ikat', 'diamond', 'weave', 8],
  w8: ['vine', 'almond', 'petals', 7],
  w9: ['bands', 'pearl', 'orbit', 6],
  w10: ['velvet', 'gold', 'glint', 9],
  w11: ['leaves', 'butterfly', 'sway', 4],
  w12: ['ridge', 'bird', 'breeze', 4],
  w13: ['newspaper', 'sheet', 'fold', 3],
  w14: ['ticket', 'ticket', 'fold', 4],
  w15: ['seal', 'letter', 'rise', 4],
  w16: ['city', 'lantern', 'rise', 6],
  w17: ['crown', 'seed', 'petals', 10],
  w18: ['bloom', 'ivory', 'petals', 9],
  w19: ['surf', 'bird', 'breeze', 3],
  w20: ['steam', 'tile', 'glint', 6],
  w21: ['strand', 'pearl', 'sway', 6],
  w22: ['leaves', 'maple', 'petals', 7],
  w23: ['dome', 'tile', 'orbit', 7],
  w24: ['sprig', 'lavender', 'breeze', 6],
  w25: ['crystal', 'snow', 'petals', 10],
  w26: ['garland', 'light', 'hover', 9],
  w27: ['tulips', 'rose', 'breeze', 6],
  w28: ['citrus', 'leaf', 'sway', 6],
  w29: ['dunes', 'comet', 'shoot', 3],
  w30: ['rail', 'train', 'travel', 1],

  l1: ['heart', 'heart', 'rise', 7],
  l2: ['crescent', 'comet', 'shoot', 3],
  l3: ['moonlight', 'spark', 'glint', 8],
  l4: ['photo', 'heart', 'hover', 5],
  l5: ['seasons', 'season', 'orbit', 4],
  l6: ['flight', 'plane', 'flight', 1],
  l7: ['bow', 'heart', 'glint', 10],
  l8: ['olive', 'dove', 'breeze', 2],
  l9: ['road', 'bike', 'travel', 2],
  l10: ['cinema', 'frame', 'weave', 5],
  l11: ['stars', 'star', 'glint', 10],
  l12: ['hourglass', 'gold', 'petals', 10],
  l13: ['gem', 'diamond', 'rise', 6],
  l14: ['steam', 'heart', 'hover', 4],
  l15: ['flight', 'crane', 'breeze', 4],
  l16: ['bloom', 'sakura', 'petals', 12],
  l17: ['record', 'note', 'rise', 6],
  l18: ['route', 'plane', 'flight', 1],
  l19: ['drops', 'rain', 'rain', 16],
  l20: ['thread', 'knot', 'sway', 4],
  l21: ['pool', 'bird', 'breeze', 2],
  l22: ['sky', 'cloud', 'breeze', 3],
  l23: ['projector', 'spark', 'hover', 10],
  l24: ['script', 'nib', 'sway', 2],
  l25: ['keyhole', 'key', 'orbit', 2],
  l26: ['surf', 'letter', 'sway', 3],
  l27: ['sunset', 'gold', 'hover', 7],
  l28: ['book', 'nib', 'fold', 2],

  b1: ['party', 'confetti', 'petals', 12],
  b2: ['party', 'balloon', 'rise', 5],
  b3: ['flame', 'spark', 'rise', 7],
  b4: ['disco', 'prism', 'glint', 11],
  b5: ['planet', 'rocket', 'launch', 1],
  b6: ['basket', 'berry', 'sway', 5],
  b7: ['jubilee', 'gold', 'rise', 11],
  b8: ['leaves', 'paw', 'steps', 7],
  b9: ['icing', 'cherry', 'sway', 4],
  b10: ['steam', 'flower', 'breeze', 5],
  b11: ['pool', 'bubble', 'rise', 10],
  b12: ['finish', 'car', 'race', 1],

  e1: ['signal', 'node', 'glint', 7],
  e2: ['circle', 'spark', 'orbit', 7],
  e3: ['sky', 'bird', 'breeze', 5],
  e4: ['diploma', 'cap', 'toss', 5],
  e5: ['audio', 'note', 'hover', 5],
  e6: ['gallery', 'paint', 'fold', 4],
  e7: ['curtain', 'gold', 'hover', 9],
  e8: ['cradle', 'star', 'sway', 5],
  e9: ['home', 'key', 'hover', 3],
  e10: ['dawn', 'light', 'rise', 8],
  e11: ['track', 'speed', 'race', 4],
  e12: ['book', 'sheet', 'fold', 5],
  e13: ['tulips', 'butterfly', 'breeze', 5],
};

const rgb = hex => hex.slice(1).match(/../g).map(part => parseInt(part, 16));
const mix = (a, b, weight) => a.map((value, i) => Math.round(value * (1 - weight) + b[i] * weight));
const color = channels => 'rgb(' + channels.join(',') + ')';
const brightness = ([r,g,b]) => (r * 299 + g * 587 + b * 114) / 1000;

// Keep text and the frosted layer at opposite ends of the tonal range.
export function surfaceStyle(template, lightOnly = false) {
  const palette = coverColors[template?.id];
  if (!palette) return {};
  const [main, second, accent] = palette.map(rgb);
  const dark = !lightOnly && brightness(rgb(template.paper)) < 132;
  const neutral = dark ? [15,13,22] : [255,253,248];
  const stationery = mix(rgb(template.paper), neutral, dark ? .24 : .36);
  const tint = mix(neutral, main, .2);
  const ink = mix(dark ? [255,251,242] : [24,18,24], rgb(template.ink), lightOnly ? .19 : .46);
  const detail = dark ? mix([255,248,230], accent, .26) : mix([34,19,22], accent, .34);
  return {
    '--stationery': color(stationery),
    '--foil': color(dark ? mix([243,205,139],accent,.19) : mix([154,112,55],accent,.31)),
    '--line-ink': color(dark ? mix([255,245,212],accent,.2) : mix([90,61,33],accent,.45)),
    '--photo-main': palette[0], '--photo-second': palette[1], '--photo-accent': palette[2],
    '--veil': tint.join(','), '--tint': color(tint), '--script': color(ink),
    '--detail': color(detail), '--prism': color(mix(accent, [255,244,207], .52)),
    '--edge': dark ? 'rgba(255,255,255,.32)' : 'rgba(255,255,255,.85)',
    '--shadow': mix(main, [23,14,21], .56).join(','),
    '--button': color(mix(accent, [25,18,22], .6)),
    '--glass': mix(neutral, second, .085).join(','),
  };
}
