"use client";
/** Everything you can hear: the music, and a small voice for each thing you touch. Sound is off until asked for. */
import type * as ToneNS from "tone";
import { SOUNDTRACK } from "./config";

type ToneT = typeof ToneNS;

let Tone: ToneT | null = null;
let started = false;
let muted = true; // nothing can play until somebody taps; the way in turns it on (see Loader)
const listeners = new Set<(m: boolean) => void>();

let sfxBus: ToneNS.Volume;
let tick: ToneNS.Synth;
let knock: ToneNS.MembraneSynth;
let whooshN: ToneNS.NoiseSynth;
let whooshF: ToneNS.Filter;
let bell: ToneNS.FMSynth;
let riserN: ToneNS.NoiseSynth;
let riserF: ToneNS.Filter;
let pluck: ToneNS.Synth;
let keyN: ToneNS.NoiseSynth;
let wood: ToneNS.MembraneSynth;
let boom: ToneNS.MembraneSynth;
let drip: ToneNS.Synth;
let sweepF: ToneNS.Filter;
let sweepN: ToneNS.NoiseSynth;

/* ---------- the music ----------
 * Sixteen bars, 83 BPM, C minor, rendered to two files by tools/score. Playing them costs the page
 * nothing, so a busy frame can't make it stutter. The bed is always there; the top line comes in
 * with setIntensity. Each file has half a second spare at both ends, outside the loop points. */
const LOOP = 16 * 4 * 60 / 83, EDGE = 0.5, LOUD = 0.52;
let room: AudioContext | null = null, out: GainNode, tone: BiquadFilterNode, top: GainNode, ear: AnalyserNode, heard: Uint8Array<ArrayBuffer>, asleep = 0;

/**
 * An iPhone with its ring switch on silent also silences web audio, unless the page says it is
 * playing something. New versions let us say so; on older ones a silent <audio> tag does the same.
 */
let hush: HTMLAudioElement | null = null;
function claim(on: boolean) {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) { try { session.type = on ? "playback" : "auto"; } catch { /* leave it be */ } return; }
  if (!/iP(hone|ad|od)/.test(navigator.userAgent)) return;
  if (!hush) {
    const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) b.setUint8(at + i, s.charCodeAt(i)); };
    text(0, "RIFF"); b.setUint32(4, 36 + n, true); text(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); text(36, "data"); b.setUint32(40, n, true);
    for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
    hush = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: "audio/wav" }))); hush.loop = true; hush.setAttribute("playsinline", "");
  }
  if (on) void hush.play().catch(() => { /* the music still plays with the ringer on */ }); else hush.pause();
}

const FILES = SOUNDTRACK ? [SOUNDTRACK] : ["/audio/bed.mp3", "/audio/top.mp3"];
let score: Promise<AudioBuffer[]> | null = null;
/**
 * Fetch and unpack the music, and the code for the small sounds, before anybody has touched the page.
 * Unpacking a minute of sound takes a phone the best part of a second, which is a long time to
 * wait after a tap. An offline context may do it without a tap; only playing needs one.
 */
export function readyAudio() {
  score ??= Promise.all(FILES.map((n) => fetch(n).then((r) => r.arrayBuffer()).then((b) => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b))));
  score.catch(() => { score = null; });
  void import("tone").catch(() => { /* asked for again later */ });
}

function music() {
  room = new AudioContext();
  void room.resume();
  out = room.createGain(); out.gain.value = 0;
  ear = room.createAnalyser(); ear.fftSize = 256; heard = new Uint8Array(256);
  tone = room.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 2200; tone.Q.value = 0.3;
  top = room.createGain(); top.gain.value = 0.35;
  tone.connect(out); top.connect(out); out.connect(ear); out.connect(room.destination);
  readyAudio();
  void score!.then((parts) => {
    const at = room!.currentTime + 0.02;
    parts.forEach((buffer, k) => {
      const s = new AudioBufferSourceNode(room!, { buffer, loop: true });
      if (!SOUNDTRACK) { s.loopStart = EDGE; s.loopEnd = EDGE + LOOP; }
      s.connect(k ? top : tone); s.start(at, SOUNDTRACK ? 0 : EDGE);
    });
  }).catch(() => { /* no music, the rest still works */ });
}

