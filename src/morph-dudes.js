import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

// Purdue Morph Suit Dudes + Spider-Man (inspired by the beloved campus Friday Morph Suit Dudes):
// - 4 full-body spandex Morph Suit Dudes wearing real Purdue clothes (tees/hoodies + athletic
//   shorts + sneakers) over their bright Neon Green (DJ w/ boombox), Cobalt Blue, Crimson Red,
//   and Purdue Gold morph suits, joined by Purdue Spider-Man in his iconic red-and-blue suit!
// - Out every day for 6 hours (10:00-16:00) rain, snow, cold, or shine, unaffected by weather.
// - Interactive: players can press Y (or click "Dance with Morph Dudes") to dance alongside
//   them! When the player dances nearby, all 5 pause their walk, form an energetic hype circle
//   facing the player, set the boombox pumping on the beat, and cheer them on.
// - Lean rendering: shared InstancedMeshes for all 5 bodies + clothes + Spider-Man suit overlays,
//   1 merged boombox + 1 pulsing LED ring mesh, 1 instanced musical-note batch, and 1 compact
//   CanvasTexture hype bubble (0 draw calls when outside 10:00-16:00 or > 135 m away).
// - Audio: 100% offline-baked 124 BPM upbeat dance AudioBuffer loop (ZERO createOscillator()
//   calls) with distance lowpass filtering and stereo panning.

export const MORPH_ACTIVE_START = 10; // 10:00 AM
export const MORPH_ACTIVE_END = 16;   // 4:00 PM (6 full hours daily)

export function isMorphDudesHour(clock) {
  return clock >= MORPH_ACTIVE_START && clock < MORPH_ACTIVE_END;
}

const BPM = 124;
const BEAT_HZ = BPM / 60;
const WALK_SPEED = 2.45;
const HEAR_RANGE = 96;
const VISIBLE_RANGE = 135;
const BUBBLE_RANGE = 28;
const DANCE_JOIN_RANGE = 13.5;

// Main campus walkway circuit covering the iconic student plazas
const ROUTE_WAYPOINTS = [
  [-2, 12],     // Engineering Fountain Plaza / Purdue Mall (wide open plaza near spawn!)
  [28, 128],    // WALC / Centennial Mall
  [-32, 146],   // Purdue Bell Tower
  [-64, 345],   // Memorial Mall / Oval Drive
  [176, 438],   // PMU Front Lawn / Stewart
  [156, 305],   // Academy Park / Clapping Circle
  [-172, -252], // Neil Armstrong Hall / Stadium Mall
  [-570, 148],  // 3rd St Mall / Krach Lawn
  [-205, 85],   // Armory / Centennial approach
];

// Iconic main-campus plazas where the squad pauses to host a mini dance hype circle
const HYPE_SPOTS = [
  { x: -2, z: 12, name: 'Engineering Fountain' },
  { x: 28, z: 128, name: 'WALC Plaza' },
  { x: -32, z: 146, name: 'Purdue Bell Tower' },
  { x: -64, z: 345, name: 'Memorial Mall' },
  { x: 176, z: 438, name: 'PMU Lawn' },
  { x: -172, z: -252, name: 'Armstrong Hall' },
  { x: -570, z: 148, name: '3rd Street Mall' },
];

// 4 Clothed Morph Suit Dudes + Purdue Spider-Man!
// Morph Dudes wear Purdue tees/hoodies + athletic shorts over their bright colored morph suits;
// Spider-Man rocks his iconic crimson-red & royal-blue webbed suit with expressive white lenses.
const DUDES = [
  {
    name: 'Green Morph Dude',
    color: '#2de64b',
    shirtColor: '#1b1f27',   // Black Purdue tee/hoodie
    shortsColor: '#363c46',  // Charcoal athletic shorts
    accentColor: '#cfb991',  // Purdue Old Gold chest stripe
    shoeColor: '#eef0f5',
    style: 'dj',
    phase: 0.0,
    walkLx: 0.0,
    walkLz: 0.72,
  },
  {
    name: 'Blue Morph Dude',
    color: '#1e7eff',
    shirtColor: '#d4af4f',   // Purdue Old Gold jersey tee
    shortsColor: '#1a1e26',  // Black basketball shorts
    accentColor: '#181b20',  // Black chest band
    shoeColor: '#f2f4f8',
    style: 'hype',
    phase: 1.25,
    walkLx: -0.92,
    walkLz: 0.05,
  },
  {
    name: 'Red Morph Dude',
    color: '#f02e3e',
    shirtColor: '#eceae3',   // Crisp white Purdue tee
    shortsColor: '#223149',  // Dark navy athletic shorts
    accentColor: '#1b1f27',  // Black Purdue chest bar
    shoeColor: '#eef0f5',
    style: 'disco',
    phase: 2.5,
    walkLx: 0.92,
    walkLz: 0.05,
  },
  {
    name: 'Gold Morph Dude',
    color: '#f5c518',
    shirtColor: '#222630',   // Dark Purdue crewneck tee
    shortsColor: '#5a606c',  // Heather gray athletic shorts
    accentColor: '#d9b86c',  // Purdue Old Gold chest bar
    shoeColor: '#eef0f5',
    style: 'jump',
    phase: 3.75,
    walkLx: -0.58,
    walkLz: -0.82,
  },
  {
    name: 'Purdue Spider-Man',
    color: '#d91e2a',        // Iconic Spider-Man crimson red
    limbColor: '#1644a8',    // Iconic Spider-Man royal blue
    shoeColor: '#d91e2a',    // Crimson red boots
    style: 'spidey',
    phase: 5.0,
    walkLx: 0.58,
    walkLz: -0.82,
    isSpiderman: true,
  },
];

const HYPE_LINES_WALK = [
  "LET'S GO BOILERS!!",
  'DANCE WITH US!! [Y]',
  'SPIDEY + MORPH SQUAD!!',
  'YOU GOT THIS!! KEEP GOING!!',
  'FRIDAY ENERGY EVERY DAY!!',
  'THWIP!! FREE CAMPUS HYPE!!',
];

const HYPE_LINES_RAIN = [
  "RAIN CAN'T STOP THE PARTY!!",
  'WET SPANDEX, ZERO REGRETS!!',
  'RAIN OR SHINE, DANCE [Y]!!',
];

const HYPE_LINES_COLD = [
  "COLD CAN'T KILL THE VIBE!!",
  'FREEZING?! JUST DANCE FASTER!!',
  'SNOW DAY DANCE PARTY [Y]!!',
];

const HYPE_LINES_PLAYER_DANCE = [
  'YEAHHH!! YOU GOT MOVES!!',
  'OH!! BREAK IT DOWN!!',
  'BOILER UP!! DANCE CIRCLE!!',
  'SPIDEY APPROVES THOSE MOVES!!',
  'HYPE SQUAD CERTIFIED!!',
  'GO OFF!! GO OFF!!',
];

const MORPH_DIALOGUE = [
  {
    name: 'Morph Suit Dudes & Spider-Man',
    major: { id: 'hype', name: 'Campus Hype Squad · 10 AM-4 PM Daily' },
    complaint: "Rain, sleet, freezing Indiana wind, or 90-degree sun, we threw our Purdue gear over the morph suits and brought Spider-Man out to hype up every Boiler!",
    reply: "Hit Y anytime you see us and jump in the circle! Nobody walks past WALC in a bad mood on our watch!",
  },
  {
    name: 'Purdue Spider-Man & Morph Squad',
    major: { id: 'hype', name: 'Friendly Neighborhood Boilermakers · 10 AM-4 PM' },
    complaint: "Can we see well through morph suits and Spider-Man lenses? Barely! Does that stop us from dancing down Purdue Mall with a Bluetooth boombox? Not a chance!",
    reply: "Boiler Up! Keep crushing your classes and press Y to bust a move with the squad!",
  },
  {
    name: 'Morph Suit Dudes & Spider-Man',
    major: { id: 'hype', name: 'Campus Hype Squad · 10 AM-4 PM Daily' },
    complaint: "Midterm week, rainy Tuesday, or freezing Friday: six hours of nonstop tunes from Engineering Fountain to Memorial Mall and 3rd Street!",
    reply: "You've got this! Dance it out with us [Y] and go ace that exam!",
  },
];

const LED_PALETTE = [
  new T.Color('#39ff6a'),
  new T.Color('#28b0ff'),
  new T.Color('#ff385c'),
  new T.Color('#ffd633'),
];

