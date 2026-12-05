import * as T from 'three';

// Grant Street Parking Garage (158307997, 120 N Grant St) south vehicular entrance enhancement,
// SW/SE brick-and-glass stair towers, Grant St monument sign, and the adjacent Chauncey /
// Andrew Place surface parking lot (x = 342..383, z = 423..456) verified against Esri aerials.

const ASPHALT_Y = 0.232;
const PAINT_Y = 0.246;

const _c = new T.Color();
function rgb(hex) {
  _c.set(hex);
  return [_c.r, _c.g, _c.b];
}

const COL = {
  brick: rgb('#8f4635'),
  brickDark: rgb('#743729'),
  limestone: rgb('#cfc7b6'),
  limestoneLight: rgb('#ded7c8'),
  concrete: rgb('#9e9b93'),
  concreteDark: rgb('#6f706d'),
  curb: rgb('#bcb8ae'),
  curbYellow: rgb('#d9a726'),
  asphalt: rgb('#4b5057'),
  asphaltEdge: rgb('#43484f'),
  metalDark: rgb('#23272d'),
  metalMid: rgb('#3b414a'),
  bronze: rgb('#38312a'),
  roofCopper: rgb('#5a4236'),
  glassDark: rgb('#243844'),
  glassStair: rgb('#658599'),
  portalVoid: rgb('#16191e'),
  white: rgb('#e6e5de'),
  yellow: rgb('#e5b422'),
  red: rgb('#c9342d'),
  green: rgb('#2ba854'),
  adaBlue: rgb('#2969b8'),
  adaWhite: rgb('#eef1f4'),
  mulch: rgb('#4b3a2e'),
  shrub: rgb('#3b5a34'),
  shrubHi: rgb('#4d7041'),
  tire: rgb('#1a1f24'),
  rim: rgb('#a9b0b6'),
  bumper: rgb('#252b30'),
  headlight: rgb('#ebe7d8'),
  taillight: rgb('#a82e2c'),
  bed: rgb('#1f2428'),
  glowWarm: rgb('#ffebc2'),
  glowCyan: rgb('#7de2ff'),
  glowGreen: rgb('#56f082'),
  glowAmber: rgb('#ffb84d'),
  glowStairAmber: rgb('#ffc65c'),
  glowStairTop: rgb('#ffeaa6'),
  glowRed: rgb('#ff5247'),
  wreathDark: rgb('#1d3e24'),
  wreathHi: rgb('#2b5633'),
};

const CAR_FINISHES = [
  rgb('#cfd3d6'), // silver
  rgb('#2e3740'), // charcoal
  rgb('#334e6b'), // steel navy
  rgb('#dcdad2'), // pearl white
  rgb('#8b353b'), // deep crimson
  rgb('#4c555d'), // gunmetal
  rgb('#3a5246'), // dark forest green
  rgb('#b6ac98'), // warm champagne
  rgb('#24292e'), // jet black
  rgb('#587185'), // slate blue
];

function makeBuf(withUV = false) {
  return { pos: [], norm: [], col: [], uv: withUV ? [] : null };
}

function pushQuad(b, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, c) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  b.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
  b.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
  b.col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
}

function pushTri(b, ax, ay, az, bx, by, bz, cx, cy, cz, c) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  b.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  b.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  b.col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
}

function pushUVQuad(b, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0, v0, u1, v1) {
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

function toGeo(b) {
  if (!b.pos.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(b.norm, 3));
  if (b.uv) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
  else g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3));
  g.computeBoundingSphere();
  return g;
}

function makeFrame(ox, oy, oz, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { ox, oy, oz, rx: c, ry: 0, rz: -s, ux: 0, uy: 1, uz: 0, fx: s, fy: 0, fz: c };
}

function pushPrism(b, f, lx, ly, lz, wBot, wTop, h, dBot, dTop, shiftZ, c, skipBottom = true) {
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

  pushQuad(b, t0[0], t0[1], t0[2], t3[0], t3[1], t3[2], t2[0], t2[1], t2[2], t1[0], t1[1], t1[2], c);
  if (!skipBottom) pushQuad(b, b0[0], b0[1], b0[2], b1[0], b1[1], b1[2], b2[0], b2[1], b2[2], b3[0], b3[1], b3[2], c);
  pushQuad(b, b3[0], b3[1], b3[2], b2[0], b2[1], b2[2], t2[0], t2[1], t2[2], t3[0], t3[1], t3[2], c);
  pushQuad(b, b1[0], b1[1], b1[2], b0[0], b0[1], b0[2], t0[0], t0[1], t0[2], t1[0], t1[1], t1[2], c);
  pushQuad(b, b2[0], b2[1], b2[2], b1[0], b1[1], b1[2], t1[0], t1[1], t1[2], t2[0], t2[1], t2[2], c);
  pushQuad(b, b0[0], b0[1], b0[2], b3[0], b3[1], b3[2], t3[0], t3[1], t3[2], t0[0], t0[1], t0[2], c);
}

function pushBox(b, cx, y0, cz, w, h, d, c, yaw = 0, skipBottom = true) {
  pushPrism(b, makeFrame(cx, y0, cz, yaw), 0, 0, 0, w, w, h, d, d, 0, c, skipBottom);
}

// Terrain-conforming flat rectangle subdivided into 3m tiles so it hugs slope cleanly with zero Z-fighting.
function pushGroundPad(b, x0, z0, x1, z1, ground, yOff, c, step = 3.0) {
  const nx = Math.max(1, Math.ceil((x1 - x0) / step));
  const nz = Math.max(1, Math.ceil((z1 - z0) / step));
  const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (let ix = 0; ix < nx; ix++) {
    const ax = x0 + ix * dx, bx = ax + dx;
    for (let iz = 0; iz < nz; iz++) {
      const az = z0 + iz * dz, bz = az + dz;
      const y00 = ground(ax, az) + yOff;
      const y10 = ground(bx, az) + yOff;
      const y11 = ground(bx, bz) + yOff;
      const y01 = ground(ax, bz) + yOff;
      pushQuad(b, ax, y00, az, ax, y01, bz, bx, y11, bz, bx, y10, az, c);
    }
  }
}

function pushGroundLine(b, ax, az, bx, bz, halfW, ground, c, yOff = PAINT_Y) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const steps = Math.max(1, Math.ceil(len / 3.5));
  const px = (-dz / len) * halfW, pz = (dx / len) * halfW;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps;
    const x0 = ax + dx * t0, z0 = az + dz * t0;
    const x1 = ax + dx * t1, z1 = az + dz * t1;
    const p0x = x0 - px, p0z = z0 - pz;
    const p1x = x0 + px, p1z = z0 + pz;
    const p2x = x1 + px, p2z = z1 + pz;
    const p3x = x1 - px, p3z = z1 - pz;
    pushQuad(
      b,
      p0x, ground(p0x, p0z) + yOff, p0z,
      p3x, ground(p3x, p3z) + yOff, p3z,
      p2x, ground(p2x, p2z) + yOff, p2z,
      p1x, ground(p1x, p1z) + yOff, p1z,
      c,
    );
  }
}

function pushGroundRect(b, cx, cz, hx, hz, ground, c, yOff = PAINT_Y) {
  const x0 = cx - hx, x1 = cx + hx, z0 = cz - hz, z1 = cz + hz;
  pushQuad(
    b,
    x0, ground(x0, z0) + yOff, z0,
    x0, ground(x0, z1) + yOff, z1,
    x1, ground(x1, z1) + yOff, z1,
    x1, ground(x1, z0) + yOff, z0,
    c,
  );
}

// Painted directional lane arrow on ground pointing in unit direction (fx, fz).
function pushLaneArrow(b, cx, cz, fx, fz, ground, c) {
  const rx = fz, rz = -fx;
  const pt = (r, f) => {
    const x = cx + rx * r + fx * f;
    const z = cz + rz * r + fz * f;
    return [x, ground(x, z) + PAINT_Y + 0.004, z];
  };
  // Shaft
  const s0 = pt(-0.14, -1.15), s1 = pt(0.14, -1.15), s2 = pt(0.14, 0.25), s3 = pt(-0.14, 0.25);
  pushQuad(b, s0[0], s0[1], s0[2], s3[0], s3[1], s3[2], s2[0], s2[1], s2[2], s1[0], s1[1], s1[2], c);
  // Arrowhead (quad pinched to point)
  const h0 = pt(-0.48, 0.15), h1 = pt(0.48, 0.15), h2 = pt(0.02, 1.18), h3 = pt(-0.02, 1.18);
  pushQuad(b, h0[0], h0[1], h0[2], h3[0], h3[1], h3[2], h2[0], h2[1], h2[2], h1[0], h1[1], h1[2], c);
}

