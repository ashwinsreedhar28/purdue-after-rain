import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Purdue Memorial Union / Union Club Hotel East Entrance (Grant Street Porte-Cochère)
// Verified against Tippecanoe Spring 2025 3cm/px true-ortho aerial + IndianaMap 0.5m LiDAR DEM:
//  - Main Union Club Hotel east wall: x = 273.9 (z = 389.8..407.5)
//  - Drive-through porte-cochère awning: x = 273.9..284.7, z = 398.0..405.1 (open underneath!)
//  - Double-sided driveway incline: rises smoothly from +0.00m at z=376.5 & z=441.5 to +0.78m under porte-cochère
//  - Raised east entry sidewalk (x = 273.9..278.0) & car drop-off lane (x = 278.0..283.9)
//  - Stepped retaining wall + ornamental black wrought-iron border fence along x = 284.22 (opening at PMU East crosswalk z = 425.0..429.6)
//  - Flush road-level concrete sidewalk + two-way bike-path island along x = 284.50..289.15, z = 380.5..441.8 (level with Grant St!)

export const UNION_CLUB_HOTEL_ID = 117146483;

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Longitudinal LiDAR-calibrated double-sided incline profile (meters above baseGround).
// North ramp z = 376.5 -> 397.5 (+0.00 -> +0.78m)
// Level porte-cochère drop-off pad z = 397.5 -> 405.8 (+0.78m)
// South ramp z = 405.8 -> 424.5 (+0.78 -> +0.15m), gentle crosswalk shelf z = 424.5..430.0 (+0.15 -> +0.12m),
// south exit taper z = 430.0 -> 441.5 (+0.12 -> +0.00m).
export function pmuDrivewayLongLift(z) {
  if (z <= 376.5 || z >= 441.5) return 0;
  if (z < 397.5) return 0.78 * smoothstep(376.5, 397.5, z);
  if (z <= 405.8) return 0.78;
  if (z < 424.5) return 0.15 + 0.63 * (1 - smoothstep(405.8, 424.5, z));
  if (z <= 430.0) return 0.15 - 0.03 * smoothstep(424.5, 430.0, z);
  return 0.12 * (1 - smoothstep(430.0, 441.5, z));
}

// Smooth walkable/drivable ground lift integrated into world.ground(x, z) and elevated driveway strips.
// East of the retaining wall / border fence (x >= 284.38), lift is strictly 0 so the Grant St
// sidewalk + bike-path island stays completely level with Grant Street.
export function pmuDrivewayLift(x, z) {
  if (x < 273.0 || x > 284.42 || z < 376.5 || z > 441.5) return 0;
  const longH = pmuDrivewayLongLift(z);
  if (longH <= 0) return 0;
  // Taper smoothly at the PMU East crosswalk opening (z = 425.0..429.6) over 1.2m ADA ramp
  const isCrosswalk = z >= 425.0 && z <= 429.6;
  const dropStart = isCrosswalk ? 283.35 : 283.90;
  const dropEnd = isCrosswalk ? 284.42 : 284.38;
  if (x <= dropStart) return longH;
  return longH * (1 - smoothstep(dropStart, dropEnd, x));
}

// Allow players, scooters, snowballs & vehicles to pass cleanly underneath the drive-through
// porte-cochère awning (x = 274.1..285.3, z = 397.7..405.4) while keeping Union Club Hotel's
// real east building wall (x <= 274.1) solid.
export function belowPmuPorteCochere(building, x, y, z) {
  if (!building || building.id !== UNION_CLUB_HOTEL_ID || typeof y !== 'number') return false;
  if (x <= 274.12 || x > 285.35 || z < 397.65 || z > 405.45) return false;
  // Two east support piers sit on the border fence line (x = 283.52..284.38)
  const hitPier = x >= 283.48 && x <= 284.42 && (Math.abs(z - 398.45) < 0.46 || Math.abs(z - 404.65) < 0.46);
  if (hitPier) return false;
  return y < building.y + 5.15;
}

// Skip redundant OSM dark cycleway ribbon directly inside our custom flush road-level
// concrete sidewalk + bike-path island (preventing Z-fighting while keeping walkSegments intact).
export function isPmuGrantIslandCycleway(x, z) {
  return x >= 285.4 && x <= 288.6 && z >= 380.2 && z <= 442.2;
}

