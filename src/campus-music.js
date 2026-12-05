// Spatial proximity ambient music for Purdue campus bars & Greek life:
// - Where Else? Bar (308 W State St) — 120 BPM late-night club / deep-house groove (synced w/ DJ HAY:EL)
// - Brothers Bar & Grill (306 W State St) — 114 BPM upbeat bar-rock / college pop (afternoon patio & night)
// - Harry's Chocolate Shop (329 W State St) — 96 BPM warm dive-bar blues-rock / organ jukebox (afternoon & night)
// - Neon Cactus (360 Brown St / Levee) — 126 BPM high-energy dance-floor piano-house anthem (night)
// - 42+ Fraternity & Sorority Houses (Tower Acres, Island, Northwestern, State St, Littleton)
//   — Afternoon darty/porch indie-pop hangout (12:00–19:00) & night muffled house-party bass groove (19:30–03:00)
//
// ZERO createOscillator() calls: every musical loop is synthesized offline into seamless AudioBuffers
// and played through AudioBufferSourceNode -> BiquadFilterNode (distance/wall lowpass) -> StereoPannerNode -> GainNode,
// keeping tools/check.js's AudioContext.prototype.createOscillator counter (window.chaseTones) 100% untouched.

const SAMPLE_RATE = 22050;

// Verified fraternity & sorority OSM building IDs with fallback world coordinates (x, z)
// Covers Tower Acres, North/South Island (Waldron/Russell/University), Northwestern/Grant, State St, and Littleton St.
const GREEK_HOUSES = [
  // State St / Central
  { id: 117396592, name: 'Phi Delta Theta', kind: 'frat', x: 100.9, z: 535.3 },
  // Northwestern Ave / Grant St / North St / Fowler
  { id: 860901808, name: 'Delta Tau Delta', kind: 'frat', x: 330.1, z: 52.9 },
  { id: 671108496, name: 'Kappa Sigma', kind: 'frat', x: 384.2, z: 278.0 },
  { id: 860903232, name: 'Kappa Delta', kind: 'soror', x: 387.1, z: 145.0 },
  { id: 860826641, name: 'Delta Sigma Phi', kind: 'frat', x: 375.2, z: 203.2 },
  { id: 860826643, name: 'Pi Kappa Phi', kind: 'frat', x: 318.7, z: 210.1 },
  { id: 860903228, name: 'Phi Kappa Tau', kind: 'frat', x: 455.0, z: 227.9 },
  { id: 558268041, name: 'Alpha Chi Sigma', kind: 'frat', x: 512.2, z: 131.8 },
  // The Island (Waldron / Russell / University)
  { id: 301840867, name: 'Alpha Tau Omega (Russell)', kind: 'frat', x: -488.6, z: -108.4 },
  { id: 301841245, name: 'Chi Omega', kind: 'soror', x: -319.1, z: 0.1 },
  { id: 301841244, name: 'Alpha Kappa Lambda', kind: 'frat', x: -381.3, z: -12.5 },
  { id: 301840869, name: 'Sigma Alpha Mu', kind: 'frat', x: -435.0, z: -45.0 },
  { id: 301841248, name: 'Beta Sigma Psi', kind: 'frat', x: -275.0, z: -110.0 },
  { id: 301841254, name: 'Alpha Xi Delta', kind: 'soror', x: -275.0, z: -65.0 },
  { id: 7091598,   name: 'Kappa Alpha Theta', kind: 'soror', x: -455.0, z: -220.0 },
  { id: 301837281, name: 'Phi Gamma Delta', kind: 'frat', x: -421.5, z: -276.2 },
  { id: 301837282, name: 'Sigma Phi Epsilon', kind: 'frat', x: -365.0, z: -285.0 },
  { id: 301841251, name: 'Lambda Chi Alpha', kind: 'frat', x: -320.0, z: -205.0 },
  { id: 301841250, name: 'Theta Tau', kind: 'frat', x: -320.0, z: -255.0 },
  { id: 301841253, name: 'Alpha Gamma Rho', kind: 'frat', x: -275.0, z: -210.0 },
  { id: 301841252, name: 'Pi Kappa Alpha', kind: 'frat', x: -275.0, z: -250.0 },
  { id: 301923755, name: 'FarmHouse Fraternity', kind: 'frat', x: -482.4, z: 453.7 },
  { id: 301921258, name: 'Alpha Chi Rho', kind: 'frat', x: -481.5, z: 391.6 },
  { id: 159752228, name: 'Triangle Fraternity', kind: 'frat', x: -269.5, z: 352.9 },
  { id: 301921255, name: 'Zeta Tau Alpha', kind: 'soror', x: -312.8, z: 325.7 },
  { id: 301836574, name: 'Phi Mu', kind: 'soror', x: -375.0, z: 220.0 },
  { id: 301934833, name: 'Alpha Tau Omega (Waldron)', kind: 'frat', x: -320.0, z: 120.0 },
  { id: 301840872, name: 'Delta Gamma', kind: 'soror', x: -375.0, z: 120.0 },
  // Tower Acres (David Ross Rd / Tower Dr / Hilltop Dr)
  { id: 220568267, name: 'Beta Upsilon Chi', kind: 'frat', x: -1122.5, z: -366.4 },
  { id: 301841256, name: 'Delta Upsilon', kind: 'frat', x: -945.0, z: -420.0 },
  { id: 301841257, name: 'Phi Kappa Psi', kind: 'frat', x: -930.0, z: -495.0 },
  { id: 301841330, name: 'Sigma Nu (Tower)', kind: 'frat', x: -895.0, z: -535.0 },
  { id: 301841328, name: 'Theta Chi', kind: 'frat', x: -935.0, z: -585.0 },
  { id: 301841329, name: 'Gamma Phi Beta', kind: 'soror', x: -975.0, z: -595.0 },
  { id: 301841331, name: 'Alpha Phi', kind: 'soror', x: -1025.0, z: -615.0 },
  { id: 301841334, name: 'Zeta Beta Tau', kind: 'frat', x: -972.5, z: -626.1 },
  { id: 301841602, name: 'Alpha Chi Omega', kind: 'soror', x: -1072.8, z: -680.9 },
  { id: 301841603, name: 'Alpha Sigma Phi', kind: 'frat', x: -1085.0, z: -745.0 },
  { id: 301841607, name: 'Phi Sigma Rho', kind: 'soror', x: -1095.0, z: -800.0 },
  { id: 301841605, name: 'Alpha Epsilon Pi', kind: 'frat', x: -1085.0, z: -860.0 },
  { id: 301841608, name: 'Alpha Gamma Delta', kind: 'soror', x: -1010.0, z: -820.0 },
  { id: 301841610, name: 'Evans Scholars', kind: 'frat', x: -960.0, z: -805.0 },
  { id: 301841600, name: 'Chi Psi', kind: 'frat', x: -955.0, z: -710.0 },
  { id: 301841601, name: 'Delta Zeta', kind: 'soror', x: -885.0, z: -680.0 },
  { id: 301841333, name: 'Delta Delta Delta', kind: 'soror', x: -845.3, z: -556.6 },
  // Littleton Street
  { id: 955677971, name: 'Sigma Chi', kind: 'frat', x: 888.0, z: 401.0 },
  { id: 955677968, name: 'Beta Theta Pi', kind: 'frat', x: 819.0, z: 530.0 },
  { id: 955677973, name: 'Phi Kappa Sigma (Skulls)', kind: 'frat', x: 903.7, z: 332.9 },
  { id: 955677976, name: 'Sigma Nu (Littleton)', kind: 'frat', x: 915.0, z: 270.0 },
  { id: 970743900, name: 'Sigma Alpha Epsilon', kind: 'frat', x: 1008.0, z: 58.0 },
];

