// tension-fight.js — the fight itself. Hold to reel and the fish comes
// closer, but tension climbs; fish burst on their own rhythm and reeling
// through a burst is how lines snap. Give line during a burst, wind
// during the lull, and never let the line go fully slack for long or the
// hook shakes free. Reading the fish beats mashing the button.

import { clampNumber, randomBetween } from './rng-and-math.js';
import { currentRod } from './game-state.js';

export function beginFight(state, species, kilograms) {
  const cast = state.cast;
  const fight = {
    species,
    kilograms,
    distance: cast ? clampNumber(cast.distance, 0.35, 1) : 0.7,
    fishX: cast ? cast.landX : 900,
    fishY: cast ? cast.landY : 560,
    tension: 0.32,
    redTime: 0,
    slackTime: 0,
    stamina: species.fight.stamina * (0.7 + kilograms * 0.17),
    staminaMax: species.fight.stamina * (0.7 + kilograms * 0.17),
    burstTimer: randomBetween(state.random, 1.2, 2.6),
    bursting: 0,
    shakeTimer: randomBetween(state.random, 2, 4),
    shaking: 0,
    leapTimer: randomBetween(state.random, 2.5, 5),
    leaping: 0,
    reelClickTimer: 0,
    outcome: null,
    outcomeReason: '',
  };
  state.fight = fight;
  return fight;
}

export function fishFightTemperament(fight) {
  if (fight.bursting > 0) return 'bursting';
  if (fight.shaking > 0) return 'shaking';
  const staminaLeft = fight.stamina / fight.staminaMax;
  if (staminaLeft < 0.25) return 'tiring';
  return 'cruising';
}

export function updateFight(state, deltaSeconds, reeling) {
  const fight = state.fight;
  if (!fight || fight.outcome) return fight;
  const rod = currentRod(state);
  const species = fight.species;
  const heft = 0.6 + fight.kilograms * 0.19;

  // Burst and shake rhythms: the fish telegraphs with a tail-slap splash
  // a beat before it runs, which the renderer reads from these timers.
  fight.burstTimer -= deltaSeconds;
  if (fight.burstTimer <= 0 && fight.bursting <= 0) {
    fight.bursting = randomBetween(state.random, 0.7, 1.5);
    fight.burstTimer = randomBetween(state.random, 1.6, 3.4) / species.fight.burstRate;
  }
  if (fight.bursting > 0) fight.bursting -= deltaSeconds;

  fight.shakeTimer -= deltaSeconds;
  if (fight.shakeTimer <= 0 && fight.shaking <= 0) {
    fight.shaking = randomBetween(state.random, 0.5, 1.0);
    fight.shakeTimer = randomBetween(state.random, 2.4, 4.6) / Math.max(0.3, species.fight.shake);
  }
  if (fight.shaking > 0) fight.shaking -= deltaSeconds;

  fight.leapTimer -= deltaSeconds;
  if (fight.leapTimer <= 0 && fight.leaping <= 0 && fight.distance > 0.3) {
    fight.leaping = 0.85;
    fight.leapTimer = randomBetween(state.random, 3, 6.5);
  }
  if (fight.leaping > 0) fight.leaping -= deltaSeconds;

  const bursting = fight.bursting > 0;
  const shaking = fight.shaking > 0;
  const staminaLeft = clampNumber(fight.stamina / fight.staminaMax, 0, 1);
  const fishPull = species.fight.burst * heft * (0.45 + staminaLeft * 0.75);

  // Tension: reeling adds, the fish adds more while bursting, giving
  // line bleeds it away. Rod grace widens every margin a little.
  let tensionDelta = -0.38 * rod.tensionGrace;
  if (reeling) tensionDelta += 0.34 * heft;
  if (bursting) tensionDelta += 0.42 * fishPull / rod.tensionGrace;
  if (shaking) tensionDelta += 0.16 * species.fight.shake;
  if (!reeling && !bursting) tensionDelta -= 0.22;
  fight.tension = clampNumber(fight.tension + tensionDelta * deltaSeconds, 0, 1.15);

  // Distance: winding gains line, bursts steal it back, a tired fish
  // comes in almost willingly.
  let distanceDelta = 0;
  if (reeling && fight.tension < 0.98) {
    distanceDelta -= 0.108 * rod.reelSpeed * (1.25 - staminaLeft * 0.55);
  }
  if (bursting) distanceDelta += 0.056 * fishPull;
  if (!reeling && !bursting) distanceDelta += 0.012;
  fight.distance = clampNumber(fight.distance + distanceDelta * deltaSeconds, 0, 1.05);

  // Stamina drains when the fish works against a taut line.
  if (bursting || (reeling && fight.tension > 0.45)) {
    fight.stamina -= deltaSeconds * (bursting ? 9.5 : 5.4) * (0.7 + fight.tension);
  } else {
    fight.stamina -= deltaSeconds * 0.7;
  }
  fight.stamina = Math.max(0, fight.stamina);

  // Failure clocks: red-zone strain snaps, long slack shakes free.
  if (fight.tension > 0.92) {
    fight.redTime += deltaSeconds / rod.lineStrength;
  } else {
    fight.redTime = Math.max(0, fight.redTime - deltaSeconds * 1.6);
  }
  if (fight.tension < 0.1 && !reeling) {
    fight.slackTime += deltaSeconds;
  } else {
    fight.slackTime = Math.max(0, fight.slackTime - deltaSeconds * 2);
  }

  // The fish swims where the distance says, with a fighting wiggle.
  const targetX = 470 + fight.distance * 700;
  const wiggle = Math.sin(state.time * (bursting ? 13 : 6)) * (bursting ? 15 : 7);
  fight.fishX += (targetX + wiggle - fight.fishX) * Math.min(1, deltaSeconds * 5);
  const surfaceY = 500 + fight.distance * 140;
  const leapLift = fight.leaping > 0
    ? Math.sin((0.85 - fight.leaping) / 0.85 * Math.PI) * 96
    : 0;
  fight.fishY = surfaceY - leapLift + Math.sin(state.time * 3.2) * 4;
  fight.leapLift = leapLift;

  if (fight.redTime > 1.15) {
    fight.outcome = 'snapped';
    fight.outcomeReason = 'The line sang, then snapped. Ease off through the burst.';
  } else if (fight.slackTime > 2.6) {
    fight.outcome = 'shook-free';
    fight.outcomeReason = 'Slack line: the hook shook free and the fish is gone.';
  } else if (fight.distance <= 0.06 || (fight.stamina <= 0 && fight.distance < 0.3)) {
    fight.outcome = 'landed';
    fight.outcomeReason = 'In the net, dripping and magnificent.';
  } else if (fight.distance >= 1.04) {
    fight.outcome = 'ran-off';
    fight.outcomeReason = 'It ran the whole lake and took the lure with it.';
  }
  return fight;
}

export function tensionZoneName(tension) {
  if (tension < 0.12) return 'SLACK';
  if (tension < 0.55) return 'STEADY';
  if (tension < 0.8) return 'TAUT';
  if (tension < 0.92) return 'STRAINING';
  return 'RED - EASE OFF!';
}

export function tensionZoneColour(tension) {
  if (tension < 0.12) return '#8fb0dd';
  if (tension < 0.55) return '#7fd4a8';
  if (tension < 0.8) return '#ffc94d';
  if (tension < 0.92) return '#ff9d3c';
  return '#ff5040';
}
