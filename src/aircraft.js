import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PLANE_COUNT = 6;
const LIGHTS_PER_PLANE = 6;
const TOTAL_LIGHTS = PLANE_COUNT * LIGHTS_PER_PLANE;

// Airfield elevation & exact OSM runway geometry for Purdue University Airport (KLAF).
const AIRPORT_Y = -4.0;
const MIN_SAFE_Y = AIRPORT_Y + 0.55; // -3.45 m hard safety floor across all trajectories

// Runway 05/23: NE threshold (RWY 23) -> SW threshold (RWY 05), length ~1265 m.
const RWY23_TH_X = -1167.2;
const RWY23_TH_Z = 1430.2;
const RWY05_TH_X = -2129.9;
const RWY05_TH_Z = 2250.4;
const RWY23_LEN = Math.hypot(RWY05_TH_X - RWY23_TH_X, RWY05_TH_Z - RWY23_TH_Z);
const RWY23_DIR_X = (RWY05_TH_X - RWY23_TH_X) / RWY23_LEN; // -0.76120
const RWY23_DIR_Z = (RWY05_TH_Z - RWY23_TH_Z) / RWY23_LEN; // +0.64852

// Runway 10/28: E threshold (RWY 28) -> W threshold (RWY 10), length ~2090 m.
const RWY28_TH_X = -1134.4;
const RWY28_TH_Z = 1940.6;
const RWY10_TH_X = -3198.3;
const RWY10_TH_Z = 1610.8;
const RWY28_LEN = Math.hypot(RWY10_TH_X - RWY28_TH_X, RWY10_TH_Z - RWY28_TH_Z);
const RWY28_DIR_X = (RWY10_TH_X - RWY28_TH_X) / RWY28_LEN; // -0.98747
const RWY28_DIR_Z = (RWY10_TH_Z - RWY28_TH_Z) / RWY28_LEN; // -0.15779

const RUNWAYS = {
  rwy23: {
    name: '23',
    heading: 'SW',
    thX: RWY23_TH_X,
    thZ: RWY23_TH_Z,
    dirX: RWY23_DIR_X,
    dirZ: RWY23_DIR_Z,
    rightX: -RWY23_DIR_Z,
    rightZ: RWY23_DIR_X,
    length: RWY23_LEN,
  },
  rwy28: {
    name: '28',
    heading: 'WNW',
    thX: RWY28_TH_X,
    thZ: RWY28_TH_Z,
    dirX: RWY28_DIR_X,
    dirZ: RWY28_DIR_Z,
    rightX: -RWY28_DIR_Z,
    rightZ: RWY28_DIR_X,
    length: RWY28_LEN,
  },
};

// Exact bearing from Purdue Engineering Fountain (40.4286°N, 86.9138°W)
// toward Purdue University Airport (KLAF, 40.4123°N, 86.9369°W, Runway 23/28):
// dX ≈ -1957 m (West), dZ ≈ +1812 m (South) => unit SW vector (-0.734, +0.679).
const KLAF_X = -1957;
const KLAF_Z = 1812;
const KLAF_DIR_X = -0.7337;
const KLAF_DIR_Z = 0.6795;
// Perpendicular to SW track pointing NW (right/starboard of a SW-bound plane).
const KLAF_RIGHT_X = -KLAF_DIR_Z;
const KLAF_RIGHT_Z = KLAF_DIR_X;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function dSmoothstep(edge0, edge1, x) {
  if (x <= edge0 || x >= edge1) return 0;
  const inv = 1 / (edge1 - edge0);
  const t = (x - edge0) * inv;
  return 6 * t * (1 - t) * inv;
}

// Hoisted scratch objects for zero per-frame JS allocations.
const worldUp = new T.Vector3(0, 1, 0);
const tmpFwd = new T.Vector3();
const tmpRight = new T.Vector3();
const tmpUp = new T.Vector3();
const tmpBack = new T.Vector3();
const tmpPos = new T.Vector3();
const tmpBasis = new T.Matrix4();
const tmpPropLocal = new T.Matrix4();
const tmpPropWorld = new T.Matrix4();
const tmpLightWorld = new T.Vector3();
const tmpColor = new T.Color();
const hiddenMat = new T.Matrix4().makeTranslation(0, -900, 0).scale(new T.Vector3(0.001, 0.001, 0.001));

