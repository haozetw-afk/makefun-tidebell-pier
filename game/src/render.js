// Drawing Tidebell Pier: sky that follows the clock, water with depth bands,
// the pier and its keeper, the line under tension, fish that look like their
// species, and panels for the log, the shop and the day's worth.

import { BAITS, DAY_GOAL, H, LINES, PALETTE, RODS, SPECIES, SPOTS, W } from './config.js';
import { clamp, lerp, smooth } from './rng.js';
import { baitOf, clockLabel, daypart, fishX, fishY, lineOf, rodOf, spotOf } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,189,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color = PALETTE.paper, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function shadowText(ctx, s, x, y, size, color, align = 'center') {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,24,38,0.75)';
  ctx.fillText(s, x + 2, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// Sky colours slide with the hour: dawn gold, noon blue, dusk violet.
function skyStops(spot, clock) {
  const t = clamp((clock - 6) / 16, 0, 1);
  const dawn = ['#ffe3ae', '#ffb37e', '#8fd0c8'];
  const noon = ['#bfe6f7', '#7ec3e8', '#4d9ec4'];
  const dusk = ['#f7b8c4', '#9a7bc0', '#3c4a7d'];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mixRgb = (pa, pb, k) => pa.map((v, i) => Math.round(lerp(v, pb[i], k)));
  const from = t < 0.4 ? dawn : noon;
  const to = t < 0.4 ? noon : dusk;
  const k = t < 0.4 ? t / 0.4 : (t - 0.4) / 0.6;
  const base = spot.sky;
  return [0, 1, 2].map((i) => {
    const blended = mixRgb(mixRgb(rgb(from[i]), rgb(to[i]), k), rgb(base[i]), 0.22);
    return `rgb(${blended.join(',')})`;
  });
}

function drawSky(ctx, g, time) {
  const stops = skyStops(spotOf(g), g.clock);
  const grad = ctx.createLinearGradient(0, 0, 0, 470);
  grad.addColorStop(0, stops[0]); grad.addColorStop(0.55, stops[1]); grad.addColorStop(1, stops[2]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 472);
  // Sun arcs across the day; the moon takes the dusk shift.
  const t = clamp((g.clock - 6) / 16, 0, 1);
  const sunX = lerp(180, 1100, t);
  const sunY = 400 - Math.sin(t * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, g.clock > 18.5 ? 'rgba(255,190,150,0.85)' : 'rgba(255,240,190,0.9)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fillStyle = g.clock > 18.5 ? '#ffb37e' : '#fff3c4'; ctx.fill();
  if (g.clock > 19.5) {
    ctx.beginPath(); ctx.arc(1120, 96, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#f4f0dc'; ctx.fill();
    ctx.beginPath(); ctx.arc(1108, 88, 22, 0, Math.PI * 2);
    ctx.fillStyle = stops[0]; ctx.fill();
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W, sy = (i * 67) % 240;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 1.4 + i));
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }
  // Clouds drift; gulls circle the bell buoy.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + time * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 56 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-36, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(18,40,60,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = 820 + Math.cos(time * 0.24 + i * 1.7) * (90 + i * 26);
    const gy = 120 + Math.sin(time * 0.37 + i * 2.1) * 34 + i * 12;
    const flap = Math.sin(time * 7 + i * 2) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap); ctx.quadraticCurveTo(gx, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx, gy - 6, gx + 13, gy + flap);
    ctx.stroke();
  }
  // Distant headland and the harbour rooftops.
  ctx.fillStyle = 'rgba(38,74,96,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, 470); ctx.quadraticCurveTo(180, 392, 420, 448);
  ctx.quadraticCurveTo(640, 492, 900, 452); ctx.quadraticCurveTo(1120, 420, W, 462);
  ctx.lineTo(W, 472); ctx.closePath(); ctx.fill();
}

