import * as T from 'three';
import { buildGrantGarageLot } from './landmarks/grant-garage-lot.js';

const CELL = 160;
const GRID = 50;
const PAINT_Y = 0.252;
const LOT_Y = 0.22;

const STREET_TYPES = new Set([
  'primary', 'secondary', 'tertiary', 'residential',
  'unclassified', 'living_street', 'trunk',
  'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link',
]);
const WALK_TYPES = new Set(['footway', 'pedestrian', 'cycleway', 'steps', 'path', 'track']);

// Official Purdue University Surface_Parking_Lots GIS permit classification (113 matched OSM surface lots):
// A = A Permit, B = A/B Permit, C = A/B/C Commuter, R = Residence Hall, M = Visitor/Metered, S = Service/Reserved.
const PURDUE_PERMITS = {
  0: 'C', 1: 'C', 2: 'B', 5: 'A', 6: 'C', 8: 'B', 9: 'M', 10: 'S', 11: 'B', 12: 'A',
  13: 'A', 14: 'B', 15: 'B', 16: 'M', 17: 'B', 18: 'S', 19: 'A', 28: 'C', 29: 'R', 34: 'S',
  37: 'S', 38: 'S', 44: 'A', 45: 'B', 46: 'M', 47: 'R', 48: 'A', 49: 'A', 50: 'S', 51: 'S',
  52: 'S', 53: 'A', 54: 'B', 55: 'B', 56: 'S', 57: 'B', 58: 'C', 59: 'S', 60: 'R', 61: 'B',
  62: 'B', 63: 'B', 64: 'B', 65: 'A', 69: 'A', 73: 'B', 74: 'S', 76: 'R', 77: 'A', 79: 'S',
  80: 'S', 81: 'S', 84: 'A', 85: 'R', 89: 'S', 90: 'B', 91: 'R', 92: 'B', 93: 'B', 94: 'B',
  96: 'A', 97: 'A', 98: 'C', 99: 'B', 100: 'B', 101: 'R', 102: 'R', 103: 'B', 104: 'A', 105: 'C',
  106: 'S', 107: 'C', 108: 'S', 110: 'B', 111: 'R', 112: 'R', 113: 'A', 114: 'A', 115: 'A', 116: 'S',
  117: 'A', 118: 'S', 120: 'A', 121: 'A', 122: 'A', 123: 'A', 124: 'A', 125: 'A', 126: 'A', 131: 'S',
  132: 'A', 134: 'M', 135: 'A', 140: 'S', 141: 'S', 142: 'S', 143: 'R', 144: 'S', 145: 'S', 146: 'S',
  148: 'S', 149: 'S', 150: 'A', 151: 'A', 152: 'R', 153: 'S', 154: 'S', 155: 'S', 156: 'S', 157: 'S',
  159: 'R', 165: 'A', 270: 'R',
};

const SIGN_TILE = { A: 0, B: 1, C: 2, R: 3, M: 4, S: 5, P: 6, ADA: 7 };

// Realistic Purdue / Midwest commuter vehicle finish palette (weighted toward real campus colors).
const CAR_PALETTE = [
  '#cfd3d4', '#b4bac0', '#485057', '#2f363d', '#334c68',
  '#d8d7cf', '#8c373c', '#536d80', '#9f875c', '#3d5347',
  '#23282c', '#697278', '#b5aa96', '#94553d', '#c3c7cb',
  '#3c4a54',
];

const _color = new T.Color();
function hexToRgb(hex) {
  _color.set(hex);
  return [_color.r, _color.g, _color.b];
}
const CAR_RGB = CAR_PALETTE.map(hexToRgb);
const RGB_TIRE = hexToRgb('#1b2024');
const RGB_RIM = hexToRgb('#a6adb3');
const RGB_BUMPER = hexToRgb('#242a2f');
const RGB_GLASS = hexToRgb('#354954');
const RGB_GLASS_DARK = hexToRgb('#283842');
const RGB_BED = hexToRgb('#1f2428');
const RGB_HEADLIGHT = hexToRgb('#e9e5d6');
const RGB_TAILLIGHT = hexToRgb('#a62d2b');
const RGB_CURB = hexToRgb('#b6b1a6');
const RGB_CURB_TOP = hexToRgb('#c5c0b5');
const RGB_POLE = hexToRgb('#2b2c2a');
const RGB_POLE_HEAD = hexToRgb('#353837');
const RGB_PEDESTAL = hexToRgb('#9d9a92');
const RGB_SIGN_POST = hexToRgb('#676f73');
const RGB_SIGN_BACK = hexToRgb('#8a9094');
const RGB_LINE = hexToRgb('#dcdbd3');
const RGB_LINE_WORN = hexToRgb('#cbc9c0');
const RGB_ADA_BLUE = hexToRgb('#2969b8');
const RGB_ADA_WHITE = hexToRgb('#eef1f4');
const RGB_LAMP_LENS = hexToRgb('#fff2d4');
const RGB_LAMP_POOL = hexToRgb('#f6dcab');

function hash(x, z, s = 0) {
  return (((Math.imul(Math.round(x * 73) ^ (Math.round(z * 131) << 7) ^ s, 1597334677) >>> 0) % 8191) / 8190);
}

function ptInPoly(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}

function distSegSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 > 1e-8 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  const rx = ax + t * dx - px, rz = az + t * dz - pz;
  return rx * rx + rz * rz;
}

function distToPolyEdgeSq(x, z, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const d = distSegSq(x, z, a[0], a[1], b[0], b[1]);
    if (d < best) best = d;
  }
  return best;
}

function polyArea(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(s) * 0.5;
}

function principalAngle(ring) {
  let cx = 0, sz = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 3) continue;
    const ang = Math.atan2(dz, dx);
    const wgt = len * len;
    cx += Math.cos(4 * ang) * wgt;
    sz += Math.sin(4 * ang) * wgt;
  }
  const base = Math.atan2(sz, cx) * 0.25;
  const span = a => {
    const ca = Math.cos(a), sa = Math.sin(a);
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < ring.length; i++) {
      const u = ring[i][0] * ca + ring[i][1] * sa;
      if (u < mn) mn = u;
      if (u > mx) mx = u;
    }
    return mx - mn;
  };
  return span(base) >= span(base + Math.PI * 0.5) ? base : base + Math.PI * 0.5;
}

function makeBuilder(withUV = false) {
  return { pos: [], norm: [], col: [], uv: withUV ? [] : null };
}

function pushQuad(b, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, rgb) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  const { pos, norm, col } = b;
  const r = rgb[0], g = rgb[1], bl = rgb[2];
  pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
  norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
  col.push(r, g, bl, r, g, bl, r, g, bl, r, g, bl, r, g, bl, r, g, bl);
}

function pushTexturedQuad(b, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0, v0, u1, v1) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  b.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
  b.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
  b.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
}

function toGeometry(b) {
  if (!b.pos.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(b.norm, 3));
  if (b.uv) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
  else g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3));
  return g;
}

// Local-frame tapered box (handles flat boxes when wTop===wBot && dTop===dBot && shiftZ===0).
// Frame f = { ox, oy, oz, rx, ry, rz, ux, uy, uz, fx, fy, fz }.
function pushPrism(b, f, lx, ly, lz, wBot, wTop, h, dBot, dTop, shiftZ, rgb, skipBottom = true, skipFaces = 0) {
  const hwb = wBot * 0.5, hwt = wTop * 0.5, hdb = dBot * 0.5, hdt = dTop * 0.5;
  const y0 = ly, y1 = ly + h;
  const pt = (x, y, z) => [
    f.ox + f.rx * x + f.ux * y + f.fx * z,
    f.oy + f.ry * x + f.uy * y + f.fy * z,
    f.oz + f.rz * x + f.uz * y + f.fz * z,
  ];
  const b0 = pt(lx - hwb, y0, lz - hdb);
  const b1 = pt(lx + hwb, y0, lz - hdb);
  const b2 = pt(lx + hwb, y0, lz + hdb);
  const b3 = pt(lx - hwb, y0, lz + hdb);
  const t0 = pt(lx - hwt, y1, lz + shiftZ - hdt);
  const t1 = pt(lx + hwt, y1, lz + shiftZ - hdt);
  const t2 = pt(lx + hwt, y1, lz + shiftZ + hdt);
  const t3 = pt(lx - hwt, y1, lz + shiftZ + hdt);

  // Top (+Y)
  if (!(skipFaces & 1)) pushQuad(b, t0[0], t0[1], t0[2], t3[0], t3[1], t3[2], t2[0], t2[1], t2[2], t1[0], t1[1], t1[2], rgb);
  // Bottom (-Y)
  if (!skipBottom) pushQuad(b, b0[0], b0[1], b0[2], b1[0], b1[1], b1[2], b2[0], b2[1], b2[2], b3[0], b3[1], b3[2], rgb);
  // Front (+Z)
  if (!(skipFaces & 2)) pushQuad(b, b3[0], b3[1], b3[2], b2[0], b2[1], b2[2], t2[0], t2[1], t2[2], t3[0], t3[1], t3[2], rgb);
  // Back (-Z)
  if (!(skipFaces & 4)) pushQuad(b, b1[0], b1[1], b1[2], b0[0], b0[1], b0[2], t0[0], t0[1], t0[2], t1[0], t1[1], t1[2], rgb);
  // Right (+X)
  if (!(skipFaces & 8)) pushQuad(b, b2[0], b2[1], b2[2], b1[0], b1[1], b1[2], t1[0], t1[1], t1[2], t2[0], t2[1], t2[2], rgb);
  // Left (-X)
  if (!(skipFaces & 16)) pushQuad(b, b0[0], b0[1], b0[2], b3[0], b3[1], b3[2], t3[0], t3[1], t3[2], t0[0], t0[1], t0[2], rgb);
}

