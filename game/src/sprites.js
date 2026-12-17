// Painted top-down art, drawn in code: stone floors with worn grout,
// roofed walls, market crates and bushes, lantern pools, cloaked thief,
// uniformed guards with spears, dogs, cameras, a glowing prize and gate.
// One unified moonlit style across all four districts.

import { TILE, OX, OY } from './config.js';

function rng(seed) { let s = seed * 2654435761 >>> 0; return () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296; }

export function drawFloor(ctx, district, tx, ty) {
  const x = OX + tx * TILE, y = OY + ty * TILE;
  ctx.fillStyle = district.floor[(tx + ty) % 2];
  ctx.fillRect(x, y, TILE, TILE);
  const r = rng(tx * 31 + ty * 57);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 5; i++) ctx.fillRect(x + r() * 42, y + r() * 42, 3, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + r() * 42, y + r() * 42, 4, 2);
  ctx.strokeStyle = district.grout; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  if (district.decor === 'dock' && ty % 3 === 0) { // harbor planks
    ctx.fillStyle = 'rgba(120,85,50,0.20)'; ctx.fillRect(x, y + TILE - 7, TILE, 5);
  }
  if (district.decor === 'temple' && (tx + ty) % 7 === 0) { // inlaid moon disc
    ctx.strokeStyle = 'rgba(201,167,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 24, y + 24, 10, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawWall(ctx, district, tx, ty, belowOpen) {
  const x = OX + tx * TILE, y = OY + ty * TILE;
  const g = ctx.createLinearGradient(x, y, x, y + TILE);
  g.addColorStop(0, district.wallTop); g.addColorStop(1, district.wall);
  ctx.fillStyle = g; ctx.fillRect(x, y, TILE, TILE);
  const r = rng(tx * 17 + ty * 41);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, y, TILE, 5); // moonlit roof edge
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 4 + r() * 36, y + 10 + r() * 30, 7, 3);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2; // roof tile rows
  for (const yy of [14, 26, 38]) { ctx.beginPath(); ctx.moveTo(x + 2, y + yy); ctx.lineTo(x + TILE - 2, y + yy); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.moveTo(x + 2, y + 8); ctx.lineTo(x + TILE - 2, y + 8); ctx.stroke();
  if (belowOpen) { // front face with a lit window slit
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + TILE - 13, TILE, 13);
    if (r() > 0.45) { ctx.fillStyle = 'rgba(255,205,120,0.85)'; ctx.fillRect(x + 18, y + TILE - 10, 11, 7); }
  }
}

export function drawCrate(ctx, tx, ty) {
  const x = OX + tx * TILE + 5, y = OY + ty * TILE + 5, s = TILE - 10;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x + s / 2, y + s + 3, s / 2, 6, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + s);
  g.addColorStop(0, '#9a6b3f'); g.addColorStop(1, '#6f4a28');
  ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = '#4e3319'; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
  ctx.lineWidth = 2; ctx.beginPath();
  ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + s - 3, y + s - 3);
  ctx.moveTo(x + s - 3, y + 3); ctx.lineTo(x + 3, y + s - 3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,230,190,0.25)'; ctx.fillRect(x, y, s, 5);
}

export function drawBush(ctx, tx, ty, time) {
  const cx = OX + tx * TILE + 24, cy = OY + ty * TILE + 24;
  const r = rng(tx * 13 + ty * 29);
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, d = r() * 15;
    const sway = Math.sin(time * 1.3 + tx + i) * 1.2;
    const g = ctx.createRadialGradient(cx + Math.cos(a) * d - 3, cy + Math.sin(a) * d - 4, 2,
                                       cx + Math.cos(a) * d, cy + Math.sin(a) * d, 15);
    g.addColorStop(0, '#3f7d4e'); g.addColorStop(1, '#1e4429');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d + sway, cy + Math.sin(a) * d, 13 - d * 0.25, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,255,200,0.5)';
  for (let i = 0; i < 4; i++) ctx.fillRect(cx - 14 + r() * 28, cy - 12 + r() * 20, 3, 2);
}

export function drawLamp(ctx, tx, ty, lit, time) {
  const cx = OX + tx * TILE + 24, cy = OY + ty * TILE + 24;
  if (lit) {
    const flicker = 1 + Math.sin(time * 9 + tx * 3) * 0.03;
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, TILE * 2.3 * flicker);
    g.addColorStop(0, 'rgba(255,205,110,0.42)');
    g.addColorStop(0.55, 'rgba(255,180,84,0.16)');
    g.addColorStop(1, 'rgba(255,180,84,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, TILE * 2.3 * flicker, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2c2438'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy + 16); ctx.lineTo(cx, cy - 12); ctx.stroke();
  ctx.fillStyle = lit ? '#ffd98a' : '#4a4358';
  ctx.strokeStyle = '#191423'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(cx - 8, cy - 22, 16, 19, 4); ctx.fill(); ctx.stroke();
  if (lit) { ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(cx, cy - 12, 4.5, 0, Math.PI * 2); ctx.fill(); }
}

