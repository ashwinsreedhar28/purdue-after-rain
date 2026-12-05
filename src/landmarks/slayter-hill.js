import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Slayter Center for Performing Arts (OSM way 283275010, Joseph Baker 1964)
// and Slayter Hill (Purdue's iconic amphitheater lawn & winter snow-sledding hill).
export const SLAYTER_ID = 283275010;
export const SLAYTER_HEIGHT = 14.9;

// Exact front-edge midpoint & orthonormal stage frame computed from OSM way 283275010:
// Front/NW edge (-770.5, -359.4) -> (-729.8, -386.0), length 48.62 m
// +u points stage-right (NE along front edge); +f points NW straight UP Slayter Hill!
const OX = -750.15;
const OZ = -372.70;
const UX = 0.8371;
const UZ = -0.5471;
const FX = -0.5471;
const FZ = -0.8371;
const STAGE_YAW = Math.atan2(FX, FZ); // heading looking straight up Slayter Hill (NW)

export const slayterHillLandmark = [
  'Slayter Hill',
  'Slayter Center for Performing Arts',
  -768.0,
  -396.0,
  [-794.0, -429.0, -0.15],
  'Slayter Center · W. Stadium Ave. & N. Martin Jischke Dr.',
  [-764.0, -391.0],
  [-748.0, -369.0],
];

function toLocal(x, z) {
  const dx = x - OX;
  const dz = z - OZ;
  return [dx * UX + dz * UZ, dx * FX + dz * FZ];
}

function toWorld(u, f) {
  return [OX + u * UX + f * FX, OZ + u * UZ + f * FZ];
}

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Excludes procedural/OSM trees from the open Slayter Hill sledding bowl & stage plaza
// so the sweeping amphitheater lawn & winter sledding lanes stay completely unobstructed.
export function isSlayterBowlTreeExclusion(x, z) {
  if (x < -865 || x > -700 || z < -475 || z > -325) return false;
  const [u, f] = toLocal(x, z);
  if (f > -12 && f < 94 && Math.abs(u) < 44.5) return true;
  if (Math.hypot(x + 748, z + 365) < 30) return true;
  return false;
}

// Allows players to walk freely onto the open-air Slayter Center stage & front apron
// beneath the cantilevered "Concrete Cloud" roof while keeping the rear backstage core solid.
export function belowSlayterCanopy(b, x, y, z) {
  if (!b || b.id !== SLAYTER_ID) return false;
  const [u, f] = toLocal(x, z);
  return f > -14.2 && Math.abs(u) < 23.0;
}

// Smooth walkable elevation lift for the elevated Slayter Center performance stage (+1.15 m)
// and curved front steps so players can walk right up onto the bandshell stage.
export function slayterStageLift(x, z) {
  if (x < -782 || x > -712 || z < -398 || z > -332) return 0;
  const [u, f] = toLocal(x, z);
  if (f > 3.2 || f < -15.6) return 0;
  const halfW = f >= 0 ? 12.6 : 12.6 + (f / 15.2) * 3.8; // tapers from 12.6m at front to 8.8m at rear stelae
  if (Math.abs(u) > halfW + 1.8) return 0;
  const sideMask = 1 - smooth(halfW - 0.3, halfW + 1.4, Math.abs(u));
  const frontRamp = 1 - smooth(-0.3, 2.5, f);
  const rearMask = smooth(-15.5, -14.0, f);
  return 1.15 * sideMask * frontRamp * rearMask;
}

// ---------- Lightweight vertex-colored geometry builder ----------
function pushGeo(parts, rawGeo, colorHex) {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
  if (geo !== rawGeo) rawGeo.dispose();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.position.count;
  const cols = new Float32Array(n * 3);
  const c = new T.Color(colorHex);
  for (let i = 0; i < n; i++) c.toArray(cols, i * 3);
  geo.setAttribute('color', new T.BufferAttribute(cols, 3));
  parts.push(geo);
}

function addLocalBox(parts, w, h, d, u, y, f, colorHex, extraYaw = 0, pitch = 0, roll = 0) {
  const g = new T.BoxGeometry(w, h, d);
  if (pitch || roll || extraYaw) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, STAGE_YAW + extraYaw, roll, 'YXZ'));
    g.applyMatrix4(m);
  } else {
    g.rotateY(STAGE_YAW);
  }
  const [wx, wz] = toWorld(u, f);
  g.translate(wx, y, wz);
  pushGeo(parts, g, colorHex);
}

function addLocalCylinder(parts, rTop, rBot, h, segs, u, y, f, colorHex) {
  const g = new T.CylinderGeometry(rTop, rBot, h, segs);
  const [wx, wz] = toWorld(u, f);
  g.translate(wx, y, wz);
  pushGeo(parts, g, colorHex);
}

function addBeamBetween(parts, a, b, radius, segs, colorHex) {
  const va = new T.Vector3(a[0], a[1], a[2]);
  const vb = new T.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  if (len < 0.02) return;
  const g = new T.CylinderGeometry(radius, radius, len, segs);
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  g.applyQuaternion(q);
  g.translate((va.x + vb.x) * 0.5, (va.y + vb.y) * 0.5, (va.z + vb.z) * 0.5);
  pushGeo(parts, g, colorHex);
}

