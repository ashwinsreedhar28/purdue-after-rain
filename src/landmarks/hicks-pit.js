import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';
import { HICKS_ID } from './hicks.js';

// Authentic ~10.5 ft (3.20 m) sunken Hicks Undergraduate Library State St basement light-well ("lil pit")
// and ~6.5 ft (2.00 m) west double-tiered vegetated light-well trench.
export const HICKS_PIT_DROP = -3.2;
export const HICKS_TRENCH_DROP = -2.0;

// Hicks material palette matching src/landmarks/hicks.js (1982 Walter Netsch brick & Indiana limestone)
const brick = '#775246';
const brickAlt = '#6f4b40';
const brickWarm = '#82594b';
const paver = ['#8c5846', '#855342', '#925e4b', '#895744'];
const limestone = '#b5ac9d';
const concrete = '#9f9b92';
const concreteDark = '#8e8a81';
const soffitShade = '#5b5750';
const apronConcrete = '#b4b0a7';
const bronze = '#2d2a27';
const glassWarm = '#d9a45c';
const glassCool = '#364852';
const recessDark = '#1b1917';
const sconceAmber = '#f2bf66';
const mulch = '#3d3129';
const trenchSoil = '#3c362c';
const turf = '#4d5a43';
const foliage = ['#3d5739', '#496340', '#546b45'];
const conifer = ['#2e4631', '#365038', '#3e593e'];
const bark = '#4a3a2f';

// Semicircular brick-paved overlook geometry (matches OSM footway 3320: x 88..97.4, z 481.3..489.1)
const OV_CX = 92.7;
const OV_CZ = 484.8;
const OV_RX = 4.7;
const OV_RZ = 3.55;

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function inOverlook(x, z) {
  if (x < 88.0 || x > 97.4 || z < 481.25 || z > 489.1) return false;
  if (z >= OV_CZ) return true;
  const nx = (x - OV_CX) / OV_RX;
  const nz = (z - OV_CZ) / OV_RZ;
  return nx * nx + nz * nz <= 1.0;
}

// Exact 5 m terrain-grid cutout bounds underneath Hicks's State St sunken pit and west light-well trench.
// Terrain grid lines around Hicks (west = -1372.8, north = -1039.4, step = 5 m) sit at:
//   X = ..., 22.2, 27.2, ..., 62.2, 67.2, ..., 117.2, 122.2, ...
//   Z = ..., 465.6, 470.6, 475.6, 480.6, 485.6, 490.6, ...
// Watertight upper collars & edge skirts seal every grid boundary back to the surrounding terrain with zero gaps.
export function isInHicksPit(cx, cz) {
  if (cz <= 465.6 || cz >= 490.6) return false;
  // Main sunken pit (x: 64..118.2, z: 469.5..487.5) + east bridge span, snapped to grid [62.2..122.2] x [465.6..490.6]
  if (cx > 62.2 && cx < 122.2) return true;
  // West double-tiered light-well trench (x: 24..64, z: 475..487), snapped to grid [22.2..62.2] x [475.6..490.6]
  if (cx > 22.2 && cx <= 62.2 && cz > 475.6) return true;
  return false;
}

// Suppress redundant flat OSM footway/steps ribbons strictly inside the sunken pit, semicircular overlook
// (footway 3320), and west trench — while preserving State St sidewalk (road 3080), upper Hicks walkway
// (road 2788 at z ~ 465), and the east ramped bridge (footway 2808 at x ~ 119.7).
export function isHicksPitSurface(x, z) {
  // Semicircular brick overlook (road 3320: x 88..97.4, z 481.3..489.1; road 3080 runs along z ~ 488.9..489.1)
  if (x >= 87.5 && x <= 97.9 && z >= 481.0 && z <= 488.55) return true;
  // Main sunken pit interior & east descending stairs
  if (x >= 64.0 && x <= 118.2 && z >= 469.5 && z <= 488.0) return true;
  // West double-tiered light-well trench (keeps road 3080 sidewalk at z >= 487.2)
  if (x >= 24.0 && x < 64.0 && z >= 475.5 && z <= 486.9) return true;
  return false;
}

// Walkable ground elevation offset integrated into world.ground(x, z):
// - 0 on surrounding campus, upper east bridge (footway 2808, x ~ 119.7), and semicircular overlook
// - Smooth linear ramp down the east descending concrete pit stairs (x: 111.5..118.2, z: 485..488.2)
// - -3.2 m on main sunken pit floor (x: 64..118.2, z: 469.5..487.5)
// - -2.0 m in west double-tiered vegetated trench (x: 24..64, z: 475.5..486.8)
export function hicksPitOffset(x, z) {
  if (x < 24.0 || x > 118.2 || z < 469.5 || z > 488.2) return 0;

  // West double-tiered sunken light-well trench
  if (x < 64.0) {
    return (z >= 475.5 && z <= 486.8) ? HICKS_TRENCH_DROP : 0;
  }

  // Semicircular brick overlook projects over the pit at upper sidewalk grade
  if (inOverlook(x, z)) return 0;

  // East descending concrete pit stairs (top flush w/ east bridge at x=118.2 -> pit floor at x=111.5)
  if (x >= 111.5 && z >= 485.0 && z <= 488.2) {
    const t = clamp01((118.2 - x) / (118.2 - 111.5));
    return HICKS_PIT_DROP * t;
  }

  // Main sunken pit floor
  if (z <= 487.5) return HICKS_PIT_DROP;

  return 0;
}

