import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  MYERS_SPAN,
  MYERS_OVERPASS,
  COLUMBIA_SPAN,
  SOUTH_SPAN,
  HARRISON_SPAN,
  sampleBridgeSpan,
  spanDeckY,
} from './east-bridges.js';

// Wabash Riverfront & Bridges architectural landmarks (West Lafayette / Lafayette):
// - John T. Myers Pedestrian Bridge (1914 historic concrete-arch bridge + catenary string lights, banners & Riehle Plaza amphitheater)
// - Harrison Street Bridge (Old US-231), Columbia Street Bridge & South/State Street Bridge (limestone cutwaters, railings, evening uplights)
// - Purdue Crew Boathouse (283273616) + Wabash River floating rowing dock & moored Purdue racing shells
// - Tapawingo Park & Riverside Skating Center (547374963) + oval skating rink with café lights, 8 animated skaters, picnic pavilion & monument

export const PURDUE_CREW_ID = 283273616;
export const SKATING_CENTER_ID = 547374963;

export const riverfrontIds = [PURDUE_CREW_ID, SKATING_CENTER_ID];

export const riverfrontHeights = {
  [PURDUE_CREW_ID]: 11.2,
  [SKATING_CENTER_ID]: 7.2,
};

// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const riverfrontLandmarks = [
  [
    'Myers Pedestrian Bridge',
    'John T. Meyers Pedestrian Bridge',
    1338.0,
    990.0,
    [1246.0, 945.5, 0.04],
    'Tapawingo Park · Wabash River',
    [1264.0, 954.0],
    [1365.0, 1002.0],
  ],
  [
    'Purdue Crew Boathouse',
    'Purdue Crew',
    1335.0,
    614.0,
    [1368.0, 628.0, 0.06],
    '220 N. River Rd. · Wabash River',
    [1360.0, 622.0],
    [1338.0, 614.0],
  ],
  [
    'Tapawingo Park',
    'Riverside Skating Center',
    1265.0,
    880.0,
    [1244.0, 916.0, 0.05],
    '100 Tapawingo Dr.',
    [1252.0, 902.0],
    [1270.0, 872.0],
  ],
];

const P = {
  concrete: '#b8b3a8',
  concreteLight: '#ccc7bc',
  concreteDark: '#87837a',
  concretePier: '#9a958b',
  limestone: '#d7ceb9',
  limestoneLight: '#e3dbc8',
  stoneDark: '#a99f8c',
  brick: '#8d4c3e',
  brickDeep: '#723a2f',
  stucco: '#d9d2c3',
  roofBronze: '#3f3b38',
  roofSlate: '#535c63',
  iron: '#242930',
  bronze: '#6b5338',
  steel: '#444b54',
  steelGirder: '#4b555f',
  galvanized: '#9ea6ad',
  chainlink: '#7d848a',
  asphalt: '#4a4d50',
  stripeYellow: '#c9a43d',
  stripeWhite: '#d7d5ce',
  wood: '#7a5739',
  woodDeck: '#8c6947',
  woodDark: '#5b3f28',
  dockFloat: '#3a4046',
  gold: '#cfb991',
  goldBright: '#e3c98a',
  lafayetteBlue: '#274667',
  black: '#1e2126',
  white: '#e7e4dc',
  rinkRed: '#a4352f',
  glassWarm: '#e6b25e',
  glassCool: '#5b7a8e',
  skin: '#e0b998',
  skinWarm: '#c59573',
};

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
  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0, pitch = 0, roll = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    if (roll) g.rotateZ(roll);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0, yaw = 0, tiltX = 0, tiltZ = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (tiltX) g.rotateX(tiltX);
    if (tiltZ) g.rotateZ(tiltZ);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function wire(ax, ay, az, bx, by, bz, thickness, color) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.02) return;
    const horiz = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    const pitchZ = Math.atan2(dy, horiz);
    box(len + 0.02, thickness, thickness, (ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5, color, 0, yaw, 0, pitchZ);
  }
  function extrude(ring, baseY, height, color, finish = 0) {
    if (!ring || ring.length < 3 || height <= 0) return;
    const shape = new T.Shape();
    shape.moveTo(ring[0][0], -ring[0][1]);
    for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i][0], -ring[i][1]);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, baseY, 0);
    add(g, color, finish);
  }
  function build(material, name, castShadow = false) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    merged.computeBoundingSphere();
    const mesh = new T.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { add, box, cyl, wire, extrude, build };
}

function makeGlowMesh(geometries, color, emissive, dayIntensity, nightIntensity, glowList, name) {
  if (!geometries.length) return null;
  const merged = mergeGeometries(geometries, false);
  for (const g of geometries) g.dispose();
  merged.computeBoundingSphere();
  const mat = new T.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: dayIntensity,
    roughness: 0.35,
    metalness: 0.05,
  });
  glowList.push({ mat, day: dayIntensity, night: nightIntensity });
  const mesh = new T.Mesh(merged, mat);
  mesh.name = name;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// Single shared 512x256 canvas atlas packing ALL 4 riverfront signs into 1 texture & 1 material
function createRiverfrontSignAtlas() {
  const entries = [
    { text: 'PURDUE CREW', bg: '#1c1f24', fg: '#dfc68c', border: '#cfb991' },
    { text: 'PURDUE CREW · BOATHOUSE', bg: '#1c1f24', fg: '#dfc68c', border: '#cfb991' },
    { text: 'RIVERSIDE SKATING CENTER', bg: '#232830', fg: '#f4ead8', border: '#cfb991' },
    { text: 'TAPAWINGO PARK · WABASH HERITAGE TRAIL', bg: '#232c26', fg: '#f3ead6', border: '#cfb991' },
  ];
  const W = 512, H = 256, rowH = 64;
  let tex = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    for (let i = 0; i < entries.length; i++) {
      const { text, bg, fg, border } = entries[i];
      const y0 = i * rowH;
      ctx.fillStyle = bg;
      ctx.fillRect(0, y0, W, rowH);
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.strokeRect(4, y0 + 4, W - 8, rowH - 8);
      ctx.fillStyle = fg;
      let fontSize = 32;
      ctx.font = `700 ${fontSize}px "Georgia", "Times New Roman", serif`;
      const maxW = W - 36;
      const measured = ctx.measureText(text).width;
      if (measured > maxW) {
        fontSize = Math.max(14, Math.floor(fontSize * (maxW / measured)));
        ctx.font = `700 ${fontSize}px "Georgia", "Times New Roman", serif`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, W * 0.5, y0 + rowH * 0.52);
    }
    tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
  }
  const mat = new T.MeshStandardMaterial({
    map: tex,
    color: tex ? '#ffffff' : '#2a2e34',
    roughness: 0.42,
    metalness: 0.08,
  });

  function makeSign(slot, widthM, heightM, name, doubleSided = false) {
    const geo = new T.PlaneGeometry(widthM, heightM);
    const pad = 2 / H;
    const vTop = 1 - (slot / entries.length) - pad;
    const vBot = 1 - ((slot + 1) / entries.length) + pad;
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, uv.getY(i) > 0.5 ? vTop : vBot);
    }
    uv.needsUpdate = true;
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    if (doubleSided) {
      const back = new T.Mesh(geo, mat);
      back.rotation.y = Math.PI;
      back.position.z = -0.02;
      mesh.add(back);
    }
    return mesh;
  }

  return { mat, tex, makeSign };
}

function addCatenaryStringLights(m, lampGeos, ax, ay, az, bx, by, bz, sag, bulbCount, bulbRadius = 0.105) {
  const segs = 4;
  let px = ax, py = ay, pz = az;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const nx = ax + (bx - ax) * t;
    const ny = ay + (by - ay) * t - 4 * sag * t * (1 - t);
    const nz = az + (bz - az) * t;
    m.wire(px, py, pz, nx, ny, nz, 0.032, P.iron);
    px = nx;
    py = ny;
    pz = nz;
  }
  for (let i = 1; i <= bulbCount; i++) {
    const t = i / (bulbCount + 1);
    const gx = ax + (bx - ax) * t;
    const gy = ay + (by - ay) * t - 4 * sag * t * (1 - t) - bulbRadius * 0.9;
    const gz = az + (bz - az) * t;
    const bulb = new T.SphereGeometry(bulbRadius, 5, 4);
    bulb.translate(gx, gy, gz);
    lampGeos.push(bulb);
  }
}

// Black vertical-picket / tubular metal safety fencing run between 3D points A and B
function addPicketFenceRun(m, ax, ay, az, bx, by, bz, height = 1.15, picketStep = 0.95, color = P.iron) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const horiz = Math.hypot(dx, dz);
  if (horiz < 0.08) return;
  const segLen = Math.hypot(horiz, dy) + 0.04;
  const yaw = Math.atan2(-dz, dx);
  const slope = Math.atan2(dy, horiz);
  const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5, mz = (az + bz) * 0.5;
  // Top tubular rail, mid rail & bottom rail
  m.box(segLen, 0.065, 0.075, mx, my + height, mz, color, 0, yaw, 0, slope);
  m.box(segLen, 0.045, 0.055, mx, my + height * 0.54, mz, color, 0, yaw, 0, slope);
  m.box(segLen, 0.045, 0.055, mx, my + 0.14, mz, color, 0, yaw, 0, slope);
  // Vertical black metal pickets
  const count = Math.max(2, Math.round(horiz / picketStep));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const px = ax + dx * t, py = ay + dy * t, pz = az + dz * t;
    const isEnd = i === 0 || i === count;
    const w = isEnd ? 0.075 : 0.04;
    m.box(w, height, w, px, py + height * 0.5, pz, color, 0, yaw);
  }
}

// Weathered galvanized chain-link / steel safety cage fence specifically over active railroad tracks
function addRailroadSafetyCage(m, ax, ay, az, bx, by, bz, inwardX, inwardZ) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const horiz = Math.hypot(dx, dz);
  if (horiz < 0.2) return;
  const segLen = Math.hypot(horiz, dy) + 0.04;
  const yaw = Math.atan2(-dz, dx);
  const slope = Math.atan2(dy, horiz);
  const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5, mz = (az + bz) * 0.5;
  const cageH = 2.45;
  // Horizontal galvanized steel framing rails (bottom, mid, top, plus curved inward anti-throw top overhang)
  for (const h of [0.18, 1.15, 2.05, cageH]) {
    m.box(segLen, 0.06, 0.065, mx, my + h, mz, P.steel, 0, yaw, 0, slope);
  }
  // Curved-inward overhead steel cage overhang lip
  m.box(segLen, 0.055, 0.06, mx + inwardX * 0.52, my + cageH + 0.34, mz + inwardZ * 0.52, P.steel, 0, yaw, 0, slope);
  // Structural vertical fence posts every ~2.6m + inward top elbows
  const posts = Math.max(2, Math.round(horiz / 2.6));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    const px = ax + dx * t, py = ay + dy * t, pz = az + dz * t;
    m.cyl(0.045, 0.05, cageH, 5, px, py + cageH * 0.5, pz, P.steel, 0);
    m.wire(px, py + cageH, pz, px + inwardX * 0.54, py + cageH + 0.34, pz + inwardZ * 0.54, 0.055, P.steel);
  }
  // Dense vertical weathered galvanized wire mesh ribs suggesting chain-link fabric
  const wires = Math.max(4, Math.round(horiz / 0.52));
  for (let i = 1; i < wires; i++) {
    const t = i / wires;
    const px = ax + dx * t, py = ay + dy * t, pz = az + dz * t;
    m.box(0.024, cageH - 0.12, 0.024, px, py + cageH * 0.5, pz, P.chainlink, 0, yaw);
  }
}

