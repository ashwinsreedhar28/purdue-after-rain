import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// River Market Apartments & Retail (201–221 E State St / 132–138 S River Rd, West Lafayette)
// Building ID 116427242 — 4-story L-shaped mixed-use brick & limestone complex featuring:
// - Silver Dipper Ice Cream (NW corner anchor with teal-and-cream striped awning, blade sign,
//   outdoor picnic patio, chalkboard menu & small animated student ice-cream group)
// - Indian Eyebrow Threading, Indiana National Guard, Chick Master | Chi Hotpot (red lanterns),
//   DAKSHIN Indian Cuisine along S River Rd
// - Edward Jones, O-ishi Sushi & Ramen (Japanese lanterns), Happy China, River Market Leasing Office,
//   Interstate Batteries & State Farm along E State St
// - 3 stepped chamfered corner towers, limestone retail podium, multi-tone brick upper stories,
//   cantilevered black iron balconies, rooftop pediments & warm pier wall sconces.
// Budget: 4 draw calls total (structure, warm glow, single 1024x512 sign atlas, Silver Dipper patio group),
// lazy-loaded at (845, 828) with 0 draw calls on main campus.

export const RIVER_MARKET_ID = 116427242;
export const RIVER_MARKET_HEIGHT = 16.4;

export const riverMarketLandmarks = [
  [
    'Silver Dipper · River Market',
    'River Market Apartments',
    827.3,
    784.6,
    [802.0, 766.0, 0.06],
    '201 E. State St. · River Market',
    [808.0, 770.0],
    [825.0, 783.0],
  ],
];

const P = {
  // Architectural masonry & stone
  limestone: '#d2c7b3',
  limestoneLight: '#dfd6c4',
  limestoneDark: '#b2a690',
  plinthStone: '#9e9482',
  brickMain: '#8a4a3a',
  brickWarm: '#9b5743',
  brickDark: '#6c392d',
  brickBuff: '#b89471',
  stuccoCream: '#dfd6c5',
  // Metalwork, roofs & glazing
  bronzeDark: '#2a2522',
  ironBlack: '#1f2124',
  glassDark: '#263440',
  glassRetail: '#2f4350',
  roofDark: '#36383c',
  concrete: '#bcb6aa',
  concreteDark: '#7a756c',
  woodWarm: '#8b5e3c',
  shrubGreen: '#3d5a34',
  shrubLight: '#527441',
  // Tenant awning & accent colors
  dipperTeal: '#2d6e75',
  dipperCream: '#f4ecda',
  burgundy: '#6e252c',
  navy: '#20334d',
  chiliRed: '#9e2624',
  saffron: '#b85c2b',
  forest: '#244b37',
  oishiRed: '#b52b24',
  charcoal: '#2a2d32',
  crimson: '#8f2226',
  goldTrim: '#cfa84e',
  stateFarmRed: '#ba2327',
  batteryGreen: '#275933',
  // Student ice-cream patio clothing palette
  skinA: '#d6a47e',
  skinB: '#9e6b4a',
  skinC: '#e6be9a',
  purdueGold: '#cfb991',
  hoodieBlack: '#25272b',
  denim: '#384c66',
  sweaterTeal: '#35666e',
  jacketBurgundy: '#6b2a30',
  coneTan: '#d4a36a',
  scoopPink: '#f0a6b8',
  scoopMint: '#9ed9be',
  scoopCream: '#fff4d6',
};

const _c = new T.Color();
const _m4 = new T.Matrix4();
const _q = new T.Quaternion();
const _e = new T.Euler(0, 0, 0, 'YXZ');
const _v = new T.Vector3();
const _s = new T.Vector3(1, 1, 1);

function paintGeo(geo, hex, finish = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const count = g.attributes.position.count;
  _c.set(hex);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    col[i * 3] = _c.r;
    col[i * 3 + 1] = _c.g;
    col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const fin = new Float32Array(count);
  fin.fill(finish);
  g.setAttribute('aFinish', new T.BufferAttribute(fin, 1));
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function makeBatch() {
  const parts = [];
  const push = (geo, hex, finish = 0) => parts.push(paintGeo(geo, hex, finish));
  return {
    box(w, h, d, x, y, z, hex, finish = 0, yaw = 0, pitch = 0, roll = 0) {
      const g = new T.BoxGeometry(w, h, d);
      if (yaw || pitch || roll) {
        _e.set(pitch, yaw, roll, 'YXZ');
        _q.setFromEuler(_e);
        _v.set(x, y, z);
        _m4.compose(_v, _q, _s);
        g.applyMatrix4(_m4);
      } else {
        g.translate(x, y, z);
      }
      push(g, hex, finish);
    },
    cyl(rt, rb, h, segs, x, y, z, hex, finish = 0, yaw = 0, pitch = 0, roll = 0) {
      const g = new T.CylinderGeometry(rt, rb, h, segs);
      if (yaw || pitch || roll) {
        _e.set(pitch, yaw, roll, 'YXZ');
        _q.setFromEuler(_e);
        _v.set(x, y, z);
        _m4.compose(_v, _q, _s);
        g.applyMatrix4(_m4);
      } else {
        g.translate(x, y, z);
      }
      push(g, hex, finish);
    },
    sphere(r, x, y, z, hex, finish = 0, segs = 7) {
      const g = new T.SphereGeometry(r, segs, Math.max(4, segs - 2));
      g.translate(x, y, z);
      push(g, hex, finish);
    },
    extrude(ring, yBase, height, hex, finish = 0) {
      const shape = new T.Shape();
      ring.forEach(([rx, rz], i) => (i ? shape.lineTo(rx, -rz) : shape.moveTo(rx, -rz)));
      shape.closePath();
      const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
      g.rotateX(-Math.PI * 0.5);
      g.translate(0, yBase, 0);
      push(g, hex, finish);
    },
    build(material, name, castShadow = true) {
      if (!parts.length) return null;
      const merged = mergeGeometries(parts, false);
      parts.forEach((p) => p.dispose());
      if (!merged) return null;
      const mesh = new T.Mesh(merged, material);
      mesh.name = name;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      return mesh;
    },
  };
}

function makeGlowBatch() {
  const parts = [];
  const add = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const count = g.attributes.position.count;
    _c.set(hex);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      col[i * 3] = _c.r;
      col[i * 3 + 1] = _c.g;
      col[i * 3 + 2] = _c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    parts.push(g);
  };
  return {
    box(w, h, d, x, y, z, hex = '#ffdfa0', yaw = 0) {
      const g = new T.BoxGeometry(w, h, d);
      if (yaw) g.rotateY(yaw);
      g.translate(x, y, z);
      add(g, hex);
    },
    sphere(r, x, y, z, hex = '#ffe4a8', segs = 6) {
      const g = new T.SphereGeometry(r, segs, 5);
      g.translate(x, y, z);
      add(g, hex);
    },
    build(glowList, name) {
      if (!parts.length) return null;
      const merged = mergeGeometries(parts, false);
      parts.forEach((p) => p.dispose());
      if (!merged) return null;
      const mat = new T.MeshStandardMaterial({
        vertexColors: true,
        color: '#ffffff',
        emissive: '#ffd27a',
        emissiveIntensity: 0.22,
        roughness: 0.32,
        metalness: 0.04,
      });
      glowList.push({ mat, day: 0.20, night: 2.10 });
      const mesh = new T.Mesh(merged, mat);
      mesh.name = name;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      return mesh;
    },
  };
}

