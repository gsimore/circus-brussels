/*
 * Visits every source page, compares what it says with its last snapshot, and writes:
 *   - snapshots/<source>.txt   the page as read today (the robot commits changed ones to main)
 *   - out/report.md            what changed, and the times or dates found on the page
 *   - CHANGES.md               the same report, newest first, when anything changed
 *   - ../site/data/status.json when each page was visited and last changed
 * Usage: node scrape.js [--only <source-id>]
 * PREVIOUS_STATUS_URL, if set, is the deployed status.json, read to keep each page's
 * last-changed date.
 */
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from './sources.js';
import { fetchPage, extractText } from './lib/extract.js';
import { findSlots, findDates } from './lib/slots.js';
import { diffLines, formatDiff } from './lib/diff.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const SNAPSHOTS = join(HERE, 'snapshots');
const OUT = join(HERE, 'out');
const VENUES_FILE = join(HERE, '..', 'site', 'data', 'venues.json');
const STATUS_FILE = join(HERE, '..', 'site', 'data', 'status.json');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const sources = SOURCES.filter((s) => !only || s.id === only);
const venues = JSON.parse(await readFile(VENUES_FILE, 'utf8')).venues;
const previous = await loadPreviousStatus();
await mkdir(SNAPSHOTS, { recursive: true });
await mkdir(OUT, { recursive: true });

const runAt = new Date().toISOString();
const results = [];
for (const src of sources) {
  const file = join(SNAPSHOTS, `${src.id}.txt`);
  const before = existsSync(file) ? await readFile(file, 'utf8') : null;
  try {
    const text = extractText(await fetchPage(src.url), src.url, src.root);
    const changed = before !== null && before !== text;
    if (before === null || changed) await writeFile(file, text);
    results.push({ src, ok: true, text, before, changed, baseline: before === null });
  } catch (err) {
    results.push({ src, ok: false, error: String(err.message || err), before, changed: false });
  }
  { const r = results.at(-1); console.log(`${!r.ok ? 'FAILED ' : r.baseline ? 'NEW    ' : r.changed ? 'CHANGED' : 'same   '} ${src.id}`); }
}

await writeFile(STATUS_FILE, JSON.stringify(buildStatus(), null, 2) + '\n');
const report = buildReport();
await writeFile(join(OUT, 'report.md'), report);
if (results.some((r) => r.changed)) {
  const log = join(HERE, 'CHANGES.md');
  const header = '# Venue page changes\n\nNewest first. Written by the robot each Monday a watched page has changed.\n';
  const old = existsSync(log) ? (await readFile(log, 'utf8')).replace(header, '') : '';
  await writeFile(log, `${header}\n---\n\n${report}${old}`);
}

const changedIds = results.filter((r) => r.changed || r.baseline).map((r) => r.src.id);
if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `changed=${changedIds.length > 0}\nchanged_ids=${changedIds.join(',')}\n`);
}
console.log(`\n${changedIds.length} changed, ${results.filter((r) => !r.ok).length} failed, ${results.length} checked.`);
/* One site down is normal; none readable means the robot itself is broken. */
if (results.every((r) => !r.ok)) {
  console.error('No page could be read.');
  process.exitCode = 1;
}

function buildStatus() {
  const out = { runAt, sources: {} };
  for (const r of results) {
    const prev = previous?.sources?.[r.src.id];
    out.sources[r.src.id] = {
      venue: r.src.venue,
      url: r.src.url,
      ok: r.ok,
      changedToday: r.changed,
      lastChangedAt: r.changed ? runAt : prev?.lastChangedAt ?? null,
      ...(r.ok ? {} : { error: r.error }),
    };
  }
  return out;
}

function buildReport() {
  const changed = results.filter((r) => r.changed);
  const baselines = results.filter((r) => r.baseline);
  const failed = results.filter((r) => !r.ok);
  const parts = [
    `Robot run of ${runAt.slice(0, 16).replace('T', ' ')} UTC: ${changed.length} page(s) changed, ${failed.length} unreachable, ${results.length} checked.`,
    '',
    'Check each change below against `site/data/venues.json` and update the listing if it matters for artist training (times, prices, access, new workshops or masterclasses), with its `checked` date.',
  ];
  for (const r of changed) {
    const venue = venues.find((v) => v.id === r.src.venue);
    const heading = r.src.venue === 'workshops' ? 'Workshops & masterclasses' : venue?.name ?? r.src.venue;
    parts.push('', `## ${heading}: ${r.src.id}`, r.src.url, '', '```diff', formatDiff(diffLines(r.before, r.text)), '```');
    if (r.src.venue === 'workshops') parts.push(...dateHints(r));
    else parts.push(...slotComparison(r, venue));
  }
  if (baselines.length) {
    parts.push('', '## New pages being watched', ...baselines.map((r) => `- ${r.src.id}: ${r.src.url}`));
  }
  if (failed.length) {
    parts.push('', '## Could not read', ...failed.map((r) => `- ${r.src.id}: ${r.error} (${r.src.url})`));
  }
  return parts.join('\n') + '\n';
}

/* Slots the changed page lists that the venue's listing lacks, as a hint for whoever updates the listing. */
function slotComparison(r, venue) {
  const found = findSlots(r.text);
  if (!found.length) return ['', '_No day-and-time slots recognised on this page; read the diff above._'];
  /* ignoredSlots are slots deliberately left off the site, such as recreational classes. */
  const listed = new Set([...(venue?.sessions ?? []), ...(venue?.ignoredSlots ?? [])].map((s) => `${s.day} ${s.start} ${s.end}`));
  const fmt = (s) => `${DAYS[s.day]} ${s.start}–${s.end}`;
  const missing = found.filter((s) => !listed.has(`${s.day} ${s.start} ${s.end}`));
  const lines = ['', `Slots found on the page: ${found.map(fmt).join(', ')}.`];
  if (missing.length) {
    lines.push('', 'Found on the page but neither on the site nor in the venue\'s `ignoredSlots`:');
    lines.push(...missing.map((s) => `- **${fmt(s)}**: "${s.line}"`));
  }
  return lines;
}

/* Upcoming dates on a workshop page; a new one usually means a workshop was announced. */
function dateHints(r) {
  const today = new Date().toISOString().slice(0, 10);
  const before = new Set(findDates(r.before ?? ''));
  const upcoming = findDates(r.text).filter((d) => d >= today);
  if (!upcoming.length) return ['', '_No upcoming dates recognised on this page._'];
  return ['', `Upcoming dates on the page: ${upcoming.map((d) => (before.has(d) ? d : `**${d} (new)**`)).join(', ')}.`,
    'If a workshop or masterclass for artists was announced, add it to `workshops` in `site/data/venues.json`.'];
}

async function loadPreviousStatus() {
  const url = process.env.PREVIOUS_STATUS_URL;
  try {
    if (url) {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (res.ok) return await res.json();
    }
    if (existsSync(STATUS_FILE)) return JSON.parse(await readFile(STATUS_FILE, 'utf8'));
  } catch (err) {
    console.warn(`Previous status unavailable: ${err.message}`);
  }
  return null;
}
