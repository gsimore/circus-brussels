import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSlots } from '../lib/slots.js';
import { diffLines, formatDiff } from '../lib/diff.js';
import { extractText } from '../lib/extract.js';

const brief = (slots) => slots.map((s) => `${s.day} ${s.start}-${s.end}`);

test('finds French slots written with h and >', () => {
  assert.deepEqual(brief(findSlots('Mardi 19h15 > 21h15 A partir de 25 ans')), ['1 19:15-21:15']);
});

test('a time-only line takes the day from the line above', () => {
  const text = 'Mercredi 15h > 17h (liste d’attente)\n 17h > 19h (liste d’attente)';
  assert.deepEqual(brief(findSlots(text)), ['2 15:00-17:00', '2 17:00-19:00']);
});

test('a line without times or a day ends the carried day', () => {
  assert.deepEqual(brief(findSlots('Lundi 19h > 20h\nTarifs\n20h > 21h')), ['0 19:00-20:00']);
});

test('finds Dutch slots written with u', () => {
  assert.deepEqual(brief(findSlots('Op vrijdagavond, vrijdag van 20u-22u.')), ['4 20:00-22:00']);
  assert.deepEqual(brief(findSlots('Woensdag (19u30-21u30)')), ['2 19:30-21:30']);
});

test('finds several dotted slots on one line', () => {
  assert.deepEqual(brief(findSlots('Lundi : 17.15-18.45 ou 18.45-20.15 ou 20.15-21.45')), ['0 17:15-18:45', '0 18:45-20:15', '0 20:15-21:45']);
});

test('reads plural day names and ignores dates that look like ranges', () => {
  assert.deepEqual(brief(findSlots('Les lundis 19h00-20h30')), ['0 19:00-20:30']);
  assert.deepEqual(findSlots('Mardi 3 novembre 2026 - 1 juin 2027'), []);
});

test('diff marks changed lines with context', () => {
  const out = formatDiff(diffLines('a\nb\nc\nd\ne', 'a\nb\nX\nd\ne'));
  assert.equal(out, '  b\n- c\n+ X\n  d');
});

test('extractText keeps table rows, drops navigation and lists files', () => {
  const html = `<html><body><nav>Menu Accueil</nav><main>
    <h2>Horaires</h2><table><tr><td>2011 ou avant</td><td>jeudi 19h00-20h30</td><td>368 €</td></tr></table>
    <p>${'x'.repeat(200)}</p><a href="/up/2026/horaire.pdf">PDF</a><img src="/up/tarifs-2026.png"><img src="/logo.png">
  </main></body></html>`;
  const text = extractText(html, 'https://example.org/page/');
  assert.ok(!text.includes('Menu'));
  assert.ok(text.includes('2011 ou avant'));
  assert.ok(text.includes('jeudi 19h00-20h30'));
  assert.ok(text.includes('[pdf] horaire.pdf'));
  assert.ok(text.includes('[image] tarifs-2026.png'));
  assert.ok(!text.includes('logo.png'));
});
