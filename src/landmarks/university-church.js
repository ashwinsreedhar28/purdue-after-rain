import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// ============================================================================
// UNIVERSITY CHURCH (320 North Street, West Lafayette, IN — OSM 300547969)
// Historic U-shaped Georgian / Colonial Revival red-brick church complex on the
// NE corner of North Grant St & North St (calibrated to Tippecanoe Spring 2025
// 4cm/px leaf-off true-ortho aerial + Purdue Facilities GIS BuildingShapesZip4):
//   1. West Sanctuary Nave (x: 304.6..321.7, z: 253.9..290.5): steep N-S gable,
//      4-column white pedimented South Portico facing North St, arched Georgian
//      sanctuary windows along Grant St & courtyard, North Chancel apse.
//   2. Square Bell Tower & Verdigris-Copper Cupola Steeple (323.2, 260.5):
//      brick shaft w/ limestone quoins, white louvered belfry stage, patinated
//      seafoam-green copper pyramidal cupola, octagonal lantern & gilded cross.
//   3. Central Connector / Education Wing (x: 321.5..341.4, z: 256.8..269.8):
//      2-story E-W gabled brick wing w/ central courtyard entry & north dormer.
//   4. East Parish / Fellowship Wing (x: 340.8..355.6, z: 262.7..288.8):
//      2-story N-S gabled brick wing, north chimney, south pedimented portico.
//   5. Courtyard walkways, foundation hedges & SW corner brick monument sign.
//
// Performance: 1 merged architectural mesh + 1 merged sign mesh (2 draw calls
// max), distance-culled (+0 tris / +0 draw calls at Engineering Fountain &
// Purdue Bell Tower on Low & Medium tiers).
// ============================================================================

export const UNIVERSITY_CHURCH_ID = 300547969;
export const UNIVERSITY_CHURCH_HEIGHT = 12.6;

export const universityChurchLandmark = [
  'University Church',
  'University Church',
  330.1,
  272.7,
  [313.2, 305.5, 0.08],
  '320 North St.',
  [313.2, 299.5],
  [318.0, 276.0],
];

const P = {
  brick: '#884e40',
  brickDeep: '#744135',
  brickWarm: '#945747',
  stone: '#c9bfb0',
  stoneLight: '#ddd5c7',
  stoneShade: '#a49b8d',
  white: '#ede8de',
  whiteShade: '#d5cfc3',
  roofSlate: '#5f6368',
  roofDark: '#4a4e53',
  copper: '#6c988a',
  copperShade: '#577f72',
  copperRib: '#84b0a1',
  doorWood: '#3d2a22',
  iron: '#262a2e',
  louver: '#31373d',
  gold: '#d4b264',
  glassWarmA: '#dfaa5a',
  glassWarmB: '#ebbf74',
  glassCoolA: '#475f6d',
  glassCoolB: '#567282',
  concrete: '#b7b3a9',
  hedge: '#385735',
  hedgeTop: '#476a42',
};

function freezeGroup(group) {
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  for (const child of group.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }
}

// Helper: oriented wall coordinate frame where local +Z points strictly outward (nx, nz),
// local +X runs left-to-right when viewed from outside.
function makeWall(m, bx, bz, wx, wz, nx, nz) {
  const angle = Math.atan2(nx, nz);
  const ux = nz;
  const uz = -nx;
  const lx = wx - bx;
  const lz = wz - bz;

  function box(w, h, d, u, y, out, color, finish = 0) {
    m.box(w, h, d, lx + u * ux + out * nx, y, lz + u * uz + out * nz, color, finish, angle);
  }

  function quad(w, h, u, y, out, color, finish = 0) {
    const g = new T.PlaneGeometry(w, h)
      .rotateY(angle)
      .translate(lx + u * ux + out * nx, y, lz + u * uz + out * nz);
    m.add(g, color, finish);
  }

  function extrude(pts, depth, u, y, out, color, finish = 0) {
    const shape = new T.Shape(pts.map(([px, py]) => new T.Vector2(px, py)));
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      .translate(u, y, out)
      .rotateY(angle)
      .translate(lx, 0, lz);
    m.add(g, color, finish);
  }

  function cyl(rt, rb, h, seg, u, y, out, color, finish = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, seg)
      .translate(lx + u * ux + out * nx, y, lz + u * uz + out * nz);
    m.add(g, color, finish);
  }

  return { angle, box, quad, extrude, cyl };
}

