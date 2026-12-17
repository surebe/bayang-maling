// All drawing: the moonlit level with raycast vision cones, the HUD
// (objective, eye meter, gadget bar), the 12-mission campaign map, and
// the ghost-rating results + upgrade shop.

import { W, H, TILE, COLS, ROWS, OX, OY, DISTRICTS, GADGETS, GUARD_KINDS, UPGRADES } from './config.js';
import { MISSIONS } from './levels.js';
import { toTile, isWall, isCrate, tileCenter } from './ai.js';
import {
  drawFloor, drawWall, drawCrate, drawBush, drawLamp, drawPrize, drawExit,
  drawGem, drawThief, drawGuard, drawDog, drawCameraUnit,
} from './sprites.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align;
  ctx.fillText(s, x, y);
}
function panel(ctx, x, y, w, h, fill = 'rgba(13,18,36,0.92)', stroke = '#3d4a78') {
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}

// Vision cone clipped by walls/crates: cast rays across the field of view.
function drawCone(ctx, run, g) {
  const spec = GUARD_KINDS[g.kind];
  const range = spec.cone * TILE;
  const alert = g.state === 'chase' ? 1 : g.meter;
  const base = g.kind === 'camera' ? '255,95,107' : alert > 0.6 ? '255,90,80' : alert > 0.15 ? '255,170,70' : '255,220,130';
  const rays = 26, pts = [];
  for (let i = 0; i <= rays; i++) {
    const a = g.angle - spec.fov / 2 + (spec.fov * i) / rays;
    let d = range;
    for (let s = 10; s < range; s += 9) {
      const x = g.x + Math.cos(a) * s, y = g.y + Math.sin(a) * s;
      const { tx, ty } = toTile(x, y);
      if (isWall(run, tx, ty) || isCrate(run, tx, ty)) { d = s; break; }
    }
    pts.push([g.x + Math.cos(a) * d, g.y + Math.sin(a) * d]);
  }
  const grad = ctx.createRadialGradient(g.x, g.y, 8, g.x, g.y, range);
  grad.addColorStop(0, `rgba(${base},${0.46 + alert * 0.22})`);
  grad.addColorStop(1, `rgba(${base},0.07)`);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(g.x, g.y);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(${base},0.5)`; ctx.lineWidth = 1.5; ctx.stroke();
}

function drawAlertIcon(ctx, g, time) {
  if (g.meter <= 0.04 && g.state !== 'investigate') return;
  const y = g.y - 34 + Math.sin(time * 5) * 1.5;
  const label = g.state === 'chase' ? '!' : g.state === 'investigate' ? '?' : g.meter > 0.35 ? '?' : '·';
  ctx.fillStyle = g.state === 'chase' ? '#ff5f6b' : '#ffb454';
  ctx.beginPath(); ctx.arc(g.x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#191423'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, g.x, y + 6, 16, '#191423', 'center');
  if (g.meter > 0.04 && g.state !== 'chase') { // detection filling up
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(g.x - 16, y + 14, 32, 5);
    ctx.fillStyle = g.meter > 0.6 ? '#ff5f6b' : '#ffb454';
    ctx.fillRect(g.x - 16, y + 14, 32 * g.meter, 5);
  }
}

export function drawScene(ctx, state, time) {
  const run = state.run, mission = MISSIONS[state.missionIdx];
  const district = DISTRICTS[mission.district];
  ctx.fillStyle = '#0a0e1a'; ctx.fillRect(0, 0, W, H);
  // moon + rooftops backdrop strip behind the HUD edge
  const moon = ctx.createRadialGradient(1180, 40, 4, 1180, 40, 90);
  moon.addColorStop(0, 'rgba(240,246,255,0.9)'); moon.addColorStop(0.25, 'rgba(200,220,255,0.25)');
  moon.addColorStop(1, 'rgba(200,220,255,0)');
  ctx.fillStyle = moon; ctx.fillRect(1060, 0, 220, 130);
  ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(1180, 40, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a0e1a'; ctx.beginPath(); ctx.arc(1189, 34, 14, 0, Math.PI * 2); ctx.fill();

  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) drawFloor(ctx, district, tx, ty);
  // patrol routes: learnable dotted paths
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (const g of run.guards) {
    if (g.route.length < 2 || g.kind === 'camera') continue;
    const a = tileCenter(g.route[0][0], g.route[0][1]);
    const b = tileCenter(g.route[g.route.length - 1][0], g.route[g.route.length - 1][1]);
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.floor(d / 22);
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const key of run.gemsLeft) {
    const [tx, ty] = key.split(',').map(Number); drawGem(ctx, tx, ty, time);
  }
  const prizeC = tileCenter(run.prizeTile[0], run.prizeTile[1]);
  drawPrize(ctx, prizeC.x, prizeC.y, time, run.prizeTaken);
  drawExit(ctx, run.exitTile[0], run.exitTile[1], run.prizeTaken, time);
  for (const g of run.guards) drawCone(ctx, run, g);
  // dog smell radius
  for (const g of run.guards) if (g.kind === 'dog') {
    ctx.strokeStyle = 'rgba(201,141,95,0.45)'; ctx.setLineDash([6, 7]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(g.x, g.y, GUARD_KINDS.dog.smell * TILE, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const c = run.grid[ty][tx];
    if (c === '#') drawWall(ctx, district, tx, ty, ty + 1 < ROWS && run.grid[ty + 1][tx] !== '#');
    else if (c === 'C') drawCrate(ctx, tx, ty);
    else if (c === 'B') drawBush(ctx, tx, ty, time);
  }
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    if (run.grid[ty][tx] === 'L') drawLamp(ctx, tx, ty, run.lampsLit.has(tx + ',' + ty), time);
  }
  // coins in flight / ringing
  for (const c of run.coins) {
    const t = c.landed ? 1 : 1 - c.t / 0.45;
    const x = c.fromX + (c.x - c.fromX) * t, y = c.fromY + (c.y - c.fromY) * t - Math.sin(t * Math.PI) * 26;
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    if (c.landed) {
      ctx.strokeStyle = `rgba(255,217,138,${Math.max(0, c.ring)})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, 12 + (0.9 - c.ring) * 46, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '♪ clink!', c.x, c.y - 26, 14, '#ffd98a', 'center');
    }
  }
  // the shadow decoy, labelled so its job reads at a glance
  if (run.shadow.active) {
    drawThief(ctx, run.shadow.x, run.shadow.y, run.shadow.angle, time * 9, false, true);
    panel(ctx, run.shadow.x - 62, run.shadow.y - 58, 124, 24, 'rgba(16,24,52,0.88)', '#7d9bff');
    text(ctx, '👁 SHADOW DECOY', run.shadow.x, run.shadow.y - 41, 13, '#a9c2ff', 'center');
    ctx.strokeStyle = 'rgba(125,155,255,0.6)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(run.player.x, run.player.y); ctx.lineTo(run.shadow.x, run.shadow.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const g of run.guards) {
    if (g.kind === 'dog') drawDog(ctx, g);
    else if (g.kind === 'camera') drawCameraUnit(ctx, g, time);
    else drawGuard(ctx, g, time);
    drawAlertIcon(ctx, g, time);
  }
  const p = run.player;
  if (run.hidden && !p.moving) ctx.globalAlpha = 0.55;
  drawThief(ctx, p.x, p.y, p.angle, p.walkPhase, p.sneaking);
  ctx.globalAlpha = 1;
  text(ctx, 'YOU', p.x, p.y - 30, 12, '#bcd2ff', 'center');
  if (run.prizeTaken) text(ctx, '💎', p.x + 16, p.y - 14, 16, '#fff', 'center');
  // smoke clouds over everything
  for (const s of run.smoke) {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + time * 0.4, d = s.r * 0.45;
      const g = ctx.createRadialGradient(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 4,
                                         s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, s.r * 0.62);
      g.addColorStop(0, 'rgba(205,215,235,0.5)'); g.addColorStop(1, 'rgba(205,215,235,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, s.r * 0.62, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'SMOKE — no line of sight', s.x, s.y - s.r - 8, 13, '#dbe6ff', 'center');
  }
  // darkness vignette: edges fall off, lantern pools stay bright
  const vg = ctx.createRadialGradient(W / 2, H / 2 + 40, 340, W / 2, H / 2 + 40, 860);
  vg.addColorStop(0, 'rgba(4,6,16,0)'); vg.addColorStop(1, 'rgba(4,6,16,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, OY - 8, W, H - OY + 8);
  drawHUD(ctx, state, time);
}

function drawHUD(ctx, state, time) {
  const run = state.run, mission = MISSIONS[state.missionIdx];
  const district = DISTRICTS[mission.district];
  ctx.fillStyle = 'rgba(10,14,28,0.96)'; ctx.fillRect(0, 0, W, 80);
  ctx.fillStyle = district.accent; ctx.fillRect(0, 80, W, 3);
  text(ctx, 'BAYANG MALING', 22, 34, 27, '#f4f7ff');
  text(ctx, "your shadow steals the guards' eyes", 23, 58, 15, '#93a5d8', 'left', 'normal');
  text(ctx, `MISSION ${state.missionIdx + 1}/12 · ${district.name}`, 330, 32, 17, district.accent);
  const objective = run.prizeTaken
    ? `💎 ${mission.prize} stolen — reach the EXIT unseen!`
    : `Steal the ${mission.prize} 💎, then reach EXIT`;
  text(ctx, objective, 330, 58, 17, '#e8eeff');
  // eye meter: how close to being caught
  const eyeX = 760;
  text(ctx, run.eye > 0.6 ? '👁 ALARM!' : run.eye > 0.15 ? '👁 SUSPICION' : '👁 UNSEEN', eyeX, 30, 16,
       run.eye > 0.6 ? '#ff5f6b' : run.eye > 0.15 ? '#ffb454' : '#7ddba3');
  ctx.fillStyle = '#232b47'; ctx.beginPath(); ctx.roundRect(eyeX, 40, 190, 14, 7); ctx.fill();
  ctx.fillStyle = run.eye > 0.6 ? '#ff5f6b' : run.eye > 0.15 ? '#ffb454' : '#7ddba3';
  if (run.eye > 0.01) { ctx.beginPath(); ctx.roundRect(eyeX, 40, 190 * run.eye, 14, 7); ctx.fill(); }
  const mm = String(Math.floor(run.time / 60)).padStart(1, '0');
  const ss = String(Math.floor(run.time % 60)).padStart(2, '0');
  text(ctx, `⏱ ${mm}:${ss}   💎 ${state.gems + run.gemsGot}   🔔 ${run.alarms}`, 985, 34, 17, '#e8eeff');
  text(ctx, run.lit ? '☀ IN LANTERN LIGHT — seen fast!' : run.hidden ? '🌿 hidden in the bush' : '🌙 in shadow',
       985, 60, 15, run.lit ? '#ffb454' : '#93a5d8');
  // gadget bar along the bottom edge of the map
  const items = [
    ['SPACE', run.shadow.active ? 'Recall shadow' : run.shadowCd > 0 ? `Shadow ${run.shadowCd.toFixed(0)}s` : 'SHADOW DECOY'],
    ['Q', 'Coin'], ['F', `Smoke ×${run.smokeLeft}`], ['E', 'Steal/douse/exit'],
    ['SHIFT', 'Sneak'], ['WASD', 'Move'], ['H', 'Help'],
  ];
  let x = 22;
  ctx.font = `bold 13px ${FONT}`;
  for (const [key, label] of items) {
    const kw = ctx.measureText(key).width;
    ctx.font = `normal 13px ${FONT}`;
    const w = kw + ctx.measureText(label).width + 30;
    ctx.font = `bold 13px ${FONT}`;
    panel(ctx, x, H - 38, w, 30, 'rgba(13,18,36,0.88)', key === 'SPACE' ? '#7d9bff' : '#39466e');
    text(ctx, key, x + 9, H - 18, 13, '#ffd98a');
    text(ctx, label, x + 15 + kw, H - 18, 13, '#dbe6ff', 'left', 'normal');
    x += w + 8;
  }
  if (run.message && run.messageT > 0) {
    panel(ctx, W / 2 - 330, 96, 660, 40, 'rgba(13,18,36,0.92)', district.accent);
    text(ctx, run.message, W / 2, 122, 18, '#f4f7ff', 'center');
  }
  if (run.caught) {
    ctx.fillStyle = 'rgba(60,6,14,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 300, H / 2 - 90, 600, 180, 'rgba(30,8,16,0.95)', '#ff5f6b');
    text(ctx, '🚨 CAUGHT!', W / 2, H / 2 - 34, 40, '#ff8a94', 'center');
    text(ctx, 'The shadow fades… but a good thief tries again.', W / 2, H / 2 + 4, 18, '#f4d7da', 'center', 'normal');
    text(ctx, 'Press R to retry the mission', W / 2, H / 2 + 44, 18, '#ffd98a', 'center');
  }
}

export function drawMapScreen(ctx, state, time) {
  ctx.fillStyle = '#0a0e1a'; ctx.fillRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#16204a'); sky.addColorStop(1, '#0a0e1a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 300);
  ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(1130, 86, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16204a'; ctx.beginPath(); ctx.arc(1148, 74, 29, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % W, sy = (i * 97) % 240;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + ((i * 37) % 10) / 16})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  text(ctx, 'BAYANG MALING', 56, 92, 62, '#f4f7ff');
  text(ctx, "Your shadow steals the guards' eyes — detach it, let them chase the shadow, slip behind them.",
       58, 128, 20, '#bcd2ff', 'left', 'normal');
  text(ctx, '12 missions · 4 districts · 6 gadgets · 5 kinds of guard · steal unseen, escape as a GHOST',
       58, 158, 18, '#ffd98a');
  text(ctx, `💎 ${state.gems} gems banked`, 1050, 160, 19, '#7df0ff', 'right');
  // mission cards
  MISSIONS.forEach((m, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 56 + col * 198, y = 196 + row * 168, w = 182, h = 150;
    const d = DISTRICTS[m.district];
    const locked = i > state.unlocked;
    panel(ctx, x, y, w, h, locked ? 'rgba(16,20,36,0.9)' : 'rgba(20,28,54,0.95)',
          i === state.missionIdx ? d.accent : '#39466e');
    ctx.fillStyle = d.accent; ctx.fillRect(x, y, w, 6);
    text(ctx, `${i + 1}`, x + 14, y + 42, 30, locked ? '#5a6484' : '#f4f7ff');
    text(ctx, locked ? '🔒 Locked' : m.name, x + 52, y + 36, 16, locked ? '#5a6484' : '#e8eeff');
    text(ctx, d.name, x + 52, y + 58, 12, d.accent);
    const kinds = [...new Set(m.guards.map(g => GUARD_KINDS[g.kind].label))].join(' · ');
    text(ctx, `👁 ${m.guards.length} guards`, x + 14, y + 88, 14, '#bcd2ff', 'left', 'normal');
    wrapText(ctx, kinds, x + 14, y + 108, 156, 12.5, '#93a5d8');
    text(ctx, `💎 ${m.prize}`, x + 14, y + 134, 13.5, '#ffd98a', 'left', 'normal');
    const stars = state.stars[i] || 0;
    if (stars) text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), x + w - 12, y + 134, 15, '#ffd98a', 'right');
  });
  // gadget strip
  const gy = 546;
  text(ctx, 'YOUR 6 GADGETS', 56, gy, 16, '#93a5d8');
  GADGETS.forEach((g, i) => {
    const x = 56 + i * 198;
    panel(ctx, x, gy + 14, 182, 98, 'rgba(16,22,44,0.95)', i === 0 ? '#7d9bff' : '#39466e');
    text(ctx, g.key, x + 12, gy + 40, 14, '#ffd98a');
    text(ctx, g.name, x + 12, gy + 64, 16, '#f4f7ff');
    wrapText(ctx, g.desc, x + 12, gy + 84, 160, 12, '#93a5d8');
  });
  text(ctx, 'Click a mission (or ↑↓←→ + Enter) · WASD move · SHIFT sneak · SPACE shadow decoy · Q coin · F smoke · E steal',
       W / 2, H - 18, 15, '#93a5d8', 'center', 'normal');
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `normal ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += size + 3; }
    line += w + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawResults(ctx, state, time) {
  drawScene(ctx, state, time); // the level behind, dimmed
  ctx.fillStyle = 'rgba(6,9,20,0.78)'; ctx.fillRect(0, 0, W, H);
  const r = state.result, mission = MISSIONS[state.missionIdx];
  panel(ctx, 240, 84, 800, 552, 'rgba(13,18,36,0.97)', '#ffd98a');
  text(ctx, `MISSION ${state.missionIdx + 1} COMPLETE — ${mission.name}`, W / 2, 138, 24, '#93a5d8', 'center');
  text(ctx, `${r.rank} · ${r.title}`, W / 2, 208, 64, r.rank === 'S' ? '#7df0ff' : '#ffd98a', 'center');
  text(ctx, '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), W / 2, 248, 34, '#ffd98a', 'center');
  const rows = [
    [`💎 ${mission.prize} stolen`, `+${r.prizeValue} gems`],
    [`Loose gems pocketed ×${r.gemsGot}`, `+${r.gemsGot}`],
    [`Lanterns doused ×${r.doused}`, r.doused ? 'darkness used well' : '—'],
    [`Alarms raised`, r.alarms === 0 ? '0 — never seen!' : String(r.alarms)],
    [`Time`, `${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')}`],
    [`Ghost score`, `${Math.round(r.score * 100)} / 100`],
  ];
  rows.forEach(([a, b], i) => {
    const y = 296 + i * 34;
    text(ctx, a, 360, y, 19, '#dbe6ff', 'left', 'normal');
    text(ctx, b, 920, y, 19, '#ffd98a', 'right');
  });
  text(ctx, `💎 ${state.gems} gems banked — spend them before the next heist:`, W / 2, 522, 17, '#7df0ff', 'center');
  UPGRADES.forEach((u, i) => {
    const x = 292 + i * 184, owned = state.upgrades.has(u.id) && u.id !== 'smoke';
    panel(ctx, x, 536, 168, 82, owned ? 'rgba(24,44,36,0.95)' : 'rgba(20,28,54,0.95)',
          owned ? '#5fff9d' : state.gems >= u.cost ? '#ffd98a' : '#39466e');
    text(ctx, `${i + 1} · ${u.name}`, x + 84, 560, 15, '#f4f7ff', 'center');
    wrapText(ctx, u.desc, x + 12, 578, 146, 11.5, '#93a5d8');
    text(ctx, owned ? 'OWNED ✓' : `💎 ${u.cost}`, x + 84, 610, 14, owned ? '#5fff9d' : '#ffd98a', 'center');
  });
  text(ctx, 'ENTER — next mission · M — campaign map', W / 2, H - 26, 16, '#93a5d8', 'center', 'normal');
}