export function drawPrize(ctx, x, y, time, taken) {
  if (taken) return;
  const bob = Math.sin(time * 2.4) * 3;
  const g = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, 44);
  g.addColorStop(0, 'rgba(190,240,255,0.55)'); g.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + bob, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c18'; ctx.fillRect(x - 17, y + 8, 34, 12); // pedestal
  ctx.fillStyle = '#5a4426'; ctx.fillRect(x - 20, y + 4, 40, 6);
  const pearl = ctx.createRadialGradient(x - 5, y - 8 + bob, 2, x, y - 2 + bob, 16);
  pearl.addColorStop(0, '#ffffff'); pearl.addColorStop(0.6, '#bfe8ff'); pearl.addColorStop(1, '#6fb6d9');
  ctx.fillStyle = pearl;
  ctx.beginPath(); ctx.arc(x, y - 2 + bob, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 2 + bob, 19 + Math.sin(time * 3) * 2, 0, Math.PI * 2); ctx.stroke();
}

export function drawExit(ctx, tx, ty, open, time) {
  const x = OX + tx * TILE, y = OY + ty * TILE;
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.fillStyle = open ? `rgba(95,255,170,${0.30 * pulse})` : 'rgba(120,130,160,0.20)';
  ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
  ctx.strokeStyle = open ? '#5fff9d' : '#8a93ad'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
  ctx.fillStyle = open ? '#d8ffe9' : '#aab3c8';
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('EXIT', x + 24, y + 21);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(open ? '➜' : '🔒', x + 24, y + 41);
}

export function drawGem(ctx, tx, ty, time) {
  const cx = OX + tx * TILE + 24, cy = OY + ty * TILE + 24 + Math.sin(time * 3 + tx) * 2;
  ctx.fillStyle = '#7df0ff'; ctx.strokeStyle = '#dffaff'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 8, cy - 2); ctx.lineTo(cx, cy + 11); ctx.lineTo(cx - 8, cy - 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 4, cy - 2); ctx.lineTo(cx - 4, cy - 2); ctx.closePath(); ctx.fill();
}

function figureShadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.40)';
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.75, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
}

// The thief: deep-indigo cloak, hood, gold sash, satchel. Sneaking = lower.
export function drawThief(ctx, x, y, angle, walkPhase, sneaking, ghost = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.32, 1.32);
  if (!ghost) figureShadow(ctx, 0, 0, 15);
  const bob = Math.sin(walkPhase) * (sneaking ? 1 : 2);
  ctx.rotate(angle);
  if (ghost) ctx.globalAlpha = 0.82;
  const cloak = ctx.createLinearGradient(-14, 0, 14, 0);
  if (ghost) { cloak.addColorStop(0, '#24365f'); cloak.addColorStop(1, '#4a68b8'); }
  else { cloak.addColorStop(0, '#27356b'); cloak.addColorStop(0.6, '#3d55a3'); cloak.addColorStop(1, '#5a7bd6'); }
  ctx.fillStyle = cloak;
  ctx.beginPath(); // cloak sweeping behind
  ctx.moveTo(10, 0); ctx.quadraticCurveTo(2, -14, -16, -11 + bob);
  ctx.quadraticCurveTo(-22, 0, -16, 11 - bob); ctx.quadraticCurveTo(2, 14, 10, 0);
  ctx.fill();
  ctx.strokeStyle = ghost ? '#7d9bff' : '#16204a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = ghost ? '#1a2748' : '#2e4180'; // hood
  ctx.beginPath(); ctx.arc(5, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ghost ? '#a9c2ff' : '#f2c99a'; // face in the hood
  ctx.beginPath(); ctx.arc(8.5, 0, 5.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2440'; ctx.fillRect(9, -5, 4, 10); // mask band
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-4, -11, 5, 22); // gold sash
  ctx.fillStyle = '#8a5a2e'; ctx.beginPath(); ctx.roundRect(-13, 6, 10, 9, 3); ctx.fill(); // satchel
  if (ghost) { // wispy trailing edge
    ctx.strokeStyle = 'rgba(140,170,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16, -8); ctx.quadraticCurveTo(-30, 0, -16, 8); ctx.stroke();
  }
  ctx.restore();
}

