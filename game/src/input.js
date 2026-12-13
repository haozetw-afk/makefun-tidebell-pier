// Keyboard and mouse (touch rides along as mouse): one button does the
// fishing — hold to charge, release to cast, tap to strike, hold to reel.

import { H, W } from './config.js';
import { buyGear, chooseSpot, cycleBait, nextDay, releaseCast, startCharge, strike } from './world.js';
import { isMuted, setMuted, sfx } from './audio.js';

export function attachInput(canvas, g, statusEl) {
  const press = () => {
    if (g.paused) return;
    switch (g.phase) {
      case 'aim': startCharge(g); break;
      case 'wait': case 'bite': strike(g); break;
      case 'fight': g.reeling = true; break;
      case 'caught': g.phase = 'aim'; g.phaseT = 0; sfx.ui(); break;
      case 'dayend': nextDay(g); break;
      default: break;
    }
    announce();
  };
  const release = () => {
    if (g.phase === 'charge') releaseCast(g);
    g.reeling = false;
    announce();
  };
  const announce = () => { if (statusEl) statusEl.textContent = g.message || ''; };

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    g.mouse.down = true;
    // Spot tabs along the bottom are clickable.
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * W;
    const y = (e.clientY - rect.top) / rect.height * H;
    if (y > 648 && x < 606 && (g.phase === 'aim' || g.phase === 'shop')) {
      chooseSpot(g, Math.min(2, Math.floor((x - 18) / 196)));
      announce();
      return;
    }
    press();
  });
  canvas.addEventListener('pointerup', () => { g.mouse.down = false; release(); });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    g.mouse.x = (e.clientX - rect.left) / rect.width * W;
    g.mouse.y = (e.clientY - rect.top) / rect.height * H;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { e.preventDefault(); press(); return; }
    if (k === '1' || k === '2' || k === '3') { chooseSpot(g, Number(k) - 1); announce(); return; }
    if (k === 'q') { if (g.phase === 'aim' || g.phase === 'shop') cycleBait(g); announce(); return; }
    if (k === 'b') {
      if (g.phase === 'aim' || g.phase === 'caught') { g.phase = 'shop'; sfx.ui(); }
      else if (g.phase === 'shop') { g.phase = 'aim'; sfx.ui(); }
      announce(); return;
    }
    if (k === 'r' && g.phase === 'shop') { buyGear(g, 'rod'); announce(); return; }
    if (k === 'l' && g.phase === 'shop') { buyGear(g, 'line'); announce(); return; }
    if (k === 'h') {
      if (g.phase === 'help') g.phase = 'aim';
      else if (g.phase === 'aim' || g.phase === 'shop') g.phase = 'help';
      sfx.ui(); return;
    }
    if (k === 'escape') {
      if (g.phase === 'shop' || g.phase === 'help') g.phase = 'aim';
      return;
    }
    if (k === 'm') { setMuted(!isMuted()); g.message = isMuted() ? 'Sound off.' : 'Sound on.'; g.messageT = 2; return; }
    if (k === 'p') { g.paused = !g.paused; return; }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') release();
  });
}