function drawWater(ctx, g, time) {
  const spot = spotOf(g);
  const grad = ctx.createLinearGradient(0, 448, 0, H);
  grad.addColorStop(0, spot.water[0]); grad.addColorStop(0.45, spot.water[1]); grad.addColorStop(1, spot.water[2]);
  ctx.fillStyle = grad; ctx.fillRect(0, 448, W, H - 448);
  // Depth bands: the three cast zones, labelled where the bobber can land.
  const bands = [[430, 636, 'SHALLOWS'], [636, 862, 'MID-WATER'], [862, 1110, 'DEEP']];
  bands.forEach(([x0, x1, label], i) => {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + i * 0.015})`;
    ctx.fillRect(x0, 452, x1 - x0, H - 452);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.setLineDash([5, 7]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x0, 456); ctx.lineTo(x0, H - 14); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, label, (x0 + x1) / 2, H - 26, 15, 'rgba(255,246,227,0.75)', 'center', 800);
  });
  // Wavelets: two sine rows scrolling at different speeds.
  for (const [y, amp, len, speed, alpha] of [[470, 3, 90, 26, 0.5], [520, 4, 130, 18, 0.38], [590, 5, 170, 12, 0.3], [664, 6, 220, 8, 0.24]]) {
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin((x + time * speed) / len * Math.PI * 2) * amp;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Sun glitter path.
  const t = clamp((g.clock - 6) / 16, 0, 1);
  const gx = lerp(180, 1100, t);
  for (let i = 0; i < 42; i++) {
    const yy = 462 + (i * 37) % 240;
    const spread = 24 + (yy - 448) * 0.55;
    const xx = gx + Math.sin(i * 12.9898) * spread + Math.sin(time * 2.2 + i) * 7;
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(time * 2.6 + i * 1.7));
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(xx, yy, 16 + (i % 4) * 7, 2.6);
  }
  ctx.globalAlpha = 1;
  // Spot dressing: kelp fronds, rocks, the bell buoy itself.
  if (g.spot === 1) {
    for (let i = 0; i < 9; i++) {
      const kx = 560 + i * 66, sway = Math.sin(time * 1.3 + i * 1.4) * 14;
      ctx.strokeStyle = 'rgba(46,125,74,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(kx, H);
      ctx.quadraticCurveTo(kx + sway, 600, kx + sway * 1.7, 512 + (i % 3) * 26); ctx.stroke();
      ctx.fillStyle = 'rgba(87,199,133,0.8)';
      ctx.beginPath(); ctx.ellipse(kx + sway * 1.7, 508 + (i % 3) * 26, 9, 15, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#4a5a63';
    for (const [rx, ry, rw] of [[520, 486, 92], [1010, 502, 120], [760, 466, 64]]) {
      ctx.beginPath(); ctx.ellipse(rx, ry, rw / 2, 20, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#67787f'; ctx.beginPath(); ctx.ellipse(rx - 8, ry - 9, rw / 3.4, 11, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a5a63';
    }
  }
  if (g.spot === 2) drawBuoy(ctx, g, time);
  if (g.spot === 0) {
    ctx.fillStyle = 'rgba(20,70,80,0.55)';
    for (let i = 0; i < 7; i++) {
      const fx = 500 + ((i * 149 + time * (14 + i * 3)) % 660);
      drawFishShape(ctx, fx, 560 + (i % 3) * 46, 30, SPECIES[i % 3], time + i, 0.5);
    }
  }
}

function drawBuoy(ctx, g, time) {
  const x = 1052, y = 492 + Math.sin(time * 1.6) * 6, tilt = Math.sin(time * 1.6) * 0.09;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = '#c94f42';
  ctx.beginPath(); ctx.moveTo(-42, 26); ctx.lineTo(42, 26); ctx.lineTo(26, -8); ctx.lineTo(-26, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead2'; ctx.fillRect(-42, 8, 84, 9);
  ctx.strokeStyle = '#5d3a2a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-24, -8); ctx.lineTo(0, -62); ctx.lineTo(24, -8); ctx.stroke();
  // The tide bell: it swings, and rings the hours in the world logic.
  const swing = Math.sin(time * 2.3) * 0.22;
  ctx.save(); ctx.translate(0, -58); ctx.rotate(swing);
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.moveTo(-15, 26); ctx.quadraticCurveTo(-16, 2, -7, -8);
  ctx.lineTo(7, -8); ctx.quadraticCurveTo(16, 2, 15, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98f1e'; ctx.fillRect(-17, 24, 34, 6);
  ctx.beginPath(); ctx.arc(0, 36, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, -70, 7, 0, Math.PI * 2);
  ctx.fillStyle = g.clock > 18.5 ? '#ffd76a' : '#e8e2cc'; ctx.fill();
  ctx.restore();
}

// One fish, drawn from its species colours and shape, tail beating.
export function drawFishShape(ctx, x, y, size, sp, time, alpha = 1, angle = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.globalAlpha = alpha;
  const beat = Math.sin(time * 9) * size * 0.16;
  const deep = sp.shape === 'deep' ? 0.62 : sp.shape === 'eel' ? 0.2 : sp.shape === 'horse' ? 0.5 : 0.4;
  const len = sp.shape === 'eel' ? size * 2.3 : size * 1.7;
  // Tail.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.78, -size * deep + beat, -len * 0.86, -size * deep * 1.25 + beat);
  ctx.quadraticCurveTo(-len * 0.66, beat * 0.5, -len * 0.86, size * deep * 1.25 + beat);
  ctx.quadraticCurveTo(-len * 0.78, size * deep + beat, -len * 0.42, 0);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -size * deep, 0, size * deep);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.62, sp.body); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.1, -size * deep * 1.35, -len * 0.45, -size * deep * 0.4);
  ctx.quadraticCurveTo(-len * 0.52, 0, -len * 0.45, size * deep * 0.4);
  ctx.quadraticCurveTo(len * 0.1, size * deep * 1.35, len * 0.52, 0);
  ctx.fill();
  // Dorsal fin, side fin, gill, eye.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -size * deep * 1.18);
  ctx.quadraticCurveTo(len * 0.16, -size * deep * 1.95, len * 0.34, -size * deep * 0.95);
  ctx.quadraticCurveTo(len * 0.12, -size * deep * 1.05, -len * 0.05, -size * deep * 1.18);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.08, size * deep * 0.42, size * 0.3, size * 0.15, 0.7 + Math.sin(time * 9) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,32,48,0.4)'; ctx.lineWidth = Math.max(1.4, size * 0.045);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, size * deep * 0.78, -1.1, 1.1); ctx.stroke();
  if (sp.shape === 'pike') {
    ctx.fillStyle = sp.body;
    ctx.beginPath(); ctx.moveTo(len * 0.44, -size * 0.1); ctx.lineTo(len * 0.86, size * 0.04); ctx.lineTo(len * 0.44, size * 0.16); ctx.closePath(); ctx.fill();
  }
  if (sp.id === 'lanternfish') {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(len * (0.32 - i * 0.17), size * deep * 0.55, size * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd76a'; ctx.fill();
    }
    ctx.strokeStyle = sp.fin; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(len * 0.4, -size * deep); ctx.quadraticCurveTo(len * 0.62, -size * 0.95, len * 0.78, -size * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(len * 0.8, -size * 0.68, size * 0.13, 0, Math.PI * 2); ctx.fillStyle = '#ffd76a'; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(len * 0.38, -size * deep * 0.32, Math.max(2, size * 0.1), 0, Math.PI * 2);
  ctx.fillStyle = '#10222f'; ctx.fill();
  ctx.beginPath(); ctx.arc(len * 0.41, -size * deep * 0.4, Math.max(0.8, size * 0.04), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore();
}

function drawPier(ctx, g, time) {
  // Posts down into the water, planks, a crate, a lantern, the keeper.
  ctx.fillStyle = '#4c3626';
  for (const px of [36, 150, 264, 368]) ctx.fillRect(px, 500, 22, 220);
  ctx.fillStyle = '#6b4a30';
  ctx.fillRect(0, 478, 430, 26);
  ctx.fillStyle = '#7d5836';
  for (let i = 0; i < 9; i++) ctx.fillRect(i * 49 + 3, 480, 43, 9);
  ctx.strokeStyle = 'rgba(40,24,12,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 49, 478); ctx.lineTo(i * 49, 504); ctx.stroke(); }
  // Crate with the day's catch peeking out, bucket, coiled rope.
  ctx.fillStyle = '#8a6238'; rr(ctx, 52, 420, 86, 58, 5); ctx.fill();
  ctx.strokeStyle = '#5d4023'; ctx.lineWidth = 3;
  ctx.strokeRect(56, 424, 78, 50);
  ctx.beginPath(); ctx.moveTo(56, 449); ctx.lineTo(134, 449); ctx.stroke();
  if (g.caughtCount > 0) drawFishShape(ctx, 96, 420, 30, SPECIES[g.caughtCount % SPECIES.length], time, 1, -0.5);
  ctx.fillStyle = '#3f6d8a';
  ctx.beginPath(); ctx.moveTo(160, 438); ctx.lineTo(202, 438); ctx.lineTo(196, 478); ctx.lineTo(166, 478); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7ec8e3'; ctx.beginPath(); ctx.ellipse(181, 438, 21, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(392, 468 - i * 5, 24 - i * 4, 8, 0, 0, Math.PI * 2); ctx.stroke(); }
  // Lantern post: lit from dusk, and it is where the shop sign hangs.
  ctx.fillStyle = '#4c3626'; ctx.fillRect(238, 330, 10, 150);
  ctx.fillRect(238, 330, 46, 9);
  const lit = g.clock > 17.5 || g.clock < 7;
  if (lit) {
    const glow = ctx.createRadialGradient(282, 366, 4, 282, 366, 92);
    glow.addColorStop(0, 'rgba(255,205,110,0.8)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(186, 270, 192, 192);
  }
  ctx.fillStyle = '#2c3e4c'; rr(ctx, 266, 340, 32, 46, 6); ctx.fill();
  ctx.fillStyle = lit ? '#ffd76a' : '#b9c9c2'; rr(ctx, 271, 346, 22, 30, 4); ctx.fill();
  drawKeeper(ctx, g, time);
}

function rodTip(g, time) {
  const lean = g.phase === 'charge' ? -g.power * 46 : g.phase === 'fight' ? 26 + g.tension * 0.32 : 8;
  const bob = Math.sin(time * 1.8) * 3;
  return { x: 392 + lean, y: 268 + bob + (g.phase === 'fight' ? g.tension * 0.34 : 0) };
}

function drawKeeper(ctx, g, time) {
  const x = 318, feet = 478;
  const fightLean = g.phase === 'fight' ? -0.16 - g.tension * 0.0012 : g.phase === 'charge' ? -g.power * 0.22 : -0.04;
  ctx.save(); ctx.translate(x, feet); ctx.rotate(fightLean);
  // Legs in waders, boots.
  ctx.fillStyle = '#33566b';
  ctx.fillRect(-17, -74, 15, 66); ctx.fillRect(4, -74, 15, 66);
  ctx.fillStyle = '#22303a';
  rr(ctx, -21, -12, 24, 12, 4); ctx.fill(); rr(ctx, 2, -12, 24, 12, 4); ctx.fill();
  // Yellow oilskin coat.
  ctx.fillStyle = '#f2b33d';
  ctx.beginPath();
  ctx.moveTo(-24, -66); ctx.quadraticCurveTo(-28, -128, -14, -142);
  ctx.lineTo(16, -142); ctx.quadraticCurveTo(28, -126, 24, -66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d99426'; ctx.fillRect(-24, -84, 48, 9);
  ctx.fillStyle = '#fff6e3';
  for (const by of [-128, -112, -96]) { ctx.beginPath(); ctx.arc(2, by, 3, 0, Math.PI * 2); ctx.fill(); }
  // Head, sou'wester hat, scarf.
  ctx.beginPath(); ctx.arc(2, -158, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#f0bd93'; ctx.fill();
  ctx.fillStyle = '#e2574c'; rr(ctx, -12, -146, 30, 11, 5); ctx.fill();
  ctx.fillStyle = '#f2b33d';
  ctx.beginPath(); ctx.ellipse(2, -168, 30, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -168, 17, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -156, 2.6, 0, Math.PI * 2); ctx.fillStyle = '#22303a'; ctx.fill();
  ctx.strokeStyle = '#b96a4a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(11, -148, 5, 0.2, 1.5); ctx.stroke();
  // Arms to the rod handle.
  ctx.strokeStyle = '#e8a32e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -128); ctx.quadraticCurveTo(38, -116, 52, -98); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -118); ctx.quadraticCurveTo(30, -102, 44, -88); ctx.stroke();
  ctx.fillStyle = '#f0bd93';
  ctx.beginPath(); ctx.arc(53, -97, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(45, -87, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // The rod itself bends with charge and with tension.
  const tip = rodTip(g, time);
  const handX = x + 52, handY = feet - 98;
  ctx.strokeStyle = g.rod === 2 ? '#22303a' : g.rod === 1 ? '#7d4a26' : '#a87c46';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handX - 26, handY + 22);
  ctx.quadraticCurveTo((handX + tip.x) / 2 + 24, (handY + tip.y) / 2 - 34, tip.x, tip.y);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(handX + 4, handY + 12, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#8a97a5'; ctx.fill();
  ctx.beginPath(); ctx.arc(handX + 4, handY + 12, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#22303a'; ctx.fill();
}

function bobberPos(g, time) {
  if (!g.bobber) return null;
  const b = g.bobber;
  if (g.phase === 'cast') {
    const t = smooth(clamp(b.arc, 0, 1));
    return { x: lerp(400, b.tx, t), y: lerp(280, b.ty, t) - Math.sin(t * Math.PI) * 190 };
  }
  let y = b.ty + Math.sin(time * 2.6) * 3.4;
  if (g.nibbling > 0) y += Math.sin(g.nibbling * 26) * 5 + 4;
  if (g.phase === 'bite') y += 17;
  if (g.phase === 'fight') return { x: fishX(g), y: fishY(g) - 8 };
  return { x: b.tx, y };
}

function drawLineAndFish(ctx, g, time) {
  const tip = rodTip(g, time);
  if (g.phase === 'aim' || g.phase === 'charge') {
    // Bait dangles from the tip, swinging with the charge.
    const sway = Math.sin(time * 2.2) * (8 + g.power * 26);
    const bx = tip.x + sway, by = tip.y + 74 - g.power * 22;
    ctx.strokeStyle = 'rgba(255,246,227,0.85)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(tip.x + sway * 0.4, tip.y + 44, bx, by); ctx.stroke();
    drawBobber(ctx, bx, by - 16);
    ctx.fillStyle = g.bait === 2 ? '#b8f26a' : g.bait === 1 ? '#ff9db0' : '#d98a68';
    ctx.beginPath(); ctx.ellipse(bx, by + 4, 6, 10, 0.4, 0, Math.PI * 2); ctx.fill();
    if (g.phase === 'charge') {
      // Where this power will land: a ghost ring on the water.
      const depth = clamp(g.power * rodOf(g).cast, 0.02, 1);
      const lx = 430 + depth * 620, ly = 452 + depth * 120;
      ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.ellipse(lx, ly, 44, 13, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,215,106,0.4)';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo((bx + lx) / 2, Math.min(by, ly) - 170, lx, ly); ctx.stroke();
    }
    return;
  }
  const bp = bobberPos(g, time);
  if (!bp) return;
  // In a fight the line ends at the fish's mouth, leap and all.
  let endX = bp.x, endY = bp.y;
  if (g.phase === 'fight' && g.fish) {
    const leap = g.distance < 15 ? Math.abs(Math.sin(time * 5.2)) * 54 : Math.abs(Math.sin(time * 3.4)) * 14;
    endX = fishX(g) + 34; endY = fishY(g) - leap - 4;
  }
  const tensionColor = g.phase === 'fight'
    ? g.tension > 78 ? PALETTE.bad : g.tension > 52 ? PALETTE.warn : '#fff6e3'
    : 'rgba(255,246,227,0.9)';
  ctx.strokeStyle = tensionColor;
  ctx.lineWidth = g.phase === 'fight' ? 2.6 : 1.8;
  const sag = g.phase === 'fight' ? clamp(46 - g.tension * 0.55, -6, 46) : 34;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag, endX, endY);
  ctx.stroke();
  if (g.phase === 'wait' || g.phase === 'bite' || g.phase === 'cast') drawBobber(ctx, bp.x, bp.y);
  if (g.phase === 'bite') {
    shadowText(ctx, '!', bp.x, bp.y - 56, 54, PALETTE.gold);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(bp.x, bp.y + 8, 40 + Math.sin(time * 18) * 7, 12, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (g.phase === 'fight' && g.fish) {
    const fx = fishX(g), fy = fishY(g);
    const leap = g.distance < 15 ? Math.abs(Math.sin(time * 5.2)) * 54 : Math.abs(Math.sin(time * 3.4)) * 14;
    drawFishShape(ctx, fx, fy - leap, 44 + g.fish.weight * 3.4, g.fish.species, time, 1, -0.24 + Math.sin(time * 5) * 0.14);
    if (g.surge > 0) shadowText(ctx, 'IT SURGES — EASE OFF!', fx, fy - 96, 25, PALETTE.bad);
  }
}

function drawBobber(ctx, x, y) {
  ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, Math.PI * 2); ctx.fillStyle = '#ff5a5a'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.fillStyle = '#fff6e3'; ctx.fill();
  ctx.strokeStyle = 'rgba(10,32,48,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#22303a'; ctx.fillRect(x - 1.6, y - 19, 3.2, 10);
}

function drawHud(ctx, g, time) {
  // Top bar: day, clock with a sun-arc, coins, catch count, goal progress.
  panel(ctx, 18, 14, 1244, 62);
  text(ctx, `DAY ${g.day}`, 40, 45, 25, PALETTE.cream);
  text(ctx, `${clockLabel(g.clock)} · ${daypart(g.clock)}`, 158, 45, 23, PALETTE.paper);
  // Day progress: a sun sliding from 06:00 to 22:00.
  const ax = 452, aw = 268;
  const frac = clamp((g.clock - 6) / 16, 0, 1);
  rr(ctx, ax, 39, aw, 11, 6); ctx.fillStyle = 'rgba(255,246,227,0.2)'; ctx.fill();
  rr(ctx, ax, 39, aw * frac, 11, 6); ctx.fillStyle = PALETTE.gold; ctx.fill();
  ctx.beginPath(); ctx.arc(ax + aw * frac, 44, 10, 0, Math.PI * 2); ctx.fillStyle = '#ffd76a'; ctx.fill();
  text(ctx, '06:00', ax, 66, 13.5, 'rgba(255,246,227,0.7)');
  text(ctx, '22:00', ax + aw, 66, 13.5, 'rgba(255,246,227,0.7)', 'right');
  // Coins and catch.
  ctx.beginPath(); ctx.arc(812, 45, 13, 0, Math.PI * 2); ctx.fillStyle = PALETTE.gold; ctx.fill();
  text(ctx, 'c', 812, 46, 16, '#8a5c00', 'center', 900);
  text(ctx, `${g.coins}`, 834, 45, 26, PALETTE.gold);
  text(ctx, `🐟 × ${g.caughtCount}`, 950, 45, 24, PALETTE.paper);
  // Goal bar.
  text(ctx, `Day's worth ${g.earnedToday} / ${DAY_GOAL}c`, 1240, 30, 17, PALETTE.cream, 'right');
  rr(ctx, 1052, 46, 188, 13, 7); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  rr(ctx, 1052, 46, 188 * clamp(g.earnedToday / DAY_GOAL, 0, 1), 13, 7);
  ctx.fillStyle = g.earnedToday >= DAY_GOAL ? PALETTE.good : PALETTE.gold; ctx.fill();

  // Spot tabs + bait + gear, bottom-left above the pier.
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * 196, y = 648, active = i === g.spot;
    panel(ctx, x, y, 186, 56, active ? 'rgba(29,111,116,0.92)' : 'rgba(10,32,48,0.72)');
    text(ctx, `${spot.key}  ${['Pier Shallows', 'Kelp Rocks', 'Tide Bell Buoy'][i]}`, x + 14, y + 19, 16.5, active ? '#ffffff' : PALETTE.cream);
    text(ctx, i === 0 ? 'easy · shallow' : i === 1 ? 'kelp · mid-depth' : 'deep · big money', x + 14, y + 41, 14, 'rgba(255,246,227,0.75)', 'left', 600);
  });
  panel(ctx, 618, 648, 300, 56);
  text(ctx, `Q  Bait: ${baitOf(g).name}${baitOf(g).price ? ` · ${baitOf(g).price}c` : ' · free'}`, 634, 667, 17, PALETTE.cream);
  text(ctx, `${rodOf(g).name} · ${lineOf(g).name}`, 634, 689, 14.5, 'rgba(255,246,227,0.8)', 'left', 600);
  panel(ctx, 932, 648, 330, 56);
  text(ctx, 'B Shop & log   H Help   M Mute', 948, 667, 16.5, PALETTE.cream);
  text(ctx, 'Hold SPACE / mouse: cast & reel', 948, 689, 14.5, 'rgba(255,246,227,0.8)', 'left', 600);

  if (g.messageT > 0 && g.message) {
    ctx.font = `700 21px ${FONT}`;
    const w = Math.min(1060, ctx.measureText(g.message).width + 52);
    panel(ctx, (W - w) / 2, 92, w, 44, 'rgba(10,32,48,0.78)');
    text(ctx, g.message, W / 2, 115, 21, PALETTE.paper, 'center');
  }
  if (g.combo > 1) shadowText(ctx, `PERFECT-HOOK COMBO ×${g.combo} (+${g.combo * 10}% value)`, W / 2, 156, 23, PALETTE.gold);
}

