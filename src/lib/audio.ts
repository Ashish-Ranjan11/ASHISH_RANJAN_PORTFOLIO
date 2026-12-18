"use client";
/**
 * Original generative score: 83 BPM, C minor, hazy psychedelic pop feel.
 * Everything is synthesised live with Tone.js: no samples, no licensed audio.
 */
import type * as ToneNS from "tone";
import { SOUNDTRACK } from "./config";

type ToneT = typeof ToneNS;

let Tone: ToneT | null = null;
let started = false;
let muted = true; // sound starts off; the visitor turns it on
const listeners = new Set<(m: boolean) => void>();

let padFilter: ToneNS.Filter;
let hatVol: ToneNS.Volume;
let leadVol: ToneNS.Volume;
let master: ToneNS.Volume;
let sfxBus: ToneNS.Volume;
let tick: ToneNS.Synth;
let knock: ToneNS.MembraneSynth;
let whooshN: ToneNS.NoiseSynth;
let whooshF: ToneNS.AutoFilter;
let bell: ToneNS.FMSynth;
let riserN: ToneNS.NoiseSynth;
let riserF: ToneNS.Filter;
let analyser: ToneNS.Analyser;
let pluck: ToneNS.PluckSynth;
let keyN: ToneNS.NoiseSynth;
let wood: ToneNS.MembraneSynth;
let boom: ToneNS.MembraneSynth;
let drip: ToneNS.Synth;
let sweepF: ToneNS.Filter;
let sweepN: ToneNS.NoiseSynth;
let windVol: ToneNS.Volume;
let holdOsc: ToneNS.Oscillator | null = null;
let holdVol: ToneNS.Volume | null = null;
let usingFile = false;

const CHORDS = [
  ["C3", "Eb3", "G3", "Bb3", "D4"], // Cm9
  ["Ab2", "C3", "Eb3", "G3", "Bb3"], // Abmaj7(9)
  ["F2", "Ab3", "C4", "Eb4", "G4"], // Fm9
  ["G2", "C3", "D3", "F3", "Bb3"], // G7sus4 (b9 colour via Bb)
];
const BASS = [
  ["C2", "C2", "G1", "Bb1"],
  ["Ab1", "Ab1", "Eb2", "G1"],
  ["F1", "F1", "C2", "Eb2"],
  ["G1", "G1", "D2", "F2"],
];
const LEAD = ["G4", "Bb4", "C5", "D5", "Eb5", "D5", "Bb4", "G4", "F4", "G4", "C5", "Bb4"];

