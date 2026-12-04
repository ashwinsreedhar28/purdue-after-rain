import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Birck Boilermaker Golf Complex — Ackerman-Allen Course (wrapping Tower Acres on the NW)
// + The Iconic Purdue Water Tower ("Tower Acres" namesake hilltop landmark at -924.8, -577.2).
// Audited against Tippecanoe Spring 2025 3 cm/px true-ortho aerials & April 2026 Google Street View.
// All 3D props & structures are merged into low-draw-call batches and strictly distance-culled
// so central campus viewpoints (Engineering Fountain, Bell Tower, WALC, State St) take 0 tris / 0 calls.

// Two 1-story light-tan corrugated metal maintenance barns at 1370 Cherry Ln
// (OSM defaulted both to ~12.3m 4-story towers; Apr 2026 Street View confirms 1-story ~4.9m metal barns).
export const golfCourseHeights = {
  1326355761: 4.9,
  1326355762: 4.9,
};
export const golfCourseIds = [1326355761, 1326355762];

// Exact ground center fitted from 2025 3 cm/px aerial concrete column footings (NW corner of Tower Dr & Slayter Dr)
export const WATER_TOWER_POS = { x: -924.8, z: -577.2 };

export const golfCourseLandmarks = [
  [
    'Ackerman-Allen Golf Course',
    'Ackerman-Allen Golf Course',
    -1175.0,
    -635.0,
    [-1170.0, -565.0, 0.04],
    'Birck Boilermaker Golf Complex · Cherry Ln',
    [-1165.0, -555.0],
    [-1185.0, -640.0],
  ],
  [
    'Purdue Water Tower',
    'Purdue Water Tower',
    WATER_TOWER_POS.x,
    WATER_TOWER_POS.z,
    [-926.0, -536.0, 0.04],
    'Tower Acres · Tower Dr & Slayter Dr',
    [-925.8, -535.7],
    [WATER_TOWER_POS.x, WATER_TOWER_POS.z],
  ],
];

// Primary Ackerman-Allen putting greens (matched 1:1 to real OSM polygons #291, #294, #297, #305, #310, #311, #316, #326)
const PRIMARY_GREENS = [
  { x: -913.3, z: -1029.2, flag: '#cfb991' }, // NE green (#291)
  { x: -1302.8, z: -511.4, flag: '#a6262a' }, // SW green (#294)
  { x: -1329.0, z: -369.2, flag: '#cfb991' }, // Far SW green (#297)
  { x: -977.3, z: -903.8, flag: '#a6262a' },  // North Tower Acres green (#305)
  { x: -929.4, z: -977.3, flag: '#cfb991' },  // NE mid green (#310)
  { x: -1188.6, z: -817.8, flag: '#a6262a' }, // West-central green (#311)
  { x: -1152.7, z: -765.7, flag: '#cfb991' }, // Central green (#316)
  { x: -1284.4, z: -709.1, flag: '#a6262a' }, // Creekside green (#326)
];

// Primary tee boxes (matched to real OSM tee polygons)
const PRIMARY_TEES = [
  { x: -1256.6, z: -626.3, ang: 0.45, par: 'PAR 4' },
  { x: -1276.7, z: -473.4, ang: -0.75, par: 'PAR 3' },
  { x: -1235.3, z: -450.7, ang: 0.25, par: 'PAR 4' },
  { x: -949.1, z: -923.0, ang: -0.65, par: 'PAR 4' },
  { x: -1045.1, z: -770.6, ang: 0.60, par: 'PAR 5' },
  { x: -1231.7, z: -799.6, ang: 0.15, par: 'PAR 4' },
  { x: -968.6, z: -1024.0, ang: 0.72, par: 'PAR 4' },
  { x: -1264.4, z: -677.1, ang: 0.55, par: 'PAR 3' },
];

// Sculpted Pete Dye sand bunkers (warm cream-tan sand traps hugging greens & fairway doglegs per Apr 2026 satellite)
const SAND_BUNKERS = [
  // Greenside bunkers around the 8 primary greens
  { x: -924.0, z: -1012.0, rx: 8.5, rz: 4.8, ang: 0.42 },
  { x: -895.0, z: -1020.0, rx: 7.2, rz: 4.2, ang: -0.30 },
  { x: -1288.0, z: -522.0, rx: 8.2, rz: 4.6, ang: 0.55 },
  { x: -1318.0, z: -498.0, rx: 6.8, rz: 3.9, ang: -0.40 },
  { x: -1310.0, z: -355.0, rx: 8.0, rz: 4.4, ang: 0.65 },
  { x: -960.0, z: -892.0, rx: 9.0, rz: 4.8, ang: -0.52 },
  { x: -1006.0, z: -882.0, rx: 7.8, rz: 4.3, ang: 0.38 },
  { x: -912.0, z: -968.0, rx: 7.5, rz: 4.0, ang: -0.45 },
  { x: -1172.0, z: -826.0, rx: 8.4, rz: 4.5, ang: 0.28 },
  { x: -1138.0, z: -754.0, rx: 8.8, rz: 4.6, ang: 0.60 },
  { x: -1165.0, z: -778.0, rx: 6.5, rz: 3.8, ang: -0.25 },
  { x: -1270.0, z: -720.0, rx: 7.6, rz: 4.1, ang: 0.72 },
  // Fairway dogleg & landing-zone Pete Dye bunkers
  { x: -1168.0, z: -575.0, rx: 9.5, rz: 4.4, ang: 1.25 },
  { x: -1202.0, z: -632.0, rx: 8.6, rz: 4.2, ang: 1.15 },
  { x: -1096.0, z: -815.0, rx: 9.8, rz: 4.6, ang: 0.92 },
  { x: -825.0, z: -912.0, rx: 10.5, rz: 4.8, ang: -0.32 },
  { x: -758.0, z: -832.0, rx: 9.2, rz: 4.3, ang: -0.22 },
  { x: -1132.0, z: -985.0, rx: 10.2, rz: 4.8, ang: 0.78 },
];

