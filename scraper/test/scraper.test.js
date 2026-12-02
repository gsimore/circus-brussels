import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSlots, findDates } from '../lib/slots.js';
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

import { expandCalendar } from '../lib/calendar.js';

test('expandCalendar applies recurrence, excluded dates, edits and Brussels time', () => {
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0',
    'BEGIN:VTIMEZONE', 'TZID:Europe/Brussels',
    'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'END:VTIMEZONE',
    'BEGIN:VEVENT', 'UID:a', 'SUMMARY:YOU CAN TRAIN (Gym)', 'CATEGORIES:You can train',
    'DTSTART;TZID=Europe/Brussels:20261207T180000', 'DTEND;TZID=Europe/Brussels:20261207T230000',
    'RRULE:FREQ=WEEKLY', 'EXDATE;TZID=Europe/Brussels:20261214T180000', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:a', 'SUMMARY:YOU CAN TRAIN (Gym)', 'RECURRENCE-ID;TZID=Europe/Brussels:20261221T180000',
    'DTSTART;TZID=Europe/Brussels:20261221T200000', 'DTEND;TZID=Europe/Brussels:20261221T230000', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:b', 'SUMMARY:Holidays', 'DTSTART;VALUE=DATE:20261224', 'DTEND;VALUE=DATE:20261226', 'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const got = expandCalendar(ics, new Date('2026-12-01T00:00:00Z'), new Date('2026-12-29T00:00:00Z'));
  assert.deepEqual(got.map((e) => `${e.start} ${e.allDay}`), [
    '2026-12-07T17:00:00.000Z false',
    '2026-12-21T19:00:00.000Z false',
    '2026-12-24 true',
    '2026-12-28T17:00:00.000Z false',
  ]);
  assert.equal(got[0].category, 'You can train');
});

test('findDates reads French and Dutch dates and guesses a missing year forward', () => {
  const today = new Date('2026-12-02T00:00:00Z');
  assert.deepEqual(findDates('Du lundi 22 au 26 février 2027 · 3 nov', today), ['2026-11-03', '2027-02-26']);
  assert.deepEqual(findDates('op 14 januari en 1er mars', today), ['2027-01-14', '2027-03-01']);
  assert.deepEqual(findDates('le 12 mardi, 5 fév.', today), ['2027-02-05']);
});

test('search-engine copy escapes venue text and lists every space', async () => {
  const { placesHtml, structuredData } = await import('../lib/seo.js');
  const venues = [{ name: 'A <b> & "C"', address: 'Rue X 1, 1060 Bruxelles', audience: 'pro', disciplines: ['silks'], access: '</script>', who: 'Pros', lat: 50.8, lon: 4.3, url: 'https://example.org' }];
  const html = placesHtml(venues);
  assert.ok(html.includes('A &lt;b&gt; &amp; &quot;C&quot;'));
  assert.ok(!html.includes('</script>'));
  const ld = structuredData(venues, 'https://example.org/');
  assert.ok(!ld.includes('</script>'));
  const item = JSON.parse(ld)['@graph'][1].itemListElement[0].item;
  assert.equal(item.address.postalCode, '1060');
  assert.equal(item['@type'], 'SportsActivityLocation');
});