export async function startAudio() {
  if (started) return;
  started = true;
  Tone = await import("tone");
  const T = Tone;
  await T.start();
  T.getTransport().bpm.value = 83;
  T.getTransport().swing = 0.12;
  T.getTransport().swingSubdivision = "16n";

  master = new T.Volume(-8).toDestination();
  analyser = new T.Analyser("waveform", 64);
  master.connect(analyser);
  const verb = new T.Reverb({ decay: 5, wet: 0.35 }).connect(master);
  const tape = new T.Chorus({ frequency: 0.6, delayTime: 4, depth: 0.6, wet: 0.5 }).connect(verb).start();

  // Pad: warm detuned saws through a slow phaser: the "hazy" layer
  padFilter = new T.Filter(320, "lowpass", -24).connect(tape);
  const phaser = new T.Phaser({ frequency: 0.25, octaves: 4, baseFrequency: 350, wet: 0.7 }).connect(padFilter);
  const pad = new T.PolySynth(T.Synth, {
    oscillator: { type: "fatsawtooth", count: 3, spread: 28 },
    envelope: { attack: 0.6, decay: 0.4, sustain: 0.7, release: 2.4 },
    volume: -20,
  }).connect(phaser);
  pad.maxPolyphony = 12;
  padFilter.frequency.rampTo(2600, 12, T.now() + 0.5); // the slow 12s build
  holdVol = new T.Volume(-60).connect(master);
  holdOsc = new T.Oscillator({ type: "sawtooth", frequency: 80 }).connect(new T.Filter(900, "lowpass").connect(holdVol)).start();

  const bass = new T.MonoSynth({
    oscillator: { type: "triangle" },
    filter: { Q: 2, type: "lowpass" },
    filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.3, baseFrequency: 120, octaves: 2.5 },
    envelope: { attack: 0.01, decay: 0.3, sustain: 0.5, release: 0.4 },
    volume: -11,
  }).connect(new T.Volume(0).connect(master));

  // Drums: soft, lazy, a bit lo-fi
  const drumBus = new T.Filter(5200, "lowpass").connect(new T.Volume(-4).connect(verb));
  const kick = new T.MembraneSynth({ pitchDecay: 0.05, octaves: 6, envelope: { attack: 0.001, decay: 0.5, sustain: 0 }, volume: -6 }).connect(drumBus);
  const snare = new T.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.002, decay: 0.22, sustain: 0 }, volume: -16 }).connect(drumBus);
  hatVol = new T.Volume(-60).connect(drumBus);
  const hat = new T.MetalSynth({ envelope: { attack: 0.001, decay: 0.06, release: 0.01 }, harmonicity: 5.1, modulationIndex: 32, resonance: 6000, octaves: 1.2, volume: -26 }).connect(hatVol);
  hat.frequency.value = 220;

  leadVol = new T.Volume(-60).connect(new T.FeedbackDelay("8n.", 0.35).connect(verb));
  const lead = new T.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.03, decay: 0.3, sustain: 0.2, release: 1.2 }, volume: -14 }).connect(leadVol);

  // a soundtrack file the owner has the rights to (public/audio/soundtrack.mp3) replaces the generated score
  if (SOUNDTRACK) {
    try {
      const player = new T.Player({ url: SOUNDTRACK, loop: true, fadeIn: 2.5, volume: -10 }).connect(master);
      await T.loaded();
      player.start();
      usingFile = true;
    } catch { /* file missing or unreadable: generated score */ }
  }

  let bar = 0;
  if (!usingFile) new T.Loop((time) => { try {
    const c = bar % 4;
    pad.triggerAttackRelease(CHORDS[c], "1m", time, 0.5);
    BASS[c].forEach((n, i) => bass.triggerAttackRelease(n, i % 2 ? "8n" : "4n", time + i * T.Time("4n").toSeconds(), 0.8));
    if (bar >= 4) {
      kick.triggerAttackRelease("C1", "8n", time);
      kick.triggerAttackRelease("C1", "8n", time + T.Time("4n").toSeconds() * 2.5);
      snare.triggerAttackRelease("16n", time + T.Time("4n").toSeconds());
      snare.triggerAttackRelease("16n", time + T.Time("4n").toSeconds() * 3);
    }
  } catch { /* late tick after a stalled frame: skip it */ }
    bar++;
  }, "1m").start(0);

  if (!usingFile) new T.Loop((time) => { try { hat.triggerAttackRelease("32n", time, 0.4 + Math.random() * 0.4); } catch {} }, "8n").start("4m");

  let li = 0;
  if (!usingFile) new T.Loop((time) => {
    try { if (Math.random() < 0.55) lead.triggerAttackRelease(LEAD[li % LEAD.length], "8n", time, 0.5); } catch {}
    li++;
  }, "4n").start("8m");

  // ---------- SFX: every interaction has its own voice ----------
  sfxBus = new T.Volume(-6).connect(master);
  const sfxVerb = new T.Reverb({ decay: 2.2, wet: 0.25 }).connect(sfxBus);
  tick = new T.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.05 }, volume: -16 }).connect(sfxVerb);
  knock = new T.MembraneSynth({ pitchDecay: 0.02, octaves: 3, envelope: { attack: 0.001, decay: 0.25, sustain: 0 }, volume: -10 }).connect(sfxBus);
  whooshF = new T.AutoFilter({ frequency: 1.2, baseFrequency: 200, octaves: 5 }).connect(sfxBus).start();
  whooshN = new T.NoiseSynth({ noise: { type: "brown" }, envelope: { attack: 0.25, decay: 0.6, sustain: 0 }, volume: -8 }).connect(whooshF);
  bell = new T.FMSynth({ harmonicity: 3.01, modulationIndex: 12, envelope: { attack: 0.002, decay: 1.2, sustain: 0, release: 1 }, volume: -16 }).connect(sfxVerb);
  riserF = new T.Filter(200, "bandpass", -12).connect(sfxBus);
  riserN = new T.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 1.4, decay: 0.1, sustain: 0 }, volume: -14 }).connect(riserF);
  pluck = new T.PluckSynth({ attackNoise: 1.2, dampening: 3800, resonance: 0.9, volume: -6 }).connect(sfxVerb);
  keyN = new T.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.018, sustain: 0 }, volume: -20 }).connect(new T.Filter(3200, "highpass").connect(sfxBus));
  wood = new T.MembraneSynth({ pitchDecay: 0.008, octaves: 2, envelope: { attack: 0.001, decay: 0.07, sustain: 0 }, volume: -12 }).connect(sfxBus);
  boom = new T.MembraneSynth({ pitchDecay: 0.3, octaves: 8, envelope: { attack: 0.001, decay: 1.6, sustain: 0 }, volume: -2 }).connect(sfxVerb);
  drip = new T.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.05 }, volume: -18 }).connect(sfxVerb);
  sweepF = new T.Filter(400, "lowpass", -24).connect(sfxBus);
  sweepN = new T.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.05, decay: 0.5, sustain: 0 }, volume: -10 }).connect(sweepF);
  // scroll wind: always running, volume follows scroll velocity
  windVol = new T.Volume(-60).connect(sfxBus);
  const windF = new T.AutoFilter({ frequency: 0.15, baseFrequency: 300, octaves: 3 }).connect(windVol).start();
  new T.Noise("pink").connect(windF).start();

  T.getTransport().start("+0.1");
  if (muted) T.getDestination().mute = true;
}