const _dummy = new T.Object3D();
const _mat = new T.Matrix4();
const _quat = new T.Quaternion();
const _euler = new T.Euler(0, 0, 0, 'YXZ');
const _pos = new T.Vector3();
const _scl = new T.Vector3(1, 1, 1);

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

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Build fitted Purdue athletic tee shell that smoothly wraps a Morph Dude's rounded torso
// (leaves bright colored morph-suit neck, head, and forearms popping out, with moving sleeves!)
function buildShirtGeometry() {
  const body = new T.CylinderGeometry(0.187, 0.181, 0.48, 14);
  body.scale(1.12, 1.0, 0.82);
  const dome = new T.SphereGeometry(0.187, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  dome.scale(1.12, 0.86, 0.82);
  const collar = new T.TorusGeometry(0.096, 0.014, 6, 14);
  const parts = [
    // Smooth elliptical athletic tee body (zero boxy corners)
    paintGeo(body, '#ffffff', 0, -0.01, 0),
    // Rounded shoulder dome covering upper torso seamlessly up to the crew neckline
    paintGeo(dome, '#f8f8f8', 0, 0.225, 0),
    // Crisp ribbed crew-neck collar ring seated snugly at the neckline
    paintGeo(collar, '#e4e7ec', 0, 0.340, 0, Math.PI * 0.5, 0, 0),
  ];
  return mergeAndDispose(parts);
}

// Build Purdue varsity chest graphic ("P" crest + twin stripes) & elliptical hem trim
function buildShirtAccentGeometry() {
  const hem = new T.CylinderGeometry(0.184, 0.183, 0.026, 14);
  hem.scale(1.126, 1.0, 0.826);
  const parts = [
    // Varsity chest twin accent bars flanking a bold Purdue "P" emblem on the front
    paintGeo(new T.BoxGeometry(0.24, 0.016, 0.014), '#ffffff', 0, 0.175, 0.153),
    paintGeo(new T.BoxGeometry(0.24, 0.016, 0.014), '#ffffff', 0, 0.018, 0.153),
    // Stylized varsity block "P" on center chest
    paintGeo(new T.BoxGeometry(0.028, 0.115, 0.016), '#ffffff', -0.036, 0.096, 0.155),
    paintGeo(new T.BoxGeometry(0.072, 0.024, 0.016), '#ffffff', 0.002, 0.142, 0.155),
    paintGeo(new T.BoxGeometry(0.072, 0.022, 0.016), '#ffffff', 0.002, 0.094, 0.155),
    paintGeo(new T.BoxGeometry(0.026, 0.068, 0.016), '#ffffff', 0.036, 0.118, 0.155),
    // Back varsity twin jersey stripes
    paintGeo(new T.BoxGeometry(0.21, 0.024, 0.014), '#ffffff', 0, 0.145, -0.153),
    paintGeo(new T.BoxGeometry(0.21, 0.024, 0.014), '#ffffff', 0, 0.092, -0.153),
    // Smooth elliptical lower hem trim
    paintGeo(hem, '#ffffff', 0, -0.242, 0),
  ];
  return mergeAndDispose(parts);
}

// Build smooth athletic shorts waistband/pelvis shell (paired with leg-tracked upper-thigh barrels!)
function buildShortsGeometry() {
  const pelvis = new T.CylinderGeometry(0.184, 0.182, 0.21, 14);
  pelvis.scale(1.11, 1.0, 0.82);
  const band = new T.CylinderGeometry(0.187, 0.187, 0.036, 14);
  band.scale(1.115, 1.0, 0.825);
  const parts = [
    paintGeo(pelvis, '#ffffff', 0, 0.015, 0),
    paintGeo(band, '#dfe3ea', 0, 0.105, 0),
  ];
  return mergeAndDispose(parts);
}

// Shared rounded cloth sleeve / short-leg cylinder (instanced onto upper arms & upper thighs
// so sleeves and shorts move 100% naturally with every dance pose and never clip!)
function buildClothLimbGeometry() {
  const parts = [
    paintGeo(new T.CylinderGeometry(0.090, 0.098, 0.26, 10), '#ffffff', 0, 0, 0),
    paintGeo(new T.SphereGeometry(0.090, 10, 6), '#f5f5f5', 0, 0.125, 0),
  ];
  return mergeAndDispose(parts);
}

// Build Spider-Man's iconic mask overlay: expressive angled white lenses with bold black rims + web lines
function buildSpideyMaskGeometry() {
  const parts = [];
  // Expressive angled Spider-Man eyes (bold black outer frame + crisp bright white inner lens)
  for (const sgn of [-1, 1]) {
    // Outer black dynamic slanted rim
    parts.push(paintGeo(new T.BoxGeometry(0.082, 0.054, 0.024), '#0e1116', sgn * 0.056, 0.024, 0.131, -0.08, sgn * 0.34, sgn * 0.32));
    // Inner crisp white reflective Spider-Man eye lens
    parts.push(paintGeo(new T.BoxGeometry(0.058, 0.036, 0.020), '#f9fcff', sgn * 0.055, 0.024, 0.139, -0.08, sgn * 0.34, sgn * 0.32));
  }
  // Subtle dark web-line crown bands hugging the red spandex mask
  parts.push(paintGeo(new T.TorusGeometry(0.142, 0.0038, 5, 16), '#1c1418', 0, 0.01, 0, 0, Math.PI * 0.5, 0));
  parts.push(paintGeo(new T.TorusGeometry(0.142, 0.0038, 5, 16), '#1c1418', 0, 0.01, 0, 0, 0.45, 0));
  parts.push(paintGeo(new T.TorusGeometry(0.142, 0.0038, 5, 16), '#1c1418', 0, 0.01, 0, 0, -0.45, 0));
  parts.push(paintGeo(new T.TorusGeometry(0.141, 0.0034, 5, 16), '#1c1418', 0, 0.075, 0, Math.PI * 0.5, 0, 0));
  return mergeAndDispose(parts);
}

// Build Spider-Man's form-fitting torso suit overlay: smooth contoured red shoulder dome,
// tapered red front/back V-panel over royal-blue flanks, flush crimson waist belt, and spider emblems!
function buildSpideySuitGeometry() {
  const red = '#d91e2a';
  const blk = '#10131a';

  // Smooth contoured upper chest & shoulder dome hugging the spandex torso capsule
  const yoke = new T.CylinderGeometry(0.181, 0.181, 0.175, 14);
  yoke.scale(1.11, 1.0, 0.805);
  const dome = new T.SphereGeometry(0.181, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  dome.scale(1.11, 0.88, 0.805);

  // Tapered elliptical red central front/back V-panel (keeps z = ±0.144 proud of the blue torso,
  // while tapering smoothly in X from 0.136 at chest to 0.078 at waist so royal-blue flanks shine!)
  const vPanel = new T.CylinderGeometry(1, 1, 0.31, 14, 4);
  const vPos = vPanel.attributes.position;
  for (let vi = 0; vi < vPos.count; vi++) {
    const vx = vPos.getX(vi);
    const vy = vPos.getY(vi);
    const vz = vPos.getZ(vi);
    const t = T.MathUtils.clamp((vy + 0.155) / 0.31, 0, 1); // 0 at waist, 1 at chest
    const rx = T.MathUtils.lerp(0.082, 0.142, t);
    const rz = 0.145;
    vPos.setXYZ(vi, vx * rx, vy, vz * rz);
  }
  vPanel.computeVertexNormals();

  // Sleek form-fitting elliptical crimson waist belt (zero bulky ledge)
  const belt = new T.CylinderGeometry(0.180, 0.178, 0.062, 14);
  belt.scale(1.11, 1.0, 0.808);
  // Subtle flush front downward V-dip at belt center
  const beltDip = new T.CylinderGeometry(0.052, 0.012, 0.048, 8);
  beltDip.scale(1.0, 1.0, 0.25);

  const parts = [
    paintGeo(yoke, red, 0, 0.135, 0),
    paintGeo(dome, red, 0, 0.22, 0),
    paintGeo(vPanel, red, 0, -0.06, 0),
    paintGeo(belt, red, 0, -0.215, 0),
    paintGeo(beltDip, red, 0, -0.258, 0.134),
    // Front black Spider-Man chest emblem (flush on chest at z = +0.149)
    paintGeo(new T.SphereGeometry(0.022, 8, 6), blk, 0, 0.090, 0.148),
    paintGeo(new T.SphereGeometry(0.014, 8, 6), blk, 0, 0.125, 0.148),
    paintGeo(new T.BoxGeometry(0.125, 0.013, 0.010), blk, 0, 0.134, 0.149, 0, 0, 0.34),
    paintGeo(new T.BoxGeometry(0.125, 0.013, 0.010), blk, 0, 0.134, 0.149, 0, 0, -0.34),
    paintGeo(new T.BoxGeometry(0.138, 0.013, 0.010), blk, 0, 0.088, 0.149, 0, 0, -0.28),
    paintGeo(new T.BoxGeometry(0.138, 0.013, 0.010), blk, 0, 0.088, 0.149, 0, 0, 0.28),
    // Back spider emblem (bold black silhouette flush at z = -0.149)
    paintGeo(new T.SphereGeometry(0.030, 8, 6), blk, 0, 0.082, -0.148),
    paintGeo(new T.SphereGeometry(0.018, 8, 6), blk, 0, 0.126, -0.148),
    paintGeo(new T.BoxGeometry(0.155, 0.016, 0.010), blk, 0, 0.132, -0.149, 0, 0, 0.38),
    paintGeo(new T.BoxGeometry(0.155, 0.016, 0.010), blk, 0, 0.132, -0.149, 0, 0, -0.38),
    paintGeo(new T.BoxGeometry(0.158, 0.016, 0.010), blk, 0, 0.068, -0.149, 0, 0, -0.34),
    paintGeo(new T.BoxGeometry(0.158, 0.016, 0.010), blk, 0, 0.068, -0.149, 0, 0, 0.34),
  ];
  return mergeAndDispose(parts);
}

// Build portable JBL-style Bluetooth boombox (merged body + separate pulsing LED ring mesh)
function buildBoombox() {
  const group = new T.Group();
  const bodyParts = [
    // Main rugged cylindrical-ish boombox housing
    paintGeo(new T.BoxGeometry(0.50, 0.23, 0.19), '#1d2128', 0, 0.115, 0),
    // Side rubber bumpers
    paintGeo(new T.CylinderGeometry(0.095, 0.095, 0.04, 12), '#2b313c', -0.255, 0.115, 0, 0, 0, Math.PI / 2),
    paintGeo(new T.CylinderGeometry(0.095, 0.095, 0.04, 12), '#2b313c', 0.255, 0.115, 0, 0, 0, Math.PI / 2),
    // Top carry handle
    paintGeo(new T.BoxGeometry(0.28, 0.032, 0.036), '#343b47', 0, 0.285, 0),
    paintGeo(new T.BoxGeometry(0.032, 0.065, 0.036), '#343b47', -0.125, 0.25, 0),
    paintGeo(new T.BoxGeometry(0.032, 0.065, 0.036), '#343b47', 0.125, 0.25, 0),
    // Dual dark speaker cones (front)
    paintGeo(new T.CylinderGeometry(0.078, 0.078, 0.025, 14), '#111419', -0.135, 0.115, 0.092, Math.PI / 2, 0, 0),
    paintGeo(new T.CylinderGeometry(0.078, 0.078, 0.025, 14), '#111419', 0.135, 0.115, 0.092, Math.PI / 2, 0, 0),
    // Center control buttons bar
    paintGeo(new T.BoxGeometry(0.08, 0.025, 0.015), '#cfb991', 0, 0.228, 0.04),
  ];
  const bodyGeo = mergeAndDispose(bodyParts);
  const bodyMat = new T.MeshLambertMaterial({ vertexColors: true });
  enhanceCharacterMaterial(bodyMat);
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  group.add(bodyMesh);

  // Pulsing neon LED rings around the dual woofers
  const ringLeft = new T.TorusGeometry(0.079, 0.011, 6, 16);
  ringLeft.translate(-0.135, 0.115, 0.104);
  const ringRight = new T.TorusGeometry(0.079, 0.011, 6, 16);
  ringRight.translate(0.135, 0.115, 0.104);
  const stripTop = new T.BoxGeometry(0.11, 0.014, 0.012);
  stripTop.translate(0, 0.185, 0.10);
  const ledParts = [ringLeft, ringRight, stripTop].map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni !== g) g.dispose();
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    return ni;
  });
  const ledGeo = mergeAndDispose(ledParts);
  const ledMat = new T.MeshBasicMaterial({ color: '#39ff6a' });
  const ledMesh = new T.Mesh(ledGeo, ledMat);
  group.add(ledMesh);

  return { group, ledMat };
}

