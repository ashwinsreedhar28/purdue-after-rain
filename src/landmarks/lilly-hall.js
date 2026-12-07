import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Lilly Hall of Life Sciences & Purdue Botanical Greenhouses complex:
// - Lilly Hall of Life Sciences (117396614): 3-story mid-century Purdue red-brick & Indiana-limestone wings
//   with continuous horizontal aluminum-framed ribbon windows, dark maroon-brown brick sill courses,
//   taller 4-story flat-roofed central entrance pavilion with recessed 5-bay Indiana limestone portal/loggia,
//   8-step concrete entrance stair with pipe handrails, and landscaped Mitch Daniels Blvd front plaza
// - Life Science Plant and Soils Laboratory (117396596): 3-story red-brick wing with light-gray flat roof,
//   limestone coping, and crisp vertical/paired punched windows
// - Life Science Ranges (117396615): 1-story flat-roofed red-brick headhouse with brown west overhead garage
//   door + 4 parallel pitched-glass greenhouse bays on low split-face concrete masonry knee-walls
// - Lilly Horticulture / Botany Greenhouses (587549840): 1-story ridge-and-furrow silver-aluminum & glass
//   greenhouse bays (6 parallel E-W bays + N-S glazed spine + taller 6-bay N-S southern conservatory)

export const LILLY_HALL_ID = 117396614;
export const LILLY_PLANT_SOILS_ID = 117396596;
export const LILLY_RANGES_ID = 117396615;
export const LILLY_GREENHOUSE_ID = 587549840;

export const lillyHallIds = [
  LILLY_HALL_ID,
  LILLY_PLANT_SOILS_ID,
  LILLY_RANGES_ID,
  LILLY_GREENHOUSE_ID,
];

export const lillyHallHeights = {
  [LILLY_HALL_ID]: 15.8,
  [LILLY_PLANT_SOILS_ID]: 12.6,
  [LILLY_RANGES_ID]: 5.6,
  [LILLY_GREENHOUSE_ID]: 4.8,
};

// Map fast-travel destinations:
// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const lillyHallLandmarks = [
  [
    'Lilly Hall of Life Sciences',
    'Lilly Hall',
    -348.8,
    540.0,
    [-348.8, 522.0, 0.06],
    '915 W. Mitch Daniels Blvd.',
    [-348.8, 528.5],
    [-348.8, 542.0],
  ],
  [
    'Lilly Greenhouses',
    'Life Science Ranges (Greenhouse and Service Building)',
    -420.0,
    670.0,
    [-362.0, 668.0, 0.04],
    '915 W. Mitch Daniels Blvd. (Greenhouses)',
    [-370.0, 668.0],
    [-408.0, 672.0],
  ],
];

const P = {
  brick: '#944a3c',
  brickTrim: '#5e2c25',
  brickDeep: '#74382d',
  limestone: '#d2cab9',
  limestoneLight: '#dfd8c8',
  limestoneDark: '#b6ae9d',
  spandrelLight: '#e3e1db',
  spandrelFlute: '#c9c6be',
  roofGray: '#b8b6b0',
  roofDark: '#474c54',
  metalBlack: '#222429',
  benchSlat: '#2c2f36',
  steelMid: '#68707a',
  pipeSteel: '#b4bcc4',
  oldGold: '#cfb991',
  silverAlum: '#cfd5db',
  silverAlumBright: '#dce2e8',
  silverAlumShade: '#aeb6be',
  whiteDoor: '#eef2f5',
  cmuTan: '#c9c2b2',
  cmuTanDark: '#bdb5a4',
  cmuCap: '#dad4c6',
  louverDark: '#3c4249',
  garageBrown: '#5a3d2b',
  garageBrownDark: '#432c1e',
  ghGlassCool: '#658598',
  ghGlassWarm: '#e6ba6b',
  ghGlassWhite: '#d5ddd9',
  labGlassDark: '#354857',
  labGlassWarm: '#dfa957',
  lobbyGlass: '#eac176',
  concrete: '#c6c2b8',
  concreteLight: '#d4d0c7',
  concreteDark: '#aba69b',
  botanicalDark: '#2a4a2e',
  botanicalMid: '#3a603b',
  botanicalBright: '#497344',
  mulch: '#3f3128',
  binBlue: '#27598a',
  glowLamp: '#ffe6ad',
  glowSconce: '#ffefc4',
  glowGrow: '#ffd27d',
};

const YAW_EW = -0.0125;
const YAW_NS = Math.PI * 0.5 + YAW_EW;

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

