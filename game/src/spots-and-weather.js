// spots-and-weather.js — the four places you can stand, and the sky above.
// A spot changes the backdrop dressing, the depth profile your cast lands
// in, and which species the bite picker favours. Weather rolls once per
// day and bends bite rates; the day clock bends everything else.

import { blendThreeHexColours, clampNumber, lerpNumber } from './rng-and-math.js';

export const DAY_START_HOUR = 5.5;
export const DAY_END_HOUR = 20.5;
export const FESTIVAL_DAYS = 3;
export const FESTIVAL_TARGET_COINS = 1400;

export const FISHING_SPOTS = [
  {
    id: 'reed-shallows', name: 'Reed Shallows', keyHint: '1',
    tagline: 'Warm water, red fins, dawn risers among the sedge.',
    depthBias: 0.22, biteBonus: 1.12, castReach: 0.92,
    dressing: { reeds: 1.0, lilies: 0.9, mist: 0.25, lanterns: 0.35, rocks: 0.3 },
    waterTint: '#2e6b63',
  },
  {
    id: 'lantern-pier', name: 'Lantern Pier', keyHint: '2',
    tagline: 'The festival pier. Perch, koi, and things after dark.',
    depthBias: 0.45, biteBonus: 1.0, castReach: 1.0,
    dressing: { reeds: 0.35, lilies: 0.3, mist: 0.15, lanterns: 1.0, rocks: 0.15 },
    waterTint: '#27536e',
  },
  {
    id: 'deep-drop-off', name: 'Deep Drop-Off', keyHint: '3',
    tagline: 'The shelf falls away. Heavy, cold, and patient fish.',
    depthBias: 0.82, biteBonus: 0.86, castReach: 1.08,
    dressing: { reeds: 0.1, lilies: 0.05, mist: 0.3, lanterns: 0.5, rocks: 0.9 },
    waterTint: '#1d3f5e',
  },
  {
    id: 'misty-inlet', name: 'Misty Inlet', keyHint: '4',
    tagline: 'Stream water and fog. Trout at first light.',
    depthBias: 0.55, biteBonus: 1.05, castReach: 0.97,
    dressing: { reeds: 0.55, lilies: 0.2, mist: 1.0, lanterns: 0.45, rocks: 0.6 },
    waterTint: '#2a5a68',
  },
];

export function spotById(spotId) {
  for (const spot of FISHING_SPOTS) {
    if (spot.id === spotId) return spot;
  }
  return FISHING_SPOTS[1];
}

export function spotByIndex(index) {
  const wrapped = ((index % FISHING_SPOTS.length) + FISHING_SPOTS.length) % FISHING_SPOTS.length;
  return FISHING_SPOTS[wrapped];
}

export const WEATHER_KINDS = [
  {
    id: 'clear', name: 'Clear & still', icon: 'sun',
    biteMultiplier: 1.0, mistBoost: 0, rippleBoost: 0,
    note: 'Glass water. Sight-feeders rule the shallows.',
  },
  {
    id: 'breeze', name: 'Lake breeze', icon: 'wind',
    biteMultiplier: 1.14, mistBoost: 0, rippleBoost: 0.7,
    note: 'A riffle hides your line; everything feeds bolder.',
  },
  {
    id: 'mist', name: 'Morning mist', icon: 'mist',
    biteMultiplier: 1.08, mistBoost: 0.8, rippleBoost: 0.1,
    note: 'Fog on the inlet. Pale fish rise close and careless.',
  },
  {
    id: 'drizzle', name: 'Soft drizzle', icon: 'rain',
    biteMultiplier: 1.22, mistBoost: 0.35, rippleBoost: 1.0,
    note: 'Rain rings the surface; the whole lake is hungry.',
  },
  {
    id: 'golden', name: 'Golden calm', icon: 'gold',
    biteMultiplier: 1.05, mistBoost: 0.1, rippleBoost: 0.2,
    note: 'A festival evening. Koi and carp cruise the lantern light.',
  },
];

export function rollWeatherForDay(random, dayNumber) {
  if (dayNumber === 3) return WEATHER_KINDS[4];
  const roll = random();
  if (roll < 0.34) return WEATHER_KINDS[0];
  if (roll < 0.58) return WEATHER_KINDS[1];
  if (roll < 0.78) return WEATHER_KINDS[2];
  return WEATHER_KINDS[3];
}

