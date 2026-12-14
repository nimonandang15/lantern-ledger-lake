// rng-and-math.js — seeded randomness and small numeric helpers.
// Every random choice in the lake flows through a seeded generator so the
// screenshot scenes render identically on every machine, while a normal
// session seeds itself from the clock and plays differently each visit.

export function makeSeededRandom(seedNumber) {
  let state = (seedNumber >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function randomBetween(random, low, high) {
  return low + random() * (high - low);
}

export function randomIntBetween(random, low, high) {
  return Math.floor(randomBetween(random, low, high + 1));
}

export function pickWeighted(random, entries) {
  let totalWeight = 0;
  for (const entry of entries) totalWeight += Math.max(0, entry.weight);
  if (totalWeight <= 0) return null;
  let roll = random() * totalWeight;
  for (const entry of entries) {
    roll -= Math.max(0, entry.weight);
    if (roll <= 0) return entry.value;
  }
  return entries[entries.length - 1].value;
}

export function clampNumber(value, low, high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

export function lerpNumber(from, to, amount) {
  return from + (to - from) * amount;
}

export function smoothStep(edge0, edge1, value) {
  const t = clampNumber((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const u = 1 - clampNumber(t, 0, 1);
  return 1 - u * u * u;
}

export function easeInOutSine(t) {
  return 0.5 - 0.5 * Math.cos(Math.PI * clampNumber(t, 0, 1));
}

// Colour helpers: the sky, water and lantern glow are all blended between
// named keyframes, so hex colours need to become numbers and back again.
export function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToCss(colour, alpha) {
  const a = alpha === undefined ? 1 : clampNumber(alpha, 0, 1);
  return `rgba(${Math.round(colour.r)},${Math.round(colour.g)},${Math.round(colour.b)},${a})`;
}

export function blendHexColours(hexA, hexB, amount) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToCss({
    r: lerpNumber(a.r, b.r, amount),
    g: lerpNumber(a.g, b.g, amount),
    b: lerpNumber(a.b, b.b, amount),
  });
}

export function blendThreeHexColours(hexA, hexB, hexC, amount) {
  if (amount < 0.5) return blendHexColours(hexA, hexB, amount * 2);
  return blendHexColours(hexB, hexC, (amount - 0.5) * 2);
}

export function formatCoins(amount) {
  return `${Math.round(amount)}c`;
}

export function formatWeightKg(kilograms) {
  if (kilograms < 1) return `${Math.round(kilograms * 1000)} g`;
  return `${kilograms.toFixed(2)} kg`;
}

export function formatClockHour(hourFloat) {
  const wholeHour = Math.floor(hourFloat) % 24;
  const minutes = Math.floor((hourFloat - Math.floor(hourFloat)) * 60);
  const paddedMinutes = String(minutes).padStart(2, '0');
  const paddedHour = String(wholeHour).padStart(2, '0');
  return `${paddedHour}:${paddedMinutes}`;
}

export function distanceBetweenPoints(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function quadraticPointAt(x0, y0, cx, cy, x1, y1, t) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}
