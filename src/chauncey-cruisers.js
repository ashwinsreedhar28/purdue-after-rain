import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

// Night-only Chauncey / Harry's Village cruisers (19:30 -> 04:00):
// 1) White lifted crew-cab pickup truck with pure-white LED underglow, wheel-well rock lights,
//    lifted coilover suspension, massive spinning mud-terrain tires, and cool-white LED headlight beams
//    continuously looping State St (Harry's / Where Else? / Brothers) -> S Chauncey -> Wood St -> Pierce St.
// 2) Three Purdue guys on detailed bicycles riding together in a staggered pack with spinning spoked
//    wheels, animated pedaling legs, corner lean, front white headlamps, and blinking red taillights
//    looping continuously around the exact same Harry's / Chauncey block.
//
// Performance:
// - Strictly night-only (19:30..04:00): +0 draw calls / +0 tris during daytime.
// - Distance-culled to < 190m from Chauncey loop center (478, 608): +0 draw calls elsewhere on campus.
// - Zero per-frame JS allocations and clean dispose().

export const CHAUNCEY_CRUISER_CENTER = { x: 478, z: 608 };
export const isChaunceyCruiserNightHour = hour => hour >= 19.5 || hour < 4.0;

const TRUCK_LOOP_POINTS = [
  [388, 512], // Pierce & State (right by Harry's Chocolate Shop)
  [455, 516], // State St outside Where Else? & Brothers
  [565, 585], // State St / Chauncey Hill
  [575, 650], // S Chauncey Ave past RISE / The Tap
  [520, 718], // W Wood St east
  [388, 717], // W Wood St & Pierce St
  [388, 610], // Pierce St heading back north to Harry's
];

const BIKE_LOOP_POINTS = [
  [388, 516], // Pierce & State outside Harry's
  [460, 520], // State St past Where Else? & Brothers
  [560, 578], // Chauncey Hill / Target
  [580, 640], // S Chauncey Ave
  [515, 717], // W Wood St
  [388, 717], // W Wood St & Pierce St
  [388, 610], // Pierce St back to Harry's
];

const _dummy = new T.Object3D();
const _color = new T.Color();

function prep(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function paint(geometry, color) {
  const g = prep(geometry);
  const c = new T.Color(color);
  const data = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
  g.setAttribute('color', new T.BufferAttribute(data, 3));
  return g;
}

function mergeAndDispose(parts) {
  const merged = mergeGeometries(parts);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

function pushBox(list, w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
  const g = new T.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  list.push(paint(g, color));
}

function pushCyl(list, rt, rb, h, segs, x, y, z, color, rx = 0, ry = 0, rz = 0) {
  const g = new T.CylinderGeometry(rt, rb, h, segs);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  list.push(paint(g, color));
}

function pushTube(list, a, b, radius, color, segs = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const g = new T.CylinderGeometry(radius, radius, len, segs);
  const dir = new T.Vector3(dx / len, dy / len, dz / len);
  const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
  g.applyQuaternion(quat);
  g.translate((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
  list.push(paint(g, color));
}

function buildEdgeMeta(roads) {
  const map = new Map();
  for (let r = 0; r < roads.length; r++) {
    const [, , width, pts, , oneway = 0, lanes = 0] = roads[r];
    if (!pts || pts.length < 2) continue;
    const meta = { width: width || 8, oneway: oneway || 0, lanes: lanes || 0 };
    for (let i = 1; i < pts.length; i++) {
      const aKey = pts[i - 1][0] + ',' + pts[i - 1][1];
      const bKey = pts[i][0] + ',' + pts[i][1];
      if (!oneway || oneway > 0) map.set(aKey + '|' + bKey, meta);
      if (!oneway || oneway < 0) map.set(bKey + '|' + aKey, meta);
    }
  }
  return map;
}

function buildClosedLoop(router, waypoints, edgeMeta) {
  const loop = [];
  let total = 0;
  const nodeIds = waypoints.map(([x, z]) => router.near(x, z));
  for (let i = 0; i < nodeIds.length; i++) {
    const aId = nodeIds[i];
    const bId = nodeIds[(i + 1) % nodeIds.length];
    const pts = router.route(aId, bId);
    if (!pts || pts.length < 2) continue;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1];
      const b = pts[k];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-4) continue;
      const meta = edgeMeta ? edgeMeta.get(`${a[0]},${a[1]}|${b[0]},${b[1]}`) : null;
      const seg = {
        a,
        b,
        dx: (b[0] - a[0]) / len,
        dz: (b[1] - a[1]) / len,
        length: len,
        startDist: total,
        width: meta ? meta.width : 8,
        oneway: meta ? meta.oneway : 0,
        lanes: meta ? meta.lanes : 0,
      };
      loop.push(seg);
      total += len;
    }
  }
  // Precompute turn sharpness at each segment end so cruisers slow smoothly on corners
  for (let i = 0; i < loop.length; i++) {
    const cur = loop[i];
    const nxt = loop[(i + 1) % loop.length];
    cur.turnDot = T.MathUtils.clamp(cur.dx * nxt.dx + cur.dz * nxt.dz, -1, 1);
  }
  return { segments: loop, total };
}

function sampleLoop(loop, dist, laneFn) {
  const total = loop.total;
  let d = dist % total;
  if (d < 0) d += total;
  const segs = loop.segments;
  let lo = 0, hi = segs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (segs[mid].startDist <= d) lo = mid;
    else hi = mid - 1;
  }
  const seg = segs[lo];
  const off = d - seg.startDist;
  const lane = laneFn(seg);
  return {
    seg,
    index: lo,
    off,
    lane,
    x: seg.a[0] + seg.dx * off - seg.dz * lane,
    z: seg.a[1] + seg.dz * off + seg.dx * lane,
  };
}

function truckLaneOffset(seg) {
  if (seg.oneway && seg.lanes <= 1) return 0;
  if (seg.oneway && seg.lanes >= 2) return Math.min(1.65, Math.max(0.85, seg.width * 0.19));
  return Math.min(2.15, Math.max(1.35, seg.width * 0.23));
}

// ============================================================================
// 1. WHITE LIFTED PICKUP TRUCK WITH PURE-WHITE UNDERGLOW & WHEEL-WELL LIGHTS
// ============================================================================