// Single packed 1024x512 CanvasTexture sign atlas (4x3 grid of crisp retail fascia & blade signs -> 1 texture, 1 draw call!)
const SIGN_SLOTS = {
  silverDipper: { col: 0, row: 0, bg: '#265f66', border: '#f4ecda', title: 'SILVER DIPPER', sub: 'ICE CREAM · EST. 2001', accent: '#fff4d4', serif: true },
  dipperBlade:  { col: 1, row: 0, bg: '#2d6e75', border: '#f4ecda', title: 'ICE CREAM', sub: 'SILVER DIPPER', accent: '#ffe69e', serif: true },
  eyebrow:      { col: 2, row: 0, bg: '#5a1f2b', border: '#e3c37b', title: 'INDIAN EYEBROW', sub: 'THREADING & SPA', accent: '#f7e5be', serif: true },
  natGuard:     { col: 3, row: 0, bg: '#1a2c44', border: '#d9b552', title: 'NATIONAL GUARD', sub: 'INDIANA', accent: '#f3d474', serif: false },
  chiHotpot:    { col: 0, row: 1, bg: '#7a1f1d', border: '#f2ca78', title: 'CHI HOTPOT', sub: 'CHICK MASTER', accent: '#ffe4a8', serif: false },
  dakshin:      { col: 1, row: 1, bg: '#5e2c1b', border: '#e8b95c', title: 'DAKSHIN', sub: 'INDIAN CUISINE', accent: '#ffe29c', serif: true },
  edwardJones:  { col: 2, row: 1, bg: '#1f4230', border: '#d7be7a', title: 'Edward Jones', sub: 'INVESTMENTS', accent: '#f5ebd2', serif: true },
  oishi:        { col: 3, row: 1, bg: '#222429', border: '#d1362c', title: 'O-ISHI', sub: 'SUSHI · RAMEN · HIBACHI', accent: '#fff2dc', serif: false },
  happyChina:   { col: 0, row: 2, bg: '#8a1e22', border: '#f2cb66', title: 'HAPPY CHINA', sub: 'AUTHENTIC CHINESE', accent: '#ffe69a', serif: true },
  riverMarket:  { col: 1, row: 2, bg: '#29221d', border: '#d4b36a', title: 'RIVER MARKET', sub: 'APARTMENTS & RETAIL', accent: '#f6e4b8', serif: true },
  interstate:   { col: 2, row: 2, bg: '#1e4b2b', border: '#a3d959', title: 'INTERSTATE', sub: 'BATTERIES', accent: '#f2fae4', serif: false },
  stateFarm:    { col: 3, row: 2, bg: '#b82025', border: '#ffffff', title: 'StateFarm', sub: 'INSURANCE', accent: '#ffffff', serif: false },
};

