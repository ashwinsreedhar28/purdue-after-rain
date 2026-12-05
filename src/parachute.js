import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue Old Gold & Black Ram-Air Parachute + Skydiving Controller
// - Jump out of any airborne flyable aircraft over KLAF or Purdue campus!
// - Full steerable horizontal glide (W/A/S/D or Arrows + mouse look) and
//   variable descent speed control:
//     * Space / ArrowDown : Flare / Slow float descent (~1.8 m/s sink, pinpoint landing)
//     * Neutral           : Smooth cruise glide (~4.8 m/s sink, ~10.5 m/s forward)
//     * Shift / Z / ArrowUp : Dive / Fast descent (~12.5 m/s sink, ~16 m/s forward)
// - Pre-baked zero-createOscillator() WebAudio canopy-pop, wind-rush & touchdown SFX.
// - Strictly hidden when idle (+0 idle draw calls, +0 textures, +0 mobile boot RAM).

const M_TO_FT = 3.28084;

function createParachuteAudio() {
  let ctx = null;
  let windBuf = null;
  let popBuf = null;
  let landBuf = null;
  let windSrc = null;
  let windGain = null;
  let windFilter = null;
  let active = false;

  function ensureContext() {
    if (ctx) return ctx;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  // Deterministic PRNG for noise buffers (zero Math.random allocations at runtime)
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return (s / 4294967296) * 2 - 1;
    };
  }

  function bakeWindLoop(audioCtx) {
    const sr = audioCtx.sampleRate || 44100;
    const dur = 2.4;
    const n = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, n, sr);
    const ch = buf.getChannelData(0);
    const rand = makeRng(0x50415241);
    let lp1 = 0;
    let lp2 = 0;
    let hp = 0;
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const white = rand();
      // Smooth brown-pink wind bed + subtle canopy flutter modulation
      lp1 += (white - lp1) * 0.085;
      lp2 += (lp1 - lp2) * 0.055;
      hp = 0.96 * (hp + lp2 - prev);
      prev = lp2;
      const t = i / sr;
      const gust = 0.84 + 0.16 * Math.sin(t * Math.PI * 2 / dur * 2) + 0.08 * Math.sin(t * Math.PI * 2 / dur * 5 + 0.7);
      ch[i] = T.MathUtils.clamp((lp2 * 1.65 + hp * 0.6) * gust * 0.42, -0.85, 0.85);
    }
    // Crossfade loop seam (last 80ms -> first 80ms) for click-free infinite looping
    const fade = Math.min(Math.floor(sr * 0.08), Math.floor(n * 0.15));
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      ch[i] = ch[i] * k + ch[n - fade + i] * (1 - k);
    }
    return buf;
  }

  function bakeCanopyPop(audioCtx) {
    const sr = audioCtx.sampleRate || 44100;
    const dur = 0.52;
    const n = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, n, sr);
    const ch = buf.getChannelData(0);
    const rand = makeRng(0x43414e4f);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const white = rand();
      lp += (white - lp) * 0.14;
      // Snappy fabric billow + deep nylon bass thump
      const billowEnv = Math.exp(-t * 7.5) * Math.min(1, t / 0.018);
      const thump = Math.sin(2 * Math.PI * (88 * Math.exp(-t * 5.2)) * t) * Math.exp(-t * 11.5);
      ch[i] = T.MathUtils.clamp((lp * 1.45 * billowEnv + thump * 0.55) * 0.65, -0.9, 0.9);
    }
    return buf;
  }

  function bakeTouchdown(audioCtx) {
    const sr = audioCtx.sampleRate || 44100;
    const dur = 0.24;
    const n = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, n, sr);
    const ch = buf.getChannelData(0);
    const rand = makeRng(0x4c414e44);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      lp += (rand() - lp) * 0.12;
      const env = Math.exp(-t * 18) * Math.min(1, t / 0.008);
      const thud = Math.sin(2 * Math.PI * (72 * Math.exp(-t * 8)) * t) * Math.exp(-t * 16);
      ch[i] = T.MathUtils.clamp((thud * 0.55 + lp * 0.75 * env) * 0.6, -0.85, 0.85);
    }
    return buf;
  }

  function unlock() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  }

  function playOneShot(kind, soundEnabled = true) {
    if (!soundEnabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state === 'suspended') return;
    if (kind === 'pop' && !popBuf) popBuf = bakeCanopyPop(audioCtx);
    if (kind === 'land' && !landBuf) landBuf = bakeTouchdown(audioCtx);
    const buf = kind === 'pop' ? popBuf : landBuf;
    if (!buf) return;
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const g = audioCtx.createGain();
      g.gain.value = kind === 'pop' ? 0.34 : 0.26;
      src.connect(g);
      g.connect(audioCtx.destination);
      src.start();
    } catch {
      // Ignore audio errors
    }
  }

  function startWind(audioCtx) {
    if (windSrc) return;
    if (!windBuf) windBuf = bakeWindLoop(audioCtx);
    const src = audioCtx.createBufferSource();
    src.buffer = windBuf;
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.7;
    const gain = audioCtx.createGain();
    gain.gain.value = 0.0001;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
    windSrc = src;
    windFilter = filter;
    windGain = gain;
  }

  function updateWind(isOn, speedNorm = 0.4, soundEnabled = true) {
    if (!isOn || !soundEnabled) {
      if (active && windGain && ctx) {
        windGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      }
      active = false;
      return;
    }
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state === 'suspended') return;
    startWind(audioCtx);
    active = true;
    const s = T.MathUtils.clamp(speedNorm, 0, 1);
    const now = audioCtx.currentTime;
    windGain.gain.setTargetAtTime(0.06 + s * 0.20, now, 0.08);
    windFilter.frequency.setTargetAtTime(340 + s * 1450, now, 0.08);
    windSrc.playbackRate.setTargetAtTime(0.82 + s * 0.56, now, 0.08);
  }

  function silence() {
    updateWind(false, 0, false);
  }

  function dispose() {
    if (windSrc) {
      try { windSrc.stop(); } catch {}
      try { windSrc.disconnect(); } catch {}
      windSrc = null;
    }
    if (windFilter) { try { windFilter.disconnect(); } catch {} windFilter = null; }
    if (windGain) { try { windGain.disconnect(); } catch {} windGain = null; }
    if (ctx) { try { ctx.close(); } catch {} ctx = null; }
  }

  return { unlock, playPop: s => playOneShot('pop', s), playLand: s => playOneShot('land', s), updateWind, silence, dispose };
}