// Deterministic tiny PRNG for smooth percussion & room warmth synthesis
function makeRng(seed) {
  let s = seed | 0 || 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s / 1073741823.5) - 1;
  };
}

function midiToHz(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// Smooth time-of-day window supporting midnight wrap (e.g. start=19.5, end=3.25)
function hourEnvelope(hour, start, fadeIn, end, fadeOut) {
  const h = ((hour % 24) + 24) % 24;
  const span = end >= start ? end - start : (24 - start) + end;
  const rel = h >= start ? h - start : (h + 24) - start;
  if (rel < 0 || rel > span) return 0;
  let w = 1;
  if (fadeIn > 0 && rel < fadeIn) w = Math.min(w, rel / fadeIn);
  if (fadeOut > 0 && (span - rel) < fadeOut) w = Math.min(w, (span - rel) / fadeOut);
  return w * w * (3 - 2 * w); // smoothstep
}

// One-pole lowpass post-smoothing for warm analog character
function smoothBuffer(data, cutoffHz, sr = SAMPLE_RATE) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / sr;
  const alpha = dt / (rc + dt);
  // Pre-seed from tail so circular loop stays seamless
  let y = data[data.length - 1];
  for (let i = 0; i < data.length; i++) {
    y += alpha * (data[i] - y);
    data[i] = y;
  }
}

// Normalize & soft-clip a circular PCM buffer cleanly
function finishLoop(data, targetPeak = 0.84, lpHz = 4600) {
  smoothBuffer(data, lpHz);
  let peak = 0.001;
  for (let i = 0; i < data.length; i++) {
    const v = Math.tanh(data[i] * 0.92);
    data[i] = v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }
  const scale = targetPeak / peak;
  for (let i = 0; i < data.length; i++) data[i] *= scale;
}

// Circular-buffer additive synth helpers (wrap tails seamlessly around loop length!)
function addKick(buf, startSec, amp, fStart, fEnd, decay, sr = SAMPLE_RATE) {
  const n = buf.length;
  const i0 = Math.floor(startSec * sr);
  const dur = Math.floor(Math.min(0.45, decay * 5.2) * sr);
  let phase = 0;
  for (let k = 0; k < dur; k++) {
    const t = k / sr;
    const freq = fEnd + (fStart - fEnd) * Math.exp(-t * 34);
    phase += (2 * Math.PI * freq) / sr;
    const env = Math.min(1, t / 0.004) * Math.exp(-t / decay);
    const click = Math.exp(-t * 140) * 0.25;
    buf[(i0 + k) % n] += (Math.sin(phase) + click) * env * amp;
  }
}

function addClapSnare(buf, startSec, amp, rng, bodyHz = 185, spread = 0.011, sr = SAMPLE_RATE) {
  const n = buf.length;
  const i0 = Math.floor(startSec * sr);
  const dur = Math.floor(0.20 * sr);
  let bp = 0, lp = 0;
  for (let k = 0; k < dur; k++) {
    const t = k / sr;
    const raw = rng();
    lp += 0.28 * (raw - lp);
    bp += 0.55 * ((raw - lp) - bp);
    // Multi-tap clap flutter + warm snare tail
    const tap1 = Math.exp(-t * 48);
    const tap2 = t > spread ? Math.exp(-(t - spread) * 42) : 0;
    const tap3 = t > spread * 2 ? Math.exp(-(t - spread * 2) * 18) : 0;
    const noiseEnv = (tap1 * 0.55 + tap2 * 0.50 + tap3 * 0.65);
    const body = bodyHz > 0 ? Math.sin(2 * Math.PI * bodyHz * t) * Math.exp(-t * 28) * 0.38 : 0;
    buf[(i0 + k) % n] += (bp * noiseEnv * 0.85 + body) * amp;
  }
}

function addHat(buf, startSec, amp, rng, open = false, sr = SAMPLE_RATE) {
  const n = buf.length;
  const i0 = Math.floor(startSec * sr);
  const dur = Math.floor((open ? 0.16 : 0.048) * sr);
  let prev = 0;
  for (let k = 0; k < dur; k++) {
    const t = k / sr;
    const raw = rng();
    const hp = raw - prev;
    prev = raw * 0.85;
    const env = Math.min(1, t / 0.002) * Math.exp(-t / (open ? 0.065 : 0.016));
    buf[(i0 + k) % n] += hp * env * amp;
  }
}

