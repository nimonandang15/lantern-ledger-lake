// main.js — boot, the frame loop, and the phase machine that ties the
// lake together: aim, charge, cast, wait, strike, fight, land, sell,
// sleep, and do it again at dawn. Rendering is delegated to lake-render,
// fish-render and hud-panels; rules live in their own modules.

import { clampNumber, makeSeededRandom } from './rng-and-math.js';
import {
  PHASES, advanceDayClock, createGameState, currentLure, currentSpot,
  festivalVerdict, showToast, startNextDay,
} from './game-state.js';
import { DAY_END_HOUR, FESTIVAL_DAYS, spotByIndex } from './spots-and-weather.js';
import {
  beginCastFlight, bobberSurfacePosition, castLandingPoint, rodTipPosition,
  scheduleBite, trajectoryPreviewPoints, updateCastFlight, updateWaitingForBite,
} from './cast-and-bite.js';
import { beginFight, updateFight } from './tension-fight.js';
import { fishLengthPixels, priceForCatch, rollSpeciesWeightKg } from './species-catalog.js';
import { recordCatchInLedger } from './catch-log-ledger.js';
import {
  buyOrEquipShopRow, ownedLureCycle, sellAllCatch, shopShelfRows,
} from './tackle-shop.js';
import {
  createParticleField, drawParticleField, seedAmbientMotes, spawnRipple,
  spawnSparkleBurst, spawnSplash, updateParticleField,
} from './particles-and-splash.js';
import { createSoundSynth } from './sound-synth.js';
import { drawAnglerAndRod, drawBobberAndLure, drawLakeScene } from './lake-render.js';
import { drawFish, drawFishShadowUnderwater } from './fish-render.js';
import {
  drawBiteAlert, drawCastPowerMeter, drawCatchCard, drawControlsHint,
  drawDayEndPanel, drawLedgerPanel, drawLureRow, drawShopPanel,
  drawSpeciesNameplate, drawSpotTabs, drawTensionMeter, drawToastLine,
  drawTopLedgerBar,
} from './hud-panels.js';
import {
  attachInputControls, isPanelClosePoint, shopRowIndexAtPoint, spotTabIndexAtPoint,
} from './input-controls.js';
import { setupShotScene } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const query = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(query.get('seed') || '', 10);
const random = makeSeededRandom(Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647));
const state = createGameState(random);
const particles = createParticleField();
seedAmbientMotes(particles, random, 1280, 720);
const sound = createSoundSynth();

let biteWindowLeft = 0;
let chargeDirection = 1;
let landedAtTime = -10;
let reelClickAccumulator = 0;
let strainSoundCooldown = 0;

const shotName = query.get('shot');
if (shotName) setupShotScene(state, particles, shotName);

function announce(message) {
  if (statusLine) statusLine.textContent = message;
}

function rodBendForPhase() {
  if (state.phase === PHASES.FIGHT && state.fight) {
    return clampNumber(0.3 + state.fight.tension * 0.72, 0, 1);
  }
  if (state.phase === PHASES.CHARGING) return 0.25 + state.castPower * 0.45;
  if (state.phase === PHASES.FLYING) return 0.42;
  if (state.phase === PHASES.BITE) return 0.5;
  if (state.phase === PHASES.WAITING) return 0.2;
  return 0.1 + Math.sin(state.time * 1.4) * 0.02;
}

function lineTargetForPhase() {
  if (state.phase === PHASES.FIGHT && state.fight) {
    const length = fishLengthPixels(state.fight.species, state.fight.kilograms);
    return { x: state.fight.fishX - length * 0.52, y: state.fight.fishY - 4 };
  }
  if (state.phase === PHASES.FLYING && state.cast) {
    return { x: state.cast.bobberX, y: state.cast.bobberY };
  }
  if ((state.phase === PHASES.WAITING || state.phase === PHASES.BITE) && state.cast) {
    const bobber = bobberSurfacePosition(state);
    return { x: bobber.x, y: bobber.y - 14 };
  }
  if (state.phase === PHASES.AIM || state.phase === PHASES.CHARGING) {
    const tip = rodTipPosition(state, rodBendForPhase());
    return { x: tip.x + 14, y: tip.y + 66 + Math.sin(state.time * 2.2) * 4 };
  }
  return null;
}

