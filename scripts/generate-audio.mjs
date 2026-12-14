// Generates ORIGINAL placeholder sound effects and a looping music track as WAV files in public/audio/.
// Run with `npm run gen:audio`. Replace any file with your own (same name) to swap the sound.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio');
const SR = 22050;
mkdirSync(OUT, { recursive: true });

let seed = 12345;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

const osc = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  tri: (p) => 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5),
  square: (p) => ((p % 1) < 0.5 ? 1 : -1),
  saw: (p) => 2 * (p % 1) - 1,
};

/** Add a tone with exponential-ish decay. freq may be a function of t (0..1). */
function tone(b, start, dur, freq, { wave = 'sine', vol = 0.5, attack = 0.005, decay = 4 } = {}) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(dur * SR);
  let phase = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const t = i / n;
    const f = typeof freq === 'function' ? freq(t) : freq;
    phase += f / SR;
    const env = Math.min(1, i / (attack * SR)) * Math.exp(-decay * t);
    b[s0 + i] += osc[wave](phase) * env * vol;
  }
}

function noise(b, start, dur, { vol = 0.5, decay = 6, lowpass = 0.3 } = {}) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(dur * SR);
  let y = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const t = i / n;
    y += lowpass * (rand() - y);
    b[s0 + i] += y * Math.exp(-decay * t) * vol;
  }
}

function bell(b, start, note, dur = 0.5, vol = 0.25) {
  const f = midi(note);
  tone(b, start, dur, f, { vol, decay: 5 });
  tone(b, start, dur * 0.6, f * 2.76, { vol: vol * 0.3, decay: 8 });
  tone(b, start, dur * 0.4, f * 5.4, { vol: vol * 0.12, decay: 10 });
}

function writeWav(name, b) {
  let peak = 0;
  for (const v of b) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0.95 ? 0.95 / peak : 1;
  const data = Buffer.alloc(b.length * 2);
  for (let i = 0; i < b.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b[i] * gain)) * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  writeFileSync(join(OUT, `${name}.wav`), Buffer.concat([h, data]));
  console.log(`  ${name}.wav  ${(b.length / SR).toFixed(2)}s`);
}

// ---------------------------------------------------------------- SFX
{ const b = buf(0.3); bell(b, 0, 84, 0.15, 0.4); bell(b, 0.07, 91, 0.22, 0.4); writeWav('catch', b); }
{ const b = buf(0.6); [72, 76, 79, 84, 88].forEach((n, i) => tone(b, i * 0.07, 0.25, midi(n), { wave: 'square', vol: 0.15, decay: 5 })); bell(b, 0.35, 96, 0.25, 0.25); writeWav('powerup', b); }
{ const b = buf(0.45); tone(b, 0, 0.42, (t) => 320 - 200 * t, { wave: 'saw', vol: 0.35, decay: 3 }); tone(b, 0, 0.42, (t) => 160 - 100 * t, { wave: 'square', vol: 0.15, decay: 3 }); writeWav('negative', b); }
{ const b = buf(1.0); noise(b, 0, 0.9, { vol: 0.25, decay: 4, lowpass: 0.9 }); tone(b, 0, 0.9, (t) => 2400 - 1600 * t, { vol: 0.2, decay: 3 }); [96, 100, 103].forEach((n, i) => bell(b, 0.05 + i * 0.08, n, 0.4, 0.15)); writeWav('freeze', b); }
{ const b = buf(1.4); noise(b, 0, 1.3, { vol: 0.9, decay: 4, lowpass: 0.25 }); noise(b, 0, 0.3, { vol: 0.6, decay: 10, lowpass: 0.9 }); tone(b, 0, 0.8, (t) => 90 - 55 * t, { vol: 0.9, decay: 4 }); writeWav('explosion', b); }
{ const b = buf(0.6); noise(b, 0, 0.08, { vol: 0.8, decay: 12, lowpass: 0.95 }); tone(b, 0, 0.15, 260, { wave: 'tri', vol: 0.6, decay: 12 }); noise(b, 0.12, 0.08, { vol: 0.6, decay: 12, lowpass: 0.95 }); tone(b, 0.12, 0.15, 200, { wave: 'tri', vol: 0.5, decay: 12 }); bell(b, 0.25, 88, 0.3, 0.25); bell(b, 0.32, 95, 0.3, 0.2); writeWav('smash', b); }
{ const b = buf(1.6); [[72,0],[76,0.12],[79,0.24],[84,0.36]].forEach(([n,t]) => tone(b, t, 0.3, midi(n), { wave: 'square', vol: 0.15, decay: 3 })); [72,76,79,84].forEach(n => tone(b, 0.5, 1.0, midi(n), { wave: 'tri', vol: 0.18, decay: 2.5 })); bell(b, 0.5, 96, 1.0, 0.3); writeWav('level_complete', b); }
{ const b = buf(1.4); [[67,0],[66,0.3],[65,0.6]].forEach(([n,t]) => tone(b, t, 0.32, midi(n), { wave: 'saw', vol: 0.18, decay: 2 })); tone(b, 0.9, 0.5, (t) => midi(64) * (1 + 0.03 * Math.sin(t * 40)), { wave: 'saw', vol: 0.2, decay: 2 }); writeWav('level_fail', b); }
{ const b = buf(0.08); tone(b, 0, 0.07, 1400, { wave: 'sine', vol: 0.4, decay: 12 }); writeWav('click', b); }

