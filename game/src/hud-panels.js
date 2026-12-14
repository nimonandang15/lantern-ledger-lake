// hud-panels.js — everything readable over the lake: the top ledger bar
// (day, clock, coins, catch count), spot tabs, the lure row, the tension
// meter, the catch card, and the two big parchment panels — the catch
// ledger and the dock shop. Panels sit at the edges; the water stays clear.

import { clampNumber, formatClockHour, formatWeightKg } from './rng-and-math.js';
import { FISHING_SPOTS, phaseNameAtHour } from './spots-and-weather.js';
import { RARITY_COLOURS, RARITY_LABELS, fishLengthPixels } from './species-catalog.js';
import { LURE_CATALOG, sellAllCatchValue, shopShelfRows } from './tackle-shop.js';
import {
  daySummaryLines, dayWorthCoins, festivalQuestProgress, heaviestCatch,
  journalCompletion, journalSilhouettes, ledgerRowDetail, ledgerRowText,
  unsoldWorthCoins,
} from './catch-log-ledger.js';
import { tensionZoneColour, tensionZoneName } from './tension-fight.js';
import { currentLure, currentRod, currentSpot } from './game-state.js';
import { drawFish } from './fish-render.js';

const INK = '#2c2118';
const PARCHMENT = '#f6ead2';
const PARCHMENT_EDGE = '#c9a86a';

export function roundedPanel(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawCoinIcon(ctx, x, y, radius) {
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98a1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#a86e12';
  ctx.font = `bold ${radius * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
}

function drawFishIcon(ctx, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(-size * 0.2, -size * 0.62, size * 0.72, 0);
  ctx.quadraticCurveTo(-size * 0.2, size * 0.62, -size, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, 0);
  ctx.lineTo(-size * 1.35, -size * 0.55);
  ctx.lineTo(-size * 1.35, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#20303c';
  ctx.beginPath();
  ctx.arc(size * 0.42, -size * 0.12, size * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTopLedgerBar(ctx, state) {
  ctx.save();
  roundedPanel(ctx, 14, 12, 1252, 62, 14, 'rgba(22,30,44,0.82)', 'rgba(255,214,140,0.55)');
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98c';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('LANTERN LEDGER LAKE', 34, 34);
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Day ${state.day} of 3  -  ${phaseNameAtHour(state.hour)}`, 34, 60);

  // Clock with a little sun-arc showing the day draining away.
  const clockX = 452;
  ctx.fillStyle = '#f6ead2';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(formatClockHour(state.hour), clockX, 34);
  ctx.strokeStyle = 'rgba(246,234,210,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(clockX + 96, 52, 30, Math.PI, Math.PI * 2);
  ctx.stroke();
  const dayProgress = clampNumber((state.hour - 5.5) / 15, 0, 1);
  const sunAngle = Math.PI + dayProgress * Math.PI;
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath();
  ctx.arc(clockX + 96 + Math.cos(sunAngle) * 30, 52 + Math.sin(sunAngle) * 30, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(state.weather.name, clockX, 60);

  // Coins, catches, and what the creel is worth unsold.
  drawCoinIcon(ctx, 696, 32, 13);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98c';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(`${state.coins}`, 718, 34);
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`creel worth ${unsoldWorthCoins(state)}c`, 700, 60);

  drawFishIcon(ctx, 866, 32, 16, '#7fd4a8');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f6ead2';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(`${state.catchesToday} caught`, 896, 34);
  const journal = journalCompletion(state);
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`journal ${journal.found}/${journal.total} species`, 872, 60);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#f6ead2';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(currentSpot(state).name, 1242, 34);
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`${currentRod(state).name}  -  bait x${state.baitPinches}`, 1242, 60);
  ctx.restore();
}

export function drawSpotTabs(ctx, state) {
  ctx.save();
  const tabWidth = 196;
  const startX = 14;
  const tabY = 84;
  FISHING_SPOTS.forEach((spot, index) => {
    const x = startX + index * (tabWidth + 8);
    const active = spot.id === state.spotId;
    roundedPanel(
      ctx, x, tabY, tabWidth, 40, 10,
      active ? 'rgba(255,180,84,0.92)' : 'rgba(22,30,44,0.72)',
      active ? '#ffe2ae' : 'rgba(246,234,210,0.35)',
    );
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? INK : '#f6ead2';
    ctx.font = 'bold 16.5px Georgia, serif';
    ctx.fillText(`${spot.keyHint}  ${spot.name}`, x + tabWidth / 2, tabY + 20);
  });
  ctx.restore();
}