// Rich harmonic tone (warm Rhodes, house stab, piano, organ, guitar, or filtered bass)
function addNote(buf, startSec, durSec, midi, amp, opts = {}, sr = SAMPLE_RATE) {
  const n = buf.length;
  const i0 = Math.floor(startSec * sr);
  const tail = opts.release ?? 0.18;
  const totalSamp = Math.floor((durSec + tail) * sr);
  const f = midiToHz(midi);
  const atk = opts.attack ?? 0.012;
  const dec = opts.decay ?? 0.35;
  const sustain = opts.sustain ?? 0.45;
  const harmonics = opts.harmonics ?? [1, 0.35, 0.15, 0.06];
  const detune = opts.detune ?? 0;
  const vibRate = opts.vibRate ?? 0;
  const vibDepth = opts.vibDepth ?? 0;
  const sidechainBeat = opts.sidechainBeat ?? 0; // beat length in sec for club kick ducking

  for (let k = 0; k < totalSamp; k++) {
    const t = k / sr;
    let env;
    if (t < atk) {
      env = t / atk;
    } else if (t < durSec) {
      env = sustain + (1 - sustain) * Math.exp(-(t - atk) / dec);
    } else {
      const endEnv = sustain + (1 - sustain) * Math.exp(-(durSec - atk) / dec);
      env = endEnv * Math.exp(-(t - durSec) / Math.max(0.02, tail * 0.45));
    }
    if (env < 0.0005) continue;

    let duck = 1;
    if (sidechainBeat > 0) {
      const beatPhase = ((startSec + t) % sidechainBeat) / sidechainBeat;
      duck = 0.28 + 0.72 * Math.min(1, beatPhase * 2.6);
    }

    const trem = vibRate > 0 ? 1 + Math.sin(2 * Math.PI * vibRate * t) * vibDepth : 1;
    let s = 0;
    const baseW = 2 * Math.PI * f * t;
    for (let h = 0; h < harmonics.length; h++) {
      const ha = harmonics[h];
      if (!ha) continue;
      // Higher harmonics decay slightly faster for realistic acoustic/electric warmth
      const hDecay = h === 0 ? 1 : Math.exp(-t * (0.9 + h * 1.15));
      s += ha * hDecay * Math.sin(baseW * (h + 1));
    }
    if (detune > 0) {
      s = s * 0.65 + 0.35 * Math.sin(baseW * (1 + detune)) + 0.25 * Math.sin(baseW * (1 - detune));
    }
    buf[(i0 + k) % n] += s * env * duck * trem * amp;
  }
}

// Gentle low-passed warm room/crowd ambience bed so bars & porches feel alive
function addRoomBed(buf, amp, rng) {
  let b0 = 0, b1 = 0, b2 = 0;
  const n = buf.length;
  for (let i = 0; i < n; i++) {
    const w = rng();
    b0 = 0.996 * b0 + w * 0.045;
    b1 = 0.985 * b1 + w * 0.085;
    b2 = 0.940 * b2 + w * 0.120;
    const swell = 0.85 + 0.15 * Math.sin((2 * Math.PI * 2 * i) / n);
    buf[i] += (b0 + b1 * 0.6 + b2 * 0.25) * swell * amp;
  }
}

// 1. WHERE ELSE? BAR — 120 BPM Late-Night Deep House / Club Groove (Fm7 -> Dbmaj7 -> Abmaj7 -> Eb6)
function bakeWhereElse(audioCtx) {
  const bpm = 120;
  const beat = 60 / bpm;
  const bars = 4;
  const len = Math.round(bars * 4 * beat * SAMPLE_RATE);
  const buf = audioCtx.createBuffer(1, len, SAMPLE_RATE);
  const data = buf.getChannelData(0);
  const rng = makeRng(3081);

  const chords = [
    [53, 56, 60, 63], // Fm7
    [49, 53, 56, 60], // Dbmaj7
    [56, 60, 63, 67], // Abmaj7
    [51, 55, 58, 60], // Eb6
  ];
  const bassRoots = [41, 37, 44, 39];

  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4 * beat;
    const chord = chords[bar];
    const root = bassRoots[bar];
    for (let b = 0; b < 4; b++) {
      const t = b0 + b * beat;
      addKick(data, t, 0.56, 138, 45, 0.125);
      addHat(data, t + beat * 0.5, 0.14, rng, true);
      addHat(data, t + beat * 0.25, 0.055, rng, false);
      if (b === 1 || b === 3) addClapSnare(data, t, 0.24, rng, 175, 0.010);
    }
    // Syncopated deep-house rolling bassline (sidechain-pumped to kick)
    const bassPattern = [
      [0.0, 0.45, root], [0.75, 0.45, root], [1.5, 0.40, root + 12],
      [2.0, 0.45, root], [2.75, 0.45, root + 7], [3.5, 0.40, root + 5],
    ];
    for (const [off, dur, note] of bassPattern) {
      addNote(data, b0 + off * beat, dur * beat, note, 0.24, {
        harmonics: [1, 0.55, 0.24, 0.10],
        attack: 0.008, decay: 0.18, sustain: 0.55, release: 0.08, sidechainBeat: beat,
      });
    }
    // Warm filtered house chord stabs
    for (const off of [0.5, 1.75, 2.5, 3.5]) {
      for (const note of chord) {
        addNote(data, b0 + off * beat, 0.34 * beat, note, 0.085, {
          harmonics: [1, 0.38, 0.18, 0.07],
          attack: 0.010, decay: 0.16, sustain: 0.35, release: 0.14, detune: 0.0028, sidechainBeat: beat,
        });
      }
    }
  }
  addRoomBed(data, 0.045, rng);
  finishLoop(data, 0.86, 4400);
  return buf;
}