function drawAimMarkerAndTrajectory() {
  if (state.panel) return;
  if (state.phase === PHASES.AIM) {
    const landing = castLandingPoint(state, 0.62);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,240,210,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.ellipse(landing.x, landing.y, 44, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,240,210,0.9)';
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('hold to cast farther + deeper', landing.x, landing.y + 34);
    ctx.restore();
  }
  if (state.phase === PHASES.CHARGING || state.phase === PHASES.FLYING) {
    const power = state.phase === PHASES.FLYING && state.cast ? state.cast.power : state.castPower;
    const { points, landing } = trajectoryPreviewPoints(state, power);
    ctx.save();
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      ctx.fillStyle = `rgba(255,240,210,${0.45 + (i / points.length) * 0.55})`;
      ctx.strokeStyle = 'rgba(44,33,24,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,201,77,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(landing.x, landing.y, 40, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWaitingFishShadow() {
  if (state.phase !== PHASES.WAITING || !state.cast || !state.cast.hookedSpecies) return;
  const species = state.cast.hookedSpecies;
  const approach = clampNumber(state.cast.waitTime / Math.max(0.1, state.cast.biteAt), 0, 1);
  const shadowX = state.cast.landX + (1 - approach) * 190 - 30;
  const shadowY = state.cast.landY + 44 + species.depth * 40;
  drawFishShadowUnderwater(
    ctx, species, shadowX, shadowY,
    fishLengthPixels(species, 1) * 0.9, state.time,
  );
}

function drawFightFish() {
  if (state.phase !== PHASES.FIGHT || !state.fight) return;
  const fight = state.fight;
  const length = fishLengthPixels(fight.species, fight.kilograms) * 1.18;
  const leapAngle = fight.leaping > 0
    ? Math.cos((0.85 - fight.leaping) / 0.85 * Math.PI) * -0.5
    : Math.sin(state.time * 4) * 0.08;
  // Waterline wake where the fish is working, then the fish itself.
  ctx.save();
  ctx.strokeStyle = 'rgba(232,246,250,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(fight.fishX, fight.fishY + length * 0.22, length * 0.42, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawFish(ctx, fight.species, fight.fishX, fight.fishY, length, {
    facing: -1,
    wiggle: state.time * (fight.bursting > 0 ? 15 : 8),
    angle: leapAngle,
  });
}

function renderFrame() {
  const palette = drawLakeScene(ctx, state);
  drawWaitingFishShadow();
  drawAimMarkerAndTrajectory();

  const bend = rodBendForPhase();
  const target = lineTargetForPhase();
  drawFightFish();
  drawAnglerAndRod(ctx, state, bend, target);

  if (state.phase === PHASES.FLYING && state.cast) {
    drawBobberAndLure(ctx, state, state.cast.bobberX, state.cast.bobberY, currentLure(state).colour);
  }
  if ((state.phase === PHASES.WAITING || state.phase === PHASES.BITE) && state.cast) {
    const bobber = bobberSurfacePosition(state);
    drawBobberAndLure(ctx, state, bobber.x, bobber.y, currentLure(state).colour);
    drawBiteAlert(ctx, state, bobber);
  }
  if (state.phase === PHASES.AIM || state.phase === PHASES.CHARGING) {
    if (target) drawBobberAndLure(ctx, state, target.x, target.y + 12, currentLure(state).colour);
  }

  drawParticleField(ctx, particles, palette.lanternGlow);

  drawTopLedgerBar(ctx, state);
  drawSpotTabs(ctx, state);
  drawLureRow(ctx, state);
  drawControlsHint(ctx, state);
  drawToastLine(ctx, state);
  drawCastPowerMeter(ctx, state);
  drawSpeciesNameplate(ctx, state);
  drawTensionMeter(ctx, state);

  if (state.panel === 'log') drawLedgerPanel(ctx, state);
  if (state.panel === 'shop') drawShopPanel(ctx, state);
  if (state.phase === PHASES.LANDED) drawCatchCard(ctx, state);
  if (state.phase === PHASES.DAY_END) drawDayEndPanel(ctx, state, false);
  if (state.phase === PHASES.FESTIVAL_END) drawDayEndPanel(ctx, state, true);
}

