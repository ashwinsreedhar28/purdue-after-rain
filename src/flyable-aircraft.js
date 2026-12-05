import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Flyable Purdue University Airport (KLAF) General Aviation Fleet
// - 3 distinct flyable Purdue Aviation aircraft parked on the KLAF / Niswonger ramp:
//     1. N280PU — Purdue Aviation Piper PA-28 Archer (Old Gold & Black low-wing trainer)
//     2. N440PU — Purdue Aviation Piper PA-44 Seminole (Twin-engine T-tail trainer)
//     3. N172WL — Cessna 172 Skyhawk (Crimson & Charcoal high-wing classic)
// - Full taxi -> takeoff roll -> rotation -> 6-DOF arcade-realistic campus flight ->
//   cockpit First-Person POV -> smooth runway landing / touch-and-go.
// - Accepts dynamic airportSpec via buildFlyableAircraft(scene, world, { airportSpec })
//   or setAirportSpec(spec) so it aligns seamlessly with Purdue University Airport's
//   runway & ramp coordinates.
// - Pre-baked zero-createOscillator() WebAudio piston-propeller & touchdown SFX.
// - Strictly distance-culled when parked (0 draw calls at campus / 210 W Wood St / PMU).

const KLAF_RWY05_HDG = Math.atan2(0.76105, -0.64869); // NE toward Purdue campus (~049.6° / RWY 05)
const KLAF_RWY10_HDG = Math.atan2(0.98746, 0.15784);  // ESE along main runway (~099.1° / RWY 10)
const DEFAULT_AIRPORT_ELEVATION = -4.00;

// Official OSM KLAF runway & reserved flight-school ramp coordinates matching
// src/landmarks/airport.js (flat airfield elevation -4.00 m, Runway 05/23 & 10/28,
// and 3 reserved ramp tie-down spots clear of static aircraft).
export const DEFAULT_AIRPORT_FLIGHT_SPEC = {
  name: 'Purdue University Airport (KLAF)',
  elevation: DEFAULT_AIRPORT_ELEVATION,
  flightBounds: [-3600, -1400, 1900, 2600],
  runways: [
    {
      name: 'RWY 05 / 23',
      startId: '05',
      endId: '23',
      // Threshold 05 (SW) -> Threshold 23 (NE, aimed straight toward Niswonger & Purdue campus)
      startX: -2129.9,
      startZ: 2250.4,
      endX: -1167.2,
      endZ: 1430.2,
      width: 30.48,
      elevation: DEFAULT_AIRPORT_ELEVATION,
    },
    {
      name: 'RWY 10 / 28',
      startId: '10',
      endId: '28',
      // Threshold 10 (West) -> Threshold 28 (East, 2,090m main runway)
      startX: -3198.3,
      startZ: 1610.8,
      endX: -1134.4,
      endZ: 1940.6,
      width: 45.72,
      elevation: DEFAULT_AIRPORT_ELEVATION,
    },
  ],
  parking: [
    {
      id: 'archer',
      name: 'Piper PA-28 Archer',
      shortName: 'PA-28 Archer',
      tail: 'N280PU',
      spotName: 'Amelia Earhart Terminal Apron',
      type: 'archer',
      stripe: '#cfb991',
      trim: '#1b1d22',
      scale: 1.05,
      x: -1455,
      z: 1425,
      heading: 0.65,
    },
    {
      id: 'seminole',
      name: 'Piper PA-44 Seminole',
      shortName: 'PA-44 Seminole',
      tail: 'N440PU',
      spotName: 'Niswonger Aviation Ramp',
      type: 'seminole',
      stripe: '#cfb991',
      trim: '#1a1c20',
      scale: 1.06,
      x: -1345,
      z: 1420,
      heading: 0.0,
    },
    {
      id: 'cessna',
      name: 'Cessna 172 Skyhawk',
      shortName: 'Cessna 172',
      tail: 'N172WL',
      spotName: 'Purdue Aviation LLC FBO',
      type: 'cessna',
      stripe: '#b8292f',
      trim: '#232830',
      scale: 1.04,
      x: -1810,
      z: 1625,
      heading: 0.65,
    },
  ],
};

// Performance & handling profiles per aircraft type (meters/sec & radians/sec)
const FLIGHT_PERF = {
  archer: {
    vRotate: 24.5,   // ~48 kt liftoff
    vStall: 19.5,    // ~38 kt stall recovery
    vCruise: 54.0,   // ~105 kt cruise
    vMax: 68.0,      // ~132 kt max
    accel: 12.8,     // crisp takeoff acceleration
    rollRate: 1.65,
    maxBank: 0.92,   // ~53° bank
    pitchRate: 1.18,
    maxPitchUp: 0.48,
    maxPitchDown: -0.52,
    turnFactor: 1.12,
    wheelHeight: 1.06,
    cockpitOffset: [0, 0.56, -0.78],
  },
  seminole: {
    vRotate: 27.5,   // ~53 kt twin liftoff
    vStall: 22.0,
    vCruise: 64.0,   // ~124 kt twin cruise
    vMax: 80.0,      // ~155 kt twin max
    accel: 15.6,     // twin-engine punch!
    rollRate: 1.50,
    maxBank: 0.88,
    pitchRate: 1.12,
    maxPitchUp: 0.46,
    maxPitchDown: -0.50,
    turnFactor: 1.04,
    wheelHeight: 1.08,
    cockpitOffset: [0, 0.58, -0.92],
  },
  cessna: {
    vRotate: 22.5,   // ~44 kt gentle liftoff
    vStall: 17.5,
    vCruise: 50.0,   // ~97 kt cruise
    vMax: 62.0,      // ~120 kt max
    accel: 11.8,
    rollRate: 1.75,
    maxBank: 0.95,
    pitchRate: 1.24,
    maxPitchUp: 0.50,
    maxPitchDown: -0.54,
    turnFactor: 1.18,
    wheelHeight: 1.08,
    cockpitOffset: [0, 0.54, -0.72],
  },
};

const LIGHTS_PER_PLANE = 6;
const MPS_TO_KT = 1.94384;
const M_TO_FT = 3.28084;

const worldUp = new T.Vector3(0, 1, 0);
const tmpColor = new T.Color();
const tmpEuler = new T.Euler(0, 0, 0, 'YXZ');
const tmpQuat = new T.Quaternion();
const tmpPos = new T.Vector3();
const tmpScale = new T.Vector3(1, 1, 1);
const tmpFwd = new T.Vector3();
const tmpRight = new T.Vector3();
const tmpUp = new T.Vector3();
const tmpPropLocal = new T.Matrix4();
const tmpPropWorld = new T.Matrix4();
const tmpLightWorld = new T.Vector3();
const hiddenMat = new T.Matrix4().makeTranslation(0, -900, 0).scale(new T.Vector3(0.001, 0.001, 0.001));

// --- Procedural Watertight Aircraft Geometry Helpers ---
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