function drawPowerMeter(ctx, g) {
  if (g.phase !== 'charge' && g.phase !== 'aim') return;
  const x = 1188, y = 150, h = 420;
  panel(ctx, x - 14, y - 42, 76, h + 92);
  text(ctx, 'CAST', x + 24, y - 20, 17, PALETTE.cream, 'center', 900);
  // Depth zones on the meter mirror the water bands for this rod.
  const zones = [[0, 0.3, '#57c785', 'SHALLOW'], [0.3, 0.62, '#f2c94c', 'MID'], [0.62, 1, '#ff7a59', 'DEEP']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color; ctx.globalAlpha = 0.55;
    ctx.fillRect(x, y + h - b * h / Math.max(0.01, rodOf(g).cast) > y ? y + h - Math.min(1, b / rodOf(g).cast) * h : y, 48, Math.min(1, b / rodOf(g).cast) * h - Math.min(1, a / rodOf(g).cast) * h);
    ctx.globalAlpha = 1;
  }
  rr(ctx, x, y, 48, h, 9); ctx.strokeStyle = 'rgba(255,246,227,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  if (g.phase === 'charge') {
    const fh = g.power * h;
    const grad = ctx.createLinearGradient(0, y + h, 0, y);
    grad.addColorStop(0, '#57c785'); grad.addColorStop(0.55, '#f2c94c'); grad.addColorStop(1, '#ff5a5a');
    ctx.fillStyle = grad;
    rr(ctx, x + 4, y + h - fh, 40, fh, 7); ctx.fill();
    const depth = clamp(g.power * rodOf(g).cast, 0, 1);
    text(ctx, depth < 0.3 ? 'SHALLOWS' : depth < 0.62 ? 'MID-WATER' : 'DEEP', x + 24, y + h + 26, 16, PALETTE.gold, 'center', 900);
  } else {
    text(ctx, 'hold to', x + 24, y + h + 18, 14.5, 'rgba(255,246,227,0.8)', 'center', 600);
    text(ctx, 'charge', x + 24, y + h + 38, 14.5, 'rgba(255,246,227,0.8)', 'center', 600);
  }
}

