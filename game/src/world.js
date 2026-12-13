// The day itself: state, casting, the bite, the fight, the shop and the log.
// Rendering reads this; input pokes it; nothing here touches the canvas.
//
// One cast is a small story in four beats:
//   aim    — hold to charge the cast, release to throw (power = depth band)
//   wait   — the bobber drifts; nibbles lie, the real bite dives
//   fight  — hold to reel (tension climbs), release to let it run (tension falls)
//   caught — weighed, priced, written in the log; the clock moves on

import { BAITS, DAY_END, DAY_GOAL, DAY_START, LINES, RODS, SPECIES, SPOTS } from './config.js';
import { clamp, makeRng } from './rng.js';
import { sfx } from './audio.js';

export function newDay(seed = 1, carry = null) {
  return {
    seed, rng: makeRng(seed * 7919 + 13),
    day: carry?.day ?? 1,
    clock: DAY_START, // fractional hour
    coins: carry?.coins ?? 60,
    spot: 0, bait: 0,
    rod: carry?.rod ?? 0, line: carry?.line ?? 0,
    phase: 'aim', // aim | charge | cast | wait | bite | fight | caught | shop | dayend | help
    phaseT: 0,
    power: 0, powerDir: 1,
    castDepth: 0, bobber: null, biteIn: 0, nibbleIn: 0, nibbling: 0, biteWindow: 0,
    fish: null, distance: 0, tension: 0, stamina: 1, surge: 0, surgeIn: 0, reeling: false,
    hookQuality: '', combo: 0,
    log: [], caughtCount: 0, earnedToday: 0, bestCatch: null,
    speciesSeen: new Set(carry?.speciesSeen ?? []),
    message: 'Hold SPACE or the mouse to charge your cast. Release to throw.',
    messageT: 6, bellRung: new Set(),
    particles: [], ripples: [], floaters: [],
    lastCatch: null, dayWorth: 0, paused: false, shake: 0,
    mouse: { x: 640, y: 300, down: false },
    stats: { casts: 0, bites: 0, snapped: 0, escaped: 0, perfects: 0 },
  };
}
export const spotOf = (g) => SPOTS[g.spot];
export const baitOf = (g) => BAITS[g.bait];
export const rodOf = (g) => RODS[g.rod];
export const lineOf = (g) => LINES[g.line];

