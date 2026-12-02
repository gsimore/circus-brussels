/*
 * Pages the robot watches. Each source belongs to a venue in site/data/venues.json.
 * `root` is a CSS selector for the part of the page that holds the timetable; leave it
 * out to use the page's main content. Add a source by appending an entry here.
 */
export const SOURCES = [
  { id: 'trapeze-ateliers', venue: 'trapeze-asbl', url: 'https://www.trapeze-asbl.be/ateliers-hebdomadaires/' },
  { id: 'trapeze-agenda', venue: 'trapeze-asbl', url: 'https://www.trapeze-asbl.be/agenda/' },

  { id: 'ecbru-courses', venue: 'ecbru', url: 'https://www.ecbru.be/cours-a-lannee/' },
  { id: 'ecbru-trapeze', venue: 'ecbru', url: 'https://www.ecbru.be/amateur-en-cirque/cours-a-lannee/trapeze/' },
  { id: 'ecbru-silks', venue: 'ecbru', url: 'https://www.ecbru.be/amateur-en-cirque/cours-a-lannee/tissu/' },
  { id: 'ecbru-chinese-pole', venue: 'ecbru', url: 'https://www.ecbru.be/amateur-en-cirque/cours-a-lannee/mat-chinois-2/' },
  { id: 'ecbru-open-training', venue: 'ecbru', url: 'https://www.ecbru.be/entrainements-libres/' },
  { id: 'ecbru-adult-workshops', venue: 'ecbru', url: 'https://www.ecbru.be/stages-adultes-2/' },

  { id: 'zonder-handen-open', venue: 'zonder-handen', url: 'https://circuszonderhanden.be/onze-lessen/trainen-in-groep/' },
  { id: 'zonder-handen-adults', venue: 'zonder-handen', url: 'https://circuszonderhanden.be/onze-lessen/acrobatie-volwassenen-18/' },

  { id: 'initiation-silks-beginner', venue: 'initiation-cirque', url: 'https://www.initiation-cirque.be/cours/tissu-aerien-debutant-bruxelles-ixelles' },
  { id: 'initiation-silks-advanced', venue: 'initiation-cirque', url: 'https://www.initiation-cirque.be/cours/cours-tissu-aerien-avance-bruxelles-ixelles' },

  { id: 'atelier-prices', venue: 'atelier-du-trapeze', url: 'https://atelier-trapeze.be/tarifs-atelier-du-trapeze/' },
  { id: 'atelier-courses', venue: 'atelier-du-trapeze', url: 'https://atelier-trapeze.be/cours/' },
  { id: 'atelier-silks', venue: 'atelier-du-trapeze', url: 'https://atelier-trapeze.be/tissu-aerien/' },

  { id: 'up-adults', venue: 'up', url: 'https://upupup.be/formations/formations-adultes/' },
];