// Terrain-aligned parked car matching campus parking-lots.js proportions & visual style.
function pushParkedCar(b, cx, cz, yaw, style, bodyRgb, ground) {
  const fx0 = Math.sin(yaw), fz0 = Math.cos(yaw);
  const rx0 = fz0, rz0 = -fx0;
  const yc = ground(cx, cz) + ASPHALT_Y;
  const df = (ground(cx + fx0 * 1.6, cz + fz0 * 1.6) - ground(cx - fx0 * 1.6, cz - fz0 * 1.6)) / 3.2;
  const dr = (ground(cx + rx0 * 0.85, cz + rz0 * 0.85) - ground(cx - rx0 * 0.85, cz - rz0 * 0.85)) / 1.7;
  let fvx = fx0, fvy = df, fvz = fz0;
  const fl = Math.hypot(fvx, fvy, fvz) || 1;
  fvx /= fl; fvy /= fl; fvz /= fl;
  let rvx = rx0, rvy = dr, rvz = rz0;
  const dot = rvx * fvx + rvy * fvy + rvz * fvz;
  rvx -= fvx * dot; rvy -= fvy * dot; rvz -= fvz * dot;
  const rl = Math.hypot(rvx, rvy, rvz) || 1;
  rvx /= rl; rvy /= rl; rvz /= rl;
  const uvx = fvy * rvz - fvz * rvy;
  const uvy = fvz * rvx - fvx * rvz;
  const uvz = fvx * rvy - fvy * rvx;
  const ul = Math.hypot(uvx, uvy, uvz) || 1;
  const f = {
    ox: cx, oy: yc, oz: cz,
    rx: rvx, ry: rvy, rz: rvz,
    ux: uvx / ul, uy: uvy / ul, uz: uvz / ul,
    fx: fvx, fy: fvy, fz: fvz,
  };

  const isSUV = style === 1;
  const isTruck = style === 2;
  const isHatch = style === 3;
  const len = isTruck ? 4.62 : isSUV ? 4.38 : isHatch ? 3.92 : 4.28;
  const wid = isTruck ? 1.84 : isSUV ? 1.80 : isHatch ? 1.72 : 1.76;
  const hl = len * 0.5;
  const wb = len * 0.305;

  pushPrism(b, f, 0, 0.22, 0, wid * 0.98, wid * 0.99, 0.21, len * 0.99, len * 0.98, 0, COL.bumper, true);
  const beltH = isTruck || isSUV ? 0.44 : 0.39;
  const beltTop = 0.43 + beltH;
  pushPrism(b, f, 0, 0.43, 0, wid, wid * 0.95, beltH, len * 0.97, len * 0.92, -0.02, bodyRgb, true);

  if (isTruck) {
    pushPrism(b, f, 0, beltTop, 0.30, wid * 0.87, wid * 0.74, 0.49, 1.86, 1.44, -0.05, COL.glassDark, true);
    pushPrism(b, f, 0, beltTop + 0.49, 0.25, wid * 0.75, wid * 0.72, 0.06, 1.44, 1.38, 0, bodyRgb, true);
    pushPrism(b, f, 0, beltTop - 0.05, -1.36, wid * 0.82, wid * 0.82, 0.06, 1.56, 1.56, 0, COL.bed, true);
  } else if (isSUV) {
    pushPrism(b, f, 0, beltTop, -0.22, wid * 0.88, wid * 0.74, 0.48, len * 0.62, len * 0.47, -0.08, COL.glassDark, true);
    pushPrism(b, f, 0, beltTop + 0.48, -0.30, wid * 0.75, wid * 0.72, 0.06, len * 0.47, len * 0.44, 0, bodyRgb, true);
  } else if (isHatch) {
    pushPrism(b, f, 0, beltTop, -0.22, wid * 0.87, wid * 0.73, 0.43, len * 0.58, len * 0.40, -0.09, COL.glassDark, true);
    pushPrism(b, f, 0, beltTop + 0.43, -0.31, wid * 0.74, wid * 0.70, 0.055, len * 0.40, len * 0.37, 0, bodyRgb, true);
  } else {
    pushPrism(b, f, 0, beltTop, -0.14, wid * 0.87, wid * 0.73, 0.43, len * 0.53, len * 0.34, -0.04, COL.glassDark, true);
    pushPrism(b, f, 0, beltTop + 0.43, -0.18, wid * 0.74, wid * 0.70, 0.055, len * 0.34, len * 0.31, 0, bodyRgb, true);
  }

  const tireR = isTruck || isSUV ? 0.31 : 0.28;
  const wx = wid * 0.47;
  const pt = (x, y, z) => [
    f.ox + f.rx * x + f.ux * y + f.fx * z,
    f.oy + f.ry * x + f.uy * y + f.fy * z,
    f.oz + f.rz * x + f.uz * y + f.fz * z,
  ];
  for (let side = -1; side <= 1; side += 2) {
    for (let axle = -1; axle <= 1; axle += 2) {
      const wz = axle * wb;
      pushPrism(b, f, side * wx, 0, wz, 0.20, 0.19, tireR * 1.92, tireR * 1.92, tireR * 1.56, 0, COL.tire, true);
      const hx = side * (wx + 0.105), hr = tireR * 0.48, ym = tireR * 0.94;
      if (side > 0) {
        const p0 = pt(hx, ym - hr, wz + hr), p1 = pt(hx, ym - hr, wz - hr);
        const p2 = pt(hx, ym + hr, wz - hr), p3 = pt(hx, ym + hr, wz + hr);
        pushQuad(b, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], COL.rim);
      } else {
        const p0 = pt(hx, ym - hr, wz - hr), p1 = pt(hx, ym - hr, wz + hr);
        const p2 = pt(hx, ym + hr, wz + hr), p3 = pt(hx, ym + hr, wz - hr);
        pushQuad(b, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], COL.rim);
      }
    }
  }

  const f0 = pt(-wid * 0.42, 0.50, hl * 0.985), f1 = pt(wid * 0.42, 0.50, hl * 0.985);
  const f2 = pt(wid * 0.42, 0.65, hl * 0.985), f3 = pt(-wid * 0.42, 0.65, hl * 0.985);
  pushQuad(b, f0[0], f0[1], f0[2], f1[0], f1[1], f1[2], f2[0], f2[1], f2[2], f3[0], f3[1], f3[2], COL.headlight);
  const r0 = pt(wid * 0.42, 0.52, -hl * 0.985), r1 = pt(-wid * 0.42, 0.52, -hl * 0.985);
  const r2 = pt(-wid * 0.42, 0.67, -hl * 0.985), r3 = pt(wid * 0.42, 0.67, -hl * 0.985);
  pushQuad(b, r0[0], r0[1], r0[2], r1[0], r1[1], r1[2], r2[0], r2[1], r2[2], r3[0], r3[1], r3[2], COL.taillight);
}

// Single crisp 1024x512 procedural sign atlas for all Grant St Garage + adjacent lot signage:
// Row 0 (v 0.5..1.0):
//   u 0.00..0.66: Main portal fascia "GRANT STREET PARKING GARAGE / VISITOR & PERMIT PARKING • ENTER / EXIT"
//   u 0.66..1.00: Monument sign "GRANT STREET PARKING GARAGE / 120 N GRANT ST"
// Row 1 (v 0.0..0.5):
//   u 0.00..0.50: Overhead clearance bar "MAX CLEARANCE  7' 0"" (safety yellow + black hazard chevrons)
//   u 0.50..0.75: Lot sign "PERMIT PARKING ONLY / TOW-AWAY ZONE"
//   u 0.75..1.00: Pedestrian vestibule header "PEDESTRIAN ENTRANCE • ELEVATORS"
function createSignAtlas() {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#181b20';
  ctx.fillRect(0, 0, 1024, 512);

  // 1. Main portal fascia (x 0..676, y 0..256 -> u 0..0.66, v 0.5..1.0)
  ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 0, 676, 256);
  ctx.strokeStyle = '#cfb991';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 656, 236);
  ctx.fillStyle = '#cfb991';
  ctx.fillRect(10, 10, 656, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 35px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GRANT STREET PARKING GARAGE', 338, 108);
  ctx.fillStyle = '#cfb991';
  ctx.font = '700 21px system-ui, -apple-system, sans-serif';
  ctx.fillText('VISITOR & PERMIT PARKING  •  ENTER  /  EXIT', 338, 182);

  // 2. Grant St Monument Sign (x 676..1024, y 0..256 -> u 0.66..1.0, v 0.5..1.0)
  ctx.fillStyle = '#171a1f';
  ctx.fillRect(676, 0, 348, 256);
  ctx.strokeStyle = '#cfb991';
  ctx.lineWidth = 7;
  ctx.strokeRect(686, 12, 328, 232);
  ctx.fillStyle = '#cfb991';
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('PURDUE UNIVERSITY', 850, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('GRANT STREET', 850, 118);
  ctx.fillText('PARKING GARAGE', 850, 158);
  ctx.fillStyle = '#d9c59e';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('120 N GRANT ST • VISITOR', 850, 212);

  // 3. Clearance bar (x 0..512, y 256..512 -> u 0..0.5, v 0..0.5)
  ctx.fillStyle = '#eab61d';
  ctx.fillRect(0, 256, 512, 256);
  ctx.fillStyle = '#15171a';
  // Left & right hazard chevrons
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 28, 256); ctx.lineTo(i * 28 + 16, 256);
    ctx.lineTo(i * 28 + 44, 512); ctx.lineTo(i * 28 + 28, 512);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(512 - i * 28, 256); ctx.lineTo(512 - i * 28 - 16, 256);
    ctx.lineTo(512 - i * 28 - 44, 512); ctx.lineTo(512 - i * 28 - 28, 512);
    ctx.closePath(); ctx.fill();
  }
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText("CLEARANCE  7' 0\"", 256, 384);

  // 4. Lot Permit Sign (x 512..768, y 256..512 -> u 0.5..0.75, v 0..0.5)
  ctx.fillStyle = '#f2f0ea';
  ctx.fillRect(512, 256, 256, 256);
  ctx.fillStyle = '#b92622';
  ctx.fillRect(524, 268, 232, 66);
  ctx.strokeStyle = '#1d2126';
  ctx.lineWidth = 6;
  ctx.strokeRect(522, 266, 236, 236);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('PRIVATE LOT', 640, 303);
  ctx.fillStyle = '#191d22';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('PERMIT', 640, 378);
  ctx.fillText('PARKING ONLY', 640, 416);
  ctx.fillStyle = '#b92622';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOW-AWAY ZONE', 640, 468);

  // 5. Pedestrian vestibule header (x 768..1024, y 256..512 -> u 0.75..1.0, v 0..0.5)
  ctx.fillStyle = '#181b20';
  ctx.fillRect(768, 256, 256, 256);
  ctx.strokeStyle = '#cfb991';
  ctx.lineWidth = 6;
  ctx.strokeRect(778, 268, 236, 232);
  ctx.fillStyle = '#cfb991';
  ctx.font = '900 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('GRANT ST GARAGE', 896, 332);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('PEDESTRIAN', 896, 392);
  ctx.fillText('STAIRS & ELEVATORS', 896, 434);

  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Add a double-sided or single-sided vertical sign quad facing +Z rotated by yaw.
