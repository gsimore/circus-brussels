/*
 * Reads the calendars venues keep themselves (`liveCalendar` in site/data/venues.json)
 * and writes the next four weeks of their events to site/data/live.json, minus the
 * categories listed in `ignoreCategories`. These go on
 * the site without review: the venue is the source, and the feed is refreshed every
 * couple of hours.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchPage } from './lib/extract.js';
import { expandCalendar } from './lib/calendar.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = join(HERE, '..', 'site', 'data');
const DAYS_AHEAD = 28;

const { venues } = JSON.parse(await readFile(join(DATA, 'venues.json'), 'utf8'));
const now = new Date();
const from = new Date(now.getTime() - 3 * 3600 * 1000); // keep what started in the last few hours
const to = new Date(now.getTime() + DAYS_AHEAD * 24 * 3600 * 1000);

const out = { generatedAt: now.toISOString(), venues: {} };
let failures = 0;
for (const v of venues.filter((x) => x.liveCalendar)) {
  const cal = v.liveCalendar;
  try {
    const skip = new Set((cal.ignoreCategories ?? []).map((c) => c.toLowerCase()));
    const events = expandCalendar(await fetchPage(cal.feed), from, to)
      .filter((e) => !skip.has(e.category.toLowerCase()))
      .map((e) => ({
      ...e,
      // Teamup puts the space in the title, "YOU CAN TRAIN (Gym)", and often leaves LOCATION empty.
      location: e.location || (e.title.match(/\(([^)]+)\)\s*$/) || [])[1] || '',
    }));
    out.venues[v.id] = { name: cal.name, page: cal.page, ok: true, events };
    console.log(`${v.id}: ${events.length} events in the next ${DAYS_AHEAD} days`);
  } catch (err) {
    failures++;
    out.venues[v.id] = { name: cal.name, page: cal.page, ok: false, error: String(err.message || err), events: [] };
    console.error(`${v.id}: ${err.message || err}`);
  }
}
await writeFile(join(DATA, 'live.json'), JSON.stringify(out, null, 1) + '\n');
if (failures && failures === Object.keys(out.venues).length) process.exitCode = 1;