/**
 * Call this from a click. The music is started there and then, inside the tap, because a phone won't
 * allow it any later; the small sounds are a bigger download and turn up when they turn up.
 */
export function startAudio() {
  if (started) {
    // the phone turned the last touch down as a reason to make noise; ask again with this one
    if (!muted) { if (room?.state === "suspended") void room.resume(); if (Tone && Tone.getContext().state !== "running") void Tone.start(); }
    return;
  }
  started = true;
  music();
  void voices().catch(() => { /* the music doesn't need them */ });
}

async function voices() {
  const T = await import("tone");
  void T.start();
  T.getContext().lookAhead = 0.03;
  const master = new T.Volume(-3).connect(new T.Limiter(-6).toDestination());

  // ---------- SFX: every interaction has its own voice ----------
  sfxBus = new T.Volume(1).connect(master);
  const sfxVerb = new T.Reverb({ decay: 2.2, wet: 0.25 }).connect(sfxBus);
  tick = new T.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.05 }, volume: -9 }).connect(sfxVerb);
  knock = new T.MembraneSynth({ pitchDecay: 0.02, octaves: 3, envelope: { attack: 0.001, decay: 0.25, sustain: 0 }, volume: -14 }).connect(sfxBus);
  whooshF = new T.Filter(700, "lowpass").connect(sfxBus);
  whooshN = new T.NoiseSynth({ noise: { type: "brown" }, envelope: { attack: 0.25, decay: 0.6, sustain: 0 }, volume: -13 }).connect(whooshF);
  bell = new T.FMSynth({ harmonicity: 3.01, modulationIndex: 12, envelope: { attack: 0.002, decay: 1.2, sustain: 0, release: 1 }, volume: -16 }).connect(sfxVerb);
  riserF = new T.Filter(200, "bandpass", -12).connect(sfxBus);
  riserN = new T.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 1.4, decay: 0.1, sustain: 0 }, volume: -25 }).connect(riserF);
  pluck = new T.Synth({ oscillator: { type: "triangle" }, envelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.2 }, volume: -14 }).connect(sfxVerb);
  keyN = new T.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.018, sustain: 0 }, volume: -15 }).connect(new T.Filter(3200, "highpass").connect(sfxBus));
  wood = new T.MembraneSynth({ pitchDecay: 0.008, octaves: 2, envelope: { attack: 0.001, decay: 0.07, sustain: 0 }, volume: -14 }).connect(sfxBus);
  boom = new T.MembraneSynth({ pitchDecay: 0.3, octaves: 8, envelope: { attack: 0.001, decay: 1.6, sustain: 0 }, volume: -2 }).connect(sfxVerb);
  drip = new T.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.05 }, volume: -18 }).connect(sfxVerb);
  sweepF = new T.Filter(400, "lowpass", -24).connect(sfxBus);
  sweepN = new T.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.05, decay: 0.5, sustain: 0 }, volume: -5 }).connect(sweepF);
  Tone = T;
  if (muted) void (T.getContext().rawContext as AudioContext).suspend();
}

/** 0..1: how much of the top line is in, and how open the bed sounds */
export function setIntensity(x: number) {
  if (!room) return;
  const v = Math.max(0, Math.min(1, x)), t = room.currentTime;
  top.gain.setTargetAtTime(v < 0.15 ? 0 : 0.25 + v * 0.75, t, 0.9);
  tone.frequency.setTargetAtTime(1800 + v * 6000, t, 0.9);
}