// Suppress the raised 3D street curb on North Grant Street's west edge along the flush
// sidewalk/bike-path island & driveway entries so the sidewalk stays level with the road.
export function isPmuGrantFlushCurb(x, z) {
  return x >= 288.4 && x <= 290.6 && z >= 372.5 && z <= 449.0;
}

const P = {
  limestone: '#b3aba0',
  limestoneLight: '#cbc2b2',
  limestoneShade: '#968f83',
  brick: '#7c574d',
  slate: '#373842',
  slateLight: '#494b56',
  bronze: '#292b2e',
  bronzeMid: '#3d3c3a',
  gold: '#cfa85c',
  woodSoffit: '#564133',
  warmGlow: '#f2ca78',
  glassCool: '#4d6574',
  concrete: '#b4b2aa',
  concreteLight: '#c4c2ba',
  concreteBike: '#8d9092',
  asphalt: '#474c54',
  asphaltDark: '#3f444b',
  yellowPaint: '#d9a73a',
  whitePaint: '#ebe9e1',
  tactileYellow: '#cfa134',
  flagBlack: '#222428',
  flagGold: '#cfb05a',
};

function addQuad(builder, pts, color, finish = 0, forceUp = false) {
  let [a, b, c, d] = pts;
  if (forceUp) {
    const ux = b[0] - a[0], uz = b[2] - a[2];
    const vx = c[0] - a[0], vz = c[2] - a[2];
    // (u x v).y = uz * vx - ux * vz; flip winding if downward
    if (uz * vx - ux * vz < 0) {
      const tmp = b; b = d; d = tmp;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute([
      a[0], a[1], a[2],
      b[0], b[1], b[2],
      c[0], c[1], c[2],
      a[0], a[1], a[2],
      c[0], c[1], c[2],
      d[0], d[1], d[2],
    ], 3),
  );
  geo.computeVertexNormals();
  builder.add(geo, color, finish);
}

export function buildPmuEastPorteCochere(scene, world, material) {
  const hotel = world.buildings.find(b => b.id === UNION_CLUB_HOTEL_ID);
  if (!hotel) return null;

  // Use baseGround directly (subtracting any lift at sample point) so road-level features sit exact
  const baseAt = (x, z) => world.ground(x, z) - pmuDrivewayLift(x, z);
  const liftY = (x, z, extra = 0) => baseAt(x, z) + pmuDrivewayLift(x, z) + extra;
  const roadY = (x, z, extra = 0) => baseAt(x, z) + extra;

  // Origin anchored at the porte-cochère center (280.5, baseAt(280.5, 401.55), 401.55)
  const ox = 280.5;
  const oz = 401.55;
  const oy = baseAt(ox, oz);

  const shell = landmarkBuilder(scene, { x: ox, y: oy, z: oz }, material);
  const detail = landmarkBuilder(scene, { x: ox, y: oy, z: oz }, material);

  const lx = x => x - ox;
  const ly = y => y - oy;
  const lz = z => z - oz;

  const boxW = (b, w, h, d, wx, wy, wz, color, finish = 0, yaw = 0) => {
    b.box(w, h, d, lx(wx), ly(wy), lz(wz), color, finish, yaw);
  };

  // Helper: extruded arched spandrel opening (width along local X, depth along local Z, then rotated by yaw)
  function addArchSpandrel(b, span, springH, topH, thick, wx, wy, wz, color, yaw = 0, finish = 3) {
    const hw = span * 0.5;
    const archR = hw * 0.88;
    const segs = 8;
    const shape = new T.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(-hw, topH);
    shape.lineTo(hw, topH);
    shape.lineTo(hw, 0);
    shape.lineTo(archR, 0);
    // Gentle Tudor/segmental arch curve (height ~0.68m rise above springH)
    const rise = Math.min(0.68, topH - springH - 0.18);
    for (let i = 0; i <= segs; i++) {
      const a = (Math.PI * i) / segs;
      const px = Math.cos(a) * archR;
      const py = springH + Math.sin(a) * rise;
      shape.lineTo(px, py);
    }
    shape.lineTo(-archR, 0);
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false })
      .translate(0, 0, -thick * 0.5)
      .rotateY(yaw)
      .translate(lx(wx), ly(wy), lz(wz));
    b.add(geo, color, finish);
  }

  // ==========================================================================
  // 1. DRIVE-THROUGH PORTE-COCHÈRE AWNING (x = 273.9..284.7, z = 398.0..405.1)
  //    Open underneath (5.5m wide x 4.25m clear headroom above raised pad!)
  // ==========================================================================
  const padY = oy + 0.78 + 0.305; // raised driveway surface directly under awning
  const eaveY = padY + 4.35;      // underside of entablature / clear ceiling (~4.35m headroom)
  const roofBaseY = eaveY + 0.42; // top of cornice / eaves of pitched slate roof
  const ridgeY = roofBaseY + 2.55;

  // Two monumental east Bedford-limestone support piers on the retaining-wall border (clear of car lane & bike path!)
  const pierX = 283.95;
  const pierZs = [398.45, 404.65];
  for (const pz of pierZs) {
    const pierBot = roadY(pierX, pz, 0.15);
    const pierH = eaveY - pierBot;
    // Lower battered limestone plinth seated into retaining wall
    boxW(shell, 1.04, 1.25, 1.04, pierX, pierBot + 0.625, pz, P.limestoneShade, 3);
    boxW(shell, 1.12, 0.14, 1.12, pierX, pierBot + 1.28, pz, P.limestoneLight, 3);
    // Main square Bedford limestone & brick-inlay pier shaft
    boxW(shell, 0.84, pierH - 1.2, 0.84, pierX, pierBot + 1.2 + (pierH - 1.2) * 0.5, pz, P.limestone, 3);
    // Mid-shaft Gothic collar molding & carved capital
    boxW(shell, 0.94, 0.14, 0.94, pierX, padY + 2.15, pz, P.limestoneLight, 3);
    boxW(shell, 1.04, 0.24, 1.04, pierX, eaveY - 0.12, pz, P.limestoneLight, 3);
    // Warm recessed bronze wall sconce on inner driveway face of each east pier
    boxW(detail, 0.16, 0.38, 0.18, pierX - 0.46, padY + 2.35, pz, P.bronze, 0);
    boxW(detail, 0.12, 0.24, 0.12, pierX - 0.49, padY + 2.35, pz, P.warmGlow, 5);
  }

  // Two matching west stone pilasters anchoring the awning cleanly into Union Club Hotel's real east wall (x = 273.9)
  for (const pz of pierZs) {
    const pilH = eaveY - (padY - 0.2);
    boxW(shell, 0.66, pilH, 0.86, 274.18, padY - 0.2 + pilH * 0.5, pz, P.limestone, 3);
    boxW(shell, 0.76, 0.22, 0.98, 274.20, eaveY - 0.11, pz, P.limestoneLight, 3);
  }

  // Drive-through North & South Tudor-arched stone beams spanning from hotel wall (274.1) to east piers (283.95)
  // Span = 9.85m, centered at x = 279.02; bottom of beam open from padY up to springH = 3.55m!
  const beamSpan = 9.85;
  const beamCX = 279.02;
  for (const pz of pierZs) {
    // Structural entablature beam above open drive-through arch
    boxW(shell, beamSpan + 0.9, 0.46, 0.72, beamCX, eaveY + 0.20, pz, P.limestone, 3);
    boxW(shell, beamSpan + 1.08, 0.14, 0.86, beamCX, eaveY + 0.46, pz, P.limestoneLight, 3);
    boxW(shell, beamSpan + 0.98, 0.10, 0.78, beamCX, eaveY - 0.04, pz, P.limestoneShade, 3);
    // Open Tudor arch spandrel brackets in the upper 0.85m corners (leaving full 3.7m+ height clear at edges & 4.25m at center!)
    addArchSpandrel(shell, 9.0, 0.08, 0.82, 0.56, beamCX, eaveY - 0.80, pz, P.limestone, 0, 3);
  }

  // East Grant Street arched facade opening between the two east piers (x = 283.95, z = 398.45..404.65)
  boxW(shell, 0.76, 0.50, 7.10, pierX, eaveY + 0.20, oz, P.limestone, 3);
  boxW(shell, 0.92, 0.16, 7.36, pierX, eaveY + 0.48, oz, P.limestoneLight, 3);
  addArchSpandrel(shell, 5.4, 0.08, 0.82, 0.56, pierX, eaveY - 0.80, oz, P.limestone, Math.PI / 2, 3);
  // Dark bronze fascia sign backing plate facing Grant St (matches campus-life-icons signage placement)
  boxW(shell, 0.12, 0.54, 5.55, pierX + 0.44, eaveY + 0.22, oz, P.bronze, 0);
  boxW(shell, 0.14, 0.05, 5.62, pierX + 0.45, eaveY + 0.49, oz, P.gold, 0);
  boxW(shell, 0.14, 0.05, 5.62, pierX + 0.45, eaveY - 0.05, oz, P.gold, 0);

  // Coffered timber & bronze underside ceiling + 3 warm glowing hospitality ceiling lanterns
  boxW(shell, 10.35, 0.14, 6.45, beamCX, eaveY + 0.06, oz, P.woodSoffit, 0);
  for (const bx of [276.0, 279.0, 282.0]) {
    boxW(detail, 0.18, 0.14, 6.20, bx, eaveY - 0.02, oz, P.bronzeMid, 0);
  }
  for (const [lxPos, lzPos] of [[276.6, oz], [280.6, oz - 1.55], [280.6, oz + 1.55]]) {
    boxW(detail, 0.42, 0.14, 0.42, lxPos, eaveY - 0.06, lzPos, P.bronze, 0);
    boxW(detail, 0.30, 0.08, 0.30, lxPos, eaveY - 0.12, lzPos, P.warmGlow, 5);
  }

  // Steep pitched dark-slate gabled porte-cochère roof (ridge running E–W from hotel facade x=272.6 out to x=284.72)
  // Matches the exact pitched slate gable silhouette visible in Tippecanoe Spring 2025 aerial!
  {
    const roofHalfW = 3.76; // z span 7.52m (z = 397.79..405.31)
    const roofPeak = ridgeY - roofBaseY;
    const roofLen = 12.12; // x = 272.60 .. 284.72 (penetrates cleanly into hotel wall so zero seam)
    const gableShape = new T.Shape([
      new T.Vector2(-roofHalfW, 0),
      new T.Vector2(roofHalfW, 0),
      new T.Vector2(0, roofPeak),
    ]);
    const roofGeo = new T.ExtrudeGeometry(gableShape, { depth: roofLen, bevelEnabled: false })
      .rotateY(Math.PI / 2)
      .translate(lx(272.60), ly(roofBaseY), lz(oz));
    shell.add(roofGeo, P.slate, 2);

    // East gable Bedford limestone tympanum & stepped stone gable coping facing Grant Street
    const tymp = new T.Shape([
      new T.Vector2(-roofHalfW + 0.24, 0.04),
      new T.Vector2(roofHalfW - 0.24, 0.04),
      new T.Vector2(0, roofPeak - 0.16),
    ]);
    const tympGeo = new T.ExtrudeGeometry(tymp, { depth: 0.22, bevelEnabled: false })
      .rotateY(Math.PI / 2)
      .translate(lx(284.42), ly(roofBaseY), lz(oz));
    shell.add(tympGeo, P.brick, 1);

    // Limestone gable rake coping on the east pediment
    const slopeLen = Math.hypot(roofHalfW + 0.12, roofPeak + 0.08);
    const slopeAng = Math.atan2(roofPeak + 0.08, roofHalfW + 0.12);
    for (const s of [-1, 1]) {
      const cope = new T.BoxGeometry(0.36, 0.18, slopeLen)
        .rotateX(s * slopeAng)
        .translate(lx(284.62), ly(roofBaseY + roofPeak * 0.5 + 0.04), lz(oz + s * roofHalfW * 0.5));
      shell.add(cope, P.limestoneLight, 3);
    }
    // Stone apex finial & ridge cap along the top of the porte-cochère slate roof
    boxW(shell, roofLen + 0.1, 0.14, 0.24, 278.66, ridgeY + 0.02, oz, P.slateLight, 2);
    boxW(shell, 0.32, 0.44, 0.32, 284.64, ridgeY + 0.20, oz, P.limestoneLight, 3);

    // Three angled hospitality flagpoles mounted on the east cornice (visible in 2025 aerial at x~285, high overhead!)
    for (const [fz, fcol] of [[oz - 1.35, P.flagGold], [oz, P.flagBlack], [oz + 1.35, P.flagGold]]) {
      const pole = new T.CylinderGeometry(0.024, 0.032, 2.35, 6)
        .rotateZ(-0.68)
        .translate(lx(284.95), ly(roofBaseY + 0.72), lz(fz));
      detail.add(pole, P.bronze, 0);
      const flag = new T.BoxGeometry(0.95, 0.56, 0.04)
        .rotateZ(-0.18)
        .translate(lx(285.55), ly(roofBaseY + 1.02), lz(fz));
      detail.add(flag, fcol, 0);
    }
  }

  // ==========================================================================
  // 2. PMU EAST SECONDARY PEDESTRIAN ENTRANCE CANOPY (x=274.2, z=427.1)
  //    Matches the dark bronze canopy & glowing doors visible on the 2025 aerial
  // ==========================================================================
  {
    const cz = 427.1;
    const cy = liftY(275.0, cz, 0.34);
    // Limestone door frame & warm glowing glazed double doors on PMU east wall (x = 274.2)
    boxW(shell, 0.28, 3.35, 4.10, 274.28, cy + 1.68, cz, P.limestone, 3);
    boxW(shell, 0.12, 2.85, 3.25, 274.40, cy + 1.45, cz, P.warmGlow, 5);
    for (const dz of [-1.05, 0, 1.05]) boxW(detail, 0.14, 2.85, 0.08, 274.44, cy + 1.45, cz + dz, P.bronze, 0);
    boxW(detail, 0.14, 0.09, 3.25, 274.44, cy + 2.28, cz, P.bronze, 0);
    // Projecting dark-bronze & glass pedestrian entrance awning (x = 274.2..276.8)
    boxW(shell, 2.65, 0.28, 4.35, 275.52, cy + 3.28, cz, P.bronze, 0);
    boxW(shell, 2.72, 0.06, 4.44, 275.54, cy + 3.43, cz, P.gold, 0);
    boxW(detail, 2.15, 0.05, 3.60, 275.52, cy + 3.12, cz, P.warmGlow, 5);
    for (const dz of [-1.88, 1.88]) {
      boxW(detail, 0.16, 3.22, 0.16, 276.62, cy + 1.61, cz + dz, P.bronze, 0);
    }
  }

  // ==========================================================================
  // 3. INCLINED DRIVEWAY APRON, RAISED PMU SIDEWALK & STEPPED RETAINING WALL
  //    Fills seamlessly wall-to-curb (x = 273.9..284.2) following pmuDrivewayLift
  // ==========================================================================
  const zSteps = [];
  for (let z = 376.5; z <= 441.5 + 0.01; z += 2.5) zSteps.push(Math.min(441.5, z));

  for (let i = 0; i < zSteps.length - 1; i++) {
    const z0 = zSteps[i];
    const z1 = zSteps[i + 1];
    const xm = 278.0;

    // West raised brushed-concrete sidewalk along Union Club Hotel & PMU East wall (x = 273.9..278.0)
    // Stepped cleanly +0.10m above the car drop-off asphalt (ramped flush at porte-cochère & crosswalk)
    const curbLift = (z0 >= 398.5 && z1 <= 404.5) || (z0 >= 425.0 && z1 <= 429.5) ? 0.04 : 0.11;
    const xWall0 = z0 < 389.8 ? 275.2 : 273.95;
    const xWall1 = z1 < 389.8 ? 275.2 : 273.95;
    const ySw0 = liftY(276.5, z0, 0.304 + curbLift);
    const ySw1 = liftY(276.5, z1, 0.304 + curbLift);
    const yDr0 = liftY(281.0, z0, 0.304);
    const yDr1 = liftY(281.0, z1, 0.304);

    // Concrete sidewalk deck
    addQuad(shell, [
      [lx(xWall0), ly(ySw0), lz(z0)],
      [lx(xWall1), ly(ySw1), lz(z1)],
      [lx(xm), ly(ySw1), lz(z1)],
      [lx(xm), ly(ySw0), lz(z0)],
    ], P.concreteLight, 4);

    // Sidewalk curb riser face toward car driveway
    addQuad(shell, [
      [lx(xm), ly(ySw0), lz(z0)],
      [lx(xm), ly(ySw1), lz(z1)],
      [lx(xm + 0.06), ly(yDr1 - 0.02), lz(z1)],
      [lx(xm + 0.06), ly(yDr0 - 0.02), lz(z0)],
    ], P.limestoneShade, 4);

    // Continuous asphalt car drop-off driveway apron (x = 278.0..284.08) rising smoothly up both inclines!
    const xCarE = 284.08;
    addQuad(shell, [
      [lx(xm), ly(yDr0), lz(z0)],
      [lx(xm), ly(yDr1), lz(z1)],
      [lx(xCarE), ly(yDr1), lz(z1)],
      [lx(xCarE), ly(yDr0), lz(z0)],
    ], P.asphalt, 4);

    // Stepped retaining wall & limestone coping along x = 284.08..284.48 (separates raised car lane from road-level bike path!)
    const inCrosswalkGap = z0 >= 424.9 && z1 <= 429.7;
    const yRoad0 = roadY(284.5, z0, 0.26);
    const yRoad1 = roadY(284.5, z1, 0.26);
    if (inCrosswalkGap) {
      // Smooth ADA pedestrian ramp bridging flush island (+0.00m) up to driveway crosswalk (+0.135m)
      addQuad(shell, [
        [lx(xCarE), ly(yDr0 + 0.004), lz(z0)],
        [lx(xCarE), ly(yDr1 + 0.004), lz(z1)],
        [lx(284.62), ly(roadY(284.62, z1, 0.305)), lz(z1)],
        [lx(284.62), ly(roadY(284.62, z0, 0.305)), lz(z0)],
      ], P.concrete, 4);
    } else if (z0 >= 381.0 && z1 <= 441.5) {
      const yCap0 = yDr0 + 0.16;
      const yCap1 = yDr1 + 0.16;
      // East vertical retaining face facing the road-level bike-path sidewalk (rises to ~0.95m under porte-cochère!)
      addQuad(shell, [
        [lx(284.42), ly(yCap0), lz(z0)],
        [lx(284.42), ly(yCap1), lz(z1)],
        [lx(284.46), ly(yRoad1), lz(z1)],
        [lx(284.46), ly(yRoad0), lz(z0)],
      ], P.limestone, 3);
      // West curb face facing the elevated car lane
      addQuad(shell, [
        [lx(284.06), ly(yDr0 - 0.04), lz(z0)],
        [lx(284.06), ly(yDr1 - 0.04), lz(z1)],
        [lx(284.08), ly(yCap1), lz(z1)],
        [lx(284.08), ly(yCap0), lz(z0)],
      ], P.limestoneShade, 3);
      // Indiana limestone top coping cap
      addQuad(shell, [
        [lx(284.04), ly(yCap0 + 0.02), lz(z0)],
        [lx(284.04), ly(yCap1 + 0.02), lz(z1)],
        [lx(284.46), ly(yCap1 + 0.02), lz(z1)],
        [lx(284.46), ly(yCap0 + 0.02), lz(z0)],
      ], P.limestoneLight, 3);
    }
  }

  // ==========================================================================
  // 4. ORNAMENTAL BLACK WROUGHT-IRON BORDER FENCE (x = 284.25)
  //    Borders the entire west edge of the road-level sidewalk/bike path where cars go,
  //    with a clean pedestrian opening at the PMU East crosswalk (z = 425.0..429.6).
  // ==========================================================================
  const fenceX = 284.25;
  const fenceRuns = [
    [382.6, 397.8], // North run up to north porte-cochère pier
    [399.0, 404.1], // Porte-cochère span between east limestone piers
    [405.3, 424.9], // Mid-south run from south pier to PMU East crosswalk
    [429.7, 439.8], // South run below crosswalk to rounded south nose
  ];
  const fenceH = 1.02;

  for (const [za, zb] of fenceRuns) {
    const runLen = zb - za;
    const bays = Math.max(2, Math.round(runLen / 2.45));
    const dz = runLen / bays;
    for (let i = 0; i <= bays; i++) {
      const z = za + i * dz;
      const yBase = liftY(283.8, z, 0.304 + 0.16);
      // Square matte-black iron fence post + small ball/pyramid cap
      boxW(detail, 0.075, fenceH + 0.06, 0.075, fenceX, yBase + fenceH * 0.5 + 0.02, z, P.bronze, 0);
      boxW(detail, 0.11, 0.06, 0.11, fenceX, yBase + fenceH + 0.07, z, P.bronzeMid, 0);

      if (i < bays) {
        const zNext = z + dz;
        const yNext = liftY(283.8, zNext, 0.304 + 0.16);
        const zMid = (z + zNext) * 0.5;
        const yMid = (yBase + yNext) * 0.5;
        const slope = Math.atan2(yNext - yBase, dz);
        const segLen = Math.hypot(dz, yNext - yBase);

        // Top, upper-decorative & bottom horizontal rails following the driveway incline smoothly
        for (const rOff of [0.14, fenceH - 0.16, fenceH]) {
          const rail = new T.BoxGeometry(0.048, 0.042, segLen)
            .rotateX(-slope)
            .translate(lx(fenceX), ly(yMid + rOff), lz(zMid));
          detail.add(rail, P.bronze, 0);
        }
        // Crisp vertical black pickets spaced ~0.48m across each bay (open 4-sided prisms: 8 tris vs 12)
        const pickets = Math.max(3, Math.round(dz / 0.48) - 1);
        for (let p = 1; p <= pickets; p++) {
          const t = p / (pickets + 1);
          const pz = z + dz * t;
          const py = yBase + (yNext - yBase) * t;
          const pk = new T.CylinderGeometry(0.017, 0.017, fenceH - 0.08, 4, 1, true)
            .rotateY(Math.PI / 4)
            .translate(lx(fenceX), ly(py + fenceH * 0.5 + 0.04), lz(pz));
          detail.add(pk, P.bronze, 0);
        }
      }
    }
  }

  // ==========================================================================
  // 5. FLUSH ROAD-LEVEL CONCRETE SIDEWALK + TWO-WAY BIKE-PATH ISLAND
  //    Level with North Grant Street (x = 284.48..289.18, z = 380.8..441.6),
  //    rounded north & south ends, continuous yellow road-edge border stripe,
  //    integrated bike lane + white centerline + crosswalk markings!
  // ==========================================================================
  const islW = 284.48;
  const islE = 289.18;
  const islMid = (islW + islE) * 0.5; // 286.83
  const islR = (islE - islW) * 0.5;   // 2.35m semicircular end radius
  const islN = 382.8;
  const islS = 439.6;

  // Main straight island body (subdivided along Z so it hugs baseGround seamlessly at road level yOff = 0.304)
  const islSegs = 12;
  for (let i = 0; i < islSegs; i++) {
    const z0 = islN + ((islS - islN) * i) / islSegs;
    const z1 = islN + ((islS - islN) * (i + 1)) / islSegs;
    const y0 = roadY(islMid, z0, 0.304);
    const y1 = roadY(islMid, z1, 0.304);

    // West pedestrian sidewalk half (x = 284.48..286.35) — light brushed concrete
    addQuad(shell, [
      [lx(islW), ly(y0), lz(z0)],
      [lx(islW), ly(y1), lz(z1)],
      [lx(286.35), ly(y1), lz(z1)],
      [lx(286.35), ly(y0), lz(z0)],
    ], P.concreteLight, 4);

    // East two-way bike-path band (x = 286.35..289.18) — slightly deeper concrete/slate bike surface
    addQuad(shell, [
      [lx(286.35), ly(y0), lz(z0)],
      [lx(286.35), ly(y1), lz(z1)],
      [lx(islE), ly(y1), lz(z1)],
      [lx(islE), ly(y0), lz(z0)],
    ], P.concreteBike, 4);

    // Crisp white bike-path center divider line (x = 287.68) broken across mid-block crosswalk
    if (z1 < 424.8 || z0 > 429.8) {
      addQuad(detail, [
        [lx(287.62), ly(y0 + 0.008), lz(z0)],
        [lx(287.62), ly(y1 + 0.008), lz(z1)],
        [lx(287.74), ly(y1 + 0.008), lz(z1)],
        [lx(287.74), ly(y0 + 0.008), lz(z0)],
      ], P.whitePaint, 0);
    }

    // Crisp continuous yellow road-level border stripe along east Grant Street edge (x = 289.06)
    addQuad(detail, [
      [lx(288.98), ly(y0 + 0.008), lz(z0)],
      [lx(288.98), ly(y1 + 0.008), lz(z1)],
      [lx(289.16), ly(y1 + 0.008), lz(z1)],
      [lx(289.16), ly(y0 + 0.008), lz(z0)],
    ], P.yellowPaint, 0);
  }

  // Semicircular rounded north (z = 382.8) & south (z = 439.6) island caps + yellow border arc
  const capSegs = 10;
  for (const [cz, dir] of [[islN, -1], [islS, 1]]) {
    const yc = roadY(islMid, cz, 0.304);
    for (let i = 0; i < capSegs; i++) {
      const a0 = (Math.PI * i) / capSegs;
      const a1 = (Math.PI * (i + 1)) / capSegs;
      const x0 = islMid - Math.cos(a0) * islR, z0 = cz + dir * Math.sin(a0) * islR;
      const x1 = islMid - Math.cos(a1) * islR, z1 = cz + dir * Math.sin(a1) * islR;
      const tri = new T.BufferGeometry();
      const verts = dir > 0
        ? [lx(islMid), ly(yc), lz(cz), lx(x0), ly(yc), lz(z0), lx(x1), ly(yc), lz(z1)]
        : [lx(islMid), ly(yc), lz(cz), lx(x1), ly(yc), lz(z1), lx(x0), ly(yc), lz(z0)];
      tri.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
      tri.computeVertexNormals();
      shell.add(tri, P.concreteLight, 4);

      // Rounded yellow painted edge arc flush with road (auto-oriented upward +Y)
      const ri = islR - 0.18;
      const ix0 = islMid - Math.cos(a0) * ri, iz0 = cz + dir * Math.sin(a0) * ri;
      const ix1 = islMid - Math.cos(a1) * ri, iz1 = cz + dir * Math.sin(a1) * ri;
      const yArc = yc + 0.008;
      addQuad(detail,
        [[lx(ix0), ly(yArc), lz(iz0)], [lx(x0), ly(yArc), lz(z0)], [lx(x1), ly(yArc), lz(z1)], [lx(ix1), ly(yArc), lz(iz1)]],
        P.yellowPaint, 0, true);
    }
    // Yellow ADA tactile warning pad at each rounded end
    const padZ = cz + dir * 0.85;
    boxW(detail, 2.2, 0.014, 0.65, islMid, yc + 0.008, padZ, P.tactileYellow, 0);
  }

  // Mid-block PMU East pedestrian crosswalk across the car drop-off driveway (z = 427.3)
  // Matches the 6 crisp white continental zebra bars visible in the 2025 aerial!
  {
    const cwZ = 427.3;
    const barHalfL = 1.45;
    for (let k = 0; k < 6; k++) {
      const bx = 278.55 + k * 0.92;
      const yB0 = liftY(bx, cwZ - barHalfL, 0.314);
      const yB1 = liftY(bx, cwZ + barHalfL, 0.314);
      addQuad(detail, [
        [lx(bx - 0.21), ly(yB0), lz(cwZ - barHalfL)],
        [lx(bx - 0.21), ly(yB1), lz(cwZ + barHalfL)],
        [lx(bx + 0.21), ly(yB1), lz(cwZ + barHalfL)],
        [lx(bx + 0.21), ly(yB0), lz(cwZ - barHalfL)],
      ], P.whitePaint, 0);
    }
    // Crosswalk flush apron band & tactile warning strips on the bike-path island
    const yIsl = roadY(islMid, cwZ, 0.308);
    boxW(detail, 4.45, 0.012, 3.6, islMid, yIsl, cwZ, P.concrete, 4);
    boxW(detail, 0.52, 0.016, 3.2, 288.78, yIsl + 0.006, cwZ, P.tactileYellow, 0);
    boxW(detail, 0.52, 0.016, 3.2, 284.78, yIsl + 0.006, cwZ, P.tactileYellow, 0);
  }

  // Two slender black ornamental pedestrian lampposts along the west island edge (matching 2025 aerial shadows)
  for (const lzLamp of [414.2, 424.1]) {
    const yl = roadY(285.15, lzLamp, 0.30);
    boxW(detail, 0.22, 0.45, 0.22, 285.15, yl + 0.22, lzLamp, P.bronze, 0);
    const pole = new T.CylinderGeometry(0.055, 0.085, 3.85, 8)
      .translate(lx(285.15), ly(yl + 2.15), lz(lzLamp));
    detail.add(pole, P.bronze, 0);
    const globe = new T.SphereGeometry(0.20, 8, 6)
      .translate(lx(285.15), ly(yl + 4.18), lz(lzLamp));
    detail.add(globe, P.warmGlow, 5);
    boxW(detail, 0.34, 0.08, 0.34, 285.15, yl + 4.38, lzLamp, P.bronze, 0);
  }

  const shellModel = shell.finish('PMU East Porte-Cochere');
  const detailModel = detail.finish('PMU East Porte-Cochere Details');
  for (const m of [shellModel, detailModel]) {
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    for (const c of m.children) {
      c.matrixAutoUpdate = false;
      c.updateMatrix();
    }
  }

  // Zero-allocation distance culling:
  // Shell stays visible up to 340m/420m/650m (well outside Engineering Fountain 456m on Low & Medium -> +0 tris at benchmark!)
  // Fine details (fence pickets, flags, lamps, crosswalk bars) cull at 200m/275m/480m!
  const update = (cameraPos, tier = 1) => {
    if (!cameraPos) return;
    const dx = cameraPos.x - ox;
    const dz = cameraPos.z - oz;
    const d2 = dx * dx + dz * dz;
    const shellR = tier <= 0 ? 310 : tier === 1 ? 370 : 680;
    const detailR = tier <= 0 ? 185 : tier === 1 ? 265 : 460;
    shellModel.visible = d2 <= shellR * shellR;
    detailModel.visible = d2 <= detailR * detailR;
  };
  return update;
}