export function drawLureRow(ctx, state) {
  ctx.save();
  const lure = currentLure(state);
  const rowY = 662;
  roundedPanel(ctx, 14, rowY, 610, 46, 12, 'rgba(22,30,44,0.8)', 'rgba(255,214,140,0.45)');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(246,234,210,0.8)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('LURE  Q/E', 28, rowY + 23);

  let chipX = 118;
  for (const candidate of LURE_CATALOG) {
    const owned = state.ownedLures.includes(candidate.id);
    const equipped = candidate.id === lure.id;
    const chipWidth = 78;
    roundedPanel(
      ctx, chipX, rowY + 7, chipWidth, 32, 9,
      equipped ? 'rgba(255,201,77,0.95)' : owned ? 'rgba(246,234,210,0.16)' : 'rgba(246,234,210,0.05)',
      equipped ? '#fff0cf' : 'rgba(246,234,210,0.25)',
    );
    ctx.fillStyle = candidate.colour;
    ctx.beginPath();
    ctx.ellipse(chipX + 16, rowY + 23, 10, 5.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = equipped ? INK : owned ? '#f6ead2' : 'rgba(246,234,210,0.4)';
    ctx.font = 'bold 11.5px Georgia, serif';
    const shortName = candidate.name.split(' ')[0];
    ctx.fillText(owned ? shortName : `${candidate.price}c`, chipX + 30, rowY + 23);
    chipX += chipWidth + 6;
  }
  ctx.restore();
}

export function drawControlsHint(ctx, state) {
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  roundedPanel(ctx, 648, 662, 618, 46, 12, 'rgba(22,30,44,0.8)', 'rgba(255,214,140,0.45)');
  ctx.fillStyle = '#f6ead2';
  ctx.font = '16.5px Georgia, serif';
  let hint = 'Hold + release: cast    B: shop    L: ledger    1-4: spot';
  if (state.phase === 'waiting') hint = 'Watch the bobber... a nibble teases, a plunge means strike!';
  if (state.phase === 'bite') hint = 'STRIKE! Click or press Space NOW!';
  if (state.phase === 'fight') hint = 'Hold to reel - release through the burst - mind the meter!';
  if (state.phase === 'charging') hint = 'Farther casts fish deeper. Release to let it fly!';
  ctx.fillText(hint, 1244, 685);
  ctx.restore();
}

export function drawToastLine(ctx, state) {
  if (state.time > state.toastUntil || !state.toast) return;
  ctx.save();
  ctx.font = 'bold 20px Georgia, serif';
  const textWidth = ctx.measureText(state.toast).width;
  const boxWidth = Math.min(980, textWidth + 48);
  const x = (1280 - boxWidth) / 2;
  roundedPanel(ctx, x, 132, boxWidth, 42, 12, 'rgba(246,234,210,0.94)', PARCHMENT_EDGE);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.toast, 640, 154);
  ctx.restore();
}

export function drawCastPowerMeter(ctx, state) {
  if (state.phase !== 'charging') return;
  ctx.save();
  const meterX = 472;
  const meterY = 606;
  const meterWidth = 336;
  roundedPanel(ctx, meterX - 14, meterY - 34, meterWidth + 28, 74, 12, 'rgba(22,30,44,0.85)', 'rgba(255,214,140,0.6)');
  ctx.fillStyle = '#f6ead2';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAST POWER', meterX, meterY - 16);
  ctx.textAlign = 'right';
  const depthWord = state.castPower < 0.35 ? 'shallow' : state.castPower < 0.7 ? 'mid-water' : 'deep water';
  ctx.fillText(depthWord, meterX + meterWidth, meterY - 16);
  ctx.fillStyle = 'rgba(246,234,210,0.18)';
  ctx.fillRect(meterX, meterY, meterWidth, 18);
  const gradient = ctx.createLinearGradient(meterX, 0, meterX + meterWidth, 0);
  gradient.addColorStop(0, '#7fd4a8');
  gradient.addColorStop(0.6, '#ffc94d');
  gradient.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = gradient;
  ctx.fillRect(meterX, meterY, meterWidth * clampNumber(state.castPower, 0, 1), 18);
  ctx.strokeStyle = 'rgba(246,234,210,0.6)';
  ctx.strokeRect(meterX, meterY, meterWidth, 18);
  ctx.restore();
}

