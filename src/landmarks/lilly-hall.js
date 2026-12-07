import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Lilly Hall of Life Sciences & Purdue Botanical Greenhouses complex:
// - Lilly Hall of Life Sciences (117396614): 15.8m mid-century Purdue red-brick & Indiana-limestone lab hall
//   with grand North Mitch Daniels Blvd entrance portico, illuminated signage, and landscaped front plaza
// - Life Science Plant and Soils Laboratory (117396596): 12.6m matching red-brick & limestone headhouse lab wing
// - Life Science Ranges (117396615): 5.6m brick service headhouse + 4 parallel pitched-glass greenhouse bays
// - Lilly Horticulture / Botany Greenhouses (587549840): 4.8m ridge-and-furrow pitched glass-and-white-aluminum
//   greenhouse comb wings, central glazed corridor spine, and southern 3-bay conservatory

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
  brick: '#8f4a3c',
  brickDeep: '#773b30',
  brickWarm: '#975041',
  limestone: '#cfc7b6',
  limestoneLight: '#dbd3c3',
  limestoneDark: '#b4ac9b',
  roofGravel: '#a9a49b',
  roofDark: '#474c54',
  metalBlack: '#23252a',
  steelMid: '#5d636b',
  oldGold: '#cfb991',
  whiteAlum: '#dde3e8',
  whiteAlumShade: '#c2cbd2',
  ghGlassCool: '#5c7d90',
  ghGlassWarm: '#e6ba6b',
  labGlassDark: '#364a59',
  labGlassWarm: '#e0ae5c',
  lobbyGlass: '#eac176',
  benchWood: '#8e5c36',
  botanicalDark: '#2c4f32',
  botanicalMid: '#3f6840',
  botanicalBright: '#4f7d49',
  mulch: '#3f3128',
  paver: '#b7b0a2',
  glowLamp: '#ffe6ad',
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
      box(w, h, d, u, y, out, color, finish = 0) {
        box(w, h, d, mx + u * ux + out * nx, y, mz + u * uz + out * nz, color, finish, angle);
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

  return { box, globe, build };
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
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, 512, 128);
  // Top & bottom Purdue Old Gold accent rules
  ctx.fillStyle = cfg.accent;
  ctx.fillRect(10, 8, 492, 4);
  ctx.fillRect(10, 116, 492, 4);
  if (cfg.border) {
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 500, 116);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = cfg.fg;
  ctx.font = cfg.titleFont;
  ctx.fillText(cfg.title, 256, cfg.sub ? 48 : 66, 476);
  if (cfg.sub) {
    ctx.fillStyle = cfg.subColor;
    ctx.font = cfg.subFont;
    ctx.fillText(cfg.sub, 256, 90, 480);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({
    map,
    emissive: new T.Color('#fff2d6'),
    emissiveMap: map,
    emissiveIntensity: 0.22,
    roughness: 0.52,
    metalness: 0.18,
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

// ============================================================================
// 1. LILLY HALL OF LIFE SCIENCES (117396614, 15.8m)
// ============================================================================
function buildLillyHallMain(m, glow, b, world, refY, signSpecs) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);
  const baseOffset = b.y - refY;
  const minLocalG = minRingGround(world, b.ring, b.y) - refY;
  const footBase = minLocalG - 1.8;
  const plinthTop = baseOffset + 1.18;
  const friezeBot = baseOffset + 14.92;
  const roofDeckY = baseOffset + 15.46;
  const parapetTop = baseOffset + 15.80;

  // Strictly stacked OSM footprint extrusions (zero Z-fighting)
  m.extrude(b.ring, footBase, plinthTop - footBase, P.limestone, 3, b.holes);
  m.extrude(b.ring, plinthTop, friezeBot - plinthTop, P.brick, 1, b.holes);
  m.extrude(b.ring, friezeBot, roofDeckY - friezeBot, P.limestone, 3, b.holes);
  // Subtle light-gravel TPO roof membrane sitting inside perimeter parapet
  m.extrude(b.ring, roofDeckY, 0.05, P.roofGravel, 4, b.holes);

  const floors = [
    baseOffset + 2.65,
    baseOffset + 6.05,
    baseOffset + 9.45,
    baseOffset + 12.85,
  ];

  // Facade articulation along every OSM edge
  visitEdges(m, b.ring, 2.2, (wall, e) => {
    const { mx, mz, span, nx, nz } = e;
    const isNorthPortico = span > 24 && span < 31 && nz < -0.9 && Math.abs(mx + 348.1) < 3.0 && Math.abs(mz - 540.0) < 2.0;
    const isRangesJoin = span < 4.0 && nz > 0.9 && Math.abs(mz - 648.8) < 1.2;

    // Perimeter parapet wall & crisp limestone coping on every edge
    wall.box(span + 0.16, parapetTop - roofDeckY, 0.42, 0, (parapetTop + roofDeckY) * 0.5, -0.14, P.limestone, 3);
    wall.box(span + 0.28, 0.14, 0.56, 0, parapetTop + 0.04, -0.10, P.limestoneLight, 3);

    if (isRangesJoin) return;

    // Continuous projecting limestone water-table sill, horizontal belt courses & cornice
    wall.box(span + 0.14, 0.18, 0.24, 0, plinthTop + 0.04, 0.08, P.limestoneLight, 3);
    wall.box(span + 0.12, 0.22, 0.22, 0, baseOffset + 4.48, 0.08, P.limestone, 3);
    wall.box(span + 0.12, 0.22, 0.22, 0, baseOffset + 11.28, 0.08, P.limestone, 3);
    wall.box(span + 0.20, 0.24, 0.30, 0, friezeBot + 0.12, 0.12, P.limestoneLight, 3);

    if (span < 5.5) return;

    // Vertical limestone pilasters & 4-story recessed lab windows
    const bayStep = 4.35;
    const numBays = Math.max(1, Math.floor((span - 1.6) / bayStep));
    const step = (span - 1.4) / numBays;
    const halfSpan = (numBays * step) * 0.5;

    // Pilasters between bays (and flanking corners)
    for (let k = 0; k <= numBays; k++) {
      const u = -halfSpan + k * step;
      const [wx, wz] = wall.worldPoint(u, 0);
      // Skip connector bridge join zone (587540581 at x = -421.1..-417.4, z ≈ 578.6)
      if (nz > 0.9 && mz > 577 && mz < 581 && wx > -421.6 && wx < -416.8) continue;
      if (isNorthPortico && Math.abs(u - 0.70) < 7.6) continue;
      wall.box(0.46, friezeBot - plinthTop, 0.24, u, (plinthTop + friezeBot) * 0.5, 0.10, P.limestone, 3);
    }

    // Multi-story recessed laboratory windows
    for (let k = 0; k < numBays; k++) {
      const u = -halfSpan + (k + 0.5) * step;
      const [wx, wz] = wall.worldPoint(u, 0);
      if (nz > 0.9 && mz > 577 && mz < 581 && wx > -421.8 && wx < -416.6) continue;
      const winW = Math.min(2.55, step - 1.15);
      if (winW < 1.1) continue;

      for (let f = 0; f < floors.length; f++) {
        // Leave central frontispiece open on the grand north portico edge
        if (isNorthPortico && Math.abs(u - 0.70) < 8.0) continue;
        // Skip ground-floor windows right at secondary entrance doors
        if (f === 0) {
          if (Math.hypot(wx + 442.1, wz - 543.6) < 2.6) continue;
          if (Math.hypot(wx + 442.5, wz - 576.1) < 2.6) continue;
          if (Math.hypot(wx + 312.2, wz - 552.2) < 2.6) continue;
          if (Math.hypot(wx + 364.5, wz - 635.3) < 2.6) continue;
        }
        const fy = floors[f];
        const winH = f === 0 ? 1.78 : 1.92;
        const h = hash01(wx * 0.31 + f * 7.1, wz * 0.29 + k * 3.7, 1.3);
        const warm = h < 0.62;
        const finishTag = warm
          ? 32 + Math.floor(h * 50) % 32
          : 64 + Math.floor(h * 73) % 32;
        const glassCol = warm ? P.labGlassWarm : P.labGlassDark;

        // Recessed dark brick spandrel reveal + limestone sill & lintel
        wall.box(winW + 0.18, winH + 0.16, 0.10, u, fy, 0.03, P.brickDeep, 1);
        wall.box(winW + 0.28, 0.16, 0.24, u, fy - winH * 0.5 - 0.08, 0.10, P.limestoneLight, 3);
        wall.box(winW + 0.24, 0.16, 0.20, u, fy + winH * 0.5 + 0.08, 0.09, P.limestone, 3);
        // Lab window glass pane
        wall.quad(winW, winH, u, fy, 0.10, glassCol, finishTag);
        // Mid-century matte-black vertical casement mullions & horizontal transom
        wall.quad(0.07, winH, u - winW * 0.17, fy, 0.125, P.metalBlack, 0);
        wall.quad(0.07, winH, u + winW * 0.17, fy, 0.125, P.metalBlack, 0);
        wall.quad(winW, 0.07, u, fy + winH * 0.20, 0.125, P.metalBlack, 0);
      }
    }

    // ------------------------------------------------------------------------
    // GRAND NORTH MITCH DANIELS BLVD ENTRANCE PORTICO (centered on e21)
    // ------------------------------------------------------------------------
    if (isNorthPortico) {
      // On north-facing e21 (ux = nz = -1.00), +0.70 shifts center west from -348.1 to -348.8 (exact OSM entrance walk!)
      const uC = 0.70;
      const [entX, entZ] = wall.worldPoint(uC, 0);
      const entryGroundY = gy(entX, entZ - 1.2);
      const bottomWalkY = gy(entX, entZ - 6.8);
      const terraceY = Math.max(entryGroundY, bottomWalkY) + 0.42;

      // 4-story dressed Indiana-limestone frontispiece piers framing the grand entrance bay
      for (const side of [-1, 1]) {
        wall.box(1.55, friezeBot - footBase, 0.62, uC + side * 6.55, (footBase + friezeBot) * 0.5, 0.28, P.limestone, 3);
        wall.box(1.75, 0.24, 0.72, uC + side * 6.55, friezeBot + 0.10, 0.32, P.limestoneLight, 3);
      }
      // Upper-story monumental atrium glazing bay above the entrance canopy (floors 2-4)
      const atrBot = baseOffset + 5.15;
      const atrTop = baseOffset + 14.35;
      const atrMid = (atrBot + atrTop) * 0.5;
      const atrH = atrTop - atrBot;
      wall.box(11.6, atrH + 0.4, 0.22, uC, atrMid, 0.10, P.limestoneDark, 3);
      for (let col = -2; col <= 2; col++) {
        const cu = uC + col * 2.15;
        for (let tier = 0; tier < 3; tier++) {
          const ty = baseOffset + 6.55 + tier * 3.10;
          const isLit = (col + tier) % 2 === 0;
          wall.quad(1.72, 2.52, cu, ty, 0.23, isLit ? P.labGlassWarm : P.labGlassDark, isLit ? 5 : 6);
        }
      }
      // Vertical limestone fins dividing the upper atrium glazing
      for (const fx of [-5.35, -3.22, -1.08, 1.08, 3.22, 5.35]) {
        wall.box(0.32, atrH + 0.18, 0.42, uC + fx, atrMid, 0.24, P.limestoneLight, 3);
      }
      // Horizontal dark spandrel bands across upper atrium
      for (const sy of [baseOffset + 8.10, baseOffset + 11.20]) {
        wall.box(11.4, 0.42, 0.30, uC, sy, 0.22, P.metalBlack, 0);
      }
      // Crowning limestone pediment block above the entrance frontispiece
      wall.box(14.8, 0.92, 0.68, uC, parapetTop + 0.40, 0.20, P.limestoneLight, 3);
      wall.box(15.2, 0.18, 0.80, uC, parapetTop + 0.90, 0.24, P.limestone, 3);

      // Recessed ground-floor glazed entrance vestibule & double glass doors
      const vestH = 3.95;
      const vestMidY = terraceY + vestH * 0.5;
      wall.box(11.4, vestH + 0.2, 0.34, uC, vestMidY, 0.12, P.metalBlack, 0);
      wall.quad(10.6, vestH - 0.15, uC, vestMidY, 0.31, P.lobbyGlass, 5);
      // Bronze door stiles, transom rail & 2 pairs of double doors with Purdue Old Gold push bars
      for (const du of [-5.3, -3.5, -1.75, 0, 1.75, 3.5, 5.3]) {
        wall.box(0.11, vestH, 0.10, uC + du, vestMidY, 0.33, P.metalBlack, 0);
      }
      wall.box(10.8, 0.12, 0.12, uC, terraceY + 2.42, 0.34, P.metalBlack, 0);
      // Gold horizontal push bars on the 4 center entrance door leaves
      for (const bu of [-2.62, -0.88, 0.88, 2.62]) {
        wall.box(1.18, 0.06, 0.08, uC + bu, terraceY + 1.06, 0.39, P.oldGold, 0);
      }

      // Grand limestone colonnade (6 Indiana-limestone columns with bases & capitals)
      const canopyBotY = terraceY + 3.92;
      const colH = canopyBotY - terraceY;
      for (const cu of [-6.4, -3.85, -1.55, 1.55, 3.85, 6.4]) {
        wall.box(0.68, 0.32, 0.68, uC + cu, terraceY + 0.16, 3.45, P.limestoneLight, 3);
        wall.box(0.48, colH - 0.54, 0.48, uC + cu, terraceY + colH * 0.5, 3.45, P.limestone, 3);
        wall.box(0.66, 0.24, 0.66, uC + cu, canopyBotY - 0.12, 3.45, P.limestoneLight, 3);
      }

      // Projecting matte-black & Purdue Old Gold entrance canopy
      const canopyH = 0.64;
      const canopyMidY = canopyBotY + canopyH * 0.5;
      wall.box(14.8, canopyH, 4.35, uC, canopyMidY, 2.18, P.metalBlack, 0);
      // Crisp Purdue Old Gold horizontal trim bands crowning and underlining the matte-black fascia
      wall.box(14.96, 0.09, 4.48, uC, canopyBotY + canopyH - 0.05, 2.18, P.oldGold, 0);
      wall.box(14.96, 0.08, 4.48, uC, canopyBotY + 0.05, 2.18, P.oldGold, 0);
      // Recessed warm soffit downlights underneath the canopy
      for (const lu of [-5.0, -2.5, 0, 2.5, 5.0]) {
        const [lx, lz] = wall.worldPoint(uC + lu, 2.35);
        glow.box(0.46, 0.06, 0.28, lx, canopyBotY - 0.02, lz, P.glowLamp, wall.angle);
      }

      // Illuminated CanvasTexture entrance sign mounted flush on the north canopy fascia
      const [sx, sz] = wall.worldPoint(uC, 4.42);
      signSpecs.push({
        name: 'Lilly Hall Entrance Canopy Sign',
        cfg: {
          bg: '#1c1d21',
          accent: '#cfb991',
          border: '#6b5e42',
          fg: '#f6f0e4',
          title: 'LILLY HALL OF LIFE SCIENCES',
          titleFont: '700 28px Georgia, "Times New Roman", serif',
          sub: '915 MITCH DANIELS BLVD. · PURDUE AGRICULTURE & SCIENCE',
          subColor: '#d9c59c',
          subFont: '600 14px system-ui, -apple-system, sans-serif',
        },
        x: sx,
        y: canopyMidY + 0.02,
        z: sz,
        w: 9.8,
        h: 0.90,
        yaw: wall.angle,
      });

      // Wide grounded Indiana-limestone entrance terrace & 4 broad descending steps
      const terraceBase = Math.min(entryGroundY, bottomWalkY) - 1.1;
      wall.box(15.2, terraceY - terraceBase, 4.25, uC, (terraceY + terraceBase) * 0.5, 2.12, P.limestone, 3);
      wall.box(15.35, 0.10, 4.35, uC, terraceY - 0.03, 2.12, P.limestoneLight, 3);

      const numSteps = 4;
      const stepDrop = Math.max(0.42, terraceY - bottomWalkY);
      const stepRun = 0.56;
      for (let s = 0; s < numSteps; s++) {
        const topY = terraceY - ((s + 1) / (numSteps + 0.35)) * stepDrop;
        const botY = bottomWalkY - 0.95;
        const out = 4.25 + (s + 0.5) * stepRun;
        wall.box(10.8, Math.max(0.22, topY - botY), stepRun + 0.05, uC, (topY + botY) * 0.5, out, s % 2 === 0 ? P.limestoneLight : P.limestone, 3);
      }

      // Flanking low limestone cheek walls & dark bronze handrails along the grand steps
      for (const side of [-1, 1]) {
        const cheekU = uC + side * 5.75;
        const cheekH = terraceY - bottomWalkY + 0.72;
        wall.box(0.68, cheekH, 2.55, cheekU, bottomWalkY + cheekH * 0.5 - 0.32, 5.42, P.limestone, 3);
        wall.box(0.80, 0.12, 2.66, cheekU, bottomWalkY + cheekH - 0.28, 5.42, P.limestoneLight, 3);
      }
      for (const railU of [uC - 2.35, uC + 2.35]) {
        for (const outP of [4.25, 5.45, 6.45]) {
          const t = (outP - 4.25) / 2.20;
          const ry = terraceY - t * stepDrop;
          wall.box(0.05, 0.92, 0.05, railU, ry + 0.44, outP, P.metalBlack, 0);
        }
        wall.box(0.06, 0.06, 2.35, railU, terraceY - stepDrop * 0.48 + 0.88, 5.35, P.metalBlack, 0);
      }
    }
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
    wf.box(3.4, 3.25, 0.34, 0, sillY + 1.62, 0.16, P.limestone, 3);
    wf.quad(2.6, 2.75, 0, sillY + 1.48, 0.36, P.lobbyGlass, 5);
    wf.box(0.09, 2.75, 0.08, 0, sillY + 1.48, 0.38, P.metalBlack, 0);
    wf.box(3.9, 0.28, 1.55, 0, sillY + 3.22, 0.82, P.metalBlack, 0);
    wf.box(3.96, 0.06, 1.60, 0, sillY + 3.36, 0.82, P.oldGold, 0);
    wf.box(3.8, 0.75, 1.45, 0, gLocal - 0.22, 0.75, P.limestoneDark, 3);
  }

  // Rooftop mechanical penthouses & lab fume-hood exhaust stacks
  const penthouses = [
    { cx: -412.0, cz: 560.0, w: 21.0, d: 11.2, h: 3.15, stacks: 4 },
    { cx: -355.0, cz: 561.0, w: 22.0, d: 12.0, h: 3.45, stacks: 5 },
    { cx: -348.0, cz: 610.0, w: 13.0, d: 22.0, h: 2.95, stacks: 4 },
  ];
  for (const ph of penthouses) {
    const py = roofDeckY + ph.h * 0.5;
    m.box(ph.w, ph.h, ph.d, ph.cx, py, ph.cz, P.brickDeep, 1, YAW_EW);
    m.box(ph.w + 0.36, 0.22, ph.d + 0.36, ph.cx, roofDeckY + ph.h + 0.08, ph.cz, P.limestone, 3, YAW_EW);
    // Dark louvered intake bands on north & south faces
    m.box(ph.w - 2.4, ph.h * 0.52, ph.d + 0.14, ph.cx, py + 0.12, ph.cz, P.roofDark, 2, YAW_EW);
    // Stainless lab fume-hood exhaust stacks rising cleanly from penthouse roof
    const isLongZ = ph.d > ph.w;
    for (let i = 0; i < ph.stacks; i++) {
      const t = (i / Math.max(1, ph.stacks - 1)) - 0.5;
      const sx = ph.cx + (isLongZ ? 0 : t * (ph.w - 4.5));
      const sz = ph.cz + (isLongZ ? t * (ph.d - 4.5) : 0);
      m.cyl(0.32, 0.38, 2.05, 8, sx, roofDeckY + ph.h + 1.15, sz, P.steelMid, 0);
      m.cyl(0.42, 0.32, 0.24, 8, sx, roofDeckY + ph.h + 2.24, sz, P.whiteAlumShade, 0);
    }
  }
}

// ============================================================================
// 2. FRONT PLAZA POLISH ALONG MITCH DANIELS BLVD (z ≈ 531.5 .. 546.5)
// ============================================================================
function buildFrontPlaza(m, glow, world, refY, signSpecs) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);

  // Brick & Indiana-limestone raised planter beds with manicured greenery (all south of z = 531.3 sidewalk)
  const planters = [
    { x: -358.2, z: 537.0, w: 6.4, d: 2.6, yaw: YAW_EW },
    { x: -339.2, z: 537.2, w: 6.4, d: 2.6, yaw: YAW_EW },
    { x: -376.5, z: 537.6, w: 8.8, d: 2.5, yaw: YAW_EW },
    { x: -398.5, z: 537.3, w: 8.8, d: 2.5, yaw: YAW_EW },
    { x: -420.5, z: 537.0, w: 8.4, d: 2.5, yaw: YAW_EW },
    { x: -321.5, z: 545.2, w: 8.2, d: 2.8, yaw: YAW_EW },
  ];
  for (let pIdx = 0; pIdx < planters.length; pIdx++) {
    const pl = planters[pIdx];
    const gY = gy(pl.x, pl.z);
    const wallH = 0.62;
    const baseY = gY - 0.55;
    m.box(pl.w, wallH + 0.55, pl.d, pl.x, (baseY + gY + wallH) * 0.5, pl.z, P.brickDeep, 1, pl.yaw);
    m.box(pl.w + 0.18, 0.12, pl.d + 0.18, pl.x, gY + wallH + 0.04, pl.z, P.limestoneLight, 3, pl.yaw);
    m.box(pl.w - 0.34, 0.08, pl.d - 0.34, pl.x, gY + wallH - 0.02, pl.z, P.mulch, 0, pl.yaw);
    // Low manicured evergreen/boxwood shrubs nestled inside the planter bed
    const count = Math.max(3, Math.round(pl.w / 1.55));
    const cosY = Math.cos(pl.yaw);
    const sinY = Math.sin(pl.yaw);
    for (let k = 0; k < count; k++) {
      const u = ((k + 0.5) / count - 0.5) * (pl.w - 1.15);
      const v = (hash01(pIdx, k, 2.1) - 0.5) * (pl.d - 1.15);
      const sx = pl.x + u * cosY + v * sinY;
      const sz = pl.z - u * sinY + v * cosY;
      const r = 0.44 + hash01(pIdx, k, 5.7) * 0.24;
      const col = k % 3 === 0 ? P.botanicalDark : k % 3 === 1 ? P.botanicalMid : P.botanicalBright;
      m.shrub(sx, gY + wallH - 0.04, sz, r * 1.12, r * 0.72, r * 0.96, col, pIdx * 11 + k);
    }
  }

  // Campus benches (warm cedar slats + black steel frame, facing north toward Mitch Daniels Blvd)
  const benches = [
    [-366.5, 532.4],
    [-372.0, 532.3],
    [-390.5, 532.1],
    [-408.5, 531.9],
    [-333.5, 532.6],
    [-327.0, 532.7],
  ];
  for (const [bx, bz] of benches) {
    const gY = gy(bx, bz);
    // Subtle paver pad
    m.box(2.35, 0.14, 1.05, bx, gY - 0.03, bz, P.paver, 4, YAW_EW);
    // Black steel end legs & armrests
    for (const lu of [-0.82, 0.82]) {
      m.box(0.08, 0.46, 0.54, bx + lu, gY + 0.24, bz, P.metalBlack, 0, YAW_EW);
      m.box(0.07, 0.42, 0.08, bx + lu, gY + 0.66, bz + 0.24, P.metalBlack, 0, YAW_EW);
    }
    // Warm cedar seat & backrest slats
    m.box(1.92, 0.07, 0.46, bx, gY + 0.47, bz - 0.02, P.benchWood, 0, YAW_EW);
    m.box(1.92, 0.34, 0.07, bx, gY + 0.72, bz + 0.22, P.benchWood, 0, YAW_EW);
  }

  // Black steel Purdue bike racks (inverted-U hoops on concrete pads)
  const bikeRacks = [
    { x: -384.5, z: 536.2, hoops: 6 },
    { x: -321.5, z: 537.8, hoops: 6 },
  ];
  for (const rack of bikeRacks) {
    const gY = gy(rack.x, rack.z);
    const totalW = rack.hoops * 0.85 + 0.55;
    m.box(totalW, 0.16, 1.45, rack.x, gY - 0.04, rack.z, P.paver, 4, YAW_EW);
    for (let i = 0; i < rack.hoops; i++) {
      const hx = rack.x + (i - (rack.hoops - 1) * 0.5) * 0.85;
      m.box(0.05, 0.78, 0.05, hx, gY + 0.41, rack.z - 0.34, P.metalBlack, 0);
      m.box(0.05, 0.78, 0.05, hx, gY + 0.41, rack.z + 0.34, P.metalBlack, 0);
      m.box(0.05, 0.05, 0.73, hx, gY + 0.80, rack.z, P.metalBlack, 0);
    }
  }

  // Indiana-limestone Purdue monument sign pier beside the main north entrance walk
  const monX = -355.4;
  const monZ = 532.4;
  const monG = gy(monX, monZ);
  const monYaw = Math.PI - 0.18; // Angled gracefully toward Mitch Daniels Blvd walkers
  m.box(3.35, 0.62, 0.92, monX, monG - 0.12, monZ, P.limestoneDark, 3, monYaw);
  m.box(2.96, 1.42, 0.62, monX, monG + 0.90, monZ, P.limestone, 3, monYaw);
  m.box(3.18, 0.16, 0.76, monX, monG + 1.68, monZ, P.limestoneLight, 3, monYaw);
  // Subtle brick & Old Gold cap accent band
  m.box(2.88, 0.07, 0.66, monX, monG + 1.56, monZ, P.oldGold, 0, monYaw);
  // Flanking low boxwood shrubs around monument base
  for (const sSide of [-1.75, 1.75]) {
    m.shrub(monX + sSide * Math.cos(monYaw), monG, monZ - sSide * Math.sin(monYaw), 0.52, 0.40, 0.48, P.botanicalMid, sSide);
  }
  const monNx = Math.sin(monYaw);
  const monNz = Math.cos(monYaw);
  signSpecs.push({
    name: 'Lilly Hall Monument Sign',
    cfg: {
      bg: '#23201c',
      accent: '#cfb991',
      border: '#8a764c',
      fg: '#f7f1e3',
      title: 'LILLY HALL',
      titleFont: '700 40px Georgia, "Times New Roman", serif',
      sub: 'COLLEGE OF AGRICULTURE · LIFE SCIENCES · GREENHOUSES',
      subColor: '#d9c59c',
      subFont: '600 14px system-ui, -apple-system, sans-serif',
    },
    x: monX + monNx * 0.34,
    y: monG + 0.98,
    z: monZ + monNz * 0.34,
    w: 2.52,
    h: 0.72,
    yaw: monYaw,
  });

  // Warm globe campus lamp posts lining the front plaza & entrance walk
  const lamps = [
    [-352.4, 532.3],
    [-345.0, 532.3],
    [-378.0, 532.5],
    [-412.5, 531.9],
    [-329.5, 532.8],
    [-314.2, 535.4],
  ];
  for (const [lx, lz] of lamps) {
    const gY = gy(lx, lz);
    m.cyl(0.14, 0.20, 0.72, 8, lx, gY + 0.24, lz, P.metalBlack, 0);
    m.cyl(0.06, 0.085, 3.25, 8, lx, gY + 2.15, lz, P.metalBlack, 0);
    m.cyl(0.16, 0.08, 0.16, 8, lx, gY + 3.82, lz, P.metalBlack, 0);
    glow.globe(0.24, lx, gY + 4.10, lz, P.glowLamp);
    m.cyl(0.05, 0.18, 0.14, 8, lx, gY + 4.34, lz, P.metalBlack, 0);
  }
}