function createSignAtlas(glowList) {
  const W = 1024, H = 512;
  const cols = 4, rows = 3;
  const cw = W / cols, ch = H / rows;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#242220';
  ctx.fillRect(0, 0, W, H);

  for (const [key, spec] of Object.entries(SIGN_SLOTS)) {
    const x0 = spec.col * cw;
    const y0 = spec.row * ch;
    const pad = 8;
    ctx.fillStyle = spec.bg;
    ctx.fillRect(x0 + 2, y0 + 2, cw - 4, ch - 4);
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = 5;
    ctx.strokeRect(x0 + pad, y0 + pad, cw - pad * 2, ch - pad * 2);

    // Decorative retro cream stripe on Silver Dipper signs
    if (key === 'silverDipper' || key === 'dipperBlade') {
      ctx.fillStyle = 'rgba(244,236,218,0.14)';
      ctx.fillRect(x0 + pad + 4, y0 + pad + 4, cw - pad * 2 - 8, 22);
      ctx.fillRect(x0 + pad + 4, y0 + ch - pad - 26, cw - pad * 2 - 8, 22);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = spec.accent;
    const fontFamily = spec.serif ? 'Georgia, serif' : 'system-ui, -apple-system, sans-serif';
    const titleSize = spec.title.length > 12 ? 25 : 31;
    ctx.font = `700 ${titleSize}px ${fontFamily}`;
    ctx.fillText(spec.title, x0 + cw * 0.5, y0 + ch * 0.43);

    ctx.fillStyle = spec.border;
    ctx.font = `600 14px system-ui, -apple-system, sans-serif`;
    ctx.fillText(spec.sub, x0 + cw * 0.5, y0 + ch * 0.72);
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new T.Color('#fff0d2'),
    emissiveIntensity: 0.22,
    roughness: 0.45,
    metalness: 0.05,
  });
  glowList.push({ mat, day: 0.20, night: 1.45 });

  const parts = [];
  function addSign(slotKey, x, y, z, width, height, nx, nz, doubleSided = false) {
    const spec = SIGN_SLOTS[slotKey];
    if (!spec) return;
    const u0 = (spec.col + 0.01) / cols;
    const u1 = (spec.col + 0.99) / cols;
    const v1 = 1 - (spec.row + 0.01) / rows;
    const v0 = 1 - (spec.row + 0.99) / rows;

    const pushFace = (fx, fz, offsetSign) => {
      const yaw = Math.atan2(fx, fz);
      const g = new T.PlaneGeometry(width, height);
      const uv = g.attributes.uv;
      uv.setXY(0, u0, v1);
      uv.setXY(1, u1, v1);
      uv.setXY(2, u0, v0);
      uv.setXY(3, u1, v0);
      uv.needsUpdate = true;
      g.rotateY(yaw);
      g.translate(x + fx * (0.04 * offsetSign), y, z + fz * (0.04 * offsetSign));
      parts.push(g.index ? g.toNonIndexed() : g);
    };

    pushFace(nx, nz, 1);
    if (doubleSided) pushFace(-nx, -nz, 1);
  }

  function build(name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    if (!merged) return null;
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { addSign, build };
}

function ringEdges(ring) {
  let a2 = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a2 += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  const ccw = a2 > 0;
  const edges = [];
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const ux = dx / len, uz = dz / len;
    const nx = ccw ? uz : -uz;
    const nz = ccw ? -ux : ux;
    edges.push({
      idx: i,
      ax, az, bx, bz,
      mx: (ax + bx) * 0.5,
      mz: (az + bz) * 0.5,
      ux, uz, nx, nz,
      len,
      yaw: Math.atan2(-uz, ux),
    });
  }
  return edges;
}

// Helper: sloped canvas retail awning with optional alternating stripes & dark-iron side struts
function addRetailAwning(m, cx, yTop, cz, width, depth, drop, ux, uz, nx, nz, yaw, colA, colB = null) {
  const slope = Math.atan2(drop, depth);
  const slantD = Math.hypot(depth, drop);
  const cy = yTop - drop * 0.5;
  const ax = cx + nx * (depth * 0.5);
  const az = cz + nz * (depth * 0.5);

  if (colB) {
    const stripes = Math.max(5, Math.round(width / 0.85));
    const sw = width / stripes;
    for (let i = 0; i < stripes; i++) {
      const off = -width * 0.5 + (i + 0.5) * sw;
      const col = i % 2 === 0 ? colA : colB;
      m.box(sw + 0.01, 0.08, slantD, ax + ux * off, cy, az + uz * off, col, 3, yaw, slope);
      // Front vertical valance scallop strip
      m.box(sw + 0.01, 0.28, 0.06, cx + ux * off + nx * (depth + 0.02), yTop - drop - 0.12, cz + uz * off + nz * (depth + 0.02), col, 3, yaw);
    }
  } else {
    m.box(width, 0.09, slantD, ax, cy, az, colA, 3, yaw, slope);
    m.box(width, 0.28, 0.06, cx + nx * (depth + 0.02), yTop - drop - 0.12, cz + nz * (depth + 0.02), colA, 3, yaw);
  }
  // Dark bronze iron side brackets & wall mounting ledger bar
  m.box(width + 0.12, 0.10, 0.10, cx + nx * 0.04, yTop + 0.02, cz + nz * 0.04, P.bronzeDark, 4, yaw);
  for (const s of [-0.46, 0.46]) {
    const bx = cx + ux * (width * s);
    const bz = cz + uz * (width * s);
    m.box(0.06, 0.06, depth * 0.85, bx + nx * (depth * 0.42), yTop - drop - 0.18, bz + nz * (depth * 0.42), P.ironBlack, 4, yaw);
  }
}

