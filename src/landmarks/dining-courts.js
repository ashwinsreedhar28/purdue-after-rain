import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue University Dining Courts — photo-real, dimension-accurate landmarks:
// - Wiley Dining Court (184280688): 1-story lodge-like brick & glass marketplace
//   (fixing erroneous 17.9m 5.5-story height -> authentic 5.9m eaves / 9.8m clerestory peak)
// - Fred & Mary Ford Dining Court (283275005): 2-story contemporary brick & sweeping curved
//   floor-to-ceiling French-window dining atrium along Stadium Ave & Russell St (9.4m eaves / 10.8m roof)
// - Windsor Dining Court pavilion overlay on Windsor Halls (128488698) NW courtyard wing (-610, 179.1)
// (Earhart Dining Court & Hillenbrand Dining Court are integrated as true ground/2-story
//  glass dining pavilions inside src/landmarks/residence-halls.js!)

export const WILEY_DINING_ID = 184280688;
export const FORD_DINING_ID = 283275005;
const WINDSOR_ID = 128488698;

export const diningCourtIds = [
  WILEY_DINING_ID,
  FORD_DINING_ID,
];

export const diningCourtHeights = {
  [WILEY_DINING_ID]: 10.65,
  [FORD_DINING_ID]: 10.95,
};

// Map fast-travel destinations for all 5 Purdue Dining Courts
// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const diningCourtLandmarks = [
  [
    'Wiley Dining Court',
    'Wiley Dining Court (WDCT)',
    -590.2,
    7.6,
    [-642.0, 8.5, 0.06],
    '498 N. Martin Jischke Dr.',
    [-636.0, 8.5],
    [-610.0, 8.5],
  ],
  [
    'Ford Dining Court',
    'Ford Dining Court',
    -494.9,
    -388.0,
    [-532.0, -356.0, 0.08],
    '1100 W. Stadium Ave.',
    [-520.0, -365.0],
    [-495.0, -380.0],
  ],
  [
    'Windsor Dining Court',
    'Windsor Dining Court',
    -610.0,
    179.1,
    [-630.0, 156.0, 0.08],
    '205 N. Russell St.',
    [-623.0, 164.0],
    [-615.0, 173.0],
  ],
  [
    'Earhart Dining Court',
    'Earhart Dining Court',
    -945.5,
    330.0,
    [-945.5, 362.0, 0.07],
    '1275 First St.',
    [-945.5, 348.0],
    [-945.5, 326.0],
  ],
  [
    'Hillenbrand Dining Court',
    'Hillenbrand Dining Court',
    -1118.0,
    244.0,
    [-1156.0, 266.0, 0.08],
    '1301 Third St.',
    [-1142.0, 255.0],
    [-1118.0, 238.0],
  ],
];

const P = {
  wileyBrick: '#8f5243',
  wileyBrickDeep: '#794437',
  fordBrick: '#84463a',
  fordBrickDeep: '#6f3a30',
  windsorBrick: '#8e5446',
  stoneLight: '#d5ccb9',
  stoneMid: '#bfb5a1',
  stoneShade: '#a49a87',
  bronzeDark: '#2b2d31',
  bronzeMid: '#43464c',
  roofMetal: '#484d54',
  roofMetalLight: '#5a6068',
  goldAccent: '#cfa85c',
  glassWarmA: '#e4ae58',
  glassWarmB: '#eec374',
  glassCoolA: '#4c6574',
  glassCoolB: '#5c7889',
};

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