// Continuous smooth quad-strip ribbon along a bridge span (zero cracks on curves, zero joint Z-fighting)
function addSpanRibbon(m, span, segs, latA, latB, yOff, color, finish = 4) {
  const pos = [];
  let prev = null;
  for (let i = 0; i <= segs; i++) {
    const s = sampleBridgeSpan(span, i / segs);
    const cur = [
      s.x + s.nx * latA, s.y + yOff, s.z + s.nz * latA,
      s.x + s.nx * latB, s.y + yOff, s.z + s.nz * latB,
    ];
    if (prev) {
      // (A0, B0, A1) and (B0, B1, A1) -> +Y upward-facing normals
      pos.push(
        prev[0], prev[1], prev[2],
        prev[3], prev[4], prev[5],
        cur[0], cur[1], cur[2],
        prev[3], prev[4], prev[5],
        cur[3], cur[4], cur[5],
        cur[0], cur[1], cur[2]
      );
    }
    prev = cur;
  }
  if (!pos.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  m.add(g, color, finish);
}

// Solid terrain-seated concrete ramp segment with cheek walls & black tubular/picket safety fencing on both sides
function addConcreteRampSegment(m, world, xA, yA, zA, xB, yB, zB, width = 2.75) {
  const dx = xB - xA, dy = yB - yA, dz = zB - zA;
  const horiz = Math.hypot(dx, dz);
  if (horiz < 0.2) return;
  const ux = dx / horiz, uz = dz / horiz;
  const nx = -uz, nz = ux;
  const yaw = Math.atan2(-uz, ux);
  const slope = Math.atan2(dy, horiz);
  const segLen = Math.hypot(horiz, dy) + 0.14;
  const mx = (xA + xB) * 0.5, my = (yA + yB) * 0.5, mz = (zA + zB) * 0.5;
  const hw = width * 0.5;
  const baseG = world.baseGround || world.ground;

  // Compute lowest true earth underneath the ramp so solid concrete retaining walls NEVER float
  const minG = Math.min(
    baseG(xA, zA),
    baseG(xB, zB),
    baseG(mx, mz),
    baseG(mx + nx * hw, mz + nz * hw),
    baseG(mx - nx * hw, mz - nz * hw)
  ) - 1.5;

  // Solid vertical concrete retaining plinth under ramp (3 stepped blocks anchored strictly downward from deck soffit)
  for (const frac of [0.17, 0.50, 0.83]) {
    const sx = xA + dx * frac, sz = zA + dz * frac;
    const sy = yA + dy * frac - 0.20;
    const h = Math.max(0.75, sy - minG);
    m.box(horiz * 0.36 + 0.10, h, width - 0.14, sx, sy - h * 0.5, sz, P.concretePier, 4, yaw);
  }
  // Sloped concrete deck slab + concrete side curbs
  m.box(segLen, 0.26, width, mx, my - 0.12, mz, P.concreteLight, 4, yaw, 0, slope);
  for (const s of [-1, 1]) {
    const cAx = xA + nx * s * (hw - 0.10), cAz = zA + nz * s * (hw - 0.10);
    const cBx = xB + nx * s * (hw - 0.10), cBz = zB + nz * s * (hw - 0.10);
    m.box(segLen, 0.22, 0.22, (cAx + cBx) * 0.5, my + 0.08, (cAz + cBz) * 0.5, P.concrete, 4, yaw, 0, slope);
    addPicketFenceRun(m, cAx, yA + 0.16, cAz, cBx, yB + 0.16, cBz, 1.06, 0.92, P.iron);
  }
}

// ============================================================================
// 1. JOHN T. MYERS PEDESTRIAN BRIDGE + AUTHENTIC RAMPS, STAIRS, FENCING & LAMPS
// ============================================================================
function buildMyersPedestrianBridge(scene, world, material, glowList) {
  const group = new T.Group();
  group.name = 'John T. Myers Pedestrian Bridge';
  const m = makeBatch();
  const lampGeos = [];
  const archGlowGeos = [];
  const baseG = world.baseGround || world.ground;

  const [x0, z0] = MYERS_SPAN.pts[0];
  const [x1, z1] = MYERS_SPAN.pts[1];
  const dx = x1 - x0, dz = z1 - z0;
  const spanLen = MYERS_SPAN.totalLen; // ~220.4m
  const ux = dx / spanLen, uz = dz / spanLen;
  const nx = -uz, nz = ux;
  const yaw = Math.atan2(-uz, ux);

  const halfW = MYERS_SPAN.halfW; // 4.6
  const riverBedY = -37.6;
  const pt = (t, side = 0) => [x0 + dx * t + nx * side, z0 + dz * t + nz * side];
  const ptDist = (distAlong, side = 0) => [x0 + ux * distAlong + nx * side, z0 + uz * distAlong + nz * side];
  const deckYAt = (t) => spanDeckY(MYERS_SPAN, t);

  // Razor-smooth continuous concrete promenade deck flush at spanDeckY(MYERS_SPAN, t) + subtle darker central runner
  const deckSegs = 22;
  addSpanRibbon(m, MYERS_SPAN, deckSegs, -(halfW - 0.30), halfW - 0.30, 0.005, P.concreteLight, 4);
  addSpanRibbon(m, MYERS_SPAN, deckSegs, -1.25, 1.25, 0.018, '#a7a296', 4);

  // Segmented structural deck fascia underneath, limestone parapet curbs & black vertical-picket metal safety fencing
  for (let i = 0; i < deckSegs; i++) {
    const ta = i / deckSegs, tb = (i + 1) / deckSegs, tm = (ta + tb) * 0.5;
    const segL = spanLen / deckSegs + 0.14;
    const ya = deckYAt(ta), yb = deckYAt(tb), ym = (ya + yb) * 0.5;
    const slope = Math.atan2(yb - ya, spanLen / deckSegs);
    const [cx, cz] = pt(tm);

    m.box(segL, 0.90, halfW * 2, cx, ym - 0.50, cz, P.concrete, 4, yaw, 0, slope);
    for (const s of [-1, 1]) {
      const [sx, sz] = pt(tm, s * (halfW - 0.16));
      m.box(segL, 0.44, 0.38, sx, ym + 0.14, sz, P.limestone, 3, yaw, 0, slope);
      const [ax, az] = pt(ta, s * (halfW - 0.18));
      const [bx, bz] = pt(tb, s * (halfW - 0.18));
      addPicketFenceRun(m, ax, ya + 0.36, az, bx, yb + 0.36, bz, 1.05, 1.05, P.iron);
    }
  }

  // 6 historic concrete arch spans & 5 heavy river piers with pointed upstream/downstream cutwaters
  const spans = 6;
  for (let i = 0; i <= spans; i++) {
    const t = i / spans;
    const [px, pz] = pt(t);
    const py = deckYAt(t);
    const isAbutment = i === 0 || i === spans;
    const pierBottom = Math.min(riverBedY, baseG(px, pz) - 2.4);
    const pierH = Math.max(5.0, py - 0.3 - pierBottom);
    const pierW = isAbutment ? 4.4 : 2.8;
    const pierD = isAbutment ? halfW * 2 + 2.4 : halfW * 2 + 3.2;

    m.box(pierW, pierH, pierD, px, pierBottom + pierH * 0.5, pz, P.concretePier, 4, yaw);
    m.box(pierW + 0.55, 0.55, pierD + 0.5, px, py - 0.72, pz, P.limestone, 3, yaw);
    if (!isAbutment) {
      for (const s of [-1, 1]) {
        const [cx, cz] = pt(t, s * (pierD * 0.5 + 0.35));
        m.cyl(0.95, 1.25, pierH * 0.72, 4, cx, pierBottom + pierH * 0.36, cz, P.concreteDark, 4, yaw + Math.PI * 0.25);
        m.cyl(0.18, 1.02, 0.65, 4, cx, pierBottom + pierH * 0.72 + 0.30, cz, P.limestone, 3, yaw + Math.PI * 0.25);
      }
    }

    // Concrete pier pedestal blocks atop parapets supporting the ornate lampposts
    for (const s of [-1, 1]) {
      const [bx, bz] = pt(t, s * (halfW - 0.14));
      m.box(0.64, 1.44, 0.64, bx, py + 0.72, bz, P.limestone, 3, yaw);
      m.box(0.76, 0.18, 0.76, bx, py + 1.50, bz, P.stoneDark, 3, yaw);
    }

    // Widened octagonal central river overlook plaza (~62% across, matching 2025 aerial), flush with promenade deck
    if (i === 4) {
      for (const s of [-1, 1]) {
        const [ox, oz] = pt(t, s * (halfW + 2.2));
        m.cyl(3.6, 3.3, 0.78, 10, ox, py - 0.56, oz, P.concrete, 4);
        m.cyl(3.75, 3.75, 0.20, 10, ox, py - 0.09, oz, P.limestone, 3);
        const angs = [-1.05, -0.52, 0, 0.52, 1.05];
        for (let k = 0; k < angs.length - 1; k++) {
          const a0 = Math.atan2(s * nz, s * nx) + angs[k];
          const a1 = Math.atan2(s * nz, s * nx) + angs[k + 1];
          addPicketFenceRun(
            m,
            ox + Math.cos(a0) * 3.45, py + 0.04, oz + Math.sin(a0) * 3.45,
            ox + Math.cos(a1) * 3.45, py + 0.04, oz + Math.sin(a1) * 3.45,
            1.14, 0.75, P.iron
          );
        }
        const [btx, btz] = pt(t, s * (halfW + 1.55));
        m.box(2.4, 0.12, 0.54, btx, py + 0.48, btz, P.wood, 0, yaw);
        m.box(2.4, 0.42, 0.09, btx - nx * s * 0.24, py + 0.74, btz - nz * s * 0.24, P.wood, 0, yaw);
        for (const leg of [-0.92, 0.92]) {
          m.box(0.12, 0.46, 0.48, btx + ux * leg, py + 0.24, btz + uz * leg, P.iron, 0, yaw);
        }
      }
    }

    if (i < spans) {
      const archSegs = 7;
      const tStart = t + 0.012, tEnd = (i + 1) / spans - 0.012;
      const archDrop = 4.6;
      for (let k = 0; k < archSegs; k++) {
        const u0 = k / archSegs, u1 = (k + 1) / archSegs;
        const ta = tStart + (tEnd - tStart) * u0;
        const tb = tStart + (tEnd - tStart) * u1;
        const tm = (ta + tb) * 0.5;
        const ya = deckYAt(ta) - 0.85 - archDrop * (2 * u0 - 1) ** 2;
        const yb = deckYAt(tb) - 0.85 - archDrop * (2 * u1 - 1) ** 2;
        const ym = (ya + yb) * 0.5;
        const segHoriz = (tb - ta) * spanLen;
        const chordL = Math.hypot(segHoriz, yb - ya) + 0.25;
        const tilt = Math.atan2(yb - ya, segHoriz);
        for (const s of [-1, 1]) {
          const [ax, az] = pt(tm, s * (halfW - 0.48));
          m.box(chordL, 0.78, 0.88, ax, ym, az, P.concreteLight, 4, yaw, 0, tilt);
          const deckHere = deckYAt(tm) - 0.85;
          const colH = deckHere - ym;
          if (colH > 0.45) {
            m.box(0.45, colH, 0.52, ax, ym + colH * 0.5, az, P.concrete, 4, yaw);
          }
        }
      }
      const tMid = (tStart + tEnd) * 0.5;
      const yMid = deckYAt(tMid) - 1.15;
      for (const s of [-1, 1]) {
        const [gx, gz] = pt(tMid, s * (halfW - 0.42));
        const lg = new T.BoxGeometry(7.2, 0.14, 0.16);
        lg.rotateY(yaw);
        lg.translate(gx, yMid, gz);
        archGlowGeos.push(lg);
      }
    }
  }

  // Iconic ornate dark-iron fluted lampposts with warm white frosted acorn/globe tops on concrete pier pedestals (13 pairs)
  const lampCount = 12;
  const lampTops = [];
  for (let i = 0; i <= lampCount; i++) {
    const t = i / lampCount;
    const py = deckYAt(t);
    const pair = {};
    for (const s of [-1, 1]) {
      const [lx, lz] = pt(t, s * (halfW - 0.14));
      if (i % 2 === 1) {
        m.box(0.56, 1.32, 0.56, lx, py + 0.66, lz, P.limestone, 3, yaw);
        m.box(0.68, 0.14, 0.68, lx, py + 1.38, lz, P.stoneDark, 3, yaw);
      }
      const baseTop = i % 2 === 0 ? py + 1.59 : py + 1.45;
      m.cyl(0.16, 0.24, 0.42, 8, lx, baseTop + 0.21, lz, P.iron, 0);
      m.cyl(0.085, 0.135, 2.55, 8, lx, baseTop + 1.65, lz, P.iron, 0);
      m.cyl(0.19, 0.11, 0.22, 8, lx, baseTop + 2.98, lz, P.iron, 0);
      const acorn = new T.SphereGeometry(0.26, 8, 6);
      acorn.scale(0.88, 1.24, 0.88);
      acorn.translate(lx, baseTop + 3.34, lz);
      lampGeos.push(acorn);
      m.cyl(0.02, 0.14, 0.16, 6, lx, baseTop + 3.68, lz, P.iron, 0);

      if (i > 0 && i < lampCount) {
        const isPurdue = (i + (s > 0 ? 1 : 0)) % 2 === 0;
        const bannerCol = isPurdue ? P.goldBright : P.lafayetteBlue;
        const stripeCol = isPurdue ? P.black : P.goldBright;
        const [bx, bz] = pt(t, s * (halfW - 0.62));
        m.box(0.055, 0.055, 0.68, bx, baseTop + 2.42, bz, P.iron, 0, yaw);
        m.box(0.055, 0.055, 0.68, bx, baseTop + 1.42, bz, P.iron, 0, yaw);
        m.box(0.045, 0.96, 0.52, bx, baseTop + 1.92, bz, bannerCol, 3, yaw);
        m.box(0.06, 0.18, 0.54, bx, baseTop + 1.92, bz, stripeCol, 0, yaw);
      }

      pair[s < 0 ? 'left' : 'right'] = [lx, baseTop + 2.86, lz];
    }
    lampTops.push(pair);
  }

  // Subtle warm festooned overhead catenary string lights crisscrossing gracefully between bridge lamp standards
  for (let i = 0; i < lampTops.length - 1; i++) {
    const a = lampTops[i];
    const b = lampTops[i + 1];
    addCatenaryStringLights(m, lampGeos, a.left[0], a.left[1], a.left[2], b.right[0], b.right[1], b.right[2], 0.52, 4, 0.085);
    addCatenaryStringLights(m, lampGeos, a.right[0], a.right[1], a.right[2], b.left[0], b.left[1], b.left[2], 0.52, 4, 0.085);
  }

  // ==========================================================================
  // EAST (LAFAYETTE / RIEHLE PLAZA) APPROACH AROUND MYERS_OVERPASS:
  // 1) Elevated concrete railroad viaduct with anti-throw steel safety cage
  //    clearing active Amtrak tracks (x ≈ 1466, y = -27.45m) by +5.5m
  // 2) West-of-tracks 3-leg switchback concrete ADA ramp (x <= 1453)
  // 3) East (Riehle Plaza) upper landing platform (1481.5, 1051.5, y = -21.95)
  // 4) East grand limestone staircase to Riehle Plaza Gateway Arch
  // 5) East (Riehle Plaza) multi-leg switchback concrete ADA ramp (x = 1480..1493)
  // ==========================================================================
  const eastAbutY = spanDeckY(MYERS_OVERPASS, 0); // -22.25
  for (const s of [-1, 1]) {
    const [ex, ez] = pt(1.0, s * (halfW + 0.65));
    const eg = baseG(ex, ez) - 1.5;
    const eh = Math.max(4.5, eastAbutY + 3.4 - eg);
    m.box(2.0, eh, 2.0, ex, eg + eh * 0.5, ez, P.limestone, 3, yaw);
    m.box(2.3, 0.32, 2.3, ex, eastAbutY + 3.55, ez, P.stoneDark, 3, yaw);
    const eGlobe = new T.SphereGeometry(0.30, 7, 5);
    eGlobe.scale(0.9, 1.2, 0.9);
    eGlobe.translate(ex, eastAbutY + 3.98, ez);
    lampGeos.push(eGlobe);
  }

  // 1) Elevated Concrete Railroad Overpass Viaduct (MYERS_OVERPASS, 12 clean segments)
  const ovSegs = 12;
  const ovHalfW = MYERS_OVERPASS.halfW; // 4.3
  addSpanRibbon(m, MYERS_OVERPASS, ovSegs, -(ovHalfW - 0.30), ovHalfW - 0.30, 0.005, P.concreteLight, 4);
  addSpanRibbon(m, MYERS_OVERPASS, ovSegs, -1.15, 1.15, 0.018, '#a7a296', 4);

  for (let i = 0; i < ovSegs; i++) {
    const sa = sampleBridgeSpan(MYERS_OVERPASS, i / ovSegs);
    const sb = sampleBridgeSpan(MYERS_OVERPASS, (i + 1) / ovSegs);
    const sm = sampleBridgeSpan(MYERS_OVERPASS, (i + 0.5) / ovSegs);
    const cdx = sb.x - sa.x, cdz = sb.z - sa.z;
    const horiz = Math.hypot(cdx, cdz);
    const segL = Math.hypot(horiz, sb.y - sa.y) + 0.24;
    const segYaw = Math.atan2(-cdz, cdx);
    const segSlope = Math.atan2(sb.y - sa.y, horiz);
    const mx = (sa.x + sb.x) * 0.5, my = (sa.y + sb.y) * 0.5, mz = (sa.z + sb.z) * 0.5;

    // Solid structural viaduct concrete box deck underneath the smooth pedestrian ribbon
    m.box(segL, 0.88, ovHalfW * 2, mx, my - 0.49, mz, P.concrete, 4, segYaw, 0, segSlope);

    // Low concrete side parapets + tall weathered galvanized chain-link/steel anti-throw railroad safety cage
    for (const s of [-1, 1]) {
      const off = s * (ovHalfW - 0.16);
      const ax = sa.x + sa.nx * off, az = sa.z + sa.nz * off;
      const bx = sb.x + sb.nx * off, bz = sb.z + sb.nz * off;
      const pdx = bx - ax, pdz = bz - az;
      const phoriz = Math.hypot(pdx, pdz);
      const pLen = Math.hypot(phoriz, sb.y - sa.y) + 0.14;
      const pYaw = Math.atan2(-pdz, pdx);
      const pSlope = Math.atan2(sb.y - sa.y, phoriz);
      // Leave clean entry gap on south side of segment 0 for the west-of-tracks ADA switchback ramp
      if (!(s === 1 && i === 0)) {
        m.box(pLen, 0.48, 0.36, (ax + bx) * 0.5, my + 0.18, (az + bz) * 0.5, P.concreteLight, 4, pYaw, 0, pSlope);
        addRailroadSafetyCage(m, ax, sa.y + 0.42, az, bx, sb.y + 0.42, bz, -sm.nx * s, -sm.nz * s);
      }
    }
  }

  // Overpass concrete twin-column pier bents strictly CLEAR of active Amtrak tracks (x ≈ 1466):
  // Bent 1 at t=0.0 (east river abutment), Bent 2 at t=0.36 (west of tracks),
  // Bent 3 at t=0.86 (east of tracks, ~23m clear rail corridor), Bent 4 at t=1.0 (east upper landing)
  for (const tBent of [0.0, 0.36, 0.86, 1.0]) {
    const b = sampleBridgeSpan(MYERS_OVERPASS, tBent);
    m.box(1.45, 0.90, ovHalfW * 2 + 0.35, b.x, b.y - 1.32, b.z, P.concretePier, 4, b.yaw);
    for (const colS of [-3.1, 3.1]) {
      const cx = b.x + b.nx * colS, cz = b.z + b.nz * colS;
      const colFoot = baseG(cx, cz) - 1.8;
      const colTop = b.y - 0.96;
      const bh = Math.max(2.4, colTop - colFoot);
      m.cyl(0.54, 0.64, bh, 8, cx, colTop - bh * 0.5, cz, P.concreteDark, 4);
      m.box(1.55, 0.55, 1.55, cx, baseG(cx, cz) + 0.05, cz, P.concretePier, 4, b.yaw);
    }
  }

  // 2) West-of-Tracks 3-Leg Switchback Concrete ADA Ramp (matching OSM way 4957, strictly x <= 1453!)
  // Zig-zags smoothly down from east riverfront abutment south flank to Wabash Heritage Trail riverbank grade
  {
    const wTopY = eastAbutY; // -22.25
    const wMid1Y = -23.15;
    const wMid2Y = -24.15;
    const wBotY = baseG(1448.5, 1060.5) + 0.08; // ~-25.78

    // Entry apron pad joining south flank of MYERS_OVERPASS at (1438.5, 1041.4)
    {
      const ax = 1438.5, az = 1041.4;
      const minG = baseG(ax, az) - 1.5;
      const h = Math.max(0.8, wTopY - 0.10 - minG);
      m.box(3.4, h, 3.4, ax, wTopY - 0.10 - h * 0.5, az, P.concretePier, 4, yaw);
      m.box(3.5, 0.22, 3.5, ax, wTopY - 0.10, az, P.concreteLight, 4, yaw);
    }

    // Leg 1 (SE, cleanly south of MYERS_OVERPASS south edge so zero fence posts enter viaduct deck):
    addConcreteRampSegment(m, world, 1438.5, wTopY, 1042.6, 1449.5, wMid1Y, 1047.5, 2.40);

    // Switchback Landing W1 at (1450.2, 1049.4), x = 1448.7..1451.7 (strictly west of rail trench!)
    {
      const lx = 1450.2, lz = 1049.4;
      const minG = Math.min(baseG(lx, lz), baseG(1451.6, 1047.0), baseG(1451.6, 1051.8)) - 1.5;
      const h = Math.max(0.8, wMid1Y - minG);
      m.box(3.0, h, 5.4, lx, minG + h * 0.5, lz, P.concretePier, 4);
      m.box(3.1, 0.22, 5.5, lx, wMid1Y - 0.10, lz, P.concreteLight, 4);
      addPicketFenceRun(m, 1451.6, wMid1Y + 0.04, 1046.8, 1451.6, wMid1Y + 0.04, 1052.0, 1.06, 0.85, P.iron);
      addPicketFenceRun(m, 1448.8, wMid1Y + 0.04, 1046.8, 1451.6, wMid1Y + 0.04, 1046.8, 1.06, 0.85, P.iron);
      addPicketFenceRun(m, 1448.8, wMid1Y + 0.04, 1052.0, 1451.6, wMid1Y + 0.04, 1052.0, 1.06, 0.85, P.iron);
    }

    // Leg 2 (SW): (1449.5, 1050.8, -23.15) -> (1440.5, 1056.2, -24.15)
    addConcreteRampSegment(m, world, 1449.5, wMid1Y, 1050.8, 1440.5, wMid2Y, 1056.2, 2.40);

    // Switchback Landing W2 at (1439.5, 1057.4), x = 1438.0..1441.0
    {
      const lx = 1439.5, lz = 1057.4;
      const minG = Math.min(baseG(lx, lz), baseG(1438.2, 1055.2), baseG(1438.2, 1059.6)) - 1.5;
      const h = Math.max(0.8, wMid2Y - minG);
      m.box(3.0, h, 4.6, lx, minG + h * 0.5, lz, P.concretePier, 4);
      m.box(3.1, 0.22, 4.7, lx, wMid2Y - 0.10, lz, P.concreteLight, 4);
      addPicketFenceRun(m, 1438.1, wMid2Y + 0.04, 1055.2, 1438.1, wMid2Y + 0.04, 1059.6, 1.06, 0.85, P.iron);
      addPicketFenceRun(m, 1438.1, wMid2Y + 0.04, 1055.2, 1440.9, wMid2Y + 0.04, 1055.2, 1.06, 0.85, P.iron);
      addPicketFenceRun(m, 1438.1, wMid2Y + 0.04, 1059.6, 1440.9, wMid2Y + 0.04, 1059.6, 1.06, 0.85, P.iron);
    }

    // Leg 3 (SE down to Wabash Heritage Trail riverbank grade): (1440.5, 1058.4, -24.15) -> (1448.5, 1060.5, wBotY)
    addConcreteRampSegment(m, world, 1440.5, wMid2Y, 1058.4, 1448.5, wBotY, 1060.5, 2.40);
  }

  // 3) East (Riehle Plaza) Upper Landing Platform at (1481.5, 1051.5), y = -21.95m (100% EAST of tracks!)
  const eastLandY = spanDeckY(MYERS_OVERPASS, 1); // -21.95
  {
    const lx0 = 1479.0, lx1 = 1484.5;
    const lz0 = 1046.5, lz1 = 1056.5;
    const lcx = (lx0 + lx1) * 0.5, lcz = (lz0 + lz1) * 0.5;
    const lw = lx1 - lx0, ld = lz1 - lz0;
    const elMinG = Math.min(
      baseG(lx0, lz0), baseG(lx1, lz0),
      baseG(lx0, lz1), baseG(lx1, lz1),
      baseG(lcx, lcz)
    ) - 1.6;
    const elH = Math.max(1.8, eastLandY - 0.14 - elMinG);
    m.box(lw, elH, ld, lcx, elMinG + elH * 0.5, lcz, P.concretePier, 4);
    m.box(lw + 0.18, 0.24, ld + 0.18, lcx, eastLandY - 0.10, lcz, P.limestone, 3);
    // Safety picket fences around closed perimeter of upper landing (leaving overpass, east stair & south ADA ramp open)
    addPicketFenceRun(m, lx0 + 0.15, eastLandY + 0.04, lz0 + 0.15, lx1 - 0.15, eastLandY + 0.04, lz0 + 0.15, 1.12, 0.85, P.iron);
    addPicketFenceRun(m, lx1 - 0.15, eastLandY + 0.04, lz0 + 0.15, lx1 - 0.15, eastLandY + 0.04, 1048.1, 1.12, 0.80, P.iron);
    addPicketFenceRun(m, lx1 - 0.15, eastLandY + 0.04, 1054.9, lx1 - 0.15, eastLandY + 0.04, lz1 - 0.15, 1.12, 0.80, P.iron);
    addPicketFenceRun(m, 1482.7, eastLandY + 0.04, lz1 - 0.15, lx1 - 0.15, eastLandY + 0.04, lz1 - 0.15, 1.12, 0.80, P.iron);
    addPicketFenceRun(m, lx0 + 0.15, eastLandY + 0.04, lz1 - 0.15, 1480.1, eastLandY + 0.04, lz1 - 0.15, 1.12, 0.80, P.iron);
  }

  // 4) East (Riehle Plaza) Grand Limestone Staircase (matching OSM way 4869)
  // Broad 6.4m wide steps descending straight east from (1484.2, 1051.5, -21.95) to Riehle Plaza grade (1490.2, 1051.5)
  // directly in front of the HISTORIC DOWNTOWN LAFAYETTE gateway arch (1492.0, 1051.8)!
  {
    const stairX0 = 1484.2, stairX1 = 1490.2, stairZ = 1051.5;
    const stairW = 6.4;
    const stairSteps = 5;
    const stepDepth = (stairX1 - stairX0) / stairSteps; // 1.20m broad monumental treads
    const stairEndY = Math.min(eastLandY - 0.55, baseG(stairX1, stairZ) + 0.12);
    const stairDrop = eastLandY - stairEndY;
    const stepDrop = stairDrop / stairSteps;

    for (let k = 0; k < stairSteps; k++) {
      const sx = stairX0 + (k + 0.5) * stepDepth;
      const topY = eastLandY - (k + 1) * stepDrop + 0.04;
      const locG = Math.min(
        baseG(sx, stairZ),
        baseG(sx, stairZ - stairW * 0.5),
        baseG(sx, stairZ + stairW * 0.5)
      ) - 1.4;
      const sh = Math.max(0.55, topY - locG);
      m.box(stepDepth + 0.12, sh, stairW, sx, locG + sh * 0.5, stairZ, k % 2 === 0 ? P.limestoneLight : P.limestone, 3);
      for (const s of [-1, 1]) {
        const cz = stairZ + s * (stairW * 0.5 + 0.30);
        const ch = sh + 0.42;
        m.box(stepDepth + 0.14, ch, 0.56, sx, locG + ch * 0.5, cz, P.concrete, 4);
      }
    }
    // Black picket side railings atop cheek walls + center handrail
    for (const s of [-1, 1]) {
      const rz = stairZ + s * (stairW * 0.5 + 0.30);
      addPicketFenceRun(m, stairX0, eastLandY + 0.24, rz, stairX1, stairEndY + 0.24, rz, 1.02, 0.85, P.iron);
    }
    m.wire(stairX0, eastLandY + 0.96, stairZ, stairX1, stairEndY + 0.96, stairZ, 0.055, P.iron);
    for (const frac of [0.04, 0.5, 0.96]) {
      const px = stairX0 + (stairX1 - stairX0) * frac;
      const py = eastLandY - stairDrop * frac;
      m.cyl(0.035, 0.04, 0.98, 6, px, py + 0.48, stairZ, P.iron, 0);
    }

    // Flanking limestone lamp bollards at the foot of the grand staircase (cleanly west of gateway arch at x = 1492.0)
    for (const s of [-1, 1]) {
      const bx = 1490.5, bz = stairZ + s * 3.65;
      const by = baseG(bx, bz);
      m.box(0.74, 1.35, 0.74, bx, by + 0.62, bz, P.limestone, 3);
      m.box(0.86, 0.14, 0.86, bx, by + 1.34, bz, P.stoneDark, 3);
      const fGlow = new T.SphereGeometry(0.22, 6, 5);
      fGlow.translate(bx, by + 1.60, bz);
      lampGeos.push(fGlow);
    }
  }

  // 5) East (Riehle Plaza) Multi-Leg Concrete Switchback ADA Ramp (matching OSM way 4905)
  // Strictly EAST of active railroad tracks (x >= 1480, >17m east of lafayetteRailX) and WEST of THE MARQ (x < 1490.5 for z >= 1063),
  // sloping monotonically downward on every leg with zero buried concrete!
  {
    const eTopY = eastLandY; // -21.95
    const eMid1Y = -22.50;
    const eMid2Y = -22.84;
    const eEndY = Math.min(eMid2Y - 0.12, baseG(1492.5, 1058.5) + 0.14); // ~-23.02, flush with Riehle Plaza grade

    // Leg 1 (South from upper landing): (1481.4, 1056.0, -21.95) -> (1481.4, 1077.5, -22.50)
    addConcreteRampSegment(m, world, 1481.4, eTopY, 1056.0, 1481.4, eMid1Y, 1077.5, 2.45);

    // Switchback Landing E1 folding 180° east at (1483.4, 1079.0), x = 1480.0..1486.8, z = 1077.5..1080.5
    {
      const lx = 1483.4, lz = 1079.0;
      const minG = Math.min(baseG(1480.2, 1079.0), baseG(1486.6, 1079.0), baseG(lx, 1080.5)) - 1.6;
      const h = Math.max(0.8, eMid1Y - minG);
      m.box(6.8, h, 3.0, lx, minG + h * 0.5, lz, P.concretePier, 4);
      m.box(6.9, 0.22, 3.1, lx, eMid1Y - 0.10, lz, P.concreteLight, 4);
      addPicketFenceRun(m, 1480.1, eMid1Y + 0.04, 1080.4, 1486.7, eMid1Y + 0.04, 1080.4, 1.08, 0.85, P.iron);
      addPicketFenceRun(m, 1480.1, eMid1Y + 0.04, 1077.5, 1480.1, eMid1Y + 0.04, 1080.4, 1.08, 0.85, P.iron);
      addPicketFenceRun(m, 1486.7, eMid1Y + 0.04, 1077.5, 1486.7, eMid1Y + 0.04, 1080.4, 1.08, 0.85, P.iron);
    }

    // Leg 2 (North parallel east): (1485.4, 1077.5, -22.50) -> (1485.4, 1059.6, -22.84)
    addConcreteRampSegment(m, world, 1485.4, eMid1Y, 1077.5, 1485.4, eMid2Y, 1059.6, 2.45);

    // Turn Landing E2 at (1486.2, 1058.5), x = 1484.1..1488.2, z = 1057.2..1059.8 (clear of stair cheek wall & gateway pillar)
    {
      const lx = 1486.15, lz = 1058.5;
      const minG = Math.min(baseG(1484.2, 1058.5), baseG(1488.1, 1058.5)) - 1.5;
      const h = Math.max(0.8, eMid2Y - minG);
      m.box(4.1, h, 2.6, lx, minG + h * 0.5, lz, P.concretePier, 4);
      m.box(4.2, 0.22, 2.7, lx, eMid2Y - 0.10, lz, P.concreteLight, 4);
      addPicketFenceRun(m, 1484.2, eMid2Y + 0.04, 1057.3, 1488.1, eMid2Y + 0.04, 1057.3, 1.06, 0.85, P.iron);
      addPicketFenceRun(m, 1484.2, eMid2Y + 0.04, 1057.3, 1484.2, eMid2Y + 0.04, 1059.7, 1.06, 0.85, P.iron);
    }

    // Leg 3 (Short East Apron smoothly onto Riehle Plaza south promenade, south of Gateway Arch pillar)
    addConcreteRampSegment(m, world, 1488.0, eMid2Y, 1058.5, 1492.5, eEndY, 1058.5, 2.35);
  }

  // ==========================================================================
  // WEST (TAPAWINGO PARK) APPROACH:
  // Gateway piers + sweeping curved/angled concrete ramp + adjacent stepped
  // concrete staircase dropping cleanly to Tapawingo Park / Circular Fountain
  // ==========================================================================
  const westY = deckYAt(0.0);
  for (const s of [-1, 1]) {
    const [wx, wz] = pt(0.0, s * (halfW + 0.45));
    const wg = baseG(wx, wz) - 1.2;
    const wh = Math.max(3.2, westY + 2.55 - wg);
    m.box(1.22, wh, 1.22, wx, wg + wh * 0.5, wz, P.limestone, 3, yaw);
    m.box(1.42, 0.24, 1.42, wx, westY + 2.65, wz, P.stoneDark, 3, yaw);
    const capGlobe = new T.SphereGeometry(0.30, 7, 5);
    capGlobe.scale(0.9, 1.2, 0.9);
    capGlobe.translate(wx, westY + 3.04, wz);
    lampGeos.push(capGlobe);
  }

  // Flush west bridgehead landing apron connecting Myers promenade seamlessly to NW ramp & centered west stairs
  {
    const [lx, lz] = ptDist(-0.75, 0.0);
    const lMinG = Math.min(baseG(lx, lz), baseG(lx - nx * 4, lz - nz * 4), baseG(lx + nx * 4, lz + nz * 4)) - 1.5;
    const lTop = westY - 0.04;
    const lh = Math.max(1.0, lTop - lMinG);
    m.box(2.1, lh, halfW * 2 - 0.3, lx, lTop - lh * 0.5, lz, P.concretePier, 4, yaw);
    m.box(2.15, 0.16, halfW * 2 - 0.25, lx, westY - 0.075, lz, P.concreteLight, 4, yaw);
  }

  // (A) Sweeping curved/angled concrete ADA ramp curving NW from west bridgehead down toward Tapawingo Trail / Fountain Plaza
  const wRampPts = [
    [1236.8, 938.2],
    [1231.5, 933.2],
    [1228.8, 926.4],
    [1231.2, 919.4],
  ];
  const wRampEndY = baseG(wRampPts[3][0], wRampPts[3][1]) + 0.08;
  for (let i = 0; i < wRampPts.length - 1; i++) {
    const tA = i / (wRampPts.length - 1);
    const tB = (i + 1) / (wRampPts.length - 1);
    const yA = westY + (wRampEndY - westY) * tA;
    const yB = westY + (wRampEndY - westY) * tB;
    addConcreteRampSegment(m, world, wRampPts[i][0], yA, wRampPts[i][1], wRampPts[i + 1][0], yB, wRampPts[i + 1][1], 2.75);
  }

  // (B) Adjacent stepped concrete staircase centered cleanly INSIDE the west gateway piers (lat = +1.3, width = 4.4m -> -0.9..+3.5)
  const wStairLat = 1.3;
  const wStairW = 4.4;
  const wStairSteps = 5;
  const wStepDepth = 1.38;
  const [wFootX, wFootZ] = ptDist(-1.4 - wStairSteps * wStepDepth, wStairLat);
  const wStairEndY = Math.min(baseG(wFootX, wFootZ), westY - 1.05);
  const wStepDrop = Math.max(0.18, (westY - wStairEndY) / wStairSteps);
  for (let k = 0; k < wStairSteps; k++) {
    const dC = -1.4 - (k + 0.5) * wStepDepth;
    const topY = westY - (k + 1) * wStepDrop + 0.04;
    const [sx, sz] = ptDist(dC, wStairLat);
    const locG = baseG(sx, sz) - 1.4;
    const sh = Math.max(0.55, topY - locG);
    m.box(wStepDepth + 0.14, sh, wStairW, sx, topY - sh * 0.5, sz, k % 2 === 0 ? P.concreteLight : P.limestone, 3, yaw);
    for (const s of [-1, 1]) {
      const [cx, cz] = ptDist(dC, wStairLat + s * (wStairW * 0.5 + 0.28));
      const cTop = topY + 0.34;
      const ch = Math.max(0.85, cTop - locG);
      m.box(wStepDepth + 0.16, ch, 0.52, cx, cTop - ch * 0.5, cz, P.concrete, 4, yaw);
    }
  }
  for (const s of [-1, 1]) {
    const lat = wStairLat + s * (wStairW * 0.5 + 0.28);
    const [aX, aZ] = ptDist(-1.4, lat);
    const [bX, bZ] = ptDist(-1.4 - wStairSteps * wStepDepth, lat);
    addPicketFenceRun(m, aX, westY + 0.22, aZ, bX, wStairEndY + 0.22, bZ, 1.02, 0.88, P.iron);
  }

  // Tapawingo Park Circular Fountain Plaza (exact OSM loop 1220, 932)
  const fcx = 1220.0, fcz = 932.2;
  const fcy = world.ground(fcx, fcz);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.abs(Math.cos(a) - 0.85) < 0.38 && Math.sin(a) > -0.25 && Math.sin(a) < 0.72) continue;
    if (Math.sin(a) < -0.55 && Math.cos(a) > 0.15) continue;
    const px = fcx + Math.cos(a) * 10.6, pz = fcz + Math.sin(a) * 10.6;
    m.box(4.2, 0.78, 0.65, px, fcy + 0.36, pz, P.limestone, 3, -a + Math.PI * 0.5);
  }
  m.cyl(3.2, 3.45, 0.68, 12, fcx, fcy + 0.34, fcz, P.limestone, 3);
  m.cyl(2.65, 2.65, 0.14, 12, fcx, fcy + 0.62, fcz, '#3a6274', 6);
  m.cyl(0.65, 0.95, 1.45, 10, fcx, fcy + 1.05, fcz, P.stoneDark, 3);
  m.cyl(1.35, 0.45, 0.32, 10, fcx, fcy + 1.85, fcz, P.limestone, 3);
  m.cyl(0.28, 0.42, 0.85, 8, fcx, fcy + 2.38, fcz, '#d6eaf4', 6);

  const struct = m.build(material, 'Myers Pedestrian Bridge Structure', true);
  if (struct) group.add(struct);
  const lamps = makeGlowMesh(lampGeos, '#fff7e6', '#ffd68a', 0.16, 1.85, glowList, 'Myers Bridge Lamps');
  if (lamps) group.add(lamps);
  const archLights = makeGlowMesh(archGlowGeos, '#ffe5b8', '#ffba5c', 0.0, 1.25, glowList, 'Myers Arch Uplights');
  if (archLights) group.add(archLights);

  scene.add(group);
  return { group, x: 1338.0, z: 990.0, radius: 510 };
}

