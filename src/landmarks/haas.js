import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

export const HAAS_ID = 117147168;
export const HAAS_HEIGHT = 16.5;

// Felix Haas Hall (1909 Memorial Gymnasium, 250 N. University St.):
// Famous for its 17 Memorial Steps commemorating the 1903 Purdue train wreck,
// steep terracotta-brown hipped roof with central skylight monitor, banked
// concrete/limestone retaining planter across the east sidewalk, and the
// continuous diagonal plaza walkway linking University St -> CL50 / MATH.
export const haasLandmark = [
  'Felix Haas Hall',
  'Haas (Felix) Hall (HAAS)',
  -214.0,
  196.4,
  [-184.5, 187.0, 0.14],
  '250 N. University St.',
  [-188.5, 196.2],
  [-196.0, 196.2],
];

// Missing OSM diagonal walkway segment extending way 722181636 straight through
// Haas East Plaza into way 500816187 (toward MATH / CL50 / Pierce Hall).
export const HAAS_DIAGONAL_ROAD = [
  'footway',
  '',
  2.8,
  [[-188.5, 182.1], [-175.9, 199.9]],
];

export function isHaasPlazaTreeExclusion(x, z) {
  // Keep procedural grass trees off the extended diagonal path, Haas East Steps
  // plaza, and the banked concrete/limestone retaining planter across the sidewalk.
  if (x > -192.5 && x < -175.0 && z > 180.5 && z < 210.5) return true;
  return false;
}

const P = {
  brick: '#8d5343',
  brickDeep: '#764336',
  brickWarm: '#9b5c4b',
  limestone: '#cbc0ac',
  limestoneLight: '#dbd2c1',
  limestoneShade: '#ada28f',
  roofBrown: '#725042',
  roofRidge: '#573d32',
  slateDark: '#3f454b',
  concrete: '#b2afa7',
  concreteBank: '#a6a298',
  concreteDark: '#8b877f',
  bronze: '#2c2724',
  mullion: '#2c3238',
  glassCool: '#496170',
  glassMid: '#587484',
  glassWarmA: '#dfa95e',
  glassWarmB: '#ecc47e',
  glow: '#f4d28c',
  mulch: '#4a3b30',
  shrubA: '#3e5932',
  shrubB: '#4e6c3d',
  grassBerm: '#557341',
};

function addPrism(m, worldPts, ox, oz, yBot, yTop, color, finish = 0) {
  const shape = new T.Shape(worldPts.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz))));
  const geo = new T.ExtrudeGeometry(shape, { depth: yTop - yBot, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, yBot, 0);
  m.add(geo, color, finish);
}

// 4-sided hipped roof prism (exact trapezoid hip slopes, watertight outward normals)
function addHippedRoof(m, cx, cz, width, depth, eaveY, rise, roofColor, ridgeColor, trimColor) {
  const oh = 0.55;
  const hw = width * 0.5 + oh;
  const hd = depth * 0.5 + oh;
  const inset = Math.min(hw, hd) * 0.88;
  const rw = Math.max(0.25, hw - inset);
  const rd = Math.max(0.25, hd - inset);
  const peakY = eaveY + rise;

  // Cornice overhang soffit & gutter fascia
  m.box(hw * 2, 0.24, hd * 2, cx, eaveY - 0.08, cz, trimColor, 3);

  const b0 = [cx - hw, eaveY, cz - hd];
  const b1 = [cx + hw, eaveY, cz - hd];
  const b2 = [cx + hw, eaveY, cz + hd];
  const b3 = [cx - hw, eaveY, cz + hd];
  const t0 = [cx - rw, peakY, cz - rd];
  const t1 = [cx + rw, peakY, cz - rd];
  const t2 = [cx + rw, peakY, cz + rd];
  const t3 = [cx - rw, peakY, cz + rd];

  const pos = [];
  const pushQuad = (a, b, c, d) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  // Outward CCW slopes (N, E, S, W) + flat ridge cap
  pushQuad(b0, t0, t1, b1);
  pushQuad(b1, t1, t2, b2);
  pushQuad(b2, t2, t3, b3);
  pushQuad(b3, t3, t0, b0);
  pushQuad(t0, t3, t2, t1);

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  m.add(geo, roofColor, 2);

  // Subtle ridge crest trim
  m.box(rw * 2 + 0.22, 0.16, rd * 2 + 0.22, cx, peakY + 0.05, cz, ridgeColor, 2);
}