// ============================================================================
// 3. LIFE SCIENCE PLANT & SOILS LABORATORY (117396596, 12.6m)
// ============================================================================
function buildPlantSoilsLab(m, b, world, refY) {
  const baseOffset = b.y - refY;
  const minLocalG = minRingGround(world, b.ring, b.y) - refY;
  const footBase = minLocalG - 1.8;
  const plinthTop = baseOffset + 1.12;
  const friezeBot = baseOffset + 11.78;
  const roofDeckY = baseOffset + 12.26;
  const parapetTop = baseOffset + 12.60;

  m.extrude(b.ring, footBase, plinthTop - footBase, P.limestone, 3, b.holes);
  m.extrude(b.ring, plinthTop, friezeBot - plinthTop, P.brick, 1, b.holes);
  m.extrude(b.ring, friezeBot, roofDeckY - friezeBot, P.limestone, 3, b.holes);
  m.extrude(b.ring, roofDeckY, 0.05, P.roofGravel, 4, b.holes);

  const floors = [
    baseOffset + 2.65,
    baseOffset + 6.10,
    baseOffset + 9.55,
  ];

  visitEdges(m, b.ring, 4.0, (wall, e) => {
    const { span, nz } = e;
    wall.box(span + 0.16, parapetTop - roofDeckY, 0.40, 0, (parapetTop + roofDeckY) * 0.5, -0.14, P.limestone, 3);
    wall.box(span + 0.26, 0.14, 0.52, 0, parapetTop + 0.04, -0.10, P.limestoneLight, 3);
    wall.box(span + 0.12, 0.16, 0.22, 0, plinthTop + 0.04, 0.08, P.limestoneLight, 3);
    wall.box(span + 0.12, 0.20, 0.20, 0, baseOffset + 4.45, 0.08, P.limestone, 3);
    wall.box(span + 0.12, 0.20, 0.20, 0, baseOffset + 7.90, 0.08, P.limestone, 3);
    wall.box(span + 0.18, 0.22, 0.28, 0, friezeBot + 0.10, 0.12, P.limestoneLight, 3);

    const bayStep = 4.35;
    const numBays = Math.max(1, Math.floor((span - 1.6) / bayStep));
    const step = (span - 1.4) / numBays;
    const halfSpan = (numBays * step) * 0.5;

    for (let k = 0; k <= numBays; k++) {
      const u = -halfSpan + k * step;
      const [wx] = wall.worldPoint(u, 0);
      // Skip connector joins at x = -421.9 .. -417.0
      if (Math.abs(nz) > 0.9 && wx > -422.2 && wx < -416.8) continue;
      wall.box(0.42, friezeBot - plinthTop, 0.22, u, (plinthTop + friezeBot) * 0.5, 0.09, P.limestone, 3);
    }

    for (let k = 0; k < numBays; k++) {
      const u = -halfSpan + (k + 0.5) * step;
      const [wx, wz] = wall.worldPoint(u, 0);
      if (Math.abs(nz) > 0.9 && wx > -422.4 && wx < -416.6) continue;
      const winW = Math.min(2.45, step - 1.15);
      if (winW < 1.1) continue;

      for (let f = 0; f < floors.length; f++) {
        const fy = floors[f];
        const winH = 1.86;
        const h = hash01(wx * 0.37 + f * 5.3, wz * 0.23 + k * 4.1, 2.7);
        const warm = h < 0.58;
        const finishTag = warm
          ? 32 + Math.floor(h * 53) % 32
          : 64 + Math.floor(h * 71) % 32;
        wall.box(winW + 0.16, winH + 0.14, 0.09, u, fy, 0.03, P.brickDeep, 1);
        wall.box(winW + 0.24, 0.15, 0.22, u, fy - winH * 0.5 - 0.07, 0.09, P.limestoneLight, 3);
        wall.box(winW + 0.22, 0.15, 0.18, u, fy + winH * 0.5 + 0.07, 0.08, P.limestone, 3);
        wall.quad(winW, winH, u, fy, 0.095, warm ? P.labGlassWarm : P.labGlassDark, finishTag);
        wall.quad(0.06, winH, u, fy, 0.12, P.metalBlack, 0);
        wall.quad(winW, 0.06, u, fy + winH * 0.20, 0.12, P.metalBlack, 0);
      }
    }
  });

  // Low rooftop mechanical penthouse & greenhouse exhaust louvers
  const phH = 2.45;
  m.box(30.0, phH, 7.6, -418.0, roofDeckY + phH * 0.5, 601.8, P.brickDeep, 1, YAW_EW);
  m.box(30.3, 0.18, 7.9, -418.0, roofDeckY + phH + 0.08, 601.8, P.limestone, 3, YAW_EW);
  m.box(26.5, 1.25, 7.72, -418.0, roofDeckY + phH * 0.55, 601.8, P.roofDark, 2, YAW_EW);
  for (const sx of [-428.0, -421.0, -414.0, -407.0]) {
    m.cyl(0.28, 0.34, 1.65, 8, sx, roofDeckY + phH + 0.90, 601.8, P.steelMid, 0);
  }
}

