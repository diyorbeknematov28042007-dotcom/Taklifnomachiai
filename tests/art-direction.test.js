import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleCatalog } from '../src/templates/sampleCatalog.js';
import { coverColors } from '../src/templates/coverColors.js';
import { scenes, surfaceStyle } from '../src/templates/artDirection.js';

test('every invitation uses its own cover palette and scene', () => {
  const ids = sampleCatalog.map(t => t.id).sort();
  assert.deepEqual(Object.keys(coverColors).sort(), ids);
  assert.deepEqual(Object.keys(scenes).sort(), ids);
  const compositions = new Set();
  const css = readFileSync(new URL('../src/templates/cover-scene.css', import.meta.url), 'utf8');
  for (const item of sampleCatalog) {
    const {id} = item;
    const palette = coverColors[id];
    assert.equal(palette.length, 3, id);
    assert.equal(new Set(palette).size, 3, id);
    for (const hex of palette) assert.match(hex, /^#[a-f0-9]{6}$/i, id);
    const style = surfaceStyle(item);
    assert.deepEqual([style['--photo-main'],style['--photo-second'],style['--photo-accent']], palette, id);
    const [scene, motif, motion, count] = scenes[id];
    assert.ok(scene && motif && motion, id);
    assert.ok(css.includes('.path-' + motion + ' ') || css.includes('.path-' + motion + ','), id);
    assert.ok(Number.isInteger(count) && count > 0 && count <= 16, id);
    compositions.add([scene, motif, motion].join('/'));
  }
  assert.equal(compositions.size, ids.length);
});

function luminance(rgb) {
  const channels = rgb.match(/\d+/g).map(value => {
    const c = value / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}
function contrast(a,b) {
  const [light,dark] = [luminance(a), luminance(b)].sort((a,b) => b - a);
  return (light + .05) / (dark + .05);
}

test('base text, details and buttons retain contrast in both guest and light editor palettes', () => {
  for (const item of sampleCatalog) {
    for (const editor of [false, true]) {
      const style = surfaceStyle(item, editor);
      for (const key of ['--script', '--detail']) {
        assert.ok(contrast(style[key],style['--tint']) >= 4.5, item.id + ' ' + key);
        assert.ok(contrast(style[key],style['--glass']) >= 4.5, item.id + ' ' + key);
      }
      assert.ok(contrast(style['--button'], '255,253,247') >= 4.5, item.id);
    }
  }
});
