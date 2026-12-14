// catch-log-ledger.js — the ledger itself: every landed fish written down
// with species, weight, price, spot and hour, plus the journal of which
// of the eighteen species have ever been caught. The log panel and the
// day summary read from here; the shop sells from here.

import { SPECIES_CATALOG, speciesById } from './species-catalog.js';
import { formatClockHour, formatWeightKg } from './rng-and-math.js';

export function recordCatchInLedger(state, species, kilograms, price, spotName) {
  const entry = {
    speciesId: species.id,
    speciesName: species.name,
    rarity: species.rarity,
    kilograms,
    price,
    spotName,
    day: state.day,
    hour: state.hour,
    sold: false,
    personalBest: isPersonalBest(state, species.id, kilograms),
  };
  state.ledger.push(entry);
  state.journal[species.id] = true;
  state.catchesToday += 1;
  state.catchesTotal += 1;
  if (species.rarity === 'legendary') state.legendaryCaught = true;
  return entry;
}

export function isPersonalBest(state, speciesId, kilograms) {
  let bestSoFar = 0;
  for (const entry of state.ledger) {
    if (entry.speciesId === speciesId && entry.kilograms > bestSoFar) {
      bestSoFar = entry.kilograms;
    }
  }
  return kilograms > bestSoFar;
}

export function ledgerEntriesForDay(state, dayNumber) {
  return state.ledger.filter((entry) => entry.day === dayNumber);
}

export function dayWorthCoins(state, dayNumber) {
  let worth = 0;
  for (const entry of ledgerEntriesForDay(state, dayNumber)) worth += entry.price;
  return worth;
}

export function unsoldWorthCoins(state) {
  let worth = 0;
  for (const entry of state.ledger) {
    if (!entry.sold) worth += entry.price;
  }
  return worth;
}

export function journalCompletion(state) {
  let found = 0;
  for (const species of SPECIES_CATALOG) {
    if (state.journal[species.id]) found += 1;
  }
  return { found, total: SPECIES_CATALOG.length };
}

export function heaviestCatch(state) {
  let heaviest = null;
  for (const entry of state.ledger) {
    if (!heaviest || entry.kilograms > heaviest.kilograms) heaviest = entry;
  }
  return heaviest;
}

export function rarestCatch(state) {
  const rank = { common: 0, uncommon: 1, rare: 2, legendary: 3 };
  let rarest = null;
  for (const entry of state.ledger) {
    if (!rarest || rank[entry.rarity] > rank[rarest.rarity]) rarest = entry;
  }
  return rarest;
}

export function ledgerRowText(entry) {
  const soldMark = entry.sold ? 'sold' : `${entry.price}c`;
  const bestMark = entry.personalBest ? '  PB!' : '';
  return `${entry.speciesName}  ${formatWeightKg(entry.kilograms)}  ${soldMark}${bestMark}`;
}

export function ledgerRowDetail(entry) {
  return `Day ${entry.day}  ${formatClockHour(entry.hour)}  ${entry.spotName}`;
}

export function journalSilhouettes(state) {
  // One row per species for the journal page: named once caught, a
  // question-marked silhouette with its haunt hint until then.
  return SPECIES_CATALOG.map((species) => ({
    species,
    caught: Boolean(state.journal[species.id]),
    bestKg: bestWeightForSpecies(state, species.id),
  }));
}

export function bestWeightForSpecies(state, speciesId) {
  let best = 0;
  for (const entry of state.ledger) {
    if (entry.speciesId === speciesId && entry.kilograms > best) best = entry.kilograms;
  }
  return best;
}

export function festivalQuestProgress(state) {
  const journal = journalCompletion(state);
  return [
    {
      label: 'Earn the festival purse',
      detail: `${state.totalEarned} / 1400c earned`,
      done: state.totalEarned >= 1400,
    },
    {
      label: 'Fill the journal',
      detail: `${journal.found} / ${journal.total} species`,
      done: journal.found >= journal.total,
    },
    {
      label: 'Land a legend',
      detail: state.legendaryCaught ? 'A legend is in the ledger' : 'Sturgeon or Moonledger Carp',
      done: state.legendaryCaught,
    },
  ];
}

export function daySummaryLines(state) {
  const entries = ledgerEntriesForDay(state, state.day);
  const worth = dayWorthCoins(state, state.day);
  const heaviest = entries.reduce(
    (best, entry) => (!best || entry.kilograms > best.kilograms ? entry : best),
    null,
  );
  const lines = [
    `Day ${state.day} of the festival is written up.`,
    `${entries.length} fish landed, worth ${worth}c at the dock.`,
  ];
  if (heaviest) {
    lines.push(`Heaviest: ${heaviest.speciesName}, ${formatWeightKg(heaviest.kilograms)}.`);
  } else {
    lines.push('The ledger page is blank. The lake keeps its secrets.');
  }
  const journal = journalCompletion(state);
  lines.push(`Journal: ${journal.found} of ${journal.total} species found.`);
  return lines;
}

export function speciesHintLine(speciesId) {
  const species = speciesById(speciesId);
  const spotText = species.spots.includes('any') ? 'anywhere' : species.spots.join(', ').replaceAll('-', ' ');
  return `${species.rarity} - ${spotText} - feeds ${formatClockHour(species.hours[0])}-${formatClockHour(species.hours[1])}`;
}