function pushAxisBox(b, cx, y0, cz, yaw, w, h, d, rgb, skipBottom = true) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const f = { ox: cx, oy: y0, oz: cz, rx: c, ry: 0, rz: -s, ux: 0, uy: 1, uz: 0, fx: s, fy: 0, fz: c };
  pushPrism(b, f, 0, 0, 0, w, w, h, d, d, 0, rgb, skipBottom);
}

// Compute terrain-aligned right-handed orthonormal frame at (cx, cz) facing unit direction (fx, fz).
function makeSlopeFrame(cx, cz, fx, fz, ground) {
  // Right = up(0,1,0) x fwd(fx,0,fz) = (fz, 0, -fx)
  const rx = fz, rz = -fx;
  const yc = ground(cx, cz) + LOT_Y;
  const yf = ground(cx + fx * 1.65, cz + fz * 1.65) + LOT_Y;
  const yb = ground(cx - fx * 1.65, cz - fz * 1.65) + LOT_Y;
  const yr = ground(cx + rx * 0.85, cz + rz * 0.85) + LOT_Y;
  const yl = ground(cx - rx * 0.85, cz - rz * 0.85) + LOT_Y;
  const df = (yf - yb) / 3.3;
  const dr = (yr - yl) / 1.7;
  if (Math.abs(df) > 0.20 || Math.abs(dr) > 0.20) return null;
  let fvx = fx, fvy = df, fvz = fz;
  const fl = Math.hypot(fvx, fvy, fvz) || 1;
  fvx /= fl; fvy /= fl; fvz /= fl;
  let rvx = rx, rvy = dr, rvz = rz;
  const dot = rvx * fvx + rvy * fvy + rvz * fvz;
  rvx -= fvx * dot; rvy -= fvy * dot; rvz -= fvz * dot;
  const rl = Math.hypot(rvx, rvy, rvz) || 1;
  rvx /= rl; rvy /= rl; rvz /= rl;
  // Up = fwd x right (+Y when flat)
  const uvx = fvy * rvz - fvz * rvy;
  const uvy = fvz * rvx - fvx * rvz;
  const uvz = fvx * rvy - fvy * rvx;
  const ul = Math.hypot(uvx, uvy, uvz) || 1;
  return {
    ox: cx, oy: yc, oz: cz,
    rx: rvx, ry: rvy, rz: rvz,
    ux: uvx / ul, uy: uvy / ul, uz: uvz / ul,
    fx: fvx, fy: fvy, fz: fvz,
  };
}

// Build a crisp stylized parked car (~84 tris) in 4 realistic profiles:
// 0 = sedan, 1 = crossover/SUV, 2 = pickup truck, 3 = compact hatchback.
function pushParkedCar(b, f, style, rgb) {
  const isSUV = style === 1;
  const isTruck = style === 2;
  const isHatch = style === 3;
  const len = isTruck ? 4.68 : isSUV ? 4.40 : isHatch ? 3.92 : 4.30;
  const wid = isTruck ? 1.84 : isSUV ? 1.80 : isHatch ? 1.72 : 1.76;
  const hl = len * 0.5;
  const wb = len * 0.305;

  // Lower dark rocker & bumper skirt (10 tris)
  pushPrism(b, f, 0, 0.22, 0, wid * 0.98, wid * 0.99, 0.21, len * 0.99, len * 0.98, 0, RGB_BUMPER, true);

  // Main painted body beltline (10 tris)
  const beltH = isTruck ? 0.44 : isSUV ? 0.44 : 0.39;
  const beltTop = 0.43 + beltH;
  pushPrism(b, f, 0, 0.43, 0, wid, wid * 0.95, beltH, len * 0.97, len * 0.92, -0.02, rgb, true);

  // Cabin greenhouse + painted roof cap (20 tris, +10 tris for pickup bed liner)
  if (isTruck) {
    // Crew cab positioned forward
    pushPrism(b, f, 0, beltTop, 0.30, wid * 0.87, wid * 0.74, 0.49, 1.86, 1.44, -0.05, RGB_GLASS, true);
    pushPrism(b, f, 0, beltTop + 0.49, 0.25, wid * 0.75, wid * 0.72, 0.06, 1.44, 1.38, 0, rgb, true);
    // Open dark truck cargo bed behind cab
    pushPrism(b, f, 0, beltTop - 0.05, -1.36, wid * 0.82, wid * 0.82, 0.06, 1.56, 1.56, 0, RGB_BED, true);
  } else if (isSUV) {
    pushPrism(b, f, 0, beltTop, -0.22, wid * 0.88, wid * 0.74, 0.48, len * 0.62, len * 0.47, -0.08, RGB_GLASS, true);
    pushPrism(b, f, 0, beltTop + 0.48, -0.30, wid * 0.75, wid * 0.72, 0.06, len * 0.47, len * 0.44, 0, rgb, true);
  } else if (isHatch) {
    pushPrism(b, f, 0, beltTop, -0.22, wid * 0.87, wid * 0.73, 0.43, len * 0.58, len * 0.40, -0.09, RGB_GLASS_DARK, true);
    pushPrism(b, f, 0, beltTop + 0.43, -0.31, wid * 0.74, wid * 0.70, 0.055, len * 0.40, len * 0.37, 0, rgb, true);
  } else {
    // Classic 3-box sedan
    pushPrism(b, f, 0, beltTop, -0.14, wid * 0.87, wid * 0.73, 0.43, len * 0.53, len * 0.34, -0.04, RGB_GLASS, true);
    pushPrism(b, f, 0, beltTop + 0.43, -0.18, wid * 0.74, wid * 0.70, 0.055, len * 0.34, len * 0.31, 0, rgb, true);
  }

  // 4 tires (skip bottom & inner faces -> 8 tris each = 32 tris) + outer hubcap glint (2 tris each = 8 tris)
  const tireR = isTruck || isSUV ? 0.31 : 0.28;
  const wx = wid * 0.47;
  for (let side = -1; side <= 1; side += 2) {
    const skipInner = side > 0 ? 16 : 8; // skip -X on right wheels, +X on left wheels
    for (let axle = -1; axle <= 1; axle += 2) {
      const wz = axle * wb;
      pushPrism(b, f, side * wx, 0.0, wz, 0.20, 0.19, tireR * 1.92, tireR * 1.92, tireR * 1.56, 0, RGB_TIRE, true, skipInner);
      // Alloy wheel hubcap quad on outer wheel face
      const hx = side * (wx + 0.105);
      const hr = tireR * 0.50;
      const yMid = tireR * 0.94;
      const pt = (x, y, z) => [
        f.ox + f.rx * x + f.ux * y + f.fx * z,
        f.oy + f.ry * x + f.uy * y + f.fy * z,
        f.oz + f.rz * x + f.uz * y + f.fz * z,
      ];
      if (side > 0) {
        const a = pt(hx, yMid - hr, wz + hr), c = pt(hx, yMid - hr, wz - hr);
        const d = pt(hx, yMid + hr, wz - hr), e = pt(hx, yMid + hr, wz + hr);
        pushQuad(b, a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], e[0], e[1], e[2], RGB_RIM);
      } else {
        const a = pt(hx, yMid - hr, wz - hr), c = pt(hx, yMid - hr, wz + hr);
        const d = pt(hx, yMid + hr, wz + hr), e = pt(hx, yMid + hr, wz - hr);
        pushQuad(b, a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], e[0], e[1], e[2], RGB_RIM);
      }
    }
  }

  // Headlight & taillight fascia bands (2 quads = 4 tris)
  const pt = (x, y, z) => [
    f.ox + f.rx * x + f.ux * y + f.fx * z,
    f.oy + f.ry * x + f.uy * y + f.fy * z,
    f.oz + f.rz * x + f.uz * y + f.fz * z,
  ];
  const fz = hl * 0.975, bz = -hl * 0.975;
  const hw = wid * 0.39, ly0 = 0.52, ly1 = 0.64;
  // Front headlights bar (+Z)
  {
    const p0 = pt(-hw, ly0, fz), p1 = pt(hw, ly0, fz), p2 = pt(hw, ly1, fz), p3 = pt(-hw, ly1, fz);
    pushQuad(b, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], RGB_HEADLIGHT);
  }
  // Rear taillights bar (-Z)
  {
    const p0 = pt(hw, ly0, bz), p1 = pt(-hw, ly0, bz), p2 = pt(-hw, ly1, bz), p3 = pt(hw, ly1, bz);
    pushQuad(b, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], RGB_TAILLIGHT);
  }
}

