// cast-and-bite.js — aiming, the power charge, the lure's arc, and the
// quiet wait while the lake decides. The bite picker weighs every species
// by spot, hour, depth match, lure preference, weather and bait, so where
// and when you fish genuinely changes what bites.

import { clampNumber, pickWeighted, randomBetween } from './rng-and-math.js';
import {
  SPECIES_CATALOG, speciesFeedsAtHour, speciesHauntsSpot,
} from './species-catalog.js';
import { currentLure, currentRod, currentSpot } from './game-state.js';

export const WATERLINE_Y = 438;
export const PIER_DECK_Y = 486;
export const ANGLER_X = 252;

export function rodTipPosition(state, bendAmount) {
  // The rod is held up and to the right; bend pulls the tip down and back.
  const bend = clampNumber(bendAmount || 0, 0, 1);
  return {
    x: ANGLER_X + 196 - bend * 74,
    y: PIER_DECK_Y - 196 + bend * 92,
  };
}

export function castLandingPoint(state, power) {
  const rod = currentRod(state);
  const spot = currentSpot(state);
  const reach = power * rod.castReach * spot.castReach;
  const aimBias = clampNumber((state.aimX - 620) / 560, -0.25, 1);
  const distance = clampNumber(0.22 + reach * 0.78 + aimBias * 0.12, 0.12, 1.12);
  const x = 470 + distance * 700;
  const y = WATERLINE_Y + 44 + distance * 168;
  return { x: clampNumber(x, 500, 1206), y: clampNumber(y, 486, 652), distance };
}

export function castDepthAtLanding(state, landing) {
  // Farther casts land deeper; the spot's profile and the lure's own sink
  // rate pull the fishing depth around from there.
  const spot = currentSpot(state);
  const lure = currentLure(state);
  const distanceDepth = clampNumber(landing.distance, 0, 1);
  return clampNumber(
    distanceDepth * 0.55 + spot.depthBias * 0.3 + lure.depth * 0.35 - 0.1,
    0.02, 0.98,
  );
}

export function beginCastFlight(state, power) {
  const landing = castLandingPoint(state, power);
  const tip = rodTipPosition(state, 0.15);
  const usedBait = state.baitPinches > 0;
  if (usedBait) state.baitPinches -= 1;
  state.cast = {
    power,
    fromX: tip.x,
    fromY: tip.y,
    landX: landing.x,
    landY: landing.y,
    distance: landing.distance,
    depth: castDepthAtLanding(state, landing),
    flightTime: 0,
    flightDuration: 0.55 + power * 0.5,
    bobberX: tip.x,
    bobberY: tip.y,
    waitTime: 0,
    biteAt: 0,
    nibbles: [],
    usedBait,
    hookedSpecies: null,
  };
  return state.cast;
}

export function updateCastFlight(state, deltaSeconds) {
  const cast = state.cast;
  if (!cast) return false;
  cast.flightTime += deltaSeconds;
  const t = clampNumber(cast.flightTime / cast.flightDuration, 0, 1);
  const arcHeight = 130 + cast.power * 170;
  cast.bobberX = cast.fromX + (cast.landX - cast.fromX) * t;
  cast.bobberY = cast.fromY + (cast.landY - cast.fromY) * t
    - Math.sin(t * Math.PI) * arcHeight;
  return t >= 1;
}

export function speciesBiteWeight(state, species, castDepth) {
  const spot = currentSpot(state);
  const lure = currentLure(state);
  if (!speciesHauntsSpot(species, spot.id)) return 0;
  const feeding = speciesFeedsAtHour(species, state.hour);
  if (!feeding && species.rarity !== 'common') return 0;
  let weight = { common: 100, uncommon: 46, rare: 15, legendary: 3.2 }[species.rarity];
  if (!feeding) weight *= 0.18;
  const depthGap = Math.abs(species.depth - castDepth);
  weight *= Math.max(0.06, 1 - depthGap * 1.55);
  if (species.lures.length > 0) {
    weight *= species.lures.includes(lure.id) ? 2.6 : 0.32;
  }
  weight *= lure.appeal;
  weight *= spot.biteBonus;
  weight *= state.weather.biteMultiplier;
  if (state.cast && state.cast.usedBait) weight *= 1.35;
  // Golden calm evenings are when the shrine fish cruise the lanterns.
  if (state.weather.id === 'golden' && (species.id === 'golden-koi' || species.id === 'moonledger-carp')) {
    weight *= 2.4;
  }
  if (state.weather.id === 'mist' && species.id === 'misty-dace') weight *= 2.0;
  if (state.weather.id === 'drizzle' && species.depth > 0.6) weight *= 1.5;
  return weight;
}

export function pickBitingSpecies(state) {
  const castDepth = state.cast ? state.cast.depth : 0.4;
  const entries = SPECIES_CATALOG.map((species) => ({
    value: species,
    weight: speciesBiteWeight(state, species, castDepth),
  }));
  return pickWeighted(state.random, entries) || SPECIES_CATALOG[1];
}

export function scheduleBite(state) {
  const cast = state.cast;
  const species = pickBitingSpecies(state);
  cast.hookedSpecies = species;
  const rarityPatience = { common: 0.75, uncommon: 1, rare: 1.35, legendary: 1.8 }[species.rarity];
  const baitHurry = cast.usedBait ? 0.72 : 1;
  const weatherHurry = 1 / state.weather.biteMultiplier;
  cast.biteAt = randomBetween(state.random, 2.2, 6.5) * rarityPatience * baitHurry * weatherHurry;
  cast.waitTime = 0;
  // Nibbles tease before the real plunge; reading them is half the game.
  cast.nibbles = [];
  const nibbleCount = Math.floor(randomBetween(state.random, 1, 4));
  for (let i = 0; i < nibbleCount; i++) {
    cast.nibbles.push({
      at: cast.biteAt * randomBetween(state.random, 0.3, 0.92),
      fired: false,
    });
  }
  cast.nibbles.sort((a, b) => a.at - b.at);
  return species;
}

export function updateWaitingForBite(state, deltaSeconds) {
  const cast = state.cast;
  if (!cast) return 'none';
  cast.waitTime += deltaSeconds;
  for (const nibble of cast.nibbles) {
    if (!nibble.fired && cast.waitTime >= nibble.at) {
      nibble.fired = true;
      return 'nibble';
    }
  }
  if (cast.waitTime >= cast.biteAt) return 'bite';
  return 'none';
}

export function bobberSurfacePosition(state) {
  const cast = state.cast;
  if (!cast) return { x: 860, y: 560, dip: 0 };
  const gentleBob = Math.sin(state.time * 2.1 + cast.landX * 0.01) * 2.4;
  let dip = 0;
  if (state.phase === 'bite') dip = 13;
  if (state.phase === 'waiting' && cast.nibbles.some((n) => n.fired)) {
    dip = Math.max(0, Math.sin(state.time * 9) * 3.5);
  }
  return { x: cast.landX, y: cast.landY + gentleBob + dip, dip };
}

export function trajectoryPreviewPoints(state, power) {
  const landing = castLandingPoint(state, power);
  const tip = rodTipPosition(state, 0.15 + power * 0.3);
  const points = [];
  const arcHeight = 130 + power * 170;
  for (let i = 1; i <= 14; i++) {
    const t = i / 15;
    points.push({
      x: tip.x + (landing.x - tip.x) * t,
      y: tip.y + (landing.y - tip.y) * t - Math.sin(t * Math.PI) * arcHeight,
    });
  }
  return { points, landing };
}
