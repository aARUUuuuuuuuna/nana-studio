/**
 * Tactile WebAudio Synthesizer for NANA's Darkroom Physics Playground & Art Toys
 * Zero external audio files — instant latency, graceful unlock on first user interaction.
 */

let audioCtx = null;
let muted = false;
let rainNodes = null;

function ensureCtx() {
  if (muted) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setAudioMuted(flag) {
  muted = Boolean(flag);
  if (muted) stopNightRain();
}

export function isAudioMuted() {
  return muted;
}

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export function playChime(step = 0, gainPeak = 0.08) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freq = PENTATONIC[Math.abs(step) % PENTATONIC.length];
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.58);
}

export function playMusicBoxArp() {
  [0, 2, 4, 5].forEach((n, idx) => {
    setTimeout(() => playChime(n, 0.065), idx * 75);
  });
}

export function playGlassPing(intensity = 0.6) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 1320 + Math.random() * 420;
  [1, 2.02].forEach((mult, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base * mult, now);
    const peak = Math.min(0.085, 0.03 + intensity * 0.05) * (i === 0 ? 1 : 0.35);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  });
}

export function playChromeClank(intensity = 0.6) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(680 + Math.random() * 240, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
  const peak = Math.min(0.09, 0.025 + intensity * 0.055);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playCatBoop() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(560, now);
  osc.frequency.exponentialRampToValueAtTime(890, now + 0.09);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.22);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.085, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

export function playWindowKnock(intensity = 0.8) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(195 + Math.random() * 35, now);
  osc.frequency.exponentialRampToValueAtTime(72, now + 0.085);
  const peak = Math.min(0.14, 0.05 + intensity * 0.08);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playBubble() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.065, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.14);
}

export function playZeroGWhoosh(toZeroG = true) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(toZeroG ? 240 : 520, now);
  osc.frequency.exponentialRampToValueAtTime(toZeroG ? 620 : 190, now + 0.34);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.07, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.4);
}

export function toggleNightRain() {
  if (rainNodes) {
    stopNightRain();
    return false;
  }
  const ctx = ensureCtx();
  if (!ctx) return false;
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.03) * 0.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 820;
  filter.Q.value = 0.65;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.065, ctx.currentTime + 0.4);

  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  rainNodes = { src, gain };
  return true;
}

export function stopNightRain() {
  if (!rainNodes) return;
  try {
    rainNodes.src.stop();
  } catch {}
  rainNodes = null;
}
