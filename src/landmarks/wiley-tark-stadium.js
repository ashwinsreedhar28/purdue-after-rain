import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Additive Streetscape & Courtyard Module:
// 1) Wiley Hall (12647701) <-> Tarkington Hall (12647702) Courtyard & Parking Court
//    - Open grassy central dorm lawn with Purdue globe lamps, benches & walkways
//    - Wiley-Tarkington Courtyard gateway brick/limestone monument piers, bronze lanterns & plaque
//    - 2 covered bike-rack shelters with colorful parked student bikes
//    - Purdue Old Gold & Black picnic tables, slatted benches, 2 cornhole courts, 2 Adirondack hangout circles
//    - Lived-in Wiley-Tark parking court polish (perimeter curbs, yellow entry markers, 4 LED light poles, 5 parked cars in verified-empty stalls)
// 2) North of West Stadium Avenue (Owen/Ford, Cary Quad South, Lambert Fieldhouse & East of Northwestern Ave)
//    - Purdue red-brick & Indiana-limestone campus knee-walls with topped monument piers
//    - 2 illuminated CityBus / Purdue Transit shelters ("STADIUM AVE · PURDUE TRANSIT")
//    - Boulevard benches, black steel bike racks, dual trash/recycling bins, brick ornamental planters & vintage Purdue globe streetlamps
//
// Performance budget: 1 merged finishMaterial static mesh + 1 merged emissive glow mesh + 2 compact canvas sign meshes.

const P = {
  brick: '#8e4d3f',
  brickDeep: '#763e32',
  limestone: '#d5cbb7',
  limestoneLight: '#e2dac9',
  limestoneShade: '#b8ae99',
  concrete: '#b5b0a6',
  concreteDark: '#8b877f',
  steelDark: '#262a30',
  steelMid: '#484f57',
  steelSilver: '#c6cdd3',
  bronze: '#332921',
  bronzeTrim: '#5c4936',
  gold: '#cfb16a',
  goldBright: '#e0be6e',
  cedar: '#a87447',
  cedarDark: '#7c5332',
  woodDeck: '#caa876',
  lineWhite: '#f1efe8',
  roofSlate: '#393f47',
  glassTint: '#3e5968',
  mulch: '#433529',
  shrubA: '#325634',
  shrubB: '#426a3d',
  shrubC: '#547b47',
  grassGold: '#a99552',
  trashBlack: '#22262b',
  recycleBlue: '#2462a8',
  curbYellow: '#d9ae30',
  tireBlack: '#1b1f24',
  rimSilver: '#b8c0c8',
  // Emissive colors
  glowGlobe: '#ffe6b0',
  glowLed: '#fff5de',
  glowHeadlight: '#fff6dc',
  glowTaillight: '#d9302a',
};

const BIKE_COLORS = [
  '#cfb16a', '#b83232', '#2b5d96', '#2aa48b', '#d97236', '#3a414a', '#557d42',
];

const ADIRONDACK_COLORS = ['#cfb16a', '#2c323a', '#a87447', '#354f6b'];

const LOT_Y = 0.22;
const GRASS_CONTAINED_Y = 0.225;
const SIDEWALK_Y = 0.285;

function makeStaticBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex, finish = 0) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    tmpColor.set(hex);
    for (let i = 0; i < count; i++) tmpColor.toArray(colors, i * 3);
    const finishes = new Uint8Array(count);
    finishes.fill(finish);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(finishes, 1));
    parts.push(g);
  }

  return { parts, add };
}

function makeGlowBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    tmpColor.set(hex);
    for (let i = 0; i < count; i++) tmpColor.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }

  return { parts, add };
}

function makeLocalFrame(staticBatch, glowBatch, cx, cy, cz, yaw = 0) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);

  function xform(geo, lx, ly, lz, rx = 0, ry = 0, rz = 0) {
    if (rx) geo.rotateX(rx);
    if (ry) geo.rotateY(ry);
    if (rz) geo.rotateZ(rz);
    if (yaw) geo.rotateY(yaw);
    const wx = cx + lx * c + lz * s;
    const wz = cz - lx * s + lz * c;
    geo.translate(wx, cy + ly, wz);
    return geo;
  }

  return {
    box(w, h, d, lx, ly, lz, hex, finish = 0, rx = 0, ry = 0, rz = 0) {
      staticBatch.add(xform(new T.BoxGeometry(w, h, d), lx, ly, lz, rx, ry, rz), hex, finish);
    },
    cyl(rT, rB, h, lx, ly, lz, hex, finish = 0, rx = 0, ry = 0, rz = 0, segs = 10) {
      staticBatch.add(xform(new T.CylinderGeometry(rT, rB, h, segs), lx, ly, lz, rx, ry, rz), hex, finish);
    },
    sphere(r, lx, ly, lz, hex, finish = 0, detail = 1, sx = 1, sy = 1, sz = 1) {
      const geo = new T.IcosahedronGeometry(r, detail);
      if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
      staticBatch.add(xform(geo, lx, ly, lz), hex, finish);
    },
    glowBox(w, h, d, lx, ly, lz, hex, rx = 0, ry = 0, rz = 0) {
      glowBatch.add(xform(new T.BoxGeometry(w, h, d), lx, ly, lz, rx, ry, rz), hex);
    },
    glowSphere(r, lx, ly, lz, hex, detail = 1, sx = 1, sy = 1, sz = 1) {
      const geo = new T.IcosahedronGeometry(r, detail);
      if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
      glowBatch.add(xform(geo, lx, ly, lz), hex);
    },
    worldPt(lx, ly, lz) {
      return [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    },
  };
}