export function drawTensionMeter(ctx, state) {
  const fight = state.fight;
  if (!fight || state.phase !== 'fight') return;
  ctx.save();
  const meterX = 392;
  const meterY = 560;
  const meterWidth = 496;
  const tension = clampNumber(fight.tension, 0, 1);
  roundedPanel(ctx, meterX - 18, meterY - 46, meterWidth + 36, 104, 14, 'rgba(22,30,44,0.88)', 'rgba(255,214,140,0.65)');

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f6ead2';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('LINE TENSION', meterX, meterY - 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = tensionZoneColour(fight.tension);
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(tensionZoneName(fight.tension), meterX + meterWidth, meterY - 26);

  // Zone bands: slack blue, steady green, taut gold, straining orange, red.
  const zones = [
    { until: 0.12, colour: '#5a7fa8' },
    { until: 0.55, colour: '#4d9e72' },
    { until: 0.8, colour: '#d9a83c' },
    { until: 0.92, colour: '#e07a2e' },
    { until: 1.0, colour: '#d93b2e' },
  ];
  let zoneStart = 0;
  for (const zone of zones) {
    ctx.fillStyle = zone.colour;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(meterX + zoneStart * meterWidth, meterY, (zone.until - zoneStart) * meterWidth, 24);
    zoneStart = zone.until;
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(meterX, meterY, meterWidth * tension, 24);
  ctx.fillStyle = tensionZoneColour(fight.tension);
  ctx.fillRect(meterX, meterY, meterWidth * tension, 24);
  ctx.strokeStyle = 'rgba(246,234,210,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(meterX, meterY, meterWidth, 24);

  // The needle and its warning shake in the red.
  const needleX = meterX + meterWidth * tension;
  const shake = fight.tension > 0.92 ? Math.sin(state.time * 46) * 3 : 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX + shake, meterY - 8);
  ctx.lineTo(needleX - 7 + shake, meterY - 20);
  ctx.lineTo(needleX + 7 + shake, meterY - 20);
  ctx.closePath();
  ctx.fill();

  // Fish stamina and distance-to-net as two slim bars underneath.
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.font = '14.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Fish stamina', meterX, meterY + 42);
  ctx.fillStyle = 'rgba(246,234,210,0.18)';
  ctx.fillRect(meterX + 104, meterY + 35, 150, 12);
  ctx.fillStyle = '#6db7ff';
  ctx.fillRect(meterX + 104, meterY + 35, 150 * clampNumber(fight.stamina / fight.staminaMax, 0, 1), 12);
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.fillText('To the net', meterX + 272, meterY + 42);
  ctx.fillStyle = 'rgba(246,234,210,0.18)';
  ctx.fillRect(meterX + 352, meterY + 35, 144, 12);
  ctx.fillStyle = '#7fd4a8';
  ctx.fillRect(meterX + 352, meterY + 35, 144 * (1 - clampNumber(fight.distance, 0, 1)), 12);
  ctx.restore();
}

export function drawSpeciesNameplate(ctx, state) {
  const fight = state.fight;
  if (!fight || (state.phase !== 'fight' && state.phase !== 'landed')) return;
  const species = fight.species;
  ctx.save();
  const plateWidth = 404;
  const plateX = 398;
  const plateY = 444;
  roundedPanel(ctx, plateX, plateY, plateWidth, 62, 14, 'rgba(246,234,210,0.95)', RARITY_COLOURS[species.rarity]);
  ctx.strokeStyle = RARITY_COLOURS[species.rarity];
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = 'bold 29px Georgia, serif';
  ctx.fillText(`${species.name} - ${formatWeightKg(fight.kilograms)}!`, 600, plateY + 24);
  ctx.fillStyle = '#6d5636';
  ctx.font = 'italic 15.5px Georgia, serif';
  const temperament = fight.bursting > 0 ? 'It bursts! Give line!'
    : fight.shaking > 0 ? 'Head-shaking - keep it taut!'
    : 'On the line...';
  ctx.fillText(`${RARITY_LABELS[species.rarity]}  -  ${temperament}`, 600, plateY + 48);
  ctx.restore();
}

export function drawBiteAlert(ctx, state, bobber) {
  if (state.phase !== 'bite') return;
  ctx.save();
  const pulse = 1 + Math.sin(state.time * 16) * 0.14;
  ctx.translate(bobber.x, bobber.y - 74);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 2);
  ctx.restore();
  ctx.save();
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(20,26,38,0.8)';
  ctx.lineWidth = 5;
  ctx.strokeText('STRIKE!', bobber.x, bobber.y - 122);
  ctx.fillText('STRIKE!', bobber.x, bobber.y - 122);
  ctx.restore();
}