// Helper: N-S or E-W pitched gable roof prism + gable brick end walls + crisp white raking fascia
function addGabledWing(m, b, x0, x1, z0, z1, base, eaves, ridge, axis, brickCol = P.brick) {
  const cx = (x0 + x1) * 0.5 - b.x;
  const cz = (z0 + z1) * 0.5 - b.z;
  const w = x1 - x0;
  const d = z1 - z0;
  const rise = ridge - eaves;

  // Main brick body + limestone water-table plinth
  const plinthH = 1.15;
  m.box(w, plinthH - base, d, cx, (plinthH + base) * 0.5, cz, P.stone, 3);
  m.box(w + 0.14, 0.16, d + 0.14, cx, plinthH + 0.04, cz, P.stoneLight, 3);
  m.box(w, eaves - plinthH, d, cx, (eaves + plinthH) * 0.5, cz, brickCol, 1);

  // Classical white eaves cornice & dentil frieze band
  m.box(w + 0.36, 0.24, d + 0.36, cx, eaves - 0.10, cz, P.white, 0);
  m.box(w + 0.52, 0.14, d + 0.52, cx, eaves + 0.05, cz, P.whiteShade, 0);

  if (axis === 'ns') {
    // Ridge runs North-South along cx (x-span = w, length = d)
    const halfW = w * 0.5;
    const gableShape = new T.Shape([
      new T.Vector2(-halfW, 0),
      new T.Vector2(halfW, 0),
      new T.Vector2(0, rise),
    ]);
    const gExtrude = new T.ExtrudeGeometry(gableShape, { depth: d, bevelEnabled: false })
      .translate(cx, eaves, cz - d * 0.5);
    m.add(gExtrude, brickCol, 1);

    // Sloped slate/shingle roof planes + overhang
    const overhang = 0.44;
    const slopeLen = Math.hypot(halfW + overhang, rise + overhang * (rise / halfW));
    const tilt = Math.atan2(rise, halfW);
    for (const sgn of [-1, 1]) {
      const midX = cx + sgn * (halfW * 0.5 + overhang * 0.35);
      const midY = eaves + rise * 0.5 + 0.06;
      const gSlope = new T.BoxGeometry(slopeLen, 0.16, d + 0.56)
        .rotateZ(-sgn * tilt)
        .translate(midX, midY, cz);
      m.add(gSlope, P.roofSlate, 2);
      // White raking bargeboard trim at north & south gable ends
      for (const ez of [z0 - b.z - 0.22, z1 - b.z + 0.22]) {
        const gTrim = new T.BoxGeometry(slopeLen + 0.08, 0.20, 0.14)
          .rotateZ(-sgn * tilt)
          .translate(midX, midY - 0.04, ez);
        m.add(gTrim, P.white, 0);
      }
    }
    // Crisp roof ridge cap
    m.box(0.24, 0.18, d + 0.60, cx, ridge + 0.14, cz, P.roofDark, 2);
  } else {
    // Ridge runs East-West along cz (z-span = d, length = w)
    const halfD = d * 0.5;
    const gableShape = new T.Shape([
      new T.Vector2(-halfD, 0),
      new T.Vector2(halfD, 0),
      new T.Vector2(0, rise),
    ]);
    const gExtrude = new T.ExtrudeGeometry(gableShape, { depth: w, bevelEnabled: false })
      .rotateY(Math.PI / 2)
      .translate(cx - w * 0.5, eaves, cz);
    m.add(gExtrude, brickCol, 1);

    const overhang = 0.40;
    const slopeLen = Math.hypot(halfD + overhang, rise + overhang * (rise / halfD));
    const tilt = Math.atan2(rise, halfD);
    for (const sgn of [-1, 1]) {
      const midZ = cz + sgn * (halfD * 0.5 + overhang * 0.35);
      const midY = eaves + rise * 0.5 + 0.06;
      const gSlope = new T.BoxGeometry(w + 0.48, 0.16, slopeLen)
        .rotateX(sgn * tilt)
        .translate(cx, midY, midZ);
      m.add(gSlope, P.roofSlate, 2);
    }
    m.box(w + 0.52, 0.18, 0.24, cx, ridge + 0.14, cz, P.roofDark, 2);
  }
}

// Tall arched Georgian sanctuary window w/ limestone keystone, white sash grid & warm dusk glow
function addArchedSanctuaryWindow(wall, u, yBase, w, h, warm) {
  const halfW = w * 0.5;
  const archR = halfW;
  const rectH = h - archR;
  const cy = yBase + rectH * 0.5;
  const archY = yBase + rectH;

  // Recessed limestone sill & brick-framed white outer casing
  wall.box(w + 0.34, 0.15, 0.22, u, yBase - 0.08, 0.08, P.stoneLight, 3);
  wall.quad(w + 0.20, rectH + 0.06, u, cy, 0.035, P.white, 0);

  // Semicircular arch casing + glass fanlight (8-segment CCW polygon, zero duplicate vertices)
  const makeArchPts = (rad, yOff) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      pts.push([Math.cos(a) * rad, yOff + Math.sin(a) * rad]);
    }
    return pts;
  };
  wall.extrude(makeArchPts(archR + 0.11, 0), 0.06, u, archY, 0.01, P.white, 0);
  // Limestone keystone at top of arch
  wall.box(0.24, 0.34, 0.16, u, yBase + h + 0.06, 0.08, P.stoneLight, 3);

  // Glass body + arched glass top (finish=5 warm sanctuary glow at dusk / reflective sky by day)
  const gCol = warm ? P.glassWarmA : P.glassCoolA;
  const gFin = warm ? 5 : 6;
  wall.quad(w - 0.04, rectH, u, cy, 0.068, gCol, gFin);
  wall.extrude(makeArchPts(archR - 0.04, 0), 0.02, u, archY, 0.062, gCol, gFin);

  // White Georgian divided-light muntin bars (2 vertical + 3 horizontal + transom bar)
  for (const mu of [-w * 0.22, w * 0.22]) {
    wall.quad(0.065, rectH, u + mu, cy, 0.095, P.white, 0);
  }
  for (const f of [0.25, 0.52, 0.78]) {
    wall.quad(w, 0.065, u, yBase + rectH * f, 0.095, P.white, 0);
  }
  wall.quad(w + 0.04, 0.085, u, archY, 0.098, P.white, 0);
}

