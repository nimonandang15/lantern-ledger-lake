// fish-render.js — painting fish that look like their species. One
// parametric body (depth, snout, forked tail) dressed with the species'
// colours and markings: perch bars, koi patches, trout speckles, eel
// ribbon, moonfish disc. Used in the water, mid-leap, and on catch cards.

import { clampNumber } from './rng-and-math.js';

export function drawFish(ctx, species, x, y, length, options) {
  const opts = options || {};
  const facing = opts.facing === -1 ? -1 : 1;
  const wiggle = opts.wiggle || 0;
  const alpha = opts.alpha === undefined ? 1 : opts.alpha;
  const silhouette = Boolean(opts.silhouette);
  const shape = species.shape;
  const colours = species.colours;
  const bodyHeight = length * shape.bodyDepth;
  const tailLength = length * 0.24;
  const headX = length * 0.5;
  const tailBaseX = -length * 0.5;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.angle || 0);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha;

  const backColour = silhouette ? 'rgba(18,34,48,0.85)' : colours.back;
  const flankColour = silhouette ? 'rgba(24,44,60,0.85)' : colours.flank;
  const bellyColour = silhouette ? 'rgba(30,54,72,0.85)' : colours.belly;
  const finColour = silhouette ? 'rgba(18,34,48,0.8)' : colours.fin;

  // Tail fin: two lobes whose spread follows the species' fork.
  const tailSpread = bodyHeight * (0.36 + shape.tailFork * 0.44);
  const tailSway = Math.sin(wiggle) * length * 0.05;
  ctx.fillStyle = finColour;
  ctx.beginPath();
  ctx.moveTo(tailBaseX + length * 0.06, 0);
  ctx.quadraticCurveTo(
    tailBaseX - tailLength * 0.7, -tailSpread * 0.7 + tailSway,
    tailBaseX - tailLength, -tailSpread + tailSway,
  );
  ctx.quadraticCurveTo(
    tailBaseX - tailLength * (1 - shape.tailFork * 0.55), tailSway * 0.4,
    tailBaseX - tailLength, tailSpread + tailSway,
  );
  ctx.quadraticCurveTo(
    tailBaseX - tailLength * 0.7, tailSpread * 0.7 + tailSway,
    tailBaseX + length * 0.06, 0,
  );
  ctx.closePath();
  ctx.fill();

  // Dorsal fin along the back.
  ctx.beginPath();
  ctx.moveTo(-length * 0.28, -bodyHeight * 0.42);
  ctx.quadraticCurveTo(0, -bodyHeight * (0.78 + shape.bodyDepth * 0.2), length * 0.24, -bodyHeight * 0.4);
  ctx.quadraticCurveTo(0, -bodyHeight * 0.3, -length * 0.28, -bodyHeight * 0.42);
  ctx.closePath();
  ctx.fill();

  // Body: a leaf shape, blunt or pointed at the snout per species.
  const snoutRound = 1 - shape.snout * 0.55;
  const bodyGradient = ctx.createLinearGradient(0, -bodyHeight / 2, 0, bodyHeight / 2);
  bodyGradient.addColorStop(0, backColour);
  bodyGradient.addColorStop(0.52, flankColour);
  bodyGradient.addColorStop(1, bellyColour);
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.moveTo(tailBaseX, 0);
  ctx.bezierCurveTo(
    -length * 0.2, -bodyHeight * 0.58,
    length * 0.22, -bodyHeight * 0.55,
    headX - length * 0.06 * snoutRound, -bodyHeight * 0.16 * snoutRound,
  );
  ctx.quadraticCurveTo(headX + length * 0.015, 0, headX - length * 0.06 * snoutRound, bodyHeight * 0.18 * snoutRound);
  ctx.bezierCurveTo(
    length * 0.22, bodyHeight * 0.56,
    -length * 0.2, bodyHeight * 0.56,
    tailBaseX, 0,
  );
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    drawSpeciesMarkings(ctx, species, length, bodyHeight, wiggle);
    // Wet sheen along the flank.
    const sheen = ctx.createLinearGradient(0, -bodyHeight / 2, 0, bodyHeight / 2);
    sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
    sheen.addColorStop(0.4, 'rgba(255,255,255,0.05)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-length * 0.6, -bodyHeight * 0.65, length * 1.3, bodyHeight * 1.3);
    ctx.restore();
  }

  // Pectoral fin, fanning with the swim wiggle.
  ctx.fillStyle = finColour;
  ctx.save();
  ctx.translate(length * 0.16, bodyHeight * 0.14);
  ctx.rotate(0.7 + Math.sin(wiggle * 1.4) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, bodyHeight * 0.2, length * 0.055, bodyHeight * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve and mouth.
  ctx.strokeStyle = silhouette ? 'rgba(10,22,32,0.8)' : 'rgba(40,40,40,0.35)';
  ctx.lineWidth = Math.max(1.2, length * 0.012);
  ctx.beginPath();
  ctx.arc(length * 0.26, 0, bodyHeight * 0.34, -1.15, 1.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(headX - length * 0.045, bodyHeight * 0.05, length * 0.035, 0.2, 2.4);
  ctx.stroke();

  // Whiskers for the catfish, loach and carp family.
  if (species.id.includes('catfish') || species.id.includes('loach') || species.id.includes('carp')) {
    ctx.strokeStyle = silhouette ? 'rgba(10,22,32,0.8)' : colours.mark;
    ctx.lineWidth = Math.max(1, length * 0.008);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(headX - length * 0.05, side * bodyHeight * 0.08);
      ctx.quadraticCurveTo(
        headX + length * 0.1, side * bodyHeight * 0.22,
        headX + length * 0.17, side * bodyHeight * 0.3,
      );
      ctx.stroke();
    }
  }

  // Eye: white, iris, glint. The glint sells "alive" at screenshot size.
  const eyeX = length * 0.36;
  const eyeY = -bodyHeight * 0.14;
  const eyeR = Math.max(2.2, length * 0.035);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17202b';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.45, eyeY - eyeR * 0.35, eyeR * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSpeciesMarkings(ctx, species, length, bodyHeight, wiggle) {
  const pattern = species.shape.pattern;
  const mark = species.colours.mark;
  ctx.save();
  if (pattern === 'bars') {
    ctx.fillStyle = mark;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = -length * 0.34 + i * length * 0.16;
      ctx.beginPath();
      ctx.moveTo(bx, -bodyHeight * 0.55);
      ctx.quadraticCurveTo(bx + length * 0.045, 0, bx, bodyHeight * 0.55);
      ctx.lineTo(bx + length * 0.07, bodyHeight * 0.55);
      ctx.quadraticCurveTo(bx + length * 0.11, 0, bx + length * 0.07, -bodyHeight * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'stripes') {
    ctx.strokeStyle = mark;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = Math.max(2, bodyHeight * 0.09);
    for (const offset of [-0.16, 0, 0.16]) {
      ctx.beginPath();
      ctx.moveTo(-length * 0.42, bodyHeight * offset);
      ctx.quadraticCurveTo(0, bodyHeight * (offset - 0.08), length * 0.4, bodyHeight * offset);
      ctx.stroke();
    }
  } else if (pattern === 'spots' || pattern === 'speckles') {
    ctx.fillStyle = mark;
    const count = pattern === 'spots' ? 16 : 42;
    const radius = pattern === 'spots' ? length * 0.045 : length * 0.016;
    ctx.globalAlpha = pattern === 'spots' ? 0.75 : 0.65;
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-scatter from the index, stable frame to frame.
      const seedA = Math.sin(i * 127.1 + length) * 43758.5453;
      const seedB = Math.sin(i * 311.7 + bodyHeight) * 12543.123;
      const px = -length * 0.42 + (seedA - Math.floor(seedA)) * length * 0.8;
      const py = (seedB - Math.floor(seedB) - 0.5) * bodyHeight * 0.78;
      ctx.beginPath();
      ctx.arc(px, py, radius * (0.6 + ((i * 37) % 10) / 14), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'scales') {
    ctx.strokeStyle = mark;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.4;
    const scaleR = length * 0.07;
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 7; col++) {
        const px = -length * 0.36 + col * scaleR * 1.35 + (row % 2) * scaleR * 0.6;
        const py = row * scaleR * 0.95;
        ctx.beginPath();
        ctx.arc(px, py, scaleR, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, length * 0.55);
    glow.addColorStop(0, 'rgba(255,246,214,0.55)');
    glow.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-length * 0.6, -bodyHeight * 0.7, length * 1.25, bodyHeight * 1.4);
    ctx.fillStyle = mark;
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 7; i++) {
      const px = -length * 0.36 + i * length * 0.12;
      ctx.beginPath();
      ctx.arc(px, Math.sin(i * 2.1 + wiggle * 0.2) * bodyHeight * 0.14, length * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawFishShadowUnderwater(ctx, species, x, y, length, time) {
  // A cruising shadow before the bite: the lake hints at what is down there.
  const sway = Math.sin(time * 1.7 + x * 0.01) * 6;
  drawFish(ctx, species, x + sway, y, length, {
    facing: Math.sin(time * 0.23 + x) > 0 ? 1 : -1,
    wiggle: time * 5,
    alpha: clampNumber(0.34, 0, 1),
    silhouette: true,
  });
}