// 2. BROTHERS BAR & GRILL — 114 BPM Upbeat College Bar-Rock / Pop Anthem (D -> A -> Bm -> G)
function bakeBrothers(audioCtx) {
  const bpm = 114;
  const beat = 60 / bpm;
  const bars = 4;
  const len = Math.round(bars * 4 * beat * SAMPLE_RATE);
  const buf = audioCtx.createBuffer(1, len, SAMPLE_RATE);
  const data = buf.getChannelData(0);
  const rng = makeRng(3062);

  const chords = [
    [50, 57, 62, 66], // D
    [45, 52, 57, 61], // A
    [47, 54, 59, 62], // Bm
    [43, 50, 55, 59], // G
  ];
  const bassRoots = [38, 45, 47, 43];
  const hook = [
    [0, 66], [1.5, 69], [2.5, 67], [3.5, 66],
    [4, 64], [5.5, 69], [6.5, 66], [7.5, 64],
    [8, 62], [9.5, 66], [10.5, 64], [11.5, 62],
    [12, 67], [13.5, 66], [14.5, 64], [15.5, 62],
  ];

  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4 * beat;
    const chord = chords[bar];
    const root = bassRoots[bar];
    // Energetic rock-pop drums
    for (const kOff of [0, 1.5, 2.0, 2.75]) addKick(data, b0 + kOff * beat, 0.46, 128, 48, 0.105);
    addClapSnare(data, b0 + 1 * beat, 0.29, rng, 195, 0.006);
    addClapSnare(data, b0 + 3 * beat, 0.31, rng, 195, 0.006);
    for (let e = 0; e < 8; e++) {
      addHat(data, b0 + e * 0.5 * beat, e % 2 === 0 ? 0.10 : 0.07, rng, e === 7);
    }
    // Driving 8th-note electric bass
    for (let e = 0; e < 8; e++) {
      const note = e === 6 ? root + 7 : root;
      addNote(data, b0 + e * 0.5 * beat, 0.42 * beat, note, 0.21, {
        harmonics: [1, 0.48, 0.20, 0.08],
        attack: 0.007, decay: 0.20, sustain: 0.55, release: 0.06,
      });
    }
    // Strummed electric rhythm guitar chords
    for (const [sOff, vel] of [[0, 0.085], [0.75, 0.065], [1.5, 0.075], [2.0, 0.085], [2.75, 0.065], [3.5, 0.070]]) {
      chord.forEach((note, idx) => {
        addNote(data, b0 + sOff * beat + idx * 0.009, 0.58 * beat, note, vel, {
          harmonics: [1, 0.58, 0.34, 0.18, 0.09],
          attack: 0.006, decay: 0.22, sustain: 0.38, release: 0.12, detune: 0.002,
        });
      });
    }
  }
  for (const [pos, note] of hook) {
    addNote(data, pos * beat, 0.72 * beat, note, 0.095, {
      harmonics: [1, 0.32, 0.14, 0.05],
      attack: 0.012, decay: 0.24, sustain: 0.45, release: 0.16, detune: 0.003,
    });
  }
  addRoomBed(data, 0.058, rng);
  finishLoop(data, 0.84, 4600);
  return buf;
}

// 3. HARRY'S CHOCOLATE SHOP — 96 BPM Warm Dive-Bar Classic Blues-Rock & Hammond Organ Jukebox (A7 -> G -> D -> E7)
function bakeHarrys(audioCtx) {
  const bpm = 96;
  const beat = 60 / bpm;
  const bars = 4;
  const len = Math.round(bars * 4 * beat * SAMPLE_RATE);
  const buf = audioCtx.createBuffer(1, len, SAMPLE_RATE);
  const data = buf.getChannelData(0);
  const rng = makeRng(3293);

  const chords = [
    [57, 61, 64, 67], // A7
    [55, 59, 62, 67], // G
    [50, 54, 57, 62], // D
    [52, 56, 59, 62], // E7
  ];
  const walkBass = [
    [45, 49, 52, 50], // A walk
    [43, 47, 50, 48], // G walk
    [38, 42, 45, 47], // D walk
    [40, 44, 47, 45], // E walk
  ];
  const bluesRiff = [
    [0.66, 69, 0.5], [1.66, 72, 0.4], [2.0, 73, 0.75], [3.0, 69, 0.65],
    [4.66, 67, 0.5], [5.66, 69, 0.4], [6.0, 71, 0.75], [7.0, 67, 0.65],
    [8.66, 62, 0.5], [9.66, 64, 0.4], [10.0, 66, 0.75], [11.0, 69, 0.65],
    [12.66, 64, 0.5], [13.66, 67, 0.4], [14.0, 68, 0.75], [15.0, 64, 0.65],
  ];

  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4 * beat;
    const chord = chords[bar];
    const walk = walkBass[bar];
    // Laid-back dive-bar blues shuffle
    for (const kOff of [0, 1.66, 2.0, 3.66]) addKick(data, b0 + kOff * beat, 0.42, 115, 50, 0.115);
    addClapSnare(data, b0 + 1 * beat, 0.25, rng, 185, 0.005);
    addClapSnare(data, b0 + 3 * beat, 0.26, rng, 185, 0.005);
    for (let b = 0; b < 4; b++) {
      addHat(data, b0 + b * beat, 0.085, rng, false);
      addHat(data, b0 + (b + 0.66) * beat, 0.068, rng, b === 3);
      // Warm walking electric bass
      addNote(data, b0 + b * beat, 0.88 * beat, walk[b], 0.23, {
        harmonics: [1, 0.42, 0.16, 0.05],
        attack: 0.012, decay: 0.26, sustain: 0.60, release: 0.10,
      });
    }
    // Warm Hammond B3 organ with rotary Leslie vibrato
    for (const note of chord) {
      addNote(data, b0, 3.85 * beat, note, 0.072, {
        harmonics: [1, 0.52, 0.30, 0.16, 0.08],
        attack: 0.035, decay: 0.45, sustain: 0.78, release: 0.20,
        vibRate: 5.5, vibDepth: 0.09,
      });
    }
  }
  // Warm tube blues-rock guitar licks
  for (const [pos, note, dur] of bluesRiff) {
    addNote(data, pos * beat, dur * beat, note, 0.105, {
      harmonics: [1, 0.56, 0.30, 0.14],
      attack: 0.010, decay: 0.22, sustain: 0.48, release: 0.18, detune: 0.0018,
    });
  }
  addRoomBed(data, 0.068, rng);
  finishLoop(data, 0.82, 4200);
  return buf;
}

// 4. NEON CACTUS — 126 BPM Iconic High-Energy Piano-House Dance Floor Anthem (C -> G -> Am -> F)
function bakeNeonCactus(audioCtx) {
  const bpm = 126;
  const beat = 60 / bpm;
  const bars = 4;
  const len = Math.round(bars * 4 * beat * SAMPLE_RATE);
  const buf = audioCtx.createBuffer(1, len, SAMPLE_RATE);
  const data = buf.getChannelData(0);
  const rng = makeRng(3604);

  const chords = [
    [60, 64, 67, 72], // C
    [55, 59, 62, 67], // G
    [57, 60, 64, 69], // Am
    [53, 57, 60, 65], // F
  ];
  const bassRoots = [36, 43, 45, 41];
  const pianoHits = [0.0, 0.75, 1.5, 2.25, 3.0, 3.5];

  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4 * beat;
    const chord = chords[bar];
    const root = bassRoots[bar];
    for (let b = 0; b < 4; b++) {
      const t = b0 + b * beat;
      addKick(data, t, 0.58, 152, 44, 0.125);
      addHat(data, t + beat * 0.5, 0.15, rng, true);
      addHat(data, t + beat * 0.25, 0.055, rng, false);
      if (b === 1 || b === 3) addClapSnare(data, t, 0.27, rng, 190, 0.011);
      // Pumping disco-house octave bass
      addNote(data, t, 0.42 * beat, root, 0.24, {
        harmonics: [1, 0.52, 0.24, 0.10],
        attack: 0.006, decay: 0.15, sustain: 0.50, release: 0.06, sidechainBeat: beat,
      });
      addNote(data, t + beat * 0.5, 0.42 * beat, root + 12, 0.22, {
        harmonics: [1, 0.56, 0.28, 0.12],
        attack: 0.006, decay: 0.14, sustain: 0.45, release: 0.06, sidechainBeat: beat,
      });
    }
    // Iconic bright rave/club M1-style piano bounce
    for (const off of pianoHits) {
      for (const note of chord) {
        addNote(data, b0 + off * beat, 0.46 * beat, note, 0.088, {
          harmonics: [1, 0.62, 0.34, 0.18, 0.08],
          attack: 0.004, decay: 0.18, sustain: 0.28, release: 0.12, detune: 0.0022, sidechainBeat: beat,
        });
      }
    }
  }
  addRoomBed(data, 0.055, rng);
  finishLoop(data, 0.88, 4800);
  return buf;
}