function drawFightHud(ctx, g, time) {
  if (g.phase !== 'fight') return;
  const x = 330, y = 588, w = 620;
  panel(ctx, x - 18, y - 52, w + 36, 108);
  text(ctx, g.reeling ? 'REELING…' : 'HOLD to reel — release to ease the line', x, y - 28, 19, PALETTE.cream);
  text(ctx, `${g.distance.toFixed(0)} m to the pier`, x + w, y - 28, 19, PALETTE.paper, 'right');
  // Tension bar with the danger zone marked.
  rr(ctx, x, y - 8, w, 26, 13); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.55, '#f2c94c'); grad.addColorStop(0.8, '#ff7a59'); grad.addColorStop(1, '#ff5a5a');
  ctx.save(); rr(ctx, x, y - 8, w, 26, 13); ctx.clip();
  ctx.fillStyle = grad; ctx.fillRect(x, y - 8, w * clamp(g.tension / 100, 0, 1), 26);
  ctx.restore();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x + w * 0.82, y - 14); ctx.lineTo(x + w * 0.82, y + 24); ctx.stroke();
  text(ctx, 'SNAP', x + w * 0.91, y + 5, 15, '#ffffff', 'center', 900);
  text(ctx, `LINE TENSION ${Math.round(g.tension)}%`, x + 12, y + 5, 16, '#10222f', 'left', 900);
  // Fish stamina.
  text(ctx, 'Fish stamina', x, y + 42, 15, 'rgba(255,246,227,0.85)');
  rr(ctx, x + 118, y + 34, 300, 14, 7); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  rr(ctx, x + 118, y + 34, 300 * g.stamina, 14, 7); ctx.fillStyle = '#7ec8e3'; ctx.fill();
  text(ctx, g.surge > 0 ? '⚠ SURGING' : 'calm… reel now', x + w, y + 42, 16, g.surge > 0 ? PALETTE.bad : PALETTE.good, 'right', 900);
}

