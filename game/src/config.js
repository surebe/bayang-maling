// BAYANG MALING — your shadow steals the guards' eyes.
// Static tuning: canvas geometry, districts, gadgets, guard kinds, upgrades.

export const W = 1280, H = 720;
export const TILE = 48, COLS = 26, ROWS = 13;
export const OX = 16, OY = 88; // map origin under the HUD bar

export const DISTRICTS = [
  { name: 'PASAR MALAM', sub: 'Night Market', floor: ['#2b3350', '#252c46'], grout: '#1b2138',
    wall: '#4a3a63', wallTop: '#6b548c', accent: '#ffb454', glow: '#ffd98a', decor: 'stall' },
  { name: 'PELABUHAN', sub: 'Moonlit Harbor', floor: ['#1f3550', '#1a2c44'], grout: '#142238',
    wall: '#37506b', wallTop: '#527a9c', accent: '#5fd4c4', glow: '#b8fff2', decor: 'dock' },
  { name: 'KUIL BULAN', sub: 'Moon Temple', floor: ['#33304f', '#2b2845'], grout: '#201d36',
    wall: '#5c4a72', wallTop: '#8468a3', accent: '#c9a7ff', glow: '#eadcff', decor: 'temple' },
  { name: 'BENTENG SENJA', sub: 'Dusk Fortress', floor: ['#3a2f42', '#322839'], grout: '#261e2e',
    wall: '#63455a', wallTop: '#8c647e', accent: '#ff8a6b', glow: '#ffd2b8', decor: 'fort' },
];

export const GADGETS = [
  { id: 'shadow', key: 'SPACE', name: 'Shadow Decoy', desc: 'Detach your shadow — guards stare at it, not you' },
  { id: 'coin',   key: 'Q',     name: 'Coin Toss',    desc: 'Throw a coin to the mouse — guards investigate the clink' },
  { id: 'smoke',  key: 'F',     name: 'Smoke Pellet', desc: 'A cloud that breaks every line of sight' },
  { id: 'douse',  key: 'E',     name: 'Douse Lamp',   desc: 'Snuff a lantern — darkness is your cloak' },
  { id: 'boots',  key: '—',     name: 'Silent Boots', desc: 'Sneak faster, footsteps carry half as far' },
  { id: 'cloak',  key: '—',     name: 'Moon Cloak',   desc: 'Detection fills 40% slower in shadow' },
];

export const GUARD_KINDS = {
  patrol:  { label: 'Patrol',  cone: 4.6, fov: 1.15, speed: 62,  fill: 1.0, color: '#e8b34b' },
  sentry:  { label: 'Sentry',  cone: 5.2, fov: 0.95, speed: 0,   fill: 1.1, color: '#e87a4b' },
  dog:     { label: 'Dog',     cone: 2.2, fov: 1.5,  speed: 78,  fill: 0.8, color: '#c98d5f', smell: 2.6 },
  camera:  { label: 'Camera',  cone: 4.8, fov: 0.8,  speed: 0,   fill: 1.3, color: '#ff5f6b' },
  captain: { label: 'Captain', cone: 5.6, fov: 1.3,  speed: 70,  fill: 1.6, color: '#ffcf5f' },
};

export const UPGRADES = [
  { id: 'boots', name: 'Silent Boots', cost: 6,  desc: 'Sneak +35% speed, quieter steps' },
  { id: 'cloak', name: 'Moon Cloak',   cost: 8,  desc: 'Seen 40% slower while in shadow' },
  { id: 'smoke', name: '+2 Smoke',     cost: 4,  desc: 'Two extra smoke pellets every mission' },
  { id: 'twin',  name: 'Twin Shadow',  cost: 12, desc: 'Your decoy walks twice as far and lasts longer' },
];

export const RANKS = [
  { min: 0.92, rank: 'S', title: 'GHOST' },
  { min: 0.75, rank: 'A', title: 'SHADOW' },
  { min: 0.55, rank: 'B', title: 'SNEAK' },
  { min: 0,    rank: 'C', title: 'NOISY CAT' },
];

export function rankFor(score) {
  for (const r of RANKS) if (score >= r.min) return r;
  return RANKS[RANKS.length - 1];
}
