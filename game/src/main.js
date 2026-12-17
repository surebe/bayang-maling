// BAYANG MALING — your shadow steals the guards' eyes.
// Game state, input, the main loop, mission flow and screenshot staging.

import { W, H, TILE, rankFor, UPGRADES } from './config.js';
import { MISSIONS } from './levels.js';
import { updateGuards, makeGuards, toTile, cellAt, tileCenter } from './ai.js';
import {
  deployShadow, recallShadow, updateShadow, throwCoin, updateCoins,
  dropSmoke, updateSmoke, interact,
} from './gadgets.js';
import { drawScene, drawMapScreen, drawResults, drawHelp } from './render.js';
import { initAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  screen: 'map', missionIdx: 0, unlocked: 0, stars: {}, gems: 0,
  upgrades: new Set(), run: null, result: null, help: false,
  mouse: { x: W / 2, y: H / 2 }, keys: {},
};

function startMission(idx) {
  const mission = MISSIONS[idx];
  state.missionIdx = idx;
  const grid = mission.map.map(row => row.split(''));
  let start = [1, 1], exit = [24, 1], prize = [13, 6];
  const lampsLit = new Set(), gemsLeft = new Set();
  grid.forEach((row, y) => row.forEach((c, x) => {
    if (c === 'P') { start = [x, y]; grid[y][x] = '.'; }
    if (c === 'X') exit = [x, y];
    if (c === '*') prize = [x, y];
    if (c === 'L') lampsLit.add(x + ',' + y);
    if (c === 'o') gemsLeft.add(x + ',' + y);
  }));
  const c = tileCenter(start[0], start[1]);
  state.run = {
    grid, guards: makeGuards(mission), lampsLit, gemsLeft,
    exitTile: exit, prizeTile: prize, prizeTaken: false,
    player: { x: c.x, y: c.y, angle: 0, sneaking: false, moving: false, walkPhase: 0 },
    shadow: { active: false, x: 0, y: 0, angle: 0, t: 0, walked: 0, walkDist: 0 },
    shadowCd: 0, coinCd: 0, coins: [], smoke: [],
    smokeLeft: 2 + (state.upgrades.has('smoke') ? 2 : 0),
    time: 0, alarms: 0, detections: 0, gemsGot: 0, doused: 0,
    eye: 0, lit: false, hidden: false, caught: false,
    message: `Steal the ${mission.prize} — SPACE sends your shadow ahead`,
    messageT: 5, upgrades: state.upgrades, stepT: 0, guardStepT: 0,
  };
  state.screen = 'play';
  state.help = false;
}

function finishMission() {
  const run = state.run;
  const prizeValue = 6 + state.missionIdx;
  const score = Math.max(0.05, Math.min(1,
    1 - run.alarms * 0.22 - Math.max(0, run.time - 75) * 0.0015 + run.gemsGot * 0.02));
  const { rank, title } = rankFor(score);
  const stars = score >= 0.85 ? 3 : score >= 0.6 ? 2 : 1;
  state.result = {
    rank, title, stars, score, prizeValue, gemsGot: run.gemsGot,
    doused: run.doused, alarms: run.alarms, time: run.time,
  };
  state.gems += prizeValue + run.gemsGot;
  state.stars[state.missionIdx] = Math.max(state.stars[state.missionIdx] || 0, stars);
  state.unlocked = Math.max(state.unlocked, Math.min(MISSIONS.length - 1, state.missionIdx + 1));
  state.screen = 'results';
  sfx.escape();
}

function say(msg, t = 3.2) { state.run.message = msg; state.run.messageT = t; }

function collide(run, x, y, r) {
  for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r], [0, -r], [0, r], [-r, 0], [r, 0]]) {
    const { tx, ty } = toTile(x + dx, y + dy);
    const c = cellAt(run, tx, ty);
    if (c === '#' || c === 'C') return true;
  }
  return false;
}

