import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Bespoke Dudley Hall & Lambertus Hall (Engineering & Polytechnic Gateway Complex, OSM 860822250),
// Grissom Hall's de Bedout Piazza + Toru Oba's "Balance" (Baransu) water sculpture (OSM 241.6, 231.3),
// seamless Lambertus south terracotta brick terrace connecting flush into Potter Plaza (x >= 208.5),
// and the Dudley-Knoy east courtyard patio.
//
// Calibrated directly to Esri high-res ortho aerials, OSM footprints/entrances, Ennead/BSA Gateway
// architectural documentation, and Purdue IE de Bedout Piazza references.
//
// Zero overlap with src/landmarks/potter-plaza.js (which ends at x = 208.5) and strictly clear of
// Central Drive bikeway (z = 196.5..197.4) and surrounding walkways.
//
// Budget: 3 merged draw calls total (Gateway building shell + plaza hardscape/water shell +
// tables/chairs/benches/greenery detail), 0 new textures, distance-culled around (224, 185) ->
// +0 draw calls at 210 W Wood St & PMU!

export const GATEWAY_ID = 860822250;
export const GATEWAY_HEIGHT = 19.2;
export const KNOY_ID = 117146487;
export const KNOY_HEIGHT = 17.4;
export const gatewayLandmark = [
  'Dudley & Lambertus Hall',
  'Dudley & Lambertus Hall',
  213.9,
  152.0,
  [224.0, 184.0, 0.06],
  '363 N. Grant St.',
  [224.0, 180.0],
  [214.0, 165.0],
];

// Exact 12 sawtooth fin south tips traced from OSM 860822250 (east -> west)
const SAWTOOTH_TIPS = [
  [253.0, 174.6],
  [243.0, 175.4],
  [236.0, 175.4],
  [229.1, 175.4],
  [222.2, 175.4],
  [215.3, 175.4],
  [208.4, 175.4],
  [201.4, 175.5],
  [194.4, 175.6],
  [187.4, 175.7],
  [180.5, 175.6],
  [173.6, 175.6],
];

// Material palette matching Ennead/BSA Gateway Complex + Purdue REA Indiana limestone & brick
const slateDark = '#3a4046';
const slateMid = '#484f56';
const slateTrim = '#666e75';
const finMullionLight = '#9ba2a8';
const precastFin = '#ced2d5';
const precastFinBright = '#dfe2e4';
const precastFinShade = '#b4bac0';
const metalCoping = '#b7bcc0';
const brickGateway = '#8e5143';
const brickWarm = '#9c5c4a';
const terracottaRoof = '#a66852';
const glassDay = '#36505e';
const glassWarm = '#e4be78';
const mullionDark = '#292e33';
const roofDark = '#3d4145';
const ductSilver = '#9aa1a7';

const brickPaver = '#9f6c5a';
const piazzaPaver = '#c8bca7';
const concreteDeck = '#b8b2a6';
const limestone = '#cfc5b3';
const limestoneSplit = '#b9ae9a';
const limestoneCap = '#ded5c5';
const graniteDark = '#4a4e52';
const boulderStone = '#7c7870';
const boulderLight = '#969188';
const waterTeal = '#4a8596';
const waterFoam = '#dbe9ec';
const cedar = '#946542';
const darkBronze = '#2a2d30';
const darkSteel = '#22262b';
const umbrellaDark = '#2c353d';
const mulch = '#46372c';

const greens = ['#3b5e36', '#4a6e3e', '#557845', '#2f4e32'];
const hedgeGreen = '#2b4a2f';
const autumnShrub = '#7d4433';
const goldFlowers = ['#e4b938', '#d9a42c', '#ecc852'];

function hash(x, z, s = 1) {
  return ((Math.imul(Math.round(x * 131) ^ (Math.round(z * 73) << 7) ^ s, 1597334677) >>> 0) % 8191) / 8190;
}

