import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

export const MATH_ID = 117147177;
export const MATH_HEIGHT = 36.3;

// Iconic 1967 Mathematical Sciences Building (MATH, 150 N. University St.):
// Open double-height (first two floors) colonnade & breezeway beneath the
// cantilevered 8-story upper tower (floors 3-10), plus the low north MATH 175
// lecture hall wedge and south elevator core.
export const mathLandmark = [
  'Mathematical Sciences Building',
  'Mathematical Sciences Building (MATH)',
  -166.6,
  266.3,
  [-191.5, 266.2, 0.14],
  '150 N. University St.',
  [-184.5, 266.2],
  [-166.6, 266.3],
];

const brick = '#85574a';
const brickDark = '#70493e';
const limestone = '#c6baa4';
const limestoneLight = '#d5cab6';
const limestoneShade = '#a69c8a';
const concrete = '#98948b';
const soffitConcrete = '#84817a';
const mullion = '#2a3035';
const penthouseMetal = '#4b5258';
const glassCool = '#4b616e';
const glassMid = '#58707d';
const glassWarmA = '#d9a45c';
const glassWarmB = '#e4bc78';
const soffitLight = '#f0cb8b';

// Structural column grid under the open first two floors (world coordinates).
// Intentionally frames the real OSM pedestrian footway running east-west at z = 266.3.
const colX = [-178.1, -171.8, -161.4, -155.1];
const colZ = [250.8, 256.8, 262.6, 270.0, 275.8, 281.8];
const pierRadius = 0.56;

// Recessed ground/2nd-floor glass lobby & elevator vestibule (south-central bay)
const lobbyBox = { minX: -173.4, maxX: -159.8, minZ: 276.6, maxZ: 287.2 };

// Open double-height colonnade bounds under the main tower
const colonnadeBox = { minX: -180.5, maxX: -152.8, minZ: 246.8, maxZ: 286.8 };
const colonnadeClearance = 6.95;

export function belowMathColonnade(building, x, y, z) {
  if (building.id !== MATH_ID || y >= building.y + colonnadeClearance) return false;
  if (x < colonnadeBox.minX || x > colonnadeBox.maxX || z < colonnadeBox.minZ || z > colonnadeBox.maxZ) {
    return false;
  }
  // Recessed south lobby/elevator core is solid at ground level
  if (x >= lobbyBox.minX && x <= lobbyBox.maxX && z >= lobbyBox.minZ && z <= lobbyBox.maxZ) {
    return false;
  }
  // Collide cleanly with each structural colonnade pier
  for (let i = 0; i < colX.length; i++) {
    if (Math.abs(x - colX[i]) < pierRadius) {
      for (let j = 0; j < colZ.length; j++) {
        if (Math.abs(z - colZ[j]) < pierRadius) return false;
      }
    }
  }
  return true;
}

function addPrism(builder, points, originX, originZ, yBottom, yTop, color, finish) {
  const shape = new T.Shape(points.map(([px, pz]) => new T.Vector2(px - originX, -(pz - originZ))));
  const geo = new T.ExtrudeGeometry(shape, { depth: yTop - yBottom, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, yBottom, 0);
  builder.add(geo, color, finish);
}

function makePlaque(scene, bx, by, bz) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#24292e';
  ctx.fillRect(0, 0, 768, 96);
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 760, 88);
  ctx.fillStyle = '#efe5cf';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MATHEMATICAL SCIENCES', 384, 37);
  ctx.fillStyle = '#d4b782';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('150 N. UNIVERSITY STREET', 384, 71);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.1 });

  // West (University St) and East (Mall) transfer-beam plaques centered over the open breezeway
  const planes = [
    new T.PlaneGeometry(7.2, 0.92).rotateY(-Math.PI / 2).translate(-179.05 - bx, 8.05, 266.3 - bz),
    new T.PlaneGeometry(7.2, 0.92).rotateY(Math.PI / 2).translate(-154.25 - bx, 8.05, 266.3 - bz),
  ];
  const merged = mergeGeometries(planes);
  for (const g of planes) g.dispose();
  const mesh = new T.Mesh(merged, mat);
  mesh.name = 'Mathematical Sciences Building signage';
  mesh.position.set(bx, by, bz);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
}