export function clockLabel(clock) {
  const h = Math.floor(clock) % 24;
  const m = Math.floor((clock % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function daypart(clock) {
  if (clock < 9) return 'Morning';
  if (clock < 12) return 'Late morning';
  if (clock < 16) return 'Afternoon';
  if (clock < 19) return 'Golden hour';
  return 'Dusk';
}

function say(g, text, secs = 4) { g.message = text; g.messageT = secs; }

function advanceClock(g, hours) {
  const before = g.clock;
  g.clock += hours;
  for (const [hour, rings, note] of [[12, 1, 'The harbour bell rings noon.'], [19, 2, 'Dusk. The lanternfish wake in deep water…'], [22, 3, 'The bell rings the day shut.']]) {
    if (before < hour && g.clock >= hour && !g.bellRung.has(hour)) {
      g.bellRung.add(hour); sfx.bell(rings); say(g, note, 5);
    }
  }
  if (g.clock >= DAY_END && g.phase !== 'dayend') endDay(g);
}

function endDay(g) {
  g.phase = 'dayend'; g.phaseT = 0;
  g.dayWorth = g.earnedToday;
  sfx.bell(3);
}

// Which species could bite this cast? Spot, depth band and hour all filter,
// then rarity (bent by bait) rolls the dice. Returns null for empty water.
export function rollSpecies(g, depth) {
  const hour = g.clock;
  const pool = [];
  for (const sp of SPECIES) {
    if (sp.spot !== g.spot) continue;
    if (depth < sp.depth[0] - 0.06 || depth > sp.depth[1] + 0.06) continue;
    const [from, to] = sp.hours;
    const h = hour < from && to > 24 ? hour + 24 : hour;
    if (h < from || h > to) continue;
    const depthFit = depth >= sp.depth[0] && depth <= sp.depth[1] ? 1 : 0.35;
    const rareBoost = sp.rarity <= 3 ? baitOf(g).rare : 1;
    pool.push({ sp, w: sp.rarity * depthFit * rareBoost });
  }
  if (!pool.length) return null;
  let total = pool.reduce((s, p) => s + p.w, 0);
  let roll = g.rng.next() * total;
  for (const p of pool) { roll -= p.w; if (roll <= 0) return p.sp; }
  return pool[pool.length - 1].sp;
}

export function startCharge(g) {
  if (g.phase !== 'aim') return;
  const bait = baitOf(g);
  if (g.coins < bait.price) {
    say(g, `Not enough coins for ${bait.name} (${bait.price}c). Press Q for pier worms.`);
    sfx.denied(); return;
  }
  g.phase = 'charge'; g.phaseT = 0; g.power = 0; g.powerDir = 1;
  sfx.castCharge();
}

export function releaseCast(g) {
  if (g.phase !== 'charge') return;
  const bait = baitOf(g);
  g.coins -= bait.price;
  g.stats.casts++;
  g.castDepth = clamp(g.power * rodOf(g).cast, 0.02, 1);
  g.phase = 'cast'; g.phaseT = 0;
  g.bobber = { x: 330, y: 470, tx: 430 + g.castDepth * 620, ty: 452 + g.castDepth * 120, arc: 0 };
  sfx.castThrow();
  advanceClock(g, 0.12);
}

function landCast(g) {
  g.phase = 'wait'; g.phaseT = 0;
  const sp = rollSpecies(g, g.castDepth);
  g.pendingSpecies = sp;
  const speed = spotOf(g).biteSpeed * baitOf(g).bite;
  g.biteIn = sp ? g.rng.range(2.2, 6.5) / speed : g.rng.range(6, 9);
  g.nibbleIn = g.rng.range(0.8, 2.0);
  sfx.plip();
  ripple(g, g.bobber.tx, g.bobber.ty, 26);
  const depthWord = g.castDepth < 0.3 ? 'the shallows' : g.castDepth < 0.62 ? 'mid-water' : 'the deep';
  say(g, `Cast into ${depthWord} at ${spotOf(g).name}. Watch the bobber…`, 3.5);
}

export function strike(g) {
  if (g.phase === 'wait') {
    // Struck at a nibble (or at nothing): the water goes quiet.
    g.phase = 'aim'; g.phaseT = 0; g.bobber = null; g.combo = 0;
    say(g, g.nibbling > 0 ? 'That was only a nibble — wait for the bobber to dive!' : 'Nothing there. The splash scares the fish off.');
    sfx.splash(); advanceClock(g, 0.08);
    return;
  }
  if (g.phase !== 'bite') return;
  const frac = g.biteWindow / 0.85; // 1 = struck the instant it dived
  g.hookQuality = frac > 0.72 ? 'PERFECT HOOK!' : frac > 0.4 ? 'Good hook!' : 'Just hooked it!';
  if (frac > 0.72) { g.stats.perfects++; g.combo++; } else g.combo = 0;
  const sp = g.pendingSpecies;
  const weight = g.rng.range(sp.weight[0], sp.weight[1]) ** 1.12;
  g.fish = { species: sp, weight: Math.round(weight * 10) / 10 };
  g.distance = 17 + g.castDepth * 30; // metres of line to win back
  g.tension = 22; g.stamina = 1; g.slackT = 0;
  g.surge = 0; g.surgeIn = g.rng.range(1.6, 3.2);
  g.phase = 'fight'; g.phaseT = 0;
  g.stats.bites++;
  sfx.hook(); g.shake = 0.35;
  splash(g, g.bobber.tx, g.bobber.ty, 26);
  say(g, `${g.hookQuality} Something ${sp.fight > 1.4 ? 'heavy' : sp.fight > 0.8 ? 'strong' : 'lively'} is on the line!`, 3);
  advanceClock(g, 0.05);
}

function landFish(g) {
  const { species: sp, weight } = g.fish;
  const comboBonus = 1 + Math.min(g.combo, 5) * 0.1;
  const value = Math.max(2, Math.round(weight * sp.value * 0.52 * comboBonus));
  const entry = { name: sp.name, weight, value, time: clockLabel(g.clock), spot: spotOf(g).name, rare: sp.rarity <= 3 };
  g.log.unshift(entry);
  g.caughtCount++; g.earnedToday += value; g.coins += value;
  g.speciesSeen.add(sp.id);
  if (!g.bestCatch || value > g.bestCatch.value) g.bestCatch = entry;
  g.lastCatch = { ...entry, species: sp, combo: g.combo };
  g.phase = 'caught'; g.phaseT = 0; g.bobber = null;
  sfx.catchFish(entry.rare); sfx.coin();
  floater(g, 640, 300, `+${value} coins`, '#f2c94c', 34);
  advanceClock(g, 0.38);
}

function loseFish(g, why) {
  g.phase = 'aim'; g.phaseT = 0; g.bobber = null; g.combo = 0;
  if (why === 'snap') { g.stats.snapped++; sfx.snap(); say(g, 'SNAP! The line could not hold it. Ease off when it surges — or buy stronger line (B).', 5); }
  else { g.stats.escaped++; sfx.escape(); say(g, 'It shook the hook in the slack. Keep some tension on the line!', 5); }
  advanceClock(g, 0.25);
}

export function buyGear(g, kind) {
  const table = kind === 'rod' ? RODS : LINES;
  const owned = kind === 'rod' ? g.rod : g.line;
  const next = table[owned + 1];
  if (!next) { say(g, 'Already the finest gear on the pier.'); return; }
  if (g.coins < next.price) { say(g, `${next.name} costs ${next.price}c — you have ${g.coins}c.`); sfx.denied(); return; }
  g.coins -= next.price;
  if (kind === 'rod') g.rod++; else g.line++;
  sfx.buy();
  say(g, `Bought the ${next.name}!`, 3.5);
}

export function cycleBait(g) {
  g.bait = (g.bait + 1) % BAITS.length;
  sfx.ui();
  say(g, `Bait: ${baitOf(g).name}${baitOf(g).price ? ` (${baitOf(g).price}c a cast)` : ' (free)'}. ${baitOf(g).blurb}`, 4);
}

export function chooseSpot(g, i) {
  if (g.phase !== 'aim' && g.phase !== 'shop') return;
  if (i === g.spot) return;
  g.spot = i; g.phase = 'aim';
  sfx.ui(); advanceClock(g, 0.35);
  say(g, `${spotOf(g).name}. ${spotOf(g).blurb}`, 4.5);
}

export function ripple(g, x, y, r) { g.ripples.push({ x, y, r: 4, max: r, a: 0.7 }); }
export function splash(g, x, y, n) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: g.rng.range(-130, 130), vy: g.rng.range(-260, -60),
      life: g.rng.range(0.4, 0.9), t: 0, size: g.rng.range(2, 5),
    });
  }
}
export function floater(g, x, y, text, color, size = 24) {
  g.floaters.push({ x, y, text, color, size, t: 0, life: 1.6 });
}

