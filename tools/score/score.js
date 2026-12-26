/*
 * The site's music, played once into a file: 83 BPM, C minor, sixteen bars that go round.
 * Two parts, so the page can bring the second in and out: "bed" (pad, bass, drums) and
 * "top" (hats and the lead line). render.py runs this in a browser and trims the loop.
 */
const BPM = 83, BEAT = 60 / BPM, BAR = BEAT * 4, BARS = 16, LEN = BAR * BARS, LEAD_IN = BAR * 4;
const CHORDS = [["C3", "Eb3", "G3", "Bb3", "D4"], ["Ab2", "C3", "Eb3", "G3", "Bb3"], ["F2", "Ab3", "C4", "Eb4", "G4"], ["G2", "C3", "D3", "F3", "Bb3"]];
const BASS = [["C2", "C2", "G1", "Bb1"], ["Ab1", "Ab1", "Eb2", "G1"], ["F1", "F1", "C2", "Eb2"], ["G1", "G1", "D2", "F2"]];
const LEAD = ["G4", "Bb4", "C5", "D5", "Eb5", "D5", "Bb4", "G4", "F4", "G4", "C5", "Bb4"];
const PLAYS = "1011010110110010101101101001011010110110010110100110101101011010"; // which beats the lead takes
// anything that sways has to come back to the same place when the loop does
const whole = (hz) => Math.round(hz * LEN) / LEN;

async function render(part) {
  const T = Tone;
  const buf = await T.Offline(async () => {
    const out = new T.Volume(-8).toDestination();
    const verb = new T.Reverb({ decay: 5, wet: 0.35 }).connect(out); await verb.ready;
    const drums = new T.Filter(4600, "lowpass").connect(new T.Volume(-4).connect(verb));
    const first = -4, last = BARS + 2, when = (bar, beat = 0) => (bar - first) * BAR + beat * BEAT + 0.05;
    if (part === "bed") {
      const tape = new T.Chorus({ frequency: whole(0.6), delayTime: 4, depth: 0.6, wet: 0.5 }).connect(verb).start(0);
      const soft = new T.Filter(3600, "lowpass", -24).connect(tape);
      const phaser = new T.Phaser({ frequency: whole(0.25), octaves: 4, baseFrequency: 350, wet: 0.7 }).connect(soft);
      const pad = new T.PolySynth(T.Synth, { oscillator: { type: "fatsawtooth", count: 3, spread: 28 }, envelope: { attack: 0.6, decay: 0.4, sustain: 0.7, release: 2.4 }, volume: -20 }).connect(phaser);
      pad.maxPolyphony = 40;
      const bass = new T.MonoSynth({ oscillator: { type: "triangle" }, filter: { Q: 2, type: "lowpass" }, filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.3, baseFrequency: 120, octaves: 2.5 }, envelope: { attack: 0.01, decay: 0.3, sustain: 0.5, release: 0.4 }, volume: -11 }).connect(out);
      const kick = new T.MembraneSynth({ pitchDecay: 0.05, octaves: 6, envelope: { attack: 0.002, decay: 0.5, sustain: 0 }, volume: -7 }).connect(drums);
      const snare = new T.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.002, decay: 0.2, sustain: 0 }, volume: -19 }).connect(drums);
      for (let b = first; b < last; b++) {
        const c = ((b % 4) + 4) % 4;
        pad.triggerAttackRelease(CHORDS[c], BAR, when(b), 0.5);
        BASS[c].forEach((n, i) => bass.triggerAttackRelease(n, i % 2 ? BEAT / 2 : BEAT * 0.96, when(b, i), 0.8));
        kick.triggerAttackRelease("C1", "8n", when(b)); kick.triggerAttackRelease("C1", "8n", when(b, 2.5));
        snare.triggerAttackRelease("16n", when(b, 1)); snare.triggerAttackRelease("16n", when(b, 3));
      }
    } else {
      // six square waves that don't agree with each other, high-passed and cut short: a small closed hat
      const hat = new T.Gain(0).connect(new T.Filter(5200, "highpass").connect(new T.Volume(-31).connect(drums)));
      [1, 1.483, 1.932, 2.546, 2.63, 3.897].forEach((m) => new T.Oscillator(1430 * m, "square").connect(hat).start(0));
      const tap = (t, v) => { hat.gain.setValueAtTime(0, t); hat.gain.linearRampToValueAtTime(v, t + 0.002); hat.gain.exponentialRampToValueAtTime(0.001, t + 0.07); hat.gain.setValueAtTime(0, t + 0.075); };
      const lead = new T.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.03, decay: 0.3, sustain: 0.2, release: 1.2 }, volume: -17 }).connect(new T.FeedbackDelay(BEAT * 0.75, 0.35).connect(verb));
      for (let b = first; b < last; b++) for (let i = 0; i < 8; i++) {
        const k = ((b * 8 + i) % (BARS * 8) + BARS * 8) % (BARS * 8);
        tap(when(b, i / 2), 0.42 + 0.38 * Math.abs(Math.sin(k * 12.9898)));
        if (i % 2 === 0 && PLAYS[k / 2] === "1") lead.triggerAttackRelease(LEAD[(k / 2) % LEAD.length], BEAT / 2, when(b, i / 2), 0.5);
      }
    }
  }, LEAD_IN + LEN + BAR * 2, 2, 44100);
  const l = buf.getChannelData(0), r = buf.getChannelData(1), both = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i++) { both[i * 2] = l[i]; both[i * 2 + 1] = r[i]; }
  const bytes = new Uint8Array(both.buffer); let s = "";
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}