function ringMetrics(ring) {
  let sx = 0, sz = 0, area = 0;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % ring.length];
    sx += x1; sz += z1;
    area += x1 * z2 - x2 * z1;
    if (x1 < minX) minX = x1; if (x1 > maxX) maxX = x1;
    if (z1 < minZ) minZ = z1; if (z1 > maxZ) maxZ = z1;
  }
  const n = ring.length || 1;
  return {
    cx: sx / n,
    cz: sz / n,
    area: Math.abs(area) * 0.5,
    w: maxX - minX,
    d: maxZ - minZ,
  };
}

// Classify real OSM golf polygons baked as `grass` or `water` inside the Ackerman-Allen zone
// (NW of Tower Acres: west of x=-1120 or north of z=-740 while west of x=-620, excluding David Ross Rd south lawn #343).
export function classifyGolfArea(type, ring) {
  if (!ring || ring.length < 3) return null;
  const m = ringMetrics(ring);
  const inGolfCorridor =
    (m.cx < -1115 && m.cz < -330 && m.cz > -1085) ||
    (m.cx < -640 && m.cz < -735 && m.cz > -1085);
  if (!inGolfCorridor) return null;

  if (type === 'water') {
    if (m.cx < -1180 && m.cz < -650 && m.cz > -800) return 'creek';
    return null;
  }
  if (type !== 'grass') return null;

  // Exclude the long thin roadside grass strip #343 along W Stadium Ave (-911, -292)
  if (m.cz > -330) return null;

  // 8 large fairways (4,800 - 8,500 m²)
  if (m.area >= 2200) return 'fairway';

  // Putting greens: compact rounded lobes (~380 - 820 m²) near the 8 primary green centers
  for (const g of PRIMARY_GREENS) {
    if (Math.hypot(m.cx - g.x, m.cz - g.z) < 28) return 'green';
  }
  if (m.area >= 370 && m.area <= 850 && Math.max(m.w, m.d) / Math.max(1, Math.min(m.w, m.d)) < 1.9) {
    return 'green';
  }

  // Remaining small rectangular/oval mowed polygons are tee boxes & aprons
  return 'tee';
}

// Reclassify unnamed OSM `path` segments inside Ackerman-Allen as smooth paved concrete golf cart paths
// (while leaving McCormick Woods MTB Trail as natural dirt trail).
export function isGolfCartPath(type, name, mx, mz) {
  if (type !== 'path') return false;
  if (name && /mtb|woods|trail/i.test(name)) return false;
  return (mx < -1115 && mz < -325 && mz > -1100) || (mx < -620 && mz < -790 && mz > -1100);
}

// Vertex color shading for golf fairways (mowed diagonal stripes), putting greens (bentgrass + collar), and tee boxes
const _cFairA = new T.Color('#4d8340');
const _cFairB = new T.Color('#5d964d');
const _cGreenIn = new T.Color('#6db056');
const _cGreenRim = new T.Color('#538c44');
const _cTee = new T.Color('#5b994a');
const _cCreek = new T.Color('#274c5b');
const _cTmp = new T.Color();

export function shadeGolfVertex(kind, x, z, distEdge, outColors) {
  if (kind === 'fairway') {
    // Authentic diagonal ~9m alternating mowed lawn stripes across the fairway
    const stripe = 0.5 + 0.5 * Math.sin((x * 0.78 + z * 0.62) * (Math.PI / 8.5));
    const t = T.MathUtils.smoothstep(stripe, 0.25, 0.75);
    _cTmp.copy(_cFairA).lerp(_cFairB, t);
    // Subtle slightly darker edge blend into surrounding rough
    if (distEdge < 2.4) _cTmp.multiplyScalar(0.92 + 0.08 * (distEdge / 2.4));
    outColors.push(_cTmp.r, _cTmp.g, _cTmp.b);
  } else if (kind === 'green') {
    const u = T.MathUtils.clamp((distEdge - 0.3) / 2.6, 0, 1);
    _cTmp.copy(_cGreenRim).lerp(_cGreenIn, u);
    // Fine bentgrass subtle stripe
    const fine = 0.97 + 0.03 * Math.sin((x - z) * 0.9);
    outColors.push(_cTmp.r * fine, _cTmp.g * fine, _cTmp.b * fine);
  } else if (kind === 'tee') {
    const fine = 0.96 + 0.04 * Math.sin((x + z) * 0.65);
    outColors.push(_cTee.r * fine, _cTee.g * fine, _cTee.b * fine);
  } else {
    outColors.push(_cCreek.r, _cCreek.g, _cCreek.b);
  }
}

function makeBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(geometry, color, finish = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry.index) geometry.dispose();
    const count = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(count * 2), 2));
    tmpColor.set(color);
    const col = new Float32Array(count * 3);
    const fin = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      col[i * 3] = tmpColor.r;
      col[i * 3 + 1] = tmpColor.g;
      col[i * 3 + 2] = tmpColor.b;
      fin[i] = finish;
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('aFinish', new T.Float32BufferAttribute(fin, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, color, finish = 0, ry = 0, rx = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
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

  function finishMesh(material, name, castShadow = true) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    const mesh = new T.Mesh(merged, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.name = name;
    return mesh;
  }

  return { add, box, cyl, finishMesh };
}

// Helper to push raw pre-colored BufferGeometry into a separate sand batch (preserves per-vertex lip shading)
function buildBunkersMesh(world, finishMaterial) {
  const pos = [], col = [];
  const cSand = new T.Color('#e6d8b5');
  const cLip = new T.Color('#bfaa82');
  for (const b of SAND_BUNKERS) {
    const segs = 14;
    const cos = Math.cos(b.ang), sin = Math.sin(b.ang);
    const toW = (lx, lz) => [b.x + lx * cos - lz * sin, b.z + lx * sin + lz * cos];
    const outer = [], inner = [];
    for (let i = 0; i < segs; i++) {
      const t = (i / segs) * Math.PI * 2;
      const lobe = 1.0 + 0.18 * Math.sin(t * 2 + b.x * 0.1) + 0.10 * Math.cos(t * 3 - b.z * 0.1);
      const ox = Math.cos(t) * b.rx * lobe;
      const oz = Math.sin(t) * b.rz * lobe;
      const [wx, wz] = toW(ox, oz);
      const [ix, iz] = toW(ox * 0.74, oz * 0.74);
      outer.push([wx, world.ground(wx, wz) + 0.245, wz]);
      inner.push([ix, world.ground(ix, iz) + 0.280, iz]);
    }
    const center = [b.x, world.ground(b.x, b.z) + 0.292, b.z];
    const pushTri = (a, p, q, ca, cb, cc) => {
      pos.push(a[0], a[1], a[2], p[0], p[1], p[2], q[0], q[1], q[2]);
      col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
    };
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      pushTri(center, inner[j], inner[i], cSand, cSand, cSand);
      pushTri(inner[i], inner[j], outer[j], cSand, cSand, cLip);
      pushTri(inner[i], outer[j], outer[i], cSand, cLip, cLip);
    }
  }
  const n = pos.length / 3;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('aFinish', new T.Float32BufferAttribute(new Float32Array(n).fill(3), 1));
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, finishMaterial);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.name = 'Ackerman-Allen Sand Bunkers';
  return mesh;
}