// ---------------------------------------------------------------- Music (original, 4 chords x 4 bars, loops seamlessly)
{
  const bpm = 132, beat = 60 / bpm, bars = 16, beatsPerBar = 4;
  const total = bars * beatsPerBar * beat;
  const b = buf(total);
  // C - Am - F - G   /  C - Em - F - G
  const prog = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50], [48, 52, 55], [40, 43, 47], [41, 45, 48], [43, 47, 50]];
  // Melody (scale degrees as MIDI), 8 eighth-notes per bar; 0 = rest. Original tune.
  const mel = [
    [72, 0, 76, 79, 76, 0, 74, 72], [69, 0, 72, 76, 74, 72, 71, 0], [69, 72, 77, 76, 74, 0, 72, 74], [71, 0, 74, 79, 77, 76, 74, 0],
    [72, 76, 79, 84, 83, 79, 76, 0], [76, 74, 71, 76, 79, 0, 76, 0], [77, 76, 74, 72, 74, 76, 77, 79], [79, 0, 77, 0, 74, 71, 72, 0],
  ];
  for (let bar = 0; bar < bars; bar++) {
    const t0 = bar * beatsPerBar * beat;
    const chord = prog[bar % 8];
    // bass: root on 1 and 3, fifth on 2 and 4
    [chord[0], chord[2], chord[0], chord[2]].forEach((n, i) => tone(b, t0 + i * beat, beat * 0.9, midi(n - 12), { wave: 'tri', vol: 0.32, decay: 3 }));
    // soft pad chord
    chord.forEach((n) => tone(b, t0, beatsPerBar * beat, midi(n + 12), { wave: 'sine', vol: 0.05, attack: 0.1, decay: 1 }));
    // melody (bells), lighter on second half variations
    const line = mel[bar % 8];
    line.forEach((n, i) => { if (n) bell(b, t0 + i * beat / 2, bar >= 8 && i % 2 === 1 ? n + 12 : n, beat * 0.9, 0.16); });
    // sleigh-bell shaker on off-beats
    for (let i = 0; i < 8; i++) noise(b, t0 + i * beat / 2, 0.08, { vol: i % 2 ? 0.08 : 0.04, decay: 14, lowpass: 0.98 });
  }
  writeWav('music_loop', b);
}
console.log('done ->', OUT);