// Lean Georgian rectangular 6-over-6 sash window (2-story connector & parish wings)
function addColonialWindow(wall, u, y, w, h, warm) {
  wall.box(w + 0.28, 0.13, 0.18, u, y - h * 0.5 - 0.07, 0.07, P.stoneLight, 3);
  wall.quad(w + 0.22, 0.18, u, y + h * 0.5 + 0.10, 0.045, P.stone, 3);
  wall.quad(w + 0.14, h + 0.10, u, y, 0.032, P.white, 0);
  wall.quad(w - 0.04, h - 0.04, u, y, 0.062, warm ? P.glassWarmB : P.glassCoolB, warm ? 5 : 6);
  wall.quad(0.055, h, u, y, 0.086, P.white, 0);
  wall.quad(w, 0.065, u, y + h * 0.04, 0.086, P.white, 0);
}

// Corner Indiana limestone quoins
function addCornerQuoins(m, lx, lz, yBot, yTop) {
  for (let y = yBot; y < yTop - 0.35; y += 0.88) {
    const alt = Math.round(y * 2) % 2 === 0;
    const w = alt ? 0.54 : 0.38;
    const d = alt ? 0.38 : 0.54;
    m.box(w, 0.42, d, lx, y + 0.21, lz, P.stoneLight, 3);
  }
}

// Brass colonial wall lantern (finish=5 glows warmly at dusk/night)
function addLantern(wall, u, y, out) {
  wall.box(0.14, 0.06, 0.14, u, y + 0.16, out, P.iron, 0);
  wall.box(0.12, 0.22, 0.12, u, y, out, P.glassWarmB, 5);
  wall.box(0.14, 0.05, 0.14, u, y - 0.14, out, P.iron, 0);
}

