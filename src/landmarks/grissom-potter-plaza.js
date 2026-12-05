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
      // Matching north elevation ribbon facing Knoy courtyard
      addBox(bldg, 58.0, 3.05, 0.16, 224.0, baseY + fy, 148.06, glassDay, 6);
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

    // 1d. Dudley Hall N-S Wing (x = 170.0..195.2, z = 75.5..148.6)
    addBox(bldg, 25.2, 7.4, 73.1, 182.6, baseY + 3.3, 112.05, brickGateway, 1);
    addBox(bldg, 25.6, 12.0, 73.5, 182.6, baseY + 13.0, 112.05, slateDark, 2);
    addBox(bldg, 26.0, 0.38, 73.9, 182.6, baseY + 7.1, 112.05, metalCoping, 2);
    addBox(bldg, 26.1, 0.44, 74.0, 182.6, baseY + H + 0.08, 112.05, metalCoping, 2);
    addBox(bldg, 24.8, 0.14, 72.6, 182.6, baseY + H + 0.02, 112.05, roofDark, 2);

    // Dudley West (facing Potter Plaza / N-S bikeway) & East (facing Knoy patio) glass ribbons + brick piers
    for (const side of [-1, 1]) {
      const fx = side < 0 ? 169.85 : 195.35;
      addBox(bldg, 0.16, 4.8, 66.0, fx, baseY + 2.9, 112.0, glassWarm, 5);
      addBox(bldg, 0.16, 3.1, 66.0, fx, baseY + 10.4, 112.0, glassWarm, 5);
      addBox(bldg, 0.16, 3.1, 66.0, fx, baseY + 15.2, 112.0, glassDay, 6);
      for (let z = 79.5; z <= 144.5; z += 4.65) {
        addBox(bldg, 0.38, 18.2, 0.42, fx, baseY + 9.4, z, side < 0 ? brickWarm : slateTrim, side < 0 ? 1 : 2);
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
    // Flanking the herringbone brick promenade entrance off Grant St (x = 275.4, z = 182.6 & 190.8 —
    // verified clear of west footway x=270.4, Grant St cycleway x=283.7, Grant St road x=291, & Central Dr z=194.8!)
    {
      // Flush terracotta brick entrance apron connecting the Grant St entry straight through the twin pillars
      const ya = gAt(270.0, 186.7) + 0.287;
      const yb = gAt(279.8, 186.7) + 0.287;
      const rz = Math.atan2(yb - ya, 9.8);
      addBox(plaza, 9.9, 0.012, 6.4, 274.9, (ya + yb) * 0.5, 186.7, brickPaver, 3, 0, 0, rz);
      addBox(plaza, 9.9, 0.014, 0.22, 274.9, (ya + yb) * 0.5 + 0.001, 183.6, limestone, 3, 0, 0, rz);
      addBox(plaza, 9.9, 0.014, 0.22, 274.9, (ya + yb) * 0.5 + 0.001, 189.8, limestone, 3, 0, 0, rz);

      for (const pz of [182.6, 190.8]) {
        const px = 275.4;
        const py = gAt(px, pz) + 0.28;
        // Square chamfered Indiana-limestone plinth base (grounded -0.36m below grade)
        addBox(plaza, 1.48, 1.06, 1.48, px, py + 0.17, pz, limestoneSplit, 3);
        addBox(plaza, 1.36, 0.16, 1.36, px, py + 0.78, pz, limestoneCap, 3);
        // Tall vertical red-brick inset shaft framed cleanly by 4 limestone corner pilasters
        addBox(plaza, 1.12, 2.38, 1.12, px, py + 2.05, pz, brickWarm, 1);
        addBox(plaza, 1.17, 1.94, 0.66, px, py + 2.05, pz, brickGateway, 1);
        addBox(plaza, 0.66, 1.94, 1.17, px, py + 2.05, pz, brickGateway, 1);
        for (const sx of [-0.47, 0.47]) {
          for (const sz of [-0.47, 0.47]) {
            addBox(plaza, 0.26, 2.40, 0.26, px + sx, py + 2.06, pz + sz, limestone, 3);
          }
        }
        // Stepped Indiana-limestone cornice & pyramidal finial cap
        addBox(plaza, 1.34, 0.22, 1.34, px, py + 3.35, pz, limestone, 3);
        addBox(plaza, 1.54, 0.18, 1.54, px, py + 3.55, pz, limestoneCap, 3);
        addBox(plaza, 1.16, 0.16, 1.16, px, py + 3.72, pz, limestoneCap, 3);
        addBox(plaza, 0.78, 0.12, 0.78, px, py + 3.86, pz, limestoneCap, 3);
        // Double-sided glowing warm-white rectangular wall lanterns mounted on east & west pillar faces
        for (const side of [-1, 1]) {
          const lxFace = px + side * 0.64;
          addBox(detail, 0.10, 0.72, 0.30, px + side * 0.60, py + 2.38, pz, darkBronze, 2);
          addBox(detail, 0.18, 0.06, 0.32, lxFace, py + 2.71, pz, darkBronze, 2);
          addBox(detail, 0.18, 0.06, 0.32, lxFace, py + 2.05, pz, darkBronze, 2);
          addBox(detail, 0.14, 0.56, 0.24, lxFace + side * 0.02, py + 2.38, pz, '#fff2cf', 7);
        }
      }
    }
  }

  // =========================================================================
  // 4. DUDLEY - KNOY EAST COURTYARD PATIO (x = 200.5..209.5, z = 104..134)
  //    Visible on satellite tucked between Dudley Hall & Knoy Hall with 4 umbrella tables
  // =========================================================================
  {
    const yc = gAt(205.0, 118.0) + 0.286;
    addBox(plaza, 8.6, 0.016, 28.0, 205.0, yc, 118.0, concreteDeck, 3);
    for (const tz of [108.5, 115.2, 121.8, 128.4]) {
      addPatioTable(204.6, tz, true);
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
      // row 1 = LAMBERTUS HALL (east black-framed entry hood facing Grant St + SE glass header)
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
    const maxDetail = tier === 0 ? 115 : tier === 1 ? 190 : 260;
    if (bldgMesh) bldgMesh.visible = d2 < maxBldg * maxBldg;
    if (plazaMesh) plazaMesh.visible = d2 < maxPlaza * maxPlaza;
    if (detailMesh) detailMesh.visible = d2 < maxDetail * maxDetail;
    if (signMesh) signMesh.visible = d2 < maxPlaza * maxPlaza;
  };
}