function drawCaughtCard(ctx, g, time) {
  if (g.phase !== 'caught' || !g.lastCatch) return;
  const c = g.lastCatch;
  const pop = smooth(clamp(g.phaseT / 0.45, 0, 1));
  const w = 560, h = 330, x = (W - w) / 2, y = 168 + (1 - pop) * 60;
  ctx.save(); ctx.globalAlpha = pop;
  panel(ctx, x, y, w, h, 'rgba(255,246,227,0.97)');
  ctx.strokeStyle = c.rare ? PALETTE.gold : '#c9b48a'; ctx.lineWidth = c.rare ? 5 : 2.5;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, c.rare ? '★ RARE CATCH! ★' : 'CAUGHT!', W / 2, y + 40, 30, c.rare ? '#b97e10' : PALETTE.teal, 'center', 900);
  // Water splash behind the fish portrait.
  ctx.fillStyle = 'rgba(62,167,160,0.25)';
  ctx.beginPath(); ctx.ellipse(W / 2, y + 150, 210, 62, 0, 0, Math.PI * 2); ctx.fill();
  drawFishShape(ctx, W / 2, y + 148, 88, c.species, time, 1, Math.sin(time * 3) * 0.08);
  text(ctx, c.name, W / 2, y + 226, 34, PALETTE.ink, 'center', 900);
  text(ctx, `${c.weight.toFixed(1)} kg · ${c.spot} · ${c.time}`, W / 2, y + 258, 20, '#4c6070', 'center', 600);
  text(ctx, `Sold for ${c.value} coins${c.combo > 1 ? ` (combo ×${c.combo})` : ''} · catch #${g.caughtCount}`, W / 2, y + 290, 20, '#8a5c00', 'center', 800);
  ctx.restore();
  shadowText(ctx, 'SPACE / click to cast again · B for shop & log', W / 2, y + h + 36, 21, PALETTE.paper);
}