// Historic red-brick facade bay with limestone lintel, sill, and multi-pane window
function addHistoricWindow(m, x, y, z, w, h, yaw, warm) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const tx = (lx, lz) => x + lx * c + lz * s;
  const tz = (lx, lz) => z - lx * s + lz * c;
  // Limestone sill & flat-arch lintel with keystone
  m.box(w + 0.28, 0.16, 0.22, tx(0, 0.08), y - h * 0.5 - 0.09, tz(0, 0.08), P.limestoneLight, 3, yaw);
  m.box(w + 0.24, 0.24, 0.20, tx(0, 0.07), y + h * 0.5 + 0.13, tz(0, 0.07), P.limestone, 3, yaw);
  m.box(0.24, 0.34, 0.24, tx(0, 0.10), y + h * 0.5 + 0.15, tz(0, 0.10), P.limestoneLight, 3, yaw);
  // Dark window frame + glass pane
  m.box(w + 0.08, h + 0.08, 0.10, tx(0, 0.02), y, tz(0, 0.02), P.mullion, 0, yaw);
  const glassCol = warm ? (Math.round(x + z) % 2 === 0 ? P.glassWarmA : P.glassWarmB) : P.glassCool;
  const pane = new T.PlaneGeometry(w - 0.08, h - 0.08).rotateY(yaw).translate(tx(0, 0.085), y, tz(0, 0.085));
  m.add(pane, glassCol, warm ? 5 : 6);
  // Crisp historic mullion crossbars
  m.box(w - 0.06, 0.06, 0.06, tx(0, 0.095), y + h * 0.14, tz(0, 0.095), P.limestoneLight, 3, yaw);
  m.box(0.06, h - 0.06, 0.06, tx(0, 0.095), y, tz(0, 0.095), P.limestoneLight, 3, yaw);
}

// Terrain-conformed concrete strip between two world points (subdivided to hug grade cleanly)
function addConcreteWalkStrip(m, ox, oz, groundAt, a, b, width, yLift, color) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const tx = dx / len, tz = dz / len;
  const rx = -tz, rz = tx;
  const hw = width * 0.5;
  const steps = Math.max(2, Math.ceil(len / 2.2));
  const pos = [];

  const pt = (d, side) => {
    const wx = a[0] + tx * d + rx * (side * hw);
    const wz = a[1] + tz * d + rz * (side * hw);
    return [wx - ox, groundAt(wx, wz) + yLift, wz - oz];
  };

  for (let i = 0; i < steps; i++) {
    const d0 = (len * i) / steps;
    const d1 = (len * (i + 1)) / steps;
    const aL = pt(d0, -1), aR = pt(d0, 1), bL = pt(d1, -1), bR = pt(d1, 1);
    // Upward (+Y) CCW winding
    pos.push(...aL, ...bR, ...bL, ...aL, ...aR, ...bR);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  m.add(geo, color, 4);
}

// Battered / banked sloped-face polygonal retaining structure (outer foot -> inset top coping!)
function addBankedPlanter(m, ox, oz, baseY, outerPts, innerPts, height, wallColor, capColor, fillColor) {
  const n = outerPts.length;
  const pos = [];
  const pushQuad = (a, b, c, d) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  // Verify winding so sloped outer cheeks face outward
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = outerPts[i];
    const [x1, z1] = outerPts[(i + 1) % n];
    area += x0 * z1 - x1 * z0;
  }
  const oPts = area > 0 ? outerPts : [...outerPts].reverse();
  const iPts = area > 0 ? innerPts : [...innerPts].reverse();

  // Sloped battered concrete/stone bank faces (rising from baseY - 0.35 to baseY + height)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const bA = [oPts[i][0] - ox, baseY - 0.35, oPts[i][1] - oz];
    const bB = [oPts[j][0] - ox, baseY - 0.35, oPts[j][1] - oz];
    const tA = [iPts[i][0] - ox, baseY + height, iPts[i][1] - oz];
    const tB = [iPts[j][0] - ox, baseY + height, iPts[j][1] - oz];
    pushQuad(bA, tA, tB, bB);
  }
  const bankGeo = new T.BufferGeometry();
  bankGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  bankGeo.computeVertexNormals();
  m.add(bankGeo, wallColor, 4);

  // Overhanging cream Indiana limestone coping/seat ledge along the top rim
  addPrism(m, iPts, ox, oz, baseY + height - 0.02, baseY + height + 0.11, capColor, 3);
  // Recessed dark mulch soil bed sitting cleanly inside the coping rim
  const cx = iPts.reduce((s, p) => s + p[0], 0) / n;
  const cz = iPts.reduce((s, p) => s + p[1], 0) / n;
  const mulchPts = iPts.map(([px, pz]) => [cx + (px - cx) * 0.78, cz + (pz - cz) * 0.78]);
  addPrism(m, mulchPts, ox, oz, baseY + height + 0.04, baseY + height + 0.13, fillColor, 0);
}