function hash01(a, b = 0, c = 0) {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

function makeBatch() {
  const parts = [];

  function add(source, color, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0, rx = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0, rx = 0, rz = 0, ry = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function shrub(x, y, z, rx, ry, rz, color, seed = 0) {
    const g = new T.IcosahedronGeometry(1, 0);
    g.scale(rx, ry, rz);
    g.rotateY(seed * 1.43);
    g.translate(x, y + ry * 0.68, z);
    add(g, color, 0);
  }

  function quad(w, h, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function extrude(ring, base, height, color, finish = 0, holes = []) {
    if (!ring || ring.length < 3 || height <= 0.01) return;
    const path = (pts) => pts.map(([px, pz]) => new T.Vector2(px, -pz));
    const shape = new T.Shape(path(ring));
    if (holes && holes.length) shape.holes = holes.map((h) => new T.Path(path(h)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, base, 0);
    add(g, color, finish);
  }

  function gableEnd(w, rise, depth, x, y, z, color, finish = 0, yaw = 0) {
    const shape = new T.Shape([
      new T.Vector2(-w * 0.5, 0),
      new T.Vector2(w * 0.5, 0),
      new T.Vector2(0, rise),
    ]);
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      .translate(0, 0, -depth * 0.5);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function wallFrame(mx, mz, nx, nz) {
    const angle = Math.atan2(nx, nz);
    const ux = nz;
    const uz = -nx;
    return {
      angle,
      box(w, h, d, u, y, out, color, finish = 0, rx = 0) {
        box(w, h, d, mx + u * ux + out * nx, y, mz + u * uz + out * nz, color, finish, angle, rx);
      },
      cyl(rt, rb, h, segs, u, y, out, color, finish = 0, rx = 0) {
        cyl(rt, rb, h, segs, mx + u * ux + out * nx, y, mz + u * uz + out * nz, color, finish, rx, 0, angle);
      },
      quad(w, h, u, y, out, color, finish = 0) {
        quad(w, h, mx + u * ux + out * nx, y, mz + u * uz + out * nz, color, finish, angle);
      },
      worldPoint(u, out) {
        return [mx + u * ux + out * nx, mz + u * uz + out * nz];
      },
    };
  }

  function build(material, name, castShadow = true) {
    if (!parts.length) return null;
    const geo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { add, box, cyl, shrub, quad, extrude, gableEnd, wallFrame, build };
}

function makeGlowBatch() {
  const parts = [];

  function add(source, color) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, color, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color);
  }

  function cyl(rt, rb, h, segs, x, y, z, color) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    g.translate(x, y, z);
    add(g, color);
  }

  function globe(r, x, y, z, color) {
    const g = new T.SphereGeometry(r, 8, 6);
    g.translate(x, y, z);
    add(g, color);
  }

  function build(material, name) {
    if (!parts.length) return null;
    const geo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { box, cyl, globe, build };
}

function visitEdges(m, ring, minSpan, cb) {
  if (!ring || ring.length < 3) return;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const span = Math.hypot(dx, dz);
    if (span < minSpan) continue;
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    let nx = dz / span;
    let nz = -dx / span;
    if (pointInRing(mx + nx * 0.18, mz + nz * 0.18, ring)) {
      nx = -nx;
      nz = -nz;
    }
    const wall = m.wallFrame(mx, mz, nx, nz);
    cb(wall, { i, ax, az, bx, bz, mx, mz, span, nx, nz });
  }
}

function createSignMesh(name, cfg, x, y, z, w, h, yaw) {
  if (typeof document === 'undefined') return null;
  const cw = cfg.cw ?? 512;
  const ch = cfg.ch ?? 128;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, cw, ch);
  if (cfg.accent) {
    ctx.fillStyle = cfg.accent;
    ctx.fillRect(10, 8, cw - 20, 4);
    ctx.fillRect(10, ch - 12, cw - 20, 4);
  }
  if (cfg.border) {
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, cw - 10, ch - 10);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = cfg.fg;
  ctx.font = cfg.titleFont;
  ctx.fillText(cfg.title, cw * 0.5, cfg.sub ? ch * 0.40 : ch * 0.52, cw - 28);
  if (cfg.sub) {
    ctx.fillStyle = cfg.subColor;
    ctx.font = cfg.subFont;
    ctx.fillText(cfg.sub, cw * 0.5, ch * 0.72, cw - 28);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({
    map,
    emissive: new T.Color('#fff2d6'),
    emissiveMap: map,
    emissiveIntensity: cfg.emissiveDay ?? 0.22,
    roughness: 0.48,
    metalness: 0.14,
  });
  const geo = new T.PlaneGeometry(w, h);
  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo, mat, map };
}

function minRingGround(world, ring, fallbackY) {
  if (!world?.ground || !ring?.length) return fallbackY;
  let minY = Infinity;
  for (const [px, pz] of ring) {
    const g = world.ground(px, pz);
    if (g < minY) minY = g;
  }
  return Number.isFinite(minY) ? minY : fallbackY;
}

// Helper: draw a continuous horizontal aluminum-framed ribbon window band on a wall segment
function addRibbonWindowSpan(wall, uStart, uEnd, floorY, winH, floorIdx, seedBase) {
  const len = uEnd - uStart;
  if (len < 1.3) return;
  const uMid = (uStart + uEnd) * 0.5;

  // Darker maroon-brown brick horizontal trim course beneath window sill
  wall.box(len + 0.36, 0.34, 0.08, uMid, floorY - winH * 0.5 - 0.25, 0.03, P.brickTrim, 1);
  // Crisp Indiana limestone sill ledge + silver-aluminum head & sill frames
  wall.box(len + 0.14, 0.10, 0.18, uMid, floorY - winH * 0.5 - 0.05, 0.07, P.limestoneLight, 3);
  wall.box(len + 0.08, 0.08, 0.12, uMid, floorY - winH * 0.5 + 0.03, 0.08, P.silverAlum, 0);
  wall.box(len + 0.08, 0.08, 0.12, uMid, floorY + winH * 0.5 - 0.03, 0.08, P.silverAlum, 0);
  // Horizontal aluminum transom bar near top of ribbon window
  wall.quad(len, 0.055, uMid, floorY + winH * 0.24, 0.125, P.silverAlumBright, 0);

  // Split continuous ribbon into ~2.0m glass modules with silver-aluminum vertical mullions
  const modCount = Math.max(1, Math.round(len / 2.05));
  const modW = len / modCount;
  for (let i = 0; i < modCount; i++) {
    const mu = uStart + (i + 0.5) * modW;
    const [wx, wz] = wall.worldPoint(mu, 0);
    const h = hash01(wx * 0.31 + floorIdx * 7.1, wz * 0.29 + i * 3.7, seedBase);
    const warm = h < 0.58;
    const finishTag = warm
      ? 32 + Math.floor(h * 50) % 32
      : 64 + Math.floor(h * 73) % 32;
    wall.quad(modW - 0.05, winH - 0.10, mu, floorY, 0.095, warm ? P.labGlassWarm : P.labGlassDark, finishTag);
    if (i > 0) {
      wall.quad(0.065, winH - 0.04, uStart + i * modW, floorY, 0.125, P.silverAlum, 0);
    }
  }
  // End jamb frames
  wall.box(0.08, winH, 0.12, uStart + 0.03, floorY, 0.08, P.silverAlum, 0);
  wall.box(0.08, winH, 0.12, uEnd - 0.03, floorY, 0.08, P.silverAlum, 0);
}

// Helper: draw crisp paired vertical punched windows on a 3-story brick wing (no vertical limestone pilasters)
function addPunchedWindowRow(wall, span, floors, winH, isBlockedFn, seedBase) {
  const bayStep = 4.25;
  const numBays = Math.max(1, Math.floor((span - 1.8) / bayStep));
  const step = (span - 1.6) / numBays;
  const halfSpan = (numBays * step) * 0.5;

  for (let f = 0; f < floors.length; f++) {
    const fy = floors[f];
    // Continuous darker maroon-brown brick horizontal sill trim course along the bay span
    wall.box(span - 0.2, 0.30, 0.07, 0, fy - winH * 0.5 - 0.23, 0.025, P.brickTrim, 1);

    for (let k = 0; k < numBays; k++) {
      const u = -halfSpan + (k + 0.5) * step;
      const [wx, wz] = wall.worldPoint(u, 0);
      if (isBlockedFn && isBlockedFn(wx, wz, f, u)) continue;
      const winW = Math.min(2.10, step - 1.45);
      if (winW < 1.0) continue;

      const h = hash01(wx * 0.37 + f * 5.3, wz * 0.23 + k * 4.1, seedBase);
      const warm = h < 0.56;
      const finishTag = warm
        ? 32 + Math.floor(h * 53) % 32
        : 64 + Math.floor(h * 71) % 32;

      // Crisp recessed reveal, limestone sill & lintel, paired vertical sashes
      wall.box(winW + 0.14, winH + 0.12, 0.08, u, fy, 0.03, P.brickDeep, 1);
      wall.box(winW + 0.24, 0.13, 0.20, u, fy - winH * 0.5 - 0.06, 0.08, P.limestoneLight, 3);
      wall.box(winW + 0.18, 0.11, 0.14, u, fy + winH * 0.5 + 0.06, 0.06, P.limestone, 3);
      wall.quad(winW, winH, u, fy, 0.095, warm ? P.labGlassWarm : P.labGlassDark, finishTag);
      // Paired vertical silver-aluminum center mullion + perimeter trim + horizontal meeting rail
      wall.quad(0.08, winH, u, fy, 0.12, P.silverAlum, 0);
      wall.quad(winW, 0.055, u, fy + winH * 0.08, 0.12, P.silverAlumShade, 0);
      wall.quad(0.055, winH, u - winW * 0.48, fy, 0.12, P.silverAlumShade, 0);
      wall.quad(0.055, winH, u + winW * 0.48, fy, 0.12, P.silverAlumShade, 0);
    }
  }
}

// ============================================================================
// 1. LILLY HALL OF LIFE SCIENCES (117396614)
//    3-story horizontal-ribbon-window west wing & north connector + 3-story
//    paired-window east/south N-S wing + taller 4-story flat-roofed central
//    red-brick pavilion with recessed 5-bay Indiana limestone portal/loggia
// ============================================================================
function buildLillyHallMain(m, glow, b, world, refY, signSpecs) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);
  const baseOffset = b.y - refY;
  const minLocalG = minRingGround(world, b.ring, b.y) - refY;
  const footBase = minLocalG - 1.8;
  const plinthTop = baseOffset + 1.05;
  const wingRoofY = baseOffset + 12.60;
  const wingParapetY = baseOffset + 13.02;
  const pavRoofY = baseOffset + 15.42;
  const pavParapetY = baseOffset + 15.80;

  // 3-story main footprint extrusion (strictly stacked, zero Z-fighting)
  m.extrude(b.ring, footBase, plinthTop - footBase, P.limestone, 3, b.holes);
  m.extrude(b.ring, plinthTop, wingRoofY - plinthTop, P.brick, 1, b.holes);
  m.extrude(b.ring, wingRoofY, 0.06, P.roofGray, 4, b.holes);

  // Taller 4-story flat-roofed red-brick central pavilion (exact OSM front vertices e20/e21/e22)
  const pavRing = [
    [-334.2, 540.2],
    [-362.0, 539.9],
    [-362.1, 542.8],
    [-362.5, 579.6],
    [-334.6, 579.9],
    [-334.3, 542.9],
  ];
  m.extrude(pavRing, wingRoofY, pavRoofY - wingRoofY, P.brick, 1);
  m.extrude(pavRing, pavRoofY, 0.06, P.roofGray, 4);

  // Continuous 4-story central pavilion parapet & Indiana limestone coping
  visitEdges(m, pavRing, 2.0, (wall, e) => {
    const { span, nz } = e;
    wall.box(span + 0.16, pavParapetY - pavRoofY, 0.40, 0, (pavParapetY + pavRoofY) * 0.5, -0.14, P.brick, 1);
    wall.box(span + 0.28, 0.14, 0.54, 0, pavParapetY + 0.04, -0.10, P.limestoneLight, 3);
    // Subtle 4th-story horizontal clerestory band on the south face of the pavilion
    if (nz > 0.9 && span > 20) {
      addRibbonWindowSpan(wall, -span * 0.42, span * 0.42, wingRoofY + 1.48, 1.36, 3, 5.1);
    }
  });

  const wingFloors = [
    baseOffset + 2.65,
    baseOffset + 6.35,
    baseOffset + 10.05,
  ];

  // Helper to check secondary door & bridge-join cutouts on ground floor
  function isWingCutout(wx, wz, f) {
    // Connector bridge join zone to Plant & Soils Lab
    if (wz > 577 && wz < 581.5 && wx > -422.0 && wx < -416.4) return true;
    if (f === 0) {
      if (Math.hypot(wx + 442.1, wz - 543.6) < 2.6) return true;
      if (Math.hypot(wx + 442.5, wz - 576.1) < 2.6) return true;
      if (Math.hypot(wx + 312.2, wz - 552.2) < 2.6) return true;
      if (Math.hypot(wx + 364.5, wz - 635.3) < 2.6) return true;
    }
    return false;
  }

  // Facade articulation along every OSM edge of the 3-story wings + central pavilion north face
  visitEdges(m, b.ring, 2.2, (wall, e) => {
    const { mx, mz, span, nx, nz } = e;
    const isCentralPavNorth = span > 24 && span < 31 && nz < -0.9 && Math.abs(mx + 348.1) < 3.0 && Math.abs(mz - 540.0) < 2.0;
    const isCentralPavSide = (Math.abs(mx + 334.3) < 1.2 || Math.abs(mx + 362.1) < 1.2) && mz > 539.5 && mz < 543.5;
    const isRangesJoin = span < 4.0 && nz > 0.9 && Math.abs(mz - 648.8) < 1.2;

    // 3-story perimeter parapet & continuous Indiana limestone coping (skip central pavilion front/returns which rise to 4th story)
    if (!isCentralPavNorth && !isCentralPavSide) {
      wall.box(span + 0.16, wingParapetY - wingRoofY, 0.40, 0, (wingParapetY + wingRoofY) * 0.5, -0.14, P.brick, 1);
      wall.box(span + 0.28, 0.14, 0.54, 0, wingParapetY + 0.04, -0.10, P.limestoneLight, 3);
    }

    if (isRangesJoin) return;

    // Continuous Indiana limestone water-table ledge along base plinth (skip across central entrance portal)
    if (!isCentralPavNorth) {
      wall.box(span + 0.14, 0.16, 0.22, 0, plinthTop + 0.04, 0.07, P.limestoneLight, 3);
    }

    if (span < 4.5) return;

    // Classify edge into:
    // A. Central 4-story north entrance pavilion (e21)
    // B. 3-story West Wing & recessed 3-story North Connector -> continuous horizontal aluminum ribbon windows
    // C. 3-story East / South N-S Wing -> paired vertical punched windows
    const isWestNorthFacade = nz < -0.9 && span > 65 && mx < -370; // e23 (West wing north face along Mitch Daniels Blvd)
    const isNorthConnector = nz < -0.9 && mx > -335 && span > 4.5; // e17 & e19 (Recessed 3-story north connector)
    const isWestWingSideOrSouth = (nx < -0.9 && mx < -435) || (nz > 0.9 && mz < 584 && mx < -365); // e00, e01, e03, e05
    const isRibbonWing = isWestNorthFacade || isNorthConnector || isWestWingSideOrSouth;

    if (isRibbonWing) {
      let uMin = -span * 0.5 + 1.15;
      let uMax = span * 0.5 - 1.15;

      // Vertical 3-story stair-tower window strip immediately west of the central entrance pavilion on e23!
      if (isWestNorthFacade) {
        const stairU = -span * 0.5 + 2.65; // ~2.65m west of pavilion west return (x ≈ -364.8)
        const stairBot = baseOffset + 1.65;
        const stairTop = baseOffset + 11.55;
        const stairH = stairTop - stairBot;
        const stairMid = (stairBot + stairTop) * 0.5;
        const stairW = 2.35;
        // Dark-brick trim base + limestone sill & lintel
        wall.box(stairW + 0.28, 0.34, 0.09, stairU, stairBot - 0.24, 0.03, P.brickTrim, 1);
        wall.box(stairW + 0.26, 0.13, 0.20, stairU, stairBot - 0.06, 0.08, P.limestoneLight, 3);
        wall.box(stairW + 0.24, 0.13, 0.18, stairU, stairTop + 0.06, 0.08, P.limestone, 3);
        // Continuous 3-story vertical stair-tower glazing with silver-aluminum framing & landing transoms
        wall.quad(stairW, stairH, stairU, stairMid, 0.095, P.labGlassWarm, 5);
        wall.box(0.09, stairH + 0.06, 0.13, stairU - stairW * 0.5, stairMid, 0.09, P.silverAlum, 0);
        wall.box(0.09, stairH + 0.06, 0.13, stairU + stairW * 0.5, stairMid, 0.09, P.silverAlum, 0);
        wall.quad(0.07, stairH, stairU - stairW * 0.18, stairMid, 0.125, P.silverAlumBright, 0);
        wall.quad(0.07, stairH, stairU + stairW * 0.18, stairMid, 0.125, P.silverAlumBright, 0);
        for (let t = 0; t <= 5; t++) {
          const ty = stairBot + (t / 5) * stairH;
          wall.quad(stairW, t % 2 === 1 ? 0.14 : 0.065, stairU, ty, 0.125, P.silverAlum, 0);
        }
        // Start horizontal ribbon window bands immediately west of the stair tower
        uMin = -span * 0.5 + 5.35;
      }

      const winH = 1.62;
      for (let f = 0; f < wingFloors.length; f++) {
        const fy = wingFloors[f];
        // Split around connector bridge or ground-floor side entrances if present on this edge
        const segments = [];
        let curStart = uMin;
        const probeSteps = Math.max(8, Math.round((uMax - uMin) / 1.5));
        let inGap = false;
        for (let s = 0; s <= probeSteps; s++) {
          const u = uMin + (s / probeSteps) * (uMax - uMin);
          const [wx, wz] = wall.worldPoint(u, 0);
          const blocked = s === probeSteps || isWingCutout(wx, wz, f);
          if (blocked && !inGap) {
            if (u - curStart > 1.8) segments.push([curStart, u - (s === probeSteps ? 0 : 0.4)]);
            inGap = true;
          } else if (!blocked && inGap) {
            curStart = u + 0.4;
            inGap = false;
          }
        }
        for (const [sa, sb] of segments) {
          addRibbonWindowSpan(wall, sa, sb, fy, winH, f, 1.4);
        }
      }
      return;
    }

    // ------------------------------------------------------------------------
    // CENTRAL 4-STORY PAVILION NORTH ENTRANCE (e21)
    // Recessed 5-bay Indiana limestone portal/loggia framed by 6 rectangular
    // limestone piers, 3 tiers of dark-framed windows & fluted light-gray
    // spandrels above 5 pairs of dark-framed glass double doors with transoms,
    // cylindrical frosted-glass wall sconces on the 4 interior piers,
    // recessed illuminated vestibule transom sign, and wide 8-step concrete
    // stair with 3 thin metal pipe handrails!
    // ------------------------------------------------------------------------
    if (isCentralPavNorth) {
      // On north-facing e21 (ux = nz = -1.00), +0.70 aligns center to x = -348.8 (exact entrance walk)
      const uC = 0.70;
      const [entX, entZ] = wall.worldPoint(uC, 0);
      const entryGroundY = gy(entX, entZ - 0.8);
      const plazaGroundY = gy(entX, entZ - 6.0);
      const minEntryG = Math.min(entryGroundY, plazaGroundY, gy(entX - 8.5, entZ - 5.5), gy(entX + 8.5, entZ - 5.5));
      const terraceY = Math.max(entryGroundY, plazaGroundY) + 1.28;

      // Limestone water-table ledges flanking the 5-bay portal on the brick pavilion shoulders
      wall.box(5.6, 0.16, 0.22, uC - 11.2, plinthTop + 0.04, 0.07, P.limestoneLight, 3);
      wall.box(5.0, 0.16, 0.22, uC + 10.9, plinthTop + 0.04, 0.07, P.limestoneLight, 3);

      // 6 rectangular Indiana limestone piers framing the recessed 5-bay portal/loggia
      const portalTopY = baseOffset + 14.18;
      const headerTopY = baseOffset + 14.96;
      const pierFootY = minEntryG - 1.6;
      const pierH = portalTopY - pierFootY;
      const pierMidY = (portalTopY + pierFootY) * 0.5;

      const outerPiers = [uC - 8.05, uC + 8.05];
      const innerPiers = [uC - 4.77, uC - 1.59, uC + 1.59, uC + 4.77];

      // 2 outer jamb piers (heavier frame)
      for (const pu of outerPiers) {
        wall.box(0.86, pierH, 1.18, pu, pierMidY, 0.57, P.limestone, 3);
        wall.box(0.94, 0.16, 1.24, pu, terraceY + 0.08, 0.59, P.limestoneLight, 3);
      }
      // 4 interior piers + cylindrical frosted-glass wall sconces (warm glow)
      for (const pu of innerPiers) {
        wall.box(0.58, pierH, 1.12, pu, pierMidY, 0.54, P.limestone, 3);
        wall.box(0.64, 0.14, 1.18, pu, terraceY + 0.07, 0.56, P.limestoneLight, 3);

        // Cylindrical frosted-glass wall sconce mounted on the front face of each interior pier
        const sconceY = terraceY + 2.52;
        const [scX, scZ] = wall.worldPoint(pu, 1.22);
        // Dark bronze mounting bracket & top/bottom end caps
        wall.box(0.14, 0.10, 0.14, pu, sconceY, 1.14, P.metalBlack, 0);
        m.cyl(0.105, 0.105, 0.055, 10, scX, sconceY + 0.23, scZ, P.metalBlack, 0);
        m.cyl(0.105, 0.105, 0.055, 10, scX, sconceY - 0.23, scZ, P.metalBlack, 0);
        // Glowing frosted-glass cylinder
        glow.cyl(0.095, 0.095, 0.42, 10, scX, sconceY, scZ, P.glowSconce);
      }

      // Continuous clean Indiana limestone portal header/entablature (NO exterior frieze lettering!)
      wall.box(17.02, headerTopY - portalTopY, 1.24, uC, (headerTopY + portalTopY) * 0.5, 0.59, P.limestone, 3);
      wall.box(17.16, 0.14, 1.32, uC, headerTopY + 0.04, 0.62, P.limestoneLight, 3);

      // 5 vertical recessed bays: ground-floor double doors + transoms, and 3 upper tiers of
      // dark-framed windows separated by fluted off-white/light-gray spandrel panels
      const bayCenters = [uC - 6.36, uC - 3.18, uC, uC + 3.18, uC + 6.36];
      const bayW = 2.60;
      const doorHeadY = terraceY + 2.28;
      const transTopY = baseOffset + 4.46;

      // Upper tier bands (3 window tiers + 4 fluted off-white/light-gray spandrel bands)
      const spandrelBands = [
        [transTopY, baseOffset + 5.26],
        [baseOffset + 7.26, baseOffset + 8.32],
        [baseOffset + 10.32, baseOffset + 11.38],
        [baseOffset + 13.38, portalTopY],
      ];
      const windowTiers = [
        [baseOffset + 5.26, baseOffset + 7.26],
        [baseOffset + 8.32, baseOffset + 10.32],
        [baseOffset + 11.38, baseOffset + 13.38],
      ];

      for (let bIdx = 0; bIdx < bayCenters.length; bIdx++) {
        const bu = bayCenters[bIdx];

        // Ground level: dark-framed glass double doors + glazed transom recessed inside loggia
        const vestH = transTopY - terraceY;
        const vestMid = (transTopY + terraceY) * 0.5;
        wall.box(bayW + 0.06, vestH, 0.16, bu, vestMid, 0.14, P.metalBlack, 0);
        wall.quad(bayW - 0.12, vestH - 0.10, bu, vestMid, 0.24, P.lobbyGlass, 5);
        // Dark door frame stiles, center meeting stiles & horizontal transom rail
        wall.box(0.09, vestH, 0.08, bu - bayW * 0.48, vestMid, 0.26, P.metalBlack, 0);
        wall.box(0.09, vestH, 0.08, bu + bayW * 0.48, vestMid, 0.26, P.metalBlack, 0);
        wall.box(0.10, doorHeadY - terraceY, 0.08, bu, (doorHeadY + terraceY) * 0.5, 0.26, P.metalBlack, 0);
        wall.box(bayW, 0.11, 0.10, bu, doorHeadY, 0.27, P.metalBlack, 0);
        // Brushed-metal horizontal push bars on each double door leaf
        for (const leafSide of [-0.58, 0.58]) {
          wall.box(0.84, 0.05, 0.06, bu + leafSide, terraceY + 1.02, 0.31, P.silverAlum, 0);
        }

        // Fluted off-white/light-gray spandrel panels separating the 3 window tiers
        for (const [sy0, sy1] of spandrelBands) {
          const sh = sy1 - sy0;
          const smid = (sy0 + sy1) * 0.5;
          wall.box(bayW + 0.04, sh, 0.24, bu, smid, 0.22, P.spandrelLight, 4);
          // 5 vertical raised flutes per panel for crisp architectural texture
          for (let fl = -2; fl <= 2; fl++) {
            wall.box(0.18, sh - 0.08, 0.07, bu + fl * 0.46, smid, 0.35, P.spandrelFlute, 4);
          }
        }

        // 3 tiers of recessed dark-framed windows
        for (let t = 0; t < windowTiers.length; t++) {
          const [wy0, wy1] = windowTiers[t];
          const wh = wy1 - wy0;
          const wmid = (wy0 + wy1) * 0.5;
          const h = hash01(bIdx * 3.1 + t * 5.7, 9.2, 1.7);
          const warm = h < 0.62;
          const finishTag = warm
            ? 32 + Math.floor(h * 47) % 32
            : 64 + Math.floor(h * 61) % 32;
          // Dark anodized window surround & glass
          wall.box(bayW + 0.04, wh, 0.14, bu, wmid, 0.16, P.metalBlack, 0);
          wall.quad(bayW - 0.14, wh - 0.14, bu, wmid, 0.25, warm ? P.labGlassWarm : P.labGlassDark, finishTag);
          // Crisp dark mullions (center vertical + upper transom)
          wall.quad(0.08, wh - 0.08, bu, wmid, 0.275, P.metalBlack, 0);
          wall.quad(bayW - 0.08, 0.07, bu, wmid + wh * 0.22, 0.275, P.metalBlack, 0);
        }
      }

      // Crisp illuminated vestibule transom sign recessed INSIDE the center bay of the glass entrance loggia
      const [signX, signZ] = wall.worldPoint(uC, 0.36);
      signSpecs.push({
        name: 'Lilly Hall Vestibule Transom Sign',
        cfg: {
          cw: 512,
          ch: 128,
          bg: '#1b1d21',
          accent: '#cfb991',
          border: '#5e5544',
          fg: '#faf5ea',
          title: 'Lilly Hall of Life Sciences',
          titleFont: '600 34px Georgia, "Times New Roman", serif',
          emissiveDay: 0.28,
        },
        x: signX,
        y: (doorHeadY + transTopY) * 0.5,
        z: signZ,
        w: 2.44,
        h: 0.52,
        yaw: wall.angle,
      });

      // Wide grounded concrete/granite entrance landing terrace + 8-step stair + 3 thin metal pipe handrails
      const landingDepth = 2.65;
      const landingBase = minEntryG - 1.5;
      wall.box(17.4, terraceY - landingBase, landingDepth, uC, (terraceY + landingBase) * 0.5, landingDepth * 0.5, P.concrete, 4);
      wall.box(17.5, 0.09, landingDepth + 0.08, uC, terraceY - 0.03, landingDepth * 0.5, P.concreteLight, 4);

      const numSteps = 8;
      const stepRun = 0.36;
      const totalStairRun = numSteps * stepRun; // 2.88m (from out = 2.65 to out = 5.53)
      const stepDrop = Math.max(1.05, terraceY - plazaGroundY);
      const stairW = 15.6;

      for (let s = 0; s < numSteps; s++) {
        const topY = terraceY - ((s + 1) / numSteps) * stepDrop;
        const botY = minEntryG - 1.4;
        const out = landingDepth + (s + 0.5) * stepRun;
        const col = s % 2 === 0 ? P.concreteLight : P.concrete;
        wall.box(stairW, Math.max(0.25, topY - botY), stepRun + 0.06, uC, (topY + botY) * 0.5, out, col, 4);
      }

      // Low concrete flanking cheek walls along the 8-step stair
      for (const side of [-1, 1]) {
        const cheekU = uC + side * (stairW * 0.5 + 0.42);
        const cheekTop = terraceY + 0.14;
        const cheekBot = minEntryG - 1.4;
        wall.box(0.76, cheekTop - cheekBot, totalStairRun + 0.25, cheekU, (cheekTop + cheekBot) * 0.5, landingDepth + totalStairRun * 0.5, P.concreteDark, 4);
        wall.box(0.84, 0.10, totalStairRun + 0.34, cheekU, cheekTop + 0.04, landingDepth + totalStairRun * 0.5, P.concreteLight, 4);
      }

      // 3 thin metal pipe handrails descending cleanly along the 8 steps
      const railPitch = Math.atan2(stepDrop, totalStairRun);
      const railLen = Math.hypot(totalStairRun, stepDrop) + 0.34;
      const railOutMid = landingDepth + totalStairRun * 0.5;
      const railYMid = terraceY - stepDrop * 0.5;

      for (const railU of [uC - 5.20, uC, uC + 5.20]) {
        // Stanchion posts at top, middle, and bottom of stair
        for (const frac of [0.02, 0.50, 0.98]) {
          const pOut = landingDepth + frac * totalStairRun;
          const pGround = terraceY - frac * stepDrop;
          wall.cyl(0.024, 0.024, 0.92, 6, railU, pGround + 0.44, pOut, P.pipeSteel, 0);
        }
        // Upper & lower thin galvanized steel pipe rails matching exact stair pitch
        wall.box(0.05, 0.05, railLen, railU, railYMid + 0.90, railOutMid, P.pipeSteel, 0, railPitch);
        wall.box(0.038, 0.038, railLen - 0.12, railU, railYMid + 0.52, railOutMid, P.pipeSteel, 0, railPitch);
      }

      // Broad concrete front plaza apron connecting bottom of 8 steps cleanly toward Mitch Daniels Blvd sidewalk
      const plazaOutMid = landingDepth + totalStairRun + 1.85;
      const plazaSlabBase = minEntryG - 1.1;
      const plazaTop = plazaGroundY + 0.04;
      wall.box(24.8, Math.max(0.4, plazaTop - plazaSlabBase), 3.9, uC, (plazaTop + plazaSlabBase) * 0.5, plazaOutMid, P.concrete, 4);
      return;
    }

    // Default: 3-story East / South N-S wing -> paired vertical punched windows (NO vertical limestone pilasters)
    addPunchedWindowRow(wall, span, wingFloors, 1.82, isWingCutout, 2.3);
  });

  // Secondary entrances (West x2, East x1, South wing x1) — clean limestone surrounds & dark canopies
  const secondaryEntries = [
    { x: -442.1, z: 543.6, yaw: -Math.PI * 0.5 + YAW_EW },
    { x: -442.5, z: 576.1, yaw: -Math.PI * 0.5 + YAW_EW },
    { x: -312.2, z: 552.2, yaw: Math.PI * 0.5 + YAW_EW },
    { x: -364.5, z: 635.3, yaw: YAW_EW },
  ];
  for (const se of secondaryEntries) {
    const nx = Math.sin(se.yaw);
    const nz = Math.cos(se.yaw);
    const wf = m.wallFrame(se.x, se.z, nx, nz);
    const gLocal = gy(se.x + nx * 1.2, se.z + nz * 1.2);
    const sillY = gLocal + 0.14;
    wf.box(3.3, 3.15, 0.30, 0, sillY + 1.58, 0.14, P.limestone, 3);
    wf.quad(2.5, 2.70, 0, sillY + 1.44, 0.32, P.lobbyGlass, 5);
    wf.box(0.08, 2.70, 0.08, 0, sillY + 1.44, 0.34, P.metalBlack, 0);
    wf.box(3.7, 0.24, 1.35, 0, sillY + 3.12, 0.72, P.metalBlack, 0);
    wf.box(3.6, 0.80, 1.30, 0, gLocal - 0.26, 0.68, P.concreteDark, 4);
  }

  // Subtle rooftop mechanical penthouse & stainless exhaust stacks on the 3-story west wing + south wing
  const penthouses = [
    { cx: -412.0, cz: 560.0, w: 19.0, d: 9.8, h: 2.65, stacks: 4 },
    { cx: -348.0, cz: 610.0, w: 11.5, d: 18.0, h: 2.45, stacks: 3 },
  ];
  for (const ph of penthouses) {
    const py = wingRoofY + ph.h * 0.5;
    m.box(ph.w, ph.h, ph.d, ph.cx, py, ph.cz, P.brickDeep, 1, YAW_EW);
    m.box(ph.w + 0.32, 0.18, ph.d + 0.32, ph.cx, wingRoofY + ph.h + 0.07, ph.cz, P.limestone, 3, YAW_EW);
    m.box(ph.w - 2.2, ph.h * 0.48, ph.d + 0.12, ph.cx, py + 0.10, ph.cz, P.roofDark, 2, YAW_EW);
    const isLongZ = ph.d > ph.w;
    for (let i = 0; i < ph.stacks; i++) {
      const t = (i / Math.max(1, ph.stacks - 1)) - 0.5;
      const sx = ph.cx + (isLongZ ? 0 : t * (ph.w - 4.4));
      const sz = ph.cz + (isLongZ ? t * (ph.d - 4.4) : 0);
      m.cyl(0.28, 0.34, 1.85, 8, sx, wingRoofY + ph.h + 0.98, sz, P.steelMid, 0);
      m.cyl(0.36, 0.28, 0.20, 8, sx, wingRoofY + ph.h + 1.98, sz, P.silverAlumShade, 0);
    }
  }
}

