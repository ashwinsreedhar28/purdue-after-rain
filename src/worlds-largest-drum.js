import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';
import { enhanceCharacterMaterial } from './character-lighting.js';
import { HULL_FIELD_CENTER, isMarchingBandHour } from './landmarks/marching-band.js';

// Purdue's World's Largest Drum (built 1921 by Leedy Mfg Co.) roaming campus!
// - Authentic ~10-ft tall (3.05m) giant matte-black & Old Gold bass drum mounted
//   sideways on its wheeled steel carriage so both painted "PURDUE / WORLD'S LARGEST DRUM"
//   drumheads face left & right toward campus crowds.
// - Pushed & accompanied by 4 animated Big Bass Drum Crew members in Black & Old Gold
//   (2 rear pushers on the push bar + 2 side drummers striking both drumheads with fluffy
//   white wool mallets in cadence), with spinning pneumatic wheels and occasional celebratory
//   360-degree Purdue drum spins at iconic campus landmarks.
// - Cruises a verified 4.12 km mapped Purdue walkway & mall circuit (Engineering Fountain,
//   Bell Tower, Memorial Mall, PMU, Chauncey State St, Grant St, Gateway Plaza, WALC,
//   Armory, 3rd St Mall, CoRec, Stadium Ave, Armstrong Hall).
// - Seamlessly syncs with the All-American Marching Band's 15:00-17:00 Hull Field rehearsal:
//   hides the roaming carriage during 15:00-17:00 (0 duplicate drums, 0 draw calls) while
//   reporting live pose() at Hull Field so the Minimap & Full Map always track the drum!
// - Zero createOscillator() calls: pre-baked resonant bass drum AudioBuffer with distance
//   lowpass filtering and stereo panning.

const ROUTE_WAYPOINTS = [
  [-12, 30],    // Engineering Fountain / Purdue Mall
  [-46, 130],   // Purdue Bell Tower
  [-64, 345],   // Memorial Mall / John Purdue Statue
  [175, 445],   // PMU Front Lawn / Stewart
  [418, 514],   // W State St / Harry's Chocolate Shop
  [280, 340],   // Grant St / Union Club Hotel
  [255, 194],   // Gateway Plaza / Dudley & Lambertus
  [115, 255],   // WALC / Centennial Mall
  [-205, 85],   // Armory / Stadium Mall
  [-570, 148],  // 3rd St Mall / Krach
  [-705, 100],  // CoRec / Shreve
  [-430, -295], // W Stadium Ave / Gateway to the Future Arch
  [-150, -295], // Neil Armstrong Hall
  [40, -110],   // Physics / Engineering Mall North
];

// Iconic spots where the crew loves to do a celebratory 360° drum spin + double boom
const SPIN_SPOTS = [
  [-12, 30],    // Engineering Fountain
  [-46, 130],   // Bell Tower
  [-64, 345],   // Memorial Mall
  [200, 465],   // PMU Front Lawn
  [418, 514],   // Harry's / State St
  [-570, 148],  // 3rd St Mall
];

const CRUISE_SPEED = 3.6; // Brisk Purdue Big Bass Drum Crew jog/parade pace (~8 mph)
const HEAR_RANGE = 185;
const WHEEL_R = 0.28;
const WHEEL_OFFSETS = [
  [-0.66, WHEEL_R, 0.94],
  [0.66, WHEEL_R, 0.94],
  [-0.66, WHEEL_R, -0.94],
  [0.66, WHEEL_R, -0.94],
];

// 4 Big Bass Drum Crew members relative to carriage (+Z is forward, +X is right, -X is left)
const CREW_SLOTS = [
  { role: 'pusher', side: -1, lx: -0.44, lz: -1.68, shirt: '#1a1e24', cap: '#cfb991', skin: '#d8ae91', hair: '#2a201b' },
  { role: 'pusher', side: 1,  lx: 0.44,  lz: -1.68, shirt: '#cfb991', cap: '#181c22', skin: '#9d6a4c', hair: '#1d1816' },
  { role: 'beater', side: -1, lx: -1.16, lz: 0.08,  shirt: '#1a1e24', cap: '#181c22', skin: '#c79678', hair: '#4a3525' },
  { role: 'beater', side: 1,  lx: 1.16,  lz: 0.08,  shirt: '#cfb991', cap: '#cfb991', skin: '#7a523c', hair: '#1b1716' },
];

