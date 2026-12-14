// lake-render.js — painting the mountain lake: sky by the hour, ridges
// and pine shore, the lantern pier, reflections and ripples on the water,
// and the angler with a bending rod. Everything is canvas paths; there
// are no image files in this game at all.

import { clampNumber, lerpNumber, makeSeededRandom } from './rng-and-math.js';
import { skyPaletteAtHour, sunPositionAtHour } from './spots-and-weather.js';
import { ANGLER_X, PIER_DECK_Y, WATERLINE_Y, rodTipPosition } from './cast-and-bite.js';
import { currentRod, currentSpot } from './game-state.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// Fixed scenery seeds: the same ridge and pine line every frame, so the
// lake feels like a place rather than noise.
const ridgeRandom = makeSeededRandom(20261214);
const FAR_RIDGE = buildRidgePoints(11, 150, 300);
const NEAR_RIDGE = buildRidgePoints(9, 235, 368);
const PINE_LINE = buildPineLine();
const STAR_FIELD = buildStarField();
const CLOUD_BANDS = buildCloudBands();

function buildRidgePoints(count, minY, maxY) {
  const points = [];
  for (let i = 0; i <= count; i++) {
    points.push({
      x: (i / count) * (VIEW_WIDTH + 160) - 80,
      y: minY + ridgeRandom() * (maxY - minY),
    });
  }
  return points;
}

function buildPineLine() {
  const pines = [];
  let x = -20;
  while (x < VIEW_WIDTH + 30) {
    const height = 44 + ridgeRandom() * 66;
    pines.push({ x, height, width: height * (0.34 + ridgeRandom() * 0.14) });
    x += 16 + ridgeRandom() * 26;
  }
  return pines;
}

function buildStarField() {
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: ridgeRandom() * VIEW_WIDTH,
      y: ridgeRandom() * 300,
      size: 0.7 + ridgeRandom() * 1.6,
      twinkle: ridgeRandom() * Math.PI * 2,
    });
  }
  return stars;
}

function buildCloudBands() {
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: ridgeRandom() * VIEW_WIDTH,
      y: 46 + ridgeRandom() * 150,
      width: 150 + ridgeRandom() * 260,
      speed: 3 + ridgeRandom() * 7,
      puff: 0.7 + ridgeRandom() * 0.7,
    });
  }
  return clouds;
}

export function drawLakeScene(ctx, state) {
  const palette = skyPaletteAtHour(state.hour);
  drawSky(ctx, state, palette);
  drawSunAndGlow(ctx, state, palette);
  drawClouds(ctx, state, palette);
  drawMountainRidges(ctx, palette);
  drawPineShore(ctx, palette);
  drawWaterBody(ctx, state, palette);
  drawSunGlitterPath(ctx, state, palette);
  drawSpotDressing(ctx, state, palette);
  drawPierAndLanterns(ctx, state, palette);
  return palette;
}