const lastT = new Map<object, number>();
const at = (synth: object) => {
  const t = Math.max(Tone!.now() + 0.005, (lastT.get(synth) ?? 0) + 0.012);
  lastT.set(synth, t);
  return t;
};
const safe = (f: () => void) => {
  if (!Tone || !started || muted) return;
  try { f(); } catch { /* overlapping triggers are fine to drop */ }
};
let brushed = 0;
const PENTA = [1046.5, 1174.7, 1396.9, 1568, 1760, 2093];
export const sfx = {
  /** hover over anything interactive */
  hover: () => safe(() => { const n = performance.now(); if (n - brushed < 90) return; brushed = n; tick.triggerAttackRelease(PENTA[Math.floor(Math.random() * PENTA.length)], "64n", at(tick), 0.4); }),
  /** a finger going down on something that will answer */
  tap: () => safe(() => { wood.triggerAttackRelease("B4", "64n", at(wood), 0.45); tick.triggerAttackRelease(3100, "64n", at(tick), 0.12); }),
  /** one tooth of the ratchet as the page is pulled */
  notch: () => safe(() => tick.triggerAttackRelease(1250 + Math.random() * 160, "64n", at(tick), 0.14)),
  tick: () => safe(() => tick.triggerAttackRelease(1800 + Math.random() * 400, "64n", at(tick), 0.35)),
  /** button / link press */
  click: () => safe(() => pluck.triggerAttackRelease(["C4", "Eb4", "G4", "Bb4"][Math.floor(Math.random() * 4)], "8n", at(pluck))),
  /** one week of the tape going by: the busier it was, the higher it rings */
  week: (n: number) => safe(() => pluck.triggerAttackRelease(["C4", "Eb4", "G4", "Bb4", "C5", "Eb5", "G5"][Math.min(6, Math.floor(Math.sqrt(n) * 1.3))], "8n", at(pluck), 0.4 + Math.min(0.6, n / 30))),
  knock: (strength = 0.5, hue = 0) => safe(() => knock.triggerAttackRelease(["C2", "Eb2", "G2", "Bb2", "C3", "D3"][hue % 6], "16n", at(knock), 0.3 + strength * 0.7)),
  whoosh: () => safe(() => whooshN.triggerAttackRelease("2n", at(whooshN))),
  bell: (i = 0) => safe(() => bell.triggerAttackRelease(["C5", "Eb5", "G5", "Bb5", "D6"][i % 5], "8n", at(bell))),
  riser: () => safe(() => { const n = Tone!.now(); riserF.frequency.cancelScheduledValues(n); riserF.frequency.setValueAtTime(200, n); riserF.frequency.exponentialRampToValueAtTime(6000, n + 1.5); riserN.triggerAttackRelease(1.5, at(riserN)); }),
  /** a case file opening: filter sweep up + chord */
  open: () => safe(() => {
    const n = Tone!.now(); sweepF.frequency.cancelScheduledValues(n); sweepF.frequency.setValueAtTime(300, n); sweepF.frequency.exponentialRampToValueAtTime(5000, n + 0.45);
    sweepN.triggerAttackRelease(0.5, at(sweepN));
    ["C5", "G5", "D6"].forEach((m, i) => bell.triggerAttackRelease(m, "16n", at(bell) + i * 0.06, 0.5));
  }),
  close: () => safe(() => {
    const n = Tone!.now(); sweepF.frequency.cancelScheduledValues(n); sweepF.frequency.setValueAtTime(4000, n); sweepF.frequency.exponentialRampToValueAtTime(250, n + 0.4);
    sweepN.triggerAttackRelease(0.4, at(sweepN));
  }),
  /** keyboard clatter while an agent types */
  key: () => safe(() => keyN.triggerAttackRelease("64n", at(keyN), 0.4 + Math.random() * 0.6)),
  /** an agent cursor clicking */
  cursor: (i = 0) => safe(() => wood.triggerAttackRelease(["G4", "C5", "E5", "A4"][i % 4], "32n", at(wood))),
  /* the wall: paper arriving, a pin going in, thread pulled tight, a rubber stamp, a pen */
  paper: () => safe(() => { const n = Tone!.now(); sweepF.frequency.cancelScheduledValues(n); sweepF.frequency.setValueAtTime(3400, n); sweepF.frequency.exponentialRampToValueAtTime(700, n + 0.2); sweepN.triggerAttackRelease(0.1, at(sweepN), 1); }),
  pin: () => safe(() => { wood.triggerAttackRelease("E3", "32n", at(wood), 0.65); tick.triggerAttackRelease(2600, "64n", at(tick), 0.12); }),
  string: (i = 0) => safe(() => { const t = at(pluck), f = [196, 233.1, 261.6, 311.1, 392, 349.2][i % 6]; pluck.triggerAttackRelease(f * 1.03, "8n", t, 0.8); pluck.frequency.exponentialRampToValueAtTime(f, t + 0.07); }),
  stamp: () => safe(() => knock.triggerAttackRelease("G1", "16n", at(knock), 0.85)),
  pen: () => safe(() => { const n = Tone!.now(); sweepF.frequency.cancelScheduledValues(n); sweepF.frequency.setValueAtTime(2200 + Math.random() * 1800, n); sweepN.triggerAttackRelease(0.04, at(sweepN), 0.5); }),
  /** big reveal hit */
  boom: () => safe(() => boom.triggerAttackRelease("C1", "2n", at(boom))),
  /** liquid drip for the hero melt */
  drip: () => safe(() => { const t = at(drip); drip.triggerAttackRelease(900 + Math.random() * 500, "32n", t); drip.frequency.exponentialRampToValueAtTime(300, t + 0.1); }),
  /** sparkle when something turns to dust */
  dust: () => safe(() => { const t = at(bell); ["D6", "G6", "C7"].forEach((m, i) => bell.triggerAttackRelease(m, "32n", t + i * 0.05, 0.25)); }),
};