// ============================================================================
// 2. FRONT PLAZA ALONG MITCH DANIELS BLVD (z ≈ 531.5 .. 546.5)
//    Clipped evergreen foundation hedges flanking steps, black U-loop bike
//    racks on east side of steps, trash/recycling bins, low brick-walled
//    bench/planter edges, black slatted campus benches, twin-lantern light
//    poles, and subtle black post NE walkway wayfinding sign
//    (NO standalone north-lawn monument sign pier!)
// ============================================================================
function buildFrontPlaza(m, glow, world, refY, signSpecs) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);

  // Clipped evergreen foundation hedges flanking the entrance steps & west wing base
  const hedges = [
    { x: -359.5, z: 538.4, w: 4.8, d: 1.45, h: 0.92 },
    { x: -338.1, z: 538.4, w: 4.8, d: 1.45, h: 0.92 },
    { x: -372.0, z: 540.9, w: 12.0, d: 1.35, h: 0.85 },
    { x: -395.0, z: 540.6, w: 14.0, d: 1.35, h: 0.85 },
    { x: -421.0, z: 540.3, w: 14.0, d: 1.35, h: 0.85 },
  ];
  for (let i = 0; i < hedges.length; i++) {
    const hd = hedges[i];
    const gY = gy(hd.x, hd.z);
    // Grounded mulch bed + neat clipped evergreen boxwood hedge block + subtle organic top tufts
    m.box(hd.w + 0.35, 0.36, hd.d + 0.35, hd.x, gY - 0.14, hd.z, P.mulch, 0, YAW_EW);
    m.box(hd.w, hd.h + 0.20, hd.d, hd.x, gY + hd.h * 0.5 - 0.10, hd.z, P.botanicalDark, 0, YAW_EW);
    m.box(hd.w - 0.18, 0.14, hd.d - 0.18, hd.x, gY + hd.h + 0.04, hd.z, P.botanicalMid, 0, YAW_EW);
  }

  // Low brick-walled bench/planter edges flanking the plaza (south of z = 531.3 sidewalk)
  const planters = [
    { x: -376.5, z: 536.6, w: 8.6, d: 2.3, yaw: YAW_EW },
    { x: -398.5, z: 536.3, w: 8.6, d: 2.3, yaw: YAW_EW },
    { x: -420.5, z: 536.0, w: 8.2, d: 2.3, yaw: YAW_EW },
    { x: -322.0, z: 545.2, w: 8.0, d: 2.6, yaw: YAW_EW },
  ];
  for (let pIdx = 0; pIdx < planters.length; pIdx++) {
    const pl = planters[pIdx];
    const gY = gy(pl.x, pl.z);
    const wallH = 0.52;
    const baseY = gY - 0.65;
    m.box(pl.w, wallH + 0.65, pl.d, pl.x, (baseY + gY + wallH) * 0.5, pl.z, P.brick, 1, pl.yaw);
    m.box(pl.w + 0.18, 0.11, pl.d + 0.18, pl.x, gY + wallH + 0.04, pl.z, P.limestoneLight, 3, pl.yaw);
    m.box(pl.w - 0.32, 0.08, pl.d - 0.32, pl.x, gY + wallH - 0.02, pl.z, P.mulch, 0, pl.yaw);
    const count = Math.max(3, Math.round(pl.w / 1.8));
    const cosY = Math.cos(pl.yaw);
    const sinY = Math.sin(pl.yaw);
    for (let k = 0; k < count; k++) {
      const u = ((k + 0.5) / count - 0.5) * (pl.w - 1.15);
      const v = (hash01(pIdx, k, 2.1) - 0.5) * (pl.d - 1.05);
      const sx = pl.x + u * cosY + v * sinY;
      const sz = pl.z - u * sinY + v * cosY;
      const r = 0.42 + hash01(pIdx, k, 5.7) * 0.20;
      const col = k % 3 === 0 ? P.botanicalDark : k % 3 === 1 ? P.botanicalMid : P.botanicalBright;
      m.shrub(sx, gY + wallH - 0.04, sz, r * 1.12, r * 0.68, r * 0.94, col, pIdx * 11 + k);
    }
  }

  // Black U-loop bike racks on the east side of the front steps (+ west plaza rack)
  const bikeRacks = [
    { x: -336.4, z: 535.4, hoops: 7 },
    { x: -384.8, z: 536.2, hoops: 6 },
  ];
  for (const rack of bikeRacks) {
    const gY = gy(rack.x, rack.z);
    const totalW = rack.hoops * 0.80 + 0.50;
    m.box(totalW, 0.38, 1.55, rack.x, gY - 0.16, rack.z, P.concrete, 4, YAW_EW);
    for (let i = 0; i < rack.hoops; i++) {
      const hx = rack.x + (i - (rack.hoops - 1) * 0.5) * 0.80;
      m.box(0.048, 0.78, 0.048, hx, gY + 0.40, rack.z - 0.32, P.metalBlack, 0);
      m.box(0.048, 0.78, 0.048, hx, gY + 0.40, rack.z + 0.32, P.metalBlack, 0);
      m.box(0.048, 0.048, 0.69, hx, gY + 0.79, rack.z, P.metalBlack, 0);
    }
  }

  // Paired black trash & blue recycling bins flanking the entrance plaza
  const binPairs = [
    [-357.8, 533.8],
    [-339.8, 533.8],
  ];
  for (const [bx, bz] of binPairs) {
    const gY = gy(bx, bz);
    // Black landfill bin
    m.cyl(0.26, 0.24, 0.96, 8, bx - 0.36, gY + 0.46, bz, P.metalBlack, 0);
    m.cyl(0.28, 0.28, 0.08, 8, bx - 0.36, gY + 0.96, bz, P.benchSlat, 0);
    // Blue recycling bin
    m.cyl(0.26, 0.24, 0.96, 8, bx + 0.36, gY + 0.46, bz, P.binBlue, 0);
    m.cyl(0.28, 0.28, 0.08, 8, bx + 0.36, gY + 0.96, bz, P.metalBlack, 0);
  }

  // Black slatted campus benches facing north toward Mitch Daniels Blvd
  const benches = [
    [-365.5, 532.5],
    [-371.5, 532.4],
    [-390.5, 532.2],
    [-408.5, 532.0],
    [-331.5, 532.7],
    [-325.5, 532.8],
  ];
  for (const [bx, bz] of benches) {
    const gY = gy(bx, bz);
    // Grounded concrete pad
    m.box(2.35, 0.32, 1.08, bx, gY - 0.13, bz, P.concrete, 4, YAW_EW);
    // Black steel end legs & contoured armrests
    for (const lu of [-0.84, 0.84]) {
      m.box(0.07, 0.46, 0.54, bx + lu, gY + 0.23, bz, P.metalBlack, 0, YAW_EW);
      m.box(0.06, 0.44, 0.07, bx + lu, gY + 0.65, bz + 0.23, P.metalBlack, 0, YAW_EW);
      m.box(0.06, 0.06, 0.48, bx + lu, gY + 0.60, bz + 0.01, P.metalBlack, 0, YAW_EW);
    }
    // Black slatted metal seat & backrest
    m.box(1.92, 0.06, 0.46, bx, gY + 0.46, bz - 0.02, P.benchSlat, 0, YAW_EW);
    m.box(1.92, 0.36, 0.06, bx, gY + 0.72, bz + 0.22, P.benchSlat, 0, YAW_EW);
  }

  // Subtle black post campus wayfinding sign near the NE walkway (NO north-lawn monument pier!)
  const wfX = -331.2;
  const wfZ = 535.4;
  const wfG = gy(wfX, wfZ);
  const wfYaw = Math.PI - 0.24;
  const wfCos = Math.cos(wfYaw);
  const wfSin = Math.sin(wfYaw);
  // Twin slim black square posts grounded deeply + matte-black sign cabinet
  for (const po of [-0.52, 0.52]) {
    m.box(0.07, 2.25, 0.07, wfX + po * wfCos, wfG + 0.78, wfZ - po * wfSin, P.metalBlack, 0, wfYaw);
  }
  m.box(1.18, 0.78, 0.09, wfX, wfG + 1.44, wfZ, P.metalBlack, 0, wfYaw);
  m.box(1.22, 0.05, 0.11, wfX, wfG + 1.85, wfZ, P.oldGold, 0, wfYaw);
  signSpecs.push({
    name: 'Lilly Hall NE Wayfinding Sign',
    cfg: {
      cw: 256,
      ch: 128,
      bg: '#1c1e22',
      accent: '#cfb991',
      fg: '#f5f0e4',
      title: 'Lilly Hall',
      titleFont: '700 32px system-ui, -apple-system, sans-serif',
      sub: '915 MITCH DANIELS BLVD.',
      subColor: '#d7c399',
      subFont: '600 15px system-ui, -apple-system, sans-serif',
      emissiveDay: 0.14,
    },
    x: wfX + wfSin * 0.055,
    y: wfG + 1.44,
    z: wfZ + wfCos * 0.055,
    w: 1.06,
    h: 0.64,
    yaw: wfYaw,
  });

  // Purdue twin-lantern campus light poles along the front plaza & entrance walk
  const lamps = [
    [-354.6, 532.6],
    [-343.0, 532.6],
    [-378.0, 532.5],
    [-412.5, 531.9],
    [-328.8, 533.0],
    [-314.2, 536.2],
  ];
  for (const [lx, lz] of lamps) {
    const gY = gy(lx, lz);
    // Fluted base, tapered black pole, and twin-lantern crossarm
    m.cyl(0.14, 0.21, 0.80, 8, lx, gY + 0.20, lz, P.metalBlack, 0);
    m.cyl(0.055, 0.085, 3.35, 8, lx, gY + 2.22, lz, P.metalBlack, 0);
    m.box(0.96, 0.06, 0.06, lx, gY + 3.88, lz, P.metalBlack, 0, YAW_EW);
    m.cyl(0.04, 0.09, 0.20, 8, lx, gY + 4.00, lz, P.metalBlack, 0);
    // Two lantern heads mounted left & right on the crossarm
    for (const side of [-0.42, 0.42]) {
      const gx = lx + side * Math.cos(YAW_EW);
      const gz = lz - side * Math.sin(YAW_EW);
      m.cyl(0.13, 0.07, 0.12, 8, gx, gY + 3.96, gz, P.metalBlack, 0);
      glow.globe(0.19, gx, gY + 4.18, gz, P.glowLamp);
      m.cyl(0.04, 0.15, 0.13, 8, gx, gY + 4.39, gz, P.metalBlack, 0);
    }
  }
}

