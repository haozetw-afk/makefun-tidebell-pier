// Deterministic screenshot scenes (?shot=reel&seed=7): real game states,
// posed mid-story so the cover shows water, line, fish and the catch count.

import { SPECIES } from './config.js';

const byId = (id) => SPECIES.find((s) => s.id === id);

function seedLog(g) {
  g.log = [
    { name: 'Bell Cod', weight: 3.4, value: 231, time: '17:42', spot: 'The Tide Bell Buoy', rare: false },
    { name: 'Lanternfish', weight: 0.8, value: 120, time: '18:05', spot: 'The Tide Bell Buoy', rare: true },
    { name: 'Kelp Bream', weight: 1.6, value: 74, time: '15:20', spot: 'Kelp Rocks', rare: false },
    { name: 'Boardwalk Perch', weight: 1.2, value: 41, time: '09:10', spot: 'Pier Shallows', rare: false },
  ];
  g.caughtCount = 7;
  g.earnedToday = 512;
  g.coins = 486;
  g.speciesSeen = new Set(['sprat', 'perch', 'kelp-bream', 'bell-cod', 'lanternfish', 'rockling', 'mullet']);
  g.bestCatch = g.log[0];
}

export function applyShot(g, shot) {
  if (!shot) return false;
  seedLog(g);
  g.messageT = 0;
  if (shot === 'reel') {
    // Cover: dusk at the buoy, a tuna leaping on a singing line.
    g.spot = 2; g.clock = 18.6; g.rod = 1; g.line = 1; g.bait = 1; g.combo = 2;
    g.phase = 'fight'; g.phaseT = 2;
    g.castDepth = 0.88;
    g.bobber = { x: 330, y: 470, tx: 976, ty: 558, arc: 1 };
    g.fish = { species: byId('tuna'), weight: 9.6 };
    g.distance = 10; g.tension = 67; g.stamina = 0.42; g.surge = 0; g.reeling = true;
    g.message = 'PERFECT HOOK! Something heavy is on the line!';
    g.messageT = 99;
  } else if (shot === 'cast') {
    // Golden hour at the kelp rocks, cast charged into mid-water.
    g.spot = 1; g.clock = 16.4; g.rod = 1; g.bait = 1;
    g.phase = 'charge'; g.phaseT = 1; g.power = 0.68;
    g.message = 'Hold SPACE or the mouse to charge your cast. Release to throw.';
    g.messageT = 99;
  } else if (shot === 'catch') {
    // The catch card: a rare lanternfish at dusk.
    g.spot = 2; g.clock = 19.3; g.rod = 1; g.line = 1; g.bait = 2;
    g.phase = 'caught'; g.phaseT = 1;
    g.lastCatch = {
      name: 'Lanternfish', weight: 0.9, value: 148, time: '19:18',
      spot: 'The Tide Bell Buoy', rare: true, species: byId('lanternfish'), combo: 2,
    };
    g.caughtCount = 8; g.earnedToday = 660;
  } else if (shot === 'shop') {
    // Shop and log: what the day was worth, and what to buy next.
    g.spot = 0; g.clock = 17.8; g.rod = 1; g.line = 0; g.bait = 1;
    g.phase = 'shop'; g.phaseT = 1;
  } else {
    return false;
  }
  return true;
}
