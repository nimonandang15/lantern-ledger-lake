// tackle-shop.js — rods, lures and bait at the dock shop, and the rules
// for buying and equipping them. Gear is not decoration: rods change cast
// reach, line strength and reel speed; lures change which species notice
// you and how deep the bait fishes; bait is spent a pinch per cast and
// makes bites come sooner.

export const ROD_CATALOG = [
  {
    id: 'willow-switch', name: 'Willow Switch', price: 0,
    castReach: 0.86, lineStrength: 0.8, reelSpeed: 0.85, tensionGrace: 0.8,
    colour: '#a8793f', blurb: 'Cut from the shore willows. Honest, whippy, free.',
  },
  {
    id: 'pier-keeper', name: 'Pier Keeper', price: 260,
    castReach: 1.0, lineStrength: 1.0, reelSpeed: 1.0, tensionGrace: 1.0,
    colour: '#6d4a2f', blurb: 'The ferryman\u2019s spare. Balanced for lantern water.',
  },
  {
    id: 'ledger-master', name: 'Ledger Master', price: 640,
    castReach: 1.16, lineStrength: 1.28, reelSpeed: 1.18, tensionGrace: 1.3,
    colour: '#33475e', blurb: 'Graphite and brass. Giants stop feeling like rumours.',
  },
];

export const LURE_CATALOG = [
  {
    id: 'bread-paste', name: 'Bread Paste', price: 0, depth: 0.18,
    appeal: 1.0, colour: '#f2e3c2', shape: 'blob',
    blurb: 'Shrine-pond classic. Koi and roach cannot resist it.',
  },
  {
    id: 'worm-cluster', name: 'Worm Cluster', price: 90, depth: 0.78,
    appeal: 1.08, colour: '#c97b8a', shape: 'worms',
    blurb: 'Sinks deep and wriggles. Catfish and eel country.',
  },
  {
    id: 'copper-spoon', name: 'Copper Spoon', price: 150, depth: 0.45,
    appeal: 1.12, colour: '#e8892a', shape: 'spoon',
    blurb: 'Flashes like a falling coin. Perch and bass strike it.',
  },
  {
    id: 'feather-jig', name: 'Feather Jig', price: 210, depth: 0.34,
    appeal: 1.16, colour: '#7fd4a8', shape: 'feather',
    blurb: 'Pulses on the sink. Trout and pikelets chase the flutter.',
  },
  {
    id: 'honey-dough', name: 'Honey Dough', price: 320, depth: 0.4,
    appeal: 1.22, colour: '#ffc94d', shape: 'blob',
    blurb: 'Festival recipe, secret ratio. Carp queue for a taste.',
  },
  {
    id: 'glow-grub', name: 'Glow Grub', price: 430, depth: 0.68,
    appeal: 1.3, colour: '#a8f2d8', shape: 'grub',
    blurb: 'Lantern-fed grubs that shine. Dusk hunters home in.',
  },
];

export const BAIT_PACK = {
  id: 'bait-pinch', name: 'Bait Pinches x10', price: 40, pinches: 10,
  blurb: 'A pinch per cast; bites arrive sooner and bolder.',
};

export function rodById(rodId) {
  for (const rod of ROD_CATALOG) if (rod.id === rodId) return rod;
  return ROD_CATALOG[0];
}

export function lureById(lureId) {
  for (const lure of LURE_CATALOG) if (lure.id === lureId) return lure;
  return LURE_CATALOG[0];
}

export function shopShelfRows(state) {
  const rows = [];
  for (const rod of ROD_CATALOG) {
    rows.push({
      kind: 'rod', id: rod.id, name: rod.name, price: rod.price,
      blurb: rod.blurb, colour: rod.colour,
      owned: state.ownedRods.includes(rod.id),
      equipped: state.equippedRodId === rod.id,
      statLine: `Reach ${Math.round(rod.castReach * 100)}  Line ${Math.round(rod.lineStrength * 100)}  Reel ${Math.round(rod.reelSpeed * 100)}`,
    });
  }
  for (const lure of LURE_CATALOG) {
    rows.push({
      kind: 'lure', id: lure.id, name: lure.name, price: lure.price,
      blurb: lure.blurb, colour: lure.colour,
      owned: state.ownedLures.includes(lure.id),
      equipped: state.equippedLureId === lure.id,
      statLine: `Depth ${Math.round(lure.depth * 100)}  Appeal ${Math.round(lure.appeal * 100)}`,
    });
  }
  rows.push({
    kind: 'bait', id: BAIT_PACK.id, name: BAIT_PACK.name, price: BAIT_PACK.price,
    blurb: BAIT_PACK.blurb, colour: '#d9a05b',
    owned: false, equipped: false,
    statLine: `You carry ${state.baitPinches} pinches`,
  });
  return rows;
}

export function canAffordRow(state, row) {
  return state.coins >= row.price;
}

export function buyOrEquipShopRow(state, row) {
  // Returns a short message for the toast line; mutates the purse and gear.
  if (row.kind === 'bait') {
    if (!canAffordRow(state, row)) return 'Not enough coins for bait.';
    state.coins -= BAIT_PACK.price;
    state.baitPinches += BAIT_PACK.pinches;
    return `Bought ${BAIT_PACK.pinches} bait pinches.`;
  }
  if (row.kind === 'rod') {
    if (state.ownedRods.includes(row.id)) {
      state.equippedRodId = row.id;
      return `${row.name} in hand.`;
    }
    if (!canAffordRow(state, row)) return `The ${row.name} costs ${row.price}c.`;
    state.coins -= row.price;
    state.ownedRods.push(row.id);
    state.equippedRodId = row.id;
    return `Bought the ${row.name}. Cast farther, fear less.`;
  }
  if (row.kind === 'lure') {
    if (state.ownedLures.includes(row.id)) {
      state.equippedLureId = row.id;
      return `${row.name} tied on.`;
    }
    if (!canAffordRow(state, row)) return `${row.name} costs ${row.price}c.`;
    state.coins -= row.price;
    state.ownedLures.push(row.id);
    state.equippedLureId = row.id;
    return `Bought ${row.name}. New fish will notice you.`;
  }
  return 'The shopkeeper shrugs.';
}

export function ownedLureCycle(state, direction) {
  const owned = LURE_CATALOG.filter((lure) => state.ownedLures.includes(lure.id));
  if (owned.length === 0) return lureById(state.equippedLureId);
  const currentIndex = owned.findIndex((lure) => lure.id === state.equippedLureId);
  const nextIndex = ((currentIndex + direction) % owned.length + owned.length) % owned.length;
  state.equippedLureId = owned[nextIndex].id;
  return owned[nextIndex];
}

export function sellAllCatchValue(ledgerEntries) {
  let total = 0;
  for (const entry of ledgerEntries) {
    if (!entry.sold) total += entry.price;
  }
  return total;
}

export function sellAllCatch(state) {
  let earned = 0;
  let soldCount = 0;
  for (const entry of state.ledger) {
    if (!entry.sold) {
      entry.sold = true;
      earned += entry.price;
      soldCount += 1;
    }
  }
  state.coins += earned;
  state.totalEarned += earned;
  return { earned, soldCount };
}