// ============================================================================
// 3. LIFE SCIENCE PLANT & SOILS LABORATORY (117396596, 12.6m)
//    3-story red-brick wing with light-gray flat roof, Indiana limestone
//    coping, and crisp vertical/paired punched windows (distinct from Lilly's
//    horizontal ribbon windows; no full-height vertical limestone pilasters)
// ============================================================================
function buildPlantSoilsLab(m, b, world, refY) {
  const baseOffset = b.y - refY;
  const minLocalG = minRingGround(world, b.ring, b.y) - refY;
  const footBase = minLocalG - 1.8;
  const plinthTop = baseOffset + 1.05;
  const roofDeckY = baseOffset + 12.22;
  const parapetTop = baseOffset + 12.60;

  m.extrude(b.ring, footBase, plinthTop - footBase, P.limestone, 3, b.holes);
  m.extrude(b.ring, plinthTop, roofDeckY - plinthTop, P.brick, 1, b.holes);
  // Light-gray flat roof
  m.extrude(b.ring, roofDeckY, 0.06, P.roofGray, 4, b.holes);

  const floors = [
    baseOffset + 2.65,
    baseOffset + 6.10,
    baseOffset + 9.55,
  ];

  visitEdges(m, b.ring, 4.0, (wall, e) => {
    const { span, nz } = e;
    // Flat-roof brick parapet & continuous Indiana limestone coping
    wall.box(span + 0.16, parapetTop - roofDeckY, 0.40, 0, (parapetTop + roofDeckY) * 0.5, -0.14, P.brick, 1);
    wall.box(span + 0.28, 0.14, 0.54, 0, parapetTop + 0.04, -0.10, P.limestoneLight, 3);
    // Indiana limestone water-table ledge
    wall.box(span + 0.14, 0.16, 0.22, 0, plinthTop + 0.04, 0.07, P.limestoneLight, 3);

    // Paired vertical punched windows (skipping N/S corridor connector joins at x = -422.4..-416.6)
    addPunchedWindowRow(
      wall,
      span,
      floors,
      1.86,
      (wx) => Math.abs(nz) > 0.9 && wx > -422.4 && wx < -416.6,
      2.7,
    );
  });

  // Low rooftop mechanical penthouse & exhaust stacks
  const phH = 2.35;
  m.box(28.0, phH, 7.2, -418.0, roofDeckY + phH * 0.5, 601.8, P.brickDeep, 1, YAW_EW);
  m.box(28.3, 0.18, 7.5, -418.0, roofDeckY + phH + 0.07, 601.8, P.limestone, 3, YAW_EW);
  m.box(24.5, 1.18, 7.32, -418.0, roofDeckY + phH * 0.55, 601.8, P.roofDark, 2, YAW_EW);
  for (const sx of [-428.0, -421.0, -414.0, -407.0]) {
    m.cyl(0.26, 0.32, 1.55, 8, sx, roofDeckY + phH + 0.85, 601.8, P.steelMid, 0);
  }
}