function createLiftedTruckLightTexture() {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, size, size);

  // Region A (x: 0..256, y: 0..256 -> UV u: 0..0.5, v: 0.5..1.0):
  // Pure-white chassis underglow pool + 4 bright wheel-well rock-light puddles
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 256, 256);
  ctx.clip();
  // Elongated central pure-white under-chassis glow pool
  ctx.save();
  ctx.translate(128, 128);
  ctx.scale(0.68, 1.0);
  const bodyGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 120);
  bodyGlow.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
  bodyGlow.addColorStop(0.32, 'rgba(244, 251, 255, 0.78)');
  bodyGlow.addColorStop(0.62, 'rgba(224, 242, 255, 0.34)');
  bodyGlow.addColorStop(0.88, 'rgba(205, 232, 255, 0.08)');
  bodyGlow.addColorStop(1.0, 'rgba(200, 228, 255, 0.0)');
  ctx.fillStyle = bodyGlow;
  ctx.fillRect(-130, -130, 260, 260);
  ctx.restore();

  // Four super-bright pure-white wheel-well rock-light flares spilling past each mud tire
  const wells = [
    [76, 72], [180, 72],
    [76, 184], [180, 184],
  ];
  for (const [wx, wy] of wells) {
    const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, 48);
    wg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    wg.addColorStop(0.35, 'rgba(245, 252, 255, 0.72)');
    wg.addColorStop(0.72, 'rgba(218, 240, 255, 0.22)');
    wg.addColorStop(1.0, 'rgba(200, 230, 255, 0.0)');
    ctx.fillStyle = wg;
    ctx.fillRect(wx - 50, wy - 50, 100, 100);
  }
  ctx.restore();

  // Region B (x: 256..512, y: 0..256 -> UV u: 0.5..1.0, v: 0.5..1.0):
  // Cool-white aftermarket LED twin headlight road beams
  ctx.save();
  ctx.beginPath();
  ctx.rect(256, 0, 256, 256);
  ctx.clip();
  const beamOrigins = [348, 420];
  for (let i = 0; i < beamOrigins.length; i++) {
    const ox = beamOrigins[i];
    const dir = i === 0 ? -1 : 1;
    ctx.save();
    ctx.translate(ox, 248);
    ctx.rotate(dir * 0.09);
    ctx.scale(0.54, 1.0);
    const bg = ctx.createRadialGradient(0, -14, 4, 0, -90, 224);
    bg.addColorStop(0.0, 'rgba(248, 253, 255, 0.84)');
    bg.addColorStop(0.28, 'rgba(232, 246, 255, 0.50)');
    bg.addColorStop(0.62, 'rgba(210, 236, 255, 0.18)');
    bg.addColorStop(0.90, 'rgba(195, 228, 255, 0.03)');
    bg.addColorStop(1.0, 'rgba(190, 225, 255, 0.0)');
    ctx.fillStyle = bg;
    ctx.fillRect(-230, -240, 460, 246);
    ctx.restore();
  }
  ctx.restore();

  // Region C (x: 0..256, y: 256..512 -> UV u: 0..0.5, v: 0..0.5):
  // Pure-white circular LED bloom / wheel-well glow card
  const cx = 128, cy = 384;
  const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 108);
  cg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  cg.addColorStop(0.30, 'rgba(244, 251, 255, 0.78)');
  cg.addColorStop(0.64, 'rgba(220, 240, 255, 0.24)');
  cg.addColorStop(1.0, 'rgba(205, 234, 255, 0.0)');
  ctx.fillStyle = cg;
  ctx.fillRect(8, 264, 240, 240);

  // Region D (x: 256..512, y: 256..512 -> UV u: 0.5..1.0, v: 0..0.5):
  // Soft crimson taillight asphalt reflection
  const rx = 384, ry = 384;
  const rg = ctx.createRadialGradient(rx, ry, 4, rx, ry, 96);
  rg.addColorStop(0.0, 'rgba(255, 58, 44, 0.65)');
  rg.addColorStop(0.45, 'rgba(235, 34, 26, 0.26)');
  rg.addColorStop(1.0, 'rgba(200, 18, 16, 0.0)');
  ctx.fillStyle = rg;
  ctx.fillRect(268, 268, 232, 232);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildLiftedWhiteTruck(scene, loop, world) {
  const whiteParts = [];
  const trimParts = [];
  const lampParts = [];

  const WHITE = '#ffffff';
  const WHITE_SHADE = '#e6edf5';
  const DARK = '#171b20';
  const FRAME = '#222830';
  const CHROME = '#dce4ec';
  const GLASS = '#1e2f3d';
  const LIFT_COIL = '#f4f8ff';

  const lift = 0.38; // dramatic +38cm suspension lift!
  const half = 2.74;

  // --- Pearl-white lifted crew-cab pickup body (crisp lit white panels for unmistakable night contrast!) ---
  // Tall aggressive front hood + power dome bulge
  pushBox(whiteParts, 1.98, 0.56, 1.54, 0, 0.96 + lift, 1.88, WHITE);
  pushBox(whiteParts, 1.24, 0.11, 1.32, 0, 1.27 + lift, 1.84, WHITE_SHADE);
  // Crew-cab lower doors & rocker panels
  pushBox(whiteParts, 2.00, 0.56, 1.72, 0, 0.94 + lift, 0.28, WHITE);
  // Tall crew-cab roof
  pushBox(whiteParts, 1.66, 0.13, 1.60, 0, 1.84 + lift, 0.22, WHITE);
  // A, B, C pillars + tow mirrors + bed side panels + black bolted flares
  for (const side of [-1, 1]) {
    const sx = side * 0.82;
    pushBox(whiteParts, 0.10, 0.64, 0.11, sx, 1.50 + lift, 1.04, WHITE_SHADE, -0.22);
    pushBox(trimParts, 0.09, 0.60, 0.11, sx * 1.02, 1.50 + lift, 0.26, DARK);
    pushBox(whiteParts, 0.12, 0.62, 0.16, sx, 1.50 + lift, -0.52, WHITE_SHADE);
    // Heavy extended tow mirrors
    pushBox(trimParts, 0.24, 0.17, 0.13, side * 1.16, 1.32 + lift, 0.92, DARK);
    pushBox(trimParts, 0.16, 0.05, 0.06, side * 1.02, 1.32 + lift, 0.92, DARK);
    // Deep pickup bed outer side panels
    pushBox(whiteParts, 0.17, 0.62, 2.18, side * 0.94, 0.98 + lift, -1.60, WHITE);
    // Black bolted off-road fender flares arching high over the 4 lifted wheel wells
    for (const wz of [1.74, -1.68]) {
      pushBox(trimParts, 0.16, 0.14, 1.18, side * 1.04, 1.25 + lift * 0.52, wz, DARK);
      pushBox(trimParts, 0.15, 0.26, 0.16, side * 1.03, 1.08 + lift * 0.44, wz + 0.58, DARK, 0.36);
      pushBox(trimParts, 0.15, 0.26, 0.16, side * 1.03, 1.08 + lift * 0.44, wz - 0.58, DARK, -0.36);
    }
    // Black tubular drop nerf step bars below cab doors
    pushCyl(trimParts, 0.048, 0.048, 1.82, 7, side * 1.04, 0.58, 0.26, DARK, Math.PI / 2);
    pushBox(trimParts, 0.09, 0.16, 0.07, side * 0.92, 0.66, 0.88, DARK);
    pushBox(trimParts, 0.09, 0.16, 0.07, side * 0.92, 0.66, -0.34, DARK);
  }
  // White tailgate + black bed liner + chrome bed sport bar behind rear glass
  pushBox(whiteParts, 2.00, 0.62, 0.14, 0, 0.98 + lift, -2.64, WHITE);
  pushBox(trimParts, 1.72, 0.12, 2.06, 0, 0.74 + lift, -1.60, '#1e2328');
  for (const side of [-1, 1]) {
    pushBox(trimParts, 0.16, 0.05, 2.18, side * 0.94, 1.30 + lift, -1.60, DARK);
    pushTube(trimParts, [side * 0.78, 1.28 + lift, -0.66], [side * 0.72, 1.82 + lift, -0.74], 0.048, CHROME);
    pushTube(trimParts, [side * 0.72, 1.82 + lift, -0.74], [side * 0.78, 1.28 + lift, -1.56], 0.044, CHROME);
  }
  pushTube(trimParts, [-0.72, 1.82 + lift, -0.74], [0.72, 1.82 + lift, -0.74], 0.048, CHROME);

  // Dark tinted crew-cab windows
  pushBox(trimParts, 1.72, 0.56, 1.44, 0, 1.50 + lift, 0.24, GLASS);
  pushBox(trimParts, 1.66, 0.60, 0.08, 0, 1.50 + lift, 1.05, '#2b4252', -0.22);
  pushBox(trimParts, 1.62, 0.52, 0.08, 0, 1.50 + lift, -0.54, GLASS);

  // Bold front grille, chrome surround, steel off-road bumper & heavy black bull bar
  pushBox(trimParts, 1.18, 0.42, 0.10, 0, 0.96 + lift, half - 0.04, '#15191e');
  pushBox(whiteParts, 1.24, 0.06, 0.12, 0, 1.16 + lift, half - 0.03, CHROME);
  pushBox(whiteParts, 1.24, 0.06, 0.12, 0, 0.76 + lift, half - 0.03, CHROME);
  pushBox(trimParts, 2.08, 0.24, 0.22, 0, 0.62 + lift, half - 0.01, DARK);
  pushBox(trimParts, 2.04, 0.22, 0.18, 0, 0.62 + lift, -half + 0.02, DARK);
  // Off-road front bull bar / brush guard
  for (const side of [-1, 1]) {
    pushTube(trimParts, [side * 0.42, 0.66 + lift, half + 0.14], [side * 0.46, 1.14 + lift, half + 0.12], 0.042, DARK);
  }
  pushTube(trimParts, [-0.46, 1.14 + lift, half + 0.12], [0.46, 1.14 + lift, half + 0.12], 0.042, DARK);
  pushTube(trimParts, [-0.42, 0.88 + lift, half + 0.14], [0.42, 0.88 + lift, half + 0.14], 0.036, DARK);

  // Exposed lifted ladder frame, axles, differentials, coilover springs & dual chrome exhausts!
  for (const side of [-1, 1]) {
    pushBox(trimParts, 0.14, 0.20, 4.90, side * 0.52, 0.66, -0.02, FRAME);
    // Bright white/chrome lifted coilover shocks visible inside all 4 tall wheel wells!
    for (const wz of [1.74, -1.68]) {
      pushCyl(whiteParts, 0.082, 0.082, 0.52, 7, side * 0.68, 0.84, wz, LIFT_COIL, 0, 0, side * -0.14);
      pushCyl(whiteParts, 0.040, 0.040, 0.54, 6, side * 0.58, 0.84, wz + 0.14, CHROME, 0, 0, side * -0.18);
    }
    // Dual angled chrome exhaust tips under rear bumper
    pushCyl(whiteParts, 0.058, 0.058, 0.42, 7, side * 0.68, 0.54 + lift * 0.3, -half - 0.04, CHROME, Math.PI / 2 + 0.12);
  }
  // Solid front & rear axles + center differential pumpkins
  for (const wz of [1.74, -1.68]) {
    pushCyl(trimParts, 0.068, 0.068, 1.94, 7, 0, 0.54, wz, FRAME, 0, 0, Math.PI / 2);
    pushBox(trimParts, 0.26, 0.26, 0.26, 0.08, 0.54, wz, '#2d343c');
  }

  // --- Emissive pure-white underglow strips, wheel-well rock lights, LED headlights & taillights ---
  // 1. Bright pure-white LED underglow strips along both rocker rails & crossmembers
  for (const side of [-1, 1]) {
    pushBox(lampParts, 0.07, 0.055, 2.78, side * 0.84, 0.64, 0.02, '#ffffff');
    // 2. Super-bright pure-white LED rock light pods tucked inside ALL 4 lifted wheel wells!
    for (const wz of [1.74, -1.68]) {
      pushBox(lampParts, 0.24, 0.065, 0.42, side * 0.88, 1.18, wz, '#ffffff');
      pushBox(lampParts, 0.18, 0.055, 0.30, side * 0.76, 1.06, wz, '#eef8ff');
    }
  }
  // Front & rear axle/frame pure-white LED underglow bars
  pushBox(lampParts, 1.46, 0.06, 0.075, 0, 0.62, 1.62, '#ffffff');
  pushBox(lampParts, 1.46, 0.06, 0.075, 0, 0.62, -1.60, '#ffffff');

  // 3. Crisp cool-white LED headlights, bull-bar LED lightbar, amber cab markers & ruby LED taillights
  for (const side of [-1, 1]) {
    pushBox(lampParts, 0.42, 0.18, 0.06, side * 0.76, 1.00 + lift, half + 0.02, '#f5fbff');
    pushBox(lampParts, 0.14, 0.14, 0.05, side * 0.96, 0.94 + lift, half - 0.01, '#ffbb44');
    pushBox(lampParts, 0.20, 0.36, 0.06, side * 0.88, 1.02 + lift, -half - 0.01, '#ff3528');
  }
  pushBox(lampParts, 0.78, 0.075, 0.065, 0, 1.08 + lift, half + 0.15, '#ffffff'); // front bull-bar LED bar
  for (const mx of [-0.52, -0.22, 0, 0.22, 0.52]) {
    pushBox(lampParts, 0.09, 0.045, 0.06, mx, 1.93 + lift, 0.98, '#ffb838'); // 5 amber roof cab markers
  }

  // Gloss pearl-white paint catches Chauncey streetlamps & underglow bounce cleanly at night
  const whitePaintMat = new T.MeshLambertMaterial({
    vertexColors: true,
    emissive: new T.Color('#8c9db0'),
    emissiveIntensity: 0.58,
  });
  const trimMat = new T.MeshLambertMaterial({ vertexColors: true });
  const lampMat = new T.MeshBasicMaterial({ vertexColors: true });
  const whiteBodyMesh = new T.Mesh(mergeAndDispose(whiteParts), whitePaintMat);
  const trimBodyMesh = new T.Mesh(mergeAndDispose(trimParts), trimMat);
  const lampMesh = new T.Mesh(mergeAndDispose(lampParts), lampMat);

  // --- 4 Spinning Massive Off-Road Mud Tires (r = 0.54m, w = 0.38m) in 1 InstancedMesh ---
  const tireParts = [];
  const tireR = 0.54, tireW = 0.38;
  // Main chunky rubber tire cylinder + tread shoulder rings
  pushCyl(tireParts, tireR, tireR, tireW, 14, 0, 0, 0, '#181c20', 0, 0, Math.PI / 2);
  // Deep-dish glossy black alloy wheel + bright chrome outer rim lip + spoke cross (makes spin unmistakable!)
  pushCyl(tireParts, tireR * 0.58, tireR * 0.58, tireW + 0.02, 12, 0, 0, 0, CHROME, 0, 0, Math.PI / 2);
  pushCyl(tireParts, tireR * 0.49, tireR * 0.49, tireW + 0.032, 10, 0, 0, 0, '#1a1f25', 0, 0, Math.PI / 2);
  pushCyl(tireParts, tireR * 0.15, tireR * 0.15, tireW + 0.055, 8, 0, 0, 0, CHROME, 0, 0, Math.PI / 2);
  for (let s = 0; s < 3; s++) {
    const a = (s * Math.PI) / 3;
    pushBox(tireParts, tireW + 0.044, tireR * 0.92, 0.055, 0, 0, 0, '#d0dae4', a, 0, 0);
  }
  const tireGeo = mergeAndDispose(tireParts);
  const wheelsMesh = new T.InstancedMesh(tireGeo, trimMat, 4);
  wheelsMesh.frustumCulled = false;

  // --- Additive Pure-White Ground Underglow Pool + Wheel-Well Glow Cards + Cool-White Headlight Beams ---
  const lightPos = [];
  const lightUv = [];
  const pushQuad = (p0, p1, p2, p3, u0, v0, u1, v1) => {
    lightPos.push(
      p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
      p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
    );
    lightUv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };

  // 1. Primary pure-white ground underglow pool under the lifted chassis & spilling around all 4 wheels
  // Local y = 0.068 -> world ground + 0.378 (cleanly above road asphalt & lane paint, zero Z-fighting)
  pushQuad(
    [-2.55, 0.068, -3.75], [2.55, 0.068, -3.75], [2.55, 0.068, 3.85], [-2.55, 0.068, 3.85],
    0.01, 0.51, 0.49, 0.99,
  );
  // Second bright inner core under the lifted axle clearance so underglow reads crisp white even on dark wet asphalt
  pushQuad(
    [-1.78, 0.082, -2.75], [1.78, 0.082, -2.75], [1.78, 0.082, 2.85], [-1.78, 0.082, 2.85],
    0.04, 0.54, 0.46, 0.96,
  );

  // 2. Luminous pure-white glow haze cards INSIDE all 4 lifted wheel wells (visible from side & 3/4 street views!)
  for (const side of [-1, 1]) {
    for (const wz of [1.74, -1.68]) {
      const gx = side * 0.96;
      pushQuad(
        [gx, 0.48, wz - 0.66], [gx, 0.48, wz + 0.66], [gx, 1.24, wz + 0.66], [gx, 1.24, wz - 0.66],
        0.04, 0.04, 0.46, 0.46,
      );
    }
    // Soft horizontal white under-rocker light-curtain glow between front and rear tires
    const rx = side * 0.94;
    pushQuad(
      [rx, 0.08, -1.25], [rx, 0.08, 1.28], [rx, 0.72, 1.28], [rx, 0.72, -1.25],
      0.04, 0.04, 0.46, 0.46,
    );
  }

  // 3. Cool-white LED headlight road projection beams (2.74m -> 16.4m ahead, clean road-hugging projection)
  pushQuad(
    [-2.95, 0.075, half - 0.15], [2.95, 0.075, half - 0.15], [2.95, 0.085, half + 13.8], [-2.95, 0.085, half + 13.8],
    0.51, 0.51, 0.99, 0.99,
  );

  // 4. Twin crisp cool-white LED headlight lens bloom halos + bull-bar center halo
  for (const side of [-1, 1]) {
    const hx = side * 0.76, hy = 1.00 + lift;
    pushQuad(
      [hx - 0.52, hy - 0.42, half + 0.12], [hx + 0.52, hy - 0.42, half + 0.12],
      [hx + 0.52, hy + 0.42, half + 0.12], [hx - 0.52, hy + 0.42, half + 0.12],
      0.04, 0.04, 0.46, 0.46,
    );
  }
  pushQuad(
    [-0.58, 1.08 + lift - 0.28, half + 0.20], [0.58, 1.08 + lift - 0.28, half + 0.20],
    [0.58, 1.08 + lift + 0.28, half + 0.20], [-0.58, 1.08 + lift + 0.28, half + 0.20],
    0.04, 0.04, 0.46, 0.46,
  );

  // 5. Rear ruby taillight asphalt reflection behind the tailgate
  pushQuad(
    [-1.75, 0.068, -half - 2.6], [1.75, 0.068, -half - 2.6],
    [1.75, 0.068, -half + 0.15], [-1.75, 0.068, -half + 0.15],
    0.54, 0.04, 0.96, 0.46,
  );

  const lightGeo = new T.BufferGeometry();
  lightGeo.setAttribute('position', new T.Float32BufferAttribute(lightPos, 3));
  lightGeo.setAttribute('uv', new T.Float32BufferAttribute(lightUv, 2));
  lightGeo.computeBoundingSphere();

  const lightTex = createLiftedTruckLightTexture();
  const lightMat = new T.MeshBasicMaterial({
    map: lightTex,
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const lightMesh = new T.Mesh(lightGeo, lightMat);
  lightMesh.renderOrder = 4;

  const group = new T.Group();
  group.name = 'Chauncey white lifted truck';
  group.add(whiteBodyMesh, trimBodyMesh, lampMesh, wheelsMesh, lightMesh);
  scene.add(group);

  const wheelCoords = [
    [-1.02, tireR, 1.74],
    [1.02, tireR, 1.74],
    [-1.02, tireR, -1.68],
    [1.02, tireR, -1.68],
  ];

  // Start right on W State St near Harry's / Where Else? so players spot it immediately at night
  const state = {
    dist: 36,
    speed: 6.4,
    curLane: 1.75,
    heading: 0,
    pitch: 0,
    roll: 0,
    wheelSpin: 0,
    x: 416,
    y: world.ground(416, 513) + 0.31,
    z: 513,
    profile: {
      name: 'Bryce',
      major: 'Agricultural & Biological Engineering',
      year: 'Junior',
      lines: [
        'Yeah I put pure-white rock lights in every wheel well — you can spot us rolling past Harry’s from two blocks down State.',
        'One more slow lap past Brothers and Where Else? before we head back across the river.',
      ],
    },
  };

  function initPose() {
    const p = sampleLoop(loop, state.dist, truckLaneOffset);
    const pAhead = sampleLoop(loop, state.dist + 3.6, truckLaneOffset);
    state.x = p.x;
    state.z = p.z;
    state.y = world.ground(p.x, p.z) + 0.31;
    state.curLane = p.lane;
    state.heading = Math.atan2(pAhead.x - p.x, pAhead.z - p.z);
  }
  initPose();

  function update(dt, player, visible) {
    group.visible = visible;
    if (!visible) return;

    // Corner slowing + polite yielding to the player on crosswalks/road
    const curSample = sampleLoop(loop, state.dist, truckLaneOffset);
    const seg = curSample.seg;
    const rem = seg.length - curSample.off;
    let targetSpeed = 6.8;
    if (rem < 16 && seg.turnDot < 0.72) targetSpeed = Math.min(targetSpeed, 4.1);
    if (rem < 9 && seg.turnDot < 0.45) targetSpeed = Math.min(targetSpeed, 3.0);

    // Yield smoothly if the player steps directly in front of the truck
    if (player) {
      const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
      const dx = player.x - state.x, dz = player.z - state.z;
      const ahead = dx * fx + dz * fz;
      const lat = Math.abs(dx * fz - dz * fx);
      if (ahead > 2.2 && ahead < 10.5 && lat < 2.2) {
        targetSpeed = ahead < 5.5 ? 0 : Math.min(targetSpeed, 2.2);
      }
    }

    const rate = targetSpeed < state.speed ? 4.2 : 2.2;
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * rate);
    const step = state.speed * dt;
    state.dist = (state.dist + step) % loop.total;
    state.wheelSpin += step / tireR;

    const p = sampleLoop(loop, state.dist, truckLaneOffset);
    state.curLane += (p.lane - state.curLane) * Math.min(1, dt * 4.0);
    const x = p.seg.a[0] + p.seg.dx * p.off - p.seg.dz * state.curLane;
    const z = p.seg.a[1] + p.seg.dz * p.off + p.seg.dx * state.curLane;
    const y = world.ground(x, z) + 0.31;

    const pAhead = sampleLoop(loop, state.dist + 3.8, truckLaneOffset);
    const targetHeading = Math.hypot(pAhead.x - x, pAhead.z - z) > 0.25
      ? Math.atan2(pAhead.x - x, pAhead.z - z)
      : Math.atan2(p.seg.dx, p.seg.dz);
    const hDiff = Math.atan2(Math.sin(targetHeading - state.heading), Math.cos(targetHeading - state.heading));
    const yawDelta = T.MathUtils.clamp(hDiff * Math.min(1, dt * 6.5), -1.8 * dt, 1.8 * dt);
    state.heading += yawDelta;

    const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
    const yFront = world.ground(x + fx * 1.75, z + fz * 1.75);
    const yRear = world.ground(x - fx * 1.75, z - fz * 1.75);
    const targetPitch = T.MathUtils.clamp(-Math.atan2(yFront - yRear, 3.5), -0.22, 0.22);
    const yawRate = dt > 1e-4 ? yawDelta / dt : 0;
    const targetRoll = T.MathUtils.clamp(-yawRate * state.speed * 0.0085, -0.075, 0.075);
    state.pitch += (targetPitch - state.pitch) * Math.min(1, dt * 8.0);
    state.roll += (targetRoll - state.roll) * Math.min(1, dt * 8.0);

    state.x = x;
    state.y = y;
    state.z = z;

    group.position.set(x, y, z);
    group.rotation.set(state.pitch, state.heading, state.roll, 'YXZ');

    // Spin all 4 mud tires + subtle front steering angle into corners!
    const steer = T.MathUtils.clamp(hDiff * 0.55, -0.38, 0.38);
    for (let i = 0; i < 4; i++) {
      const [wx, wy, wz] = wheelCoords[i];
      _dummy.position.set(wx, wy, wz);
      _dummy.rotation.set(state.wheelSpin, i < 2 ? steer : 0, 0, 'YXZ');
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      wheelsMesh.setMatrixAt(i, _dummy.matrix);
    }
    wheelsMesh.instanceMatrix.needsUpdate = true;
    lampMat.color.setScalar(1.32);
  }

  function dispose() {
    scene.remove(group);
    whiteBodyMesh.geometry.dispose();
    trimBodyMesh.geometry.dispose();
    lampMesh.geometry.dispose();
    tireGeo.dispose();
    lightGeo.dispose();
    if (lightTex) lightTex.dispose();
    whitePaintMat.dispose();
    trimMat.dispose();
    lampMat.dispose();
    lightMat.dispose();
  }

  return { group, state, update, dispose };
}

// ============================================================================
// 2. THREE GUYS ON BIKES LOOPING AROUND HARRY'S & CHAUNCEY AT NIGHT
// ============================================================================

function createBikeBeamTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(64, 122);
  ctx.scale(0.55, 1.0);
  const g = ctx.createRadialGradient(0, -8, 2, 0, -48, 114);
  g.addColorStop(0.0, 'rgba(255, 253, 240, 0.82)');
  g.addColorStop(0.32, 'rgba(245, 248, 255, 0.42)');
  g.addColorStop(0.70, 'rgba(220, 236, 255, 0.12)');
  g.addColorStop(1.0, 'rgba(210, 230, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(-120, -124, 240, 126);
  ctx.restore();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildCyclistPack(scene, loop, world) {
  const wheelR = 0.34;
  const ridersSpec = [
    {
      name: 'Trey',
      major: 'Mechanical Engineering',
      year: 'Junior',
      frameColor: '#d4a843', // Purdue Gold road/commuter bike
      hoodie: '#1f2329',
      accent: '#cfb991',
      pants: '#28303b',
      skin: '#8b5c42',
      hair: '#1e1918',
      hat: '#c8a556', // gold cap
      trailOffset: 0.0,
      lateralBias: 0.55,
      cadenceBias: 0.0,
      lines: [
        'We do like ten laps around Harry’s and Chauncey every night — way faster than waiting for a ride.',
        'Watch the downhill by Brothers, you can fly down State Street after midnight.',
      ],
    },
    {
      name: 'Devon',
      major: 'Computer Science',
      year: 'Sophomore',
      frameColor: '#2d343d', // Matte Black fixie/commuter
      hoodie: '#5b6670',
      accent: '#dfe3e8',
      pants: '#3b4238',
      skin: '#c99878',
      hair: '#3a271c',
      hat: '#232830', // dark beanie
      trailOffset: -4.2,
      lateralBias: -0.52,
      cadenceBias: 2.1,
      lines: [
        'Trey swore we were just biking to get late-night food and somehow we’re on lap six around Chauncey.',
        'At least the bike lights keep the lifted trucks from missing us on State.',
      ],
    },
    {
      name: 'Kyler',
      major: 'Industrial Management',
      year: 'Senior',
      frameColor: '#376da6', // Cobalt Blue commuter
      hoodie: '#2c3d55',
      accent: '#d8c594',
      pants: '#232a36',
      skin: '#e0b89c',
      hair: '#5e4028',
      hat: null, // bare styled hair
      trailOffset: -8.3,
      lateralBias: 0.18,
      cadenceBias: 4.3,
      lines: [
        'Three bikes, zero parking passes, nonstop Chauncey loops.',
        'Best way to scout how long the line at Harry’s is without even getting off the saddle.',
      ],
    },
  ];

  // Shared spoked spinning wheel geometry (6 instances = 1 draw call for all 3 bikes!)
  const wheelParts = [];
  const wheelRimMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const tireGeo = new T.TorusGeometry(wheelR - 0.025, 0.028, 7, 18);
  tireGeo.rotateY(Math.PI / 2);
  wheelParts.push(paint(tireGeo, '#181c20'));
  const rimGeo = new T.TorusGeometry(wheelR - 0.056, 0.013, 6, 16);
  rimGeo.rotateY(Math.PI / 2);
  wheelParts.push(paint(rimGeo, '#c6ced6'));
  pushCyl(wheelParts, 0.028, 0.028, 0.095, 7, 0, 0, 0, '#aeb6be', 0, 0, Math.PI / 2);
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 4;
    pushBox(wheelParts, 0.010, (wheelR - 0.06) * 2, 0.010, 0, 0, 0, '#d2d8de', a, 0, 0);
  }
  const spokedWheelGeo = mergeAndDispose(wheelParts);
  const wheelsMesh = new T.InstancedMesh(spokedWheelGeo, wheelRimMat, 6);
  wheelsMesh.frustumCulled = false;

  // Shared pedaling leg + sneaker geometry (6 instances = 1 draw call for all 3 cyclists!)
  const legMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const legParts = [];
  // Upper leg + lower leg + sneaker positioned relative to hip pivot at (0, 0, 0)
  pushCyl(legParts, 0.056, 0.048, 0.44, 7, 0, -0.22, 0.06, '#ffffff', -0.26);
  pushCyl(legParts, 0.046, 0.040, 0.42, 7, 0, -0.58, 0.02, '#e2e6ec', 0.16);
  pushBox(legParts, 0.105, 0.075, 0.21, 0, -0.78, 0.04, '#e9e4d8');
  const legGeo = mergeAndDispose(legParts);
  const legsMesh = new T.InstancedMesh(legGeo, legMat, 6);
  legsMesh.frustumCulled = false;

  // Shared bike headlamp + taillight emissive geometry (3 instances = 1 draw call)
  const bikeLampParts = [];
  pushBox(bikeLampParts, 0.075, 0.058, 0.065, 0, 0.99, 0.56, '#fffef4'); // front white handlebar LED
  pushBox(bikeLampParts, 0.058, 0.072, 0.050, 0, 0.80, -0.52, '#ff2e24'); // rear red seatpost taillight
  const bikeLampGeo = mergeAndDispose(bikeLampParts);
  const bikeLampMat = new T.MeshBasicMaterial({ vertexColors: true });
  const bikeLampsMesh = new T.InstancedMesh(bikeLampGeo, bikeLampMat, 3);
  bikeLampsMesh.frustumCulled = false;

  // Shared bike front ground beam geometry (3 instances = 1 draw call)
  const beamGeo = new T.PlaneGeometry(1.75, 5.6);
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0.065, 3.25);
  const beamTex = createBikeBeamTexture();
  const bikeBeamMat = new T.MeshBasicMaterial({
    map: beamTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const bikeBeamsMesh = new T.InstancedMesh(beamGeo, bikeBeamMat, 3);
  bikeBeamsMesh.frustumCulled = false;
  bikeBeamsMesh.renderOrder = 3;

  const riderMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const root = new T.Group();
  root.name = 'Chauncey 3 guys on bikes';
  root.add(wheelsMesh, legsMesh, bikeLampsMesh, bikeBeamsMesh);

  const riders = ridersSpec.map((spec, idx) => {
    const parts = [];
    const fc = spec.frameColor;
    const DARK = '#20252a';

    // --- Detailed tubular diamond bicycle frame ---
    const rearHub = [0, wheelR, -0.56];
    const frontHub = [0, wheelR, 0.58];
    const bb = [0, 0.34, -0.06];       // bottom bracket / crankset
    const seatTop = [0, 0.84, -0.22];
    const headTop = [0, 0.90, 0.42];
    const headBot = [0, 0.72, 0.46];
    const stemTop = [0, 1.01, 0.46];

    // Main frame tubes
    pushTube(parts, bb, seatTop, 0.022, fc);
    pushTube(parts, bb, headBot, 0.024, fc);
    pushTube(parts, seatTop, headTop, 0.020, fc);
    pushTube(parts, headBot, headTop, 0.024, fc);
    // Rear triangle (chainstays & seatstays)
    for (const side of [-1, 1]) {
      pushTube(parts, [side * 0.04, bb[1], bb[2]], [side * 0.055, rearHub[1], rearHub[2]], 0.014, fc);
      pushTube(parts, [side * 0.03, seatTop[1] - 0.05, seatTop[2]], [side * 0.055, rearHub[1], rearHub[2]], 0.013, fc);
      // Front fork blades
      pushTube(parts, [side * 0.045, headBot[1], headBot[2]], [side * 0.055, frontHub[1], frontHub[2]], 0.015, fc);
    }
    // Stem, swept handlebars & rubber grips
    pushTube(parts, headTop, stemTop, 0.018, DARK);
    pushBox(parts, 0.56, 0.030, 0.036, 0, 1.01, 0.46, '#2b3238');
    for (const side of [-1, 1]) {
      pushBox(parts, 0.13, 0.040, 0.044, side * 0.24, 1.01, 0.45, '#15191d');
    }
    // Seatpost, athletic saddle & crank chainring
    pushTube(parts, seatTop, [0, 0.96, -0.25], 0.016, '#aeb6be');
    pushBox(parts, 0.16, 0.055, 0.27, 0, 0.99, -0.24, DARK);
    pushCyl(parts, 0.095, 0.095, 0.025, 10, 0.05, bb[1], bb[2], '#aeb6be', 0, 0, Math.PI / 2);

    // --- Stylized Purdue cyclist leaning forward gripping the handlebars ---
    // Pelvis on saddle
    pushBox(parts, 0.26, 0.15, 0.22, 0, 1.05, -0.21, spec.pants);
    // Leaning-forward hoodie/sweatshirt torso + chest stripe/collar
    pushBox(parts, 0.34, 0.48, 0.23, 0, 1.32, -0.08, spec.hoodie, 0.36);
    pushBox(parts, 0.35, 0.075, 0.24, 0, 1.33, -0.07, spec.accent, 0.36);
    // Small crossbody/daypack on back for rider 0 & 2
    if (idx !== 1) {
      pushBox(parts, 0.24, 0.29, 0.12, 0, 1.37, -0.24, '#24292e', 0.36);
    }
    // Head + hair + cap/beanie
    const headGeo = new T.IcosahedronGeometry(0.122, 1);
    headGeo.translate(0, 1.63, 0.06);
    parts.push(paint(headGeo, spec.skin));
    const hairGeo = new T.SphereGeometry(0.129, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
    hairGeo.translate(0, 1.65, 0.05);
    parts.push(paint(hairGeo, spec.hat || spec.hair));
    if (idx === 0) {
      // Backward baseball cap brim
      pushBox(parts, 0.15, 0.024, 0.11, 0, 1.66, -0.06, spec.hat, -0.10);
    }
    // Arms reaching forward to grip the handlebars + hands
    for (const side of [-1, 1]) {
      pushTube(parts, [side * 0.18, 1.46, -0.02], [side * 0.23, 1.04, 0.44], 0.044, spec.hoodie);
      const handGeo = new T.IcosahedronGeometry(0.048, 0);
      handGeo.translate(side * 0.23, 1.02, 0.45);
      parts.push(paint(handGeo, spec.skin));
    }

    const mesh = new T.Mesh(mergeAndDispose(parts), riderMat);
    mesh.name = `Chauncey cyclist ${spec.name}`;
    root.add(mesh);

    // Color each rider's paired legs in legsMesh
    legsMesh.setColorAt(idx * 2, _color.set(spec.pants));
    legsMesh.setColorAt(idx * 2 + 1, _color.set(spec.pants));

    return {
      spec,
      mesh,
      dist: (98 + spec.trailOffset + loop.total) % loop.total,
      curLane: 0.9 + spec.lateralBias,
      heading: 0,
      pitch: 0,
      roll: 0,
      wheelSpin: idx * 1.9,
      pedalPhase: spec.cadenceBias,
      x: 448,
      y: world.ground(448, 518) + 0.31,
      z: 518,
      position: new T.Vector3(448, world.ground(448, 518) + 0.31, 518),
      profile: {
        name: spec.name,
        major: spec.major,
        year: spec.year,
        lines: spec.lines,
      },
    };
  });
  legsMesh.instanceColor.needsUpdate = true;

  scene.add(root);

  let packDist = 92; // Starts right on W State St near Harry's / Where Else? / Brothers!
  let packSpeed = 5.6;

  function bikeLaneOffsetFor(rider) {
    return seg => {
      const base = seg.width > 5.5 ? Math.min(2.6, seg.width * 0.32) : 0.35;
      return base + rider.spec.lateralBias;
    };
  }

  // Initialize headings cleanly
  for (let i = 0; i < riders.length; i++) {
    const r = riders[i];
    const laneFn = bikeLaneOffsetFor(r);
    const p = sampleLoop(loop, packDist + r.spec.trailOffset, laneFn);
    const pAhead = sampleLoop(loop, packDist + r.spec.trailOffset + 3.0, laneFn);
    r.x = p.x;
    r.z = p.z;
    r.y = world.ground(p.x, p.z) + 0.31;
    r.curLane = p.lane;
    r.heading = Math.atan2(pAhead.x - p.x, pAhead.z - p.z);
    r.position.set(r.x, r.y, r.z);
  }

  function update(dt, t, player, visible) {
    root.visible = visible;
    if (!visible) return;

    // Lead-pack corner slowing + polite yield to player
    const leadSample = sampleLoop(loop, packDist, bikeLaneOffsetFor(riders[0]));
    const rem = leadSample.seg.length - leadSample.off;
    let targetSpeed = 5.7;
    if (rem < 10 && leadSample.seg.turnDot < 0.72) targetSpeed = 3.8;
    if (player) {
      const r0 = riders[0];
      const fx = Math.sin(r0.heading), fz = Math.cos(r0.heading);
      const dx = player.x - r0.x, dz = player.z - r0.z;
      const ahead = dx * fx + dz * fz;
      const lat = Math.abs(dx * fz - dz * fx);
      if (ahead > 1.2 && ahead < 6.5 && lat < 1.8) {
        targetSpeed = ahead < 3.0 ? 0.6 : 2.2;
      }
    }

    packSpeed += (targetSpeed - packSpeed) * Math.min(1, dt * 3.5);
    const step = packSpeed * dt;
    packDist = (packDist + step) % loop.total;

    for (let i = 0; i < riders.length; i++) {
      const r = riders[i];
      // Subtle organic pack surge & side-to-side weave so the 3 buddies look genuinely alive
      const surge = Math.sin(t * 0.75 + i * 2.1) * 0.45;
      const weave = Math.sin(t * 1.15 + i * 2.7) * 0.16;
      const d = (packDist + r.spec.trailOffset + surge + loop.total) % loop.total;
      const laneFn = bikeLaneOffsetFor(r);
      const p = sampleLoop(loop, d, laneFn);
      const desiredLane = p.lane + weave;
      r.curLane += (desiredLane - r.curLane) * Math.min(1, dt * 4.5);

      const x = p.seg.a[0] + p.seg.dx * p.off - p.seg.dz * r.curLane;
      const z = p.seg.a[1] + p.seg.dz * p.off + p.seg.dx * r.curLane;
      const y = world.ground(x, z) + 0.31;

      const pAhead = sampleLoop(loop, d + 2.8, laneFn);
      const targetHeading = Math.hypot(pAhead.x - x, pAhead.z - z) > 0.2
        ? Math.atan2(pAhead.x - x, pAhead.z - z)
        : Math.atan2(p.seg.dx, p.seg.dz);
      const hDiff = Math.atan2(Math.sin(targetHeading - r.heading), Math.cos(targetHeading - r.heading));
      const yawDelta = T.MathUtils.clamp(hDiff * Math.min(1, dt * 7.5), -2.4 * dt, 2.4 * dt);
      r.heading += yawDelta;

      const fx = Math.sin(r.heading), fz = Math.cos(r.heading);
      const yFront = world.ground(x + fx * 0.60, z + fz * 0.60);
      const yRear = world.ground(x - fx * 0.60, z - fz * 0.60);
      const targetPitch = T.MathUtils.clamp(-Math.atan2(yFront - yRear, 1.2), -0.22, 0.22);
      const yawRate = dt > 1e-4 ? yawDelta / dt : 0;
      const cadenceSway = Math.sin(r.pedalPhase) * 0.032;
      const targetRoll = T.MathUtils.clamp(-yawRate * packSpeed * 0.026 + cadenceSway, -0.24, 0.24);
      r.pitch += (targetPitch - r.pitch) * Math.min(1, dt * 9.0);
      r.roll += (targetRoll - r.roll) * Math.min(1, dt * 9.0);

      r.wheelSpin += step / wheelR;
      r.pedalPhase += step * 2.25;
      r.x = x;
      r.y = y;
      r.z = z;
      r.position.set(x, y, z);

      r.mesh.position.set(x, y, z);
      r.mesh.rotation.set(r.pitch, r.heading, r.roll, 'YXZ');

      // Update front & rear spoked spinning wheels in world coordinates via bike transform
      r.mesh.updateMatrixWorld(true);
      const wm = r.mesh.matrixWorld;
      const wheelZ = [0.58, -0.56];
      for (let w = 0; w < 2; w++) {
        _dummy.position.set(0, wheelR, wheelZ[w]);
        _dummy.rotation.set(r.wheelSpin, w === 0 ? T.MathUtils.clamp(hDiff * 0.45, -0.35, 0.35) : 0, 0, 'YXZ');
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        _dummy.matrix.premultiply(wm);
        wheelsMesh.setMatrixAt(i * 2 + w, _dummy.matrix);
      }

      // Update left & right pumping legs in 180-degree opposed circular pedal motion
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const sgn = sideIdx === 0 ? -1 : 1;
        const ph = r.pedalPhase + sideIdx * Math.PI;
        const liftY = Math.sin(ph) * 0.11;
        const kickZ = Math.cos(ph) * 0.09;
        const hipPitch = -0.32 - Math.sin(ph) * 0.36;
        _dummy.position.set(sgn * 0.115, 1.05 + liftY * 0.45, -0.19 + kickZ * 0.35);
        _dummy.rotation.set(hipPitch, 0, 0, 'YXZ');
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        _dummy.matrix.premultiply(wm);
        legsMesh.setMatrixAt(i * 2 + sideIdx, _dummy.matrix);
      }

      // Bike LED headlamp + taillight & projected ground headlamp beam
      bikeLampsMesh.setMatrixAt(i, wm);
      bikeBeamsMesh.setMatrixAt(i, wm);
    }

    wheelsMesh.instanceMatrix.needsUpdate = true;
    legsMesh.instanceMatrix.needsUpdate = true;
    bikeLampsMesh.instanceMatrix.needsUpdate = true;
    bikeBeamsMesh.instanceMatrix.needsUpdate = true;
    bikeLampMat.color.setScalar(1.22 + 0.16 * Math.sin(t * 8.0));
  }

  function dispose() {
    scene.remove(root);
    for (let i = 0; i < riders.length; i++) riders[i].mesh.geometry.dispose();
    spokedWheelGeo.dispose();
    legGeo.dispose();
    bikeLampGeo.dispose();
    beamGeo.dispose();
    if (beamTex) beamTex.dispose();
    wheelRimMat.dispose();
    legMat.dispose();
    bikeLampMat.dispose();
    bikeBeamMat.dispose();
    riderMat.dispose();
  }

  return { root, riders, update, dispose };
}

// ============================================================================
// PUBLIC BUILDER
// ============================================================================

export function buildChaunceyCruisers(scene, world) {
  const edgeMeta = buildEdgeMeta(world.roads || []);
  const carRouter = makeRouter(world.roads || [], true);
  const rideable = [...(world.paths || []), ...(world.roads || [])];
  const bikeRouter = makeRouter(rideable, false, true);

  const truckLoop = buildClosedLoop(carRouter, TRUCK_LOOP_POINTS, edgeMeta);
  const bikeLoop = buildClosedLoop(bikeRouter, BIKE_LOOP_POINTS, edgeMeta);

  const truck = truckLoop.segments.length ? buildLiftedWhiteTruck(scene, truckLoop, world) : null;
  const cyclists = bikeLoop.segments.length ? buildCyclistPack(scene, bikeLoop, world) : null;

  let lastTime = -1;
  let active = false;

  function update(hour, t, camera, player) {
    const dt = lastTime < 0 ? 0.016 : T.MathUtils.clamp(t - lastTime, 0, 0.1);
    lastTime = t;

    const night = isChaunceyCruiserNightHour(hour);
    const nearChauncey = camera
      ? Math.hypot(camera.x - CHAUNCEY_CRUISER_CENTER.x, camera.z - CHAUNCEY_CRUISER_CENTER.z) < 205
      : true;
    active = night && nearChauncey;

    if (truck) truck.update(dt, player, active);
    if (cyclists) cyclists.update(dt, t, player, active);
    return active;
  }

  function nearby(player, range) {
    if (!active) return null;
    let closest = null;
    let best = range;
    if (cyclists) {
      for (let i = 0; i < cyclists.riders.length; i++) {
        const r = cyclists.riders[i];
        const d = player.distanceToSquared(r.position);
        if (d < best) {
          best = d;
          closest = { profile: r.profile, position: r.position };
        }
      }
    }
    if (truck) {
      const dx = player.x - truck.state.x;
      const dz = player.z - truck.state.z;
      const d = dx * dx + dz * dz;
      if (d < best) {
        best = d;
        closest = { profile: truck.state.profile, position: truck.state };
      }
    }
    return closest;
  }

  function dispose() {
    if (truck) truck.dispose();
    if (cyclists) cyclists.dispose();
  }

  return {
    update,
    nearby,
    dispose,
    get active() { return active; },
    get truck() { return truck ? truck.state : null; },
    get cyclists() { return cyclists ? cyclists.riders : []; },
  };
}
