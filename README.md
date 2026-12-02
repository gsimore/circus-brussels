# Where to Fly in Brussels

A directory of where circus artists can train in Brussels: open trainings, practice slots and
spaces with rigging. Recreational classes are out of scope; a class is listed only when it
serves working artists (a pro workshop, say), so check that before adding one. The site has a
map, the next two weeks from venues' own calendars, a typical week, a subscribable calendar
and a card per space. It is a static site on
GitHub Pages, kept current by a robot that reads each school's timetable pages every morning.

## How it stays current

The listings in `site/data/venues.json` are written by a person. The robot never edits them.
It watches the artist-training pages listed in `scraper/sources.js` (not class pages) and
tells you when one changes:

1. Every morning the `Check venue pages and publish` workflow fetches each page and reduces it
   to its readable text, plus the names of any PDFs and images, since some schools publish
   prices or timetables only that way.
2. It compares that text with the snapshot in `scraper/snapshots/` that was last reviewed.
3. When a page differs, it opens (or adds to) the pull request **Venue pages changed: review
   the timetables**. The description shows the changed lines, and any day-and-time slots on
   the page that the site doesn't list.
4. You edit `site/data/venues.json` on that pull request's branch (`robot/page-changes`) if
   the change matters for adults, then merge. Merging marks the pages as reviewed. If nothing
   needs changing, merge anyway; closing it unmerged means the same change is reported again
   the next morning.
5. Every run also redeploys the site. While a change awaits review, its venue's card says so.

Some venues keep a public calendar of their own (Trapèze ASBL's artist training is on Teamup).
Those calendars are read every two hours (`scraper/live.js`) and shown on the site as they are,
with no review step, since the venue itself is the source.

Pages the robot can't read (a timeout, or bot protection) are listed in the pull request
description and marked on the site, and never count as a change.

## Editing a listing

Each venue in `site/data/venues.json` has:

| Field | What it holds |
|---|---|
| `id`, `name`, `short` | Identifier, full name, and the short name used on the map and week grid |
| `address`, `lat`, `lon` | Street address and its position (OpenStreetMap's Nominatim gives both) |
| `disciplines` | Any of `trapeze` (flying), `static`, `silks`, `hoop`, `rope`, `straps`, `chinesepole`, `acro`, `handstand`, `juggling`, `balance`, `pole`; any of the first six marks the space as aerial. Chinese pole is its own category: a space with it and no aerial rigging shows in purple |
| `audience`, `who` | `pro` (professional artists only), `experienced` (autonomous practitioners) or `open` (all levels), and a sentence on who may come |
| `formats` | Any of `open`, `dropin`, `subscription`, `course`, `workshop` |
| `access`, `rigging`, `langs`, `price`, `contact`, `notes` | Free text shown on the card |
| `season` | `from` / `until` dates; the calendar repeats sessions only within them |
| `liveCalendar` | A calendar the venue keeps itself: `name`, `feed` (iCalendar URL), `page`, and `ignoreCategories` to hide (Trapèze ASBL's "Only Cross First Space"). Its next four weeks appear under "Next two weeks" without review, refreshed every two hours |
| `sessions` | Weekly slots: `day` (0 = Monday), `start`, `end`, `label`, `disc`, `kind` (`class` or `open`) |
| `ignoredSlots` | Slots on the venue's pages deliberately left off, such as recreational classes, so the robot stops reporting them |
| `status` | `ok`, or `check` to show an "Unconfirmed" badge |
| `checked`, `sourceUrl` | When a person last confirmed the listing, and where |

Workshops and masterclasses for working artists go in the top-level `workshops` list, one entry
each: `title`, `start` and `end` (YYYY-MM-DD), optional `time`, `host`, `where`, `who`, `price`
and `url`. They leave the site after their end date. Pages that announce them are watched with
`venue: 'workshops'` in `scraper/sources.js`; when one changes, the review pull request lists
the upcoming dates it finds.

To watch another page, add it to `scraper/sources.js`. Its first run records a snapshot
without reporting a change.

## Running it locally

```bash
cd scraper
npm ci
npm test                 # parser and extractor tests
node scrape.js           # fetch every page; writes snapshots/, out/report.md, ../site/data/status.json
node scrape.js --only ecbru-silks
node live.js             # writes ../site/data/live.json from venues' own calendars
node build-ics.js        # writes ../site/calendar.ics
cd ../site && python3 -m http.server 8000
```

Node 20 or later. Behind an HTTPS proxy, run Node 22.21+ with `NODE_USE_ENV_PROXY=1`.

## Setup on GitHub

- **Settings → Pages → Source: GitHub Actions.**
- **Settings → Actions → General → Workflow permissions:** tick *Allow GitHub Actions to
  create and approve pull requests*, so the robot can open its review pull request.
- GitHub Pages needs a public repository on a free plan.

## Credits

Map data © OpenStreetMap contributors, tiles © CARTO. The robot identifies itself in its
User-Agent, reads each page once a day, and only reads public pages.