function makeBatch(ox, oz) {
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
  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function quad(w, h, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function extrudeRing(ring, base, height, color, finish = 0, holes = []) {
    if (!ring || ring.length < 3 || height <= 0.01) return;
    const path = (pts) => pts.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz)));
    const shape = new T.Shape(path(ring));
    if (holes.length) shape.holes = holes.map((h) => new T.Path(path(h)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, base, 0);
    add(g, color, finish);
  }
  function gableRoof(w, rise, d, x, y, z, color, finish = 2, yaw = 0) {
    const shape = new T.Shape([
      new T.Vector2(-w * 0.5, 0),
      new T.Vector2(w * 0.5, 0),
      new T.Vector2(0, rise),
    ]);
    const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false })
      .translate(0, 0, -d * 0.5);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function wallFrame(lx, lz, nx, nz) {
    const angle = Math.atan2(nx, nz);
    const ux = nz;
    const uz = -nx;
    return {
      angle,
      box(w, h, d, u, y, out, color, finish = 0) {
        box(w, h, d, lx + u * ux + out * nx, y, lz + u * uz + out * nz, color, finish, angle);
      },
      quad(w, h, u, y, out, color, finish = 0) {
        quad(w, h, lx + u * ux + out * nx, y, lz + u * uz + out * nz, color, finish, angle);
      },
      worldPoint(u, out) {
        return [lx + u * ux + out * nx, lz + u * uz + out * nz];
      },
    };
  }
  function build(material, name, castShadow = true) {
    const geo = mergeGeometries(parts);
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
  return { add, box, quad, extrudeRing, gableRoof, wallFrame, build };
}

function visitEdges(m, b, minSpan, cb) {
  const ring = b.ring;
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
    if (pointInRing(mx + nx * 0.2, mz + nz * 0.2, ring)) {
      nx = -nx;
      nz = -nz;
    }
    const wall = m.wallFrame(mx - b.x, mz - b.z, nx, nz);
    cb(wall, { i, ax, az, bx, bz, mx, mz, span, nx, nz });
  }
}