export function drawCatchCard(ctx, state) {
  const entry = state.lastCatch;
  if (!entry || state.phase !== 'landed') return;
  const species = entry.speciesRef;
  ctx.save();
  ctx.fillStyle = 'rgba(14,20,32,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  const cardX = 340;
  const cardY = 168;
  const cardW = 600;
  const cardH = 384;
  roundedPanel(ctx, cardX, cardY, cardW, cardH, 20, PARCHMENT, PARCHMENT_EDGE);
  ctx.strokeStyle = RARITY_COLOURS[entry.rarity];
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8a6a34';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(entry.personalBest ? 'PERSONAL BEST!' : 'CAUGHT!', 640, cardY + 36);
  ctx.fillStyle = INK;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(entry.speciesName, 640, cardY + 78);

  if (species) {
    const length = Math.min(300, fishLengthPixels(species, entry.kilograms) * 1.5);
    drawFish(ctx, species, 640, cardY + 168, length, {
      facing: -1,
      wiggle: state.time * 6,
      angle: Math.sin(state.time * 2.2) * 0.05,
    });
  }

  ctx.fillStyle = INK;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(`${formatWeightKg(entry.kilograms)}   -   worth ${entry.price}c`, 640, cardY + 248);
  ctx.fillStyle = '#6d5636';
  ctx.font = 'italic 17.5px Georgia, serif';
  if (species) ctx.fillText(species.flavour, 640, cardY + 284);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(
    `${RARITY_LABELS[entry.rarity]}  -  ${entry.spotName}  -  journal ${journalCompletion(state).found}/18`,
    640, cardY + 316,
  );
  ctx.fillStyle = '#8a6a34';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Click or press Space to cast again  -  B shop  -  L ledger', 640, cardY + 350);
  ctx.restore();
}