// Build a crisp 9-cell Purdue Old Gold & Black Ram-Air Parachute Canopy + Harness Lines
// (0 textures, 2 tiny merged draw calls only while skydiving, 0 when idle)
function buildCanopyRig() {
  const root = new T.Group();
  root.name = 'Purdue Parachute Rig';
  root.visible = false;

  const canopyPivot = new T.Group();
  canopyPivot.position.set(0, 1.38, 0); // pivots at harness shoulder point above avatar waist
  root.add(canopyPivot);

  const cells = 9;
  const halfSpan = 2.85;
  const chord = 2.35;
  const archBaseY = 3.25;
  const archDrop = 0.72; // gentle downward curve toward outer wingtips
  const cellDepth = 0.34;

  // Alternating Purdue Old Gold, Charcoal Black, and Warm Cream ram-air cells
  const cellColors = [
    '#1b1d22', // outer tip black
    '#cfb991', // Old Gold
    '#1b1d22', // Black
    '#e4cb96', // Bright Old Gold
    '#f4ecdc', // Center Purdue Cream/Gold highlight
    '#e4cb96', // Bright Old Gold
    '#1b1d22', // Black
    '#cfb991', // Old Gold
    '#1b1d22', // outer tip black
  ];

  const parts = [];
  const tmpColor = new T.Color();
  const pushPart = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const count = g.attributes.position.count;
    const cols = new Float32Array(count * 3);
    tmpColor.set(hex);
    for (let i = 0; i < count; i++) tmpColor.toArray(cols, i * 3);
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    parts.push(g);
  };

  // Canopy arch curve helper: u in [-1, 1] across span
  const spanX = u => u * halfSpan;
  const spanY = u => archBaseY - u * u * archDrop;
  const spanSlope = u => -2 * u * archDrop / halfSpan; // dy/dx

  const cellW = (halfSpan * 2) / cells;
  for (let i = 0; i < cells; i++) {
    const u = ((i + 0.5) / cells) * 2 - 1;
    const cx = spanX(u);
    const cy = spanY(u);
    const tiltZ = Math.atan(spanSlope(u));
    const localChord = chord * (1 - 0.14 * u * u);
    const localThick = cellDepth * (1 - 0.28 * u * u);

    // Inflated upper airfoil cell block
    const cellGeo = new T.BoxGeometry(cellW * 0.96, localThick, localChord);
    cellGeo.rotateZ(tiltZ);
    cellGeo.translate(cx, cy, -0.05);
    pushPart(cellGeo, cellColors[i]);

    // Dark leading-edge ram-air intake scoop opening (front +Z face of canopy)
    const scoopGeo = new T.BoxGeometry(cellW * 0.78, localThick * 0.62, 0.06);
    scoopGeo.rotateZ(tiltZ);
    scoopGeo.translate(cx, cy - localThick * 0.06, localChord * 0.5 - 0.04);
    pushPart(scoopGeo, '#14161a');

    // Subtle trailing-edge stabilizer trim stripe
    const trailGeo = new T.BoxGeometry(cellW * 0.94, localThick * 0.42, 0.18);
    trailGeo.rotateZ(tiltZ);
    trailGeo.translate(cx, cy - localThick * 0.12, -localChord * 0.5 - 0.02);
    pushPart(trailGeo, i % 2 === 0 ? '#cfb991' : '#22252b');
  }

  // Wingtip vertical stabilizer endplates (classic sporty ram-air look)
  for (const side of [-1, 1]) {
    const tipX = spanX(side);
    const tipY = spanY(side) - 0.24;
    const stabGeo = new T.BoxGeometry(0.06, 0.58, chord * 0.74);
    stabGeo.rotateZ(side * -0.18);
    stabGeo.translate(tipX, tipY, -0.08);
    pushPart(stabGeo, '#cfb991');
  }

  // Compact parachute backpack container & shoulder harness straps on player's back
  const packGeo = new T.BoxGeometry(0.36, 0.48, 0.18);
  packGeo.translate(0, -0.16, -0.24);
  pushPart(packGeo, '#1f2228');
  const packAccent = new T.BoxGeometry(0.30, 0.10, 0.19);
  packAccent.translate(0, -0.04, -0.245);
  pushPart(packAccent, '#cfb991');
  for (const side of [-1, 1]) {
    const strap = new T.BoxGeometry(0.06, 0.44, 0.22);
    strap.translate(side * 0.15, -0.12, -0.12);
    pushPart(strap, '#25282f');
  }

  const canopyGeo = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  const canopyMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const canopyMesh = new T.Mesh(canopyGeo, canopyMat);
  canopyMesh.castShadow = false;
  canopyMesh.receiveShadow = false;
  canopyMesh.raycast = () => {};
  canopyPivot.add(canopyMesh);

  // Suspension lines converging from canopy cell corners to left/right shoulder risers
  const lineCoords = [];
  const lineAnchorsU = [-0.95, -0.68, -0.38, -0.12, 0.12, 0.38, 0.68, 0.95];
  for (const u of lineAnchorsU) {
    const side = u < 0 ? -1 : 1;
    const riserX = side * 0.22;
    const riserY = 0.08;
    const riserZ = -0.05;
    const tx = spanX(u);
    const ty = spanY(u) - 0.16;
    const c = chord * (1 - 0.14 * u * u);
    // Front A-line and rear D-line
    lineCoords.push(riserX, riserY, riserZ, tx, ty, c * 0.34);
    lineCoords.push(riserX, riserY, riserZ, tx, ty, -c * 0.36);
  }
  // Center steering toggle lines down to pilot's raised hands
  for (const side of [-1, 1]) {
    lineCoords.push(side * 0.22, 0.08, -0.05, side * 0.28, -0.06, 0.12);
  }
  const lineGeo = new T.BufferGeometry();
  lineGeo.setAttribute('position', new T.Float32BufferAttribute(lineCoords, 3));
  const lineMat = new T.LineBasicMaterial({ color: '#2b2e36', transparent: true, opacity: 0.88 });
  const linesMesh = new T.LineSegments(lineGeo, lineMat);
  linesMesh.raycast = () => {};
  canopyPivot.add(linesMesh);

  function dispose() {
    canopyGeo.dispose();
    canopyMat.dispose();
    lineGeo.dispose();
    lineMat.dispose();
  }

  return { root, canopyPivot, dispose };
}