function createHaasSign(scene, b) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d8d0be';
  ctx.fillRect(0, 0, 768, 128);
  ctx.strokeStyle = '#9c927f';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 756, 116);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#322a22';
  ctx.font = '700 48px Georgia, serif';
  ctx.fillText('FELIX HAAS HALL', 384, 52);
  ctx.fillStyle = '#5c4e3e';
  ctx.font = '600 24px Georgia, serif';
  ctx.fillText('MEMORIAL GYMNASIUM · 1909', 384, 96);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.04 });
  const geo = new T.PlaneGeometry(5.6, 0.92).rotateY(Math.PI / 2);
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Felix Haas Hall frieze sign';
  mesh.position.set(-192.22, b.y + 7.25, 196.2);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  return mesh;
}

export function buildHaas(scene, world, material) {
  const b = world.buildings.find(item => item.id === HAAS_ID);
  if (!b) return null;

  const m = landmarkBuilder(scene, b, material);
  const groundAt = (wx, wz) => world.ground(wx, wz) - b.y;
  const baseDrop = -1.35;
  const plinthH = 1.95;
  const wallTop = 12.15;

  // -------------------------------------------------------------------------
  // 1. FELIX HAAS HALL (1909 MEMORIAL GYMNASIUM) MAIN MASSING & HIPPED ROOFS
  // -------------------------------------------------------------------------
  m.footprint(plinthH - baseDrop, P.limestoneShade, 3, baseDrop);
  m.footprint(wallTop - plinthH, P.brick, 1, plinthH);

  // Main N-S historic gymnasium hipped roof (x: -232.4..-204.0, z: 170.2..222.6)
  addHippedRoof(m, -218.2 - b.x, 196.4 - b.z, 28.4, 52.4, wallTop + 0.10, 4.35, P.roofBrown, P.roofRidge, P.limestoneLight);
  // Projecting East Memorial Entrance Wing hipped roof (x: -204.0..-193.0, z: 184.2..208.6)
  addHippedRoof(m, -198.5 - b.x, 196.4 - b.z, 11.4, 24.4, wallTop + 0.05, 3.45, P.roofBrown, P.roofRidge, P.limestoneLight);
  // Central dark slate skylight monitor matching aerial ortho
  m.box(11.0, 1.55, 10.6, -206.8 - b.x, wallTop + 3.25, 196.4 - b.z, P.slateDark, 2);
  m.box(11.3, 0.16, 10.9, -206.8 - b.x, wallTop + 4.08, 196.4 - b.z, P.limestoneShade, 3);

  // Limestone belt courses & cornice on main block and east entrance wing
  for (const [cx, cz, w, d] of [
    [-218.2 - b.x, 196.4 - b.z, 28.8, 52.8],
    [-198.5 - b.x, 196.4 - b.z, 11.4, 24.6],
  ]) {
    m.box(w, 0.24, d, cx, plinthH, cz, P.limestoneLight, 3);
    m.box(w - 0.08, 0.20, d - 0.08, cx, 6.25, cz, P.limestone, 3);
    m.box(w + 0.16, 0.36, d + 0.16, cx, wallTop - 0.18, cz, P.limestoneLight, 3);
  }

  // Rhythmic historic multi-pane windows across East, North, South, and West facades
  // East Wing east face (x = -193.05, flanking the grand Memorial Portico!)
  for (const wz of [186.8, 189.8, 202.8, 205.8]) {
    addHistoricWindow(m, -193.05 - b.x, 4.15, wz - b.z, 1.75, 2.55, Math.PI / 2, (Math.round(wz) % 3) === 0);
    addHistoricWindow(m, -193.05 - b.x, 8.75, wz - b.z, 1.75, 2.85, Math.PI / 2, (Math.round(wz) % 2) === 0);
  }
  // East Wing north & south flanks
  for (const wx of [-201.0, -196.2]) {
    addHistoricWindow(m, wx - b.x, 4.15, 184.2 - b.z, 1.8, 2.5, Math.PI, true);
    addHistoricWindow(m, wx - b.x, 8.75, 184.2 - b.z, 1.8, 2.8, Math.PI, false);
    addHistoricWindow(m, wx - b.x, 4.15, 208.55 - b.z, 1.8, 2.5, 0, false);
    addHistoricWindow(m, wx - b.x, 8.75, 208.55 - b.z, 1.8, 2.8, 0, true);
  }
  // Main block East, West, North, South historic tall bays
  for (const wz of [174.5, 179.5, 213.2, 218.2]) {
    addHistoricWindow(m, -204.0 - b.x, 4.15, wz - b.z, 1.95, 2.6, Math.PI / 2, true);
    addHistoricWindow(m, -204.0 - b.x, 8.85, wz - b.z, 1.95, 3.0, Math.PI / 2, false);
  }
  for (let i = 0; i < 8; i++) {
    const wz = 174.8 + i * 6.15;
    addHistoricWindow(m, -232.45 - b.x, 4.15, wz - b.z, 2.1, 2.6, -Math.PI / 2, i % 3 === 1);
    addHistoricWindow(m, -232.45 - b.x, 8.85, wz - b.z, 2.1, 3.0, -Math.PI / 2, i % 2 === 0);
  }
  for (let i = 0; i < 4; i++) {
    const wx = -228.0 + i * 6.5;
    addHistoricWindow(m, wx - b.x, 4.15, 170.2 - b.z, 2.1, 2.6, Math.PI, i % 2 === 0);
    addHistoricWindow(m, wx - b.x, 8.85, 170.2 - b.z, 2.1, 3.0, Math.PI, i % 3 === 0);
    addHistoricWindow(m, wx - b.x, 4.15, 222.65 - b.z, 2.1, 2.6, 0, i % 3 === 1);
    addHistoricWindow(m, wx - b.x, 8.85, 222.65 - b.z, 2.1, 3.0, 0, i % 2 === 1);
  }

  // -------------------------------------------------------------------------
  // 2. GRAND EAST ENTRANCE PORTICO & ICONIC 17 MEMORIAL STEPS
  //    (x = -193.1..-189.4, z = 191.8..200.6 — OSM way 943949881)
  // -------------------------------------------------------------------------
  const stepPlazaY = groundAt(-189.6, 196.2) + 0.288;
  const landingY = stepPlazaY + 1.68; // 11 crisp exterior risers (~15.3cm each) + 6 interior = 17 Memorial Steps!
  const doorZ = 196.2 - b.z;
  const wallX = -193.05 - b.x;

  // Grand projecting Indiana limestone entrance surround, paired pilasters & entablature
  m.box(0.85, 7.6, 7.6, wallX + 0.35, landingY + 3.6, doorZ, P.limestone, 3);
  m.box(1.05, 0.42, 8.2, wallX + 0.45, landingY + 7.45, doorZ, P.limestoneLight, 3);
  for (const dz of [-3.3, -2.25, 2.25, 3.3]) {
    m.box(0.55, 5.5, 0.52, wallX + 0.65, landingY + 2.75, doorZ + dz, P.limestoneLight, 3);
    m.box(0.68, 0.30, 0.66, wallX + 0.65, landingY + 5.45, doorZ + dz, P.limestone, 3);
  }
  // Recessed warm-lit bronze double doors & tall transom window
  m.box(0.28, 4.45, 3.85, wallX + 0.68, landingY + 2.22, doorZ, P.bronze, 2);
  for (const dz of [-0.92, 0.92]) {
    const pane = new T.PlaneGeometry(1.48, 2.55).rotateY(Math.PI / 2).translate(wallX + 0.84, landingY + 1.40, doorZ + dz);
    m.add(pane, P.glassWarmB, 5);
  }
  const transom = new T.PlaneGeometry(3.50, 1.15).rotateY(Math.PI / 2).translate(wallX + 0.84, landingY + 3.62, doorZ);
  m.add(transom, P.glassWarmA, 5);
  // Overhead portico soffit uplight strip
  m.box(0.45, 0.08, 3.6, wallX + 0.95, landingY + 4.48, doorZ, P.glow, 5);

  // Broad upper limestone entrance landing (x = -193.1..-191.55)
  const landingX0 = -193.15 - b.x;
  const landingX1 = -191.55 - b.x;
  const landingW = landingX1 - landingX0;
  m.box(landingW, landingY - baseDrop, 7.2, (landingX0 + landingX1) * 0.5, (landingY + baseDrop) * 0.5, doorZ, P.limestone, 3);
  m.box(landingW + 0.08, 0.10, 7.32, (landingX0 + landingX1) * 0.5, landingY + 0.03, doorZ, P.limestoneLight, 3);

  // 11 wide granite/limestone exterior risers descending east from landingX1 (-191.55) to plaza (-189.25)
  const stepCount = 11;
  const stairRun = 2.35;
  const treadD = stairRun / stepCount;
  const riseH = (landingY - stepPlazaY) / stepCount;
  const stairWidth = 6.5;
  for (let s = 0; s < stepCount; s++) {
    const topY = landingY - (s + 1) * riseH;
    const xFront = landingX1 + (s + 1) * treadD;
    const xBack = landingX1 + s * treadD;
    const stepH = Math.max(0.18, topY - (stepPlazaY - 0.35));
    m.box(treadD + 0.04, stepH, stairWidth, (xFront + xBack) * 0.5, topY - stepH * 0.5, doorZ, s % 2 === 0 ? P.limestoneLight : P.limestone, 3);
    // Crisp subtle nosing shadow line on each tread edge
    m.box(0.03, 0.035, stairWidth, xFront, topY - 0.02, doorZ, P.limestoneShade, 3);
  }

  // Stepped red-brick & cream-limestone cheek walls flanking the Memorial Steps + entry globe lanterns
  for (const side of [-1, 1]) {
    const cz = doorZ + side * (stairWidth * 0.5 + 0.34);
    // Upper brick cheek wall + limestone cap alongside landing
    m.box(landingW + 0.25, landingY + 0.72 - baseDrop, 0.64, (landingX0 + landingX1) * 0.5, (landingY + 0.72 + baseDrop) * 0.5, cz, P.brickDeep, 1);
    m.box(landingW + 0.34, 0.14, 0.76, (landingX0 + landingX1) * 0.5, landingY + 0.78, cz, P.limestoneLight, 3);
    // Sloped lower cheek wall stepping down alongside the 11 treads
    for (let seg = 0; seg < 3; seg++) {
      const f0 = seg / 3, f1 = (seg + 1) / 3;
      const sx0 = landingX1 + stairRun * f0;
      const sx1 = landingX1 + stairRun * f1;
      const syTop = landingY + 0.62 - (landingY - stepPlazaY) * ((f0 + f1) * 0.5);
      const sh = syTop - (stepPlazaY - 0.45);
      m.box(sx1 - sx0 + 0.04, sh, 0.62, (sx0 + sx1) * 0.5, syTop - sh * 0.5, cz, P.brick, 1);
      m.box(sx1 - sx0 + 0.10, 0.12, 0.72, (sx0 + sx1) * 0.5, syTop + 0.05, cz, P.limestoneLight, 3);
    }
    // Lower limestone pier newel post at foot of steps with glowing period bronze lantern
    const newelX = landingX1 + stairRun + 0.28;
    const newelTop = stepPlazaY + 1.02;
    m.box(0.72, newelTop - (stepPlazaY - 0.4), 0.72, newelX, (newelTop + stepPlazaY - 0.4) * 0.5, cz, P.limestone, 3);
    m.box(0.82, 0.12, 0.82, newelX, newelTop + 0.06, cz, P.limestoneLight, 3);
    // Period cast-bronze lantern base + warm glass globe
    m.add(new T.CylinderGeometry(0.08, 0.12, 0.30, 8).translate(newelX, newelTop + 0.25, cz), P.bronze, 2);
    m.add(new T.SphereGeometry(0.16, 10, 8).translate(newelX, newelTop + 0.48, cz), P.glow, 5);
  }

  // 3 sleek dark-bronze tubular handrails sloping parallel to the Memorial Steps (left, center, right)
  const railPitch = Math.atan2(landingY - stepPlazaY, stairRun);
  const railLen = Math.hypot(stairRun + 0.35, landingY - stepPlazaY);
  const railMidX = landingX1 + stairRun * 0.5;
  const railMidY = (landingY + stepPlazaY) * 0.5 + 0.90;
  for (const rOff of [-stairWidth * 0.5 + 0.18, 0, stairWidth * 0.5 - 0.18]) {
    const rz = doorZ + rOff;
    const bar = new T.CylinderGeometry(0.032, 0.032, railLen, 6)
      .rotateZ(Math.PI / 2 - railPitch)
      .translate(railMidX, railMidY, rz);
    m.add(bar, P.bronze, 2);
    // Support balusters at top, middle, and bottom of each rail
    for (const [bx, by] of [
      [landingX1 + 0.12, landingY + 0.44],
      [railMidX, (landingY + stepPlazaY) * 0.5 + 0.44],
      [landingX1 + stairRun - 0.08, stepPlazaY + 0.46],
    ]) {
      m.add(new T.CylinderGeometry(0.025, 0.025, 0.92, 6).translate(bx, by, rz), P.bronze, 2);
    }
  }

  // Curved south accessible planter terrace & shrubs right south of the steps (matching aerial x=-193..-190.2, z=200.4..206.5)
  const southTerY = groundAt(-191.5, 203.4) + 0.28;
  m.box(2.7, 0.92, 5.4, -191.7 - b.x, southTerY + 0.36, 203.4 - b.z, P.brick, 1);
  m.box(2.85, 0.12, 5.55, -191.7 - b.x, southTerY + 0.86, 203.4 - b.z, P.limestoneLight, 3);
  m.box(2.2, 0.14, 4.9, -191.7 - b.x, southTerY + 0.84, 203.4 - b.z, P.mulch, 0);
  for (const [sx, sz, sr] of [[-191.7, 201.6, 0.62], [-191.3, 203.4, 0.68], [-191.7, 205.1, 0.58]]) {
    m.add(new T.IcosahedronGeometry(sr, 1).scale(1.0, 0.78, 1.0).translate(sx - b.x, southTerY + 1.18, sz - b.z), P.shrubA, 0);
  }

  // -------------------------------------------------------------------------
  // 3. CONTINUOUS HAAS EAST CONCRETE PLAZA + EXTENDED DIAGONAL WALKWAY
  //    Extends way 722181636 straight through (-188.5, 182.1) -> (-175.9, 199.9)
  //    into way 500816187 (toward MATH / CL50 / Pierce Hall)!
  // -------------------------------------------------------------------------
  // Wide concrete throat plaza in front of Haas Hall's East Steps (eliminating grass gaps)
  const plazaQuad = [
    [-191.4, 182.0],
    [-186.2, 182.0],
    [-185.4, 198.2],
    [-186.4, 207.8],
    [-190.6, 207.8],
    [-190.4, 196.2],
  ];
  const plazaY = groundAt(-188.6, 195.0) + 0.291;
  addPrism(m, plazaQuad, b.x, b.z, plazaY - 0.22, plazaY, P.concrete, 4);

  // Extended diagonal concrete walkway straight through from (-188.5, 182.1) SE to (-175.9, 199.9)
  addConcreteWalkStrip(m, b.x, b.z, groundAt, [-189.2, 181.2], [-175.1, 200.9], 2.95, 0.292, P.concrete);
  // Smooth junction flare linking the diagonal walk cleanly into the east-west steps path (-188.6, 196.3 -> -173.7, 197.5)
  addConcreteWalkStrip(m, b.x, b.z, groundAt, [-186.5, 196.3], [-174.5, 197.4], 2.70, 0.290, P.concrete);

  // -------------------------------------------------------------------------
  // 4. "LITTLE BANKED THINGIE" ACROSS THE SIDEWALK FROM HAAS HALL STEPS
  //    (a) Sloped/banked concrete & limestone-capped retaining planter structure
  //        matching OSM way 943949912 (-185.8..-182.8, z=198.6..209.5) + bike alcove
  //    (b) Raised oval landscaped berm across the plaza NE of steps (way 943949907)
  // -------------------------------------------------------------------------
  const bankBaseY = groundAt(-184.5, 203.5) + 0.288;
  // Battered sloped-wall banked planter directly across the sidewalk (x=-185.8..-182.6, z=198.8..209.4)
  const bankOuter = [
    [-186.05, 209.75],
    [-186.05, 198.65],
    [-182.75, 198.65],
    [-182.75, 206.75],
  ];
  const bankInner = [
    [-185.45, 208.75],
    [-185.45, 199.25],
    [-183.35, 199.25],
    [-183.35, 206.45],
  ];
  addBankedPlanter(m, b.x, b.z, bankBaseY, bankOuter, bankInner, 0.86, P.concreteBank, P.limestoneLight, P.mulch);

  // Lush evergreen shrubs & low ornamental hedging crowning the banked retaining planter
  for (const [sx, sz, sr, col] of [
    [-184.4, 200.4, 0.72, P.shrubA],
    [-184.3, 202.2, 0.78, P.shrubB],
    [-184.5, 204.0, 0.74, P.shrubA],
    [-184.4, 205.8, 0.68, P.shrubB],
    [-184.9, 207.4, 0.56, P.shrubA],
  ]) {
    m.add(
      new T.IcosahedronGeometry(sr, 1).scale(1.05, 0.72, 1.05).translate(sx - b.x, bankBaseY + 1.24, sz - b.z),
      col,
      0
    );
  }

  // Adjacent concrete seating/bike-rack alcove tucked right east of the bank (matching aerial x=-183..-178.5, z=198.2..203.2)
  const alcPts = [
    [-182.8, 198.4],
    [-178.2, 198.4],
    [-180.5, 203.4],
    [-182.8, 204.5],
  ];
  addPrism(m, alcPts, b.x, b.z, bankBaseY - 0.16, bankBaseY + 0.008, P.concrete, 4);
  // Classic Purdue inverted-U dark steel bike rack hoops along the north edge of the alcove
  for (let i = 0; i < 4; i++) {
    const rx = -182.1 + i * 0.95 - b.x;
    const rz = 199.4 - b.z;
    for (const dz of [-0.28, 0.28]) {
      m.add(new T.CylinderGeometry(0.025, 0.025, 0.74, 6).translate(rx, bankBaseY + 0.37, rz + dz), P.bronze, 2);
    }
    m.box(0.05, 0.05, 0.60, rx, bankBaseY + 0.74, rz, P.bronze, 2);
  }

  // Raised oval banked grassy/mulched berm directly across the plaza NE of the steps (way 943949907)
  {
    const bx = -176.4, bz = 189.4;
    const by = groundAt(bx, bz) + 0.25;
    // Soft banked earth dome + crisp cream limestone edging curb ring
    const bermGeo = new T.CylinderGeometry(4.4, 5.8, 0.42, 18)
      .scale(1.18, 1.0, 0.72)
      .rotateY(-0.22)
      .translate(bx - b.x, by + 0.18, bz - b.z);
    m.add(bermGeo, P.grassBerm, 0);
    const curbGeo = new T.TorusGeometry(5.55, 0.14, 6, 22)
      .rotateX(Math.PI / 2)
      .scale(1.18, 0.75, 0.72)
      .rotateY(-0.22)
      .translate(bx - b.x, by + 0.10, bz - b.z);
    m.add(curbGeo, P.limestoneLight, 3);
  }

  const model = m.finish(b.name);
  model.matrixAutoUpdate = false;
  model.updateMatrix();
  for (const child of model.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }

  createHaasSign(scene, b);
  return model;
}
