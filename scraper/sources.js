/*
 * Pages the robot watches: only pages about artist training and open practice, not
 * recreational classes. Each source belongs to a venue in site/data/venues.json.
 * `root` is a CSS selector for the part of the page that holds the timetable; leave it
 * out to use the page's main content. Add a source by appending an entry here.
 */
export const SOURCES = [
  { id: 'up-pro-training', venue: 'up', url: 'https://upupup.be/trainings/entrainements-pros/' },
  { id: 'up-pro-meetups', venue: 'up', url: 'https://upupup.be/trainings/rencontres-pros/' },

  { id: 'trapeze-ateliers', venue: 'trapeze-asbl', url: 'https://www.trapeze-asbl.be/ateliers-hebdomadaires/' },

  { id: 'ecbru-open-training', venue: 'ecbru', url: 'https://www.ecbru.be/entrainements-libres/' },

  { id: 'atelier-autonomous', venue: 'atelier-du-trapeze', url: 'https://atelier-trapeze.be/cours/' },

  { id: 'zonder-handen-open', venue: 'zonder-handen', url: 'https://circuszonderhanden.be/onze-lessen/trainen-in-groep/' },

  /*
   * Workshops and masterclasses for working artists, at venues that otherwise only teach
   * recreational classes. Dates found here are copied into `workshops` in venues.json by hand.
   */
  { id: 'initiation-silks-masterclass', venue: 'workshops', url: 'https://www.initiation-cirque.be/stages/masterclass-tissu-aerien-bruxelles-ixelles' },
];