// ============================================================================
// 4. PITCHED-ROOF GLASS GREENHOUSE BAY BUILDER
//    Low ~0.95m light-tan split-face concrete masonry knee-walls fitted with
//    metal exhaust louver hoods + bright silver-aluminum structural framing
//    + clear glass panes (or subtle translucent white shaded glazing)
//    + white-framed double service doors on ends + warm dusk grow-light glow
// ============================================================================
function addGreenhouseBay(m, glow, world, refY, opts) {
  const {
    cx,
    cz,
    length,
    width,
    yaw,
    eaveH = 2.95,
    ridgeH = 4.80,
    stemH = 0.95,
    baySeed = 0,
    gableEnds = true,
    sideVents = true,
    growGlow = true,
    shadedWhite = false,
    doubleDoorEnds = [-1], // -1 = west end for E-W bays (or north/south ends when specified)
  } = opts;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const toWorld = (u, v) => [cx + u * cosY + v * sinY, cz - u * sinY + v * cosY];

  // Sample terrain across the bay so knee-wall seals every corner with zero floating or buried glass
  const samples = [
    toWorld(0, 0),
    toWorld(-length * 0.45, -width * 0.45),
    toWorld(length * 0.45, -width * 0.45),
    toWorld(-length * 0.45, width * 0.45),
    toWorld(length * 0.45, width * 0.45),
  ];
  let minG = Infinity;
  let maxG = -Infinity;
  for (const [sx, sz] of samples) {
    const g = world?.ground ? world.ground(sx, sz) - refY : 0;
    if (g < minG) minG = g;
    if (g > maxG) maxG = g;
  }
  const baseY = maxG;
  const footY = minG - 1.65;
  const stemTopY = baseY + stemH;
  const eaveY = baseY + eaveH;
  const ridgeY = baseY + ridgeH;

  const halfL = length * 0.5;
  const halfW = width * 0.5;
  const wallH = eaveH - stemH;
  const rise = ridgeH - eaveH;
  const slopeLen = Math.hypot(halfW, rise);
  const pitch = Math.atan2(rise, halfW);

  function localBox(w, h, d, u, y, v, color, finish = 0, rx = 0) {
    const [wx, wz] = toWorld(u, v);
    m.box(w, h, d, wx, y, wz, color, finish, yaw, rx);
  }

  // 1. Low ~0.95m light-tan / split-face concrete masonry knee-wall + concrete sill cap
  const baseBandTop = baseY + 0.24;
  localBox(length, baseBandTop - footY, width, 0, (baseBandTop + footY) * 0.5, 0, P.cmuTanDark, 4);
  localBox(length, stemTopY - baseBandTop, width, 0, (stemTopY + baseBandTop) * 0.5, 0, P.cmuTan, 4);
  localBox(length + 0.14, 0.10, width + 0.14, 0, stemTopY + 0.03, 0, P.cmuCap, 4);

  // 2. Interior dark-green botanical growing benches
  const benchY = stemTopY + 0.42;
  for (const bz of [-halfW * 0.46, halfW * 0.46]) {
    localBox(length - 1.2, 0.50, Math.max(1.1, width * 0.30), 0, benchY, bz, P.botanicalDark, 0);
    localBox(length - 1.5, 0.22, Math.max(0.88, width * 0.24), 0, benchY + 0.34, bz, P.botanicalBright, 0);
  }

  // 3. Sidewall glazing, bright silver-aluminum structural framing & metal exhaust louver hoods
  const segCount = Math.max(2, Math.round(length / 4.2));
  const segLen = length / segCount;

  // Continuous silver-aluminum eave gutters & mid-wall sill rails
  for (const sz of [-1, 1]) {
    localBox(length + 0.16, 0.14, 0.18, 0, eaveY, sz * halfW, P.silverAlumShade, 0);
    localBox(length + 0.12, 0.075, 0.11, 0, stemTopY + wallH * 0.50, sz * (halfW + 0.01), P.silverAlum, 0);
  }

  // Sidewall vertical mullions, glass panes, openable side-vent hoppers, and knee-wall exhaust louver hoods
  for (let i = 0; i <= segCount; i++) {
    const u = -halfL + i * segLen;
    for (const sz of [-1, 1]) {
      localBox(0.10, wallH + 0.10, 0.13, u, stemTopY + wallH * 0.5, sz * halfW, P.silverAlum, 0);
    }
    if (i < segCount) {
      const uc = u + segLen * 0.5;
      const hVal = hash01(cx * 0.19 + i * 3.1, cz * 0.17 + baySeed * 5.7, 4.2);
      const isWarmBay = hVal < 0.56;
      const gCol = shadedWhite ? P.ghGlassWhite : (isWarmBay ? P.ghGlassWarm : P.ghGlassCool);
      const gFin = shadedWhite ? 0 : (isWarmBay ? 5 : 6);
      const isOpenVent = sideVents && !shadedWhite && ((i + baySeed) % 4 === 1);
      const hasExhaustHood = sideVents && ((i + baySeed) % 3 === 0);

      for (const sz of [-1, 1]) {
        if (isOpenVent) {
          localBox(segLen - 0.12, wallH * 0.46, 0.06, uc, stemTopY + wallH * 0.76, sz * (halfW - 0.04), gCol, gFin);
          localBox(segLen - 0.16, 0.40, 0.06, uc, stemTopY + wallH * 0.46, sz * (halfW + 0.15), P.silverAlumBright, 0, sz * 0.46);
          localBox(segLen - 0.24, 0.52, 0.26, uc, stemTopY + 0.34, sz * (halfW - 0.22), P.botanicalMid, 0);
        } else {
          localBox(segLen - 0.10, wallH - 0.06, 0.06, uc, stemTopY + wallH * 0.5, sz * (halfW - 0.04), gCol, gFin);
        }

        // Metal exhaust louver hood mounted cleanly into the concrete masonry knee-wall
        if (hasExhaustHood) {
          localBox(0.92, 0.52, 0.08, uc, baseY + 0.50, sz * (halfW + 0.02), P.louverDark, 2);
          localBox(0.98, 0.10, 0.32, uc, baseY + 0.74, sz * (halfW + 0.14), P.silverAlumShade, 0, sz * 0.28);
        }
      }
    }
  }

  // 4. Pitched glass roof planes + bright silver-aluminum rafters & horizontal purlins
  const roofWarm = !shadedWhite && ((baySeed % 3) !== 2);
  const roofGlassCol = shadedWhite ? P.ghGlassWhite : (roofWarm ? P.ghGlassWarm : P.ghGlassCool);
  const roofGlassFin = shadedWhite ? 0 : (roofWarm ? 5 : 6);

  for (const sz of [-1, 1]) {
    const slopeMidY = eaveY + rise * 0.5;
    const slopeMidV = sz * halfW * 0.5;
    localBox(length - 0.14, 0.08, slopeLen - 0.06, 0, slopeMidY - 0.02, slopeMidV, roofGlassCol, roofGlassFin, sz * pitch);

    // Horizontal silver-aluminum purlins mid-slope
    for (const frac of [0.34, 0.68]) {
      const pv = sz * halfW * (1 - frac);
      const py = eaveY + rise * frac + 0.04;
      localBox(length + 0.06, 0.065, 0.08, 0, py, pv, P.silverAlum, 0, sz * pitch);
    }

    // Structural silver-aluminum roof rafters climbing from eave to ridge
    for (let i = 0; i <= segCount; i++) {
      const u = -halfL + i * segLen;
      localBox(0.10, 0.12, slopeLen + 0.12, u, slopeMidY + 0.04, slopeMidV, P.silverAlumBright, 0, sz * pitch);
    }
  }

  // 5. Continuous silver-aluminum ridge beam, raised butterfly ridge vent cap & warm evening grow-light glow
  localBox(length + 0.18, 0.15, 0.18, 0, ridgeY + 0.04, 0, P.silverAlumBright, 0);
  if (length >= 10.0) {
    localBox(length - 1.2, 0.09, 0.62, 0, ridgeY + 0.24, 0, P.silverAlumShade, 0);
    if (growGlow) {
      const [gx, gz] = toWorld(0, 0);
      glow.box(length - 1.8, 0.14, 0.36, gx, ridgeY + 0.13, gz, P.glowGrow, yaw);
    }
  }

  // 6. Gable end glass walls, bright silver-aluminum gable framing, knee-wall exhaust louvers & white-framed double service doors
  if (gableEnds) {
    for (const sx of [-1, 1]) {
      const endU = sx * halfL;
      const [ex, ez] = toWorld(endU, 0);
      localBox(0.08, wallH - 0.06, width - 0.14, endU - sx * 0.04, stemTopY + wallH * 0.5, 0, roofGlassCol, roofGlassFin);
      m.gableEnd(width - 0.16, rise - 0.04, 0.08, ex, eaveY, ez, roofGlassCol, roofGlassFin, yaw + Math.PI * 0.5);
      localBox(0.13, 0.11, width + 0.12, endU, eaveY, 0, P.silverAlum, 0);
      for (const mv of [-halfW * 0.52, 0, halfW * 0.52]) {
        const mh = wallH + rise * (1 - Math.abs(mv) / halfW);
        localBox(0.11, mh, 0.095, endU, stemTopY + mh * 0.5, mv, P.silverAlumBright, 0);
      }

      // White-framed double service doors on designated gable ends (west ends of E-W bays, south ends of conservatory)
      if (width >= 7.0 && doubleDoorEnds.includes(sx)) {
        // Outer white frame & double-leaf kickplates
        localBox(0.16, 2.24, 1.92, endU + sx * 0.05, baseY + 1.14, 0, P.whiteDoor, 0);
        // Twin glazed upper door panes separated by white center astragal mullion
        for (const leafV of [-0.44, 0.44]) {
          localBox(0.08, 1.18, 0.72, endU + sx * 0.11, baseY + 1.56, leafV, P.lobbyGlass, 5);
        }
        // Subtle metal louver hood beside the service door on the concrete knee-wall
        localBox(0.10, 0.50, 0.84, endU + sx * 0.04, baseY + 0.50, halfW * 0.58, P.louverDark, 2);
        localBox(0.28, 0.09, 0.90, endU + sx * 0.14, baseY + 0.73, halfW * 0.58, P.silverAlumShade, 0);
      }
    }
  }
}