function buildSignMesh(b, name, cfg, placements) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = cfg.width || 1024;
  canvas.height = cfg.height || 144;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (cfg.border) {
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  }
  ctx.fillStyle = cfg.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = cfg.font;
  const mainY = cfg.sub ? canvas.height * 0.40 : canvas.height * 0.52;
  ctx.fillText(cfg.title, canvas.width * 0.5, mainY, canvas.width - 56);
  if (cfg.sub) {
    ctx.fillStyle = cfg.subColor || cfg.fg;
    ctx.font = cfg.subFont || '600 22px system-ui, sans-serif';
    ctx.fillText(cfg.sub, canvas.width * 0.5, canvas.height * 0.75, canvas.width - 64);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: cfg.roughness ?? 0.56,
    metalness: cfg.metalness ?? 0.22,
  });
  const parts = [];
  for (const p of placements) {
    const plane = new T.PlaneGeometry(p.w, p.h)
      .rotateY(p.angle)
      .translate(p.x - b.x, p.y, p.z - b.z);
    parts.push(plane);
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  const mesh = new T.Mesh(merged, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// ============================================================================
// 1. WILEY DINING COURT (184280688)
//    Single-story lodge-style brick & soaring glass marketplace (5.9m eaves, 9.8m clerestory peak)
// ============================================================================
function buildWileyDiningCourt(scene, b, material) {
  const group = new T.Group();
  group.name = 'Wiley Dining Court';
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthTop = 1.25;
  const eaveY = 5.95;

  // 1-story limestone plinth + warm Purdue red-brick body strictly stacked (zero Z-fighting)
  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3);
  m.extrudeRing(b.ring, plinthTop, eaveY - plinthTop, P.wileyBrick, 1);
  // Crisp dark standing-seam low roof deck
  m.extrudeRing(b.ring, eaveY, 0.28, P.roofMetal, 2);

  // Raised central marketplace clerestory monitor running E-W + pitched lodge gable roof (peak = 9.8m)
  const monX = -596.0 - b.x;
  const monZ = 7.6 - b.z;
  const monW = 48.0;
  const monD = 20.5;
  // Clerestory wall core (y = 6.23 .. 8.20)
  m.box(monW, 1.98, monD, monX, 7.22, monZ, P.wileyBrickDeep, 1);
  m.box(monW + 0.5, 0.24, monD + 0.5, monX, 6.28, monZ, P.stoneLight, 3);
  // Continuous glowing clerestory ribbon windows along north, south & west sides of the monitor
  for (const sz of [-1, 1]) {
    const faceZ = monZ + sz * (monD * 0.5 + 0.06);
    const yaw = sz > 0 ? 0 : Math.PI;
    m.quad(monW - 3.0, 1.15, monX, 7.26, faceZ, P.glassWarmB, 5, yaw);
    for (let u = -20; u <= 20; u += 4.0) {
      m.box(0.28, 1.38, 0.22, monX + u, 7.26, faceZ, P.bronzeDark, 0);
    }
  }
  m.quad(monD - 3.0, 1.15, monX - monW * 0.5 - 0.06, 7.26, monZ, P.glassWarmA, 5, -Math.PI * 0.5);
  // Pitched dark-metal lodge roof crowning the central clerestory (8.20 -> 10.65m matching official 35ft!)
  m.gableRoof(monD + 2.4, 2.45, monW + 2.2, monX, 8.20, monZ, P.roofMetalLight, 2, Math.PI * 0.5);
  m.box(monW + 2.4, 0.16, 0.36, monX, 10.65, monZ, P.bronzeDark, 0);

  // Cross-gable skylight lantern ridges over the north & south main dining entry pavilions
  m.box(16.8, 1.55, 36.0, -598.5 - b.x, 7.00, 7.6 - b.z, P.wileyBrickDeep, 1);
  m.gableRoof(18.6, 2.15, 38.4, -598.5 - b.x, 7.78, 7.6 - b.z, P.roofMetal, 2, 0);

  // East back-of-house mechanical roof screen (over kitchen/service end x = -568..-555)
  m.box(13.0, 1.35, 19.0, -562.5 - b.x, 6.90, 7.6 - b.z, P.bronzeMid, 2);

  const signPlacements = [];

  visitEdges(m, b, 2.4, (wall, e) => {
    const { span, mx, mz, nx, nz } = e;
    const isEastService = mx > -556.0 && nx > 0.7;
    const isNorthMainEntry = nz < -0.85 && mz < -13.5 && span >= 12.0;
    const isSouthMainEntry = nz > 0.85 && mz > 28.5 && span >= 12.0;
    const isWestCurvedBay = mx < -615.0 && nx < -0.35;

    // Indiana limestone water-table sill & deep cantilevered dark-bronze eaves with underside soffit
    wall.box(span + 0.14, 0.22, 0.26, 0, plinthTop + 0.04, 0.08, P.stoneLight, 3);
    wall.box(span + 0.34, 0.28, 0.42, 0, eaveY - 0.14, 0.16, P.stoneLight, 3);
    wall.box(span + 0.92, 0.30, 1.05, 0, eaveY + 0.14, 0.44, P.bronzeDark, 0);
    if (!isEastService) {
      wall.box(span + 0.50, 0.06, 0.65, 0, eaveY - 0.02, 0.44, P.glassWarmB, 5);
    }

    // North & South main entrance porticos (facing Wiley Hall & 3rd St / CoRec walkway)
    if (isNorthMainEntry || isSouthMainEntry) {
      // Limestone entrance piers + sweeping double-height glass foyer
      for (const sx of [-6.4, -3.2, 3.2, 6.4]) {
        wall.box(0.76, eaveY - 0.2, 0.62, sx, eaveY * 0.5, 0.26, P.stoneLight, 3);
      }
      wall.quad(5.8, 3.85, 0, 2.25, 0.12, P.glassWarmB, 5);
      for (const mu of [-1.8, 0, 1.8]) {
        wall.quad(0.09, 3.85, mu, 2.25, 0.15, P.bronzeDark, 0);
      }
      wall.quad(5.8, 0.09, 0, 2.85, 0.15, P.bronzeDark, 0);
      // Flanking large dining hall windows
      for (const sx of [-4.8, 4.8]) {
        wall.quad(2.4, 3.65, sx, 3.25, 0.10, P.glassWarmA, 5);
        wall.quad(0.08, 3.65, sx, 3.25, 0.13, P.bronzeDark, 0);
      }
      // Projecting lodge entrance portico canopy + limestone sign fascia
      wall.box(9.6, 0.48, 3.2, 0, 4.35, 1.65, P.bronzeDark, 0);
      wall.box(9.8, 0.10, 3.3, 0, 4.62, 1.68, P.goldAccent, 0);
      wall.box(8.4, 0.06, 2.4, 0, 4.08, 1.62, P.glassWarmB, 5);
      for (const sx of [-4.2, 4.2]) {
        wall.box(0.42, 4.15, 0.42, sx, 2.08, 2.95, P.stoneLight, 3);
      }
      wall.box(10.2, 0.34, 2.8, 0, 0.05, 1.4, P.stoneMid, 3);

      const [px, pz] = wall.worldPoint(0, 3.32);
      signPlacements.push({ x: px + b.x, y: 4.36, z: pz + b.z, w: 8.6, h: 0.56, angle: wall.angle });
      return;
    }

    // East service/kitchen end: quiet brick masonry with high clerestory vents
    if (isEastService) {
      if (span >= 8.0) {
        wall.box(span - 4.0, 2.8, 0.24, 0, 1.6, 0.08, P.bronzeMid, 0);
      }
      return;
    }

    // Expansive single-story lodge dining hall windows along curved west bay & side wings
    const bayStep = isWestCurvedBay ? 3.8 : 4.4;
    const bays = Math.max(1, Math.floor((span - 0.8) / bayStep));
    const pitch = (span - 0.6) / bays;
    for (let bi = 0; bi < bays; bi++) {
      const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
      const ww = Math.max(1.5, pitch - 0.86);
      const warm = isWestCurvedBay || (e.i + bi) % 3 !== 0;
      wall.quad(ww, 3.65, u, 3.35, 0.09, warm ? P.glassWarmA : P.glassCoolB, warm ? 5 : 6);
      wall.quad(0.08, 3.65, u, 3.35, 0.12, P.bronzeDark, 0);
      wall.quad(ww, 0.08, u, 4.15, 0.12, P.bronzeDark, 0);
      wall.box(ww + 0.22, 0.16, 0.24, u, 1.48, 0.11, P.stoneLight, 3);
      // Limestone structural pier between window bays
      if (bi < bays - 1) {
        wall.box(0.56, eaveY - plinthTop - 0.2, 0.36, u + pitch * 0.5, (eaveY + plinthTop) * 0.5, 0.14, P.stoneMid, 3);
      }
    }
    // West bay facade sign facing Martin Jischke Dr / CoRec
    if (isWestCurvedBay && span >= 7.5 && Math.abs(mz - 8.5) < 6.5) {
      const [px, pz] = wall.worldPoint(0, 0.96);
      signPlacements.push({ x: px + b.x, y: eaveY + 0.14, z: pz + b.z, w: 6.8, h: 0.48, angle: wall.angle });
    }
  });

  group.add(m.build(material, 'Wiley Dining Court Structure', true));
  const signs = buildSignMesh(
    b,
    'Wiley Dining Court signage',
    {
      width: 1024,
      height: 128,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 48px Georgia, serif',
      title: 'WILEY DINING COURT',
      sub: 'PURDUE UNIVERSITY DINING & CULINARY',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    signPlacements,
  );
  if (signs) group.add(signs);
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 460 };
}

// ============================================================================
// 2. FRED & MARY FORD DINING COURT (283275005)
//    2-story contemporary brick & sweeping curved French-window glass dining atrium
//    at Stadium Ave & Russell St (9.4m eaves, 10.8m cantilevered roof canopy)
// ============================================================================
function buildFordDiningCourt(scene, b, material) {
  const group = new T.Group();
  group.name = 'Ford Dining Court';
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.8;
  const plinthTop = 1.15;
  const wallTop = 9.35;

  // 2-story Bedford limestone base + rich dark-red Purdue brick massing
  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3);
  m.extrudeRing(b.ring, plinthTop, wallTop - plinthTop, P.fordBrick, 1);
  // Roof deck + raised central dining skylight clerestory monitor (top = 10.95m matching official 36ft!)
  m.extrudeRing(b.ring, wallTop, 0.30, P.roofMetal, 2);
  m.box(20.0, 1.25, 48.0, -492.5 - b.x, wallTop + 0.92, -392.0 - b.z, P.bronzeMid, 2);
  m.box(21.2, 0.22, 49.4, -492.5 - b.x, wallTop + 1.56, -392.0 - b.z, P.roofMetalLight, 2);

  const signPlacements = [];

  visitEdges(m, b, 3.0, (wall, e) => {
    const { span, mx, mz, nx, nz } = e;
    // Sweeping curved west/southwest dining atrium arc facing Russell St & Stadium Ave!
    const isCurvedAtrium = nx < -0.5 && mz > -403.0;
    // Angled southwest Stadium Ave main entrance face (-496.2,-338.8 -> -478.9,-349.4)
    const isMainSwEntry = nz > 0.7 && mz > -352.0 && span >= 14.0;
    const isNorthService = nz < -0.8 && mz < -430.0;

    // Continuous Indiana limestone plinth cap, 2nd-floor spandrel belt & sweeping cantilevered roof canopy
    wall.box(span + 0.16, 0.22, 0.28, 0, plinthTop + 0.04, 0.08, P.stoneLight, 3);
    wall.box(span + 0.18, 0.36, 0.34, 0, 5.15, 0.12, P.stoneLight, 3);
    wall.box(span + 0.32, 0.36, 0.44, 0, wallTop - 0.16, 0.18, P.stoneLight, 3);

    const overhang = isCurvedAtrium || isMainSwEntry ? 1.38 : 0.78;
    wall.box(span + 0.85, 0.34, overhang, 0, wallTop + 0.24, overhang * 0.46, P.bronzeDark, 0);
    wall.box(span + 0.92, 0.12, overhang + 0.08, 0, wallTop + 0.44, overhang * 0.48, P.goldAccent, 0);
    if (isCurvedAtrium || isMainSwEntry) {
      wall.box(span + 0.35, 0.06, overhang * 0.72, 0, wallTop + 0.04, overhang * 0.46, P.glassWarmB, 5);
    }

    // 1. Grand Angled Southwest Entrance Pavilion (Stadium Ave & Russell St corner)
    if (isMainSwEntry) {
      // Bold brick-and-limestone entrance piers + soaring 2-story glass foyer
      for (const sx of [-7.8, -3.9, 3.9, 7.8]) {
        wall.box(0.84, wallTop - 0.2, 0.72, sx, wallTop * 0.5, 0.30, P.stoneLight, 3);
      }
      wall.quad(7.2, 7.6, 0, 4.9, 0.12, P.glassWarmB, 5);
      for (const mu of [-2.4, 0, 2.4]) {
        wall.quad(0.09, 7.6, mu, 4.9, 0.16, P.bronzeDark, 0);
      }
      wall.box(7.4, 0.34, 0.28, 0, 5.15, 0.18, P.bronzeDark, 0);
      // Flanking 2-story French dining windows
      for (const sx of [-5.85, 5.85]) {
        wall.quad(3.0, 3.6, sx, 3.15, 0.10, P.glassWarmA, 5);
        wall.quad(3.0, 3.4, sx, 7.25, 0.10, P.glassWarmB, 5);
        wall.quad(0.08, 7.6, sx, 5.15, 0.14, P.bronzeDark, 0);
      }
      // Cantilevered dark-bronze entrance canopy projecting over Stadium Ave plaza
      wall.box(10.6, 0.48, 3.4, 0, 4.35, 1.75, P.bronzeDark, 0);
      wall.box(10.8, 0.10, 3.5, 0, 4.62, 1.78, P.goldAccent, 0);
      wall.box(9.2, 0.06, 2.5, 0, 4.08, 1.72, P.glassWarmB, 5);
      for (const sx of [-4.6, 4.6]) {
        wall.box(0.42, 4.15, 0.42, sx, 2.08, 3.15, P.stoneLight, 3);
      }
      wall.box(11.4, 0.42, 3.2, 0, 0.05, 1.6, P.stoneMid, 3);

      const [px, pz] = wall.worldPoint(0, 3.50);
      signPlacements.push({ x: px + b.x, y: 4.36, z: pz + b.z, w: 9.2, h: 0.56, angle: wall.angle });
      return;
    }

    // 2. Signature Sweeping Curved 2-Story Floor-to-Ceiling Glass Dining Atrium
    if (isCurvedAtrium) {
      const bays = Math.max(1, Math.round(span / 4.2));
      const pitch = span / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const ww = Math.max(1.8, pitch - 0.85);
        // Tall 1st-floor & 2nd-floor French dining curtain wall bays (warm glowing lantern at dusk!)
        wall.quad(ww, 3.65, u, 3.12, 0.10, P.glassWarmA, 5);
        wall.quad(ww, 3.55, u, 7.28, 0.10, (bi + e.i) % 3 === 0 ? P.glassCoolB : P.glassWarmB, (bi + e.i) % 3 === 0 ? 6 : 5);
        // Fine dark-bronze vertical mullions
        wall.quad(0.08, 7.7, u, 5.15, 0.14, P.bronzeDark, 0);
        wall.quad(0.07, 7.7, u - ww * 0.28, 5.15, 0.14, P.bronzeDark, 0);
        wall.quad(0.07, 7.7, u + ww * 0.28, 5.15, 0.14, P.bronzeDark, 0);
        // Projecting brick & limestone structural pier framing each curved bay
        wall.box(0.72, wallTop - plinthTop, 0.54, u + pitch * 0.5, (wallTop + plinthTop) * 0.5, 0.22, P.fordBrickDeep, 1);
        wall.box(0.82, 0.26, 0.62, u + pitch * 0.5, 5.15, 0.24, P.stoneLight, 3);
      }
      // Secondary corner sign mounted cleanly on the sweeping cornice facing Russell St
      if (span >= 14.0 && mz > -388.0 && mz < -364.0) {
        const [px, pz] = wall.worldPoint(0, overhang * 0.98);
        signPlacements.push({ x: px + b.x, y: wallTop + 0.24, z: pz + b.z, w: 8.8, h: 0.50, angle: wall.angle });
      }
      return;
    }

    // 3. East (Cary Quad side) & North dining/service elevations
    if (isNorthService) return;
    const bays = Math.max(1, Math.floor((span - 1.2) / 5.2));
    const pitch = (span - 1.0) / bays;
    for (let bi = 0; bi < bays; bi++) {
      const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
      const ww = Math.min(3.4, pitch - 1.2);
      const warm1 = (e.i + bi) % 2 === 0;
      const warm2 = (e.i + bi) % 3 !== 0;
      wall.quad(ww, 3.1, u, 3.2, 0.09, warm1 ? P.glassWarmA : P.glassCoolA, warm1 ? 5 : 6);
      wall.quad(ww, 2.9, u, 7.2, 0.09, warm2 ? P.glassWarmB : P.glassCoolB, warm2 ? 5 : 6);
      wall.quad(0.08, 6.9, u, 5.2, 0.12, P.bronzeDark, 0);
    }
  });

  group.add(m.build(material, 'Ford Dining Court Structure', true));
  const signs = buildSignMesh(
    b,
    'Ford Dining Court signage',
    {
      width: 1024,
      height: 128,
      bg: '#24262b',
      border: '#cfa85c',
      fg: '#f4ebd8',
      font: '700 48px Georgia, serif',
      title: 'FORD DINING COURT',
      sub: 'FRED & MARY FORD · PURDUE DINING',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    signPlacements,
  );
  if (signs) group.add(signs);
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 480 };
}