// Grounded multi-rail wooden golf course perimeter fence (3-rail weathered wood or 2-rail white)
function addWoodenFenceRun(batch, world, points, rails = 3, color = '#8d755a', postSpacing = 3.2) {
  const postH = rails === 3 ? 1.25 : 1.08;
  const railYs = rails === 3 ? [0.42, 0.76, 1.10] : [0.48, 0.92];
  for (let s = 1; s < points.length; s++) {
    const [ax, az] = points[s - 1], [bx, bz] = points[s];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 1) continue;
    const count = Math.max(1, Math.round(len / postSpacing));
    const yaw = Math.atan2(dx, dz);
    for (let i = 0; i < count; i++) {
      const t0 = i / count, t1 = (i + 1) / count;
      const x0 = ax + dx * t0, z0 = az + dz * t0;
      const x1 = ax + dx * t1, z1 = az + dz * t1;
      const y0 = world.ground(x0, z0);
      const y1 = world.ground(x1, z1);
      // Fence post (anchored 0.35m below ground so hills never leave floating posts)
      batch.box(0.13, postH + 0.35, 0.13, x0, y0 + (postH - 0.35) * 0.5, z0, color, 0, yaw);
      // Rails spanning to next post
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5, my = (y0 + y1) * 0.5;
      const pitch = -Math.atan2(y1 - y0, segLen);
      for (const ry of railYs) {
        batch.box(0.055, 0.11, segLen + 0.04, mx, my + ry, mz, color, 0, yaw, pitch);
      }
      if (s === points.length - 1 && i === count - 1) {
        batch.box(0.13, postH + 0.35, 0.13, x1, y1 + (postH - 0.35) * 0.5, z1, color, 0, yaw);
      }
    }
  }
}

// Stylized parked golf cart (4 wheels, cream/white body, black/gold canopy roof, rear bag rack)
function addGolfCart(batch, world, x, z, yaw) {
  const gy = world.ground(x, z) + 0.28;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const b = (w, h, d, lx, ly, lz, col, fin = 0) => {
    const wx = x + lx * cos + lz * sin;
    const wz = z - lx * sin + lz * cos;
    batch.box(w, h, d, wx, gy + ly, wz, col, fin, yaw);
  };
  // Wheels
  for (const sx of [-0.52, 0.52]) {
    for (const sz of [-0.72, 0.72]) b(0.18, 0.38, 0.38, sx, 0.19, sz, '#242629', 0);
  }
  // Chassis & body (white/cream with Purdue gold trim)
  b(1.16, 0.44, 2.15, 0, 0.48, 0, '#e8e4da', 0);
  b(1.18, 0.10, 2.18, 0, 0.68, 0, '#cfb991', 0);
  // Bench seat & steering cowl
  b(1.02, 0.16, 0.56, 0, 0.80, -0.15, '#2b2d30', 0);
  b(1.02, 0.38, 0.12, 0, 1.05, -0.40, '#2b2d30', 0);
  // 4 roof struts + canopy top
  for (const sx of [-0.48, 0.48]) {
    b(0.05, 0.96, 0.05, sx, 1.18, 0.68, '#2b2d30', 0);
    b(0.05, 0.96, 0.05, sx, 1.18, -0.58, '#2b2d30', 0);
  }
  b(1.18, 0.08, 1.56, 0, 1.68, 0.02, '#ece9e1', 0);
  // Golf bag on rear rack
  b(0.26, 0.82, 0.26, -0.22, 1.02, -0.82, '#222428', 0);
  b(0.26, 0.82, 0.26, 0.22, 1.02, -0.82, '#7b2226', 0);
}

// 1-Story Golf Course Maintenance Barns (1326355761 & 1326355762 at 1370 Cherry Ln)
// April 2026 Street View verified: light-tan corrugated metal walls, low-pitched light-gray metal gable roof, roll-up service doors.
function addMaintenanceBarn(batch, world, b) {
  const [x0, z0, x1, z1] = b.box;
  const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
  const w = Math.max(8, x1 - x0);
  const d = Math.max(8, z1 - z0);
  const gy = world.ground(cx, cz);
  const eaveH = 3.85;
  const ridgeH = 1.25;

  // Concrete foundation skirt extending 1.0m underground
  batch.box(w + 0.3, 1.35, d + 0.3, cx, gy - 0.35, cz, '#9a968c', 4);
  // Light-tan corrugated metal walls
  batch.box(w, eaveH, d, cx, gy + eaveH * 0.5, cz, '#c5bca6', 0);
  // White corner trim & eave fascia band
  batch.box(w + 0.18, 0.22, d + 0.18, cx, gy + eaveH - 0.08, cz, '#e6e4de', 0);

  // Low-pitched light-gray standing-seam metal gable roof (sloping across shorter span)
  const alongX = w >= d;
  const halfSpan = (alongX ? d : w) * 0.5 + 0.45;
  const runLen = (alongX ? w : d) + 0.55;
  const slopeLen = Math.hypot(halfSpan, ridgeH);
  const tilt = Math.atan2(ridgeH, halfSpan);
  for (const s of [-1, 1]) {
    if (alongX) {
      batch.box(runLen, 0.14, slopeLen, cx, gy + eaveH + ridgeH * 0.5, cz + s * halfSpan * 0.5, '#bfc4c8', 2, 0, s * tilt, 0);
    } else {
      batch.box(slopeLen, 0.14, runLen, cx + s * halfSpan * 0.5, gy + eaveH + ridgeH * 0.5, cz, '#bfc4c8', 2, 0, 0, -s * tilt);
    }
  }
  // Gable infill triangles approximated cleanly with stepped metal fascia ridge cap
  batch.box(alongX ? runLen : 0.34, 0.22, alongX ? 0.34 : runLen, cx, gy + eaveH + ridgeH + 0.02, cz, '#d8dcdf', 2);

  // Roll-up garage service bay doors on east/north face + small rectangular shop windows
  const doorFaceX = cx + w * 0.5 + 0.05;
  const bayCount = Math.max(2, Math.min(4, Math.floor(d / 5.2)));
  for (let i = 0; i < bayCount; i++) {
    const bz = cz + (i - (bayCount - 1) * 0.5) * 4.6;
    batch.box(0.10, 2.75, 3.1, doorFaceX, gy + 1.42, bz, '#d8d5cc', 0);
    batch.box(0.13, 0.12, 3.22, doorFaceX, gy + 2.84, bz, '#7d786e', 0);
  }
}

