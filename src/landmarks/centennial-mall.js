import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Authentic Purdue Centennial Mall corridor (Wetherill / Stanley Coulter -> WALC / Bell Tower -> Engineering Mall)
// Calibrated directly to Tippecanoe County Spring 2025 3 cm/px true-ortho aerials, 2012/2021/2024 leaf-off aerials,
// and official Rundell Ernstberger Associates (REA) Centennial Mall & Potter Quad ground photography:
//
// 1. Rush Crossing (z = 243.3, x = -5.5..+10.35, 52 ft = 15.85 m):
//    The historic replica Purdue Railroad tracks embedded flush across Centennial Mall between Stanley Coulter Hall
//    and Wetherill Laboratory of Chemistry — dual gleaming steel I-rails at true 1.435 m US standard gauge, 26 dark
//    granite crossties, Indiana limestone curb borders, and west bronze dedication plaque.
// 2. Iconic Side-by-Side Round Flowerpots in the Middle of Centennial Mall (2021-2025 aerial verified):
//    - South pair right north of Central Drive (fronting WALC SW & Bell Tower): (2.75, 186.2) & (7.45, 186.2)
//    - North pair at the north end of the WALC Centennial Mall block:          (1.40, 75.8)  & (6.80, 75.8)
//    - Plus the 4 matching round stone plaza planters at Class of 1950 / Oval Dr plaza (-14.4/-7.1, 270.3/278.5)
// 3. Centennial Mall REA Landscape Spine (z = 74..286):
//    - Split-face Indiana limestone raised planter & seat-wall beds along the bike-path median & WALC/Wetherill edge
//    - Classical square-pedestal limestone flower urns along WALC's west arcade
//    - Pale-limestone zebra crosswalk bands along the Centennial Mall bike path (road#2979) & Central Dr crossing
//    - Black tubular-steel bike-rack bays tucked into the exact 2025 aerial niches
//    - Black steel guardrails along WALC's SW raised patio/ramp & 6 vehicle bollards across Oval Drive entry
//    - Iconic Purdue twin hanging pink-petunia lamppost flower baskets along the bike-path median
//
// Budget: 2 merged draw calls (shell + detail), 0 new textures, ~5.5k tris total.
// Distance-culled around (3.0, 175.0) -> +0 tris / +0 draw calls at PMU (364 m away) on Low, Medium, AND High!

const limestone = '#cfc5b3';
const limestoneSplit = '#b9ae9a';
const limestoneCap = '#ddd4c4';
const limestoneDark = '#948a7a';
const potRim = '#d4cbb9';
const potBody = '#bfb5a2';
const mulch = '#46372c';
const railSteel = '#96a0a8';
const railFlange = '#4f555b';
const tieDark = '#4a4743';
const bronze = '#7a5d36';
const crosswalkStone = '#c8c3b8';
const darkSteel = '#22262b';
const lampPost = '#1e2226';

const greens = ['#3b5e36', '#4a6e3e', '#557845', '#2f4e32'];
const hedgeGreen = '#2b4a2f';
const autumnShrub = '#7d4433';
const goldFlowers = ['#e4b938', '#d9a42c', '#ecc852'];
const pinkPetunia = ['#cf4d93', '#df66a9', '#b83c80', '#e889bc'];

function hash(x, z, s = 1) {
  return ((Math.imul(Math.round(x * 131) ^ (Math.round(z * 73) << 7) ^ s, 1597334677) >>> 0) % 8191) / 8190;
}