// Guard: crimson uniform, brass helmet, spear, lantern at the belt.
export function drawGuard(ctx, g, time) {
  ctx.save(); ctx.translate(g.x, g.y); ctx.scale(1.32, 1.32);
  figureShadow(ctx, 0, 0, 15);
  const bob = Math.sin(g.walkPhase || 0) * 1.6;
  ctx.rotate(g.angle);
  const uniform = ctx.createLinearGradient(-13, 0, 13, 0);
  if (g.kind === 'captain') { uniform.addColorStop(0, '#7a4a12'); uniform.addColorStop(1, '#c98d1e'); }
  else { uniform.addColorStop(0, '#6e2434'); uniform.addColorStop(1, '#a83a4e'); }
  ctx.fillStyle = uniform;
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.quadraticCurveTo(4, -14, -13, -12 + bob);
  ctx.quadraticCurveTo(-18, 0, -13, 12 - bob); ctx.quadraticCurveTo(4, 14, 11, 0);
  ctx.fill();
  ctx.strokeStyle = '#33121c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#e8b34b'; ctx.fillRect(-3, -12, 4, 24); // belt stripe
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(6, 0, 8.6, 0, Math.PI * 2); ctx.fill();
  const helm = ctx.createLinearGradient(0, -10, 0, 10);
  helm.addColorStop(0, '#f4cf7a'); helm.addColorStop(1, '#b8862e');
  ctx.fillStyle = helm;
  ctx.beginPath(); ctx.arc(4, 0, 9.4, Math.PI * 0.55, Math.PI * 1.45); ctx.fill(); // helmet back
  ctx.beginPath(); ctx.arc(6, 0, 9.4, -Math.PI / 2, Math.PI / 2); ctx.lineTo(6, -9.4); ctx.fill();
  ctx.fillStyle = '#8a2f42'; ctx.fillRect(-6, -2.5, 12, 5); // plume
  ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 3; // spear
  ctx.beginPath(); ctx.moveTo(-6, -15); ctx.lineTo(24, -15); ctx.stroke();
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath(); ctx.moveTo(24, -19); ctx.lineTo(33, -15); ctx.lineTo(24, -11); ctx.closePath(); ctx.fill();
  const lg = ctx.createRadialGradient(2, 15, 1, 2, 15, 17); // belt lantern
  lg.addColorStop(0, 'rgba(255,220,150,0.9)'); lg.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(2, 15, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.roundRect(-3, 10, 10, 11, 3); ctx.fill();
  ctx.restore();
  if (g.kind === 'captain') {
    ctx.fillStyle = '#ffcf5f'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('★ CAPTAIN', g.x, g.y - 26);
  }
}

export function drawDog(ctx, g) {
  ctx.save(); ctx.translate(g.x, g.y); ctx.scale(1.25, 1.25);
  figureShadow(ctx, 0, 0, 13);
  ctx.rotate(g.angle);
  const trot = Math.sin((g.walkPhase || 0) * 2) * 2;
  ctx.fillStyle = '#8a5f3a';
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#54381d'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#a5764a';
  ctx.beginPath(); ctx.arc(14, 0, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6e4a28'; // ears + snout
  ctx.beginPath(); ctx.ellipse(10, -7, 5, 3, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, 7, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2812'; ctx.beginPath(); ctx.arc(21, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5f3a'; ctx.lineWidth = 4; // tail up
  ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-23, -6 + trot, -20, -13 + trot); ctx.stroke();
  ctx.fillStyle = '#c93a4e'; ctx.fillRect(7, -8, 4, 16); // collar
  ctx.restore();
}

export function drawCameraUnit(ctx, g, time) {
  ctx.save(); ctx.translate(g.x, g.y);
  ctx.fillStyle = '#232b42'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a5878'; ctx.lineWidth = 3; ctx.stroke();
  ctx.rotate(g.angle);
  ctx.fillStyle = '#39466a'; ctx.beginPath(); ctx.roundRect(-6, -9, 26, 18, 5); ctx.fill();
  ctx.strokeStyle = '#141b30'; ctx.lineWidth = 2; ctx.stroke();
  const blink = Math.sin(time * 4) > 0;
  ctx.fillStyle = blink ? '#ff5f6b' : '#7a2430';
  ctx.beginPath(); ctx.arc(14, 0, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd7db'; ctx.beginPath(); ctx.arc(15.5, -1.5, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff8a94'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CAMERA', g.x, g.y + 32);
}