export function level(): number {
  if (!room) return 0;
  ear.getByteTimeDomainData(heard);
  let s = 0;
  for (let i = 0; i < heard.length; i++) s += Math.abs(heard[i] - 128);
  return s / heard.length / 128;
}

export function toggleMute() {
  muted = !muted;
  claim(!muted);
  if (room) {
    clearTimeout(asleep);
    if (!muted) void room.resume();
    out.gain.cancelScheduledValues(room.currentTime);
    out.gain.setTargetAtTime(muted ? 0 : LOUD, room.currentTime, muted ? 0.12 : 0.16);
    // once it has faded, stop the audio thread as well
    if (muted) asleep = window.setTimeout(() => { void room!.suspend(); }, 900);
  }
  const raw = Tone?.getContext().rawContext as AudioContext | undefined;
  if (raw) void (muted ? raw.suspend() : raw.resume());
  listeners.forEach((l) => l(muted));
  return muted;
}
/** The site is meant to be heard: this is what the way in calls. Muting it afterwards is one tap. */
export function soundOn() { startAudio(); if (muted) toggleMute(); }
/** Whether the browser is letting us be heard yet. */
export const audible = () => room?.state === "running";
export const isMuted = () => muted;
export function onMute(f: (m: boolean) => void) { listeners.add(f); return () => { listeners.delete(f); }; }

if (typeof document !== "undefined") {
  // nobody wants a tab in the background, or a phone in a pocket, to keep playing
  document.addEventListener("visibilitychange", () => { if (!room || muted) return; void (document.hidden ? room.suspend() : room.resume()); if (hush) { if (document.hidden) hush.pause(); else void hush.play().catch(() => {}); } });
  // a phone call or another app can stop the sound; the next tap brings it back
  document.addEventListener("click", () => {
    if (muted) return;
    for (const c of [room, Tone?.getContext().rawContext as AudioContext | undefined]) if (c && c.state !== "running") void c.resume();
  });
}