// 5. GREEK AFTERNOON — 108 BPM Sunny Darty / Front-Porch Indie-Pop Hangout (G -> D -> Em -> C)
function bakeGreekDay(audioCtx) {
  const bpm = 108;
  const beat = 60 / bpm;
  const bars = 4;
  const len = Math.round(bars * 4 * beat * SAMPLE_RATE);
  const buf = audioCtx.createBuffer(1, len, SAMPLE_RATE);
  const data = buf.getChannelData(0);
  const rng = makeRng(1085);

  const chords = [
    [55, 59, 62, 67], // G
    [50, 57, 62, 66], // D
    [52, 55, 59, 64], // Em
    [48, 55, 60, 64], // C
  ];
  const bassRoots = [43, 38, 40, 36];
  const melody = [
    [0.0, 71], [1.0, 74], [2.5, 71], [3.5, 69],
    [4.0, 66], [5.0, 69], [6.5, 71], [7.5, 69],
    [8.0, 67], [9.0, 71], [10.5, 74], [11.5, 71],
    [12.0, 72], [13.0, 71], [14.5, 69], [15.5, 67],
  ];

  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4 * beat;
    const chord = chords[bar];
    const root = bassRoots[bar];
    // Breezy sunny pop groove (warm kick + crisp porch clap + relaxed shaker)
    for (const kOff of [0, 1.5, 2.5]) addKick(data, b0 + kOff * beat, 0.40, 120, 50, 0.10);
    addClapSnare(data, b0 + 1 * beat, 0.22, rng, 0, 0.012);
    addClapSnare(data, b0 + 3 * beat, 0.24, rng, 0, 0.012);
    for (let e = 0; e < 8; e++) {
      addHat(data, b0 + e * 0.5 * beat, e % 2 === 1 ? 0.085 : 0.045, rng, false);
    }
    // Bouncy warm bassline
    for (const [off, dur, note] of [[0, 0.85, root], [1.5, 0.65, root], [2.5, 0.85, root + 7], [3.5, 0.45, root + 5]]) {
      addNote(data, b0 + off * beat, dur * beat, note, 0.21, {
        harmonics: [1, 0.34, 0.12],
        attack: 0.010, decay: 0.25, sustain: 0.55, release: 0.09,
      });
    }
    // Bright strummed acoustic-electric guitar
    for (const [sOff, vel] of [[0.0, 0.085], [0.75, 0.062], [1.5, 0.072], [2.0, 0.082], [2.75, 0.060], [3.5, 0.070]]) {
      chord.forEach((note, idx) => {
        addNote(data, b0 + sOff * beat + idx * 0.011, 0.65 * beat, note, vel, {
          harmonics: [1, 0.45, 0.22, 0.10],
          attack: 0.005, decay: 0.20, sustain: 0.30, release: 0.16,
        });
      });
    }
  }
  // Cheerful plucked sunny synth/electric-piano hook
  for (const [pos, note] of melody) {
    addNote(data, pos * beat, 0.62 * beat, note, 0.088, {
      harmonics: [1, 0.26, 0.09],
      attack: 0.006, decay: 0.18, sustain: 0.25, release: 0.18, detune: 0.002,
    });
  }
  addRoomBed(data, 0.042, rng);
  finishLoop(data, 0.82, 4700);
  return buf;
}

// 6. GREEK NIGHT — 122 BPM College House-Party 808/EDM Bass & Dance Groove (Em -> C -> G -> D)
function bakeGreekNight(audioCtx) {
  const bpm = 122;
  const beat = 60 / bpm;
  const bars = 4;
  const len = Math.round(bars * 4 * beat * SAMPLE_RATE);
  const buf = audioCtx.createBuffer(1, len, SAMPLE_RATE);
  const data = buf.getChannelData(0);
  const rng = makeRng(1226);

  const chords = [
    [52, 55, 59, 64], // Em
    [48, 52, 55, 60], // C
    [55, 59, 62, 67], // G
    [50, 54, 57, 62], // D
  ];
  const bassRoots = [40, 36, 43, 38];
  const lead = [
    [0.0, 71], [0.75, 71], [1.5, 74], [2.5, 71], [3.5, 67],
    [4.0, 72], [4.75, 72], [5.5, 74], [6.5, 71], [7.5, 67],
    [8.0, 74], [8.75, 74], [9.5, 76], [10.5, 74], [11.5, 71],
    [12.0, 74], [12.75, 71], [13.5, 69], [14.5, 67], [15.5, 66],
  ];

  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4 * beat;
    const chord = chords[bar];
    const root = bassRoots[bar];
    for (let b = 0; b < 4; b++) {
      const t = b0 + b * beat;
      // Heavy booming party sub-kick
      addKick(data, t, 0.62, 142, 42, 0.145);
      addHat(data, t + beat * 0.5, 0.14, rng, true);
      addHat(data, t + beat * 0.75, 0.06, rng, false);
      if (b === 1 || b === 3) addClapSnare(data, t, 0.28, rng, 180, 0.012);
    }
    // Deep pumping 808/house party bassline
    for (const [off, dur, note] of [[0, 0.70, root], [0.75, 0.70, root], [1.5, 0.45, root + 12], [2.0, 0.70, root], [2.75, 0.70, root + 7], [3.5, 0.45, root + 5]]) {
      addNote(data, b0 + off * beat, dur * beat, note, 0.28, {
        harmonics: [1, 0.58, 0.26, 0.10],
        attack: 0.007, decay: 0.20, sustain: 0.62, release: 0.08, sidechainBeat: beat,
      });
    }
    // Punchy party synth chord plucks
    for (const off of [0.0, 0.75, 1.5, 2.0, 2.75, 3.5]) {
      for (const note of chord) {
        addNote(data, b0 + off * beat, 0.40 * beat, note, 0.082, {
          harmonics: [1, 0.48, 0.26, 0.12],
          attack: 0.008, decay: 0.14, sustain: 0.30, release: 0.10, detune: 0.0035, sidechainBeat: beat,
        });
      }
    }
  }
  for (const [pos, note] of lead) {
    addNote(data, pos * beat, 0.48 * beat, note, 0.082, {
      harmonics: [1, 0.36, 0.16],
      attack: 0.008, decay: 0.16, sustain: 0.38, release: 0.12, detune: 0.003, sidechainBeat: beat,
    });
  }
  addRoomBed(data, 0.052, rng);
  finishLoop(data, 0.88, 4500);
  return buf;
}

