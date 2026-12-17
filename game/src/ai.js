// Guard brains: patrol routes you can learn, vision cones with real
// line-of-sight, a detection meter that fills and drains (recover!),
// investigation of noises and of your shadow decoy, dogs that smell.

import { TILE, OX, OY, GUARD_KINDS } from './config.js';

export const tileCenter = (tx, ty) => ({ x: OX + (tx + 0.5) * TILE, y: OY + (ty + 0.5) * TILE });
export const toTile = (x, y) => ({ tx: Math.floor((x - OX) / TILE), ty: Math.floor((y - OY) / TILE) });

export function cellAt(run, tx, ty) {
  if (tx < 0 || ty < 0 || ty >= run.grid.length || tx >= run.grid[0].length) return '#';
  return run.grid[ty][tx];
}
export const isWall = (run, tx, ty) => cellAt(run, tx, ty) === '#';
export const isCrate = (run, tx, ty) => cellAt(run, tx, ty) === 'C';

// Sight line sampled every 8px: walls always block; crates block a
// crouching (sneaking) thief; smoke clouds block everyone.
export function losClear(run, x1, y1, x2, y2, targetSneaking) {
  const d = Math.hypot(x2 - x1, y2 - y1), steps = Math.max(1, Math.ceil(d / 8));
  for (let i = 1; i < steps; i++) {
    const t = i / steps, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    const { tx, ty } = toTile(x, y);
    if (isWall(run, tx, ty)) return false;
    if (targetSneaking && isCrate(run, tx, ty)) return false;
    for (const s of run.smoke) if (Math.hypot(x - s.x, y - s.y) < s.r) return false;
  }
  return true;
}

const angDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
export { angDiff };

export function canSee(run, guard, x, y, sneaking) {
  const spec = GUARD_KINDS[guard.kind];
  const d = Math.hypot(x - guard.x, y - guard.y);
  if (d > spec.cone * TILE) return 0;
  const ang = Math.atan2(y - guard.y, x - guard.x);
  if (Math.abs(angDiff(ang, guard.angle)) > spec.fov / 2 && d > TILE * 0.7) return 0;
  if (!losClear(run, guard.x, guard.y, x, y, sneaking)) return 0;
  return Math.max(0.15, 1 - d / (spec.cone * TILE)); // closer = seen faster
}

export function playerLit(run) {
  for (const key of run.lampsLit) {
    const [tx, ty] = key.split(',').map(Number);
    const c = tileCenter(tx, ty);
    if (Math.hypot(run.player.x - c.x, run.player.y - c.y) < TILE * 2.3) return true;
  }
  return false;
}
export function playerHidden(run) {
  const { tx, ty } = toTile(run.player.x, run.player.y);
  return cellAt(run, tx, ty) === 'B'; // inside a bush
}

function moveToward(run, g, x, y, speed, dt) {
  const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy);
  if (d < 4) return true;
  const want = Math.atan2(dy, dx);
  g.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, angDiff(want, g.angle)));
  const step = Math.min(d, speed * dt);
  const nx = g.x + Math.cos(want) * step, ny = g.y + Math.sin(want) * step;
  const { tx, ty } = toTile(nx, ny);
  if (!isWall(run, tx, ty) && !isCrate(run, tx, ty)) { g.x = nx; g.y = ny; }
  else { // slide along the obstacle instead of sticking
    const sx = toTile(nx, g.y), sy = toTile(g.x, ny);
    if (!isWall(run, sx.tx, sx.ty) && !isCrate(run, sx.tx, sx.ty)) g.x = nx;
    else if (!isWall(run, sy.tx, sy.ty) && !isCrate(run, sy.tx, sy.ty)) g.y = ny;
    else g.stuck = (g.stuck || 0) + dt;
  }
  g.walkPhase = (g.walkPhase || 0) + dt * speed * 0.09;
  return d < 10;
}