// 6 staggered general-aviation aircraft serving Purdue campus & KLAF:
// - FLEET[0], FLEET[1]: Real Runway 23 final approach (~3.5° glideslope over Bell Tower / Discovery Park),
//   threshold flare, ~380 m touch-and-go roll along Runway 23, and SW climbout.
// - FLEET[4]: Real Runway 28 final approach, threshold flare, ~400 m touch-and-go roll, and WNW climbout.
// - FLEET[2], FLEET[3], FLEET[5]: Staggered SW campus cruise patterns keeping central campus sky lively.
// Phases are tuned so 2 planes are visibly gliding over central campus at t = 0 while 2 planes are
// actively flaring/touching down on Runway 23 & Runway 28 at KLAF.
const FLEET = [
  // 0: Purdue Aviation Piper PA-28 Archer — Runway 23 final approach (over Bell Tower / Centennial Mall at t = 0)
  {
    type: 'archer',
    stripe: '#cfb991',
    trim: '#1b1d22',
    scale: 1.18,
    runway: RUNWAYS.rwy23,
    sStart: -2700,
    sEnd: 2200,
    sFlareStart: -160,
    sTD: 100,
    rollLen: 380,
    climbTrans: 220,
    glideSlope: 0.061,   // ~3.5° glideslope
    climbSlope: 0.115,   // ~6.6° climbout
    wheelHeight: 1.08,   // tire bottom at -1.08 * scale -> rolls flush on AIRPORT_Y = -4.0 m
    speed: 39.0,
    phase: 0.203,
    swayAmp: 8,
    swayFreq: 0.0022,
    swayPhase: 0.4,
    rollBias: 0.0,
    strobeOffset: 0.0,
    minTier: 0,
  },
  // 1: Cessna 172 Skyhawk (Crimson/Charcoal) — Runway 23 final approach (short final to RWY 23 at t = 0)
  {
    type: 'cessna',
    stripe: '#b8292f',
    trim: '#232830',
    scale: 1.18,
    runway: RUNWAYS.rwy23,
    sStart: -2700,
    sEnd: 2200,
    sFlareStart: -160,
    sTD: 95,
    rollLen: 380,
    climbTrans: 220,
    glideSlope: 0.060,   // ~3.4° glideslope
    climbSlope: 0.110,   // ~6.3° climbout
    wheelHeight: 1.10,   // tire bottom at -1.10 * scale -> rolls flush on AIRPORT_Y = -4.0 m
    speed: 36.5,
    phase: 0.510,
    swayAmp: 9,
    swayFreq: 0.0024,
    swayPhase: 1.9,
    rollBias: 0.012,
    strobeOffset: 0.37,
    minTier: 0,
  },
  // 2: Cessna 172 Skyhawk (Royal Navy/Silver) — campus pattern inbound from NE over Chauncey / Mackey
  {
    type: 'cessna',
    stripe: '#1f4d86',
    trim: '#9aa7b8',
    scale: 1.16,
    lat: 155,
    altBase: 118,
    slope: 0.022,
    speed: 39.5,
    span: 2160,
    phase: 0.305,
    swayAmp: 18,
    swayFreq: 0.0021,
    swayPhase: 3.1,
    rollBias: -0.012,
    strobeOffset: 0.71,
    minTier: 1,
  },
  // 3: Purdue Aviation Piper PA-44 Seminole Twin (Gold/Black T-tail) — right over Engineering Mall at t = 0
  {
    type: 'seminole',
    stripe: '#cfb991',
    trim: '#1a1c20',
    scale: 1.20,
    lat: -35,
    altBase: 104,
    slope: 0.020,
    speed: 46.0,
    span: 2160,
    phase: 0.465,
    swayAmp: 20,
    swayFreq: 0.0023,
    swayPhase: 4.5,
    rollBias: 0.01,
    strobeOffset: 0.19,
    minTier: 0,
  },
  // 4: Purdue Aviation Piper PA-28 Archer (Black/Gold) — Runway 28 approach & touch-and-go at KLAF
  {
    type: 'archer',
    stripe: '#1d2026',
    trim: '#d2b470',
    scale: 1.18,
    runway: RUNWAYS.rwy28,
    sStart: -1900,
    sEnd: 2700,
    sFlareStart: -165,
    sTD: 115,
    rollLen: 400,
    climbTrans: 220,
    glideSlope: 0.061,   // ~3.5° glideslope
    climbSlope: 0.112,   // ~6.4° climbout
    wheelHeight: 1.08,   // rolls flush on AIRPORT_Y = -4.0 m
    speed: 38.5,
    phase: 0.435,
    swayAmp: 7,
    swayFreq: 0.0023,
    swayPhase: 2.7,
    rollBias: -0.01,
    strobeOffset: 0.56,
    minTier: 1,
  },
  // 5: Classic Cessna 172 Skyhawk (Forest Green/Gold) — high NE campus pattern over Wabash Bluff
  {
    type: 'cessna',
    stripe: '#235a3a',
    trim: '#c8ab68',
    scale: 1.16,
    lat: -160,
    altBase: 132,
    slope: 0.020,
    speed: 37.5,
    span: 2240,
    phase: 0.160,
    swayAmp: 20,
    swayFreq: 0.0020,
    swayPhase: 5.2,
    rollBias: 0.0,
    strobeOffset: 0.88,
    minTier: 2,
  },
];

function paintGeo(geo, hex) {
  const nonIdx = geo.index ? geo.toNonIndexed() : geo;
  if (geo.index) geo.dispose();
  if (nonIdx.attributes.uv) nonIdx.deleteAttribute('uv');
  const count = nonIdx.attributes.position.count;
  const cols = new Float32Array(count * 3);
  tmpColor.set(hex);
  for (let i = 0; i < count; i++) tmpColor.toArray(cols, i * 3);
  nonIdx.setAttribute('color', new T.BufferAttribute(cols, 3));
  nonIdx.computeVertexNormals();
  return nonIdx;
}