// Parametric thickened hyperbolic-paraboloid ("Concrete Cloud") shell with verified outward normals.
function buildHyparCanopy(parts, baseY, colorTop, colorUnder, colorRim) {
  const nu = 16;
  const nf = 12;
  const uSpan = 17.8; // 35.6m total span across the stage
  const fMin = -17.2;
  const fMax = 4.6;
  const thick = 0.58;

  // Height function of the soaring mid-century hyperbolic paraboloid roof:
  // Front-center prow soars to +13.9m facing Slayter Hill; front wingtips dip gracefully;
  // rear center swoops to +7.8m while rear corners lift slightly into a sculptural saddle.
  function canopyY(uNorm, fNorm) {
    // uNorm in [-1, 1], fNorm in [-1 (rear), +1 (front)]
    const baseSlope = 10.65 + 2.85 * fNorm;
    const arch = 1.15 * (1 - uNorm * uNorm);
    const saddle = -1.65 * (uNorm * uNorm) * fNorm; // classic hypar twist: wings sweep down at front, up at rear!
    const prowLift = 0.65 * Math.max(0, fNorm) * (1 - uNorm * uNorm);
    return baseY + baseSlope + arch + saddle + prowLift;
  }

  function pt(iu, ifi, yOff) {
    const uNorm = (iu / nu) * 2 - 1;
    const fNorm = (ifi / nf) * 2 - 1;
    // Slight sculptural trapezoidal flare: slightly narrower in back, sweeping wider at front prow
    const flare = 0.84 + 0.16 * ((fNorm + 1) * 0.5);
    const u = uNorm * uSpan * flare;
    const f = fMin + (ifi / nf) * (fMax - fMin);
    const [wx, wz] = toWorld(u, f);
    return [wx, canopyY(uNorm, fNorm) + yOff, wz];
  }

  function addQuad(arr, a, b, c, d, wantUp) {
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
    const ny = abz * acx - abx * acz;
    const flip = wantUp ? ny < 0 : ny > 0;
    if (!flip) {
      arr.push(...a, ...b, ...c, ...a, ...c, ...d);
    } else {
      arr.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  }

  const topPos = [];
  const botPos = [];
  const rimPos = [];

  for (let iu = 0; iu < nu; iu++) {
    for (let ifi = 0; ifi < nf; ifi++) {
      const t00 = pt(iu, ifi, thick * 0.5);
      const t10 = pt(iu + 1, ifi, thick * 0.5);
      const t11 = pt(iu + 1, ifi + 1, thick * 0.5);
      const t01 = pt(iu, ifi + 1, thick * 0.5);
      addQuad(topPos, t00, t10, t11, t01, true);

      const b00 = pt(iu, ifi, -thick * 0.5);
      const b10 = pt(iu + 1, ifi, -thick * 0.5);
      const b11 = pt(iu + 1, ifi + 1, -thick * 0.5);
      const b01 = pt(iu, ifi + 1, -thick * 0.5);
      addQuad(botPos, b00, b10, b11, b01, false);
    }
  }

  function addEdgeStrip(pA, pB, pB2, pA2, outDir) {
    const abx = pB[0] - pA[0], aby = pB[1] - pA[1], abz = pB[2] - pA[2];
    const acx = pB2[0] - pA[0], acy = pB2[1] - pA[1], acz = pB2[2] - pA[2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const dot = nx * outDir[0] + ny * outDir[1] + nz * outDir[2];
    if (dot >= 0) {
      rimPos.push(...pA, ...pB, ...pB2, ...pA, ...pB2, ...pA2);
    } else {
      rimPos.push(...pA, ...pB2, ...pB, ...pA, ...pA2, ...pB2);
    }
  }

  // Front & rear edges
  for (let iu = 0; iu < nu; iu++) {
    addEdgeStrip(pt(iu, nf, thick * 0.5), pt(iu + 1, nf, thick * 0.5), pt(iu + 1, nf, -thick * 0.5), pt(iu, nf, -thick * 0.5), [FX, 0, FZ]);
    addEdgeStrip(pt(iu, 0, thick * 0.5), pt(iu + 1, 0, thick * 0.5), pt(iu + 1, 0, -thick * 0.5), pt(iu, 0, -thick * 0.5), [-FX, 0, -FZ]);
  }
  // Left & right wing edges
  for (let ifi = 0; ifi < nf; ifi++) {
    addEdgeStrip(pt(nu, ifi, thick * 0.5), pt(nu, ifi + 1, thick * 0.5), pt(nu, ifi + 1, -thick * 0.5), pt(nu, ifi, -thick * 0.5), [UX, 0, UZ]);
    addEdgeStrip(pt(0, ifi, thick * 0.5), pt(0, ifi + 1, thick * 0.5), pt(0, ifi + 1, -thick * 0.5), pt(0, ifi, -thick * 0.5), [-UX, 0, -UZ]);
  }

  for (const [arr, col] of [[topPos, colorTop], [botPos, colorUnder], [rimPos, colorRim]]) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    pushGeo(parts, g, col);
  }

  // Sculptural acoustic spine & ribs on the underside + cable anchor points
  const anchors = [];
  for (const uNorm of [-0.72, -0.36, 0, 0.36, 0.72]) {
    for (const fNorm of [-0.45, 0.65]) {
      const flare = 0.84 + 0.16 * ((fNorm + 1) * 0.5);
      const u = uNorm * uSpan * flare;
      const f = fMin + ((fNorm + 1) * 0.5) * (fMax - fMin);
      const [wx, wz] = toWorld(u, f);
      anchors.push([wx, canopyY(uNorm, fNorm) + thick * 0.45, wz]);
    }
  }
  return { anchors, canopyY, uSpan, fMin, fMax };
}

function makeSlayterSignTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 256;
  const ctx = cv.getContext('2d');

  // Top half (v: 0.5..1.0): SLAYTER CENTER OF PERFORMING ARTS bronze & limestone monument plaque
  ctx.fillStyle = '#2a241d';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#cfb06b';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 108);
  ctx.fillStyle = '#e7cf96';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 32px Georgia, serif';
  ctx.fillText('SLAYTER CENTER', 256, 46);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#f3e7c9';
  ctx.fillText('OF PERFORMING ARTS  ·  EST. 1964', 256, 86);

  // Bottom half (v: 0.0..0.5): SLAYTER HILL / PURDUE UNIVERSITY stone plaque
  ctx.fillStyle = '#d5ccb9';
  ctx.fillRect(0, 128, 512, 128);
  ctx.fillStyle = '#1b1d20';
  ctx.fillRect(14, 142, 484, 100);
  ctx.strokeStyle = '#cfb06b';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 148, 472, 88);
  ctx.fillStyle = '#e4c273';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText('SLAYTER HILL', 256, 182);
  ctx.fillStyle = '#ebe4d2';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('PURDUE UNIVERSITY AMPHITHEATER', 256, 218);

  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function addSignQuad(parts, w, h, u, y, f, extraYaw, vMin, vMax) {
  const g = new T.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, uv.getY(i) > 0.5 ? vMax : vMin);
  }
  g.rotateY(STAGE_YAW + extraYaw);
  const [wx, wz] = toWorld(u, f);
  g.translate(wx, y, wz);
  parts.push(g);
}

// ---------- Low-poly winter snow sledder & spectator geometries ----------
function buildWinterPersonGeo() {
  const parts = [];
  // Torso jacket (centered at y = 0.88 above hips/seat baseline, origin at hip joint y=0)
  const torso = new T.BoxGeometry(0.42, 0.54, 0.25);
  torso.translate(0, 0.28, 0);
  pushGeo(parts, torso, '#ffffff'); // tinted per instance by jacket color!
  // Warm scarf collar
  const scarf = new T.BoxGeometry(0.32, 0.10, 0.27);
  scarf.translate(0, 0.56, 0);
  pushGeo(parts, scarf, '#cfb991');
  // Head
  const head = new T.SphereGeometry(0.145, 7, 5);
  head.translate(0, 0.72, 0);
  pushGeo(parts, head, '#d7ad8c');
  // Knit winter beanie + pom-pom
  const beanie = new T.SphereGeometry(0.156, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.62);
  beanie.translate(0, 0.75, 0);
  pushGeo(parts, beanie, '#1c1f24');
  const pom = new T.SphereGeometry(0.048, 5, 4);
  pom.translate(0, 0.91, -0.02);
  pushGeo(parts, pom, '#e2c275');
  return mergeGeometries(parts, false);
}

function buildLimbGeo() {
  const g = new T.BoxGeometry(0.11, 0.56, 0.11);
  g.translate(0, -0.25, 0);
  return g;
}

function buildSaucerGeo() {
  const parts = [];
  const dish = new T.CylinderGeometry(0.56, 0.42, 0.11, 10);
  dish.translate(0, 0.055, 0);
  pushGeo(parts, dish, '#ffffff'); // tinted per instance
  const rim = new T.TorusGeometry(0.52, 0.035, 5, 10);
  rim.rotateX(Math.PI * 0.5);
  rim.translate(0, 0.105, 0);
  pushGeo(parts, rim, '#f0ece0');
  return mergeGeometries(parts, false);
}

function buildTrayBoardGeo() {
  // Rectangular unit base (1.0 x 0.10 x 1.0) scaled per-instance into dining trays,
  // laundry baskets, cardboard boxes, wooden toboggans, or the giant dorm twin mattress!
  const parts = [];
  const base = new T.BoxGeometry(1.0, 0.10, 1.0);
  base.translate(0, 0.05, 0);
  pushGeo(parts, base, '#ffffff');
  const lipF = new T.BoxGeometry(1.02, 0.10, 0.08);
  lipF.translate(0, 0.11, 0.48);
  pushGeo(parts, lipF, '#e6dfd0');
  const lipB = new T.BoxGeometry(1.02, 0.08, 0.06);
  lipB.translate(0, 0.10, -0.48);
  pushGeo(parts, lipB, '#d9d0be');
  return mergeGeometries(parts, false);
}

const JACKET_COLORS = [
  '#cfb991', '#1e242c', '#b8322c', '#29568a', '#2b6a48',
  '#d9822b', '#6d3c7a', '#354b5e', '#d9d2c5', '#8c2d3e',
];

