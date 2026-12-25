import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleCatalog, sampleInvitation } from '../src/templates/sampleCatalog.js';
import { editions, editionFields } from '../shared/editions.js';
import { coverFor } from '../shared/cover.js';
import { invitationData, requiredFields } from '../shared/invitations.js';
import { formatDate, eventTime, parseDateSafe } from '../shared/dates.js';

test('catalog has unique IDs and local covers, and consistent Stars prices', () => {
  assert.equal(new Set(sampleCatalog.map(t => t.id)).size, 83);
  assert.equal(new Set(sampleCatalog.map(t => coverFor(t.id))).size, 83);
  for (const template of sampleCatalog) {
    const cover = readFileSync(new URL('../public' + coverFor(template.id), import.meta.url));
    assert.equal(cover.toString('ascii', 8, 12), 'WEBP');
    assert.ok(template.price >= 19000);
    assert.equal(template.stars, Math.round(template.price * 90 / 19000 / 5) * 5);
  }
});

test('all 50 editions match database seed and support both languages', () => {
  const seed = readFileSync(new URL('../sql/enable-studio-editions.sql', import.meta.url), 'utf8');
  assert.equal(editions.length, 50);
  assert.equal(new Set(editions.map(t => t.layout)).size, 15);
  for (const t of editions) {
    const line = seed.split('\n').find(entry => entry.includes("('" + t.id + "', '" + t.category + "'"));
    assert.ok(line?.includes(t.name_uz) && line.includes(t.name_ru) && line.includes(', ' + t.price + ', '));
    for (const language of [0, 1]) {
      const sample = sampleInvitation(t, (...words) => words[language]);
      const fields = invitationData(t.category, { ...sample, unlisted: 'removed' }, t.id);
      for (const key of requiredFields[t.category]) assert.ok(fields[key]);
      for (const { key } of editionFields(t)) {
        assert.ok(fields[key]);
        assert.equal(fields[key], sample[key]);
      }
      assert.equal(fields.unlisted, undefined);
    }
    assert.equal(invitationData(t.category === 'event' ? 'love' : 'event', {}, t.id), null);
  }
});

test('calendar labels respect wall clock, legacy dates and invalid days', () => {
  const start = eventTime('wedding', { date: '2027-05-20', time: '18:30' });
  assert.equal(formatDate(start, 'uz', true), '20-may, 2027 · 18:30');
  assert.equal(formatDate('20.05.2027', 'ru'), '20 мая 2027');
  assert.equal(parseDateSafe('2027-02-29'), null);
  assert.equal(formatDate('2028-02-29'), '29-fevral, 2028');
});