// Slope-aligned beveled precast concrete wheel stop (10 tris).
function makeWheelStopFrame(cx, cz, yaw, ground, yOff) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const rx0 = c, rz0 = -s;
  const fx0 = s, fz0 = c;
  const yc = ground(cx, cz);
  const yR = ground(cx + rx0 * 0.85, cz + rz0 * 0.85);
  const yL = ground(cx - rx0 * 0.85, cz - rz0 * 0.85);
  const yF = ground(cx + fx0 * 0.15, cz + fz0 * 0.15);
  const yB = ground(cx - fx0 * 0.15, cz - fz0 * 0.15);
  const dr = Math.max(-0.25, Math.min(0.25, (yR - yL) / 1.70));
  const df = Math.max(-0.25, Math.min(0.25, (yF - yB) / 0.30));
  let rvx = rx0, rvy = dr, rvz = rz0;
  const rl = Math.hypot(rvx, rvy, rvz) || 1;
  rvx /= rl; rvy /= rl; rvz /= rl;
  let fvx = fx0, fvy = df, fvz = fz0;
  const dot = fvx * rvx + fvy * rvy + fvz * rvz;
  fvx -= rvx * dot; fvy -= rvy * dot; fvz -= rvz * dot;
  const fl = Math.hypot(fvx, fvy, fvz) || 1;
  fvx /= fl; fvy /= fl; fvz /= fl;
  const uvx = fvy * rvz - fvz * rvy;
  const uvy = fvz * rvx - fvx * rvz;
  const uvz = fvx * rvy - fvy * rvx;
  const ul = Math.hypot(uvx, uvy, uvz) || 1;
  const yBase = Math.min(yc, (yL + yR) * 0.5) + yOff - 0.015;
  return {
    ox: cx, oy: yBase, oz: cz,
    rx: rvx, ry: rvy, rz: rvz,
    ux: uvx / ul, uy: uvy / ul, uz: uvz / ul,
    fx: fvx, fy: fvy, fz: fvz,
  };
}

function pushWheelStop(b, cx, cz, yaw, ground) {
  const f = makeWheelStopFrame(cx, cz, yaw, ground, LOT_Y);
  pushPrism(b, f, 0, 0, 0, 1.72, 1.64, 0.145, 0.18, 0.11, 0, RGB_CURB, true);
}

// Sheared 8-vertex sloped curb prism following exact (ax, ya, az) -> (bx, yb, bz) elevations.
function pushSlopedCurbPrism(b, ax, ya, az, bx, yb, bz, w, h, rgb, skipStart = false, skipEnd = false) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const tx = dx / len, tz = dz / len;
  const hw = w * 0.5;
  const rx = tz * hw, rz = -tx * hw;
  const b0x = ax - rx, b0z = az - rz;
  const b1x = ax + rx, b1z = az + rz;
  const b2x = bx + rx, b2z = bz + rz;
  const b3x = bx - rx, b3z = bz - rz;
  const ta = ya + h, tb = yb + h;
  // Top (+Y)
  pushQuad(b, b0x, ta, b0z, b3x, tb, b3z, b2x, tb, b2z, b1x, ta, b1z, rgb);
  // Right (+X)
  pushQuad(b, b2x, yb, b2z, b1x, ya, b1z, b1x, ta, b1z, b2x, tb, b2z, rgb);
  // Left (-X)
  pushQuad(b, b0x, ya, b0z, b3x, yb, b3z, b3x, tb, b3z, b0x, ta, b0z, rgb);
  // End (+Z at B)
  if (!skipEnd) pushQuad(b, b3x, yb, b3z, b2x, yb, b2z, b2x, tb, b2z, b3x, tb, b3z, rgb);
  // Start (-Z at A)
  if (!skipStart) pushQuad(b, b1x, ya, b1z, b0x, ya, b0z, b0x, ta, b0z, b1x, ta, b1z, rgb);
}

// Tall Purdue dark-bronze double-head architectural shoebox LED parking-lot light pole (~50 tris + dusk glow).
function pushLotLightPole(solidB, glowB, x, z, yaw, ground) {
  const y0 = ground(x, z) + LOT_Y;
  // Poured-concrete cylindrical protective bollard base (hexagonal prism, 12 tris)
  pushAxisBox(solidB, x, y0 - 0.12, z, yaw, 0.56, 0.96, 0.56, RGB_PEDESTAL, true);
  // Dark bronze square tapered mast (7.1m tall)
  pushAxisBox(solidB, x, y0 + 0.84, z, yaw, 0.15, 7.1, 0.15, RGB_POLE, true);
  // Horizontal twin-head cross-arm + twin slim architectural shoebox LED housings
  const c = Math.cos(yaw), s = Math.sin(yaw);
  pushAxisBox(solidB, x, y0 + 7.82, z, yaw, 1.56, 0.09, 0.12, RGB_POLE, false);
  for (const side of [-0.66, 0.66]) {
    const hx = x + c * side, hz = z - s * side;
    pushAxisBox(solidB, hx, y0 + 7.78, hz, yaw, 0.42, 0.10, 0.62, RGB_POLE_HEAD, false);
    // Crisp downward-facing warm LED shoebox emitter block (visible from below & side at dusk/night)
    pushAxisBox(glowB, hx, y0 + 7.73, hz, yaw, 0.36, 0.055, 0.54, RGB_LAMP_LENS, false);
  }
}

// Slim U-channel sign post + crisp textured permit or ADA sign plate (12 tris total).
function pushPermitSign(solidB, signB, x, z, yaw, tileIdx, ground) {
  const y0 = ground(x, z) + LOT_Y;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // Galvanized U-channel post
  pushAxisBox(solidB, x, y0 - 0.10, z, yaw, 0.06, 2.25, 0.06, RGB_SIGN_POST, true);
  // Aluminum sign backplate
  const w = 0.46, h = 0.62;
  const sy0 = y0 + 1.56, sy1 = sy0 + h;
  const fx = s, fz = c; // face normal (+Z rotated by yaw)
  const rx = c, rz = -s;
  pushAxisBox(solidB, x + fx * 0.032, sy0, z + fz * 0.032, yaw, w, h, 0.016, RGB_SIGN_BACK, false);
  // Textured front face slightly proud of backplate
  const ox = x + fx * 0.044, oz = z + fz * 0.044;
  const hw = w * 0.49;
  const col = tileIdx % 4, row = Math.floor(tileIdx / 4);
  const u0 = col * 0.25 + 0.004, u1 = (col + 1) * 0.25 - 0.004;
  const v1 = 1 - row * 0.5 - 0.006, v0 = 1 - (row + 1) * 0.5 + 0.006;
  pushTexturedQuad(
    signB,
    ox - rx * hw, sy0, oz - rz * hw,
    ox + rx * hw, sy0, oz + rz * hw,
    ox + rx * hw, sy1, oz + rz * hw,
    ox - rx * hw, sy1, oz - rz * hw,
    u0, v0, u1, v1,
  );
}

// Single 512x256 procedural CanvasTexture atlas for all 8 Purdue parking & ADA sign types.
function createSignAtlas() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e8e6df';
  ctx.fillRect(0, 0, 512, 256);

  const tiles = [
    { head: '#191a1c', headTxt: '#ceb888', title: 'PURDUE', badge: 'A', badgeBg: '#ceb888', badgeTxt: '#161718', sub1: 'PERMIT ONLY', sub2: '7AM - 5PM MON-FRI' },
    { head: '#191a1c', headTxt: '#ceb888', title: 'PURDUE', badge: 'A / B', badgeBg: '#ceb888', badgeTxt: '#161718', sub1: 'FACULTY & STAFF', sub2: 'PERMIT REQUIRED' },
    { head: '#191a1c', headTxt: '#ceb888', title: 'PURDUE', badge: 'A B C', badgeBg: '#ceb888', badgeTxt: '#161718', sub1: 'COMMUTER LOT', sub2: 'PERMIT REQUIRED' },
    { head: '#1c2b3a', headTxt: '#e6d2a2', title: 'PURDUE', badge: 'RES', badgeBg: '#d8be84', badgeTxt: '#16202b', sub1: 'RESIDENCE HALL', sub2: '24 HR PERMIT' },
    { head: '#184b58', headTxt: '#f2f0ea', title: 'PURDUE', badge: 'PAY', badgeBg: '#e4dfd3', badgeTxt: '#153b45', sub1: 'VISITOR PARKING', sub2: 'METER / PARKMOBILE' },
    { head: '#6d2226', headTxt: '#f3eee8', title: 'PURDUE', badge: 'RESV', badgeBg: '#e5dfd5', badgeTxt: '#5b1b1e', sub1: 'RESERVED / SERVICE', sub2: 'TOW-AWAY ZONE' },
    { head: '#255a3c', headTxt: '#f4f3ef', title: 'PARKING', badge: 'P', badgeBg: '#f4f3ef', badgeTxt: '#1d4930', sub1: 'CUSTOMER LOT', sub2: 'PATRONS ONLY' },
    { ada: true },
  ];

  tiles.forEach((t, i) => {
    const x0 = (i % 4) * 128;
    const y0 = Math.floor(i / 4) * 128;
    ctx.save();
    ctx.translate(x0, y0);
    // White border + subtle frame
    ctx.fillStyle = '#f2f0ea';
    ctx.fillRect(4, 4, 120, 120);
    ctx.strokeStyle = '#24272a';
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, 114, 114);

    if (t.ada) {
      ctx.strokeStyle = '#1e5ba8';
      ctx.strokeRect(8, 8, 112, 112);
      ctx.fillStyle = '#1e5ba8';
      ctx.font = '800 14px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RESERVED', 64, 25);
      ctx.fillText('PARKING', 64, 41);
      ctx.fillRect(36, 48, 56, 56);
      // Crisp white wheelchair emblem
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(62, 60, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(58, 85, 11, 0.3, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(61, 66);
      ctx.lineTo(61, 79);
      ctx.lineTo(76, 79);
      ctx.lineTo(80, 93);
      ctx.stroke();
      ctx.fillStyle = '#1e5ba8';
      ctx.font = '700 9px Arial, sans-serif';
      ctx.fillText('BY PERMIT ONLY', 64, 115);
    } else {
      ctx.fillStyle = t.head;
      ctx.fillRect(9, 9, 110, 26);
      ctx.fillStyle = t.headTxt;
      ctx.font = '800 14px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.title, 64, 27);

      ctx.fillStyle = t.badgeBg;
      ctx.fillRect(16, 41, 96, 40);
      ctx.fillStyle = t.badgeTxt;
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillText(t.badge, 64, 70, 88);

      ctx.fillStyle = '#1f2326';
      ctx.font = '800 10px Arial, sans-serif';
      ctx.fillText(t.sub1, 64, 97, 106);
      ctx.fillStyle = '#484d52';
      ctx.font = '700 8.5px Arial, sans-serif';
      ctx.fillText(t.sub2, 64, 111, 106);
    }
    ctx.restore();
  });

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Terrain-following painted ribbon subdivided into <= 2.5m segments so paint never sinks below curved lots.
function pushPaintLine(b, ax, az, bx, bz, halfW, ground, rgb, yOff = PAINT_Y) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.08) return;
  const nx = (-dz / len) * halfW;
  const nz = (dx / len) * halfW;
  let steps = 1;
  if (len > 2.6) {
    const gM = ground((ax + bx) * 0.5, (az + bz) * 0.5);
    const sag = Math.abs(gM - (ground(ax, az) + ground(bx, bz)) * 0.5);
    steps = sag > 0.014 ? Math.ceil(len / 2.5) : Math.max(1, Math.ceil(len / 6.0));
  }
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps;
    const x0 = ax + dx * t0, z0 = az + dz * t0;
    const x1 = ax + dx * t1, z1 = az + dz * t1;
    const y0L = ground(x0 - nx, z0 - nz) + yOff;
    const y0R = ground(x0 + nx, z0 + nz) + yOff;
    const y1R = ground(x1 + nx, z1 + nz) + yOff;
    const y1L = ground(x1 - nx, z1 - nz) + yOff;
    pushQuad(
      b,
      x0 - nx, y0L, z0 - nz,
      x0 + nx, y0R, z0 + nz,
      x1 + nx, y1R, z1 + nz,
      x1 - nx, y1L, z1 - nz,
      rgb,
    );
  }
}

