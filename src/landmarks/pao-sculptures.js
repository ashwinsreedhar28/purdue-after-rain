import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Yue-Kong Pao Hall of Visual and Performing Arts (552 W Wood St, OSM 117396586)
// Outdoor Sculpture Corridor & South Plaza (Lonsford Collection + Class of 1952 Gift):
//   1. Brickhead Conversations (James Tyler, 2013) — twin 8-ft terracotta brick heads facing each other
//   2. Sylvan (Albert Paley, 2009) — 18-ft dynamic weathering-steel & polychromed-accent tower
//   3. Repose (Nina Hole, 2016) — 12-ft wood-fired ceramic Danish stepped-gable fire sculpture
//   4. Silver Bow (Deborah Butterfield, 2009) — life-size cast-bronze driftwood horse & boulders
//   5. Transformation (Faustino Aizkorbe, 2002) — 40-ft, 20-ton unfurling dark-bronze monolith across Marsteller St
export const paoPlazaCenter = { x: 64.0, z: 707.5 };

const C = {
  brickA: '#b45a3d',
  brickB: '#a14c34',
  brickC: '#c2694b',
  limestone: '#cfc6b5',
  limestoneLight: '#dcd5c6',
  limestoneDark: '#a79e8d',
  granite: '#373b40',
  concrete: '#a8a59e',
  bronzeDeep: '#3e332b',
  bronzeMid: '#56473b',
  bronzeEdge: '#735f4e',
  mulch: '#4a3d31',
  ornGrass: '#4d6134',
  steelDark: '#3c342f',
  steelRust: '#7c4531',
  paleyOchre: '#c68a38',
  paleyBlue: '#3b5c78',
  paleyRed: '#a84432',
  paleyTeal: '#446d64',
  clayWarm: '#c8a37e',
  clayChar: '#8e694e',
  clayLight: '#d8be9e',
  driftLight: '#a69f92',
  driftMid: '#857c6f',
  driftDark: '#645c51',
  boulderA: '#b9b2a4',
  boulderB: '#9e978a',
  glowWarm: '#f0c67c',
};

function addTube(m, pts, radius, color, finish = 4, tubularSegs = 12, radialSegs = 6) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const geo = new T.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  m.add(geo, color, finish);
}