// Watertight 12-triangle tapered prism along Z (z0 -> z1) with independent widths, heights, and y-centers.
function taperedPrismZ(z0, z1, w0, h0, y0, w1, h1, y1, hex) {
  const hw0 = w0 * 0.5, hh0 = h0 * 0.5;
  const hw1 = w1 * 0.5, hh1 = h1 * 0.5;
  // Front (z0): 0=BL, 1=BR, 2=TR, 3=TL ; Back (z1): 4=BL, 5=BR, 6=TR, 7=TL
  const v = [
    [-hw0, y0 - hh0, z0], [hw0, y0 - hh0, z0], [hw0, y0 + hh0, z0], [-hw0, y0 + hh0, z0],
    [-hw1, y1 - hh1, z1], [hw1, y1 - hh1, z1], [hw1, y1 + hh1, z1], [-hw1, y1 + hh1, z1],
  ];
  const quads = [
    [0, 3, 2, 1], // z0 cap (facing -Z if z0 < z1)
    [4, 5, 6, 7], // z1 cap (facing +Z)
    [3, 7, 6, 2], // top (+Y)
    [0, 1, 5, 4], // bottom (-Y)
    [1, 2, 6, 5], // right (+X)
    [0, 4, 7, 3], // left (-X)
  ];
  const pos = new Float32Array(quads.length * 6 * 3);
  let o = 0;
  for (const [a, b, c, d] of quads) {
    for (const idx of [a, b, c, a, c, d]) {
      pos[o++] = v[idx][0];
      pos[o++] = v[idx][1];
      pos[o++] = v[idx][2];
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  return paintGeo(geo, hex);
}

// Watertight 12-triangle swept/tapered wing or stabilizer panel from x0 -> x1.
function wingPanel(x0, x1, y0, y1, zLead0, zTrail0, zLead1, zTrail1, t0, t1, hex) {
  const ht0 = t0 * 0.5, ht1 = t1 * 0.5;
  const flip = x1 < x0;
  const a0 = flip ? x1 : x0, a1 = flip ? x0 : x1;
  const ay0 = flip ? y1 : y0, ay1 = flip ? y0 : y1;
  const zl0 = flip ? zLead1 : zLead0, zt0 = flip ? zTrail1 : zTrail0;
  const zl1 = flip ? zLead0 : zLead1, zt1 = flip ? zTrail0 : zTrail1;
  const at0 = flip ? ht1 : ht0, at1 = flip ? ht0 : ht1;
  // Left x=a0: 0=leadBot, 1=trailBot, 2=trailTop, 3=leadTop
  // Right x=a1: 4=leadBot, 5=trailBot, 6=trailTop, 7=leadTop
  const v = [
    [a0, ay0 - at0, zl0], [a0, ay0 - at0 * 0.5, zt0], [a0, ay0 + at0 * 0.5, zt0], [a0, ay0 + at0, zl0],
    [a1, ay1 - at1, zl1], [a1, ay1 - at1 * 0.5, zt1], [a1, ay1 + at1 * 0.5, zt1], [a1, ay1 + at1, zl1],
  ];
  const quads = [
    [3, 2, 6, 7], // top (+Y)
    [0, 4, 5, 1], // bottom (-Y)
    [0, 3, 7, 4], // leading edge (-Z)
    [1, 5, 6, 2], // trailing edge (+Z)
    [0, 1, 2, 3], // left cap (-X)
    [4, 7, 6, 5], // right cap (+X)
  ];
  const pos = new Float32Array(quads.length * 6 * 3);
  let o = 0;
  for (const [a, b, c, d] of quads) {
    for (const idx of [a, b, c, a, c, d]) {
      pos[o++] = v[idx][0];
      pos[o++] = v[idx][1];
      pos[o++] = v[idx][2];
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  return paintGeo(geo, hex);
}

// Swept vertical stabilizer fin from y0 -> y1.
function verticalFin(y0, y1, zLead0, zTrail0, zLead1, zTrail1, thick0, thick1, hex) {
  const ht0 = thick0 * 0.5, ht1 = thick1 * 0.5;
  const v = [
    [-ht0, y0, zLead0], [ht0, y0, zLead0], [ht0 * 0.5, y0, zTrail0], [-ht0 * 0.5, y0, zTrail0],
    [-ht1, y1, zLead1], [ht1, y1, zLead1], [ht1 * 0.5, y1, zTrail1], [-ht1 * 0.5, y1, zTrail1],
  ];
  const quads = [
    [0, 3, 7, 4], // left (-X)
    [1, 5, 6, 2], // right (+X)
    [0, 4, 5, 1], // leading edge (-Z)
    [2, 6, 7, 3], // trailing edge (+Z)
    [4, 7, 6, 5], // top (+Y)
    [0, 1, 2, 3], // bottom (-Y)
  ];
  const pos = new Float32Array(quads.length * 6 * 3);
  let o = 0;
  for (const [a, b, c, d] of quads) {
    for (const idx of [a, b, c, a, c, d]) {
      pos[o++] = v[idx][0];
      pos[o++] = v[idx][1];
      pos[o++] = v[idx][2];
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  return paintGeo(geo, hex);
}

function strutBetween(ax, ay, az, bx, by, bz, radius, hex) {
  const a = new T.Vector3(ax, ay, az);
  const b = new T.Vector3(bx, by, bz);
  const d = b.clone().sub(a);
  const len = d.length();
  const geo = new T.CylinderGeometry(radius, radius, len, 4, 1, true);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(worldUp, d.normalize()));
  geo.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  return paintGeo(geo, hex);
}

function spinnerAt(x, y, z, radius, len, hex) {
  const geo = new T.ConeGeometry(radius, len, 5, 1, true);
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(x, y, z - len * 0.5);
  return paintGeo(geo, hex);
}

function wheelAssembly(x, y, z, pantHex) {
  const fairing = taperedPrismZ(z - 0.34, z + 0.36, 0.14, 0.24, y, 0.16, 0.22, y, pantHex);
  fairing.translate(x, 0, 0);
  return [fairing];
}

// Crisp flush fuselage cheatline quads (4 tris per side = 8 tris total per plane).
function addLiveryStripes(parts, zStart, zEnd, halfW0, halfW1, y0, y1, stripeHex, trimHex) {
  const band = (halfH0, halfH1, dy0, dy1, hex, off) => {
    const pos = new Float32Array(12 * 3);
    let o = 0;
    for (const s of [-1, 1]) {
      const x0 = s * (halfW0 + off), x1 = s * (halfW1 + off);
      const a = [x0, y0 + dy0 - halfH0, zStart], b = [x0, y0 + dy0 + halfH0, zStart];
      const c = [x1, y1 + dy1 + halfH1, zEnd], d = [x1, y1 + dy1 - halfH1, zEnd];
      const tris = s > 0 ? [a, d, c, a, c, b] : [a, b, c, a, c, d];
      for (const p of tris) { pos[o++] = p[0]; pos[o++] = p[1]; pos[o++] = p[2]; }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    return paintGeo(geo, hex);
  };
  parts.push(band(0.085, 0.048, 0.0, 0.0, stripeHex, 0.018));
  parts.push(band(0.036, 0.022, -0.125, -0.072, trimHex, 0.019));
}

// Type 1: Cessna 172 Skyhawk (iconic high wing + twin diagonal wing struts + stepped windshield)
function buildCessna172(stripeHex, trimHex) {
  const WHITE = '#f5f4ef';
  const GLASS = '#1e2f42';
  const DARK = '#242932';
  const parts = [];

  // Nose cowling + spinner + cabin + tapered tailcone
  parts.push(taperedPrismZ(-3.95, -2.10, 0.56, 0.54, -0.02, 1.12, 0.96, 0.02, WHITE));
  parts.push(spinnerAt(0, 0.0, -3.95, 0.21, 0.40, DARK));
  parts.push(taperedPrismZ(-2.10, 0.45, 1.16, 1.24, 0.14, 1.12, 1.18, 0.12, WHITE));
  parts.push(taperedPrismZ(0.45, 4.15, 1.10, 1.10, 0.08, 0.22, 0.36, 0.22, WHITE));

  // Stepped cockpit windshield + side cabin windows (dark tinted glass)
  parts.push(taperedPrismZ(-2.18, -1.25, 0.96, 0.24, 0.46, 1.06, 0.46, 0.56, GLASS));
  parts.push(taperedPrismZ(-1.25, 0.35, 1.20, 0.42, 0.40, 1.16, 0.36, 0.36, GLASS));

  // Fuselage livery cheatlines
  addLiveryStripes(parts, -3.55, 3.85, 0.52, 0.14, 0.02, 0.20, stripeHex, trimHex);

  // Iconic High Wing (mounted on top of cabin, tapered outer tips, slight dihedral)
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 5.55, 0.68, 0.88, -1.62, -0.08, -1.36, -0.24, 0.20, 0.10, WHITE));
    parts.push(wingPanel(s * 5.55, s * 5.95, 0.88, 0.89, -1.36, -0.24, -1.26, -0.32, 0.10, 0.06, stripeHex));
    // Twin iconic Cessna diagonal wing struts!
    parts.push(strutBetween(s * 0.56, -0.44, -0.92, s * 2.68, 0.76, -0.96, 0.046, WHITE));
  }

  // Swept Vertical Stabilizer + dorsal fillet + tail livery stripe
  parts.push(verticalFin(0.32, 1.98, 2.65, 4.18, 3.35, 4.26, 0.16, 0.09, WHITE));
  parts.push(verticalFin(1.32, 1.82, 3.04, 4.21, 3.28, 4.25, 0.14, 0.11, stripeHex));

  // Horizontal Stabilizer
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 1.78, 0.28, 0.30, 3.24, 4.16, 3.44, 4.14, 0.11, 0.07, WHITE));
  }

  // Fixed Tricycle Landing Gear (dark rubber tires clearly legible against sky from below)
  parts.push(strutBetween(0, -0.46, -2.95, 0, -0.98, -3.12, 0.045, DARK));
  parts.push(...wheelAssembly(0, -1.00, -3.12, DARK));
  for (const s of [-1, 1]) {
    parts.push(strutBetween(s * 0.50, -0.46, -0.68, s * 1.18, -0.98, -0.68, 0.048, WHITE));
    parts.push(...wheelAssembly(s * 1.18, -1.00, -0.68, DARK));
  }

  const merged = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return {
    geo: merged,
    props: [[0, 0.0, -4.08]],
    lights: {
      portNav: [-5.92, 0.89, -0.86],
      stbdNav: [5.92, 0.89, -0.86],
      portStrobe: [-5.96, 0.89, -0.62],
      stbdStrobe: [5.96, 0.89, -0.62],
      beacon: [0, 2.04, 3.86],
      landing: [-1.75, 0.72, -1.62],
    },
  };
}