// ============================================================================
// 2. WABASH RIVER ROAD BRIDGES — POLYLINE-EXACT, RAZOR-SMOOTH INDOT BRIDGES
// ============================================================================
function buildPolyHighwayBridge(world, m, lampGeos, pierGlowGeos, span, {
  segs = 24,
  pierCount = 5,
  lampStep = 38,
  riverBedY = -37.6,
  divided = false,
  sidewalkSide = 0, // -1 = north sidewalk (Columbia), +1 = south sidewalk (South St), 0 = none (Harrison)
  roadHalfW = null, // Exact OSM approach carriageway half-width so bridge lanes & curbs align to the centimeter!
  yellowEdgeSide = 0, // +1 = south/left yellow edge (WB Columbia), -1 = north/left yellow edge (EB South)
} = {}) {
  const halfW = span.halfW;
  const len = span.totalLen;
  const baseG = world.baseGround || world.ground;
  const girderCount = halfW > 7.5 ? 6 : 4;
  const sidewalkW = sidewalkSide ? 1.35 : 0;

  // Roadway lateral bounds symmetrically centered on OSM street centerline; optional sidewalk sits OUTSIDE the carriageway!
  const rHW = roadHalfW || (halfW - 0.25);
  const roadL = -rHW;
  const roadR = rHW;
  const leftEdge = sidewalkSide < 0 ? roadL - sidewalkW : roadL - 0.15;
  const rightEdge = sidewalkSide > 0 ? roadR + sidewalkW : roadR + 0.15;
  const structCenter = (leftEdge + rightEdge) * 0.5;
  const structHalfW = (rightEdge - leftEdge) * 0.5;

  // Continuous razor-smooth weathered dark asphalt wearing surface (zero curve cracks, zero Z-fighting!)
  addSpanRibbon(m, span, segs, roadL, roadR, 0.02, P.asphalt, 4);
  // Subtle flush asphalt approach aprons extending 1.6m beyond t=0 & t=1 at y+0.012 so staggered OSM lanes NEVER expose a gap/concrete seam!
  for (const endIdx of [0, 1]) {
    const dir = endIdx === 0 ? -1 : 1;
    const s = sampleBridgeSpan(span, endIdx);
    const roadC = (roadL + roadR) * 0.5;
    const roadW = Math.max(2.0, roadR - roadL);
    const apX = s.x + s.ux * dir * 0.75 + s.nx * roadC;
    const apZ = s.z + s.uz * dir * 0.75 + s.nz * roadC;
    m.box(1.75, 0.08, roadW, apX, s.y - 0.028, apZ, P.asphalt, 4, s.yaw, 0, s.slope);
  }

  // Authentic continuous solid shoulder lines + sidewalk deck ribbon
  if (divided) {
    // 4-lane divided highway (Harrison): outer white shoulder lines + inner yellow median lines
    addSpanRibbon(m, span, segs, roadL + 0.44, roadL + 0.58, 0.042, P.stripeWhite, 0);
    addSpanRibbon(m, span, segs, roadR - 0.58, roadR - 0.44, 0.042, P.stripeWhite, 0);
    addSpanRibbon(m, span, segs, -0.62, -0.50, 0.042, P.stripeYellow, 0);
    addSpanRibbon(m, span, segs, 0.50, 0.62, 0.042, P.stripeYellow, 0);
  } else {
    // 2-lane 1-way bridge (Columbia WB / South EB): left yellow edge + right white edge + raised concrete sidewalk outside carriageway
    const leftCol = yellowEdgeSide < 0 ? P.stripeYellow : P.stripeWhite;
    const rightCol = yellowEdgeSide > 0 ? P.stripeYellow : P.stripeWhite;
    addSpanRibbon(m, span, segs, roadL + 0.34, roadL + 0.47, 0.042, leftCol, 0);
    addSpanRibbon(m, span, segs, roadR - 0.47, roadR - 0.34, 0.042, rightCol, 0);
    if (sidewalkSide < 0) {
      addSpanRibbon(m, span, segs, leftEdge + 0.08, roadL, 0.18, P.concreteLight, 4);
    } else if (sidewalkSide > 0) {
      addSpanRibbon(m, span, segs, roadR, rightEdge - 0.08, 0.18, P.concreteLight, 4);
    }
  }

  // Helper to place a structural box cleanly aligned from lateral offset `off` on station `sa` to `sb`
  const segBox = (sa, sb, off, yOff, h, w, color, finish = 4, extraL = 0.35) => {
    const ax = sa.x + sa.nx * off, az = sa.z + sa.nz * off;
    const bx = sb.x + sb.nx * off, bz = sb.z + sb.nz * off;
    const dx = bx - ax, dz = bz - az;
    const horiz = Math.hypot(dx, dz);
    if (horiz < 0.05) return;
    const chordL = Math.hypot(horiz, sb.y - sa.y) + extraL;
    const yaw = Math.atan2(-dz, dx);
    const slope = Math.atan2(sb.y - sa.y, horiz);
    m.box(chordL, h, w, (ax + bx) * 0.5, (sa.y + sb.y) * 0.5 + yOff, (az + bz) * 0.5, color, finish, yaw, 0, slope);
  };

  // Dashed lane divider offsets: WB+EB lanes on divided Harrison; center of 2-lane carriageway on Columbia/South
  const dashLats = divided
    ? [(roadL - 0.50) * 0.5, (roadR + 0.50) * 0.5]
    : [(roadL + roadR) * 0.5];

  for (let i = 0; i < segs; i++) {
    const ta = i / segs, tb = (i + 1) / segs, tm = (ta + tb) * 0.5;
    const sa = sampleBridgeSpan(span, ta);
    const sb = sampleBridgeSpan(span, tb);
    const sm = sampleBridgeSpan(span, tm);

    // Structural concrete deck overhang slab underneath the smooth asphalt ribbon (recessed cleanly at ends so zero concrete lip shows!)
    const endTrim = (i === 0 || i === segs - 1) ? 0.0 : 0.35;
    segBox(sa, sb, structCenter, -0.36, 0.56, structHalfW * 2 + 0.7, P.concrete, 4, endTrim);

    // Raised concrete sidewalk curb lip on Columbia (north) / South (south)
    if (sidewalkSide) {
      const curbOff = sidewalkSide < 0 ? (leftEdge + roadL) * 0.5 : (roadR + rightEdge) * 0.5;
      segBox(sa, sb, curbOff, 0.07, 0.20, sidewalkW, P.concrete, 4, 0.35);
    }

    // Crisp dashed white lane divider stripes (non-overlapping, flush above asphalt ribbon)
    for (const dLat of dashLats) {
      const ax = sa.x + sa.nx * dLat, az = sa.z + sa.nz * dLat;
      const bx = sb.x + sb.nx * dLat, bz = sb.z + sb.nz * dLat;
      const dx = bx - ax, dz = bz - az;
      const horiz = Math.hypot(dx, dz);
      const yaw = Math.atan2(-dz, dx);
      const slope = Math.atan2(sb.y - sa.y, horiz);
      const dashL = Math.min(3.4, horiz * 0.48);
      m.box(dashL, 0.03, 0.13, (ax + bx) * 0.5, (sa.y + sb.y) * 0.5 + 0.042, (az + bz) * 0.5, P.stripeWhite, 0, yaw, 0, slope);
    }

    // Raised concrete Jersey center median barrier down the middle of 4-lane divided Harrison Bridge
    if (divided) {
      segBox(sa, sb, 0, 0.16, 0.32, 0.75, P.concrete, 4, 0.35);
      segBox(sa, sb, 0, 0.62, 0.60, 0.42, P.concreteLight, 4, 0.35);
    }

    // Longitudinal painted Indiana DOT steel I-beam girders beneath the deck
    for (let g = 0; g < girderCount; g++) {
      const gFrac = -0.82 + (g / (girderCount - 1)) * 1.64;
      const gOff = gFrac * halfW;
      segBox(sa, sb, gOff, -1.28, 1.38, 0.24, P.steelGirder, 0, 0.35);
      segBox(sa, sb, gOff, -1.94, 0.14, 0.56, P.steel, 0, 0.35);
    }
    // Cross-diaphragm steel bracing between girders at even segment midpoints
    if (i % 2 === 0) {
      m.box(0.18, 0.85, halfW * 1.66, sm.x, sm.y - 1.32, sm.z, P.steel, 0, sm.yaw);
    }

    // Tapered concrete Jersey barriers + dark galvanized steel bridge guardrails along BOTH exact outer edges
    for (const bOff of [leftEdge - 0.16, rightEdge + 0.16]) {
      segBox(sa, sb, bOff, 0.18, 0.36, 0.56, P.concrete, 4, 0.35);
      segBox(sa, sb, bOff, 0.66, 0.64, 0.32, P.concreteLight, 4, 0.35);
      segBox(sa, sb, bOff, 1.48, 0.075, 0.095, P.steel, 0, 0.35);
      segBox(sa, sb, bOff, 1.20, 0.055, 0.075, P.steel, 0, 0.35);

      const chordH = Math.hypot(sb.x - sa.x, sb.z - sa.z);
      const posts = Math.max(2, Math.round(chordH / 2.8));
      for (let p = 0; p < posts; p++) {
        const sp = sampleBridgeSpan(span, ta + ((p + 0.5) / posts) * (tb - ta));
        const stx = sp.x + sp.nx * bOff, stz = sp.z + sp.nz * bOff;
        m.box(0.08, 0.56, 0.09, stx, sp.y + 1.24, stz, P.steel, 0, sp.yaw);
      }
    }
  }

  // Flush Concrete Abutments & Parallel Cheek Walls at BOTH ends anchored cleanly UNDER the deck (zero road intrusion!)
  for (const endIdx of [0, 1]) {
    const dir = endIdx === 0 ? -1 : 1;
    const s = sampleBridgeSpan(span, endIdx);
    const bankFloor = Math.min(
      baseG(s.x, s.z),
      baseG(s.x + s.nx * (leftEdge - 1.5), s.z + s.nz * (leftEdge - 1.5)),
      baseG(s.x + s.nx * (rightEdge + 1.5), s.z + s.nz * (rightEdge + 1.5))
    ) - 3.5;
    // Tuck breastwall strictly downward from deck soffit (top GUARANTEED at abTop = s.y - 0.42, zero road protrusion!)
    const abTop = s.y - 0.42;
    const abH = Math.max(4.2, abTop - bankFloor);
    const abX = s.x + s.nx * structCenter - s.ux * dir * 0.95, abZ = s.z + s.nz * structCenter - s.uz * dir * 0.95;
    m.box(2.4, abH, structHalfW * 2 + 1.2, abX, abTop - abH * 0.5, abZ, P.concretePier, 4, s.yaw);
    // Compact parallel cheek/parapet return walls aligned strictly with outer bridge barriers (anchored downward from wTop!)
    for (const cOff of [leftEdge - 0.28, rightEdge + 0.28]) {
      const wx = s.x + s.nx * cOff + s.ux * dir * 1.45;
      const wz = s.z + s.nz * cOff + s.uz * dir * 1.45;
      const wFloor = baseG(wx, wz) - 2.6;
      const wTop = s.y + 0.85;
      const wH = Math.max(2.6, wTop - wFloor);
      m.box(3.1, wH, 0.56, wx, wTop - wH * 0.5, wz, P.concrete, 4, s.yaw);
      m.box(3.2, 0.16, 0.66, wx, wTop + 0.08, wz, P.concreteLight, 4, s.yaw);
    }
  }

  // Heavy tapered Indiana DOT concrete river piers with angled upstream/downstream icebreaker cutwaters
  for (let i = 1; i < pierCount; i++) {
    const s = sampleBridgeSpan(span, i / pierCount);
    const pierTop = s.y - 2.02;
    const pierFloor = Math.min(riverBedY, baseG(s.x, s.z) - 2.4);
    const h = Math.max(5.5, pierTop - pierFloor);
    m.box(2.55, 1.25, halfW * 2 + 0.6, s.x, pierTop - 0.58, s.z, P.concretePier, 4, s.yaw);
    m.box(2.85, 0.28, halfW * 2 + 1.0, s.x, pierTop + 0.08, s.z, P.limestone, 3, s.yaw);
    m.box(2.45, h * 0.45, halfW * 1.78, s.x, pierFloor + h * 0.225, s.z, P.concreteDark, 4, s.yaw);
    m.box(1.95, h * 0.56, halfW * 1.62, s.x, pierFloor + h * 0.72, s.z, P.concretePier, 4, s.yaw);
    for (const side of [-1, 1]) {
      const nxp = s.x + s.nx * side * (halfW * 0.82 + 0.45);
      const nzp = s.z + s.nz * side * (halfW * 0.82 + 0.45);
      m.cyl(0.95, 1.38, h * 0.76, 4, nxp, pierFloor + h * 0.38, nzp, P.concreteDark, 4, s.yaw + Math.PI * 0.25);
      m.cyl(0.18, 1.08, 1.05, 4, nxp, pierFloor + h * 0.76 + 0.48, nzp, P.limestone, 3, s.yaw + Math.PI * 0.25);
      m.box(2.2, 0.26, 1.10, nxp, pierTop - 1.25, nzp, P.limestoneLight, 3, s.yaw);

      const gx = s.x + s.nx * side * (halfW + 0.25);
      const gz = s.z + s.nz * side * (halfW + 0.25);
      const pGlow = new T.BoxGeometry(2.0, 0.16, 0.18);
      pGlow.rotateY(s.yaw);
      pGlow.translate(gx, pierTop - 0.22, gz);
      pierGlowGeos.push(pGlow);
    }
  }

  // Subtle evening under-girder architectural accent uplights at mid-spans
  for (let i = 0; i < pierCount; i++) {
    const s = sampleBridgeSpan(span, (i + 0.5) / pierCount);
    for (const side of [-1, 1]) {
      const gx = s.x + s.nx * side * (halfW + 0.12);
      const gz = s.z + s.nz * side * (halfW + 0.12);
      const uGlow = new T.BoxGeometry(6.2, 0.14, 0.16);
      uGlow.rotateY(s.yaw);
      uGlow.translate(gx, s.y - 1.88, gz);
      pierGlowGeos.push(uGlow);
    }
  }

  // Tall silver galvanized highway cobra-head streetlamps staggered along both bridge sides
  const lamps = Math.max(4, Math.floor(len / lampStep));
  for (let i = 1; i < lamps; i++) {
    const s = sampleBridgeSpan(span, i / lamps);
    const side = i % 2 === 0 ? 1 : -1;
    const lx = s.x + s.nx * side * (halfW + 0.14);
    const lz = s.z + s.nz * side * (halfW + 0.14);
    m.box(0.38, 0.18, 0.38, lx, s.y + 1.02, lz, P.steel, 0, s.yaw);
    m.cyl(0.085, 0.155, 7.6, 6, lx, s.y + 4.82, lz, P.galvanized, 2);
    const a1x = s.x + s.nx * side * (halfW - 0.65), a1z = s.z + s.nz * side * (halfW - 0.65);
    const a2x = s.x + s.nx * side * (halfW - 2.05), a2z = s.z + s.nz * side * (halfW - 2.05);
    m.wire(lx, s.y + 8.45, lz, a1x, s.y + 8.82, a1z, 0.085, P.galvanized);
    m.wire(a1x, s.y + 8.82, a1z, a2x, s.y + 8.74, a2z, 0.075, P.galvanized);
    const fx = s.x + s.nx * side * (halfW - 2.25), fz = s.z + s.nz * side * (halfW - 2.25);
    m.box(0.46, 0.15, 0.88, fx, s.y + 8.76, fz, P.galvanized, 2, s.yaw);
    const lens = new T.BoxGeometry(0.34, 0.09, 0.62);
    lens.rotateY(s.yaw);
    lens.translate(fx, s.y + 8.66, fz);
    lampGeos.push(lens);
  }
}

