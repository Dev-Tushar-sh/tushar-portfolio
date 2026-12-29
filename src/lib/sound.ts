import { useSyncExternalStore } from 'react';

/*
 * Every sound is made in the browser, so there are no audio files to load.
 * Sound is off until the visitor turns it on. The choice is remembered.
 */
const KEY = 'sound';
const read = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };

let on = read();
let ctx: AudioContext | null = null;
let master: GainNode, room: GainNode, hum: GainNode, hiss: AudioBuffer;
const listeners = new Set<() => void>();
const lastPlayed: Record<string, number> = {};

function build() {
  ctx = new AudioContext();
  const limit = ctx.createDynamicsCompressor();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(limit).connect(ctx.destination);

  hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const h = hiss.getChannelData(0);
  for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;

  // A long, soft echo that everything can be sent through.
  const tail = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = tail.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  const echo = ctx.createConvolver();
  echo.buffer = tail;
  room = ctx.createGain();
  room.gain.value = 0.5;
  room.connect(echo).connect(master);

  // The quiet hum of a ship: a low open chord under a slowly moving filter.
  hum = ctx.createGain();
  hum.gain.value = 0.028;
  const soft = ctx.createBiquadFilter(), sway = ctx.createOscillator(), depth = ctx.createGain();
  soft.type = 'lowpass';
  soft.frequency.value = 260;
  sway.frequency.value = 0.05;
  depth.gain.value = 120;
  sway.connect(depth).connect(soft.frequency);
  sway.start();
  [55, 82.6, 110.3, 164.6].forEach((f, i) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain();
    o.type = i > 1 ? 'triangle' : 'sawtooth';
    o.frequency.value = f;
    g.gain.value = i > 1 ? 0.5 : 0.32;
    o.connect(g).connect(soft);
    o.start();
  });
  soft.connect(hum).connect(master);
}

/** Start or stop the audio engine to match the setting and whether the tab is visible. */
function sync() {
  if (!on && !ctx) return;
  if (!ctx) build();
  const c = ctx!, active = on && !document.hidden;
  if (active) void c.resume();
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setTargetAtTime(active ? 0.8 : 0, c.currentTime, active ? 0.4 : 0.08);
  if (!active) setTimeout(() => { if (!on || document.hidden) void c.suspend(); }, 500);
}

interface Shape { at?: number; dur: number; gain: number; attack?: number; hold?: number; wet?: number }

function envelope({ at = 0, dur, gain, attack = 0.008, hold = 0, wet = 0.4 }: Shape) {
  const c = ctx!, t = c.currentTime + at, g = c.createGain(), send = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  if (hold) g.gain.exponentialRampToValueAtTime(gain * 0.6, t + attack + hold); // sinks slowly before it fades
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  send.gain.value = wet;
  g.connect(master);
  g.connect(send).connect(room);
  return { t, g };
}
function tone(freq: number, to: number, shape: Shape, type: OscillatorType = 'sine') {
  const { t, g } = envelope(shape), o = ctx!.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + shape.dur);
  o.connect(g);
  o.start(t);
  o.stop(t + shape.dur + 0.05);
}
function air(from: number, to: number, shape: Shape, q = 1, type: BiquadFilterType = 'bandpass') {
  const { t, g } = envelope(shape), n = ctx!.createBufferSource(), f = ctx!.createBiquadFilter();
  n.buffer = hiss;
  n.loop = true;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + shape.dur);
  n.connect(f).connect(g);
  n.start(t, Math.random());
  n.stop(t + shape.dur + 0.05);
}

let lastGrowl: GainNode | null = null;
/**
 * Something enormous turning over: low detuned notes that sink and tremble. They are driven hard, because
 * the overtones let small speakers suggest a depth they cannot play. Only one growls at a time.
 */
function growl() {
  const c = ctx!, dur = 6, { t, g } = envelope({ at: 0.03, dur, gain: 0.5, attack: 0.2, hold: 2.4, wet: 0.45 });
  lastGrowl?.gain.cancelScheduledValues(t);
  lastGrowl?.gain.setTargetAtTime(0, t, 0.15);
  lastGrowl = g;
  const drive = c.createWaveShaper(), dark = c.createBiquadFilter(), shake = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
  drive.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * 3));
  drive.oversample = '2x';
  dark.type = 'lowpass';
  dark.Q.value = 1.2;
  dark.frequency.setValueAtTime(520, t);
  dark.frequency.exponentialRampToValueAtTime(110, t + dur);
  shake.gain.value = 0.72;
  depth.gain.value = 0.28;
  lfo.frequency.setValueAtTime(9, t);
  lfo.frequency.exponentialRampToValueAtTime(2, t + dur);
  lfo.connect(depth).connect(shake.gain);
  for (const [from, to, level] of [[58, 29, 0.35], [58.8, 29.3, 0.35], [87, 43, 0.2]]) {
    const o = c.createOscillator(), v = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    v.gain.value = level;
    o.connect(v).connect(drive);
    o.start(t);
    o.stop(t + dur);
  }
  drive.connect(dark).connect(shake).connect(g);
  lfo.start(t);
  lfo.stop(t + dur);
}