function update(dt) {
  const run = state.run;
  if (!run || state.screen !== 'play' || state.help) return;
  if (run.caught) return;
  run.time += dt;
  run.messageT = Math.max(0, run.messageT - dt);
  const p = run.player, k = state.keys;
  p.sneaking = !!(k['shift']);
  let dx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
  let dy = (k['s'] || k['arrowdown'] ? 1 : 0) - (k['w'] || k['arrowup'] ? 1 : 0);
  p.moving = dx !== 0 || dy !== 0;
  if (p.moving) {
    const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    p.angle = Math.atan2(dy, dx);
    let speed = p.sneaking ? 105 : 185;
    if (p.sneaking && state.upgrades.has('boots')) speed *= 1.35;
    const nx = p.x + dx * speed * dt, ny = p.y + dy * speed * dt;
    if (!collide(run, nx, p.y, 13)) p.x = nx;
    if (!collide(run, p.x, ny, 13)) p.y = ny;
    p.walkPhase += dt * (p.sneaking ? 7 : 11);
    run.stepT -= dt;
    if (run.stepT <= 0) { sfx.step(p.sneaking); run.stepT = p.sneaking ? 0.42 : 0.27; }
  }
  // guard footsteps get louder as the nearest guard closes in
  run.guardStepT -= dt;
  if (run.guardStepT <= 0) {
    let nearest = 1e9;
    for (const g of run.guards) if (g.kind !== 'camera' && g.kind !== 'sentry')
      nearest = Math.min(nearest, Math.hypot(g.x - p.x, g.y - p.y));
    if (nearest < TILE * 5) sfx.guardStep(Math.max(0.02, 0.16 * (1 - nearest / (TILE * 5))));
    run.guardStepT = 0.5;
  }
  // loose gems
  const { tx, ty } = toTile(p.x, p.y);
  if (run.gemsLeft.delete(tx + ',' + ty)) { run.gemsGot++; sfx.gem(); say(`💎 Gem pocketed (${run.gemsGot})`, 1.6); }

  const events = [];
  updateShadow(run, dt, events);
  updateCoins(run, dt, events);
  updateSmoke(run, dt);
  updateGuards(run, dt, events);
  for (const e of events) {
    if (e.type === 'alarm') { sfx.alarm(); say('🚨 SPOTTED! Break line of sight — smoke (F) or shadow (SPACE)!', 3); }
    if (e.type === 'caught') { run.caught = true; sfx.caught(); }
    if (e.type === 'coinLanded') sfx.coin();
    if (e.type === 'decoyDispelled' && run.shadow.active) {
      recallShadow(run); say('👁 A guard dispelled your shadow — it slips back to you', 2.6);
    }
    if (e.type === 'shadowFaded') say('Your shadow fades back to your feet', 2);
  }
}

// ---------- input ----------
addEventListener('keydown', e => {
  initAudio();
  const key = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
  state.keys[key === ' ' ? 'space' : key] = true;
  if (key === 'h' || key === 'escape') { state.help = key === 'h' ? !state.help : false; return; }
  if (state.help) return;
  if (state.screen === 'map') {
    const cols = 6;
    if (key === 'arrowright') state.missionIdx = Math.min(MISSIONS.length - 1, state.missionIdx + 1);
    if (key === 'arrowleft') state.missionIdx = Math.max(0, state.missionIdx - 1);
    if (key === 'arrowdown') state.missionIdx = Math.min(MISSIONS.length - 1, state.missionIdx + cols);
    if (key === 'arrowup') state.missionIdx = Math.max(0, state.missionIdx - cols);
    if (key === 'enter' && state.missionIdx <= state.unlocked) { sfx.click(); startMission(state.missionIdx); }
    return;
  }
  if (state.screen === 'results') {
    if (key === 'enter') startMission(Math.min(MISSIONS.length - 1, state.missionIdx + 1));
    if (key === 'm') state.screen = 'map';
    const n = parseInt(key, 10);
    if (n >= 1 && n <= 4) buyUpgrade(n - 1);
    return;
  }
  // play screen
  const run = state.run;
  if (key === 'r') { startMission(state.missionIdx); return; }
  if (key === 'm') { state.screen = 'map'; return; }
  if (run.caught) return;
  if (key === ' ') {
    if (run.shadow.active) { recallShadow(run); say('Shadow recalled', 1.4); }
    else if (deployShadow(run)) { sfx.shadow(); say('👁 Your shadow walks — guards will stare at IT', 2.6); }
  }
  if (key === 'q' && throwCoin(run, state.mouse.x, state.mouse.y)) say('Coin away…', 1.2);
  if (key === 'f' && dropSmoke(run)) { sfx.smoke(); say('💨 Smoke! No one can see through this', 2.2); }
  if (key === 'e') {
    const what = interact(run);
    if (what === 'prize') { sfx.prize(); say(`💎 ${MISSIONS[state.missionIdx].prize} stolen! Now reach EXIT unseen`, 3.4); }
    if (what === 'douse') { sfx.douse(); say('🕯 Lantern doused — darkness is yours', 2.2); }
    if (what === 'escape') finishMission();
  }
});
addEventListener('keyup', e => {
  const key = e.key.toLowerCase();
  state.keys[key === ' ' ? 'space' : key] = false;
});
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  state.mouse.x = (e.clientX - r.left) * (W / r.width);
  state.mouse.y = (e.clientY - r.top) * (H / r.height);
});
canvas.addEventListener('click', e => {
  initAudio();
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (W / r.width);
  const my = (e.clientY - r.top) * (H / r.height);
  if (state.screen === 'map') {
    MISSIONS.forEach((m, i) => {
      const x = 56 + (i % 6) * 198, y = 196 + Math.floor(i / 6) * 168;
      if (mx >= x && mx <= x + 182 && my >= y && my <= y + 150 && i <= state.unlocked) {
        sfx.click(); startMission(i);
      }
    });
  } else if (state.screen === 'play' && state.run && !state.run.caught) {
    if (throwCoin(state.run, mx, my)) say('Coin away…', 1.2);
  }
});

