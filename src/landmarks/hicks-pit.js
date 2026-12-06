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

function smoothstep01(t) {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

// Smooth steeper profile for the widened Hicks East Ramp (x: 117.2..123.2, z: 489.0 -> 470.8 -> 458.0):
// - Flush (0 m) with State St sidewalk at z >= 489.0
// - Slight -0.04 m lower foot transition at z = 486.8, then climbs smoothly to +0.42 m at z = 470.8
//   (~0.97 m total rise over 16.0 m = ~6.1% authentic ramp grade, nearly 2x steeper than raw 3.2% DEM)
// - Tapers linearly from +0.42 m at z = 470.8 down to 0 m at z = 457.8 (-0.0323 m/m), exactly canceling
//   baseGround's +0.032 m/m northward rise for a level upper landing plaza with zero hump or step.
export function hicksRampLift(x, z) {
  if (x < 106.0 || x > 133.5 || z < 457.8 || z > 489.2) return 0;
  let zLift = 0;
  if (z >= 486.8) {
    zLift = -0.04 * (1 - smoothstep01((z - 486.8) / 2.4));
  } else if (z >= 470.8) {
    const t = (486.8 - z) / 16.0; // 0 at ramp foot -> 1 at ramp top
    zLift = -0.04 + 0.46 * smoothstep01(t);
  } else {
    // Upper Hicks/Stewart landing plateau: taper offset down to 0 as baseGround rises north
    zLift = 0.42 * clamp01((z - 457.8) / 13.0);
  }
  if (Math.abs(zLift) < 0.0005) return 0;

  let xEnv = 1;
  if (z >= 469.55) {
    // On the ramp corridor itself: full lift between parapets (117.1..123.3), sharp east taper outside wall
    if (x < 117.1) return 0;
    if (x > 123.3) xEnv = 1 - smoothstep01((x - 123.3) / 1.1);
  } else {
    // North of the pit wall: smoothly feather west onto road#2788 (106.5..117.1) & east onto plaza (123.3..133.0)
    if (x < 117.1) xEnv = smoothstep01((x - 106.5) / 10.6);
    else if (x > 123.3) xEnv = 1 - smoothstep01((x - 123.3) / 9.7);
  }
  return zLift * xEnv;
}

// Exclude misplaced OSM and procedural trees inside the Hicks sunken pit, on the brick semicircular
// overlook (tree#3580), right along the iron pit guardrails, and inside the widened east ramp corridor.
export function isHicksPitTreeExclusion(x, z) {
  // Main sunken pit, overlook, guardrails & widened east ramp (x: 62..125, z: 467.2..489.4)
  if (x >= 62.0 && x <= 125.0 && z >= 467.2 && z <= 489.4) return true;
  // West double-tiered light-well trench & north/south guardrails (x: 21.5..62.0, z: 473.2..488.8)
  if (x >= 21.5 && x < 62.0 && z >= 473.2 && z <= 488.8) return true;
  return false;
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
// (footway 3320), west trench, and widened east ramp (footway 2808) — while preserving State St sidewalk
// (road 3080/3329 at z ~ 489.7) and upper Hicks walkway (road 2788 at z ~ 465).
export function isHicksPitSurface(x, z) {
  // Semicircular brick overlook (road 3320: x 88..97.4, z 481.3..489.1; road 3080 runs along z ~ 488.9..489.1)
  if (x >= 87.5 && x <= 97.9 && z >= 481.0 && z <= 488.55) return true;
  // Main sunken pit interior & east descending stairs
  if (x >= 64.0 && x <= 117.2 && z >= 469.5 && z <= 488.0) return true;
  // Widened east ramp (suppress narrow 3.3 m OSM road#2808 so our 6.0 m concrete ramp deck renders cleanly)
  if (x >= 117.2 && x <= 123.3 && z >= 466.0 && z <= 488.9) return true;
  // West double-tiered light-well trench (keeps road 3080 sidewalk at z >= 487.2)
  if (x >= 24.0 && x < 64.0 && z >= 475.5 && z <= 486.9) return true;
  return false;
}

// Walkable ground elevation offset integrated into world.ground(x, z):
// - Smooth steeper ramp lift on the widened east ramp (x: 117.2..123.2) & seamless upper landing blend
// - Smooth linear ramp down the east descending concrete pit stairs (x: 110.5..117.2, z: 485..488.2)
// - -3.2 m on main sunken pit floor (x: 64..117.2, z: 469.5..487.5)
// - -2.0 m in west double-tiered vegetated trench (x: 24..64, z: 475.5..486.8)
export function hicksPitOffset(x, z) {
  const ramp = hicksRampLift(x, z);
  if (x < 24.0 || x > 117.2 || z < 469.5 || z > 488.2) return ramp;

  // West double-tiered sunken light-well trench
  if (x < 64.0) {
    return (z >= 475.5 && z <= 486.8) ? HICKS_TRENCH_DROP : ramp;
  }

  // Semicircular brick overlook projects over the pit at upper sidewalk grade
  if (inOverlook(x, z)) return 0;

  // East descending concrete pit stairs (top flush w/ widened east ramp at x=117.2 -> pit floor at x=110.5)
  if (x >= 110.5 && z >= 485.0 && z <= 488.2) {
    const t = clamp01((117.2 - x) / (117.2 - 110.5));
    const topOff = hicksRampLift(117.2, z);
    return topOff + (HICKS_PIT_DROP - topOff) * t;
  }

  // Main sunken pit floor
  if (z <= 487.5) return HICKS_PIT_DROP;

  return ramp;
}

export function buildHicksPit(scene, world, finishMaterial) {
  if (!world?.buildings?.some(b => b.id === HICKS_ID)) return () => {};

  const b = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, finishMaterial);

  // Reference upper street/terrace grade (baseGround without our sunken pit drop)
  const baseAt = (x, z) => world.ground(x, z) - hicksPitOffset(x, z);
  const upperY = (x, z) => baseAt(x, z) + hicksRampLift(x, z) + 0.28;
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
  function terrainCollar(x0, x1, z0, z1, yOff, color, finish = 4, skirtMask = 15, skirtDepth = 0.65, useRamp = false) {
    const topFn = (x, z) => baseAt(x, z) + (useRamp ? hicksRampLift(x, z) : 0) + yOff;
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
  // North upper Hicks terrace collar sealing terrain edge z = 465.6 (subdivided on east end to follow smooth ramp-top rise)
  terrainCollar(62.0, 106.5, 465.45, 469.58, 0.262, apronConcrete, 4, 1 | 4, 0.65, true);
  terrainCollar(106.5, 112.0, 465.45, 469.58, 0.262, apronConcrete, 4, 1, 0.65, true);
  terrainCollar(112.0, 117.25, 465.45, 469.58, 0.262, apronConcrete, 4, 1, 0.65, true);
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
  // Main pit south sidewalk behind overlook & east planting curb (x: 88.0..110.6)
  terrainCollar(88.0, 110.6, 488.30, 489.95, 0.260, apronConcrete, 4, 0);
  terrainCollar(88.0, 110.6, 489.90, 490.85, 0.19, turf, 0, 2);
  // South sidewalk behind east descending stairs (x: 110.5..117.3)
  terrainCollar(110.5, 117.3, 488.15, 489.95, 0.260, apronConcrete, 4, 0);
  terrainCollar(110.5, 117.3, 489.90, 490.85, 0.19, turf, 0, 2);

  // =========================================================================
  // 2. MAIN SUNKEN PIT FLOOR, CONCRETE LOWER LANDING & MULCH PLANTER BEDS
  // =========================================================================
  slopedSurface(64.0, 117.2, 469.45, 474.65, pitY, concrete, 4);
  slopedSurface(104.2, 117.2, 474.60, 487.55, pitY, concrete, 4);
  slopedSurface(64.0, 104.25, 474.60, 487.55, (x, z) => pitY(x, z) + 0.03, mulch, 0);

  // Low concrete border curb framing the pit mulch bed
  const curbNorthY = pitY(84.5, 474.6);
  wallRibbonX(64.0, 104.3, 474.62, 0.20, curbNorthY + 0.12, curbNorthY + 0.12, curbNorthY - 0.02, curbNorthY - 0.02, concreteDark, 4);
  const curbEY0 = pitY(104.2, 474.6), curbEY1 = pitY(104.2, 487.2);
  quad([104.12, curbEY0 + 0.12, 474.6], [104.12, curbEY1 + 0.12, 487.2], [104.32, curbEY1 + 0.12, 487.2], [104.32, curbEY0 + 0.12, 474.6], concreteDark, 4);
  quad([104.32, curbEY0 - 0.02, 474.6], [104.32, curbEY0 + 0.12, 474.6], [104.32, curbEY1 + 0.12, 487.2], [104.32, curbEY1 - 0.02, 487.2], concreteDark, 4);

  // Pit-rooted evergreens & understory shrubs centered cleanly inside the deep mulch bed (>= 4.5 m clear of all railings & windows)
  pitConifer(73.2, 479.8, pitY(73.2, 479.8) + 0.03, 4.6, 1.45);
  pitConifer(82.4, 478.0, pitY(82.4, 478.0) + 0.03, 4.2, 1.35);
  pitConifer(99.2, 478.2, pitY(99.2, 478.2) + 0.03, 4.4, 1.35);
  shrub(68.2, 482.4, pitY(68.2, 482.4) + 0.03, 0.90, 0.52, 0.82, 0);
  shrub(78.2, 483.2, pitY(78.2, 483.2) + 0.03, 0.85, 0.48, 0.78, 1);
  shrub(100.6, 482.2, pitY(100.6, 482.2) + 0.03, 0.88, 0.50, 0.80, 2);

  // =========================================================================
  // 3. NORTH RETAINING WALL, RECESSED BASEMENT WINDOW BAND & 3-RAIL GUARDRAIL
  // =========================================================================
  const nRimY = baseAt(91.0, 469.5) + 0.28;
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
  b.box(53.2, 0.16, 0.90, 90.6, soffitY + 0.08, 469.18, soffitShade, 4);
  const fasciaH = Math.max(0.45, nRimY + 0.08 - soffitY);
  b.box(42.6, fasciaH, 0.52, 85.2, soffitY + fasciaH * 0.5, 469.36, brick, 1);
  b.box(42.7, 0.11, 0.62, 85.2, nRimY + 0.10, 469.36, limestone, 3);
  // Sloped east end of north retaining fascia & coping rising cleanly with the ramp-top feather (x: 106.5..117.2)
  const nRimE0 = upperY(106.5, 469.42), nRimE1 = upperY(117.2, 469.42);
  wallRibbonX(106.5, 117.25, 469.36, 0.52, nRimE0 + 0.08, nRimE1 + 0.08, soffitY, soffitY, brick, 1);
  wallRibbonX(106.5, 117.25, 469.36, 0.62, nRimE0 + 0.15, nRimE1 + 0.15, nRimE0 + 0.05, nRimE1 + 0.05, limestone, 3);

  // Full-height red-brick flanking & intermediate piers framing the recessed underground window bays (flush under limestone coping)
  for (const [px0, px1] of [[63.9, 66.85], [81.95, 84.05], [97.95, 100.05], [115.15, 117.25]]) {
    const pierTop = upperY(px0, 469.36) + 0.03;
    const pH = pierTop - (nFloorY - 0.12);
    b.box(px1 - px0, pH, 0.86, (px0 + px1) * 0.5, (nFloorY - 0.12) + pH * 0.5, 469.18, brick, 1);
  }

  // Warm-amber exterior wall sconces near east stairs (north-east pier & east retaining wall)
  const sconceY = nFloorY + 2.08;
  b.box(0.18, 0.06, 0.22, 116.1, sconceY + 0.15, 469.72, bronze, 0);
  b.box(0.16, 0.24, 0.16, 116.1, sconceY, 469.75, sconceAmber, 5);
  const stairSconceY = pitY(116.8, 483.8) + 2.05;
  b.box(0.22, 0.06, 0.18, 117.08, stairSconceY + 0.15, 483.8, bronze, 0);
  b.box(0.16, 0.24, 0.16, 117.04, stairSconceY, 483.8, sconceAmber, 5);

  // Continuous 3-rail dark bronze guardrail along upper Hicks terrace rim (x: 64.0..117.2, z = 469.42)
  railX(64.0, 106.5, 469.42, nRimY + 0.14, nRimY + 0.14, 3, 5.4, true);
  railX(106.5, 117.2, 469.42, nRimE0 + 0.15, nRimE1 + 0.15, 3, 5.4);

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

  // South retaining wall + low mulched planting curb east of overlook (x: 97.4..110.55)
  const seRimY = upperY(104.0, 487.2);
  const seBotY = pitY(104.0, 487.2) - 0.25;
  wallRibbonX(97.4, 110.55, 487.22, 0.44, seRimY + 0.06, seRimY + 0.06, seBotY, seBotY, brick, 1);
  // Low limestone-capped brick planting curb bed (x: 97.4..110.6, z: 487.2..488.35) + mulch & shrubs
  b.box(13.2, 0.34, 1.18, 104.0, seRimY + 0.17, 487.78, brickAlt, 1);
  b.box(13.3, 0.08, 1.24, 104.0, seRimY + 0.36, 487.78, limestone, 3);
  quad([97.7, seRimY + 0.41, 487.38], [97.7, seRimY + 0.41, 488.18], [110.3, seRimY + 0.41, 488.18], [110.3, seRimY + 0.41, 487.38], mulch, 0);
  railX(97.4, 110.55, 487.26, seRimY + 0.40, seRimY + 0.40, 4, 4.4);
  for (let i = 0; i < 3; i++) {
    shrub(99.8 + i * 4.1, 487.78, seRimY + 0.40, 0.54, 0.32, 0.36, i);
  }

  // =========================================================================
  // 6. WIDENED & STEEPER EAST RAMPED BRICK-PARAPET BRIDGE (x: 117.2..123.2, 5.28 m clear!)
  //    & EAST CONCRETE PIT STAIRS (x: 110.5..117.2)
  // =========================================================================
  // Subdivided watertight concrete ramp deck following the steeper ~6.1% hicksRampLift profile
  // North apron (z: 465.45..469.4) tapers smoothly into road#2788's curved corner (x <= 121.8) with a flush turf wedge on the east corner
  const rampTopFn = (x, z) => baseAt(x, z) + hicksRampLift(x, z) + 0.270;
  quad(
    [117.15, rampTopFn(117.15, 465.45), 465.45],
    [117.15, rampTopFn(117.15, 469.40), 469.40],
    [123.25, rampTopFn(123.25, 469.40), 469.40],
    [121.65, rampTopFn(121.65, 465.45), 465.45],
    apronConcrete, 4
  );
  // Diagonal east skirt along tapered apron edge (121.65,465.45) -> (123.25,469.40) + flush turf wedge filling the NE grass corner
  quad(
    [121.65, rampTopFn(121.65, 465.45), 465.45],
    [123.25, rampTopFn(123.25, 469.40), 469.40],
    [123.25, rampTopFn(123.25, 469.40) - 0.75, 469.40],
    [121.65, rampTopFn(121.65, 465.45) - 0.75, 465.45],
    apronConcrete, 4
  );
  const turfCornerFn = (x, z) => baseAt(x, z) + hicksRampLift(x, z) + 0.16;
  quad(
    [121.65, turfCornerFn(121.65, 465.45), 465.45],
    [123.25, turfCornerFn(123.25, 469.40), 469.40],
    [124.40, turfCornerFn(124.40, 469.40), 469.40],
    [124.40, turfCornerFn(124.40, 465.45), 465.45],
    turf, 0
  );
  const rampZStops = [469.4, 471.0, 475.0, 479.0, 483.0, 486.8, 489.0, 490.85];
  for (let i = 0; i < rampZStops.length - 1; i++) {
    const z0 = rampZStops[i], z1 = rampZStops[i + 1];
    const mask = (i === rampZStops.length - 2 ? 2 : 0) | 8;
    terrainCollar(117.15, 123.25, z0, z1, 0.270, apronConcrete, 4, mask, 0.85, true);
  }
  // Solid vertical brick retaining wall beneath west edge of widened east ramp (-X normal facing west into pit)
  const eWallStops = [469.4, 471.0, 475.0, 479.0, 483.0, 485.0];
  const eWallBot = pitY(117.2, 485.0) - 0.25;
  for (let i = 0; i < eWallStops.length - 1; i++) {
    const z0 = eWallStops[i], z1 = eWallStops[i + 1];
    const y0 = upperY(117.2, z0) + 0.08, y1 = upperY(117.2, z1) + 0.08;
    quad([117.20, eWallBot, z0], [117.20, eWallBot, z1], [117.20, y1, z1], [117.20, y0, z0], brick, 1);
  }

  // Piecewise-sloped red-brick parapet walls & limestone coping hugging the steeper ramp curve with zero underside gap
  function bridgeParapet(px, zPts) {
    const halfW = 0.19, capHalfW = 0.23;
    for (let i = 0; i < zPts.length - 1; i++) {
      const z0 = zPts[i], z1 = zPts[i + 1];
      const y0 = upperY(px, z0), y1 = upperY(px, z1);
      const yBot0 = baseAt(px, z0) - 0.25, yBot1 = baseAt(px, z1) - 0.25;
      const yTop0 = y0 + 0.90, yTop1 = y1 + 0.90;
      const yCap0 = yTop0 + 0.10, yCap1 = yTop1 + 0.10;
      // Brick wall body (top + east + west faces)
      quad([px - halfW, yTop0, z0], [px - halfW, yTop1, z1], [px + halfW, yTop1, z1], [px + halfW, yTop0, z0], brick, 1);
      quad([px + halfW, yBot0, z0], [px + halfW, yTop0, z0], [px + halfW, yTop1, z1], [px + halfW, yBot1, z1], brick, 1);
      quad([px - halfW, yBot1, z1], [px - halfW, yTop1, z1], [px - halfW, yTop0, z0], [px - halfW, yBot0, z0], brick, 1);
      // Indiana limestone coping cap (top + east + west faces)
      quad([px - capHalfW, yCap0, z0], [px - capHalfW, yCap1, z1], [px + capHalfW, yCap1, z1], [px + capHalfW, yCap0, z0], limestone, 3);
      quad([px + capHalfW, yTop0, z0], [px + capHalfW, yCap0, z0], [px + capHalfW, yCap1, z1], [px + capHalfW, yTop1, z1], limestone, 3);
      quad([px - capHalfW, yTop1, z1], [px - capHalfW, yCap1, z1], [px - capHalfW, yCap0, z0], [px - capHalfW, yTop0, z0], limestone, 3);
    }
    for (const ez of [zPts[0], zPts[zPts.length - 1]]) {
      const ey = upperY(px, ez);
      const eBot = baseAt(px, ez) - 0.28;
      const pierH = ey + 1.02 - eBot;
      b.box(0.48, pierH, 0.48, px, eBot + pierH * 0.5, ez, brickWarm, 1);
      b.box(0.56, 0.11, 0.56, px, ey + 1.05, ez, limestone, 3);
    }
  }
  bridgeParapet(117.38, [469.4, 471.0, 475.0, 479.0, 483.0, 484.85]); // West parapet stops cleanly at east stair entry
  bridgeParapet(123.02, [469.4, 471.0, 475.0, 479.0, 483.0, 486.8, 488.60]); // Continuous east parapet

  // East descending concrete pit stairs (x: 110.5..117.2, z: 485.0..488.2) — lean continuous tread+riser quads
  const stXTop = 117.2, stXBot = 110.5;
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
  const stSouthTop = upperY(113.8, 488.25);
  wallRibbonX(110.5, 117.3, 488.35, 0.40, stSouthTop + 0.06, stSouthTop + 0.06, stYBot - 0.18, stYBot - 0.18, concreteDark, 4);
  wallRibbonX(110.5, 117.3, 488.35, 0.48, stSouthTop + 0.14, stSouthTop + 0.14, stSouthTop + 0.05, stSouthTop + 0.05, limestone, 3);
  railX(110.5, 117.2, 488.35, stSouthTop + 0.14, stSouthTop + 0.14, 4, 3.4);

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

    // Sunken light-well shrubs & compact centered evergreens (clear of both north & south fences)
    const sx = x0 + 3.4, sz = 480.4 + (i % 2) * 1.4;
    shrub(sx, sz, trenchY(sx, sz), 0.95, 0.52, 0.88, i);
    shrub(x0 + 7.4, 482.2 - (i % 2) * 1.4, trenchY(x0 + 7.4, 481.6), 0.85, 0.46, 0.78, i + 1);
    if (i === 1 || i === 2) {
      const cx = x0 + 5.2, cz = 481.1;
      pitConifer(cx, cz, trenchY(cx, cz), 3.4 + (i % 2) * 0.25, 1.15);
    }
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
  b.box(0.56, stepTopY - stepBotY, 12.15, 64.0, (stepTopY + stepBotY) * 0.5, 481.45, brickAlt, 1);
  b.box(0.64, 0.09, 12.20, 64.0, stepTopY + 0.04, 481.45, limestone, 3);
  // Full-height vertical seal pier closing the south-wall step transition at x = 64.0, z = 487.0
  const swJuncTop = upperY(64.0, 487.0) + 0.15;
  b.box(0.56, swJuncTop - stepBotY, 0.72, 64.0, (swJuncTop + stepBotY) * 0.5, 487.02, concreteDark, 4);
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
