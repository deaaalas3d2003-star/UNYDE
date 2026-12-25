/**
 * Interface sounds: off until the visitor turns them on (the speaker
 * button in the navigation), and remembered in localStorage. Every sound
 * is made here with the Web Audio API, so there are no audio files: a
 * soft click when something is pressed, a short breath of air when the
 * page changes, a tick when a film changes in the reels.
 * Plain DOM: the static preview reuses it.
 */
export type Sound = "click" | "whoosh" | "tick";
const KEY = "deaa-sound";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let last = 0;

export function soundOn() {
  return document.documentElement.hasAttribute("data-uisound");
}

export function setSound(on: boolean) {
  document.documentElement.toggleAttribute("data-uisound", on);
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  if (on) play("click");
}

function audio() {
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function envelope(a: AudioContext, peak: number, attack: number, release: number) {
  const g = a.createGain();
  const t = a.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  g.connect(a.destination);
  return g;
}

function tone(a: AudioContext, type: OscillatorType, from: number, to: number, peak: number, ms: number) {
  const o = a.createOscillator();
  const t = a.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  o.connect(envelope(a, peak, 0.004, ms / 1000));
  o.start(t);
  o.stop(t + ms / 1000 + 0.05);
}

function whoosh(a: AudioContext) {
  if (!noise) {
    noise = a.createBuffer(1, Math.floor(a.sampleRate * 0.6), a.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource();
  src.buffer = noise;
  const band = a.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 1.4;
  const t = a.currentTime;
  band.frequency.setValueAtTime(380, t);
  band.frequency.exponentialRampToValueAtTime(2200, t + 0.22);
  band.frequency.exponentialRampToValueAtTime(600, t + 0.5);
  src.connect(band);
  band.connect(envelope(a, 0.05, 0.16, 0.34));
  src.start(t);
  src.stop(t + 0.55);
}

export function play(kind: Sound) {
  if (!soundOn()) return;
  const now = performance.now();
  if (kind !== "whoosh" && now - last < 60) return;
  last = now;
  const a = audio();
  if (!a) return;
  if (kind === "click") tone(a, "sine", 1700, 700, 0.045, 45);
  else if (kind === "tick") tone(a, "triangle", 2600, 1800, 0.02, 30);
  else whoosh(a);
}