function createCanvasSignMesh(name, width, height, drawFn, placements, matOpts = {}) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  const geos = [];
  for (const p of placements) {
    const plane = new T.PlaneGeometry(p.w, p.h);
    if (p.yaw) plane.rotateY(p.yaw);
    plane.translate(p.x, p.y, p.z);
    const nonIdx = plane.index ? plane.toNonIndexed() : plane;
    if (nonIdx !== plane) plane.dispose();
    geos.push(nonIdx);
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (!merged) {
    tex.dispose();
    return null;
  }

  const mat = new T.MeshStandardMaterial({
    map: tex,
    roughness: matOpts.roughness ?? 0.44,
    metalness: matOpts.metalness ?? 0.08,
    emissive: new T.Color(matOpts.emissive ?? '#ffffff'),
    emissiveMap: tex,
    emissiveIntensity: matOpts.emissiveIntensity ?? 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new T.Mesh(merged, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo: merged, mat, tex };
}

// ============================================================================
// REUSABLE ARCHITECTURAL & STREETSCAPE PROP BUILDERS
// ============================================================================

function addBrickPier(sb, gb, x, y, z, yaw = 0, opts = {}) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const w = opts.width ?? 0.72;
  const h = opts.height ?? 1.56;
  const hasLantern = !!opts.lantern;

  // Deep concrete footing + stepped Indiana-limestone plinth
  f.box(w + 0.14, 0.34, w + 0.14, 0, -0.14, 0, P.concreteDark, 4);
  f.box(w + 0.10, 0.22, w + 0.10, 0, 0.11, 0, P.limestone, 3);
  // Purdue red-brick shaft + subtle mid-band trim
  const shaftH = h - 0.36;
  f.box(w, shaftH, w, 0, 0.22 + shaftH * 0.5, 0, P.brick, 1);
  f.box(w + 0.04, 0.07, w + 0.04, 0, 0.22 + shaftH * 0.78, 0, P.limestoneShade, 3);
  // Stepped beveled Indiana-limestone cap
  f.box(w + 0.14, 0.11, w + 0.14, 0, h - 0.08, 0, P.limestoneLight, 3);
  f.box(w + 0.04, 0.07, w + 0.04, 0, h + 0.01, 0, P.limestone, 3);

  if (hasLantern) {
    // Classic Purdue matte-bronze pier lantern with warm milk-glass globe
    f.box(0.28, 0.06, 0.28, 0, h + 0.07, 0, P.bronze, 2);
    f.cyl(0.055, 0.08, 0.16, 0, h + 0.17, 0, P.bronze, 2, 0, 0, 0, 8);
    f.glowSphere(0.18, 0, h + 0.37, 0, P.glowGlobe, 1, 1.0, 1.15, 1.0);
    // Lantern crown ribs & finial cap
    f.cyl(0.16, 0.21, 0.06, 0, h + 0.56, 0, P.bronze, 2, 0, 0, 0, 8);
    f.cyl(0.025, 0.09, 0.12, 0, h + 0.64, 0, P.gold, 0, 0, 0, 0, 6);
  }
}

function addKneeWallSpan(sb, gb, gAt, yOff, x0, z0, x1, z1, pierXs = [], lanternSet = new Set()) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const totalLen = Math.hypot(dx, dz);
  if (totalLen < 1.0) return;
  const yaw = Math.atan2(-dz, dx); // local +X along wall from (x0,z0) to (x1,z1)

  // Break wall cleanly into ~4m terrain-following segments so it hugs gentle Indiana grade without floating
  const segCount = Math.max(1, Math.round(totalLen / 4.2));
  for (let i = 0; i < segCount; i++) {
    const t0 = i / segCount;
    const t1 = (i + 1) / segCount;
    const tm = (t0 + t1) * 0.5;
    const ax = x0 + dx * t0, az = z0 + dz * t0;
    const bx = x0 + dx * t1, bz = z0 + dz * t1;
    const mx = x0 + dx * tm, mz = z0 + dz * tm;
    const yA = gAt(ax, az) + yOff;
    const yB = gAt(bx, bz) + yOff;
    const yMin = Math.min(yA, yB);
    const yMid = (yA + yB) * 0.5;
    const segLen = totalLen / segCount + 0.06;
    const footDepth = (yMid - yMin) + 0.30;

    const f = makeLocalFrame(sb, gb, mx, yMid, mz, yaw);
    // Concrete footing below ground
    f.box(segLen, footDepth, 0.46, 0, -footDepth * 0.5 + 0.02, 0, P.concreteDark, 4);
    // Limestone plinth
    f.box(segLen, 0.20, 0.42, 0, 0.10, 0, P.limestone, 3);
    // Running-bond Purdue red-brick knee wall
    f.box(segLen, 0.66, 0.36, 0, 0.53, 0, P.brick, 1);
    // Beveled Indiana-limestone coping cap
    f.box(segLen + 0.02, 0.11, 0.48, 0, 0.91, 0, P.limestoneLight, 3);
  }

  // Monument piers along this wall span
  for (const px of pierXs) {
    const t = Math.abs(dx) > 0.01 ? (px - x0) / dx : 0;
    const pz = z0 + dz * t;
    const py = gAt(px, pz) + yOff;
    const isLantern = lanternSet.has(px);
    addBrickPier(sb, gb, px, py, pz, yaw, {
      width: isLantern ? 0.78 : 0.70,
      height: isLantern ? 1.72 : 1.48,
      lantern: isLantern,
    });
  }
}

function addPicnicTable(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const len = 1.88;
  // Black powder-coated steel A-frame legs (grounded slightly below surface)
  for (const sx of [-0.66, 0.66]) {
    f.box(0.06, 0.92, 0.06, sx, 0.34, -0.34, P.steelDark, 2, 0.34, 0, 0);
    f.box(0.06, 0.92, 0.06, sx, 0.34, 0.34, P.steelDark, 2, -0.34, 0, 0);
    // Horizontal bench support crossbar
    f.box(0.06, 0.055, 1.44, sx, 0.42, 0, P.steelDark, 2);
    // Under-table brace
    f.box(0.055, 0.055, 0.66, sx, 0.71, 0, P.steelDark, 2);
  }
  // Center longitudinal spine bar
  f.box(1.34, 0.05, 0.05, 0, 0.42, 0, P.steelDark, 2);

  // Purdue Old Gold slatted tabletop (3 crisp planks with dark edge trim)
  for (const tz of [-0.25, 0, 0.25]) {
    f.box(len, 0.048, 0.22, 0, 0.76, tz, P.gold, 0);
  }
  f.box(len + 0.02, 0.035, 0.76, 0, 0.735, 0, P.steelDark, 2);

  // Twin attached Old Gold & Black benches
  for (const sz of [-0.66, 0.66]) {
    f.box(len, 0.046, 0.26, 0, 0.465, sz, P.gold, 0);
    f.box(len + 0.02, 0.028, 0.28, 0, 0.44, sz, P.steelDark, 2);
  }
}

function addCampusBench(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const len = 1.82;
  // Twin curved/cast black steel end frames + armrests + feet embedded below grade
  for (const sx of [-0.78, 0.78]) {
    f.box(0.065, 0.56, 0.065, sx, 0.16, 0.22, P.steelDark, 2);
    f.box(0.065, 0.94, 0.065, sx, 0.35, -0.22, P.steelDark, 2, -0.14, 0, 0);
    f.box(0.065, 0.06, 0.52, sx, 0.42, 0, P.steelDark, 2);
    // Armrest loop
    f.box(0.055, 0.045, 0.46, sx, 0.64, 0.02, P.steelDark, 2);
    f.box(0.055, 0.24, 0.055, sx, 0.53, 0.22, P.steelDark, 2);
  }
  // Center support bracket
  f.box(0.05, 0.05, 0.46, 0, 0.42, 0, P.steelDark, 2);
  // Warm cedar seat slats (3 slats)
  for (const sz of [-0.14, 0.01, 0.16]) {
    f.box(len, 0.042, 0.125, 0, 0.465, sz, P.cedar, 0);
  }
  // Warm cedar contoured backrest slats (3 slats)
  for (let i = 0; i < 3; i++) {
    f.box(len, 0.11, 0.038, 0, 0.62 + i * 0.135, -0.23 - i * 0.022, P.cedar, 0, -0.16, 0, 0);
  }
}

function addAdirondackChair(sb, gb, x, y, z, yaw = 0, color = P.cedar) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Reclined seat frame + front/rear legs grounded cleanly
  for (const sx of [-0.28, 0.28]) {
    f.box(0.06, 0.52, 0.07, sx, 0.22, 0.24, color, 0);
    f.box(0.06, 0.08, 0.78, sx, 0.26, -0.06, color, 0, 0.22, 0, 0);
    // Wide signature Adirondack armrests
    f.box(0.14, 0.036, 0.68, sx * 1.12, 0.50, 0.02, color, 0);
  }
  // Slanted seat slats
  for (let i = 0; i < 4; i++) {
    f.box(0.56, 0.032, 0.12, 0, 0.34 - i * 0.034, 0.20 - i * 0.135, color, 0, 0.22, 0, 0);
  }
  // Iconic fan-back vertical slats (5 splayed planks)
  for (let i = -2; i <= 2; i++) {
    const h = 0.78 - Math.abs(i) * 0.05;
    f.box(0.088, h, 0.03, i * 0.105, 0.62, -0.34, color, 0, -0.34, 0, -i * 0.055);
  }
}

