// The thief's six gadgets. The signature one is first: detach your own
// shadow and let it walk — every guard who sees it stares at the shadow
// instead of you. That is the whole game in one sentence.

import { TILE } from './config.js';
import { toTile, tileCenter, cellAt } from './ai.js';

export function deployShadow(run) {
  if (run.shadow.active || run.shadowCd > 0) return false;
  const p = run.player;
  run.shadow = {
    active: true,
    x: p.x + Math.cos(p.angle) * 30, y: p.y + Math.sin(p.angle) * 30,
    angle: p.angle, t: run.upgrades.has('twin') ? 11 : 7,
    walkDist: run.upgrades.has('twin') ? TILE * 7 : TILE * 4, walked: 0,
  };
  return true;
}

export function recallShadow(run) {
  if (!run.shadow.active) return;
  run.shadow.active = false;
  run.shadowCd = 2.5;
}

export function updateShadow(run, dt, events) {
  run.shadowCd = Math.max(0, run.shadowCd - dt);
  const s = run.shadow;
  if (!s.active) return;
  s.t -= dt;
  if (s.walked < s.walkDist) {
    const step = 95 * dt;
    const nx = s.x + Math.cos(s.angle) * step, ny = s.y + Math.sin(s.angle) * step;
    const { tx, ty } = toTile(nx, ny);
    if (cellAt(run, tx, ty) !== '#') { s.x = nx; s.y = ny; s.walked += step; }
    else s.walked = s.walkDist; // shadow stops at the wall and waits, staring
  }
  if (s.t <= 0) { recallShadow(run); events.push({ type: 'shadowFaded' }); }
}

export function throwCoin(run, mx, my) {
  if (run.coinCd > 0) return false;
  const p = run.player;
  const d = Math.hypot(mx - p.x, my - p.y), max = TILE * 6;
  const t = d > max ? max / d : 1;
  const x = p.x + (mx - p.x) * t, y = p.y + (my - p.y) * t;
  run.coins.push({ x, y, t: 0.45, fromX: p.x, fromY: p.y });
  run.coinCd = 1.2;
  return true;
}

export function updateCoins(run, dt, events) {
  run.coinCd = Math.max(0, run.coinCd - dt);
  for (const c of run.coins) {
    c.t -= dt;
    if (c.t <= 0 && !c.landed) {
      c.landed = true; c.ring = 0.9;
      events.push({ type: 'coinLanded', x: c.x, y: c.y });
      for (const g of run.guards) {
        if (g.kind === 'camera' || g.state === 'chase') continue;
        if (Math.hypot(g.x - c.x, g.y - c.y) < TILE * 6.5) {
          g.state = 'investigate'; g.tx = c.x; g.ty = c.y; g.lookT = 2.4;
        }
      }
    }
    if (c.ring) c.ring -= dt;
  }
  run.coins = run.coins.filter(c => !c.landed || c.ring > 0);
}

export function dropSmoke(run) {
  if (run.smokeLeft <= 0) return false;
  run.smokeLeft--;
  run.smoke.push({ x: run.player.x, y: run.player.y, r: TILE * 1.9, t: 6 });
  for (const g of run.guards) if (g.state !== 'chase') g.meter *= 0.4;
  return true;
}

export function updateSmoke(run, dt) {
  for (const s of run.smoke) s.t -= dt;
  run.smoke = run.smoke.filter(s => s.t > 0);
}

// E near a lit lantern snuffs it; E on the prize steals it; E at the
// exit gate (prize in hand) escapes. Returns what happened.
export function interact(run) {
  const p = run.player;
  const near = (tx, ty, r) => {
    const c = tileCenter(tx, ty);
    return Math.hypot(p.x - c.x, p.y - c.y) < r;
  };
  if (!run.prizeTaken && near(run.prizeTile[0], run.prizeTile[1], TILE * 1.1)) {
    run.prizeTaken = true;
    return 'prize';
  }
  if (run.prizeTaken && near(run.exitTile[0], run.exitTile[1], TILE * 1.15)) return 'escape';
  for (const key of [...run.lampsLit]) {
    const [tx, ty] = key.split(',').map(Number);
    if (near(tx, ty, TILE * 1.2)) { run.lampsLit.delete(key); run.doused++; return 'douse'; }
  }
  return null;
}