const SLAYTER_DIALOGUES = [
  {
    name: 'Slayter Tray Racer',
    major: { id: 'me', name: 'Mechanical Engineering' },
    complaint: 'Borrowed a Wiley Dining Court tray — hit at least 35 mph right down the icy center chute!',
    reply: 'Pro tip: press G up on the hill to grab a dining tray and rip straight down toward the bandshell.',
  },
  {
    name: 'Mattress Crew',
    major: { id: 'aae', name: 'Aeronautical and Astronautical Engineering' },
    complaint: 'Three of us carried a spare dorm mattress over from Owen Hall. Zero steering, maximum vibes.',
    reply: 'Wait till the snow packs down into pure ice — you practically launch all the way to the stage steps!',
  },
  {
    name: 'Slayter Hill Watcher',
    major: { id: 'cs', name: 'Computer Science' },
    complaint: 'First snowstorm of the year and half of Cary Quad, Owen, and Tarkington showed up with laundry baskets.',
    reply: 'That floating concrete cloud roof was inspired by Stonehenge — looks unreal lit up gold in the snow.',
  },
  {
    name: 'Concert Regular',
    major: { id: 'ece', name: 'Electrical Engineering' },
    complaint: 'Best outdoor amphitheater on campus. Live bands all fall, dining-tray bobsled track all winter.',
    reply: 'Walk right up onto the stage under the concrete cloud — those yellow glass slits between the stone walls glow awesome at night!',
  },
];