function finishCastIntoWater() {
  const cast = state.cast;
  state.phase = PHASES.WAITING;
  scheduleBite(state);
  spawnSplash(particles, random, cast.landX, cast.landY, 0.45);
  spawnRipple(particles, cast.landX, cast.landY + 4, 30);
  sound.playPlip();
  showToast(state, cast.usedBait
    ? 'Baited and down. Something will notice soon...'
    : 'Down it goes. No bait pinch left - bites will be slower.', 2.6);
}

function hookTheFish() {
  const species = state.cast.hookedSpecies;
  const kilograms = rollSpeciesWeightKg(random, species);
  beginFight(state, species, kilograms);
  state.phase = PHASES.FIGHT;
  spawnSplash(particles, random, state.cast.landX, state.cast.landY, 0.9);
  sound.playHookSet();
  sound.playSplash(false);
  showToast(state, `${species.name} on! Hold to reel, ease through bursts.`, 2.8);
  announce(`Hooked a ${species.name}. Hold to reel, release during bursts.`);
}

function landTheFish() {
  const fight = state.fight;
  const price = priceForCatch(fight.species, fight.kilograms);
  const entry = recordCatchInLedger(
    state, fight.species, fight.kilograms, price, currentSpot(state).name,
  );
  entry.speciesRef = fight.species;
  state.lastCatch = entry;
  state.phase = PHASES.LANDED;
  landedAtTime = state.time;
  spawnSplash(particles, random, 430, 500, 0.8);
  spawnSparkleBurst(particles, random, 640, 330, '#ffc94d');
  sound.playSplash(true);
  sound.playCatchFanfare(fight.species.rarity);
  announce(`Caught ${fight.species.name}, ${fight.kilograms} kilograms, worth ${price} coins.`);
}

function loseTheFish(reason) {
  const speciesName = state.fight ? state.fight.species.name : 'The fish';
  if (state.fight && state.fight.outcome === 'snapped') sound.playLineSnap();
  else sound.playSplash(false);
  spawnSplash(particles, random, state.fight ? state.fight.fishX : 800, 560, 0.6);
  state.fight = null;
  state.cast = null;
  state.phase = PHASES.AIM;
  showToast(state, `${speciesName} lost. ${reason}`, 4);
  announce(`${speciesName} lost. ${reason}`);
}

function endTheDay() {
  const sold = sellAllCatch(state);
  state.cast = null;
  state.fight = null;
  state.panel = null;
  if (sold.earned > 0) sound.playCoinChime();
  sound.playEveningBell();
  if (state.day >= FESTIVAL_DAYS) {
    state.phase = PHASES.FESTIVAL_END;
    showToast(state, festivalVerdict(state), 8);
  } else {
    state.phase = PHASES.DAY_END;
    showToast(state, `Dusk. The creel sold for ${sold.earned}c.`, 5);
  }
}

