// Run with Node and ImageMagick when a local invitation photo changes.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { coverFor } from '../shared/cover.js';
import { sampleCatalog } from '../src/templates/sampleCatalog.js';

const root = new URL('../', import.meta.url);
const distance = (a,b) => Math.hypot(...a.rgb.map((v,i) => v - b.rgb[i]));
function best(colors, score) {
  return colors.reduce((a,b) => score(b) > score(a) ? b : a);
}

function palette(id) {
  const file = fileURLToPath(new URL('public' + coverFor(id), root));
  const histogram = execFileSync('magick', [file, '-resize', '96x96', '-alpha','off',
    '-colorspace', 'sRGB', '+dither', '-colors', '14', '-depth', '8', '-format', '%c', 'histogram:info:-'], { encoding: 'utf8' });
  const bins = Array.from(histogram.matchAll(/(\d+):\s+\([^)]+\)\s+(#[0-9a-f]{6})/gi), ([, count, hex]) => {
    const rgb = hex.slice(1).match(/../g).map(c => parseInt(c,16));
    return { count: Number(count), hex, rgb, chroma: Math.max(...rgb) - Math.min(...rgb) };
  });
  if (bins.length < 3) throw new Error('Insufficient colors for ' + id);
  const main = best(bins, b => b.count);
  const second = best(bins, b => distance(main,b) * Math.pow(b.count,.38));
  const accent = best(bins, b => Math.min(distance(main,b),distance(second,b)) * (20+b.chroma) * Math.pow(b.count,.22));
  return [main.hex,second.hex,accent.hex];
}

const output = sampleCatalog.map(({id}) => '  ' + id + ': ' + JSON.stringify(palette(id)) + ',');
writeFileSync(new URL('src/templates/coverColors.js', root),
  '// Generated with node scripts/cover-colors.mjs from the 83 local WebP covers.\nexport const coverColors = {\n'+output.join('\n')+'\n};\n');
