// audio.js — synthesized candle-room sounds: clicks, dial ticks, lock thunks, one chime.
// No audio files, no network: every sound is an oscillator with an envelope.
let context = null;
function ensureContext() {
  if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
  if (context.state === 'suspended') context.resume();
  return context;
}
function tone(frequency, seconds, type = 'sine', gain = 0.12, slideTo = null) {
  try {
    const ctx = ensureContext(), osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = type; osc.frequency.value = frequency;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + seconds);
  } catch { /* sound is decoration; never break the room */ }
}
export const sounds = {
  hoverTick: () => tone(1400, 0.03, 'sine', 0.015),
  click: () => tone(620, 0.07, 'triangle', 0.08, 340),
  pickup: () => { tone(880, 0.12, 'sine', 0.1); setTimeout(() => tone(1320, 0.16, 'sine', 0.09), 70); },
  dialTick: () => tone(2100, 0.04, 'square', 0.03),
  keyBeep: () => tone(980, 0.08, 'sine', 0.07),
  wrongCode: () => tone(160, 0.35, 'sawtooth', 0.09, 90),
  lockOpen: () => { tone(240, 0.14, 'triangle', 0.14, 120); setTimeout(() => tone(1560, 0.22, 'sine', 0.1), 110); },
  doorCreak: () => tone(110, 0.9, 'sawtooth', 0.05, 210),
  clockChime: () => { tone(1046, 0.7, 'sine', 0.1); setTimeout(() => tone(784, 0.9, 'sine', 0.1), 260); },
  bell: (step) => { const f = [523, 659, 784][step] || 523; tone(f, 0.9, 'sine', 0.14); tone(f * 2.76, 0.4, 'sine', 0.04); },
  matchStrike: () => tone(2600, 0.18, 'square', 0.04, 700),
  candleOut: () => tone(420, 1.1, 'sine', 0.08, 60),
};