function addAdirondackCircle(sb, gb, gAt, yOff, cx, cz, radius = 1.95, baseYaw = 0) {
  const cy = gAt(cx, cz) + yOff;
  const tf = makeLocalFrame(sb, gb, cx, cy, cz, 0);
  // Low circular Indiana-limestone outdoor hangout side table
  tf.cyl(0.28, 0.34, 0.56, 0, 0.14, 0, P.limestoneShade, 3, 0, 0, 0, 10);
  tf.cyl(0.58, 0.56, 0.09, 0, 0.45, 0, P.limestoneLight, 3, 0, 0, 0, 12);
  tf.cyl(0.26, 0.26, 0.03, 0, 0.505, 0, P.steelDark, 2, 0, 0, 0, 10);

  for (let i = 0; i < 4; i++) {
    const ang = baseYaw + (i * Math.PI) * 0.5 + 0.35;
    const ax = cx + Math.sin(ang) * radius;
    const az = cz + Math.cos(ang) * radius;
    const ay = gAt(ax, az) + yOff;
    addAdirondackChair(sb, gb, ax, ay, az, ang + Math.PI, ADIRONDACK_COLORS[i % ADIRONDACK_COLORS.length]);
  }
}

function addCornholeBoard(sb, gb, x, y, z, yaw = 0, seed = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const pitch = 0.205;
  // Grounded rear folding legs + front skirt
  f.box(0.055, 0.36, 0.075, -0.25, 0.14, -0.52, P.cedarDark, 0, -0.10, 0, 0);
  f.box(0.055, 0.36, 0.075, 0.25, 0.14, -0.52, P.cedarDark, 0, -0.10, 0, 0);
  f.box(0.60, 0.12, 0.05, 0, 0.03, 0.57, P.cedarDark, 0);
  // Angled birch deck + Purdue Black & Old Gold racing stripes
  f.box(0.62, 0.06, 1.24, 0, 0.205, 0, P.cedarDark, 0, pitch, 0, 0);
  f.box(0.61, 0.024, 1.22, 0, 0.238, 0, P.woodDeck, 0, pitch, 0, 0);
  for (const sx of [-0.265, 0.265]) {
    f.box(0.07, 0.028, 1.20, sx, 0.242, 0, P.steelDark, 2, pitch, 0, 0);
    f.box(0.032, 0.029, 1.18, sx * 0.72, 0.243, 0, P.goldBright, 0, pitch, 0, 0);
  }
  // Target hole + trim ring
  f.cyl(0.088, 0.088, 0.03, 0, 0.305, -0.35, P.gold, 0, pitch, 0, 0, 12);
  f.cyl(0.072, 0.072, 0.034, 0, 0.307, -0.35, '#13161a', 0, pitch, 0, 0, 12);
  // Tossed Purdue Gold & Black bean bags on board & nearby grass
  const bagColA = seed % 2 === 0 ? P.goldBright : P.steelDark;
  const bagColB = seed % 2 === 0 ? P.steelDark : P.goldBright;
  f.box(0.14, 0.032, 0.14, 0.08 * (seed % 2 ? 1 : -1), 0.265, 0.12, bagColA, 0, pitch, 0.4, 0);
  f.box(0.14, 0.032, 0.14, -0.44, 0.02, 0.32, bagColB, 0, 0, -0.35, 0);
}

function addLowPolyBike(f, lx, ly, lz, yaw, frameColor) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const pt = (bx, by, bz) => [lx + bx * c + bz * s, ly + by, lz - bx * s + bz * c];
  // Two slender wheels (front + rear)
  for (const wz of [-0.52, 0.52]) {
    const [wx, wy, wzz] = pt(0, 0.34, wz);
    f.cyl(0.32, 0.32, 0.055, wx, wy, wzz, P.tireBlack, 2, 0, yaw, Math.PI / 2, 10);
    f.cyl(0.24, 0.24, 0.062, wx, wy, wzz, P.steelSilver, 0, 0, yaw, Math.PI / 2, 8);
  }
  // Diamond frame tubes
  const [fx, fy, fz] = pt(0, 0.62, 0);
  f.box(0.045, 0.05, 0.72, fx, fy, fz, frameColor, 0, -0.10, yaw, 0);
  const [dx, dy, dz] = pt(0, 0.48, 0.05);
  f.box(0.045, 0.05, 0.76, dx, dy, dz, frameColor, 0, 0.52, yaw, 0);
  const [sx, sy, sz] = pt(0, 0.58, -0.22);
  f.box(0.045, 0.52, 0.045, sx, sy, sz, frameColor, 0, -0.22, yaw, 0);
  const [hx, hy, hz] = pt(0, 0.66, 0.38);
  f.box(0.045, 0.58, 0.045, hx, hy, hz, frameColor, 0, -0.22, yaw, 0);
  // Handlebars & saddle
  const [bx, by, bz] = pt(0, 0.94, 0.32);
  f.box(0.54, 0.036, 0.04, bx, by, bz, P.steelDark, 2, 0, yaw, 0);
  const [sdx, sdy, sdz] = pt(0, 0.85, -0.26);
  f.box(0.13, 0.05, 0.24, sdx, sdy, sdz, P.tireBlack, 2, 0, yaw, 0);
}

function addBikeRackLoops(sb, gb, x, y, z, yaw = 0, loops = 4, bikeCount = 2, seed = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const spacing = 0.82;
  const span = (loops - 1) * spacing;
  // Base concrete/steel mounting rail
  f.box(span + 0.50, 0.14, 0.62, 0, -0.04, 0, P.concrete, 4);
  for (let i = 0; i < loops; i++) {
    const lx = -span * 0.5 + i * spacing;
    // Inverted-U black steel bike rack hoop
    f.cyl(0.026, 0.026, 0.82, lx, 0.41, -0.24, P.steelDark, 2, 0, 0, 0, 6);
    f.cyl(0.026, 0.026, 0.82, lx, 0.41, 0.24, P.steelDark, 2, 0, 0, 0, 6);
    f.box(0.052, 0.052, 0.52, lx, 0.82, 0, P.steelDark, 2);
  }
  for (let b = 0; b < bikeCount && b < loops; b++) {
    const idx = (b * 2 + seed) % loops;
    const lx = -span * 0.5 + idx * spacing + 0.24;
    const bikeYaw = ((b + seed) % 2 === 0 ? 0.12 : Math.PI - 0.14);
    const col = BIKE_COLORS[(b + seed * 3) % BIKE_COLORS.length];
    addLowPolyBike(f, lx, 0.02, 0.05, bikeYaw, col);
  }
}

function addCoveredBikeShelter(sb, gb, x, y, z, yaw = 0, seed = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const w = 6.0;
  const d = 2.4;
  // Brushed concrete pad descending cleanly below grade
  f.box(w + 0.55, 0.34, d + 0.55, 0, -0.13, 0, P.concrete, 4);

  // 4 powder-coated dark steel corner columns + base flanges + diagonal braces
  const postXs = [-w * 0.46, w * 0.46];
  for (const px of postXs) {
    // Front taller post (2.42m), rear lower post (2.14m) for sloped drainage roof
    f.box(0.11, 2.42, 0.11, px, 1.21, d * 0.40, P.steelDark, 2);
    f.box(0.11, 2.14, 0.11, px, 1.07, -d * 0.40, P.steelDark, 2);
    f.box(0.24, 0.06, 0.24, px, 0.06, d * 0.40, P.steelMid, 2);
    f.box(0.24, 0.06, 0.24, px, 0.06, -d * 0.40, P.steelMid, 2);
    // Side tie beam + upper diagonal brace
    f.box(0.08, 0.10, d * 0.86, px, 2.24, 0, P.steelDark, 2, 0.14, 0, 0);
  }
  // Longitudinal purlins
  f.box(w + 0.10, 0.10, 0.10, 0, 2.38, d * 0.40, P.steelDark, 2);
  f.box(w + 0.10, 0.10, 0.10, 0, 2.12, -d * 0.40, P.steelDark, 2);
  // Rear lower windscreen horizontal steel rail & tinted polycarbonate strip
  f.box(w * 0.90, 0.96, 0.04, 0, 1.48, -d * 0.40, P.glassTint, 6);
  f.box(w * 0.92, 0.06, 0.07, 0, 1.98, -d * 0.40, P.steelDark, 2);
  f.box(w * 0.92, 0.06, 0.07, 0, 0.98, -d * 0.40, P.steelDark, 2);

  // Sloped standing-seam canopy roof + Old Gold front fascia strip + warm under-canopy LED bar
  const roofPitch = 0.14;
  f.box(w + 0.46, 0.09, d + 0.34, 0, 2.34, 0.02, P.roofSlate, 2, roofPitch, 0, 0);
  f.box(w + 0.48, 0.065, 0.07, 0, 2.50, d * 0.56, P.gold, 0);
  f.glowBox(w * 0.72, 0.035, 0.10, 0, 2.25, 0.06, P.glowLed, roofPitch, 0, 0);

  // 6 black steel inverted-U bike rack loops + 5 colorful parked student bikes
  const loops = 6;
  const spacing = 0.86;
  const span = (loops - 1) * spacing;
  for (let i = 0; i < loops; i++) {
    const lx = -span * 0.5 + i * spacing;
    f.cyl(0.025, 0.025, 0.80, lx, 0.43, -0.24, P.steelDark, 2, 0, 0, 0, 6);
    f.cyl(0.025, 0.025, 0.80, lx, 0.43, 0.24, P.steelDark, 2, 0, 0, 0, 6);
    f.box(0.05, 0.05, 0.52, lx, 0.83, 0, P.steelDark, 2);
    if (i !== (seed % loops)) {
      const bikeYaw = ((i + seed) % 2 === 0 ? 0.14 : Math.PI - 0.12);
      addLowPolyBike(f, lx + 0.22, 0.04, 0.12, bikeYaw, BIKE_COLORS[(i + seed * 2) % BIKE_COLORS.length]);
    }
  }
}