function drawSky(ctx, state, palette) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATERLINE_Y);
  sky.addColorStop(0, palette.top);
  sky.addColorStop(0.58, palette.mid);
  sky.addColorStop(1, palette.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, WATERLINE_Y + 2);

  const starAlpha = clampNumber(1 - palette.daylight * 1.6, 0, 1);
  if (starAlpha > 0.03) {
    for (const star of STAR_FIELD) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * 2 + star.twinkle);
      ctx.fillStyle = `rgba(255,248,224,${starAlpha * twinkle * 0.9})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // A pale festival moon climbing as the lanterns take over.
    const moonX = 1085;
    const moonY = 96;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 74);
    moonGlow.addColorStop(0, `rgba(250,244,214,${0.5 * starAlpha})`);
    moonGlow.addColorStop(1, 'rgba(250,244,214,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(moonX - 80, moonY - 80, 160, 160);
    ctx.fillStyle = `rgba(248,242,216,${0.25 + starAlpha * 0.75})`;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(205,198,170,0.5)';
    ctx.beginPath();
    ctx.arc(moonX - 9, moonY + 6, 5.5, 0, Math.PI * 2);
    ctx.arc(moonX + 11, moonY - 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSunAndGlow(ctx, state, palette) {
  const sun = sunPositionAtHour(state.hour, VIEW_WIDTH, WATERLINE_Y);
  const glowRadius = sun.radius * (3.4 + (1 - palette.daylight) * 2.2);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, glowRadius);
  glow.addColorStop(0, palette.sun);
  glow.addColorStop(0.25, 'rgba(255,196,110,0.42)');
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - glowRadius, sun.y - glowRadius, glowRadius * 2, glowRadius * 2);
  ctx.restore();
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,246,0.85)';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  state.sunScreenX = sun.x;
}

function drawClouds(ctx, state, palette) {
  const cloudAlpha = 0.1 + palette.daylight * 0.22;
  for (const cloud of CLOUD_BANDS) {
    const driftX = (cloud.x + state.time * cloud.speed) % (VIEW_WIDTH + 420) - 210;
    ctx.save();
    ctx.fillStyle = palette.daylight > 0.4
      ? `rgba(255,252,246,${cloudAlpha})`
      : `rgba(255,196,160,${cloudAlpha + 0.08})`;
    for (let puffIndex = 0; puffIndex < 5; puffIndex++) {
      const puffX = driftX + (puffIndex - 2) * cloud.width * 0.2;
      const puffY = cloud.y + Math.sin(puffIndex * 1.7) * 7 * cloud.puff;
      const puffR = cloud.width * 0.16 * cloud.puff * (1 - Math.abs(puffIndex - 2) * 0.16);
      ctx.beginPath();
      ctx.ellipse(puffX, puffY, puffR * 1.7, puffR * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawMountainRidges(ctx, palette) {
  drawRidgeLayer(ctx, FAR_RIDGE, palette.daylight > 0.35 ? '#5a7396' : '#3d4a6e', palette, 0.82);
  drawRidgeLayer(ctx, NEAR_RIDGE, palette.daylight > 0.35 ? '#3d5c66' : '#26374e', palette, 1);
}

function drawRidgeLayer(ctx, points, colour, palette, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-90, WATERLINE_Y + 4);
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.lineTo(VIEW_WIDTH + 90, WATERLINE_Y + 4);
  ctx.closePath();
  ctx.fill();
  // Snow caps catch the last light on the highest shoulders.
  ctx.fillStyle = `rgba(248,246,238,${0.35 + palette.daylight * 0.45})`;
  for (let i = 1; i < points.length - 1; i++) {
    const peak = points[i];
    if (peak.y < points[i - 1].y && peak.y < points[i + 1].y && peak.y < 320) {
      ctx.beginPath();
      ctx.moveTo(peak.x - 34, peak.y + 30);
      ctx.lineTo(peak.x, peak.y - 2);
      ctx.lineTo(peak.x + 34, peak.y + 30);
      ctx.lineTo(peak.x + 12, peak.y + 22);
      ctx.lineTo(peak.x, peak.y + 30);
      ctx.lineTo(peak.x - 14, peak.y + 21);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPineShore(ctx, palette) {
  const shoreY = WATERLINE_Y + 6;
  ctx.fillStyle = palette.daylight > 0.35 ? '#2c4a3e' : '#1b2c33';
  ctx.beginPath();
  ctx.moveTo(0, shoreY);
  for (let x = 0; x <= VIEW_WIDTH; x += 64) {
    ctx.lineTo(x, shoreY - 8 - Math.sin(x * 0.013) * 9);
  }
  ctx.lineTo(VIEW_WIDTH, shoreY + 10);
  ctx.lineTo(0, shoreY + 10);
  ctx.closePath();
  ctx.fill();

  for (const pine of PINE_LINE) {
    const baseY = shoreY - 4 - Math.sin(pine.x * 0.013) * 8;
    drawPineTree(ctx, pine.x, baseY, pine.height, pine.width, palette);
  }
}

function drawPineTree(ctx, x, baseY, height, width, palette) {
  ctx.fillStyle = palette.daylight > 0.35 ? '#24473a' : '#16282e';
  ctx.fillRect(x - 2, baseY - height * 0.18, 4, height * 0.18);
  for (let tier = 0; tier < 3; tier++) {
    const tierY = baseY - height * (0.14 + tier * 0.27);
    const tierWidth = width * (1 - tier * 0.24);
    ctx.beginPath();
    ctx.moveTo(x - tierWidth / 2, tierY);
    ctx.lineTo(x, tierY - height * 0.4);
    ctx.lineTo(x + tierWidth / 2, tierY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWaterBody(ctx, state, palette) {
  const water = ctx.createLinearGradient(0, WATERLINE_Y, 0, VIEW_HEIGHT);
  water.addColorStop(0, palette.waterTop);
  water.addColorStop(0.45, currentSpot(state).waterTint);
  water.addColorStop(1, palette.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, WATERLINE_Y, VIEW_WIDTH, VIEW_HEIGHT - WATERLINE_Y);

  // Horizontal ripple strokes, denser and brighter near the horizon.
  const rippleBoost = state.weather.rippleBoost;
  for (let row = 0; row < 34; row++) {
    const y = WATERLINE_Y + 10 + row * 8.4;
    const rowAlpha = 0.16 - row * 0.003 + rippleBoost * 0.05;
    ctx.strokeStyle = `rgba(226,244,248,${Math.max(0.03, rowAlpha)})`;
    ctx.lineWidth = 1.3;
    for (let dash = 0; dash < 9; dash++) {
      const seed = Math.sin(row * 91.7 + dash * 47.3) * 10000;
      const baseX = (seed - Math.floor(seed)) * VIEW_WIDTH;
      const drift = Math.sin(state.time * (0.5 + rippleBoost) + row + dash * 2.2) * 14;
      const dashLength = 22 + ((row * 13 + dash * 29) % 46);
      ctx.beginPath();
      ctx.moveTo(baseX + drift, y);
      ctx.lineTo(baseX + drift + dashLength, y);
      ctx.stroke();
    }
  }

  if (state.weather.id === 'drizzle') {
    ctx.strokeStyle = 'rgba(220,238,248,0.4)';
    ctx.lineWidth = 1;
    for (let drop = 0; drop < 70; drop++) {
      const seedX = Math.sin(drop * 71.3) * 10000;
      const seedY = Math.sin(drop * 39.7) * 10000;
      const x = ((seedX - Math.floor(seedX)) * VIEW_WIDTH + state.time * 130) % VIEW_WIDTH;
      const y = ((seedY - Math.floor(seedY)) * VIEW_HEIGHT + state.time * 430) % VIEW_HEIGHT;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 13);
      ctx.stroke();
    }
  }
}

function drawSunGlitterPath(ctx, state, palette) {
  const sunX = state.sunScreenX || VIEW_WIDTH * 0.7;
  const glitterStrength = 0.24 + (1 - palette.daylight) * 0.4;
  for (let row = 0; row < 26; row++) {
    const y = WATERLINE_Y + 12 + row * 10.5;
    const spread = 26 + row * 7.5;
    for (let spark = 0; spark < 6; spark++) {
      const seed = Math.sin(row * 57.1 + spark * 113.7 + Math.floor(state.time * 2.4)) * 10000;
      const offset = ((seed - Math.floor(seed)) - 0.5) * spread * 2;
      const length = 12 + ((row * 7 + spark * 17) % 30);
      ctx.strokeStyle = `rgba(255,205,120,${glitterStrength * (1 - row / 34)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sunX + offset, y);
      ctx.lineTo(sunX + offset + length, y);
      ctx.stroke();
    }
  }
}

