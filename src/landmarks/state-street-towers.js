import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// State Street Towers (111 S River Rd, OSM id 116427251)
// Exact local orthonormal frame anchored at NW corner O = (754.8, 722.6):
//   +along (uL) = SSW along River Rd facade (-0.4240, +0.9056), building length 0..71.2m
//   +east  (eE) = ESE outward toward S River Rd (+0.9058, +0.4239), building depth 0..22.4m
export const STATE_STREET_TOWERS_ID = 116427251;

const OX = 754.8;
const OZ = 722.6;
const UX = -0.4240;
const UZ = 0.9056;
const EX = 0.9058;
const EZ = 0.4239;

// Yaw aligning local +X with +east (eE) and local +Z with +along (uL):
// Standard Three.js rotateY(yaw): local (x, 0, z) -> (x*cos + z*sin, 0, -x*sin + z*cos)
// We want local (1,0,0) -> (EX, 0, EZ) = (0.9058, 0, 0.4239) => cos = 0.9058, -sin = 0.4239 => yaw = -0.4377 rad
// Check local (0,0,1) -> (sin, 0, cos) = (-0.4239, 0, 0.9058) = (UX, 0, UZ)! Exact right-handed match!
const YAW = Math.atan2(-EZ, EX);

const TERRACE_Y = -24.08;

function toWorld(along, east) {
  return [OX + UX * along + EX * east, OZ + UZ * along + EZ * east];
}

function toLocal(x, z) {
  const dx = x - OX;
  const dz = z - OZ;
  return [dx * UX + dz * UZ, dx * EX + dz * EZ];
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Smooth walkable elevation override so players & scooters can walk up the stairs onto Taste of India's
// raised River Rd promenade terrace and north State St corner patio!
export function stateStreetTowersGroundY(x, z, rawY) {
  if (x < 742 || x > 790 || z < 712 || z > 772) return rawY;
  const [along, east] = toLocal(x, z);
  // 1) Raised River Rd terrace (along = 0..27.5, east = 19.6..25.1) + North State St corner patio (along = -6.0..0.0, east = 10.2..25.1)
  const onFrontTerrace = along >= 0.0 && along <= 27.2 && east >= 19.6 && east <= 25.15;
  const onCornerPatio = along >= -5.9 && along <= 0.2 && east >= 10.2 && east <= 25.15;
  if (onFrontTerrace || onCornerPatio) {
    return Math.max(rawY, TERRACE_Y);
  }
  // 2) Main entrance stairs (along = 20.4..25.0, east = 25.15..27.3)
  if (along >= 20.2 && along <= 25.2 && east > 25.15 && east <= 27.35) {
    const t = clamp((east - 25.15) / 2.2, 0, 1);
    const target = TERRACE_Y + (rawY - TERRACE_Y) * t;
    return Math.max(rawY, target);
  }
  // 3) NE corner stairs down to S River Rd (along = 1.6..5.6, east = 25.15..27.7)
  if (along >= 1.5 && along <= 5.7 && east > 25.15 && east <= 27.75) {
    const t = clamp((east - 25.15) / 2.6, 0, 1);
    const target = TERRACE_Y + (rawY - TERRACE_Y) * t;
    return Math.max(rawY, target);
  }
  // 4) North patio steps down to State St sidewalk (along = -8.2..-5.9, east = 15.5..19.5)
  if (along >= -8.2 && along < -5.9 && east >= 15.5 && east <= 19.5) {
    const t = clamp((-5.9 - along) / 2.3, 0, 1);
    const target = TERRACE_Y + (rawY - TERRACE_Y) * t;
    return Math.max(rawY, target);
  }
  // 5) South smooth ramp transition down toward Bao Dumpling (along = 27.2..30.6, east = 19.6..25.2)
  if (along > 27.2 && along <= 30.6 && east >= 19.6 && east <= 25.2) {
    const t = clamp((along - 27.2) / 3.4, 0, 1);
    const target = TERRACE_Y + (rawY - TERRACE_Y) * t;
    return Math.max(rawY, target);
  }
  return rawY;
}

// Solid building footprint collider for the rear 3-level State Street Towers Parking Garage
export function isInStateStreetGarage(x, z, pad = 0.6) {
  if (x < 688 || x > 764 || z < 714 || z > 812) return false;
  const [along, east] = toLocal(x, z);
  return along >= 4.5 - pad && along <= 78.5 + pad && east >= -22.5 - pad && east <= -0.8 + pad;
}

const P = {
  concrete: '#a8a49b',
  concreteLight: '#c4c0b6',
  concreteDark: '#7b7870',
  concretePrecast: '#b7b2a6',
  concreteDeck: '#5f6266',
  asphalt: '#3e4248',
  stripeWhite: '#e6e4dc',
  stripeYellow: '#d9a738',
  brickWarm: '#8c4b3c',
  brickDark: '#6e3a30',
  limestone: '#cfc5b0',
  paverWarm: '#9d7c68',
  paverSlate: '#78736b',
  iron: '#24272b',
  burgundy: '#66242d',
  burgundyDark: '#47181f',
  gold: '#e6be6a',
  goldTrim: '#cfa24d',
  woodTable: '#6e4a32',
  planterStone: '#9e978b',
  foliage: '#3d5e35',
  foliageLight: '#547844',
  glassDark: '#23313d',
  cautionYellow: '#e0b12b',
  cautionBlack: '#222426',
  signBlue: '#1f538c',
};

const CAR_COLORS = [
  '#cfd3d4', '#485057', '#334c68', '#8c373c', '#b4bac0',
  '#2f363d', '#9f875c', '#3d5347', '#d8d7cf', '#536d80',
];

function paintGeo(geo, hex, finish = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new T.Color(hex);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  const fin = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    fin[i] = finish;
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  g.setAttribute('aFinish', new T.BufferAttribute(fin, 1));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function makeBatch() {
  const parts = [];
  const add = (geo, hex, finish = 0) => { parts.push(paintGeo(geo, hex, finish)); };
  // Local box placed in State Street Towers (along, east, y) coordinates:
  // wEast = width along +east (local X), h = height along +Y, lAlong = length along +along (local Z)
  const lbox = (wEast, h, lAlong, along, y, east, hex, finish = 0, pitch = 0, roll = 0, extraYaw = 0) => {
    const g = new T.BoxGeometry(wEast, h, lAlong);
    if (pitch) g.rotateX(pitch);
    if (roll) g.rotateZ(roll);
    g.rotateY(YAW + extraYaw);
    const [wx, wz] = toWorld(along, east);
    g.translate(wx, y, wz);
    add(g, hex, finish);
  };
  const lcyl = (rt, rb, h, segs, along, y, east, hex, finish = 0) => {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    const [wx, wz] = toWorld(along, east);
    g.translate(wx, y, wz);
    add(g, hex, finish);
  };
  const lcone = (r, h, segs, along, y, east, hex, finish = 0) => {
    const g = new T.ConeGeometry(r, h, segs);
    const [wx, wz] = toWorld(along, east);
    g.translate(wx, y, wz);
    add(g, hex, finish);
  };
  const wire = (a1, y1, e1, a2, y2, e2, rad, hex) => {
    const [x1, z1] = toWorld(a1, e1);
    const [x2, z2] = toWorld(a2, e2);
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.02) return;
    const g = new T.CylinderGeometry(rad, rad, len, 5);
    const dir = new T.Vector3(dx, dy, dz).normalize();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    const mat4 = new T.Matrix4().makeRotationFromQuaternion(q);
    g.applyMatrix4(mat4);
    g.translate((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    add(g, hex, 4);
  };
  const build = (material, name, castShadow = true) => {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    const mesh = new T.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  };
  return { lbox, lcyl, lcone, wire, build };
}

function makeGlowBatch() {
  const parts = [];
  const add = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new T.Color(hex);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    parts.push(g);
  };
  const lbox = (wEast, h, lAlong, along, y, east, hex) => {
    const g = new T.BoxGeometry(wEast, h, lAlong);
    g.rotateY(YAW);
    const [wx, wz] = toWorld(along, east);
    g.translate(wx, y, wz);
    add(g, hex);
  };
  const lsphere = (r, along, y, east, hex, segs = 6) => {
    const g = new T.SphereGeometry(r, segs, segs - 1);
    const [wx, wz] = toWorld(along, east);
    g.translate(wx, y, wz);
    add(g, hex);
  };
  const build = (glowList, name) => {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: '#ffffff',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.0,
    });
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    glowList.push({ mat, day: 0.08, night: 1.45 });
    return mesh;
  };
  return { lbox, lsphere, build };
}