function addDualWasteBin(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Concrete plinth base
  f.box(1.16, 0.18, 0.62, 0, -0.05, 0, P.concreteDark, 4);
  // Left bin: Purdue Black trash
  f.box(0.46, 0.88, 0.46, -0.27, 0.48, 0, P.trashBlack, 2);
  f.box(0.50, 0.07, 0.50, -0.27, 0.94, 0, P.steelMid, 2);
  f.box(0.48, 0.045, 0.48, -0.27, 0.80, 0, P.gold, 0);
  // Right bin: Blue campus recycling
  f.box(0.46, 0.88, 0.46, 0.27, 0.48, 0, P.recycleBlue, 0);
  f.box(0.50, 0.07, 0.50, 0.27, 0.94, 0, P.steelMid, 2);
  f.box(0.32, 0.04, 0.08, 0.27, 0.98, 0.14, P.lineWhite, 0);
}

function addBrickPlanter(sb, gb, x, y, z, yaw = 0, w = 2.6, d = 1.15) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Deep footing + Purdue red-brick planter curb + Indiana-limestone coping lip
  f.box(w + 0.08, 0.28, d + 0.08, 0, -0.10, 0, P.concreteDark, 4);
  f.box(w, 0.46, d, 0, 0.23, 0, P.brick, 1);
  f.box(w + 0.10, 0.09, d + 0.10, 0, 0.49, 0, P.limestoneLight, 3);
  // Dark organic mulch bed
  f.box(w - 0.22, 0.06, d - 0.22, 0, 0.50, 0, P.mulch, 0);

  // Layered boxwood shrubs & golden ornamental grass tufts
  const count = Math.max(2, Math.round(w / 0.82));
  for (let i = 0; i < count; i++) {
    const sx = -w * 0.34 + (count > 1 ? (i * w * 0.68) / (count - 1) : 0);
    const col = i % 3 === 0 ? P.shrubA : i % 3 === 1 ? P.shrubB : P.shrubC;
    f.sphere(0.30, sx, 0.68, (i % 2 ? 0.06 : -0.06), col, 0, 1, 1.15, 0.82, 0.95);
    f.sphere(0.22, sx + 0.14, 0.62, 0.12, P.shrubC, 0, 1, 1.0, 0.78, 0.9);
    if (i === Math.floor(count / 2)) {
      // Ornamental golden fountain-grass accent crown
      f.sphere(0.24, sx, 0.86, 0, P.grassGold, 0, 1, 0.85, 1.15, 0.85);
    }
  }
}

function addPurdueGlobeLamp(sb, gb, x, y, z, height = 3.85) {
  const f = makeLocalFrame(sb, gb, x, y, z, 0);
  // Grounded concrete footing + fluted cast-iron base pedestal
  f.cyl(0.20, 0.24, 0.32, 0, -0.10, 0, P.concreteDark, 4, 0, 0, 0, 8);
  f.cyl(0.14, 0.20, 0.72, 0, 0.36, 0, P.steelDark, 2, 0, 0, 0, 8);
  f.cyl(0.16, 0.16, 0.06, 0, 0.72, 0, P.gold, 0, 0, 0, 0, 8);
  // Slender tapered black lamp post
  const shaftH = height - 0.72;
  f.cyl(0.052, 0.085, shaftH, 0, 0.72 + shaftH * 0.5, 0, P.steelDark, 2, 0, 0, 0, 8);
  // Ornate fitter collar + glowing warm milk-glass Purdue acorn globe + bronze finial
  f.cyl(0.12, 0.06, 0.14, 0, height + 0.05, 0, P.bronze, 2, 0, 0, 0, 8);
  f.glowSphere(0.20, 0, height + 0.28, 0, P.glowGlobe, 1, 0.95, 1.18, 0.95);
  f.cyl(0.03, 0.13, 0.12, 0, height + 0.51, 0, P.bronze, 2, 0, 0, 0, 8);
}

function addParkingLotPole(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Chamfered concrete protective bumper pedestal (grounded cleanly below asphalt)
  f.cyl(0.26, 0.30, 0.95, 0, 0.32, 0, P.concrete, 4, 0, 0, 0, 8);
  f.cyl(0.28, 0.28, 0.06, 0, 0.79, 0, P.curbYellow, 0, 0, 0, 0, 8);
  // Matte-dark bronze/steel square light pole (6.4m)
  f.box(0.14, 5.75, 0.14, 0, 3.65, 0, P.steelDark, 2);
  // Twin cross-arm shoebox LED luminaire heads facing into the lot aisles
  f.box(1.38, 0.08, 0.08, 0, 6.48, 0, P.steelDark, 2);
  for (const sx of [-0.66, 0.66]) {
    f.box(0.46, 0.10, 0.28, sx, 6.50, 0, P.steelMid, 2);
    f.glowBox(0.38, 0.03, 0.20, sx, 6.44, 0, P.glowLed);
  }
}