// ============================================================================
// 1. BRICKHEAD CONVERSATIONS (James Tyler, 2013) — 2.55m hollow red-brick heads
// ============================================================================
function addBrickhead(m, ox, oz, wx, baseY, wz, yaw) {
  const lx = wx - ox;
  const lz = wz - oz;
  const cY = Math.cos(yaw);
  const sY = Math.sin(yaw);

  function place(geo, px, py, pz, color, finish = 1) {
    geo.rotateY(yaw);
    geo.translate(lx + px * cY + pz * sY, baseY + py, lz - px * sY + pz * cY);
    m.add(geo, color, finish);
  }

  // Grounded circular Indiana limestone & honed dark-granite plinth
  place(new T.CylinderGeometry(1.12, 1.18, 0.16, 18), 0, 0.08, 0, C.limestone, 3);
  place(new T.CylinderGeometry(0.92, 0.96, 0.24, 18), 0, 0.26, 0, C.granite, 2);

  // Sculpted monumental hollow clay-brick neck & tapered chin/jawline (y = 0.38..2.62m)
  place(new T.CylinderGeometry(0.56, 0.64, 0.42, 16), 0, 0.57, -0.04, C.brickB, 1);
  // Lower jaw & cheeks
  place(new T.CylinderGeometry(0.76, 0.56, 0.56, 16).scale(0.88, 1, 1.04), 0, 1.02, 0.02, C.brickA, 1);
  // Main mid-face / cranial drum (iconic elongated serene head)
  place(new T.CylinderGeometry(0.78, 0.75, 0.86, 18).scale(0.88, 1, 1.05), 0, 1.66, 0.01, C.brickA, 1);
  // Sculpted rounded cranial dome
  place(new T.SphereGeometry(0.78, 16, 12).scale(0.88, 0.72, 1.04), 0, 2.08, 0.0, C.brickC, 1);
  // Subtle horizontal brick-course accent collars giving James Tyler's stacked-clay rhythm
  for (const ry of [0.85, 1.24, 1.64, 2.02]) {
    place(new T.TorusGeometry(0.68, 0.028, 6, 18).rotateX(Math.PI / 2).scale(0.88, 1, 1.04), 0, ry, 0.01, C.brickB, 1);
  }

  // Facial features on +Z face (closed meditative eyes, strong brow, chiseled nose, calm lips, chin)
  // Prominent sculpted brow ridge
  place(new T.BoxGeometry(0.82, 0.14, 0.22), 0, 1.88, 0.74, C.brickC, 1);
  // Closed eyelids (two calm curved horizontal ridges)
  for (const sx of [-0.24, 0.24]) {
    place(new T.BoxGeometry(0.24, 0.075, 0.14), sx, 1.72, 0.76, C.brickB, 1);
    place(new T.BoxGeometry(0.20, 0.032, 0.15), sx, 1.69, 0.77, C.bronzeDeep, 0);
  }
  // Bold chiseled classical nose bridge & tip
  place(new T.BoxGeometry(0.18, 0.48, 0.26).rotateX(-0.16), 0, 1.56, 0.82, C.brickC, 1);
  place(new T.BoxGeometry(0.24, 0.13, 0.20), 0, 1.35, 0.84, C.brickB, 1);
  // Full calm sculpted upper & lower lips + rounded chin
  place(new T.BoxGeometry(0.36, 0.09, 0.16), 0, 1.14, 0.79, C.brickC, 1);
  place(new T.BoxGeometry(0.30, 0.08, 0.15), 0, 1.05, 0.78, C.brickB, 1);
  place(new T.SphereGeometry(0.22, 10, 8).scale(1.1, 0.8, 0.85), 0, 0.86, 0.70, C.brickA, 1);
  // Sculpted stylized ears on left/right sides + recessed acoustic biophone grille behind ear
  for (const sx of [-1, 1]) {
    place(new T.BoxGeometry(0.14, 0.44, 0.24), sx * 0.68, 1.56, -0.02, C.brickB, 1);
    place(new T.BoxGeometry(0.06, 0.26, 0.16), sx * 0.71, 1.54, -0.04, C.granite, 2);
  }
  // Subtle recessed nighttime uplight lens on plinth front
  place(new T.BoxGeometry(0.24, 0.03, 0.14), 0, 0.17, 1.02, C.glowWarm, 5);
}

