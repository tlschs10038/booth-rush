/* Booth Rush — audio.
   Everything is synthesised with WebAudio: no files to load, no licence to worry
   about, and it survives a booth laptop with no asset pipeline. */

let ctx = null;
let master = null;
let enabled = true;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.35;
  master.connect(ctx.destination);
  return ctx;
}

export function unlock() {
  const c = ensure();
  if (c && c.state === "suspended") c.resume();
}

export function setEnabled(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.35 : 0;
  return enabled;
}
export function isEnabled() { return enabled; }

function blip({ freq = 440, dur = 0.12, type = "square", gain = 0.5, glide = 0, delay = 0 } = {}) {
  if (!enabled) return;
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + glide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur = 0.18, gain = 0.3, filterFreq = 900) {
  if (!enabled) return;
  const c = ensure();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start();
}

export const sfx = {
  hit(combo = 0) {
    const base = 520 + Math.min(600, combo * 26);
    blip({ freq: base, dur: 0.075, type: "square", gain: 0.28 });
    blip({ freq: base * 1.5, dur: 0.05, type: "triangle", gain: 0.16, delay: 0.02 });
  },
  perfect(combo = 0) {
    const base = 700 + Math.min(700, combo * 30);
    blip({ freq: base, dur: 0.09, type: "triangle", gain: 0.34 });
    blip({ freq: base * 2, dur: 0.11, type: "sine", gain: 0.22, delay: 0.03 });
    noise(0.06, 0.08, 2800);
  },
  miss() {
    blip({ freq: 210, dur: 0.22, type: "sawtooth", gain: 0.3, glide: -120 });
    noise(0.16, 0.18, 700);
  },
  rush() {
    blip({ freq: 320, dur: 0.16, type: "square", gain: 0.22, glide: 640 });
    blip({ freq: 480, dur: 0.2, type: "triangle", gain: 0.2, glide: 520, delay: 0.08 });
  },
  tick() { blip({ freq: 880, dur: 0.05, type: "sine", gain: 0.12 }); },
  over() {
    blip({ freq: 420, dur: 0.5, type: "triangle", gain: 0.28, glide: -260 });
    blip({ freq: 210, dur: 0.7, type: "sine", gain: 0.2, glide: -120, delay: 0.1 });
  },
  start() {
    blip({ freq: 300, dur: 0.1, type: "square", gain: 0.2 });
    blip({ freq: 600, dur: 0.14, type: "square", gain: 0.2, delay: 0.1 });
  },
};