// Type 2: Purdue Aviation Piper PA-28 Archer (signature low-wing trainer w/ upward dihedral)
function buildPiperArcher(stripeHex, trimHex) {
  const WHITE = '#f6f5f0';
  const GLASS = '#1a2838';
  const DARK = '#20242c';
  const parts = [];

  // Sleek cowling + spinner + rounded cabin + tapered tailcone
  parts.push(taperedPrismZ(-3.82, -1.95, 0.58, 0.54, 0.0, 1.12, 0.94, 0.06, WHITE));
  parts.push(spinnerAt(0, 0.02, -3.82, 0.22, 0.42, DARK));
  parts.push(taperedPrismZ(-1.95, 0.55, 1.14, 1.16, 0.14, 1.08, 1.12, 0.12, WHITE));
  parts.push(taperedPrismZ(0.55, 3.92, 1.06, 1.04, 0.08, 0.22, 0.38, 0.20, WHITE));

  // Wraparound sleek Piper windshield + side cabin glazing
  parts.push(taperedPrismZ(-2.05, -1.05, 0.94, 0.22, 0.44, 1.06, 0.44, 0.54, GLASS));
  parts.push(taperedPrismZ(-1.05, 0.48, 1.18, 0.38, 0.38, 1.10, 0.34, 0.34, GLASS));

  // Purdue Old Gold & Black bold fuselage cheatlines
  addLiveryStripes(parts, -3.45, 3.62, 0.54, 0.15, 0.02, 0.18, stripeHex, trimHex);

  // Iconic Low Wing with crisp 6° upward dihedral + Purdue wingtip stripes
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 5.38, -0.34, 0.14, -1.68, -0.02, -1.36, -0.22, 0.22, 0.11, WHITE));
    parts.push(wingPanel(s * 5.38, s * 5.75, 0.14, 0.18, -1.36, -0.22, -1.26, -0.32, 0.11, 0.07, stripeHex));
  }

  // Classic Piper vertical tail fin + bold Purdue Gold/Black tail stripe
  parts.push(verticalFin(0.28, 1.86, 2.55, 3.94, 3.16, 4.02, 0.16, 0.10, WHITE));
  parts.push(verticalFin(1.18, 1.72, 2.90, 3.97, 3.12, 4.00, 0.15, 0.12, stripeHex));
  parts.push(verticalFin(1.02, 1.20, 2.84, 3.96, 2.94, 3.98, 0.16, 0.14, trimHex));

  // All-moving horizontal stabilator
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 1.72, 0.24, 0.26, 3.10, 3.96, 3.20, 3.94, 0.11, 0.08, WHITE));
  }

  // Fixed Tricycle Gear with streamlined wheel pants
  parts.push(strutBetween(0, -0.44, -2.85, 0, -0.96, -2.96, 0.045, DARK));
  parts.push(...wheelAssembly(0, -0.98, -2.96, WHITE));
  for (const s of [-1, 1]) {
    parts.push(strutBetween(s * 1.52, -0.28, -0.78, s * 1.52, -0.94, -0.78, 0.048, DARK));
    parts.push(...wheelAssembly(s * 1.52, -0.96, -0.78, WHITE));
  }

  const merged = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return {
    geo: merged,
    props: [[0, 0.02, -3.95]],
    lights: {
      portNav: [-5.72, 0.18, -0.82],
      stbdNav: [5.72, 0.18, -0.82],
      portStrobe: [-5.76, 0.18, -0.58],
      stbdStrobe: [5.76, 0.18, -0.58],
      beacon: [0, 1.92, 3.64],
      landing: [0, -0.18, -3.86],
    },
  };
}