// Flat terrain-following painted rectangle centered at (cx, cz) aligned to (ux, uz) / (vx, vz).
function pushPaintRect(b, cx, cz, ux, uz, vx, vz, halfU, halfV, ground, rgb, yOff = PAINT_Y + 0.002) {
  const p0x = cx - ux * halfU - vx * halfV, p0z = cz - uz * halfU - vz * halfV;
  const p1x = cx + ux * halfU - vx * halfV, p1z = cz + uz * halfU - vz * halfV;
  const p2x = cx + ux * halfU + vx * halfV, p2z = cz + uz * halfU + vz * halfV;
  const p3x = cx - ux * halfU + vx * halfV, p3z = cz - uz * halfU + vz * halfV;
  pushQuad(
    b,
    p0x, ground(p0x, p0z) + yOff, p0z,
    p3x, ground(p3x, p3z) + yOff, p3z,
    p2x, ground(p2x, p2z) + yOff, p2z,
    p1x, ground(p1x, p1z) + yOff, p1z,
    rgb,
  );
}

export function buildParkingLots(scene, world) {
  const baseGround = world.baseGround || world.ground;
  const ground = baseGround;
  const areas = world.areas || [];
  const buildings = world.buildings || [];
  const roads = world.roads || [];
  const trees = world.trees || [];

  // Fast 50m spatial obstacle grids built once at startup.
  const bldgGrid = new Map();
  const roadGrid = new Map();
  const treeGrid = new Map();
  const addBox = (map, minX, minZ, maxX, maxZ, val) => {
    const x0 = Math.floor(minX / GRID), x1 = Math.floor(maxX / GRID);
    const z0 = Math.floor(minZ / GRID), z1 = Math.floor(maxZ / GRID);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const k = gx + ',' + gz;
        let bucket = map.get(k);
        if (!bucket) { bucket = []; map.set(k, bucket); }
        bucket.push(val);
      }
    }
  };

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (!b.ring || !b.box) continue;
    addBox(bldgGrid, b.box[0] - 2, b.box[1] - 2, b.box[2] + 2, b.box[3] + 2, b);
  }
  for (let i = 0; i < roads.length; i++) {
    const [type, , width, pts] = roads[i];
    const cat = STREET_TYPES.has(type) ? 1 : WALK_TYPES.has(type) ? 2 : type === 'service' ? 3 : 0;
    if (!cat || !pts || pts.length < 2) continue;
    const hw = (width || (cat === 1 ? 6 : cat === 3 ? 4 : 2.1)) * 0.5;
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1], c = pts[j];
      const seg = { cat, hw, ax: a[0], az: a[1], bx: c[0], bz: c[1] };
      addBox(
        roadGrid,
        Math.min(a[0], c[0]) - hw - 2, Math.min(a[1], c[1]) - hw - 2,
        Math.max(a[0], c[0]) + hw + 2, Math.max(a[1], c[1]) + hw + 2,
        seg,
      );
    }
  }
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    addBox(treeGrid, t[0] - 2, t[1] - 2, t[0] + 2, t[1] + 2, t);
  }

  function isBlocked(x, z, bPad, sPad, wPad, svcPad, tPad) {
    const k = Math.floor(x / GRID) + ',' + Math.floor(z / GRID);
    const bList = bldgGrid.get(k);
    if (bList) {
      const bPadSq = bPad * bPad;
      for (let i = 0; i < bList.length; i++) {
        const b = bList[i];
        if (x < b.box[0] - bPad || x > b.box[2] + bPad || z < b.box[1] - bPad || z > b.box[3] + bPad) continue;
        if (ptInPoly(x, z, b.ring) || distToPolyEdgeSq(x, z, b.ring) < bPadSq) return true;
      }
    }
    const rList = roadGrid.get(k);
    if (rList) {
      for (let i = 0; i < rList.length; i++) {
        const s = rList[i];
        const pad = s.cat === 1 ? sPad : s.cat === 2 ? wPad : svcPad;
        const lim = s.hw + pad;
        if (distSegSq(x, z, s.ax, s.az, s.bx, s.bz) < lim * lim) return true;
      }
    }
    if (tPad > 0) {
      const tList = treeGrid.get(k);
      if (tList) {
        const tPadSq = tPad * tPad;
        for (let i = 0; i < tList.length; i++) {
          const dx = tList[i][0] - x, dz = tList[i][1] - z;
          if (dx * dx + dz * dz < tPadSq) return true;
        }
      }
    }
    return false;
  }

  // Per-chunk builders (160m x 160m cells).
  const chunkMap = new Map();
  function getChunk(x, z) {
    const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    const k = gx + ',' + gz;
    let ch = chunkMap.get(k);
    if (!ch) {
      ch = {
        cx: (gx + 0.5) * CELL,
        cz: (gz + 0.5) * CELL,
        paint: makeBuilder(false),
        fixtures: makeBuilder(false),
        cars: [],
        signs: makeBuilder(true),
        glow: makeBuilder(false),
      };
      chunkMap.set(k, ch);
    }
    return ch;
  }

  const stats = { lots: 0, stalls: 0, ada: 0, cars: 0, poles: 0, signs: 0, chunks: 0 };
  // Lightweight global 4m spatial index shared across all lots so overlapping OSM+GIS polygons never double-stamp.
  const occupiedStalls = new Map();
  let lotIdx = -1;

  for (let aIdx = 0; aIdx < areas.length; aIdx++) {
    const [type, ring] = areas[aIdx];
    if (type !== 'parking') continue;
    lotIdx++;
    if (!ring || ring.length < 3) continue;
    const area = polyArea(ring);
    if (area < 75) continue;
    // Skip generic area#1190 (centroid ~(534.8, 470.3), below Chauncey Plaza concrete); built flush in bespoke Chauncey rear apartment/Vienna lot below.
    let lCx = 0, lCz = 0;
    for (let i = 0; i < ring.length; i++) { lCx += ring[i][0]; lCz += ring[i][1]; }
    lCx /= ring.length; lCz /= ring.length;
    if (Math.hypot(lCx - 534.8, lCz - 470.3) < 6.0) continue;
    // Skip State Street Towers rear hillside lots (area[1151] & area[1152]), replaced by 3-level parking garage
    if (Math.hypot(lCx - 725.5, lCz - 769.6) < 18.0 || Math.hypot(lCx - 743.3, lCz - 715.3) < 12.0) continue;
    // Bespoke Chauncey / AM:PM South St angled parking bays & Chase/Chipotle lot handled explicitly below
    let inAmpmChaunceyBlock = true;
    for (let i = 0; i < ring.length; i++) {
      if (ring[i][0] < 537 || ring[i][0] > 573 || ring[i][1] < 508 || ring[i][1] > 549) {
        inAmpmChaunceyBlock = false;
        break;
      }
    }
    if (inAmpmChaunceyBlock) continue;

    const ang = principalAngle(ring);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < ring.length; i++) {
      const u = ring[i][0] * ca + ring[i][1] * sa;
      const v = -ring[i][0] * sa + ring[i][1] * ca;
      if (u < u0) u0 = u; if (u > u1) u1 = u;
      if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const len = u1 - u0, wid = v1 - v0;
    if (len < 6 || wid < 4.5) continue;

    const toWorld = (u, v) => [u * ca - v * sa, u * sa + v * ca];
    const stallW = 2.68;
    const stallD = wid < 15.5 ? 4.5 : 4.9;
    const aisleW = wid < 16 ? 5.6 : 6.2;

    // Build rows across the lot's narrow axis.
    const rows = [];
    if (wid < 10.5) {
      rows.push({ vc: (v0 + v1) * 0.5, dir: 1, perim: true });
    } else if (wid < 19.5) {
      rows.push({ vc: v0 + 0.55 + stallD * 0.5, dir: 1, perim: true });
      rows.push({ vc: v1 - 0.55 - stallD * 0.5, dir: -1, perim: true });
    } else {
      const margin = 0.65;
      let v = v0 + margin + stallD * 0.5;
      rows.push({ vc: v, dir: 1, perim: true });
      v += stallD * 0.5 + aisleW;
      while (v + stallD * 0.5 <= v1 - margin) {
        if (v + stallD * 2 + aisleW <= v1 - margin) {
          rows.push({ vc: v + stallD * 0.5, dir: -1, perim: false, paired: true });
          rows.push({ vc: v + stallD * 1.5, dir: 1, perim: false, paired: true });
          v += stallD * 2 + aisleW;
        } else {
          rows.push({ vc: v1 - margin - stallD * 0.5, dir: -1, perim: true });
          break;
        }
      }
    }

    const uStart = u0 + 1.0 + stallW * 0.5;
    const uEnd = u1 - 1.0 - stallW * 0.5;
    const validStalls = [];
    const lotRowStalls = [];

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx];
      const rowSlots = [];
      let slotIdx = 0;
      for (let u = uStart; u <= uEnd; u += stallW, slotIdx++) {
        const [cx, cz] = toWorld(u, row.vc);
        const hw = stallW * 0.44, hd = stallD * 0.44;
        const p1 = toWorld(u - hw, row.vc - hd);
        const p2 = toWorld(u + hw, row.vc - hd);
        const p3 = toWorld(u - hw, row.vc + hd);
        const p4 = toWorld(u + hw, row.vc + hd);
        if (
          !ptInPoly(cx, cz, ring) || !ptInPoly(p1[0], p1[1], ring) ||
          !ptInPoly(p2[0], p2[1], ring) || !ptInPoly(p3[0], p3[1], ring) ||
          !ptInPoly(p4[0], p4[1], ring)
        ) {
          rowSlots.push(null);
          continue;
        }
        if (
          isBlocked(cx, cz, 0.85, 0.45, 0.40, 0.10, 1.55) ||
          isBlocked(p1[0], p1[1], 0.85, 0.45, 0.40, 0.10, 0) ||
          isBlocked(p2[0], p2[1], 0.85, 0.45, 0.40, 0.10, 0) ||
          isBlocked(p3[0], p3[1], 0.85, 0.45, 0.40, 0.10, 0) ||
          isBlocked(p4[0], p4[1], 0.85, 0.45, 0.40, 0.10, 0)
        ) {
          rowSlots.push(null);
          continue;
        }
        // Prevent overlapping duplicate OSM+GIS parking polygons from double-stamping crossing paint lines or colliding cars.
        let dupOverlap = false;
        const stallPts = [[cx, cz], p1, p2, p3, p4];
        for (let k = 0; k < stallPts.length; k++) {
          const sk = Math.floor(stallPts[k][0] / 4) + ',' + Math.floor(stallPts[k][1] / 4);
          const owner = occupiedStalls.get(sk);
          if (owner !== undefined && owner !== lotIdx) {
            dupOverlap = true;
            break;
          }
        }
        if (dupOverlap) {
          rowSlots.push(null);
          continue;
        }
        occupiedStalls.set(Math.floor(cx / 4) + ',' + Math.floor(cz / 4), lotIdx);
        const stall = { u, vc: row.vc, cx, cz, dir: row.dir, perim: row.perim, ada: false, rIdx, slotIdx };
        rowSlots.push(stall);
        validStalls.push(stall);
      }
      lotRowStalls.push(rowSlots);
    }

    if (!validStalls.length) continue;
    stats.lots++;
    stats.stalls += validStalls.length;

    // Pick 1–3 ADA stalls at the leading edge of the first perimeter row for lots >= 12 stalls.
    const adaQuota = validStalls.length >= 12 ? Math.min(3, Math.max(1, Math.floor(validStalls.length / 28))) : 0;
    let adaCount = 0;
    for (let i = 0; i < validStalls.length && adaCount < adaQuota; i++) {
      const s = validStalls[i];
      if (!s.perim) continue;
      // Leave every other slot as an ADA access aisle if next slot is valid, or mark single ADA bay
      s.ada = true;
      adaCount++;
      stats.ada++;
      i += 1; // space ADA stalls out cleanly
    }

    // Determine lot occupancy target (high-tier full target; Low/Medium dynamically scale via drawRange).
    const permit = PURDUE_PERMITS[lotIdx] || 'P';
    const baseOcc = permit === 'R' ? 0.72 : (permit === 'A' || permit === 'B' || permit === 'C') ? 0.66 : 0.56;
    const lineRgb = hash(lotIdx, area, 11) > 0.45 ? RGB_LINE : RGB_LINE_WORN;
    // Direction vectors in world XZ: uAxis = (ca, sa), vAxis = (-sa, ca)
    const ux = ca, uz = sa, vx = -sa, vz = ca;
    const headYaw = Math.atan2(vx, vz);

    // Emit painted stall lines, ADA emblems, wheel stops, and candidate parked cars.
    for (let rIdx = 0; rIdx < lotRowStalls.length; rIdx++) {
      const slots = lotRowStalls[rIdx];
      const row = rows[rIdx];
      const vHead = row.vc - row.dir * (stallD * 0.5);
      const vTail = row.vc + row.dir * (stallD * 0.5);

      for (let j = 0; j < slots.length; j++) {
        const s = slots[j];
        if (!s) continue;
        const ch = getChunk(s.cx, s.cz);
        const uLeft = s.u - stallW * 0.5;
        const uRight = s.u + stallW * 0.5;
        const paintColor = s.ada ? RGB_ADA_BLUE : lineRgb;

        // Left stall divider line
        const lHead = toWorld(uLeft, vHead), lTail = toWorld(uLeft, vTail);
        pushPaintLine(ch.paint, lHead[0], lHead[1], lTail[0], lTail[1], 0.06, ground, paintColor);

        // Header spine line across stall front
        const rHead = toWorld(uRight, vHead);
        pushPaintLine(ch.paint, lHead[0], lHead[1], rHead[0], rHead[1], 0.065, ground, paintColor);

        // Closing right divider if end of contiguous run
        const next = j + 1 < slots.length ? slots[j + 1] : null;
        if (!next) {
          const rTail = toWorld(uRight, vTail);
          pushPaintLine(ch.paint, rHead[0], rHead[1], rTail[0], rTail[1], 0.06, ground, paintColor);
        }

        // Blue ADA emblem box + crisp white wheelchair mark + blue ADA post sign
        if (s.ada) {
          pushPaintRect(ch.paint, s.cx, s.cz, ux, uz, vx, vz, 0.56, 0.56, ground, RGB_ADA_BLUE, PAINT_Y + 0.002);
          pushPaintRect(ch.paint, s.cx, s.cz, ux, uz, vx, vz, 0.24, 0.24, ground, RGB_ADA_WHITE, PAINT_Y + 0.004);
          // ADA sign right at the head of the stall facing into the aisle
          const [sx, sz] = toWorld(s.u, vHead - row.dir * 0.35);
          if (!isBlocked(sx, sz, 0.45, 0.45, 0.35, 0.35, 0.5)) {
            const signYaw = Math.atan2(vx * row.dir, vz * row.dir);
            pushPermitSign(ch.fixtures, ch.signs, sx, sz, signYaw, SIGN_TILE.ADA, ground);
            stats.signs++;
          }
        }

        // Precast concrete wheel stop on perimeter stalls & ADA stalls
        if (s.perim || s.ada) {
          const [wx, wz] = toWorld(s.u, vHead + row.dir * 0.72);
          pushWheelStop(ch.fixtures, wx, wz, Math.atan2(vx, vz), ground);
        }

        // Populate parked car (leave ~55% of ADA stalls open so the blue emblems clearly shine!)
        // Keep the West Wood parking lot football catch circle open for Xavier, Abhiram, Hayyan, Samarth, Rahul, Ashwin, Shiv & Kirby.
        const inWoodFootballCircle = s.cx >= 501.0 && s.cx <= 529.0 && s.cz >= 676.0 && s.cz <= 709.0;
        const occProb = inWoodFootballCircle ? 0 : (s.ada ? 0.35 : baseOcc);
        const h1 = hash(s.cx, s.cz, 101);
        if (h1 < occProb) {
          const h2 = hash(s.cx, s.cz, 211);
          const h3 = hash(s.cx, s.cz, 307);
          const h4 = hash(s.cx, s.cz, 409);
          // Slight natural parking offset & yaw imperfection
          const latJitter = (h2 - 0.5) * 0.24;
          const depJitter = (h3 - 0.5) * 0.32;
          const [px, pz] = toWorld(s.u + latJitter, s.vc + depJitter);
          const style = h4 < 0.44 ? 0 : h4 < 0.76 ? 1 : h4 < 0.90 ? 2 : 3;
          // ~30% backed-in (especially trucks/SUVs)
          const backedIn = (style === 2 ? h2 < 0.45 : h2 < 0.28) ? 1 : -1;
          const faceDir = row.dir * backedIn;
          const yawJitter = (h3 - 0.5) * 0.11;
          const fx0 = vx * faceDir, fz0 = vz * faceDir;
          const cy = Math.cos(yawJitter), sy = Math.sin(yawJitter);
          const fx = fx0 * cy - fz0 * sy;
          const fz = fx0 * sy + fz0 * cy;
          const frame = makeSlopeFrame(px, pz, fx, fz, ground);
          if (frame) {
            const colorIdx = Math.floor(hash(s.cx, s.cz, 503) * CAR_RGB.length) % CAR_RGB.length;
            ch.cars.push({ frame, style, rgb: CAR_RGB[colorIdx], sortKey: hash(s.cx, s.cz, 733) });
            stats.cars++;
          }
        }
      }
    }

    // Place Purdue Official Permit Sign(s) at the lot entrance / perimeter edge (lots >= 8 stalls).
    if (validStalls.length >= 8) {
      const tile = SIGN_TILE[permit] ?? SIGN_TILE.P;
      const first = validStalls[0];
      const [sx, sz] = toWorld(first.u - stallW * 0.65, first.vc - first.dir * (stallD * 0.5 + 0.35));
      if (!isBlocked(sx, sz, 0.5, 0.5, 0.4, 0.4, 0.6)) {
        const ch = getChunk(sx, sz);
        const signYaw = Math.atan2(vx * first.dir, vz * first.dir);
        pushPermitSign(ch.fixtures, ch.signs, sx, sz, signYaw, tile, ground);
        stats.signs++;
      }
      if (validStalls.length >= 45) {
        const last = validStalls[validStalls.length - 1];
        const [sx2, sz2] = toWorld(last.u + stallW * 0.65, last.vc - last.dir * (stallD * 0.5 + 0.35));
        if (!isBlocked(sx2, sz2, 0.5, 0.5, 0.4, 0.4, 0.6)) {
          const ch = getChunk(sx2, sz2);
          const signYaw = Math.atan2(vx * last.dir, vz * last.dir);
          pushPermitSign(ch.fixtures, ch.signs, sx2, sz2, signYaw, tile, ground);
          stats.signs++;
        }
      }
    }

    // Place tall architectural shoebox LED light poles on internal double-row medians or lot perimeter (lots >= 750 m²).
    if (area >= 750) {
      const poleStep = 34;
      const placedPoles = [];
      const tryPole = (u, v, onMedian) => {
        const [px, pz] = toWorld(u, v);
        if (!ptInPoly(px, pz, ring)) return;
        if (isBlocked(px, pz, 1.8, 1.4, 1.0, 1.2, 2.2)) return;
        for (let k = 0; k < placedPoles.length; k++) {
          if (Math.hypot(placedPoles[k][0] - px, placedPoles[k][1] - pz) < 24) return;
        }
        // Keep poles out of parked-car centers (on double-row medians, poles sit cleanly at the 4-corner stall intersection)
        const carClear = onMedian ? 1.85 : 2.55;
        for (let k = 0; k < validStalls.length; k++) {
          if (Math.hypot(validStalls[k].cx - px, validStalls[k].cz - pz) < carClear) return;
        }
        placedPoles.push([px, pz]);
        const ch = getChunk(px, pz);
        pushLotLightPole(ch.fixtures, ch.glow, px, pz, headYaw, ground);
        stats.poles++;
      };

      // Prefer medians between back-to-back paired rows, snapped to stall divider lines
      let hadPaired = false;
      for (let rIdx = 0; rIdx < rows.length - 1; rIdx++) {
        if (rows[rIdx].paired && rows[rIdx + 1].paired && rows[rIdx].dir === -1 && rows[rIdx + 1].dir === 1) {
          hadPaired = true;
          const vMid = (rows[rIdx].vc + rows[rIdx + 1].vc) * 0.5;
          for (let u = uStart + stallW * 4.5; u <= uEnd - stallW * 3.5; u += stallW * 12) tryPole(u, vMid, true);
        }
      }
      if (!hadPaired) {
        const vEdge = v0 + 0.42;
        for (let u = uStart + stallW * 3.5; u <= uEnd - stallW * 2.5; u += stallW * 11) tryPole(u, vEdge, false);
      }
    }
  }

  // Bespoke Chauncey Village / AM:PM (208 South St) angled front parking bays + Chase/Chipotle South St surface lot.
  // Renders flush with South St asphalt (y = 0.294 vs South St 0.302) with concrete curbs, wheel stops, crisp white
  // angled/perpendicular stall markings, and realistic parked cars while keeping AM:PM's doorway, guest, officers & arrival clear.
  {
    const ch = getChunk(555, 525);
    const RGB_ASPHALT = hexToRgb('#3d4249');
    const RGB_ASPHALT_DARK = hexToRgb('#353a40');
    const BAY_Y = 0.294;
    const BAY_PAINT_Y = 0.299;
    const BAY_BOOST = BAY_Y - LOT_Y;

    const pushAsphaltRect = (x0, z0, x1, z1, rgb = RGB_ASPHALT, yOff = BAY_Y) => {
      const nx = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 4.0));
      const nz = Math.max(1, Math.ceil(Math.abs(z1 - z0) / 4.0));
      for (let ix = 0; ix < nx; ix++) {
        const ax = x0 + ((x1 - x0) * ix) / nx;
        const bx = x0 + ((x1 - x0) * (ix + 1)) / nx;
        for (let iz = 0; iz < nz; iz++) {
          const az = z0 + ((z1 - z0) * iz) / nz;
          const bz = z0 + ((z1 - z0) * (iz + 1)) / nz;
          const y00 = baseGround(ax, az) + yOff, y10 = baseGround(bx, az) + yOff;
          const y11 = baseGround(bx, bz) + yOff, y01 = baseGround(ax, bz) + yOff;
          pushQuad(ch.fixtures, ax, y00, az, ax, y01, bz, bx, y11, bz, bx, y10, az, rgb);
        }
      }
    };
    const pushCurbSpan = (ax, az, bx, bz, h = 0.14, w = 0.22, targetCh = ch) => {
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) return;
      const steps = Math.max(1, Math.ceil(len / 4.0));
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        const sx0 = ax + dx * t0, sz0 = az + dz * t0;
        const sx1 = ax + dx * t1, sz1 = az + dz * t1;
        const ya = baseGround(sx0, sz0) + BAY_Y - 0.04;
        const yb = baseGround(sx1, sz1) + BAY_Y - 0.04;
        const bodyH = h + 0.02;
        pushSlopedCurbPrism(targetCh.fixtures, sx0, ya, sz0, sx1, yb, sz1, w, bodyH, RGB_CURB, i > 0, i < steps - 1);
        pushSlopedCurbPrism(targetCh.fixtures, sx0, ya + bodyH, sz0, sx1, yb + bodyH, sz1, w * 0.92, 0.025, RGB_CURB_TOP, i > 0, i < steps - 1);
      }
    };
    const pushFlushWheelStop = (wx, wz, yaw, targetCh = ch) => {
      const f = makeWheelStopFrame(wx, wz, yaw, baseGround, BAY_Y);
      pushPrism(targetCh.fixtures, f, 0, 0, 0, 1.58, 1.58, 0.125, 0.16, 0.16, 0, RGB_CURB, true);
      pushPrism(targetCh.fixtures, f, 0, 0.125, 0, 1.50, 1.50, 0.02, 0.12, 0.12, 0, RGB_CURB_TOP, true);
    };
    const pushFlushCar = (px, pz, fx, fz, style, colorIdx, targetCh = ch) => {
      const frame = makeSlopeFrame(px, pz, fx, fz, ground);
      if (!frame) return;
      frame.oy += BAY_BOOST;
      targetCh.cars.push({ frame, style, rgb: CAR_RGB[colorIdx % CAR_RGB.length], sortKey: hash(px, pz, 733) });
      stats.cars++;
    };

    // 1. AM:PM / Chauncey Hill South St Angled Pull-In Parking Strip (x = 539.8..564.6, z = 510.3..515.4)
    pushAsphaltRect(539.8, 510.3, 564.6, 515.4, RGB_ASPHALT, BAY_Y);
    // Crisp concrete curbs framing the north sidewalk edge & east/west bulb-out corners
    pushCurbSpan(539.7, 510.35, 564.7, 510.35, 0.13, 0.24);
    pushCurbSpan(539.75, 510.35, 539.75, 515.2, 0.13, 0.22);
    pushCurbSpan(564.65, 510.35, 564.65, 515.2, 0.13, 0.22);

    // 7 angled (~60° pull-in facing NW toward AM:PM / Chauncey Hill) stalls across x = 541.5..563.5
    // Angle: bay divider leans slightly west at north end so eastbound/westbound South St drivers pull in smoothly
    const tiltX = -1.35; // north end shifted west by 1.35m over 4.6m depth (~73° angled bay)
    const stallStep = 3.22;
    const zNorth = 510.55, zSouth = 515.10;
    const bayDirLen = Math.hypot(tiltX, zNorth - zSouth);
    const bayFx = tiltX / bayDirLen, bayFz = (zNorth - zSouth) / bayDirLen; // nose facing north-northwest toward curb
    const bayYaw = Math.atan2(bayFx, bayFz);
    // Keep stalls 2, 3, 4 (x = 548.0..557.6) open so AM:PM arrival (548.7, 514.7), door (553.9, 509.5) & guest (554.9, 509.0) stay 100% clear!
    const ampmCars = new Map([
      [0, { style: 0, color: 4 }],  // navy sedan
      [1, { style: 1, color: 0 }],  // silver SUV
      [5, { style: 3, color: 6 }],  // crimson compact
      [6, { style: 1, color: 2 }],  // charcoal crossover
    ]);
    for (let i = 0; i <= 7; i++) {
      const xs = 541.6 + i * stallStep;
      const xn = xs + tiltX;
      if (xn < 539.85 || xs > 564.5) continue;
      pushPaintLine(ch.paint, xn, zNorth, xs, zSouth, 0.055, ground, RGB_LINE, BAY_PAINT_Y);
    }
    for (let i = 0; i < 7; i++) {
      const xsMid = 541.6 + (i + 0.5) * stallStep;
      const cx = xsMid + tiltX * 0.50;
      const cz = (zNorth + zSouth) * 0.50;
      if (cx - 1.2 < 539.9 || cx + 1.2 > 564.5) continue;
      stats.stalls++;
      // Wheel stop near north curb
      const wx = xsMid + tiltX * 0.84;
      const wz = zSouth + (zNorth - zSouth) * 0.84;
      pushFlushWheelStop(wx, wz, bayYaw);
      const car = ampmCars.get(i);
      if (car) pushFlushCar(cx, cz, bayFx, bayFz, car.style, car.color);
    }

    // 2. Chase Bank / Chipotle South St Surface Parking Lot (x = 553.0..571.0, z = 524.9..541.4)
    //    & East-of-Chase Alley Parking Strip (x = 545.6..552.8, z = 529.2..547.6)
    pushAsphaltRect(553.0, 524.9, 571.0, 541.4, RGB_ASPHALT_DARK, BAY_Y - 0.002);
    pushAsphaltRect(545.6, 529.2, 553.2, 547.6, RGB_ASPHALT_DARK, BAY_Y - 0.002);
    // Clean concrete curbs framing the South St lot (leaving Chauncey Ave driveway z = 530.5..535.5 & west alley x = 545.6 open)
    pushCurbSpan(553.0, 524.9, 571.0, 524.9, 0.14, 0.24);
    pushCurbSpan(553.0, 541.4, 571.0, 541.4, 0.14, 0.24);
    pushCurbSpan(571.0, 524.9, 571.0, 530.4, 0.14, 0.24);
    pushCurbSpan(571.0, 535.6, 571.0, 541.4, 0.14, 0.24);
    pushCurbSpan(552.7, 541.4, 552.7, 547.6, 0.14, 0.22);
    pushCurbSpan(545.7, 547.6, 552.7, 547.6, 0.14, 0.22);

    // North row stalls (z = 525.1..529.6, facing north toward South St sidewalk; skip tree at (557.9, 528.3))
    const lotNorthX = [554.6, 561.2, 564.0, 566.8, 569.5];
    for (let i = 0; i < lotNorthX.length; i++) {
      const sx = lotNorthX[i];
      const isAda = i === 1;
      const lineCol = isAda ? RGB_ADA_BLUE : RGB_LINE;
      pushPaintLine(ch.paint, sx - 1.32, 525.15, sx - 1.32, 529.65, 0.055, ground, lineCol, BAY_PAINT_Y);
      pushPaintLine(ch.paint, sx + 1.32, 525.15, sx + 1.32, 529.65, 0.055, ground, lineCol, BAY_PAINT_Y);
      pushFlushWheelStop(sx, 525.85, 0);
      stats.stalls++;
      if (isAda) {
        pushPaintRect(ch.paint, sx, 527.4, 1, 0, 0, 1, 0.54, 0.54, ground, RGB_ADA_BLUE, BAY_PAINT_Y + 0.002);
        pushPaintRect(ch.paint, sx, 527.4, 1, 0, 0, 1, 0.22, 0.22, ground, RGB_ADA_WHITE, BAY_PAINT_Y + 0.004);
        stats.ada++;
      } else if (i === 0 || i === 2 || i === 4) {
        pushFlushCar(sx, 527.5, 0, -1, i % 3, (i * 5 + 3) % CAR_RGB.length);
      }
    }

    // South row stalls (z = 536.6..541.1, facing south toward Chipotle; skip tree at (556.0, 537.3))
    const lotSouthX = [560.2, 563.0, 565.8, 568.6];
    for (let i = 0; i < lotSouthX.length; i++) {
      const sx = lotSouthX[i];
      pushPaintLine(ch.paint, sx - 1.32, 536.6, sx - 1.32, 541.15, 0.055, ground, RGB_LINE, BAY_PAINT_Y);
      pushPaintLine(ch.paint, sx + 1.32, 536.6, sx + 1.32, 541.15, 0.055, ground, RGB_LINE, BAY_PAINT_Y);
      pushFlushWheelStop(sx, 540.45, Math.PI);
      stats.stalls++;
      if (i === 0 || i === 2) {
        pushFlushCar(sx, 538.8, 0, 1, (i + 1) % 3, (i * 4 + 7) % CAR_RGB.length);
      }
    }

    // East-of-Chase Alley parking strip (x = 546.2..551.8, z = 530.5..546.5, facing east toward lot/Chipotle)
    const alleyZ = [532.0, 534.8, 537.6, 540.4, 543.2, 545.9];
    for (let i = 0; i < alleyZ.length; i++) {
      const sz = alleyZ[i];
      pushPaintLine(ch.paint, 546.2, sz - 1.32, 551.2, sz - 1.32, 0.055, ground, RGB_LINE, BAY_PAINT_Y);
      pushPaintLine(ch.paint, 546.2, sz + 1.32, 551.2, sz + 1.32, 0.055, ground, RGB_LINE, BAY_PAINT_Y);
      pushFlushWheelStop(550.5, sz, Math.PI * 0.5);
      stats.stalls++;
      if (i === 0 || i === 2 || i === 4) {
        pushFlushCar(548.8, sz, 1, 0, i % 4, (i * 3 + 9) % CAR_RGB.length);
      }
    }

    // 3. Chauncey Hill / Vienna & Apartments Rear Parking Lot (area#1190, x = 521.0..551.0, z = 466.1..474.0)
    //    Flush above the y=0.281 Chauncey concrete apron between the service alley (z ~464..466.9)
    //    and building 116427239's rear north walkway (wall at z = 477.1..478.1).
    {
      const chRear = getChunk(536, 470);
      const xStart = 521.0, xEnd = 551.0;
      const slope = 0.028; // matches service alley & building 116427239 north wall slope
      const zNorthAt = (x) => 466.10 + (x - xStart) * slope;
      const zSouthAt = (x) => 473.15 + (x - xStart) * slope;
      const lenN = Math.hypot(1, slope);
      const southFx = -slope / lenN, southFz = 1 / lenN; // perpendicular facing south toward building
      const southYaw = Math.atan2(southFx, southFz);

      // Sloped asphalt pad flush at BAY_Y = 0.294
      const nx = 8, nz = 2;
      for (let ix = 0; ix < nx; ix++) {
        const ax = xStart + ((xEnd - xStart) * ix) / nx;
        const bx = xStart + ((xEnd - xStart) * (ix + 1)) / nx;
        const an = zNorthAt(ax), as = zSouthAt(ax);
        const bn = zNorthAt(bx), bs = zSouthAt(bx);
        for (let iz = 0; iz < nz; iz++) {
          const v0 = iz / nz, v1 = (iz + 1) / nz;
          const az0 = an + (as - an) * v0, az1 = an + (as - an) * v1;
          const bz0 = bn + (bs - bn) * v0, bz1 = bn + (bs - bn) * v1;
          const y00 = baseGround(ax, az0) + BAY_Y, y10 = baseGround(bx, bz0) + BAY_Y;
          const y11 = baseGround(bx, bz1) + BAY_Y, y01 = baseGround(ax, az1) + BAY_Y;
          pushQuad(chRear.fixtures, ax, y00, az0, ax, y01, az1, bx, y11, bz1, bx, y10, bz0, RGB_ASPHALT);
        }
      }
      // Concrete curb framing south walkway border and east/west lot ends (open north to service alley)
      pushCurbSpan(xStart, zSouthAt(xStart), xEnd, zSouthAt(xEnd), 0.13, 0.22, chRear);
      pushCurbSpan(xStart, zNorthAt(xStart) + 0.55, xStart, zSouthAt(xStart), 0.13, 0.20, chRear);
      pushCurbSpan(xEnd, zNorthAt(xEnd) + 0.55, xEnd, zSouthAt(xEnd), 0.13, 0.20, chRear);

      // 10 perpendicular stalls (2.84m pitch) with crisp white stall lines, wheel stops & 7 parked cars
      const stallPitch = 2.84;
      const stallX0 = 521.8;
      const stallCount = 10;
      const rearCars = new Map([
        [0, { style: 0, color: 1, backedIn: false }], // charcoal sedan
        [1, { style: 1, color: 4, backedIn: true }],  // navy SUV (backed in)
        [3, { style: 2, color: 0, backedIn: false }], // silver hatchback
        [4, { style: 0, color: 6, backedIn: false }], // crimson sedan
        [6, { style: 1, color: 3, backedIn: false }], // white SUV
        [7, { style: 3, color: 2, backedIn: true }],  // dark slate compact (backed in)
        [9, { style: 0, color: 5, backedIn: false }], // slate blue sedan
      ]);
      for (let i = 0; i <= stallCount; i++) {
        const lx = stallX0 + i * stallPitch;
        const zN = zNorthAt(lx) + 1.15;
        const zS = zSouthAt(lx) - 0.15;
        pushPaintLine(chRear.paint, lx, zN, lx + southFx * (zS - zN), zS, 0.055, ground, RGB_LINE, BAY_PAINT_Y);
      }
      for (let i = 0; i < stallCount; i++) {
        const cx = stallX0 + (i + 0.5) * stallPitch;
        const zS = zSouthAt(cx);
        pushFlushWheelStop(cx, zS - 0.88, southYaw, chRear);
        stats.stalls++;
        const car = rearCars.get(i);
        if (car) {
          const fx = car.backedIn ? -southFx : southFx;
          const fz = car.backedIn ? -southFz : southFz;
          pushFlushCar(cx, zS - 2.95, fx, fz, car.style, car.color, chRear);
        }
      }
    }
  }

  // Shared materials (4 total across the entire campus; 1 tiny 512x256 procedural sign atlas).
  const paintMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const solidMaterial = new T.MeshLambertMaterial({ vertexColors: true });
  const signAtlas = typeof document !== 'undefined' ? createSignAtlas() : null;
  const signMaterial = new T.MeshLambertMaterial({ map: signAtlas });
  const glowMaterial = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const chunks = [];
  const root = new T.Group();
  root.name = 'Parking lots';
  scene.add(root);

  for (const ch of chunkMap.values()) {
    // Pack fixtures FIRST, then deterministically shuffled parked cars so setDrawRange cleanly scales car density by tier.
    const fixtureVerts = ch.fixtures.pos.length / 3;
    ch.cars.sort((a, b) => a.sortKey - b.sortKey);
    const totalCars = ch.cars.length;
    const lowCarN = Math.ceil(totalCars * 0.30);
    const medCarN = Math.ceil(totalCars * 0.58);
    let lowVerts = fixtureVerts;
    let medVerts = fixtureVerts;
    for (let i = 0; i < totalCars; i++) {
      const c = ch.cars[i];
      pushParkedCar(ch.fixtures, c.frame, c.style, c.rgb);
      const curVerts = ch.fixtures.pos.length / 3;
      if (i + 1 === lowCarN) lowVerts = curVerts;
      if (i + 1 === medCarN) medVerts = curVerts;
    }
    const highVerts = ch.fixtures.pos.length / 3;
    if (totalCars === 0) { lowVerts = fixtureVerts; medVerts = fixtureVerts; }

    const paintGeo = toGeometry(ch.paint);
    const solidGeo = toGeometry(ch.fixtures);
    const signGeo = toGeometry(ch.signs);
    const glowGeo = toGeometry(ch.glow);

    let paintMesh = null, solidMesh = null, signMesh = null, glowMesh = null;
    let paintR = 113, solidR = 113, signR = 113, glowR = 113;
    let paintCx = ch.cx, paintCz = ch.cz, solidCx = ch.cx, solidCz = ch.cz;
    let signCx = ch.cx, signCz = ch.cz, glowCx = ch.cx, glowCz = ch.cz;
    if (paintGeo) {
      paintGeo.computeBoundingSphere();
      if (paintGeo.boundingSphere) {
        paintCx = paintGeo.boundingSphere.center.x;
        paintCz = paintGeo.boundingSphere.center.z;
        paintR = Math.min(113, paintGeo.boundingSphere.radius);
      }
      paintMesh = new T.Mesh(paintGeo, paintMaterial);
      paintMesh.receiveShadow = true;
      paintMesh.matrixAutoUpdate = false;
      paintMesh.updateMatrix();
      root.add(paintMesh);
    }
    if (solidGeo) {
      solidGeo.computeBoundingSphere();
      if (solidGeo.boundingSphere) {
        solidCx = solidGeo.boundingSphere.center.x;
        solidCz = solidGeo.boundingSphere.center.z;
        solidR = Math.min(113, solidGeo.boundingSphere.radius);
      }
      solidMesh = new T.Mesh(solidGeo, solidMaterial);
      solidMesh.castShadow = false;
      solidMesh.receiveShadow = true;
      solidMesh.matrixAutoUpdate = false;
      solidMesh.updateMatrix();
      root.add(solidMesh);
    }
    if (signGeo) {
      signGeo.computeBoundingSphere();
      if (signGeo.boundingSphere) {
        signCx = signGeo.boundingSphere.center.x;
        signCz = signGeo.boundingSphere.center.z;
        signR = Math.min(113, signGeo.boundingSphere.radius);
      }
      signMesh = new T.Mesh(signGeo, signMaterial);
      signMesh.matrixAutoUpdate = false;
      signMesh.updateMatrix();
      root.add(signMesh);
    }
    if (glowGeo) {
      glowGeo.computeBoundingSphere();
      if (glowGeo.boundingSphere) {
        glowCx = glowGeo.boundingSphere.center.x;
        glowCz = glowGeo.boundingSphere.center.z;
        glowR = Math.min(113, glowGeo.boundingSphere.radius);
      }
      glowMesh = new T.Mesh(glowGeo, glowMaterial);
      glowMesh.visible = false;
      glowMesh.matrixAutoUpdate = false;
      glowMesh.updateMatrix();
      root.add(glowMesh);
    }

    if (paintMesh || solidMesh || signMesh || glowMesh) {
      chunks.push({
        cx: ch.cx, cz: ch.cz,
        paintCx, paintCz, paintR,
        solidCx, solidCz, solidR,
        signCx, signCz, signR,
        glowCx, glowCz, glowR,
        paintMesh, solidMesh, signMesh, glowMesh,
        lowVerts, medVerts, highVerts,
      });
    }
  }
  stats.chunks = chunks.length;

  const grantGarageLot = buildGrantGarageLot(scene, world);
  let lastX = Infinity, lastZ = Infinity, lastTier = -1, lastDuskOn = false;

  function update(camera, tier = 1, evening = 0) {
    grantGarageLot.update(camera, tier, evening);
    const duskOn = evening > 0.06;
    if (duskOn) {
      glowMaterial.opacity = Math.min(0.88, (evening - 0.06) * 1.15);
    }
    const { x, z } = camera.position;
    if (tier === lastTier && duskOn === lastDuskOn && Math.abs(x - lastX) + Math.abs(z - lastZ) < 12) return;
    lastX = x; lastZ = z; lastTier = tier; lastDuskOn = duskOn;

    // Bounding-radius-aware tiered culling guarantees >= 45m (Low) / 65m (Med) / 175m (High) clearance
    // beyond every chunk edge (eliminates 5m corner pop-in while keeping Medium <= 720k tris).
    const paintDist = tier === 0 ? 85 : tier === 1 ? 135 : 270;
    const solidDist = tier === 0 ? 45 : tier === 1 ? 65 : 175;
    const signDist = tier === 0 ? 45 : tier === 1 ? 65 : 140;
    const glowDist = tier === 0 ? 70 : tier === 1 ? 115 : 220;

    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      if (c.paintMesh) {
        const dx = c.paintCx - x, dz = c.paintCz - z, lim = paintDist + c.paintR;
        c.paintMesh.visible = dx * dx + dz * dz < lim * lim;
      }
      if (c.solidMesh) {
        const dx = c.solidCx - x, dz = c.solidCz - z, lim = solidDist + c.solidR;
        const vis = dx * dx + dz * dz < lim * lim;
        c.solidMesh.visible = vis;
        if (vis) {
          c.solidMesh.geometry.setDrawRange(0, tier === 0 ? c.lowVerts : tier === 1 ? c.medVerts : c.highVerts);
        }
      }
      if (c.signMesh) {
        const dx = c.signCx - x, dz = c.signCz - z, lim = signDist + c.signR;
        c.signMesh.visible = dx * dx + dz * dz < lim * lim;
      }
      if (c.glowMesh) {
        const dx = c.glowCx - x, dz = c.glowCz - z, lim = glowDist + c.glowR;
        c.glowMesh.visible = duskOn && dx * dx + dz * dz < lim * lim;
      }
    }
  }

  function dispose() {
    grantGarageLot.dispose();
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      c.paintMesh?.geometry.dispose();
      c.solidMesh?.geometry.dispose();
      c.signMesh?.geometry.dispose();
      c.glowMesh?.geometry.dispose();
    }
    paintMaterial.dispose();
    solidMaterial.dispose();
    signMaterial.dispose();
    glowMaterial.dispose();
    signAtlas?.dispose();
    scene.remove(root);
  }

  return { update, dispose, stats };
}