// ============================================================================
// 5. LIFE SCIENCE RANGES (117396615, 5.6m)
//    1-story flat-roofed red-brick north headhouse with brown sectional
//    overhead garage door on west side + 4 parallel pitched-glass N-S bays
// ============================================================================
function buildLifeScienceRanges(m, glow, b, world, refY) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);
  const minG = minRingGround(world, b.ring, b.y) - refY;
  const headY = gy(-328.6, 653.4);
  const footBase = minG - 1.6;
  const headTop = headY + 5.15;

  // 1-story flat-roofed red-brick greenhouse service headhouse (z: 649.0..657.8)
  m.box(35.8, headY + 0.95 - footBase, 8.6, -328.6, (headY + 0.95 + footBase) * 0.5, 653.4, P.limestone, 3, YAW_EW);
  m.box(35.8, headTop - (headY + 0.95), 8.6, -328.6, (headTop + headY + 0.95) * 0.5, 653.4, P.brick, 1, YAW_EW);
  m.box(35.2, 0.08, 8.0, -328.6, headTop + 0.02, 653.4, P.roofGray, 4, YAW_EW);
  m.box(36.1, 0.22, 8.9, -328.6, headTop + 0.10, 653.4, P.limestoneLight, 3, YAW_EW);

  // Clerestory lab windows along the headhouse north wall (clear of Lilly Hall corridor join)
  for (const wu of [-14.8, -5.2, 1.8, 8.5, 14.2]) {
    m.box(3.1, 1.42, 0.14, -328.6 + wu, headY + 3.10, 649.05, P.labGlassWarm, 5, YAW_EW);
    m.box(3.3, 0.14, 0.20, -328.6 + wu, headY + 2.34, 649.05, P.limestoneLight, 3, YAW_EW);
  }

  // Brown sectional overhead garage door on the west side of the headhouse
  const garX = -346.55;
  const garZ = 653.4;
  m.box(0.18, 3.15, 3.75, garX, headY + 1.58, garZ, P.garageBrown, 0, YAW_EW);
  // Crisp horizontal sectional panel rails & upper vision window strip
  for (const railY of [0.65, 1.30, 1.95, 2.60]) {
    m.box(0.22, 0.05, 3.72, garX - 0.02, headY + railY, garZ, P.garageBrownDark, 0, YAW_EW);
  }
  for (const wzOff of [-1.15, -0.38, 0.38, 1.15]) {
    m.box(0.22, 0.34, 0.56, garX - 0.02, headY + 2.28, garZ + wzOff, P.labGlassDark, 6, YAW_EW);
  }
  m.box(0.26, 0.20, 4.05, garX, headY + 3.24, garZ, P.limestoneLight, 3, YAW_EW);

  // 4 parallel N-S pitched-glass ridge-and-furrow greenhouse bays on 0.95m concrete masonry knee-walls
  const rangeBays = [
    { cx: -342.3, cz: 674.6, seed: 1 },
    { cx: -333.4, cz: 674.7, seed: 2 },
    { cx: -324.5, cz: 674.9, seed: 3 },
    { cx: -315.6, cz: 675.0, seed: 4 },
  ];
  for (const rb of rangeBays) {
    addGreenhouseBay(m, glow, world, refY, {
      cx: rb.cx,
      cz: rb.cz,
      length: 33.0,
      width: 8.5,
      yaw: YAW_NS,
      eaveH: 3.15,
      ridgeH: 5.55,
      stemH: 0.95,
      baySeed: rb.seed,
      doubleDoorEnds: [-1],
    });
  }

  // South glazed entry vestibule matching OSM bumpout (x: -329.9..-322.6, z: 691.5..693.8)
  const vestY = gy(-326.2, 692.6);
  m.box(7.1, 0.95 + 1.2, 2.3, -326.2, vestY - 0.12, 692.6, P.cmuTan, 4, YAW_EW);
  m.box(7.2, 0.10, 2.4, -326.2, vestY + 0.96, 692.6, P.cmuCap, 4, YAW_EW);
  m.box(6.9, 2.0, 2.1, -326.2, vestY + 2.02, 692.6, P.ghGlassWarm, 5, YAW_EW);
  m.box(7.3, 0.16, 2.5, -326.2, vestY + 3.08, 692.6, P.silverAlumBright, 0, YAW_EW);
}