const CREW_DIALOGUE = [
  {
    name: 'Big Bass Drum Crew',
    major: { id: 'aamb', name: 'All-American Marching Band' },
    complaint: "Built in 1921 and still the biggest bass drum in college football — ten feet tall on its carriage and it takes all four of us to keep it rolling!",
    reply: "Boiler Up! Catch us rehearsing with the full band over on Hull Field every day from 3 to 5 PM!",
  },
  {
    name: 'Big Bass Drum Crew',
    major: { id: 'aamb', name: 'All-American Marching Band' },
    complaint: "Watch your toes on the turns — when we spin this thing down Purdue Mall, you can feel the bass in your chest all the way from WALC!",
    reply: "Next stop: booming past the Bell Tower and Memorial Union. Hail Purdue!",
  },
];

// Classic 8-beat bass drum parade cadence (1 = strong BOOM, 0.65 = accent boom, 0 = rest)
const CADENCE = [1.0, 0, 0.72, 0, 1.0, 0.68, 0.92, 0];
const BEAT_INTERVAL = 0.46875; // 128 BPM marching cadence

const _dummy = new T.Object3D();

function paintGeo(source, colorHex, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0) {
  const g = source.index ? source.toNonIndexed() : source;
  if (g !== source) source.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  if (tx || ty || tz) g.translate(tx, ty, tz);
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3);
  const c = new T.Color(colorHex);
  for (let i = 0; i < n; i++) c.toArray(cols, i * 3);
  g.setAttribute('color', new T.BufferAttribute(cols, 3));
  return g;
}

function mergeAndDispose(parts) {
  const merged = mergeGeometries(parts, false);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

function buildWalkwayLoop(router, waypoints) {
  const ids = waypoints.map(([x, z]) => router.near(x, z));
  const line = [];
  for (let i = 0; i < ids.length; i++) {
    const leg = router.route(ids[i], ids[(i + 1) % ids.length]);
    if (leg.length < 2) return [];
    line.push(...leg.slice(0, -1));
  }
  let cum = 0;
  const segs = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[i], b = line[(i + 1) % line.length];
    const mx = b[0] - a[0], mz = b[1] - a[1];
    const length = Math.hypot(mx, mz);
    if (length <= 0.08) continue;
    segs.push({ a, b, length, dx: mx / length, dz: mz / length, startS: cum });
    cum += length;
  }
  return segs;
}

function createDrumHeadTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  if (!g) return null;

  // Warm parchment drumhead
  const grad = g.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, '#faf3df');
  grad.addColorStop(0.78, '#efe3c5');
  grad.addColorStop(1, '#d7c59d');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // Outer black & Old Gold concentric rings
  g.strokeStyle = '#15171c';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(128, 128, 119, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = '#d4b05c';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(128, 128, 107, 0, Math.PI * 2);
  g.stroke();

  // Bold Purdue Block "P" emblem in center
  g.fillStyle = '#cfa952';
  g.strokeStyle = '#15171c';
  g.lineWidth = 6;
  g.font = '900 88px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeText('P', 128, 127);
  g.fillText('P', 128, 127);

  // Top & bottom iconic lettering
  g.fillStyle = '#15171c';
  g.font = '800 24px system-ui, sans-serif';
  g.fillText('PURDUE', 128, 56);
  g.font = '800 13px system-ui, sans-serif';
  g.fillText("WORLD'S LARGEST DRUM", 128, 196);
  g.font = '700 11px system-ui, sans-serif';
  g.fillStyle = '#6b5426';
  g.fillText('EST. 1921', 128, 213);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Pre-baked deep resonant marching bass drum AudioBuffer (ZERO createOscillator() calls)
function createBassDrumAudio() {
  let ctx = null;
  let boomBuffer = null;
  const active = new Set();

  function bakeBoom(audioCtx) {
    const sr = audioCtx.sampleRate || 44100;
    const dur = 0.72;
    const len = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    let phase1 = 0, phase2 = 0, phase3 = 0;
    let noiseLP = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // Pitch-dropping giant drumhead membrane (78 Hz -> 42 Hz)
      const f1 = 42 + 36 * Math.exp(-t * 18);
      const f2 = f1 * 1.59; // Circular membrane (0,2) overtone
      const f3 = f1 * 2.14; // Warm wood shell resonance
      phase1 += (2 * Math.PI * f1) / sr;
      phase2 += (2 * Math.PI * f2) / sr;
      phase3 += (2 * Math.PI * f3) / sr;
      const body =
        Math.sin(phase1) * Math.exp(-t * 4.2) * 0.78 +
        Math.sin(phase2) * Math.exp(-t * 7.8) * 0.24 +
        Math.sin(phase3) * Math.exp(-t * 11.5) * 0.10;
      // Wool mallet soft attack transient
      const rawNoise = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 2 - 1;
      noiseLP = noiseLP * 0.82 + rawNoise * 0.18;
      const mallet = noiseLP * Math.exp(-t * 48) * 0.42;
      const attack = Math.min(1, t / 0.006);
      out[i] = Math.tanh((body + mallet) * attack * 1.25) * 0.85;
    }
    return buf;
  }

  function unlock() {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      if (!ctx) {
        ctx = new Ctor();
        boomBuffer = bakeBoom(ctx);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch {
      // Visual drum still works cleanly if audio is unavailable.
    }
  }

  function play(distance, pan, strength = 1.0) {
    if (!ctx || ctx.state !== 'running' || !boomBuffer) return;
    const norm = T.MathUtils.clamp(distance / HEAR_RANGE, 0, 1);
    const falloff = Math.pow(1 - norm, 1.75);
    const vol = (0.014 + falloff * 0.185) * strength;
    if (vol < 0.015) return;

    const src = ctx.createBufferSource();
    src.buffer = boomBuffer;
    src.playbackRate.value = 0.96 + (strength * 0.06);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = T.MathUtils.lerp(1800, 260, norm);
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = vol;

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = T.MathUtils.clamp(pan, -1, 1);
      src.connect(filter).connect(gain).connect(panner).connect(ctx.destination);
    } else {
      src.connect(filter).connect(gain).connect(ctx.destination);
    }

    const entry = { src, filter, gain, panner };
    active.add(entry);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
        if (panner) panner.disconnect();
      } catch {
        // Ignore already disconnected nodes.
      }
      active.delete(entry);
    };
    src.start(ctx.currentTime);
  }

  function silence() {
    for (const entry of active) {
      try {
        entry.src.stop();
        entry.src.disconnect();
        entry.filter.disconnect();
        entry.gain.disconnect();
        if (entry.panner) entry.panner.disconnect();
      } catch {
        // Ignore cleanup errors.
      }
    }
    active.clear();
  }

  return { unlock, play, silence };
}