// Build single tiny eighth-note geometry for instanced beat particles
function buildNoteGeometry() {
  const head = new T.SphereGeometry(0.055, 6, 5);
  head.scale(1.2, 0.85, 0.7);
  const stem = new T.BoxGeometry(0.022, 0.19, 0.022);
  stem.translate(0.045, 0.09, 0);
  const flag = new T.BoxGeometry(0.08, 0.032, 0.022);
  flag.rotateZ(-0.35);
  flag.translate(0.08, 0.165, 0);
  const parts = [head, stem, flag].map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni !== g) g.dispose();
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    return ni;
  });
  return mergeAndDispose(parts);
}

// Compact CanvasTexture hype speech bubble (redrawn ONLY when text changes)
function createHypeBubble() {
  if (typeof document === 'undefined') {
    return { sprite: new T.Group(), setText() {}, dispose() {} };
  }
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.minFilter = T.LinearFilter;
  const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new T.Sprite(mat);
  sprite.scale.set(3.2, 0.80, 1);
  let lastText = '';
  let lastAccent = '';

  function setText(text, accent = '#2de64b') {
    if (!ctx || (text === lastText && accent === lastAccent)) return;
    lastText = text;
    lastAccent = accent;
    ctx.clearRect(0, 0, 512, 128);
    // Pill background
    const x = 14, y = 14, w = 484, h = 84, r = 24;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(274, y + h);
    ctx.lineTo(256, y + h + 20);
    ctx.lineTo(238, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(18, 22, 30, 0.88)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 56, 444);
    tex.needsUpdate = true;
  }

  return {
    sprite,
    setText,
    dispose() {
      tex.dispose();
      mat.dispose();
    },
  };
}