function updateGame(deltaSeconds, holding) {
  if (state.frozen) return;
  state.time += deltaSeconds;
  updateParticleField(particles, deltaSeconds, state.time);
  strainSoundCooldown = Math.max(0, strainSoundCooldown - deltaSeconds);

  const fishingPhases = [PHASES.AIM, PHASES.CHARGING, PHASES.FLYING, PHASES.WAITING, PHASES.BITE, PHASES.FIGHT, PHASES.LANDED];
  if (fishingPhases.includes(state.phase)) {
    advanceDayClock(state, deltaSeconds);
    if (state.hour >= DAY_END_HOUR && state.phase !== PHASES.FIGHT && state.phase !== PHASES.LANDED) {
      endTheDay();
      return;
    }
  }

  if (state.phase === PHASES.CHARGING) {
    state.castPower += chargeDirection * deltaSeconds * 0.85;
    if (state.castPower >= 1) {
      state.castPower = 1;
      chargeDirection = -1;
    }
    if (state.castPower <= 0.08 && chargeDirection < 0) {
      state.castPower = 0.08;
      chargeDirection = 1;
    }
  }

  if (state.phase === PHASES.FLYING) {
    if (updateCastFlight(state, deltaSeconds)) finishCastIntoWater();
  }

  if (state.phase === PHASES.WAITING) {
    const event = updateWaitingForBite(state, deltaSeconds);
    if (event === 'nibble') {
      const bobber = bobberSurfacePosition(state);
      spawnRipple(particles, bobber.x, bobber.y + 4, 20);
      sound.playNibble();
      showToast(state, 'A nibble... not yet. Wait for the plunge.', 1.8);
    } else if (event === 'bite') {
      state.phase = PHASES.BITE;
      biteWindowLeft = 1.15;
      const bobber = bobberSurfacePosition(state);
      spawnSplash(particles, random, bobber.x, bobber.y, 0.55);
      sound.playBiteAlarm();
      showToast(state, 'The bobber plunges - STRIKE!', 1.4);
    }
  }

  if (state.phase === PHASES.BITE) {
    biteWindowLeft -= deltaSeconds;
    if (biteWindowLeft <= 0) {
      state.cast = null;
      state.phase = PHASES.AIM;
      showToast(state, 'Too slow - it spat the lure and vanished.', 3);
    }
  }

  if (state.phase === PHASES.FIGHT && state.fight) {
    const fight = updateFight(state, deltaSeconds, holding);
    if (holding) {
      reelClickAccumulator += deltaSeconds;
      if (reelClickAccumulator > 0.09) {
        reelClickAccumulator = 0;
        sound.playReelClick(fight.tension);
      }
    }
    if (fight.tension > 0.85 && strainSoundCooldown <= 0) {
      sound.playLineStrain();
      strainSoundCooldown = 0.7;
    }
    if (fight.bursting > 0 && random() < deltaSeconds * 7) {
      spawnSplash(particles, random, fight.fishX, fight.fishY + 34, 0.5);
    }
    if (fight.outcome === 'landed') landTheFish();
    else if (fight.outcome) loseTheFish(fight.outcomeReason);
  }
}

function togglePanel(panelName) {
  if (state.phase === PHASES.FIGHT || state.phase === PHASES.BITE) {
    showToast(state, 'Not while a fish is on!', 1.8);
    return;
  }
  state.panel = state.panel === panelName ? null : panelName;
  if (state.panel) sound.playPanelOpen();
}

function chooseSpot(index) {
  if (state.phase === PHASES.FIGHT || state.phase === PHASES.WAITING || state.phase === PHASES.BITE) {
    showToast(state, 'Reel in before moving spots.', 2);
    return;
  }
  const spot = spotByIndex(index);
  state.spotId = spot.id;
  state.cast = null;
  if (state.phase !== PHASES.LANDED) state.phase = PHASES.AIM;
  showToast(state, `${spot.name}: ${spot.tagline}`, 3.4);
  announce(`Moved to ${spot.name}. ${spot.tagline}`);
}