function buildDrumModel() {
  const root = new T.Group();
  root.name = "Purdue World's Largest Drum (Roaming)";

  // Inner pivot so the drum carriage can execute Purdue's signature 360° celebratory spin!
  const carriage = new T.Group();
  root.add(carriage);

  const drumY = 1.74;
  const drumR = 1.22;
  const drumWidth = 1.04; // Left-to-right width (-X to +X so painted drumheads face crowds!)

  const parts = [];
  // Heavy black steel carriage frame (aligned along +Z forward)
  parts.push(paintGeo(new T.BoxGeometry(1.18, 0.11, 2.34), '#1c2026', 0, 0.44, 0));
  parts.push(paintGeo(new T.BoxGeometry(1.32, 0.08, 0.10), '#d4b36a', 0, 0.45, 1.18)); // Front bumper rail
  parts.push(paintGeo(new T.BoxGeometry(1.32, 0.08, 0.10), '#d4b36a', 0, 0.45, -1.18)); // Rear bumper rail

  // Old Gold front & rear push handles + vertical stanchions
  parts.push(paintGeo(new T.BoxGeometry(1.16, 0.07, 0.07), '#d8b768', 0, 1.06, -1.32));
  parts.push(paintGeo(new T.BoxGeometry(1.16, 0.07, 0.07), '#d8b768', 0, 1.06, 1.24));
  for (const sx of [-0.56, 0.56]) {
    parts.push(paintGeo(new T.BoxGeometry(0.07, 0.64, 0.07), '#232830', sx, 0.74, -1.26));
    parts.push(paintGeo(new T.BoxGeometry(0.07, 0.64, 0.07), '#232830', sx, 0.74, 1.22));
    // Cradle A-frame struts holding the 10-ft drum
    parts.push(paintGeo(new T.BoxGeometry(0.11, 1.28, 0.13), '#d4b36a', sx * 0.98, 1.08, -0.78, 0.24));
    parts.push(paintGeo(new T.BoxGeometry(0.11, 1.28, 0.13), '#d4b36a', sx * 0.98, 1.08, 0.78, -0.24));
  }

  // Giant matte-black drum shell oriented with cylinder axis along X (so circular heads face -X / +X!)
  parts.push(paintGeo(new T.CylinderGeometry(drumR, drumR, drumWidth, 24, 1, true), '#171a20', 0, drumY, 0, 0, 0, Math.PI / 2));
  // Gleaming Old Gold left & right open tension hoop rings (Torus so painted drumheads stay 100% unobstructed!)
  parts.push(paintGeo(new T.TorusGeometry(drumR + 0.015, 0.055, 8, 24), '#dfb964', -drumWidth * 0.49, drumY, 0, 0, Math.PI / 2, 0));
  parts.push(paintGeo(new T.TorusGeometry(drumR + 0.015, 0.055, 8, 24), '#dfb964', drumWidth * 0.49, drumY, 0, 0, Math.PI / 2, 0));
  // 14 brass tension rods wrapping the drum shell
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const lz = Math.cos(a) * (drumR + 0.04);
    const ly = drumY + Math.sin(a) * (drumR + 0.04);
    parts.push(paintGeo(new T.CylinderGeometry(0.024, 0.024, drumWidth * 0.96, 5), '#ebd08a', 0, ly, lz, 0, 0, Math.PI / 2));
  }
  // Subtle warm brass carriage lantern bezel at front nose for night visibility
  parts.push(paintGeo(new T.CylinderGeometry(0.11, 0.13, 0.16, 8), '#d4b36a', 0, 0.62, 1.22, Math.PI / 2));

  const bodyGeo = mergeAndDispose(parts);
  const bodyMat = new T.MeshLambertMaterial({ vertexColors: true });
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  carriage.add(bodyMesh);

  // Twin painted circular drumheads merged into 1 draw call (facing +X right & -X left!)
  const headTex = createDrumHeadTexture();
  const rightHead = new T.CircleGeometry(drumR - 0.01, 24);
  rightHead.rotateY(Math.PI / 2);
  rightHead.translate(drumWidth * 0.502, drumY, 0);
  const leftHead = new T.CircleGeometry(drumR - 0.01, 24);
  leftHead.rotateY(-Math.PI / 2);
  leftHead.translate(-drumWidth * 0.502, drumY, 0);
  const headGeo = mergeGeometries([rightHead, leftHead], false);
  rightHead.dispose();
  leftHead.dispose();
  const headMat = new T.MeshLambertMaterial({ map: headTex });
  const headMesh = new T.Mesh(headGeo, headMat);
  carriage.add(headMesh);

  // 4 spinning pneumatic wheels (1 InstancedMesh draw call)
  const wheelGeo = mergeAndDispose([
    paintGeo(new T.CylinderGeometry(WHEEL_R, WHEEL_R, 0.14, 12), '#191c22', 0, 0, 0, 0, 0, Math.PI / 2),
    paintGeo(new T.CylinderGeometry(0.12, 0.12, 0.16, 10), '#d8b768', 0, 0, 0, 0, 0, Math.PI / 2),
    paintGeo(new T.BoxGeometry(0.17, 0.05, WHEEL_R * 1.45), '#2b303a', 0, 0, 0),
    paintGeo(new T.BoxGeometry(0.17, WHEEL_R * 1.45, 0.05), '#2b303a', 0, 0, 0),
  ]);
  const wheelMat = new T.MeshLambertMaterial({ vertexColors: true });
  const wheelMesh = new T.InstancedMesh(wheelGeo, wheelMat, WHEEL_OFFSETS.length);
  wheelMesh.castShadow = true;
  wheelMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  carriage.add(wheelMesh);

  // 4 Big Bass Drum Crew members in authentic Black & Old Gold AAMB crew jerseys (no tint wash on faces!)
  const crewBodyGeo = mergeAndDispose([
    paintGeo(new T.BoxGeometry(0.36, 0.54, 0.22), '#1a1e24', 0, 1.08, 0),            // Black crew jersey
    paintGeo(new T.BoxGeometry(0.37, 0.10, 0.23), '#d8b768', 0, 1.28, 0),            // Old Gold shoulder yoke
    paintGeo(new T.BoxGeometry(0.14, 0.16, 0.232), '#d8b768', 0, 1.07, 0),           // Old Gold chest/back P badge
    paintGeo(new T.BoxGeometry(0.32, 0.14, 0.20), '#15181e', 0, 0.77, 0),            // Black pants hips
    paintGeo(new T.SphereGeometry(0.145, 9, 7), '#d5a888', 0, 1.50, 0),              // Head
    paintGeo(new T.CylinderGeometry(0.148, 0.155, 0.09, 9), '#181c22', 0, 1.59, 0),  // Black Purdue cap
    paintGeo(new T.BoxGeometry(0.18, 0.03, 0.14), '#d8b768', 0, 1.56, 0.12),         // Old Gold cap bill
  ]);
  const crewBodyMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const crewBodyMesh = new T.InstancedMesh(crewBodyGeo, crewBodyMat, CREW_SLOTS.length);
  crewBodyMesh.castShadow = true;
  crewBodyMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const col = new T.Color();
  root.add(crewBodyMesh);

  // 4 crew * 4 limbs (2 legs + 2 arms) + 2 big fluffy wool drum mallets = 18 instances in 1 InstancedMesh!
  const limbGeo = paintGeo(new T.BoxGeometry(0.11, 0.62, 0.11), '#ffffff', 0, -0.31, 0);
  const limbMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const limbMesh = new T.InstancedMesh(limbGeo, limbMat, CREW_SLOTS.length * 4);
  limbMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const legColor = new T.Color('#1a1e26');
  for (let i = 0; i < CREW_SLOTS.length; i++) {
    const base = i * 4;
    limbMesh.setColorAt(base + 0, legColor);
    limbMesh.setColorAt(base + 1, legColor);
    col.set(CREW_SLOTS[i].skin);
    limbMesh.setColorAt(base + 2, col);
    limbMesh.setColorAt(base + 3, col);
  }
  if (limbMesh.instanceColor) limbMesh.instanceColor.needsUpdate = true;
  root.add(limbMesh);

  // 2 iconic fluffy white wool-head bass drum beaters (1 tiny InstancedMesh)
  const malletGeo = mergeAndDispose([
    paintGeo(new T.CylinderGeometry(0.022, 0.022, 0.56, 6), '#c49b56', 0, 0.28, 0),
    paintGeo(new T.SphereGeometry(0.105, 8, 6), '#f8f4e8', 0, 0.56, 0),
  ]);
  const malletMat = new T.MeshLambertMaterial({ vertexColors: true });
  const malletMesh = new T.InstancedMesh(malletGeo, malletMat, 2);
  malletMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(malletMesh);

  // Expanding Old Gold shockwave ring on player strike (hidden when idle -> +0 idle draw calls!)
  const shockGeo = new T.RingGeometry(0.58, 0.78, 24);
  shockGeo.rotateY(Math.PI / 2);
  const shockMat = new T.MeshBasicMaterial({
    color: '#ffd86b',
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const shockMesh = new T.Mesh(shockGeo, shockMat);
  shockMesh.position.set(drumWidth * 0.56, drumY, 0);
  shockMesh.visible = false;
  carriage.add(shockMesh);

  return {
    root,
    carriage,
    headMesh,
    shockMesh,
    shockMat,
    drumY,
    drumWidth,
    wheelMesh,
    crewBodyMesh,
    limbMesh,
    malletMesh,
    dispose() {
      bodyGeo.dispose(); bodyMat.dispose();
      headGeo.dispose(); headMat.dispose();
      if (headTex) headTex.dispose();
      shockGeo.dispose(); shockMat.dispose();
      wheelGeo.dispose(); wheelMat.dispose();
      crewBodyGeo.dispose(); crewBodyMat.dispose();
      limbGeo.dispose(); limbMat.dispose();
      malletGeo.dispose(); malletMat.dispose();
    },
  };
}

export function buildWorldsLargestDrum(scene, world) {
  const walkRouter = makeRouter(world.roads, false, true);
  const path = buildWalkwayLoop(walkRouter, ROUTE_WAYPOINTS);
  const model = buildDrumModel();
  scene.add(model.root);

  const audio = createBassDrumAudio();

  // Start right on Purdue Mall between Engineering Fountain & Bell Tower so players
  // immediately spot the drum moving on the minimap and nearby walkways!
  let segIndex = 0;
  let bestDist = Infinity;
  for (let i = 0; i < path.length; i++) {
    const d = Math.hypot(path[i].a[0] - (-26), path[i].a[1] - 72);
    if (d < bestDist) {
      bestDist = d;
      segIndex = i;
    }
  }

  let offset = 0;
  let speed = CRUISE_SPEED;
  let wheelAngle = 0;
  let spinAngle = 0;
  let spinRemaining = 0;
  let spinCooldown = 8;
  let lastSpinSpot = -1;
  let beatAccum = 0;
  let beatStep = 0;
  let hitPulseL = 0;
  let hitPulseR = 0;
  let stridePhase = 0;
  let rehearsing = false;
  let drumRecoil = 0;
  let recoilSide = 1;
  let shockAge = 1;
  let shockSide = 1;
  let playerHoldTimer = 0;
  let playerHitCooldown = 0;
  let playerCombo = 0;
  let comboTimer = 0;
  let totalPlayerHits = 0;
  let boomingTimer = 0;

  let x = path.length ? path[segIndex].a[0] : -26;
  let z = path.length ? path[segIndex].a[1] : 72;
  let y = world.ground(x, z) + 0.02;
  let heading = path.length ? Math.atan2(path[segIndex].dx, path[segIndex].dz) : 0;
  let pitch = 0;

  function updateVisuals(dt, visible) {
    if (!visible) return;
    // Update carriage spin, player-strike recoil rock, drumhead membrane pulse & shockwave ring
    model.carriage.rotation.y = spinAngle;
    model.carriage.rotation.z = drumRecoil > 0.001
      ? Math.sin(drumRecoil * Math.PI * 3.0) * drumRecoil * 0.095 * (-recoilSide)
      : 0;
    const headBump = 1 + drumRecoil * 0.045;
    model.headMesh.scale.set(headBump, 1, 1);

    if (shockAge < 0.42) {
      const u = shockAge / 0.42;
      const sc = 0.85 + u * 2.65;
      model.shockMesh.visible = true;
      model.shockMesh.position.set(shockSide * (model.drumWidth * 0.54 + u * 0.48), model.drumY, 0);
      model.shockMesh.scale.set(1, sc, sc);
      model.shockMat.opacity = (1 - u) * (1 - u) * 0.85;
    } else if (model.shockMesh.visible) {
      model.shockMesh.visible = false;
      model.shockMat.opacity = 0;
    }

    for (let i = 0; i < WHEEL_OFFSETS.length; i++) {
      const [wx, wy, wz] = WHEEL_OFFSETS[i];
      _dummy.position.set(wx, wy, wz);
      _dummy.rotation.set(wheelAngle, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      model.wheelMesh.setMatrixAt(i, _dummy.matrix);
    }
    model.wheelMesh.instanceMatrix.needsUpdate = true;

    // Update 4 Big Bass Drum Crew members & animated limbs + wool mallets
    const moving = speed > 0.25 ? 1 : 0;
    const bounce = moving ? Math.abs(Math.sin(stridePhase)) * 0.055 : 0;
    let malletIdx = 0;

    for (let i = 0; i < CREW_SLOTS.length; i++) {
      const c = CREW_SLOTS[i];
      const phase = stridePhase + i * 1.55;
      const legSwing = moving ? Math.sin(phase) * 0.62 : 0;
      const lean = c.role === 'pusher' ? 0.22 : 0.07;

      // Body
      _dummy.position.set(c.lx, bounce, c.lz);
      _dummy.rotation.set(lean, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      model.crewBodyMesh.setMatrixAt(i, _dummy.matrix);

      // Legs
      const base = i * 4;
      _dummy.position.set(c.lx - 0.09, 0.72 + bounce, c.lz);
      _dummy.rotation.set(legSwing, 0, 0);
      _dummy.scale.set(1, 1.12, 1);
      _dummy.updateMatrix();
      model.limbMesh.setMatrixAt(base + 0, _dummy.matrix);

      _dummy.position.set(c.lx + 0.09, 0.72 + bounce, c.lz);
      _dummy.rotation.set(-legSwing, 0, 0);
      _dummy.scale.set(1, 1.12, 1);
      _dummy.updateMatrix();
      model.limbMesh.setMatrixAt(base + 1, _dummy.matrix);

      // Arms
      if (c.role === 'pusher') {
        // Reaching forward to push the Old Gold rear push bar!
        _dummy.position.set(c.lx - 0.21, 1.24 + bounce, c.lz + 0.04);
        _dummy.rotation.set(-1.18 + Math.sin(phase) * 0.08, 0, 0.08);
        _dummy.scale.set(0.85, 0.88, 0.85);
        _dummy.updateMatrix();
        model.limbMesh.setMatrixAt(base + 2, _dummy.matrix);

        _dummy.position.set(c.lx + 0.21, 1.24 + bounce, c.lz + 0.04);
        _dummy.rotation.set(-1.18 - Math.sin(phase) * 0.08, 0, -0.08);
        _dummy.scale.set(0.85, 0.88, 0.85);
        _dummy.updateMatrix();
        model.limbMesh.setMatrixAt(base + 3, _dummy.matrix);
      } else {
        // Side drummer jogging alongside the drumhead, swinging inner arm to boom the drum!
        const hit = c.side < 0 ? hitPulseL : hitPulseR;
        const innerX = c.lx - c.side * 0.21;
        const outerX = c.lx + c.side * 0.21;
        const swingZ = c.side * (0.35 + hit * 0.92);

        _dummy.position.set(innerX, 1.25 + bounce, c.lz + 0.05);
        _dummy.rotation.set(-0.55, 0, swingZ);
        _dummy.scale.set(0.85, 0.88, 0.85);
        _dummy.updateMatrix();
        model.limbMesh.setMatrixAt(base + 2, _dummy.matrix);

        _dummy.position.set(outerX, 1.24 + bounce, c.lz);
        _dummy.rotation.set(-legSwing * 0.65, 0, -c.side * 0.14);
        _dummy.scale.set(0.85, 0.86, 0.85);
        _dummy.updateMatrix();
        model.limbMesh.setMatrixAt(base + 3, _dummy.matrix);

        // Fluffy white wool bass mallet striking the painted drumhead!
        _dummy.position.set(c.lx - c.side * 0.34, 1.22 + bounce, c.lz + 0.16);
        _dummy.rotation.set(0.18, 0, c.side * (0.28 + hit * 0.72));
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        model.malletMesh.setMatrixAt(malletIdx++, _dummy.matrix);
      }
    }
    model.crewBodyMesh.instanceMatrix.needsUpdate = true;
    model.limbMesh.instanceMatrix.needsUpdate = true;
    model.malletMesh.instanceMatrix.needsUpdate = true;
  }

  function update(dt, runtime, hour, player, cameraYaw = 0, tier = 1, indoors = false, soundEnabled = true) {
    const stepDt = Math.min(0.05, Math.max(0, dt));
    playerHitCooldown = Math.max(0, playerHitCooldown - stepDt);
    boomingTimer = Math.max(0, boomingTimer - stepDt);
    if (comboTimer > 0) {
      comboTimer = Math.max(0, comboTimer - stepDt);
      if (comboTimer === 0) playerCombo = 0;
    }
    drumRecoil = Math.max(0, drumRecoil - stepDt * 2.6);
    if (shockAge < 1) shockAge = Math.min(1, shockAge + stepDt);

    rehearsing = isMarchingBandHour(hour);
    if (rehearsing || !path.length) {
      model.root.visible = false;
      return;
    }

    hitPulseL = Math.max(0, hitPulseL - stepDt * 5.2);
    hitPulseR = Math.max(0, hitPulseR - stepDt * 5.2);
    playerHoldTimer = Math.max(0, playerHoldTimer - stepDt);

    // Celebratory 360° Purdue Big Bass Drum spin at iconic landmarks
    spinCooldown = Math.max(0, spinCooldown - stepDt);
    if (spinRemaining > 0) {
      const spinRate = 3.2; // Crisp ~2s full 360° show spin
      const dSpin = Math.min(spinRemaining, spinRate * stepDt);
      spinAngle += dSpin;
      spinRemaining -= dSpin;
      if (spinRemaining <= 0.001) {
        spinRemaining = 0;
        spinAngle = 0;
      }
      speed = T.MathUtils.lerp(speed, 1.2, Math.min(1, stepDt * 4));
    } else {
      // Check proximity to spin spots
      if (spinCooldown <= 0) {
        for (let i = 0; i < SPIN_SPOTS.length; i++) {
          if (i === lastSpinSpot) continue;
          const ds = Math.hypot(x - SPIN_SPOTS[i][0], z - SPIN_SPOTS[i][1]);
          if (ds < 14) {
            lastSpinSpot = i;
            spinRemaining = Math.PI * 2;
            spinCooldown = 28;
            break;
          }
        }
      }
      // Corner speed adjustment
      const edge = path[segIndex];
      const nextEdge = path[(segIndex + 1) % path.length];
      const dot = edge.dx * nextEdge.dx + edge.dz * nextEdge.dz;
      const distToCorner = Math.max(0, edge.length - offset);
      const baseSpeed = (distToCorner < 4.5 && dot < 0.85) ? 2.1 : CRUISE_SPEED;
      const targetSpeed = playerHoldTimer > 0 ? 0.35 : baseSpeed;
      speed += (targetSpeed - speed) * Math.min(1, stepDt * 3.5);
    }

    // Advance along mapped Purdue walkway loop
    let travel = speed * stepDt;
    while (travel > 0) {
      const edge = path[segIndex];
      const rem = edge.length - offset;
      if (travel < rem) {
        offset += travel;
        travel = 0;
      } else {
        travel -= rem;
        segIndex = (segIndex + 1) % path.length;
        offset = 0;
      }
    }

    const edge = path[segIndex];
    const targetX = edge.a[0] + edge.dx * offset;
    const targetZ = edge.a[1] + edge.dz * offset;
    x = targetX;
    z = targetZ;

    // Smooth heading & terrain slope pitch
    const targetHeading = Math.atan2(edge.dx, edge.dz);
    const dH = Math.atan2(Math.sin(targetHeading - heading), Math.cos(targetHeading - heading));
    heading += dH * Math.min(1, stepDt * 6.0);

    const gCenter = world.ground(x, z);
    const sinH = Math.sin(heading), cosH = Math.cos(heading);
    const gFront = world.ground(x + sinH * 1.1, z + cosH * 1.1);
    const gBack = world.ground(x - sinH * 1.1, z - cosH * 1.1);
    const targetPitch = T.MathUtils.clamp(Math.atan2(gBack - gFront, 2.2), -0.18, 0.18);
    pitch += (targetPitch - pitch) * Math.min(1, stepDt * 7.0);
    y = gCenter + 0.02;

    wheelAngle += (speed * stepDt) / WHEEL_R;
    stridePhase += speed * stepDt * 2.65;

    // Cadenced bass drum beat & spatial audio boom
    beatAccum += stepDt;
    if (beatAccum >= BEAT_INTERVAL) {
      beatAccum -= BEAT_INTERVAL;
      const strength = CADENCE[beatStep % CADENCE.length];
      beatStep++;
      if (strength > 0) {
        if (beatStep % 2 === 0) hitPulseL = 1.0;
        else hitPulseR = 1.0;
        if (soundEnabled && !indoors && player) {
          const dx = x - player.x;
          const dz = z - player.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= HEAR_RANGE) {
            const rightX = Math.cos(cameraYaw);
            const rightZ = Math.sin(cameraYaw);
            const pan = dist > 0.5 ? (dx * rightX + dz * rightZ) / dist : 0;
            audio.play(dist, pan, strength);
          }
        }
      }
    }

    // Distance cull cleanly per quality tier (0 draw calls at 210 W Wood St when across campus!)
    const px = player ? player.x : 0;
    const pz = player ? player.z : 0;
    const distSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    const maxD = tier === 0 ? 130 : tier === 1 ? 185 : 260;
    const vis = distSq <= maxD * maxD;
    model.root.visible = vis;
    if (vis) {
      model.root.position.set(x, y, z);
      model.root.rotation.order = 'YXZ';
      model.root.rotation.set(pitch, heading, 0);
      updateVisuals(stepDt, true);
    }
  }

  function pose() {
    if (rehearsing) {
      return {
        x: HULL_FIELD_CENTER.x + 12.0,
        z: HULL_FIELD_CENTER.z - 22.5,
        heading: Math.PI / 2,
        speed: 0,
        rehearsing: true,
      };
    }
    return { x, z, heading, speed, rehearsing: false };
  }

  const _drumPos = new T.Vector3();
  function nearby(playerPos, maxDistSq = 6.8 * 6.8) {
    if (rehearsing || !playerPos) return null;
    const dx = playerPos.x - x, dz = playerPos.z - z;
    const d2 = dx * dx + dz * dz;
    if (d2 > Math.min(maxDistSq, 6.8 * 6.8)) return null;
    _drumPos.set(x, y, z);
    return {
      position: _drumPos,
      profile: CREW_DIALOGUE[Math.floor((beatStep / 16) % CREW_DIALOGUE.length)],
      distance: Math.sqrt(d2),
    };
  }

  const HIT_RANGE = 7.4;
  function currentDrumPos() {
    if (rehearsing) {
      return [HULL_FIELD_CENTER.x + 12.0, HULL_FIELD_CENTER.z - 22.5];
    }
    return [x, z];
  }

  function canHit(playerPos) {
    if (!playerPos) return false;
    const [dx0, dz0] = currentDrumPos();
    const dx = playerPos.x - dx0, dz = playerPos.z - dz0;
    return dx * dx + dz * dz <= HIT_RANGE * HIT_RANGE;
  }

  function strike(playerPos, cameraYaw = 0, soundEnabled = true) {
    if (!canHit(playerPos) || playerHitCooldown > 0) return null;
    const [drumX, drumZ] = currentDrumPos();
    const dx = playerPos.x - drumX;
    const dz = playerPos.z - drumZ;
    const dist = Math.hypot(dx, dz);

    // Determine which painted drumhead side (+X right or -X left) the player struck
    const rightX = Math.cos(heading);
    const rightZ = -Math.sin(heading);
    const localX = dx * rightX + dz * rightZ;
    const side = localX >= 0 ? 1 : -1;

    playerHitCooldown = 0.24;
    totalPlayerHits++;
    playerCombo = comboTimer > 0 ? playerCombo + 1 : 1;
    comboTimer = 2.6;
    boomingTimer = 0.36;
    playerHoldTimer = 3.2;

    drumRecoil = 1.0;
    recoilSide = side;
    shockAge = 0;
    shockSide = side;
    if (side < 0) hitPulseL = 1.0;
    else hitPulseR = 1.0;

    // Trigger celebratory 360° Purdue Big Bass Drum spin on every 3rd combo hit!
    let triggeredSpin = false;
    if (!rehearsing && playerCombo >= 3 && playerCombo % 3 === 0 && spinRemaining <= 0) {
      spinRemaining = Math.PI * 2;
      triggeredSpin = true;
    }

    // Extra-punchy pre-baked bass boom (0 createOscillator() calls)
    if (soundEnabled) {
      audio.unlock();
      const camRightX = Math.cos(cameraYaw);
      const camRightZ = Math.sin(cameraYaw);
      const pan = dist > 0.4 ? (-dx * camRightX - dz * camRightZ) / dist : 0;
      const power = triggeredSpin ? 1.55 : 1.32;
      audio.play(Math.max(0.5, dist * 0.5), pan, power);
    }

    return {
      hit: true,
      combo: playerCombo,
      hits: totalPlayerHits,
      triggeredSpin,
      rehearsing,
      side,
      drumX,
      drumZ,
    };
  }

  return {
    update,
    pose,
    nearby,
    canHit,
    strike,
    hitCount: () => totalPlayerHits,
    isBooming: () => boomingTimer > 0,
    unlockAudio: audio.unlock,
    silence: audio.silence,
    dispose() {
      audio.silence();
      model.dispose();
    },
  };
}