// Monument sign mesh (canvas texture, single draw call)
function buildChurchSign(b, world) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Deep slate-charcoal architectural plaque w/ Old Gold double border
  ctx.fillStyle = '#23282e';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#d4b264';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.strokeStyle = 'rgba(212,178,100,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 468, 212);

  // Subtle cross emblem at top center
  ctx.fillStyle = '#d4b264';
  ctx.fillRect(252, 34, 8, 38);
  ctx.fillRect(241, 45, 30, 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4efe4';
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('UNIVERSITY CHURCH', 256, 118, 444);

  ctx.fillStyle = '#d4b264';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('320 NORTH STREET', 256, 164, 440);

  ctx.fillStyle = '#c8c3b8';
  ctx.font = '500 18px Georgia, serif';
  ctx.fillText('WEST LAFAYETTE, INDIANA', 256, 204, 420);

  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.14 });

  // Double-sided plaque mounted on SW corner brick monument at (303.6, 294.2) facing SW (-PI/4)
  const sx = 303.6, sz = 294.2, yaw = -Math.PI * 0.25;
  const gy = world.ground(sx, sz) - b.y;
  const nx = Math.sin(yaw), nz = Math.cos(yaw);
  const parts = [
    new T.PlaneGeometry(2.15, 1.05).rotateY(yaw).translate(sx - b.x + nx * 0.27, gy + 0.96, sz - b.z + nz * 0.27),
    new T.PlaneGeometry(2.15, 1.05).rotateY(yaw + Math.PI).translate(sx - b.x - nx * 0.27, gy + 0.96, sz - b.z - nz * 0.27),
  ];
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  const mesh = new T.Mesh(merged, mat);
  mesh.name = 'University Church monument sign';
  mesh.position.set(b.x, b.y, b.z);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildUniversityChurch(scene, world, finishMaterial) {
  if (!scene || !world || !Array.isArray(world.buildings)) return () => {};
  const b = world.buildings.find((item) => item.id === UNIVERSITY_CHURCH_ID);
  if (!b) return () => {};

  const group = new T.Group();
  group.name = 'University Church Complex';
  const m = landmarkBuilder(group, b, finishMaterial);
  const base = -1.2;

  // ==========================================================================
  // 1. WEST SANCTUARY NAVE (x: 304.6..321.7, z: 253.9..290.5)
  // ==========================================================================
  const navEaves = 7.95;
  const navRidge = 12.60;
  addGabledWing(m, b, 304.6, 321.7, 253.9, 290.5, base, navEaves, navRidge, 'ns', P.brick);

  // Corner limestone quoins on Sanctuary corners
  for (const [qx, qz] of [[304.7, 290.4], [321.6, 290.4], [304.7, 254.0], [321.6, 254.0]]) {
    addCornerQuoins(m, qx - b.x, qz - b.z, 1.2, navEaves - 0.2);
  }

  // North Chancel Apse (x: 307.1..318.7, z: 251.3..253.9)
  addGabledWing(m, b, 307.1, 318.7, 251.3, 254.2, base, 7.15, 10.45, 'ns', P.brickDeep);
  {
    const chancelN = makeWall(m, b.x, b.z, 312.9, 251.3, 0, -1);
    addArchedSanctuaryWindow(chancelN, 0, 2.25, 2.45, 4.15, true);
    for (const su of [-3.6, 3.6]) addColonialWindow(chancelN, su, 4.45, 1.35, 2.2, false);
  }

  // West Sanctuary Grant Street Elevation (x = 304.6, nx = -1): 6 grand arched windows + brick pilasters
  {
    const westWall = makeWall(m, b.x, b.z, 304.6, 272.2, -1, 0);
    const slots = [-13.2, -7.9, -2.6, 2.7, 8.0, 13.3];
    for (let i = 0; i < slots.length; i++) {
      const u = slots[i];
      addArchedSanctuaryWindow(westWall, u, 2.35, 1.95, 4.45, i % 2 === 0 || i === 5);
      // Lower ground-level daylight window above plinth
      westWall.quad(1.42, 0.72, u, 1.58, 0.06, i % 3 === 0 ? P.glassWarmA : P.glassCoolA, i % 3 === 0 ? 5 : 6);
      westWall.quad(1.52, 0.08, u, 1.18, 0.075, P.stoneLight, 3);
    }
    // Rhythmic brick pilasters between bays
    for (const pu of [-15.8, -10.55, -5.25, 0.05, 5.35, 10.65, 15.9]) {
      westWall.box(0.56, navEaves - 1.25, 0.22, pu, (navEaves + 1.15) * 0.5, 0.08, P.brickWarm, 1);
      westWall.box(0.68, 0.22, 0.28, pu, navEaves - 0.24, 0.10, P.stoneLight, 3);
    }
  }

  // East Sanctuary Courtyard Elevation (x = 321.7, nx = +1, open south of connector z = 269.8..290.5)
  {
    const eastSanct = makeWall(m, b.x, b.z, 321.7, 280.15, 1, 0);
    for (let i = 0; i < 3; i++) {
      const u = -6.0 + i * 6.0;
      addArchedSanctuaryWindow(eastSanct, u, 2.35, 1.95, 4.45, i !== 1);
      eastSanct.quad(1.42, 0.72, u, 1.58, 0.06, P.glassWarmA, 5);
    }
    for (const pu of [-8.8, -3.0, 3.0, 8.8]) {
      eastSanct.box(0.54, navEaves - 1.25, 0.20, pu, (navEaves + 1.15) * 0.5, 0.07, P.brickWarm, 1);
    }
  }

  // Grand South Classical Pedimented Portico facing North Street (x: 307.8..319.2, z: 290.5..294.1)
  {
    const portX = 313.5;
    const southFace = makeWall(m, b.x, b.z, portX, 290.5, 0, 1);
    const deckH = 0.88;

    // Raised limestone porch deck + 6 broad stone steps descending cleanly to North St terrain (g-by ~ -0.32)
    southFace.box(11.6, deckH - base, 3.85, 0, (deckH + base) * 0.5, 1.92, P.stone, 3);
    southFace.box(11.8, 0.14, 3.98, 0, deckH + 0.04, 1.96, P.stoneLight, 3);
    for (let s = 0; s < 6; s++) {
      const sh = deckH - (s + 1) * 0.18;
      const sd = 3.88 + s * 0.34;
      southFace.box(10.6 + s * 0.14, Math.max(0.18, sh - base), 0.36, 0, (sh + base) * 0.5, sd + 0.18, P.stoneLight, 3);
    }
    // Brick & limestone flanking step cheek walls + black iron handrails
    for (const sx of [-5.55, 5.55]) {
      southFace.box(0.62, 1.18, 2.15, sx, 0.52, 4.72, P.brickDeep, 1);
      southFace.box(0.74, 0.14, 2.28, sx, 1.14, 4.72, P.stoneLight, 3);
    }
    for (const rx of [-2.4, 2.4]) {
      southFace.box(0.06, 0.85, 0.06, rx, deckH + 0.42, 3.82, P.iron, 0);
      southFace.box(0.06, 0.85, 0.06, rx, 0.45, 5.50, P.iron, 0);
      const rail = new T.BoxGeometry(0.06, 0.06, 1.92)
        .rotateX(0.42)
        .translate(portX - b.x + rx, 1.05, 290.5 - b.z + 4.66);
      m.add(rail, P.iron, 0);
    }

    // 4 Tall Classical White Colonial Columns + bases, capitals & wall pilasters
    const colYBot = deckH + 0.10;
    const colYTop = 7.42;
    const colH = colYTop - colYBot;
    for (const cx of [-4.65, -1.65, 1.65, 4.65]) {
      // Plinth & torus base
      southFace.box(0.84, 0.24, 0.84, cx, colYBot + 0.12, 3.35, P.stoneLight, 3);
      southFace.cyl(0.32, 0.36, colH - 0.42, 10, cx, colYBot + colH * 0.5, 3.35, P.white, 0);
      // Doric/Ionic abacus capital
      southFace.box(0.86, 0.24, 0.86, cx, colYTop - 0.12, 3.35, P.white, 0);
      // Matching brick/white pilaster against nave wall
      southFace.box(0.64, colH, 0.26, cx, colYBot + colH * 0.5, 0.12, P.white, 0);
    }

    // White Classical Entablature, Coffered Soffit & Triangular Pediment Gable
    southFace.box(11.8, 0.82, 4.15, 0, colYTop + 0.41, 1.95, P.white, 0);
    southFace.box(12.2, 0.20, 4.45, 0, colYTop + 0.88, 2.02, P.whiteShade, 0);
    // Warm recessed porch soffit downlights
    for (const lu of [-3.1, 0, 3.1]) southFace.box(0.36, 0.04, 0.36, lu, colYTop - 0.01, 2.05, P.glassWarmB, 5);

    // Triangular Pediment (spanning x = -5.8..+5.8, y = 8.40..11.65)
    const pedBaseY = colYTop + 0.96;
    const pedRise = 3.20;
    southFace.extrude([[-5.8, 0], [5.8, 0], [0, pedRise]], 4.05, 0, pedBaseY, -0.05, P.brick, 1);
    // Crisp white raking pediment cornice & recessed white tympanum face + central oval oculus
    const pSlope = Math.hypot(6.15, pedRise + 0.22);
    const pTilt = Math.atan2(pedRise, 5.8);
    for (const sgn of [-1, 1]) {
      const gPedRoof = new T.BoxGeometry(pSlope, 0.18, 4.55)
        .rotateZ(-sgn * pTilt)
        .translate(portX - b.x + sgn * 3.05, pedBaseY + pedRise * 0.5 + 0.12, 290.5 - b.z + 2.02);
      m.add(gPedRoof, P.roofSlate, 2);
      const gPedCornice = new T.BoxGeometry(pSlope + 0.12, 0.24, 0.26)
        .rotateZ(-sgn * pTilt)
        .translate(portX - b.x + sgn * 3.05, pedBaseY + pedRise * 0.5 - 0.02, 290.5 - b.z + 4.12);
      m.add(gPedCornice, P.white, 0);
    }
    southFace.extrude([[-5.25, 0.08], [5.25, 0.08], [0, pedRise - 0.32]], 0.14, 0, pedBaseY, 3.88, P.whiteShade, 0);
    // Circular Colonial oculus louver in center of pediment
    const oculus = new T.CylinderGeometry(0.68, 0.68, 0.16, 12)
      .rotateX(Math.PI / 2)
      .translate(portX - b.x, pedBaseY + 1.24, 290.5 - b.z + 4.04);
    m.add(oculus, P.white, 0);
    const oculusIn = new T.CylinderGeometry(0.48, 0.48, 0.18, 10)
      .rotateX(Math.PI / 2)
      .translate(portX - b.x, pedBaseY + 1.24, 290.5 - b.z + 4.07);
    m.add(oculusIn, P.louver, 0);

    // 3 Classical Sanctuary Entrance Doors (center wide double door + 2 side doors) w/ fanlights & lanterns
    for (const [du, dw, dh] of [[0, 2.30, 2.68], [-3.15, 1.55, 2.42], [3.15, 1.55, 2.42]]) {
      const dy = deckH + 0.08 + dh * 0.5;
      southFace.box(dw + 0.44, dh + 0.92, 0.20, du, dy + 0.34, 0.06, P.white, 0);
      southFace.box(dw, dh, 0.10, du, dy, 0.14, P.doorWood, 0);
      southFace.quad(dw * 0.38, dh * 0.48, du - dw * 0.24, dy + 0.22, 0.20, P.glassWarmA, 5);
      southFace.quad(dw * 0.38, dh * 0.48, du + dw * 0.24, dy + 0.22, 0.20, P.glassWarmA, 5);
      // Semicircular fanlight transom (clean CCW polygon, zero duplicates)
      const fr = dw * 0.46;
      const fPts = [];
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI;
        fPts.push([Math.cos(a) * fr, Math.sin(a) * fr]);
      }
      southFace.extrude(fPts, 0.05, du, deckH + 0.14 + dh, 0.15, P.glassWarmB, 5);
    }
    for (const lu of [-1.45, 1.45, -4.18, 4.18]) addLantern(southFace, lu, deckH + 2.35, 0.24);
  }

  // ==========================================================================
  // 2. ICONIC SQUARE BELL TOWER & VERDIGRIS-COPPER CUPOLA STEEPLE (323.2, 260.5)
  // ==========================================================================
  {
    const tx = 323.2 - b.x;
    const tz = 260.5 - b.z;
    const tw = 5.85;
    const shaftTop = 11.45;

    // Red-brick square tower base rising cleanly above Sanctuary & Connector roofs
    m.box(tw, shaftTop - base, tw, tx, (shaftTop + base) * 0.5, tz, P.brickDeep, 1);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCornerQuoins(m, tx + sx * (tw * 0.5 - 0.08), tz + sz * (tw * 0.5 - 0.08), 1.4, shaftTop - 0.3);
      }
    }
    m.box(tw + 0.26, 0.22, tw + 0.26, tx, 7.85, tz, P.stoneLight, 3);
    m.box(tw + 0.48, 0.32, tw + 0.48, tx, shaftTop + 0.06, tz, P.white, 0);
    m.box(tw + 0.68, 0.18, tw + 0.68, tx, shaftTop + 0.28, tz, P.whiteShade, 0);

    // Corner balustrade urn finials at top of brick stage
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        m.box(0.52, 0.72, 0.52, tx + sx * (tw * 0.5 - 0.12), shaftTop + 0.68, tz + sz * (tw * 0.5 - 0.12), P.white, 0);
        const urn = new T.CylinderGeometry(0.16, 0.10, 0.42, 7)
          .translate(tx + sx * (tw * 0.5 - 0.12), shaftTop + 1.24, tz + sz * (tw * 0.5 - 0.12));
        m.add(urn, P.stoneLight, 3);
      }
    }

    // Crisp White Georgian Wooden Belfry Stage (y = 11.75..14.85, w = 4.65m)
    const bw = 4.65;
    const bBot = shaftTop + 0.34;
    const bTop = 14.85;
    const bH = bTop - bBot;
    m.box(bw, bH, bw, tx, (bBot + bTop) * 0.5, tz, P.white, 0);
    m.box(bw + 0.46, 0.24, bw + 0.46, tx, bTop + 0.08, tz, P.white, 0);
    m.box(bw + 0.64, 0.14, bw + 0.64, tx, bTop + 0.24, tz, P.whiteShade, 0);

    // 4-sided recessed dark-slat arched belfry louvers + pilasters + warm dusk inner glow
    for (const [fx, fz, nx, nz] of [
      [323.2, 260.5 + bw * 0.5, 0, 1],
      [323.2, 260.5 - bw * 0.5, 0, -1],
      [323.2 + bw * 0.5, 260.5, 1, 0],
      [323.2 - bw * 0.5, 260.5, -1, 0],
    ]) {
      const bf = makeWall(m, b.x, b.z, fx, fz, nx, nz);
      bf.box(1.95, 2.25, 0.12, 0, bBot + bH * 0.52, 0.02, P.louver, 0);
      // Warm belfry interior accent glow bar visible at dusk
      bf.quad(1.45, 0.42, 0, bBot + bH * 0.62, 0.095, P.glassWarmB, 5);
      for (const lx of [-1.22, 1.22]) bf.box(0.36, bH - 0.20, 0.18, lx, bBot + bH * 0.5, 0.06, P.whiteShade, 0);
      for (let ly = bBot + 0.58; ly <= bTop - 0.52; ly += 0.34) {
        bf.box(1.88, 0.07, 0.09, 0, ly, 0.09, P.white, 0);
      }
    }

    // Patinated Verdigris-Copper 4-Sided Pyramidal Cupola Roof (y = 15.10..19.15)
    // Exact pale seafoam-green copper pyramid clearly visible on 2025 4cm aerial!
    const pyrBot = bTop + 0.28;
    const pyrH = 4.05;
    const pyrRad = (bw + 0.54) * 0.7071;
    const pyr = new T.ConeGeometry(pyrRad, pyrH, 4)
      .rotateY(Math.PI * 0.25)
      .translate(tx, pyrBot + pyrH * 0.5, tz);
    m.add(pyr, P.copper, 2);

    // Upper octagonal white lantern neck + slender copper spire + gilded cross finial (up to 23.0m)
    const lanBot = pyrBot + pyrH - 0.35;
    const lan = new T.CylinderGeometry(0.68, 0.76, 1.25, 8).translate(tx, lanBot + 0.62, tz);
    m.add(lan, P.white, 0);
    const lanGlow = new T.CylinderGeometry(0.71, 0.71, 0.52, 8).translate(tx, lanBot + 0.66, tz);
    m.add(lanGlow, P.glassWarmB, 5);
    const spire = new T.ConeGeometry(0.78, 2.05, 8).translate(tx, lanBot + 2.26, tz);
    m.add(spire, P.copperShade, 2);
    // Gilded cross & ball finial
    const ball = new T.SphereGeometry(0.18, 7, 5).translate(tx, lanBot + 3.32, tz);
    m.add(ball, P.gold, 0);
    m.box(0.11, 1.15, 0.11, tx, lanBot + 3.92, tz, P.gold, 0);
    m.box(0.68, 0.11, 0.11, tx, lanBot + 4.18, tz, P.gold, 0);
  }

  // ==========================================================================
  // 3. CENTRAL CONNECTOR / EDUCATION WING (x: 321.5..341.4, z: 256.8..269.8)
  // ==========================================================================
  {
    const cEaves = 6.95;
    const cRidge = 10.15;
    addGabledWing(m, b, 321.5, 341.4, 256.8, 269.8, base, cEaves, cRidge, 'ew', P.brick);

    // North brick service annex bump (x: 340.8..348.0, z: 256.3..262.8, flat roof h = 6.3m)
    m.box(7.2, 6.3 - base, 6.5, 344.4 - b.x, (6.3 + base) * 0.5, 259.55 - b.z, P.brickDeep, 1);
    m.box(7.4, 0.24, 6.7, 344.4 - b.x, 6.35, 259.55 - b.z, P.stone, 3);

    // Small pitched gable dormer on north slope (x = 331.4, z = 257.4, visible on aerial)
    const dmW = 2.6, dmH = 1.65;
    m.box(dmW, dmH, 1.9, 331.4 - b.x, cEaves + 0.72, 258.2 - b.z, P.white, 0);
    const dmGable = new T.ExtrudeGeometry(
      new T.Shape([[-dmW * 0.58, 0], [dmW * 0.58, 0], [0, 0.92]]),
      { depth: 2.15, bevelEnabled: false }
    ).translate(331.4 - b.x, cEaves + 1.52, 257.15 - b.z);
    m.add(dmGable, P.roofSlate, 2);

    // South Courtyard Facade (z = 269.8, nz = +1)
    const cSouth = makeWall(m, b.x, b.z, 331.45, 269.8, 0, 1);
    // Central courtyard arched entry door + white Colonial hood + brass lanterns
    cSouth.box(2.85, 3.15, 0.24, 0, 1.62, 0.08, P.white, 0);
    cSouth.box(2.05, 2.48, 0.10, 0, 1.28, 0.16, P.doorWood, 0);
    cSouth.quad(1.65, 0.52, 0, 2.75, 0.19, P.glassWarmB, 5);
    cSouth.box(3.35, 0.26, 1.45, 0, 3.32, 0.72, P.white, 0);
    cSouth.extrude([[-1.65, 0], [1.65, 0], [0, 0.88]], 1.42, 0, 3.44, 0.0, P.roofSlate, 2);
    for (const lu of [-1.62, 1.62]) addLantern(cSouth, lu, 2.35, 0.24);
    for (const u of [-7.4, -4.0, 4.0, 7.4]) {
      addColonialWindow(cSouth, u, 2.35, 1.38, 1.82, Math.abs(u) < 5);
      addColonialWindow(cSouth, u, 5.10, 1.38, 1.72, Math.abs(u) > 5);
    }
    addColonialWindow(cSouth, 0, 5.15, 1.55, 1.72, true);

    // North Parking-Lot Facade (z = 256.8, nz = -1)
    const cNorth = makeWall(m, b.x, b.z, 333.6, 256.8, 0, -1);
    for (const u of [-5.8, -2.0, 1.8, 5.6]) {
      addColonialWindow(cNorth, u, 2.35, 1.38, 1.82, u > 0);
      addColonialWindow(cNorth, u, 5.10, 1.38, 1.72, u < 0);
    }
  }

  // ==========================================================================
  // 4. EAST PARISH / FELLOWSHIP WING (x: 340.8..355.6, z: 262.7..288.8)
  // ==========================================================================
  {
    const eEaves = 7.05;
    const eRidge = 10.85;
    addGabledWing(m, b, 340.8, 355.6, 262.7, 288.8, base, eEaves, eRidge, 'ns', P.brick);

    for (const [qx, qz] of [[340.9, 288.7], [355.5, 288.7], [355.5, 262.8]]) {
      addCornerQuoins(m, qx - b.x, qz - b.z, 1.2, eEaves - 0.2);
    }

    // Prominent North Brick Chimney w/ Limestone Cap (x = 348.2, z = 262.0 — visible on aerial!)
    const chX = 348.2 - b.x;
    const chZ = 262.0 - b.z;
    m.box(1.55, 12.1 - base, 1.18, chX, (12.1 + base) * 0.5, chZ, P.brickDeep, 1);
    m.box(1.78, 0.28, 1.40, chX, 12.05, chZ, P.stoneLight, 3);
    m.box(0.95, 0.36, 0.65, chX, 12.35, chZ, P.roofDark, 2);

    // West Courtyard Wall (x = 340.8, nx = -1, open south of connector z = 269.8..288.8)
    const eWest = makeWall(m, b.x, b.z, 340.8, 279.3, -1, 0);
    for (let i = 0; i < 4; i++) {
      const u = -6.6 + i * 4.4;
      addColonialWindow(eWest, u, 2.40, 1.38, 1.85, i % 2 === 0);
      addColonialWindow(eWest, u, 5.15, 1.38, 1.75, i % 2 === 1);
    }

    // East Wall facing Kappa Sigma (x = 355.6, nx = +1)
    const eEast = makeWall(m, b.x, b.z, 355.6, 275.75, 1, 0);
    for (let i = 0; i < 5; i++) {
      const u = -9.6 + i * 4.8;
      addColonialWindow(eEast, u, 2.40, 1.38, 1.85, i % 2 === 1);
      addColonialWindow(eEast, u, 5.15, 1.38, 1.75, i % 2 === 0);
    }

    // South Parish Entrance facing North Street (z = 288.8, nz = +1)
    const eSouth = makeWall(m, b.x, b.z, 348.2, 288.8, 0, 1);
    // Classical white pedimented entry surround + porch canopy + 4 stone steps down to North St terrain
    eSouth.box(4.4, 0.62 - base, 2.15, 0, (0.62 + base) * 0.5, 1.08, P.stone, 3);
    for (let s = 0; s < 4; s++) {
      const sh = 0.62 - (s + 1) * 0.18;
      eSouth.box(4.2, Math.max(0.18, sh - base), 0.36, 0, (sh + base) * 0.5, 2.16 + s * 0.34, P.stoneLight, 3);
    }
    eSouth.box(3.45, 3.45, 0.24, 0, 2.34, 0.08, P.white, 0);
    eSouth.box(2.10, 2.48, 0.10, 0, 1.86, 0.16, P.doorWood, 0);
    eSouth.quad(1.75, 0.55, 0, 3.35, 0.19, P.glassWarmB, 5);
    eSouth.box(4.65, 0.28, 1.85, 0, 4.18, 0.92, P.white, 0);
    eSouth.extrude([[-2.25, 0], [2.25, 0], [0, 1.15]], 1.82, 0, 4.30, 0.0, P.roofSlate, 2);
    for (const sx of [-1.85, 1.85]) {
      eSouth.cyl(0.16, 0.18, 3.45, 8, sx, 2.38, 1.56, P.white, 0);
    }
    for (const lu of [-1.52, 1.52]) addLantern(eSouth, lu, 2.95, 0.24);
    for (const u of [-4.6, 4.6]) {
      addColonialWindow(eSouth, u, 2.55, 1.38, 1.85, u < 0);
      addColonialWindow(eSouth, u, 5.25, 1.38, 1.75, u > 0);
    }
    addColonialWindow(eSouth, 0, 5.45, 1.55, 1.75, true);
  }

  // ==========================================================================
  // 5. COURTYARD CONCRETE WALKWAYS, FOUNDATION HEDGES & SW CORNER MONUMENT SIGN
  // ==========================================================================
  {
    // Terrain-hugging segmented concrete walkway helper (zero floating or grass poke-through)
    const addWalk = (x0, z0, x1, z1, width) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const segs = Math.max(1, Math.ceil(len / 3.5));
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      const segLen = len / segs + 0.08;
      for (let i = 0; i < segs; i++) {
        const t = (i + 0.5) / segs;
        const wx = x0 + (x1 - x0) * t;
        const wz = z0 + (z1 - z0) * t;
        const gy = world.ground(wx, wz) - b.y;
        m.box(width, 0.24, segLen, wx - b.x, gy - 0.05, wz - b.z, P.concrete, 4, yaw);
      }
    };
    // N-S courtyard walk from South Portico east edge up to Central Connector door
    addWalk(325.1, 270.0, 325.1, 291.2, 1.95);
    // E-W courtyard cross-walk connecting West Sanctuary steps to East Parish Wing
    addWalk(321.8, 289.2, 344.6, 289.2, 2.05);
    // South Parish Wing walk descending south to North St sidewalk
    addWalk(348.2, 291.8, 348.2, 297.2, 4.2);

    // Manicured dark-green foundation hedges along Grant St (west) & inside courtyard
    for (const [hx, hz, hw, hd] of [
      [303.1, 261.0, 1.35, 11.5],
      [303.1, 275.5, 1.35, 12.0],
      [303.1, 286.2, 1.35, 5.8],
      [323.0, 279.0, 1.20, 13.0],
      [339.6, 279.0, 1.20, 13.0],
      [327.0, 270.9, 6.2, 1.15],
      [336.0, 270.9, 6.2, 1.15],
    ]) {
      const gy = world.ground(hx, hz) - b.y;
      m.box(hw, 1.05, hd, hx - b.x, gy + 0.36, hz - b.z, P.hedge, 0);
      m.box(hw - 0.14, 0.18, hd - 0.14, hx - b.x, gy + 0.94, hz - b.z, P.hedgeTop, 0);
    }

    // Brick-and-Limestone SW Corner Monument Sign (303.6, 294.2, angled -PI/4 facing Grant & North St)
    const sx = 303.6, sz = 294.2, yaw = -Math.PI * 0.25;
    const gy = world.ground(sx, sz) - b.y;
    const sw = makeWall(m, b.x, b.z, sx, sz, Math.sin(yaw), Math.cos(yaw));
    sw.box(2.95, 0.68, 0.72, 0, gy + 0.02, 0, P.brickDeep, 1);
    sw.box(2.35, 1.28, 0.50, 0, gy + 0.96, 0, P.brick, 1);
    for (const px of [-1.28, 1.28]) {
      sw.box(0.46, 1.88, 0.62, px, gy + 0.78, 0, P.brickWarm, 1);
      sw.box(0.56, 0.14, 0.72, px, gy + 1.76, 0, P.stoneLight, 3);
    }
    sw.box(2.58, 0.14, 0.62, 0, gy + 1.66, 0, P.stoneLight, 3);
  }

  m.finish('University Church');

  const signMesh = buildChurchSign(b, world);
  if (signMesh) group.add(signMesh);

  freezeGroup(group);
  scene.add(group);

  // Distance culling: +0 tris & +0 draw calls at Engineering Fountain (430m) & Bell Tower (375m) on Low/Medium!
  let lastX = Infinity;
  let lastZ = Infinity;
  let lastTier = -1;
  return function updateUniversityChurch(camera, tier = 1) {
    if (!camera) return;
    const pos = camera.position || camera;
    const { x, z } = pos;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 14) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const maxDist = tier === 0 ? 200 : tier === 1 ? 275 : 390;
    const dx = b.x - x;
    const dz = b.z - z;
    group.visible = dx * dx + dz * dz < maxDist * maxDist;
  };
}