// ============================================================================
// 2. SYLVAN (Albert Paley, 2009) — 18-ft (5.5m) dynamic steel & polychrome tower
// ============================================================================
function addSylvan(m, ox, oz, wx, baseY, wz) {
  const lx = wx - ox;
  const lz = wz - oz;

  // Raised circular Indiana limestone & concrete medallion plinth (exact south-center forecourt pad)
  m.add(new T.CylinderGeometry(2.15, 2.25, 0.18, 22).translate(lx, baseY + 0.09, lz), C.limestoneLight, 3);
  m.add(new T.CylinderGeometry(1.42, 1.52, 0.34, 20).translate(lx, baseY + 0.34, lz), C.limestone, 3);
  m.add(new T.CylinderGeometry(1.18, 1.24, 0.12, 18).translate(lx, baseY + 0.56, lz), C.granite, 2);

  // Subtle recessed warm accent uplights around the plinth
  for (let a = 0; a < 3; a++) {
    const ang = a * ((Math.PI * 2) / 3) + 0.4;
    m.box(0.22, 0.03, 0.16, lx + Math.cos(ang) * 1.72, baseY + 0.19, lz + Math.sin(ang) * 1.72, C.glowWarm, 5, ang);
  }

  // Central forged weathering-steel organic core spine + sweeping twisted C-ribbons (rising to ~5.6m!)
  addTube(m, [
    [lx - 0.22, baseY + 0.58, lz + 0.10],
    [lx + 0.16, baseY + 1.65, lz - 0.18],
    [lx - 0.18, baseY + 3.05, lz + 0.14],
    [lx + 0.24, baseY + 4.35, lz - 0.12],
    [lx - 0.08, baseY + 5.45, lz + 0.08],
  ], 0.16, C.steelDark, 4, 16, 7);

  // Counter-twisting rust-patina forged steel ribbon
  addTube(m, [
    [lx + 0.36, baseY + 0.58, lz - 0.16],
    [lx - 0.38, baseY + 1.55, lz + 0.28],
    [lx + 0.52, baseY + 2.75, lz - 0.22],
    [lx - 0.42, baseY + 3.95, lz + 0.26],
    [lx + 0.32, baseY + 5.10, lz - 0.06],
  ], 0.13, C.steelRust, 4, 16, 7);

  // Bold polychromed forged steel curling arcs & wedges (Paley's vibrant color rhythm!)
  addTube(m, [
    [lx - 0.55, baseY + 0.72, lz - 0.32],
    [lx - 0.88, baseY + 1.85, lz + 0.05],
    [lx - 0.26, baseY + 2.65, lz + 0.48],
    [lx + 0.58, baseY + 3.15, lz + 0.18],
  ], 0.11, C.paleyOchre, 4, 14, 6);

  addTube(m, [
    [lx + 0.48, baseY + 1.15, lz + 0.38],
    [lx + 0.92, baseY + 2.35, lz + 0.12],
    [lx + 0.36, baseY + 3.55, lz - 0.44],
    [lx - 0.54, baseY + 4.45, lz - 0.15],
  ], 0.105, C.paleyBlue, 4, 14, 6);

  addTube(m, [
    [lx - 0.18, baseY + 2.15, lz - 0.48],
    [lx - 0.78, baseY + 3.25, lz - 0.18],
    [lx - 0.15, baseY + 4.35, lz + 0.42],
    [lx + 0.62, baseY + 5.25, lz + 0.10],
  ], 0.095, C.paleyRed, 4, 14, 6);

  addTube(m, [
    [lx + 0.10, baseY + 3.05, lz + 0.42],
    [lx + 0.74, baseY + 4.10, lz + 0.22],
    [lx + 0.05, baseY + 5.15, lz - 0.32],
    [lx - 0.36, baseY + 5.65, lz - 0.05],
  ], 0.085, C.paleyTeal, 4, 12, 6);

  // Forged angular steel plate fins locking the curves together
  m.box(1.35, 0.22, 0.14, lx + 0.12, baseY + 2.15, lz + 0.04, C.steelDark, 4, 0.45);
  m.box(1.18, 0.20, 0.14, lx - 0.14, baseY + 3.45, lz - 0.06, C.paleyOchre, 4, -0.58);
  m.box(0.95, 0.18, 0.12, lx + 0.08, baseY + 4.65, lz + 0.08, C.steelRust, 4, 0.72);
}