// ============================================================================
// 6. LILLY HORTICULTURE / BOTANY GREENHOUSES (587549840, 4.8m)
//    Central N-S glazed corridor spine + 6 parallel E-W pitched-glass wings
//    (west & east comb rows) + taller 6-bay N-S ridge-and-furrow southern
//    conservatory (with 2 south bays fitted with subtle translucent white
//    shaded glazing panels), all on 0.95m split-face concrete masonry
//    knee-walls with metal exhaust louver hoods & bright silver-aluminum frame
// ============================================================================
function buildLillyGreenhouses(m, glow, world, refY) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);

  // Central N-S glazed conservatory corridor spine connecting Plant & Soils Lab to Southern Conservatory
  addGreenhouseBay(m, glow, world, refY, {
    cx: -420.4,
    cz: 661.2,
    length: 102.0,
    width: 3.85,
    yaw: YAW_NS,
    eaveH: 3.05,
    ridgeH: 4.35,
    stemH: 0.95,
    baySeed: 10,
    gableEnds: false,
    sideVents: false,
    growGlow: true,
    doubleDoorEnds: [],
  });

  // 6 parallel E-W pitched-roof glass greenhouse bay rows (west & east of N-S spine, plus NW annex)
  const ewBays = [
    // NW twin-bay annex & first west wing
    { cx: -464.4, cz: 615.6, length: 17.6, width: 9.2, seed: 11, doors: [-1] },
    { cx: -464.6, cz: 625.0, length: 17.6, width: 9.2, seed: 12, doors: [-1] },
    { cx: -438.6, cz: 618.4, length: 33.4, width: 7.6, seed: 13, doors: [-1] },
    { cx: -438.6, cz: 626.2, length: 33.4, width: 7.6, seed: 14, doors: [-1] },
    // West comb greenhouse wings 2..6 (white-framed double service doors on west ends!)
    { cx: -439.1, cz: 636.6, length: 33.4, width: 10.6, seed: 15, doors: [-1] },
    { cx: -439.1, cz: 651.9, length: 33.6, width: 10.6, seed: 16, doors: [-1] },
    { cx: -439.3, cz: 667.4, length: 33.8, width: 10.6, seed: 17, doors: [-1] },
    { cx: -439.6, cz: 682.7, length: 33.6, width: 10.6, seed: 18, doors: [-1] },
    { cx: -440.0, cz: 697.8, length: 33.4, width: 10.6, seed: 19, doors: [-1] },
    // East comb greenhouse wings 1..6 (facing pedestrian walkway)
    { cx: -400.4, cz: 622.0, length: 32.2, width: 10.4, seed: 20, doors: [1] },
    { cx: -401.2, cz: 637.2, length: 33.0, width: 10.4, seed: 21, doors: [1] },
    { cx: -401.5, cz: 652.5, length: 33.0, width: 10.4, seed: 22, doors: [1] },
    { cx: -401.4, cz: 668.0, length: 33.6, width: 10.6, seed: 23, doors: [1] },
    { cx: -401.7, cz: 683.2, length: 33.6, width: 10.8, seed: 24, doors: [1] },
    { cx: -401.8, cz: 698.3, length: 33.6, width: 10.8, seed: 25, doors: [1] },
  ];

  for (const bay of ewBays) {
    addGreenhouseBay(m, glow, world, refY, {
      cx: bay.cx,
      cz: bay.cz,
      length: bay.length,
      width: bay.width,
      yaw: YAW_EW,
      eaveH: 2.90,
      ridgeH: 4.80,
      stemH: 0.95,
      baySeed: bay.seed,
      doubleDoorEnds: bay.doors,
    });
  }

  // Taller 6-bay N-S ridge-and-furrow southern conservatory (x: -461.1..-400.1, z: 712.2..736.4)
  // 2 south bays fitted with subtle translucent white shaded glazing panels
  const southConservatoryBays = [
    { cx: -456.0, cz: 724.1, seed: 26, shadedWhite: false },
    { cx: -445.8, cz: 724.2, seed: 27, shadedWhite: false },
    { cx: -435.7, cz: 724.3, seed: 28, shadedWhite: false },
    { cx: -425.5, cz: 724.5, seed: 29, shadedWhite: false },
    { cx: -415.4, cz: 724.6, seed: 30, shadedWhite: true },
    { cx: -405.2, cz: 724.7, seed: 31, shadedWhite: true },
  ];
  for (const sb of southConservatoryBays) {
    addGreenhouseBay(m, glow, world, refY, {
      cx: sb.cx,
      cz: sb.cz,
      length: 23.6,
      width: 9.9,
      yaw: YAW_NS,
      eaveH: 3.45,
      ridgeH: 5.75,
      stemH: 0.95,
      baySeed: sb.seed,
      shadedWhite: sb.shadedWhite,
      doubleDoorEnds: [-1],
    });
  }

  // Small brick mechanical shed on the west tip of W4 (matching OSM vertices -463.3..-458.9, 663.7..673.0)
  const shedY = gy(-461.1, 668.4);
  m.box(4.2, 4.4, 9.0, -461.1, shedY + 1.0, 668.4, P.brickDeep, 1, YAW_EW);
  m.box(4.4, 0.16, 9.2, -461.1, shedY + 3.24, 668.4, P.limestone, 3, YAW_EW);

  // Exterior horticultural propagation cold-frame benches in courtyards between East comb wings
  for (const cz of [629.5, 644.8, 660.2, 675.5, 690.7]) {
    for (const cx of [-408.0, -394.0]) {
      const gY = gy(cx, cz);
      m.box(6.4, 0.56, 1.35, cx, gY + 0.28, cz, P.cmuTanDark, 4, YAW_EW);
      m.box(6.1, 0.22, 1.12, cx, gY + 0.64, cz, P.botanicalMid, 0, YAW_EW);
      m.box(5.6, 0.16, 0.86, cx, gY + 0.80, cz, P.botanicalBright, 0, YAW_EW);
    }
  }
}

