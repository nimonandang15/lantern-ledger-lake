// game-state.js — one object that holds the whole festival: the day
// clock, the purse, the gear, the ledger, and the moment-to-moment phase
// of the cast. Every other module reads or nudges this state; only
// main.js owns the loop that advances it.

import { DAY_START_HOUR, rollWeatherForDay, spotById } from './spots-and-weather.js';
import { lureById, rodById } from './tackle-shop.js';

export const PHASES = {
  AIM: 'aim',           // rod in hand, choosing where the cast lands
  CHARGING: 'charging', // holding to build cast power
  FLYING: 'flying',     // lure arcing through the air
  WAITING: 'waiting',   // bobber down, fish deciding
  BITE: 'bite',         // bobber plunged: hook it now
  FIGHT: 'fight',       // hooked: reel, give line, read the bursts
  LANDED: 'landed',     // catch card on screen
  DAY_END: 'day-end',   // dusk summary
  FESTIVAL_END: 'festival-end',
};

export function createGameState(random) {
  const state = {
    random,
    time: 0,
    day: 1,
    hour: DAY_START_HOUR,
    weather: rollWeatherForDay(random, 1),
    spotId: 'lantern-pier',
    phase: PHASES.AIM,
    panel: null, // null | 'shop' | 'log'
    coins: 120,
    totalEarned: 0,
    baitPinches: 6,
    ownedRods: ['willow-switch'],
    ownedLures: ['bread-paste'],
    equippedRodId: 'willow-switch',
    equippedLureId: 'bread-paste',
    ledger: [],
    journal: {},
    catchesToday: 0,
    catchesTotal: 0,
    legendaryCaught: false,
    aimX: 860,
    aimY: 560,
    castPower: 0,
    cast: null,   // filled by cast-and-bite.js while a cast is live
    fight: null,  // filled by tension-fight.js while a fish is hooked
    lastCatch: null,
    toast: 'Aim with the mouse. Hold and release to cast.',
    toastUntil: 6,
    shopCursor: 0,
    logScroll: 0,
    muted: false,
    shotMode: null,
    frozen: false,
  };
  return state;
}

export function currentSpot(state) {
  return spotById(state.spotId);
}

export function currentRod(state) {
  return rodById(state.equippedRodId);
}

export function currentLure(state) {
  return lureById(state.equippedLureId);
}

export function showToast(state, message, seconds) {
  state.toast = message;
  state.toastUntil = state.time + (seconds === undefined ? 3.2 : seconds);
}

export function advanceDayClock(state, deltaSeconds) {
  // One real second is roughly three lake minutes while fishing, slower
  // while a panel is open so shopping never eats the golden hour.
  const panelSlowdown = state.panel ? 0.25 : 1;
  const hoursPerSecond = 0.05 * panelSlowdown;
  state.hour += deltaSeconds * hoursPerSecond;
  return state.hour;
}

export function startNextDay(state) {
  state.day += 1;
  state.hour = DAY_START_HOUR;
  state.catchesToday = 0;
  state.weather = rollWeatherForDay(state.random, state.day);
  state.cast = null;
  state.fight = null;
  state.panel = null;
  state.phase = PHASES.AIM;
  showToast(state, `Day ${state.day}: ${state.weather.name}. ${state.weather.note}`, 5);
}

export function festivalVerdict(state) {
  if (state.legendaryCaught && state.totalEarned >= 1400) {
    return 'Legend landed and purse full: the ledger closes in gold ink.';
  }
  if (state.legendaryCaught) {
    return 'A legend is written in your ledger. The festival will talk of it for years.';
  }
  if (state.totalEarned >= 1400) {
    return 'The festival purse is full. The dock shopkeeper bows to you.';
  }
  if (state.catchesTotal >= 18) {
    return 'A full creel and a fine three days, even without a legend.';
  }
  return 'The lanterns dim. The lake keeps a few secrets for next year.';
}
