// Every sound is synthesised with WebAudio — no audio files, no network.
// The harbour bell is the game's clock: it rings at noon, at dusk, and at close.

let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ac() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  castCharge: () => tone(220, 0.25, 'triangle', 0.05, 520),
  castThrow: () => { noise(0.35, 0.06, 1600); tone(700, 0.3, 'sine', 0.04, 300); },
  plip: () => { tone(520, 0.14, 'sine', 0.1, 180); noise(0.12, 0.05, 1100); },
  nibble: () => tone(880, 0.07, 'triangle', 0.06),
  bite: () => { tone(1180, 0.16, 'square', 0.07); tone(1180, 0.16, 'square', 0.07, null, 0.18); noise(0.25, 0.09, 800); },
  hook: () => { tone(340, 0.2, 'triangle', 0.12, 760); noise(0.3, 0.1, 700); },
  splash: () => noise(0.4, 0.11, 600),
  surge: () => { tone(150, 0.35, 'sawtooth', 0.05, 90); noise(0.35, 0.07, 500); },
  snap: () => { tone(1400, 0.1, 'square', 0.1, 200); noise(0.2, 0.12, 2400); },
  escape: () => tone(600, 0.4, 'sine', 0.09, 220),
  catchFish: (rare) => {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.09));
    if (rare) [1318, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.1, null, 0.4 + i * 0.14));
    noise(0.5, 0.08, 700);
  },
  coin: () => { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.08); },
  buy: () => { sfx.coin(); tone(784, 0.25, 'triangle', 0.09, null, 0.16); },
  denied: () => tone(196, 0.25, 'square', 0.07, 147),
  bell: (times = 1) => {
    for (let i = 0; i < times; i++) {
      tone(659, 1.6, 'sine', 0.14, null, i * 0.85);
      tone(988, 1.1, 'sine', 0.06, null, i * 0.85);
      tone(1318, 0.7, 'sine', 0.035, null, i * 0.85);
    }
  },
  ui: () => tone(740, 0.06, 'triangle', 0.05),
};