function addParkedStudentCar(sb, gb, x, y, z, yaw = 0, opts = {}) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const color = opts.color ?? '#4a5a6e';
  const isSuv = !!opts.suv;
  const len = isSuv ? 4.42 : 4.28;
  const wid = isSuv ? 1.84 : 1.76;
  const bodyH = isSuv ? 0.64 : 0.54;
  const cabH = isSuv ? 0.58 : 0.48;
  const cabLen = isSuv ? 2.48 : 1.98;
  const cabZ = isSuv ? -0.26 : -0.18;

  // 4 tires + alloy rims touching asphalt cleanly at y = 0
  for (const sx of [-wid * 0.46, wid * 0.46]) {
    for (const sz of [-len * 0.31, len * 0.31]) {
      f.cyl(0.32, 0.32, 0.22, sx, 0.32, sz, P.tireBlack, 2, 0, 0, Math.PI / 2, 10);
      f.cyl(0.19, 0.19, 0.24, sx, 0.32, sz, P.rimSilver, 0, 0, 0, Math.PI / 2, 8);
    }
  }
  // Lower dark rocker skirt & front/rear bumpers
  f.box(wid - 0.04, 0.18, len + 0.06, 0, 0.28, 0, P.steelDark, 2);
  // Sculpted painted main body
  f.box(wid, bodyH, len, 0, 0.34 + bodyH * 0.5, 0, color, 0);
  // Cabin greenhouse + tinted reflective glass (finish = 6)
  const cabBase = 0.34 + bodyH;
  f.box(wid * 0.85, cabH, cabLen, 0, cabBase + cabH * 0.46, cabZ, P.glassTint, 6);
  // Painted roof cap & pillars
  f.box(wid * 0.87, 0.075, cabLen * 0.94, 0, cabBase + cabH - 0.02, cabZ, color, 0);
  if (isSuv) {
    // Low-profile SUV roof rails
    for (const rx of [-wid * 0.34, wid * 0.34]) {
      f.box(0.05, 0.06, cabLen * 0.76, rx, cabBase + cabH + 0.04, cabZ, P.steelDark, 2);
    }
  }
  // Side mirrors
  for (const sx of [-wid * 0.53, wid * 0.53]) {
    f.box(0.14, 0.10, 0.14, sx, cabBase + 0.08, cabZ + cabLen * 0.42, color, 0);
  }
  // Subtle emissive headlights (+Z) & taillights (-Z)
  for (const sx of [-wid * 0.34, wid * 0.34]) {
    f.glowBox(0.30, 0.12, 0.04, sx, 0.34 + bodyH * 0.55, len * 0.505, P.glowHeadlight);
    f.glowBox(0.32, 0.12, 0.04, sx, 0.34 + bodyH * 0.55, -len * 0.505, P.glowTaillight);
  }
}

function addTransitShelter(sb, gb, signPlacements, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const w = 4.40;
  const d = 1.65;
  const h = 2.52;

  // Brushed concrete waiting pad (5.1m x 2.35m) with deep skirt so flush with lawn & sidewalk
  f.box(w + 0.72, 0.38, d + 0.70, 0, -0.15, 0.08, P.concrete, 4);
  // Tactile yellow curb-edge warning strip along front edge of pad
  f.box(w + 0.40, 0.02, 0.24, 0, 0.045, d * 0.5 + 0.22, P.curbYellow, 0);

  // Matte-black steel structural frame (4 rear posts, 2 front wing posts)
  for (const px of [-w * 0.48, -w * 0.16, w * 0.16, w * 0.48]) {
    f.box(0.095, h, 0.095, px, h * 0.5, -d * 0.45, P.steelDark, 2);
  }
  for (const px of [-w * 0.48, w * 0.48]) {
    f.box(0.095, h, 0.095, px, h * 0.5, d * 0.42, P.steelDark, 2);
    // Side roof cantilevered rafters
    f.box(0.085, 0.11, d + 0.26, px, h - 0.04, 0.04, P.steelDark, 2);
    // Tinted glass side wind-screen panels (finish = 6) + mid transom rail
    f.box(0.036, 1.92, d * 0.80, px, 1.24, -0.02, P.glassTint, 6);
    f.box(0.06, 0.055, d * 0.84, px, 1.08, -0.02, P.steelDark, 2);
  }
  // Rear tinted glass wind-screen panels (3 bays) + top/bottom/mid black mullions
  for (let i = -1; i <= 1; i++) {
    f.box(w * 0.30, 1.92, 0.036, i * w * 0.32, 1.24, -d * 0.45, P.glassTint, 6);
  }
  f.box(w, 0.075, 0.09, 0, 0.24, -d * 0.45, P.steelDark, 2);
  f.box(w, 0.055, 0.07, 0, 1.08, -d * 0.45, P.steelDark, 2);
  f.box(w, 0.09, 0.10, 0, h - 0.06, -d * 0.45, P.steelDark, 2);

  // Cantilevered dark-slate roof canopy + Old Gold fascia trim + illuminated front header box
  f.box(w + 0.46, 0.11, d + 0.42, 0, h + 0.04, 0.08, P.roofSlate, 2);
  f.box(w + 0.48, 0.05, d + 0.44, 0, h + 0.115, 0.08, P.gold, 0);
  // Front illuminated transit header lightbox casing (faces +Z toward West Stadium Ave)
  f.box(4.12, 0.48, 0.14, 0, h - 0.14, d * 0.48, P.steelDark, 2);
  f.box(4.16, 0.04, 0.16, 0, h + 0.11, d * 0.48, P.goldBright, 0);
  // Warm under-canopy ceiling LED strip
  f.glowBox(3.60, 0.035, 0.14, 0, h - 0.04, -0.05, P.glowLed);

  // Interior warm-cedar & black-steel transit bench + Purdue route map display board
  for (const bx of [-1.25, 0, 1.25]) {
    f.box(0.06, 0.46, 0.42, bx, 0.23, -0.34, P.steelDark, 2);
  }
  f.box(2.90, 0.055, 0.44, 0, 0.47, -0.34, P.cedar, 0);
  f.box(2.90, 0.24, 0.045, 0, 0.72, -0.54, P.cedar, 0, -0.10, 0, 0);
  // Route map case on inside-right side panel
  f.box(0.07, 0.92, 0.68, w * 0.44, 1.48, -0.02, P.steelDark, 2);
  f.glowBox(0.02, 0.78, 0.56, w * 0.40, 1.48, -0.02, '#e6eef5');

  // Matching CityBus route stop pole right beside the west side of the pad
  const poleX = -w * 0.5 - 0.65;
  f.cyl(0.032, 0.032, 2.55, poleX, 1.25, d * 0.35, P.steelDark, 2, 0, 0, 0, 8);
  f.box(0.42, 0.56, 0.04, poleX, 2.26, d * 0.35, P.gold, 0);
  f.box(0.36, 0.20, 0.048, poleX, 2.38, d * 0.35, P.steelDark, 2);

  // Register front illuminated header canvas sign placement
  const [sx, sy, sz] = f.worldPt(0, h - 0.14, d * 0.48 + 0.082);
  signPlacements.push({ x: sx, y: sy, z: sz, w: 3.96, h: 0.40, yaw });
}

// ============================================================================
// MAIN BUILDER EXPORT
// ============================================================================