export function buildHicksPit(scene, world, finishMaterial) {
  if (!world?.buildings?.some(b => b.id === HICKS_ID)) return () => {};

  const b = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, finishMaterial);

  // Reference upper street/terrace grade (baseGround without our sunken pit drop)
  const baseAt = (x, z) => world.ground(x, z) - hicksPitOffset(x, z);
  const upperY = (x, z) => baseAt(x, z) + 0.28;
  const pitY = (x, z) => baseAt(x, z) + 0.26 + HICKS_PIT_DROP;
  const trenchY = (x, z) => baseAt(x, z) + 0.22 + HICKS_TRENCH_DROP;

  // Shared low-poly helper primitives (disposed before finish)
  const leafGeo = new T.OctahedronGeometry(1, 0);
  const trunkGeo = new T.CylinderGeometry(0.14, 0.22, 1, 5);
  const coneGeo = new T.ConeGeometry(1, 1, 6);

  // Add a single outward-facing CCW quad (2 tris)
  function quad(a, c1, c2, d, color, finish = 0) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute([
      a[0], a[1], a[2],
      c1[0], c1[1], c1[2],
      c2[0], c2[1], c2[2],
      a[0], a[1], a[2],
      c2[0], c2[1], c2[2],
      d[0], d[1], d[2],
    ], 3));
    geo.computeVertexNormals();
    b.add(geo, color, finish);
  }

  // Lean 3-face guardrail bar (top + both sides = 6 tris vs 12 tris for BoxGeometry)
  function barX(x0, x1, y0, y1, z, halfH, halfD, color) {
    const p00 = [x0, y0 - halfH, z - halfD], p01 = [x0, y0 + halfH, z - halfD];
    const p02 = [x0, y0 + halfH, z + halfD], p03 = [x0, y0 - halfH, z + halfD];
    const p10 = [x1, y1 - halfH, z - halfD], p11 = [x1, y1 + halfH, z - halfD];
    const p12 = [x1, y1 + halfH, z + halfD], p13 = [x1, y1 - halfH, z + halfD];
    quad(p01, p02, p12, p11, color, 0); // top (+Y)
    quad(p02, p03, p13, p12, color, 0); // south (+Z)
    quad(p00, p01, p11, p10, color, 0); // north (-Z)
  }

  function barZ(x, z0, z1, y0, y1, halfH, halfW, color) {
    const p00 = [x - halfW, y0 - halfH, z0], p01 = [x - halfW, y0 + halfH, z0];
    const p02 = [x + halfW, y0 + halfH, z0], p03 = [x + halfW, y0 - halfH, z0];
    const p10 = [x - halfW, y1 - halfH, z1], p11 = [x - halfW, y1 + halfH, z1];
    const p12 = [x + halfW, y1 + halfH, z1], p13 = [x + halfW, y1 - halfH, z1];
    quad(p01, p11, p12, p02, color, 0); // top (+Y)
    quad(p02, p12, p13, p03, color, 0); // east (+X)
    quad(p10, p11, p01, p00, color, 0); // west (-X)
  }

  // Lean 4-face vertical square post (8 tris, open bottom)
  function post(x, yBot, yTop, z, half = 0.022, color = bronze) {
    const a0 = [x - half, yBot, z - half], a1 = [x + half, yBot, z - half];
    const a2 = [x + half, yBot, z + half], a3 = [x - half, yBot, z + half];
    const b0 = [x - half, yTop, z - half], b1 = [x + half, yTop, z - half];
    const b2 = [x + half, yTop, z + half], b3 = [x - half, yTop, z + half];
    quad(a3, a2, b2, b3, color, 0); // south (+Z)
    quad(a1, a0, b0, b1, color, 0); // north (-Z)
    quad(a2, a1, b1, b2, color, 0); // east (+X)
    quad(a0, a3, b3, b0, color, 0); // west (-X)
  }

  // Sloped top surface (+Y normal, 2 tris)
  function slopedSurface(x0, x1, z0, z1, yFn, color, finish = 4) {
    const p00 = [x0, yFn(x0, z0), z0];
    const p10 = [x1, yFn(x1, z0), z0];
    const p11 = [x1, yFn(x1, z1), z1];
    const p01 = [x0, yFn(x0, z1), z1];
    quad(p00, p01, p11, p10, color, finish);
  }

  // Watertight sloped collar with selective outer vertical skirts (bitmask: 1=N, 2=S, 4=W, 8=E)
  function terrainCollar(x0, x1, z0, z1, yOff, color, finish = 4, skirtMask = 15, skirtDepth = 0.55) {
    const topFn = (x, z) => baseAt(x, z) + yOff;
    slopedSurface(x0, x1, z0, z1, topFn, color, finish);
    const y00 = topFn(x0, z0), y10 = topFn(x1, z0), y11 = topFn(x1, z1), y01 = topFn(x0, z1);
    const d00 = y00 - skirtDepth, d10 = y10 - skirtDepth, d11 = y11 - skirtDepth, d01 = y01 - skirtDepth;
    if (skirtMask & 1) quad([x0, y00, z0], [x1, y10, z0], [x1, d10, z0], [x0, d00, z0], color, finish); // north (-Z)
    if (skirtMask & 2) quad([x1, y11, z1], [x0, y01, z1], [x0, d01, z1], [x1, d11, z1], color, finish); // south (+Z)
    if (skirtMask & 4) quad([x0, y01, z1], [x0, y00, z0], [x0, d00, z0], [x0, d01, z1], color, finish); // west (-X)
    if (skirtMask & 8) quad([x1, y10, z0], [x1, y11, z1], [x1, d11, z1], [x1, d10, z0], color, finish); // east (+X)
  }

  // Sloped masonry wall segment along X (visible top + south/north faces = 6 tris)
  function wallRibbonX(x0, x1, z, thick, yTop0, yTop1, yBot0, yBot1, color, finish = 1) {
    const h = thick * 0.5;
    const zN = z - h, zS = z + h;
    quad([x0, yTop0, zN], [x0, yTop0, zS], [x1, yTop1, zS], [x1, yTop1, zN], color, finish); // top (+Y)
    quad([x0, yBot0, zS], [x1, yBot1, zS], [x1, yTop1, zS], [x0, yTop0, zS], color, finish); // south (+Z)
    quad([x1, yBot1, zN], [x0, yBot0, zN], [x0, yTop0, zN], [x1, yTop1, zN], color, finish); // north (-Z)
  }

  // Multi-rail dark bronze guardrail along X (lean 6-tri bars + 8-tri posts; skipEnd avoids shared bay-joint posts)
  function railX(x0, x1, z, yBase0, yBase1, numRails = 4, postStep = 4.6, skipEnd = false) {
    const spanX = x1 - x0;
    const spanY = yBase1 - yBase0;
    const heights = numRails === 3 ? [0.34, 0.67, 1.00] : [0.26, 0.50, 0.74, 1.00];
    for (let r = 0; r < heights.length; r++) {
      const h = heights[r];
      const half = r === heights.length - 1 ? 0.024 : 0.015;
      barX(x0, x1, yBase0 + h, yBase1 + h, z, half, half, bronze);
    }
    const segs = Math.max(1, Math.round(spanX / postStep));
    const endI = skipEnd ? segs - 1 : segs;
    for (let i = 0; i <= endI; i++) {
      const t = i / segs;
      post(x0 + spanX * t, yBase0 + spanY * t, yBase0 + spanY * t + 1.02, z, 0.022);
    }
  }

  // Multi-rail dark bronze guardrail along Z
  function railZ(x, z0, z1, yBase0, yBase1, numRails = 3, postStep = 3.8) {
    const spanZ = z1 - z0;
    const spanY = yBase1 - yBase0;
    const heights = numRails === 3 ? [0.34, 0.67, 1.00] : [0.26, 0.50, 0.74, 1.00];
    for (let r = 0; r < heights.length; r++) {
      const h = heights[r];
      const half = r === heights.length - 1 ? 0.024 : 0.015;
      barZ(x, z0, z1, yBase0 + h, yBase1 + h, half, half, bronze);
    }
    const segs = Math.max(1, Math.round(Math.abs(spanZ) / postStep));
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      post(x, yBase0 + spanY * t, yBase0 + spanY * t + 1.02, z0 + spanZ * t, 0.022);
    }
  }

  // Lean pit-rooted evergreen conifer (trunk + 3 stacked 6-sided boughs = 46 tris)
  function pitConifer(x, z, yFloor, height = 5.4, radius = 1.65) {
    b.add(trunkGeo.clone().scale(1, height * 0.36, 1).translate(x, yFloor + height * 0.18, z), bark, 0);
    for (let k = 0; k < 3; k++) {
      const f = k / 3;
      const r = radius * (1 - f * 0.34);
      const ch = height * (0.44 - f * 0.07);
      const cy = yFloor + height * (0.36 + f * 0.24);
      b.add(coneGeo.clone().scale(r, ch, r).rotateY(k * 0.55).translate(x, cy, z), conifer[k], 0);
    }
  }

  function shrub(x, z, yFloor, rx = 0.75, ry = 0.45, rz = 0.68, idx = 0) {
    b.add(leafGeo.clone().scale(rx, ry, rz).rotateY(idx * 0.7).translate(x, yFloor + ry * 0.62, z), foliage[idx % foliage.length], 0);
  }

  // =========================================================================
  // 1. WATERTIGHT 5M TERRAIN-GRID COLLARS & UPPER SIDEWALK / TERRACE APRONS
  // =========================================================================
  // North upper Hicks terrace collar sealing terrain edge z = 465.6 (top +0.262 tucked 2.4 cm under footway 2788)
  terrainCollar(62.0, 118.3, 465.45, 469.58, 0.262, apronConcrete, 4, 1 | 4);
  // Transition corner upper lawn collar between west trench (z=475.6) and main pit west wall (x=64.0)
  terrainCollar(62.0, 64.15, 469.50, 475.70, 0.18, turf, 0, 4);
  // West end turf/concrete collar sealing terrain edge x = 22.2 (z: 475.6..490.6)
  terrainCollar(22.0, 24.12, 475.40, 486.85, 0.16, turf, 0, 1 | 4);
  terrainCollar(22.0, 24.12, 486.80, 490.85, 0.260, apronConcrete, 4, 2 | 4);

  // South State Street sidewalk & parkway collars sealing terrain edge z = 490.6 (4 terrain-hugging west bays)
  for (let i = 0; i < 4; i++) {
    const x0 = 24.0 + i * 10.0, x1 = x0 + 10.0;
    terrainCollar(x0, x1, 486.75, 489.95, 0.260, apronConcrete, 4, 0);
    terrainCollar(x0, x1, 489.90, 490.85, 0.19, turf, 0, 2);
  }
  // Main pit south sidewalk west of overlook (x: 64.0..88.1)
  terrainCollar(64.0, 88.1, 487.15, 489.95, 0.260, apronConcrete, 4, 0);
  terrainCollar(64.0, 88.1, 489.90, 490.85, 0.19, turf, 0, 2);
  // Main pit south sidewalk behind overlook & east planting curb (x: 88.0..111.6)
  terrainCollar(88.0, 111.6, 488.30, 489.95, 0.260, apronConcrete, 4, 0);
  terrainCollar(88.0, 111.6, 489.90, 490.85, 0.19, turf, 0, 2);
  // South sidewalk behind east descending stairs (x: 111.5..118.3)
  terrainCollar(111.5, 118.3, 488.15, 489.95, 0.260, apronConcrete, 4, 0);
  terrainCollar(111.5, 118.3, 489.90, 490.85, 0.19, turf, 0, 2);
  // East turf apron outside east ramped bridge sealing terrain edge x = 122.2
  terrainCollar(121.05, 122.45, 465.45, 490.85, 0.18, turf, 0, 1 | 2 | 8);

  // =========================================================================
  // 2. MAIN SUNKEN PIT FLOOR, CONCRETE LOWER LANDING & MULCH PLANTER BEDS
  // =========================================================================
  slopedSurface(64.0, 118.2, 469.45, 474.65, pitY, concrete, 4);
  slopedSurface(105.0, 118.2, 474.60, 487.55, pitY, concrete, 4);
  slopedSurface(64.0, 105.05, 474.60, 487.55, (x, z) => pitY(x, z) + 0.03, mulch, 0);

  // Low concrete border curb framing the pit mulch bed
  const curbNorthY = pitY(84.5, 474.6);
  wallRibbonX(64.0, 105.1, 474.62, 0.20, curbNorthY + 0.12, curbNorthY + 0.12, curbNorthY - 0.02, curbNorthY - 0.02, concreteDark, 4);
  const curbEY0 = pitY(105.0, 474.6), curbEY1 = pitY(105.0, 487.2);
  quad([104.92, curbEY0 + 0.12, 474.6], [104.92, curbEY1 + 0.12, 487.2], [105.12, curbEY1 + 0.12, 487.2], [105.12, curbEY0 + 0.12, 474.6], concreteDark, 4);
  quad([105.12, curbEY0 - 0.02, 474.6], [105.12, curbEY0 + 0.12, 474.6], [105.12, curbEY1 + 0.12, 487.2], [105.12, curbEY1 - 0.02, 487.2], concreteDark, 4);

  // Pit-rooted evergreens & understory shrubs in the west/central mulch beds (complementing OSM trees 4338, 4339, 4340)
  pitConifer(73.2, 479.8, pitY(73.2, 479.8) + 0.03, 5.6, 1.85);
  pitConifer(82.4, 477.8, pitY(82.4, 477.8) + 0.03, 4.9, 1.60);
  shrub(68.2, 482.6, pitY(68.2, 482.6) + 0.03, 0.95, 0.55, 0.85, 0);
  shrub(78.2, 483.5, pitY(78.2, 483.5) + 0.03, 0.88, 0.50, 0.80, 1);
  shrub(101.6, 481.2, pitY(101.6, 481.2) + 0.03, 0.92, 0.52, 0.84, 2);

  // =========================================================================
  // 3. NORTH RETAINING WALL, RECESSED BASEMENT WINDOW BAND & 3-RAIL GUARDRAIL
  // =========================================================================
  const nRimY = upperY(91.0, 469.5);
  const nFloorY = pitY(91.0, 469.5);
  const wallH = nRimY - nFloorY;
  const winBotY = nFloorY + 0.62;
  const winTopY = nFloorY + 2.22;
  const soffitY = winTopY + 0.04;

  // Deep interior backing plane behind recessed basement windows (+Z south-facing, 2 tris)
  quad([66.8, winBotY - 0.06, 468.72], [115.2, winBotY - 0.06, 468.72], [115.2, winTopY + 0.08, 468.72], [66.8, winTopY + 0.08, 468.72], recessDark, 0);
  // Lower recessed brick sill wall + limestone window sill ledge
  b.box(48.6, 0.78, 0.38, 91.0, nFloorY + 0.22, 468.94, brickAlt, 1);
  b.box(48.6, 0.09, 0.28, 91.0, winBotY - 0.03, 469.03, limestone, 3);

  // Underground library study window band (3 architectural wings split by structural brick piers at x=83 & x=99)
  const windowBays = [
    [66.8, 82.0, 4],
    [84.0, 98.0, 4],
    [100.0, 115.2, 4],
  ];
  for (let wIdx = 0; wIdx < windowBays.length; wIdx++) {
    const [bx0, bx1, panes] = windowBays[wIdx];
    const span = bx1 - bx0;
    const pw = span / panes;
    // Horizontal bronze transom bar + upper head bar
    barX(bx0, bx1, winTopY - 0.36, winTopY - 0.36, 468.93, 0.034, 0.055, bronze);
    barX(bx0, bx1, winTopY + 0.02, winTopY + 0.02, 468.93, 0.038, 0.060, bronze);
    for (let i = 0; i < panes; i++) {
      const px0 = bx0 + pw * i + 0.035;
      const px1 = bx0 + pw * (i + 1) - 0.035;
      // ~75% warm dusk study glow (finish 5), ~25% quiet cool glass (finish 6); south-facing quad (2 tris/pane)
      const warm = ((i + wIdx * 2) % 4) !== 2;
      quad([px0, winBotY + 0.02, 468.89], [px1, winBotY + 0.02, 468.89], [px1, winTopY - 0.02, 468.89], [px0, winTopY - 0.02, 468.89], warm ? glassWarm : glassCool, warm ? 5 : 6);
      // Dark bronze vertical mullion (lean 8-tri square post)
      post(bx0 + pw * i, winBotY, winTopY + 0.04, 468.93, 0.042);
    }
    post(bx1, winBotY, winTopY + 0.04, 468.93, 0.042);
  }

  // Shadowed horizontal overhang soffit + tall vertical red-brick upper retaining fascia + limestone coping
  b.box(54.2, 0.16, 0.90, 91.1, soffitY + 0.08, 469.18, soffitShade, 4);
  const fasciaH = Math.max(0.45, nRimY + 0.08 - soffitY);
  b.box(54.3, fasciaH, 0.52, 91.1, soffitY + fasciaH * 0.5, 469.36, brick, 1);
  b.box(54.4, 0.11, 0.62, 91.1, nRimY + 0.10, 469.36, limestone, 3);

  // Full-height red-brick flanking & intermediate piers framing the recessed underground window bays
  for (const [px0, px1] of [[63.9, 66.85], [81.95, 84.05], [97.95, 100.05], [115.15, 118.25]]) {
    b.box(px1 - px0, wallH + 0.28, 0.86, (px0 + px1) * 0.5, nFloorY + wallH * 0.5 - 0.08, 469.18, brick, 1);
  }

  // Warm-amber exterior wall sconces near east stairs (north-east pier & east retaining wall)
  const sconceY = nFloorY + 2.08;
  b.box(0.18, 0.06, 0.22, 116.6, sconceY + 0.15, 469.72, bronze, 0);
  b.box(0.16, 0.24, 0.16, 116.6, sconceY, 469.75, sconceAmber, 5);
  const stairSconceY = pitY(117.8, 483.8) + 2.05;
  b.box(0.22, 0.06, 0.18, 118.08, stairSconceY + 0.15, 483.8, bronze, 0);
  b.box(0.16, 0.24, 0.16, 118.04, stairSconceY, 483.8, sconceAmber, 5);

  // Continuous 3-rail dark bronze guardrail along upper Hicks terrace rim (x: 64.0..118.2, z = 469.42)
  railX(64.0, 118.2, 469.42, nRimY + 0.14, nRimY + 0.14, 3, 5.4);

  // =========================================================================
  // 4. SEMICIRCULAR BRICK-PAVED OVERLOOK (x: 88..97.4, z: 481.3..489.1)
  // =========================================================================
  const ovDeckY = upperY(OV_CX, 488.6) + 0.008;
  const ovBotY = pitY(OV_CX, 481.3) - 0.24;
  const kneeTopY = ovDeckY + 0.42;
  const copeTopY = kneeTopY + 0.09;
  const ovSegs = 8;

  // Throat brick-paved deck connecting State St sidewalk to the semicircular bow
  slopedSurface(88.0, 97.4, OV_CZ, 488.95, () => ovDeckY, paver[0], 1);
  // Throat side brick retaining walls + knee wall + limestone coping + 4-rail bronze guardrail
  for (const [sx, dir] of [[88.0, -1], [97.4, 1]]) {
    const wx = sx + dir * 0.20;
    const h = kneeTopY - ovBotY;
    b.box(0.40, h, 487.35 - OV_CZ + 0.24, wx, ovBotY + h * 0.5, (OV_CZ + 487.35) * 0.5, brick, 1);
    b.box(0.48, 0.09, 488.45 - OV_CZ + 0.28, wx, kneeTopY + 0.045, (OV_CZ + 488.45) * 0.5, limestone, 3);
    b.box(0.40, 0.46, 1.15, wx, ovDeckY + 0.19, 487.90, brick, 1);
    railZ(wx, OV_CZ, 488.4, copeTopY, copeTopY, 4, 3.6);
  }

  // Semicircular bow: continuous curved masonry drum, inner knee wall, limestone coping & 4-rail bronze guardrail
  const railHeights4 = [0.21, 0.42, 0.63, 0.86];
  const ovInRX = OV_RX - 0.38, ovInRZ = OV_RZ - 0.38;
  const ovOutRX = OV_RX + 0.06, ovOutRZ = OV_RZ + 0.06;
  const ovMidRX = OV_RX - 0.19, ovMidRZ = OV_RZ - 0.19;
  for (let i = 0; i < ovSegs; i++) {
    const a0 = (i / ovSegs) * Math.PI;
    const a1 = ((i + 1) / ovSegs) * Math.PI;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ox0 = OV_CX + c0 * OV_RX, oz0 = OV_CZ - s0 * OV_RZ;
    const ox1 = OV_CX + c1 * OV_RX, oz1 = OV_CZ - s1 * OV_RZ;
    const ix0 = OV_CX + c0 * ovInRX, iz0 = OV_CZ - s0 * ovInRZ;
    const ix1 = OV_CX + c1 * ovInRX, iz1 = OV_CZ - s1 * ovInRZ;
    const cx0 = OV_CX + c0 * ovOutRX, cz0 = OV_CZ - s0 * ovOutRZ;
    const cx1 = OV_CX + c1 * ovOutRX, cz1 = OV_CZ - s1 * ovOutRZ;
    const mx0 = OV_CX + c0 * ovMidRX, mz0 = OV_CZ - s0 * ovMidRZ;
    const mx1 = OV_CX + c1 * ovMidRX, mz1 = OV_CZ - s1 * ovMidRZ;

    // Semicircular brick paver fan wedge (+Y normal, 1 tri)
    const tri = new T.BufferGeometry();
    tri.setAttribute('position', new T.Float32BufferAttribute([
      OV_CX, ovDeckY, OV_CZ,
      ox0, ovDeckY, oz0,
      ox1, ovDeckY, oz1,
    ], 3));
    tri.computeVertexNormals();
    b.add(tri, paver[i % paver.length], 1);

    // Outer curved red-brick drum retaining wall (outward normal into pit) + inner knee wall face (inward toward deck)
    const col = i % 2 ? brick : brickWarm;
    quad([ox0, ovBotY, oz0], [ox1, ovBotY, oz1], [ox1, kneeTopY, oz1], [ox0, kneeTopY, oz0], col, 1);
    quad([ix0, ovDeckY, iz0], [ix0, kneeTopY, iz0], [ix1, kneeTopY, iz1], [ix1, ovDeckY, iz1], col, 1);
    // Overhanging Indiana limestone coping ring (top +Y, outer outward lip, inner inward lip)
    quad([cx0, copeTopY, cz0], [cx1, copeTopY, cz1], [ix1, copeTopY, iz1], [ix0, copeTopY, iz0], limestone, 3);
    quad([cx0, kneeTopY, cz0], [cx1, kneeTopY, cz1], [cx1, copeTopY, cz1], [cx0, copeTopY, cz0], limestone, 3);
    quad([ix0, kneeTopY, iz0], [ix0, copeTopY, iz0], [ix1, copeTopY, iz1], [ix1, kneeTopY, iz1], limestone, 3);

    // Curved 4-rail dark bronze guardrail (top + outer + inner faces with outward normals)
    const dx = mx1 - mx0, dz = mz1 - mz0;
    const segLen = Math.hypot(dx, dz) || 1;
    const nx = -dz / segLen, nz = dx / segLen; // points outward into the pit
    for (let r = 0; r < railHeights4.length; r++) {
      const ry = copeTopY + railHeights4[r];
      const half = r === 3 ? 0.024 : 0.015;
      const px = nx * half, pz = nz * half;
      quad([mx0 + px, ry + half, mz0 + pz], [mx1 + px, ry + half, mz1 + pz], [mx1 - px, ry + half, mz1 - pz], [mx0 - px, ry + half, mz0 - pz], bronze, 0); // top (+Y)
      quad([mx0 + px, ry - half, mz0 + pz], [mx1 + px, ry - half, mz1 + pz], [mx1 + px, ry + half, mz1 + pz], [mx0 + px, ry + half, mz0 + pz], bronze, 0); // outer
      quad([mx0 - px, ry - half, mz0 - pz], [mx0 - px, ry + half, mz0 - pz], [mx1 - px, ry + half, mz1 - pz], [mx1 - px, ry - half, mz1 - pz], bronze, 0); // inner
    }
    if (i > 0 && i % 2 === 0) post(mx0, copeTopY, copeTopY + 0.88, mz0, 0.021);
  }

  // =========================================================================
  // 5. SOUTH STRAIGHT 4-RAIL GUARDRAIL & EAST MULCHED PLANTING CURB
  // =========================================================================
  const swRimY = upperY(76.0, 487.2);
  const swBotY = pitY(76.0, 487.2) - 0.25;
  wallRibbonX(64.0, 88.0, 487.22, 0.44, swRimY + 0.06, swRimY + 0.06, swBotY, swBotY, concreteDark, 4);
  wallRibbonX(64.0, 88.0, 487.22, 0.54, swRimY + 0.15, swRimY + 0.15, swRimY + 0.05, swRimY + 0.05, limestone, 3);
  railX(64.0, 88.0, 487.18, swRimY + 0.15, swRimY + 0.15, 4, 4.8);

  // South retaining wall + low mulched planting curb east of overlook (x: 97.4..112.5)
  const seRimY = upperY(104.5, 487.2);
  const seBotY = pitY(104.5, 487.2) - 0.25;
  wallRibbonX(97.4, 111.55, 487.22, 0.44, seRimY + 0.06, seRimY + 0.06, seBotY, seBotY, brick, 1);
  // Low limestone-capped brick planting curb bed (x: 97.4..111.6, z: 487.2..488.35) + mulch & shrubs
  b.box(14.2, 0.34, 1.18, 104.5, seRimY + 0.17, 487.78, brickAlt, 1);
  b.box(14.3, 0.08, 1.24, 104.5, seRimY + 0.36, 487.78, limestone, 3);
  quad([97.7, seRimY + 0.41, 487.38], [97.7, seRimY + 0.41, 488.18], [111.3, seRimY + 0.41, 488.18], [111.3, seRimY + 0.41, 487.38], mulch, 0);
  railX(97.4, 111.55, 487.26, seRimY + 0.40, seRimY + 0.40, 4, 4.7);
  for (let i = 0; i < 3; i++) {
    shrub(100.0 + i * 4.4, 487.78, seRimY + 0.40, 0.56, 0.34, 0.38, i);
  }

  // =========================================================================
  // 6. EAST RAMPED BRICK-PARAPET BRIDGE (x ~ 119.7) & EAST CONCRETE PIT STAIRS
  // =========================================================================
  // East ramped bridge deck (x: 118.2..121.2, z: 465.45..490.85 — carries OSM footway 2808)
  terrainCollar(118.18, 121.15, 465.45, 490.85, 0.262, apronConcrete, 4, 1 | 2);
  // Solid vertical brick retaining wall beneath west edge of east bridge (-X normal facing west into pit)
  const eWallTopN = upperY(118.2, 469.5), eWallTopS = upperY(118.2, 485.0);
  const eWallBot = pitY(118.2, 485.0) - 0.25;
  quad([118.20, eWallBot, 469.5], [118.20, eWallBot, 485.0], [118.20, eWallTopS + 0.08, 485.0], [118.20, eWallTopN + 0.08, 469.5], brick, 1);

  // Sloped red-brick parapet walls & limestone coping flanking east bridge (x = 118.38 & x = 120.98)
  function bridgeParapet(px, z0, z1) {
    const y0 = upperY(px, z0), y1 = upperY(px, z1);
    const spanZ = z1 - z0, spanY = y1 - y0;
    const len = Math.hypot(spanZ, spanY);
    const pitch = -Math.atan2(spanY, spanZ);
    const my = (y0 + y1) * 0.5, mz = (z0 + z1) * 0.5;
    b.add(new T.BoxGeometry(0.36, 0.92, len).rotateX(pitch).translate(px, my + 0.44, mz), brick, 1);
    b.add(new T.BoxGeometry(0.44, 0.10, len + 0.08).rotateX(pitch).translate(px, my + 0.94, mz), limestone, 3);
    for (const [ez, ey] of [[z0, y0], [z1, y1]]) {
      b.box(0.46, 1.02, 0.46, px, ey + 0.49, ez, brickWarm, 1);
      b.box(0.54, 0.11, 0.54, px, ey + 1.04, ez, limestone, 3);
    }
  }
  bridgeParapet(118.38, 469.4, 484.85); // West parapet stops cleanly at east stair entry
  bridgeParapet(120.98, 469.4, 488.60); // Continuous east parapet

  // East descending concrete pit stairs (x: 111.5..118.2, z: 485.0..488.2) — lean continuous tread+riser quads
  const stXTop = 118.2, stXBot = 111.5;
  const stZ0 = 485.0, stZ1 = 488.2, stCZ = (stZ0 + stZ1) * 0.5;
  const stYTop = upperY(stXTop, stCZ);
  const stYBot = pitY(stXBot, stCZ);
  const numSteps = 12;
  const stepDX = (stXBot - stXTop) / numSteps;
  const stepDY = (stYBot - stYTop) / numSteps;
  for (let i = 0; i < numSteps; i++) {
    const xHi = stXTop + stepDX * i;
    const xLo = stXTop + stepDX * (i + 1);
    const yTop = stYTop + stepDY * i;
    const yNext = stYTop + stepDY * (i + 1);
    const col = i % 2 ? concrete : concreteDark;
    // Horizontal tread (+Y normal)
    quad([xLo, yTop, stZ0], [xLo, yTop, stZ1], [xHi, yTop, stZ1], [xHi, yTop, stZ0], col, 4);
    // Vertical west-facing riser (-X normal)
    quad([xLo, yNext, stZ0], [xLo, yNext, stZ1], [xLo, yTop, stZ1], [xLo, yTop, stZ0], concreteDark, 4);
  }
  // Solid north side closure beneath stairs (-Z normal facing north into the pit)
  quad([stXTop, stYBot - 0.12, stZ0], [stXBot, stYBot - 0.12, stZ0], [stXBot, stYBot, stZ0], [stXTop, stYTop, stZ0], concreteDark, 4);

  // Solid concrete south stair retaining wall (z = 488.35) + limestone coping + 4-rail sidewalk guardrail
  const stSouthTop = upperY(114.8, 488.25);
  wallRibbonX(111.5, 118.3, 488.35, 0.40, stSouthTop + 0.06, stSouthTop + 0.06, stYBot - 0.18, stYBot - 0.18, concreteDark, 4);
  wallRibbonX(111.5, 118.3, 488.35, 0.48, stSouthTop + 0.14, stSouthTop + 0.14, stSouthTop + 0.05, stSouthTop + 0.05, limestone, 3);
  railX(111.5, 118.2, 488.35, stSouthTop + 0.14, stSouthTop + 0.14, 4, 3.4);

  // Sloped concrete wing curb along open north edge of stairs
  const stSpanX = stXBot - stXTop, stSpanY = stYBot - stYTop;
  const stSlope = Math.atan2(stSpanY, stSpanX);
  const stLen = Math.hypot(stSpanX, stSpanY);
  b.add(
    new T.BoxGeometry(stLen + 0.16, 0.36, 0.24).rotateZ(stSlope).translate((stXTop + stXBot) * 0.5, (stYTop + stYBot) * 0.5 + 0.05, stZ0 - 0.06),
    concreteDark, 4
  );
  // 2-rail dark bronze stair handrails on both sides (lean 6-tri bars + 3 posts/side)
  for (const hz of [stZ0 + 0.08, stZ1 - 0.08]) {
    barX(stXBot, stXTop, stYBot + 0.48, stYTop + 0.48, hz, 0.015, 0.015, bronze);
    barX(stXBot, stXTop, stYBot + 0.90, stYTop + 0.90, hz, 0.023, 0.023, bronze);
    for (const f of [0.05, 0.50, 0.95]) {
      const py = stYTop + stSpanY * f;
      post(stXTop + stSpanX * f, py, py + 0.92, hz, 0.021);
    }
  }

  // =========================================================================
  // 7. WEST DOUBLE-TIERED SUNKEN LIGHT-WELL TRENCH (x: 24..64, z: 475..487)
  // =========================================================================
  const wBays = 4;
  const wStep = (64.0 - 24.0) / wBays; // 4 x 10 m terrain-hugging bays tracking the DEM arch at x ~ 42
  for (let i = 0; i < wBays; i++) {
    const x0 = 24.0 + i * wStep;
    const x1 = x0 + wStep;
    const isLast = i === wBays - 1;

    // Sunken vegetated light-well trench floor (-2.0 m)
    slopedSurface(x0, x1, 475.50, 486.82, trenchY, i % 2 ? trenchSoil : mulch, 0);

    // Lower south limestone-capped curb retaining wall + 4-rail bronze guardrail along sidewalk (z = 486.8)
    const sy0 = upperY(x0, 486.8), sy1 = upperY(x1, 486.8);
    const sBot0 = trenchY(x0, 486.8) - 0.25, sBot1 = trenchY(x1, 486.8) - 0.25;
    wallRibbonX(x0, x1, 486.82, 0.42, sy0 + 0.08, sy1 + 0.08, sBot0, sBot1, concreteDark, 4);
    wallRibbonX(x0, x1, 486.82, 0.52, sy0 + 0.16, sy1 + 0.16, sy0 + 0.06, sy1 + 0.06, limestone, 3);
    railX(x0, x1, 486.80, sy0 + 0.16, sy1 + 0.16, 4, 5.0, !isLast);

    // Tall red-brick upper north retaining wall + limestone coping + 3-rail bronze guardrail (z = 475.5)
    const ny0 = upperY(x0, 475.5), ny1 = upperY(x1, 475.5);
    const nBot0 = trenchY(x0, 475.5) - 0.25, nBot1 = trenchY(x1, 475.5) - 0.25;
    wallRibbonX(x0, x1, 475.46, 0.50, ny0 + 0.10, ny1 + 0.10, nBot0, nBot1, i % 2 ? brick : brickAlt, 1);
    wallRibbonX(x0, x1, 475.46, 0.60, ny0 + 0.19, ny1 + 0.19, ny0 + 0.09, ny1 + 0.09, limestone, 3);
    // Narrow north turf seal lip embedding seamlessly into intact terrain north of z = 475.6
    terrainCollar(x0 - 0.02, x1 + 0.02, 474.85, 475.62, 0.14, turf, 0, 1, 0.48);
    railX(x0, x1, 475.46, ny0 + 0.19, ny1 + 0.19, 3, 5.0, !isLast);

    // Sunken light-well shrubs & shaded foliage clumps complementing OSM trees (3956, 3959)
    const sx = x0 + 3.4, sz = 479.8 + (i % 2) * 2.2;
    shrub(sx, sz, trenchY(sx, sz), 1.05, 0.56, 0.95, i);
    shrub(x0 + 7.4, 483.0 - (i % 2) * 2.0, trenchY(x0 + 7.4, 482.0), 0.90, 0.48, 0.82, i + 1);
  }

  // West end retaining wall sealing trench at x = 24.0 (z: 475.5..486.8) + 3-rail bronze guardrail
  const wEndTopN = upperY(24.0, 475.5), wEndTopS = upperY(24.0, 486.8);
  const wEndBot = Math.min(trenchY(24.0, 475.5), trenchY(24.0, 486.8)) - 0.28;
  const wEndH = Math.max(wEndTopN, wEndTopS) - wEndBot + 0.14;
  b.box(0.46, wEndH, 11.45, 23.95, wEndBot + wEndH * 0.5, 481.15, brick, 1);
  b.box(0.54, 0.10, 11.55, 23.95, (wEndTopN + wEndTopS) * 0.5 + 0.14, 481.15, limestone, 3);
  railZ(23.95, 475.5, 486.8, wEndTopN + 0.16, wEndTopS + 0.16, 3, 3.8);

  // Junction retaining walls at x = 64.0 separating west trench (-2.0 m) from main pit (-3.2 m)
  const stepTopY = trenchY(64.0, 481.0) + 0.18;
  const stepBotY = pitY(64.0, 487.2) - 0.25;
  b.box(0.46, stepTopY - stepBotY, 11.85, 64.0, (stepTopY + stepBotY) * 0.5, 481.35, brickAlt, 1);
  b.box(0.54, 0.09, 11.90, 64.0, stepTopY + 0.04, 481.35, limestone, 3);
  // Full-height brick wing wall (z: 469.5..475.5) closing the north-west notch of the main pit
  const wingTopN = upperY(64.0, 469.5), wingTopS = upperY(64.0, 475.5);
  const wingBot = pitY(64.0, 475.5) - 0.25;
  const wingH = Math.max(wingTopN, wingTopS) - wingBot + 0.14;
  b.box(0.48, wingH, 6.20, 64.0, wingBot + wingH * 0.5, 472.5, brick, 1);
  b.box(0.56, 0.10, 6.30, 64.0, (wingTopN + wingTopS) * 0.5 + 0.14, 472.5, limestone, 3);
  railZ(64.0, 469.5, 475.5, wingTopN + 0.16, wingTopS + 0.16, 3, 3.0);

  leafGeo.dispose();
  trunkGeo.dispose();
  coneGeo.dispose();

  const model = b.finish('Hicks Undergraduate Library State Street sunken pit');

  // Zero-alloc tiered distance culling (~340 m Low / ~420 m Med / ~620 m High -> +0 tris at Engineering Fountain & Bell Tower)
  const cx = 86.0, cz = 481.0;
  return function updateHicksPit(cameraPos, tier = 1) {
    if (!model) return;
    const pos = cameraPos?.position || cameraPos;
    if (!pos) return;
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const maxDist = tier === 0 ? 340 : tier === 1 ? 420 : 620;
    model.visible = (dx * dx + dz * dz) < maxDist * maxDist;
  };
}