// Sky keyframes across the fishing day: dawn rose, morning blue, noon
// brightness, afternoon warmth, golden hour, lantern dusk.
const SKY_KEYFRAMES = [
  { hour: 5.5, top: '#2c3a63', mid: '#b4667e', horizon: '#f6b26b', sun: '#ffd9a0', waterTop: '#4a5f86', waterDeep: '#22334f' },
  { hour: 7.5, top: '#4a7fb5', mid: '#9fc3dd', horizon: '#f2d9ae', sun: '#fff0c8', waterTop: '#3f7d94', waterDeep: '#1f4459' },
  { hour: 12.0, top: '#3f83c4', mid: '#8fc3e8', horizon: '#dcefe9', sun: '#fffbe8', waterTop: '#3590a3', waterDeep: '#1c5468' },
  { hour: 16.0, top: '#4a7db0', mid: '#a8c4d4', horizon: '#f4d9a0', sun: '#ffe9b0', waterTop: '#3a7d8f', waterDeep: '#1e4a5e' },
  { hour: 18.6, top: '#3a4470', mid: '#c46a5e', horizon: '#ffb45e', sun: '#ffcf7a', waterTop: '#4a5f7d', waterDeep: '#24344f' },
  { hour: 20.5, top: '#141c38', mid: '#3a3a63', horizon: '#b4665e', sun: '#ff9d5c', waterTop: '#26354f', waterDeep: '#131e33' },
];

export function skyPaletteAtHour(hour) {
  const clampedHour = clampNumber(hour, DAY_START_HOUR, DAY_END_HOUR);
  let before = SKY_KEYFRAMES[0];
  let after = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
  for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
    if (clampedHour >= SKY_KEYFRAMES[i].hour && clampedHour <= SKY_KEYFRAMES[i + 1].hour) {
      before = SKY_KEYFRAMES[i];
      after = SKY_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, after.hour - before.hour);
  const amount = clampNumber((clampedHour - before.hour) / span, 0, 1);
  const mix = (key) => blendThreeHexColours(before[key], before[key], after[key], amount * 0.5 + (amount > 0 ? 0 : 0)) && blendHexPair(before[key], after[key], amount);
  return {
    top: mix('top'),
    mid: mix('mid'),
    horizon: mix('horizon'),
    sun: mix('sun'),
    waterTop: mix('waterTop'),
    waterDeep: mix('waterDeep'),
    daylight: daylightAmountAtHour(clampedHour),
    lanternGlow: lanternGlowAmountAtHour(clampedHour),
  };
}

function blendHexPair(hexA, hexB, amount) {
  return blendThreeHexColours(hexA, hexB, hexB, amount * 0.5);
}

export function daylightAmountAtHour(hour) {
  // 0 at first and last light, 1 through the middle of the day.
  const dawnRamp = clampNumber((hour - 5.5) / 2.2, 0, 1);
  const duskRamp = clampNumber((20.5 - hour) / 2.4, 0, 1);
  return Math.min(dawnRamp, duskRamp);
}

export function lanternGlowAmountAtHour(hour) {
  const morningFade = 1 - clampNumber((hour - 5.5) / 1.8, 0, 1);
  const eveningRise = clampNumber((hour - 17.2) / 1.6, 0, 1);
  return clampNumber(Math.max(morningFade, eveningRise), 0, 1);
}

export function sunPositionAtHour(hour, width, horizonY) {
  const dayProgress = clampNumber((hour - DAY_START_HOUR) / (DAY_END_HOUR - DAY_START_HOUR), 0, 1);
  const arcHeight = Math.sin(dayProgress * Math.PI);
  return {
    x: lerpNumber(width * 0.16, width * 0.86, dayProgress),
    y: horizonY - 26 - arcHeight * 250,
    radius: 30 + (1 - arcHeight) * 16,
    progress: dayProgress,
  };
}

export function phaseNameAtHour(hour) {
  if (hour < 7) return 'First light';
  if (hour < 10) return 'Morning rise';
  if (hour < 14) return 'Midday drift';
  if (hour < 17) return 'Afternoon warm';
  if (hour < 19) return 'Golden hour';
  return 'Lantern dusk';
}