function drawShop(ctx, g, time) {
  if (g.phase !== 'shop') return;
  ctx.fillStyle = 'rgba(6,20,34,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 120, 104, 1040, 520, 'rgba(12,38,56,0.96)');
  text(ctx, '⚓  THE TIDE BELL SHOP & CATCH LOG', W / 2, 142, 30, PALETTE.cream, 'center', 900);
  text(ctx, `Coins: ${g.coins}   ·   Day's worth so far: ${g.earnedToday}c of ${DAY_GOAL}c   ·   Species found: ${g.speciesSeen.size}/${SPECIES.length}`, W / 2, 178, 19, PALETTE.paper, 'center', 600);
  // Gear columns.
  const col = (x, title, table, owned, keyHint, stat) => {
    text(ctx, title, x, 224, 21, PALETTE.gold, 'left', 900);
    table.forEach((item, i) => {
      const yy = 258 + i * 74;
      const state = i < owned ? 'owned' : i === owned ? 'EQUIPPED' : i === owned + 1 ? `${item.price}c — press ${keyHint}` : `${item.price}c`;
      panel(ctx, x, yy, 300, 64, i === owned ? 'rgba(29,111,116,0.9)' : 'rgba(255,255,255,0.07)');
      text(ctx, item.name, x + 16, yy + 21, 17.5, PALETTE.paper);
      text(ctx, stat(item), x + 16, yy + 45, 15, 'rgba(255,246,227,0.75)', 'left', 600);
      text(ctx, state, x + 284, yy + 45, 14, i === owned + 1 ? PALETTE.gold : 'rgba(255,246,227,0.7)', 'right', 800);
    });
  };
  col(156, 'RODS', RODS, g.rod, 'R', (r) => `reach ${Math.round(r.cast * 100)}% · reel ×${r.reel}`);
  col(486, 'LINES', LINES, g.line, 'L', (l) => `strength ×${l.strength}`);
  // Bait column.
  text(ctx, 'BAIT', 816, 224, 21, PALETTE.gold, 'left', 900);
  BAITS.forEach((bait, i) => {
    const yy = 258 + i * 74;
    panel(ctx, 816, yy, 300, 64, i === g.bait ? 'rgba(29,111,116,0.9)' : 'rgba(255,255,255,0.07)');
    text(ctx, bait.name, 832, yy + 21, 19, PALETTE.paper);
    text(ctx, bait.blurb, 832, yy + 45, 13.5, 'rgba(255,246,227,0.75)', 'left', 600);
    text(ctx, i === g.bait ? 'IN USE' : bait.price ? `${bait.price}c/cast` : 'free', 1100, yy + 21, 15.5, PALETTE.gold, 'right', 800);
  });
  // Log strip along the bottom of the panel.
  text(ctx, "TODAY'S LOG", 156, 496, 19, PALETTE.gold, 'left', 900);
  if (!g.log.length) text(ctx, 'Nothing yet — the first cast is waiting.', 156, 528, 17, 'rgba(255,246,227,0.75)');
  g.log.slice(0, 4).forEach((entry, i) => {
    const x = 156 + i * 248;
    panel(ctx, x, 514, 236, 62, entry.rare ? 'rgba(242,201,76,0.22)' : 'rgba(255,255,255,0.07)');
    text(ctx, `${entry.rare ? '★ ' : ''}${entry.name}`, x + 14, 534, 16.5, PALETTE.paper);
    text(ctx, `${entry.weight.toFixed(1)} kg · ${entry.value}c · ${entry.time}`, x + 14, 558, 14.5, 'rgba(255,246,227,0.8)', 'left', 600);
  });
  text(ctx, 'R buy rod · L buy line · Q switch bait · B / Esc back to the pier', W / 2, 604, 18, PALETTE.cream, 'center', 700);
}