// High-DPI CanvasTexture for Birck Boilermaker Golf Complex monument sign
function createGolfSignMaterial() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f2326';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#cfb991';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.fillStyle = '#cfb991';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('PURDUE UNIVERSITY', 256, 46);
  ctx.fillStyle = '#f5f1e6';
  ctx.font = '700 32px Georgia, serif';
  ctx.fillText('BIRCK BOILERMAKER', 256, 92);
  ctx.fillStyle = '#d9c69e';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('ACKERMAN-ALLEN GOLF COURSE', 256, 138);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshLambertMaterial({ map: tex });
}

// High-DPI transparent CanvasTexture for the Purdue Water Tower Motion "P" logo
function createWaterTowerLogoMaterial() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  // Stylized Purdue Motion "P" (italicized slanted block P in Old Gold with thick Black outline)
  ctx.save();
  ctx.translate(256, 128);
  ctx.transform(1, 0, -0.24, 1, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 185px Impact, "Arial Black", sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#181818';
  ctx.strokeText('P', 0, 8);
  ctx.fillStyle = '#cfb991';
  ctx.fillText('P', 0, 8);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#f3e5c3';
  ctx.strokeText('P', 0, 8);
  ctx.restore();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide });
}

// Soft radial glow CanvasTexture for the FAA red aviation obstruction beacon & side markers
function createBeaconHaloTexture(inner, mid, outer) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0.0, inner);
  g.addColorStop(0.28, mid);
  g.addColorStop(1.0, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Helper: build crossed additive glow billboard quad geometry centered at (x, y, z)
function makeGlowCross(x, y, z, size) {
  const parts = [
    new T.PlaneGeometry(size, size).translate(x, y, z),
    new T.PlaneGeometry(size, size).rotateY(Math.PI * 0.5).translate(x, y, z),
    new T.PlaneGeometry(size * 0.85, size * 0.85).rotateX(-Math.PI * 0.5).translate(x, y, z),
  ];
  const nonIdx = parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni !== g) g.dispose();
    return ni;
  });
  const merged = mergeGeometries(nonIdx, false);
  for (const g of nonIdx) g.dispose();
  return merged;
}