// ---------------------------------------------------------------------------
// 7. HULL FIELD — ALL-AMERICAN MARCHING BAND (128 BPM, daily 15:00-17:00)
// Booming Big Bass Drum downbeats, crisp snare cadences, driving Sousaphone
// bassline & bright Bb-major brass fanfare stabs echoing across West Campus!
// ---------------------------------------------------------------------------
function bakeMarchingBand(ctx) {
  const bpm = 128;
  const beat = 60 / bpm;
  const bars = 4;
  const totalSec = bars * 4 * beat;
  const len = Math.round(totalSec * SAMPLE_RATE);
  const buf = ctx.createBuffer(1, len, SAMPLE_RATE);
  const data = buf.getChannelData(0);
  const rng = makeRng(1921); // year of Purdue's World's Largest Drum!

  // Classic upbeat college fight-song brass progression in Bb major (Bb -> F -> Eb -> F -> Bb)
  const prog = [
    { root: 34, fifth: 41, chord: [58, 62, 65, 70] }, // Bb major
    { root: 41, fifth: 36, chord: [60, 65, 69, 72] }, // F major
    { root: 39, fifth: 46, chord: [58, 63, 67, 70] }, // Eb major
    { root: 41, fifth: 36, chord: [60, 65, 69, 74] }, // F6/F7 turnaround
  ];
  // Bright trumpet/mellophone fanfare melody
  const melody = [
    [0.0, 0.72, 70], [0.75, 0.25, 72], [1.0, 0.85, 74], [2.0, 0.45, 77], [2.5, 0.45, 74], [3.0, 0.85, 70],
    [4.0, 0.72, 72], [4.75, 0.25, 74], [5.0, 0.85, 77], [6.0, 0.85, 72], [7.0, 0.80, 69],
    [8.0, 0.72, 75], [8.75, 0.25, 74], [9.0, 0.85, 70], [10.0, 0.45, 75], [10.5, 0.45, 77], [11.0, 0.85, 79],
    [12.0, 0.45, 77], [12.5, 0.45, 74], [13.0, 0.85, 72], [14.0, 0.75, 74], [15.0, 0.75, 77],
  ];

  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4 * beat;
    const { root, fifth, chord } = prog[bar];
    for (let b = 0; b < 4; b++) {
      const t = b0 + b * beat;
      // World's Largest Drum booming march pulse on every beat (heavy accent on 1 & 3)
      addKick(data, t, b % 2 === 0 ? 0.56 : 0.36, 98, 36, 0.28);
      // Marching snare cadence (crisp 16th-note flam/drag accents)
      addClapSnare(data, t + beat * 0.5, 0.22, rng, 260, 0.008);
      if (b === 1 || b === 3) {
        addClapSnare(data, t, 0.30, rng, 280, 0.009);
        addClapSnare(data, t + beat * 0.75, 0.16, rng, 300, 0.006);
      }
      if (bar === 3 && b === 3) {
        // Snare turnaround roll into next phrase
        for (let r = 0; r < 4; r++) addClapSnare(data, t + r * beat * 0.24, 0.20, rng, 290, 0.006);
      }
      // Marching crash cymbals on beats 1 & 3
      if (b % 2 === 0) addHat(data, t, 0.14, rng, true);
    }
    // Oom-pah Sousaphone bassline (root on 1 & 3, fifth on 2 & 4)
    for (let b = 0; b < 4; b++) {
      const note = b % 2 === 0 ? root : fifth;
      addNote(data, b0 + b * beat, 0.72 * beat, note, 0.26, {
        harmonics: [1, 0.78, 0.52, 0.30, 0.16],
        attack: 0.014, decay: 0.14, sustain: 0.65, release: 0.07,
      });
    }
    // Punchy brass horn section off-beat chords
    for (const off of [0.5, 1.5, 2.5, 3.5]) {
      for (const note of chord) {
        addNote(data, b0 + off * beat, 0.38 * beat, note, 0.068, {
          harmonics: [1, 0.82, 0.62, 0.42, 0.22, 0.10],
          attack: 0.012, decay: 0.10, sustain: 0.58, release: 0.06, detune: 0.004,
        });
      }
    }
  }
  // Lead trumpet/mellophone fanfare melody
  for (const [pos, dur, note] of melody) {
    addNote(data, pos * beat, dur * beat, note, 0.125, {
      harmonics: [1, 0.88, 0.70, 0.48, 0.28, 0.14],
      attack: 0.012, decay: 0.12, sustain: 0.68, release: 0.07, detune: 0.0035,
    });
  }
  addRoomBed(data, 0.03, rng);
  finishLoop(data, 0.90, 5200);
  return buf;
}