function drawHelp(ctx, g) {
  if (g.phase !== 'help') return;
  ctx.fillStyle = 'rgba(6,20,34,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 250, 92, 780, 536, 'rgba(12,38,56,0.97)');
  text(ctx, '🎣  HOW TO FISH TIDEBELL PIER', W / 2, 138, 30, PALETTE.cream, 'center', 900);
  const lines = [
    ['CAST', 'Hold SPACE / mouse to charge, release to throw.'],
    ['', 'Power chooses the depth band: shallows, mid-water, deep.'],
    ['WAIT', 'Nibbles make the bobber twitch — ignore them.'],
    ['', 'When it DIVES with a splash, strike at once (SPACE / click).'],
    ['FIGHT', 'Hold to reel: the fish comes closer, tension climbs.'],
    ['', 'Release to ease off, above all when it SURGES.'],
    ['', 'Tension at 100% snaps the line; total slack shakes the hook.'],
    ['READ', 'Spots (1/2/3), depth and the hour decide what bites.'],
    ['', 'Dawn pike, noon seahorses, dusk lanternfish, night eels…'],
    ['EARN', `Make the day worth ${DAY_GOAL}c before the 22:00 bell.`],
    ['', 'B opens the shop & log. Better gear reaches deeper fish.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 190 + i * 36;
    if (head) text(ctx, head, 316, y, 19, PALETTE.gold, 'left', 900);
    text(ctx, body, 420, y, 19, PALETTE.paper, 'left', 600);
  });
  text(ctx, 'H / Esc to return', W / 2, 596, 18, PALETTE.cream, 'center', 700);
}

