// audio.js — tiny WebAudio synth for Kettle & Cinders.
// No audio files: every clink, splash and kettle-whistle is oscillators
// and filtered noise, created on first user gesture. M toggles mute.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
  return muted;
}
export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 1200, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  play() { tone(520, 0.12, 'triangle', 0.1, 780); noise(0.08, 0.04, 2400); },
  hit() { noise(0.14, 0.14, 700); tone(160, 0.16, 'square', 0.07, 70); },
  bigHit() { noise(0.25, 0.18, 500); tone(110, 0.3, 'square', 0.1, 45); },
  block() { tone(300, 0.1, 'triangle', 0.1, 420); tone(610, 0.14, 'sine', 0.06, null, 0.03); },
  draw() { noise(0.07, 0.05, 3200); },
  coin() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.16, 'square', 0.05, null, 0.07); },
  heal() { tone(523, 0.18, 'sine', 0.09); tone(659, 0.18, 'sine', 0.09, null, 0.1); tone(784, 0.26, 'sine', 0.09, null, 0.2); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.09, 110); },
  burn() { noise(0.3, 0.1, 900); tone(90, 0.3, 'sawtooth', 0.05, 60); },
  power() { tone(440, 0.2, 'triangle', 0.1, 880); tone(880, 0.3, 'sine', 0.08, null, 0.12); },
  click() { tone(700, 0.05, 'triangle', 0.06); },
  error() { tone(180, 0.15, 'square', 0.07, 140); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)); },
  whistle() { tone(1400, 0.35, 'sine', 0.07, 2100); },
};