function handlePress(x, y) {
  sound.unlockAudio();
  if (state.frozen) return;

  if (state.panel === 'shop') {
    const rowIndex = x >= 0 ? shopRowIndexAtPoint(x, y) : -1;
    if (rowIndex >= 0) {
      state.shopCursor = rowIndex;
      const row = shopShelfRows(state)[rowIndex];
      const message = buyOrEquipShopRow(state, row);
      showToast(state, message, 2.8);
      if (message.startsWith('Bought')) sound.playCoinChime();
    } else if (x >= 0 && isPanelClosePoint(x, y)) {
      state.panel = null;
    }
    return;
  }
  if (state.panel === 'log') {
    state.panel = null;
    return;
  }

  if (x >= 0) {
    const tabIndex = spotTabIndexAtPoint(x, y);
    if (tabIndex >= 0) {
      chooseSpot(tabIndex);
      return;
    }
  }

  if (state.phase === PHASES.AIM) {
    state.phase = PHASES.CHARGING;
    state.castPower = 0.08;
    chargeDirection = 1;
  } else if (state.phase === PHASES.BITE) {
    hookTheFish();
  } else if (state.phase === PHASES.WAITING) {
    state.cast = null;
    state.phase = PHASES.AIM;
    showToast(state, 'You reel in early. Whatever it was, it spooked.', 2.6);
  } else if (state.phase === PHASES.LANDED) {
    if (state.time - landedAtTime > 0.45) {
      state.fight = null;
      state.cast = null;
      state.phase = PHASES.AIM;
      showToast(state, 'Written in the ledger. Cast again when ready.', 2.4);
    }
  } else if (state.phase === PHASES.DAY_END || state.phase === PHASES.FESTIVAL_END) {
    advancePastDusk();
  }
}

function handleRelease() {
  if (state.frozen) return;
  if (state.phase === PHASES.CHARGING) {
    beginCastFlight(state, Math.max(0.12, state.castPower));
    state.phase = PHASES.FLYING;
    sound.playCastWhoosh(state.castPower);
  }
}

function advancePastDusk() {
  if (state.phase === PHASES.DAY_END) {
    startNextDay(state);
    announce(`Day ${state.day}. ${state.weather.name}.`);
  } else if (state.phase === PHASES.FESTIVAL_END) {
    const fresh = createGameState(random);
    Object.assign(state, fresh);
    showToast(state, 'A new festival dawns over Lantern Ledger Lake.', 4);
  }
}

function handleKey(key) {
  sound.unlockAudio();
  if (state.frozen) return;
  if (key >= '1' && key <= '4') {
    chooseSpot(Number(key) - 1);
  } else if (key === 'q' || key === 'e') {
    const lure = ownedLureCycle(state, key === 'e' ? 1 : -1);
    showToast(state, `${lure.name} tied on. ${lure.blurb}`, 2.8);
  } else if (key === 'b') {
    togglePanel('shop');
  } else if (key === 'l') {
    togglePanel('log');
  } else if (key === 'm') {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
    showToast(state, state.muted ? 'Sound off.' : 'Sound on.', 1.6);
  } else if (key === 's' && state.panel === 'shop') {
    const sold = sellAllCatch(state);
    if (sold.earned > 0) {
      sound.playCoinChime();
      showToast(state, `Sold ${sold.soldCount} fish for ${sold.earned}c.`, 3);
    } else {
      showToast(state, 'The creel is empty - nothing to sell.', 2.4);
    }
  } else if ((key === 'arrowdown' || key === 'arrowright') && state.panel === 'shop') {
    state.shopCursor = (state.shopCursor + 1) % 10;
  } else if ((key === 'arrowup' || key === 'arrowleft') && state.panel === 'shop') {
    state.shopCursor = (state.shopCursor + 9) % 10;
  } else if (key === 'enter') {
    if (state.panel === 'shop') {
      const row = shopShelfRows(state)[state.shopCursor];
      const message = buyOrEquipShopRow(state, row);
      showToast(state, message, 2.8);
      if (message.startsWith('Bought')) sound.playCoinChime();
    } else if (state.phase === PHASES.DAY_END || state.phase === PHASES.FESTIVAL_END) {
      advancePastDusk();
    }
  } else if (key === 'escape') {
    state.panel = null;
  }
}

const input = attachInputControls(canvas, {
  onAimMove(x, y) {
    state.aimX = clampNumber(x, 430, 1240);
    state.aimY = clampNumber(y, 470, 680);
  },
  onPress: handlePress,
  onRelease: handleRelease,
  onKey: handleKey,
});

let lastTimestamp = performance.now();
function frameLoop(timestamp) {
  const deltaSeconds = clampNumber((timestamp - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = timestamp;
  updateGame(deltaSeconds, input.isHolding());
  renderFrame();
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
announce('Lantern Ledger Lake. Aim with the mouse, hold and release to cast.');
