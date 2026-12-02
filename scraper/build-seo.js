/*
 * Fills site/index.html's two search-engine placeholders from site/data/venues.json, just before
 * the site is published: `<!-- seo:jsonld -->` in the head and `<!-- seo:places -->` in the Places
 * list. The copy in the repository keeps the placeholders.
 * SITE_URL is the published address, ending in a slash.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { placesHtml, structuredData } from './lib/seo.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, '..', 'site');
const siteUrl = process.env.SITE_URL || 'https://gsimore.github.io/circus-brussels/';
const { venues } = JSON.parse(await readFile(join(SITE, 'data', 'venues.json'), 'utf8'));
const file = join(SITE, 'index.html');
let html = await readFile(file, 'utf8');

for (const marker of ['<!-- seo:jsonld -->', '<!-- seo:places -->']) {
  if (!html.includes(marker)) throw new Error(`${marker} is missing from site/index.html`);
}
html = html
  .replace('<!-- seo:jsonld -->', () => `<script type="application/ld+json">\n${structuredData(venues, siteUrl)}\n</script>`)
  .replace('<!-- seo:places -->', () => placesHtml(venues));
await writeFile(file, html);
console.log(`index.html: ${venues.length} spaces written for search engines`);