// Helper: cantilevered apartment balcony with concrete slab & black wrought-iron picket railing
function addApartmentBalcony(m, bx, yFloor, bz, width, depth, ux, uz, nx, nz, yaw) {
  const cx = bx + nx * (depth * 0.5 + 0.04);
  const cz = bz + nz * (depth * 0.5 + 0.04);
  // Concrete cantilevered balcony slab
  m.box(width + 0.16, 0.20, depth + 0.12, cx, yFloor - 0.08, cz, P.concrete, 4, yaw);
  // Front top & bottom black iron rails
  const fx = bx + nx * (depth + 0.04);
  const fz = bz + nz * (depth + 0.04);
  m.box(width + 0.08, 0.055, 0.055, fx, yFloor + 1.04, fz, P.ironBlack, 4, yaw);
  m.box(width + 0.08, 0.045, 0.045, fx, yFloor + 0.14, fz, P.ironBlack, 4, yaw);
  // Vertical iron balusters along front
  const pickets = Math.max(4, Math.round(width / 0.48));
  for (let i = 0; i <= pickets; i++) {
    const off = -width * 0.5 + (i / pickets) * width;
    const thick = (i === 0 || i === pickets) ? 0.055 : 0.032;
    m.box(thick, 0.96, thick, fx + ux * off, yFloor + 0.56, fz + uz * off, P.ironBlack, 4, yaw);
  }
  // Left & right side return rails
  for (const s of [-1, 1]) {
    const sx = bx + ux * (s * width * 0.5) + nx * (depth * 0.5 + 0.04);
    const sz = bz + uz * (s * width * 0.5) + nz * (depth * 0.5 + 0.04);
    m.box(0.05, 0.055, depth, sx, yFloor + 1.04, sz, P.ironBlack, 4, yaw);
    m.box(0.04, 0.045, depth, sx, yFloor + 0.14, sz, P.ironBlack, 4, yaw);
    m.box(0.035, 0.92, 0.035, sx, yFloor + 0.56, sz, P.ironBlack, 4, yaw);
  }
}

// Helper: warm glowing red/gold Asian hanging lantern under awning eaves (Chi Hotpot / O-ishi)
function addHangingLantern(m, glow, x, y, z, colorHex = '#d42c24') {
  m.cyl(0.015, 0.015, 0.34, 5, x, y + 0.28, z, P.ironBlack, 4);
  m.cyl(0.11, 0.11, 0.06, 8, x, y + 0.14, z, P.ironBlack, 4);
  m.cyl(0.10, 0.10, 0.06, 8, x, y - 0.14, z, P.ironBlack, 4);
  glow.sphere(0.17, x, y, z, colorHex, 7);
}

// Helper: warm exterior limestone pier sconce
function addPierSconce(m, glow, x, y, z, nx, nz, yaw) {
  m.box(0.20, 0.42, 0.16, x + nx * 0.14, y, z + nz * 0.14, P.bronzeDark, 4, yaw);
  glow.box(0.14, 0.26, 0.12, x + nx * 0.22, y + 0.02, z + nz * 0.22, '#ffdfa0', yaw);
}

// Helper: Silver Dipper outdoor wooden-and-teal picnic bench & table
function addPicnicTable(m, x, y, z, yaw) {
  // Tabletop
  m.box(1.95, 0.08, 0.82, x, y + 0.74, z, P.woodWarm, 3, yaw);
  // Teal painted metal A-frame legs
  for (const s of [-0.72, 0.72]) {
    const lx = x + Math.cos(yaw) * s;
    const lz = z - Math.sin(yaw) * s;
    m.box(0.08, 0.76, 1.38, lx, y + 0.37, lz, P.dipperTeal, 4, yaw);
  }
  // Twin side benches
  for (const bs of [-0.62, 0.62]) {
    const bx = x + Math.sin(yaw) * bs;
    const bz = z + Math.cos(yaw) * bs;
    m.box(1.95, 0.07, 0.30, bx, y + 0.44, bz, P.woodWarm, 3, yaw);
  }
}

// Small animated group of 4 students outside Silver Dipper holding ice cream cones (1 draw call!)
function buildSilverDipperStudents(groundFn, material) {
  const group = new T.Group();
  group.name = 'Silver Dipper Ice Cream Students';
  const people = [
    { x: 816.2, z: 778.8, yaw: 1.95, top: P.purdueGold, pants: P.denim, skin: P.skinA, scoop: P.scoopMint, phase: 0.0 },
    { x: 817.4, z: 777.8, yaw: -1.15, top: P.hoodieBlack, pants: P.denim, skin: P.skinB, scoop: P.scoopPink, phase: 1.4 },
    { x: 819.3, z: 773.6, yaw: 2.35, top: P.sweaterTeal, pants: P.charcoal, skin: P.skinC, scoop: P.scoopCream, phase: 2.8 },
    { x: 820.6, z: 772.9, yaw: -0.75, top: P.jacketBurgundy, pants: P.denim, skin: P.skinA, scoop: P.scoopMint, phase: 4.1 },
  ];

  const batch = makeBatch();
  for (const p of people) {
    const gy = groundFn(p.x, p.z);
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    // Legs
    for (const s of [-0.10, 0.10]) {
      batch.cyl(0.07, 0.065, 0.78, 6, p.x + rx * s, gy + 0.39, p.z + rz * s, p.pants, 0);
    }
    // Torso
    batch.box(0.38, 0.56, 0.22, p.x, gy + 1.06, p.z, p.top, 0, p.yaw);
    // Backpack on student
    batch.box(0.28, 0.38, 0.14, p.x - fx * 0.16, gy + 1.08, p.z - fz * 0.16, P.ironBlack, 0, p.yaw);
    // Head & hair
    batch.sphere(0.14, p.x, gy + 1.49, p.z, p.skin, 0, 7);
    batch.sphere(0.145, p.x - fx * 0.02, gy + 1.54, p.z - fz * 0.02, P.bronzeDark, 0, 6);
    // Arms (right hand raised holding waffle cone + scoop of Silver Dipper ice cream!)
    batch.cyl(0.05, 0.045, 0.48, 5, p.x - rx * 0.24, gy + 1.02, p.z - rz * 0.24, p.top, 0);
    const hx = p.x + rx * 0.20 + fx * 0.24;
    const hz = p.z + rz * 0.20 + fz * 0.24;
    batch.box(0.10, 0.10, 0.36, p.x + rx * 0.22 + fx * 0.12, gy + 1.15, p.z + rz * 0.22 + fz * 0.12, p.top, 0, p.yaw, -0.35);
    // Waffle cone + ice cream scoop
    batch.cyl(0.045, 0.012, 0.15, 6, hx, gy + 1.24, hz, P.coneTan, 0);
    batch.sphere(0.055, hx, gy + 1.34, hz, p.scoop, 0, 6);
  }
  const mesh = batch.build(material, 'Silver Dipper Students Mesh', true);
  if (mesh) {
    mesh.matrixAutoUpdate = true;
    group.add(mesh);
  }
  return { group, mesh };
}

