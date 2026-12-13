// Tiny WebAudio synth: every sound is generated, no audio files.
let ctx = null, master = null, muted = false, musicTimer = null, step = 0;
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
const MELODY = [0, 2, 4, 3, 2, 1, 2, 0, 0, 2, 4, 6, 4, 3, 2, -1];

export function audioReady() { return !!ctx; }
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
  return muted;
}
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    startMusic();
  } catch { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.25, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
function startMusic() {
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (!ctx || muted || document.hidden) return;
    const n = MELODY[step % MELODY.length]; step++;
    if (n >= 0) tone(SCALE[n] / 2, 1.4, 'triangle', 0.055);
    if (step % 4 === 0) tone(110, 2.2, 'sine', 0.05);
    if (step % 8 === 4) tone(164.81, 2.2, 'sine', 0.035);
  }, 620);
}
export const sfx = {
  select: () => tone(660, 0.08, 'triangle', 0.12),
  move: () => { noise(0.12, 0.1, 500); tone(330, 0.1, 'triangle', 0.06, 392); },
  sword: () => { noise(0.16, 0.3, 2400); tone(880, 0.14, 'sawtooth', 0.07, 220); },
  bow: () => { noise(0.1, 0.18, 1600); tone(1174, 0.12, 'sine', 0.08, 587); },
  magic: () => { tone(523, 0.35, 'sawtooth', 0.08, 1568); noise(0.3, 0.16, 900); },
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'sine', 0.11, null, i * 0.09)),
  hurt: () => tone(196, 0.18, 'square', 0.1, 98),
  miss: () => noise(0.14, 0.14, 3000),
  crit: () => { noise(0.25, 0.35, 1800); tone(1318, 0.3, 'sawtooth', 0.1, 330); },
  die: () => tone(392, 0.55, 'triangle', 0.14, 65),
  level: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, null, i * 0.1)),
  turn: () => { tone(440, 0.16, 'triangle', 0.12); tone(659, 0.22, 'triangle', 0.12, null, 0.13); },
  enemyTurn: () => { tone(220, 0.2, 'triangle', 0.12); tone(185, 0.3, 'triangle', 0.12, null, 0.15); noise(0.22, 0.16, 180); noise(0.22, 0.13, 150, 0.28); },
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.13, null, i * 0.2)),
  error: () => tone(160, 0.14, 'square', 0.08),
};
