// Tiny synthesized sound: soft footsteps (yours, and a guard's getting
// closer), coin clink, alarm sting, prize chime. No audio files.

let ctx = null, master = null;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, freq) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}

export const sfx = {
  step(sneak) { noiseBurst(0.07, sneak ? 0.03 : 0.10, sneak ? 500 : 900); },
  guardStep(vol) { noiseBurst(0.08, vol, 650); },        // proximity tell
  coin() { tone(2093, 0.18, 'triangle', 0.16); tone(2637, 0.22, 'triangle', 0.12, null, 0.05); },
  shadow() { tone(392, 0.5, 'sine', 0.14, 196); },
  smoke() { noiseBurst(0.5, 0.16, 1200); },
  douse() { noiseBurst(0.25, 0.12, 2400); },
  prize() { [880, 1174, 1568].forEach((f, i) => tone(f, 0.35, 'triangle', 0.16, null, i * 0.09)); },
  gem() { tone(1760, 0.15, 'triangle', 0.10); },
  alarm() { tone(740, 0.28, 'square', 0.10, 988); tone(740, 0.28, 'square', 0.10, 988, 0.3); },
  caught() { tone(220, 0.7, 'sawtooth', 0.16, 110); },
  escape() { [659, 880, 1108, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.15, null, i * 0.11)); },
  click() { tone(660, 0.06, 'triangle', 0.08); },
};