function taperedPrismZ(z0, z1, w0, h0, y0, w1, h1, y1, hex) {
  const hw0 = w0 * 0.5, hh0 = h0 * 0.5;
  const hw1 = w1 * 0.5, hh1 = h1 * 0.5;
  const v = [
    [-hw0, y0 - hh0, z0], [hw0, y0 - hh0, z0], [hw0, y0 + hh0, z0], [-hw0, y0 + hh0, z0],
    [-hw1, y1 - hh1, z1], [hw1, y1 - hh1, z1], [hw1, y1 + hh1, z1], [-hw1, y1 + hh1, z1],
  ];
  const quads = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [3, 7, 6, 2],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [0, 4, 7, 3],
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

function wingPanel(x0, x1, y0, y1, zLead0, zTrail0, zLead1, zTrail1, t0, t1, hex) {
  const ht0 = t0 * 0.5, ht1 = t1 * 0.5;
  const flip = x1 < x0;
  const a0 = flip ? x1 : x0, a1 = flip ? x0 : x1;
  const ay0 = flip ? y1 : y0, ay1 = flip ? y0 : y1;
  const zl0 = flip ? zLead1 : zLead0, zt0 = flip ? zTrail1 : zTrail0;
  const zl1 = flip ? zLead0 : zLead1, zt1 = flip ? zTrail0 : zTrail1;
  const at0 = flip ? ht1 : ht0, at1 = flip ? ht0 : ht1;
  const v = [
    [a0, ay0 - at0, zl0], [a0, ay0 - at0 * 0.5, zt0], [a0, ay0 + at0 * 0.5, zt0], [a0, ay0 + at0, zl0],
    [a1, ay1 - at1, zl1], [a1, ay1 - at1 * 0.5, zt1], [a1, ay1 + at1 * 0.5, zt1], [a1, ay1 + at1, zl1],
  ];
  const quads = [
    [3, 2, 6, 7],
    [0, 4, 5, 1],
    [0, 3, 7, 4],
    [1, 5, 6, 2],
    [0, 1, 2, 3],
    [4, 7, 6, 5],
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

function verticalFin(y0, y1, zLead0, zTrail0, zLead1, zTrail1, thick0, thick1, hex) {
  const ht0 = thick0 * 0.5, ht1 = thick1 * 0.5;
  const v = [
    [-ht0, y0, zLead0], [ht0, y0, zLead0], [ht0 * 0.5, y0, zTrail0], [-ht0 * 0.5, y0, zTrail0],
    [-ht1, y1, zLead1], [ht1, y1, zLead1], [ht1 * 0.5, y1, zTrail1], [-ht1 * 0.5, y1, zTrail1],
  ];
  const quads = [
    [0, 3, 7, 4],
    [1, 5, 6, 2],
    [0, 4, 5, 1],
    [2, 6, 7, 3],
    [4, 7, 6, 5],
    [0, 1, 2, 3],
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
  const len = Math.max(0.02, d.length());
  const geo = new T.CylinderGeometry(radius, radius, len, 5, 1, true);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(worldUp, d.normalize()));
  geo.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  return paintGeo(geo, hex);
}

function spinnerAt(x, y, z, radius, len, hex) {
  const geo = new T.ConeGeometry(radius, len, 7, 1, true);
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(x, y, z - len * 0.5);
  return paintGeo(geo, hex);
}

function wheelAssembly(x, y, z, pantHex) {
  const fairing = taperedPrismZ(z - 0.36, z + 0.38, 0.16, 0.26, y + 0.04, 0.18, 0.24, y + 0.04, pantHex);
  fairing.translate(x, 0, 0);
  const tire = new T.CylinderGeometry(0.18, 0.18, 0.12, 8);
  tire.rotateZ(Math.PI * 0.5);
  tire.translate(x, y - 0.04, z);
  return [fairing, paintGeo(tire, '#191c22')];
}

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
  parts.push(band(0.09, 0.05, 0.0, 0.0, stripeHex, 0.018));
  parts.push(band(0.038, 0.022, -0.13, -0.074, trimHex, 0.019));
}

// Glare-shield & avionics top ridge visible from First-Person Cockpit POV
function addCockpitDash(parts, zDash, yDash) {
  parts.push(taperedPrismZ(zDash - 0.28, zDash + 0.04, 0.88, 0.12, yDash, 0.94, 0.10, yDash + 0.02, '#1b1f26'));
  // Subtle glowing Garmin G1000 PFD/MFD bezels
  parts.push(taperedPrismZ(zDash - 0.02, zDash + 0.06, 0.72, 0.12, yDash - 0.04, 0.72, 0.12, yDash - 0.04, '#243c52'));
}

function buildFlyableCessna172(stripeHex, trimHex) {
  const WHITE = '#f5f4ef', GLASS = '#1e2f42', DARK = '#242932';
  const parts = [];
  parts.push(taperedPrismZ(-3.95, -2.10, 0.56, 0.54, -0.02, 1.12, 0.96, 0.02, WHITE));
  parts.push(spinnerAt(0, 0.0, -3.95, 0.22, 0.42, DARK));
  parts.push(taperedPrismZ(-2.10, 0.45, 1.16, 1.24, 0.14, 1.12, 1.18, 0.12, WHITE));
  parts.push(taperedPrismZ(0.45, 4.15, 1.10, 1.10, 0.08, 0.22, 0.36, 0.22, WHITE));
  parts.push(taperedPrismZ(-2.18, -1.25, 0.96, 0.24, 0.46, 1.06, 0.46, 0.56, GLASS));
  parts.push(taperedPrismZ(-1.25, 0.35, 1.20, 0.42, 0.40, 1.16, 0.36, 0.36, GLASS));
  addCockpitDash(parts, -1.42, 0.36);
  addLiveryStripes(parts, -3.55, 3.85, 0.52, 0.14, 0.02, 0.20, stripeHex, trimHex);
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 5.55, 0.68, 0.88, -1.62, -0.08, -1.36, -0.24, 0.20, 0.10, WHITE));
    parts.push(wingPanel(s * 5.55, s * 5.95, 0.88, 0.89, -1.36, -0.24, -1.26, -0.32, 0.10, 0.06, stripeHex));
    parts.push(strutBetween(s * 0.56, -0.44, -0.92, s * 2.68, 0.76, -0.96, 0.048, WHITE));
  }
  parts.push(verticalFin(0.32, 1.98, 2.65, 4.18, 3.35, 4.26, 0.16, 0.09, WHITE));
  parts.push(verticalFin(1.32, 1.82, 3.04, 4.21, 3.28, 4.25, 0.14, 0.11, stripeHex));
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 1.78, 0.28, 0.30, 3.24, 4.16, 3.44, 4.14, 0.11, 0.07, WHITE));
  }
  parts.push(strutBetween(0, -0.46, -2.95, 0, -0.98, -3.12, 0.048, DARK));
  parts.push(...wheelAssembly(0, -0.98, -3.12, DARK));
  for (const s of [-1, 1]) {
    parts.push(strutBetween(s * 0.50, -0.46, -0.68, s * 1.18, -0.98, -0.68, 0.050, WHITE));
    parts.push(...wheelAssembly(s * 1.18, -0.98, -0.68, DARK));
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

function buildFlyablePiperArcher(stripeHex, trimHex) {
  const WHITE = '#f6f5f0', GLASS = '#1a2838', DARK = '#20242c';
  const parts = [];
  parts.push(taperedPrismZ(-3.82, -1.95, 0.58, 0.54, 0.0, 1.12, 0.94, 0.06, WHITE));
  parts.push(spinnerAt(0, 0.02, -3.82, 0.22, 0.42, DARK));
  parts.push(taperedPrismZ(-1.95, 0.55, 1.14, 1.16, 0.14, 1.08, 1.12, 0.12, WHITE));
  parts.push(taperedPrismZ(0.55, 3.92, 1.06, 1.04, 0.08, 0.22, 0.38, 0.20, WHITE));
  parts.push(taperedPrismZ(-2.05, -1.05, 0.94, 0.22, 0.44, 1.06, 0.44, 0.54, GLASS));
  parts.push(taperedPrismZ(-1.05, 0.48, 1.18, 0.38, 0.38, 1.10, 0.34, 0.34, GLASS));
  addCockpitDash(parts, -1.34, 0.36);
  addLiveryStripes(parts, -3.45, 3.62, 0.54, 0.15, 0.02, 0.18, stripeHex, trimHex);
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 5.38, -0.34, 0.14, -1.68, -0.02, -1.36, -0.22, 0.22, 0.11, WHITE));
    parts.push(wingPanel(s * 5.38, s * 5.75, 0.14, 0.18, -1.36, -0.22, -1.26, -0.32, 0.11, 0.07, stripeHex));
  }
  parts.push(verticalFin(0.28, 1.86, 2.55, 3.94, 3.16, 4.02, 0.16, 0.10, WHITE));
  parts.push(verticalFin(1.18, 1.72, 2.90, 3.97, 3.12, 4.00, 0.15, 0.12, stripeHex));
  parts.push(verticalFin(1.02, 1.20, 2.84, 3.96, 2.94, 3.98, 0.16, 0.14, trimHex));
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 1.72, 0.24, 0.26, 3.10, 3.96, 3.20, 3.94, 0.11, 0.08, WHITE));
  }
  parts.push(strutBetween(0, -0.44, -2.85, 0, -0.96, -2.96, 0.048, DARK));
  parts.push(...wheelAssembly(0, -0.96, -2.96, WHITE));
  for (const s of [-1, 1]) {
    parts.push(strutBetween(s * 1.52, -0.28, -0.78, s * 1.52, -0.94, -0.78, 0.050, DARK));
    parts.push(...wheelAssembly(s * 1.52, -0.94, -0.78, WHITE));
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

function buildFlyablePiperSeminole(stripeHex, trimHex) {
  const WHITE = '#f6f5f0', GLASS = '#192736', DARK = '#1e222a';
  const parts = [];
  parts.push(taperedPrismZ(-4.52, -2.05, 0.36, 0.34, -0.06, 1.14, 0.96, 0.04, WHITE));
  parts.push(taperedPrismZ(-3.95, -2.10, 0.34, 0.06, 0.24, 0.72, 0.06, 0.50, DARK));
  parts.push(taperedPrismZ(-2.05, 0.75, 1.18, 1.18, 0.14, 1.12, 1.12, 0.12, WHITE));
  parts.push(taperedPrismZ(0.75, 4.38, 1.10, 1.06, 0.08, 0.24, 0.42, 0.22, WHITE));
  parts.push(taperedPrismZ(-2.15, -1.05, 0.96, 0.22, 0.44, 1.08, 0.44, 0.54, GLASS));
  parts.push(taperedPrismZ(-1.05, 0.65, 1.22, 0.38, 0.38, 1.14, 0.34, 0.34, GLASS));
  addCockpitDash(parts, -1.46, 0.36);
  addLiveryStripes(parts, -3.85, 4.05, 0.56, 0.16, 0.02, 0.20, stripeHex, trimHex);
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 5.88, -0.32, 0.16, -1.62, 0.02, -1.32, -0.22, 0.23, 0.11, WHITE));
    parts.push(wingPanel(s * 5.88, s * 6.25, 0.16, 0.20, -1.32, -0.22, -1.22, -0.32, 0.11, 0.07, stripeHex));
    const nx = s * 1.88;
    const nac = taperedPrismZ(-2.55, 0.15, 0.52, 0.46, -0.14, 0.42, 0.30, -0.17, WHITE);
    nac.translate(nx, 0, 0);
    parts.push(nac);
    parts.push(spinnerAt(nx, -0.14, -2.55, 0.20, 0.38, DARK));
  }
  parts.push(verticalFin(0.32, 2.08, 2.95, 4.38, 3.65, 4.48, 0.18, 0.12, WHITE));
  parts.push(verticalFin(1.18, 1.72, 3.28, 4.42, 3.50, 4.46, 0.17, 0.14, stripeHex));
  parts.push(verticalFin(1.00, 1.20, 3.22, 4.41, 3.32, 4.43, 0.18, 0.16, trimHex));
  for (const s of [-1, 1]) {
    parts.push(wingPanel(0, s * 1.88, 2.06, 2.06, 3.55, 4.46, 3.66, 4.44, 0.11, 0.08, WHITE));
  }
  parts.push(strutBetween(0, -0.44, -3.45, 0, -0.96, -3.52, 0.048, DARK));
  parts.push(...wheelAssembly(0, -0.96, -3.52, DARK));
  for (const s of [-1, 1]) {
    parts.push(strutBetween(s * 1.88, -0.36, -0.72, s * 1.88, -0.96, -0.72, 0.050, DARK));
    parts.push(...wheelAssembly(s * 1.88, -0.96, -0.72, DARK));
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
  const disc = new T.CircleGeometry(0.92, 10).toNonIndexed();
  if (disc.attributes.uv) disc.deleteAttribute('uv');
  const dCols = new Float32Array(disc.attributes.position.count * 3);
  tmpColor.set('#2a3038');
  for (let i = 0; i < disc.attributes.position.count; i++) tmpColor.toArray(dCols, i * 3);
  disc.setAttribute('color', new T.BufferAttribute(dCols, 3));
  parts.push(disc);

  const blade = new T.PlaneGeometry(0.15, 1.78).toNonIndexed();
  if (blade.attributes.uv) blade.deleteAttribute('uv');
  blade.translate(0, 0, -0.01);
  const bCols = new Float32Array(blade.attributes.position.count * 3);
  tmpColor.set('#14171c');
  for (let i = 0; i < blade.attributes.position.count; i++) tmpColor.toArray(bCols, i * 3);
  blade.setAttribute('color', new T.BufferAttribute(bCols, 3));
  parts.push(blade);

  const merged = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return merged;
}