// ============================================================================
// PUBLIC BUILDER ENTRYPOINT
// ============================================================================
export function buildLillyHall(scene, world, material) {
  if (!scene || !world || !Array.isArray(world.buildings)) {
    return { update() {}, dispose() {} };
  }

  const lookup = new Map(world.buildings.map((item) => [item.id, item]));
  const lilly = lookup.get(LILLY_HALL_ID);
  const plantSoils = lookup.get(LILLY_PLANT_SOILS_ID);
  const ranges = lookup.get(LILLY_RANGES_ID);
  const greenhouse = lookup.get(LILLY_GREENHOUSE_ID);

  if (!lilly && !plantSoils && !ranges && !greenhouse) {
    return { update() {}, dispose() {} };
  }

  const refY = lilly?.y ?? plantSoils?.y ?? ranges?.y ?? greenhouse?.y ?? 0;
  const group = new T.Group();
  group.name = 'Lilly Hall & Greenhouses';
  group.position.set(0, refY, 0);

  const m = makeBatch();
  const glow = makeGlowBatch();
  const signSpecs = [];

  if (lilly) {
    buildLillyHallMain(m, glow, lilly, world, refY, signSpecs);
    buildFrontPlaza(m, glow, world, refY, signSpecs);
  }
  if (plantSoils) {
    buildPlantSoilsLab(m, plantSoils, world, refY);
  }
  if (ranges) {
    buildLifeScienceRanges(m, glow, ranges, world, refY);
  }
  if (greenhouse) {
    buildLillyGreenhouses(m, glow, world, refY);
  }

  const disposables = [];
  const glowMaterials = [];

  // 1. Single merged finish-material mesh for all 4 buildings + greenhouse bays + front plaza
  const staticMesh = m.build(material, 'Lilly Hall & Greenhouses Architecture', true);
  if (staticMesh) {
    group.add(staticMesh);
    disposables.push(staticMesh.geometry);
  }

  // 2. Single merged emissive glow mesh for pier wall sconces, twin-lantern lamps, and greenhouse grow-lights
  const glowMat = new T.MeshStandardMaterial({
    vertexColors: true,
    emissive: new T.Color('#ffd98a'),
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.04,
  });
  const glowMesh = glow.build(glowMat, 'Lilly Hall & Greenhouses Glow');
  if (glowMesh) {
    group.add(glowMesh);
    disposables.push(glowMesh.geometry, glowMat);
    glowMaterials.push({ mat: glowMat, day: 0.18, night: 1.95 });
  } else {
    glowMat.dispose();
  }

  // 3. Up to 2 small CanvasTexture signs (recessed vestibule transom sign + NE walkway post sign)
  for (const spec of signSpecs) {
    const sign = createSignMesh(spec.name, spec.cfg, spec.x, spec.y, spec.z, spec.w, spec.h, spec.yaw);
    if (sign) {
      group.add(sign.mesh);
      disposables.push(sign.geo, sign.mat, sign.map);
      glowMaterials.push({ mat: sign.mat, day: spec.cfg.emissiveDay ?? 0.20, night: 0.92 });
    }
  }

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);

  let lastEvening = -1;

  function update(cameraOrEvening, tier = 1, evening) {
    if (cameraOrEvening && typeof cameraOrEvening === 'object' && cameraOrEvening.position) {
      const maxDist = tier === 0 ? 290 : tier === 1 ? 370 : 520;
      const dx = cameraOrEvening.position.x + 385;
      const dz = cameraOrEvening.position.z - 620;
      group.visible = dx * dx + dz * dz < maxDist * maxDist;
    }
    const ev =
      typeof evening === 'number'
        ? evening
        : typeof cameraOrEvening === 'number'
          ? cameraOrEvening
          : (world.evening?.value ?? 0);
    if (Math.abs(ev - lastEvening) < 0.012) return;
    lastEvening = ev;
    const dusk = T.MathUtils.smoothstep(ev, 0.18, 0.72);
    for (const item of glowMaterials) {
      item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
    }
  }

  function dispose() {
    scene.remove(group);
    for (const d of disposables) d.dispose();
    disposables.length = 0;
    glowMaterials.length = 0;
  }

  return { update, dispose };
}