// ============================================================================
// 4. PITCHED-ROOF GLASS GREENHOUSE BAY BUILDER
//    Low brick/limestone stem wall + gleaming white-aluminum structural frame
//    + reflective/warm-lit pitched glass roof + interior botanical benches
//    + raised butterfly ridge vents + warm evening horticultural grow-light glow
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
    stemH = 1.08,
    baySeed = 0,
    gableEnds = true,
    sideVents = true,
    growGlow = true,
  } = opts;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const toWorld = (u, v) => [cx + u * cosY + v * sinY, cz - u * sinY + v * cosY];

  // Sample terrain across the bay so stem wall seals every corner with zero floating or buried glass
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
  const baseY = maxG; // Floor/grade datum so glass always clears local terrain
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

  // 1. Continuous brick stem wall & dressed limestone sill cap
  localBox(length, stemTopY - footY, width, 0, (stemTopY + footY) * 0.5, 0, P.brickWarm, 1);
  localBox(length + 0.14, 0.14, width + 0.14, 0, stemTopY + 0.04, 0, P.limestoneLight, 3);

  // 2. Interior dark-green botanical growing benches (visible inside the glass bays & recessed open vents)
  const benchY = stemTopY + 0.44;
  for (const bz of [-halfW * 0.46, halfW * 0.46]) {
    localBox(length - 1.2, 0.52, Math.max(1.2, width * 0.30), 0, benchY, bz, P.botanicalDark, 0);
    localBox(length - 1.5, 0.24, Math.max(0.95, width * 0.25), 0, benchY + 0.36, bz, P.botanicalBright, 0);
  }

  // 3. Sidewall glazing & gleaming white-aluminum structural frame
  const segCount = Math.max(2, Math.round(length / 3.4));
  const segLen = length / segCount;

  // Continuous white-aluminum eave gutters & sill rails
  for (const sz of [-1, 1]) {
    localBox(length + 0.16, 0.14, 0.18, 0, eaveY, sz * halfW, P.whiteAlumShade, 0);
    localBox(length + 0.12, 0.08, 0.12, 0, stemTopY + wallH * 0.52, sz * (halfW + 0.01), P.whiteAlum, 0);
  }

  // Sidewall vertical mullions, glass panes, and openable side-vent bays showing interior greenery
  for (let i = 0; i <= segCount; i++) {
    const u = -halfL + i * segLen;
    for (const sz of [-1, 1]) {
      localBox(0.11, wallH + 0.10, 0.14, u, stemTopY + wallH * 0.5, sz * halfW, P.whiteAlum, 0);
    }
    if (i < segCount) {
      const uc = u + segLen * 0.5;
      const hVal = hash01(cx * 0.19 + i * 3.1, cz * 0.17 + baySeed * 5.7, 4.2);
      const isWarmBay = hVal < 0.62;
      const gCol = isWarmBay ? P.ghGlassWarm : P.ghGlassCool;
      const gFin = isWarmBay ? 5 : 6;
      const isOpenVent = sideVents && ((i + baySeed) % 3 === 1);

      for (const sz of [-1, 1]) {
        if (isOpenVent) {
          // Upper glazed transom + angled open hopper sash revealing dark-green botanical bench inside
          localBox(segLen - 0.12, wallH * 0.44, 0.06, uc, stemTopY + wallH * 0.76, sz * (halfW - 0.04), gCol, gFin);
          localBox(segLen - 0.16, 0.42, 0.06, uc, stemTopY + wallH * 0.46, sz * (halfW + 0.16), P.whiteAlum, 0, sz * 0.48);
          // Lush green botanical tray visible right behind the open lower sash
          localBox(segLen - 0.24, 0.58, 0.28, uc, stemTopY + 0.34, sz * (halfW - 0.22), P.botanicalMid, 0);
          localBox(segLen - 0.36, 0.22, 0.20, uc, stemTopY + 0.68, sz * (halfW - 0.24), P.botanicalBright, 0);
        } else {
          localBox(segLen - 0.10, wallH - 0.06, 0.06, uc, stemTopY + wallH * 0.5, sz * (halfW - 0.04), gCol, gFin);
        }
      }
    }
  }

  // 4. Pitched glass roof planes + white-aluminum rafters & horizontal purlins
  const roofWarm = (baySeed % 3) !== 2;
  const roofGlassCol = roofWarm ? P.ghGlassWarm : P.ghGlassCool;
  const roofGlassFin = roofWarm ? 5 : 6;

  for (const sz of [-1, 1]) {
    const slopeMidY = eaveY + rise * 0.5;
    const slopeMidV = sz * halfW * 0.5;
    // Continuous pitched glass plane recessed slightly inside the white-aluminum rafters
    localBox(length - 0.14, 0.08, slopeLen - 0.06, 0, slopeMidY - 0.02, slopeMidV, roofGlassCol, roofGlassFin, sz * pitch);

    // Horizontal aluminum purlins mid-slope
    for (const frac of [0.34, 0.68]) {
      const pv = sz * halfW * (1 - frac);
      const py = eaveY + rise * frac + 0.04;
      localBox(length + 0.06, 0.07, 0.08, 0, py, pv, P.whiteAlum, 0, sz * pitch);
    }

    // Structural white-aluminum roof rafters climbing from eave to ridge every ~3.4m
    for (let i = 0; i <= segCount; i++) {
      const u = -halfL + i * segLen;
      localBox(0.11, 0.13, slopeLen + 0.12, u, slopeMidY + 0.04, slopeMidV, P.whiteAlum, 0, sz * pitch);
    }
  }

  // 5. Continuous white-aluminum ridge beam, raised butterfly ridge vent cap & warm horticultural grow-light glow
  localBox(length + 0.18, 0.16, 0.18, 0, ridgeY + 0.04, 0, P.whiteAlum, 0);
  if (length >= 10.0) {
    // Raised butterfly vent cap along ridge
    localBox(length - 1.2, 0.09, 0.64, 0, ridgeY + 0.25, 0, P.whiteAlumShade, 0);
    if (growGlow) {
      // Continuous warm horticultural grow-light glow bar shining cleanly beneath the raised ridge vent
      const [gx, gz] = toWorld(0, 0);
      glow.box(length - 1.8, 0.14, 0.36, gx, ridgeY + 0.14, gz, P.glowGrow, yaw);
    }
  }

  // 6. Gable end glass walls, white-aluminum gable mullions & greenhouse end doors
  if (gableEnds) {
    for (const sx of [-1, 1]) {
      const endU = sx * halfL;
      const [ex, ez] = toWorld(endU, 0);
      // Lower gable wall glass
      localBox(0.08, wallH - 0.06, width - 0.14, endU - sx * 0.04, stemTopY + wallH * 0.5, 0, roofGlassCol, roofGlassFin);
      // Triangular glazed gable pediment (extruded along local Z, so rotate by yaw + PI/2 to align across bay width!)
      m.gableEnd(width - 0.16, rise - 0.04, 0.08, ex, eaveY, ez, roofGlassCol, roofGlassFin, yaw + Math.PI * 0.5);
      // Vertical white-aluminum gable mullions & collar tie beam
      localBox(0.14, 0.12, width + 0.12, endU, eaveY, 0, P.whiteAlum, 0);
      for (const mv of [-halfW * 0.52, 0, halfW * 0.52]) {
        const mh = wallH + rise * (1 - Math.abs(mv) / halfW);
        localBox(0.12, mh, 0.10, endU, stemTopY + mh * 0.5, mv, P.whiteAlum, 0);
      }
      // Subtle glazed greenhouse service door centered on the end gable
      if (width >= 7.0) {
        localBox(0.14, 2.25, 1.38, endU + sx * 0.04, baseY + 1.15, 0, P.whiteAlumShade, 0);
        localBox(0.08, 1.98, 1.08, endU + sx * 0.09, baseY + 1.22, 0, P.lobbyGlass, 5);
      }
    }
  }
}