// Offline-baked 124 BPM upbeat electro-funk/pop dance loop AudioBuffer
// ZERO AudioContext.createOscillator() calls!
function createBoomboxAudio() {
  let ctx = null;
  let loopBuffer = null;
  let source = null;
  let filter = null;
  let panner = null;
  let gain = null;
  let playing = false;

  const midiToHz = m => 440 * Math.pow(2, (m - 69) / 12);

  function bakeDanceLoop(audioCtx) {
    const sr = audioCtx.sampleRate || 44100;
    const beatSec = 60 / BPM;
    const stepSec = beatSec / 4; // 16th note
    const steps = 64;            // 4 bars = 16 beats (~7.74s seamless loop)
    const totalSamples = Math.round(steps * stepSec * sr);
    const buf = audioCtx.createBuffer(1, totalSamples, sr);
    const out = buf.getChannelData(0);

    // Deterministic pseudo-random noise helper
    const noise = i => (((Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1) * 2 - 1);

    function addAt(sampleIdx, value) {
      const idx = ((sampleIdx % totalSamples) + totalSamples) % totalSamples;
      out[idx] += value;
    }

    function addKick(step) {
      const start = Math.round(step * stepSec * sr);
      const len = Math.floor(0.24 * sr);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const freq = 46 + 86 * Math.exp(-t * 28);
        phase += (2 * Math.PI * freq) / sr;
        const env = Math.exp(-t * 10.5) * Math.min(1, t / 0.0025);
        const click = Math.exp(-t * 95) * Math.sin(2 * Math.PI * 1250 * t) * 0.25;
        addAt(start + i, (Math.sin(phase) * 0.68 + click) * env);
      }
    }

    function addClap(step) {
      const start = Math.round(step * stepSec * sr);
      const len = Math.floor(0.16 * sr);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const n = noise(start + i);
        lp = lp * 0.55 + n * 0.45;
        const hp = n - lp * 0.65;
        const burst =
          (t < 0.011 ? 1.0 : 0) +
          (t >= 0.012 && t < 0.023 ? 0.85 : 0) +
          Math.exp(-t * 22);
        addAt(start + i, hp * burst * 0.26);
      }
    }

    function addHat(step, open = false) {
      const start = Math.round(step * stepSec * sr);
      const dur = open ? 0.11 : 0.042;
      const len = Math.floor(dur * sr);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const n = noise(start + i * 3);
        const hp = n - prev;
        prev = n;
        const env = Math.exp(-t * (open ? 24 : 68));
        addAt(start + i, hp * env * (open ? 0.13 : 0.085));
      }
    }

    function addBass(step, midi, durSteps, amp = 0.28) {
      const start = Math.round(step * stepSec * sr);
      const len = Math.floor(durSteps * stepSec * sr);
      const freq = midiToHz(midi);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const p = 2 * Math.PI * freq * t;
        const env = Math.min(1, t / 0.008) * Math.exp(-t * 4.8);
        // Funky saw-ish pluck
        const wave = Math.sin(p) * 0.72 + Math.sin(p * 2) * 0.30 + Math.sin(p * 3) * 0.14;
        addAt(start + i, wave * env * amp);
      }
    }

    function addChordStab(step, notes, durSteps, amp = 0.095) {
      const start = Math.round(step * stepSec * sr);
      const len = Math.floor(durSteps * stepSec * sr);
      for (let k = 0; k < notes.length; k++) {
        const freq = midiToHz(notes[k]);
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const p = 2 * Math.PI * freq * t;
          const env = Math.min(1, t / 0.01) * Math.exp(-t * 6.5);
          const wave = Math.sin(p) * 0.7 + Math.sin(p * 2) * 0.25 + Math.sin(p * 3) * 0.12;
          addAt(start + i, wave * env * amp);
        }
      }
    }

    function addLead(step, midi, durSteps, amp = 0.14) {
      const start = Math.round(step * stepSec * sr);
      const len = Math.floor(durSteps * stepSec * sr);
      const freq = midiToHz(midi);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const p = 2 * Math.PI * freq * t;
        const env = Math.min(1, t / 0.006) * Math.exp(-t * 5.2);
        const wave = Math.sin(p) * 0.65 + Math.sin(p * 2) * 0.28 + Math.sin(p * 4) * 0.10;
        addAt(start + i, wave * env * amp);
      }
    }

    // 4-on-the-floor kick, claps on 2 & 4, bouncy offbeat hats
    for (let s = 0; s < steps; s++) {
      if (s % 4 === 0) addKick(s);
      if (s % 8 === 4) addClap(s);
      if (s % 4 === 2) addHat(s, true);
      else if (s % 2 === 1) addHat(s, false);
    }

    // Upbeat funky octave bassline in F major / D minor party groove
    const bassPattern = [
      [0, 38, 2], [2, 50, 1.5], [4, 38, 2], [7, 41, 1.5], [8, 41, 2], [10, 53, 1.5], [12, 41, 2], [14, 43, 2],
      [16, 45, 2], [18, 57, 1.5], [20, 45, 2], [23, 43, 1.5], [24, 43, 2], [26, 55, 1.5], [28, 43, 2], [30, 41, 2],
      [32, 38, 2], [34, 50, 1.5], [36, 38, 2], [39, 41, 1.5], [40, 41, 2], [42, 53, 1.5], [44, 45, 2], [46, 48, 2],
      [48, 46, 2], [50, 58, 1.5], [52, 46, 2], [55, 48, 1.5], [56, 48, 2], [58, 60, 1.5], [60, 48, 2], [62, 45, 2],
    ];
    for (const [s, m, d] of bassPattern) addBass(s, m, d);

    // Bright house/funk chord stabs
    const chords = [
      [0, [62, 65, 69], 2], [6, [62, 65, 69], 1.5],
      [8, [65, 69, 72], 2], [14, [65, 69, 72], 1.5],
      [16, [64, 69, 72], 2], [22, [64, 69, 72], 1.5],
      [24, [62, 67, 71], 2], [30, [62, 67, 71], 1.5],
      [32, [62, 65, 69], 2], [38, [62, 65, 69], 1.5],
      [40, [65, 69, 72], 2], [46, [65, 69, 72], 1.5],
      [48, [65, 70, 74], 2], [54, [65, 70, 74], 1.5],
      [56, [67, 72, 76], 2], [62, [67, 72, 76], 1.5],
    ];
    for (const [s, notes, d] of chords) addChordStab(s, notes, d);

    // Catchy upbeat synth hook
    const hook = [
      [0, 74, 1.5], [3, 77, 1.5], [6, 81, 2], [10, 79, 1.5], [12, 77, 2],
      [16, 76, 1.5], [19, 79, 1.5], [22, 81, 2], [26, 77, 1.5], [28, 74, 2],
      [32, 74, 1.5], [35, 77, 1.5], [38, 81, 2], [42, 84, 1.5], [44, 81, 2],
      [48, 82, 1.5], [51, 81, 1.5], [54, 79, 2], [58, 77, 1.5], [60, 79, 2], [62, 81, 1.5],
    ];
    for (const [s, m, d] of hook) addLead(s, m, d);

    // Soft-limit for punchy, distortion-free boombox warmth
    for (let i = 0; i < totalSamples; i++) {
      out[i] = Math.tanh(out[i] * 0.92) * 0.72;
    }
    return buf;
  }

  function ensureRunning() {
    if (!ctx || ctx.state !== 'running' || !loopBuffer || playing) return;
    try {
      source = ctx.createBufferSource();
      source.buffer = loopBuffer;
      source.loop = true;

      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      filter.Q.value = 0.7;

      gain = ctx.createGain();
      gain.gain.value = 0;

      panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.value = 0;
        source.connect(filter).connect(gain).connect(panner).connect(ctx.destination);
      } else {
        source.connect(filter).connect(gain).connect(ctx.destination);
      }
      source.start(ctx.currentTime);
      playing = true;
    } catch {
      playing = false;
    }
  }

  function unlock() {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      if (!ctx) {
        ctx = new Ctor();
        loopBuffer = bakeDanceLoop(ctx);
      }
      if (ctx.state === 'suspended') {
        ctx.resume().then(ensureRunning).catch(() => {});
      } else {
        ensureRunning();
      }
    } catch {
      // Visual squad still works cleanly if Web Audio is unavailable.
    }
  }

  function update(active, distance, pan, soundEnabled, boosted = false) {
    if (!active || !soundEnabled || distance >= HEAR_RANGE) {
      if (gain && ctx) {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      }
      return;
    }
    if (!playing && ctx && ctx.state === 'running') ensureRunning();
    if (!gain || !filter || !ctx) return;

    const norm = T.MathUtils.clamp(distance / HEAR_RANGE, 0, 1);
    const falloff = Math.pow(1 - norm, 1.65);
    const targetGain = falloff * (boosted ? 0.22 : 0.175);
    const targetFreq = T.MathUtils.lerp(7200, 520, norm);

    gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.09);
    filter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.09);
    if (panner) panner.pan.setTargetAtTime(T.MathUtils.clamp(pan, -1, 1), ctx.currentTime, 0.06);
  }

  function silence() {
    if (gain && ctx) {
      try {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      } catch {
        // Ignore
      }
    }
  }

  return { unlock, update, silence };
}