function pushSignFace(b, cx, y0, cz, w, h, yaw, u0, v0, u1, v1) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const hw = w * 0.5;
  const ax = cx - c * hw, az = cz + s * hw;
  const bx = cx + c * hw, bz = cz - s * hw;
  pushUVQuad(b, ax, y0, az, bx, y0, bz, bx, y0 + h, bz, ax, y0 + h, az, u0, v0, u1, v1);
}

function pushLotLightPole(solid, glow, px, pz, yaw, ground) {
  const y0 = ground(px, pz) + ASPHALT_Y;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  pushBox(solid, px, y0, pz, 0.44, 0.62, 0.44, COL.concrete, yaw);
  pushBox(solid, px, y0 + 0.62, pz, 0.14, 6.2, 0.14, COL.metalDark, yaw);
  const ax = px + s * 0.45, az = pz + c * 0.45;
  pushBox(solid, ax, y0 + 6.72, az, 0.28, 0.12, 0.85, COL.metalMid, yaw);
  // Warm underside LED lens on shoebox luminaire (no harsh square ground decal at night)
  const lx = px + s * 0.55, lz = pz + c * 0.55;
  const f = makeFrame(lx, y0 + 6.70, lz, yaw);
  pushPrism(glow, f, 0, -0.02, 0, 0.22, 0.22, 0.02, 0.58, 0.58, 0, COL.glowWarm, false);
}