// Type 3: Purdue Aviation Piper PA-44 Seminole (twin-engine multi-engine trainer w/ T-tail!)
function buildPiperSeminole(stripeHex, trimHex) {
  const WHITE = '#f6f5f0';
  const GLASS = '#192736';
  const DARK = '#1e222a';
  const parts = [];

  // Longer sleek pointed twin-engine nose + anti-glare top + cabin + tailcone
  parts.push(taperedPrismZ(-4.52, -2.05, 0.36, 0.34, -0.06, 1.14, 0.96, 0.04, WHITE));
  parts.push(taperedPrismZ(-3.95, -2.10, 0.34, 0.06, 0.24, 0.72, 0.06, 0.50, DARK));
  parts.push(taperedPrismZ(-2.05, 0.75, 1.18, 1.18, 0.14, 1.12, 1.12, 0.12, WHITE));
  parts.push(taperedPrismZ(0.75, 4.38, 1.10, 1.06, 0.08, 0.24, 0.42, 0.22, WHITE));

  // Sleek twin-engine wraparound cockpit glazing
  parts.push(taperedPrismZ(-2.15, -1.05, 0.96, 0.22, 0.44, 1.08, 0.44, 0.54, GLASS));
  parts.push(taperedPrismZ(-1.05, 0.65, 1.22, 0.38, 0.38, 1.14, 0.34, 0.34, GLASS));

  // Purdue Old Gold & Black twin-engine livery stripes
  addLiveryStripes(parts, -3.85, 4.05, 0.56, 0.16, 0.02, 0.20, stripeHex, trimHex);

  // Low Wing + Twin Wing-Mounted Engine Nacelles + Twin Spinners!
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 5.88, -0.32, 0.16, -1.62, 0.02, -1.32, -0.22, 0.23, 0.11, WHITE));
    parts.push(wingPanel(s * 5.88, s * 6.25, 0.16, 0.20, -1.32, -0.22, -1.22, -0.32, 0.11, 0.07, stripeHex));

    // Wing-mounted engine nacelle + spinner
    const nx = s * 1.88;
    const nac = taperedPrismZ(-2.55, 0.15, 0.52, 0.46, -0.14, 0.42, 0.30, -0.17, WHITE);
    nac.translate(nx, 0, 0);
    parts.push(nac);
    parts.push(spinnerAt(nx, -0.14, -2.55, 0.20, 0.38, DARK));
  }

  // Iconic Piper Seminole T-Tail!
  parts.push(verticalFin(0.32, 2.08, 2.95, 4.38, 3.65, 4.48, 0.18, 0.12, WHITE));
  parts.push(verticalFin(1.18, 1.72, 3.28, 4.42, 3.50, 4.46, 0.17, 0.14, stripeHex));
  parts.push(verticalFin(1.00, 1.20, 3.22, 4.41, 3.32, 4.43, 0.18, 0.16, trimHex));
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 1.88, 2.06, 2.06, 3.55, 4.46, 3.66, 4.44, 0.11, 0.08, WHITE));
  }

  // Deployed Approach Landing Gear (nose + under-nacelle mains)
  parts.push(strutBetween(0, -0.44, -3.45, 0, -0.96, -3.52, 0.045, DARK));
  parts.push(...wheelAssembly(0, -0.98, -3.52, DARK));
  for (const s of [-1, 1]) {
    parts.push(strutBetween(s * 1.88, -0.36, -0.72, s * 1.88, -0.96, -0.72, 0.048, DARK));
    parts.push(...wheelAssembly(s * 1.88, -0.98, -0.72, DARK));
  }

  const merged = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return {
    geo: merged,
    props: [[-1.88, -0.14, -2.68], [1.88, -0.14, -2.68]],
    lights: {
      portNav: [-6.22, 0.20, -0.82],
      stbdNav: [6.22, 0.20, -0.82],
      portStrobe: [-6.26, 0.20, -0.58],
      stbdStrobe: [6.26, 0.20, -0.58],
      beacon: [0, 2.15, 4.08],
      landing: [0, -0.12, -4.48],
    },
  };
}

function buildPropGeometry() {
  const parts = [];
  // Subtle translucent circular prop-blur disc (8 tris)
  const disc = new T.CircleGeometry(0.92, 8).toNonIndexed();
  if (disc.attributes.uv) disc.deleteAttribute('uv');
  const dCount = disc.attributes.position.count;
  const dCols = new Float32Array(dCount * 3);
  tmpColor.set('#282e36');
  for (let i = 0; i < dCount; i++) tmpColor.toArray(dCols, i * 3);
  disc.setAttribute('color', new T.BufferAttribute(dCols, 3));
  parts.push(disc);

  // Two slender spinning dark blades (2 tris)
  const bladeA = new T.PlaneGeometry(0.14, 1.76).toNonIndexed();
  if (bladeA.attributes.uv) bladeA.deleteAttribute('uv');
  bladeA.translate(0, 0, -0.01);
  const bCols = new Float32Array(bladeA.attributes.position.count * 3);
  tmpColor.set('#14171c');
  for (let i = 0; i < bladeA.attributes.position.count; i++) tmpColor.toArray(bCols, i * 3);
  bladeA.setAttribute('color', new T.BufferAttribute(bCols, 3));
  parts.push(bladeA);

  const merged = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return merged;
}