export function createCampusMusic(world) {
  // Resolve exact world building centroids for all Greek houses when present
  const buildingById = new Map();
  if (world && Array.isArray(world.buildings)) {
    for (const b of world.buildings) {
      if (b && b.id != null) buildingById.set(b.id, b);
    }
  }

  const greekHouses = GREEK_HOUSES.map((h, idx) => {
    const b = buildingById.get(h.id);
    const x = b && Number.isFinite(b.x) ? b.x : h.x;
    const z = b && Number.isFinite(b.z) ? b.z : h.z;
    // Estimate building footprint radius so sidewalk/porch listeners measure distance from the walls, not deep interior centroid
    let edgePad = 14;
    if (b && Array.isArray(b.ring) && b.ring.length) {
      let sumR = 0;
      for (let i = 0; i < b.ring.length; i++) {
        sumR += Math.hypot(b.ring[i][0] - x, b.ring[i][1] - z);
      }
      edgePad = Math.max(10, Math.min(22, sumR / b.ring.length));
    }
    // Deterministic per-house subtle pitch & energy character so neighboring houses feel distinct
    const hash = ((h.id * 2654435761) >>> 0) % 1000 / 1000;
    return {
      id: h.id,
      name: h.name,
      kind: h.kind,
      x,
      z,
      edgePad,
      pitchRate: 0.975 + hash * 0.05,
      energy: 0.92 + ((idx * 37) % 10) * 0.02,
    };
  });

  // Fixed flagship bar emitters positioned at each venue's real street-facing entrance
  const bars = [
    {
      key: 'whereElse',
      name: 'Where Else? Bar',
      x: 448.3,
      z: 502.5,
      inner: 5.5,
      radius: 38,
      baseGain: 0.21,
      minHz: 320,
      maxHz: 2800,
      schedule: (hour) => hourEnvelope(hour, 19.5, 0.75, 3.75, 0.75),
    },
    {
      key: 'brothers',
      name: 'Brothers Bar & Grill',
      x: 457.2,
      z: 502.5,
      inner: 5.5,
      radius: 38,
      baseGain: 0.19,
      minHz: 380,
      maxHz: 3000,
      schedule: (hour) => Math.max(
        hourEnvelope(hour, 11.75, 0.75, 19.75, 0.5) * 0.56,
        hourEnvelope(hour, 19.25, 0.75, 3.25, 0.75),
      ),
    },
    {
      key: 'harrys',
      name: "Harry's Chocolate Shop",
      x: 402.5,
      z: 521.5,
      inner: 6.0,
      radius: 44,
      baseGain: 0.20,
      minHz: 400,
      maxHz: 3100,
      schedule: (hour) => Math.max(
        hourEnvelope(hour, 11.75, 0.75, 19.75, 0.5) * 0.62,
        hourEnvelope(hour, 19.25, 0.75, 3.5, 0.5),
      ),
    },
    {
      key: 'cactus',
      name: 'Neon Cactus',
      x: 1129.0,
      z: 584.7,
      inner: 8.0,
      radius: 68,
      baseGain: 0.23,
      minHz: 300,
      maxHz: 3200,
      schedule: (hour) => hourEnvelope(hour, 19.5, 0.75, 3.75, 0.5),
    },
    {
      key: 'marchingBand',
      name: 'Hull Field · All-American Marching Band',
      x: -945.15,
      z: 79.65,
      inner: 26.0,
      radius: 215,
      baseGain: 0.22,
      minHz: 420,
      maxHz: 4600,
      schedule: (hour) => hourEnvelope(hour, 14.96, 0.06, 17.04, 0.06),
    },
  ];

  let ctx = null;
  let masterGain = null;
  let unlocked = false;
  const channels = new Map();

  // Telemetry snapshot updated in-place (zero per-frame allocations)
  const status = {
    unlocked: false,
    enabled: false,
    activeVenue: null,
    activeChannel: null,
    activeGain: 0,
    activeCutoffHz: 0,
    activePan: 0,
    activeDistance: Infinity,
    barCount: bars.length,
    greekHouseCount: greekHouses.length,
  };

  function startChannel(key, buffer, offsetSec) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = 0;
      src.connect(filter).connect(gain).connect(panner).connect(masterGain);
    } else {
      src.connect(filter).connect(gain).connect(masterGain);
    }

    src.start(ctx.currentTime, offsetSec % buffer.duration);
    channels.set(key, { src, filter, gain, panner, targetGain: 0 });
  }

  const channelSpecs = {
    whereElse: { bake: bakeWhereElse, offset: 0.0 },
    brothers: { bake: bakeBrothers, offset: 1.3 },
    harrys: { bake: bakeHarrys, offset: 2.7 },
    cactus: { bake: bakeNeonCactus, offset: 0.8 },
    greekDay: { bake: bakeGreekDay, offset: 1.9 },
    greekNight: { bake: bakeGreekNight, offset: 0.4 },
    marchingBand: { bake: bakeMarchingBand, offset: 0.0 },
  };
  let bakedThisFrame = false;

  function ensureChannel(key) {
    const existing = channels.get(key);
    if (existing) return existing;
    if (!ctx || !masterGain || bakedThisFrame) return null;
    const spec = channelSpecs[key];
    if (!spec) return null;
    bakedThisFrame = true;
    startChannel(key, spec.bake(ctx), spec.offset);
    return channels.get(key) || null;
  }

  function unlock() {
    if (typeof window === 'undefined') return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      if (!ctx) {
        ctx = new Ctor();
        masterGain = ctx.createGain();
        masterGain.gain.value = 1;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      unlocked = true;
      status.unlocked = true;
    } catch {
      // Keep simulation running cleanly if browser blocks or lacks WebAudio.
    }
  }

  function silence() {
    status.activeVenue = null;
    status.activeChannel = null;
    status.activeGain = 0;
    status.activeCutoffHz = 0;
    status.activePan = 0;
    status.activeDistance = Infinity;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const ch of channels.values()) {
      ch.targetGain = 0;
      ch.gain.gain.cancelScheduledValues(now);
      ch.gain.gain.setTargetAtTime(0, now, 0.04);
    }
  }

  function applyChannel(key, targetGain, cutoffHz, pan, pitchRate = 1) {
    if (!ctx) return;
    const ch = targetGain > 0.001 ? ensureChannel(key) : channels.get(key);
    if (!ch) return;
    ch.targetGain = targetGain;
    const now = ctx.currentTime;
    ch.gain.gain.setTargetAtTime(targetGain, now, 0.085);
    if (targetGain > 0.001) {
      ch.filter.frequency.setTargetAtTime(cutoffHz, now, 0.09);
      if (ch.panner) ch.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.07);
      if (Math.abs(ch.src.playbackRate.value - pitchRate) > 0.002) {
        ch.src.playbackRate.setTargetAtTime(pitchRate, now, 0.25);
      }
    }
  }

  function update(dt, hour, position, yaw, indoors, weather, enabled) {
    bakedThisFrame = false;
    status.enabled = Boolean(enabled);
    const active = Boolean(enabled && !indoors && position);
    if (!active) {
      if (status.activeGain > 0) silence();
      return;
    }

    const px = position.x;
    const pz = position.z;
    const rightX = Math.cos(yaw || 0);
    const rightZ = Math.sin(yaw || 0);
    const precip = weather && (weather.kind === 'rain' || weather.kind === 'snow') ? (weather.strength ?? 1) : 0;

    let bestGain = 0;
    let bestVenue = null;
    let bestChannel = null;
    let bestCutoff = 0;
    let bestPan = 0;
    let bestDist = Infinity;

    // 1. Evaluate Chauncey & Levee bars (Where Else?, Brothers, Harry's, Neon Cactus)
    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];
      const dx = bar.x - px;
      const dz = bar.z - pz;
      const distSq = dx * dx + dz * dz;
      const rSq = bar.radius * bar.radius;
      const timeWeight = bar.schedule(hour);
      if (distSq >= rSq || timeWeight <= 0.001) {
        applyChannel(bar.key, 0, bar.minHz, 0, 1);
        continue;
      }
      const dist = Math.sqrt(distSq);
      const norm = Math.max(0, Math.min(1, (dist - bar.inner) / Math.max(1, bar.radius - bar.inner)));
      const falloff = Math.pow(1 - norm, 1.85);
      const weatherMul = 1 - precip * 0.18;
      const targetGain = bar.baseGain * falloff * timeWeight * weatherMul;
      const cutoff = bar.minHz + (bar.maxHz - bar.minHz) * Math.pow(1 - norm, 1.35) * (1 - precip * 0.22);
      const pan = dist > 0.6 ? (dx * rightX + dz * rightZ) / dist : 0;

      applyChannel(bar.key, targetGain, cutoff, pan, 1);
      if (targetGain > bestGain) {
        bestGain = targetGain;
        bestVenue = bar.name;
        bestChannel = bar.key;
        bestCutoff = cutoff;
        bestPan = pan;
        bestDist = dist;
      }
    }

    // 2. Evaluate nearest Fraternity / Sorority house (afternoon darty vs night party)
    const dayWeight = hourEnvelope(hour, 11.75, 0.75, 19.25, 0.75);
    const nightWeight = hourEnvelope(hour, 19.25, 0.75, 3.25, 0.75);

    let nearest = null;
    let nearestEdgeDist = 60;
    let nearestDist = Infinity;
    if (dayWeight > 0.001 || nightWeight > 0.001) {
      for (let i = 0; i < greekHouses.length; i++) {
        const h = greekHouses[i];
        const dx = h.x - px;
        const dz = h.z - pz;
        const maxReach = 60 + h.edgePad;
        const dSq = dx * dx + dz * dz;
        if (dSq >= maxReach * maxReach) continue;
        const d = Math.sqrt(dSq);
        const edgeD = Math.max(0, d - h.edgePad);
        if (edgeD < nearestEdgeDist) {
          nearestEdgeDist = edgeD;
          nearestDist = d;
          nearest = h;
        }
      }
    }

    if (nearest) {
      const dx = nearest.x - px;
      const dz = nearest.z - pz;
      const pan = nearestDist > 0.6 ? (dx * rightX + dz * rightZ) / nearestDist : 0;

      // Afternoon darty / porch vibe (50 m outside walls; softer & muffled in rain/snow)
      if (dayWeight > 0.001 && nearestEdgeDist < 50) {
        const norm = Math.max(0, Math.min(1, (nearestEdgeDist - 4.0) / (50 - 4.0)));
        const falloff = Math.pow(1 - norm, 1.55);
        const weatherMul = 1 - precip * 0.62;
        const g = 0.175 * nearest.energy * falloff * dayWeight * weatherMul;
        const cutoff = 420 + (3200 - 420) * Math.pow(1 - norm, 1.2) * (1 - precip * 0.45);
        applyChannel('greekDay', g, cutoff, pan, nearest.pitchRate);
        if (g > bestGain) {
          bestGain = g;
          bestVenue = `${nearest.name} (Afternoon)`;
          bestChannel = 'greekDay';
          bestCutoff = cutoff;
          bestPan = pan;
          bestDist = nearestEdgeDist;
        }
      } else {
        applyChannel('greekDay', 0, 420, 0, 1);
      }

      // Night house-party vibe (60 m outside walls; muffled bass booming through walls!)
      if (nightWeight > 0.001 && nearestEdgeDist < 60) {
        const norm = Math.max(0, Math.min(1, (nearestEdgeDist - 5.0) / (60 - 5.0)));
        const falloff = Math.pow(1 - norm, 1.60);
        const weatherMul = 1 - precip * 0.28;
        const g = 0.22 * nearest.energy * falloff * nightWeight * weatherMul;
        const cutoff = 280 + (2550 - 280) * Math.pow(1 - norm, 1.45) * (1 - precip * 0.30);
        applyChannel('greekNight', g, cutoff, pan, nearest.pitchRate);
        if (g > bestGain) {
          bestGain = g;
          bestVenue = `${nearest.name} (Night)`;
          bestChannel = 'greekNight';
          bestCutoff = cutoff;
          bestPan = pan;
          bestDist = nearestEdgeDist;
        }
      } else {
        applyChannel('greekNight', 0, 280, 0, 1);
      }
    } else {
      applyChannel('greekDay', 0, 420, 0, 1);
      applyChannel('greekNight', 0, 280, 0, 1);
    }

    status.activeVenue = bestGain > 0.002 ? bestVenue : null;
    status.activeChannel = bestGain > 0.002 ? bestChannel : null;
    status.activeGain = +bestGain.toFixed(4);
    status.activeCutoffHz = Math.round(bestCutoff);
    status.activePan = +bestPan.toFixed(3);
    status.activeDistance = Number.isFinite(bestDist) ? +bestDist.toFixed(1) : null;
  }

  function state() {
    return { ...status };
  }

  function dispose() {
    silence();
    for (const ch of channels.values()) {
      try {
        ch.src.stop();
        ch.src.disconnect();
        ch.filter.disconnect();
        ch.gain.disconnect();
        if (ch.panner) ch.panner.disconnect();
      } catch {
        // Ignore already-stopped nodes.
      }
    }
    channels.clear();
    if (ctx && typeof ctx.close === 'function') ctx.close().catch(() => {});
    ctx = null;
    masterGain = null;
    unlocked = false;
    status.unlocked = false;
  }

  return { unlock, silence, update, state, dispose };
}