// Tenant specifications mapped onto River Market's exact street-facing edges (S River Rd + E State St)
// `t` is fractional position along the edge from start->end; `w` is bay width in meters.
const TENANT_BAYS = [
  // West / S River Rd Wing (Edge 10: [803.1,811.8] -> [820.0,777.4], len=38.3m, moving South->North!)
  { edgeIdx: 10, t: 0.85, w: 9.2, slot: 'silverDipper', awningA: P.dipperTeal, awningB: P.dipperCream, glowHex: '#fff0cc', isSilverDipper: true },
  { edgeIdx: 10, t: 0.56, w: 7.4, slot: 'eyebrow',      awningA: P.burgundy,   awningB: null,          glowHex: '#ffe1a8' },
  { edgeIdx: 10, t: 0.26, w: 7.8, slot: 'natGuard',     awningA: P.navy,       awningB: null,          glowHex: '#ffe8be' },
  // Recessed central S River Rd bays (Edge 8: Chi Hotpot, Edge 7: DAKSHIN)
  { edgeIdx: 8,  t: 0.50, w: 9.2, slot: 'chiHotpot',    awningA: P.chiliRed,   awningB: P.charcoal,    glowHex: '#ffd48a', lanterns: 4 },
  { edgeIdx: 7,  t: 0.50, w: 10.4, slot: 'dakshin',     awningA: P.saffron,    awningB: P.burgundy,    glowHex: '#ffcf78' },
  // North / E State St Wing (Edge 16: [830.6,774.0] -> [864.9,790.9], len=38.2m, moving West->East!)
  { edgeIdx: 16, t: 0.16, w: 7.4, slot: 'silverDipper', awningA: P.dipperTeal, awningB: P.dipperCream, glowHex: '#fff0cc' },
  { edgeIdx: 16, t: 0.42, w: 7.4, slot: 'edwardJones',  awningA: P.forest,     awningB: null,          glowHex: '#ffe8bc' },
  { edgeIdx: 16, t: 0.68, w: 7.6, slot: 'oishi',        awningA: P.charcoal,   awningB: P.oishiRed,    glowHex: '#ffd894', lanterns: 3 },
  { edgeIdx: 16, t: 0.90, w: 6.4, slot: 'happyChina',   awningA: P.crimson,    awningB: P.goldTrim,    glowHex: '#ffd482' },
  // Central E State St Wing (Edge 18: [864.4,792.0] -> [896.5,807.8], len=35.8m)
  { edgeIdx: 18, t: 0.28, w: 10.2, slot: 'riverMarket', awningA: P.bronzeDark, awningB: null,          glowHex: '#ffe5ad', isLeasingEntry: true },
  { edgeIdx: 18, t: 0.78, w: 8.6,  slot: 'interstate',  awningA: P.batteryGreen, awningB: null,        glowHex: '#e8f5d2' },
  // East E State St Wing (Edge 20: [897.1,806.6] -> [930.9,823.2], len=37.7m)
  { edgeIdx: 20, t: 0.82, w: 8.8,  slot: 'stateFarm',   awningA: P.stateFarmRed, awningB: null,        glowHex: '#fff0d2' },
];