export function update(g, dt) {
  if (g.paused) return;
  g.phaseT += dt;
  if (g.messageT > 0) g.messageT -= dt;
  g.shake = Math.max(0, g.shake - dt * 1.4);
  for (const p of g.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  g.particles = g.particles.filter((p) => p.t < p.life);
  for (const r of g.ripples) { r.r += 46 * dt; r.a = 0.7 * (1 - r.r / r.max); }
  g.ripples = g.ripples.filter((r) => r.r < r.max);
  for (const f of g.floaters) { f.t += dt; f.y -= 42 * dt; }
  g.floaters = g.floaters.filter((f) => f.t < f.life);

  switch (g.phase) {
    case 'charge': {
      g.power += g.powerDir * dt * 0.85;
      if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
      if (g.power <= 0 && g.powerDir < 0) { g.power = 0; g.powerDir = 1; }
      break;
    }
    case 'cast': {
      const t = clamp(g.phaseT / 0.75, 0, 1);
      g.bobber.arc = t;
      if (t >= 1) landCast(g);
      break;
    }
    case 'wait': {
      g.nibbling = Math.max(0, g.nibbling - dt);
      g.nibbleIn -= dt; g.biteIn -= dt;
      if (g.nibbleIn <= 0 && g.biteIn > 0.7) {
        g.nibbling = 0.45; g.nibbleIn = g.rng.range(1.2, 3.0);
        sfx.nibble(); ripple(g, g.bobber.tx, g.bobber.ty, 18);
      }
      if (g.rng.chance(dt * 0.7)) ripple(g, g.bobber.tx + g.rng.range(-70, 70), g.bobber.ty + g.rng.range(-8, 16), 22);
      if (g.biteIn <= 0) {
        if (g.pendingSpecies) {
          g.phase = 'bite'; g.phaseT = 0; g.biteWindow = 0.85; g.nibbling = 0;
          sfx.bite(); splash(g, g.bobber.tx, g.bobber.ty, 14);
          say(g, 'IT DIVES — STRIKE! (Space / click)', 1.2);
        } else {
          g.phase = 'aim'; g.bobber = null;
          say(g, 'Nothing bites here. Try another depth, spot, bait — or another hour.', 4.5);
          advanceClock(g, 0.45);
        }
      }
      break;
    }
    case 'bite': {
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) {
        g.phase = 'aim'; g.bobber = null; g.combo = 0;
        say(g, 'Too slow — it took the bait and left. Strike the moment it dives!');
        sfx.escape(); advanceClock(g, 0.12);
      }
      break;
    }
    case 'fight': {
      const sp = g.fish.species;
      const strength = lineOf(g).strength;
      // The fish surges in bursts; the splash and the line's colour warn you.
      g.surgeIn -= dt;
      if (g.surgeIn <= 0 && g.surge <= 0) {
        g.surge = g.rng.range(0.7, 1.5);
        g.surgeIn = g.rng.range(1.8, 3.6) / (0.6 + sp.fight * 0.4);
        sfx.surge(); splash(g, fishX(g), fishY(g), 18);
      }
      g.surge = Math.max(0, g.surge - dt);
      const surging = g.surge > 0;
      if (g.reeling) {
        const gain = (8 + sp.fight * 11 * (surging ? 2.0 : 1)) / strength;
        g.tension += gain * dt * 1.55;
        const pull = rodOf(g).reel * (surging ? 3.4 : 8.6) * (1.3 - g.stamina * 0.5);
        g.distance -= pull * dt;
        g.stamina = Math.max(0, g.stamina - dt * 0.09 * (g.tension > 55 ? 1.7 : 1));
      } else {
        g.tension -= 42 * dt;
        g.distance += (surging ? 5.0 : 1.1) * sp.fight * dt;
        g.stamina = Math.min(1, g.stamina + dt * 0.015);
      }
      g.tension = clamp(g.tension, 0, 130);
      // Slack only loses the fish if you leave the line dead for a while.
      g.slackT = g.tension < 4 && g.distance > 12 ? (g.slackT || 0) + dt : 0;
      if (g.tension >= 100) { loseFish(g, 'snap'); break; }
      if (g.slackT > 1.7) { loseFish(g, 'slack'); break; }
      g.distance = clamp(g.distance, 0, 90);
      if (g.rng.chance(dt * (surging ? 9 : 2.5))) splash(g, fishX(g), fishY(g), surging ? 8 : 3);
      if (g.distance <= 0.5) landFish(g);
      break;
    }
    case 'caught': break;
    default: break;
  }
}

// Where the fish is drawn: distance maps onto the water, it leaps when close.
export function fishX(g) {
  if (!g.bobber) return 900;
  const near = 430;
  return near + clamp(g.distance / 72, 0, 1) * (g.bobber.tx - near + 120);
}
export function fishY(g) {
  if (!g.bobber) return 520;
  return g.bobber.ty + 26 + clamp(g.distance / 72, 0, 1) * 40;
}

export function nextDay(g) {
  const fresh = newDay(g.seed + g.day * 101, {
    day: g.day + 1, coins: g.coins, rod: g.rod, line: g.line,
    speciesSeen: [...g.speciesSeen],
  });
  Object.assign(g, fresh);
  say(g, `Day ${g.day} on Tidebell Pier. Yesterday was worth ${fresh.dayWorth || 0} coins of catch.`, 5);
}

export { DAY_GOAL };