export function buildAircraft(scene, world) {
  const group = new T.Group();
  group.name = 'klaf-aircraft';

  const planeMats = Array.from({ length: PLANE_COUNT }, () => new T.Matrix4());
  const airframeParts = [];
  const propSpecs = []; // { planeIdx, offset: Vector3, spinOffset }
  const lightSpecs = []; // 6 per plane: { planeIdx, offset: Vector3, kind }

  for (let i = 0; i < PLANE_COUNT; i++) {
    const cfg = FLEET[i];
    const built = cfg.type === 'cessna'
      ? buildCessna172(cfg.stripe, cfg.trim)
      : cfg.type === 'seminole'
        ? buildPiperSeminole(cfg.stripe, cfg.trim)
        : buildPiperArcher(cfg.stripe, cfg.trim);

    const g = built.geo;
    g.scale(cfg.scale, cfg.scale, cfg.scale);
    const vCount = g.attributes.position.count;
    const idxAttr = new Float32Array(vCount);
    idxAttr.fill(i);
    g.setAttribute('aPlaneIdx', new T.BufferAttribute(idxAttr, 1));
    airframeParts.push(g);

    for (let p = 0; p < built.props.length; p++) {
      const [px, py, pz] = built.props[p];
      propSpecs.push({
        planeIdx: i,
        offset: new T.Vector3(px * cfg.scale, py * cfg.scale, pz * cfg.scale),
        spinOffset: i * 1.7 + p * 2.1,
      });
    }

    const L = built.lights;
    const addL = (arr, kind) => lightSpecs.push({
      planeIdx: i,
      offset: new T.Vector3(arr[0] * cfg.scale, arr[1] * cfg.scale, arr[2] * cfg.scale),
      kind,
    });
    addL(L.portNav, 'red');
    addL(L.stbdNav, 'green');
    addL(L.portStrobe, 'strobe');
    addL(L.stbdStrobe, 'strobe');
    addL(L.beacon, 'beacon');
    addL(L.landing, 'landing');
  }

  // Draw Call 1: All 6 distinct general-aviation aircraft in ONE merged mesh via uPlaneMats[6].
  const airframeGeo = mergeGeometries(airframeParts);
  airframeParts.forEach(g => g.dispose());

  const airframeMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.14,
    fog: true,
  });
  airframeMat.onBeforeCompile = shader => {
    shader.uniforms.uPlaneMats = { value: planeMats };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aPlaneIdx;
        uniform mat4 uPlaneMats[${PLANE_COUNT}];`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        mat4 uAirMat = uPlaneMats[int(aPlaneIdx + 0.5)];
        objectNormal = normalize(mat3(uAirMat) * objectNormal + vec3(0.0, 1e-5, 0.0));`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed = (uAirMat * vec4(transformed, 1.0)).xyz;`,
      );
  };
  airframeMat.customProgramCacheKey = () => 'klaf-aircraft-v1';

  const airframeMesh = new T.Mesh(airframeGeo, airframeMat);
  airframeMesh.frustumCulled = false;
  airframeMesh.castShadow = false;
  airframeMesh.receiveShadow = false;
  group.add(airframeMesh);

  // Draw Call 2: All 7 spinning propellers in ONE InstancedMesh.
  const propGeo = buildPropGeometry();
  const propMat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    fog: true,
  });
  const propMesh = new T.InstancedMesh(propGeo, propMat, propSpecs.length);
  propMesh.frustumCulled = false;
  propMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(propMesh);

  // Draw Call 3: All 36 FAA nav/strobe/beacon/landing lights in ONE zero-texture Points shader.
  const lightPositions = new Float32Array(TOTAL_LIGHTS * 3);
  const lightColors = new Float32Array(TOTAL_LIGHTS * 3);
  const lightGlows = new Float32Array(TOTAL_LIGHTS);
  for (let i = 0; i < TOTAL_LIGHTS; i++) {
    const kind = lightSpecs[i].kind;
    if (kind === 'red') tmpColor.set('#ff2418');
    else if (kind === 'green') tmpColor.set('#18ff58');
    else if (kind === 'beacon') tmpColor.set('#ff2c14');
    else if (kind === 'landing') tmpColor.set('#fff2d2');
    else tmpColor.set('#ffffff');
    tmpColor.toArray(lightColors, i * 3);
  }
  const lightGeo = new T.BufferGeometry();
  const lightPosAttr = new T.BufferAttribute(lightPositions, 3);
  lightPosAttr.setUsage(T.DynamicDrawUsage);
  const lightGlowAttr = new T.BufferAttribute(lightGlows, 1);
  lightGlowAttr.setUsage(T.DynamicDrawUsage);
  lightGeo.setAttribute('position', lightPosAttr);
  lightGeo.setAttribute('aColor', new T.BufferAttribute(lightColors, 3));
  lightGeo.setAttribute('aGlow', lightGlowAttr);

  const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) };
  const lightMat = new T.ShaderMaterial({
    uniforms: { uPixelRatio },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aGlow;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float dist = max(-mvPosition.z, 12.0);
        float horizonFade = 1.0 - smoothstep(680.0, 960.0, dist);
        vColor = aColor;
        vAlpha = aGlow * horizonFade;
        gl_PointSize = aGlow > 0.01
          ? clamp((2.6 + aGlow * 5.2) * uPixelRatio * (185.0 / dist), 2.0, 26.0)
          : 0.0;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 c = gl_PointCoord - 0.5;
        float r2 = dot(c, c);
        if (r2 > 0.25) discard;
        float core = exp(-r2 * 42.0);
        float halo = exp(-r2 * 10.5) * 0.42;
        float a = clamp((core + halo) * vAlpha, 0.0, 1.0);
        gl_FragColor = vec4(vColor * (1.0 + core * 0.65), a);
      }
    `,
  });
  const lightPoints = new T.Points(lightGeo, lightMat);
  lightPoints.frustumCulled = false;
  group.add(lightPoints);

  scene.add(group);

  const baseGroundY = world?.ground ? world.ground(0, 0) : 0;
  const activeFlags = new Uint8Array(PLANE_COUNT);
  const planePositions = Array.from({ length: PLANE_COUNT }, () => new T.Vector3());
  const planePhases = Array.from({ length: PLANE_COUNT }, () => 'cruise');

  function applyAircraftTransform(i, x, y, z, bank) {
    // Right-handed aircraft basis: local -Z = forward, +X = starboard (right), +Y = dorsal (up)
    tmpBack.copy(tmpFwd).negate();
    tmpRight.crossVectors(tmpFwd, worldUp).normalize();
    tmpUp.crossVectors(tmpRight, tmpFwd).normalize();

    if (Math.abs(bank) > 0.0005) {
      const cb = Math.cos(bank), sb = Math.sin(bank);
      const rx = tmpRight.x, ry = tmpRight.y, rz = tmpRight.z;
      const ux = tmpUp.x, uy = tmpUp.y, uz = tmpUp.z;
      tmpRight.set(rx * cb - ux * sb, ry * cb - uy * sb, rz * cb - uz * sb);
      tmpUp.set(ux * cb + rx * sb, uy * cb + ry * sb, uz * cb + rz * sb);
    }

    tmpPos.set(x, y, z);
    planePositions[i].copy(tmpPos);
    tmpBasis.makeBasis(tmpRight, tmpUp, tmpBack);
    tmpBasis.setPosition(tmpPos);
    planeMats[i].copy(tmpBasis);
  }

  function evalRunwayPlane(i, cfg, runtime) {
    const rwy = cfg.runway;
    const span = cfg.sEnd - cfg.sStart;
    const cycle = span / cfg.speed;
    const u = ((runtime / cycle + cfg.phase) % 1 + 1) % 1;
    // s = 0 is the runway landing threshold; s < 0 is final approach, s > 0 is along runway & climbout
    const s = cfg.sStart + u * span;

    const sFlareStart = cfg.sFlareStart;
    const sTD = cfg.sTD;
    const flareLen = sTD - sFlareStart;
    const sLiftOff = sTD + cfg.rollLen;
    const climbTrans = cfg.climbTrans;
    const rollY = Math.max(MIN_SAFE_Y, AIRPORT_Y + cfg.wheelHeight * cfg.scale);

    // Smooth C1-continuous glideslope -> flare -> touch-and-go roll -> rotation -> climbout
    let h = 0;
    let pitch = 0;
    if (s < sFlareStart) {
      h = 0.5 * cfg.glideSlope * flareLen + cfg.glideSlope * (sFlareStart - s);
      pitch = -cfg.glideSlope * 0.45; // nose slightly higher than flight path (approach AoA)
      planePhases[i] = 'approach';
    } else if (s < sTD) {
      const t = (sTD - s) / flareLen;
      h = 0.5 * cfg.glideSlope * flareLen * t * t;
      const f = smoothstep(sFlareStart, sTD, s);
      pitch = T.MathUtils.lerp(-cfg.glideSlope * 0.45, 0.075, f); // smooth nose-up landing flare
      planePhases[i] = 'flare';
    } else if (s <= sLiftOff) {
      h = 0;
      const settle = 1 - smoothstep(sTD, sTD + 45, s);
      const rotate = smoothstep(sLiftOff - 55, sLiftOff, s);
      pitch = 0.075 * settle + 0.135 * rotate; // settle nosewheel -> level roll -> rotate
      planePhases[i] = 'roll';
    } else if (s < sLiftOff + climbTrans) {
      const c = (s - sLiftOff) / climbTrans;
      h = 0.5 * cfg.climbSlope * climbTrans * c * c;
      pitch = T.MathUtils.lerp(0.135, cfg.climbSlope + 0.028, smoothstep(0, 1, c));
      planePhases[i] = 'climbout';
    } else {
      h = 0.5 * cfg.climbSlope * climbTrans + cfg.climbSlope * (s - sLiftOff - climbTrans);
      pitch = cfg.climbSlope + 0.028;
      planePhases[i] = 'climbout';
    }

    // Lock strictly to runway centerline (0 m lateral error, wings level) on short final, flare, roll & liftoff.
    const approachAir = 1 - smoothstep(-650, -280, s);
    const dApproachAirDs = -dSmoothstep(-650, -280, s);
    const climbAir = smoothstep(sLiftOff + 260, sLiftOff + 650, s);
    const dClimbAirDs = dSmoothstep(sLiftOff + 260, sLiftOff + 650, s);
    const airMask = approachAir + climbAir;
    const dAirMaskDs = dApproachAirDs + dClimbAirDs;

    const rawSway = Math.sin(s * cfg.swayFreq + cfg.swayPhase) * cfg.swayAmp;
    const dRawSwayDs = Math.cos(s * cfg.swayFreq + cfg.swayPhase) * cfg.swayAmp * cfg.swayFreq;
    const lat = rawSway * airMask;
    const dLatDs = dRawSwayDs * airMask + rawSway * dAirMaskDs;

    const x = rwy.thX + rwy.dirX * s + rwy.rightX * lat;
    const z = rwy.thZ + rwy.dirZ * s + rwy.rightZ * lat;
    const bob = Math.sin(runtime * 0.55 + cfg.swayPhase) * 0.45 * airMask;
    const y = Math.max(MIN_SAFE_Y, rollY + h + bob);

    const hx = rwy.dirX + rwy.rightX * dLatDs;
    const hz = rwy.dirZ + rwy.rightZ * dLatDs;
    const hLen = Math.hypot(hx, hz) || 1;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    tmpFwd.set((hx / hLen) * cp, sp, (hz / hLen) * cp).normalize();

    const turnCurv = -rawSway * cfg.swayFreq * cfg.swayFreq;
    const bank = T.MathUtils.clamp(
      (-turnCurv * 620 + Math.sin(runtime * 0.48 + cfg.swayPhase * 1.7) * 0.04 + cfg.rollBias) * airMask,
      -0.18,
      0.18,
    );

    applyAircraftTransform(i, x, y, z, bank);
  }

  function evalPlane(i, runtime, tier) {
    const cfg = FLEET[i];
    if (tier < cfg.minTier) {
      activeFlags[i] = 0;
      planePhases[i] = 'inactive';
      planeMats[i].copy(hiddenMat);
      planePositions[i].set(0, -900, 0);
      return;
    }
    activeFlags[i] = 1;

    if (cfg.runway) {
      evalRunwayPlane(i, cfg, runtime);
      return;
    }

    planePhases[i] = 'cruise';
    const cycle = cfg.span / cfg.speed;
    const u = ((runtime / cycle + cfg.phase) % 1 + 1) % 1;
    // s runs from -span/2 (NE inbound) through 0 (over campus) to +span/2 (SW toward KLAF)
    const s = (u - 0.5) * cfg.span;

    // Gentle S-curve campus cruise corridor + subtle convergence SW
    const converge = 1 - u * 0.28;
    const latBase = cfg.lat * converge;
    const sway = Math.sin(s * cfg.swayFreq + cfg.swayPhase) * cfg.swayAmp;
    const dSwayDs = Math.cos(s * cfg.swayFreq + cfg.swayPhase) * cfg.swayAmp * cfg.swayFreq;
    const dLatDs = (-cfg.lat * 0.28) / cfg.span + dSwayDs;
    const lat = latBase + sway;

    const x = KLAF_DIR_X * s + KLAF_RIGHT_X * lat;
    const z = KLAF_DIR_Z * s + KLAF_RIGHT_Z * lat;

    // Smooth high cruise over campus with gentle thermal bob (always well clear of campus & airport)
    const bob = Math.sin(runtime * 0.55 + cfg.swayPhase) * 0.55;
    const y = Math.max(MIN_SAFE_Y, baseGroundY + Math.max(72, cfg.altBase - s * cfg.slope) + bob);

    // Exact velocity tangent for nose-first alignment toward SW
    const vx = KLAF_DIR_X + KLAF_RIGHT_X * dLatDs;
    const vz = KLAF_DIR_Z + KLAF_RIGHT_Z * dLatDs;
    const vy = -cfg.slope * 0.75;
    tmpFwd.set(vx, vy, vz).normalize();

    // Realistic gentle banking proportional to lateral curve + subtle air-pocket wing rock
    const turnCurv = -Math.sin(s * cfg.swayFreq + cfg.swayPhase) * cfg.swayAmp * cfg.swayFreq * cfg.swayFreq;
    const bank = T.MathUtils.clamp(
      -turnCurv * 680 + Math.sin(runtime * 0.48 + cfg.swayPhase * 1.7) * 0.045 + cfg.rollBias,
      -0.22,
      0.22,
    );

    applyAircraftTransform(i, x, y, z, bank);
  }

  function update(dt, runtime, cameraPos, evening = 0, weather = null, tier = 1, indoors = false) {
    group.visible = !indoors;
    if (indoors) return;

    uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);

    // 1. Update all 6 aircraft rigid-body transforms
    for (let i = 0; i < PLANE_COUNT; i++) {
      evalPlane(i, runtime, tier);
    }

    // 2. Update all 7 spinning propellers (high-RPM rotation around local Z axis)
    for (let p = 0; p < propSpecs.length; p++) {
      const spec = propSpecs[p];
      if (!activeFlags[spec.planeIdx]) {
        propMesh.setMatrixAt(p, hiddenMat);
        continue;
      }
      const spin = runtime * 58.0 + spec.spinOffset;
      tmpPropLocal.makeRotationZ(spin);
      tmpPropLocal.setPosition(spec.offset);
      tmpPropWorld.multiplyMatrices(planeMats[spec.planeIdx], tmpPropLocal);
      propMesh.setMatrixAt(p, tmpPropWorld);
    }
    propMesh.instanceMatrix.needsUpdate = true;

    // 3. Update all 36 FAA nav/strobe/beacon/landing lights
    const weatherBoost = weather && weather.kind !== 'clear' ? weather.strength * 0.35 : 0;
    const nightBoost = T.MathUtils.clamp(evening * 1.15 + weatherBoost, 0, 1.3);

    for (let l = 0; l < TOTAL_LIGHTS; l++) {
      const spec = lightSpecs[l];
      const pi = spec.planeIdx;
      if (!activeFlags[pi]) {
        lightPositions[l * 3] = 0;
        lightPositions[l * 3 + 1] = -900;
        lightPositions[l * 3 + 2] = 0;
        lightGlows[l] = 0;
        continue;
      }
      tmpLightWorld.copy(spec.offset).applyMatrix4(planeMats[pi]);
      lightPositions[l * 3] = tmpLightWorld.x;
      lightPositions[l * 3 + 1] = tmpLightWorld.y;
      lightPositions[l * 3 + 2] = tmpLightWorld.z;

      const cfg = FLEET[pi];
      let glow = 0;
      if (spec.kind === 'strobe') {
        // Authentic FAA double-flash wingtip xenon strobe (~0.8 Hz)
        const cyc = (runtime * 0.8 + cfg.strobeOffset) % 1;
        const flash = (cyc < 0.055 || (cyc > 0.145 && cyc < 0.20)) ? 1.0 : 0.0;
        glow = flash * (0.72 + nightBoost * 0.55);
      } else if (spec.kind === 'beacon') {
        // Rotating dorsal red anti-collision beacon (~0.85 Hz smooth pulse)
        const b = Math.pow(Math.max(0, Math.sin((runtime * 0.85 + cfg.strobeOffset * 1.3) * Math.PI * 2)), 4);
        glow = b * (0.28 + nightBoost * 0.82);
      } else if (spec.kind === 'landing') {
        // Forward approach landing light (visible in daylight haze, dazzling at dusk/night/rain)
        glow = 0.42 + nightBoost * 0.95;
      } else {
        // Port red / starboard green navigation lights (bright at dusk/night, subtle daytime glint)
        glow = 0.14 + nightBoost * 0.78;
      }
      lightGlows[l] = glow;
    }
    lightPosAttr.needsUpdate = true;
    lightGlowAttr.needsUpdate = true;
  }

  function poses() {
    return FLEET.map((cfg, i) => ({
      type: cfg.type,
      active: !!activeFlags[i],
      x: +planePositions[i].x.toFixed(1),
      y: +planePositions[i].y.toFixed(1),
      z: +planePositions[i].z.toFixed(1),
      heading: cfg.runway ? cfg.runway.heading : 'SW',
      destination: 'KLAF',
      runway: cfg.runway ? cfg.runway.name : null,
      phase: planePhases[i],
    }));
  }

  function dispose() {
    airframeGeo.dispose();
    airframeMat.dispose();
    propGeo.dispose();
    propMat.dispose();
    lightGeo.dispose();
    lightMat.dispose();
    scene.remove(group);
  }

  // Initialize poses immediately for t = 0
  update(0, 0, null, 0, null, 1, false);

  return { update, poses, dispose, count: PLANE_COUNT, klaf: { x: KLAF_X, z: KLAF_Z } };
}