function drawSpotDressing(ctx, state, palette) {
  const dressing = currentSpot(state).dressing;

  if (dressing.rocks > 0.2) {
    drawShoreRocks(ctx, dressing.rocks, palette);
  }
  if (dressing.lilies > 0.15) {
    drawLilyPads(ctx, state, dressing.lilies);
  }
  if (dressing.reeds > 0.2) {
    drawReedBeds(ctx, state, dressing.reeds, palette);
  }
  const mistAmount = clampNumber(dressing.mist + state.weather.mistBoost * 0.7, 0, 1.2);
  if (mistAmount > 0.18) {
    drawMistBands(ctx, state, mistAmount);
  }
}

function drawShoreRocks(ctx, amount, palette) {
  const rockColour = palette.daylight > 0.35 ? '#5a6672' : '#39434f';
  const rocks = [
    { x: 1130, y: 486, w: 150, h: 52 },
    { x: 1218, y: 520, w: 110, h: 40 },
    { x: 1052, y: 512, w: 84, h: 34 },
    { x: 430, y: 470, w: 70, h: 26 },
  ];
  for (const rock of rocks) {
    ctx.save();
    ctx.globalAlpha = 0.55 + amount * 0.45;
    ctx.fillStyle = rockColour;
    ctx.beginPath();
    ctx.moveTo(rock.x - rock.w / 2, rock.y + rock.h / 2);
    ctx.quadraticCurveTo(rock.x - rock.w * 0.3, rock.y - rock.h / 2, rock.x, rock.y - rock.h * 0.55);
    ctx.quadraticCurveTo(rock.x + rock.w * 0.34, rock.y - rock.h * 0.42, rock.x + rock.w / 2, rock.y + rock.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.ellipse(rock.x - rock.w * 0.14, rock.y - rock.h * 0.2, rock.w * 0.22, rock.h * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLilyPads(ctx, state, amount) {
  const pads = [
    { x: 560, y: 640, r: 34 }, { x: 640, y: 668, r: 26 }, { x: 1060, y: 656, r: 38 },
    { x: 1150, y: 618, r: 24 }, { x: 480, y: 600, r: 22 }, { x: 940, y: 682, r: 28 },
  ];
  const visible = Math.ceil(pads.length * amount);
  for (let i = 0; i < visible; i++) {
    const pad = pads[i];
    const bob = Math.sin(state.time * 1.3 + i * 1.9) * 2;
    ctx.fillStyle = '#3f7d52';
    ctx.beginPath();
    ctx.ellipse(pad.x, pad.y + bob, pad.r, pad.r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(pad.x, pad.y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,58,38,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(pad.x, pad.y + bob, pad.r * 0.66, pad.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (i % 2 === 0) {
      // A festival lotus bud on every other pad.
      ctx.fillStyle = '#f2a8c0';
      for (let petal = -1; petal <= 1; petal++) {
        ctx.beginPath();
        ctx.ellipse(pad.x + petal * 6, pad.y + bob - 8, 5.5, 10, petal * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffc94d';
      ctx.beginPath();
      ctx.arc(pad.x, pad.y + bob - 7, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawReedBeds(ctx, state, amount, palette) {
  const reedColour = palette.daylight > 0.35 ? '#4a7d4e' : '#2c4a3e';
  const beds = [392, 448, 1180, 1236];
  for (const bedX of beds) {
    const stalkCount = Math.round(9 * amount) + 3;
    for (let i = 0; i < stalkCount; i++) {
      const seed = Math.sin(bedX * 0.7 + i * 37.7) * 10000;
      const offset = ((seed - Math.floor(seed)) - 0.5) * 64;
      const height = 66 + ((i * 29) % 54);
      const sway = Math.sin(state.time * 1.1 + i * 0.8 + bedX) * 5;
      const baseX = bedX + offset;
      const baseY = 512 + ((i * 17) % 26);
      ctx.strokeStyle = reedColour;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(baseX + sway * 0.4, baseY - height * 0.6, baseX + sway, baseY - height);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a5a34';
        ctx.beginPath();
        ctx.ellipse(baseX + sway, baseY - height - 8, 4.4, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawMistBands(ctx, state, amount) {
  for (let band = 0; band < 4; band++) {
    const y = WATERLINE_Y + 6 + band * 34;
    const drift = Math.sin(state.time * 0.12 + band * 1.7) * 60;
    const mist = ctx.createLinearGradient(0, y - 22, 0, y + 22);
    mist.addColorStop(0, 'rgba(238,246,248,0)');
    mist.addColorStop(0.5, `rgba(238,246,248,${0.2 * amount})`);
    mist.addColorStop(1, 'rgba(238,246,248,0)');
    ctx.fillStyle = mist;
    ctx.save();
    ctx.translate(drift, 0);
    ctx.fillRect(-120, y - 22, VIEW_WIDTH + 240, 44);
    ctx.restore();
  }
}

export function lanternPositions(state) {
  const glow = currentSpot(state).dressing.lanterns;
  const posts = [64, 176, 288, 392];
  return posts.map((x, index) => ({
    x,
    y: PIER_DECK_Y - 118 - (index % 2) * 14,
    strength: glow,
    phase: index * 1.37,
  }));
}

function drawPierAndLanterns(ctx, state, palette) {
  // Deck planks running from the left shore out over the water.
  const deckLeft = -10;
  const deckRight = 428;
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(deckLeft, PIER_DECK_Y, deckRight - deckLeft, 15);
  ctx.fillStyle = '#7d5836';
  for (let plankX = deckLeft; plankX < deckRight; plankX += 34) {
    ctx.fillRect(plankX + 1, PIER_DECK_Y + 1, 31, 6);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(deckLeft, PIER_DECK_Y + 12, deckRight - deckLeft, 3);

  // Support posts dropping into their own reflections.
  for (const postX of [36, 148, 262, 372, 416]) {
    ctx.fillStyle = '#503722';
    ctx.fillRect(postX, PIER_DECK_Y + 12, 13, 96);
    ctx.fillStyle = 'rgba(80,55,34,0.35)';
    const wobble = Math.sin(state.time * 1.8 + postX) * 3;
    ctx.fillRect(postX + wobble, PIER_DECK_Y + 108, 13, 44);
  }

  // A creel basket and coiled rope beside the angler.
  drawCreelBasket(ctx, 168, PIER_DECK_Y);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(338, PIER_DECK_Y - 4, 24, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(338, PIER_DECK_Y - 9, 16, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Lantern posts with sagging strings of festival lanterns between them.
  const lanterns = lanternPositions(state);
  for (const lantern of lanterns) {
    ctx.fillStyle = '#43301e';
    ctx.fillRect(lantern.x - 3, lantern.y + 12, 6, PIER_DECK_Y - lantern.y - 10);
  }
  ctx.strokeStyle = 'rgba(30,24,20,0.65)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < lanterns.length - 1; i++) {
    const a = lanterns[i];
    const b = lanterns[i + 1];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 4);
    ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 34, b.x, b.y - 4);
    ctx.stroke();
    for (let bead = 1; bead <= 3; bead++) {
      const t = bead / 4;
      const beadX = lerpNumber(a.x, b.x, t);
      const beadY = lerpNumber(a.y, b.y, t) + Math.sin(t * Math.PI) * 26 + 8;
      drawPaperLantern(ctx, state, beadX, beadY, 10.5, palette, bead + i * 3);
    }
  }
  for (const lantern of lanterns) {
    drawPaperLantern(ctx, state, lantern.x, lantern.y, 17, palette, lantern.phase);
    drawLanternReflection(ctx, state, lantern, palette);
  }
}

function drawPaperLantern(ctx, state, x, y, radius, palette, phase) {
  const glowAmount = palette.lanternGlow;
  const flicker = 0.92 + Math.sin(state.time * 7 + phase * 2.4) * 0.08;
  if (glowAmount > 0.04) {
    const halo = ctx.createRadialGradient(x, y, 2, x, y, radius * 4.4);
    halo.addColorStop(0, `rgba(255,190,96,${0.55 * glowAmount * flicker})`);
    halo.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - radius * 4.4, y - radius * 4.4, radius * 8.8, radius * 8.8);
  }
  const body = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 2, x, y, radius * 1.25);
  body.addColorStop(0, glowAmount > 0.2 ? '#ffe9b8' : '#f6e3c2');
  body.addColorStop(0.7, glowAmount > 0.2 ? '#ffb45e' : '#e8b07a');
  body.addColorStop(1, '#d97b3c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 0.86, radius * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,84,32,0.55)';
  ctx.lineWidth = 1.2;
  for (const rib of [-0.55, -0.28, 0, 0.28, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(rib) * radius * 1.5 + 1.5, radius * 1.06, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a4a24';
  ctx.fillRect(x - radius * 0.34, y - radius * 1.22, radius * 0.68, radius * 0.2);
  ctx.fillRect(x - radius * 0.34, y + radius * 1.02, radius * 0.68, radius * 0.2);
  ctx.strokeStyle = '#c23b2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + radius * 1.22);
  ctx.lineTo(x + Math.sin(state.time * 2 + phase) * 3, y + radius * 1.62);
  ctx.stroke();
}

function drawLanternReflection(ctx, state, lantern, palette) {
  const glowAmount = palette.lanternGlow * lantern.strength;
  if (glowAmount < 0.05) return;
  for (let streak = 0; streak < 9; streak++) {
    const y = PIER_DECK_Y + 34 + streak * 13;
    const wobble = Math.sin(state.time * 2.6 + streak * 1.4 + lantern.phase) * (4 + streak * 1.6);
    const width = 26 - streak * 1.7;
    ctx.strokeStyle = `rgba(255,183,92,${glowAmount * (0.5 - streak * 0.045)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(lantern.x + wobble - width / 2, y);
    ctx.lineTo(lantern.x + wobble + width / 2, y);
    ctx.stroke();
  }
}

function drawCreelBasket(ctx, x, deckY) {
  ctx.fillStyle = '#a8793f';
  ctx.beginPath();
  ctx.moveTo(x - 27, deckY - 34);
  ctx.lineTo(x + 27, deckY - 34);
  ctx.lineTo(x + 20, deckY);
  ctx.lineTo(x - 20, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,28,0.7)';
  ctx.lineWidth = 2;
  for (let weave = 0; weave < 4; weave++) {
    const y = deckY - 28 + weave * 8;
    ctx.beginPath();
    ctx.moveTo(x - 26 + weave, y);
    ctx.lineTo(x + 26 - weave, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(x, deckY - 34, 20, Math.PI, Math.PI * 2);
  ctx.stroke();
}

export function drawAnglerAndRod(ctx, state, bendAmount, lineTarget) {
  const rod = currentRod(state);
  const tip = rodTipPosition(state, bendAmount);
  const handX = ANGLER_X + 34;
  const handY = PIER_DECK_Y - 104;
  const shoulderX = ANGLER_X + 8;
  const shoulderY = PIER_DECK_Y - 128;
  const lean = bendAmount * 7;

  // Soft shadow on the deck.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ANGLER_X + 8, PIER_DECK_Y - 2, 52, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs and boots.
  ctx.strokeStyle = '#3a4658';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ANGLER_X - 4, PIER_DECK_Y - 66);
  ctx.lineTo(ANGLER_X - 14, PIER_DECK_Y - 8);
  ctx.moveTo(ANGLER_X + 12, PIER_DECK_Y - 66);
  ctx.lineTo(ANGLER_X + 30, PIER_DECK_Y - 8);
  ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(ANGLER_X - 30, PIER_DECK_Y - 12, 30, 11);
  ctx.fillRect(ANGLER_X + 16, PIER_DECK_Y - 12, 32, 11);

  // Coat: a festival teal with a cream trim and a red scarf.
  const coat = ctx.createLinearGradient(ANGLER_X - 26, shoulderY, ANGLER_X + 30, PIER_DECK_Y - 50);
  coat.addColorStop(0, '#2e6b63');
  coat.addColorStop(1, '#1f4d47');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 24 + lean, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 30 + lean, shoulderY + 6, ANGLER_X + 26, PIER_DECK_Y - 54);
  ctx.lineTo(ANGLER_X - 22, PIER_DECK_Y - 54);
  ctx.quadraticCurveTo(shoulderX - 30 + lean, shoulderY + 40, shoulderX - 24 + lean, shoulderY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2e3c2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4 + lean, shoulderY + 4);
  ctx.lineTo(ANGLER_X + 6, PIER_DECK_Y - 56);
  ctx.stroke();

  // Arms reaching to the rod grip; the far arm cranks the reel.
  ctx.strokeStyle = '#27635b';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 14 + lean, shoulderY + 16);
  ctx.quadraticCurveTo(handX - 6, handY + 16, handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#1f4d47';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2 + lean, shoulderY + 22);
  ctx.quadraticCurveTo(handX - 26, handY + 34, handX - 14, handY + 20);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(handX, handY, 7.5, 0, Math.PI * 2);
  ctx.arc(handX - 14, handY + 20, 7, 0, Math.PI * 2);
  ctx.fill();

  // Head, hair bun, and a wide straw hat with a red band.
  const headX = shoulderX + 8 + lean;
  const headY = shoulderY - 26;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a20';
  ctx.beginPath();
  ctx.arc(headX - 13, headY - 12, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e3c078';
  ctx.beginPath();
  ctx.ellipse(headX + 3, headY - 13, 34, 8.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 19, 18, 11, -0.08, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c23b2e';
  ctx.fillRect(headX - 15, headY - 20, 34, 5.5);
  // A determined eye and cheek, readable at cover size.
  ctx.fillStyle = '#26202a';
  ctx.beginPath();
  ctx.arc(headX + 10, headY - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(242,140,120,0.55)';
  ctx.beginPath();
  ctx.arc(headX + 13, headY + 6, 4.6, 0, Math.PI * 2);
  ctx.fill();

  // Scarf tails fluttering behind.
  ctx.strokeStyle = '#c23b2e';
  ctx.lineWidth = 8;
  const flutter = Math.sin(state.time * 3.1) * 5;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 6 + lean, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX - 34, shoulderY + 16 + flutter, shoulderX - 48, shoulderY + 34 + flutter);
  ctx.stroke();

  // The rod: a tapered curve from grip to tip, bending with the fight.
  const gripX = handX - 16;
  const gripY = handY + 12;
  const controlX = lerpNumber(gripX, tip.x, 0.55);
  const controlY = lerpNumber(gripY, tip.y, 0.55) - 26 - bendAmount * 6;
  ctx.strokeStyle = rod.colour;
  ctx.lineCap = 'round';
  for (let segment = 0; segment < 7; segment++) {
    const t0 = segment / 7;
    const t1 = (segment + 1) / 7;
    const p0 = quadraticOnRod(gripX, gripY, controlX, controlY, tip.x, tip.y, t0);
    const p1 = quadraticOnRod(gripX, gripY, controlX, controlY, tip.x, tip.y, t1);
    ctx.lineWidth = 5.2 - segment * 0.62;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  // Reel: a little brass drum under the grip.
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(handX - 10, handY + 24, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a34';
  ctx.beginPath();
  ctx.arc(handX - 10, handY + 24, 4.4, 0, Math.PI * 2);
  ctx.fill();

  // The line itself, sagging or singing taut toward its target.
  if (lineTarget) {
    const taut = clampNumber(bendAmount, 0, 1);
    const sag = lerpNumber(64, 6, taut);
    const midX = (tip.x + lineTarget.x) / 2;
    const midY = (tip.y + lineTarget.y) / 2 + sag;
    ctx.strokeStyle = taut > 0.75 ? 'rgba(255,240,210,0.95)' : 'rgba(240,248,250,0.8)';
    ctx.lineWidth = taut > 0.75 ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, lineTarget.x, lineTarget.y);
    ctx.stroke();
    // Guide rings where the line leaves the rod.
    ctx.fillStyle = '#d9c9a0';
    for (const t of [0.45, 0.7, 0.92]) {
      const guide = quadraticOnRod(gripX, gripY, controlX, controlY, tip.x, tip.y, t);
      ctx.beginPath();
      ctx.arc(guide.x, guide.y + 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return tip;
}

function quadraticOnRod(x0, y0, cx, cy, x1, y1, t) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

export function drawBobberAndLure(ctx, state, x, y, lureColour) {
  // Ripple ring, red-and-cream bobber, and the lure glinting below.
  ctx.strokeStyle = 'rgba(232,246,250,0.55)';
  ctx.lineWidth = 1.6;
  const ring = 15 + Math.sin(state.time * 2.4) * 3;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, ring, ring * 0.28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f6efe0';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath();
  ctx.arc(x, y, 9, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a2a20';
  ctx.fillRect(x - 1.6, y - 17, 3.2, 9);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, y - 18, 3.6, 0, Math.PI * 2);
  ctx.fill();
  // Sunken lure on its short leader, flashing under the surface.
  ctx.strokeStyle = 'rgba(240,248,250,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x + 7, y + 34);
  ctx.stroke();
  ctx.fillStyle = lureColour;
  ctx.save();
  ctx.translate(x + 8, y + 40);
  ctx.rotate(0.6 + Math.sin(state.time * 3) * 0.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
