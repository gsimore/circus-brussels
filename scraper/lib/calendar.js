import ICAL from 'ical.js';

/*
 * Expands an iCalendar feed into the occurrences that overlap [from, to], applying its
 * recurrence rules, excluded dates and edited single occurrences (RECURRENCE-ID).
 * Timed occurrences come back as UTC ISO strings; all-day ones as YYYY-MM-DD dates
 * with `allDay: true` and an exclusive end date.
 */
export function expandCalendar(icsText, from, to) {
  const root = new ICAL.Component(ICAL.parse(icsText));
  for (const tz of root.getAllSubcomponents('vtimezone')) {
    const zone = new ICAL.Timezone(tz);
    if (!ICAL.TimezoneService.has(zone.tzid)) ICAL.TimezoneService.register(zone.tzid, zone);
  }

  const masters = new Map();
  const exceptions = [];
  for (const vevent of root.getAllSubcomponents('vevent')) {
    const ev = new ICAL.Event(vevent);
    if (ev.isRecurrenceException()) exceptions.push(ev);
    else masters.set(ev.uid, ev);
  }
  for (const ex of exceptions) masters.get(ex.uid)?.relateException(ex);

  const out = [];
  for (const ev of masters.values()) {
    if (!ev.isRecurring()) {
      pushIfOverlaps(out, ev, ev.startDate, ev.endDate, from, to);
      continue;
    }
    const it = ev.iterator();
    for (let next = it.next(), guard = 0; next && guard < 5000; next = it.next(), guard++) {
      if (next.toJSDate() > to) break;
      const occ = ev.getOccurrenceDetails(next);
      pushIfOverlaps(out, occ.item, occ.startDate, occ.endDate, from, to);
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

function pushIfOverlaps(out, item, start, end, from, to) {
  end = end ?? start;
  if (end.toJSDate() <= from || start.toJSDate() >= to) return;
  const allDay = start.isDate;
  out.push({
    start: allDay ? start.toString() : start.toJSDate().toISOString(),
    end: allDay ? end.toString() : end.toJSDate().toISOString(),
    allDay,
    title: item.summary ?? '',
    category: item.component.getFirstPropertyValue('categories') ?? '',
    location: (item.location ?? '').replace(/\\,/g, ','),
  });
}