/** 0..1: how intense the score is (drives hats, lead, filter brightness) */
export function setIntensity(x: number) {
  if (!Tone || !started) return;
  const v = Math.max(0, Math.min(1, x));
  hatVol.volume.rampTo(v < 0.15 ? -60 : -14 + v * 8, 1.5);
  leadVol.volume.rampTo(v < 0.45 ? -60 : -6 + v * 4, 2);
  padFilter.frequency.rampTo(1400 + v * 2400, 2);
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
const PENTA = [1046.5, 1174.7, 1396.9, 1568, 1760, 2093];
export const sfx = {
  /** hover over anything interactive */
  hover: () => safe(() => tick.triggerAttackRelease(PENTA[Math.floor(Math.random() * PENTA.length)], "64n", at(tick), 0.6)),
  tick: () => safe(() => tick.triggerAttackRelease(1800 + Math.random() * 400, "64n", at(tick), 0.35)),
  /** button / link press */
  click: () => safe(() => pluck.triggerAttack(["C4", "Eb4", "G4", "Bb4"][Math.floor(Math.random() * 4)], at(pluck))),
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
  /** big reveal hit */
  boom: () => safe(() => boom.triggerAttackRelease("C1", "2n", at(boom))),
  /** liquid drip for the hero melt */
  drip: () => safe(() => { const t = at(drip); drip.triggerAttackRelease(900 + Math.random() * 500, "32n", t); drip.frequency.exponentialRampToValueAtTime(300, t + 0.1); }),
  /** sparkle when something turns to dust */
  dust: () => safe(() => { const t = at(bell); ["D6", "G6", "C7"].forEach((m, i) => bell.triggerAttackRelease(m, "32n", t + i * 0.05, 0.25)); }),
  /** scroll velocity → wind (0..1) */
  wind: (v: number) => { if (!Tone || !started || !windVol) return; windVol.volume.rampTo(muted || v < 0.02 ? -60 : -30 + Math.min(1, v) * 18, 0.15); },
};

/** riser while the entrance is held: 0..1 */
export function holdTone(k: number) {
  if (!holdOsc || !holdVol || !Tone) return;
  holdOsc.frequency.rampTo(80 + k * k * 520, 0.08);
  holdVol.volume.rampTo(k <= 0.001 || muted ? -60 : -30 + k * 16, 0.08);
}

export function level(): number {
  if (!analyser) return 0;
  const v = analyser.getValue() as Float32Array;
  let s = 0;
  for (let i = 0; i < v.length; i++) s += Math.abs(v[i]);
  return s / v.length;
}

export function toggleMute() {
  muted = !muted;
  if (Tone) Tone.getDestination().mute = muted;
  listeners.forEach((l) => l(muted));
  return muted;
}
export const isMuted = () => muted;
export function onMute(f: (m: boolean) => void) { listeners.add(f); return () => { listeners.delete(f); }; }
