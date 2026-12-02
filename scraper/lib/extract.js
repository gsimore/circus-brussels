import * as cheerio from 'cheerio';

const USER_AGENT =
  'circus-brussels-directory/1.0 (+https://github.com/gsimore/circus-brussels; checks public timetables once a week)';

const BLOCK = 'p,br,li,tr,h1,h2,h3,h4,h5,h6,div,section,article,td,th,dt,dd,table,ul,ol';
const NOISE = 'script,style,noscript,svg,iframe,form,nav,header,footer,.cookie,.cookies,#cookie-notice,.cmplz-cookiebanner';
const DEFAULT_ROOTS = ['main', 'article', '.entry-content', '#content', 'body'];

/* Pages behind a bot wall come back as a challenge page, not the timetable. */
const BLOCKED_MARKERS = ['Attention Required! | Cloudflare', 'Just a moment...', 'cf-browser-verification'];

export async function fetchPage(url, { timeoutMs = 30000, retries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': USER_AGENT, 'accept-language': 'fr-BE,fr;q=0.9,nl;q=0.8,en;q=0.7' },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      const html = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (BLOCKED_MARKERS.some((m) => html.includes(m))) throw new Error('blocked by the site\'s bot protection');
      return html;
    } catch (err) {
      lastError = err.cause ? new Error(`${err.message}: ${err.cause.code || err.cause.message}`) : err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
  throw lastError;
}

/*
 * Collapsed sections ("Horaires ▸") stay in: their hours are often the part that matters.
 * Reduces a page to the lines a person would read, one block per line, plus a line for
 * each PDF and image in the content. Several schools publish prices or timetables only
 * as an image or a PDF, so a new file name is how the robot notices those changing.
 */
export function extractText(html, pageUrl, rootSelector) {
  const $ = cheerio.load(html);
  $(NOISE).remove();
  let root;
  for (const sel of rootSelector ? [rootSelector] : DEFAULT_ROOTS) {
    root = $(sel).first();
    if (root.length && root.text().trim().length > 200) break;
  }
  const files = [];
  root.find('a[href$=".pdf"], a[href*=".pdf?"]').each((_, a) => files.push(`[pdf] ${fileName($(a).attr('href'), pageUrl)}`));
  root.find('img[src]').each((_, img) => {
    if ($(img).attr('src').startsWith('data:')) return; // lazy-load placeholders
    const name = fileName($(img).attr('src'), pageUrl);
    if (!/logo|icon|favicon|loading|spinner|\.svg$/i.test(name)) files.push(`[image] ${name}`);
  });
  root.find(BLOCK).each((_, el) => { $(el).prepend('\n').append('\n'); });
  root.find('td,th').each((_, el) => { $(el).prepend(' | '); });

  const lines = root
    .text()
    .split('\n')
    .map((l) => l.replace(/[\s ]+/g, ' ').trim())
    .filter((l) => l && l !== '|' && !/^[|\s]+$/.test(l));
  return [...dedupeConsecutive(lines), ...[...new Set(files)].sort()].join('\n') + '\n';
}

function fileName(href, base) {
  try {
    return decodeURIComponent(new URL(href, base).pathname.split('/').pop());
  } catch {
    return href;
  }
}

function dedupeConsecutive(lines) {
  return lines.filter((l, i) => l !== lines[i - 1]);
}