// Single consolidated 512x256 canvas sign atlas (1 draw call for all Taste of India & Garage signs!)
function createSignAtlas() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2a2224';
  ctx.fillRect(0, 0, 512, 256);

  // Tile 0 (top half: 0..512, 0..128): TASTE OF INDIA main burgundy & brushed gold sign
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#722832');
  grad.addColorStop(1, '#4c1920');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#e8c46b';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.strokeStyle = 'rgba(232,196,107,0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(15, 15, 482, 98);
  ctx.fillStyle = '#f6df98';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('TASTE OF INDIA', 256, 52);
  ctx.fillStyle = '#f2e4c4';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('AUTHENTIC INDIAN CUISINE  ·  DINE-IN & PATIO', 256, 94);

  // Tile 1 (bottom-left: 0..256, 128..256): PARKING GARAGE blue P sign
  ctx.fillStyle = '#1b4a7d';
  ctx.fillRect(0, 128, 256, 128);
  ctx.strokeStyle = '#eef2f6';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 136, 240, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 62px system-ui, sans-serif';
  ctx.fillText('P', 56, 192);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('RESIDENT', 158, 174);
  ctx.fillText('GARAGE', 158, 208);

  // Tile 2 (bottom-right: 256..512, 128..256): CLEARANCE 7'-0" yellow/black hazard bar
  ctx.fillStyle = '#e5b62c';
  ctx.fillRect(256, 128, 256, 128);
  ctx.fillStyle = '#1c1d20';
  for (let x = 256; x < 512; x += 28) {
    ctx.fillRect(x, 128, 12, 18);
    ctx.fillRect(x + 10, 238, 12, 18);
  }
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText("CLEARANCE 7'-0\"", 384, 192);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.08,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.22,
  });

  const signGeos = [];
  // Add a UV-mapped sign quad in local (along, y, east) facing local normal angle `faceYaw` (relative to YAW)
  const addQuad = (w, h, along, y, east, u0, v0, u1, v1, localYaw) => {
    const g = new T.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    uv.setXY(0, u0, v1);
    uv.setXY(1, u1, v1);
    uv.setXY(2, u0, v0);
    uv.setXY(3, u1, v0);
    g.rotateY(YAW + localYaw);
    const [wx, wz] = toWorld(along, east);
    g.translate(wx, y, wz);
    signGeos.push(g);
  };

  const build = (glowList, name) => {
    if (!signGeos.length) return null;
    const merged = mergeGeometries(signGeos, false);
    signGeos.forEach((g) => g.dispose());
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    glowList.push({ mat, day: 0.16, night: 0.72 });
    return mesh;
  };
  return { addQuad, build, tex, mat };
}

function addPicketRail(m, a1, y1, e1, a2, y2, e2, h = 1.04, step = 1.1) {
  const da = a2 - a1, de = e2 - e1, dy = y2 - y1;
  const horiz = Math.hypot(da, de);
  if (horiz < 0.1) return;
  m.wire(a1, y1 + h, e1, a2, y2 + h, e2, 0.036, P.iron);
  m.wire(a1, y1 + h * 0.52, e1, a2, y2 + h * 0.52, e2, 0.026, P.iron);
  m.wire(a1, y1 + 0.12, e1, a2, y2 + 0.12, e2, 0.026, P.iron);
  const count = Math.max(2, Math.round(horiz / step));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const pa = a1 + da * t;
    const pe = e1 + de * t;
    const py = y1 + dy * t;
    const w = (i === 0 || i === count) ? 0.075 : 0.04;
    m.lbox(w, h, w, pa, py + h * 0.5, pe, P.iron, 4);
  }
}