function buildRoadBridges(scene, world, material, glowList) {
  const hGroup = new T.Group();
  hGroup.name = 'Harrison Street Bridge';
  const hm = makeBatch();
  const hLamps = [];
  const hPierGlows = [];
  buildPolyHighwayBridge(world, hm, hLamps, hPierGlows, HARRISON_SPAN, {
    segs: 26, pierCount: 6, lampStep: 36, riverBedY: -37.6, divided: true,
  });
  const hMesh = hm.build(material, 'Harrison Bridge Structure', true);
  if (hMesh) hGroup.add(hMesh);
  const hGlow = makeGlowMesh(hLamps, '#fff2d8', '#ffd182', 0.18, 2.0, glowList, 'Harrison Bridge Lights');
  if (hGlow) hGroup.add(hGlow);
  const hAccent = makeGlowMesh(hPierGlows, '#ffe4b5', '#ffba5c', 0.0, 1.55, glowList, 'Harrison Bridge Pier Accents');
  if (hAccent) hGroup.add(hAccent);
  scene.add(hGroup);

  const sGroup = new T.Group();
  sGroup.name = 'Columbia and South Street Bridges';
  const sm = makeBatch();
  const sLamps = [];
  const sPierGlows = [];
  buildPolyHighwayBridge(world, sm, sLamps, sPierGlows, COLUMBIA_SPAN, {
    segs: 28, pierCount: 5, lampStep: 38, riverBedY: -37.6, sidewalkSide: -1, roadHalfW: 4.3, yellowEdgeSide: 1,
  });
  buildPolyHighwayBridge(world, sm, sLamps, sPierGlows, SOUTH_SPAN, {
    segs: 24, pierCount: 6, lampStep: 42, riverBedY: -37.6, sidewalkSide: 1, roadHalfW: 5.0, yellowEdgeSide: -1,
  });
  const sMesh = sm.build(material, 'Columbia and South Bridges Structure', true);
  if (sMesh) sGroup.add(sMesh);
  const sGlow = makeGlowMesh(sLamps, '#fff2d8', '#ffd182', 0.18, 2.0, glowList, 'South Bridges Lights');
  if (sGlow) sGroup.add(sGlow);
  const sAccent = makeGlowMesh(sPierGlows, '#ffe4b5', '#ffba5c', 0.0, 1.55, glowList, 'South Bridges Pier Accents');
  if (sAccent) sGroup.add(sAccent);
  scene.add(sGroup);

  return [
    { group: hGroup, x: 1416.0, z: 371.0, radius: 520 },
    { group: sGroup, x: 1315.0, z: 1142.0, radius: 520 },
  ];
}

