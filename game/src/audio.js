// Seasonfall Duel — synthesized sound: no audio files, only WebAudio tones.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type = 'sine', volume = 0.16) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(volume, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.02);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const sfx = {
  pick() { tone(660, 0, 0.08, 'triangle', 0.1); },
  play() { tone(392, 0, 0.14, 'triangle'); tone(587, 0.07, 0.18, 'triangle'); },
  harmony() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.22, 'sine', 0.14)); },
  trick() { tone(880, 0, 0.12, 'sine', 0.12); tone(1175, 0.08, 0.2, 'sine', 0.1); },
  clash() { tone(140, 0, 0.22, 'sawtooth', 0.12); tone(98, 0.05, 0.3, 'square', 0.08); },
  hurt() { tone(220, 0, 0.2, 'sawtooth', 0.12); tone(165, 0.1, 0.26, 'sawtooth', 0.1); },
  heal() { [440, 554, 659].forEach((f, i) => tone(f, i * 0.09, 0.24, 'sine', 0.11)); },
  fall() { tone(330, 0, 0.3, 'triangle', 0.13); tone(196, 0.14, 0.4, 'triangle', 0.13); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, 'triangle', 0.16)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.42, 'triangle', 0.15)); },
  turn() { tone(494, 0, 0.1, 'sine', 0.09); },
};