// ============================================================================
// 3. REPOSE (Nina Hole, 2016) — 12-ft (3.65m) wood-fired clay Danish chapel
// ============================================================================
function addRepose(m, ox, oz, wx, baseY, wz, yaw = 0.04) {
  const lx = wx - ox;
  const lz = wz - oz;
  const cY = Math.cos(yaw);
  const sY = Math.sin(yaw);

  function rBox(w, h, d, px, py, pz, color, finish = 3) {
    m.box(w, h, d, lx + px * cY + pz * sY, baseY + py, lz - px * sY + pz * cY, color, finish, yaw);
  }

  // Square concrete pad on Pao Hall's SW lawn
  rBox(3.1, 0.14, 3.1, 0, 0.07, 0, C.concrete, 4);
  // Thick fired-clay plinth hearth
  rBox(2.04, 0.28, 2.16, 0, 0.28, 0, C.clayChar, 3);

  // Hollow modular clay-block walls with tall open kiln portals on all 4 sides
  for (const sx of [-0.74, 0.74]) {
    for (const sz of [-0.80, 0.80]) {
      // Corner ceramic piers
      rBox(0.48, 2.25, 0.50, sx, 1.54, sz, C.clayWarm, 3);
      // Kiln-fired darkened shoulder buttresses
      rBox(0.56, 0.72, 0.56, sx, 0.76, sz, C.clayChar, 3);
    }
  }
  // Upper lintels spanning over the 4 open kiln-chamber portals
  rBox(1.96, 0.42, 0.48, 0, 2.48, -0.80, C.clayWarm, 3);
  rBox(1.96, 0.42, 0.48, 0, 2.48, 0.80, C.clayWarm, 3);
  rBox(0.48, 0.42, 2.08, -0.74, 2.48, 0, C.clayLight, 3);
  rBox(0.48, 0.42, 2.08, 0.74, 2.48, 0, C.clayLight, 3);

  // Dark hollow kiln fire-chamber core + warm nighttime ember uplight glow inside!
  rBox(1.00, 2.05, 1.08, 0, 1.44, 0, '#261e1a', 2);
  rBox(0.54, 0.08, 0.54, 0, 0.46, 0, C.glowWarm, 5);

  // Iconic tall Danish crow-stepped gable tiers rising to 3.92m
  const steps = [
    [1.82, 0.34, 2.04, 2.86, C.clayWarm],
    [1.40, 0.34, 1.88, 3.18, C.clayLight],
    [0.98, 0.34, 1.72, 3.50, C.clayWarm],
    [0.54, 0.34, 1.54, 3.80, C.clayChar],
  ];
  for (const [w, h, d, py, col] of steps) {
    rBox(w, h, d, 0, py, 0, col, 3);
  }
}