// ============================================================================
// 3. PURDUE CREW BOATHOUSE (283273616) + FLOATING ROWING DOCK & RACING SHELLS
// ============================================================================
function buildPurdueCrewBoathouse(scene, world, material, glowList, signAtlas) {
  const b = world.buildings.find((r) => r.id === PURDUE_CREW_ID);
  if (!b) return null;

  const group = new T.Group();
  group.name = 'Purdue Crew Boathouse';
  const m = makeBatch();
  const glowGeos = [];
  const y = b.y;
  const cx = 1335.2, cz = 613.6;

  m.extrude(b.ring, y - 2.0, 2.5, P.concreteDark, 4);
  m.extrude(b.ring, y + 0.5, 4.4, P.brick, 1);
  m.extrude(b.ring, y + 4.9, 0.36, P.limestone, 3);
  m.extrude(b.ring, y + 5.26, 4.1, P.stucco, 3);
  m.extrude(b.ring, y + 9.36, 0.45, P.roofBronze, 2);

  // Silver-gray standing-seam gabled roof (ridge running E-W matching 2025 5cm aerial)
  m.box(44.2, 0.55, 39.6, cx, y + 10.0, cz, P.roofBronze, 2);
  const roofPitch = 0.20;
  m.box(44.4, 0.45, 20.6, cx, y + 11.8, cz - 9.8, '#9fa5a8', 2, 0, -roofPitch, 0);
  m.box(44.4, 0.45, 20.6, cx, y + 11.8, cz + 9.8, '#9fa5a8', 2, 0, roofPitch, 0);
  m.box(44.6, 0.55, 1.3, cx, y + 13.85, cz, P.roofBronze, 2);
  m.box(9.5, 2.1, 4.4, cx - 2.0, y + 11.2, cz + 17.5, '#8a9196', 2);
  for (const gx of [1314.1, 1356.3]) {
    m.box(0.5, 2.2, 24.0, gx, y + 11.2, cz, P.stucco, 3);
    m.box(0.5, 1.4, 12.0, gx, y + 12.8, cz, P.stucco, 3);
  }
  // North concrete shell-storage yard & 2 rowing-shell trailers
  const northYardY = world.ground(cx, 586.0);
  m.box(38.0, 0.35, 16.0, cx, northYardY - 0.05, 586.5, P.concrete, 4);
  for (const tx of [1323.0, 1335.0]) {
    m.box(2.1, 0.22, 13.5, tx, northYardY + 0.55, 578.0, P.steel, 0);
    m.box(0.18, 2.4, 12.8, tx, northYardY + 1.8, 578.0, P.steel, 0);
    for (const ty of [1.2, 2.0, 2.7]) m.box(2.6, 0.09, 0.14, tx, northYardY + ty, 578.0, P.gold, 3);
  }

  // East river-facing facade: 4 dark shell-bay doors + 2nd-floor Alumni Lounge overlook glazing
  for (let i = 0; i < 4; i++) {
    const bz = 600.8 + i * 8.5;
    m.box(0.45, 3.6, 6.4, 1356.4, y + 2.3, bz, P.steel, 0);
    m.box(0.60, 0.32, 6.8, 1356.5, y + 4.25, bz, P.limestone, 3);
    m.box(0.38, 2.75, 6.6, 1356.4, y + 7.25, bz, P.glassWarm, 5);
    m.box(0.55, 2.95, 0.22, 1356.5, y + 7.25, bz, P.roofBronze, 0);
    const sc = new T.BoxGeometry(0.28, 0.22, 0.36);
    sc.translate(1356.85, y + 4.6, bz);
    glowGeos.push(sc);
  }
  m.box(3.0, 0.28, 35.5, 1357.8, y + 5.15, cz, P.concreteLight, 4);
  m.box(0.10, 1.05, 35.5, 1359.2, y + 5.75, cz, P.iron, 0);

  for (let i = 0; i < 4; i++) {
    const bz = 600.8 + i * 8.5;
    m.box(0.35, 2.5, 5.6, 1314.0, y + 7.2, bz, P.glassCool, 6);
  }
  m.box(4.2, 0.42, 9.0, 1312.2, y + 3.9, cz, P.roofBronze, 2);

  // Concrete boat launch apron + terrain-hugging gangway ramp down to floating Wabash River rowing dock
  const apronY = Math.max(world.ground(1358.0, cz), world.ground(1369.0, cz), world.ground(1380.0, cz)) + 0.30;
  m.box(26.0, 1.35, 34.0, 1369.5, apronY - 0.67, cz, P.concrete, 4);

  const waterY = world.ground(1408.0, cz) + 0.26;
  const bankTopY = Math.max(apronY - 0.04, world.ground(1381.0, cz) + 0.34);
  const gangSegs = 4;
  const gx0 = 1381.0, gx1 = 1392.5;
  for (let i = 0; i < gangSegs; i++) {
    const t0 = i / gangSegs, t1 = (i + 1) / gangSegs;
    const ax = gx0 + (gx1 - gx0) * t0, bx = gx0 + (gx1 - gx0) * t1;
    const linA = bankTopY + (waterY + 0.22 - bankTopY) * t0;
    const linB = bankTopY + (waterY + 0.22 - bankTopY) * t1;
    const ya = Math.max(linA, world.ground(ax, cz) + 0.34);
    const yb = Math.max(linB, world.ground(bx, cz) + 0.34);
    const segLen = Math.hypot(bx - ax, yb - ya) + 0.08;
    const segPitch = Math.atan2(yb - ya, bx - ax);
    const mx = (ax + bx) * 0.5, my = (ya + yb) * 0.5;
    m.box(segLen, 0.36, 3.3, mx, my - 0.12, cz, P.concreteLight, 4, 0, 0, segPitch);
    for (const s of [-1.52, 1.52]) {
      m.box(segLen, 0.08, 0.08, mx, my + 0.96, cz + s, P.steel, 0, 0, 0, segPitch);
    }
  }

  const dockX = 1395.2, dockL = 37.0, dockW = 5.4;
  m.box(dockW, 0.34, dockL, dockX, waterY + 0.22, cz, P.woodDeck, 0);
  m.box(dockW + 0.25, 0.36, dockL + 0.25, dockX, waterY - 0.06, cz, P.dockFloat, 0);
  for (const pz of [596.5, 608.0, 619.2, 630.8]) {
    m.cyl(0.22, 0.24, 5.2, 7, dockX + 2.9, waterY - 0.5, pz, P.steel, 0);
    const bl = new T.CylinderGeometry(0.10, 0.10, 0.22, 6);
    bl.translate(dockX + 2.9, waterY + 2.18, pz);
    glowGeos.push(bl);
  }

  // Two sleek moored 8-oared Purdue Crew racing shells alongside the floating dock
  for (const [sx, sz] of [[1399.0, 605.0], [1399.0, 622.5]]) {
    const sy = waterY + 0.20;
    m.box(0.62, 0.28, 11.2, sx, sy, sz, P.black, 0);
    m.box(0.66, 0.08, 11.3, sx, sy + 0.14, sz, P.goldBright, 3);
    m.cyl(0.03, 0.31, 3.6, 5, sx, sy, sz - 7.4, P.black, 0, 0, -Math.PI * 0.5);
    m.cyl(0.03, 0.31, 3.6, 5, sx, sy, sz + 7.4, P.black, 0, 0, Math.PI * 0.5);
    for (let k = 0; k < 8; k++) {
      const oz = sz - 4.55 + k * 1.3;
      const side = k % 2 === 0 ? 1 : -1;
      m.box(0.85, 0.05, 0.06, sx + side * 0.65, sy + 0.18, oz, P.white, 0);
      m.box(2.8, 0.05, 0.07, sx + side * 1.4, sy + 0.18, oz + 0.15, P.gold, 3, side * 0.12);
    }
  }

  const struct = m.build(material, 'Purdue Crew Boathouse Structure', true);
  if (struct) group.add(struct);
  const lights = makeGlowMesh(glowGeos, '#fff4dc', '#ffc966', 0.15, 2.1, glowList, 'Purdue Crew Lights');
  if (lights) group.add(lights);

  const eastSign = signAtlas.makeSign(0, 15.0, 2.2, 'Purdue Crew River Sign');
  eastSign.position.set(1356.9, y + 9.45, cz);
  eastSign.rotation.y = Math.PI * 0.5;
  group.add(eastSign);
  const westSign = signAtlas.makeSign(1, 16.0, 2.1, 'Purdue Crew West Sign');
  westSign.position.set(1313.5, y + 9.45, cz);
  westSign.rotation.y = -Math.PI * 0.5;
  group.add(westSign);

  scene.add(group);
  return { group, x: cx, z: cz, radius: 500 };
}