function addPatioTableSet(m, along, y, east, withUmbrella = false) {
  // Cast-iron pedestal bistro/dining table + 4 chairs
  m.lcyl(0.56, 0.56, 0.05, 8, along, y + 0.76, east, P.woodTable, 3);
  m.lcyl(0.05, 0.06, 0.74, 6, along, y + 0.37, east, P.iron, 4);
  m.lcyl(0.28, 0.32, 0.05, 8, along, y + 0.025, east, P.iron, 4);
  for (const [da, de] of [[0.78, 0], [-0.78, 0], [0, 0.78], [0, -0.78]]) {
    m.lbox(0.42, 0.05, 0.42, along + da, y + 0.46, east + de, P.iron, 4);
    const backA = along + da * 1.24;
    const backE = east + de * 1.24;
    const isAlong = Math.abs(da) > 0.1;
    m.lbox(isAlong ? 0.40 : 0.05, 0.44, isAlong ? 0.05 : 0.40, backA, y + 0.68, backE, P.iron, 4);
    m.lcyl(0.03, 0.03, 0.45, 5, along + da, y + 0.225, east + de, P.iron, 4);
  }
  if (withUmbrella) {
    m.lcyl(0.032, 0.038, 2.38, 6, along, y + 1.20, east, P.iron, 4);
    m.lcone(1.18, 0.42, 8, along, y + 2.48, east, P.burgundy, 3);
    m.lcyl(1.18, 1.18, 0.12, 8, along, y + 2.24, east, P.goldTrim, 3);
  }
}

function addGarageCar(m, along, floorY, east, dirAlong, colorIdx) {
  const col = CAR_COLORS[colorIdx % CAR_COLORS.length];
  // Car oriented along +east (parked perpendicular to drive aisle), nose pointing +/-east
  const nose = dirAlong; // +1 faces +east, -1 faces -east
  m.lbox(4.25, 0.62, 1.82, along, floorY + 0.52, east, col, 2);
  m.lbox(2.25, 0.56, 1.58, along, floorY + 1.08, east - nose * 0.22, col, 2);
  m.lbox(2.32, 0.42, 1.62, along, floorY + 1.06, east - nose * 0.22, P.glassDark, 2);
  // 4 dark wheels
  for (const de of [-1.28, 1.28]) {
    for (const da of [-0.82, 0.82]) {
      m.lbox(0.56, 0.52, 0.22, along + da, floorY + 0.26, east + de, '#1c2024', 4);
    }
  }
}