function drawDayEnd(ctx, g, time) {
  if (g.phase !== 'dayend') return;
  ctx.fillStyle = 'rgba(8,18,36,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 110, 680, 500, 'rgba(255,246,227,0.97)');
  text(ctx, '🔔  THE BELL RINGS THE DAY SHUT', W / 2, 162, 29, PALETTE.ink, 'center', 900);
  const won = g.dayWorth >= DAY_GOAL;
  text(ctx, won ? `A day worth ${g.dayWorth} coins — the pier approves!` : `The day was worth ${g.dayWorth} of ${DAY_GOAL} coins.`, W / 2, 208, 23, won ? '#2e7d4f' : '#8a5c00', 'center', 800);
  const rows = [
    ['Fish caught', `${g.caughtCount}`],
    ['Best catch', g.bestCatch ? `${g.bestCatch.name} · ${g.bestCatch.value}c` : '—'],
    ['Perfect hooks', `${g.stats.perfects}`],
    ['Lines snapped / fish lost', `${g.stats.snapped} / ${g.stats.escaped}`],
    ['Species in your logbook', `${g.speciesSeen.size} of ${SPECIES.length}`],
    ['Coins in pocket', `${g.coins}c`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 262 + i * 42;
    text(ctx, k, 400, y, 20, '#4c6070', 'left', 600);
    text(ctx, v, 880, y, 20, PALETTE.ink, 'right', 800);
  });
  if (g.bestCatch) {
    const sp = SPECIES.find((s) => s.name === g.bestCatch.name) || SPECIES[0];
    drawFishShape(ctx, W / 2, 540, 52, sp, time);
  }
  shadowText(ctx, 'SPACE / click for the next day — gear and coins carry over', W / 2, 648, 21, PALETTE.paper);
}

export function draw(ctx, g, time) {
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake * 14, (Math.random() - 0.5) * g.shake * 10);
  drawSky(ctx, g, time);
  drawWater(ctx, g, time);
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawPier(ctx, g, time);
  drawLineAndFish(ctx, g, time);
  for (const p of g.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHud(ctx, g, time);
  drawPowerMeter(ctx, g);
  drawFightHud(ctx, g, time);
  drawCaughtCard(ctx, g, time);
  drawShop(ctx, g, time);
  drawHelp(ctx, g);
  drawDayEnd(ctx, g, time);
  for (const f of g.floaters) {
    ctx.globalAlpha = 1 - f.t / f.life;
    shadowText(ctx, f.text, f.x, f.y, f.size, f.color);
    ctx.globalAlpha = 1;
  }
  if (g.paused) {
    ctx.fillStyle = 'rgba(6,20,34,0.5)'; ctx.fillRect(0, 0, W, H);
    shadowText(ctx, 'PAUSED — P to resume', W / 2, H / 2, 40, PALETTE.paper);
  }
}
