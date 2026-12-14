// particles-and-splash.js — droplets, ripples, sparkles and drifting
// motes. Small, cheap, and everywhere: a cast plips, a bite rings, a
// landed fish shakes off a halo of lake water, coins glitter.

import { clampNumber, randomBetween } from './rng-and-math.js';

export function createParticleField() {
  return { droplets: [], ripples: [], sparkles: [], motes: [] };
}

export function spawnSplash(field, random, x, y, strength) {
  const count = Math.round(10 + strength * 26);
  for (let i = 0; i < count; i++) {
    const angle = randomBetween(random, -Math.PI * 0.85, -Math.PI * 0.15);
    const speed = randomBetween(random, 60, 240) * (0.5 + strength);
    field.droplets.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomBetween(random, 0.35, 0.8),
      age: 0,
      size: randomBetween(random, 1.4, 3.6),
    });
  }
  spawnRipple(field, x, y, 14 + strength * 30);
}

export function spawnRipple(field, x, y, startRadius) {
  field.ripples.push({ x, y, radius: startRadius * 0.4, maxRadius: startRadius * 2.6, age: 0, life: 1.5 });
}

export function spawnSparkleBurst(field, random, x, y, colour) {
  for (let i = 0; i < 22; i++) {
    const angle = randomBetween(random, 0, Math.PI * 2);
    const speed = randomBetween(random, 30, 150);
    field.sparkles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: randomBetween(random, 0.5, 1.1),
      age: 0,
      colour,
      size: randomBetween(random, 1.6, 3.4),
    });
  }
}

export function seedAmbientMotes(field, random, width, height) {
  field.motes = [];
  for (let i = 0; i < 46; i++) {
    field.motes.push({
      x: random() * width,
      y: random() * height * 0.75,
      drift: randomBetween(random, 4, 16),
      sway: randomBetween(random, 0.4, 1.4),
      phase: randomBetween(random, 0, Math.PI * 2),
      size: randomBetween(random, 1, 2.6),
    });
  }
}

export function updateParticleField(field, deltaSeconds, time) {
  for (const drop of field.droplets) {
    drop.age += deltaSeconds;
    drop.vy += 620 * deltaSeconds;
    drop.x += drop.vx * deltaSeconds;
    drop.y += drop.vy * deltaSeconds;
  }
  field.droplets = field.droplets.filter((drop) => drop.age < drop.life);

  for (const ripple of field.ripples) {
    ripple.age += deltaSeconds;
    const t = clampNumber(ripple.age / ripple.life, 0, 1);
    ripple.radius = ripple.maxRadius * (0.25 + 0.75 * t);
  }
  field.ripples = field.ripples.filter((ripple) => ripple.age < ripple.life);

  for (const sparkle of field.sparkles) {
    sparkle.age += deltaSeconds;
    sparkle.vy += 130 * deltaSeconds;
    sparkle.x += sparkle.vx * deltaSeconds;
    sparkle.y += sparkle.vy * deltaSeconds;
  }
  field.sparkles = field.sparkles.filter((sparkle) => sparkle.age < sparkle.life);

  for (const mote of field.motes) {
    mote.x += mote.drift * deltaSeconds;
    mote.y += Math.sin(time * mote.sway + mote.phase) * 6 * deltaSeconds;
    if (mote.x > 1320) mote.x = -30;
  }
}

export function drawParticleField(ctx, field, lanternGlow) {
  // Ripples first: flat ellipses hugging the water surface.
  for (const ripple of field.ripples) {
    const fade = 1 - clampNumber(ripple.age / ripple.life, 0, 1);
    ctx.save();
    ctx.strokeStyle = `rgba(230,246,250,${0.5 * fade})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.radius, ripple.radius * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(230,246,250,${0.28 * fade})`;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.radius * 0.62, ripple.radius * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const drop of field.droplets) {
    const fade = 1 - clampNumber(drop.age / drop.life, 0, 1);
    ctx.fillStyle = `rgba(226,244,250,${0.9 * fade})`;
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const sparkle of field.sparkles) {
    const fade = 1 - clampNumber(sparkle.age / sparkle.life, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = sparkle.colour;
    const s = sparkle.size;
    ctx.beginPath();
    ctx.moveTo(sparkle.x, sparkle.y - s * 2.2);
    ctx.lineTo(sparkle.x + s * 0.7, sparkle.y);
    ctx.lineTo(sparkle.x, sparkle.y + s * 2.2);
    ctx.lineTo(sparkle.x - s * 0.7, sparkle.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Firefly-ish motes only show once the lanterns take over the light.
  if (lanternGlow > 0.25) {
    for (const mote of field.motes) {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(mote.phase + mote.x * 0.01));
      ctx.fillStyle = `rgba(255,214,140,${0.5 * lanternGlow * twinkle})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