function buyUpgrade(i) {
  const u = UPGRADES[i];
  if (!u) return;
  if (state.upgrades.has(u.id) && u.id !== 'smoke') return;
  if (state.gems < u.cost) return;
  state.gems -= u.cost;
  state.upgrades.add(u.id);
  sfx.prize();
}

// ---------- screenshot staging (?shot=cover|map|harbor|ghost) ----------
function stage(shot) {
  if (shot === 'map') {
    state.unlocked = 7; state.gems = 23; state.missionIdx = 2;
    state.stars = { 0: 3, 1: 3, 2: 2, 3: 3, 4: 2, 5: 2, 6: 1 };
    state.screen = 'map';
    return;
  }
  if (shot === 'harbor') {
    startMission(4);
    const run = state.run;
    const p = tileCenter(11, 8); run.player.x = p.x; run.player.y = p.y;
    run.player.angle = -0.6; run.player.sneaking = true;
    run.prizeTaken = true; run.gemsGot = 2; run.time = 96; run.alarms = 0;
    run.smoke.push({ x: p.x - 30, y: p.y - 46, r: TILE * 1.9, t: 6 });
    run.smokeLeft = 1;
    const cam = run.guards.find(g => g.kind === 'camera');
    cam.meter = 0.58; cam.state = 'suspicious';
    cam.angle = Math.atan2(p.y - cam.y, p.x - cam.x); cam.baseAngle = cam.angle;
    const dog = run.guards.find(g => g.kind === 'dog');
    const dp = tileCenter(18, 10); dog.x = dp.x; dog.y = dp.y; dog.angle = 2.6;
    const sentry = run.guards.find(g => g.kind === 'sentry');
    sentry.angle = 3.14; sentry.baseAngle = 3.14;
    run.eye = 0.58;
    say('👁 NEAR MISS — camera almost has you! Smoke breaks its sight', 9);
    return;
  }
  // cover + ghost share the Pearl Stall staging
  startMission(2);
  const run = state.run;
  const p = tileCenter(10, 7); run.player.x = p.x; run.player.y = p.y;
  run.player.angle = 0.15; run.player.sneaking = true;
  run.gemsGot = 2; run.time = 74;
  run.shadow = { active: true, x: tileCenter(16, 7).x, y: tileCenter(16, 7).y,
                 angle: 0, t: 6, walked: TILE * 4, walkDist: TILE * 4 };
  const g = run.guards[1]; // patrol drawn to the decoy
  const gp = tileCenter(15, 9); g.x = gp.x; g.y = gp.y;
  g.state = 'investigate'; g.tx = run.shadow.x; g.ty = run.shadow.y; g.lookT = 3;
  g.angle = Math.atan2(run.shadow.y - g.y, run.shadow.x - g.x); g.meter = 0.1;
  const dog = run.guards.find(x => x.kind === 'dog');
  const dp = tileCenter(7, 10); dog.x = dp.x; dog.y = dp.y; dog.angle = 0.4;
  run.eye = 0.1;
  say('👁 The guard stares at your SHADOW — you slip to the Moon Pearl', 9);
  if (shot === 'ghost') {
    run.prizeTaken = true; run.gemsGot = 4; run.doused = 3; run.time = 88;
    state.gems = 18; state.upgrades = new Set(['boots']);
    state.result = { rank: 'S', title: 'GHOST', stars: 3, score: 0.97,
                     prizeValue: 8, gemsGot: 4, doused: 3, alarms: 0, time: 88 };
    state.stars = { 0: 3, 1: 3, 2: 3 };
    state.screen = 'results';
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stage(shot); else state.screen = 'map';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;
  if (!shot) update(dt);
  else if (state.screen === 'play') { /* staged: hold the pose, animate light */ }
  if (state.screen === 'map') drawMapScreen(ctx, state, time);
  else if (state.screen === 'results') drawResults(ctx, state, time);
  else drawScene(ctx, state, time);
  if (state.help) drawHelp(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__game = { state, startMission, MISSIONS };