export function buildMath(scene, world, finishMaterial) {
  const b = world.buildings.find(item => item.id === MATH_ID);
  if (!b) return null;

  const builder = landmarkBuilder(scene, b, finishMaterial);
  const bx = b.x, bz = b.z;
  const box = (w, h, d, wx, wy, wz, color, finish = 0, yaw = 0) => {
    builder.box(w, h, d, wx - bx, wy, wz - bz, color, finish, yaw);
  };

  // --- 1. Ground-level shaded breezeway plaza slab & structural colonnade piers (floors 1-2: y = 0..7.4m) ---
  const baseDepth = -0.8;
  // Subtle raised limestone/concrete breezeway paving plinth flush with walkways
  box(25.2, 0.22, 40.6, -166.65, 0.14, 266.8, concrete, 4);

  // Massive square precast-limestone / concrete pilotis columns supporting the cantilevered tower
  for (let i = 0; i < colX.length; i++) {
    const cx = colX[i];
    const outer = i === 0 || i === colX.length - 1;
    const cw = outer ? 0.96 : 0.86;
    for (let j = 0; j < colZ.length; j++) {
      const cz = colZ[j];
      // Skip interior piers engulfed by the recessed south lobby core
      if (!outer && cz >= lobbyBox.minZ - 0.3 && cz <= lobbyBox.maxZ + 0.3) continue;
      // Footing collar + double-height shaft + flared capital beneath transfer slab
      box(cw + 0.24, 0.45, cw + 0.24, cx, 0.22, cz, limestoneShade, 3);
      box(cw, 7.2 - baseDepth, cw, cx, (7.2 + baseDepth) / 2, cz, limestone, 3);
      box(cw + 0.30, 0.42, cw + 0.30, cx, 7.12, cz, limestoneLight, 3);
    }
  }

  // Structural transverse concrete beams spanning under the cantilevered 3rd-floor soffit
  for (const cz of colZ) {
    box(24.4, 0.48, 0.62, -166.6, 7.18, cz, soffitConcrete, 4);
  }
  for (const cx of [-178.1, -155.1]) {
    box(0.68, 0.56, 40.8, cx, 7.18, 266.8, soffitConcrete, 4);
  }

  // Recessed soffit ceiling & warm evening breezeway downlight strips
  box(23.8, 0.24, 40.8, -166.65, 7.46, 266.8, soffitConcrete, 4);
  for (const lz of [253.8, 259.7, 266.3, 272.9]) {
    box(16.8, 0.06, 0.26, -166.65, 7.31, lz, soffitLight, 5);
  }

  // --- 2. Recessed double-height glass lobby & elevator vestibule (south bay, y = 0..7.4m) ---
  const lw = lobbyBox.maxX - lobbyBox.minX;
  const ld = lobbyBox.maxZ - lobbyBox.minZ;
  const lcx = (lobbyBox.minX + lobbyBox.maxX) / 2;
  const lcz = (lobbyBox.minZ + lobbyBox.maxZ) / 2;
  box(lw - 0.16, 7.4 - baseDepth, ld - 0.16, lcx, (7.4 + baseDepth) / 2, lcz, brickDark, 1);
  // Glazed north lobby wall facing the open pedestrian breezeway
  box(lw - 0.6, 6.2, 0.14, lcx, 3.55, lobbyBox.minZ - 0.04, mullion, 0);
  for (let k = 0; k < 5; k++) {
    const ux = lobbyBox.minX + 1.55 + k * 2.62;
    box(2.26, 2.72, 0.08, ux, 1.85, lobbyBox.minZ - 0.09, k === 2 ? glassWarmB : glassWarmA, 5);
    box(2.26, 2.55, 0.08, ux, 5.05, lobbyBox.minZ - 0.09, k % 2 === 0 ? glassWarmA : glassCool, k % 2 === 0 ? 5 : 6);
  }
  // Mezzanine bronze transom band across the recessed glass lobby
  box(lw - 0.4, 0.36, 0.22, lcx, 3.52, lobbyBox.minZ - 0.06, limestoneShade, 3);
  // Glazed east & west lobby sidelights under the colonnade
  for (const side of [-1, 1]) {
    const lx = side < 0 ? lobbyBox.minX - 0.05 : lobbyBox.maxX + 0.05;
    box(0.14, 5.9, ld - 1.2, lx, 3.5, lcz, mullion, 0);
    for (let k = 0; k < 3; k++) {
      const uz = lobbyBox.minZ + 1.85 + k * 3.15;
      box(0.08, 2.5, 2.65, lx + side * 0.05, 1.85, uz, glassWarmA, 5);
      box(0.08, 2.4, 2.65, lx + side * 0.05, 4.95, uz, glassCool, 6);
    }
  }

  // --- 3. South elevator/stair core (solid ground to roof: z = 287.0..293.4) ---
  box(15.2, 35.2 - baseDepth, 6.4, -167.2, (35.2 + baseDepth) / 2, 290.2, brick, 1);
  box(15.6, 0.55, 6.8, -167.2, 7.85, 290.2, limestoneLight, 3);
  box(15.6, 0.55, 6.8, -167.2, 35.15, 290.2, limestone, 3);
  // Tall vertical stair-core slit window on the south face
  box(1.9, 25.4, 0.16, -167.2, 21.4, 293.44, mullion, 0);
  box(1.5, 24.8, 0.10, -167.2, 21.4, 293.50, glassCool, 6);
  for (let f = 0; f < 8; f++) {
    box(1.7, 0.16, 0.16, -167.2, 10.2 + f * 3.15, 293.52, limestoneShade, 3);
  }

  // --- 4. Southwest low utility/vestibule wing (x = -190.6..-178.4, z = 280.7..287.7) ---
  box(11.8, 6.0 - baseDepth, 7.0, -184.5, (6.0 + baseDepth) / 2, 284.2, brickDark, 1);
  box(12.2, 0.42, 7.35, -184.5, 6.15, 284.2, limestone, 3);
  box(12.1, 0.52, 7.25, -184.5, 0.25, 284.2, limestoneShade, 3);
  for (let k = 0; k < 3; k++) {
    const ux = -188.2 + k * 3.4;
    box(2.2, 2.2, 0.12, ux, 3.4, 280.66, mullion, 0);
    box(1.95, 1.95, 0.08, ux, 3.4, 280.62, k === 1 ? glassWarmA : glassCool, k === 1 ? 5 : 6);
  }

  // --- 5. North trapezoidal lecture hall podium (MATH 175: z = 225.5..246.8, height = 8.4m) ---
  const northPoly = [
    [-175.5, 246.8], [-157.5, 246.8], [-157.8, 239.0],
    [-161.8, 225.5], [-170.7, 225.5], [-174.7, 238.9],
  ];
  addPrism(builder, northPoly, bx, bz, baseDepth, 8.15, brick, 1);
  addPrism(builder, northPoly, bx, bz, 8.15, 8.65, limestone, 3);
  addPrism(builder, northPoly, bx, bz, baseDepth, 0.65, limestoneShade, 3);
  // Recessed glass lecture-hall entrance bays matching OSM entrances on east, west & north
  for (const side of [-1, 1]) {
    const ex = side < 0 ? -175.6 : -157.45;
    box(0.22, 3.6, 5.2, ex, 2.1, 243.4, mullion, 0);
    box(0.14, 3.2, 4.6, ex + side * 0.06, 2.0, 243.4, glassWarmA, 5);
    box(1.3, 0.24, 5.8, ex + side * 0.55, 4.05, 243.4, limestoneLight, 3);
  }
  // North face lobby glass & canopy near [-161.5, 226.7]
  box(6.4, 3.4, 0.20, -166.25, 2.0, 225.46, mullion, 0);
  box(5.8, 3.0, 0.12, -166.25, 2.0, 225.40, glassCool, 6);
  box(7.2, 0.26, 1.35, -166.25, 3.85, 224.95, limestoneLight, 3);

  // --- 6. Dramatically cantilevered upper 8-story tower (floors 3-10: y = 7.55..35.0m) ---
  // Heavy limestone/concrete transfer girder band marking the dramatic cantilever over floors 1-2
  box(25.2, 0.88, 41.8, -166.65, 8.0, 266.85, limestoneLight, 3);
  box(24.6, 0.28, 41.3, -166.65, 7.52, 266.85, limestoneShade, 3);

  // Main upper tower body (floors 3-10: y = 8.44..34.8m)
  const towerBottom = 8.44;
  const towerTop = 34.85;
  const towerH = towerTop - towerBottom;
  const towerMidY = (towerBottom + towerTop) / 2;
  box(23.8, towerH, 41.1, -166.65, towerMidY, 266.85, brick, 1);

  // Rhythmic horizontal precast limestone floor spandrel bands + ribbon windows across floors 3-10 (8 floors)
  const floorCount = 8;
  const floorH = towerH / floorCount; // ~3.30m per upper floor
  const finCentersZ = [254.95, 261.0, 267.05, 273.1, 279.1];
  const windowBaysZ = [249.6, 257.95, 264.0, 270.05, 276.1, 283.6];
  const windowWidthsZ = [4.9, 3.9, 3.9, 3.9, 3.9, 5.2];

  // Iconic 5 pairs of projecting vertical limestone/brick structural fin piers along West & East facades
  for (const side of [-1, 1]) {
    const faceX = side < 0 ? -178.55 : -154.75;
    for (const fz of finCentersZ) {
      // Main projecting brick fin matching OSM sawtooth bays + crisp limestone outer cap
      box(1.15, towerH + 0.5, 3.65, faceX + side * 0.56, towerMidY + 0.15, fz, brickDark, 1);
      box(0.28, towerH + 0.85, 3.82, faceX + side * 1.12, towerMidY + 0.20, fz, limestone, 3);
    }
    // Corner vertical limestone edge pilasters
    for (const cz of [246.55, 287.15]) {
      box(0.42, towerH + 0.7, 0.72, faceX + side * 0.16, towerMidY + 0.15, cz, limestone, 3);
    }

    // Horizontal ribbon windows & limestone sill/lintel bands across all 8 upper floors
    for (let f = 0; f < floorCount; f++) {
      const fy = towerBottom + f * floorH;
      const winY = fy + floorH * 0.54;
      // Continuous floor spandrel stringcourse
      box(0.26, 0.34, 41.3, faceX + side * 0.12, fy + 0.17, 266.85, limestoneShade, 3);
      for (let bIdx = 0; bIdx < windowBaysZ.length; bIdx++) {
        const wz = windowBaysZ[bIdx];
        const ww = windowWidthsZ[bIdx];
        const seed = (f * 17 + bIdx * 11 + (side > 0 ? 5 : 0)) % 13;
        // 3rd floor (f === 0) is the Math Library: warmer evening presence; upper floors mixed offices
        const isWarm = f === 0 ? (seed % 3 !== 0) : (seed < 4);
        const glassColor = isWarm ? (seed % 2 ? glassWarmA : glassWarmB) : (seed % 2 ? glassCool : glassMid);
        const finish = isWarm ? 5 : 6;
        box(0.14, 1.92, ww + 0.16, faceX + side * 0.05, winY, wz, mullion, 0);
        box(0.08, 1.72, ww, faceX + side * 0.11, winY, wz, glassColor, finish);
        // Vertical dark-bronze window mullions dividing each ribbon bay into 3 panes
        for (const mOff of [-ww * 0.18, ww * 0.18]) {
          box(0.10, 1.76, 0.07, faceX + side * 0.13, winY, wz + mOff, mullion, 0);
        }
      }
    }
  }

  // North facade upper tower ribbon windows overlooking the north lecture hall roof
  for (let f = 0; f < floorCount; f++) {
    const fy = towerBottom + f * floorH;
    const winY = fy + floorH * 0.54;
    box(24.1, 0.34, 0.26, -166.65, fy + 0.17, 246.28, limestoneShade, 3);
    for (let col = 0; col < 4; col++) {
      const wx = -174.6 + col * 5.3;
      const isWarm = (f + col) % 3 === 0;
      box(4.2, 1.88, 0.14, wx, winY, 246.28, mullion, 0);
      box(3.96, 1.68, 0.08, wx, winY, 246.22, isWarm ? glassWarmA : glassCool, isWarm ? 5 : 6);
    }
  }

  // --- 7. Crown parapet coping & rooftop mechanical penthouse (y = 34.85..38.1m) ---
  box(25.0, 0.72, 42.0, -166.65, 35.15, 266.85, limestoneLight, 3);
  box(24.0, 0.35, 41.0, -166.65, 35.65, 266.85, concrete, 4);
  // Setback rooftop penthouse housing elevator overrun & HVAC louvers
  box(15.2, 2.75, 21.5, -166.65, 36.85, 268.0, penthouseMetal, 2);
  box(15.6, 0.28, 21.9, -166.65, 38.28, 268.0, limestoneShade, 3);

  const model = builder.finish('Mathematical Sciences Building (MATH)');
  for (const child of model.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }
  model.matrixAutoUpdate = false;
  model.updateMatrix();

  makePlaque(scene, bx, b.y, bz);
  return model;
}