// --- ZERO-createOscillator() PRE-BAKED WEBAUDIO PISTON-PROPELLER & TOUCHDOWN SFX ---
// Uses AudioBuffer + AudioBufferSourceNode exclusively so AudioContext.prototype.createOscillator
// (window.chaseTones) stays 100% untouched!
function createPropEngineAudio() {
  let ctx = null;
  let engineBuf = null;
  let chirpBuf = null;
  let engineSrc = null;
  let engineFilter = null;
  let engineGain = null;
  let running = false;

  function bakeEngineLoop(audioCtx) {
    const sr = audioCtx.sampleRate;
    const dur = 1.6; // seamless integer-cycle loop
    const len = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    // Fundamental 75 Hz (~2250 RPM 2-blade prop firing frequency) with exact integer cycles
    const baseHz = Math.round(75 * dur) / dur;
    let noisePrev = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const p1 = Math.sin(2 * Math.PI * baseHz * t);
      const p2 = Math.sin(2 * Math.PI * baseHz * 2 * t + 0.4) * 0.62;
      const p3 = Math.sin(2 * Math.PI * baseHz * 3 * t + 1.1) * 0.34;
      const p4 = Math.sin(2 * Math.PI * baseHz * 4 * t + 0.7) * 0.20;
      const sub = Math.sin(2 * Math.PI * (baseHz * 0.5) * t) * 0.42;
      // Soft filtered airflow / exhaust texture
      const white = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      noisePrev = noisePrev * 0.86 + white * 0.14;
      const s = (p1 * 0.46 + p2 + p3 + p4 + sub) * 0.22 + noisePrev * 0.12;
      ch[i] = Math.tanh(s * 1.25) * 0.55;
    }
    return buf;
  }

  function bakeTireChirp(audioCtx) {
    const sr = audioCtx.sampleRate;
    const dur = 0.26;
    const len = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const t = i / sr;
      const env = Math.sin(Math.PI * Math.min(1, u * 1.15)) * Math.exp(-u * 4.2);
      const squeak = Math.sin(2 * Math.PI * (1420 - u * 460) * t) * 0.45 +
        Math.sin(2 * Math.PI * (2180 - u * 620) * t) * 0.25;
      const thump = Math.sin(2 * Math.PI * (95 - u * 40) * t) * Math.exp(-u * 9.0) * 0.8;
      ch[i] = (squeak * 0.32 + thump * 0.65) * env;
    }
    return buf;
  }

  function unlock() {
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function updateEngine(active, throttle, speedRatio, soundEnabled) {
    if (!active || !soundEnabled) {
      if (engineGain && ctx) {
        engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      }
      if (running && engineGain && engineGain.gain.value < 0.002) {
        stopEngine();
      }
      return;
    }
    unlock();
    if (!ctx || ctx.state !== 'running') return;
    if (!engineBuf) engineBuf = bakeEngineLoop(ctx);
    if (!running) {
      engineSrc = ctx.createBufferSource();
      engineSrc.buffer = engineBuf;
      engineSrc.loop = true;
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 520;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.001;
      engineSrc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
      engineSrc.start();
      running = true;
    }
    const now = ctx.currentTime;
    const rate = 0.68 + throttle * 0.72 + speedRatio * 0.22;
    const cutoff = 380 + throttle * 1450 + speedRatio * 550;
    const vol = 0.06 + throttle * 0.11 + speedRatio * 0.04;
    engineSrc.playbackRate.setTargetAtTime(rate, now, 0.09);
    engineFilter.frequency.setTargetAtTime(cutoff, now, 0.09);
    engineGain.gain.setTargetAtTime(vol, now, 0.08);
  }

  function playTouchdown(soundEnabled) {
    if (!soundEnabled) return;
    unlock();
    if (!ctx || ctx.state !== 'running') return;
    if (!chirpBuf) chirpBuf = bakeTireChirp(ctx);
    const src = ctx.createBufferSource();
    src.buffer = chirpBuf;
    const g = ctx.createGain();
    g.gain.value = 0.28;
    src.connect(g).connect(ctx.destination);
    src.start();
  }

  function stopEngine() {
    if (engineSrc) {
      try { engineSrc.stop(); } catch {}
      try { engineSrc.disconnect(); } catch {}
      engineSrc = null;
    }
    if (engineFilter) { try { engineFilter.disconnect(); } catch {} engineFilter = null; }
    if (engineGain) { try { engineGain.disconnect(); } catch {} engineGain = null; }
    running = false;
  }

  function silence() {
    stopEngine();
  }

  function dispose() {
    stopEngine();
    if (ctx) {
      try { ctx.close(); } catch {}
      ctx = null;
    }
  }

  return { unlock, updateEngine, playTouchdown, silence, dispose };
}