export function buildRiverMarket(scene, world, material) {
  const rec = (world.buildings || []).find((b) => b.id === RIVER_MARKET_ID);
  if (!rec || !rec.ring || rec.ring.length < 4) {
    return () => {};
  }

  const group = new T.Group();
  group.name = 'River Market Apartments & Silver Dipper';
  const m = makeBatch();
  const glow = makeGlowBatch();
  const glowList = [];
  const signs = createSignAtlas(glowList);

  const groundFn = world.baseGround || world.ground;
  const ring = rec.ring;
  let minG = Infinity, maxG = -Infinity;
  for (const [rx, rz] of ring) {
    const g = groundFn(rx, rz);
    if (g < minG) minG = g;
    if (g > maxG) maxG = g;
  }
  const baseY = minG;
  const sink = 1.8;
  const podiumH = 4.45;
  const topY = baseY + RIVER_MARKET_HEIGHT;
  const upperH = topY - (baseY + podiumH);
  const edges = ringEdges(ring);

  // 1. Layered Architectural Extruded Massing (Limestone retail podium + Warm red-brown brick residential core + Roof cap)
  m.extrude(ring, baseY - sink, podiumH + sink, P.limestone, 3);
  m.extrude(ring, baseY + podiumH, upperH, P.brickMain, 1);
  m.extrude(ring, topY - 0.16, 0.24, P.roofDark, 4);

  // 2. Three Signature Stepped Chamfered Corner Towers (NW Silver Dipper, NE State Farm, SW River Rd)
  const cornerTowers = [
    { cx: 826.0, cz: 778.8, yaw: -0.456, w: 10.6, d: 10.6, hBoost: 1.75 }, // NW Silver Dipper Anchor Tower
    { cx: 929.8, cz: 829.8, yaw: -0.456, w: 10.2, d: 10.2, hBoost: 1.55 }, // NE State Farm Corner Tower
    { cx: 780.2, cz: 873.5, yaw: -0.456, w: 10.2, d: 10.2, hBoost: 1.55 }, // SW River Rd Corner Tower
  ];
  for (const tw of cornerTowers) {
    const th = tw.hBoost;
    m.box(tw.w, th, tw.d, tw.cx, topY + th * 0.5 - 0.1, tw.cz, P.brickWarm, 1, tw.yaw);
    m.box(tw.w + 0.55, 0.36, tw.d + 0.55, tw.cx, topY + th + 0.08, tw.cz, P.limestoneLight, 3, tw.yaw);
    m.box(tw.w + 0.85, 0.28, tw.d + 0.85, tw.cx, topY + th - 0.22, tw.cz, P.bronzeDark, 4, tw.yaw);
  }

  // 3. Street-Facing Architectural Articulation (Cornices, Pilasters, Recessed Balconies, Tall Loft Windows, Sconces)
  const streetEdges = new Set([1, 2, 3, 5, 7, 8, 10, 12, 13, 14, 16, 18, 20, 22, 23, 24, 26]);
  const floorYs = [baseY + 6.4, baseY + 10.1, baseY + 13.8];

  for (const e of edges) {
    const isStreet = streetEdges.has(e.idx);
    // Rusticated lower water-table plinth & podium entablature belt course on every exterior edge
    m.box(e.len + 0.24, 0.90 + sink, 0.30, e.mx + e.nx * 0.10, baseY + (0.90 - sink) * 0.5, e.mz + e.nz * 0.10, P.plinthStone, 3, e.yaw);
    m.box(e.len + 0.36, 0.48, 0.46, e.mx + e.nx * 0.20, baseY + podiumH, e.mz + e.nz * 0.20, P.limestoneLight, 3, e.yaw);
    // Upper brick parapet coping & bracketed cornice
    m.box(e.len + 0.44, 0.44, 0.56, e.mx + e.nx * 0.22, topY - 0.12, e.mz + e.nz * 0.22, P.limestoneLight, 3, e.yaw);
    m.box(e.len + 0.28, 0.46, 0.34, e.mx + e.nx * 0.12, topY + 0.30, e.mz + e.nz * 0.12, P.brickDark, 1, e.yaw);

    if (e.len < 3.2) continue;

    // Stepped decorative gable/pediment accent at midpoints of main street wings
    if (e.idx === 10 || e.idx === 16 || e.idx === 18 || e.idx === 20 || e.idx === 5) {
      const pedW = Math.min(11.0, e.len * 0.34);
      m.box(pedW, 1.15, 0.48, e.mx + e.nx * 0.18, topY + 0.80, e.mz + e.nz * 0.18, P.brickBuff, 1, e.yaw);
      m.box(pedW + 0.45, 0.26, 0.62, e.mx + e.nx * 0.22, topY + 1.42, e.mz + e.nz * 0.22, P.limestoneLight, 3, e.yaw);
    }

    // Rhythmic vertical bays along every edge >= 3.2m
    const bayStep = isStreet ? 4.4 : 5.4;
    const bays = Math.max(1, Math.floor((e.len - 1.2) / bayStep));
    const span = Math.max(2.0, e.len - 1.4);
    const step = span / bays;

    for (let i = 0; i < bays; i++) {
      const along = -span * 0.5 + (i + 0.5) * step;
      const bx = e.mx + e.ux * along;
      const bz = e.mz + e.uz * along;

      // Vertical architectural brick/limestone pilasters between bays on street facades
      if (isStreet && i > 0) {
        const pAlong = -span * 0.5 + i * step;
        const px = e.mx + e.ux * pAlong;
        const pz = e.mz + e.uz * pAlong;
        m.box(0.46, podiumH - 0.3, 0.32, px + e.nx * 0.14, baseY + podiumH * 0.5, pz + e.nz * 0.14, P.limestoneLight, 3, e.yaw);
        if (i % 2 === 0) {
          m.box(0.42, upperH - 0.5, 0.28, px + e.nx * 0.12, baseY + podiumH + upperH * 0.5, pz + e.nz * 0.12, P.brickBuff, 1, e.yaw);
          addPierSconce(m, glow, px, baseY + 3.05, pz, e.nx, e.nz, e.yaw);
        }
      }

      // Ground-floor bronze-framed retail glazing along street facades (courtyard rear gets residential windows)
      if (isStreet) {
        const gw = Math.min(step * 0.78, 3.35);
        const locG = groundFn(bx + e.nx * 0.5, bz + e.nz * 0.5);
        const sillY = Math.max(baseY + 0.72, locG + 0.52);
        const topWinY = baseY + 3.72;
        const winH = Math.max(1.5, topWinY - sillY);
        const winCY = sillY + winH * 0.5;
        m.box(gw + 0.18, winH + 0.14, 0.24, bx + e.nx * 0.08, winCY, bz + e.nz * 0.08, P.bronzeDark, 4, e.yaw);
        m.box(gw - 0.06, winH - 0.06, 0.16, bx + e.nx * 0.11, winCY, bz + e.nz * 0.11, P.glassRetail, 2, e.yaw);
        // Subtle vertical storefront mullion bar + warm interior retail glow
        m.box(0.08, winH, 0.22, bx + e.nx * 0.14, winCY, bz + e.nz * 0.14, P.bronzeDark, 4, e.yaw);
        glow.box(gw - 0.22, winH - 0.26, 0.08, bx + e.nx * 0.16, winCY, bz + e.nz * 0.16, '#ffe6b3', e.yaw);
      }

      // Upper 3 residential floors: paired tall loft windows + cantilevered black iron balconies on alternating street bays
      const hasBalcony = isStreet && e.len >= 10 && (i % 2 === 1);
      for (let f = 0; f < floorYs.length; f++) {
        const wy = floorYs[f];
        const ww = hasBalcony ? Math.min(2.35, step * 0.58) : Math.min(1.95, step * 0.48);
        const wh = hasBalcony ? 2.45 : 2.10;
        // Limestone sill & lintel
        m.box(ww + 0.28, 0.20, 0.34, bx + e.nx * 0.14, wy - wh * 0.5 - 0.08, bz + e.nz * 0.14, P.limestoneLight, 3, e.yaw);
        m.box(ww + 0.32, 0.24, 0.36, bx + e.nx * 0.15, wy + wh * 0.5 + 0.10, bz + e.nz * 0.15, P.limestoneLight, 3, e.yaw);
        // Dark bronze window sash & deep glazed pane
        m.box(ww + 0.12, wh + 0.06, 0.20, bx + e.nx * 0.07, wy, bz + e.nz * 0.07, P.bronzeDark, 4, e.yaw);
        m.box(ww - 0.04, wh - 0.08, 0.14, bx + e.nx * 0.10, wy, bz + e.nz * 0.10, P.glassDark, 2, e.yaw);
        // Center mullion
        m.box(0.07, wh, 0.18, bx + e.nx * 0.13, wy, bz + e.nz * 0.13, P.bronzeDark, 4, e.yaw);
        // Warm residential apartment window glow (~65% lit for lived-in college atmosphere)
        if ((e.idx * 5 + i * 7 + f * 3) % 3 !== 0) {
          const tint = (i + f) % 2 === 0 ? '#ffdfa0' : '#ffcf7d';
          glow.box(ww - 0.20, wh - 0.22, 0.08, bx + e.nx * 0.14, wy, bz + e.nz * 0.14, tint, e.yaw);
        }
        // Signature River Market cantilevered black wrought-iron apartment balconies
        if (hasBalcony) {
          addApartmentBalcony(m, bx, wy - wh * 0.5 - 0.04, bz, ww + 0.55, 1.05, e.ux, e.uz, e.nx, e.nz, e.yaw);
        }
      }
    }
  }

  // 4. Custom Retail Storefronts: Striped Awnings, Signboards, Lanterns, Planters & Leasing Canopy
  const edgeByIdx = new Map(edges.map((e) => [e.idx, e]));
  for (const bay of TENANT_BAYS) {
    const e = edgeByIdx.get(bay.edgeIdx);
    if (!e) continue;
    const cx = e.ax + (e.bx - e.ax) * bay.t;
    const cz = e.az + (e.bz - e.az) * bay.t;
    const locG = groundFn(cx + e.nx * 1.0, cz + e.nz * 1.0);

    // Fascia signboard backing box + crisp illuminated canvas sign above awning
    const signW = Math.min(bay.w * 0.72, 5.4);
    const signH = bay.isSilverDipper ? 1.18 : 0.96;
    const signY = baseY + 4.42;
    m.box(signW + 0.22, signH + 0.18, 0.26, cx + e.nx * 0.24, signY, cz + e.nz * 0.24, P.bronzeDark, 4, e.yaw);
    signs.addSign(bay.slot, cx + e.nx * 0.36, signY, cz + e.nz * 0.36, signW, signH, e.nx, e.nz, false);

    if (bay.isLeasingEntry) {
      // Grand bronze-and-glass architectural entry marquee + twin stone boxwood planters for River Market Leasing Office
      m.box(bay.w * 0.78, 0.28, 2.35, cx + e.nx * 1.18, baseY + 3.62, cz + e.nz * 1.18, P.bronzeDark, 4, e.yaw);
      m.box(bay.w * 0.74, 0.08, 2.15, cx + e.nx * 1.18, baseY + 3.74, cz + e.nz * 1.18, P.goldTrim, 4, e.yaw);
      glow.box(bay.w * 0.66, 0.08, 1.55, cx + e.nx * 1.18, baseY + 3.46, cz + e.nz * 1.18, '#ffe7b3', e.yaw);
      for (const s of [-1, 1]) {
        const px = cx + e.ux * (s * 3.15) + e.nx * 1.45;
        const pz = cz + e.uz * (s * 3.15) + e.nz * 1.45;
        const py = groundFn(px, pz);
        m.box(1.15, 0.78, 1.15, px, py + 0.39, pz, P.limestone, 3, e.yaw);
        m.sphere(0.56, px, py + 1.02, pz, P.shrubGreen, 0, 7);
        m.sphere(0.42, px + e.nx * 0.12, py + 1.18, pz + e.nz * 0.12, P.shrubLight, 0, 6);
      }
    } else {
      // Authentic sloped retail fabric awning (striped for Silver Dipper / Chi Hotpot / Dakshin / O-ishi / Happy China!)
      addRetailAwning(m, cx, baseY + 3.68, cz, bay.w, 1.65, 0.62, e.ux, e.uz, e.nx, e.nz, e.yaw, bay.awningA, bay.awningB);
    }

    // Hanging red Asian lanterns beneath Chi Hotpot & O-ishi awnings
    if (bay.lanterns) {
      for (let k = 0; k < bay.lanterns; k++) {
        const off = -bay.w * 0.34 + (k / Math.max(1, bay.lanterns - 1)) * (bay.w * 0.68);
        const lx = cx + e.ux * off + e.nx * 1.38;
        const lz = cz + e.uz * off + e.nz * 1.38;
        addHangingLantern(m, glow, lx, baseY + 2.74, lz, '#ff4838');
      }
    }

    // Special Silver Dipper Hero Corner Details: projecting double-sided blade sign + sidewalk chalkboard menu
    if (bay.isSilverDipper) {
      const bx = cx + e.ux * 4.2 + e.nx * 1.35;
      const bz = cz + e.uz * 4.2 + e.nz * 1.35;
      m.box(0.08, 0.08, 1.95, cx + e.ux * 4.2 + e.nx * 0.98, baseY + 4.35, cz + e.uz * 4.2 + e.nz * 0.98, P.ironBlack, 4, e.yaw);
      m.box(0.16, 1.18, 1.38, bx, baseY + 3.68, bz, P.dipperTeal, 4, e.yaw);
      // Double-sided perpendicular blade sign (normal along e.ux, e.uz so traffic sees it from both directions!)
      signs.addSign('dipperBlade', bx, baseY + 3.68, bz, 1.24, 1.04, e.ux, e.uz, true);

      // Retro Silver Dipper sidewalk A-frame chalkboard menu right beside the entry
      const mx = cx + e.ux * 2.4 + e.nx * 2.15;
      const mz = cz + e.uz * 2.4 + e.nz * 2.15;
      const my = groundFn(mx, mz);
      m.box(0.68, 1.02, 0.08, mx, my + 0.50, mz, P.dipperTeal, 3, e.yaw + 0.35, 0.16);
      m.box(0.68, 1.02, 0.08, mx - e.nx * 0.24, my + 0.50, mz - e.nz * 0.24, P.dipperTeal, 3, e.yaw + 0.35, -0.16);
      m.box(0.56, 0.78, 0.10, mx, my + 0.54, mz, P.ironBlack, 0, e.yaw + 0.35, 0.16);

      // Black wrought-iron patio trash receptacle
      const tx = cx - e.ux * 3.8 + e.nx * 2.05;
      const tz = cz - e.uz * 3.8 + e.nz * 2.05;
      m.cyl(0.28, 0.24, 0.92, 8, tx, groundFn(tx, tz) + 0.46, tz, P.ironBlack, 4);
    }

    // Subtle warm entrance mat / threshold glow right beneath retail doors
    if (Math.abs(locG - baseY) < 2.2) {
      m.box(1.9, 0.06, 0.85, cx + e.nx * 0.55, locG + 0.04, cz + e.nz * 0.55, P.concreteDark, 4, e.yaw);
    }
  }

  // 5. Silver Dipper Outdoor Patio Seating (NW corner concrete apron, cleanly clear of parking stalls!)
  const patioTables = [
    { x: 817.6, z: 776.2, yaw: 0.46 },
    { x: 822.4, z: 771.6, yaw: -1.11 },
  ];
  for (const pt of patioTables) {
    addPicnicTable(m, pt.x, groundFn(pt.x, pt.z), pt.z, pt.yaw);
  }
  // Corner teal planter boxes framing Silver Dipper's patio apron
  for (const [px, pz] of [[825.8, 771.2], [815.6, 780.8]]) {
    const py = groundFn(px, pz);
    m.box(1.05, 0.72, 1.05, px, py + 0.36, pz, P.dipperTeal, 3, -0.456);
    m.sphere(0.48, px, py + 0.94, pz, P.shrubGreen, 0, 7);
    m.sphere(0.35, px + 0.08, py + 1.08, pz - 0.06, P.shrubLight, 0, 6);
  }

  // 6. Subtle Rooftop Mechanical Penthouses (tucked cleanly back from parapets)
  for (const [rx, rz, rw, rd, rh] of [
    [848, 792, 6.5, 4.2, 1.85],
    [892, 813, 5.8, 3.8, 1.75],
    [804, 825, 4.6, 6.2, 1.80],
  ]) {
    m.box(rw, rh, rd, rx, topY + rh * 0.5, rz, P.concreteDark, 4, -0.456);
    m.box(rw + 0.22, 0.16, rd + 0.22, rx, topY + rh + 0.06, rz, P.bronzeDark, 4, -0.456);
  }

  // Assemble into strictly 4 draw calls total!
  const structMesh = m.build(material, 'River Market Structure', true);
  if (structMesh) group.add(structMesh);

  const glowMesh = glow.build(glowList, 'River Market Glow');
  if (glowMesh) group.add(glowMesh);

  const signMesh = signs.build('River Market Signage');
  if (signMesh) group.add(signMesh);

  const studentCrowd = buildSilverDipperStudents(groundFn, material);
  if (studentCrowd.mesh) group.add(studentCrowd.group);

  scene.add(group);

  // Distance culling: center (845, 828), base radius 380 -> 0 draw calls at Spawn, PMU, Engineering Fountain, and 210 W Wood!
  const centerX = 845;
  const centerZ = 828;
  const baseRadius = 380;
  let lastX = Infinity;
  let lastZ = Infinity;
  let lastTier = -1;
  let lastEvening = -1;

  return function updateRiverMarket(camera, tier = 1) {
    const evening = world.evening?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.18, 0.72);
      for (const item of glowList) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
    }
    if (group.visible && studentCrowd.mesh) {
      const t = performance.now() * 0.0014;
      studentCrowd.mesh.position.y = Math.sin(t) * 0.018;
    }
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 16) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.15;
    const r = baseRadius * scale;
    const dx = centerX - x;
    const dz = centerZ - z;
    group.visible = dx * dx + dz * dz < r * r;
  };
}