// Authentic Grant Street Parking Garage brick-and-glass octagonal corner stair tower:
// - 8-sided faceted plan with vertical red-brick corner piers & limestone plinth/cornice
// - 5 stacked stories of warm golden-amber illuminated octagonal glass staircase bays
//   with visible dark horizontal railing bands & floor spandrels across the glass
// - Bright arched top-level glass bay framed by red brick spandrels & limestone arch hood
// - Octagonal copper-brown pyramid roof & finial
// - Pitched triangular red-brick gable entrance vestibule with recessed warm porch downlights,
//   double glass entrance doors, pedestrian signage, and dark-green holiday wreaths on entry piers
function pushOctagonalStairTower(solid, glow, sign, cx, cz, baseY, towerH, radius, faceYaw, opts = {}) {
  const {
    glazedFacets = [7, 0, 1],
    withVestibule = true,
    withSign = true,
  } = opts;
  const glazedSet = new Set(glazedFacets);
  const octStep = Math.PI / 4;
  const ap = radius * Math.cos(Math.PI / 8); // center -> flat facet midpoint
  const sideW = 2 * radius * Math.sin(Math.PI / 8);
  const shaftTop = baseY + towerH + 0.80;

  // Solid interior masonry core backing the non-glazed garage-side half of the octagon
  pushBox(solid, cx, baseY, cz, ap * 1.48, towerH + 0.72, ap * 1.48, COL.brickDark, faceYaw);

  // 8 full-height vertical red-brick corner piers at octagonal vertices
  for (let k = 0; k < 8; k++) {
    const vAng = faceYaw + (k + 0.5) * octStep;
    const vx = cx + Math.sin(vAng) * radius;
    const vz = cz + Math.cos(vAng) * radius;
    // Limestone plinth base, brick pier shaft, and limestone capital collar
    pushBox(solid, vx, baseY, vz, 0.66, 0.96, 0.66, COL.limestone, vAng);
    pushBox(solid, vx, baseY + 0.96, vz, 0.56, towerH - 0.36, 0.56, COL.brick, vAng);
    pushBox(solid, vx, shaftTop - 0.24, vz, 0.64, 0.24, 0.64, COL.limestoneLight, vAng);
  }

  // Build all 8 octagonal facets: 5-story warm golden-amber glass bays on street faces, red brick on back faces
  const glassStartY = baseY + 3.85;
  const glassEndY = shaftTop - 0.34;
  const stories = 5;
  const storyH = (glassEndY - glassStartY) / stories;
  const bayW = Math.max(1.35, sideW - 0.44);

  for (let k = 0; k < 8; k++) {
    const fAng = faceYaw + k * octStep;
    const fx = Math.sin(fAng), fz = Math.cos(fAng);
    const f = makeFrame(cx + fx * ap, baseY, cz + fz * ap, fAng);
    const pt = (x, y, z) => [
      f.ox + f.rx * x + f.ux * y + f.fx * z,
      f.oy + f.ry * x + f.uy * y + f.fy * z,
      f.oz + f.rz * x + f.uz * y + f.fz * z,
    ];

    if (!glazedSet.has(k)) {
      // Solid red-brick back facet with subtle limestone horizontal stringcourses
      pushPrism(solid, f, 0, 0, -0.22, sideW + 0.08, sideW + 0.08, towerH + 0.78, 0.42, 0.42, 0, COL.brick, true);
      pushPrism(solid, f, 0, 0.88, -0.02, sideW + 0.14, sideW + 0.14, 0.18, 0.18, 0.18, 0, COL.limestone, true);
      continue;
    }

    // Ground-level brick wall base (below glass bays; front facet k=0 opens into vestibule doors)
    if (k !== 0 || !withVestibule) {
      pushPrism(solid, f, 0, 0, -0.18, sideW + 0.04, sideW + 0.04, 0.96, 0.36, 0.36, 0, COL.limestone, true);
      pushPrism(solid, f, 0, 0.96, -0.18, sideW + 0.04, sideW + 0.04, 2.89, 0.36, 0.36, 0, COL.brick, true);
    }
    // Limestone sill belt beneath the 5-story glass staircase shaft
    pushPrism(solid, f, 0, 3.74, -0.02, sideW + 0.12, sideW + 0.12, 0.18, 0.24, 0.24, 0, COL.limestoneLight, true);

    // Vertical bronze outer frame stiles bordering the glazed bay
    const hw = bayW * 0.5;
    for (const s of [-1, 1]) {
      pushPrism(solid, f, s * (hw + 0.04), 3.85, -0.03, 0.09, 0.09, glassEndY - glassStartY, 0.12, 0.12, 0, COL.bronze, true);
    }

    // 5 stacked stories of warm golden-amber illuminated glass bays + dark horizontal railing bands
    for (let st = 0; st < stories; st++) {
      const sy0 = (glassStartY - baseY) + st * storyH;
      const sy1 = sy0 + storyH;
      const isTopArch = st === stories - 1;

      if (!isTopArch) {
        // Dark reflective glass backing (solid) + warm golden-amber interior stair glow (glowBuf)
        const g0 = pt(-hw, sy0 + 0.18, -0.15), g1 = pt(hw, sy0 + 0.18, -0.15);
        const g2 = pt(hw, sy1 - 0.06, -0.15), g3 = pt(-hw, sy1 - 0.06, -0.15);
        pushQuad(solid, g0[0], g0[1], g0[2], g1[0], g1[1], g1[2], g2[0], g2[1], g2[2], g3[0], g3[1], g3[2], COL.glassStair);

        const l0 = pt(-hw + 0.03, sy0 + 0.20, -0.08), l1 = pt(hw - 0.03, sy0 + 0.20, -0.08);
        const l2 = pt(hw - 0.03, sy1 - 0.08, -0.08), l3 = pt(-hw + 0.03, sy1 - 0.08, -0.08);
        pushQuad(glow, l0[0], l0[1], l0[2], l1[0], l1[1], l1[2], l2[0], l2[1], l2[2], l3[0], l3[1], l3[2], COL.glowStairAmber);

        // Dark floor-landing spandrel band + 2 visible dark horizontal staircase railing bands across glass
        pushPrism(solid, f, 0, sy0, -0.02, bayW + 0.08, bayW + 0.08, 0.22, 0.14, 0.14, 0, COL.metalDark, true);
        pushPrism(solid, f, 0, sy0 + storyH * 0.28, -0.03, bayW, bayW, 0.065, 0.08, 0.08, 0, COL.metalDark, true);
        pushPrism(solid, f, 0, sy0 + storyH * 0.46, -0.03, bayW, bayW, 0.065, 0.08, 0.08, 0, COL.metalDark, true);
        // Subtle vertical center mullion + diagonal stair flight silhouette on center & adjacent faces
        pushPrism(solid, f, 0, sy0 + 0.20, -0.04, 0.06, 0.06, storyH - 0.22, 0.07, 0.07, 0, COL.bronze, true);
        if (k === 0 || k === 1 || k === 7) {
          const dir = st % 2 === 0 ? 1 : -1;
          const sA = pt(-dir * hw * 0.88, sy0 + 0.22, -0.04);
          const sB = pt(dir * hw * 0.88, sy1 - 0.14, -0.04);
          const sC = pt(dir * hw * 0.88, sy1 - 0.02, -0.04);
          const sD = pt(-dir * hw * 0.88, sy0 + 0.34, -0.04);
          pushQuad(solid, sA[0], sA[1], sA[2], sB[0], sB[1], sB[2], sC[0], sC[1], sC[2], sD[0], sD[1], sD[2], COL.metalDark);
        }
      } else {
        // 5th Story: Bright Arched Top-Level Glass Bay!
        const archSpring = sy0 + storyH * 0.50;
        const archR = Math.min(hw - 0.04, storyH * 0.44);
        // Lower rectangular bay portion
        pushPrism(solid, f, 0, sy0, -0.02, bayW + 0.08, bayW + 0.08, 0.22, 0.14, 0.14, 0, COL.metalDark, true);
        pushPrism(solid, f, 0, sy0 + storyH * 0.26, -0.03, bayW, bayW, 0.065, 0.08, 0.08, 0, COL.metalDark, true);
        const r0 = pt(-hw, sy0 + 0.20, -0.14), r1 = pt(hw, sy0 + 0.20, -0.14);
        const r2 = pt(hw, archSpring, -0.14), r3 = pt(-hw, archSpring, -0.14);
        pushQuad(solid, r0[0], r0[1], r0[2], r1[0], r1[1], r1[2], r2[0], r2[1], r2[2], r3[0], r3[1], r3[2], COL.glassStair);
        const rl0 = pt(-hw + 0.03, sy0 + 0.22, -0.07), rl1 = pt(hw - 0.03, sy0 + 0.22, -0.07);
        const rl2 = pt(hw - 0.03, archSpring, -0.07), rl3 = pt(-hw + 0.03, archSpring, -0.07);
        pushQuad(glow, rl0[0], rl0[1], rl0[2], rl1[0], rl1[1], rl1[2], rl2[0], rl2[1], rl2[2], rl3[0], rl3[1], rl3[2], COL.glowStairTop);

        // Bright semicircular arched glass fan + curved limestone arch hood + brick spandrel corners
        const segs = 6;
        const cGlow = pt(0, archSpring, -0.07);
        const cBack = pt(0, archSpring, -0.14);
        for (let si = 0; si < segs; si++) {
          const a0 = Math.PI - (si / segs) * Math.PI;
          const a1 = Math.PI - ((si + 1) / segs) * Math.PI;
          const p0g = pt(Math.cos(a0) * archR, archSpring + Math.sin(a0) * archR, -0.07);
          const p1g = pt(Math.cos(a1) * archR, archSpring + Math.sin(a1) * archR, -0.07);
          pushTri(glow, cGlow[0], cGlow[1], cGlow[2], p1g[0], p1g[1], p1g[2], p0g[0], p0g[1], p0g[2], COL.glowStairTop);
          const p0b = pt(Math.cos(a0) * archR, archSpring + Math.sin(a0) * archR, -0.14);
          const p1b = pt(Math.cos(a1) * archR, archSpring + Math.sin(a1) * archR, -0.14);
          pushTri(solid, cBack[0], cBack[1], cBack[2], p1b[0], p1b[1], p1b[2], p0b[0], p0b[1], p0b[2], COL.glassStair);

          // Limestone arch hood segment framing the bright top glass lunette
          const oR = archR + 0.16;
          const q0 = pt(Math.cos(a0) * archR, archSpring + Math.sin(a0) * archR, 0.02);
          const q1 = pt(Math.cos(a1) * archR, archSpring + Math.sin(a1) * archR, 0.02);
          const q2 = pt(Math.cos(a1) * oR, archSpring + Math.sin(a1) * oR, 0.02);
          const q3 = pt(Math.cos(a0) * oR, archSpring + Math.sin(a0) * oR, 0.02);
          pushQuad(solid, q0[0], q0[1], q0[2], q1[0], q1[1], q1[2], q2[0], q2[1], q2[2], q3[0], q3[1], q3[2], COL.limestoneLight);
        }
        // Brick spandrel corner triangles above the arched hood up to the cornice
        const spTop = sy1 + 0.06;
        for (const s of [-1, 1]) {
          const spA = pt(s * (hw + 0.06), archSpring, -0.02);
          const spB = pt(s * (hw + 0.06), spTop, -0.02);
          const spC = pt(s * archR * 0.45, spTop, -0.02);
          if (s > 0) pushTri(solid, spA[0], spA[1], spA[2], spB[0], spB[1], spB[2], spC[0], spC[1], spC[2], COL.brick);
          else pushTri(solid, spB[0], spB[1], spB[2], spA[0], spA[1], spA[2], spC[0], spC[1], spC[2], COL.brick);
        }
        // Horizontal limestone header band capping the arched top bay
        pushPrism(solid, f, 0, sy1 - 0.02, -0.01, sideW + 0.08, sideW + 0.08, 0.22, 0.22, 0.22, 0, COL.brick, true);
      }
    }
  }

  // 8-sided Indiana limestone cornice belt + steep octagonal copper-brown pyramid roof & spire finial
  const cornR = radius + 0.36;
  const roofBaseY = shaftTop + 0.34;
  const roofPeakY = roofBaseY + 2.75;
  for (let k = 0; k < 8; k++) {
    const a0 = faceYaw + (k - 0.5) * octStep;
    const a1 = faceYaw + (k + 0.5) * octStep;
    const x0 = cx + Math.sin(a0) * cornR, z0 = cz + Math.cos(a0) * cornR;
    const x1 = cx + Math.sin(a1) * cornR, z1 = cz + Math.cos(a1) * cornR;
    // Limestone cornice outer fascia
    pushQuad(solid, x0, shaftTop - 0.02, z0, x1, shaftTop - 0.02, z1, x1, roofBaseY, z1, x0, roofBaseY, z0, COL.limestoneLight);
    // Copper-brown octagonal roof slope triangle up to spire apex
    const rx0 = cx + Math.sin(a0) * (cornR - 0.08), rz0 = cz + Math.cos(a0) * (cornR - 0.08);
    const rx1 = cx + Math.sin(a1) * (cornR - 0.08), rz1 = cz + Math.cos(a1) * (cornR - 0.08);
    pushTri(solid, rx0, roofBaseY, rz0, rx1, roofBaseY, rz1, cx, roofPeakY, cz, COL.roofCopper);
  }
  // Copper-bronze spire finial crowning the octagonal roof
  pushBox(solid, cx, roofPeakY - 0.08, cz, 0.34, 0.42, 0.34, COL.bronze, faceYaw);
  pushBox(solid, cx, roofPeakY + 0.34, cz, 0.10, 0.65, 0.10, COL.metalDark, faceYaw);

  // Pitched Triangular Red-Brick Gable Entrance Vestibule projecting along faceYaw
  if (withVestibule) {
    const vestW = Math.max(3.4, sideW + 0.52);
    const vestD = 1.55;
    const eaveH = 3.52;
    const gableRise = 1.72;
    const vf = makeFrame(cx + Math.sin(faceYaw) * ap, baseY, cz + Math.cos(faceYaw) * ap, faceYaw);
    const vpt = (x, y, z) => [
      vf.ox + vf.rx * x + vf.ux * y + vf.fx * z,
      vf.oy + vf.ry * x + vf.uy * y + vf.fy * z,
      vf.oz + vf.rz * x + vf.uz * y + vf.fz * z,
    ];

    // Grounded limestone entry threshold apron
    pushPrism(solid, vf, 0, -0.12, vestD * 0.5 + 0.12, vestW + 0.45, vestW + 0.45, 0.24, vestD + 0.55, vestD + 0.55, 0, COL.limestone, true);

    // Two Flanking Red-Brick Entry Piers framing the recessed glazed porch alcove
    const pierW = 0.84;
    const pierOff = vestW * 0.5 - pierW * 0.5;
    for (const s of [-1, 1]) {
      const px = s * pierOff;
      pushPrism(solid, vf, px, 0, vestD * 0.5, pierW + 0.10, pierW + 0.10, 0.62, vestD + 0.08, vestD + 0.08, 0, COL.limestone, true);
      pushPrism(solid, vf, px, 0.62, vestD * 0.5, pierW, pierW, eaveH - 0.78, vestD, vestD, 0, COL.brick, true);
      pushPrism(solid, vf, px, eaveH - 0.16, vestD * 0.5, pierW + 0.12, pierW + 0.12, 0.18, vestD + 0.12, vestD + 0.12, 0, COL.limestoneLight, true);

      // Subtle Dark-Green Holiday Wreath with tiny ribbon bow & pinpoint fairy lights on each brick entry pier
      const wy = 2.26;
      const wz = vestD + 0.06;
      const wr = 0.27;
      for (let wi = 0; wi < 8; wi++) {
        const wa = (wi / 8) * Math.PI * 2;
        const wx = px + Math.cos(wa) * wr;
        const wpy = wy + Math.sin(wa) * wr;
        pushPrism(solid, vf, wx, wpy - 0.07, wz, 0.14, 0.14, 0.14, 0.09, 0.09, 0, wi % 2 === 0 ? COL.wreathDark : COL.wreathHi, false);
        if (wi % 2 === 0) {
          pushPrism(glow, vf, wx, wpy - 0.025, wz + 0.06, 0.045, 0.045, 0.045, 0.03, 0.03, 0, COL.glowWarm, false);
        }
      }
      // Festive crimson-and-gold bow at bottom of wreath
      pushPrism(solid, vf, px, wy - wr - 0.08, wz + 0.04, 0.18, 0.14, 0.12, 0.07, 0.07, 0, COL.red, false);
      pushPrism(solid, vf, px, wy - wr - 0.02, wz + 0.05, 0.08, 0.08, 0.07, 0.07, 0.07, 0, COL.curbYellow, false);
    }

    // Recessed Double Glass Entrance Doors + transom + warm backlit lobby glow
    const doorW = vestW - pierW * 2 - 0.10;
    const doorH = 2.86;
    pushPrism(solid, vf, 0, 0.08, 0.16, doorW + 0.18, doorW + 0.18, doorH + 0.42, 0.22, 0.22, 0, COL.bronze, true);
    const d0 = vpt(-doorW * 0.5, 0.14, 0.29), d1 = vpt(doorW * 0.5, 0.14, 0.29);
    const d2 = vpt(doorW * 0.5, doorH + 0.36, 0.29), d3 = vpt(-doorW * 0.5, doorH + 0.36, 0.29);
    pushQuad(solid, d0[0], d0[1], d0[2], d1[0], d1[1], d1[2], d2[0], d2[1], d2[2], d3[0], d3[1], d3[2], COL.glassDark);
    const dl0 = vpt(-doorW * 0.47, 0.22, 0.33), dl1 = vpt(doorW * 0.47, 0.22, 0.33);
    const dl2 = vpt(doorW * 0.47, doorH + 0.30, 0.33), dl3 = vpt(-doorW * 0.47, doorH + 0.30, 0.33);
    pushQuad(glow, dl0[0], dl0[1], dl0[2], dl1[0], dl1[1], dl1[2], dl2[0], dl2[1], dl2[2], dl3[0], dl3[1], dl3[2], COL.glowWarm);
    // Double door center mullion, transom bar & horizontal silver push-bars
    pushPrism(solid, vf, 0, 0.14, 0.35, 0.09, 0.09, doorH + 0.24, 0.08, 0.08, 0, COL.metalDark, true);
    pushPrism(solid, vf, 0, 2.34, 0.35, doorW, doorW, 0.08, 0.08, 0.08, 0, COL.metalDark, true);
    pushPrism(solid, vf, -doorW * 0.24, 1.08, 0.38, doorW * 0.38, doorW * 0.38, 0.05, 0.06, 0.06, 0, COL.limestoneLight, true);
    pushPrism(solid, vf, doorW * 0.24, 1.08, 0.38, doorW * 0.38, doorW * 0.38, 0.05, 0.06, 0.06, 0, COL.limestoneLight, true);

    // Recessed Porch Soffit Ceiling + 2 Warm Recessed Porch Downlights
    pushPrism(solid, vf, 0, eaveH - 0.14, vestD * 0.5, vestW + 0.18, vestW + 0.18, 0.24, vestD + 0.22, vestD + 0.22, 0, COL.limestone, false);
    for (const dx of [-doorW * 0.26, doorW * 0.26]) {
      pushPrism(glow, vf, dx, eaveH - 0.18, vestD * 0.58, 0.34, 0.34, 0.05, 0.34, 0.34, 0, COL.glowWarm, false);
    }

    // Pitched Triangular Red-Brick Gable Pediment + Indiana Limestone Rake Coping + Copper Roof Slopes
    const gHalf = vestW * 0.5 + 0.16;
    const gBaseY = eaveH + 0.10;
    const gPeakY = gBaseY + gableRise;
    const gFrontZ = vestD + 0.08;
    const gBackZ = -0.35;
    // Front brick triangular tympanum
    const gtL = vpt(-gHalf + 0.10, gBaseY, gFrontZ);
    const gtR = vpt(gHalf - 0.10, gBaseY, gFrontZ);
    const gtP = vpt(0, gPeakY - 0.08, gFrontZ);
    pushTri(solid, gtL[0], gtL[1], gtL[2], gtR[0], gtR[1], gtR[2], gtP[0], gtP[1], gtP[2], COL.brick);
    // Pitched copper-brown left & right gable roof slopes extending cleanly back into tower
    const rfFL = vpt(-gHalf - 0.10, gBaseY - 0.06, gFrontZ + 0.14);
    const rfFR = vpt(gHalf + 0.10, gBaseY - 0.06, gFrontZ + 0.14);
    const rfFP = vpt(0, gPeakY + 0.08, gFrontZ + 0.14);
    const rfBL = vpt(-gHalf - 0.10, gBaseY - 0.06, gBackZ);
    const rfBR = vpt(gHalf + 0.10, gBaseY - 0.06, gBackZ);
    const rfBP = vpt(0, gPeakY + 0.08, gBackZ);
    pushQuad(solid, rfBL[0], rfBL[1], rfBL[2], rfFL[0], rfFL[1], rfFL[2], rfFP[0], rfFP[1], rfFP[2], rfBP[0], rfBP[1], rfBP[2], COL.roofCopper);
    pushQuad(solid, rfFR[0], rfFR[1], rfFR[2], rfBR[0], rfBR[1], rfBR[2], rfBP[0], rfBP[1], rfBP[2], rfFP[0], rfFP[1], rfFP[2], COL.roofCopper);
    // Projecting limestone gable rake coping boards along both sloped edges of the triangle
    for (const s of [-1, 1]) {
      const r0 = vpt(s * (gHalf + 0.04), gBaseY - 0.02, gFrontZ + 0.10);
      const r1 = vpt(s * (gHalf - 0.16), gBaseY - 0.02, gFrontZ + 0.10);
      const r2 = vpt(0, gPeakY - 0.12, gFrontZ + 0.10);
      const r3 = vpt(0, gPeakY + 0.08, gFrontZ + 0.10);
      if (s > 0) pushQuad(solid, r1[0], r1[1], r1[2], r0[0], r0[1], r0[2], r3[0], r3[1], r3[2], r2[0], r2[1], r2[2], COL.limestoneLight);
      else pushQuad(solid, r0[0], r0[1], r0[2], r1[0], r1[1], r1[2], r2[0], r2[1], r2[2], r3[0], r3[1], r3[2], COL.limestoneLight);
    }

    // Pedestrian vestibule header sign on the horizontal gable lintel
    if (withSign && sign) {
      const sp = vpt(0, eaveH - 0.06, gFrontZ + 0.07);
      pushSignFace(sign, sp[0], sp[1], sp[2], Math.min(2.65, vestW - 0.9), 0.56, faceYaw, 0.755, 0.01, 0.995, 0.49);
    }
  }
}

