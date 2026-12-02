/*
 * Finds weekly time slots in page text written in French, Dutch or English, such as
 * "Mardi 19h15 > 21h15", "woensdag van 19u30-21u30" or "Lundi : 17.15-18.45 ou 18.45-20.15".
 * A line with times but no day name takes the day from the line above, which is how
 * schools list a second slot on the same day. The result is a hint for a person
 * reviewing a change, never written to the site directly.
 */
const DAY_WORDS = [
  ['lundi', 'maandag', 'monday'],
  ['mardi', 'dinsdag', 'tuesday'],
  ['mercredi', 'woensdag', 'wednesday'],
  ['jeudi', 'donderdag', 'thursday'],
  ['vendredi', 'vrijdag', 'friday'],
  ['samedi', 'zaterdag', 'saturday'],
  ['dimanche', 'zondag', 'sunday'],
];
const DAY_RE = new RegExp(`\\b(${DAY_WORDS.flat().join('|')})s?\\b`, 'gi');
const TIME = '(\\d{1,2})\\s*(?:h|u|:|\\.)\\s*(\\d{2})?';
const RANGE_RE = new RegExp(`${TIME}\\s*(?:>|-|–|—|à|a|tot|to|until)\\s*${TIME}`, 'gi');

function dayIndex(word) {
  const w = word.toLowerCase().replace(/s$/, '');
  return DAY_WORDS.findIndex((names) => names.includes(w));
}

const pad = (h, m) => `${String(h).padStart(2, '0')}:${m ?? '00'}`;

export function findSlots(text) {
  const slots = [];
  let carryDay = null;
  for (const line of text.split('\n')) {
    const days = [...line.matchAll(DAY_RE)].map((m) => dayIndex(m[1])).filter((d) => d >= 0);
    const ranges = [...line.matchAll(RANGE_RE)].filter(([, h1, , h2]) => +h1 <= 23 && +h2 <= 24 && +h1 >= 6);
    if (days.length) carryDay = days[0];
    if (!ranges.length) {
      if (!days.length) carryDay = null;
      continue;
    }
    if (carryDay === null) continue;
    for (const r of ranges) {
      slots.push({ day: carryDay, start: pad(r[1], r[2]), end: pad(r[3], r[4]), line: line.slice(0, 160) });
    }
  }
  return dedupe(slots);
}

function dedupe(slots) {
  const seen = new Set();
  return slots.filter((s) => {
    const k = `${s.day} ${s.start} ${s.end}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