function normalizeRunway(rwy, fallbackElev) {
  const dx = rwy.endX - rwy.startX;
  const dz = rwy.endZ - rwy.startZ;
  const length = Math.max(80, Math.hypot(dx, dz));
  const ux = dx / length;
  const uz = dz / length;
  const heading = Math.atan2(ux, uz);
  const reverseHeading = Math.atan2(-ux, -uz);
  return {
    name: rwy.name || 'RWY 05 / 23',
    startId: String(rwy.startId || '05'),
    endId: String(rwy.endId || '23'),
    startX: rwy.startX,
    startZ: rwy.startZ,
    endX: rwy.endX,
    endZ: rwy.endZ,
    midX: (rwy.startX + rwy.endX) * 0.5,
    midZ: (rwy.startZ + rwy.endZ) * 0.5,
    ux,
    uz,
    length,
    width: rwy.width || 30.48,
    heading,
    reverseHeading,
    elevation: typeof rwy.elevation === 'number' ? rwy.elevation : fallbackElev,
  };
}

function normalizeSpec(rawSpec) {
  const src = rawSpec || DEFAULT_AIRPORT_FLIGHT_SPEC;
  const fallbackElev = typeof src.elevation === 'number' ? src.elevation : DEFAULT_AIRPORT_ELEVATION;
  const rawRunways = (src.runways && src.runways.length)
    ? src.runways
    : (src.runway ? [src.runway] : DEFAULT_AIRPORT_FLIGHT_SPEC.runways);
  const runways = rawRunways.map(r => normalizeRunway(r, fallbackElev));
  const primary = runways[0];
  const parking = (src.parking && src.parking.length ? src.parking : DEFAULT_AIRPORT_FLIGHT_SPEC.parking).map((p, idx) => ({
    id: p.id || `plane-${idx}`,
    name: p.name || (p.type === 'seminole' ? 'Piper PA-44 Seminole' : p.type === 'cessna' ? 'Cessna 172 Skyhawk' : 'Piper PA-28 Archer'),
    shortName: p.shortName || (p.type === 'seminole' ? 'PA-44 Seminole' : p.type === 'cessna' ? 'Cessna 172' : 'PA-28 Archer'),
    tail: p.tail || ['N280PU', 'N440PU', 'N172WL'][idx % 3],
    spotName: p.spotName || DEFAULT_AIRPORT_FLIGHT_SPEC.parking[idx % 3]?.spotName || 'KLAF Ramp',
    type: p.type || ['archer', 'seminole', 'cessna'][idx % 3],
    stripe: p.stripe || (p.type === 'cessna' ? '#b8292f' : '#cfb991'),
    trim: p.trim || '#1b1d22',
    scale: p.scale || 1.05,
    x: p.x,
    z: p.z,
    heading: typeof p.heading === 'number' ? p.heading : primary.heading,
  }));
  return {
    name: src.name || DEFAULT_AIRPORT_FLIGHT_SPEC.name,
    elevation: fallbackElev,
    runway: primary,
    runways,
    parking,
    flightBounds: src.flightBounds || DEFAULT_AIRPORT_FLIGHT_SPEC.flightBounds,
  };
}