/** A bolt: the sky tearing in a few quick snaps, then thunder tumbling away in uneven waves. */
function thunder(at: number, force: number) {
  for (let i = 0; i < 4; i++) air(5200 - i * 900, 700, { at: at + i * (0.03 + Math.random() * 0.05), dur: 0.12 + i * 0.07, gain: (0.5 - i * 0.07) * force, attack: 0.001, wet: 0.45 }, 0.6, 'lowpass');
  for (let i = 0; i < 4; i++) air(620 - i * 110, 130, { at: at + 0.09 + i * (0.3 + Math.random() * 0.16), dur: 0.9 + i * 0.2, gain: (0.6 - i * 0.12) * force, attack: 0.06, wet: 0.8 }, 0.7, 'lowpass');
}
/** Electricity: a harsh hiss chopped into random sparks that thin out. */
function crackle(at: number, dur: number, gain: number) {
  const c = ctx!, t = c.currentTime + at, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), send = c.createGain();
  const steps = Math.round(dur * 90);
  g.gain.value = 0;
  g.gain.setValueCurveAtTime(Float32Array.from({ length: steps }, (_, i) => (i === steps - 1 || Math.random() > 0.42 * (1 - i / steps) + 0.06 ? 0 : gain * (0.4 + Math.random() * 0.6) * (1 - i / steps))), t, dur);
  f.type = 'bandpass';
  f.frequency.value = 2900;
  f.Q.value = 0.8;
  n.buffer = hiss;
  n.loop = true;
  send.gain.value = 0.35;
  n.connect(f).connect(g).connect(master);
  g.connect(send).connect(room);
  n.start(t, Math.random());
  n.stop(t + dur + 0.05);
}
/** Hush the ship's hum for a while. */
function quietHum(seconds: number) {
  const t = ctx!.currentTime;
  hum.gain.cancelScheduledValues(t);
  hum.gain.setTargetAtTime(0.002, t, 0.12);
  hum.gain.setTargetAtTime(0.028, t + seconds, 1.2);
}

// A scale where any two notes sound good together.
const SCALE = [0, 3, 5, 7, 10];
const note = (n: number) => 293.66 * 2 ** (Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5] / 12);