// ============================================================================
// 4. TAPAWINGO PARK, RIVERSIDE SKATING CENTER (547374963) & ANIMATED SKATERS
// ============================================================================
function buildAnimatedSkaters(material, rx, rz, rYaw, rY, straightHalf, rad) {
  const cosR = Math.cos(rYaw), sinR = Math.sin(rYaw);
  const toWorld = (lx, lz) => [rx + lx * cosR + lz * sinR, rz - lx * sinR + lz * cosR];

  // Parameterize continuous stadium oval of radius trackR and straight segment 2*straightHalf
  function sampleOval(trackR, sDist) {
    const straightLen = straightHalf * 2;
    const arcLen = Math.PI * trackR;
    const perim = 2 * straightLen + 2 * arcLen;
    let d = ((sDist % perim) + perim) % perim;
    let lx, lz, dirX, dirZ, onTurn = 0;

    if (d < straightLen) {
      // +X straight heading toward +Z
      lx = trackR;
      lz = -straightHalf + d;
      dirX = 0; dirZ = 1;
    } else if (d < straightLen + arcLen) {
      // +Z semicircle: angle 0 -> PI
      const a = ((d - straightLen) / arcLen) * Math.PI;
      lx = Math.cos(a) * trackR;
      lz = straightHalf + Math.sin(a) * trackR;
      dirX = -Math.sin(a); dirZ = Math.cos(a);
      onTurn = 1;
    } else if (d < 2 * straightLen + arcLen) {
      // -X straight heading toward -Z
      lx = -trackR;
      lz = straightHalf - (d - straightLen - arcLen);
      dirX = 0; dirZ = -1;
    } else {
      // -Z semicircle: angle PI -> 2*PI
      const a = Math.PI + ((d - 2 * straightLen - arcLen) / arcLen) * Math.PI;
      lx = Math.cos(a) * trackR;
      lz = -straightHalf + Math.sin(a) * trackR;
      dirX = -Math.sin(a); dirZ = Math.cos(a);
      onTurn = 1;
    }
    const [wx, wz] = toWorld(lx, lz);
    const wdx = dirX * cosR + dirZ * sinR;
    const wdz = -dirX * sinR + dirZ * cosR;
    return { wx, wz, heading: Math.atan2(wdx, wdz), onTurn };
  }

  const jacketCols = ['#e3c98a', '#b53939', '#2b4d74', '#396b4e', '#d96f45', '#2f7f8c', '#6c4178', '#dad4c8'];
  const scarfCols = ['#1e2126', '#f2ead8', '#e3c98a', '#c94c38', '#223344', '#e3c98a', '#f2ead8', '#242930'];
  const skaters = [];
  const parts = []; // { basePos, baseNrm, offset, count, skaterIdx, limb }
  const allColors = [];
  const allFinishes = [];
  let totalVerts = 0;

  function pushBox(w, h, d, lx, ly, lz, color, finish, skaterIdx, limb = 0) {
    const g0 = new T.BoxGeometry(w, h, d);
    g0.translate(lx, ly, lz);
    const g = g0.toNonIndexed();
    g0.dispose();
    g.deleteAttribute('uv');
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const count = g.attributes.position.count;
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) {
      allColors.push(rgb.r, rgb.g, rgb.b);
      allFinishes.push(finish);
    }
    parts.push({
      basePos: new Float32Array(p),
      baseNrm: new Float32Array(n),
      offset: totalVerts,
      count,
      skaterIdx,
      limb, // 0 = torso/head, 1 = left leg, 2 = right leg
    });
    totalVerts += count;
    g.dispose();
  }

  const count = 8;
  for (let i = 0; i < count; i++) {
    skaters.push({
      trackR: 4.8 + (i % 4) * 1.25 + (i >= 4 ? 0.55 : 0),
      phase: i * 9.8,
      speed: 2.85 + (i % 3) * 0.52 + (i >= 5 ? 0.25 : 0),
      strideFreq: 4.2 + (i % 3) * 0.45,
      x: rx, z: rz, heading: 0, lean: 0,
    });
    const jacket = jacketCols[i];
    const scarf = scarfCols[i];
    const skin = i % 3 === 0 ? P.skinWarm : P.skin;
    const trousers = i % 2 === 0 ? '#232830' : '#353d4a';
    // Torso, scarf collar, head, beanie cap, arms (limb = 0)
    pushBox(0.42, 0.58, 0.24, 0, 1.06, 0, jacket, 0, i, 0);
    pushBox(0.44, 0.10, 0.27, 0, 1.36, 0, scarf, 0, i, 0);
    pushBox(0.24, 0.24, 0.24, 0, 1.54, 0.02, skin, 0, i, 0);
    pushBox(0.26, 0.11, 0.26, 0, 1.68, 0.02, jacket, 0, i, 0);
    pushBox(0.11, 0.44, 0.11, -0.27, 1.04, 0.04, jacket, 0, i, 0);
    pushBox(0.11, 0.44, 0.11, 0.27, 1.04, -0.04, jacket, 0, i, 0);
    // Left & right skating legs + boots (limb = 1 / 2) relative to hip pivot y=0.76
    pushBox(0.14, 0.68, 0.15, -0.11, -0.34, 0, trousers, 0, i, 1);
    pushBox(0.14, 0.11, 0.26, -0.11, -0.70, 0.04, P.black, 0, i, 1);
    pushBox(0.14, 0.68, 0.15, 0.11, -0.34, 0, trousers, 0, i, 2);
    pushBox(0.14, 0.11, 0.26, 0.11, -0.70, 0.04, P.black, 0, i, 2);
  }

  const dynPos = new Float32Array(totalVerts * 3);
  const dynNrm = new Float32Array(totalVerts * 3);
  const geo = new T.BufferGeometry();
  const posAttr = new T.BufferAttribute(dynPos, 3).setUsage(T.DynamicDrawUsage);
  const nrmAttr = new T.BufferAttribute(dynNrm, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('normal', nrmAttr);
  geo.setAttribute('color', new T.Float32BufferAttribute(allColors, 3));
  geo.setAttribute('finish', new T.BufferAttribute(new Uint8Array(allFinishes), 1));
  geo.boundingSphere = new T.Sphere(new T.Vector3(rx, rY + 1.0, rz), rad + straightHalf + 4);

  const mesh = new T.Mesh(geo, material);
  mesh.name = 'Riverside Skating Center Skaters';
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;

  const baseY = rY + 0.26;
  const hipY = 0.76;

  function updateSkaters(seconds) {
    for (let i = 0; i < skaters.length; i++) {
      const s = skaters[i];
      const st = sampleOval(s.trackR, s.phase + seconds * s.speed);
      s.x = st.wx;
      s.z = st.wz;
      s.heading = st.heading;
      const targetLean = st.onTurn ? -0.18 : Math.sin(seconds * s.strideFreq + i) * 0.05;
      s.lean += (targetLean - s.lean) * 0.15;
    }

    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const part = parts[pIdx];
      const s = skaters[part.skaterIdx];
      const cosH = Math.cos(s.heading), sinH = Math.sin(s.heading);
      const cosL = Math.cos(s.lean), sinL = Math.sin(s.lean);
      const srcP = part.basePos;
      const srcN = part.baseNrm;
      let dst = part.offset * 3;
      const vCount = part.count;

      if (part.limb === 0) {
        const bob = Math.abs(Math.sin(seconds * s.strideFreq + part.skaterIdx)) * 0.035;
        for (let i = 0; i < vCount; i++) {
          const j = i * 3;
          const x0 = srcP[j], y0 = srcP[j + 1] + bob, z0 = srcP[j + 2];
          // Carve lean around local Z
          const lx = x0 * cosL - y0 * sinL;
          const ly = x0 * sinL + y0 * cosL;
          dynPos[dst] = s.x + lx * cosH + z0 * sinH;
          dynPos[dst + 1] = baseY + ly;
          dynPos[dst + 2] = s.z - lx * sinH + z0 * cosH;

          const nx0 = srcN[j], ny0 = srcN[j + 1], nz0 = srcN[j + 2];
          const lnx = nx0 * cosL - ny0 * sinL;
          const lny = nx0 * sinL + ny0 * cosL;
          dynNrm[dst] = lnx * cosH + nz0 * sinH;
          dynNrm[dst + 1] = lny;
          dynNrm[dst + 2] = -lnx * sinH + nz0 * cosH;
          dst += 3;
        }
      } else {
        const stride = Math.sin(seconds * s.strideFreq + part.skaterIdx) * 0.34 * (part.limb === 1 ? 1 : -1);
        const cS = Math.cos(stride), sS = Math.sin(stride);
        for (let i = 0; i < vCount; i++) {
          const j = i * 3;
          const x0 = srcP[j], y0 = srcP[j + 1], z0 = srcP[j + 2];
          // Swing leg around local X at hip pivot
          const y1 = hipY + y0 * cS - z0 * sS;
          const z1 = y0 * sS + z0 * cS;
          const lx = x0 * cosL - y1 * sinL;
          const ly = x0 * sinL + y1 * cosL;
          dynPos[dst] = s.x + lx * cosH + z1 * sinH;
          dynPos[dst + 1] = baseY + ly;
          dynPos[dst + 2] = s.z - lx * sinH + z1 * cosH;

          const nx0 = srcN[j], ny0 = srcN[j + 1], nz0 = srcN[j + 2];
          const ny1 = ny0 * cS - nz0 * sS;
          const nz1 = ny0 * sS + nz0 * cS;
          const lnx = nx0 * cosL - ny1 * sinL;
          const lny = nx0 * sinL + ny1 * cosL;
          dynNrm[dst] = lnx * cosH + nz1 * sinH;
          dynNrm[dst + 1] = lny;
          dynNrm[dst + 2] = -lnx * sinH + nz1 * cosH;
          dst += 3;
        }
      }
    }
    posAttr.needsUpdate = true;
    nrmAttr.needsUpdate = true;
  }

  updateSkaters(0);
  return { mesh, updateSkaters };
}

