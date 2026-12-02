/*
 * Writes site/calendar.ics from site/data/venues.json: one weekly recurring event per
 * session, in Brussels time, repeating through the venue's season when it has one.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, '..', 'site');
const { venues } = JSON.parse(await readFile(join(SITE, 'data', 'venues.json'), 'utf8'));
const DEFAULT_START = '2026-09-01';
const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

const VTIMEZONE = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Brussels',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
];

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//circus-brussels//weekly sessions//EN', 'CALSCALE:GREGORIAN',
  'X-WR-CALNAME:Circus training in Brussels', 'X-WR-TIMEZONE:Europe/Brussels', ...VTIMEZONE];

for (const v of venues) {
  for (const s of v.sessions ?? []) {
    const first = firstOnOrAfter(v.season?.from ?? DEFAULT_START, s.day);
    const rrule = `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[s.day]}${v.season?.until ? `;UNTIL=${v.season.until.replace(/-/g, '')}T235959Z` : ''}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${v.id}-${s.day}-${s.start.replace(':', '')}-${slug(s.label)}@circus-brussels`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Brussels:${first}T${s.start.replace(':', '')}00`,
      `DTEND;TZID=Europe/Brussels:${first}T${s.end.replace(':', '')}00`,
      rrule,
      `SUMMARY:${text(`${v.short}: ${s.label}`)}`,
      `LOCATION:${text(s.where || v.place || v.address)}`,
      `DESCRIPTION:${text([v.access, v.price, v.url, 'Check the venue before you go: school holidays and closures are not in this calendar.'].filter(Boolean).join('\n\n'))}`,
      ...(v.url ? [`URL:${v.url}`] : []),
      'END:VEVENT',
    );
  }
}
lines.push('END:VCALENDAR');
await writeFile(join(SITE, 'calendar.ics'), lines.map(fold).join('\r\n') + '\r\n');
console.log(`calendar.ics: ${lines.filter((l) => l === 'BEGIN:VEVENT').length} weekly events`);

function firstOnOrAfter(iso, day) {
  const d = new Date(`${iso}T12:00:00Z`);
  while ((d.getUTCDay() + 6) % 7 !== day) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}
function text(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}
function slug(s) {
  return s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
}
/* RFC 5545 lines are at most 75 octets; continuation lines start with a space. */
function fold(line) {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;
  const parts = [];
  let start = 0;
  while (start < bytes.length) {
    let end = Math.min(start + (parts.length ? 74 : 75), bytes.length);
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
    parts.push(bytes.subarray(start, end).toString('utf8'));
    start = end;
  }
  return parts.join('\r\n ');
}