// ============================================================================
// 5. LIFE SCIENCE RANGES (117396615, 5.6m)
//    Brick & limestone north headhouse + 4 parallel pitched-glass N-S bays
// ============================================================================
function buildLifeScienceRanges(m, glow, b, world, refY) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);
  const minG = minRingGround(world, b.ring, b.y) - refY;
  const headY = gy(-328.6, 653.4);
  const footBase = minG - 1.6;
  const headTop = headY + 5.25;

  // North brick & limestone greenhouse service headhouse (z: 649.0..657.8, connecting to Lilly Hall south wing)
  m.box(35.8, headY + 1.05 - footBase, 8.6, -328.6, (headY + 1.05 + footBase) * 0.5, 653.4, P.limestone, 3, YAW_EW);
  m.box(35.8, headTop - (headY + 1.05), 8.6, -328.6, (headTop + headY + 1.05) * 0.5, 653.4, P.brick, 1, YAW_EW);
  m.box(36.1, 0.24, 8.9, -328.6, headTop + 0.10, 653.4, P.limestoneLight, 3, YAW_EW);
  // Clerestory lab windows & service bay door along the headhouse north wall (clear of Lilly Hall corridor join at x = -340.3..-337.7)
  for (const wu of [-14.8, -5.2, 1.8, 8.5, 14.2]) {
    m.box(3.1, 1.45, 0.14, -328.6 + wu, headY + 3.15, 649.05, P.labGlassWarm, 5, YAW_EW);
    m.box(3.3, 0.14, 0.22, -328.6 + wu, headY + 2.38, 649.05, P.limestoneLight, 3, YAW_EW);
  }
  // Service overhead roll-up bay door on the west end of the headhouse
  m.box(0.18, 3.15, 3.6, -346.55, headY + 1.62, 653.4, P.roofDark, 2, YAW_EW);
  m.box(0.24, 0.18, 3.85, -346.55, headY + 3.28, 653.4, P.limestoneLight, 3, YAW_EW);

  // 4 parallel N-S pitched-glass ridge-and-furrow greenhouse bays (eave 3.15m, ridge 5.55m)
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
      stemH: 1.12,
      baySeed: rb.seed,
    });
  }

  // South glazed entry vestibule matching OSM bumpout (x: -329.9..-322.6, z: 691.5..693.8)
  const vestY = gy(-326.2, 692.6);
  m.box(7.1, vestY + 1.0 - (vestY - 1.2), 2.3, -326.2, vestY - 0.1, 692.6, P.brickWarm, 1, YAW_EW);
  m.box(6.9, 2.0, 2.1, -326.2, vestY + 2.0, 692.6, P.ghGlassWarm, 5, YAW_EW);
  m.box(7.3, 0.18, 2.5, -326.2, vestY + 3.08, 692.6, P.whiteAlum, 0, YAW_EW);
}