export function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(6,9,20,0.82)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 70, 700, 580, 'rgba(13,18,36,0.98)', '#7d9bff');
  text(ctx, 'HOW TO BE A GHOST', W / 2, 128, 34, '#f4f7ff', 'center');
  const lines = [
    ['SPACE', 'Detach your SHADOW — guards stare at it, chase it, forget you'],
    ['WASD / ←↑↓→', 'Move (running is heard; cones are sight)'],
    ['SHIFT', 'Sneak: slow, quiet, crates and bushes hide you'],
    ['Q + mouse', 'Throw a coin — guards investigate the clink'],
    ['F', 'Smoke pellet — breaks every line of sight'],
    ['E', 'Steal the prize · douse a lantern · slip out the EXIT'],
    ['R', 'Retry mission        M  Campaign map'],
    ['', ''],
    ['👁', 'The eye fills while seen, drains when you break sight — recover!'],
    ['🐕', 'Dogs smell you through cover (dashed ring). Cameras sweep.'],
    ['☀', 'Lantern light = seen twice as fast. Douse lamps, own the dark.'],
    ['★', 'No alarms + fast + gems = GHOST S rank.'],
  ];
  lines.forEach(([k, v], i) => {
    const y = 178 + i * 38;
    text(ctx, k, 350, y, 17, '#ffd98a');
    text(ctx, v, 500, y, 17, '#dbe6ff', 'left', 'normal');
  });
  text(ctx, 'Press H or ESC to return', W / 2, H - 96, 16, '#93a5d8', 'center', 'normal');
}