function addPicnicTable(m, x, y, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const rot = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  // Timber tabletop
  m.box(2.15, 0.08, 0.86, x, y + 0.76, z, P.woodDeck, 0, yaw);
  // Dual benches
  for (const side of [-0.68, 0.68]) {
    const [bx, bz] = rot(0, side);
    m.box(2.15, 0.07, 0.30, bx, y + 0.45, bz, P.wood, 0, yaw);
  }
  // Iron A-frame legs + crossbars
  for (const lx of [-0.72, 0.72]) {
    const [ax, az] = rot(lx, 0);
    m.box(0.08, 0.08, 1.56, ax, y + 0.40, az, P.iron, 0, yaw);
    for (const side of [-0.36, 0.36]) {
      const [fx, fz] = rot(lx, side);
      m.box(0.07, 0.78, 0.08, fx, y + 0.38, fz, P.iron, 0, yaw, side > 0 ? 0.28 : -0.28);
    }
  }
}

function buildTapawingoAndSkating(scene, world, material, glowList, signAtlas) {
  const b = world.buildings.find((r) => r.id === SKATING_CENTER_ID);
  const group = new T.Group();
  group.name = 'Tapawingo Park and Riverside Skating Center';
  const m = makeBatch();
  const lampGeos = [];

  if (b) {
    const y = b.y;
    m.extrude(b.ring, y - 1.4, 1.8, P.limestone, 3);
    m.extrude(b.ring, y + 0.4, 4.2, P.brick, 1);
    m.extrude(b.ring, y + 4.6, 0.35, P.limestone, 3);
    m.extrude(b.ring, y + 4.95, 1.35, P.glassWarm, 5);
    m.extrude(b.ring, y + 6.30, 0.55, P.roofBronze, 2);

    const sign = signAtlas.makeSign(2, 12.6, 1.55, 'Skating Center Sign');
    sign.position.set(1262.1, y + 5.2, 864.2);
    sign.rotation.y = -0.41;
    group.add(sign);
  }

  // Iconic 120x70 ft Outdoor Oval Ice / Roller Skating Rink directly SW of pavilion
  const rx = 1255.2, rz = 883.5;
  const rYaw = -0.41;
  const rY = world.ground(rx, rz) + 0.08;
  const straightHalf = 7.8;
  const rad = 10.6;

  // Clean continuous counterclockwise stadium oval (zero figure-8 crossover!)
  const ovalPts = [];
  const cosR = Math.cos(rYaw), sinR = Math.sin(rYaw);
  const toWorld = (lx, lz) => [rx + lx * cosR + lz * sinR, rz - lx * sinR + lz * cosR];
  const arcSteps = 12;
  for (let i = 0; i <= arcSteps; i++) {
    const a = (i / arcSteps) * Math.PI;
    ovalPts.push([Math.cos(a) * rad, straightHalf + Math.sin(a) * rad]);
  }
  for (let i = 0; i <= arcSteps; i++) {
    const a = Math.PI + (i / arcSteps) * Math.PI;
    ovalPts.push([Math.cos(a) * rad, -straightHalf + Math.sin(a) * rad]);
  }

  const rinkShape = new T.Shape();
  rinkShape.moveTo(ovalPts[0][0], -ovalPts[0][1]);
  for (let i = 1; i < ovalPts.length; i++) rinkShape.lineTo(ovalPts[i][0], -ovalPts[i][1]);
  rinkShape.closePath();
  const rinkSurfaceGeo = new T.ShapeGeometry(rinkShape, 1);
  rinkSurfaceGeo.rotateX(-Math.PI * 0.5);
  rinkSurfaceGeo.rotateY(rYaw);
  rinkSurfaceGeo.translate(rx, rY + 0.24, rz);
  const rinkMat = new T.MeshStandardMaterial({
    color: '#b6b8b5',
    roughness: 0.55,
    metalness: 0.08,
  });
  const rinkMesh = new T.Mesh(rinkSurfaceGeo, rinkMat);
  rinkMesh.name = 'Riverside Skating Oval Surface';
  rinkMesh.receiveShadow = true;
  rinkMesh.matrixAutoUpdate = false;
  rinkMesh.updateMatrix();
  group.add(rinkMesh);

  for (let i = 0; i < ovalPts.length; i++) {
    const a = ovalPts[i], bPt = ovalPts[(i + 1) % ovalPts.length];
    const segL = Math.hypot(bPt[0] - a[0], bPt[1] - a[1]);
    if (segL < 0.05) continue;
    const mx = (a[0] + bPt[0]) * 0.5, mz = (a[1] + bPt[1]) * 0.5;
    if (mz < -straightHalf - rad * 0.82 && Math.abs(mx) < 2.2) continue;
    const [wx, wz] = toWorld(mx, mz);
    const segYaw = rYaw + Math.atan2(-(bPt[1] - a[1]), bPt[0] - a[0]);
    m.box(segL + 0.08, 1.12, 0.24, wx, rY + 0.68, wz, P.white, 0, segYaw);
    m.box(segL + 0.08, 0.18, 0.28, wx, rY + 0.22, wz, P.gold, 3, segYaw);
    m.box(segL + 0.08, 0.10, 0.28, wx, rY + 1.28, wz, P.rinkRed, 0, segYaw);
  }

  // 4 tall skating-rink light poles + festive warm café string lights draped around & crisscrossed overhead
  const poleLocals = [[-12.2, -9.5], [12.2, -9.5], [12.2, 9.5], [-12.2, 9.5]];
  const poleTops = [];
  for (const [lx, lz] of poleLocals) {
    const [wx, wz] = toWorld(lx, lz);
    const ly = world.ground(wx, wz);
    m.cyl(0.11, 0.16, 8.2, 6, wx, ly + 4.1, wz, P.iron, 0);
    const fx = new T.BoxGeometry(1.1, 0.35, 0.45);
    fx.rotateY(rYaw);
    fx.translate(wx, ly + 8.35, wz);
    lampGeos.push(fx);
    poleTops.push([wx, ly + 7.75, wz]);
  }
  // Perimeter café light loops + overhead diagonal X-strands across the oval
  for (let i = 0; i < 4; i++) {
    const a = poleTops[i], c = poleTops[(i + 1) % 4];
    addCatenaryStringLights(m, lampGeos, a[0], a[1], a[2], c[0], c[1], c[2], 1.15, 7, 0.12);
  }
  addCatenaryStringLights(m, lampGeos, poleTops[0][0], poleTops[0][1], poleTops[0][2], poleTops[2][0], poleTops[2][1], poleTops[2][2], 1.65, 9, 0.12);
  addCatenaryStringLights(m, lampGeos, poleTops[1][0], poleTops[1][1], poleTops[1][2], poleTops[3][0], poleTops[3][1], poleTops[3][2], 1.65, 9, 0.12);

  // 8 animated skaters gliding smoothly around the skating oval (1 draw call)
  const skaters = buildAnimatedSkaters(material, rx, rz, rYaw, rY, straightHalf, rad);
  group.add(skaters.mesh);

  // Tapawingo Park Picnic Pavilion / Shelter on open park lawn between Skating Center and River Overlook
  const pavX = 1290.0, pavZ = 862.0, pavYaw = -0.38;
  const pavCos = Math.cos(pavYaw), pavSin = Math.sin(pavYaw);
  const pavPt = (lx, lz) => [pavX + lx * pavCos + lz * pavSin, pavZ - lx * pavSin + lz * pavCos];
  const pavSlabTop = Math.max(
    world.ground(pavX, pavZ),
    world.ground(...pavPt(-5.2, -3.5)),
    world.ground(...pavPt(5.2, -3.5)),
    world.ground(...pavPt(-5.2, 3.5)),
    world.ground(...pavPt(5.2, 3.5))
  ) + 0.14;
  const pavSlabBase = Math.min(
    world.ground(...pavPt(-5.2, -3.5)),
    world.ground(...pavPt(5.2, 3.5)),
    world.ground(...pavPt(5.2, -3.5)),
    world.ground(...pavPt(-5.2, 3.5))
  ) - 0.85;
  const pavSlabH = Math.max(0.8, pavSlabTop - pavSlabBase);
  m.box(11.0, pavSlabH, 7.6, pavX, pavSlabBase + pavSlabH * 0.5, pavZ, P.concrete, 4, pavYaw);
  m.box(11.2, 0.16, 7.8, pavX, pavSlabTop - 0.04, pavZ, P.limestone, 3, pavYaw);

  // 6 limestone-pedestal & heavy cedar timber columns
  for (const lx of [-4.6, 0, 4.6]) {
    for (const lz of [-3.1, 3.1]) {
      const [px, pz] = pavPt(lx, lz);
      m.box(0.64, 0.95, 0.64, px, pavSlabTop + 0.48, pz, P.limestone, 3, pavYaw);
      m.box(0.74, 0.12, 0.74, px, pavSlabTop + 0.98, pz, P.stoneDark, 3, pavYaw);
      m.box(0.26, 2.55, 0.26, px, pavSlabTop + 2.28, pz, P.woodDark, 0, pavYaw);
    }
  }
  // Timber fascia beams + gabled bronze standing-seam pavilion roof
  for (const lz of [-3.1, 3.1]) {
    const [bx, bz] = pavPt(0, lz);
    m.box(10.6, 0.34, 0.26, bx, pavSlabTop + 3.58, bz, P.woodDark, 0, pavYaw);
  }
  const pavPitch = 0.25;
  const [rnX, rnZ] = pavPt(0, -2.18);
  const [rsX, rsZ] = pavPt(0, 2.18);
  m.box(12.2, 0.22, 4.65, rnX, pavSlabTop + 4.18, rnZ, P.roofBronze, 2, pavYaw, -pavPitch, 0);
  m.box(12.2, 0.22, 4.65, rsX, pavSlabTop + 4.18, rsZ, P.roofBronze, 2, pavYaw, pavPitch, 0);
  m.box(12.4, 0.28, 0.45, pavX, pavSlabTop + 4.78, pavZ, P.roofBronze, 2, pavYaw);
  // Warm interior pendant lights beneath the pavilion ridge
  for (const lx of [-3.4, 0, 3.4]) {
    const [gx, gz] = pavPt(lx, 0);
    const pg = new T.SphereGeometry(0.18, 6, 5);
    pg.translate(gx, pavSlabTop + 3.92, gz);
    lampGeos.push(pg);
  }

  // 3 wooden picnic tables sheltered inside the pavilion + 3 lawn picnic tables near the river overlook
  for (const lx of [-3.3, 0, 3.3]) {
    const [tx, tz] = pavPt(lx, 0);
    addPicnicTable(m, tx, pavSlabTop, tz, pavYaw + Math.PI * 0.5);
  }
  for (const [tx, tz, tyaw] of [
    [1288.0, 882.0, -0.35],
    [1298.0, 875.0, -0.40],
    [1279.0, 895.0, -0.44],
  ]) {
    addPicnicTable(m, tx, world.ground(tx, tz), tz, tyaw);
  }

  // Stone "TAPAWINGO PARK · WABASH HERITAGE TRAIL" monument sign near Myers Bridge west gateway / fountain arrival
  const monX = 1239.0, monZ = 918.5, monYaw = -0.52;
  const monY = world.ground(monX, monZ);
  const mCos = Math.cos(monYaw), mSin = Math.sin(monYaw);
  const mPt = (lx, lz) => [monX + lx * mCos + lz * mSin, monZ - lx * mSin + lz * mCos];
  // Stepped limestone plinth + flanking cut-stone pilasters + recessed masonry panel + capstone
  m.box(5.6, 0.85, 1.35, monX, monY + 0.12, monZ, P.stoneDark, 3, monYaw);
  m.box(5.2, 0.24, 1.12, monX, monY + 0.62, monZ, P.limestone, 3, monYaw);
  m.box(4.6, 1.65, 0.72, monX, monY + 1.52, monZ, P.limestone, 3, monYaw);
  for (const sx of [-2.35, 2.35]) {
    const [px, pz] = mPt(sx, 0);
    m.box(0.68, 2.05, 0.92, px, monY + 1.66, pz, P.stoneDark, 3, monYaw);
    m.box(0.80, 0.16, 1.04, px, monY + 2.74, pz, P.limestoneLight, 3, monYaw);
  }
  m.box(4.9, 0.22, 0.96, monX, monY + 2.44, monZ, P.stoneDark, 3, monYaw);
  // Double-sided monument sign face from the shared 512x256 sign atlas (Slot 3)
  const [sfX, sfZ] = mPt(0, 0.39);
  const monSignFront = signAtlas.makeSign(3, 4.15, 0.92, 'Tapawingo Monument Sign Front');
  monSignFront.position.set(sfX, monY + 1.62, sfZ);
  monSignFront.rotation.y = monYaw;
  group.add(monSignFront);
  const [sbX, sbZ] = mPt(0, -0.39);
  const monSignBack = signAtlas.makeSign(3, 4.15, 0.92, 'Tapawingo Monument Sign Back');
  monSignBack.position.set(sbX, monY + 1.62, sbZ);
  monSignBack.rotation.y = monYaw + Math.PI;
  group.add(monSignBack);
  // Subtle warm uplight bar at monument plinth
  const [ugX, ugZ] = mPt(0, 0.56);
  const monGlow = new T.BoxGeometry(3.4, 0.10, 0.12);
  monGlow.rotateY(monYaw);
  monGlow.translate(ugX, monY + 0.78, ugZ);
  lampGeos.push(monGlow);

  // Tapawingo Park Riverfront Overlook Promenade & Wabash Heritage Trail benches/lamps
  const overlookSpots = [
    [1318.0, 882.0, -0.35],
    [1308.0, 906.0, -0.38],
    [1296.0, 930.0, -0.42],
    [1284.0, 954.0, -0.45],
  ];
  for (const [ox, oz, oyaw] of overlookSpots) {
    const oy = world.ground(ox, oz);
    m.box(1.1, 0.72, 11.5, ox, oy + 0.24, oz, P.limestone, 3, oyaw);
    m.box(0.56, 0.12, 2.2, ox - 1.35, oy + 0.50, oz, P.wood, 0, oyaw);
    m.box(0.09, 0.40, 2.2, ox - 1.62, oy + 0.76, oz, P.wood, 0, oyaw);
    m.cyl(0.08, 0.13, 3.5, 6, ox - 0.1, oy + 1.85, oz + 5.2, P.iron, 0);
    const gl = new T.SphereGeometry(0.24, 7, 5);
    gl.translate(ox - 0.1, oy + 3.76, oz + 5.2);
    lampGeos.push(gl);
  }

  const struct = m.build(material, 'Tapawingo Park and Skating Center Structure', true);
  if (struct) group.add(struct);
  const lights = makeGlowMesh(lampGeos, '#fff5de', '#ffd584', 0.20, 2.2, glowList, 'Tapawingo Park Lights');
  if (lights) group.add(lights);

  scene.add(group);
  return { group, x: 1272.0, z: 896.0, radius: 490, rinkMat, updateSkaters: skaters.updateSkaters };
}