// ============================================================================
// 4. SILVER BOW (Deborah Butterfield, 2009) — life-size cast-bronze driftwood horse
// ============================================================================
function addSilverBow(m, ox, oz, wx, baseY, wz, yaw) {
  const lx = wx - ox;
  const lz = wz - oz;
  const cY = Math.cos(yaw);
  const sY = Math.sin(yaw);

  function hPart(geo, px, py, pz, color, finish = 4) {
    geo.rotateY(yaw);
    geo.translate(lx + px * cY + pz * sY, baseY + py, lz - px * sY + pz * cY);
    m.add(geo, color, finish);
  }
  function hTube(pts, r, col) {
    const worldPts = pts.map(([px, py, pz]) => [
      lx + px * cY + pz * sY,
      baseY + py,
      lz - px * sY + pz * cY,
    ]);
    addTube(m, worldPts, r, col, 4, 10, 6);
  }

  // Landscaped mulch & ornamental sedge planting bed grounding Silver Bow & boulders (matching pao_photo_1.jpg)
  hPart(new T.CylinderGeometry(2.35, 2.55, 0.09, 14).scale(1.0, 1.0, 1.18), 0, 0.045, 0.05, C.mulch, 2);
  hPart(new T.CylinderGeometry(1.85, 2.05, 0.07, 12).scale(0.95, 1.0, 1.12), -0.1, 0.07, 0.08, C.ornGrass, 2);

  // Natural landscaping limestone boulders scattered around Silver Bow (verified on pao_photo_1.jpg)
  const boulders = [
    [-1.45, 0.24, 0.72, 0.52, 0.32, 0.42, C.boulderA],
    [0.65, 0.22, 1.25, 0.48, 0.28, 0.38, C.boulderB],
    [1.55, 0.20, -0.55, 0.42, 0.26, 0.35, C.boulderA],
    [-0.92, 0.18, -1.12, 0.38, 0.24, 0.34, C.boulderB],
    [1.25, 0.16, 0.68, 0.32, 0.20, 0.28, C.boulderA],
  ];
  for (const [bx, by, bz, sx, sy, sz, col] of boulders) {
    hPart(new T.DodecahedronGeometry(1, 0).scale(sx, sy, sz), bx, by, bz, col, 3);
  }

  // Open-work cast-bronze driftwood equine form (horse faces +Z in local frame):
  // Spine & arched back timber
  hTube([[0, 1.28, -0.78], [0, 1.32, -0.15], [0, 1.40, 0.45], [0, 1.56, 0.78]], 0.085, C.driftMid);
  // Interwoven driftwood barrel ribs (airy open silhouette characteristic of Butterfield!)
  for (const [rz, col] of [[-0.58, C.driftLight], [-0.25, C.driftMid], [0.10, C.driftLight], [0.42, C.driftDark]]) {
    hTube([
      [-0.24, 1.26, rz - 0.06],
      [-0.30, 1.04, rz + 0.04],
      [0.0, 0.90, rz + 0.02],
      [0.30, 1.05, rz - 0.04],
      [0.24, 1.28, rz + 0.05],
    ], 0.055, col);
  }
  // Longitudinal weathered driftwood flank logs
  for (const sx of [-0.26, 0.26]) {
    hTube([[sx, 1.18, -0.72], [sx * 1.12, 1.06, -0.05], [sx * 0.96, 1.18, 0.62]], 0.062, sx < 0 ? C.driftLight : C.driftMid);
    hTube([[sx * 0.85, 1.00, -0.58], [sx * 0.95, 0.95, 0.12], [sx * 0.78, 1.08, 0.56]], 0.048, C.driftDark);
  }
  // Gracefully arched driftwood neck & bowed head (facing +Z, slightly turned & lowered like pao_photo_1.jpg)
  hTube([[0, 1.42, 0.55], [0.02, 1.62, 0.86], [0.06, 1.66, 1.14], [0.09, 1.44, 1.32]], 0.082, C.driftLight);
  hTube([[-0.12, 1.24, 0.64], [-0.08, 1.46, 0.94], [0.04, 1.54, 1.16]], 0.058, C.driftMid);
  hTube([[0.12, 1.26, 0.62], [0.10, 1.48, 0.92], [0.06, 1.54, 1.16]], 0.058, C.driftDark);
  // Equine head/muzzle & twin alert ears
  hTube([[0.06, 1.62, 1.12], [0.11, 1.38, 1.38], [0.13, 1.26, 1.48]], 0.068, C.driftLight);
  hPart(new T.ConeGeometry(0.036, 0.14, 5).rotateX(-0.2), 0.01, 1.74, 1.10, C.driftDark, 4);
  hPart(new T.ConeGeometry(0.036, 0.14, 5).rotateX(-0.2), 0.11, 1.74, 1.11, C.driftDark, 4);

  // 4 slender bronze branch legs firmly planted in the ground (front pair + hind pair)
  hTube([[-0.22, 1.12, 0.52], [-0.23, 0.56, 0.58], [-0.21, 0.0, 0.54]], 0.046, C.driftMid);
  hTube([[0.22, 1.12, 0.50], [0.23, 0.55, 0.44], [0.22, 0.0, 0.48]], 0.046, C.driftLight);
  hTube([[-0.24, 1.18, -0.64], [-0.27, 0.62, -0.78], [-0.23, 0.0, -0.70]], 0.050, C.driftDark);
  hTube([[0.24, 1.18, -0.62], [0.25, 0.60, -0.72], [0.23, 0.0, -0.64]], 0.050, C.driftMid);

  // Flowing curved driftwood tail
  hTube([[0, 1.26, -0.78], [-0.04, 0.96, -0.96], [-0.06, 0.58, -1.00]], 0.042, C.driftLight);
}