// ============================================================================
// 6. LILLY HORTICULTURE / BOTANY GREENHOUSES (587549840, 4.8m)
//    Replaces the 19m solid monolith with authentic pitched-glass comb wings,
//    central glazed corridor spine, NW twin-bay wing, & south 3-bay conservatory
// ============================================================================
function buildLillyGreenhouses(m, glow, world, refY) {
  const gy = (wx, wz) => (world?.ground ? world.ground(wx, wz) - refY : 0);

  // Central N-S glazed conservatory corridor spine connecting Plant & Soils Lab to South Conservatory
  addGreenhouseBay(m, glow, world, refY, {
    cx: -420.4,
    cz: 661.2,
    length: 102.0,
    width: 3.85,
    yaw: YAW_NS,
    eaveH: 3.05,
    ridgeH: 4.35,
    stemH: 1.05,
    baySeed: 10,
    gableEnds: false,
    sideVents: false,
    growGlow: true,
  });

  // 18 parallel E-W pitched-roof glass greenhouse bays strictly fitted inside the 68-vertex OSM ring
  const bays = [
    // NW twin-bay annex & first wide west wing
    { cx: -464.4, cz: 615.6, length: 17.6, width: 9.2, seed: 11 },
    { cx: -464.6, cz: 625.0, length: 17.6, width: 9.2, seed: 12 },
    { cx: -438.6, cz: 618.4, length: 33.4, width: 7.6, seed: 13 },
    { cx: -438.6, cz: 626.2, length: 33.4, width: 7.6, seed: 14 },
    // West comb greenhouse wings 2..6
    { cx: -439.1, cz: 636.6, length: 33.4, width: 10.6, seed: 15 },
    { cx: -439.1, cz: 651.9, length: 33.6, width: 10.6, seed: 16 },
    { cx: -439.3, cz: 667.4, length: 33.8, width: 10.6, seed: 17 },
    { cx: -439.6, cz: 682.7, length: 33.6, width: 10.6, seed: 18 },
    { cx: -440.0, cz: 697.8, length: 33.4, width: 10.6, seed: 19 },
    // East comb greenhouse wings 1..6 (facing the pedestrian walkway!)
    { cx: -400.4, cz: 622.0, length: 32.2, width: 10.4, seed: 20 },
    { cx: -401.2, cz: 637.2, length: 33.0, width: 10.4, seed: 21 },
    { cx: -401.5, cz: 652.5, length: 33.0, width: 10.4, seed: 22 },
    { cx: -401.4, cz: 668.0, length: 33.6, width: 10.6, seed: 23 },
    { cx: -401.7, cz: 683.2, length: 33.6, width: 10.8, seed: 24 },
    { cx: -401.8, cz: 698.3, length: 33.6, width: 10.8, seed: 25 },
    // Southern 3-bay ridge-and-furrow conservatory block
    { cx: -430.6, cz: 716.2, length: 60.4, width: 7.8, seed: 26 },
    { cx: -430.7, cz: 724.1, length: 60.4, width: 7.8, seed: 27 },
    { cx: -430.8, cz: 732.0, length: 60.4, width: 7.8, seed: 28 },
  ];

  for (const bay of bays) {
    addGreenhouseBay(m, glow, world, refY, {
      cx: bay.cx,
      cz: bay.cz,
      length: bay.length,
      width: bay.width,
      yaw: YAW_EW,
      eaveH: 2.90,
      ridgeH: 4.80,
      stemH: 1.08,
      baySeed: bay.seed,
    });
  }

  // Small brick mechanical shed on the west tip of W4 (matching OSM vertices -463.3..-458.9, 663.7..673.0)
  const shedY = gy(-461.1, 668.4);
  m.box(4.2, 4.4, 9.0, -461.1, shedY + 1.0, 668.4, P.brickDeep, 1, YAW_EW);
  m.box(4.4, 0.16, 9.2, -461.1, shedY + 3.24, 668.4, P.limestone, 3, YAW_EW);

  // Exterior horticultural propagation cold-frame benches in the sunlit courtyards between East comb wings
  for (const cz of [629.5, 644.8, 660.2, 675.5, 690.7]) {
    for (const cx of [-408.0, -394.0]) {
      const gY = gy(cx, cz);
      m.box(6.4, 0.56, 1.35, cx, gY + 0.28, cz, P.limestoneDark, 3, YAW_EW);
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

  // 2. Single merged emissive glow mesh for plaza globe lamps, portico downlights, and greenhouse grow-lights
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

  // 3. Up to 2 small 512x128 CanvasTexture signs (canopy fascia + limestone monument pier)
  for (const spec of signSpecs) {
    const sign = createSignMesh(spec.name, spec.cfg, spec.x, spec.y, spec.z, spec.w, spec.h, spec.yaw);
    if (sign) {
      group.add(sign.mesh);
      disposables.push(sign.geo, sign.mat, sign.map);
      glowMaterials.push({ mat: sign.mat, day: 0.20, night: 0.88 });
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
