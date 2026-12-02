/*
 * What search engines read without running the page's script: each space as plain HTML in the
 * Places list, and as schema.org structured data. The page's script replaces the HTML on load.
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const AUDIENCE = { pro: 'Professional artists', experienced: 'Experienced, autonomous', open: 'Open to all levels' };
const DISCIPLINE = {
  trapeze: 'Flying trapeze', static: 'Static trapeze', silks: 'Silks', hoop: 'Hoop', rope: 'Rope', straps: 'Straps',
  byo: 'Your own aerial apparatus', aerial: 'Aerial', chinesepole: 'Chinese pole', acro: 'Acro', handstand: 'Handstands',
  juggling: 'Juggling', balance: 'Balance / Cyr wheel', pole: 'Pole dance',
};

export function placesHtml(venues) {
  return venues.map((v) => `<article class="vcard"><h3 class="vname">${esc(v.name)}</h3>`
    + `<div class="addr">${esc(v.address)}</div>`
    + `<p class="sum">${esc(AUDIENCE[v.audience] ?? '')} · ${esc(v.disciplines.map((d) => DISCIPLINE[d] ?? d).join(', '))}</p>`
    + `<p>${esc(v.access)}</p></article>`).join('\n');
}

export function structuredData(venues, siteUrl) {
  const graph = [
    {
      '@type': 'WebSite',
      name: 'Allez hop!',
      alternateName: 'Allez hop! Circus training in Brussels',
      url: siteUrl,
      inLanguage: 'en',
      description: 'Where circus artists can train in Brussels: open trainings, aerial rigging and practice spaces, with a weekly calendar and map.',
    },
    {
      '@type': 'ItemList',
      name: 'Circus training spaces in Brussels',
      itemListElement: venues.map((v, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'SportsActivityLocation',
          name: v.name,
          description: [v.who, v.access].filter(Boolean).join(' '),
          address: {
            '@type': 'PostalAddress',
            streetAddress: v.address,
            ...(v.address.match(/\b1\d{3}\b/) ? { postalCode: v.address.match(/\b1\d{3}\b/)[0] } : {}),
            addressLocality: 'Brussels',
            addressCountry: 'BE',
          },
          geo: { '@type': 'GeoCoordinates', latitude: v.lat, longitude: v.lon },
          ...(v.url ? { url: v.url } : {}),
        },
      })),
    },
  ];
  /* `<` is escaped so no venue text can close the script element. */
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 1).replace(/</g, '\\u003c');
}