// ---------- Main Builder ----------
export function buildSlayterHill(scene, world) {
  const root = new T.Group();
  root.name = 'SlayterHillOverhaul';
  scene.add(root);

  const stageG = world.ground(OX, OZ) - slayterStageLift(OX, OZ);
  const opaqueParts = [];
  const emissiveParts = [];
  const signParts = [];

  // 1. Concrete amphitheater front apron & walkway pads (hugging slope gracefully at base of hill)
  const apronY = stageG + 0.06;
  addLocalBox(opaqueParts, 40.0, 0.48, 12.8, 0, apronY - 0.22, 6.2, '#b9b4a8');
  addLocalBox(opaqueParts, 41.2, 0.16, 0.55, 0, apronY + 0.04, 12.6, '#d3ccbc'); // limestone apron curb
  // Side concert plaza aprons
  addLocalBox(opaqueParts, 8.5, 0.45, 18.0, -19.0, apronY - 0.20, -4.5, '#b2ada0');
  addLocalBox(opaqueParts, 8.5, 0.45, 18.0, 19.0, apronY - 0.20, -4.5, '#b2ada0');

  // 2. Walkable Elevated Trapezoidal Stage Deck (+1.15m above stageG)
  const stageTopY = stageG + 1.15;
  // Concrete stage substructure (2 stacked tapered slabs for crisp trapezoidal shape)
  addLocalBox(opaqueParts, 25.2, 1.35, 7.6, 0, stageTopY - 0.675, -3.8, '#c5bfb1');
  addLocalBox(opaqueParts, 21.6, 1.35, 8.2, 0, stageTopY - 0.675, -11.4, '#c0b9aa');
  // Warm honey-oak acoustic stage floor inlay
  addLocalBox(opaqueParts, 23.6, 0.08, 7.0, 0, stageTopY + 0.01, -3.7, '#9c7852');
  addLocalBox(opaqueParts, 19.6, 0.08, 7.4, 0, stageTopY + 0.01, -10.8, '#95724d');
  // Front concrete stage fascia coping & edge lip
  addLocalBox(opaqueParts, 25.6, 0.22, 0.52, 0, stageTopY - 0.06, 0.12, '#ded7c7');

  // 5 Wide Front Amphitheater Concrete Steps leading up onto the stage (u = -10.2..+10.2, f = 0..2.5)
  for (let s = 0; s < 5; s++) {
    const stepH = (1.15 * (5 - s)) / 5;
    const stepF = 0.25 + s * 0.52;
    const stepW = 20.4 + s * 0.65;
    addLocalBox(opaqueParts, stepW, stepH, 0.56, 0, stageG + stepH * 0.5, stepF, s % 2 === 0 ? '#cbc4b6' : '#c2bbb0');
  }
  // Flanking low concrete stage cheek walls & gentle side ramps
  for (const side of [-1, 1]) {
    addLocalBox(opaqueParts, 0.65, 1.35, 3.0, side * 11.4, stageG + 0.68, 1.2, '#d4cdbd');
    addLocalBox(opaqueParts, 0.80, 0.14, 3.15, side * 11.4, stageG + 1.38, 1.2, '#e3ddd0');
    // Side ADA concrete ramp sloping up to stage
    addLocalBox(opaqueParts, 2.2, 0.9, 6.2, side * 13.7, stageG + 0.56, -3.4, '#beb7a9', 0, -0.17, 0);
  }

  // 3. Stonehenge-Inspired Poly-Cylindrical Concrete Stelae + Glowing Amber French Glass Slits
  // 7 rear curved monoliths + 3 splayed wing monoliths on each side = 13 total!
  const stelaeDefs = [];
  // Rear arc (7 monoliths)
  for (let i = -3; i <= 3; i++) {
    const u = i * 2.55;
    const f = -15.1 - (1 - Math.abs(i) / 3.5) * 0.8;
    const h = 7.4 + (3 - Math.abs(i)) * 0.26;
    stelaeDefs.push({ u, f, h, yaw: -i * 0.06 });
  }
  // West & East splayed acoustic wings (3 monoliths per side)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const t = (k + 1) / 3;
      const u = side * (9.5 + t * 3.8);
      const f = -14.2 + t * 10.2;
      const h = 7.3 - t * 0.65;
      stelaeDefs.push({ u, f, h, yaw: side * (0.98 + t * 0.14) });
    }
  }

  for (let idx = 0; idx < stelaeDefs.length; idx++) {
    const st = stelaeDefs[idx];
    // Sculpted poly-cylindrical (faceted 3-rib curved face) concrete monolith
    addLocalBox(opaqueParts, 1.85, st.h, 0.62, st.u, stageTopY + st.h * 0.5 - 0.15, st.f, idx % 2 === 0 ? '#cbc4b6' : '#c0b9aa', st.yaw);
    addLocalBox(opaqueParts, 1.12, st.h - 0.15, 0.80, st.u, stageTopY + st.h * 0.5 - 0.15, st.f, '#d7d0c2', st.yaw);
    addLocalBox(opaqueParts, 1.98, 0.22, 0.86, st.u, stageTopY + st.h - 0.05, st.f, '#e2dcd0', st.yaw); // cap
    // Dark black epoxy-resin vertical joint frame & glowing golden-amber French glass slit beside each stela
    if (idx < 6 || (idx >= 7 && idx !== 9 && idx !== 12)) {
      const next = stelaeDefs[idx + 1];
      if (next && Math.hypot(next.u - st.u, next.f - st.f) < 5.5) {
        const mu = (st.u + next.u) * 0.5;
        const mf = (st.f + next.f) * 0.5;
        const mh = Math.min(st.h, next.h) - 0.4;
        const myaw = (st.yaw + next.yaw) * 0.5;
        // Dark epoxy frame
        addLocalBox(opaqueParts, 0.42, mh, 0.42, mu, stageTopY + mh * 0.5, mf, '#1d1f22', myaw);
        // Glowing yellow/amber French glass mosaic strip (iconic Joseph Baker detail!)
        addLocalBox(emissiveParts, 0.24, mh - 0.35, 0.48, mu, stageTopY + mh * 0.5, mf, '#ffbe42', myaw);
      }
    }
  }

  // 4. Compact 1-Story Backstage Green Room & Equipment Core (facing Stadium Ave cleanly)
  const backG = world.ground(...toWorld(0, -23.0));
  const backY = Math.min(stageG, backG);
  const backH = 5.6 + Math.max(0, stageTopY - backY);
  addLocalBox(opaqueParts, 22.8, backH, 10.6, 0, backY + backH * 0.5 - 0.3, -21.8, '#8d4c3b'); // warm Purdue brick backstage wing
  addLocalBox(opaqueParts, 23.4, 0.52, 11.2, 0, backY + backH - 0.1, -21.8, '#d5cebf'); // limestone parapet band
  // Architectural concrete pilasters & backstage double doors facing Stadium Ave
  for (const pu of [-10.4, -5.2, 0, 5.2, 10.4]) {
    addLocalBox(opaqueParts, 0.65, backH, 0.42, pu, backY + backH * 0.5 - 0.3, -27.2, '#cbc4b6');
  }
  addLocalBox(opaqueParts, 3.2, 2.5, 0.25, 0, backY + 1.25, -27.18, '#2b3138'); // backstage service doors
  addLocalBox(emissiveParts, 2.8, 0.22, 0.30, 0, backY + 2.65, -27.25, '#ffe0a3'); // backstage porch light
  // Backstage concrete walkway to Stadium Ave
  addLocalBox(opaqueParts, 6.4, 0.28, 7.2, 0, backY - 0.08, -30.5, '#b8b2a6');

  // 5. The Iconic 200-Ton Floating "Concrete Cloud" Hyperbolic Paraboloid Roof
  const canopy = buildHyparCanopy(opaqueParts, stageTopY, '#e9e4d9', '#d2cbc0', '#f1ede4');

  // Warm recessed stage canopy downlights & front spot bar
  for (const lu of [-9.5, -5.5, -1.8, 1.8, 5.5, 9.5]) {
    for (const lf of [-10.0, -2.5]) {
      const uNorm = lu / canopy.uSpan;
      const fNorm = ((lf - canopy.fMin) / (canopy.fMax - canopy.fMin)) * 2 - 1;
      const ly = canopy.canopyY(uNorm, fNorm) - 0.32;
      addLocalBox(emissiveParts, 0.55, 0.12, 0.55, lu, ly, lf, '#ffe2a6');
    }
  }
  // Stage overhead concert lighting truss bar
  addLocalBox(opaqueParts, 16.4, 0.18, 0.22, 0, stageTopY + 10.8, 0.2, '#242930');
  for (const su of [-6.4, -3.2, 0, 3.2, 6.4]) {
    addLocalBox(emissiveParts, 0.36, 0.24, 0.36, su, stageTopY + 10.65, 0.35, '#ffdf9e');
  }

  // 6. Towering 24m Stainless-Steel Tripod & 10 Taut Suspension Cables
  const apexWorld = toWorld(0, -8.5);
  const apex = [apexWorld[0], stageTopY + 23.8, apexWorld[1]];

  const legFootLocal = [
    [-16.8, -7.2], // West thrust pier
    [16.8, -7.2],  // East thrust pier
    [0.0, -26.8],  // Rear Stadium Ave anchor pier
  ];
  for (const [lu, lf] of legFootLocal) {
    const [wx, wz] = toWorld(lu, lf);
    const fy = world.ground(wx, wz);
    // Heavy sculpted architectural concrete thrust footing
    addLocalBox(opaqueParts, 2.3, 2.6, 2.3, lu, fy + 0.9, lf, '#cbc4b6');
    addLocalBox(opaqueParts, 2.55, 0.24, 2.55, lu, fy + 2.25, lf, '#ded8ca');
    // Brushed stainless-steel tripod mast leg soaring to 24m apex
    addBeamBetween(opaqueParts, [wx, fy + 2.15, wz], apex, 0.24, 8, '#c8ced4');
  }
  // Sculpted stainless-steel apex hub crown
  addLocalCylinder(opaqueParts, 0.52, 0.44, 0.95, 10, 0, stageTopY + 23.8, -8.5, '#dde2e7');

  // 10 Taut Stainless-Steel Suspension Cables fanning from apex to the floating Concrete Cloud
  for (const anch of canopy.anchors) {
    addBeamBetween(opaqueParts, apex, anch, 0.048, 5, '#d5dbe0');
  }

  // 7. Monument Signs & Perimeter Amphitheater Benches / Floodlight Poles
  // SE Monument Sign ("SLAYTER CENTER OF PERFORMING ARTS")
  const seSignU = 16.5, seSignF = -25.0;
  const seSignG = world.ground(...toWorld(seSignU, seSignF));
  addLocalBox(opaqueParts, 4.1, 0.55, 0.72, seSignU, seSignG + 0.22, seSignF, '#cbc4b6', Math.PI);
  addLocalBox(opaqueParts, 3.8, 1.65, 0.44, seSignU, seSignG + 1.28, seSignF, '#dad3c4', Math.PI);
  addSignQuad(signParts, 3.55, 1.38, seSignU, seSignG + 1.28, seSignF - 0.24, Math.PI, 0.5, 1.0);
  addSignQuad(signParts, 3.55, 1.38, seSignU, seSignG + 1.28, seSignF + 0.24, 0, 0.5, 1.0);

  // Lawn-foot Monument Plaque ("SLAYTER HILL · PURDUE UNIVERSITY")
  const hillSignU = -19.5, hillSignF = 11.2, hillSignYaw = 0.25;
  const hillSignG = world.ground(...toWorld(hillSignU, hillSignF));
  addLocalBox(opaqueParts, 3.3, 0.42, 0.65, hillSignU, hillSignG + 0.18, hillSignF, '#c4bdb0', hillSignYaw);
  addLocalBox(opaqueParts, 3.05, 1.35, 0.40, hillSignU, hillSignG + 1.04, hillSignF, '#dbd4c6', hillSignYaw);
  const hsNu = -Math.sin(hillSignYaw) * 0.22;
  const hsNf = Math.cos(hillSignYaw) * 0.22;
  addSignQuad(signParts, 2.85, 1.15, hillSignU + hsNu, hillSignG + 1.04, hillSignF + hsNf, hillSignYaw, 0.0, 0.5);
  addSignQuad(signParts, 2.85, 1.15, hillSignU - hsNu, hillSignG + 1.04, hillSignF - hsNf, Math.PI + hillSignYaw, 0.0, 0.5);

  // 4 Perimeter Amphitheater Floodlight Poles & 6 Perimeter Benches (strictly clear of central sledding bowl!)
  for (const [lu, lf] of [[-35.0, 26.0], [35.0, 26.0], [-36.5, 58.0], [36.5, 58.0]]) {
    const [wx, wz] = toWorld(lu, lf);
    const py = world.ground(wx, wz);
    addLocalCylinder(opaqueParts, 0.10, 0.14, 8.6, 6, lu, py + 4.3, lf, '#252a31');
    addLocalBox(opaqueParts, 1.15, 0.22, 0.42, lu, py + 8.65, lf, '#2f353d', lu < 0 ? 0.55 : -0.55);
    addLocalBox(emissiveParts, 0.96, 0.18, 0.34, lu, py + 8.52, lf, '#ffebb8', lu < 0 ? 0.55 : -0.55);
  }
  for (const [bu, bf, byaw] of [
    [-22.0, 14.0, 0.3], [22.0, 14.0, -0.3],
    [-33.0, 36.0, 1.15], [33.0, 36.0, -1.15],
    [-33.5, 66.0, 1.25], [33.5, 66.0, -1.25],
  ]) {
    const [wx, wz] = toWorld(bu, bf);
    const by = world.ground(wx, wz);
    addLocalBox(opaqueParts, 2.1, 0.12, 0.52, bu, by + 0.45, bf, '#7d5b3e', byaw);
    addLocalBox(opaqueParts, 2.1, 0.42, 0.08, bu, by + 0.72, bf, '#6f5035', byaw);
    addLocalBox(opaqueParts, 0.14, 0.45, 0.46, bu - 0.72, by + 0.22, bf, '#24292f', byaw);
    addLocalBox(opaqueParts, 0.14, 0.45, 0.46, bu + 0.72, by + 0.22, bf, '#24292f', byaw);
  }

  // Merge static architectural meshes (3 draw calls total, culled beyond 440m!)
  const archGroup = new T.Group();
  archGroup.name = 'SlayterCenterArchitecture';
  root.add(archGroup);

  const opaqueMat = new T.MeshLambertMaterial({ vertexColors: true });
  const opaqueGeo = mergeGeometries(opaqueParts, false);
  opaqueParts.forEach(g => g.dispose());
  const opaqueMesh = new T.Mesh(opaqueGeo, opaqueMat);
  opaqueMesh.castShadow = true;
  opaqueMesh.receiveShadow = true;
  archGroup.add(opaqueMesh);

  const emissiveMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 });
  const emissiveGeo = mergeGeometries(emissiveParts, false);
  emissiveParts.forEach(g => g.dispose());
  const emissiveMesh = new T.Mesh(emissiveGeo, emissiveMat);
  archGroup.add(emissiveMesh);

  const signTex = makeSlayterSignTexture();
  const signMat = new T.MeshLambertMaterial({ map: signTex });
  const signGeo = mergeGeometries(signParts, false);
  signParts.forEach(g => g.dispose());
  const signMesh = new T.Mesh(signGeo, signMat);
  archGroup.add(signMesh);

  // ---------- 8. Winter Snow Sledding Crowd (Active ONLY when snowing & < 280m!) ----------
  const snowGroup = new T.Group();
  snowGroup.name = 'SlayterSnowSledders';
  snowGroup.visible = false;
  root.add(snowGroup);

  // 20 sledders (including 2-person dorm mattress crew!) + 6 winter spectators = 26 people
  const SLEDDER_COUNT = 20;
  const SPECTATOR_COUNT = 6;
  const TOTAL_PEOPLE = SLEDDER_COUNT + SPECTATOR_COUNT;

  const personGeo = buildWinterPersonGeo();
  const personMat = new T.MeshLambertMaterial({ vertexColors: true });
  const personInst = new T.InstancedMesh(personGeo, personMat, TOTAL_PEOPLE);
  personInst.frustumCulled = false;
  snowGroup.add(personInst);

  const limbGeo = buildLimbGeo();
  const limbMat = new T.MeshLambertMaterial({ color: '#2b323d' });
  const limbInst = new T.InstancedMesh(limbGeo, limbMat, TOTAL_PEOPLE * 4);
  limbInst.frustumCulled = false;
  snowGroup.add(limbInst);

  // Sled instances: 6 plastic saucers + 13 rectangular sleds (trays, baskets, cardboard, toboggans, mattress)
  const saucerGeo = buildSaucerGeo();
  const saucerMat = new T.MeshLambertMaterial({ vertexColors: true });
  const SAUCER_COUNT = 6;
  const saucerInst = new T.InstancedMesh(saucerGeo, saucerMat, SAUCER_COUNT);
  saucerInst.frustumCulled = false;
  snowGroup.add(saucerInst);

  const trayGeo = buildTrayBoardGeo();
  const trayMat = new T.MeshLambertMaterial({ vertexColors: true });
  const TRAY_COUNT = 13; // 5 dining trays + 3 laundry baskets + 3 cardboard + 1 toboggan + 1 giant twin mattress
  const trayInst = new T.InstancedMesh(trayGeo, trayMat, TRAY_COUNT);
  trayInst.frustumCulled = false;
  snowGroup.add(trayInst);

  // Live snow-spray powder particle pool (260 soft circular puffs, 1 draw call)
  const SPRAY_COUNT = 260;
  const sprayPos = new Float32Array(SPRAY_COUNT * 3);
  const sprayVel = new Float32Array(SPRAY_COUNT * 3);
  const sprayLife = new Float32Array(SPRAY_COUNT);
  const sprayGeo = new T.BufferGeometry();
  sprayGeo.setAttribute('position', new T.BufferAttribute(sprayPos, 3));
  const puffCv = document.createElement('canvas');
  puffCv.width = 32;
  puffCv.height = 32;
  const pCtx = puffCv.getContext('2d');
  const pGrad = pCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
  pGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  pGrad.addColorStop(0.55, 'rgba(238,245,255,0.55)');
  pGrad.addColorStop(1, 'rgba(230,240,255,0.0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 32, 32);
  const sprayTex = new T.CanvasTexture(puffCv);
  const sprayMat = new T.PointsMaterial({
    color: '#ffffff',
    map: sprayTex,
    size: 0.44,
    transparent: true,
    opacity: 0.65,
    alphaTest: 0.02,
    depthWrite: false,
  });
  const sprayPoints = new T.Points(sprayGeo, sprayMat);
  sprayPoints.frustumCulled = false;
  sprayPoints.raycast = () => {};
  snowGroup.add(sprayPoints);
  let sprayCursor = 0;

  function emitSnowSpray(wx, wy, wz, vx, vz, count = 2) {
    for (let k = 0; k < count; k++) {
      const i = sprayCursor;
      sprayCursor = (sprayCursor + 1) % SPRAY_COUNT;
      const i3 = i * 3;
      sprayPos[i3] = wx + (Math.random() - 0.5) * 0.65;
      sprayPos[i3 + 1] = wy + 0.14 + Math.random() * 0.18;
      sprayPos[i3 + 2] = wz + (Math.random() - 0.5) * 0.65;
      sprayVel[i3] = vx * 0.25 + (Math.random() - 0.5) * 1.4;
      sprayVel[i3 + 1] = 1.15 + Math.random() * 1.45;
      sprayVel[i3 + 2] = vz * 0.25 + (Math.random() - 0.5) * 1.4;
      sprayLife[i] = 0.42 + Math.random() * 0.38;
    }
  }

  // Player's interactive Purdue Dining Tray (hidden unless player is actively sledding!)
  const playerTrayMesh = new T.Mesh(trayGeo, new T.MeshLambertMaterial({ color: '#c43a32' }));
  playerTrayMesh.scale.set(0.95, 1.35, 1.30);
  playerTrayMesh.visible = false;
  root.add(playerTrayMesh);

  // Define the 20 sledders with varied lanes, speeds, phases & authentic Purdue sleds
  // Indices 0..5 -> saucers; 6..10 -> dining trays; 11..13 -> laundry baskets;
  // 14..16 -> cardboard boxes; 17 -> wooden toboggan; 18 & 19 -> 2-person dorm mattress!
  const saucerColors = ['#d92b2b', '#cfb991', '#2266cc', '#29b358', '#f07b1d', '#d6459a'];
  const trayConfigs = [
    { col: '#b89f74', sx: 0.72, sy: 0.9, sz: 0.96 }, // Dining tray (tan)
    { col: '#8d2f3b', sx: 0.72, sy: 0.9, sz: 0.96 }, // Dining tray (burgundy)
    { col: '#5a636e', sx: 0.72, sy: 0.9, sz: 0.96 }, // Dining tray (slate)
    { col: '#b89f74', sx: 0.72, sy: 0.9, sz: 0.96 }, // Dining tray (tan)
    { col: '#cfb991', sx: 0.74, sy: 0.9, sz: 0.98 }, // Dining tray (Purdue gold)
    { col: '#eef0f4', sx: 0.68, sy: 2.6, sz: 0.92 }, // Laundry basket (white)
    { col: '#2fb8a6', sx: 0.68, sy: 2.6, sz: 0.92 }, // Laundry basket (teal)
    { col: '#7d4ca8', sx: 0.68, sy: 2.6, sz: 0.92 }, // Laundry basket (purple)
    { col: '#9b744b', sx: 1.05, sy: 0.45, sz: 1.42 }, // Flattened cardboard box
    { col: '#8c6640', sx: 1.08, sy: 0.45, sz: 1.38 }, // Flattened cardboard box
    { col: '#a47e54', sx: 1.02, sy: 0.45, sz: 1.35 }, // Flattened cardboard box
    { col: '#8a552c', sx: 0.68, sy: 1.1, sz: 1.85 }, // Classic wooden toboggan
    { col: '#f2f0e8', sx: 1.35, sy: 2.2, sz: 2.15 }, // Giant dorm twin mattress (2 riders!)
  ];

  const colorTmp = new T.Color();
  for (let i = 0; i < SAUCER_COUNT; i++) {
    saucerInst.setColorAt(i, colorTmp.set(saucerColors[i]));
  }
  for (let i = 0; i < TRAY_COUNT; i++) {
    trayInst.setColorAt(i, colorTmp.set(trayConfigs[i].col));
  }
  if (saucerInst.instanceColor) saucerInst.instanceColor.needsUpdate = true;
  if (trayInst.instanceColor) trayInst.instanceColor.needsUpdate = true;

  for (let i = 0; i < TOTAL_PEOPLE; i++) {
    personInst.setColorAt(i, colorTmp.set(JACKET_COLORS[i % JACKET_COLORS.length]));
  }
  if (personInst.instanceColor) personInst.instanceColor.needsUpdate = true;

  const sledders = [];
  for (let i = 0; i < SLEDDER_COUNT; i++) {
    const isMattressPartner = i === 19;
    const laneNorm = ((i * 7 + 3) % 19) / 18; // well spread across [-24, +24]
    const laneU = isMattressPartner ? sledders[18].laneU : -23.5 + laneNorm * 47.0;
    const climbSide = laneU >= 0 ? 1 : -1;
    const cycleLen = 21.5 + (i % 5) * 2.2;
    const phaseOff = isMattressPartner ? sledders[18].phaseOff : (i / SLEDDER_COUNT) * cycleLen;
    sledders.push({
      idx: i,
      laneU,
      startF: isMattressPartner ? sledders[18].startF : 74.0 + (i % 4) * 2.8,
      endF: isMattressPartner ? sledders[18].endF : 11.5 + (i % 3) * 2.4,
      climbSide,
      climbU: climbSide * (29.5 + (i % 4) * 1.45),
      cycleLen,
      phaseOff,
      wipeout: !isMattressPartner && i % 4 === 1,
      sledKind: i < SAUCER_COUNT ? 'saucer' : 'tray',
      sledSlot: i < SAUCER_COUNT ? i : Math.min(TRAY_COUNT - 1, i - SAUCER_COUNT),
      isMattressFront: i === 18,
      isMattressBack: i === 19,
    });
  }

  // 6 spectators / winter watchers at crest & bottom apron
  const spectators = [
    { u: -16.5, f: 81.5, yaw: Math.PI, dlg: SLAYTER_DIALOGUES[0] },
    { u: 12.0, f: 82.0, yaw: Math.PI, dlg: SLAYTER_DIALOGUES[1] },
    { u: -13.5, f: 11.0, yaw: 0.25, dlg: SLAYTER_DIALOGUES[2] },
    { u: 15.0, f: 10.5, yaw: -0.25, dlg: SLAYTER_DIALOGUES[3] },
    { u: -2.0, f: 84.0, yaw: Math.PI, dlg: SLAYTER_DIALOGUES[0] },
    { u: 25.5, f: 42.0, yaw: -1.1, dlg: SLAYTER_DIALOGUES[2] },
  ];

  // Helper to compute exact hill surface pitch & world position
  function sampleSlope(u, f) {
    const [wx, wz] = toWorld(u, f);
    const y = world.ground(wx, wz);
    const [wx2, wz2] = toWorld(u, f - 1.5); // 1.5m downhill toward stage
    const y2 = world.ground(wx2, wz2);
    const pitch = Math.atan2(y - y2, 1.5); // positive = pitched nose-down downhill
    return { wx, y, wz, pitch };
  }

  const dummy = new T.Object3D();
  const limbDummy = new T.Object3D();
  const downYaw = STAGE_YAW + Math.PI; // facing downhill SE toward Slayter Center stage!

  function setPersonAndLimbs(pIdx, wx, wy, wz, yaw, pitch, roll, poseKind, animT) {
    // poseKind: 'sled' | 'wipeout' | 'climb' | 'cheer'
    dummy.rotation.order = 'YXZ';
    if (poseKind === 'sled') {
      dummy.position.set(wx, wy + 0.25, wz);
      dummy.rotation.set(pitch * 0.72 - 0.16, yaw, roll);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      personInst.setMatrixAt(pIdx, dummy.matrix);

      // Arms waving joyfully in the air, legs stretched forward on the sled!
      const wave = Math.sin(animT * 7.5 + pIdx) * 0.35;
      const baseM = dummy.matrix;
      for (let side = 0; side < 2; side++) {
        const s = side === 0 ? -1 : 1;
        // Arm raised up & out
        limbDummy.rotation.order = 'YXZ';
        limbDummy.position.set(s * 0.27, 0.48, 0.04);
        limbDummy.rotation.set(-2.35 + wave * s, 0, s * 0.42);
        limbDummy.scale.set(0.88, 0.92, 0.88);
        limbDummy.updateMatrix();
        limbDummy.matrix.premultiply(baseM);
        limbInst.setMatrixAt(pIdx * 4 + side, limbDummy.matrix);
        // Leg extended forward onto tray/saucer
        limbDummy.position.set(s * 0.12, 0.06, 0.08);
        limbDummy.rotation.set(-1.38, 0, s * 0.08);
        limbDummy.scale.set(1.0, 1.05, 1.0);
        limbDummy.updateMatrix();
        limbDummy.matrix.premultiply(baseM);
        limbInst.setMatrixAt(pIdx * 4 + 2 + side, limbDummy.matrix);
      }
    } else if (poseKind === 'wipeout') {
      dummy.position.set(wx, wy + 0.24, wz);
      dummy.rotation.set(1.15, yaw + animT * 2.4, 0.55);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      personInst.setMatrixAt(pIdx, dummy.matrix);
      const baseM = dummy.matrix;
      for (let side = 0; side < 2; side++) {
        const s = side === 0 ? -1 : 1;
        limbDummy.rotation.order = 'YXZ';
        limbDummy.position.set(s * 0.26, 0.45, 0);
        limbDummy.rotation.set(-1.6, 0, s * 0.85);
        limbDummy.scale.set(0.88, 0.92, 0.88);
        limbDummy.updateMatrix();
        limbDummy.matrix.premultiply(baseM);
        limbInst.setMatrixAt(pIdx * 4 + side, limbDummy.matrix);
        limbDummy.position.set(s * 0.12, 0.05, 0);
        limbDummy.rotation.set(0.4 * s, 0, s * 0.28);
        limbDummy.scale.set(1, 1, 1);
        limbDummy.updateMatrix();
        limbDummy.matrix.premultiply(baseM);
        limbInst.setMatrixAt(pIdx * 4 + 2 + side, limbDummy.matrix);
      }
    } else {
      // Standing: 'climb' or 'cheer'
      const stride = poseKind === 'climb' ? Math.sin(animT * 5.2 + pIdx) : 0;
      const bounce = poseKind === 'climb' ? Math.abs(stride) * 0.04 : Math.max(0, Math.sin(animT * 4.2 + pIdx)) * 0.05;
      dummy.position.set(wx, wy + 0.62 + bounce, wz);
      dummy.rotation.set(poseKind === 'climb' ? 0.16 : 0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      personInst.setMatrixAt(pIdx, dummy.matrix);
      const baseM = dummy.matrix;
      for (let side = 0; side < 2; side++) {
        const s = side === 0 ? -1 : 1;
        limbDummy.rotation.order = 'YXZ';
        limbDummy.position.set(s * 0.26, 0.46, 0);
        if (poseKind === 'cheer') {
          const cheer = Math.sin(animT * 5.5 + pIdx * 1.3 + side) * 0.45;
          limbDummy.rotation.set(-2.2 + cheer, 0, s * 0.3);
        } else {
          limbDummy.rotation.set(stride * 0.55 * s, 0, s * 0.08);
        }
        limbDummy.scale.set(0.88, 0.92, 0.88);
        limbDummy.updateMatrix();
        limbDummy.matrix.premultiply(baseM);
        limbInst.setMatrixAt(pIdx * 4 + side, limbDummy.matrix);
        // Legs
        limbDummy.position.set(s * 0.11, 0.04, 0);
        limbDummy.rotation.set(-stride * 0.62 * s, 0, 0);
        limbDummy.scale.set(1.0, 1.12, 1.0);
        limbDummy.updateMatrix();
        limbDummy.matrix.premultiply(baseM);
        limbInst.setMatrixAt(pIdx * 4 + 2 + side, limbDummy.matrix);
      }
    }
  }

  // ---------- 9. Interactive Player Dining-Tray Sledding ----------
  const playerSledState = {
    active: false,
    u: 0,
    f: 76,
    speed: 0,
    steerU: 0,
    elapsed: 0,
  };

  function isSnowy(weather, snowCover) {
    return weather?.kind === 'snow' || (snowCover ?? 0) > 0.12;
  }

  function isOnSleddingHill(pos) {
    if (!pos) return false;
    const [u, f] = toLocal(pos.x, pos.z);
    return f >= 20 && f <= 94 && Math.abs(u) <= 40;
  }

  const playerSled = {
    active: () => playerSledState.active,
    canSled: (pos, weather, snowCover) => !playerSledState.active && isSnowy(weather, snowCover) && isOnSleddingHill(pos),
    uiLabel: (pos, weather, snowCover) => {
      if (playerSledState.active) return 'Bail off Sled';
      if (isSnowy(weather, snowCover) && isOnSleddingHill(pos)) return 'Grab Dining Tray & Sled Slayter Hill';
      return '';
    },
    start(pos, vel, worldNotice) {
      const [u, f] = toLocal(pos.x, pos.z);
      playerSledState.active = true;
      playerSledState.u = Math.max(-28, Math.min(28, u));
      playerSledState.f = Math.max(26, Math.min(86, f));
      playerSledState.speed = 4.2;
      playerSledState.steerU = 0;
      playerSledState.elapsed = 0;
      vel.set(0, 0, 0);
      playerTrayMesh.visible = true;
      worldNotice?.('Sledding Slayter Hill on a Purdue dining tray! Steer with A / D · Space or G to bail');
      return true;
    },
    stop(pos, vel, worldNotice) {
      if (!playerSledState.active) return false;
      playerSledState.active = false;
      playerTrayMesh.visible = false;
      const g = world.ground(pos.x, pos.z);
      pos.y = Math.max(pos.y, g + 0.30);
      vel.set(0, 0, 0);
      if (worldNotice) worldNotice('Hopped off the dining tray at Slayter Hill!');
      return true;
    },
    reset() {
      playerSledState.active = false;
      playerTrayMesh.visible = false;
    },
    update(dt, pos, vel, avatar, input, worldNotice) {
      if (!playerSledState.active) return false;
      if (input.bail) {
        this.stop(pos, vel, worldNotice);
        return false;
      }
      playerSledState.elapsed += dt;
      // Slope-driven gravity acceleration downhill (-f direction toward Slayter stage!)
      const s = sampleSlope(playerSledState.u, playerSledState.f);
      const slopeAccel = Math.max(-2.6, Math.sin(s.pitch) * 16.5);
      const drag = playerSledState.f < 18 ? 4.4 : 0.42;
      playerSledState.speed = Math.max(0, Math.min(15.2, playerSledState.speed + (slopeAccel - drag * Math.sign(playerSledState.speed)) * dt));
      // Smooth carving left/right via A/D or touch stick
      const targetSteer = (input.steer || 0) * 6.8;
      playerSledState.steerU += (targetSteer - playerSledState.steerU) * Math.min(1, dt * 6);
      playerSledState.u = Math.max(-32, Math.min(32, playerSledState.u + playerSledState.steerU * dt));
      playerSledState.f -= playerSledState.speed * dt;

      const cur = sampleSlope(playerSledState.u, playerSledState.f);
      // avatar.sit() puts hip at local y = 0.50, so offset pos.y by -0.34 to sit flush on the tray!
      pos.set(cur.wx, cur.y - 0.34, cur.wz);
      vel.set(-FX * playerSledState.speed, 0, -FZ * playerSledState.speed);

      const carveYaw = downYaw - playerSledState.steerU * 0.055;
      avatar.model.rotation.y = carveYaw;
      avatar.sit?.(playerSledState.elapsed, false, 0, 0);
      playerTrayMesh.visible = true;
      playerTrayMesh.rotation.order = 'YXZ';
      playerTrayMesh.position.set(cur.wx - FX * 0.16, cur.y + 0.10, cur.wz - FZ * 0.16);
      playerTrayMesh.rotation.set(cur.pitch * 0.78, carveYaw, -playerSledState.steerU * 0.04);

      if (playerSledState.speed > 3.2) {
        emitSnowSpray(cur.wx, cur.y, cur.wz, -FX * playerSledState.speed, -FZ * playerSledState.speed, 3);
      }

      // Smooth stop on the flat runout apron in front of Slayter Center stage
      if (playerSledState.f <= 7.5 || (playerSledState.f < 18 && playerSledState.speed < 0.65)) {
        this.stop(pos, vel);
        worldNotice?.('Clean run down Slayter Hill! Walk back up the crest to go again.');
        return false;
      }
      return true;
    },
    statusText() {
      if (!playerSledState.active) return '';
      return `Slayter Hill Sled · ${Math.round(playerSledState.speed * 3.6)} km/h · A/D Steer · G Bail`;
    },
    debugState() {
      return { ...playerSledState, snowVisible: snowGroup.visible };
    },
  };

  // ---------- 10. Frame Update & Nearby Talk ----------
  let lastSnowState = false;
  function update(dt, runtime, camera, playerPos, tier, evening, weather, snowCover) {
    const cx = camera?.position?.x ?? 0;
    const cz = camera?.position?.z ?? 0;
    const dist = Math.hypot(cx - OX, cz - OZ);

    // Distance-cull architecture cleanly (0 draw calls at 210 W Wood St & PMU!)
    const maxArch = tier === 0 ? 310 : tier === 1 ? 390 : 480;
    archGroup.visible = dist < maxArch;
    if (archGroup.visible) {
      // Brighter golden amber French glass slits & stage floodlights at dusk/night
      const nightGlow = 0.34 + 0.66 * (evening ?? 0);
      emissiveMat.opacity = nightGlow;
    }

    const snowy = isSnowy(weather, snowCover);
    const maxSnow = tier === 0 ? 185 : tier === 1 ? 245 : 310;
    const showSnow = snowy && dist < maxSnow;
    snowGroup.visible = showSnow;
    lastSnowState = showSnow;
    if (!snowy && playerSledState.active) playerSled.reset();
    if (!showSnow) return;

    // Animate 20 sledders + sleds
    const tNow = runtime || 0;
    let mattressPos = null;
    for (let i = 0; i < SLEDDER_COUNT; i++) {
      const sl = sledders[i];
      const cyc = (tNow + sl.phaseOff) % sl.cycleLen;
      const launchEnd = 1.2;
      const slideDur = 6.8 + (sl.idx % 3) * 0.7;
      const slideEnd = launchEnd + slideDur;
      const runoutEnd = slideEnd + 2.3;

      let u, f, yaw, poseKind, speed = 0, sledLift = 0.11, sledPitch = 0, sledRoll = 0;
      if (cyc < launchEnd) {
        const k = cyc / launchEnd;
        u = sl.laneU;
        f = sl.startF - k * 2.2;
        yaw = downYaw;
        poseKind = 'sled';
        speed = 2.0 + k * 2.5;
      } else if (cyc < slideEnd) {
        const k = (cyc - launchEnd) / slideDur;
        // Accelerating ease downhill (fast through the steep middle bowl, smoothing onto apron!)
        const p = Math.pow(k, 1.38);
        f = (sl.startF - 2.2) - p * ((sl.startF - 2.2) - sl.endF);
        const weave = Math.sin(k * Math.PI * 2.2 + sl.idx) * 2.1;
        u = sl.laneU + weave;
        yaw = downYaw - Math.cos(k * Math.PI * 2.2 + sl.idx) * 0.14;
        sledRoll = Math.cos(k * Math.PI * 2.2 + sl.idx) * 0.12;
        poseKind = 'sled';
        speed = 5.5 + Math.sin(k * Math.PI) * 8.5;
      } else if (cyc < runoutEnd) {
        const k = (cyc - slideEnd) / 2.3;
        f = sl.endF - Math.sin(k * Math.PI * 0.5) * 3.6;
        u = sl.laneU + (sl.wipeout ? Math.sin(k * 5) * 0.8 : 0);
        yaw = downYaw + (sl.wipeout ? k * 3.2 : 0);
        poseKind = sl.wipeout && k > 0.18 && k < 0.88 ? 'wipeout' : 'sled';
        speed = (1 - k) * 3.0;
      } else {
        // Trudge back up the outer side climb lanes carrying/dragging their sled!
        const k = (cyc - runoutEnd) / (sl.cycleLen - runoutEnd);
        if (k < 0.14) {
          const kk = k / 0.14;
          u = sl.laneU + (sl.climbU - sl.laneU) * kk;
          f = sl.endF - 3.6 + kk * 3.0;
          yaw = STAGE_YAW + (sl.climbSide > 0 ? 1.2 : -1.2);
        } else if (k < 0.86) {
          const kk = (k - 0.14) / 0.72;
          u = sl.climbU;
          f = sl.endF - 0.6 + kk * (sl.startF - (sl.endF - 0.6));
          yaw = STAGE_YAW; // climbing uphill NW!
        } else {
          const kk = (k - 0.86) / 0.14;
          u = sl.climbU + (sl.laneU - sl.climbU) * kk;
          f = sl.startF;
          yaw = STAGE_YAW + (sl.climbSide > 0 ? -1.4 : 1.4);
        }
        poseKind = 'climb';
      }

      if (sl.isMattressBack && mattressPos) {
        // Second student riding behind on the shared dorm twin mattress
        const offsetF = poseKind === 'climb' ? -0.95 : 0.72;
        const s2 = sampleSlope(mattressPos.u + (poseKind === 'climb' ? 0.55 : 0), mattressPos.f + offsetF);
        setPersonAndLimbs(i, s2.wx, s2.y + (poseKind === 'sled' ? 0.22 : 0), s2.wz, mattressPos.yaw, s2.pitch, mattressPos.sledRoll, poseKind, tNow);
        continue;
      }

      const s = sampleSlope(u, f);
      if (sl.isMattressFront) {
        mattressPos = { u, f, yaw, sledRoll };
      }
      sledPitch = poseKind === 'sled' ? s.pitch * 0.78 : 0;
      const riderExtraY = sl.isMattressFront && poseKind === 'sled' ? 0.22 : sl.sledSlot >= 5 && sl.sledSlot <= 7 && poseKind === 'sled' ? 0.10 : 0;
      setPersonAndLimbs(i, s.wx, s.y + riderExtraY, s.wz, yaw, s.pitch, sledRoll, poseKind, tNow);

      // Emit snow-spray rooster-tail behind fast downhill sleds
      if (poseKind === 'sled' && speed > 5.0 && Math.random() < 0.45) {
        emitSnowSpray(s.wx, s.y, s.wz, -FX * speed, -FZ * speed, 1);
      }

      // Position sled under rider (or dragged right behind while climbing uphill!)
      dummy.rotation.order = 'YXZ';
      if (poseKind === 'climb') {
        const trail = sampleSlope(u - sl.climbSide * 0.45, f - 0.95);
        dummy.position.set(trail.wx, trail.y + 0.04, trail.wz);
        dummy.rotation.set(-trail.pitch * 0.65, yaw, 0);
      } else {
        dummy.position.set(s.wx, s.y + sledLift, s.wz);
        dummy.rotation.set(sledPitch, yaw, sledRoll);
      }
      if (sl.sledKind === 'saucer') {
        dummy.scale.set(1.22, 1.35, 1.22);
        dummy.updateMatrix();
        saucerInst.setMatrixAt(sl.sledSlot, dummy.matrix);
      } else {
        const cfg = trayConfigs[sl.sledSlot];
        dummy.scale.set(cfg.sx * 1.18, cfg.sy * 1.25, cfg.sz * 1.18);
        dummy.updateMatrix();
        trayInst.setMatrixAt(sl.sledSlot, dummy.matrix);
      }
    }

    // Update 6 winter spectators cheering at crest & apron
    for (let j = 0; j < SPECTATOR_COUNT; j++) {
      const sp = spectators[j];
      const s = sampleSlope(sp.u, sp.f);
      setPersonAndLimbs(SLEDDER_COUNT + j, s.wx, s.y, s.wz, STAGE_YAW + sp.yaw, 0, 0, 'cheer', tNow);
    }

    personInst.instanceMatrix.needsUpdate = true;
    limbInst.instanceMatrix.needsUpdate = true;
    saucerInst.instanceMatrix.needsUpdate = true;
    trayInst.instanceMatrix.needsUpdate = true;

    // Step snow-spray particles
    const stepDt = Math.min(0.05, dt || 0.016);
    for (let i = 0; i < SPRAY_COUNT; i++) {
      const i3 = i * 3;
      if (sprayLife[i] > 0) {
        sprayLife[i] -= stepDt;
        sprayPos[i3] += sprayVel[i3] * stepDt;
        sprayPos[i3 + 1] += sprayVel[i3 + 1] * stepDt;
        sprayPos[i3 + 2] += sprayVel[i3 + 2] * stepDt;
        sprayVel[i3 + 1] -= 4.8 * stepDt;
        if (sprayLife[i] <= 0) sprayPos[i3 + 1] = -999;
      } else {
        sprayPos[i3 + 1] = -999;
      }
    }
    sprayGeo.attributes.position.needsUpdate = true;
  }

  function nearby(pos) {
    if (!lastSnowState || !pos) return null;
    let best = null;
    let bestD = 5.2;
    for (let j = 0; j < SPECTATOR_COUNT; j++) {
      const sp = spectators[j];
      const [wx, wz] = toWorld(sp.u, sp.f);
      const d = Math.hypot(pos.x - wx, pos.z - wz);
      if (d < bestD) {
        bestD = d;
        best = {
          profile: sp.dlg,
          x: wx,
          z: wz,
        };
      }
    }
    return best;
  }

  function dispose() {
    opaqueGeo.dispose(); opaqueMat.dispose();
    emissiveGeo.dispose(); emissiveMat.dispose();
    signGeo.dispose(); signMat.dispose(); signTex.dispose();
    personGeo.dispose(); personMat.dispose();
    limbGeo.dispose(); limbMat.dispose();
    saucerGeo.dispose(); saucerMat.dispose();
    trayGeo.dispose(); trayMat.dispose();
    sprayGeo.dispose(); sprayMat.dispose(); sprayTex.dispose();
    playerTrayMesh.material.dispose();
    root.removeFromParent();
  }

  return { update, nearby, playerSled, dispose };
}