export function buildParachute(scene, world) {
  const rig = buildCanopyRig();
  scene.add(rig.root);
  const audio = createParachuteAudio();

  let active = false;
  let phase = 'IDLE'; // 'IDLE' | 'FREEFALL' | 'OPENING' | 'GLIDING'
  let phaseTimer = 0;
  let deployScale = 0;
  let heading = 0; // radians: forward = (sin h, cos h)
  let horizSpeed = 0;
  let sinkRate = 0;
  let bank = 0;
  let canopyPitch = 0;
  let descentMode = 'GLIDE'; // 'FLARE' | 'GLIDE' | 'DIVE'
  let agl = 0;
  let lastNotice = '';
  let lastRuntime = 0;

  function surfaceFloor(x, z, curY, fountainFloorAt) {
    const g = world.ground(x, z);
    const f = fountainFloorAt ? fountainFloorAt(x, z) : -Infinity;
    const b = world.buildingAt?.(x, z);
    // Allow landing cleanly on rooftops if approaching from above
    const roof = (b && curY >= b.top - 0.65) ? b.top + 0.02 : -Infinity;
    return Math.max(g, f, roof);
  }

  function deploy(jumpState, soundEnabled = true) {
    if (!jumpState) return false;
    active = true;
    phase = 'FREEFALL';
    phaseTimer = 0;
    deployScale = 0.06;
    heading = Number.isFinite(jumpState.heading) ? jumpState.heading : 0;
    horizSpeed = T.MathUtils.clamp((jumpState.speed || 24) * 0.42, 6, 15);
    sinkRate = 6.5;
    bank = 0;
    canopyPitch = 0;
    descentMode = 'GLIDE';
    agl = Math.max(0, jumpState.agl || 30);
    lastNotice = '';

    rig.root.visible = true;
    rig.root.position.set(jumpState.x, jumpState.y, jumpState.z);
    rig.root.rotation.set(0, heading, 0);
    rig.canopyPivot.scale.set(0.06, 0.06, 0.06);
    rig.canopyPivot.rotation.set(0, 0, 0);

    audio.unlock();
    audio.updateWind(true, 0.65, soundEnabled);
    return true;
  }

  function cancel() {
    if (!active) return;
    active = false;
    phase = 'IDLE';
    deployScale = 0;
    rig.root.visible = false;
    audio.silence();
  }

  function step(dt, inputs = {}, env = {}) {
    if (!active) return false;
    const cdt = Math.min(Math.max(dt, 0), 0.05);
    const {
      forward = 0,
      strafe = 0,
      slow = false,
      fast = false,
      soundEnabled = true,
    } = inputs;
    const {
      position,
      velocity,
      avatar,
      blocked,
      clampPlayable,
      fountainFloorAt,
      worldNotice,
    } = env;
    if (!position) return false;

    phaseTimer += cdt;

    // Short dramatic 0.52s freefall before automatic ripcord deployment (or instant on Space!)
    if (phase === 'FREEFALL') {
      sinkRate = Math.min(20, sinkRate + 14.5 * cdt);
      if (slow || phaseTimer >= 0.52) {
        phase = 'OPENING';
        phaseTimer = 0;
        audio.playPop(soundEnabled);
      }
    }

    if (phase === 'OPENING') {
      const k = T.MathUtils.clamp(phaseTimer / 0.42, 0, 1);
      // Elastic overshoot bloom as canopy fills with air
      deployScale = 0.06 + 0.94 * (1 - Math.pow(1 - k, 3));
      // Strong upward canopy opening arrest slows freefall smoothly
      sinkRate = T.MathUtils.lerp(sinkRate, 4.6, Math.min(1, cdt * 7.5));
      if (k >= 1) {
        deployScale = 1;
        phase = 'GLIDING';
      }
    }

    // Determine descent speed mode & target kinematics
    let targetSink = 4.8;
    let targetFwd = 10.2;
    let targetPitch = 0.04;
    if (phase === 'FREEFALL') {
      descentMode = 'FREEFALL';
      targetSink = sinkRate;
      targetFwd = horizSpeed;
      targetPitch = 0.25;
    } else if (slow && !fast) {
      // Flare / slow float descent for pinpoint landings (hold S + Space for near-vertical hover)
      descentMode = 'FLARE';
      targetSink = 1.75;
      targetFwd = forward > 0.1 ? 6.2 : forward < -0.1 ? 0.8 : 2.6;
      targetPitch = -0.26;
    } else if (fast && !slow) {
      // Spiral/steep dive for rapid drop onto campus
      descentMode = 'DIVE';
      targetSink = 12.6;
      targetFwd = 15.8;
      targetPitch = 0.28;
    } else {
      descentMode = 'GLIDE';
      if (forward > 0.1) {
        targetFwd = 13.6;
        targetSink = 5.4;
        targetPitch = 0.12;
      } else if (forward < -0.1) {
        targetFwd = 3.6;
        targetSink = 3.1;
        targetPitch = -0.14;
      } else {
        targetFwd = 9.4;
        targetSink = 4.6;
        targetPitch = 0.03;
      }
    }

    // Smooth steering & banking under canopy
    const turnInput = T.MathUtils.clamp(strafe, -1, 1);
    const turnRate = descentMode === 'DIVE' ? 2.15 : descentMode === 'FLARE' ? 1.25 : 1.72;
    heading -= turnInput * turnRate * cdt;
    const targetBank = turnInput * (descentMode === 'DIVE' ? 0.54 : 0.38);
    bank = T.MathUtils.lerp(bank, targetBank, Math.min(1, cdt * 6.5));
    canopyPitch = T.MathUtils.lerp(canopyPitch, targetPitch, Math.min(1, cdt * 5.5));

    if (phase !== 'FREEFALL') {
      sinkRate = T.MathUtils.lerp(sinkRate, targetSink, Math.min(1, cdt * 5.2));
      horizSpeed = T.MathUtils.lerp(horizSpeed, targetFwd, Math.min(1, cdt * 4.5));
    }

    // Horizontal & vertical integration
    const vx = Math.sin(heading) * horizSpeed;
    const vz = Math.cos(heading) * horizSpeed;
    const vy = -sinkRate;

    let nx = position.x + vx * cdt;
    let nz = position.z + vz * cdt;
    const ny = position.y + vy * cdt;

    // Gentle airspace safety clamp so player can glide freely between KLAF & Campus
    // and smoothly gets guided inside playable bounds as they descend below 32m AGL
    nx = T.MathUtils.clamp(nx, -3420, 1660);
    nz = T.MathUtils.clamp(nz, -1120, 2420);
    const curGround = world.ground(nx, nz);
    const estAgl = ny - curGround;
    if (clampPlayable && estAgl < 32) {
      const [cx, cz] = clampPlayable(nx, nz);
      const pull = T.MathUtils.clamp((32 - estAgl) / 28, 0, 1);
      nx = T.MathUtils.lerp(nx, cx, pull * Math.min(1, cdt * 6));
      nz = T.MathUtils.lerp(nz, cz, pull * Math.min(1, cdt * 6));
    }

    // Wall collision deflection (prevents gliding sideways into a building interior)
    if (blocked) {
      if (!blocked(nx, position.z, Math.max(ny, position.y))) position.x = nx;
      if (!blocked(position.x, nz, Math.max(ny, position.y))) position.z = nz;
    } else {
      position.x = nx;
      position.z = nz;
    }

    const floorY = surfaceFloor(position.x, position.z, position.y, fountainFloorAt) + 0.30;
    position.y = Math.max(ny, floorY);
    agl = Math.max(0, position.y - floorY);
    if (velocity) velocity.set(vx, vy, vz);

    // Pose avatar hanging smoothly beneath the harness
    if (avatar?.model) {
      avatar.model.rotation.y = heading;
      avatar.model.rotation.z = -bank * 0.45;
      avatar.pose?.(0, false, true, 0, 0, 0);
    }

    // Sync 3D canopy & harness rig
    const sway = Math.sin(lastRuntime * 2.2) * 0.035;
    rig.root.visible = true;
    rig.root.position.copy(position);
    rig.root.rotation.set(0, heading, 0);
    rig.canopyPivot.scale.set(deployScale, deployScale, deployScale);
    rig.canopyPivot.rotation.set(canopyPitch, 0, -bank + sway);

    // Modulate wind rush audio with descent & forward speed
    const speedNorm = T.MathUtils.clamp((sinkRate - 1.5) / 11.5 * 0.72 + (horizSpeed / 16) * 0.28, 0, 1);
    audio.updateWind(true, speedNorm, soundEnabled);

    // Touchdown check!
    if (position.y <= floorY + 0.04) {
      // Ensure final landing spot sits cleanly inside playable bounds
      if (clampPlayable) {
        const [lx, lz] = clampPlayable(position.x, position.z);
        position.x = lx;
        position.z = lz;
        const safeFloor = surfaceFloor(lx, lz, position.y + 1, fountainFloorAt) + 0.30;
        position.y = safeFloor;
      }
      if (velocity) velocity.set(0, 0, 0);
      if (avatar?.model) {
        avatar.model.rotation.z = 0;
        avatar.relaxed?.();
      }
      active = false;
      phase = 'IDLE';
      rig.root.visible = false;
      audio.silence();
      audio.playLand(soundEnabled);
      lastNotice = '🪂 Touchdown! Landed safely under the Purdue canopy.';
      worldNotice?.(lastNotice);
      return false;
    }

    return true;
  }

  function update(dt, runtime, cameraPos, weather, soundEnabled = true) {
    lastRuntime = runtime;
    if (!active) {
      if (rig.root.visible) rig.root.visible = false;
      return;
    }
    if (!soundEnabled) audio.silence();
  }

  function state() {
    return {
      active,
      phase,
      descentMode,
      heading,
      horizSpeed: +horizSpeed.toFixed(1),
      sinkRate: +sinkRate.toFixed(1),
      agl: +agl.toFixed(1),
      altitudeFt: Math.round(agl * M_TO_FT),
      bank: +bank.toFixed(3),
      deployScale: +deployScale.toFixed(2),
    };
  }

  function hudText(isTouch = false) {
    if (!active) return '';
    const altFt = Math.round(agl * M_TO_FT);
    const modeTag = phase === 'FREEFALL'
      ? 'FREEFALL'
      : descentMode === 'FLARE'
        ? 'SLOW FLARE'
        : descentMode === 'DIVE'
          ? 'FAST DIVE'
          : 'GLIDE';
    const hint = isTouch ? 'Stick Steer · Hold Flare · Hold Dive' : 'WASD Steer · Space Slow · Shift Dive';
    return `🪂 Parachute · ${altFt} ft · ${modeTag} (${sinkRate.toFixed(1)} m/s) · ${hint}`;
  }

  function dispose() {
    cancel();
    audio.dispose();
    rig.dispose();
    scene.remove(rig.root);
  }

  return {
    root: rig.root,
    active: () => active,
    isDiving: () => active && (descentMode === 'DIVE' || phase === 'FREEFALL'),
    heading: () => heading,
    deploy,
    cancel,
    step,
    update,
    state,
    hudText,
    unlockAudio: audio.unlock,
    silence: audio.silence,
    dispose,
  };
}