export function buildFlyableAircraft(scene, world, opts = {}) {
  let spec = normalizeSpec(opts.airportSpec);
  const planeCount = spec.parking.length;
  const totalLights = planeCount * LIGHTS_PER_PLANE;

  const group = new T.Group();
  group.name = 'klaf-flyable-aircraft';

  // --- Draw Call 1: All flyable aircraft airframes merged with per-plane matrix uniform ---
  const planeMats = Array.from({ length: planeCount }, () => new T.Matrix4());
  const airframeParts = [];
  const propSpecs = [];
  const lightSpecs = [];

  for (let i = 0; i < planeCount; i++) {
    const cfg = spec.parking[i];
    const built = cfg.type === 'cessna'
      ? buildFlyableCessna172(cfg.stripe, cfg.trim)
      : cfg.type === 'seminole'
        ? buildFlyablePiperSeminole(cfg.stripe, cfg.trim)
        : buildFlyablePiperArcher(cfg.stripe, cfg.trim);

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
        spinOffset: i * 1.9 + p * 2.4,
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

  const airframeGeo = mergeGeometries(airframeParts);
  airframeParts.forEach(g => g.dispose());

  const airframeMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.16,
    fog: true,
  });
  airframeMat.onBeforeCompile = shader => {
    shader.uniforms.uFlyMats = { value: planeMats };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aPlaneIdx;
        uniform mat4 uFlyMats[${planeCount}];`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        mat4 uFMat = uFlyMats[int(aPlaneIdx + 0.5)];
        objectNormal = normalize(mat3(uFMat) * objectNormal + vec3(0.0, 1e-5, 0.0));`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed = (uFMat * vec4(transformed, 1.0)).xyz;`,
      );
  };
  airframeMat.customProgramCacheKey = () => `klaf-flyable-v1-${planeCount}`;

  const airframeMesh = new T.Mesh(airframeGeo, airframeMat);
  airframeMesh.frustumCulled = false;
  airframeMesh.castShadow = false;
  airframeMesh.receiveShadow = false;
  airframeMesh.raycast = () => {};
  group.add(airframeMesh);

  // --- Draw Call 2: Spinning propellers in ONE InstancedMesh ---
  const propGeo = buildPropGeometry();
  const propMat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    fog: true,
  });
  const propMesh = new T.InstancedMesh(propGeo, propMat, propSpecs.length);
  propMesh.frustumCulled = false;
  propMesh.raycast = () => {};
  propMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(propMesh);

  // --- Draw Call 3: FAA nav / strobe / beacon / landing lights in ONE zero-texture Points shader ---
  const lightPositions = new Float32Array(totalLights * 3);
  const lightColors = new Float32Array(totalLights * 3);
  const lightGlows = new Float32Array(totalLights);
  for (let i = 0; i < totalLights; i++) {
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

  const uPixelRatio = { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 };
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
        float dist = max(-mvPosition.z, 6.0);
        float horizonFade = 1.0 - smoothstep(750.0, 1100.0, dist);
        vColor = aColor;
        vAlpha = aGlow * horizonFade;
        gl_PointSize = aGlow > 0.01
          ? clamp((2.8 + aGlow * 5.6) * uPixelRatio * (155.0 / dist), 2.0, 28.0)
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
        float core = exp(-r2 * 40.0);
        float halo = exp(-r2 * 10.0) * 0.44;
        float a = clamp((core + halo) * vAlpha, 0.0, 1.0);
        gl_FragColor = vec4(vColor * (1.0 + core * 0.68), a);
      }
    `,
  });
  const lightPoints = new T.Points(lightGeo, lightMat);
  lightPoints.frustumCulled = false;
  lightPoints.raycast = () => {};
  group.add(lightPoints);

  scene.add(group);

  const audio = createPropEngineAudio();

  function surfaceY(x, z) {
    if (world?.ground) {
      const g = world.ground(x, z);
      if (Number.isFinite(g)) return g;
    }
    return isOnRunwayOrApron(x, z) ? spec.elevation : 0;
  }

  function matchRunway(x, z, pad = 10) {
    for (let i = 0; i < spec.runways.length; i++) {
      const r = spec.runways[i];
      const relX = x - r.startX;
      const relZ = z - r.startZ;
      const along = relX * r.ux + relZ * r.uz;
      const cross = -relX * r.uz + relZ * r.ux;
      if (along >= -pad && along <= r.length + pad && Math.abs(cross) <= r.width * 0.5 + pad) {
        return r;
      }
    }
    return null;
  }

  function isOnRunway(x, z, pad = 10) {
    return matchRunway(x, z, pad) !== null;
  }

  function isOnRunwayOrApron(x, z) {
    if (x >= -3320 && x <= -1080 && z >= 1260 && z <= 2360) return true;
    if (matchRunway(x, z, 28)) return true;
    for (let i = 0; i < spec.parking.length; i++) {
      const p = spec.parking[i];
      if (Math.hypot(x - p.x, z - p.z) < 65) return true;
    }
    return false;
  }

  // Per-aircraft rigid-body state
  const planes = spec.parking.map((cfg) => {
    const perf = FLIGHT_PERF[cfg.type] || FLIGHT_PERF.archer;
    const gy = surfaceY(cfg.x, cfg.z);
    return {
      cfg,
      perf,
      x: cfg.x,
      y: gy + perf.wheelHeight * cfg.scale,
      z: cfg.z,
      heading: cfg.heading, // radians: sin(h)=+X, cos(h)=+Z (matches Boilermaker Special)
      pitch: 0,             // radians: +pitch = nose UP
      bank: 0,              // radians: +bank = right wing down (banking right)
      speed: 0,             // forward airspeed/groundspeed m/s
      throttle: 0,          // 0..1
      vy: 0,                // vertical speed m/s
      airborne: false,
      propAngle: Math.random() * Math.PI * 2,
      landingLightOn: true,
      touchdownTimer: 0,
      phase: 'PARKED',
      boundaryWarnUntil: 0,
      runawayTimer: 0,
      runawayScale: 1,
    };
  });

  let activeIdx = -1; // -1 = on foot; 0..planeCount-1 = flying that plane
  let lastRuntime = 0;
  let runwayCycleIdx = -1;
  const tmpPlaneScale = new T.Vector3(1, 1, 1);

  function runwayThresholds() {
    const list = [];
    for (let i = 0; i < spec.runways.length; i++) {
      const r = spec.runways[i];
      list.push({ id: r.startId, runway: r, reverse: false });
    }
    for (let i = 0; i < spec.runways.length; i++) {
      const r = spec.runways[i];
      list.push({ id: r.endId, runway: r, reverse: true });
    }
    return list;
  }

  function syncPlaneMatrix(i) {
    const p = planes[i];
    // Aircraft geometry faces local -Z; heading h means forward is (sin h, cos h),
    // so rotation around Y is (h + PI) so local -Z points along (+sin h, +cos h).
    // In YXZ Euler: ry = heading + PI, rx = pitch (+nose up), rz = -bank (+right wing down).
    tmpEuler.set(p.pitch, p.heading + Math.PI, -p.bank, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpPos.set(p.x, p.y, p.z);
    tmpPlaneScale.setScalar(p.runawayScale ?? 1);
    planeMats[i].compose(tmpPos, tmpQuat, tmpPlaneScale);
  }

  function resetPlaneToParking(i) {
    const p = planes[i];
    p.x = p.cfg.x;
    p.z = p.cfg.z;
    p.y = surfaceY(p.x, p.z) + p.perf.wheelHeight * p.cfg.scale;
    p.heading = p.cfg.heading;
    p.pitch = 0;
    p.bank = 0;
    p.speed = 0;
    p.throttle = 0;
    p.vy = 0;
    p.airborne = false;
    p.touchdownTimer = 0;
    p.runawayTimer = 0;
    p.runawayScale = 1;
    p.phase = 'PARKED';
    syncPlaneMatrix(i);
  }

  // Places the active plane lined up on a KLAF runway threshold.
  // runwayKey: '05' (default, facing NE straight toward campus), '10' (main 2,090m runway),
  // '23', '28', or 'next' to cycle through thresholds on repeated R presses.
  function alignOnRunway(idx = activeIdx >= 0 ? activeIdx : 0, runwayKey = '05') {
    const i = T.MathUtils.clamp(idx, 0, planeCount - 1);
    const p = planes[i];
    const thresholds = runwayThresholds();
    let pick = thresholds[0];
    if (runwayKey === 'next') {
      runwayCycleIdx = (runwayCycleIdx + 1) % thresholds.length;
      pick = thresholds[runwayCycleIdx];
    } else if (runwayKey) {
      const foundIdx = thresholds.findIndex(t => t.id === String(runwayKey));
      if (foundIdx >= 0) {
        runwayCycleIdx = foundIdx;
        pick = thresholds[foundIdx];
      }
    }
    const r = pick.runway;
    const inset = Math.min(36, r.length * 0.08);
    if (!pick.reverse) {
      p.x = r.startX + r.ux * inset;
      p.z = r.startZ + r.uz * inset;
      p.heading = r.heading;
    } else {
      p.x = r.endX - r.ux * inset;
      p.z = r.endZ - r.uz * inset;
      p.heading = r.reverseHeading;
    }
    p.y = surfaceY(p.x, p.z) + p.perf.wheelHeight * p.cfg.scale;
    p.pitch = 0;
    p.bank = 0;
    p.speed = 0;
    p.throttle = 0.25;
    p.vy = 0;
    p.airborne = false;
    p.touchdownTimer = 0;
    p.phase = 'TAXI';
    syncPlaneMatrix(i);
    return {
      plane: p,
      runwayId: pick.id,
      runwayName: `RWY ${pick.id}`,
      x: p.x,
      y: p.y,
      z: p.z,
      heading: p.heading,
    };
  }

  function setAirportSpec(newSpec) {
    const next = normalizeSpec(newSpec);
    spec = next;
    for (let i = 0; i < planes.length; i++) {
      const cfg = spec.parking[i] || spec.parking[spec.parking.length - 1];
      planes[i].cfg = { ...planes[i].cfg, x: cfg.x, z: cfg.z, heading: cfg.heading };
      if (activeIdx !== i) resetPlaneToParking(i);
    }
  }

  function nearestParked(pos, maxDist = 14) {
    if (!pos) return null;
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      if (p.runawayTimer > 0) continue;
      const d = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (d < bestD) {
        bestD = d;
        best = { index: i, distance: d, plane: p.cfg, x: p.x, y: p.y, z: p.z };
      }
    }
    return best;
  }

  function enterFlight(index = 0, { onRunway = false, runway = '05' } = {}) {
    const i = T.MathUtils.clamp(index, 0, planeCount - 1);
    activeIdx = i;
    const p = planes[i];
    p.runawayTimer = 0;
    p.runawayScale = 1;
    if (onRunway) {
      alignOnRunway(i, runway);
    } else {
      p.throttle = 0.18;
      p.phase = p.airborne ? 'AIRBORNE' : 'TAXI';
      syncPlaneMatrix(i);
    }
    audio.unlock();
    return cockpitPose();
  }

  function enterNearest(pos, maxDist = 14) {
    const near = nearestParked(pos, maxDist);
    if (!near) return null;
    return enterFlight(near.index, { onRunway: false });
  }

  function exitFlight() {
    if (activeIdx < 0) return null;
    const i = activeIdx;
    const p = planes[i];
    const wasAirborne = p.airborne || p.speed > 10;
    activeIdx = -1;
    audio.silence();
    if (wasAirborne) {
      // Mid-air exit returns plane cleanly to parking & drops player right beside it on the KLAF apron
      resetPlaneToParking(i);
    } else {
      p.throttle = 0;
      p.speed = 0;
      p.vy = 0;
      p.pitch = 0;
      p.bank = 0;
      p.phase = 'PARKED';
      p.y = surfaceY(p.x, p.z) + p.perf.wheelHeight * p.cfg.scale;
      syncPlaneMatrix(i);
    }
    const sideX = Math.cos(p.heading) * 4.8;
    const sideZ = -Math.sin(p.heading) * 4.8;
    const ex = p.x + sideX;
    const ez = p.z + sideZ;
    return {
      x: ex,
      y: surfaceY(ex, ez) + 0.3,
      z: ez,
      heading: p.heading,
      returnedToApron: wasAirborne,
      planeName: p.cfg.name,
      tail: p.cfg.tail,
    };
  }

  function bailOut() {
    if (activeIdx < 0) return null;
    const i = activeIdx;
    const p = planes[i];
    const agl = p.y - surfaceY(p.x, p.z);
    if (!p.airborne || agl < 4.5) {
      const groundExit = exitFlight();
      return groundExit ? { ...groundExit, bailed: false } : null;
    }
    const horizSpeed = Math.max(p.speed, p.perf.vCruise * 0.88) * Math.cos(p.pitch);
    const jump = {
      bailed: true,
      x: p.x,
      y: p.y - 1.35,
      z: p.z,
      heading: p.heading,
      speed: p.speed,
      vx: Math.sin(p.heading) * horizSpeed,
      vy: p.vy,
      vz: Math.cos(p.heading) * horizSpeed,
      agl,
      tail: p.cfg.tail,
      shortName: p.cfg.shortName,
    };
    activeIdx = -1;
    audio.silence();
    // Empty plane continues flying straight in the same direction for ~5.8s before smoothly shrinking/vanishing into the sky
    p.runawayTimer = 5.8;
    p.runawayScale = 1.0;
    p.pitch = T.MathUtils.clamp(p.pitch, -0.02, 0.12);
    p.speed = Math.max(p.speed, p.perf.vCruise * 0.88);
    p.phase = 'RUNAWAY';
    return jump;
  }

  function toggleLandingLight() {
    if (activeIdx < 0) return false;
    planes[activeIdx].landingLightOn = !planes[activeIdx].landingLightOn;
    return planes[activeIdx].landingLightOn;
  }

  // Step flight physics for the active player aircraft.
  // inputs:
  //   throttleUp (0..1): W / Shift
  //   throttleDown (0..1): S
  //   turn (-1..1): D - A (+right, -left)
  //   pitchUp (0..1): Space / ArrowDown (pull stick back -> climb / rotate!)
  //   pitchDown (0..1): ArrowUp / Z (push stick forward -> descend!)
  //   brake (bool): Space on ground below V_rot OR explicit brake
  //   soundEnabled (bool)
  //   worldNotice (fn)
  function step(dt, inputs = {}, worldBounds = null, blockedFn = null, worldNotice = null) {
    if (activeIdx < 0) return null;
    const p = planes[activeIdx];
    const perf = p.perf;
    const cdt = Math.min(0.05, Math.max(0.001, dt));

    const throttleUp = T.MathUtils.clamp(inputs.throttleUp || 0, 0, 1);
    const throttleDown = T.MathUtils.clamp(inputs.throttleDown || 0, 0, 1);
    const turn = T.MathUtils.clamp(inputs.turn || 0, -1, 1);
    const pitchUp = T.MathUtils.clamp(inputs.pitchUp || 0, 0, 1);
    const pitchDown = T.MathUtils.clamp(inputs.pitchDown || 0, 0, 1);
    const brake = Boolean(inputs.brake);

    if (p.touchdownTimer > 0) p.touchdownTimer = Math.max(0, p.touchdownTimer - cdt);

    // 1. Throttle control (smooth lever response)
    if (throttleUp > 0.01) {
      p.throttle = Math.min(1, p.throttle + cdt * 0.72 * throttleUp);
    } else if (throttleDown > 0.01) {
      p.throttle = Math.max(0, p.throttle - cdt * 0.85 * throttleDown);
    } else if (!p.airborne && brake) {
      p.throttle = Math.max(0, p.throttle - cdt * 1.4);
    }

    const groundBaseY = surfaceY(p.x, p.z);
    const gearY = groundBaseY + perf.wheelHeight * p.cfg.scale;
    const agl = Math.max(0, p.y - gearY);

    if (!p.airborne) {
      // --- GROUND TAXI & TAKEOFF ROLL ---
      const targetGroundSpeed = p.throttle * (perf.vRotate * 1.38);
      const drag = 0.22;
      const brakeDecel = (brake || (throttleDown > 0.2 && p.throttle < 0.08)) ? 14.5 : 0;
      if (p.throttle > 0.04) {
        const thrust = p.throttle * perf.accel * (1 - 0.35 * (p.speed / perf.vMax));
        p.speed = Math.min(perf.vRotate * 1.35, p.speed + (thrust - p.speed * drag * 0.25 - brakeDecel) * cdt);
      } else {
        p.speed = Math.max(0, p.speed - (2.4 + brakeDecel) * cdt);
      }
      if (p.speed < 0) p.speed = 0;

      // Ground nosewheel steering (crisp at taxi speed, gentle at takeoff speed)
      const steerAuth = p.speed > 0.4 ? T.MathUtils.clamp(1.35 - p.speed / (perf.vRotate * 1.45), 0.32, 1.25) : 0;
      p.heading -= turn * steerAuth * cdt;

      // Smooth leveling on wheels
      p.bank += (0 - p.bank) * Math.min(1, cdt * 9);

      // Rotation & liftoff!
      const canRotate = p.speed >= perf.vRotate * 0.92;
      const autoLift = p.speed >= perf.vRotate * 1.14 && p.throttle >= 0.85;
      if (canRotate && (pitchUp > 0.1 || autoLift)) {
        const rotRate = pitchUp > 0.1 ? 0.62 * pitchUp : 0.34;
        p.pitch = Math.min(0.24, p.pitch + rotRate * cdt);
        if (p.speed >= perf.vRotate && p.pitch >= 0.09) {
          p.airborne = true;
          p.vy = Math.max(4.5, p.speed * Math.sin(p.pitch) + 2.2);
          p.phase = 'TAKEOFF';
          worldNotice?.(`${p.cfg.tail} airborne! Climbing out of KLAF.`);
        }
      } else {
        p.pitch += (0 - p.pitch) * Math.min(1, cdt * 7);
      }

      // Advance ground position (with building collision check while taxiing)
      const nx = p.x + Math.sin(p.heading) * p.speed * cdt;
      const nz = p.z + Math.cos(p.heading) * p.speed * cdt;
      const hitBuilding = blockedFn && blockedFn(nx, nz, surfaceY(nx, nz) + 1.4);
      if (hitBuilding) {
        p.speed *= 0.25;
      } else {
        p.x = nx;
        p.z = nz;
      }
      p.y = surfaceY(p.x, p.z) + perf.wheelHeight * p.cfg.scale;
      p.vy = 0;
      p.phase = p.speed > perf.vRotate * 0.55 ? 'TAKEOFF' : p.speed > 0.8 ? 'TAXI' : 'PARKED';
    } else {
      // --- 6-DOF ARCADE-REALISTIC FLIGHT ---
      // Bank & coordinated turn
      if (Math.abs(turn) > 0.02) {
        p.bank = T.MathUtils.clamp(p.bank + turn * perf.rollRate * cdt, -perf.maxBank, perf.maxBank);
      } else {
        // Gentle wing-leveler stability spring
        p.bank *= Math.exp(-cdt * 2.4);
      }
      // Coordinated yaw from bank angle (right bank turns heading clockwise -> decreases heading in sin/cos coords)
      const speedTurnScale = T.MathUtils.clamp(p.speed / perf.vCruise, 0.45, 1.35);
      p.heading -= Math.sin(p.bank) * perf.turnFactor * speedTurnScale * cdt;

      // Pitch control (climb / descend; responsive nose-down and natural descent when throttle is cut)
      const pitchInput = pitchUp - pitchDown;
      if (Math.abs(pitchInput) > 0.02) {
        const rate = pitchInput < 0 ? perf.pitchRate * 1.28 : perf.pitchRate;
        p.pitch = T.MathUtils.clamp(p.pitch + pitchInput * rate * cdt, perf.maxPitchDown, perf.maxPitchUp);
      } else if (throttleDown > 0.05 && p.throttle <= 0.25) {
        // Holding S at low/idle throttle smoothly lowers the nose into a controlled descent
        const descentTarget = -0.24;
        p.pitch += (descentTarget - p.pitch) * Math.min(1, cdt * 2.2);
      } else {
        // Level cruise at high power (no runaway auto-climb) and gentle glideslope when power is pulled back
        const trimPitch = p.throttle >= 0.65
          ? (p.throttle - 0.85) * 0.04 - Math.abs(Math.sin(p.bank)) * 0.03
          : (p.throttle - 0.65) * 0.22 - Math.abs(Math.sin(p.bank)) * 0.04;
        p.pitch += (trimPitch - p.pitch) * Math.min(1, cdt * 1.6);
      }

      // Airspeed energy balance (thrust vs drag vs climb/dive gravity exchange)
      const targetAir = perf.vStall * 0.92 + p.throttle * (perf.vMax - perf.vStall * 0.92);
      const gravityEnergy = -Math.sin(p.pitch) * 14.5;
      const brakeDrag = brake ? 9.0 : 0;
      p.speed += ((targetAir - p.speed) * 0.62 + gravityEnergy - brakeDrag) * cdt;
      p.speed = T.MathUtils.clamp(p.speed, perf.vStall * 0.78, perf.vMax * 1.08);

      // Gentle stall recovery nose-drop protection (keeps flying fun & never locks up)
      if (p.speed < perf.vStall && p.pitch > 0.04) {
        p.pitch = Math.max(-0.14, p.pitch - cdt * 0.75);
      }

      // 3D velocity integration
      const horizSpeed = p.speed * Math.cos(p.pitch);
      const vx = Math.sin(p.heading) * horizSpeed;
      const vz = Math.cos(p.heading) * horizSpeed;
      p.vy = p.speed * Math.sin(p.pitch);

      p.x += vx * cdt;
      p.z += vz * cdt;
      p.y += p.vy * cdt;

      // Ceiling clamp (~420m AGL = ~1380 ft pattern altitude over West Lafayette)
      const maxAltY = groundBaseY + 420;
      if (p.y > maxAltY) {
        p.y = maxAltY;
        if (p.pitch > 0) p.pitch *= 0.85;
      }

      // Soft airspace perimeter turn-back (allows generous overflight across airport + all of campus)
      const b = spec.flightBounds || (worldBounds
        ? [Math.min(worldBounds[0] - 420, spec.runway.startX - 420), worldBounds[1] - 380, worldBounds[2] + 320, Math.max(worldBounds[3] + 420, spec.runway.startZ + 420)]
        : [-2200, -1400, 1900, 2100]);
      const margin = 120;
      const outX = p.x < b[0] + margin || p.x > b[2] - margin;
      const outZ = p.z < b[1] + margin || p.z > b[3] - margin;
      if (outX || outZ) {
        const cx = (b[0] + b[2]) * 0.5;
        const cz = (b[1] + b[3]) * 0.5;
        const desiredH = Math.atan2(cx - p.x, cz - p.z);
        let diff = desiredH - p.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.heading += T.MathUtils.clamp(diff, -1.6 * cdt, 1.6 * cdt);
        p.bank = T.MathUtils.clamp(-diff * 0.65, -0.58, 0.58);
        p.x = T.MathUtils.clamp(p.x, b[0], b[2]);
        p.z = T.MathUtils.clamp(p.z, b[1], b[3]);
        if (lastRuntime > p.boundaryWarnUntil) {
          p.boundaryWarnUntil = lastRuntime + 4.5;
          worldNotice?.('KLAF Tower: Turning back into West Lafayette airspace.');
        }
      }

      // Building obstacle go-around protection at low altitude
      if (blockedFn && agl < 42 && blockedFn(p.x, p.z, p.y - 0.6)) {
        p.y += Math.max(8, 18 * cdt);
        p.pitch = Math.max(p.pitch, 0.22);
        p.throttle = Math.max(p.throttle, 0.85);
        p.speed = Math.max(p.speed, perf.vRotate * 1.15);
        worldNotice?.('Go-around! Pulling up clear of campus buildings.');
      }

      // Ground / Runway touchdown detection
      const newGearY = surfaceY(p.x, p.z) + perf.wheelHeight * p.cfg.scale;
      if (p.y <= newGearY) {
        const sinkRate = -p.vy;
        const levelEnough = Math.abs(p.bank) < 0.58 && p.pitch > -0.46;
        const onFlat = isOnRunwayOrApron(p.x, p.z) || !blockedFn?.(p.x, p.z, newGearY + 0.5);
        if (sinkRate < 16.5 && levelEnough && onFlat) {
          // Smooth touchdown!
          p.y = newGearY;
          p.vy = 0;
          p.airborne = false;
          p.pitch = 0;
          p.bank = 0;
          p.touchdownTimer = 3.2;
          p.phase = 'TOUCHDOWN';
          audio.playTouchdown(inputs.soundEnabled !== false);
          const landedRwy = matchRunway(p.x, p.z, 18);
          if (landedRwy) {
            worldNotice?.(`Touchdown on ${landedRwy.name}! Brake [S/Space] or push throttle for touch-and-go.`);
          } else {
            worldNotice?.('Touchdown! Press R to line up on KLAF runways, or E to exit.');
          }
        } else {
          // Hard impact -> forgiving automatic go-around bounce
          p.y = newGearY + 3.5;
          p.pitch = 0.20;
          p.bank *= 0.3;
          p.throttle = Math.max(p.throttle, 0.85);
          p.speed = Math.max(p.speed, perf.vRotate * 1.15);
          worldNotice?.('Hard approach — executing go-around! Slow down [S] & level wings to land.');
        }
      } else {
        p.phase = (agl < 42 && p.vy < -1.2) ? 'APPROACH' : agl < 22 ? 'TAKEOFF' : 'AIRBORNE';
      }
    }

    syncPlaneMatrix(activeIdx);
    audio.updateEngine(true, p.throttle, T.MathUtils.clamp(p.speed / perf.vMax, 0, 1), inputs.soundEnabled !== false);
    return cockpitPose();
  }

  function cockpitPose() {
    if (activeIdx < 0) return null;
    const p = planes[activeIdx];
    const gearY = surfaceY(p.x, p.z) + p.perf.wheelHeight * p.cfg.scale;
    const aglM = Math.max(0, p.y - gearY);
    const [cx, cy, cz] = p.perf.cockpitOffset;

    tmpEuler.set(p.pitch, p.heading + Math.PI, -p.bank, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpFwd.set(0, 0, -1).applyQuaternion(tmpQuat).normalize();
    tmpRight.set(1, 0, 0).applyQuaternion(tmpQuat).normalize();
    tmpUp.set(0, 1, 0).applyQuaternion(tmpQuat).normalize();

    const eyeX = p.x + tmpRight.x * cx * p.cfg.scale + tmpUp.x * cy * p.cfg.scale - tmpFwd.x * cz * p.cfg.scale;
    const eyeY = p.y + tmpRight.y * cx * p.cfg.scale + tmpUp.y * cy * p.cfg.scale - tmpFwd.y * cz * p.cfg.scale;
    const eyeZ = p.z + tmpRight.z * cx * p.cfg.scale + tmpUp.z * cy * p.cfg.scale - tmpFwd.z * cz * p.cfg.scale;

    // 3rd-person chase camera anchor (16m behind, 4.8m above, looking ahead of the nose)
    const chaseDist = p.airborne ? 16.5 : 13.5;
    const chaseHeight = p.airborne ? 4.8 : 4.0;
    const chaseX = p.x - Math.sin(p.heading) * chaseDist;
    const chaseZ = p.z - Math.cos(p.heading) * chaseDist;
    const chaseY = Math.max(surfaceY(chaseX, chaseZ) + 1.8, p.y + chaseHeight - p.pitch * 4.0);
    const lookX = p.x + tmpFwd.x * 18;
    const lookY = p.y + 0.9 + tmpFwd.y * 12;
    const lookZ = p.z + tmpFwd.z * 18;

    // Compass heading in degrees (0°=N [-Z], 90°=E [+X], 180°=S [+Z], 270°=W [-X])
    const hdgDeg = ((Math.round((Math.atan2(Math.sin(p.heading), -Math.cos(p.heading)) * 180) / Math.PI) % 360) + 360) % 360;

    return {
      index: activeIdx,
      id: p.cfg.id,
      name: p.cfg.name,
      shortName: p.cfg.shortName,
      tail: p.cfg.tail,
      type: p.cfg.type,
      x: p.x,
      y: p.y,
      z: p.z,
      eyeX,
      eyeY,
      eyeZ,
      chaseX,
      chaseY,
      chaseZ,
      lookX,
      lookY,
      lookZ,
      fwdX: tmpFwd.x,
      fwdY: tmpFwd.y,
      fwdZ: tmpFwd.z,
      rightX: tmpRight.x,
      rightY: tmpRight.y,
      rightZ: tmpRight.z,
      upX: tmpUp.x,
      upY: tmpUp.y,
      upZ: tmpUp.z,
      heading: p.heading,
      headingDeg: hdgDeg,
      pitch: p.pitch,
      bank: p.bank,
      speed: p.speed,
      airspeedKt: Math.round(p.speed * MPS_TO_KT),
      altitudeFt: Math.round(aglM * M_TO_FT),
      verticalFpm: Math.round(p.vy * M_TO_FT * 60),
      throttlePct: Math.round(p.throttle * 100),
      airborne: p.airborne,
      phase: p.phase,
    };
  }

  function hudText(isTouch = false) {
    const c = cockpitPose();
    if (!c) return '';
    const hdg = String(c.headingDeg).padStart(3, '0');
    const hint = isTouch
      ? (!c.airborne
        ? (c.airspeedKt >= 42 ? 'Stick Up to Takeoff!' : 'Hold Thr+ · Stick Steer · Rwy')
        : 'Stick Bank/Pitch · Thr+/− · POV · Jump')
      : (!c.airborne
        ? (c.airspeedKt >= 42 ? 'Pull Up [Space/↑] to Takeoff!' : 'Throttle [W/Shift] · Steer [A/D] · Rwy [R]')
        : 'Up [Space/↑] · Down [↓/Q/Ctrl] · Power [W/S] · Bank [A/D] · POV [F] · Jump [E]');
    return `${c.tail} ${c.shortName} · ${c.airspeedKt} kt · ${c.altitudeFt} ft · HDG ${hdg}° · THR ${c.throttlePct}% · ${hint}`;
  }

  function update(dt, runtime, cameraPos, evening = 0, weather = null, tier = 1, indoors = false, soundEnabled = true) {
    lastRuntime = runtime;
    if (indoors) {
      group.visible = false;
      audio.updateEngine(false, 0, 0, false);
      return;
    }

    // Distance-cull entire fleet when player is NOT flying and camera is far from airport
    // (guarantees 0 draw calls at 210 W Wood Street, PMU, and Engineering Fountain!)
    let hasRunaway = false;
    for (let i = 0; i < planes.length; i++) if (planes[i].runawayTimer > 0) { hasRunaway = true; break; }
    const cullDist = tier === 0 ? 240 : tier === 1 ? 340 : 480;
    let visible = activeIdx >= 0 || hasRunaway;
    if (!visible && cameraPos) {
      const lim2 = cullDist * cullDist;
      for (let i = 0; i < planes.length; i++) {
        const dx = cameraPos.x - planes[i].x;
        const dz = cameraPos.z - planes[i].z;
        if (dx * dx + dz * dz <= lim2) { visible = true; break; }
      }
    }
    group.visible = visible;
    if (!visible) {
      audio.updateEngine(false, 0, 0, false);
      return;
    }

    if (activeIdx < 0) audio.updateEngine(false, 0, 0, false);
    if (typeof window !== 'undefined') uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);

    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      if (i === activeIdx) {
        const rpm = 14 + p.throttle * 52 + (p.speed / p.perf.vMax) * 18;
        p.propAngle += dt * rpm;
      } else if (p.runawayTimer > 0) {
        const cdt = Math.min(Math.max(dt, 0), 0.05);
        p.runawayTimer -= cdt;
        const hs = p.speed * Math.cos(p.pitch);
        p.x += Math.sin(p.heading) * hs * cdt;
        p.z += Math.cos(p.heading) * hs * cdt;
        p.y += p.speed * Math.sin(p.pitch) * cdt;
        p.bank *= Math.exp(-cdt * 2.5);
        p.propAngle += cdt * 46;
        p.runawayScale = p.runawayTimer < 1.6 ? Math.max(0.001, Math.pow(Math.max(0, p.runawayTimer) / 1.6, 1.6)) : 1.0;
        if (p.runawayTimer <= 0) resetPlaneToParking(i);
      }
      syncPlaneMatrix(i);
    }

    // Update propellers
    for (let s = 0; s < propSpecs.length; s++) {
      const ps = propSpecs[s];
      const p = planes[ps.planeIdx];
      tmpPropLocal.makeRotationZ(p.propAngle + ps.spinOffset);
      tmpPropLocal.setPosition(ps.offset);
      tmpPropWorld.multiplyMatrices(planeMats[ps.planeIdx], tmpPropLocal);
      propMesh.setMatrixAt(s, tmpPropWorld);
    }
    propMesh.instanceMatrix.needsUpdate = true;
    propMat.opacity = (activeIdx >= 0 || hasRunaway) ? 0.44 : 0.72;

    // Update FAA navigation / strobe / beacon / landing lights
    const weatherBoost = weather && weather.kind !== 'clear' ? weather.strength * 0.35 : 0;
    const nightBoost = T.MathUtils.clamp(evening * 1.15 + weatherBoost, 0, 1.3);
    for (let l = 0; l < totalLights; l++) {
      const ls = lightSpecs[l];
      const pi = ls.planeIdx;
      const p = planes[pi];
      const isFlying = pi === activeIdx || p.runawayTimer > 0;
      tmpLightWorld.copy(ls.offset).applyMatrix4(planeMats[pi]);
      lightPositions[l * 3] = tmpLightWorld.x;
      lightPositions[l * 3 + 1] = tmpLightWorld.y;
      lightPositions[l * 3 + 2] = tmpLightWorld.z;

      let glow = 0;
      if (isFlying) {
        if (ls.kind === 'strobe') {
          const cyc = (runtime * 0.85) % 1;
          glow = (cyc < 0.06 || (cyc > 0.15 && cyc < 0.21)) ? (0.85 + nightBoost * 0.55) : 0;
        } else if (ls.kind === 'beacon') {
          glow = Math.pow(Math.max(0, Math.sin(runtime * 0.9 * Math.PI * 2)), 4) * (0.45 + nightBoost * 0.85);
        } else if (ls.kind === 'landing') {
          glow = p.landingLightOn ? (0.55 + nightBoost * 1.0) : 0;
        } else {
          glow = 0.28 + nightBoost * 0.82;
        }
        glow *= (p.runawayScale ?? 1);
      } else {
        // Subtle parked nav glint at night so planes are easy to spot on the ramp
        glow = (ls.kind === 'red' || ls.kind === 'green') ? nightBoost * 0.28 : 0;
      }
      lightGlows[l] = glow;
    }
    lightPosAttr.needsUpdate = true;
    lightGlowAttr.needsUpdate = true;
  }

  function pose() {
    if (activeIdx >= 0) return cockpitPose();
    const p = planes[0];
    return {
      x: p.x,
      y: p.y,
      z: p.z,
      heading: p.heading,
      airborne: false,
      flying: false,
      tail: p.cfg.tail,
      name: p.cfg.name,
    };
  }

  function fleetInfo() {
    return planes.map((p, i) => ({
      index: i,
      id: p.cfg.id,
      name: p.cfg.name,
      tail: p.cfg.tail,
      type: p.cfg.type,
      x: +p.x.toFixed(1),
      y: +p.y.toFixed(1),
      z: +p.z.toFixed(1),
      active: i === activeIdx,
      airborne: p.airborne,
    }));
  }

  function dispose() {
    audio.dispose();
    airframeGeo.dispose();
    airframeMat.dispose();
    propGeo.dispose();
    propMat.dispose();
    lightGeo.dispose();
    lightMat.dispose();
    scene.remove(group);
  }

  // Initialize parked matrices immediately
  for (let i = 0; i < planes.length; i++) syncPlaneMatrix(i);
  update(0, 0, null, 0, null, 1, false, false);

  return {
    group,
    flying: () => activeIdx >= 0,
    activeIndex: () => activeIdx,
    cockpitPose,
    hudText,
    pose,
    fleetInfo,
    nearestParked,
    enterFlight,
    enterNearest,
    exitFlight,
    bailOut,
    alignOnRunway,
    toggleLandingLight,
    setAirportSpec,
    step,
    update,
    unlockAudio: audio.unlock,
    silence: audio.silence,
    dispose,
  };
}