export function buildGrissomPotterPlaza(scene, world, material) {
  const origin = { x: 224.0, y: 0, z: 185.0 };
  const bldg = landmarkBuilder(scene, origin, material);
  const plaza = landmarkBuilder(scene, origin, material);
  const detail = landmarkBuilder(scene, origin, material);

  const gAt = (x, z) => world.ground(x, z);
  const lx = x => x - origin.x;
  const lz = z => z - origin.z;

  const cyl8 = new T.CylinderGeometry(1, 1, 1, 8);
  const cyl12 = new T.CylinderGeometry(1, 1, 1, 12);
  const foliageGeo = new T.DodecahedronGeometry(1, 0);
  const boulderGeo = new T.DodecahedronGeometry(1, 1);

  function addBox(target, w, h, d, x, y, z, color, finish = 0, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(lx(x), y, lz(z));
    target.add(g, color, finish);
  }

  function addCyl(target, geo, rt, h, x, y, z, color, finish = 0, rb = rt) {
    const g = rb === rt ? geo.clone() : new T.CylinderGeometry(rt, rb, 1, 10);
    if (rb === rt) g.scale(rt, h, rt);
    else g.scale(1, h, 1);
    g.translate(lx(x), y, lz(z));
    target.add(g, color, finish);
  }

  function addShrub(x, y, z, rx, ry, rz, color, yaw = 0) {
    const g = foliageGeo.clone();
    g.scale(rx, ry, rz);
    if (yaw) g.rotateY(yaw);
    g.translate(lx(x), y, lz(z));
    detail.add(g, color, 4);
  }

  function addRetainingWall(x0, z0, x1, z1, h0, h1, thickness = 0.42, capOverhang = 0.08, grounded = true) {
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) return;
    const yaw = Math.atan2(-dz, dx);
    const segs = Math.max(1, Math.round(len / 5.5));
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs, tm = (t0 + t1) * 0.5;
      const sx = x0 + dx * tm, sz = z0 + dz * tm;
      const xa = x0 + dx * t0, za = z0 + dz * t0;
      const xb = x0 + dx * t1, zb = z0 + dz * t1;
      const segLen = len / segs + 0.04;
      const ya = gAt(xa, za) + (grounded ? 0.28 : 0);
      const yb = gAt(xb, zb) + (grounded ? 0.28 : 0);
      const hm = h0 + (h1 - h0) * tm;
      const ym = (ya + yb) * 0.5;
      const tilt = Math.atan2(yb - ya, len / segs);
      const skirt = 0.34;
      const bodyH = hm + skirt - 0.10;
      addBox(plaza, segLen, bodyH, thickness, sx, ym - skirt + bodyH * 0.5, sz, limestoneSplit, 3, 0, yaw, tilt);
      addBox(plaza, segLen + 0.03, 0.11, thickness + capOverhang * 2, sx, ym + hm - 0.055, sz, limestoneCap, 3, 0, yaw, tilt);
    }
  }

  function addCedarBench(x, z, len, yaw, lift) {
    const y = gAt(x, z) + 0.28 + lift;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const u of [-len * 0.36, len * 0.36]) {
      addBox(detail, 0.07, 0.08, 0.42, x + u * c, y + 0.04, z - u * s, darkSteel, 0, 0, yaw);
    }
    for (const v of [-0.14, 0, 0.14]) {
      addBox(detail, len, 0.045, 0.105, x + v * s, y + 0.095, z + v * c, cedar, 4, 0, yaw);
    }
  }

  function addPatioTable(x, z, withUmbrella = false) {
    const y = gAt(x, z) + 0.29;
    // Pedestal base + central column + round perforated dark-bronze tabletop
    addCyl(detail, cyl8, 0.30, 0.035, x, y + 0.018, z, darkBronze, 2);
    addCyl(detail, cyl8, 0.045, 0.72, x, y + 0.37, z, darkBronze, 2);
    addCyl(detail, cyl12, 0.62, 0.045, x, y + 0.74, z, darkBronze, 2);
    // 4 curved patio chairs around the table
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5 + 0.35;
      const ca = Math.cos(a), sa = Math.sin(a);
      const cx = x + ca * 0.88, cz = z + sa * 0.88;
      const faceYaw = Math.atan2(-ca, -sa);
      addBox(detail, 0.42, 0.045, 0.40, cx, y + 0.45, cz, darkBronze, 2, 0, faceYaw);
      addBox(detail, 0.42, 0.38, 0.045, cx + ca * 0.18, y + 0.65, cz + sa * 0.18, darkBronze, 2, 0, faceYaw);
      for (const sx of [-0.17, 0.17]) {
        for (const sz of [-0.16, 0.16]) {
          const lxOff = sx * Math.cos(faceYaw) + sz * Math.sin(faceYaw);
          const lzOff = -sx * Math.sin(faceYaw) + sz * Math.cos(faceYaw);
          addBox(detail, 0.032, 0.44, 0.032, cx + lxOff, y + 0.22, cz + lzOff, darkBronze, 2);
        }
      }
    }
    if (withUmbrella) {
      addCyl(detail, cyl8, 0.025, 2.35, x, y + 1.18, z, darkSteel, 2);
      addCyl(detail, cyl8, 0.05, 0.34, x, y + 2.36, z, umbrellaDark, 4, 1.25);
    }
  }

  function addBikeRackBay(x, z, count, alongZ = true) {
    for (let i = 0; i < count; i++) {
      const rx = alongZ ? x : x + i * 0.86;
      const rz = alongZ ? z + i * 0.86 : z;
      const ry = gAt(rx, rz) + 0.29;
      if (alongZ) {
        addBox(detail, 0.04, 0.72, 0.04, rx - 0.30, ry + 0.36, rz, darkSteel, 0);
        addBox(detail, 0.04, 0.72, 0.04, rx + 0.30, ry + 0.36, rz, darkSteel, 0);
        addBox(detail, 0.64, 0.04, 0.04, rx, ry + 0.72, rz, darkSteel, 0);
      } else {
        addBox(detail, 0.04, 0.72, 0.04, rx, ry + 0.36, rz - 0.30, darkSteel, 0);
        addBox(detail, 0.04, 0.72, 0.04, rx, ry + 0.36, rz + 0.30, darkSteel, 0);
        addBox(detail, 0.04, 0.04, 0.64, rx, ry + 0.72, rz, darkSteel, 0);
      }
    }
  }

  // =========================================================================
  // 1. BESPOKE DUDLEY HALL & LAMBERTUS HALL (GATEWAY COMPLEX, OSM 860822250)
  //    Ennead Architects + BSA LifeStructures (2023):
  //    - Dark slate/charcoal upper volume (h = 19.2m) over Glen-Gery brick & glass
  //    - 12 signature angled sawtooth brick/terracotta south fins along Lambertus Hall
  //    - Warm glowing double-height studio curtain walls & recessed south alcove benches
  //    - East brick stair/entry tower + rooftop mechanical penthouse & silver ductwork
  // =========================================================================
  const gatewayBldg = world.buildings.find(item => item.id === GATEWAY_ID);
  if (gatewayBldg) {
    const baseY = gatewayBldg.y;
    const H = GATEWAY_HEIGHT;

    // 1a. Lambertus Hall E-W Main Volume (x = 164.6..254.0, z = 148.2..166.8)
    // Lower brick/glass podium (y = 0..7.2m) + Upper dark slate Ennead studio volume (y = 7.2..19.2m)
    addBox(bldg, 89.4, 7.6, 18.6, 209.3, baseY + 3.4, 157.5, brickGateway, 1);
    addBox(bldg, 89.8, 12.0, 18.8, 209.3, baseY + 13.2, 157.5, slateDark, 2);
    // Crisp aluminum cornice, mid belt course & flat dark membrane roof
    addBox(bldg, 90.2, 0.38, 19.2, 209.3, baseY + 7.25, 157.5, metalCoping, 2);
    addBox(bldg, 90.4, 0.44, 19.4, 209.3, baseY + H + 0.10, 157.5, metalCoping, 2);
    addBox(bldg, 89.2, 0.14, 18.2, 209.3, baseY + H + 0.04, 157.5, roofDark, 2);

    // East Grant St Brick Corner Tower (x = 253.6..263.4, z = 148.0..166.7)
    addBox(bldg, 9.8, H + 0.5, 18.7, 258.5, baseY + (H + 0.5) * 0.5 - 0.3, 157.35, brickWarm, 1);
    addBox(bldg, 10.1, 0.36, 19.0, 258.5, baseY + H + 0.25, 157.35, limestoneCap, 3);
    // East tower corner glass curtain walls + Lambertus Hall east/NE double-height glass portal
    addBox(bldg, 6.2, 5.2, 0.16, 258.5, baseY + 3.0, 166.76, glassWarm, 5);
    addBox(bldg, 6.4, 0.62, 0.24, 258.5, baseY + 5.85, 166.84, '#22262b', 2);
    addBox(bldg, 6.2, 4.4, 0.16, 258.5, baseY + 11.4, 166.76, glassDay, 6);
    // Double-height glowing east glass portal facing Grant St (x = 263.45, z = 151.6..163.1)
    addBox(bldg, 0.16, 7.2, 11.4, 263.45, baseY + 3.9, 157.35, glassWarm, 5);
    addBox(bldg, 0.16, 4.6, 11.4, 263.45, baseY + 11.4, 157.35, glassDay, 6);
    for (const dz of [-5.5, -2.75, 0, 2.75, 5.5]) {
      addBox(bldg, 0.24, 16.0, 0.16, 263.50, baseY + 8.6, 157.35 + dz, mullionDark, 2);
    }
    for (const hy of [3.85, 7.45]) {
      addBox(bldg, 0.26, 0.16, 11.5, 263.50, baseY + hy, 157.35, mullionDark, 2);
    }
    // Projecting black-framed Lambertus Hall east entry hood + warm recessed LED soffit glow
    const hoodTopY = baseY + 4.48;
    addBox(bldg, 2.45, 0.62, 7.6, 264.68, hoodTopY, 157.35, '#22262b', 2);
    addBox(bldg, 2.52, 0.08, 7.7, 264.68, hoodTopY + 0.34, 157.35, metalCoping, 2);
    addBox(bldg, 0.65, 0.06, 6.6, 264.75, hoodTopY - 0.33, 157.35, '#f6db97', 5);
    // Crisp black vertical cheek blades framing the Lambertus entry portal
    for (const ez of [153.68, 161.02]) {
      addBox(bldg, 2.35, 4.55, 0.22, 264.64, baseY + 2.25, ez, '#22262b', 2);
    }
    // Wide east entrance steps + stepped Indiana-limestone seat walls + black tubular steel handrails
    {
      const stepBaseY = gAt(267.4, 157.35) + 0.28;
      const stepCount = 4;
      for (let s = 0; s < stepCount; s++) {
        const sh = (stepCount - s) * 0.165;
        const sw = 1.05 + s * 0.42;
        addBox(plaza, sw, sh + 0.24, 5.6, 263.55 + sw * 0.5, stepBaseY + sh * 0.5 - 0.12, 157.35, concreteDeck, 4);
      }
      // Stepped Indiana-limestone seat walls flanking the Lambertus east portal steps (strictly west of x=270.4 footway)
      for (const side of [-1, 1]) {
        const zInner = 157.35 + side * 3.10;
        const zOuter = 157.35 + side * 4.95;
        addRetainingWall(263.8, zInner, 268.2, zInner, 0.86, 0.46, 0.44, 0.07, true);
        addRetainingWall(268.2, zInner, 268.2, zOuter, 0.46, 0.38, 0.42, 0.06, true);
        addRetainingWall(263.8, zOuter, 268.2, zOuter, 0.56, 0.38, 0.38, 0.06, true);
        const ySeat = gAt(266.0, (zInner + zOuter) * 0.5) + 0.28;
        addBox(plaza, 4.1, 0.34, 1.45, 266.0, ySeat + 0.17, (zInner + zOuter) * 0.5, mulch, 4);
        addShrub(265.6, ySeat + 0.54, (zInner + zOuter) * 0.5, 0.54, 0.34, 0.46, hedgeGreen, side * 0.4);
        addShrub(267.1, ySeat + 0.46, (zInner + zOuter) * 0.5, 0.44, 0.28, 0.42, greens[1], side * 1.1);
      }
      // Crisp black tubular steel stair handrails (left, center, right)
      for (const rz of [154.80, 157.35, 159.90]) {
        const yTop = stepBaseY + 1.56;
        const yBot = stepBaseY + 0.96;
        const railLen = Math.hypot(2.35, yTop - yBot);
        const pitch = Math.atan2(yTop - yBot, 2.35);
        addBox(detail, railLen, 0.045, 0.045, 265.58, (yTop + yBot) * 0.5, rz, darkSteel, 2, 0, 0, -pitch);
        addBox(detail, 0.42, 0.045, 0.045, 264.22, yTop, rz, darkSteel, 2);
        addBox(detail, 0.36, 0.045, 0.045, 266.90, yBot, rz, darkSteel, 2);
        for (const [px, py, ph] of [[264.35, stepBaseY + 1.10, 0.92], [265.58, stepBaseY + 0.80, 0.92], [266.80, stepBaseY + 0.50, 0.92]]) {
          addCyl(detail, cyl8, 0.022, ph, px, py, rz, darkSteel, 2);
        }
      }
    }

    // 1b. Lambertus Upper South & North Ribbon Curtain Walls + Vertical Architectural Fins
    for (const fy of [10.4, 15.2]) {
      // Continuous recessed dark-framed studio glass ribbon along south upper elevation
      addBox(bldg, 85.2, 3.15, 0.16, 209.0, baseY + fy, 166.96, fy === 10.4 ? glassWarm : glassDay, fy === 10.4 ? 5 : 6);
      // Matching north elevation ribbon facing Knoy courtyard (east of corridor brick bay x >= 216)
      addBox(bldg, 38.0, 3.05, 0.16, 235.0, baseY + fy, 148.06, glassDay, 6);
    }
    // Corridor-facing North Brick End Wall of E-W Wing (x = 195.2..216.2, z = 148.0, dead-ahead view down Knoy-Lambertus alley!)
    // Matches real Photo 14: full-height warm dark-red brick + 4-wide x 3-story grid of lit vertical studio windows & service dock
    addBox(bldg, 21.0, H + 0.1, 0.55, 205.7, baseY + H * 0.5 - 0.1, 148.08, brickGateway, 1);
    addBox(bldg, 21.2, 0.36, 0.72, 205.7, baseY + H + 0.10, 148.08, metalCoping, 2);
    // 4-wide x 3-story lit vertical studio window grid framed by pale precast mullions
    for (const wx of [199.1, 202.3, 205.5, 208.7]) {
      // Full-height dark recessed window bay + pale precast pier framing
      addBox(bldg, 2.25, 11.4, 0.18, wx, baseY + 10.6, 147.82, '#282d33', 2);
      for (const [wy, hWin, lit] of [[6.4, 2.55, true], [10.6, 2.75, true], [14.7, 2.25, false]]) {
        addBox(bldg, 1.88, hWin, 0.14, wx, baseY + wy, 147.76, lit ? glassWarm : glassDay, lit ? 5 : 6);
      }
    }
    for (const px of [197.6, 200.7, 203.9, 207.1, 210.2]) {
      addBox(bldg, 0.42, 11.8, 0.36, px, baseY + 10.6, 147.78, precastFin, 3);
    }
    // Warm glowing ground-floor service/loading dock bays & recessed double doors at south end of alley
    for (const dx of [199.4, 203.6, 207.8]) {
      addBox(bldg, 3.1, 3.2, 0.18, dx, baseY + 1.8, 147.78, glassWarm, 5);
      addBox(bldg, 3.25, 0.24, 0.28, dx, baseY + 3.45, 147.74, mullionDark, 2);
    }
    // Overhead loading dock steel canopy + white service screen + bright yellow safety bollards
    addBox(bldg, 11.6, 0.26, 1.65, 203.6, baseY + 3.72, 147.0, '#2a2e33', 2);
    addBox(bldg, 2.6, 2.4, 0.18, 212.4, baseY + 1.35, 147.76, '#d6d4ce', 2);
    for (const bx of [197.8, 200.2, 206.8, 209.6]) {
      const by = gAt(bx, 146.4) + 0.28;
      addCyl(detail, cyl8, 0.08, 0.92, bx, by + 0.46, 146.4, '#e5b822', 2);
    }
    // Vertical pale architectural precast/metal mullions across Lambertus south upper facade
    for (let x = 167.2; x <= 251.5; x += 3.52) {
      addBox(bldg, 0.22, 11.4, 0.36, x, baseY + 13.1, 167.06, finMullionLight, 2);
    }
    // Horizontal spandrel divider bar between upper studio floors
    addBox(bldg, 89.6, 0.34, 0.36, 209.2, baseY + 12.8, 167.02, slateMid, 2);

    // 1c. Iconic 12 Angled Sawtooth South Vertical Fins (z = 166.8..175.6)
    // Brighter pale architectural precast/light-grey fins catching cool-warm lamp glow against dark glass & warm brick
    const finYaw = -0.175; // ~10 deg W-of-S matching OSM sawtooth geometry
    for (let i = 0; i < SAWTOOTH_TIPS.length; i++) {
      const [tipX, tipZ] = SAWTOOTH_TIPS[i];
      const rootX = tipX + 1.45;
      const rootZ = 166.8;
      const midX = (tipX + rootX) * 0.5;
      const midZ = (tipZ + rootZ) * 0.5;
      const finDepth = Math.hypot(tipX - rootX, tipZ - rootZ);

      // Bold projecting vertical pale-precast architectural fin buttress stepping down toward south plaza
      addBox(bldg, 0.84, 8.2, finDepth * 0.52, rootX - 0.38, baseY + 4.1, rootZ + finDepth * 0.26, precastFin, 4, 0, finYaw);
      addBox(bldg, 0.88, 5.4, finDepth * 0.54, tipX + 0.38, baseY + 2.7, tipZ - finDepth * 0.27, precastFinShade, 4, 0, finYaw);
      // Crisp bright pale-precast sloping fin edge cap & front chamfered nose catching night lamp glow
      addBox(bldg, 0.44, 0.36, finDepth + 0.32, midX, baseY + 6.46, midZ, precastFinBright, 4, 0.41, finYaw);
      addBox(bldg, 0.40, 5.52, 0.40, tipX, baseY + 2.76, tipZ, precastFinBright, 4, 0, finYaw);

      // Sloped terracotta-brick bay roof spanning between adjacent fins + recessed ground-floor glass bay
      if (i < SAWTOOTH_TIPS.length - 1) {
        const [nextX, nextZ] = SAWTOOTH_TIPS[i + 1];
        const bayW = Math.abs(tipX - nextX) - 0.35;
        const bayCx = (tipX + nextX) * 0.5 + 0.55;
        const bayCz = (tipZ + nextZ) * 0.5 - 4.1;
        // Sloped warm terracotta spandrel roof (matches the 11 distinct terracotta-toned bays in satellite!)
        addBox(bldg, bayW + 0.25, 0.36, 8.6, bayCx, baseY + 6.25, bayCz, terracottaRoof, 1, 0.41, 0);
        // Deeply recessed warm glowing ground-floor studio curtain wall behind the arcade
        const glassCx = (tipX + nextX) * 0.5 + 0.35;
        addBox(bldg, bayW - 0.15, 4.35, 0.14, glassCx, baseY + 2.45, 171.6, i % 3 === 1 ? glassDay : glassWarm, i % 3 === 1 ? 6 : 5);
        addBox(bldg, bayW, 0.22, 0.24, glassCx, baseY + 4.65, 171.7, mullionDark, 2);
        for (const mu of [-bayW * 0.26, bayW * 0.26]) {
          addBox(bldg, 0.12, 4.45, 0.20, glassCx + mu, baseY + 2.45, 171.7, mullionDark, 2);
        }
        // Subtle recessed alcove limestone-base cedar bench in every other south bay east of x = 200
        if (glassCx > 202 && i % 2 === 0) {
          const by = gAt(glassCx, 173.4) + 0.28;
          addBox(plaza, 2.35, 0.40, 0.52, glassCx, by + 0.20, 173.4, limestoneSplit, 3);
          addBox(plaza, 2.43, 0.08, 0.58, glassCx, by + 0.42, 173.4, limestoneCap, 3);
          addCedarBench(glassCx, 173.4, 2.2, 0, 0.45);
        }
      }
    }
    // Far-west closing angled bay + pale-precast fin & Dudley SW header fascia
    addBox(bldg, 6.8, 0.36, 8.2, 170.2, baseY + 6.25, 171.2, terracottaRoof, 1, 0.41, 0);
    addBox(bldg, 0.44, 0.36, 8.6, 166.8, baseY + 6.46, 171.1, precastFinBright, 4, 0.41, finYaw);
    addBox(bldg, 0.40, 5.52, 0.40, 166.1, baseY + 2.76, 175.4, precastFinBright, 4, 0, finYaw);
    addBox(bldg, 6.2, 4.35, 0.14, 170.2, baseY + 2.45, 171.6, glassWarm, 5);
    addBox(bldg, 6.2, 0.56, 0.22, 170.2, baseY + 4.98, 171.74, '#22262b', 2);

    // 1d. Lambertus / Dudley Hall N-S Wing (x = 170.0..195.2, z = 76.7..148.6, matching OSM v59..v64)
    // Real Photos 11 & 14: full-height warm dark red-brown Glen-Gery brick rising to parapet (not a black box!)
    addBox(bldg, 25.2, 7.4, 71.9, 182.6, baseY + 3.3, 112.65, brickGateway, 1);
    addBox(bldg, 25.4, 12.0, 72.1, 182.6, baseY + 13.0, 112.65, '#7e463a', 1);
    addBox(bldg, 25.8, 0.28, 72.5, 182.6, baseY + 7.1, 112.65, '#6a3c32', 1);
    addBox(bldg, 26.0, 0.44, 72.7, 182.6, baseY + H + 0.08, 112.65, metalCoping, 2);
    addBox(bldg, 24.8, 0.14, 71.4, 182.6, baseY + H + 0.02, 112.65, roofDark, 2);

    // North Entrance Facade (z = 74.8..76.7, facing cycleway road#2951 & BHEE/Knoy):
    // 1) Projecting pale-grey horizontally-scored precast west entrance pier (OSM v61..v62: x=171.8..182.4, z=74.8..76.9)
    addBox(bldg, 10.6, H + 0.1, 2.2, 177.1, baseY + H * 0.5 - 0.1, 75.85, precastFin, 4);
    addBox(bldg, 10.8, 0.38, 2.4, 177.1, baseY + H + 0.12, 75.85, metalCoping, 2);
    for (let ry = 1.6; ry <= 17.6; ry += 1.6) {
      addBox(bldg, 10.66, 0.06, 0.08, 177.1, baseY + ry, 74.74, slateTrim, 2);
    }
    // Warm ground-level side glass return on the precast bay east jamb
    addBox(bldg, 0.16, 9.2, 1.85, 182.44, baseY + 4.8, 75.78, glassWarm, 5);
    // 2) Huge double-height warm-glowing glass curtain wall portal (x = 182.4..193.8, z = 76.42 proud of upper slate face 76.50)
    addBox(bldg, 11.4, 9.4, 0.18, 188.1, baseY + 4.9, 76.44, glassWarm, 5);
    // Upper north studio glass ribbons above the double-height portal
    addBox(bldg, 11.4, 3.0, 0.16, 188.1, baseY + 12.1, 76.42, glassWarm, 5);
    addBox(bldg, 11.4, 3.0, 0.16, 188.1, baseY + 16.0, 76.42, glassDay, 6);
    // Crisp dark-aluminum vertical & horizontal portal mullions
    for (const mx of [182.55, 184.80, 187.00, 189.20, 191.40, 193.65]) {
      addBox(bldg, 0.16, 17.6, 0.28, mx, baseY + 9.0, 76.38, mullionDark, 2);
    }
    for (const my of [4.65, 7.15, 9.60, 13.75]) {
      addBox(bldg, 11.5, 0.18, 0.28, 188.1, baseY + my, 76.38, mullionDark, 2);
    }
    // East red-brick corner framing pier next to the north portal
    addBox(bldg, 1.65, H + 0.1, 0.55, 194.55, baseY + H * 0.5 - 0.1, 76.65, brickWarm, 1);
    // 3) Projecting charcoal-black framed LAMBERTUS HALL north entry hood + double doors + recessed warm soffit
    addBox(bldg, 6.2, 0.58, 1.75, 188.1, baseY + 4.52, 75.78, '#22262b', 2);
    addBox(bldg, 6.3, 0.08, 1.82, 188.1, baseY + 4.84, 75.78, metalCoping, 2);
    addBox(bldg, 5.4, 0.06, 0.65, 188.1, baseY + 4.21, 75.78, '#f6db97', 5);
    for (const bx of [185.12, 191.08]) {
      addBox(bldg, 0.24, 4.60, 1.68, bx, baseY + 2.28, 75.80, '#22262b', 2);
    }
    // Recessed dark-framed glass double entry doors + stainless vertical pull handles
    addBox(bldg, 0.14, 2.85, 0.22, 188.1, baseY + 1.55, 76.42, mullionDark, 2);
    for (const hx of [187.84, 188.36]) {
      addBox(bldg, 0.04, 0.68, 0.08, hx, baseY + 1.35, 76.28, metalCoping, 2);
    }

    // 4) North Terracotta Brick Entrance Terrace, L-Shaped Stepped Limestone Seat Walls, Wide Steps & Black Handrails
    //    Spans x = 170.0..205.5, z = 61.2..76.7 (strictly south of cycleway road#2951 at z = 58.2!)
    {
      const cols = 4, rows = 2;
      const nx0 = 170.0, nx1 = 205.5, nz0 = 61.2, nz1 = 76.7;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const xa = nx0 + ((nx1 - nx0) * ix) / cols;
          const xb = nx0 + ((nx1 - nx0) * (ix + 1)) / cols;
          const za = nz0 + ((nz1 - nz0) * iz) / rows;
          const zb = nz0 + ((nz1 - nz0) * (iz + 1)) / rows;
          const xm = (xa + xb) * 0.5, zm = (za + zb) * 0.5;
          const y = gAt(xm, zm) + 0.287;
          addBox(plaza, xb - xa + 0.05, 0.016, zb - za + 0.05, xm, y, zm, brickPaver, 3);
        }
      }
      // Crisp Indiana limestone north border edging along terrace apron
      for (const [bx0, bx1] of [[170.0, 184.4], [191.8, 204.0]]) {
        const xm = (bx0 + bx1) * 0.5;
        addBox(plaza, bx1 - bx0, 0.022, 0.26, xm, gAt(xm, 61.3) + 0.289, 61.3, limestone, 3);
      }
      // North edge stepped Indiana-limestone planting-bed seat walls (leaving wide 7.4m central entry open!)
      addRetainingWall(171.0, 62.2, 184.2, 62.2, 0.44, 0.52, 0.44, 0.07, true);
      addRetainingWall(192.0, 62.2, 199.4, 62.2, 0.52, 0.42, 0.44, 0.07, true);
      // Low evergreen boxwoods bordering the north cycleway planting strip (z = 60.7..61.8)
      for (let sx = 172.0; sx <= 183.2; sx += 1.85) {
        const sy = gAt(sx, 61.3) + 0.28;
        addShrub(sx, sy + 0.42, 61.35, 0.56, 0.38, 0.46, hedgeGreen, sx * 0.3);
      }
      for (let sx = 193.0; sx <= 198.6; sx += 1.85) {
        const sy = gAt(sx, 61.3) + 0.28;
        addShrub(sx, sy + 0.42, 61.35, 0.54, 0.36, 0.44, greens[0], sx * 0.4);
      }
      // Signature Center L-Shaped Stepped Indiana-Limestone Seat Walls dividing lower brick walk & upper entrance court
      addRetainingWall(171.6, 68.4, 184.4, 68.4, 0.48, 0.62, 0.54, 0.08, true);
      addRetainingWall(184.4, 68.4, 184.4, 71.2, 0.62, 0.72, 0.54, 0.08, true);
      addRetainingWall(191.8, 68.4, 200.4, 68.4, 0.62, 0.48, 0.54, 0.08, true);
      addRetainingWall(191.8, 68.4, 191.8, 71.2, 0.62, 0.72, 0.54, 0.08, true);

      // Wide 5-step Concrete North Entrance Staircase leading straight to LAMBERTUS HALL portal (x = 184.8..191.4, z = 67.6..71.4)
      const nStepY = gAt(188.1, 67.6) + 0.28;
      const nSteps = 5;
      for (let s = 0; s < nSteps; s++) {
        const sh = (s + 1) * 0.145;
        const sz = 67.85 + s * 0.44;
        const depth = (nSteps - s) * 0.44 + 0.95;
        addBox(plaza, 6.6, sh + 0.24, depth, 188.1, nStepY + sh * 0.5 - 0.12, sz + depth * 0.5 - 0.22, concreteDeck, 4);
      }
      // Raised brick landing flush behind the top step up to the glass doors (z = 70.6..76.6)
      addBox(plaza, 14.4, 0.74, 5.8, 188.1, nStepY + 0.36, 73.6, brickPaver, 3);
      // 3 Crisp Black Tubular Steel Stair Handrails (west, center, east) matching real north portal
      for (const rx of [185.15, 188.10, 191.05]) {
        const yBot = nStepY + 0.92;
        const yTop = nStepY + 1.64;
        const railLen = Math.hypot(2.25, yTop - yBot);
        const pitch = Math.atan2(yTop - yBot, 2.25);
        addBox(detail, 0.048, 0.048, railLen, rx, (yBot + yTop) * 0.5, 68.85, darkSteel, 2, -pitch, 0, 0);
        addBox(detail, 0.048, 0.048, 0.36, rx, yBot, 67.62, darkSteel, 2);
        addBox(detail, 0.048, 0.048, 0.42, rx, yTop, 70.12, darkSteel, 2);
        for (const [pz, py] of [[67.72, nStepY + 0.46], [68.85, nStepY + 0.82], [70.00, nStepY + 1.18]]) {
          addCyl(detail, cyl8, 0.024, 0.92, rx, py, pz, darkSteel, 2);
        }
      }
      // East Knoy-Side Transition Steps & Black Steel Railings (x = 200.6..204.8, z = 69.0..73.6, clear of road#3011!)
      const eStepY = gAt(204.8, 71.2) + 0.28;
      for (let s = 0; s < 4; s++) {
        const sh = (4 - s) * 0.15;
        const sw = 0.95 + s * 0.42;
        addBox(plaza, sw, sh + 0.22, 4.2, 200.4 + sw * 0.5, eStepY + sh * 0.5 - 0.11, 71.2, concreteDeck, 4);
      }
      for (const rz of [69.25, 73.15]) {
        const yTop = eStepY + 1.50;
        const yBot = eStepY + 0.92;
        const railLen = Math.hypot(1.95, yTop - yBot);
        const pitch = Math.atan2(yTop - yBot, 1.95);
        addBox(detail, railLen, 0.045, 0.045, 201.9, (yTop + yBot) * 0.5, rz, darkSteel, 2, 0, 0, -pitch);
        for (const [px, py] of [[200.95, eStepY + 1.04], [202.85, eStepY + 0.48]]) {
          addCyl(detail, cyl8, 0.022, 0.90, px, py, rz, darkSteel, 2);
        }
      }
      // Recessed corner planting bed east of the north portal + 2 classic glowing Purdue lampposts on the north terrace
      const yBedN = gAt(197.8, 75.4) + 0.28;
      addBox(plaza, 5.2, 0.30, 1.9, 197.8, yBedN + 0.15, 75.4, mulch, 4);
      for (const sx of [196.2, 197.8, 199.4]) {
        addShrub(sx, yBedN + 0.52, 75.4, 0.54, 0.38, 0.48, greens[1], sx * 0.5);
      }
      for (const lxPost of [183.4, 192.8]) {
        const ly = gAt(lxPost, 62.6) + 0.28;
        addCyl(detail, cyl8, 0.14, 0.55, lxPost, ly + 0.28, 62.6, darkBronze, 2, 0.18);
        addCyl(detail, cyl8, 0.06, 3.25, lxPost, ly + 2.15, 62.6, darkBronze, 2, 0.08);
        addBox(detail, 0.28, 0.44, 0.28, lxPost, ly + 3.98, 62.6, '#fff0c8', 7);
        addBox(detail, 0.36, 0.09, 0.36, lxPost, ly + 4.24, 62.6, darkBronze, 2);
      }
    }

    // West Facade facing Potter Engineering Center (x = 169.85, Real Photo 11):
    // Huge glowing double-height makerspace/lab glass bays + upper ribbon windows + projecting pale cantilevered studio box
    for (const [gz0, gz1] of [[80.0, 91.2], [94.8, 107.6], [111.2, 124.0]]) {
      const gzc = (gz0 + gz1) * 0.5, gzw = gz1 - gz0;
      addBox(bldg, 0.18, 6.2, gzw, 169.85, baseY + 3.3, gzc, glassWarm, 5);
      addBox(bldg, 0.28, 0.24, gzw + 0.3, 169.82, baseY + 6.45, gzc, mullionDark, 2);
      addBox(bldg, 0.24, 0.16, gzw, 169.82, baseY + 3.35, gzc, mullionDark, 2);
      for (let mz = gz0; mz <= gz1 + 0.05; mz += gzw / 4) {
        addBox(bldg, 0.26, 6.3, 0.15, 169.82, baseY + 3.3, mz, mullionDark, 2);
      }
    }
    // Upper recessed studio windows along west brick facade
    for (const [uz0, uz1, uy, lit] of [
      [81.0, 90.0, 15.6, true],
      [95.5, 107.0, 11.2, false],
      [95.5, 107.0, 15.6, true],
      [112.0, 123.5, 11.2, true],
      [112.0, 123.5, 15.6, true],
    ]) {
      const uzc = (uz0 + uz1) * 0.5, uzw = uz1 - uz0;
      addBox(bldg, 0.18, 2.55, uzw, 169.85, baseY + uy, uzc, lit ? glassWarm : glassDay, lit ? 5 : 6);
      addBox(bldg, 0.24, 0.16, uzw + 0.2, 169.82, baseY + uy + 1.32, uzc, mullionDark, 2);
      addBox(bldg, 0.24, 0.16, uzw + 0.2, 169.82, baseY + uy - 1.32, uzc, limestone, 3);
    }
    // Projecting pale architectural concrete cantilevered upper studio box near south end (Photo 11)
    addBox(bldg, 3.2, 10.6, 14.2, 168.4, baseY + 12.8, 139.2, precastFin, 4);
    addBox(bldg, 3.35, 0.34, 14.4, 168.4, baseY + 18.18, 139.2, metalCoping, 2);
    addBox(bldg, 0.18, 2.65, 9.6, 166.76, baseY + 15.0, 139.2, glassWarm, 5);
    addBox(bldg, 0.18, 2.65, 9.6, 166.76, baseY + 10.6, 139.2, glassDay, 6);
    addBox(bldg, 0.18, 5.4, 11.6, 169.85, baseY + 3.0, 139.2, glassWarm, 5);

    // East Corridor Facade facing Knoy Hall (x = 195.30, Real Photo 14 right side!):
    // 1) Tall full-height glowing vertical glass stairwell tower right at the north end (z = 77.6..82.4)
    addBox(bldg, 0.22, 17.6, 4.6, 195.36, baseY + 9.0, 80.0, '#fff2d2', 5);
    for (const sz of [77.7, 79.2, 80.8, 82.3]) {
      addBox(bldg, 0.30, 17.8, 0.16, 195.40, baseY + 9.0, sz, mullionDark, 2);
    }
    for (let sy = 2.8; sy <= 16.8; sy += 3.4) {
      addBox(bldg, 0.30, 0.22, 4.7, 195.40, baseY + sy, 80.0, mullionDark, 2);
      // Diagonal interior white stair flight visible behind glass
      addBox(bldg, 0.16, 0.28, 3.8, 195.22, baseY + sy - 1.4, 80.0, '#eef0f2', 5, 0.58, 0, 0);
    }
    // Stairwell ground exit door + 2 warm exterior wall sconces illuminating the brick jamb (Photo 14!)
    addBox(bldg, 0.24, 2.45, 1.45, 195.40, baseY + 1.35, 80.0, mullionDark, 2);
    for (const scz of [77.1, 83.1, 88.2]) {
      addBox(detail, 0.18, 0.14, 0.24, 195.45, baseY + 2.45, scz, darkBronze, 2);
      addBox(detail, 0.16, 0.10, 0.20, 195.48, baseY + 2.34, scz, '#ffe6a8', 7);
    }
    // 2) Projecting brick stair/service bay mid-corridor (z = 114.5..124.5) matching Photo 14 stepped wall silhouette
    addBox(bldg, 1.25, H - 0.6, 10.2, 195.85, baseY + (H - 0.6) * 0.5, 119.5, '#7a4338', 1);
    addBox(bldg, 1.38, 0.32, 10.4, 195.85, baseY + H - 0.22, 119.5, metalCoping, 2);
    // 3) Vertical punched narrow window columns stepping south along the dark-brick east wall
    for (const wz of [87.2, 92.8, 98.4, 104.2, 109.6, 129.0, 134.8, 140.4]) {
      for (const [wy, lit] of [[2.8, false], [7.6, wz > 125], [12.0, wz < 105], [15.8, false]]) {
        addBox(bldg, 0.18, 2.55, 1.28, 195.36, baseY + wy, wz, lit ? glassWarm : glassDay, lit ? 5 : 6);
        addBox(bldg, 0.26, 0.14, 1.42, 195.38, baseY + wy - 1.32, wz, limestone, 3);
      }
    }
    // 4) Sunken mulched landscape strip + low concrete stairwell exit landing & black tubular steel guardrails (Photo 14!)
    {
      const yExit = gAt(197.0, 82.0) + 0.28;
      // Low concrete curb & sunken mulched bed hugging east brick base (z = 77.2..96.5)
      addBox(plaza, 2.35, 0.18, 19.0, 196.65, yExit + 0.08, 86.8, mulch, 4);
      addRetainingWall(197.85, 77.2, 197.85, 96.2, 0.34, 0.28, 0.26, 0.05, true);
      // Concrete stairwell exit ramp/landing + black tubular steel guardrail along z = 78.2..91.5
      addBox(plaza, 2.25, 0.34, 6.4, 196.6, yExit + 0.17, 81.2, concreteDeck, 4);
      const rLen = 13.4;
      addBox(detail, 0.048, 0.048, rLen, 197.82, yExit + 1.18, 84.9, darkSteel, 2);
      addBox(detail, 0.036, 0.036, rLen, 197.82, yExit + 0.78, 84.9, darkSteel, 2);
      addBox(detail, 0.036, 0.036, rLen, 197.82, yExit + 0.48, 84.9, darkSteel, 2);
      for (let rz = 78.3; rz <= 91.6; rz += 1.65) {
        addCyl(detail, cyl8, 0.022, 0.96, 197.82, yExit + 0.72, rz, darkSteel, 2);
      }
      // Raised concrete mechanical/utility pad + blue utility box + bright yellow bollards further south (z = 116..138)
      const yPad = gAt(198.2, 128.0) + 0.28;
      addBox(plaza, 4.2, 0.36, 11.5, 198.2, yPad + 0.18, 128.0, concreteDeck, 4);
      addBox(detail, 1.35, 1.25, 1.95, 198.2, yPad + 0.98, 131.5, '#2b66a8', 2);
      for (const [bx, bz] of [[200.4, 123.0], [200.4, 127.0], [200.4, 130.8], [200.4, 133.5]]) {
        const by = gAt(bx, bz) + 0.28;
        addCyl(detail, cyl8, 0.075, 0.92, bx, by + 0.46, bz, '#e5b822', 2);
      }
    }
    // Dudley West Plaza corner entry bay (x = 164.5, z = 149..167, facing Potter Plaza)
    addBox(bldg, 0.18, 5.4, 13.8, 164.5, baseY + 3.0, 157.8, glassWarm, 5);
    addBox(bldg, 0.18, 3.2, 13.8, 164.5, baseY + 10.5, 157.8, glassDay, 6);
    addBox(bldg, 0.18, 3.2, 13.8, 164.5, baseY + 15.3, 157.8, glassDay, 6);
    for (const dz of [-4.6, -2.3, 0, 2.3, 4.6]) {
      addBox(bldg, 0.24, 5.5, 0.14, 164.45, baseY + 3.0, 157.8 + dz, mullionDark, 2);
    }
    addBox(bldg, 2.25, 0.58, 10.6, 163.48, baseY + 5.74, 157.8, '#22262b', 2); // crisp black-framed west entrance canopy
    addBox(bldg, 2.32, 0.08, 10.7, 163.48, baseY + 6.05, 157.8, metalCoping, 2);
    addBox(bldg, 0.52, 0.05, 9.6, 163.45, baseY + 5.42, 157.8, '#f6db97', 5); // warm recessed canopy soffit glow

    // 1e. Rooftop Mechanical Penthouses & Silver Ductwork (calibrated to zoom_grissom_lambertus.jpg)
    addBox(bldg, 14.5, 3.4, 8.6, 181.5, baseY + H + 1.7, 156.5, slateMid, 2);
    addBox(bldg, 14.9, 0.22, 9.0, 181.5, baseY + H + 3.45, 156.5, metalCoping, 2);
    addBox(bldg, 11.2, 2.8, 6.2, 200.8, baseY + H + 1.4, 155.8, slateTrim, 2);
    // Silver rooftop duct spine running along Dudley & Lambertus roof
    addBox(bldg, 28.0, 1.05, 1.35, 186.5, baseY + H + 0.65, 161.8, ductSilver, 2);
    addBox(bldg, 1.35, 1.05, 58.0, 173.5, baseY + H + 0.65, 131.0, ductSilver, 2);
  }

  // =========================================================================
  // 2. GRISSOM HALL'S DE BEDOUT PIAZZA & TORU OBA'S "BALANCE" WATER FEATURE
  //    Nestled in Grissom's NW courtyard notch (x = 224.5..244.3, z = 204..232.3)
  // =========================================================================
  {
    // 2a. Warm limestone/tan brick-paved courtyard floor (segmented to hug ground slope)
    const pCols = 3, pRows = 4;
    const px0 = 226.4, px1 = 244.1, pz0 = 207.8, pz1 = 232.1;
    for (let ix = 0; ix < pCols; ix++) {
      for (let iz = 0; iz < pRows; iz++) {
        const xa = px0 + ((px1 - px0) * ix) / pCols;
        const xb = px0 + ((px1 - px0) * (ix + 1)) / pCols;
        const za = pz0 + ((pz1 - pz0) * iz) / pRows;
        const zb = pz0 + ((pz1 - pz0) * (iz + 1)) / pRows;
        const xm = (xa + xb) * 0.5, zm = (za + zb) * 0.5;
        const y = gAt(xm, zm) + 0.285;
        addBox(plaza, xb - xa + 0.05, 0.024, zb - za + 0.05, xm, y, zm, piazzaPaver, 3);
      }
    }
    // Warm brick accent border frame around the seating court
    const yC = gAt(235.5, 220.5) + 0.292;
    addBox(plaza, 13.0, 0.016, 0.42, 235.5, yC, 213.8, brickPaver, 3);
    addBox(plaza, 13.0, 0.016, 0.42, 235.5, yC, 227.4, brickPaver, 3);
    addBox(plaza, 0.42, 0.016, 13.8, 229.2, yC, 220.6, brickPaver, 3);
    addBox(plaza, 0.42, 0.016, 13.8, 241.8, yC, 220.6, brickPaver, 3);

    // 2b. Curved landscaped planting bed bordering the west side of the piazza (x = 226.4..229.4, z = 213.5..230.8)
    addRetainingWall(226.5, 214.0, 226.5, 230.6, 0.34, 0.34, 0.32, 0.05, true);
    addRetainingWall(229.3, 214.8, 229.3, 229.8, 0.34, 0.34, 0.32, 0.05, true);
    addRetainingWall(226.5, 214.0, 229.3, 214.8, 0.34, 0.34, 0.30, 0.05, true);
    addRetainingWall(226.5, 230.6, 229.3, 229.8, 0.34, 0.34, 0.30, 0.05, true);
    const yBed = gAt(227.9, 222.2) + 0.28;
    addBox(plaza, 2.4, 0.28, 15.8, 227.9, yBed + 0.14, 222.3, mulch, 4);
    for (let i = 0; i < 8; i++) {
      const sz = 215.4 + i * 1.98;
      const sx = 227.9 + (hash(228, sz, 3) - 0.5) * 0.7;
      const sy = gAt(sx, sz) + 0.28 + 0.30;
      addShrub(sx, sy + 0.30, sz, 0.58, 0.42, 0.56, i % 3 === 0 ? hedgeGreen : greens[i % greens.length], i * 0.7);
      if (i % 2 === 0) addShrub(sx + 0.18, sy + 0.42, sz + 0.14, 0.22, 0.16, 0.22, goldFlowers[i % goldFlowers.length], i);
    }

    // 2c. Curved north limestone seat wall framing the shade tree (leaving NE entry path road#3246 wide open!)
    addRetainingWall(229.2, 207.2, 234.2, 206.1, 0.46, 0.46, 0.40, 0.07, true);
    addRetainingWall(234.2, 206.1, 238.6, 206.5, 0.46, 0.46, 0.40, 0.07, true);
    addCedarBench(231.8, 206.6, 2.4, 0.21, 0.48);
    addCedarBench(236.4, 206.3, 2.4, -0.09, 0.48);

    // 2d. 6 Dark-Metal Round Patio Tables with 4 Chairs Each (exact satellite 2x3 grid!)
    const piazzaTables = [
      [231.6, 216.2],
      [231.6, 220.4],
      [231.6, 224.6],
      [239.4, 216.4],
      [239.4, 220.6],
      [239.4, 224.8],
    ];
    for (const [tx, tz] of piazzaTables) {
      addPatioTable(tx, tz, false);
    }

    // 2e. Toru Oba's "Balance" (Baransu) Water Sculpture (OSM De Bedout Fountain: 241.6, 231.3)
    {
      const fx = 241.1, fz = 230.3;
      const fy = gAt(fx, fz) + 0.28;
      // Low dark-granite & Indiana limestone reflecting basin
      addBox(plaza, 3.8, 0.36, 2.5, fx, fy + 0.18, fz, graniteDark, 3);
      addBox(plaza, 4.0, 0.09, 2.7, fx, fy + 0.39, fz, limestoneCap, 3);
      addBox(plaza, 3.3, 0.05, 2.0, fx, fy + 0.37, fz, waterTeal, 6);
      // Central low submerged stone pedestal
      addBox(plaza, 1.5, 0.22, 1.15, fx, fy + 0.44, fz, boulderStone, 3);
      // 4 artistically stacked & balanced natural granite boulders ("Balance")
      const stones = [
        [fx - 0.16, fy + 0.78, fz + 0.04, 0.56, 0.34, 0.44, 0.12, 0.3, boulderStone],
        [fx + 0.12, fy + 1.22, fz - 0.06, 0.46, 0.32, 0.38, -0.18, 1.1, boulderLight],
        [fx - 0.08, fy + 1.64, fz + 0.05, 0.38, 0.28, 0.32, 0.22, 2.0, boulderStone],
        [fx + 0.04, fy + 2.00, fz - 0.02, 0.27, 0.22, 0.24, -0.10, 0.8, boulderLight],
      ];
      for (const [sx, sy, sz, rx, ry, rz, tilt, yaw, col] of stones) {
        const g = boulderGeo.clone();
        g.scale(rx, ry, rz);
        g.rotateZ(tilt);
        g.rotateY(yaw);
        g.translate(lx(sx), sy, lz(sz));
        detail.add(g, col, 3);
      }
      // Subtle foaming water sheet ribbons cascading down the balanced stones into the pool
      for (const [wx, wy, wz, h] of [
        [fx - 0.18, fy + 1.12, fz - 0.24, 1.35],
        [fx + 0.14, fy + 1.06, fz + 0.22, 1.22],
        [fx + 0.02, fy + 0.41, fz, 0.03],
      ]) {
        if (h < 0.1) {
          addCyl(detail, cyl12, 0.68, 0.025, wx, wy, wz, waterFoam, 6);
        } else {
          addBox(detail, 0.12, h, 0.05, wx, wy, wz, waterFoam, 6);
        }
      }
      // Low Indiana limestone dedication plinth with bronze plaque beside the basin
      addBox(plaza, 0.65, 0.56, 0.45, fx - 2.35, fy + 0.28, fz - 0.55, limestone, 3, 0, 0.35);
      addBox(detail, 0.46, 0.04, 0.30, fx - 2.35, fy + 0.58, fz - 0.55, '#7a5d36', 2, 0.28, 0.35);
    }

    // 2f. Grissom-Brown West Courtyard Bike Racks & Grounded Limestone Bench (x = 216..225, z = 244..255)
    addBikeRackBay(216.2, 246.2, 7, true);
    const wby = gAt(223.8, 244.6) + 0.28;
    addBox(plaza, 2.75, 0.42, 0.54, 223.8, wby + 0.21, 244.6, limestoneSplit, 3);
    addBox(plaza, 2.83, 0.08, 0.60, 223.8, wby + 0.44, 244.6, limestoneCap, 3);
    addCedarBench(223.8, 244.6, 2.6, 0, 0.47);
  }

  // =========================================================================
  // 3. SEAMLESS LAMBERTUS SOUTH TERRACOTTA BRICK PROMENADE & SEAT TERRACES
  //    Connects flush to potter-plaza.js at x = 208.5 -> east to Grant St (x = 270)
  //    Strictly north of Central Drive sidewalk/bikeway (z <= 194.0)!
  // =========================================================================
  {
    // 3a. Flush terrain-hugging warm terracotta brick promenade slabs
    const eastBrickPads = [
      [208.5, 269.6, 174.6, 183.0], // Main Lambertus south terracotta brick promenade
      [246.8, 269.2, 182.8, 193.6], // Wide SE diagonal crossing apron leading straight to Grissom & de Bedout Piazza
    ];
    for (const [x0, x1, z0, z1] of eastBrickPads) {
      const cols = Math.max(1, Math.round((x1 - x0) / 8));
      for (let i = 0; i < cols; i++) {
        const xa = x0 + ((x1 - x0) * i) / cols;
        const xb = x0 + ((x1 - x0) * (i + 1)) / cols;
        const xm = (xa + xb) * 0.5, zm = (z0 + z1) * 0.5;
        const ya = gAt(xa, zm) + 0.287;
        const yb = gAt(xb, zm) + 0.287;
        const rz = Math.atan2(yb - ya, xb - xa);
        addBox(plaza, xb - xa + 0.05, 0.012, z1 - z0, xm, (ya + yb) * 0.5, zm, brickPaver, 3, 0, 0, rz);
        // Clean Indiana limestone border bands along north & south promenade edges
        addBox(plaza, xb - xa + 0.05, 0.014, 0.22, xm, (ya + yb) * 0.5 + 0.001, z0 + 0.11, limestone, 3, 0, 0, rz);
        addBox(plaza, xb - xa + 0.05, 0.014, 0.22, xm, (ya + yb) * 0.5 + 0.001, z1 - 0.11, limestone, 3, 0, 0, rz);
      }
    }

    // 3b. Central-East Terraced Planter & Limestone Seat-Wall Wedge (x = 208.8..234.5, z = 183.4..191.6)
    // Continues the angular Gateway retaining language cleanly east of potter-plaza.js
    addRetainingWall(208.8, 183.4, 234.5, 185.6, 0.52, 0.48, 0.42, 0.08, true);
    addRetainingWall(208.8, 191.4, 234.5, 191.4, 0.34, 0.34, 0.36, 0.06, true);
    addRetainingWall(208.8, 183.4, 208.8, 191.4, 0.52, 0.34, 0.38, 0.06, true);
    addRetainingWall(234.5, 185.6, 234.5, 191.4, 0.48, 0.34, 0.38, 0.06, true);
    // Raised mulch & ornamental plantings inside the wedge
    const yW = gAt(221.6, 188.2) + 0.28;
    addBox(plaza, 24.8, 0.28, 5.2, 221.6, yW + 0.14, 188.4, mulch, 4);
    for (let i = 0; i < 9; i++) {
      const sx = 211.0 + i * 2.75;
      const sz = 188.2 + (hash(sx, 188, 9) - 0.5) * 2.4;
      const sy = gAt(sx, sz) + 0.28 + 0.30;
      addShrub(sx, sy + 0.26, sz, 0.58, 0.36, 0.52, i % 3 === 0 ? autumnShrub : greens[i % greens.length], i * 0.9);
      if (i % 2 === 1) addShrub(sx + 0.15, sy + 0.38, sz - 0.12, 0.22, 0.16, 0.22, goldFlowers[i % goldFlowers.length], i);
    }
    // 3 cedar-slat benches integrated along the north limestone seat wall facing the brick promenade
    for (const bx of [213.5, 221.5, 229.5]) {
      const bz = 183.4 + ((bx - 208.8) / (234.5 - 208.8)) * 2.2;
      addCedarBench(bx, bz, 2.8, -0.086, 0.52);
    }

    // 3c. Iconic SE Sharp-Angled White-Limestone Retaining Triangle (x = 238.0..248.4, z = 183.0..189.2)
    // Strictly west of the main diagonal Grissom crossing (road#3238 at x = 252.6..255.9)!
    addRetainingWall(238.2, 184.2, 248.2, 182.8, 0.48, 0.52, 0.40, 0.08, true);
    addRetainingWall(248.2, 182.8, 247.4, 189.0, 0.52, 0.38, 0.40, 0.07, true);
    addRetainingWall(238.2, 184.2, 247.4, 189.0, 0.48, 0.38, 0.38, 0.07, true);
    addCedarBench(243.2, 183.5, 3.0, 0.14, 0.52);
    for (let i = 0; i < 4; i++) {
      const sx = 241.8 + i * 1.45;
      const sz = 185.2 + (i % 2) * 1.3;
      const sy = gAt(sx, sz) + 0.28 + 0.26;
      addShrub(sx, sy + 0.26, sz, 0.50, 0.34, 0.48, i % 2 === 0 ? hedgeGreen : greens[1], i * 1.1);
    }

    // 3d. Far-East Grant St Stepped Brick Terrace Wall (x = 258.4..267.8, z = 183.2..189.8, strictly east of road#3238 & clear of road#3547 steps)
    addRetainingWall(258.6, 184.2, 266.8, 184.2, 0.44, 0.44, 0.38, 0.07, true);
    addRetainingWall(266.8, 184.2, 266.8, 189.2, 0.44, 0.36, 0.36, 0.06, true);
    addCedarBench(262.7, 184.2, 2.6, 0, 0.46);
    addBikeRackBay(260.4, 187.8, 5, false);

    // 3e. Sunny South Lambertus Brick Promenade Café Tables (4 outdoor round table sets clear of road#3485!)
    for (const tx of [214.5, 223.8, 232.6, 241.2]) {
      addPatioTable(tx, 177.8, false);
    }

    // 3f. Twin Illuminated Brick-and-Limestone Grant Street Gateway Pillars
    // Straddling the Central Drive pedestrian + bike pathway off N Grant St (road#3351 footway at z=195.7
    // + road#2755 Central Drive cycleway at z=196.9 -> combined pathway center z=196.25, clear of
    // N-S footway road#3237 at x=270.1 and Grant St N-S cycleway road#2993/3113 at x=284.5).
    {
      // Flush terracotta brick gateway apron carrying the pathway straight through the twin pillars
      const ya = gAt(271.4, 196.25) + 0.287;
      const yb = gAt(283.0, 196.25) + 0.287;
      const rz = Math.atan2(yb - ya, 11.6);
      addBox(plaza, 11.7, 0.012, 6.1, 277.2, (ya + yb) * 0.5, 196.25, brickPaver, 3, 0, 0, rz);
      addBox(plaza, 11.7, 0.014, 0.24, 277.2, (ya + yb) * 0.5 + 0.001, 193.2, limestone, 3, 0, 0, rz);
      addBox(plaza, 11.7, 0.014, 0.24, 277.2, (ya + yb) * 0.5 + 0.001, 199.3, limestone, 3, 0, 0, rz);

      for (const pz of [192.6, 199.9]) {
        const px = 277.8;
        const py = gAt(px, pz) + 0.28;
        // Square chamfered Indiana-limestone plinth base (grounded -0.36m below grade)
        addBox(plaza, 1.48, 1.06, 1.48, px, py + 0.17, pz, limestoneSplit, 3);
        addBox(plaza, 1.36, 0.16, 1.36, px, py + 0.78, pz, limestoneCap, 3);
        // Tall vertical red-brick inset shaft framed cleanly by 4 limestone corner pilasters
        addBox(plaza, 1.12, 2.38, 1.12, px, py + 2.05, pz, brickWarm, 1);
        addBox(plaza, 1.17, 1.94, 0.66, px, py + 2.05, pz, brickGateway, 1);
        addBox(plaza, 0.66, 1.94, 1.17, px, py + 2.05, pz, brickGateway, 1);
        // Subtle warm ground-wash LED bar lighting the base of the red-brick inset panel
        addBox(detail, 1.19, 0.06, 0.58, px, py + 0.90, pz, '#ffe7b3', 5);
        addBox(detail, 0.58, 0.06, 1.19, px, py + 0.90, pz, '#ffe7b3', 5);
        for (const sx of [-0.47, 0.47]) {
          for (const sz of [-0.47, 0.47]) {
            addBox(plaza, 0.26, 2.40, 0.26, px + sx, py + 2.06, pz + sz, limestone, 3);
          }
        }
        // Stepped Indiana-limestone cornice & flat architectural cap
        addBox(plaza, 1.34, 0.22, 1.34, px, py + 3.35, pz, limestone, 3);
        addBox(plaza, 1.54, 0.18, 1.54, px, py + 3.55, pz, limestoneCap, 3);
        addBox(plaza, 1.16, 0.16, 1.16, px, py + 3.72, pz, limestoneCap, 3);
        addBox(plaza, 0.78, 0.12, 0.78, px, py + 3.86, pz, limestoneCap, 3);
        // Projecting warm-white rectangular wall lanterns on the north & south sides of each pier
        // (matching real Purdue Gateway piers where twin lanterns flank each column in silhouette)
        for (const side of [-1, 1]) {
          const lzBracket = pz + side * 0.62;
          const lzGlass = pz + side * 0.72;
          addBox(detail, 0.24, 0.64, 0.10, px, py + 2.42, lzBracket, darkBronze, 2);
          addBox(detail, 0.28, 0.07, 0.24, px, py + 2.75, lzGlass, darkBronze, 2);
          addBox(detail, 0.28, 0.07, 0.24, px, py + 2.09, lzGlass, darkBronze, 2);
          addBox(detail, 0.22, 0.58, 0.18, px, py + 2.42, lzGlass, '#fff6da', 7);
        }
      }

      // Low golden-yellow ornamental shrub hedge & dark evergreen bed flanking the west side of the pillars
      for (let i = 0; i < 4; i++) {
        const sx = 272.4 + i * 1.15;
        const syS = gAt(sx, 200.4) + 0.28;
        addShrub(sx, syS + 0.24, 200.3, 0.58, 0.34, 0.52, i < 3 ? autumnShrub : hedgeGreen, i * 0.8);
        const syN = gAt(sx, 192.2) + 0.28;
        addShrub(sx, syN + 0.24, 192.2, 0.56, 0.32, 0.48, i % 2 === 0 ? hedgeGreen : autumnShrub, i * 1.1);
      }
    }
  }

  // =========================================================================
  // 4. BESPOKE KNOY HALL (117146487) + REAL KNOY-LAMBERTUS SERVICE CORRIDOR
  //    Matches Real Photos 14 & 15:
  //    - 1984 dark red-brown brick monolithic fortress extruded from exact 19-vertex OSM ring
  //    - Narrow recessed horizontal ribbon window slits on 2nd/3rd/4th floors (replacing generic Victorian windows!)
  //    - West wall projecting blank brick stair tower, recessed ground glass entry, tall white poured-concrete
  //      retaining wall w/ evergreen shrubs, 4 dark-brown campus bins, clean poured-concrete service corridor,
  //      and ADA tactile warning strip meeting Lambertus Hall's north herringbone brick plaza cleanly at z = 76.7
  // =========================================================================
  const knoyBldg = world.buildings.find(item => item.id === KNOY_ID);
  if (knoyBldg && knoyBldg.ring && knoyBldg.ring.length >= 3) {
    const ky = knoyBldg.y;
    const kH = KNOY_HEIGHT;
    const knoyBrick = '#7b4136';
    const knoyBrickDark = '#6a362c';
    const knoyRetainingWhite = '#c9c6be';
    const knoyBinBrown = '#4c3227';

    // 4a. Extrude exact 19-vertex OSM footprint of Knoy Hall in monolithic dark red-brown brick
    const pts2d = knoyBldg.ring.map(([rx, rz]) => new T.Vector2(rx - origin.x, -(rz - origin.z)));
    if (T.ShapeUtils.isClockWise(pts2d)) pts2d.reverse();
    const knoyShape = new T.Shape(pts2d);
    const bodyGeo = new T.ExtrudeGeometry(knoyShape, { depth: kH + 0.6, bevelEnabled: false });
    bodyGeo.rotateX(-Math.PI / 2);
    bodyGeo.translate(0, ky - 0.6, 0);
    bldg.add(bodyGeo, knoyBrick, 1);

    // Flat dark membrane roof cap + slim precast parapet coping matching exact polygon
    const roofGeo = new T.ExtrudeGeometry(knoyShape, { depth: 0.26, bevelEnabled: false });
    roofGeo.rotateX(-Math.PI / 2);
    roofGeo.translate(0, ky + kH, 0);
    bldg.add(roofGeo, roofDark, 2);

    // Rooftop mechanical penthouse on Knoy
    addBox(bldg, 13.5, 2.8, 16.0, 224.0, ky + kH + 1.4, 92.0, knoyBrickDark, 1);
    addBox(bldg, 13.9, 0.24, 16.4, 224.0, ky + kH + 2.85, 92.0, metalCoping, 2);

    // 4b. Narrow Recessed Dark Horizontal Ribbon Window Slits across all major exterior walls
    // Compute outward normals cleanly from Knoy's exact OSM ring (CCW in XZ -> outward right-hand normal)
    const ring = knoyBldg.ring;
    let area2 = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
      area2 += x0 * z1 - x1 * z0;
    }
    const sign = area2 > 0 ? 1 : -1;
    for (let i = 0; i < ring.length; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 7.5) continue;
      // Outward unit normal in XZ
      const nx = (dz / len) * sign;
      const nz = (-dx / len) * sign;
      const yaw = Math.atan2(-dz, dx);
      // Skip the blank brick stair tower band on the west wall (handled specifically below!)
      const isWestWall = nx < -0.85 && len > 40;
      // Add parapet coping band along every long exterior wall
      const mx = (x0 + x1) * 0.5 + nx * 0.08;
      const mz = (z0 + z1) * 0.5 + nz * 0.08;
      addBox(bldg, len + 0.16, 0.34, 0.28, mx, ky + kH + 0.06, mz, '#8b8378', 3, 0, yaw);

      if (isWestWall) {
        // West wall facing Lambertus corridor (Photo 14 left side):
        // Massive blank projecting brick stairwell/chase tower (z = 84.5..97.8) + narrow horizontal ribbon slits
        addBox(bldg, 1.45, kH + 0.3, 13.2, 209.65, ky + kH * 0.5, 91.2, knoyBrickDark, 1);
        addBox(bldg, 1.56, 0.32, 13.4, 209.65, ky + kH + 0.12, 91.2, '#8b8378', 3);
        // Narrow horizontal ribbon slits north of tower (z = 66.2..83.8) & south of tower (z = 99.0..131.0)
        for (const [za, zb] of [[66.2, 83.8], [99.0, 131.0]]) {
          const zc = (za + zb) * 0.5, zw = zb - za;
          const xFace = 210.0 + ((zc - 64.8) / (133.1 - 64.8)) * 0.9 - 0.08;
          for (const [ry, lit] of [[6.2, true], [11.2, false], [15.0, false]]) {
            addBox(bldg, 0.18, 1.05, zw, xFace, ky + ry, zc, '#202428', 2);
            // Warm intermittent lit interior panes inside the narrow ribbon slit
            for (let pz = za + 1.8; pz < zb - 1.5; pz += 4.2) {
              const isLit = lit && ((Math.round(pz) % 3) !== 0);
              addBox(bldg, 0.14, 0.86, 2.2, xFace - 0.03, ky + ry, pz, isLit ? glassWarm : glassDay, isLit ? 5 : 6);
            }
            addBox(bldg, 0.24, 0.12, zw + 0.16, xFace - 0.04, ky + ry - 0.56, zc, '#9a9388', 3);
          }
        }
        // West ground-level recessed dark-framed glass entrance behind the white concrete retaining wall (z = 69.5..78.5)
        addBox(bldg, 0.22, 3.15, 8.4, 210.02, ky + 1.75, 74.0, glassWarm, 5);
        addBox(bldg, 0.30, 0.24, 8.6, 209.98, ky + 3.40, 74.0, mullionDark, 2);
        for (const dz of [-4.0, -2.0, 0, 2.0, 4.0]) {
          addBox(bldg, 0.28, 3.25, 0.14, 209.98, ky + 1.75, 74.0 + dz, mullionDark, 2);
        }
      } else {
        // Other Knoy facades (south wall z=133.2 & NW/NE walls): signature narrow horizontal recessed ribbon slits
        const pad = Math.min(2.2, len * 0.12);
        const wLen = len - pad * 2;
        if (wLen > 3.5) {
          for (const [ry, lit] of [[5.8, true], [10.4, false], [14.6, false]]) {
            addBox(bldg, wLen, 1.02, 0.16, mx + nx * 0.04, ky + ry, mz + nz * 0.04, lit ? glassWarm : '#262b31', lit ? 5 : 6, 0, yaw);
            addBox(bldg, wLen + 0.16, 0.12, 0.24, mx + nx * 0.08, ky + ry - 0.54, mz + nz * 0.08, '#9a9388', 3, 0, yaw);
          }
        }
      }
    }

    // Knoy South recessed glass entrance at (228.2, 133.2) matching footway r#3550
    addBox(bldg, 6.2, 3.3, 0.22, 228.2, ky + 1.8, 133.26, glassWarm, 5);
    addBox(bldg, 6.5, 0.32, 0.85, 228.2, ky + 3.55, 133.6, '#262a2f', 2);

    // 4c. Real Knoy-Lambertus Concrete Service Corridor (x = 195.8..209.8, z = 76.7..147.2, NO umbrella tables!)
    // Clean terrain-following poured-concrete alley meeting Lambertus north herringbone brick plaza at z = 76.7
    for (let iz = 0; iz < 9; iz++) {
      const za = 76.7 + (iz * 70.5) / 9;
      const zb = 76.7 + ((iz + 1) * 70.5) / 9;
      const zm = (za + zb) * 0.5;
      const ya = Math.max(gAt(199.0, za), gAt(203.0, za), gAt(207.0, za)) + 0.315;
      const yb = Math.max(gAt(199.0, zb), gAt(203.0, zb), gAt(207.0, zb)) + 0.315;
      const rx = Math.atan2(yb - ya, zb - za);
      addBox(plaza, 13.8, 0.036, zb - za + 0.08, 202.9, (ya + yb) * 0.5, zm, concreteDeck, 4, -rx, 0, 0);
    }
    // Dark-charcoal ADA tactile detectable warning strip right where north brick plaza meets the concrete corridor (Photo 14!)
    addBox(plaza, 12.6, 0.028, 0.68, 202.8, Math.max(gAt(199.0, 76.75), gAt(202.8, 76.75), gAt(207.0, 76.75)) + 0.334, 76.75, '#34383d', 4);
    // Signature Tall White/Light-Grey Poured Concrete Retaining Wall in front of Knoy's west entrance (Photo 14 & 15!)
    {
      const yWall = gAt(208.3, 81.5) + 0.28;
      addBox(plaza, 0.38, 1.85, 16.4, 208.25, yWall + 0.72, 81.2, knoyRetainingWhite, 4);
      addBox(plaza, 0.44, 0.09, 16.5, 208.25, yWall + 1.66, 81.2, '#dcd9d0', 4);
      // Dark evergreen shrubs tucked cleanly behind the white concrete retaining wall against Knoy's brick base
      addBox(plaza, 1.35, 0.30, 14.8, 209.15, yWall + 0.15, 81.2, mulch, 4);
      for (const [sz, rx, ry, rz] of [[76.2, 0.65, 0.85, 0.72], [79.0, 0.58, 0.68, 0.62], [84.6, 0.48, 0.95, 0.52], [87.2, 0.44, 0.82, 0.48]]) {
        addShrub(209.15, yWall + 0.30 + ry * 0.7, sz, rx, ry, rz, hedgeGreen, sz * 0.4);
      }
      // 4 Dark-Brown Campus Trash & Recycling Bins tucked neatly along Knoy's west brick wall (Photo 14!)
      for (const bz of [96.6, 99.4, 102.2, 105.0]) {
        const yBin = gAt(209.3, bz) + 0.28;
        addBox(detail, 0.76, 0.96, 1.12, 209.35, yBin + 0.48, bz, knoyBinBrown, 4);
        addBox(detail, 0.80, 0.12, 1.16, 209.35, yBin + 0.98, bz, '#36231b', 4);
      }
    }
  }

  const bldgMesh = bldg.finish('Dudley & Lambertus Hall (Gateway Complex)');
  const plazaMesh = plaza.finish('Grissom de Bedout Piazza & Lambertus Terrace');
  const detailMesh = detail.finish('Grissom & Gateway Outdoor Seating & Balance Fountain');

  // Single merged distance-culled illuminated sign mesh for DUDLEY HALL & LAMBERTUS HALL (1 CanvasTexture, +1 culled draw call)
  let signMesh = null;
  if (gatewayBldg && typeof document !== 'undefined') {
    const baseY = gatewayBldg.y;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 62px system-ui, -apple-system, sans-serif';
    for (const [idx, text] of [[0, 'DUDLEY HALL'], [1, 'LAMBERTUS HALL']]) {
      const cy = idx * 96 + 48;
      ctx.shadowColor = 'rgba(255, 238, 192, 0.92)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#fffaf0';
      ctx.fillText(text, 512, cy, 940);
      ctx.shadowBlur = 4;
      ctx.fillText(text, 512, cy, 940);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const placements = [
      // row 0 = DUDLEY HALL (SW west canopy facing Potter Plaza + SW south header)
      [0, 5.4, 0.54, 162.30, baseY + 5.74, 157.80, -Math.PI / 2],
      [0, 4.6, 0.46, 170.20, baseY + 4.98, 171.88, 0],
      // row 1 = LAMBERTUS HALL (north black-framed entry hood facing cycleway + east entry hood facing Grant St + SE glass header)
      [1, 5.4, 0.52, 188.10, baseY + 4.52, 74.88, Math.PI],
      [1, 5.8, 0.56, 265.94, baseY + 4.48, 157.35, Math.PI / 2],
      [1, 5.2, 0.50, 258.50, baseY + 5.85, 166.98, 0],
    ];
    const geos = placements.map(([row, w, h, wx, wy, wz, ry]) => {
      const g = new T.PlaneGeometry(w, h).rotateY(ry).translate(lx(wx), wy, lz(wz));
      const uv = g.attributes.uv;
      for (let j = 0; j < uv.count; j++) {
        uv.setY(j, 1 - (row + 1 - uv.getY(j)) / 2);
      }
      return g;
    });
    const merged = mergeGeometries(geos);
    for (const g of geos) g.dispose();
    signMesh = new T.Mesh(
      merged,
      new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.04, depthWrite: false })
    );
    signMesh.name = 'Dudley & Lambertus Hall illuminated signs';
    signMesh.position.set(origin.x, origin.y, origin.z);
    signMesh.matrixAutoUpdate = false;
    signMesh.updateMatrix();
    scene.add(signMesh);
  }

  // Distance culling: +0 draw calls & +0 tris at 210 W Wood St (~640m away) and PMU!
  return function updateGrissomPotterPlaza(camPos, tier = 1) {
    const dx = camPos.x - origin.x;
    const dz = camPos.z - origin.z;
    const d2 = dx * dx + dz * dz;
    const maxBldg = tier === 0 ? 320 : tier === 1 ? 420 : 520;
    const maxPlaza = tier === 0 ? 220 : 320;
    const maxDetail = tier === 0 ? 155 : tier === 1 ? 190 : 260;
    if (bldgMesh) bldgMesh.visible = d2 < maxBldg * maxBldg;
    if (plazaMesh) plazaMesh.visible = d2 < maxPlaza * maxPlaza;
    if (detailMesh) detailMesh.visible = d2 < maxDetail * maxDetail;
    if (signMesh) signMesh.visible = d2 < maxPlaza * maxPlaza;
  };
}