const SOUNDS = {
  tick: () => tone(1500, 1200, { dur: 0.05, gain: 0.05, wet: 0.1 }),
  hello: () => [4, 7].forEach((n, i) => tone(note(n), note(n), { at: i * 0.11, dur: 0.5, gain: 0.1 })),
  whoosh: () => air(3200, 500, { dur: 0.75, gain: 0.16, attack: 0.09 }, 1.6),
  caught: () => {
    air(5200, 1500, { dur: 0.3, gain: 0.16 }, 0.8);
    [7, 9, 12].forEach((n, i) => tone(note(n), note(n), { at: 0.03 + i * 0.05, dur: 0.6, gain: 0.08, wet: 0.7 }));
  },
  /** A sun in the skill galaxy: each has its own note, over a low warm glow. */
  star: (n = 0) => {
    tone(note(n), note(n), { dur: 1.4, gain: 0.075, attack: 0.02, wet: 0.9 });
    tone(note(n) / 4, note(n) / 4, { dur: 1.1, gain: 0.12, attack: 0.03, wet: 0.5 }, 'triangle');
  },
  /** Flying into a region: a long rush that deepens, a soft arrival, then one note per sun. */
  constellation: (stars = 6) => {
    air(140, 900, { dur: 1.7, gain: 0.4, attack: 1, wet: 0.5 }, 0.7, 'lowpass');
    tone(48, 128, { dur: 1.7, gain: 0.3, attack: 1.1, wet: 0.4 }, 'triangle');
    tone(96, 36, { at: 1.35, dur: 2.2, gain: 0.5, attack: 0.03, wet: 0.7 });
    for (const f of [73.4, 110, 146.8]) tone(f, f, { at: 1.35, dur: 4, gain: 0.07, attack: 0.5, hold: 1, wet: 0.8 }, 'triangle');
    for (let i = 0; i < stars; i++) tone(note(i), note(i), { at: 1.4 + i * 0.09, dur: 1.5, gain: 0.045, wet: 1 });
  },
  open: () => { air(400, 2400, { dur: 0.35, gain: 0.08, attack: 0.15 }); tone(note(2), note(5), { dur: 0.45, gain: 0.07 }); },
  back: () => { air(1800, 350, { dur: 0.45, gain: 0.07, attack: 0.1 }); tone(note(4), note(1), { dur: 0.4, gain: 0.06 }); },
  done: () => [5, 7, 9].forEach((n, i) => tone(note(n), note(n), { at: i * 0.07, dur: 0.45, gain: 0.08 })),
  knock: () => { tone(150, 52, { dur: 0.4, gain: 0.4, wet: 0.5 }); air(900, 200, { dur: 0.22, gain: 0.2 }, 0.7, 'lowpass'); },
  /** Saturn: lightning strikes, the rings sound like a vast sheet of metal, and something wails in the storm. */
  rings: () => {
    crackle(0, 0.8, 0.6);
    thunder(0.02, 1);
    // Metal overtones do not line up, and each pair is slightly apart, so the ring shimmers.
    for (const [ratio, gain, dur] of [[1, 0.13, 6], [1.503, 0.1, 5.5], [2.01, 0.11, 5], [2.74, 0.08, 4.2], [3.76, 0.055, 3.4], [5.2, 0.03, 2.6], [6.9, 0.016, 2]]) {
      for (const apart of [1, 1.007]) tone(110 * ratio * apart, 108.5 * ratio * apart, { dur, gain, attack: 0.006, hold: dur * 0.25, wet: 0.8 });
    }
    // Two voices a rough half step apart, gliding down like Saturn's own radio noise.
    for (const [at, from, to] of [[0.5, 740, 290], [0.62, 786, 306], [2.5, 520, 880], [2.6, 551, 930]]) tone(from, to, { at, dur: 3.2, gain: 0.035, attack: 1.1, wet: 1 });
    crackle(1.5, 0.6, 0.4);
    thunder(1.55, 0.6);
    crackle(3, 0.7, 0.5);
    thunder(3.05, 0.8);
  },
  blackhole: () => {
    tone(150, 30, { dur: 1.2, gain: 0.9, attack: 0.004, wet: 0.5 }); // the hit
    air(420, 60, { dur: 0.9, gain: 0.6, attack: 0.005, wet: 0.6 }, 0.7, 'lowpass');
    growl();
    air(240, 45, { at: 0.1, dur: 5, gain: 0.7, attack: 0.5, hold: 1.6, wet: 0.4 }, 0.8, 'lowpass');
    quietHum(3.2); // it swallows the ship's hum for a moment, too
  },
  jump: () => {
    air(250, 5200, { dur: 1.1, gain: 0.2, attack: 0.75, wet: 0.5 }, 0.9);
    tone(70, 330, { dur: 1, gain: 0.16, attack: 0.7, wet: 0.4 }, 'triangle');
    [2, 4, 7].forEach((n, i) => tone(note(n), note(n), { at: 1.1 + i * 0.08, dur: 1.3, gain: 0.07, wet: 0.9 }));
  },
  rocket: () => {
    air(90, 900, { dur: 4, gain: 0.45, attack: 0.55, wet: 0.3 }, 0.5, 'lowpass');
    tone(42, 88, { dur: 3.8, gain: 0.35, attack: 0.5, wet: 0.2 }, 'triangle');
    air(700, 3600, { at: 0.5, dur: 3.2, gain: 0.06, attack: 1 }, 0.8);
  },
};

export function play(name: keyof typeof SOUNDS, n?: number) {
  if (!on || ctx?.state !== 'running') return;
  const now = performance.now();
  if (now - (lastPlayed[name] ?? -999) < (name === 'rings' ? 600 : 70)) return; // never stack the same sound
  lastPlayed[name] = now;
  SOUNDS[name](n);
}

function toggle() {
  on = !on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode: just don't remember */ }
  sync();
  listeners.forEach((l) => l());
  if (on) void ctx!.resume().then(() => play('hello'));
}

export function useSound() {
  const enabled = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => on);
  return [enabled, toggle] as const;
}

document.addEventListener('visibilitychange', sync);
// Browsers allow sound only after a click or key press, so a remembered "on" waits for one.
const wake = () => {
  if (on && ctx?.state !== 'running') sync();
};
window.addEventListener('pointerdown', wake);
window.addEventListener('keydown', wake);