// ============================================================================
// 3. WINDSOR DINING COURT PAVILION OVERLAY (on Windsor Halls 128488698)
//    Authentic Tudor/Jacobean arched entrance & warm dining hall bay at (-610, 179.1)
// ============================================================================
function buildWindsorDiningOverlay(scene, b, material) {
  if (!b) return null;
  const group = new T.Group();
  group.name = 'Windsor Dining Court';
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);

  // Locate the real NW dining facade edge e21: (-611.3, 166.7) -> (-622.1, 177.6)
  // and adjacent e19: (-598.3, 161.4) -> (-607.5, 170.3)
  const signPlacements = [];
  visitEdges(m, b, 10.0, (wall, e) => {
    const { mx, mz, span } = e;
    const isMainDiningFace = Math.hypot(mx + 616.7, mz - 172.1) < 4.0 && span > 12.0;
    const isEastDiningBay = Math.hypot(mx + 602.9, mz - 165.9) < 4.0 && span > 10.0;
    if (!isMainDiningFace && !isEastDiningBay) return;

    if (isMainDiningFace) {
      // Limestone Tudor dining entrance vestibule projecting cleanly from the NW courtyard wing
      wall.box(7.8, 4.9, 1.35, 0, 2.45, 0.72, P.stoneLight, 3);
      wall.box(8.2, 0.34, 1.65, 0, 5.02, 0.80, P.stoneLight, 3);
      // Crenellated Tudor stone merlons crowning the dining portico
      for (const cx of [-3.3, -1.65, 0, 1.65, 3.3]) {
        wall.box(1.05, 0.56, 0.42, cx, 5.45, 1.32, P.stoneMid, 3);
      }
      // Warm arched dining foyer glazing & oak-bronze doors
      wall.quad(5.4, 3.35, 0, 2.15, 1.44, P.glassWarmB, 5);
      for (const mu of [-1.8, 0, 1.8]) {
        wall.quad(0.11, 3.35, mu, 2.15, 1.48, P.bronzeDark, 0);
      }
      wall.quad(5.4, 0.11, 0, 2.95, 1.48, P.bronzeDark, 0);
      // Grounded limestone entry steps & dining terrace landing
      wall.box(9.6, 0.44, 2.6, 0, 0.08, 1.9, P.stoneMid, 3);
      // Flanking tall warm-lit dining hall windows on either side of the portico
      for (const sx of [-5.5, 5.5]) {
        wall.box(2.5, 3.4, 0.32, sx, 2.8, 0.18, P.stoneLight, 3);
        wall.quad(2.0, 2.9, sx, 2.8, 0.37, P.glassWarmA, 5);
        wall.quad(0.08, 2.9, sx, 2.8, 0.40, P.bronzeDark, 0);
      }
      const [px, pz] = wall.worldPoint(0, 1.66);
      signPlacements.push({ x: px + b.x, y: 4.98, z: pz + b.z, w: 7.4, h: 0.52, angle: wall.angle });
    } else if (isEastDiningBay) {
      // Three tall Tudor leaded-glass dining-room bay windows glowing warm amber along the dining wing
      for (const sx of [-3.6, 0, 3.6]) {
        wall.box(2.45, 3.55, 0.36, sx, 2.85, 0.20, P.stoneLight, 3);
        wall.quad(1.95, 3.05, sx, 2.85, 0.41, P.glassWarmB, 5);
        wall.quad(0.08, 3.05, sx, 2.85, 0.44, P.bronzeDark, 0);
        wall.quad(1.95, 0.08, sx, 3.45, 0.44, P.bronzeDark, 0);
      }
    }
  });

  if (!signPlacements.length) return null;
  group.add(m.build(material, 'Windsor Dining Court Pavilion', true));
  const signs = buildSignMesh(
    b,
    'Windsor Dining Court signage',
    {
      width: 1024,
      height: 128,
      bg: '#2c2520',
      border: '#cfa85c',
      fg: '#f2e6cf',
      font: '700 44px Georgia, serif',
      title: 'WINDSOR DINING COURT',
      sub: 'WINDSOR HALLS · EST. 1934',
      subColor: '#d9c8a2',
      subFont: '600 18px system-ui, sans-serif',
    },
    signPlacements,
  );
  if (signs) group.add(signs);
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: -612.0, z: 174.0, radius: 420 };
}

export function buildDiningCourts(scene, world, material) {
  if (!scene || !world || !Array.isArray(world.buildings)) return () => {};
  const lookup = new Map(world.buildings.map((item) => [item.id, item]));
  const clusters = [];
  const wiley = lookup.get(WILEY_DINING_ID);
  if (wiley) clusters.push(buildWileyDiningCourt(scene, wiley, material));
  const ford = lookup.get(FORD_DINING_ID);
  if (ford) clusters.push(buildFordDiningCourt(scene, ford, material));
  const windsor = lookup.get(WINDSOR_ID);
  if (windsor) {
    const ov = buildWindsorDiningOverlay(scene, windsor, material);
    if (ov) clusters.push(ov);
  }

  let lastX = Infinity;
  let lastZ = Infinity;
  let lastTier = -1;

  return function updateDiningCourts(camera, tier = 1) {
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 14) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.56 : tier === 1 ? 0.72 : 1.30;
    for (const c of clusters) {
      const r = c.radius * scale;
      const dx = c.x - x;
      const dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