export function buildWileyTarkAndNorthStadium(scene, world, material) {
  const sb = makeStaticBatch();
  const gb = makeGlowBatch();

  const gAt = (x, z) => {
    const y = world?.ground ? world.ground(x, z) : 0;
    return Number.isFinite(y) ? y : 0;
  };

  const courtyardSignPlacements = [];
  const transitSignPlacements = [];

  // ==========================================================================
  // 1. WILEY HALL (12647701) <-> TARKINGTON HALL (12647702) COURTYARD & LOT
  // ==========================================================================

  // 1A. Inner Courtyard Lawn Bench along parking-lot edge (leaving central lawn open grass)
  addCampusBench(sb, gb, -601.8, gAt(-601.8, -158.5), -158.5, -Math.PI * 0.5);

  // 1B. Wiley-Tarkington Courtyard Gateway Piers & Monument Sign Wall
  // West Front Gateway right at AREA#602 paved bay facing N Martin Jischke Dr (-648.0, -159.4)
  {
    const wy = gAt(-648.0, -159.4) + GRASS_CONTAINED_Y;
    addBrickPier(sb, gb, -648.0, gAt(-648.0, -162.2) + GRASS_CONTAINED_Y, -162.2, 0, {
      width: 0.78, height: 1.82, lantern: true,
    });
    addBrickPier(sb, gb, -648.0, gAt(-648.0, -156.6) + GRASS_CONTAINED_Y, -156.6, 0, {
      width: 0.78, height: 1.82, lantern: true,
    });
    // Low connecting brick & Indiana-limestone monument sign wall (runs N-S between piers)
    const mf = makeLocalFrame(sb, gb, -648.0, wy, -159.4, 0);
    mf.box(0.56, 0.34, 4.95, 0, -0.14, 0, P.concreteDark, 4);
    mf.box(0.52, 0.24, 4.90, 0, 0.12, 0, P.limestone, 3);
    mf.box(0.44, 0.94, 4.82, 0, 0.71, 0, P.brick, 1);
    mf.box(0.58, 0.12, 4.96, 0, 1.24, 0, P.limestoneLight, 3);
    // Dark bronze plaque framing surround on west (-X) & east (+X) faces
    mf.box(0.49, 0.70, 2.74, 0, 0.78, 0, P.bronze, 2);
    courtyardSignPlacements.push(
      { x: -648.0 - 0.255, y: wy + 0.78, z: -159.4, w: 2.60, h: 0.58, yaw: -Math.PI * 0.5 },
      { x: -648.0 + 0.255, y: wy + 0.78, z: -159.4, w: 2.60, h: 0.58, yaw: Math.PI * 0.5 },
    );
  }
  // East Courtyard Portal Piers framing the east entry off Tarkington Drive
  addBrickPier(sb, gb, -538.5, gAt(-538.5, -163.2), -163.2, 0, { width: 0.76, height: 1.76, lantern: true });
  addBrickPier(sb, gb, -538.5, gAt(-538.5, -154.8), -154.8, 0, { width: 0.76, height: 1.76, lantern: true });

  // 1C. Two Covered Bike-Rack Shelters with Colorful Parked Student Bikes
  addCoveredBikeShelter(sb, gb, -608.0, gAt(-608.0, -135.5), -135.5, 0, 1);
  addCoveredBikeShelter(sb, gb, -549.0, gAt(-549.0, -152.6), -152.6, Math.PI, 4);

  // 1D. Purdue Old Gold & Black Picnic Tables (6 tables across inner & east courtyard pockets)
  const picnicSpecs = [
    [-611.5, -182.0, 0.08],
    [-611.5, -177.5, -0.06],
    [-541.5, -166.2, 0.12],
    [-542.0, -152.2, -0.10],
    [-563.5, -142.0, Math.PI * 0.5 + 0.05],
    [-564.5, -177.0, Math.PI * 0.5 - 0.06],
  ];
  for (const [px, pz, pyaw] of picnicSpecs) {
    addPicnicTable(sb, gb, px, gAt(px, pz), pz, pyaw);
  }

  // 1E. Two Regulation Purdue Cornhole Courts (4 boards + bean bags)
  // East Courtyard Tarkington Lawn Cornhole Court (E-W facing each other)
  addCornholeBoard(sb, gb, -555.5, gAt(-555.5, -165.6), -165.6, Math.PI * 0.5, 0);
  addCornholeBoard(sb, gb, -546.0, gAt(-546.0, -165.6), -165.6, -Math.PI * 0.5, 1);
  // Inner Courtyard North Lawn Cornhole Court (N-S facing each other)
  addCornholeBoard(sb, gb, -605.0, gAt(-605.0, -176.5), -176.5, Math.PI, 2);
  addCornholeBoard(sb, gb, -605.0, gAt(-605.0, -185.5), -185.5, 0, 3);

  // 1F. Two Outdoor Hangout Adirondack Chair Clusters (8 chairs + 2 limestone tables)
  addAdirondackCircle(sb, gb, gAt, GRASS_CONTAINED_Y, -644.2, -161.2, 1.85, 0.20);
  addAdirondackCircle(sb, gb, gAt, 0, -557.2, -153.2, 1.85, 0.55);

  // 1G. Courtyard Walkway Benches, Bronze Globe Lamps & Dual Waste/Recycling Bins
  const courtyardBenches = [
    [-646.5, -163.4, GRASS_CONTAINED_Y, Math.PI * 0.5],
    [-646.5, -155.4, GRASS_CONTAINED_Y, Math.PI * 0.5],
    [-602.5, -172.0, 0, -Math.PI * 0.5],
    [-602.5, -145.5, 0, -Math.PI * 0.5],
    [-541.5, -163.4, 0, 0],
    [-541.5, -155.0, 0, Math.PI],
  ];
  for (const [bx, bz, yOff, byaw] of courtyardBenches) {
    addCampusBench(sb, gb, bx, gAt(bx, bz) + yOff, bz, byaw);
  }

  // Warm courtyard globe lamps illuminating walkways & lawn edges at night
  const courtyardLamps = [
    [-602.2, -167.2, 0],
    [-602.2, -149.8, 0],
    [-554.0, -163.0, 0],
    [-554.0, -155.2, 0],
  ];
  for (const [lx, lz, yOff] of courtyardLamps) {
    addPurdueGlobeLamp(sb, gb, lx, gAt(lx, lz) + yOff, lz, 3.65);
  }

  addDualWasteBin(sb, gb, -646.8, gAt(-646.8, -163.6) + GRASS_CONTAINED_Y, -163.6, -Math.PI * 0.5);
  addDualWasteBin(sb, gb, -601.8, gAt(-601.8, -155.2), -155.2, -Math.PI * 0.5);
  addDualWasteBin(sb, gb, -539.5, gAt(-539.5, -164.0), -164.0, 0);

  // 1H. Lived-In Wiley-Tark Parking Court Polish (AREA#470: x=-599.2..-571.1, z=-190.7..-128.7)
  // Concrete perimeter wheel-stop edge curbs cleanly broken at both drive lanes (x=-585.5, z=-159.0)
  const lotCurbSegments = [
    // West edge (x ~ -599.0): south half & north half, broken around z=-159
    [-599.15, -129.4, -598.85, -154.6],
    [-598.70, -163.4, -598.48, -190.2],
    // East edge (x ~ -571.5): south half & north half, broken around z=-159
    [-571.85, -129.2, -571.55, -154.6],
    [-571.40, -163.4, -571.15, -190.0],
    // North edge (z ~ -190.5): west & east of center N-S drive lane x=-585.5
    [-598.48, -190.55, -589.2, -190.45],
    [-581.8, -190.38, -571.15, -190.28],
    // South edge (z ~ -128.9): west & east of center N-S drive lane x=-585.5
    [-599.15, -128.98, -589.2, -128.88],
    [-581.8, -128.80, -571.85, -128.72],
  ];
  for (const [ax, az, bx, bz] of lotCurbSegments) {
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(-(bz - az), bx - ax);
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    const f = makeLocalFrame(sb, gb, mx, gAt(mx, mz) + LOT_Y, mz, yaw);
    f.box(len, 0.24, 0.24, 0, 0.04, 0, P.concrete, 4);
    f.box(len + 0.02, 0.04, 0.26, 0, 0.16, 0, P.limestoneLight, 3);
  }
  // Crisp yellow painted drive-lane entry edge markers at all 4 lot mouth corners
  const entryMarkers = [
    [-598.78, -155.6, Math.PI * 0.5],
    [-598.72, -162.4, Math.PI * 0.5],
    [-571.48, -155.6, Math.PI * 0.5],
    [-571.42, -162.4, Math.PI * 0.5],
    [-589.4, -190.45, 0],
    [-581.6, -190.38, 0],
    [-589.4, -128.88, 0],
    [-581.6, -128.80, 0],
  ];
  for (const [mx, mz, myaw] of entryMarkers) {
    const f = makeLocalFrame(sb, gb, mx, gAt(mx, mz) + LOT_Y, mz, myaw);
    f.box(1.50, 0.045, 0.28, 0, 0.165, 0, P.curbYellow, 0);
  }

  // 4 Double-head architectural LED parking lot light poles in verified clear drive-shoulder corners
  const lotPoles = [
    [-598.4, -155.2, Math.PI * 0.5],
    [-598.2, -162.8, Math.PI * 0.5],
    [-572.2, -155.2, Math.PI * 0.5],
    [-572.0, -162.8, Math.PI * 0.5],
  ];
  for (const [lx, lz, lyaw] of lotPoles) {
    addParkingLotPole(sb, gb, lx, gAt(lx, lz) + LOT_Y, lz, lyaw);
  }

  // 5 Cleanly parked student sedans & SUVs inside 5 verified-EMPTY stalls (zero overlap with parking-lots.js cars or drive lanes!)
  const parkedCars = [
    { x: -595.95, z: -142.02, yaw: Math.PI * 0.5 + 0.03, color: '#bfa158', suv: false }, // Boilermaker gold sedan
    { x: -595.71, z: -163.46, yaw: Math.PI * 0.5 - 0.02, color: '#8a2f36', suv: true },  // Deep crimson SUV
    { x: -595.53, z: -179.54, yaw: -Math.PI * 0.5 + 0.02, color: '#2b4360', suv: false }, // Midnight navy sedan
    { x: -574.63, z: -152.50, yaw: -Math.PI * 0.5 - 0.03, color: '#3b5848', suv: true }, // Forest sage SUV
    { x: -574.33, z: -179.30, yaw: Math.PI * 0.5 - 0.02, color: '#cdd3d9', suv: false }, // Pearl silver sedan
  ];
  for (const car of parkedCars) {
    addParkedStudentCar(sb, gb, car.x, gAt(car.x, car.z) + LOT_Y, car.z, car.yaw, car);
  }

  // ==========================================================================
  // 2. NORTH OF WEST STADIUM AVENUE BOULEVARD POLISH (x=-632..+115)
  // ==========================================================================

  // 2A. Purdue Red-Brick & Indiana-Limestone Campus Knee-Walls with Topped Monument Piers
  // Owen Hall & Ford Dining Court South Lawn (z = -327.2, broken cleanly at Owen axial portal & walkways)
  addKneeWallSpan(sb, gb, gAt, GRASS_CONTAINED_Y, -632.0, -327.2, -592.0, -327.2,
    [-632.0, -612.0, -592.0], new Set([-632.0, -592.0]));
  addKneeWallSpan(sb, gb, gAt, GRASS_CONTAINED_Y, -578.0, -327.2, -538.0, -327.2,
    [-578.0, -558.0, -538.0], new Set([-578.0]));
  addKneeWallSpan(sb, gb, gAt, GRASS_CONTAINED_Y, -530.0, -327.2, -506.0, -327.2,
    [-530.0, -518.0, -506.0], new Set([-506.0]));

  // Cary Quadrangle South Lawn (sloped naturally parallel to W Stadium Ave: z(x) = -326.8 + (x + 434) * 0.022)
  const caryZ = (x) => -326.8 + (x + 434.0) * 0.022;
  addKneeWallSpan(sb, gb, gAt, GRASS_CONTAINED_Y, -434.0, caryZ(-434.0), -402.0, caryZ(-402.0),
    [-434.0, -418.0, -402.0], new Set([-434.0]));
  addKneeWallSpan(sb, gb, gAt, GRASS_CONTAINED_Y, -394.0, caryZ(-394.0), -362.0, caryZ(-362.0),
    [-394.0, -378.0, -362.0], new Set([-362.0]));
  addKneeWallSpan(sb, gb, gAt, GRASS_CONTAINED_Y, -343.0, caryZ(-343.0), -314.0, caryZ(-314.0),
    [-343.0, -328.5, -314.0], new Set([-343.0]));
  addKneeWallSpan(sb, gb, gAt, GRASS_CONTAINED_Y, -306.0, caryZ(-306.0), -272.0, caryZ(-272.0),
    [-306.0, -289.0, -272.0], new Set([-272.0]));

  // 2B. Two Illuminated CityBus / Purdue Transit Shelters ("STADIUM AVE · PURDUE TRANSIT")
  // Shelter 1: Owen Hall / Ford Dining Court Stop
  addTransitShelter(sb, gb, transitSignPlacements, -516.0, gAt(-516.0, -324.2) + GRASS_CONTAINED_Y, -324.2, 0.005);
  // Shelter 2: Cary Quad South / Mackey Arena Stop
  addTransitShelter(sb, gb, transitSignPlacements, -268.0, gAt(-268.0, -318.6) + GRASS_CONTAINED_Y, -318.6, 0.022);

  // 2C. North Stadium Ave Boulevard Furniture: Benches, Planters, Bike Racks, Dual Bins & Vintage Globe Lamps
  // Benches (facing south +Z toward Stadium Ave promenade)
  const blvdBenches = [
    [-590.0, -323.8, GRASS_CONTAINED_Y, 0.0],
    [-580.0, -323.8, GRASS_CONTAINED_Y, 0.0],
    [-416.0, -323.6, GRASS_CONTAINED_Y, 0.022],
    [-359.5, -323.4, GRASS_CONTAINED_Y, 0.022],
    [-345.5, -323.0, GRASS_CONTAINED_Y, 0.022],
    [-216.0, -318.2, GRASS_CONTAINED_Y, 0.02],
    [-154.0, -317.8, GRASS_CONTAINED_Y, 0.02],
    [35.0, -316.6, SIDEWALK_Y, 0.02],
    [57.5, -316.5, SIDEWALK_Y, 0.02],
    [73.8, -316.5, SIDEWALK_Y, 0.02],
    [101.5, -315.6, SIDEWALK_Y, 0.0],
  ];
  for (const [bx, bz, yOff, byaw] of blvdBenches) {
    addCampusBench(sb, gb, bx, gAt(bx, bz) + yOff, bz, byaw);
  }

  // Brick-trimmed ornamental planter beds with boxwoods & golden grasses
  const blvdPlanters = [
    [-595.0, -324.2, GRASS_CONTAINED_Y, 0.0, 2.8, 1.15],
    [-575.0, -324.2, GRASS_CONTAINED_Y, 0.0, 2.8, 1.15],
    [-363.5, -323.8, GRASS_CONTAINED_Y, 0.022, 2.8, 1.15],
    [-341.5, -323.2, GRASS_CONTAINED_Y, 0.022, 2.8, 1.15],
    [-196.5, -319.2, GRASS_CONTAINED_Y, 0.02, 2.8, 1.15],
    [-178.5, -317.8, GRASS_CONTAINED_Y, 0.02, 2.6, 1.15],
    [31.2, -316.6, SIDEWALK_Y, 0.02, 2.1, 0.88],
    [61.0, -316.5, SIDEWALK_Y, 0.02, 2.2, 0.92],
    [106.5, -315.6, SIDEWALK_Y, 0.0, 2.4, 0.95],
  ];
  for (const [px, pz, yOff, pyaw, pw, pd] of blvdPlanters) {
    addBrickPlanter(sb, gb, px, gAt(px, pz) + yOff, pz, pyaw, pw, pd);
  }

  // Black steel inverted-U bike racks along North Stadium Ave
  const blvdBikeRacks = [
    [-504.5, -324.0, GRASS_CONTAINED_Y, 0.0, 4, 2, 1],
    [-397.0, -325.2, GRASS_CONTAINED_Y, 0.022, 4, 3, 2],
    [-310.0, -323.0, GRASS_CONTAINED_Y, 0.022, 4, 2, 3],
    [-168.0, -318.5, GRASS_CONTAINED_Y, 0.02, 4, 2, 4],
    [39.2, -316.6, SIDEWALK_Y, 0.02, 3, 2, 5],
    [112.0, -315.6, SIDEWALK_Y, 0.0, 3, 1, 6],
  ];
  for (const [rx, rz, yOff, ryaw, loops, bikes, seed] of blvdBikeRacks) {
    addBikeRackLoops(sb, gb, rx, gAt(rx, rz) + yOff, rz, ryaw, loops, bikes, seed);
  }

  // Dual trash & recycling bins along North Stadium Ave
  const blvdBins = [
    [-588.2, -323.8, GRASS_CONTAINED_Y, 0.0],
    [-512.8, -324.2, GRASS_CONTAINED_Y, 0.0],
    [-343.2, -323.0, GRASS_CONTAINED_Y, 0.022],
    [-264.8, -318.6, GRASS_CONTAINED_Y, 0.022],
    [-176.2, -317.6, GRASS_CONTAINED_Y, 0.02],
    [41.6, -316.6, SIDEWALK_Y, 0.02],
    [63.0, -316.5, SIDEWALK_Y, 0.02],
    [108.8, -315.6, SIDEWALK_Y, 0.0],
  ];
  for (const [bx, bz, yOff, byaw] of blvdBins) {
    addDualWasteBin(sb, gb, bx, gAt(bx, bz) + yOff, bz, byaw);
  }

  // Warm Vintage Purdue Globe Streetlamps along Cary Quad South, Lambert & East of Northwestern Ave
  const blvdLamps = [
    [-428.0, -322.5, GRASS_CONTAINED_Y],
    [-404.0, -322.4, GRASS_CONTAINED_Y],
    [-383.0, -322.2, GRASS_CONTAINED_Y],
    [-359.5, -321.5, GRASS_CONTAINED_Y],
    [-345.5, -321.2, GRASS_CONTAINED_Y],
    [-324.0, -320.8, GRASS_CONTAINED_Y],
    [-298.0, -320.2, GRASS_CONTAINED_Y],
    [-274.0, -319.6, GRASS_CONTAINED_Y],
    [-222.0, -317.8, GRASS_CONTAINED_Y],
    [-196.0, -316.8, GRASS_CONTAINED_Y],
    [-169.0, -316.6, GRASS_CONTAINED_Y],
    [-142.0, -317.4, GRASS_CONTAINED_Y],
    [32.8, -316.5, SIDEWALK_Y],
    [55.0, -316.2, SIDEWALK_Y],
    [75.0, -316.2, SIDEWALK_Y],
    [99.0, -315.4, SIDEWALK_Y],
    [114.5, -315.4, SIDEWALK_Y],
  ];
  for (const [lx, lz, yOff] of blvdLamps) {
    addPurdueGlobeLamp(sb, gb, lx, gAt(lx, lz) + yOff, lz, 3.90);
  }

  // ==========================================================================
  // MERGE INTO 1 STATIC FINISH MESH + 1 EMISSIVE GLOW MESH + 2 CANVAS SIGNS
  // ==========================================================================
  const root = new T.Group();
  root.name = 'Wiley-Tarkington Courtyard & North Stadium Ave';
  const disposables = [];

  let ownedStaticMat = false;
  const staticMat = material || (() => {
    ownedStaticMat = true;
    return new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  })();
  if (ownedStaticMat) disposables.push(staticMat);

  if (sb.parts.length) {
    const staticGeo = mergeGeometries(sb.parts, false);
    for (const g of sb.parts) g.dispose();
    if (staticGeo) {
      staticGeo.computeBoundingSphere();
      const staticMesh = new T.Mesh(staticGeo, staticMat);
      staticMesh.name = 'wiley-tark-stadium-static';
      staticMesh.castShadow = true;
      staticMesh.receiveShadow = true;
      staticMesh.matrixAutoUpdate = false;
      staticMesh.updateMatrix();
      root.add(staticMesh);
      disposables.push(staticGeo);
    }
  }

  const dayGlowColor = new T.Color('#c8c0b0');
  const nightGlowColor = new T.Color('#ffffff');
  const glowMat = new T.MeshBasicMaterial({
    vertexColors: true,
    color: new T.Color('#ece4d4'),
  });
  disposables.push(glowMat);

  if (gb.parts.length) {
    const glowGeo = mergeGeometries(gb.parts, false);
    for (const g of gb.parts) g.dispose();
    if (glowGeo) {
      glowGeo.computeBoundingSphere();
      const glowMesh = new T.Mesh(glowGeo, glowMat);
      glowMesh.name = 'wiley-tark-stadium-glow';
      glowMesh.castShadow = false;
      glowMesh.receiveShadow = false;
      glowMesh.matrixAutoUpdate = false;
      glowMesh.updateMatrix();
      root.add(glowMesh);
      disposables.push(glowGeo);
    }
  }

  // Sign 1: Wiley · Tarkington Courtyard Monument Plaque
  const courtyardSign = createCanvasSignMesh(
    'wiley-tark-courtyard-plaque',
    1024,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#1d2025';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#cfb16a';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.strokeStyle = '#7e693b';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, w - 48, h - 48);

      ctx.fillStyle = '#f4ebd4';
      ctx.font = '700 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('WILEY · TARKINGTON COURTYARD', w * 0.5, h * 0.43, w * 0.88);

      ctx.fillStyle = '#d4b46a';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('PURDUE UNIVERSITY RESIDENCES  ·  WEST CAMPUS REC QUAD', w * 0.5, h * 0.75, w * 0.88);
    },
    courtyardSignPlacements,
    { emissive: '#fff0cc', emissiveIntensity: 0.12 }
  );
  if (courtyardSign) {
    root.add(courtyardSign.mesh);
    disposables.push(courtyardSign.geo, courtyardSign.mat, courtyardSign.tex);
  }

  // Sign 2: Stadium Ave · Purdue Transit Illuminated CityBus Header (shared by both shelters)
  const transitSign = createCanvasSignMesh(
    'stadium-ave-transit-headers',
    1024,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#181c22';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cfb16a';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 10, w, 10);

      // Left CityBus route pill badge
      ctx.fillStyle = '#cfb16a';
      ctx.fillRect(26, 26, 152, 76);
      ctx.fillStyle = '#181c22';
      ctx.font = '800 32px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CITYBUS', 102, 65);

      ctx.fillStyle = '#fbf5e6';
      ctx.font = '800 42px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STADIUM AVE · PURDUE TRANSIT', w * 0.57, h * 0.52);
    },
    transitSignPlacements,
    { emissive: '#fff5df', emissiveIntensity: 0.42 }
  );
  if (transitSign) {
    root.add(transitSign.mesh);
    disposables.push(transitSign.geo, transitSign.mat, transitSign.tex);
  }

  root.matrixAutoUpdate = false;
  root.updateMatrix();
  scene.add(root);

  const zoneAnchors = [
    [-586, -160],
    [-360, -322],
    [45, -318],
  ];

  function update(cameraOrEvening = 0, tier = 1, evening) {
    if (cameraOrEvening && typeof cameraOrEvening === 'object' && cameraOrEvening.position) {
      const { x, z } = cameraOrEvening.position;
      const maxDist = tier === 0 ? 220 : tier === 1 ? 280 : 380;
      const maxDist2 = maxDist * maxDist;
      let vis = false;
      for (let i = 0; i < zoneAnchors.length; i++) {
        const dx = x - zoneAnchors[i][0];
        const dz = z - zoneAnchors[i][1];
        if (dx * dx + dz * dz < maxDist2) {
          vis = true;
          break;
        }
      }
      root.visible = vis;
    }
    const evArg = typeof evening === 'number' ? evening : cameraOrEvening;
    const raw = typeof evArg === 'number' ? evArg : (evArg?.value ?? world.evening?.value ?? 0);
    const e = Math.max(0, Math.min(1, Number.isFinite(raw) ? raw : 0));
    glowMat.color.copy(dayGlowColor).lerp(nightGlowColor, e);
    if (courtyardSign) courtyardSign.mat.emissiveIntensity = 0.08 + e * 0.34;
    if (transitSign) transitSign.mat.emissiveIntensity = 0.24 + e * 0.68;
  }

  function dispose() {
    scene.remove(root);
    for (const d of disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    disposables.length = 0;
  }

  return { update, dispose };
}