export function buildGrantGarageLot(scene, world) {
  const ground = world.ground;
  const garageBldg = (world.buildings || []).find((b) => b.id === 158307997);
  const garageH = garageBldg && Number.isFinite(garageBldg.top - garageBldg.y)
    ? garageBldg.top - garageBldg.y
    : 16.5;

  const asphaltBuf = makeBuf(false);
  const paintBuf = makeBuf(false);
  const solidBuf = makeBuf(false);
  const signBuf = makeBuf(true);
  const glowBuf = makeBuf(false);

  // =========================================================================
  // 1. GRANT STREET PARKING GARAGE (158307997) SOUTH ENTRANCE ENHANCEMENT
  //    South facade: x = 314.7..375.6, z = 421.0
  //    Verified portal lanes: West x = 332.9 (Exit), East x = 336.8 (Enter)
  // =========================================================================
  const portalZ = 421.02;
  const portalY = ground(334.85, portalZ);

  // 1a. Deep recessed vehicular drive-in portal & illuminated tunnel ceiling
  pushBox(solidBuf, 334.85, portalY, portalZ + 0.06, 12.1, 4.35, 0.22, COL.portalVoid);
  // Subtle interior concrete deck ribs & bright ceiling tunnel light strips
  pushBox(solidBuf, 334.85, portalY + 4.18, portalZ + 0.42, 12.2, 0.22, 0.85, COL.concreteDark);
  pushBox(glowBuf, 332.1, portalY + 4.02, portalZ + 0.36, 2.8, 0.08, 0.22, COL.glowWarm, 0, false);
  pushBox(glowBuf, 337.6, portalY + 4.02, portalZ + 0.36, 2.8, 0.08, 0.22, COL.glowWarm, 0, false);

  // 1b. Purdue red-brick & Indiana-limestone portal piers + protruding entrance lintel canopy
  const portalPiers = [
    [328.35, 1.25, 5.55],
    [334.85, 0.84, 4.45],
    [341.35, 1.25, 5.55],
  ];
  for (const [px, pw, ph] of portalPiers) {
    const py = ground(px, portalZ);
    pushBox(solidBuf, px, py, portalZ + 0.44, pw, 0.72, 0.96, COL.limestone);
    pushBox(solidBuf, px, py + 0.72, portalZ + 0.44, pw * 0.94, ph - 0.94, 0.88, COL.brick);
    pushBox(solidBuf, px, py + ph - 0.22, portalZ + 0.48, pw * 1.08, 0.24, 1.04, COL.limestoneLight);
  }
  // Protruding architectural lintel canopy spanning the entire twin-lane vehicular portal
  pushBox(solidBuf, 334.85, portalY + 4.24, portalZ + 0.72, 14.6, 0.24, 1.55, COL.limestoneLight, 0, false);
  pushBox(solidBuf, 334.85, portalY + 4.48, portalZ + 0.62, 14.3, 1.02, 1.28, COL.brickDark);
  pushBox(solidBuf, 334.85, portalY + 5.50, portalZ + 0.68, 14.7, 0.22, 1.48, COL.limestone);

  // Main illuminated fascia sign "GRANT STREET PARKING GARAGE"
  pushBox(solidBuf, 334.85, portalY + 4.46, portalZ + 1.26, 13.4, 0.96, 0.16, COL.metalDark);
  pushSignFace(signBuf, 334.85, portalY + 4.50, portalZ + 1.36, 13.1, 0.88, 0, 0.005, 0.505, 0.655, 0.995);
  // Subtle overhead sign wash lights (3 slim bronze hoods + warm night glow strip)
  for (const lx of [330.2, 334.85, 339.5]) {
    pushBox(solidBuf, lx, portalY + 5.52, portalZ + 1.54, 0.45, 0.08, 0.42, COL.bronze);
    pushBox(glowBuf, lx, portalY + 5.45, portalZ + 1.58, 0.36, 0.05, 0.16, COL.glowWarm, 0, false);
  }

  // Twin overhead lane status LED signs (Left EXIT amber/red, Right ENTER green)
  pushBox(solidBuf, 331.85, portalY + 3.68, portalZ + 1.18, 2.15, 0.46, 0.20, COL.metalDark);
  pushBox(glowBuf, 331.85, portalY + 3.74, portalZ + 1.30, 1.92, 0.32, 0.04, COL.glowAmber);
  pushBox(solidBuf, 337.85, portalY + 3.68, portalZ + 1.18, 2.15, 0.46, 0.20, COL.metalDark);
  pushBox(glowBuf, 337.85, portalY + 3.74, portalZ + 1.30, 1.92, 0.32, 0.04, COL.glowGreen);

  // 1c. Suspended Overhead Clearance Bar Gantry (z = 425.2, CLEARANCE 7' 0")
  const gantryZ = 425.2;
  const gYL = ground(329.0, gantryZ), gYR = ground(340.7, gantryZ);
  const gY = Math.max(gYL, gYR);
  pushBox(solidBuf, 329.0, gYL, gantryZ, 0.22, 3.75, 0.22, COL.metalDark);
  pushBox(solidBuf, 340.7, gYR, gantryZ, 0.22, 3.75, 0.22, COL.metalDark);
  // Yellow safety boots at gantry column bases
  pushBox(solidBuf, 329.0, gYL + 0.15, gantryZ, 0.34, 0.95, 0.34, COL.yellow);
  pushBox(solidBuf, 340.7, gYR + 0.15, gantryZ, 0.34, 0.95, 0.34, COL.yellow);
  // Top structural crossbeam + twin drop chains
  pushBox(solidBuf, 334.85, gY + 3.62, gantryZ, 11.95, 0.18, 0.18, COL.metalDark);
  pushBox(solidBuf, 331.2, gY + 3.06, gantryZ, 0.05, 0.56, 0.05, COL.metalMid);
  pushBox(solidBuf, 338.5, gY + 3.06, gantryZ, 0.05, 0.56, 0.05, COL.metalMid);
  // Hanging yellow clearance bar (double-sided sign faces)
  pushBox(solidBuf, 334.85, gY + 2.74, gantryZ, 10.6, 0.34, 0.12, COL.yellow);
  pushSignFace(signBuf, 334.85, gY + 2.75, gantryZ + 0.075, 10.45, 0.32, 0, 0.004, 0.008, 0.496, 0.492);
  pushSignFace(signBuf, 334.85, gY + 2.75, gantryZ - 0.075, 10.45, 0.32, Math.PI, 0.004, 0.008, 0.496, 0.492);

  // 1d. Center Concrete Median Island, Automated Ticket/Pay Kiosks, Bollards & Barrier Gate Arms
  const islX = 334.85;
  const islY = ground(islX, 427.0) + ASPHALT_Y;
  // Raised center concrete island (z = 421.7..432.4)
  pushBox(solidBuf, islX, islY, 427.05, 1.12, 0.22, 10.7, COL.curb);
  pushBox(solidBuf, islX, islY + 0.02, 427.05, 1.18, 0.12, 10.76, COL.curbYellow);

  // Yellow safety bollards protecting island nose & kiosks
  for (const bz of [422.3, 425.2, 429.9, 432.0]) {
    const by = ground(islX, bz) + ASPHALT_Y + 0.20;
    pushBox(solidBuf, islX, by, bz, 0.17, 0.92, 0.17, COL.yellow);
    pushBox(solidBuf, islX, by + 0.72, bz, 0.185, 0.09, 0.185, COL.white);
  }
  // Outer flank guard bollards beside portal walls
  for (const [bx, bz] of [[329.3, 423.2], [340.4, 423.2], [329.3, 427.8], [340.4, 427.8]]) {
    const by = ground(bx, bz) + ASPHALT_Y;
    pushBox(solidBuf, bx, by, bz, 0.17, 0.96, 0.17, COL.yellow);
    pushBox(solidBuf, bx, by + 0.74, bz, 0.185, 0.09, 0.185, COL.white);
  }

  // Entry Ticket Dispenser (east side of island, z = 428.0) & Exit Pay-In-Lane Kiosk (west side, z = 428.0)
  const kioskY = ground(islX, 428.0) + ASPHALT_Y + 0.22;
  // Entry kiosk facing +X (toward incoming east lane)
  pushBox(solidBuf, islX + 0.26, kioskY, 428.2, 0.44, 1.38, 0.56, COL.metalDark);
  pushBox(solidBuf, islX + 0.26, kioskY + 1.18, 428.2, 0.48, 0.14, 0.60, COL.yellow);
  pushBox(glowBuf, islX + 0.49, kioskY + 0.84, 428.2, 0.03, 0.26, 0.34, COL.glowCyan);
  // Exit card-only pay station facing -X (toward outgoing west lane)
  pushBox(solidBuf, islX - 0.26, kioskY, 427.4, 0.44, 1.38, 0.56, COL.metalDark);
  pushBox(solidBuf, islX - 0.26, kioskY + 1.18, 427.4, 0.48, 0.14, 0.60, COL.yellow);
  pushBox(glowBuf, islX - 0.49, kioskY + 0.84, 427.4, 0.03, 0.26, 0.34, COL.glowAmber);

  // Dual Barrier Gate Housings (z = 426.4) + Red/White Striped Barrier Arms
  const gateY = ground(islX, 426.4) + ASPHALT_Y + 0.22;
  pushBox(solidBuf, islX - 0.26, gateY, 426.4, 0.38, 1.04, 0.38, COL.yellow);
  pushBox(solidBuf, islX - 0.26, gateY + 1.04, 426.4, 0.40, 0.08, 0.40, COL.metalDark);
  pushBox(solidBuf, islX + 0.26, gateY, 426.4, 0.38, 1.04, 0.38, COL.yellow);
  pushBox(solidBuf, islX + 0.26, gateY + 1.04, 426.4, 0.40, 0.08, 0.40, COL.metalDark);

  // Left (Exit) Barrier Arm: closed horizontally across west lane (x = 334.4 -> 331.2)
  for (let seg = 0; seg < 6; seg++) {
    const sx = 334.25 - seg * 0.52;
    pushBox(solidBuf, sx, gateY + 0.82, 426.4, 0.52, 0.085, 0.055, seg % 2 === 0 ? COL.red : COL.white);
  }
  pushBox(glowBuf, 332.8, gateY + 0.79, 426.44, 2.4, 0.03, 0.02, COL.glowRed);

  // Right (Entry) Barrier Arm: realistically raised at 38 degrees welcoming vehicles into east lane
  const armAng = 0.66;
  const ca = Math.cos(armAng), sa = Math.sin(armAng);
  const armFrame = {
    ox: islX + 0.42, oy: gateY + 0.84, oz: 426.4,
    rx: ca, ry: sa, rz: 0,
    ux: -sa, uy: ca, uz: 0,
    fx: 0, fy: 0, fz: 1,
  };
  for (let seg = 0; seg < 6; seg++) {
    pushPrism(solidBuf, armFrame, 0.26 + seg * 0.50, -0.04, 0, 0.50, 0.50, 0.085, 0.055, 0.055, 0, seg % 2 === 0 ? COL.red : COL.white, false);
  }

  // 1e. Driveway Entrance Apron & Crisp Lane Markings (z = 421.1..443.8)
  pushGroundPad(asphaltBuf, 329.2, 421.1, 340.5, 443.8, ground, ASPHALT_Y, COL.asphalt, 3.0);
  // Center double-yellow lane divider south of island
  pushGroundLine(paintBuf, 334.72, 432.5, 334.72, 441.2, 0.055, ground, COL.yellow);
  pushGroundLine(paintBuf, 334.98, 432.5, 334.98, 441.2, 0.055, ground, COL.yellow);
  // White stop bars & directional arrows (East lane ENTER = North -Z; West lane EXIT = South +Z)
  pushGroundLine(paintBuf, 335.6, 429.2, 339.8, 429.2, 0.14, ground, COL.white);
  pushGroundLine(paintBuf, 330.0, 425.0, 334.1, 425.0, 0.14, ground, COL.white);
  pushLaneArrow(paintBuf, 337.6, 434.2, 0, -1, ground, COL.white);
  pushLaneArrow(paintBuf, 337.4, 439.5, 0, -1, ground, COL.white);
  pushLaneArrow(paintBuf, 332.1, 434.2, 0, 1, ground, COL.white);
  pushLaneArrow(paintBuf, 332.3, 439.5, 0, 1, ground, COL.white);

  // 1f. Ground-Floor Architectural Brick Plinth, Pilasters & Dark Security Grilles along South Garage Wall
  //     West wing: x = 315.2..327.6; East wing: x = 342.1..375.2 (directly in the user's screenshot!)
  const southWings = [
    [315.4, 327.4, 2],
    [342.2, 375.2, 5],
  ];
  for (const [wx0, wx1, bays] of southWings) {
    const midX = (wx0 + wx1) * 0.5, w = wx1 - wx0;
    const wy = ground(midX, portalZ);
    // Warm brick base plinth + Indiana limestone coping sill + upper brick spandrel belt
    pushBox(solidBuf, midX, wy, portalZ + 0.14, w, 0.98, 0.34, COL.brick);
    pushBox(solidBuf, midX, wy + 0.98, portalZ + 0.18, w + 0.12, 0.16, 0.42, COL.limestone);
    pushBox(solidBuf, midX, wy + 3.85, portalZ + 0.16, w + 0.10, 0.42, 0.38, COL.brickDark);
    pushBox(solidBuf, midX, wy + 4.27, portalZ + 0.20, w + 0.14, 0.16, 0.44, COL.limestone);
    // Brick pilasters & recessed dark-metal security grilles in every bay
    const bayW = w / bays;
    for (let i = 0; i <= bays; i++) {
      const px = wx0 + i * bayW;
      pushBox(solidBuf, px, ground(px, portalZ), portalZ + 0.22, 0.72, 4.45, 0.48, COL.brick);
      if (i < bays) {
        const bx = px + bayW * 0.5;
        const by = ground(bx, portalZ);
        // Dark security screen frame + horizontal louvre mullions
        pushBox(solidBuf, bx, by + 1.14, portalZ + 0.10, bayW - 0.74, 2.70, 0.14, COL.metalDark);
        for (let k = 0; k < 5; k++) {
          pushBox(solidBuf, bx, by + 1.48 + k * 0.46, portalZ + 0.18, bayW - 0.84, 0.06, 0.10, COL.metalMid);
        }
      }
    }
  }

  // 1g. Upgraded Octagonal Brick-and-Glass Corner Stair Towers (SW Grant St, SE Andrew Pl, NW Grant St)
  //     5-story warm golden-amber faceted octagonal glass bays, dark horizontal railing bands,
  //     bright arched top-level glass bays, vertical red-brick corner piers & triangular gable vestibules!
  const seX = 377.4, seZ = 419.8, seY = ground(seX, seZ);
  pushOctagonalStairTower(solidBuf, glowBuf, signBuf, seX, seZ, seY, garageH, 3.45, Math.PI * 0.25, {
    glazedFacets: [7, 0, 1],
    withVestibule: true,
    withSign: true,
  });

  // Prominent SW Grant St Corner Stair Tower: (305.0..314.8, 414.7..424.4)
  const swX = 310.2, swZ = 419.6, swY = ground(swX, swZ);
  pushOctagonalStairTower(solidBuf, glowBuf, signBuf, swX, swZ, swY, garageH, 4.30, -Math.PI * 0.25, {
    glazedFacets: [6, 7, 0, 1, 2],
    withVestibule: true,
    withSign: true,
  });

  // Matching NW Grant St Corner Stair Tower: (302.7..314.2, 321.2..332.8)
  const nwX = 308.6, nwZ = 327.4, nwY = ground(nwX, nwZ);
  pushOctagonalStairTower(solidBuf, glowBuf, signBuf, nwX, nwZ, nwY, garageH, 4.15, -Math.PI * 0.75, {
    glazedFacets: [6, 7, 0, 1, 2],
    withVestibule: true,
    withSign: false,
  });

  // 1h. Grant Street Landscaped Teardrop Island & Purdue Monument Sign (x = 307.2, z = 444.0)
  const monX = 307.2, monZ = 444.0, monY = ground(monX, monZ) + ASPHALT_Y;
  // Raised curbed planting island + mulch bed + trimmed shrubs
  pushBox(solidBuf, monX + 1.2, monY, monZ, 9.2, 0.18, 4.4, COL.curb, 0.08);
  pushBox(solidBuf, monX + 1.2, monY + 0.14, monZ, 8.6, 0.08, 3.8, COL.mulch, 0.08);
  for (const [sx, sz, sw, sh] of [
    [monX - 1.9, monZ - 1.35, 1.05, 0.44],
    [monX - 1.9, monZ + 1.35, 1.05, 0.44],
    [monX + 2.6, monZ - 0.95, 1.4, 0.62],
    [monX + 2.6, monZ + 0.95, 1.4, 0.62],
    [monX + 4.4, monZ, 1.35, 0.55],
  ]) {
    pushBox(solidBuf, sx, monY + 0.18, sz, sw, sh, sw * 0.85, COL.shrub, 0.12);
    pushBox(solidBuf, sx, monY + 0.18 + sh * 0.65, sz, sw * 0.82, sh * 0.42, sw * 0.70, COL.shrubHi, 0.35);
  }
  // Brick & limestone Purdue monument sign facing Grant Street (-X) & East (+X)
  pushBox(solidBuf, monX, monY + 0.18, monZ, 0.72, 1.82, 2.76, COL.brick, 0.08);
  pushBox(solidBuf, monX, monY + 2.00, monZ, 0.88, 0.16, 2.94, COL.limestoneLight, 0.08);
  pushSignFace(signBuf, monX - 0.38, monY + 0.62, monZ, 2.38, 1.18, -Math.PI * 0.5 + 0.08, 0.665, 0.505, 0.995, 0.995);
  pushSignFace(signBuf, monX + 0.38, monY + 0.62, monZ, 2.38, 1.18, Math.PI * 0.5 + 0.08, 0.665, 0.505, 0.995, 0.995);

  // =========================================================================
  // 2. SURFACE PARKING LOT WHERE THE USER IS STANDING
  //    Main South Lot: x = 351.8..382.6, z = 439.8..456.2 (between 1039675245 & 117396625)
  //    West Garage-Side Row: x = 342.4..353.6, z = 423.8..444.4 (between garage drive & 1039675245)
  // =========================================================================

  // 2a. Weathered dark asphalt surface pads (terrain-following, cleanly layered over base tiles)
  pushGroundPad(asphaltBuf, 351.8, 439.7, 382.8, 456.3, ground, ASPHALT_Y, COL.asphalt, 3.0);
  pushGroundPad(asphaltBuf, 342.4, 423.8, 353.8, 444.6, ground, ASPHALT_Y, COL.asphalt, 3.0);
  // Short apron bridge from Andrew Place curb into the lot (z = 445.5..455.5, x = 382.6..385.8)
  pushGroundPad(asphaltBuf, 382.6, 446.8, 385.8, 455.6, ground, ASPHALT_Y - 0.004, COL.asphaltEdge, 2.5);

  // Terrain-following concrete perimeter curbing bordering the parking lot (2.5m segments so curbs hug slope!)
  const curbSegs = [
    // North edge of main lot right in front of 1039675245 south fence
    [353.8, 439.75, 382.4, 439.75, COL.curb],
    // South edge along apartment 117396625 north wall (safety-yellow fire lane curb)
    [352.6, 456.15, 382.2, 456.15, COL.curbYellow],
    // East edge of west garage-side stalls right along 1039675245 west fence
    [353.55, 424.3, 353.55, 439.7, COL.curb],
    // North edge of west stalls along Grant St Garage south buffer
    [343.2, 423.85, 353.55, 423.85, COL.curb],
  ];
  for (const [x0, z0, x1, z1, col] of curbSegs) {
    const dx = x1 - x0, dz = z1 - z0, totalLen = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(totalLen / 2.5));
    const ux = dx / totalLen, uz = dz / totalLen;
    const rx = -uz * 0.11, rz = ux * 0.11;
    const h = 0.15;
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps;
      const ax = x0 + dx * t0, az = z0 + dz * t0;
      const bx = x0 + dx * t1, bz = z0 + dz * t1;
      const ya = ground(ax, az) + ASPHALT_Y - 0.02;
      const yb = ground(bx, bz) + ASPHALT_Y - 0.02;
      // Top (+Y)
      pushQuad(solidBuf, ax - rx, ya + h, az - rz, ax + rx, ya + h, az + rz, bx + rx, yb + h, bz + rz, bx - rx, yb + h, bz - rz, col);
      // Right side
      pushQuad(solidBuf, ax + rx, ya, az + rz, bx + rx, yb, bz + rz, bx + rx, yb + h, bz + rz, ax + rx, ya + h, az + rz, col);
      // Left side
      pushQuad(solidBuf, bx - rx, yb, bz - rz, ax - rx, ya, az - rz, ax - rx, ya + h, az - rz, bx - rx, yb + h, bz - rz, col);
    }
  }

  // 2b. Main South Lot — 10 perpendicular stalls along North edge (z = 440.1..445.1, facing North)
  const stallW = 2.68;
  const mainStallX0 = 354.1;
  const mainCars = [
    // [slotIdx, style (0 sedan,1 suv,2 truck,3 hatch), finishIdx, backedIn, latOff, yawOff]
    [1, 0, 0, false, 0.05, 0.03],
    [2, 1, 2, true, -0.06, -0.04],
    [4, 0, 3, false, 0.04, 0.02],
    [5, 2, 1, true, -0.04, 0.05],
    [7, 1, 4, false, 0.07, -0.03],
    [8, 3, 6, false, -0.05, 0.02],
  ];
  const mainCarMap = new Map(mainCars.map((c) => [c[0], c]));

  for (let i = 0; i < 10; i++) {
    const sxL = mainStallX0 + i * stallW;
    const sxR = sxL + stallW;
    const cx = sxL + stallW * 0.5;
    const isAda = i === 0;
    const lineCol = isAda ? COL.adaBlue : COL.white;

    // Stall divider lines + head stripe
    pushGroundLine(paintBuf, sxL, 440.1, sxL, 445.1, 0.055, ground, lineCol);
    pushGroundLine(paintBuf, sxL, 440.1, sxR, 440.1, 0.06, ground, lineCol);
    if (i === 9) pushGroundLine(paintBuf, sxR, 440.1, sxR, 445.1, 0.055, ground, lineCol);

    // Precast concrete wheel stop near head of stall
    const wy = ground(cx, 440.95) + ASPHALT_Y;
    pushBox(solidBuf, cx, wy, 440.95, 1.78, 0.14, 0.20, COL.curb);

    if (isAda) {
      pushGroundRect(paintBuf, cx, 442.8, 0.56, 0.56, ground, COL.adaBlue, PAINT_Y + 0.002);
      pushGroundRect(paintBuf, cx, 442.8, 0.24, 0.24, ground, COL.adaWhite, PAINT_Y + 0.004);
      // Pole-mounted ADA sign at stall head
      const sy = ground(cx, 439.92) + ASPHALT_Y;
      pushBox(solidBuf, cx, sy, 439.92, 0.06, 2.25, 0.06, COL.metalMid);
      pushBox(solidBuf, cx, sy + 1.65, 439.96, 0.44, 0.56, 0.04, COL.adaBlue);
      pushBox(solidBuf, cx, sy + 1.82, 439.99, 0.22, 0.22, 0.02, COL.adaWhite);
    }

    const car = mainCarMap.get(i);
    if (car) {
      const [, style, finIdx, backedIn, latOff, yawOff] = car;
      // Facing North (-Z) = Math.PI, backed-in facing South (+Z) = 0
      const yaw = (backedIn ? 0 : Math.PI) + yawOff;
      pushParkedCar(solidBuf, cx + latOff, 442.75, yaw, style, CAR_FINISHES[finIdx % CAR_FINISHES.length], ground);
    }
  }

  // Crisp yellow "NO PARKING" / fire-lane edge stripe along the south aisle beside 117396625
  pushGroundLine(paintBuf, 353.0, 455.35, 382.2, 455.35, 0.08, ground, COL.yellow);

  // 2c. West Garage-Side 5-Stall Row (x = 346.0..351.2, z = 425.1..438.5, facing East against fence)
  //     Cleanly north of tree [344.3, 440.8] and east of the Grant St Garage exit drive (x <= 341.0).
  const westStallZ0 = 425.1;
  const westCars = [
    [0, 0, 3, false, 0.04, -0.02],
    [1, 1, 5, false, -0.05, 0.03],
    [2, 0, 8, true, 0.02, -0.04],
    [3, 3, 0, false, -0.03, 0.03],
  ];
  const westCarMap = new Map(westCars.map((c) => [c[0], c]));

  for (let i = 0; i < 5; i++) {
    const szT = westStallZ0 + i * stallW;
    const szB = szT + stallW;
    const cz = szT + stallW * 0.5;
    pushGroundLine(paintBuf, 346.2, szT, 351.4, szT, 0.055, ground, COL.white);
    pushGroundLine(paintBuf, 351.4, szT, 351.4, szB, 0.06, ground, COL.white);
    if (i === 4) pushGroundLine(paintBuf, 346.2, szB, 351.4, szB, 0.055, ground, COL.white);

    // Wheel stop near East head of stall
    const wy = ground(350.55, cz) + ASPHALT_Y;
    pushBox(solidBuf, 350.55, wy, cz, 0.20, 0.14, 1.78, COL.curb);

    const car = westCarMap.get(i);
    if (car) {
      const [, style, finIdx, backedIn, latOff, yawOff] = car;
      // Facing East (+X) = +PI/2, backed-in West (-X) = -PI/2
      const yaw = (backedIn ? -Math.PI * 0.5 : Math.PI * 0.5) + yawOff;
      pushParkedCar(solidBuf, 348.75, cz + latOff, yaw, style, CAR_FINISHES[finIdx % CAR_FINISHES.length], ground);
    }
  }

  // 2d. Parking Lot Light Poles & Permit Signage
  pushLotLightPole(solidBuf, glowBuf, 353.6, 440.1, 0, ground);
  pushLotLightPole(solidBuf, glowBuf, 381.4, 440.1, 0, ground);

  // "PRIVATE LOT / PERMIT PARKING ONLY" signs at Andrew Place entrance & west aisle
  const permitSigns = [
    [382.2, 445.6, Math.PI * 0.5],  // Faces Andrew Place (+X)
    [353.3, 439.2, -Math.PI * 0.5], // Faces garage driveway (-X)
  ];
  for (const [sx, sz, yaw] of permitSigns) {
    const sy = ground(sx, sz) + ASPHALT_Y;
    pushBox(solidBuf, sx, sy, sz, 0.07, 2.42, 0.07, COL.metalMid, yaw);
    pushBox(solidBuf, sx, sy + 1.65, sz, 0.64, 0.78, 0.04, COL.metalDark, yaw);
    const fx = Math.sin(yaw) * 0.032, fz = Math.cos(yaw) * 0.032;
    pushSignFace(signBuf, sx + fx, sy + 1.67, sz + fz, 0.60, 0.74, yaw, 0.505, 0.008, 0.745, 0.492);
  }

  // Keep the east doorway of 1039675246 completely unobstructed; place a compact screened
  // service bin neatly tucked at the SW corner of the north fence (352.9, 441.4) clear of stalls.
  const dmpX = 352.9, dmpZ = 441.2, dmpY = ground(dmpX, dmpZ) + ASPHALT_Y;
  pushBox(solidBuf, dmpX, dmpY, dmpZ, 1.35, 1.25, 1.85, COL.metalDark);
  pushBox(solidBuf, dmpX, dmpY + 1.25, dmpZ, 1.42, 0.08, 1.92, COL.metalMid);

  // =========================================================================
  // 3. BUILD MERGED MESHES (5 DRAW CALLS TOTAL, DISTANCE-CULLED)
  // =========================================================================
  const root = new T.Group();
  root.name = 'Grant Street Garage Entrance & Lot';
  scene.add(root);

  const asphaltMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const paintMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const solidMat = new T.MeshLambertMaterial({ vertexColors: true });
  const signAtlas = createSignAtlas();
  const signMat = new T.MeshLambertMaterial({ map: signAtlas });
  const glowMat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const meshes = [];
  const addMesh = (geo, mat, receiveShadow = true) => {
    if (!geo) return null;
    const m = new T.Mesh(geo, mat);
    m.castShadow = false;
    m.receiveShadow = receiveShadow;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    root.add(m);
    meshes.push(m);
    return m;
  };

  addMesh(toGeo(asphaltBuf), asphaltMat, true);
  addMesh(toGeo(paintBuf), paintMat, true);
  addMesh(toGeo(solidBuf), solidMat, true);
  addMesh(toGeo(signBuf), signMat, false);
  const glowMesh = addMesh(toGeo(glowBuf), glowMat, false);

  const anchorX = 352.0, anchorZ = 438.0;
  let lastVis = true;

  function update(camera, tier = 1, evening = 0) {
    const dx = camera.position.x - anchorX;
    const dz = camera.position.z - anchorZ;
    const maxDist = tier === 0 ? 190 : tier === 1 ? 260 : 420;
    const vis = dx * dx + dz * dz < maxDist * maxDist;
    if (vis !== lastVis) {
      root.visible = vis;
      lastVis = vis;
    }
    if (vis && glowMesh) {
      // Keep gate LEDs subtly visible by day, and brighten full garage/lot illumination at dusk/night
      glowMat.opacity = Math.min(0.92, 0.32 + Math.max(0, evening) * 0.72);
    }
  }

  function dispose() {
    for (const m of meshes) m.geometry.dispose();
    asphaltMat.dispose();
    paintMat.dispose();
    solidMat.dispose();
    signMat.dispose();
    glowMat.dispose();
    signAtlas?.dispose();
    scene.remove(root);
  }

  return { update, dispose };
}