export function buildCentennialMall(scene, world, material) {
  const origin = { x: 3.0, y: 0, z: 175.0 };
  const shell = landmarkBuilder(scene, origin, material);
  const detail = landmarkBuilder(scene, origin, material);

  const gAt = (x, z) => world.ground(x, z);
  const lx = x => x - origin.x;
  const lz = z => z - origin.z;

  const cyl6 = new T.CylinderGeometry(1, 1, 1, 6);
  const foliageGeo = new T.DodecahedronGeometry(1, 0);
  const bloomGeo = new T.OctahedronGeometry(1, 0);

  function rbox(target, w, h, d, x, y, z, color, finish = 0, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(lx(x), y, lz(z));
    target.add(g, color, finish);
  }

  function addShrub(target, x, y, z, rx, ry, rz, color, yaw = 0, small = false) {
    const g = (small ? bloomGeo : foliageGeo).clone();
    g.scale(rx, ry, rz);
    if (yaw) g.rotateY(yaw);
    g.translate(lx(x), y, lz(z));
    target.add(g, color, 4);
  }

  function addCyl(target, geo, rt, h, x, y, z, color, finish = 3) {
    const g = geo.clone();
    g.scale(rt, h, rt);
    g.translate(lx(x), y, lz(z));
    target.add(g, color, finish);
  }

  // =========================================================================
  // 1. RUSH CROSSING — 52-FOOT EMBEDDED RAILROAD RAILS (z = 243.3, x = -5.5..+10.35)
  //    Between Stanley Coulter Hall & Wetherill Laboratory of Chemistry
  // =========================================================================
  {
    const zCenter = 243.30;
    const xStart = -5.50;
    const xEnd = 10.35; // 15.85 m = 52.0 ft exact
    const halfGauge = 0.7175; // 1.435 m US standard railroad gauge
    const xSpan = xEnd - xStart;

    // Segmented along x so the entire 52-ft crossing hugs Centennial Mall's gentle slope with zero clipping
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const a = xStart + (xSpan * i) / segs;
      const b = xStart + (xSpan * (i + 1)) / segs;
      const mx = (a + b) * 0.5;
      const segW = b - a + 0.04;
      const ya = gAt(a, zCenter), yb = gAt(b, zCenter);
      const ym = (ya + yb) * 0.5;
      const rz = Math.atan2(yb - ya, b - a);

      // Flush recessed dark granite track bed & Indiana limestone north/south edge borders
      rbox(shell, segW, 0.030, 2.52, mx, ym + 0.285, zCenter, '#6e6b65', 3, 0, 0, rz);
      for (const s of [-1, 1]) {
        rbox(shell, segW, 0.040, 0.22, mx, ym + 0.286, zCenter + s * 1.32, limestone, 3, 0, 0, rz);
      }

      // Twin parallel gleaming steel railroad rails (flange groove + raised bright steel I-rail head)
      for (const s of [-1, 1]) {
        const zr = zCenter + s * halfGauge;
        const yrA = gAt(a, zr), yrB = gAt(b, zr);
        const yrM = (yrA + yrB) * 0.5;
        const rSlope = Math.atan2(yrB - yrA, b - a);
        rbox(shell, segW, 0.026, 0.14, mx, yrM + 0.296, zr, railFlange, 0, 0, 0, rSlope);
        rbox(shell, segW, 0.038, 0.068, mx, yrM + 0.317, zr, railSteel, 0, 0, 0, rSlope);
      }
    }

    // 26 dark charcoal/timber-toned granite railroad crossties spanning perpendicular across the tracks
    const tieCount = 26;
    for (let i = 0; i < tieCount; i++) {
      const tx = xStart + 0.30 + ((xSpan - 0.60) * i) / (tieCount - 1);
      const ty = gAt(tx, zCenter);
      shell.box(0.22, 0.036, 2.28, lx(tx), ty + 0.290, lz(zCenter), tieDark, 3);
    }

    // West limestone & bronze Rush Crossing commemorative marker inset beside the track end
    const px = -6.15;
    const py = gAt(px, zCenter);
    detail.box(0.76, 0.08, 1.06, lx(px), py + 0.31, lz(zCenter), limestoneCap, 3);
    detail.box(0.58, 0.025, 0.84, lx(px), py + 0.355, lz(zCenter), bronze, 0);
  }

  // =========================================================================
  // 2. ICONIC SIDE-BY-SIDE ROUND FLOWERPOTS IN THE MIDDLE OF THE PATHWAY
  //    Verified against 2021, 2024 & Spring 2025 3 cm/px aerials
  // =========================================================================
  function addRoundFlowerpot(x, z, radius = 0.64, height = 0.82, bloomKind = 'mixed') {
    const baseY = gAt(x, z) + 0.286;
    // Recessed plinth shadow collar
    addCyl(shell, cyl6, radius * 0.82, 0.14, x, baseY + 0.07, z, limestoneDark, 3);
    // Main precast concrete/limestone planter body (slight taper)
    const body = new T.CylinderGeometry(radius, radius * 0.86, height - 0.18, 6);
    body.translate(lx(x), baseY + 0.14 + (height - 0.18) * 0.5, lz(z));
    shell.add(body, potBody, 3);
    // Thick rolled precast rim collar
    addCyl(shell, cyl6, radius * 1.08, 0.13, x, baseY + height - 0.04, z, potRim, 3);
    // Dark topsoil bed inside rim
    addCyl(shell, cyl6, radius * 0.94, 0.05, x, baseY + height + 0.015, z, mulch, 4);

    // Lush overflowing foliage & seasonal Purdue flowers
    const seed = Math.round(x * 17 + z * 31);
    const crownY = baseY + height + 0.24;
    // Central tall ornamental fountain-grass plume
    addShrub(detail, x, crownY + 0.24, z, radius * 0.44, 0.44, radius * 0.44, greens[0], hash(x, z, 1) * 3, true);
    // 4 surrounding lush leafy mounds spilling slightly over the rim
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + hash(x, z, i + 3) * 0.5;
      const r = radius * 0.50;
      const fx = x + Math.cos(a) * r;
      const fz = z + Math.sin(a) * r;
      addShrub(detail, fx, crownY + 0.02, fz, 0.32, 0.22, 0.32, greens[(i + seed) % greens.length], a, true);
      const col = bloomKind === 'gold'
        ? goldFlowers[i % goldFlowers.length]
        : (i % 2 === 0 ? pinkPetunia[(i + seed) % pinkPetunia.length] : goldFlowers[(i + seed) % goldFlowers.length]);
      addShrub(detail, fx + Math.cos(a) * 0.10, crownY + 0.17, fz + Math.sin(a) * 0.10, 0.18, 0.14, 0.18, col, a + 0.7, true);
    }
  }

  // South pair — DEAD CENTER in the Centennial Mall walkway right north of Central Drive (user screenshot!)
  addRoundFlowerpot(2.75, 186.20, 0.66, 0.84, 'mixed');
  addRoundFlowerpot(7.45, 186.20, 0.66, 0.84, 'mixed');

  // North pair — exact symmetric twin pair at the north end of the WALC Centennial Mall block
  addRoundFlowerpot(1.40, 75.80, 0.66, 0.84, 'mixed');
  addRoundFlowerpot(6.80, 75.80, 0.66, 0.84, 'mixed');

  // 4 matching round stone plaza planters framing the Class of 1950 / Oval Dr plaza (z = 270.3 & 278.5)
  for (const [px, pz] of [[-14.4, 270.3], [-7.1, 270.3], [-14.4, 278.5], [-7.1, 278.5]]) {
    addRoundFlowerpot(px, pz, 0.62, 0.80, 'gold');
  }

  // =========================================================================
  // 3. CENTENNIAL MALL RAISED INDIANA-LIMESTONE PLANTER & SEAT-WALL BEDS
  //    Exact 2025 aerial layout along West Median (x = -1.90..+0.48) & East WALC Row (x = 9.25..11.75)
  // =========================================================================
  function addPlanterBed(x0, x1, z0, z1, style = 'perennial') {
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const w = x1 - x0;
    const len = z1 - z0;
    const yn = gAt(cx, z0), ys = gAt(cx, z1);
    const ym = (yn + ys) * 0.5 + 0.286;
    const rx = -Math.atan2(ys - yn, len);

    // Flush perimeter split-face limestone curb framing the planting bed
    const curbH = 0.22;
    rbox(shell, 0.20, curbH, len, x0 + 0.10, ym + curbH * 0.5, cz, limestoneSplit, 3, rx);
    rbox(shell, 0.20, curbH, len, x1 - 0.10, ym + curbH * 0.5, cz, limestoneSplit, 3, rx);
    // Dark mulch soil fill
    rbox(shell, w - 0.34, 0.14, Math.max(0.5, len - 1.10), cx, ym + 0.08, cz, mulch, 4, rx);

    // Iconic split-face Indiana limestone seat-wall bench caps at NORTH & SOUTH ends of every bed
    for (const ez of [z0 + 0.36, z1 - 0.36]) {
      const ey = gAt(cx, ez) + 0.286;
      shell.box(w + 0.14, 0.44, 0.68, lx(cx), ey + 0.22, lz(ez), limestoneSplit, 3);
      shell.box(w + 0.24, 0.11, 0.78, lx(cx), ey + 0.495, lz(ez), limestoneCap, 3);
    }

    // Lush seasonal plantings matching REA photos (ornamental grasses, yellow Black-Eyed Susans, red shrubs, evergreens)
    const innerLen = Math.max(1.2, len - 1.75);
    const count = Math.max(2, Math.min(6, Math.round(innerLen / 3.4)));
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const pz = z0 + 0.90 + f * innerLen;
      const px = cx + (hash(cx, pz, 11) - 0.5) * (w * 0.38);
      const py = gAt(px, pz) + 0.286 + 0.18;
      if (style === 'evergreen') {
        const r = 0.66 + hash(px, pz, 2) * 0.22;
        addShrub(detail, px, py + 0.44, pz, r, 0.60 + hash(px, pz, 3) * 0.22, r * 1.20, hedgeGreen, hash(px, pz, 4) * 3, true);
      } else {
        const r = 0.50 + hash(px, pz, 5) * 0.20;
        const col = (style === 'autumn' && i % 2 === 0)
          ? autumnShrub
          : greens[i % greens.length];
        addShrub(detail, px, py + 0.22, pz, r, 0.34 + hash(px, pz, 6) * 0.16, r * 1.15, col, hash(px, pz, 7) * 3, true);
        if (style === 'perennial' && i % 2 === 0) {
          addShrub(detail, px + 0.18, py + 0.36, pz + 0.12, 0.25, 0.16, 0.25, goldFlowers[i % goldFlowers.length], i, true);
        }
      }
    }
  }

  // West Median Beds (separating bike path x=-5.0..-1.6 from main promenade x=+0.8..+9.0; clear of E-W bike path #3488 at z=78.0..80.9)
  addPlanterBed(-1.90, 0.45, 81.8, 87.0, 'evergreen');
  addPlanterBed(-1.90, 0.45, 89.2, 99.6, 'evergreen');
  addPlanterBed(-1.90, 0.45, 110.2, 117.0, 'perennial');
  addPlanterBed(-1.85, 0.48, 121.2, 151.6, 'perennial'); // Long signature bed opposite Bell Tower & WALC main plaza
  addPlanterBed(-1.65, 0.55, 156.2, 162.6, 'autumn');
  addPlanterBed(-1.45, 0.65, 178.4, 186.6, 'autumn');    // Directly west of the 2 side-by-side flowerpots (clear of bike path #2979)
  addPlanterBed(-1.25, 0.75, 201.8, 211.0, 'perennial');
  addPlanterBed(-1.25, 0.80, 222.5, 235.0, 'evergreen'); // Just north of Rush Crossing
  addPlanterBed(-1.30, 0.80, 251.2, 263.8, 'evergreen'); // Just south of Rush Crossing

  // East WALC / Wetherill Beds (x = 9.25..11.75 — clear of E-W bike path #3488 at z=78.0..80.9 & walc.js planters)
  addPlanterBed(9.25, 11.75, 81.8, 87.2, 'perennial');
  addPlanterBed(9.25, 11.75, 89.5, 97.0, 'perennial');
  addPlanterBed(9.25, 11.75, 101.2, 108.2, 'perennial');
  addPlanterBed(9.25, 11.75, 128.4, 137.4, 'perennial');
  addPlanterBed(9.25, 11.75, 158.0, 164.2, 'perennial');
  addPlanterBed(9.25, 11.75, 167.2, 175.0, 'perennial');
  addPlanterBed(9.25, 11.75, 178.4, 186.6, 'autumn');    // Directly east of the 2 side-by-side flowerpots!
  addPlanterBed(9.25, 11.75, 202.0, 208.2, 'perennial');
  addPlanterBed(9.25, 11.75, 211.6, 221.2, 'perennial');
  addPlanterBed(9.25, 11.75, 263.5, 274.2, 'perennial');

  // 4 Classical Square-Pedestal Limestone Flower Urns along WALC's West Arcade (cm_photo_2 & cm_photo_4)
  for (const [ux, uz] of [[15.3, 116.5], [15.3, 129.8], [15.3, 146.5], [15.3, 160.5]]) {
    const uy = gAt(ux, uz) + 0.292;
    shell.box(1.12, 0.14, 1.12, lx(ux), uy + 0.07, lz(uz), limestoneDark, 3);
    shell.box(0.96, 0.86, 0.96, lx(ux), uy + 0.57, lz(uz), limestone, 3);
    shell.box(1.06, 0.10, 1.06, lx(ux), uy + 1.05, lz(uz), limestoneCap, 3);
    const bowl = new T.CylinderGeometry(0.60, 0.28, 0.34, 6);
    bowl.translate(lx(ux), uy + 1.27, lz(uz));
    shell.add(bowl, limestoneCap, 3);
    addShrub(detail, ux, uy + 1.56, uz, 0.42, 0.24, 0.42, greens[1], uz, true);
    addShrub(detail, ux + 0.14, uy + 1.66, uz - 0.10, 0.20, 0.14, 0.20, pinkPetunia[0], ux, true);
  }

  // =========================================================================
  // 4. BIKE-PATH ZEBRA CROSSWALK BARS (road#2979 x = -3.7 & Central Drive)
  //    Signature Centennial Mall pale limestone ladder bars crossing the dark bike lane
  // =========================================================================
  function bikeCenterX(z) {
    if (z <= 120.2) return T.MathUtils.lerp(-3.9, -3.7, T.MathUtils.clamp((z - 79.2) / 41.0, 0, 1));
    if (z <= 176.6) return T.MathUtils.lerp(-3.7, -3.4, (z - 120.2) / 56.4);
    if (z <= 215.8) return T.MathUtils.lerp(-3.4, -3.0, (z - 176.6) / 39.2);
    return -3.1;
  }

  const bikeCrossings = [
    [82.0, 87.5], [89.5, 95.5], [111.5, 117.0], [122.0, 128.0],
    [140.0, 146.5], [156.5, 162.5], [170.0, 175.8], [179.0, 186.2],
    [202.0, 209.0], [251.5, 258.5], [268.0, 274.5],
  ];
  for (const [z0, z1] of bikeCrossings) {
    for (let z = z0; z <= z1; z += 1.05) {
      const cx = bikeCenterX(z);
      const y = gAt(cx, z) + 0.299;
      shell.box(2.38, 0.014, 0.48, lx(cx), y, lz(z), crosswalkStone, 3);
    }
  }
  // East-West Central Drive bike-lane crosswalk just west of the main intersection (x = -11.8..-6.2, z = 191.5)
  for (let x = -11.8; x <= -6.2; x += 1.12) {
    const y = gAt(x, 191.5) + 0.299;
    shell.box(0.52, 0.014, 2.30, lx(x), y, lz(191.5), crosswalkStone, 3);
  }

  // =========================================================================
  // 5. BLACK STEEL BIKE-RACK BAYS, WALC RAMP RAILINGS, BOLLARDS & HANGING PETUNIA BASKETS
  // =========================================================================
  function addBikeRackRow(x, z0, z1, step = 1.10) {
    for (let z = z0; z <= z1; z += step) {
      const y = gAt(x, z) + 0.286;
      detail.box(0.045, 0.78, 0.045, lx(x - 0.34), y + 0.39, lz(z), darkSteel, 0);
      detail.box(0.045, 0.78, 0.045, lx(x + 0.34), y + 0.39, lz(z), darkSteel, 0);
      detail.box(0.73, 0.048, 0.048, lx(x), y + 0.78, lz(z), darkSteel, 0);
    }
  }
  addBikeRackRow(-0.72, 100.8, 108.6, 1.10);
  addBikeRackRow(-0.72, 164.0, 173.8, 1.10);
  addBikeRackRow(-0.72, 265.2, 273.2, 1.15);
  addBikeRackRow(-8.20, 195.8, 200.6, 1.15);

  // WALC SW patio & ADA ramp black steel railings (cm_photo_1.jpg: x = 15.85..18.6, z = 161..185.6)
  function addSteelRail(ax, az, bx, bz, h = 0.96) {
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const yaw = Math.atan2(dx, dz);
    const ya = gAt(ax, az) + 0.286, yb = gAt(bx, bz) + 0.286;
    const ym = (ya + yb) * 0.5;
    const slope = Math.atan2(yb - ya, len);
    const posts = Math.max(2, Math.round(len / 1.8) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const px = ax + dx * t, pz = az + dz * t;
      const py = gAt(px, pz) + 0.286;
      detail.box(0.052, h, 0.052, lx(px), py + h * 0.5, lz(pz), darkSteel, 0);
    }
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    rbox(detail, 0.048, 0.042, len, mx, ym + h - 0.02, mz, darkSteel, 0, -slope, yaw);
    rbox(detail, 0.034, 0.032, len, mx, ym + h * 0.52, mz, darkSteel, 0, -slope, yaw);
    rbox(detail, 0.036, 0.032, len, mx, ym + 0.14, mz, darkSteel, 0, -slope, yaw);
  }
  addSteelRail(15.85, 161.0, 15.85, 174.5, 0.96);
  addSteelRail(15.85, 178.2, 15.85, 185.6, 0.96);
  addSteelRail(15.85, 185.6, 18.60, 185.6, 0.96);

  // 5 Black Steel Vehicle Bollards blocking cars from entering Centennial Mall pedestrian promenade from Oval Drive (z = 285.6; clear of bike lanes #2979 & #2920)
  for (const bx of [-0.6, 1.8, 4.2, 6.6, 9.0]) {
    const by = gAt(bx, 285.6) + 0.286;
    addCyl(detail, cyl6, 0.095, 0.94, bx, by + 0.47, 285.6, darkSteel, 0);
    addCyl(detail, cyl6, 0.105, 0.06, bx, by + 0.95, 285.6, '#d4af37', 0);
  }

  // Iconic Purdue Hanging Pink-Petunia Lamppost Flower Baskets along Centennial Mall median (cm_photo_0.jpg)
  for (const [bx, bz] of [[-1.65, 92.5], [-1.65, 118.5], [-1.65, 148.5], [-1.35, 176.5], [-1.15, 205.5]]) {
    const by = gAt(bx, bz) + 0.286;
    addCyl(detail, cyl6, 0.065, 3.65, bx, by + 1.82, bz, lampPost, 0);
    detail.box(0.04, 0.05, 1.34, lx(bx), by + 3.55, lz(bz), lampPost, 0);
    for (const dz of [-0.56, 0.56]) {
      addShrub(detail, bx, by + 3.28, bz + dz, 0.35, 0.30, 0.35, pinkPetunia[0], bz + dz, true);
      addShrub(detail, bx + 0.10, by + 3.16, bz + dz, 0.25, 0.22, 0.25, pinkPetunia[1], bz - dz, true);
    }
  }

  cyl6.dispose();
  foliageGeo.dispose();
  bloomGeo.dispose();

  const shellModel = shell.finish('Centennial Mall Rush Crossing, flowerpots & limestone planters');
  const detailModel = detail.finish('Centennial Mall plantings, bike racks, railings & bollards');

  const cx = origin.x, cz = origin.z;
  return function updateCentennialMall(camPos, tier = 1) {
    const pos = camPos?.position || camPos;
    if (!pos) return;
    const dx = pos.x - cx, dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    // Tight tiered culling: 100% visible along Centennial Mall / Bell Tower / WALC / Wetherill / Engineering Mall,
    // and +0 tris / +0 draw calls at PMU (364 m away) on Low, Medium, AND High!
    const shellMax = tier === 0 ? 165 : tier === 1 ? 235 : 295;
    const detailMax = tier === 0 ? 120 : tier === 1 ? 165 : 225;
    if (shellModel) shellModel.visible = d2 < shellMax * shellMax;
    if (detailModel) detailModel.visible = d2 < detailMax * detailMax;
  };
}