// ============================================================================
// 5. TRANSFORMATION (Faustino Aizkorbe, 2002) — 40-ft (12.2m) unfurling bronze monolith
// ============================================================================
function addTransformation(m, ox, oz, wx, baseY, wz) {
  const lx = wx - ox;
  const lz = wz - oz;

  // Stepped concrete & Indiana limestone plaza pad across Marsteller St (exact aerial pad!)
  m.box(7.8, 0.18, 7.8, lx, baseY + 0.09, lz, C.concrete, 4);
  m.box(5.2, 0.24, 5.2, lx, baseY + 0.28, lz, C.limestone, 3);
  m.box(3.4, 0.34, 3.4, lx, baseY + 0.54, lz, C.granite, 2);

  // 4 recessed nighttime architectural floodlight lenses framing the towering monolith
  for (const sx of [-1.95, 1.95]) {
    for (const sz of [-1.95, 1.95]) {
      m.box(0.28, 0.04, 0.28, lx + sx, baseY + 0.41, lz + sz, C.glowWarm, 5);
    }
  }

  // Massive 4-quadrant unfurling dark-bronze geometric column (rising to 12.2m!)
  // Grounded central core piers with crisp open vertical light-slits ("articulaciones flotantes")
  const yawBase = 0.22;
  const quads = [
    [-0.62, -0.62, 0.0, 1.0, C.bronzeDeep],
    [0.62, -0.62, 0.5, 1.12, C.bronzeMid],
    [0.62, 0.62, 1.0, 0.94, C.bronzeDeep],
    [-0.62, 0.62, 1.5, 1.06, C.bronzeMid],
  ];

  // Lower solid Romanesque-inspired split bronze column piers (y = 0.7..4.6m)
  for (const [qx, qz, , hScale, col] of quads) {
    const h = 3.8 * hScale;
    m.box(0.96, h, 0.96, lx + qx, baseY + 0.70 + h * 0.5, lz + qz, col, 4, yawBase);
  }

  // Mid & upper unfurling geometric bronze fins stepping/spiraling symmetrically outward (y = 4.2..12.2m!)
  const tiers = [
    { y0: 4.1, h: 2.35, spread: 1.05, w: 1.08, d: 0.58, twist: 0.32 },
    { y0: 6.2, h: 2.45, spread: 1.38, w: 1.18, d: 0.52, twist: 0.62 },
    { y0: 8.4, h: 2.30, spread: 1.68, w: 1.24, d: 0.46, twist: 0.94 },
    { y0: 10.3, h: 1.90, spread: 1.95, w: 1.15, d: 0.40, twist: 1.26 },
  ];
  for (const t of tiers) {
    // Inner articulated tie-core holding the unfurling bronze blades
    m.box(1.05, t.h + 0.2, 1.05, lx, baseY + t.y0 + t.h * 0.5, lz, C.bronzeDeep, 4, yawBase + t.twist * 0.5);
    for (let k = 0; k < 4; k++) {
      const ang = yawBase + t.twist + k * (Math.PI * 0.5);
      const px = lx + Math.cos(ang) * t.spread;
      const pz = lz + Math.sin(ang) * t.spread;
      m.box(t.w, t.h, t.d, px, baseY + t.y0 + t.h * 0.5, pz, k % 2 === 0 ? C.bronzeMid : C.bronzeDeep, 4, -ang);
      // Burnished bronze vertical edge highlight rib catching sunlight
      m.box(0.14, t.h + 0.04, t.d + 0.05, px + Math.cos(ang) * (t.w * 0.44), baseY + t.y0 + t.h * 0.5, pz + Math.sin(ang) * (t.w * 0.44), C.bronzeEdge, 4, -ang);
    }
  }
}

// ============================================================================
// 6. PAO HALL SOUTH DIAMOND-GRID PLAZA & FACADE SIGNAGE
// ============================================================================
function addPaoDiamondPlaza(m, ox, oz, world, baseY) {
  const groundAt = (wx, wz) => world.ground(wx, wz) - baseY + 0.292;
  // Crisp warm terracotta-and-limestone plaza apron between the twin Brickhead Conversations heads
  // (x = 55.6..79.4, z = 702.8..712.8 — clear of all surrounding OSM footways)
  const cx = 67.5;
  const cz = 707.8;
  const py = groundAt(cx, cz);
  m.box(23.8, 0.06, 9.8, cx - ox, py - 0.02, cz - oz, C.limestoneLight, 3, -0.032);
  // Terracotta diamond grid tiles inlaid cleanly on top of the limestone plaza bed
  const pitch = 2.45;
  for (let gx = -9.8; gx <= 9.8; gx += pitch) {
    for (let gz = -3.6; gz <= 3.6; gz += pitch) {
      const wx = cx + gx;
      const wz = cz + gz;
      const ty = groundAt(wx, wz) + 0.016;
      m.box(1.52, 0.024, 1.52, wx - ox, ty, wz - oz, '#9b6451', 1, Math.PI / 4 - 0.032);
    }
  }
  // Low Indiana limestone curved seat curbs framing the west & east plaza flanks
  m.box(11.5, 0.46, 0.58, 46.2 - ox, groundAt(46.2, 709.0) + 0.22, 709.0 - oz, C.limestone, 3, -0.34);
  m.box(11.5, 0.46, 0.58, 89.2 - ox, groundAt(89.2, 710.0) + 0.22, 710.0 - oz, C.limestone, 3, 0.30);
}

