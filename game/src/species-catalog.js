// species-catalog.js — the eighteen fish of Lantern Ledger Lake.
// Each species knows where it lives, when it feeds, how deep it cruises,
// what it is worth, how hard it fights, and how the fish painter should
// draw it: body proportions, fin shape, markings, and colours. The bite
// picker in cast-and-bite.js reads this table; nothing else hard-codes a
// fish. Rarity runs common -> uncommon -> rare -> legendary.

export const RARITY_LABELS = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  legendary: 'Legendary',
};

export const RARITY_COLOURS = {
  common: '#b8c7c2',
  uncommon: '#7fd4a8',
  rare: '#6db7ff',
  legendary: '#ffc94d',
};

// hours: [first feeding hour, last feeding hour] on the 5.5 -> 20.5 day.
// depth: 0 skims the surface film, 1 hugs the lake bed.
// spots: which of the four spots the species haunts ('any' = everywhere).
// lures: lure ids it prefers; an empty list means it takes anything.
// fight: stamina, burst strength and burst frequency for tension-fight.js.
// shape: bodyDepth and tailFork steer fish-render.js; pattern names the
// marking painter (stripes, spots, bars, speckles, plain, scales, glow).
export const SPECIES_CATALOG = [
  {
    id: 'reedling-minnow', name: 'Reedling Minnow', rarity: 'common',
    minKg: 0.04, maxKg: 0.22, pricePerKg: 26, depth: 0.12,
    hours: [5.5, 20.5], spots: ['reed-shallows', 'lantern-pier'], lures: [],
    fight: { stamina: 14, burst: 0.35, burstRate: 0.5, shake: 0.4 },
    shape: { bodyDepth: 0.30, tailFork: 0.35, snout: 0.5, pattern: 'speckles' },
    colours: { back: '#7d9b76', flank: '#cfe3b8', belly: '#f4f6e2', fin: '#a9c48e', mark: '#5c7a54' },
    flavour: 'A thumb of silver-green that schools where the reeds sigh.',
  },
  {
    id: 'lantern-perch', name: 'Lantern Perch', rarity: 'common',
    minKg: 0.18, maxKg: 0.85, pricePerKg: 44, depth: 0.38,
    hours: [6, 20], spots: ['any'], lures: ['copper-spoon'],
    fight: { stamina: 26, burst: 0.55, burstRate: 0.7, shake: 0.6 },
    shape: { bodyDepth: 0.46, tailFork: 0.30, snout: 0.45, pattern: 'bars' },
    colours: { back: '#3f7d5a', flank: '#e8b64c', belly: '#f7e3ae', fin: '#d97742', mark: '#2c5c40' },
    flavour: 'Striped amber and green; it gathers under the pier lamps.',
  },
  {
    id: 'misty-dace', name: 'Misty Dace', rarity: 'common',
    minKg: 0.12, maxKg: 0.55, pricePerKg: 38, depth: 0.22,
    hours: [5.5, 11], spots: ['misty-inlet', 'reed-shallows'], lures: ['bread-paste'],
    fight: { stamina: 20, burst: 0.45, burstRate: 0.9, shake: 0.7 },
    shape: { bodyDepth: 0.34, tailFork: 0.45, snout: 0.6, pattern: 'plain' },
    colours: { back: '#6d8296', flank: '#c3d4de', belly: '#eef4f6', fin: '#93a9b8', mark: '#546a7d' },
    flavour: 'Pale as inlet fog, gone by the time the sun clears the ridge.',
  },
  {
    id: 'copper-roach', name: 'Copper Roach', rarity: 'common',
    minKg: 0.15, maxKg: 0.7, pricePerKg: 40, depth: 0.3,
    hours: [7, 19], spots: ['lantern-pier', 'reed-shallows'], lures: ['bread-paste', 'worm-cluster'],
    fight: { stamina: 22, burst: 0.5, burstRate: 0.6, shake: 0.5 },
    shape: { bodyDepth: 0.44, tailFork: 0.32, snout: 0.4, pattern: 'scales' },
    colours: { back: '#8a6a4a', flank: '#d9a05b', belly: '#f2ddba', fin: '#c25e3a', mark: '#a8793f' },
    flavour: 'Scales like old pennies; the festival fry-up starts here.',
  },
  {
    id: 'sedge-pikelet', name: 'Sedge Pikelet', rarity: 'uncommon',
    minKg: 0.5, maxKg: 1.9, pricePerKg: 72, depth: 0.34,
    hours: [6, 10.5], spots: ['reed-shallows', 'misty-inlet'], lures: ['feather-jig'],
    fight: { stamina: 42, burst: 0.95, burstRate: 0.55, shake: 0.85 },
    shape: { bodyDepth: 0.28, tailFork: 0.4, snout: 0.95, pattern: 'spots' },
    colours: { back: '#4a6b3f', flank: '#93b06a', belly: '#e6ecc9', fin: '#6d8a4e', mark: '#d8e6a8' },
    flavour: 'A green dart with a duckbill snout and no patience at all.',
  },
  {
    id: 'golden-koi', name: 'Golden Koi', rarity: 'rare',
    minKg: 1.6, maxKg: 5.2, pricePerKg: 150, depth: 0.28,
    hours: [16.5, 20.5], spots: ['lantern-pier', 'reed-shallows'], lures: ['bread-paste', 'honey-dough'],
    fight: { stamina: 68, burst: 0.9, burstRate: 0.65, shake: 0.55 },
    shape: { bodyDepth: 0.48, tailFork: 0.55, snout: 0.42, pattern: 'spots' },
    colours: { back: '#e8892a', flank: '#ffb84d', belly: '#fff0cf', fin: '#ff9d3c', mark: '#fff6e0' },
    flavour: 'Escaped from the shrine pond years ago; the lake kept it golden.',
  },
  {
    id: 'slate-trout', name: 'Slate Trout', rarity: 'uncommon',
    minKg: 0.4, maxKg: 1.6, pricePerKg: 96, depth: 0.55,
    hours: [5.5, 9.5], spots: ['misty-inlet', 'deep-drop-off'], lures: ['feather-jig', 'copper-spoon'],
    fight: { stamina: 48, burst: 1.0, burstRate: 0.8, shake: 0.9 },
    shape: { bodyDepth: 0.36, tailFork: 0.42, snout: 0.62, pattern: 'speckles' },
    colours: { back: '#46586b', flank: '#8fa8ba', belly: '#e8eef0', fin: '#c97b4a', mark: '#2e3d4d' },
    flavour: 'Cold-water muscle from the inlet stream, speckled like slate.',
  },
  {
    id: 'ember-char', name: 'Ember Char', rarity: 'rare',
    minKg: 0.8, maxKg: 2.8, pricePerKg: 132, depth: 0.72,
    hours: [17, 20.5], spots: ['deep-drop-off'], lures: ['glow-grub'],
    fight: { stamina: 62, burst: 1.05, burstRate: 0.7, shake: 0.75 },
    shape: { bodyDepth: 0.38, tailFork: 0.48, snout: 0.58, pattern: 'spots' },
    colours: { back: '#3c3a55', flank: '#7a5a72', belly: '#e2703a', fin: '#d9552c', mark: '#ffb37a' },
    flavour: 'Its belly glows ember-orange where the drop-off falls away.',
  },
  {
    id: 'willow-bream', name: 'Willow Bream', rarity: 'common',
    minKg: 0.3, maxKg: 1.25, pricePerKg: 36, depth: 0.62,
    hours: [9, 18], spots: ['reed-shallows', 'lantern-pier'], lures: ['worm-cluster'],
    fight: { stamina: 30, burst: 0.5, burstRate: 0.4, shake: 0.35 },
    shape: { bodyDepth: 0.58, tailFork: 0.3, snout: 0.38, pattern: 'scales' },
    colours: { back: '#6b7a52', flank: '#b9bf8a', belly: '#ecefc9', fin: '#8a9668', mark: '#97a374' },
    flavour: 'A broad bronze plate that turns sideways and sulks.',
  },
  {
    id: 'night-eel', name: 'Night Eel', rarity: 'uncommon',
    minKg: 0.45, maxKg: 1.8, pricePerKg: 88, depth: 0.85,
    hours: [18.5, 20.5], spots: ['deep-drop-off', 'misty-inlet'], lures: ['worm-cluster', 'glow-grub'],
    fight: { stamina: 54, burst: 0.8, burstRate: 0.5, shake: 1.1 },
    shape: { bodyDepth: 0.22, tailFork: 0.12, snout: 0.7, pattern: 'plain' },
    colours: { back: '#2f3a3a', flank: '#55665c', belly: '#a9b8a4', fin: '#3d4d44', mark: '#22302a' },
    flavour: 'It ties itself in knots around the line, smug as ribbon.',
  },
  {
    id: 'glass-catfish', name: 'Glass Catfish', rarity: 'rare',
    minKg: 1.1, maxKg: 3.6, pricePerKg: 118, depth: 0.8,
    hours: [12, 20.5], spots: ['deep-drop-off'], lures: ['worm-cluster', 'glow-grub'],
    fight: { stamina: 72, burst: 0.85, burstRate: 0.45, shake: 0.5 },
    shape: { bodyDepth: 0.4, tailFork: 0.5, snout: 0.55, pattern: 'glow' },
    colours: { back: '#5a7d8c', flank: '#a8ccd4', belly: '#eefafa', fin: '#7fb2bd', mark: '#d8f6f2' },
    flavour: 'Whiskers first, then a body like bottled lake-light.',
  },
  {
    id: 'festival-carp', name: 'Festival Carp', rarity: 'uncommon',
    minKg: 0.9, maxKg: 3.4, pricePerKg: 64, depth: 0.5,
    hours: [8, 20], spots: ['any'], lures: ['honey-dough', 'bread-paste'],
    fight: { stamina: 58, burst: 0.8, burstRate: 0.6, shake: 0.45 },
    shape: { bodyDepth: 0.5, tailFork: 0.45, snout: 0.45, pattern: 'scales' },
    colours: { back: '#7a5a34', flank: '#c99a4e', belly: '#f0dcb2', fin: '#a8793f', mark: '#8a6535' },
    flavour: 'Heavy, honest, and exactly what the ledger wants to see.',
  },
  {
    id: 'dusk-bass', name: 'Dusk Bass', rarity: 'uncommon',
    minKg: 0.6, maxKg: 2.4, pricePerKg: 104, depth: 0.42,
    hours: [16, 20.5], spots: ['lantern-pier', 'deep-drop-off'], lures: ['copper-spoon', 'feather-jig'],
    fight: { stamina: 56, burst: 1.1, burstRate: 0.75, shake: 0.8 },
    shape: { bodyDepth: 0.44, tailFork: 0.38, snout: 0.6, pattern: 'stripes' },
    colours: { back: '#33503e', flank: '#7da383', belly: '#e4ecd4', fin: '#4a7055', mark: '#223a2c' },
    flavour: 'It hunts the lantern shadows the moment the lamps are lit.',
  },
  {
    id: 'paper-moonfish', name: 'Paper Moonfish', rarity: 'rare',
    minKg: 0.25, maxKg: 0.9, pricePerKg: 170, depth: 0.18,
    hours: [18, 20.5], spots: ['misty-inlet', 'lantern-pier'], lures: ['glow-grub'],
    fight: { stamina: 38, burst: 0.9, burstRate: 1.0, shake: 0.95 },
    shape: { bodyDepth: 0.66, tailFork: 0.6, snout: 0.35, pattern: 'glow' },
    colours: { back: '#c9d6e8', flank: '#eef2fa', belly: '#ffffff', fin: '#b8cbe8', mark: '#8fb0dd' },
    flavour: 'Round and pale as a festival lantern that learned to swim.',
  },
  {
    id: 'stone-loach', name: 'Stone Loach', rarity: 'common',
    minKg: 0.08, maxKg: 0.4, pricePerKg: 30, depth: 0.92,
    hours: [6, 20], spots: ['deep-drop-off', 'misty-inlet'], lures: ['worm-cluster'],
    fight: { stamina: 16, burst: 0.4, burstRate: 0.6, shake: 0.65 },
    shape: { bodyDepth: 0.26, tailFork: 0.3, snout: 0.55, pattern: 'bars' },
    colours: { back: '#5c5548', flank: '#9a8f76', belly: '#ddd3ba', fin: '#7a705c', mark: '#443e32' },
    flavour: 'Mottled like the stones it naps between, whiskers twitching.',
  },
  {
    id: 'crimson-rudd', name: 'Crimson Rudd', rarity: 'uncommon',
    minKg: 0.3, maxKg: 1.1, pricePerKg: 78, depth: 0.2,
    hours: [10, 17], spots: ['reed-shallows'], lures: ['bread-paste', 'feather-jig'],
    fight: { stamina: 34, burst: 0.75, burstRate: 0.85, shake: 0.7 },
    shape: { bodyDepth: 0.42, tailFork: 0.4, snout: 0.42, pattern: 'plain' },
    colours: { back: '#7d4a3a', flank: '#d98a5a', belly: '#f6e0c2', fin: '#c23b2e', mark: '#a85a40' },
    flavour: 'Red fins flashing in the reed shallows at midday.',
  },
  {
    id: 'old-lantern-sturgeon', name: 'Old Lantern Sturgeon', rarity: 'legendary',
    minKg: 6.5, maxKg: 14.0, pricePerKg: 210, depth: 0.88,
    hours: [17.5, 20.5], spots: ['deep-drop-off'], lures: ['glow-grub', 'worm-cluster'],
    fight: { stamina: 130, burst: 1.25, burstRate: 0.5, shake: 0.6 },
    shape: { bodyDepth: 0.34, tailFork: 0.7, snout: 0.9, pattern: 'bars' },
    colours: { back: '#3a4450', flank: '#6d7d8a', belly: '#c9d2d4', fin: '#4d5a66', mark: '#e8d9a8' },
    flavour: 'Older than the pier. The ferryman swears it carries a lamp.',
  },
  {
    id: 'moonledger-carp', name: 'Moonledger Carp', rarity: 'legendary',
    minKg: 4.2, maxKg: 9.5, pricePerKg: 260, depth: 0.45,
    hours: [18.5, 20.5], spots: ['lantern-pier'], lures: ['honey-dough'],
    fight: { stamina: 115, burst: 1.15, burstRate: 0.65, shake: 0.7 },
    shape: { bodyDepth: 0.52, tailFork: 0.6, snout: 0.5, pattern: 'glow' },
    colours: { back: '#8a6a2a', flank: '#f2c14e', belly: '#fff3d0', fin: '#e8a83c', mark: '#fff8e0' },
    flavour: 'One scale for every catch ever written in the ledger. Or so they say.',
  },
];

export function speciesById(speciesId) {
  for (const species of SPECIES_CATALOG) {
    if (species.id === speciesId) return species;
  }
  return SPECIES_CATALOG[0];
}

export function speciesFeedsAtHour(species, hour) {
  return hour >= species.hours[0] && hour <= species.hours[1];
}

export function speciesHauntsSpot(species, spotId) {
  return species.spots.includes('any') || species.spots.includes(spotId);
}

export function rollSpeciesWeightKg(random, species) {
  // Weights skew small: a squared roll makes true giants a story, not a norm.
  const skew = Math.pow(random(), 1.6);
  const kilograms = species.minKg + skew * (species.maxKg - species.minKg);
  return Math.round(kilograms * 100) / 100;
}

export function priceForCatch(species, kilograms) {
  const rarityBonus = { common: 1, uncommon: 1.15, rare: 1.35, legendary: 1.8 }[species.rarity];
  return Math.max(2, Math.round(species.pricePerKg * kilograms * rarityBonus));
}

export function fishLengthPixels(species, kilograms) {
  const heft = Math.cbrt(kilograms);
  const base = 54 + heft * 52;
  return Math.round(Math.min(230, base));
}