export function buildMorphDudes(scene, world) {
  const router = makeRouter(world.roads);
  const segs = buildWalkwayLoop(router, ROUTE_WAYPOINTS);
  const totalLength = segs.reduce((s, g) => s + g.length, 0) || 1;

  // Map hotspot route distances for periodic hype circle pauses
  const spotStops = HYPE_SPOTS.map(spot => {
    let bestD = Infinity, bestS = 0;
    for (const seg of segs) {
      const mx = (seg.a[0] + seg.b[0]) * 0.5;
      const mz = (seg.a[1] + seg.b[1]) * 0.5;
      const d = Math.hypot(mx - spot.x, mz - spot.z);
      if (d < bestD) {
        bestD = d;
        bestS = seg.startS + seg.length * 0.5;
      }
    }
    return { ...spot, s: bestS };
  });

  const root = new T.Group();
  root.name = 'MorphSuitDudes';
  scene.add(root);

  // Sleek glossy full-body spandex material (shared across 4 instanced body parts)
  const spandexMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.05,
  });
  enhanceCharacterMaterial(spandexMat);

  // Crisp athletic sneakers over morph suit feet (white for Morph Dudes, red boots for Spider-Man)
  const sneakerMat = new T.MeshLambertMaterial({ color: 0xffffff });
  enhanceCharacterMaterial(sneakerMat);

  // Cotton/athletic cloth material for Morph Suit Dudes' Purdue clothes
  const clothMat = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  enhanceCharacterMaterial(clothMat);

  // Spider-Man detailed suit overlay material (red/black/white vertex colors)
  const spideyOverlayMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.06,
  });
  enhanceCharacterMaterial(spideyOverlayMat);

  // Rounded capsule/sphere body geometries for seamless skintight morph suit silhouettes
  const headGeo = new T.SphereGeometry(0.145, 10, 8);
  headGeo.scale(0.96, 1.12, 1.0);
  const torsoGeo = new T.CapsuleGeometry(0.172, 0.42, 4, 10);
  torsoGeo.scale(1.10, 1.0, 0.78);
  const legGeo = new T.CapsuleGeometry(0.075, 0.64, 3, 8);
  const armGeo = new T.CapsuleGeometry(0.058, 0.46, 3, 8);
  const sneakerGeo = new T.BoxGeometry(0.162, 0.105, 0.265);

  const shirtGeo = buildShirtGeometry();
  const shirtAccentGeo = buildShirtAccentGeometry();
  const shortsGeo = buildShortsGeometry();
  const clothLimbGeo = buildClothLimbGeometry();
  const spideyMaskGeo = buildSpideyMaskGeometry();
  const spideySuitGeo = buildSpideySuitGeometry();
  const spideyCuffGeo = new T.CapsuleGeometry(0.074, 0.22, 3, 8);

  const count = DUDES.length;
  const clothedCount = DUDES.filter(d => !d.isSpiderman).length;
  const heads = new T.InstancedMesh(headGeo, spandexMat, count);
  const torsos = new T.InstancedMesh(torsoGeo, spandexMat, count);
  const legs = new T.InstancedMesh(legGeo, spandexMat, count * 2);
  const arms = new T.InstancedMesh(armGeo, spandexMat, count * 2);
  const sneakers = new T.InstancedMesh(sneakerGeo, sneakerMat, count * 2);

  // Purdue clothes worn over the 4 Morph Suit Dudes (shirts + varsity accents + shorts + limb-tracked sleeves/short legs)
  const shirts = new T.InstancedMesh(shirtGeo, clothMat, clothedCount);
  const shirtAccents = new T.InstancedMesh(shirtAccentGeo, clothMat, clothedCount);
  const shorts = new T.InstancedMesh(shortsGeo, clothMat, clothedCount);
  const clothLimbs = new T.InstancedMesh(clothLimbGeo, clothMat, clothedCount * 4);

  // Spider-Man dedicated overlays (expressive white-eyed mask, red/black spider torso, 4 red glove/boot cuffs)
  const spideyMask = new T.Mesh(spideyMaskGeo, spideyOverlayMat);
  const spideySuit = new T.Mesh(spideySuitGeo, spideyOverlayMat);
  const spideyCuffs = new T.InstancedMesh(spideyCuffGeo, spandexMat, 4);

  for (const m of [heads, torsos, legs, arms, sneakers, shirts, shirtAccents, shorts, clothLimbs, spideyMask, spideySuit, spideyCuffs]) {
    m.frustumCulled = false;
    root.add(m);
  }

  const col = new T.Color();
  let clothIdx = 0;
  for (let i = 0; i < count; i++) {
    const d = DUDES[i];
    col.set(d.color);
    heads.setColorAt(i, col);
    // Spider-Man's base torso & limbs are royal blue (his red V-panel, belt, gloves & boots layer cleanly on top!)
    col.set(d.limbColor || d.color);
    torsos.setColorAt(i, col);
    legs.setColorAt(i * 2, col);
    legs.setColorAt(i * 2 + 1, col);
    arms.setColorAt(i * 2, col);
    arms.setColorAt(i * 2 + 1, col);

    col.set(d.shoeColor || '#eef0f5');
    sneakers.setColorAt(i * 2, col);
    sneakers.setColorAt(i * 2 + 1, col);

    if (!d.isSpiderman) {
      shirts.setColorAt(clothIdx, col.set(d.shirtColor));
      shirtAccents.setColorAt(clothIdx, col.set(d.accentColor));
      shorts.setColorAt(clothIdx, col.set(d.shortsColor));
      // clothLimbs slots per dude: [0,1] = upper-arm short sleeves, [2,3] = upper-thigh short legs
      clothLimbs.setColorAt(clothIdx * 4, col.set(d.shirtColor));
      clothLimbs.setColorAt(clothIdx * 4 + 1, col.set(d.shirtColor));
      clothLimbs.setColorAt(clothIdx * 4 + 2, col.set(d.shortsColor));
      clothLimbs.setColorAt(clothIdx * 4 + 3, col.set(d.shortsColor));
      clothIdx++;
    }
  }
  col.set('#d91e2a');
  for (let c = 0; c < 4; c++) spideyCuffs.setColorAt(c, col);

  heads.instanceColor.needsUpdate = true;
  torsos.instanceColor.needsUpdate = true;
  legs.instanceColor.needsUpdate = true;
  arms.instanceColor.needsUpdate = true;
  sneakers.instanceColor.needsUpdate = true;
  shirts.instanceColor.needsUpdate = true;
  shirtAccents.instanceColor.needsUpdate = true;
  shorts.instanceColor.needsUpdate = true;
  clothLimbs.instanceColor.needsUpdate = true;
  spideyCuffs.instanceColor.needsUpdate = true;

  // Boombox + pulsing LEDs
  const boombox = buildBoombox();
  root.add(boombox.group);

  // 8 floating beat-synced musical notes rising from the boombox
  const NOTE_COUNT = 8;
  const noteGeo = buildNoteGeometry();
  const noteMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const notes = new T.InstancedMesh(noteGeo, noteMat, NOTE_COUNT);
  notes.frustumCulled = false;
  for (let i = 0; i < NOTE_COUNT; i++) {
    notes.setColorAt(i, LED_PALETTE[i % LED_PALETTE.length]);
  }
  notes.instanceColor.needsUpdate = true;
  root.add(notes);

  // Compact hype speech bubble sprite
  const bubble = createHypeBubble();
  bubble.setText(HYPE_LINES_WALK[0], DUDES[0].color);
  root.add(bubble.sprite);

  // Spatial upbeat dance music (offline AudioBuffer loop)
  const audio = createBoomboxAudio();

  // Route & state tracking
  // Start at Engineering Fountain (routeDist = 0) with a brief initial hype groove
  let routeDist = 0;
  let squadX = segs.length ? segs[0].a[0] : -12;
  let squadZ = segs.length ? segs[0].a[1] : 24;
  let squadHeading = segs.length ? Math.atan2(segs[0].dx, segs[0].dz) : 0;
  let spotPauseTimer = 0;
  let lastSpotIdx = -1;
  let circleBlend = 0;     // 0 = marching/dancing formation, 1 = hype circle
  let dancingWithPlayer = false;
  let activeNow = false;
  let currentSpotName = 'Engineering Fountain';
  let lineIndex = 0;
  let nextLineAt = 3.2;

  // Per-dude smoothed positions & headings for seamless transitions into dance circle
  const dudeState = DUDES.map(d => ({
    x: squadX + d.walkLx,
    z: squadZ + d.walkLz,
    heading: squadHeading,
    initialized: false,
  }));

  function sampleRoute(dist) {
    if (!segs.length) return { x: -12, z: 24, heading: 0 };
    const s = ((dist % totalLength) + totalLength) % totalLength;
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (segs[mid].startS <= s) lo = mid;
      else hi = mid - 1;
    }
    const seg = segs[lo];
    const t = T.MathUtils.clamp((s - seg.startS) / seg.length, 0, 1);
    return {
      x: seg.a[0] + (seg.b[0] - seg.a[0]) * t,
      z: seg.a[1] + (seg.b[1] - seg.a[1]) * t,
      heading: Math.atan2(seg.dx, seg.dz),
    };
  }

  function setInstance(mesh, index, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) {
    _pos.set(x, y, z);
    _euler.set(rx, ry, rz, 'YXZ');
    _quat.setFromEuler(_euler);
    _scl.set(sx, sy, sz);
    _mat.compose(_pos, _quat, _scl);
    mesh.setMatrixAt(index, _mat);
  }

  // Transform a local offset around a pivot point (px, py, pz) rotated by (rx, ry, rz)
  const _off = new T.Vector3();
  const _pivQ = new T.Quaternion();
  const _pivE = new T.Euler(0, 0, 0, 'YXZ');
  function setLimbFromPivot(mesh, index, px, py, pz, rx, ry, rz, ox, oy, oz) {
    _pivE.set(rx, ry, rz, 'YXZ');
    _pivQ.setFromEuler(_pivE);
    _off.set(ox, oy, oz).applyQuaternion(_pivQ);
    _pos.set(px + _off.x, py + _off.y, pz + _off.z);
    _scl.set(1, 1, 1);
    _mat.compose(_pos, _pivQ, _scl);
    mesh.setMatrixAt(index, _mat);
  }

  function update(dt, runtime, clock, camera, playerPos, playerYaw, tier, indoors, soundEnabled, playerDancing, weather) {
    activeNow = isMorphDudesHour(clock);
    if (!activeNow) {
      root.visible = false;
      dancingWithPlayer = false;
      audio.update(false, Infinity, 0, false, false);
      return;
    }

    const px = playerPos ? playerPos.x : 0;
    const pz = playerPos ? playerPos.z : 0;
    const distToPlayer = Math.hypot(squadX - px, squadZ - pz);

    // Check if the player is dancing alongside the Morph Suit Dudes!
    dancingWithPlayer = Boolean(playerDancing && !indoors && distToPlayer < DANCE_JOIN_RANGE);

    // Advance route unless paused at a campus hotspot OR dancing in a hype circle with the player
    if (dt > 0) {
      if (dancingWithPlayer) {
        // Hold position and party with the player!
      } else if (spotPauseTimer > 0) {
        spotPauseTimer = Math.max(0, spotPauseTimer - dt);
      } else {
        routeDist = (routeDist + WALK_SPEED * dt) % totalLength;
        // Check if we arrived at a new campus plaza hype spot
        for (let i = 0; i < spotStops.length; i++) {
          const dSpot = Math.abs(routeDist - spotStops[i].s);
          if (dSpot < 1.6 && i !== lastSpotIdx) {
            lastSpotIdx = i;
            currentSpotName = spotStops[i].name;
            spotPauseTimer = 11.5;
            break;
          }
        }
      }
    }

    const sample = sampleRoute(routeDist);
    squadX = sample.x;
    squadZ = sample.z;
    const dh = wrapAngle(sample.heading - squadHeading);
    squadHeading = dt > 0 ? squadHeading + dh * Math.min(1, dt * 6) : sample.heading;

    const camX = camera?.position ? camera.position.x : px;
    const camZ = camera?.position ? camera.position.z : pz;
    const camDist = Math.hypot(squadX - camX, squadZ - camZ);

    // Spatial dance music (runs smoothly up to HEAR_RANGE even if camera looks away)
    if (!indoors && distToPlayer < HEAR_RANGE) {
      const dx = squadX - px;
      const dz = squadZ - pz;
      const rightX = Math.cos(playerYaw || 0);
      const rightZ = Math.sin(playerYaw || 0);
      const pan = (dx * rightX + dz * rightZ) / Math.max(1, distToPlayer);
      audio.update(true, distToPlayer, pan, soundEnabled, dancingWithPlayer);
    } else {
      audio.update(false, Infinity, 0, false, false);
    }

    // Distance culling (0 draw calls when > VISIBLE_RANGE or indoors)
    if (indoors || camDist > VISIBLE_RANGE) {
      root.visible = false;
      return;
    }
    root.visible = true;

    const inCircle = dancingWithPlayer || spotPauseTimer > 0;
    const targetBlend = inCircle ? 1 : 0;
    circleBlend = dt > 0
      ? T.MathUtils.lerp(circleBlend, targetBlend, Math.min(1, dt * 4.5))
      : targetBlend;

    // 124 BPM beat clock
    const beat = runtime * BEAT_HZ;
    const beatFrac = beat - Math.floor(beat);
    const beatPulse = Math.pow(1 - beatFrac, 3.0);
    const beatRad = beat * Math.PI * 2;
    const halfBeatRad = beat * Math.PI;
    const energy = dancingWithPlayer ? 1.38 : (inCircle ? 1.15 : 0.92);

    const sh = Math.sin(squadHeading);
    const ch = Math.cos(squadHeading);

    // Center of hype circle: around the player if dancing together, else around squad center
    const circleCx = dancingWithPlayer ? px : squadX;
    const circleCz = dancingWithPlayer ? pz : squadZ;
    const baseArcAngle = dancingWithPlayer
      ? Math.atan2(squadX - px, squadZ - pz)
      : squadHeading;

    // Update each of the 5 squad members (4 Clothed Morph Suit Dudes + Spider-Man)
    let greenShoulderX = squadX, greenShoulderY = 1.45, greenShoulderZ = squadZ, greenHeading = squadHeading;
    let clothDrawIdx = 0;

    for (let i = 0; i < count; i++) {
      const d = DUDES[i];
      const st = dudeState[i];

      let targetX, targetZ, targetHead;
      if (dancingWithPlayer) {
        // Welcoming 5-person semi-circle facing the player (~2.25 m radius)
        const arcOffset = (i - (count - 1) * 0.5) * 0.50;
        const ang = baseArcAngle + arcOffset;
        targetX = circleCx + Math.sin(ang) * 2.25;
        targetZ = circleCz + Math.cos(ang) * 2.25;
        targetHead = Math.atan2(px - targetX, pz - targetZ);
      } else if (inCircle) {
        // Stationary 5-person plaza dance circle around the boombox
        const ang = baseArcAngle + (i / count) * Math.PI * 2 + 0.4;
        targetX = circleCx + Math.sin(ang) * 1.48;
        targetZ = circleCz + Math.cos(ang) * 1.48;
        // Face outward toward passersby (or toward player if nearby!)
        if (distToPlayer < 16) {
          targetHead = Math.atan2(px - targetX, pz - targetZ);
        } else {
          targetHead = ang;
        }
      } else {
        // Lively 5-person formation dance-walking down the mall
        const sway = Math.sin(halfBeatRad + d.phase) * 0.22;
        const lx = d.walkLx + sway;
        const lz = d.walkLz;
        targetX = squadX + ch * lx + sh * lz;
        targetZ = squadZ - sh * lx + ch * lz;
        targetHead = squadHeading + Math.sin(halfBeatRad + d.phase) * 0.24;
      }

      if (!st.initialized || dt <= 0) {
        st.x = targetX;
        st.z = targetZ;
        st.heading = targetHead;
        st.initialized = true;
      } else {
        const lerpRate = Math.min(1, dt * 5.2);
        st.x = T.MathUtils.lerp(st.x, targetX, lerpRate);
        st.z = T.MathUtils.lerp(st.z, targetZ, lerpRate);
        st.heading += wrapAngle(targetHead - st.heading) * Math.min(1, dt * 7.5);
      }

      const groundY = world.ground(st.x, st.z);
      const p = d.phase;
      const moveAmt = inCircle ? 0 : 1;

      // Distinctive energetic dance choreography per morph suit color
      let hop = 0;
      let torsoPitch = 0;
      let torsoRoll = 0;
      let torsoYawOff = 0;
      let lLegPitch = 0, rLegPitch = 0;
      let lArmPitch = 0, rArmPitch = 0;
      let lArmRoll = 0, rArmRoll = 0;

      const bounce = Math.abs(Math.sin(halfBeatRad + p));
      if (d.style === 'dj') {
        // Neon Green: hype groove + hoists boombox on right shoulder while walking, double fist-pump in circle!
        hop = (dancingWithPlayer ? 0.16 : 0.08) * Math.pow(bounce, 1.8) * energy;
        torsoRoll = Math.sin(halfBeatRad + p) * 0.12 * energy;
        torsoPitch = 0.06 + beatPulse * 0.09;
        torsoYawOff = Math.sin(halfBeatRad + p) * 0.18;
        lLegPitch = Math.sin(beatRad + p) * (moveAmt ? 0.56 : 0.28);
        rLegPitch = -lLegPitch;
        // Left arm pumps skyward on every beat
        lArmPitch = -2.35 - Math.sin(beatRad + p) * 0.42 * energy;
        lArmRoll = -0.38 - beatPulse * 0.22;
        if (circleBlend < 0.5) {
          // Right arm raised holding the portable boombox on right shoulder
          rArmPitch = -2.15;
          rArmRoll = 0.24;
        } else {
          // Boombox is set down in the circle: both arms pumping!
          rArmPitch = -2.35 + Math.sin(beatRad + p) * 0.42 * energy;
          rArmRoll = 0.38 + beatPulse * 0.22;
        }
      } else if (d.style === 'hype') {
        // Cobalt Blue: alternating overhead hype pumps & celebratory spin
        hop = 0.14 * Math.pow(bounce, 1.5) * energy;
        torsoRoll = Math.sin(halfBeatRad + p) * 0.16 * energy;
        torsoYawOff = Math.sin(halfBeatRad * 0.5 + p) * 0.35;
        lLegPitch = Math.sin(beatRad + p) * (moveAmt ? 0.62 : 0.36);
        rLegPitch = -lLegPitch;
        lArmPitch = -2.15 + Math.sin(beatRad + p) * 0.72 * energy;
        rArmPitch = -2.15 - Math.sin(beatRad + p) * 0.72 * energy;
        lArmRoll = -0.45 - Math.abs(Math.sin(halfBeatRad)) * 0.3;
        rArmRoll = 0.45 + Math.abs(Math.sin(halfBeatRad)) * 0.3;
      } else if (d.style === 'disco') {
        // Crimson Red: disco sky-point + funky hip groove
        hop = 0.10 * bounce * energy;
        torsoRoll = Math.sin(halfBeatRad + p) * 0.20 * energy;
        torsoPitch = Math.cos(beatRad + p) * 0.10;
        torsoYawOff = Math.cos(halfBeatRad + p) * 0.28;
        lLegPitch = Math.sin(beatRad + p) * (moveAmt ? 0.58 : 0.32);
        rLegPitch = -lLegPitch;
        const swap = Math.sin(halfBeatRad * 0.5) > 0;
        lArmPitch = swap ? (-2.68 + beatPulse * 0.25) : -0.75;
        rArmPitch = swap ? -0.75 : (-2.68 + beatPulse * 0.25);
        lArmRoll = swap ? -0.58 : -0.25;
        rArmRoll = swap ? 0.25 : 0.58;
      } else if (d.style === 'spidey') {
        // Purdue Spider-Man: agile crouch-bounce + alternating web-shooter "thwip!" wrist thrusts!
        hop = (dancingWithPlayer ? 0.22 : 0.14) * Math.pow(bounce, 1.3) * energy - 0.05;
        torsoPitch = 0.16 + beatPulse * 0.12;
        torsoRoll = Math.sin(halfBeatRad + p) * 0.18 * energy;
        torsoYawOff = Math.sin(halfBeatRad * 0.5 + p) * 0.34;
        lLegPitch = Math.sin(beatRad + p) * (moveAmt ? 0.60 : 0.34);
        rLegPitch = -lLegPitch;
        const thwipRight = Math.sin(halfBeatRad * 0.5 + p) > 0;
        lArmPitch = thwipRight ? -0.95 : (-1.85 - beatPulse * 0.45);
        rArmPitch = thwipRight ? (-1.85 - beatPulse * 0.45) : -0.95;
        lArmRoll = thwipRight ? -0.42 : -0.26;
        rArmRoll = thwipRight ? 0.26 : 0.42;
      } else {
        // Purdue Gold: big Boiler Up overhead pump & hop!
        hop = (dancingWithPlayer ? 0.20 : 0.14) * Math.pow(bounce, 1.4) * energy;
        torsoPitch = -0.04 + beatPulse * 0.10;
        torsoRoll = Math.sin(halfBeatRad + p) * 0.14;
        lLegPitch = Math.sin(beatRad + p) * (moveAmt ? 0.56 : 0.24);
        rLegPitch = -lLegPitch;
        const jack = 0.5 + 0.5 * Math.sin(beatRad + p);
        lArmPitch = -2.25 - jack * 0.55;
        rArmPitch = -2.25 - jack * 0.55;
        lArmRoll = -0.28 - jack * 0.36;
        rArmRoll = 0.28 + jack * 0.36;
      }

      const ry = st.heading + torsoYawOff;
      const sinR = Math.sin(ry);
      const cosR = Math.cos(ry);
      const hipY = groundY + 0.80 + hop;
      const headX = st.x + sinR * torsoPitch * 0.30;
      const headY = hipY + 0.72;
      const headZ = st.z + cosR * torsoPitch * 0.30;
      const headPitch = torsoPitch + Math.sin(beatRad + p) * 0.13 * energy;

      // Torso (nested snugly down into pelvis/hips and up into neck)
      setInstance(torsos, i, st.x, hipY + 0.31, st.z, torsoPitch, ry, torsoRoll);

      // Head (smooth spandex head overlapping neck seamlessly)
      setInstance(heads, i, headX, headY, headZ, headPitch, ry, torsoRoll * 0.7);

      let myClothIdx = -1;
      if (!d.isSpiderman) {
        myClothIdx = clothDrawIdx++;
        // Dress the Morph Suit Dude in fitted Purdue athletic shirt + varsity chest emblem + shorts
        setInstance(shirts, myClothIdx, st.x, hipY + 0.31, st.z, torsoPitch, ry, torsoRoll);
        setInstance(shirtAccents, myClothIdx, st.x, hipY + 0.31, st.z, torsoPitch, ry, torsoRoll);
        setInstance(shorts, myClothIdx, st.x, hipY + 0.01, st.z, torsoPitch * 0.35, ry, torsoRoll * 0.45);
      } else {
        // Attach Spider-Man's expressive white-eyed mask & form-fitting red/black spider torso suit
        spideyMask.position.set(headX, headY, headZ);
        spideyMask.rotation.set(headPitch, ry, torsoRoll * 0.7, 'YXZ');
        spideySuit.position.set(st.x, hipY + 0.31, st.z);
        spideySuit.rotation.set(torsoPitch, ry, torsoRoll, 'YXZ');
      }

      // Left & Right Legs + Grounded Sneakers (leg tops overlap pelvis so zero hip gap!)
      for (let side = 0; side < 2; side++) {
        const sgn = side === 0 ? -1 : 1;
        const hipOffX = cosR * (sgn * 0.098);
        const hipOffZ = -sinR * (sgn * 0.098);
        const legPitch = side === 0 ? lLegPitch : rLegPitch;
        const legRoll = inCircle && d.style === 'jump' ? sgn * (0.10 * (0.5 + 0.5 * Math.sin(beatRad + p))) : 0;
        const idx = i * 2 + side;
        setLimbFromPivot(legs, idx, st.x + hipOffX, hipY + 0.04, st.z + hipOffZ, legPitch, ry, legRoll, 0, -0.36, 0);
        // Track sneaker to the actual bottom ankle of the swung leg, keeping the sole flat/crisp
        _pivE.set(legPitch, ry, legRoll, 'YXZ');
        _pivQ.setFromEuler(_pivE);
        _off.set(0, -0.76, 0.04).applyQuaternion(_pivQ);
        setInstance(sneakers, idx, st.x + hipOffX + _off.x, hipY + 0.04 + _off.y, st.z + hipOffZ + _off.z, legPitch * 0.35, ry, legRoll * 0.5);

        if (myClothIdx >= 0) {
          // Upper-thigh athletic shorts leg tracking exact leg swing (zero leg-through-shorts clipping!)
          _off.set(0, -0.145, 0).applyQuaternion(_pivQ);
          _pos.set(st.x + hipOffX + _off.x, hipY + 0.04 + _off.y, st.z + hipOffZ + _off.z);
          _scl.set(1.06, 1.12, 1.06);
          _mat.compose(_pos, _pivQ, _scl);
          clothLimbs.setMatrixAt(myClothIdx * 4 + 2 + side, _mat);
        } else if (d.isSpiderman) {
          // Spider-Man's red mid-calf boots (cuff indices 2 & 3)
          _off.set(0, -0.58, 0).applyQuaternion(_pivQ);
          _pos.set(st.x + hipOffX + _off.x, hipY + 0.04 + _off.y, st.z + hipOffZ + _off.z);
          _scl.set(1.12, 1.18, 1.12);
          _mat.compose(_pos, _pivQ, _scl);
          spideyCuffs.setMatrixAt(2 + side, _mat);
        }
      }

      // Left & Right Arms nested seamlessly inside upper shoulders
      const shY = hipY + 0.53;
      for (let side = 0; side < 2; side++) {
        const sgn = side === 0 ? -1 : 1;
        const shOffX = cosR * (sgn * 0.205);
        const shOffZ = -sinR * (sgn * 0.205);
        const armPitch = side === 0 ? lArmPitch : rArmPitch;
        const armRoll = side === 0 ? lArmRoll : rArmRoll;
        const idx = i * 2 + side;
        setLimbFromPivot(arms, idx, st.x + shOffX, shY, st.z + shOffZ, armPitch, ry, armRoll, 0, -0.23, 0);
        if (myClothIdx >= 0) {
          // Short t-shirt sleeve tracking upper arm seamlessly (moves up/down as arms cheer!)
          _pivE.set(armPitch, ry, armRoll, 'YXZ');
          _pivQ.setFromEuler(_pivE);
          _off.set(0, -0.095, 0).applyQuaternion(_pivQ);
          _pos.set(st.x + shOffX + _off.x, shY + _off.y, st.z + shOffZ + _off.z);
          _scl.set(0.84, 0.78, 0.84);
          _mat.compose(_pos, _pivQ, _scl);
          clothLimbs.setMatrixAt(myClothIdx * 4 + side, _mat);
        } else if (d.isSpiderman) {
          // Spider-Man's red forearm gloves (cuff indices 0 & 1)
          _pivE.set(armPitch, ry, armRoll, 'YXZ');
          _pivQ.setFromEuler(_pivE);
          _off.set(0, -0.36, 0).applyQuaternion(_pivQ);
          _pos.set(st.x + shOffX + _off.x, shY + _off.y, st.z + shOffZ + _off.z);
          _scl.set(0.88, 0.96, 0.88);
          _mat.compose(_pos, _pivQ, _scl);
          spideyCuffs.setMatrixAt(side, _mat);
        }
      }

      if (i === 0) {
        // Right shoulder anchor for Green's boombox while walking
        greenShoulderX = st.x + cosR * 0.34;
        greenShoulderY = shY + 0.06 + beatPulse * 0.04;
        greenShoulderZ = st.z - sinR * 0.34;
        greenHeading = ry;
      }
    }

    heads.instanceMatrix.needsUpdate = true;
    torsos.instanceMatrix.needsUpdate = true;
    legs.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
    sneakers.instanceMatrix.needsUpdate = true;
    shirts.instanceMatrix.needsUpdate = true;
    shirtAccents.visible = tier >= 1 || camDist < 42;
    if (shirtAccents.visible) shirtAccents.instanceMatrix.needsUpdate = true;
    shorts.instanceMatrix.needsUpdate = true;
    clothLimbs.instanceMatrix.needsUpdate = true;
    spideyCuffs.instanceMatrix.needsUpdate = true;

    // Position the portable boombox: hoisted on Green's right shoulder while walking,
    // or set down pumping in the middle of the dance circle when paused/dancing with player!
    const circleBoxX = dancingWithPlayer ? T.MathUtils.lerp(px, squadX, 0.42) : circleCx;
    const circleBoxZ = dancingWithPlayer ? T.MathUtils.lerp(pz, squadZ, 0.42) : circleCz;
    const circleBoxY = world.ground(circleBoxX, circleBoxZ);
    const bx = T.MathUtils.lerp(greenShoulderX, circleBoxX, circleBlend);
    const by = T.MathUtils.lerp(greenShoulderY, circleBoxY, circleBlend);
    const bz = T.MathUtils.lerp(greenShoulderZ, circleBoxZ, circleBlend);
    boombox.group.position.set(bx, by, bz);
    boombox.group.rotation.set(
      -0.14 * circleBlend,
      T.MathUtils.lerp(greenHeading + Math.PI * 0.5, Math.atan2(px - bx, pz - bz), circleBlend),
      0
    );
    const boxPulse = 1 + beatPulse * (dancingWithPlayer ? 0.095 : 0.06);
    boombox.group.scale.set(boxPulse, boxPulse, boxPulse);
    boombox.ledMat.color.copy(LED_PALETTE[Math.floor(beat) % LED_PALETTE.length]);

    // Floating beat-synced musical notes rising out of the boombox
    const showNotes = tier >= 1 || dancingWithPlayer || camDist < 38;
    notes.visible = showNotes;
    if (showNotes) {
      for (let i = 0; i < NOTE_COUNT; i++) {
        const life = (runtime * 0.65 + i / NOTE_COUNT) % 1;
        const ang = i * 1.7 + runtime * 1.4;
        const rad = 0.25 + life * (dancingWithPlayer ? 1.45 : 0.95);
        const nx = bx + Math.cos(ang) * rad;
        const ny = by + 0.35 + life * 1.85;
        const nz = bz + Math.sin(ang) * rad;
        const sc = Math.sin(life * Math.PI) * (dancingWithPlayer ? 1.25 : 0.95) * (0.9 + beatPulse * 0.35);
        _dummy.position.set(nx, ny, nz);
        _dummy.rotation.set(0, runtime * 1.6 + i, Math.sin(runtime * 4 + i) * 0.25);
        _dummy.scale.setScalar(Math.max(0.001, sc));
        _dummy.updateMatrix();
        notes.setMatrixAt(i, _dummy.matrix);
      }
      notes.instanceMatrix.needsUpdate = true;
    }

    // Hype speech bubble above the squad when player is within 28 m
    const showBubble = distToPlayer < BUBBLE_RANGE;
    bubble.sprite.visible = showBubble;
    if (showBubble) {
      if (runtime >= nextLineAt) {
        lineIndex++;
        nextLineAt = runtime + (dancingWithPlayer ? 2.6 : 3.6);
      }
      let pool = HYPE_LINES_WALK;
      if (dancingWithPlayer) {
        pool = HYPE_LINES_PLAYER_DANCE;
      } else if (weather?.kind === 'rain' && (lineIndex % 2 === 1)) {
        pool = HYPE_LINES_RAIN;
      } else if (weather?.kind === 'snow' && (lineIndex % 2 === 1)) {
        pool = HYPE_LINES_COLD;
      }
      const line = pool[lineIndex % pool.length];
      const speaker = DUDES[lineIndex % count];
      bubble.setText(line, speaker.color);
      const leader = dudeState[0];
      const lGround = world.ground(leader.x, leader.z);
      bubble.sprite.position.set(leader.x, lGround + 2.48 + Math.sin(beatRad) * 0.05, leader.z);
    }
  }

  function nearby(playerPos, rangeSq = 49) {
    if (!activeNow || !playerPos) return null;
    const dx = squadX - playerPos.x;
    const dz = squadZ - playerPos.z;
    const d2 = dx * dx + dz * dz;
    if (d2 > rangeSq) return null;
    const entry = MORPH_DIALOGUE[Math.floor((Date.now() / 12000) % MORPH_DIALOGUE.length)];
    return {
      position: new T.Vector3(squadX, world.ground(squadX, squadZ), squadZ),
      profile: entry,
    };
  }

  function canDanceWith(playerPos) {
    if (!activeNow || !playerPos) return false;
    return Math.hypot(squadX - playerPos.x, squadZ - playerPos.z) <= DANCE_JOIN_RANGE;
  }

  function pose() {
    return {
      x: squadX,
      z: squadZ,
      heading: squadHeading,
      active: activeNow,
      dancingWithPlayer,
      spot: currentSpotName,
    };
  }

  function status() {
    return {
      active: activeNow,
      visible: root.visible,
      dancingWithPlayer,
      spot: currentSpotName,
      hours: `${MORPH_ACTIVE_START}:00–${MORPH_ACTIVE_END}:00`,
      x: Number(squadX.toFixed(2)),
      z: Number(squadZ.toFixed(2)),
      heading: Number(squadHeading.toFixed(3)),
      dudes: DUDES.map((d, i) => ({
        name: d.name,
        color: d.color,
        x: Number(dudeState[i].x.toFixed(2)),
        z: Number(dudeState[i].z.toFixed(2)),
      })),
    };
  }

  return {
    update,
    nearby,
    canDanceWith,
    pose,
    status,
    unlockAudio: () => audio.unlock(),
    silence: () => audio.silence(),
    dispose() {
      headGeo.dispose();
      torsoGeo.dispose();
      legGeo.dispose();
      armGeo.dispose();
      sneakerGeo.dispose();
      shirtGeo.dispose();
      shirtAccentGeo.dispose();
      shortsGeo.dispose();
      clothLimbGeo.dispose();
      spideyMaskGeo.dispose();
      spideySuitGeo.dispose();
      spideyCuffGeo.dispose();
      spandexMat.dispose();
      sneakerMat.dispose();
      clothMat.dispose();
      spideyOverlayMat.dispose();
      noteGeo.dispose();
      noteMat.dispose();
      bubble.dispose();
    },
  };
}