export function drawLedgerPanel(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,20,32,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  const panelX = 238;
  const panelY = 96;
  const panelW = 804;
  const panelH = 540;
  roundedPanel(ctx, panelX, panelY, panelW, panelH, 18, PARCHMENT, PARCHMENT_EDGE);
  // Ledger ruling and the red margin line every account book deserves.
  ctx.strokeStyle = 'rgba(160,130,90,0.35)';
  ctx.lineWidth = 1;
  for (let lineY = panelY + 118; lineY < panelY + panelH - 92; lineY += 37) {
    ctx.beginPath();
    ctx.moveTo(panelX + 26, lineY);
    ctx.lineTo(panelX + panelW - 26, lineY);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(201,59,46,0.5)';
  ctx.beginPath();
  ctx.moveTo(panelX + 64, panelY + 92);
  ctx.lineTo(panelX + 64, panelY + panelH - 84);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('THE CATCH LEDGER', panelX + 34, panelY + 42);
  const journal = journalCompletion(state);
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#6d5636';
  ctx.fillText(`Journal ${journal.found} / ${journal.total} species`, panelX + panelW - 34, panelY + 42);
  ctx.font = '16.5px Georgia, serif';
  ctx.fillText(`Day ${state.day} worth ${dayWorthCoins(state, state.day)}c`, panelX + panelW - 34, panelY + 70);

  const entries = state.ledger.slice(-9).reverse();
  let rowY = panelY + 104;
  if (entries.length === 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6d5636';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('No fish written up yet. The lake is waiting...', panelX + 84, rowY + 14);
  }
  for (const entry of entries) {
    drawFishIcon(ctx, panelX + 104, rowY + 13, 15, RARITY_COLOURS[entry.rarity]);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = 'bold 19.5px Georgia, serif';
    ctx.fillText(ledgerRowText(entry), panelX + 136, rowY + 13);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8a7350';
    ctx.font = '15.5px Georgia, serif';
    ctx.fillText(ledgerRowDetail(entry), panelX + panelW - 36, rowY + 13);
    rowY += 37;
  }

  // Journal strip: silhouettes fill in as species are found.
  const silhouettes = journalSilhouettes(state);
  const stripY = panelY + panelH - 66;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6d5636';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('JOURNAL', panelX + 34, stripY - 26);
  silhouettes.forEach((row, index) => {
    const iconX = panelX + 58 + index * 40.5;
    drawFish(ctx, row.species, iconX, stripY + 8, 34, {
      facing: 1,
      wiggle: index,
      silhouette: !row.caught,
      alpha: row.caught ? 1 : 0.55,
    });
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 18px Georgia, serif';
  const heaviest = heaviestCatch(state);
  const footer = heaviest
    ? `Heaviest so far: ${heaviest.speciesName}, ${formatWeightKg(heaviest.kilograms)}   -   L or click to close`
    : 'L or click to close';
  ctx.fillText(footer, 640, panelY + panelH - 22);
  ctx.restore();
}

export function drawShopPanel(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,20,32,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  const panelX = 198;
  const panelY = 84;
  const panelW = 884;
  const panelH = 560;
  roundedPanel(ctx, panelX, panelY, panelW, panelH, 18, '#2c3a34', '#c9a86a');
  roundedPanel(ctx, panelX + 12, panelY + 12, panelW - 24, panelH - 24, 14, PARCHMENT, 'rgba(201,168,106,0.6)');

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 33px Georgia, serif';
  ctx.fillText('DOCK SHOP', panelX + 40, panelY + 46);
  ctx.font = 'italic 16.5px Georgia, serif';
  ctx.fillStyle = '#6d5636';
  ctx.fillText('Rods, lures and bait - gear changes what bites', panelX + 40, panelY + 76);

  drawCoinIcon(ctx, panelX + panelW - 196, panelY + 44, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(`${state.coins}c`, panelX + panelW - 172, panelY + 46);
  ctx.textAlign = 'right';
  ctx.font = 'bold 16.5px Georgia, serif';
  ctx.fillStyle = '#2e6b63';
  ctx.fillText(`Sell all catch: +${sellAllCatchValue(state.ledger)}c  [S]`, panelX + panelW - 40, panelY + 76);

  const rows = shopShelfRows(state);
  const columns = [rows.slice(0, 5), rows.slice(5)];
  columns.forEach((columnRows, columnIndex) => {
    const colX = panelX + 36 + columnIndex * 428;
    let rowY = panelY + 104;
    for (const row of columnRows) {
      const globalIndex = rows.indexOf(row);
      const selected = globalIndex === state.shopCursor;
      const affordable = state.coins >= row.price || row.owned;
      roundedPanel(
        ctx, colX, rowY, 404, 76, 12,
        selected ? '#ffe9b8' : 'rgba(255,252,244,0.75)',
        selected ? '#d98a1e' : 'rgba(160,130,90,0.5)',
      );
      ctx.fillStyle = row.colour;
      ctx.beginPath();
      ctx.arc(colX + 30, rowY + 30, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,44,26,0.5)';
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText(row.name, colX + 56, rowY + 24);
      ctx.fillStyle = '#6d5636';
      ctx.font = '14.5px Georgia, serif';
      ctx.fillText(row.statLine, colX + 56, rowY + 47);
      ctx.font = 'italic 13.5px Georgia, serif';
      ctx.fillText(row.blurb, colX + 20, rowY + 67);

      ctx.textAlign = 'right';
      if (row.equipped) {
        ctx.fillStyle = '#2e7d4e';
        ctx.font = 'bold 17px Georgia, serif';
        ctx.fillText('EQUIPPED', colX + 388, rowY + 24);
      } else if (row.owned) {
        ctx.fillStyle = '#6d5636';
        ctx.font = 'bold 16px Georgia, serif';
        ctx.fillText('OWNED', colX + 388, rowY + 24);
      } else {
        drawCoinIcon(ctx, colX + 326, rowY + 24, 10);
        ctx.textAlign = 'right';
        ctx.fillStyle = affordable ? INK : '#b03a2e';
        ctx.font = 'bold 19px Georgia, serif';
        ctx.fillText(`${row.price}c`, colX + 388, rowY + 24);
      }
      rowY += 84;
    }
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 16.5px Georgia, serif';
  ctx.fillText('Arrow keys / click to choose  -  Enter to buy or equip  -  S sell all  -  B close', 640, panelY + panelH - 24);
  ctx.restore();
}

export function drawDayEndPanel(ctx, state, isFestivalEnd) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,16,30,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const panelX = 320;
  const panelY = 150;
  const panelW = 640;
  const panelH = 420;
  roundedPanel(ctx, panelX, panelY, panelW, panelH, 20, PARCHMENT, PARCHMENT_EDGE);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(isFestivalEnd ? 'THE FESTIVAL LEDGER CLOSES' : `DUSK ON DAY ${state.day}`, 640, panelY + 52);

  const lines = daySummaryLines(state);
  ctx.font = '20px Georgia, serif';
  lines.forEach((line, index) => {
    ctx.fillText(line, 640, panelY + 112 + index * 34);
  });

  let questY = panelY + 112 + lines.length * 34 + 18;
  for (const quest of festivalQuestProgress(state)) {
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = quest.done ? '#2e7d4e' : '#8a7350';
    ctx.fillText(`${quest.done ? '[done]' : '[    ]'} ${quest.label} - ${quest.detail}`, 640, questY);
    questY += 30;
  }

  ctx.fillStyle = '#8a6a34';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(
    isFestivalEnd ? 'Press Enter to fish the festival again' : 'Press Enter for the next dawn (catch auto-sells)',
    640, panelY + panelH - 36,
  );
  ctx.restore();
}