export function updateGuards(run, dt, events) {
  const p = run.player, lit = playerLit(run), hidden = playerHidden(run);
  let eye = 0;
  for (const g of run.guards) {
    const spec = GUARD_KINDS[g.kind];
    // --- what does this guard perceive? ---
    let seen = hidden && !p.moving ? 0 : canSee(run, g, p.x, p.y, p.sneaking);
    if (g.kind === 'dog') {
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      if (d < spec.smell * TILE && losClear(run, g.x, g.y, p.x, p.y, false)) seen = Math.max(seen, 0.55);
    }
    const decoySeen = run.shadow.active && g.kind !== 'camera'
      ? canSee(run, g, run.shadow.x, run.shadow.y, false) : 0;

    if (seen > 0) {
      let rate = spec.fill * seen * 0.85;
      if (lit) rate *= 1.9;                       // lantern light betrays you
      if (p.sneaking) rate *= 0.55;
      if (!lit && run.upgrades.has('cloak')) rate *= 0.6;
      if (hidden) rate *= 0.35;
      g.meter = Math.min(1, g.meter + rate * dt);
      g.lastSeen = { x: p.x, y: p.y };
      if (g.meter >= 1 && g.state !== 'chase') {
        g.state = 'chase'; run.alarms++; run.detections++;
        events.push({ type: 'alarm', guard: g });
      } else if (g.meter > 0.35 && g.state === 'patrol') {
        g.state = 'suspicious';
      }
    } else {
      g.meter = Math.max(0, g.meter - dt * (g.state === 'chase' ? 0.10 : 0.30));
      if (g.state === 'suspicious' && g.meter <= 0.05) g.state = 'patrol';
      if (g.state === 'chase' && g.meter <= 0.25) { g.state = 'search'; g.searchT = 3.5; }
    }
    eye = Math.max(eye, g.meter);

    // --- the shadow decoy steals their eyes ---
    if (decoySeen > 0 && g.state !== 'chase') {
      g.state = 'investigate';
      g.tx = run.shadow.x; g.ty = run.shadow.y; g.lookT = 2.2;
      g.meter = Math.max(0, g.meter - dt * 0.5);
    }

    // --- act ---
    if (g.kind === 'camera') {
      g.angle = g.baseAngle + Math.sin(run.time * 0.55 + g.phase) * 0.85;
    } else if (g.state === 'chase' && g.lastSeen) {
      moveToward(run, g, g.lastSeen.x, g.lastSeen.y, spec.speed * 1.85, dt);
      if (Math.hypot(p.x - g.x, p.y - g.y) < 27) events.push({ type: 'caught', guard: g });
    } else if (g.state === 'search' && g.lastSeen) {
      if (moveToward(run, g, g.lastSeen.x, g.lastSeen.y, spec.speed * 1.25, dt)) {
        g.angle += dt * 1.9; g.searchT -= dt;
        if (g.searchT <= 0) { g.state = 'patrol'; g.meter = 0; }
      }
    } else if (g.state === 'investigate') {
      const arrived = moveToward(run, g, g.tx, g.ty, spec.speed * 1.35, dt);
      if (arrived || Math.hypot(g.tx - g.x, g.ty - g.y) < TILE * 0.9) {
        g.angle += dt * 1.4; g.lookT -= dt;
        if (g.lookT <= 0) g.state = 'patrol';
      }
      if (run.shadow.active && Math.hypot(run.shadow.x - g.x, run.shadow.y - g.y) < 30) {
        events.push({ type: 'decoyDispelled', guard: g });
      }
    } else if (g.state === 'suspicious' && g.lastSeen) {
      const want = Math.atan2(g.lastSeen.y - g.y, g.lastSeen.x - g.x);
      g.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, angDiff(want, g.angle)));
    } else if (g.kind === 'sentry') {
      g.angle = g.baseAngle + Math.sin(run.time * 0.7 + g.phase) * 0.95;
    } else { // patrol ping-pong between waypoints, pause and look at each end
      if (g.wait > 0) { g.wait -= dt; g.angle += Math.sin(run.time * 1.6 + g.phase) * dt * 0.8; }
      else {
        const wp = tileCenter(g.route[g.wp][0], g.route[g.wp][1]);
        if (moveToward(run, g, wp.x, wp.y, spec.speed, dt) || (g.stuck || 0) > 1.2) {
          g.stuck = 0;
          g.wp += g.dir;
          if (g.wp >= g.route.length) { g.wp = g.route.length - 2; g.dir = -1; g.wait = 1.4; }
          if (g.wp < 0) { g.wp = 1; g.dir = 1; g.wait = 1.4; }
          if (g.route.length === 1) g.wp = 0;
        }
      }
    }
    // running footsteps are heard
    if (p.moving && !p.sneaking && g.kind !== 'camera') {
      const hearR = TILE * (run.upgrades.has('boots') ? 1.6 : 2.6);
      if (Math.hypot(p.x - g.x, p.y - g.y) < hearR && g.state === 'patrol') {
        g.state = 'investigate'; g.tx = p.x; g.ty = p.y; g.lookT = 1.6;
      }
    }
  }
  run.eye = eye;
  run.lit = lit; run.hidden = hidden;
}

export function makeGuards(mission) {
  return mission.guards.map((def, i) => {
    const c = tileCenter(def.route[0][0], def.route[0][1]);
    const next = def.route[1] ? tileCenter(def.route[1][0], def.route[1][1]) : c;
    return {
      kind: def.kind, route: def.route, x: c.x, y: c.y,
      angle: def.route[1] ? Math.atan2(next.y - c.y, next.x - c.x) : (def.face || 0),
      baseAngle: def.face || 0, wp: def.route[1] ? 1 : 0, dir: 1,
      state: 'patrol', meter: 0, wait: 0, phase: i * 1.37, walkPhase: i * 2.1,
      tx: c.x, ty: c.y, lookT: 0, searchT: 0, lastSeen: null, stuck: 0,
    };
  });
}