// ============================================================================
// ENTRY POINT + DISTANCE CULLING, SKATER ANIMATION & EVENING / WINTER-ICE UPDATES
// ============================================================================
export function buildRiverfront(scene, world, material) {
  const glowList = [];
  const signAtlas = createRiverfrontSignAtlas();
  const tapawingo = buildTapawingoAndSkating(scene, world, material, glowList, signAtlas);
  const clusters = [
    buildMyersPedestrianBridge(scene, world, material, glowList),
    ...buildRoadBridges(scene, world, material, glowList),
    buildPurdueCrewBoathouse(scene, world, material, glowList, signAtlas),
    tapawingo,
  ].filter(Boolean);

  const summerRink = new T.Color('#b6b8b5');
  const winterIce = new T.Color('#d4e8f6');

  let lastX = Infinity, lastZ = Infinity, lastTier = -1, lastEvening = -1, lastSnow = -1;
  let skateTime = 0;
  let lastWallMs = typeof performance !== 'undefined' ? performance.now() : 0;

  return function updateRiverfront(camera, tier = 1, dt) {
    const evening = world.evening?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.18, 0.72);
      for (const item of glowList) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
    }
    const snow = world.snowCover?.value ?? 0;
    if (tapawingo?.rinkMat && Math.abs(snow - lastSnow) > 0.02) {
      lastSnow = snow;
      const ice = T.MathUtils.smoothstep(snow, 0.12, 0.55);
      tapawingo.rinkMat.color.lerpColors(summerRink, winterIce, ice);
      tapawingo.rinkMat.roughness = 0.62 - ice * 0.48;
    }

    // Distance culling (0 draw calls at 210 W Wood St, PMU, Spawn across all tiers 0/1/2)
    if (camera) {
      const { x, z } = camera.position;
      if (tier !== lastTier || Math.abs(x - lastX) + Math.abs(z - lastZ) >= 16) {
        lastX = x;
        lastZ = z;
        lastTier = tier;
        const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.28;
        for (const c of clusters) {
          const r = c.radius * scale;
          const dx = c.x - x, dz = c.z - z;
          c.group.visible = dx * dx + dz * dz < r * r;
        }
      }
    }

    // Animate Riverside Skating Center skaters whenever Tapawingo cluster is visible
    if (tapawingo?.updateSkaters && tapawingo.group.visible) {
      let step;
      if (typeof dt === 'number' && Number.isFinite(dt)) {
        step = Math.min(0.1, Math.max(0, dt));
      } else {
        const now = typeof performance !== 'undefined' ? performance.now() : lastWallMs + 16.67;
        step = Math.min(0.05, Math.max(0, (now - lastWallMs) * 0.001));
        lastWallMs = now;
      }
      skateTime += step;
      tapawingo.updateSkaters(skateTime);
    } else if (typeof dt !== 'number' && typeof performance !== 'undefined') {
      lastWallMs = performance.now();
    }
  };
}