function buildPaoFacadeSign(scene, world) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 96);
  ctx.fillStyle = '#25292e';
  ctx.fillRect(0, 0, 1024, 96);
  ctx.strokeStyle = '#c8b082';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 1016, 88);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2eadc';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('YUE-KONG PAO HALL OF VISUAL & PERFORMING ARTS', 512, 48, 976);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.14 });
  const mesh = new T.Mesh(new T.PlaneGeometry(14.6, 1.15), mat);
  mesh.name = 'Yue-Kong Pao Hall sign';
  const sx = 67.6;
  const sz = 696.45;
  mesh.position.set(sx, world.ground(sx, sz) + 4.85, sz);
  mesh.rotation.y = -0.025;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  return mesh;
}

export function buildPaoSculptures(scene, world, finishMaterial) {
  const ox = paoPlazaCenter.x;
  const oz = paoPlazaCenter.z;
  const baseY = world.ground(ox, oz);
  const anchor = { x: ox, y: baseY, z: oz, ring: [] };
  const m = landmarkBuilder(scene, anchor, finishMaterial);

  const plazaY = (x, z) => world.ground(x, z) - baseY + 0.285;
  const lawnY = (x, z) => world.ground(x, z) - baseY + 0.245;

  // 1. Pao Hall South Diamond-Grid Terracotta & Limestone Plaza
  addPaoDiamondPlaza(m, ox, oz, world, baseY);

  // 2. Brickhead Conversations (James Tyler, 2013) — facing each other across the south diamond plaza
  addBrickhead(m, ox, oz, 50.8, plazaY(50.8, 705.2), 705.2, Math.PI * 0.5);   // West head facing East
  addBrickhead(m, ox, oz, 84.2, plazaY(84.2, 706.2), 706.2, -Math.PI * 0.5);  // East head facing West

  // 3. Sylvan (Albert Paley, 2009) — south-center circular forecourt medallion
  addSylvan(m, ox, oz, 67.2, plazaY(67.2, 715.8), 715.8);

  // 4. Repose (Nina Hole, 2016) — SW lawn off Marsteller St
  addRepose(m, ox, oz, 17.8, lawnY(17.8, 707.6), 707.6, 0.03);

  // 5. Silver Bow (Deborah Butterfield, 2009) — SE lawn near Sheetz St (facing WNW across plaza)
  addSilverBow(m, ox, oz, 114.5, lawnY(114.5, 711.2), 711.2, -1.32);

  // 6. Transformation (Faustino Aizkorbe, 2002) — 40-ft bronze monolith across Marsteller St on Ag Mall lawn
  addTransformation(m, ox, oz, -11.8, lawnY(-11.8, 706.8), 706.8);

  const staticModel = m.finish('Yue-Kong Pao Hall Outdoor Sculpture Plaza');
  staticModel.matrixAutoUpdate = false;
  staticModel.updateMatrix();
  for (const child of staticModel.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }

  const signMesh = buildPaoFacadeSign(scene, world);

  return {
    update(camera) {
      const dist = Math.hypot(camera.x - ox, camera.z - oz);
      staticModel.visible = dist < 290;
      if (signMesh) signMesh.visible = dist < 210;
    },
  };
}
