// Tiny synthesized sound: no audio files, just oscillators shaped by hand.
// Created lazily on the first user gesture so browsers allow it.

let context = null;

function ensureContext(state) {
  if (state.muted) return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(state, freq, seconds, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ctx = ensureContext(state);
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noise(state, seconds, gain = 0.08, delay = 0) {
  const ctx = ensureContext(state);
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

export const sounds = {
  unlock(state) { ensureContext(state); },
  ambient(state) {
    // Water lapping and dusk crickets, only once audio is already running.
    if (!context || context.state !== 'running' || state.muted) return;
    noise(state, 1.1, 0.018);
    if (Math.random() < 0.75) {
      for (let i = 0; i < 3; i += 1) tone(state, 4200 + Math.random() * 500, 0.07, 'sine', 0.012, null, 0.25 + i * 0.16);
    }
  },
  perfect(state) { tone(state, 1319, 0.16, 'triangle', 0.13); tone(state, 1760, 0.24, 'triangle', 0.12, null, 0.08); },
  leap(state) { noise(state, 0.4, 0.12); tone(state, 420, 0.3, 'sine', 0.05, 900); },
  depth(state) { tone(state, 660, 0.08, 'sine', 0.05, 520); },
  cast(state) { noise(state, 0.25, 0.05); tone(state, 520, 0.3, 'sine', 0.04, 180); },
  splash(state) { noise(state, 0.35, 0.1); },
  nibble(state) { tone(state, 880, 0.09, 'sine', 0.06); },
  bite(state) { tone(state, 1180, 0.16, 'triangle', 0.14); tone(state, 1560, 0.2, 'triangle', 0.12, null, 0.09); },
  hook(state) { tone(state, 300, 0.18, 'triangle', 0.14, 640); noise(state, 0.2, 0.09); },
  reelClick(state) { tone(state, 1900, 0.03, 'square', 0.02); },
  snap(state) { tone(state, 1400, 0.22, 'sawtooth', 0.1, 220); },
  escape(state) { tone(state, 620, 0.35, 'sine', 0.1, 240); noise(state, 0.3, 0.07); },
  catchJingle(state, rare) {
    const notes = rare ? [659, 784, 988, 1319] : [523, 659, 784];
    notes.forEach((freq, i) => tone(state, freq, 0.32, 'triangle', 0.12, null, i * 0.11));
  },
  coin(state) { tone(state, 1568, 0.12, 'square', 0.05); tone(state, 2093, 0.22, 'square', 0.05, null, 0.08); },
  buy(state) { tone(state, 784, 0.14, 'triangle', 0.1); tone(state, 1047, 0.2, 'triangle', 0.1, null, 0.09); },
  denied(state) { tone(state, 220, 0.2, 'square', 0.06, 180); },
};