// Build the iconic Purdue University Water Tower at (-924.8, -577.2):
// Real 1960 1.5-million-gallon CB&I radial-cone elevated tank — 142 ft (43.3 m) tall × 92 ft (28.0 m) wide
// on 12 battered tubular steel columns + central riser, X-bracing, rooftop safety rail, adjacent NE pump house,
// perimeter chain-link fence, 3 Motion "P" logos, and authentic FAA flashing red apex beacon + 4 steady red side markers.
// (Authentic night lighting: un-floodlit white tank silhouette topped by a live-flashing FAA L-864 red beacon!)
function buildWaterTower(world, finishMaterial) {
  const group = new T.Group();
  group.name = 'Purdue Water Tower';
  const batch = makeBatch();
  const { x, z } = WATER_TOWER_POS;
  const gy = world.ground(x, z);

  const legH = 29.2;           // Column height to tank lower knuckle
  const tankR = 14.0;          // 92 ft wide = 28.0 m diameter
  const tankBellyBot = gy + legH + 1.4; // +30.6 m
  const tankBellyTop = gy + legH + 7.6; // +36.8 m
  const roofPeakY = gy + 40.9;          // Domed roof crown (+40.9 m)
  const apexY = gy + 43.3;              // 142 ft (43.3 m) FAA beacon apex

  // Central concrete foundation plinth + thick central white steel riser cylinder
  batch.cyl(3.1, 3.6, 1.8, 12, x, gy - 0.1, z, '#9e9b93', 4);
  batch.cyl(1.95, 2.15, legH + 1.6, 12, x, gy + (legH + 1.6) * 0.5, z, '#eaece9', 2);

  // 12 battered outer tubular steel columns (fitted to 2025 aerial footings: R_bot = 13.1 m -> R_top = 12.5 m)
  const legCount = 12;
  const botR = 13.1, topR = 12.5;
  const lean = Math.atan2(botR - topR, legH);
  const legLen = Math.hypot(legH, botR - topR);
  const legAngle0 = -0.26; // Matches exact azimuth of footings on 2025 aerial
  for (let i = 0; i < legCount; i++) {
    const a = legAngle0 + (i / legCount) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const midR = (botR + topR) * 0.5;
    const g = new T.CylinderGeometry(0.46, 0.56, legLen, 7);
    g.rotateZ(lean);
    g.rotateY(-a);
    g.translate(x + ca * midR, gy + legH * 0.5, z + sa * midR);
    batch.add(g, '#edf0ed', 2);

    // Square concrete footing pier grounded onto terrain slope
    const fx = x + ca * botR, fz = z + sa * botR;
    const fgy = world.ground(fx, fz);
    batch.box(1.75, 2.2, 1.75, fx, fgy - 0.15, fz, '#b0aca2', 4, -a);

    // 2 tiers of horizontal compression struts + diagonal X-bracing tie rods between adjacent columns
    const a2 = legAngle0 + ((i + 1) / legCount) * Math.PI * 2;
    const ca2 = Math.cos(a2), sa2 = Math.sin(a2);
    const tierFracs = [0.36, 0.72];
    for (const frac of tierFracs) {
      const rr = botR + (topR - botR) * frac;
      const p1x = x + ca * rr, p1z = z + sa * rr;
      const p2x = x + ca2 * rr, p2z = z + sa2 * rr;
      const dx = p2x - p1x, dz = p2z - p1z;
      const span = Math.hypot(dx, dz);
      batch.box(0.24, 0.28, span, (p1x + p2x) * 0.5, gy + legH * frac, (p1z + p2z) * 0.5, '#dde1df', 2, Math.atan2(dx, dz));
    }
    // Single cross-brace X in upper & middle bays (subtle crisp steel tie rods)
    for (const [f0, f1] of [[0.04, 0.36], [0.36, 0.72], [0.72, 0.96]]) {
      const r0 = botR + (topR - botR) * f0;
      const r1 = botR + (topR - botR) * f1;
      const y0 = gy + legH * f0, y1 = gy + legH * f1;
      for (const flip of [0, 1]) {
        const ax = x + (flip ? ca2 : ca) * r0, az = z + (flip ? sa2 : sa) * r0;
        const bx = x + (flip ? ca : ca2) * r1, bz = z + (flip ? sa : sa2) * r1;
        const dx = bx - ax, dy = y1 - y0, dz = bz - az;
        const len = Math.hypot(dx, dy, dz);
        const horiz = Math.hypot(dx, dz);
        const yaw = Math.atan2(dx, dz);
        const pitch = -Math.atan2(dy, horiz);
        const rod = new T.BoxGeometry(0.085, 0.085, len);
        rod.rotateX(pitch);
        rod.rotateY(yaw);
        rod.translate((ax + bx) * 0.5, (y0 + y1) * 0.5, (az + bz) * 0.5);
        batch.add(rod, '#d6dcda', 2);
      }
    }
  }

  // Authentic CB&I 1.5 MG radial-cone / toro-ellipsoidal elevated steel tank (LatheGeometry, 24 segments)
  const lathePts = [
    new T.Vector2(1.95, 28.0),
    new T.Vector2(6.2, 28.55),
    new T.Vector2(10.8, 29.35),
    new T.Vector2(13.3, 30.15),
    new T.Vector2(13.95, 30.85),
    new T.Vector2(14.0, 36.8),
    new T.Vector2(13.75, 37.8),
    new T.Vector2(12.6, 38.95),
    new T.Vector2(9.2, 40.15),
    new T.Vector2(4.6, 40.75),
    new T.Vector2(0.01, 40.95),
  ];
  const tankGeo = new T.LatheGeometry(lathePts, 24);
  tankGeo.translate(x, gy, z);
  batch.add(tankGeo, '#f2f3f0', 2);

  // Balcony catwalk ring & safety handrail around the tank lower knuckle (y = gy + 30.45 m)
  const catGeo = new T.TorusGeometry(tankR + 0.58, 0.18, 5, 24);
  catGeo.rotateX(Math.PI * 0.5);
  catGeo.translate(x, tankBellyBot - 0.15, z);
  batch.add(catGeo, '#d7dcd9', 2);

  const railGeo = new T.TorusGeometry(tankR + 0.72, 0.07, 4, 24);
  railGeo.rotateX(Math.PI * 0.5);
  railGeo.translate(x, tankBellyBot + 0.85, z);
  batch.add(railGeo, '#cfd4d2', 2);

  // Rooftop circular safety handrail ring (R = 8.9 m, clearly visible on 2025 aerial) + rooftop service grating
  const roofRailGeo = new T.TorusGeometry(8.9, 0.08, 4, 24);
  roofRailGeo.rotateX(Math.PI * 0.5);
  roofRailGeo.translate(x, gy + 41.05, z);
  batch.add(roofRailGeo, '#d4d8d6', 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    batch.box(0.08, 0.95, 0.08, x + Math.cos(a) * 8.9, gy + 40.6, z + Math.sin(a) * 8.9, '#cfd4d2', 2);
  }

  // Central rooftop access platform, vent cupola & FAA obstruction beacon mast rising to 142 ft (43.3 m)
  batch.box(3.4, 0.16, 4.2, x - 0.6, roofPeakY + 0.22, z - 0.8, '#bfc6c8', 2, 0.52);
  batch.cyl(0.95, 1.15, 0.75, 10, x, roofPeakY + 0.35, z, '#e3e6e4', 2);
  batch.cyl(0.09, 0.13, 2.05, 6, x, roofPeakY + 1.45, z, '#cfd4d2', 2);

  // Adjacent NE gabled water-utility pump house (measured from 2025 aerial: center -918.2, -594.2, ~16.5m x 5.2m, angled -32 deg)
  {
    const px = -918.2, pz = -594.2, pYaw = -0.56;
    const pgy = world.ground(px, pz);
    const pw = 16.4, pd = 5.2, peave = 3.2, pridge = 1.25;
    batch.box(pw + 0.25, 1.3, pd + 0.25, px, pgy - 0.3, pz, '#949087', 4, pYaw);
    batch.box(pw, peave, pd, px, pgy + peave * 0.5, pz, '#b9b4a8', 0, pYaw);
    const halfSpan = pd * 0.5 + 0.35;
    const slopeLen = Math.hypot(halfSpan, pridge);
    const tilt = Math.atan2(pridge, halfSpan);
    const cY = Math.cos(pYaw), sY = Math.sin(pYaw);
    for (const s of [-1, 1]) {
      const lx = 0, lz = s * halfSpan * 0.5;
      const wx = px + lx * cY + lz * sY;
      const wz = pz - lx * sY + lz * cY;
      const roof = new T.BoxGeometry(pw + 0.5, 0.14, slopeLen);
      roof.rotateX(s * tilt);
      roof.rotateY(pYaw);
      roof.translate(wx, pgy + peave + pridge * 0.5, wz);
      batch.add(roof, '#7d8286', 2);
    }
    // Pump house steel service door facing SE toward the access drive
    const doorWx = px + (pw * 0.36) * cY + (pd * 0.5 + 0.05) * sY;
    const doorWz = pz - (pw * 0.36) * sY + (pd * 0.5 + 0.05) * cY;
    batch.box(1.15, 2.2, 0.10, doorWx, pgy + 1.12, doorWz, '#4c5257', 2, pYaw);
  }

  // Perimeter security fence posts & top rail around the circular compound lawn (R = 18.6 m, clear of NE pump house)
  const fenceR = 18.6;
  const fenceN = 28;
  for (let i = 0; i < fenceN; i++) {
    const a1 = (i / fenceN) * Math.PI * 2;
    const a2 = ((i + 1) / fenceN) * Math.PI * 2;
    const fx1 = x + Math.cos(a1) * fenceR, fz1 = z + Math.sin(a1) * fenceR;
    const fx2 = x + Math.cos(a2) * fenceR, fz2 = z + Math.sin(a2) * fenceR;
    // Skip northern segment overlapping the NE pump house footprint
    if (fx1 > -927 && fx1 < -908 && fz1 < -588) continue;
    const fy1 = world.ground(fx1, fz1), fy2 = world.ground(fx2, fz2);
    batch.cyl(0.045, 0.045, 2.15, 4, fx1, fy1 + 1.05, fz1, '#7a8084', 2);
    if (fx2 > -927 && fx2 < -908 && fz2 < -588) continue;
    const dx = fx2 - fx1, dy = fy2 - fy1, dz = fz2 - fz1;
    const len = Math.hypot(dx, dy, dz);
    const rail = new T.BoxGeometry(0.05, 0.05, len);
    rail.rotateX(-Math.atan2(dy, Math.hypot(dx, dz)));
    rail.rotateY(Math.atan2(dx, dz));
    rail.translate((fx1 + fx2) * 0.5, (fy1 + fy2) * 0.5 + 2.02, (fz1 + fz2) * 0.5);
    batch.add(rail, '#858b90', 2);
  }

  const towerMesh = batch.finishMesh(finishMaterial, 'Purdue Water Tower Structure', true);
  if (towerMesh) group.add(towerMesh);

  // 3 Curved Purdue Motion "P" logos wrapping the cylindrical belly wall (South toward Slayter/Tower Dr, ENE toward Mackey/Ross-Ade, WNW toward Golf/Cherry Ln)
  const logoMat = createWaterTowerLogoMaterial();
  const logoParts = [];
  const logoMidY = (tankBellyBot + tankBellyTop) * 0.5;
  for (const rotY of [0.02, Math.PI * 0.68, Math.PI * 1.35]) {
    const patch = new T.CylinderGeometry(tankR + 0.14, tankR + 0.14, 5.5, 12, 1, true, -0.44, 0.88);
    patch.rotateY(rotY);
    patch.translate(x, logoMidY, z);
    const ni = patch.index ? patch.toNonIndexed() : patch;
    if (patch.index) patch.dispose();
    logoParts.push(ni);
  }
  const mergedLogos = mergeGeometries(logoParts, false);
  for (const p of logoParts) p.dispose();
  const logoMesh = new T.Mesh(mergedLogos, logoMat);
  logoMesh.name = 'Purdue Water Tower Logo';
  group.add(logoMesh);

  // --- Authentic FAA Aviation Obstruction Lighting (NO floodlighting on tank; flashing red apex beacon + 4 steady red side markers) ---
  // 1. Primary Flashing Red FAA L-864 Aviation Beacon at 142 ft (43.3 m) apex + soft additive red glow halo
  const beaconMat = new T.MeshBasicMaterial({ color: '#ff362b' });
  const beacon = new T.Mesh(new T.SphereGeometry(0.32, 8, 6), beaconMat);
  beacon.position.set(x, apexY, z);
  beacon.name = 'Purdue Water Tower FAA Beacon';
  group.add(beacon);

  const redHaloTex = createBeaconHaloTexture('rgba(255,90,70,1.0)', 'rgba(255,36,24,0.48)', 'rgba(220,12,8,0.0)');
  const apexHaloMat = new T.MeshBasicMaterial({
    map: redHaloTex,
    transparent: true,
    opacity: 0.0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const apexHalo = new T.Mesh(makeGlowCross(x, apexY, z, 6.2), apexHaloMat);
  apexHalo.name = 'Purdue Water Tower FAA Beacon Halo';
  apexHalo.visible = false;
  group.add(apexHalo);

  // 2. 4 Steady Red FAA Side-Marker Obstruction Lights around the tank balcony ring (merged into 1 lens + 1 halo draw call)
  const sideLensParts = [];
  const sideHaloParts = [];
  const sideMarkerY = tankBellyBot + 1.02;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5 + Math.PI * 0.25;
    const sx = x + Math.cos(a) * (tankR + 0.72);
    const sz = z + Math.sin(a) * (tankR + 0.72);
    const sph = new T.SphereGeometry(0.16, 6, 5);
    sph.translate(sx, sideMarkerY, sz);
    const ni = sph.index ? sph.toNonIndexed() : sph;
    if (ni !== sph) sph.dispose();
    sideLensParts.push(ni);
    sideHaloParts.push(makeGlowCross(sx, sideMarkerY, sz, 2.3));
  }
  const sideLensMat = new T.MeshBasicMaterial({ color: '#9c2420' });
  const sideLensMesh = new T.Mesh(mergeGeometries(sideLensParts, false), sideLensMat);
  for (const p of sideLensParts) p.dispose();
  sideLensMesh.name = 'Purdue Water Tower Side Markers';
  group.add(sideLensMesh);

  const sideHaloMat = new T.MeshBasicMaterial({
    map: redHaloTex,
    transparent: true,
    opacity: 0.0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const sideHaloMesh = new T.Mesh(mergeGeometries(sideHaloParts, false), sideHaloMat);
  for (const p of sideHaloParts) p.dispose();
  sideHaloMesh.name = 'Purdue Water Tower Side Marker Halos';
  sideHaloMesh.visible = false;
  group.add(sideHaloMesh);

  return { group, beaconMat, apexHalo, apexHaloMat, sideLensMat, sideHaloMesh, sideHaloMat };
}

export function buildGolfCourse(scene, world, finishMaterial) {
  const golfGroup = new T.Group();
  golfGroup.name = 'Birck Boilermaker Golf Complex (Ackerman-Allen)';

  const batch = makeBatch();

  // 1. Sculpted Pete Dye Sand Bunkers (single merged draw call with shaded lip collars)
  golfGroup.add(buildBunkersMesh(world, finishMaterial));

  // 2. Putting Green Flagsticks, Cups & Fluttering Pennants on all 8 primary greens
  for (const g of PRIMARY_GREENS) {
    const gy = world.ground(g.x, g.z) + 0.26;
    // Recessed dark putting cup ring
    batch.cyl(0.11, 0.11, 0.04, 8, g.x, gy + 0.01, g.z, '#1f2220', 0);
    // Slender fiberglass flagstick (2.35m tall)
    batch.cyl(0.022, 0.025, 2.38, 6, g.x, gy + 1.19, g.z, '#f4f2ea', 0);
    // Triangular fluttering golf flag pennant (Purdue Gold or Crimson)
    const fShape = new T.Shape([
      new T.Vector2(0, 0),
      new T.Vector2(0.62, 0.16),
      new T.Vector2(0, 0.38),
    ]);
    const fg = new T.ExtrudeGeometry(fShape, { depth: 0.02, bevelEnabled: false });
    fg.translate(0.02, gy + 1.96, -0.01);
    fg.rotateY(0.35);
    fg.translate(g.x, 0, g.z);
    batch.add(fg, g.flag, 0);
  }

  // 3. Tee Box Markers (Gold/Black/White spheres) & Timber Hole Yardage Posts
  for (const t of PRIMARY_TEES) {
    const cos = Math.cos(t.ang), sin = Math.sin(t.ang);
    for (const [side, col] of [[-1.9, '#cfb991'], [1.9, '#cfb991'], [-1.9, '#1f2226'], [1.9, '#1f2226']]) {
      const fwd = col === '#1f2226' ? -2.2 : 1.4;
      const mx = t.x + side * cos + fwd * sin;
      const mz = t.z - side * sin + fwd * cos;
      const my = world.ground(mx, mz) + 0.27;
      batch.cyl(0.08, 0.08, 0.11, 6, mx, my + 0.055, mz, col, 0);
    }
    // Timber hole yardage post off to the right edge of the tee deck
    const px = t.x + 3.4 * cos, pz = t.z - 3.4 * sin;
    const py = world.ground(px, pz) + 0.24;
    batch.box(0.14, 1.18, 0.14, px, py + 0.52, pz, '#574231', 0, t.ang);
    batch.box(0.46, 0.34, 0.06, px, py + 0.96, pz, '#232629', 0, t.ang);
    batch.box(0.40, 0.28, 0.07, px, py + 0.96, pz, '#cfb991', 0, t.ang);
  }

  // 4. Timber Golf Cart Bridge at exact road#772 crossing of Ackerman-Allen Creek (-1279.3, -753.0)
  {
    const bx = -1279.3, bz = -753.0;
    const by = world.ground(bx, bz) + 0.34;
    const bYaw = Math.atan2(-9.5, 14.1);
    const bLen = 11.4, bW = 2.65;
    const cos = Math.cos(bYaw), sin = Math.sin(bYaw);
    const toW = (u, v) => [bx + u * cos + v * sin, bz - u * sin + v * cos];
    // Timber plank deck & dark side beams
    batch.box(bW, 0.22, bLen, bx, by, bz, '#8a6f52', 0, bYaw);
    for (const s of [-1, 1]) {
      const [rx, rz] = toW(s * (bW * 0.48), 0);
      batch.box(0.16, 0.34, bLen + 0.2, rx, by + 0.08, rz, '#5c4632', 0, bYaw);
      // 2 horizontal timber guardrails
      batch.box(0.10, 0.12, bLen, rx, by + 0.96, rz, '#7c6247', 0, bYaw);
      batch.box(0.10, 0.10, bLen, rx, by + 0.56, rz, '#7c6247', 0, bYaw);
      for (let v = -bLen * 0.46; v <= bLen * 0.46 + 0.1; v += 2.1) {
        const [px, pz] = toW(s * (bW * 0.48), v);
        batch.box(0.14, 1.15, 0.14, px, by + 0.48, pz, '#5c4632', 0, bYaw);
      }
    }
    // Stone bridge abutments anchored underground at both banks
    for (const end of [-bLen * 0.5, bLen * 0.5]) {
      const [ax, az] = toW(0, end);
      batch.box(bW + 0.5, 1.4, 0.9, ax, by - 0.65, az, '#9c9689', 3, bYaw);
    }
  }

  // 5. Authentic Street-View-Verified Perimeter Fencing (Apr 2026 Cherry Ln, McCormick Rd & W Stadium Ave)
  // 3-rail natural weathered wooden fence east of maintenance drive along Cherry Ln
  addWoodenFenceRun(batch, world, [
    [-1246, -1032], [-1185, -1032], [-1110, -1032], [-1040, -1032],
  ], 3, '#8f775c', 3.4);
  // White 2-rail wooden fence west of maintenance drive along Cherry Ln & south edge along W Stadium Ave
  addWoodenFenceRun(batch, world, [
    [-1356, -1032], [-1284, -1032],
  ], 2, '#e8e6df', 3.2);
  addWoodenFenceRun(batch, world, [
    [-1358, -322], [-1280, -322], [-1200, -324],
  ], 2, '#e8e6df', 3.4);

  // 6. Custom 1-Story Golf Course Maintenance Barns (1326355761 & 1326355762) + 3 Parked Golf Carts
  const barnById = new Map(world.buildings.filter(b => golfCourseIds.includes(b.id)).map(b => [b.id, b]));
  for (const id of golfCourseIds) {
    const b = barnById.get(id);
    if (b) addMaintenanceBarn(batch, world, b);
  }
  addGolfCart(batch, world, -1248.5, -1012.0, -0.35);
  addGolfCart(batch, world, -1248.2, -1015.5, -0.30);
  addGolfCart(batch, world, -1198.0, -762.0, 0.85);

  // 7. Birck Boilermaker Golf Complex — Ackerman-Allen Brick & Limestone Entrance Monument (along Cherry Ln / David Ross edge)
  const signMat = createGolfSignMaterial();
  const signParts = [];
  for (const [sx, sz, sYaw] of [
    [-1244.0, -1028.5, 0.0],     // Cherry Ln maintenance / course overlook sign
    [-1170.5, -342.0, 0.72],     // David Ross Rd / W Stadium Ave course corner sign
  ]) {
    const sy = world.ground(sx, sz);
    const cos = Math.cos(sYaw), sin = Math.sin(sYaw);
    batch.box(3.8, 0.95, 0.56, sx, sy + 0.12, sz, '#8a5241', 1, sYaw);
    batch.box(3.4, 1.25, 0.34, sx, sy + 1.18, sz, '#d4cbb8', 3, sYaw);
    batch.box(3.95, 0.14, 0.62, sx, sy + 1.85, sz, '#c9bfa9', 3, sYaw);
    for (const side of [-1.72, 1.72]) {
      batch.box(0.42, 1.48, 0.54, sx + side * cos, sy + 1.26, sz - side * sin, '#8a5241', 1, sYaw);
      batch.box(0.50, 0.12, 0.62, sx + side * cos, sy + 2.04, sz - side * sin, '#d4cbb8', 3, sYaw);
    }
    for (const face of [1, -1]) {
      const q = new T.PlaneGeometry(3.05, 1.08);
      const ni = q.index ? q.toNonIndexed() : q;
      if (q.index) q.dispose();
      ni.rotateY(face > 0 ? sYaw : sYaw + Math.PI);
      ni.translate(sx + sin * 0.185 * face, sy + 1.18, sz + cos * 0.185 * face);
      signParts.push(ni);
    }
  }

  const golfMesh = batch.finishMesh(finishMaterial, 'Ackerman-Allen Golf Structures & Props', true);
  if (golfMesh) golfGroup.add(golfMesh);

  if (signParts.length) {
    const mergedSigns = mergeGeometries(signParts, false);
    for (const p of signParts) p.dispose();
    const signMesh = new T.Mesh(mergedSigns, signMat);
    signMesh.name = 'Birck Boilermaker Golf Signage';
    golfGroup.add(signMesh);
  }
  scene.add(golfGroup);

  // 8. The Iconic Purdue Water Tower (separate cluster w/ wider visibility radius across Tower Acres, Slayter Hill, CoRec, Ross-Ade & Golf Course,
  //    yet > 1,088 m from Engineering Fountain & > 1,547 m from PMU so central campus takes 0 tris / 0 draw calls!)
  const { group: waterTowerGroup, beaconMat, apexHalo, apexHaloMat, sideLensMat, sideHaloMesh, sideHaloMat } = buildWaterTower(world, finishMaterial);
  scene.add(waterTowerGroup);

  let lastX = Infinity, lastZ = Infinity, lastTier = -1;

  return function updateGolfCourse(camera, tier = 1) {
    if (camera) {
      const { x, z } = camera.position;
      if (tier !== lastTier || Math.abs(x - lastX) + Math.abs(z - lastZ) >= 16) {
        lastX = x;
        lastZ = z;
        lastTier = tier;

        // Golf complex distance culling (center -1090, -720 -> ~1306m from Engineering Fountain)
        const golfR = tier === 0 ? 480 : tier === 1 ? 620 : 1050;
        const gdx = -1090 - x, gdz = -720 - z;
        golfGroup.visible = gdx * gdx + gdz * gdz < golfR * golfR;

        // Purdue Water Tower visibility (center -924.8, -577.2 -> 1,088 m from Engineering Fountain, 1,547 m from PMU)
        const wtR = tier === 0 ? 540 : tier === 1 ? 780 : 1020;
        const wdx = WATER_TOWER_POS.x - x, wdz = WATER_TOWER_POS.z - z;
        waterTowerGroup.visible = wdx * wdx + wdz * wdz < wtR * wtR;
      }
    }
    if (waterTowerGroup.visible) {
      const evening = world.evening?.value ?? 0;
      const dusk = T.MathUtils.smoothstep(evening, 0.22, 0.68);
      // Authentic FAA L-864 red aviation beacon flash cycle (~30 flashes/min = 2.0 s period)
      const t = world.evening?.clock?.value?.y ?? 0;
      const phase = ((t % 2.0) + 2.0) % 2.0;
      const pulse = phase < 0.85
        ? Math.sin((phase / 0.85) * Math.PI)
        : 0.0;
      const flash = 0.12 + 0.88 * Math.pow(pulse, 0.65);
      const dayBase = 0.48;
      const beaconR = T.MathUtils.lerp(dayBase, 0.35 + 0.65 * flash, dusk);
      const beaconG = T.MathUtils.lerp(0.12, 0.08 + 0.22 * flash, dusk);
      const beaconB = T.MathUtils.lerp(0.10, 0.06 + 0.14 * flash, dusk);
      beaconMat.color.setRGB(beaconR, beaconG, beaconB);
      const apexOp = dusk * flash * 0.92;
      apexHalo.visible = apexOp > 0.02;
      apexHaloMat.opacity = apexOp;

      // 4 steady red FAA side-marker obstruction lights around the tank catwalk
      sideLensMat.color.setRGB(0.45 + dusk * 0.55, 0.10 + dusk * 0.09, 0.09 + dusk * 0.06);
      const sideOp = dusk * 0.58;
      sideHaloMesh.visible = sideOp > 0.02;
      sideHaloMat.opacity = sideOp;
    }
  };
}
