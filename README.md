# Allez hop!

Allez hop! is a directory of where circus artists can train in Brussels: open trainings, practice slots and
spaces with rigging. Recreational classes are out of scope; a class is listed only when it
serves working artists (a pro workshop, say), so check that before adding one. The site has a
map, a calendar of the coming week (venues' own calendars plus listed weekly sessions), a subscribable calendar
and a card per space. It is a static site on
GitHub Pages, kept current by a robot that reads each school's timetable pages every Monday.

## How it stays current

The listings in `site/data/venues.json` are written by a person. The robot never edits them.
It watches the artist-training pages listed in `scraper/sources.js` (not class pages) and
records what changes:

1. Every Monday morning the `Check venue pages and publish` workflow fetches each page and reduces it
   to its readable text, plus the names of any PDFs and images, since some schools publish
   prices or timetables only that way.
2. It compares that text with the page's last snapshot in `scraper/snapshots/`.
3. When a page differs, it commits the new snapshot straight to `main`. The commit message,
   and the top of `scraper/CHANGES.md`, show the changed lines, any day-and-time slots the
   site doesn't list, and any upcoming dates on workshop pages.
4. Read the change and update `site/data/venues.json` if it matters for artist training.
5. Every run also redeploys the site. For 14 days after a venue's page changes, its card says
   so, so visitors know to check.

Some venues keep a public calendar of their own (Trapèze ASBL's artist training is on Teamup).
Those calendars are read every two hours (`scraper/live.js`) and shown on the site as they are,
since the venue itself is the source.

Pages the robot can't read (a timeout, or bot protection) are listed in the report and marked
on the site, and never count as a change.

## Editing a listing

Each venue in `site/data/venues.json` has:

| Field | What it holds |
|---|---|
| `id`, `name`, `short` | Identifier, full name, and the short name used on the map and week grid |
| `address`, `lat`, `lon` | Street address and its position (OpenStreetMap's Nominatim gives both) |
| `place` | Where to go, in one line (room or building, street, commune), shown under each of the venue's sessions in the calendar |
| `disciplines` | Any of `trapeze` (flying), `static`, `silks`, `hoop`, `rope`, `straps`, `byo`, `aerial`, `chinesepole`, `acro`, `handstand`, `juggling`, `balance`, `pole`; any of the first eight marks the space as aerial. `aerial` is for a space high enough for aerial whose rigging is unknown. `byo` means fixed rigging points where artists hang their own apparatus; use it instead of listing apparatus the venue doesn't provide. Chinese pole is its own category: a space with it and no aerial rigging shows in purple |
| `audience`, `who` | `pro` (professional artists only), `experienced` (autonomous practitioners) or `open` (all levels), and a sentence on who may come |
| `formats` | Any of `open`, `dropin`, `subscription`, `course`, `workshop` |
| `access`, `rigging`, `langs`, `price`, `contact`, `notes` | Free text shown on the card |
| `season` | `from` / `until` dates; the calendar repeats sessions only within them |
| `liveCalendar` | A calendar the venue keeps itself: `name`, `feed` (iCalendar URL), `page`, `ignoreCategories` to hide (Trapèze ASBL's "Only Cross First Space"), and `places`: `match` (lowercase, no accents) and `where`, which spells out the room an event's location or title names. Its events appear in "This week", refreshed every two hours, in place of the venue's listed `sessions` |
| `sessions` | Weekly slots: `day` (0 = Monday), `start`, `end`, `label`, `disc`, `kind` (`class` or `open`), and `where` when the session is somewhere other than `place` |
| `ignoredSlots` | Slots on the venue's pages deliberately left off, such as recreational classes, so the robot stops reporting them |
| `status` | `ok`, or `check` to show an "Unconfirmed" badge |
| `checked`, `sourceUrl` | When a person last confirmed the listing, and where |

Workshops and masterclasses for working artists go in the top-level `workshops` list, one entry
each: `title`, `start` and `end` (YYYY-MM-DD), optional `time`, `host`, `where`, `who`, `price`
and `url`. They leave the site after their end date. Pages that announce them are watched with
`venue: 'workshops'` in `scraper/sources.js`; when one changes, the report lists the upcoming
dates it finds.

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
node build-seo.js        # fills index.html's search-engine placeholders (the workflow does this before publishing; don't commit the result)
cd ../site && python3 -m http.server 8000
```

Node 20 or later. Behind an HTTPS proxy, run Node 22.21+ with `NODE_USE_ENV_PROXY=1`.

## Search engines

The page names its subject in English, French and Dutch (title, description, and a short
paragraph in each language under About), and carries share-preview tags with `site/og.png`.
Before publishing, `scraper/build-seo.js` writes every space into the page as plain HTML and as
schema.org data, so a search engine reads them without running the page's script.
`site/robots.txt` and `site/sitemap.xml` point crawlers at the one page.

To be found sooner, add the site in Google Search Console and Bing Webmaster Tools and submit
`https://gsimore.github.io/circus-brussels/sitemap.xml`; links from venues' and circus groups'
own sites help most.

## Setup on GitHub

- **Settings → Pages → Source: GitHub Actions.**
- GitHub Pages needs a public repository on a free plan.

## Credits

Map data and tiles © OpenStreetMap contributors. The robot identifies itself in its
User-Agent, reads each page once a week, and only reads public pages.
