// Tiny synthesized sound effects for NOVA SALVAGE: every blip is built
// with the Web Audio API at play time, so the game ships no audio files
// and makes no network request. The context is created on the first
// player gesture (browsers block audio before one) and stays muted when
// the player presses M.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

/** Call from any player gesture so later effects have a context. */
export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') void c.resume();
}

/** Toggle the mute flag; returns the new state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t0);
}

/** The tether bolt leaves the skiff. */
export function sfxFire() {
  tone(880, 0.09, 'square', 0.05, 320);
}

/** A core is reeled in; pitch climbs with the combo multiplier. */
export function sfxCollect(multiplier) {
  const base = 520 + multiplier * 90;
  tone(base, 0.12, 'sine', 0.09);
  tone(base * 1.5, 0.16, 'sine', 0.07);
}

/** Hull lost: a low thud plus a burst of noise. */
export function sfxHit() {
  tone(160, 0.3, 'sawtooth', 0.12, 45);
  noise(0.25, 0.16, 900);
}

/** A debris rock grazed past without touching: a soft tick. */
export function sfxNearMiss() {
  tone(1320, 0.06, 'triangle', 0.05);
}

/** A wave is cleared: a short rising fanfare. */
export function sfxWaveClear() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(f, 0.18, 'triangle', 0.08), i * 90);
  });
}

/** Game over: a slow descending line. */
export function sfxGameOver() {
  [392, 330, 262, 196].forEach((f, i) => {
    setTimeout(() => tone(f, 0.32, 'sawtooth', 0.06), i * 170);
  });
}