export function buildStateStreetTowers(scene, world, material) {
  const group = new T.Group();
  group.name = 'State Street Towers, Taste of India & Parking Garage';
  const m = makeBatch();
  const glow = makeGlowBatch();
  const signs = createSignAtlas();
  const glowList = [];
  const baseG = world.baseGround || world.ground;

  // ============================================================================
  // 1. TASTE OF INDIA — RAISED CONCRETE TERRACE, STAIRS & EXTENDED STOREFRONT
  //    Main entrance stays at along = 22.8m (760.1, 753.3); restaurant extends
  //    all the way down northeast (along = 0..29.4m, replacing former The Pint)
  //    and wraps around the North State St corner into its outdoor patio!
  // ============================================================================
  const ty = TERRACE_Y; // -24.08m

  // A) Raised concrete promenade deck along S River Rd (along = 0.0..27.4m, east = 19.6..25.1m)
  {
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * 27.4;
      const a1 = ((i + 1) / segs) * 27.4;
      const am = (a0 + a1) * 0.5;
      const [wx, wz] = toWorld(am, 25.0);
      const minG = baseG(wx, wz) - 1.6;
      const h = Math.max(0.8, ty - minG);
      // Solid concrete retaining plinth anchored downward from ty
      m.lbox(5.6, h, (a1 - a0) + 0.08, am, ty - h * 0.5, 22.35, P.concrete, 4);
      // Brushed limestone/concrete deck coping slab
      m.lbox(5.75, 0.18, (a1 - a0) + 0.12, am, ty - 0.08, 22.38, P.concreteLight, 3);
      // Architectural masonry veneer band along exposed east retaining wall face
      if (ty - baseG(wx, wz) > 0.35) {
        m.lbox(0.24, Math.max(0.5, ty - baseG(wx, wz) + 0.4), (a1 - a0) + 0.06, am, ty - Math.max(0.5, ty - baseG(wx, wz) + 0.4) * 0.5 - 0.14, 25.18, P.brickDark, 1);
      }
    }
    // Smooth concrete ramp transitioning south end (along = 27.4..30.6m) down to Bao Dumpling sidewalk grade
    const [sEndX, sEndZ] = toWorld(30.6, 23.0);
    const sEndY = Math.min(ty - 0.05, baseG(sEndX, sEndZ) + 0.18);
    const rSlope = Math.atan2(sEndY - ty, 3.2);
    const rMidY = (ty + sEndY) * 0.5;
    m.lbox(5.5, 0.24, 3.4, 29.0, rMidY - 0.10, 22.35, P.concreteLight, 3, -rSlope, 0);
    m.lbox(5.4, 1.2, 3.2, 29.0, rMidY - 0.72, 22.35, P.concrete, 4);
  }

  // B) Outer black tubular safety railings along the raised River Rd edge (leaving gaps for both staircases!)
  addPicketRail(m, 0.0, ty, 25.06, 1.6, ty, 25.06, 1.04, 0.9);
  addPicketRail(m, 5.6, ty, 25.06, 20.4, ty, 25.06, 1.04, 1.05);
  addPicketRail(m, 25.0, ty, 25.06, 27.4, ty, 25.06, 1.04, 0.9);

  // C) Staircase 1 — Main Entrance Concrete Stairs right in front of Taste of India doors (along = 20.4..25.0m)
  {
    const aMid = 22.7;
    const stairW = 4.6;
    const [fx, fz] = toWorld(aMid, 27.2);
    const footY = Math.min(ty - 0.45, baseG(fx, fz) + 0.20);
    const steps = 4;
    const stepRun = 0.52;
    const stepDrop = (ty - footY) / steps;
    for (let k = 0; k < steps; k++) {
      const eC = 25.12 + (k + 0.5) * stepRun;
      const topY = ty - (k + 1) * stepDrop + 0.04;
      const locG = footY - 1.2;
      const sh = Math.max(0.45, topY - locG);
      m.lbox(stepRun + 0.08, sh, stairW, aMid, topY - sh * 0.5, eC, k % 2 === 0 ? P.concreteLight : P.limestone, 3);
    }
    // Cheek curbs + black handrails on both sides of main stairs
    for (const aSide of [20.4, 25.0]) {
      addPicketRail(m, aSide, ty, 25.08, aSide, footY + 0.06, 25.12 + steps * stepRun, 0.96, 0.75);
    }
  }

  // D) Staircase 2 — Northeast Corner Concrete Stairs descending down to lower S River Rd sidewalk (along = 1.6..5.6m)
  {
    const aMid = 3.6;
    const stairW = 4.0;
    const [fx, fz] = toWorld(aMid, 27.6);
    const footY = Math.min(ty - 1.15, baseG(fx, fz) + 0.20);
    const steps = 7;
    const stepRun = 0.36;
    const stepDrop = (ty - footY) / steps;
    for (let k = 0; k < steps; k++) {
      const eC = 25.12 + (k + 0.5) * stepRun;
      const topY = ty - (k + 1) * stepDrop + 0.03;
      const locG = footY - 1.4;
      const sh = Math.max(0.55, topY - locG);
      m.lbox(stepRun + 0.08, sh, stairW, aMid, topY - sh * 0.5, eC, k % 2 === 0 ? P.concreteLight : P.limestone, 3);
      for (const s of [-1, 1]) {
        const ch = sh + 0.32;
        m.lbox(stepRun + 0.10, ch, 0.34, aMid + s * (stairW * 0.5 + 0.17), topY + 0.32 - ch * 0.5, eC, P.concrete, 4);
      }
    }
    for (const s of [-1, 1]) {
      const aSide = aMid + s * (stairW * 0.5 + 0.17);
      addPicketRail(m, aSide, ty + 0.18, 25.08, aSide, footY + 0.18, 25.12 + steps * stepRun, 0.96, 0.75);
    }
  }

  // E) Extended Taste of India Storefront Facade (replacing former The Pint completely!)
  //    1) Main Entrance Bay along recessed wall e9 (along = 12.1..29.2m, east = 20.32m)
  {
    const eWall = 20.32;
    // Deep burgundy architectural fascia & pilaster surround spanning full 17.0m of e9
    m.lbox(0.42, 0.95, 17.0, 20.65, ty + 3.45, eWall + 0.16, P.burgundy, 3);
    m.lbox(0.48, 0.14, 17.2, 20.65, ty + 3.96, eWall + 0.18, P.goldTrim, 3);
    m.lbox(0.48, 0.12, 17.2, 20.65, ty + 2.94, eWall + 0.18, P.goldTrim, 3);
    // Ground-floor dark brick/burgundy wainscot bulkhead + warm glowing dining bays
    m.lbox(0.36, 0.78, 17.0, 20.65, ty + 0.39, eWall + 0.14, P.burgundyDark, 3);
    // Recessed Main Entrance Double Doors centered at along = 22.7m (matching OSM Taste of India door!)
    m.lbox(0.32, 2.75, 2.85, 22.7, ty + 1.38, eWall + 0.12, P.iron, 4);
    glow.lbox(0.10, 2.38, 2.35, 22.7, ty + 1.32, eWall + 0.29, '#e6be78');
    m.lbox(0.12, 2.55, 0.10, 22.7, ty + 1.30, eWall + 0.34, P.iron, 4); // center door mullion
    for (const s of [-0.18, 0.18]) {
      m.lbox(0.10, 0.62, 0.06, 22.7 + s, ty + 1.16, eWall + 0.38, P.gold, 2); // brass door handles
    }
    // Flanking illuminated Taste of India dining windows north & south of main entrance
    for (const [wAlong, wLen] of [[14.5, 3.8], [18.9, 3.6], [26.6, 3.8]]) {
      m.lbox(0.28, 2.15, wLen, wAlong, ty + 1.85, eWall + 0.10, P.iron, 4);
      glow.lbox(0.10, 1.92, wLen - 0.24, wAlong, ty + 1.85, eWall + 0.26, '#e2b974');
      m.lbox(0.12, 2.10, 0.08, wAlong, ty + 1.85, eWall + 0.30, P.iron, 4);
    }
    // Pitched burgundy & gold striped architectural awning running full length of e9
    m.lbox(1.55, 0.14, 16.8, 20.65, ty + 2.76, eWall + 0.92, P.burgundy, 3, 0, -0.34);
    m.lbox(0.12, 0.26, 16.8, 20.65, ty + 2.40, eWall + 1.62, P.goldTrim, 3);
    // Warm gooseneck sign lamps along fascia
    for (const la of [14.0, 17.5, 21.0, 24.4, 27.4]) {
      m.lbox(0.55, 0.06, 0.06, la, ty + 4.02, eWall + 0.56, P.iron, 4);
      glow.lsphere(0.10, la, ty + 3.92, eWall + 0.78, '#ffe6b0', 5);
    }
    // Crisp main sign centered over the main entrance (facing +east: localYaw = +PI/2)
    signs.addQuad(6.8, 0.92, 22.7, ty + 3.45, eWall + 0.40, 0, 0.5, 1, 1, Math.PI * 0.5);
    // Potted greenery + A-frame lunch buffet board flanking main doors
    for (const pa of [20.9, 24.5]) {
      m.lbox(0.62, 0.62, 0.62, pa, ty + 0.31, eWall + 0.75, P.planterStone, 3);
      m.lcyl(0.36, 0.24, 0.72, 7, pa, ty + 0.94, eWall + 0.75, P.foliage, 3);
    }
  }

  //    2) Extended North Corner Wing along e11 (along = 0.2..11.7m, east = 22.42m — replaces old The Pint!)
  {
    const eWall = 22.42;
    m.lbox(0.42, 0.95, 11.6, 5.95, ty + 3.45, eWall + 0.16, P.burgundy, 3);
    m.lbox(0.48, 0.14, 11.8, 5.95, ty + 3.96, eWall + 0.18, P.goldTrim, 3);
    m.lbox(0.48, 0.12, 11.8, 5.95, ty + 2.94, eWall + 0.18, P.goldTrim, 3);
    m.lbox(0.36, 0.78, 11.6, 5.95, ty + 0.39, eWall + 0.14, P.burgundyDark, 3);
    // 3 large illuminated Taste of India dining-room bays extending all the way to the State St corner
    for (const wAlong of [2.1, 5.95, 9.8]) {
      m.lbox(0.28, 2.15, 3.25, wAlong, ty + 1.85, eWall + 0.10, P.iron, 4);
      glow.lbox(0.10, 1.92, 3.00, wAlong, ty + 1.85, eWall + 0.26, '#e2b974');
      m.lbox(0.12, 2.10, 0.08, wAlong, ty + 1.85, eWall + 0.30, P.iron, 4);
    }
    // Continuous burgundy awning & gooseneck lamps on the extended wing
    m.lbox(1.50, 0.14, 11.4, 5.95, ty + 2.76, eWall + 0.90, P.burgundy, 3, 0, -0.34);
    m.lbox(0.12, 0.26, 11.4, 5.95, ty + 2.40, eWall + 1.58, P.goldTrim, 3);
    for (const la of [2.4, 5.95, 9.5]) {
      m.lbox(0.55, 0.06, 0.06, la, ty + 4.02, eWall + 0.56, P.iron, 4);
      glow.lsphere(0.10, la, ty + 3.92, eWall + 0.78, '#ffe6b0', 5);
    }
    // Secondary matching Taste of India fascia sign on the extended NE wing
    signs.addQuad(5.8, 0.88, 5.95, ty + 3.45, eWall + 0.40, 0, 0.5, 1, 1, Math.PI * 0.5);
  }

  // ============================================================================
  // 2. TASTE OF INDIA CORNER OUTDOOR PATIO / SEATING AREA
  //    Wraps cleanly around the North State St corner (e0: along = -5.8..0.0m,
  //    east = 10.4..25.1m) with raised paver terrace, perimeter black iron fence,
  //    north sidewalk steps, dining tables, burgundy umbrellas & warm string lights!
  // ============================================================================
  {
    const pEast0 = 10.4, pEast1 = 25.1;
    const pAlong0 = -5.8, pAlong1 = 0.1;
    const pEastMid = (pEast0 + pEast1) * 0.5;
    const pAlongMid = (pAlong0 + pAlong1) * 0.5;
    const pW = pEast1 - pEast0;
    const pL = pAlong1 - pAlong0;

    // Solid concrete retaining base under patio anchored downward from ty
    const [pcx, pcz] = toWorld(pAlong0, pEast1);
    const [plx, plz] = toWorld(pAlong0, pEast0);
    const pMinG = Math.min(baseG(pcx, pcz), baseG(plx, plz)) - 1.6;
    const pH = Math.max(0.9, ty - pMinG);
    m.lbox(pW, pH, pL, pAlongMid, ty - pH * 0.5, pEastMid, P.concrete, 4);
    // Warm brick-terracotta paver surface + limestone perimeter coping
    m.lbox(pW + 0.16, 0.18, pL + 0.16, pAlongMid, ty - 0.08, pEastMid, P.limestone, 3);
    m.lbox(pW - 0.65, 0.06, pL - 0.65, pAlongMid, ty + 0.02, pEastMid, P.paverWarm, 3);

    // Brick veneer on north & east exposed retaining walls
    const venH = Math.max(0.6, ty - pMinG - 0.6);
    m.lbox(pW + 0.06, venH, 0.24, pAlong0 - 0.06, ty - venH * 0.5 - 0.14, pEastMid, P.brickDark, 1);
    m.lbox(0.24, venH, pL + 0.06, pAlongMid, ty - venH * 0.5 - 0.14, pEast1 + 0.06, P.brickDark, 1);

    // Decorative corner stone-capped patio fence piers & wrought-iron perimeter fence (opening at east = 15.8..19.2 for north steps!)
    const pierPts = [
      [pAlong0 + 0.18, pEast0 + 0.18],
      [pAlong0 + 0.18, 15.6],
      [pAlong0 + 0.18, 19.4],
      [pAlong0 + 0.18, pEast1 - 0.18],
      [0.0, pEast0 + 0.18],
    ];
    for (const [pa, pe] of pierPts) {
      m.lbox(0.46, 1.18, 0.46, pa, ty + 0.59, pe, P.brickWarm, 1);
      m.lbox(0.56, 0.12, 0.56, pa, ty + 1.22, pe, P.limestone, 3);
    }
    addPicketRail(m, pAlong0 + 0.18, ty, pEast0 + 0.18, pAlong0 + 0.18, ty, 15.6, 1.04, 0.95);
    addPicketRail(m, pAlong0 + 0.18, ty, 19.4, pAlong0 + 0.18, ty, pEast1 - 0.18, 1.04, 0.95);
    addPicketRail(m, pAlong0 + 0.18, ty, pEast1 - 0.18, 0.0, ty, pEast1 - 0.18, 1.04, 0.95);
    addPicketRail(m, pAlong0 + 0.18, ty, pEast0 + 0.18, 0.0, ty, pEast0 + 0.18, 1.04, 0.95);

    // North sidewalk entry steps descending from patio (along = -5.8..-8.0, east = 15.8..19.2)
    const [nfX, nfZ] = toWorld(-8.1, 17.5);
    const nFootY = Math.min(ty - 0.70, baseG(nfX, nfZ) + 0.18);
    const nSteps = 5;
    const nRun = 0.42;
    const nDrop = (ty - nFootY) / nSteps;
    for (let k = 0; k < nSteps; k++) {
      const aC = pAlong0 - (k + 0.5) * nRun;
      const topY = ty - (k + 1) * nDrop + 0.03;
      const sh = Math.max(0.5, topY - (nFootY - 1.2));
      m.lbox(3.4, sh, nRun + 0.08, aC, topY - sh * 0.5, 17.5, k % 2 === 0 ? P.concreteLight : P.limestone, 3);
    }
    for (const eSide of [15.75, 19.25]) {
      addPicketRail(m, pAlong0, ty + 0.06, eSide, pAlong0 - nSteps * nRun, nFootY + 0.06, eSide, 0.94, 0.75);
    }

    // Wrap Taste of India burgundy fascia, glowing windows, awning & sign around North State St wall (e0, along = 0.0)
    m.lbox(12.2, 0.95, 0.42, -0.16, ty + 3.45, 16.5, P.burgundy, 3);
    m.lbox(12.4, 0.14, 0.48, -0.18, ty + 3.96, 16.5, P.goldTrim, 3);
    m.lbox(12.4, 0.12, 0.48, -0.18, ty + 2.94, 16.5, P.goldTrim, 3);
    m.lbox(12.0, 0.14, 1.45, -0.86, ty + 2.76, 16.5, P.burgundy, 3, -0.34, 0);
    m.lbox(12.0, 0.24, 0.12, -1.52, ty + 2.40, 16.5, P.goldTrim, 3);
    for (const we of [12.5, 16.5, 20.5]) {
      m.lbox(3.2, 2.15, 0.28, -0.10, ty + 1.85, we, P.iron, 4);
      glow.lbox(2.96, 1.92, 0.10, -0.26, ty + 1.85, we, '#e2b974');
    }
    // Facing -along (North toward State St): localYaw = Math.PI
    signs.addQuad(6.2, 0.88, -0.40, ty + 3.45, 16.5, 0, 0.5, 1, 1, Math.PI);

    // 5 outdoor dining tables + chairs + 3 burgundy/gold umbrellas on the patio
    addPatioTableSet(m, -2.8, ty + 0.04, 12.6, true);
    addPatioTableSet(m, -3.2, ty + 0.04, 15.0, false);
    addPatioTableSet(m, -2.8, ty + 0.04, 20.2, true);
    addPatioTableSet(m, -3.4, ty + 0.04, 23.0, false);
    addPatioTableSet(m, -0.8, ty + 0.04, 23.2, true);

    // Lush corner planters inside patio railing
    for (const [pa, pe] of [[-4.8, 11.2], [-4.8, 24.1], [-0.9, 11.2]]) {
      m.lbox(0.75, 0.65, 0.75, pa, ty + 0.34, pe, P.planterStone, 3);
      m.lcyl(0.45, 0.28, 0.78, 7, pa, ty + 1.02, pe, P.foliageLight, 3);
    }

    // Overhead warm patio string lights on dark iron corner poles
    const postPts = [[-5.5, 10.6], [-5.5, 17.5], [-5.5, 24.8]];
    for (const [pa, pe] of postPts) {
      m.lcyl(0.045, 0.055, 3.25, 6, pa, ty + 1.62, pe, P.iron, 4);
    }
    const strands = [
      [-5.5, ty + 3.15, 10.6, -0.3, ty + 3.35, 14.0],
      [-5.5, ty + 3.15, 17.5, -0.3, ty + 3.35, 21.0],
      [-5.5, ty + 3.15, 24.8, -0.3, ty + 3.35, 17.5],
      [-5.5, ty + 3.15, 10.6, -5.5, ty + 3.15, 24.8],
    ];
    for (const [a1, y1, e1, a2, y2, e2] of strands) {
      m.wire(a1, y1, e1, a2, y2, e2, 0.018, P.iron);
      for (let b = 1; b <= 5; b++) {
        const f = b / 6;
        const sag = 0.22 * 4 * f * (1 - f);
        glow.lsphere(0.075, a1 + (a2 - a1) * f, y1 + (y2 - y1) * f - sag - 0.06, e1 + (e2 - e1) * f, '#ffe29c', 5);
      }
    }
  }

  // ============================================================================
  // 3. STATE STREET TOWERS MULTI-LEVEL CONCRETE PARKING GARAGE
  //    Replaces sloped surface parking lot area[1152] directly behind building
  //    (along = 4.5..78.5m, east = -22.5..-0.8m): 3 concrete parking decks,
  //    open ventilated spandrel bays, internal ramp, rooftop parking + light
  //    poles + cars, corner stair core & north/south vehicle entry portals!
  // ============================================================================
  {
    const gA0 = 4.5, gA1 = 78.5; // 74.0m long behind State Street Towers
    const gE0 = -22.5, gE1 = -0.8; // 21.7m wide (standard 2-bay + central aisle parking structure)
    const gAMid = (gA0 + gA1) * 0.5;
    const gEMid = (gE0 + gE1) * 0.5;
    const gLen = gA1 - gA0;
    const gWid = gE1 - gE0;

    // Sample terrain perimeter so solid lower concrete plinth never floats on the hillside
    let gMinG = Infinity;
    for (const a of [gA0, gAMid, gA1]) {
      for (const e of [gE0, gEMid, gE1]) {
        const [wx, wz] = toWorld(a, e);
        gMinG = Math.min(gMinG, baseG(wx, wz));
      }
    }
    const baseFloor = gMinG - 2.4;

    // 3 stacked parking deck levels: Level 1 (-21.1m), Level 2 (-17.6m), Level 3 Rooftop (-14.1m)
    const levelYs = [-21.1, -17.6, -14.1];
    const deckH = 3.5;

    // Solid ground-level concrete plinth & dark asphalt ground deck floor
    const plinthH = Math.max(1.2, levelYs[0] - baseFloor);
    m.lbox(gWid, plinthH, gLen, gAMid, levelYs[0] - plinthH * 0.5, gEMid, P.concreteDark, 4);
    m.lbox(gWid - 0.6, 0.14, gLen - 0.6, gAMid, levelYs[0] + 0.05, gEMid, P.asphalt, 4);

    // Structural slabs for Level 2 & Level 3 (rooftop)
    for (let li = 1; li < levelYs.length; li++) {
      const ly = levelYs[li];
      m.lbox(gWid, 0.36, gLen, gAMid, ly - 0.18, gEMid, P.concreteDeck, 4);
      // Interior bright fluorescent strip lights underneath Levels 2 & 3 (visible through open garage bays!)
      for (let a = gA0 + 6; a <= gA1 - 6; a += 9.5) {
        glow.lbox(0.24, 0.08, 3.6, a, ly - 0.40, gEMid, '#eef6ff');
      }
    }

    // Perimeter precast concrete spandrel parapet beams on ALL 3 levels (leaving wide north & south vehicle portals on Level 1!)
    for (let li = 0; li < levelYs.length; li++) {
      const ly = levelYs[li];
      const spH = li === 2 ? 1.24 : 1.12;
      const isGround = li === 0;

      // West facade spandrel (facing University Terrace / hill road) + East facade spandrel (facing back of State Street Towers)
      for (const eFace of [gE0 + 0.22, gE1 - 0.22]) {
        m.lbox(0.42, spH, gLen, gAMid, ly + spH * 0.5, eFace, P.concretePrecast, 4);
        m.lbox(0.52, 0.14, gLen + 0.1, gAMid, ly + spH + 0.06, eFace, P.concreteLight, 3);
        // Horizontal architectural reveal groove band
        m.lbox(0.46, 0.10, gLen, gAMid, ly + spH * 0.52, eFace, P.concreteDark, 4);
      }

      // North & South end spandrels (Level 1 has a wide 8.6m centered vehicle entrance portal!)
      for (const aFace of [gA0 + 0.22, gA1 - 0.22]) {
        if (isGround) {
          // Flanking brick-accented portal piers leaving clear 8.6m center drive opening (east = -15.9..-7.3)
          m.lbox(6.4, deckH, 0.52, aFace, ly + deckH * 0.5, gE0 + 3.2, P.concretePrecast, 4);
          m.lbox(6.4, deckH, 0.52, aFace, ly + deckH * 0.5, gE1 - 3.2, P.concretePrecast, 4);
          // Warm red-brick entry portal columns flanking the vehicle opening
          m.lbox(0.95, deckH + 0.2, 0.85, aFace, ly + deckH * 0.5, gEMid - 4.5, P.brickWarm, 1);
          m.lbox(0.95, deckH + 0.2, 0.85, aFace, ly + deckH * 0.5, gEMid + 4.5, P.brickWarm, 1);
          // Overhead entry lintel header beam + hanging yellow/black clearance bar
          m.lbox(9.6, 0.72, 0.58, aFace, ly + deckH - 0.36, gEMid, P.concrete, 4);
          m.lbox(7.8, 0.24, 0.16, aFace + (aFace < gAMid ? -0.35 : 0.35), ly + 2.52, gEMid, P.cautionYellow, 0);
          const signDir = aFace < gAMid ? Math.PI : 0;
          const signOff = aFace < gAMid ? -0.46 : 0.46;
          // Blue P garage sign + CLEARANCE 7'-0" header bar
          signs.addQuad(2.2, 1.15, aFace + signOff, ly + deckH + 0.45, gEMid - 5.2, 0, 0, 0.5, 0.5, signDir);
          signs.addQuad(3.2, 0.52, aFace + signOff, ly + 2.52, gEMid, 0.5, 0, 1, 0.5, signDir);
        } else {
          m.lbox(gWid, spH, 0.42, aFace, ly + spH * 0.5, gEMid, P.concretePrecast, 4);
          m.lbox(gWid + 0.1, 0.14, 0.52, aFace, ly + spH + 0.06, gEMid, P.concreteLight, 3);
        }
      }

      // Galvanized top tubular safety cable/rail along open rooftop parapet
      if (li === 2) {
        addPicketRail(m, gA0 + 0.22, ly + spH + 0.12, gE0 + 0.22, gA1 - 0.22, ly + spH + 0.12, gE0 + 0.22, 0.42, 2.8);
        addPicketRail(m, gA0 + 0.22, ly + spH + 0.12, gE1 - 0.22, gA1 - 0.22, ly + spH + 0.12, gE1 - 0.22, 0.42, 2.8);
        addPicketRail(m, gA0 + 0.22, ly + spH + 0.12, gE0 + 0.22, gA0 + 0.22, ly + spH + 0.12, gE1 - 0.22, 0.42, 2.8);
        addPicketRail(m, gA1 - 0.22, ly + spH + 0.12, gE0 + 0.22, gA1 - 0.22, ly + spH + 0.12, gE1 - 0.22, 0.42, 2.8);
      }
    }

    // Heavy structural concrete columns along perimeter & interior bays (11 column lines every 7.4m)
    const totalStructH = (levelYs[2] + 1.32) - levelYs[0];
    for (let i = 0; i <= 10; i++) {
      const ca = gA0 + 0.35 + (i / 10) * (gLen - 0.70);
      for (const ce of [gE0 + 0.32, gE1 - 0.32]) {
        m.lbox(0.68, totalStructH, 0.68, ca, levelYs[0] + totalStructH * 0.5, ce, P.concrete, 4);
      }
      // Interior support columns flanking the central drive aisle (up to underside of Level 3)
      if (i > 0 && i < 10) {
        const innerH = levelYs[2] - levelYs[0];
        for (const ce of [gEMid - 4.4, gEMid + 4.4]) {
          m.lbox(0.55, innerH, 0.55, ca, levelYs[0] + innerH * 0.5, ce, P.concreteDark, 4);
        }
      }
    }

    // Internal sloped concrete vehicle ramps visible between Level 1 -> Level 2 -> Level 3 along east inner bay
    for (let li = 0; li < 2; li++) {
      const yA = levelYs[li];
      const yB = levelYs[li + 1];
      const rA = li === 0 ? 28.0 : 52.0;
      const rLen = 19.0;
      const rPitch = Math.atan2(yB - yA, rLen);
      m.lbox(4.8, 0.34, Math.hypot(rLen, yB - yA), rA, (yA + yB) * 0.5 - 0.10, gE1 - 3.6, P.concreteDeck, 4, -rPitch, 0);
    }

    // Brick-and-concrete enclosed Stair / Elevator Core Tower at NE corner (connecting to State Street Towers!)
    {
      const stA = gA0 + 4.2, stE = gE1 - 2.6;
      const stTop = levelYs[2] + 3.65;
      const stH = stTop - levelYs[0];
      m.lbox(5.0, stH, 5.4, stA, levelYs[0] + stH * 0.5, stE, P.brickWarm, 1);
      m.lbox(5.3, 0.34, 5.7, stA, stTop + 0.16, stE, P.limestone, 3);
      // Tall vertical glazed stairwell curtain window facing north toward State St driveway
      m.lbox(2.1, stH - 1.8, 0.22, stA - 2.68, levelYs[0] + stH * 0.5, stE, P.iron, 4);
      glow.lbox(1.8, stH - 2.1, 0.14, stA - 2.74, levelYs[0] + stH * 0.5, stE, '#ffe0a3');
    }

    // Rooftop Deck Markings, Wheel Stops, Light Poles & Parked Cars (Level 3 = -14.1m) + Covered Level 2 Cars!
    const roofY = levelYs[2];
    // Yellow double center drive-aisle stripes on rooftop deck
    for (const de of [-0.14, 0.14]) {
      m.lbox(0.11, 0.03, gLen - 9.0, gAMid + 1.5, roofY + 0.02, gEMid + de, P.stripeYellow, 0);
    }
    // Crisp white perpendicular parking stall stripes & concrete wheel stops on both west & east rows of rooftop deck
    const stallStep = 3.1;
    let carIdx = 0;
    for (let a = gA0 + 9.5; a <= gA1 - 4.5; a += stallStep) {
      // West row stalls (east = gE0 + 0.8 .. gE0 + 5.8) & East row stalls (east = gE1 - 5.8 .. gE1 - 0.8)
      for (const [eStart, eEnd, noseDir] of [[gE0 + 0.8, gE0 + 5.8, -1], [gE1 - 5.8, gE1 - 0.8, 1]]) {
        const eMid = (eStart + eEnd) * 0.5;
        m.lbox(5.0, 0.03, 0.11, a, roofY + 0.02, eMid, P.stripeWhite, 0);
        // Concrete wheel stop near outer wall
        const wsE = noseDir < 0 ? gE0 + 1.55 : gE1 - 1.55;
        m.lbox(0.20, 0.14, 1.75, a + stallStep * 0.5, roofY + 0.07, wsE, P.concreteLight, 3);
        // Deterministic realistic parked cars on ~45% of rooftop stalls & ~35% of covered Level 2 stalls
        const hVal = Math.abs(Math.sin(a * 12.9898 + eMid * 78.233)) % 1;
        if (a + stallStep <= gA1 - 4.5) {
          if (hVal < 0.42) {
            addGarageCar(m, a + stallStep * 0.5, roofY, eMid, noseDir, carIdx++);
          }
          if (hVal > 0.62 && a > gA0 + 12) {
            addGarageCar(m, a + stallStep * 0.5, levelYs[1], eMid, noseDir, carIdx + 3);
          }
        }
      }
    }

    // 4 tall twin-head parking deck LED light poles along the rooftop perimeter
    for (const pa of [16, 36, 56, 72]) {
      for (const pe of [gE0 + 0.65, gE1 - 0.65]) {
        const inward = pe < gEMid ? 1 : -1;
        m.lcyl(0.08, 0.11, 5.4, 6, pa, roofY + 3.85, pe, P.iron, 4);
        m.lbox(1.1, 0.10, 0.24, pa, roofY + 6.52, pe + inward * 0.5, P.iron, 4);
        glow.lbox(0.65, 0.08, 0.20, pa, roofY + 6.44, pe + inward * 0.72, '#fff0cc');
      }
    }

    // Smooth north driveway approach ramp connecting State St driveway (along = 0..4.5m) into Level 1 garage portal!
    {
      const [naX, naZ] = toWorld(0.5, gEMid);
      const nApproachY = baseG(naX, naZ) + 0.18;
      const aPitch = Math.atan2(levelYs[0] - nApproachY, 4.2);
      m.lbox(9.4, 0.26, 4.6, 2.4, (nApproachY + levelYs[0]) * 0.5 - 0.06, gEMid, P.asphalt, 4, -aPitch, 0);
    }
  }

  const structMesh = m.build(material, 'State Street Towers Terrace, Patio & Garage', true);
  if (structMesh) group.add(structMesh);
  const glowMesh = glow.build(glowList, 'State Street Towers Warm Lighting');
  if (glowMesh) group.add(glowMesh);
  const signMesh = signs.build(glowList, 'State Street Towers Signage');
  if (signMesh) group.add(signMesh);

  scene.add(group);
  return {
    group,
    x: 748,
    z: 755,
    radius: 260,
    update(camera, tier = 1, evening = 0.8) {
      const dist = camera ? Math.hypot(camera.position.x - 748, camera.position.z - 755) : 0;
      const maxDist = tier === 0 ? 340 : tier === 1 ? 560 : 880;
      group.visible = dist < maxDist;
      const nightFactor = clamp(1 - (typeof evening === 'number' ? evening : 0.8), 0, 1);
      for (const g of glowList) {
        g.mat.emissiveIntensity = g.day + (g.night - g.day) * nightFactor;
      }
    },
    dispose() {
      signs.tex.dispose();
      signs.mat.dispose();
    },
  };
}
