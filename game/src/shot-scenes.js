// shot-scenes.js — deterministic screenshot states, reached with
// ?shot=fight|cast|log|shop&seed=7. Each scene dresses the real game
// state (hour, spot, gear, ledger, fight) and freezes the clock, so the
// four screenshots are honest renders of the game itself, identical on
// every machine. Normal play never touches this file's setups.

import { PHASES } from './game-state.js';
import { speciesById, priceForCatch } from './species-catalog.js';
import { WEATHER_KINDS } from './spots-and-weather.js';
import { spawnRipple, spawnSparkleBurst, spawnSplash, updateParticleField } from './particles-and-splash.js';
import { beginCastFlight } from './cast-and-bite.js';
import { beginFight } from './tension-fight.js';

function seedLedgerEntry(state, speciesId, kilograms, hour, spotName, sold) {
  const species = speciesById(speciesId);
  const entry = {
    speciesId,
    speciesName: species.name,
    rarity: species.rarity,
    kilograms,
    price: priceForCatch(species, kilograms),
    spotName,
    day: state.day,
    hour,
    sold: Boolean(sold),
    personalBest: false,
    speciesRef: species,
  };
  state.ledger.push(entry);
  state.journal[speciesId] = true;
  return entry;
}

function dressFestivalProgress(state) {
  state.ownedRods = ['willow-switch', 'pier-keeper'];
  state.equippedRodId = 'pier-keeper';
  state.ownedLures = ['bread-paste', 'worm-cluster', 'copper-spoon', 'feather-jig'];
  state.equippedLureId = 'copper-spoon';
  state.baitPinches = 8;
}

function seedMorningLedger(state) {
  seedLedgerEntry(state, 'slate-trout', 1.24, 6.4, 'Misty Inlet', true);
  seedLedgerEntry(state, 'lantern-perch', 0.62, 8.1, 'Lantern Pier', true);
  seedLedgerEntry(state, 'copper-roach', 0.48, 9.3, 'Reed Shallows', false);
  seedLedgerEntry(state, 'willow-bream', 0.94, 11.2, 'Reed Shallows', false);
  seedLedgerEntry(state, 'festival-carp', 2.35, 13.6, 'Lantern Pier', false);
  seedLedgerEntry(state, 'crimson-rudd', 0.71, 15.1, 'Reed Shallows', false);
  seedLedgerEntry(state, 'dusk-bass', 1.68, 17.4, 'Lantern Pier', false);
  seedLedgerEntry(state, 'lantern-perch', 0.81, 18.0, 'Lantern Pier', false);
}

export function setupShotScene(state, particles, shotName) {
  state.shotMode = shotName;
  state.frozen = true;
  state.time = 12.34;
  state.toast = '';
  state.toastUntil = 0;

  if (shotName === 'fight') {
    // The cover: golden hour, a Golden Koi half out of the water on a
    // straining line, tension in the red, the day counted in the HUD.
    state.day = 2;
    state.hour = 18.55;
    state.weather = WEATHER_KINDS[4];
    state.spotId = 'lantern-pier';
    state.coins = 486;
    dressFestivalProgress(state);
    seedMorningLedger(state);
    state.catchesToday = 8;
    state.catchesTotal = 15;
    state.journal['golden-koi'] = true;
    state.journal['misty-dace'] = true;
    state.journal['sedge-pikelet'] = true;
    state.aimX = 880;
    state.castPower = 0.72;
    beginCastFlight(state, 0.72);
    state.cast.landX = 880;
    state.cast.landY = 586;
    const koi = speciesById('golden-koi');
    const fight = beginFight(state, koi, 4.2);
    fight.distance = 0.62;
    fight.fishX = 948;
    fight.fishY = 446;
    fight.leapLift = 124;
    fight.leaping = 0.45;
    fight.bursting = 0.9;
    fight.tension = 0.95;
    fight.stamina = fight.staminaMax * 0.46;
    state.phase = PHASES.FIGHT;
    spawnSplash(particles, state.random, 948, 552, 1.3);
    spawnSplash(particles, state.random, 862, 568, 0.85);
    spawnRipple(particles, 948, 566, 72);
    spawnRipple(particles, 948, 566, 38);
    spawnSparkleBurst(particles, state.random, 948, 440, '#ffc94d');
    updateParticleField(particles, 0.13, state.time);
    return true;
  }

  if (shotName === 'cast') {
    // Dawn at the reed shallows: bobber mid-flight on its dotted arc,
    // spot tabs and lure row up, the bite hint in the toast.
    state.day = 1;
    state.hour = 6.35;
    state.weather = WEATHER_KINDS[2];
    state.spotId = 'reed-shallows';
    state.coins = 214;
    dressFestivalProgress(state);
    state.equippedLureId = 'feather-jig';
    seedLedgerEntry(state, 'misty-dace', 0.34, 5.9, 'Misty Inlet', false);
    seedLedgerEntry(state, 'reedling-minnow', 0.16, 6.1, 'Reed Shallows', false);
    state.catchesToday = 2;
    state.catchesTotal = 2;
    state.aimX = 980;
    state.aimY = 590;
    state.castPower = 0.78;
    const cast = beginCastFlight(state, 0.78);
    cast.flightTime = cast.flightDuration * 0.52;
    cast.bobberX = 742;
    cast.bobberY = 268;
    state.phase = PHASES.FLYING;
    state.toast = 'Dawn rise: watch the bobber - nibble teases, plunge means strike!';
    state.toastUntil = 999;
    spawnRipple(particles, 560, 560, 26);
    spawnRipple(particles, 1010, 612, 38);
    return true;
  }

  if (shotName === 'log') {
    // The ledger open over the evening lake: nine catches written up,
    // the day's worth, and the journal silhouettes filling in.
    state.day = 2;
    state.hour = 17.85;
    state.weather = WEATHER_KINDS[1];
    state.spotId = 'lantern-pier';
    state.coins = 512;
    dressFestivalProgress(state);
    seedMorningLedger(state);
    seedLedgerEntry(state, 'golden-koi', 3.1, 17.6, 'Lantern Pier', false);
    state.journal['misty-dace'] = true;
    state.journal['sedge-pikelet'] = true;
    state.journal['stone-loach'] = true;
    state.catchesToday = 9;
    state.catchesTotal = 17;
    beginCastFlight(state, 0.85);
    state.cast.landX = 1152;
    state.cast.landY = 596;
    state.phase = PHASES.WAITING;
    state.panel = 'log';
    spawnRipple(particles, 1152, 600, 30);
    return true;
  }

  if (shotName === 'shop') {
    // The dock shop at lantern dusk: rods and lures with prices and
    // owned marks, the sell-all total, lanterns glowing behind.
    state.day = 2;
    state.hour = 18.95;
    state.weather = WEATHER_KINDS[4];
    state.spotId = 'lantern-pier';
    state.coins = 642;
    dressFestivalProgress(state);
    seedMorningLedger(state);
    state.catchesToday = 8;
    state.catchesTotal = 15;
    state.shopCursor = 8;
    beginCastFlight(state, 0.6);
    state.cast.landX = 1140;
    state.cast.landY = 604;
    state.phase = PHASES.AIM;
    state.panel = 'shop';
    spawnRipple(particles, 1140, 608, 28);
    return true;
  }

  return false;
}
