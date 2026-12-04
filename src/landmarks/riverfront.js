import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Wabash Riverfront & Bridges architectural landmarks (West Lafayette / Lafayette):
// - John T. Myers Pedestrian Bridge (1914 historic concrete-arch bridge converted to scenic pedestrian promenade)
// - Harrison Street Bridge (Old US-231), Columbia Street Bridge & South/State Street Bridge (piers, girders, parapets, lamps)
// - Purdue Crew Boathouse (283273616) + Wabash River floating rowing dock & 2 sleek 8-oared Purdue racing shells
// - Tapawingo Park & Riverside Skating Center (547374963) + 120x70ft outdoor oval skating rink, circular fountain plaza & river overlook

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
  stoneDark: '#a99f8c',
  brick: '#8d4c3e',
  brickDeep: '#723a2f',
  stucco: '#d9d2c3',
  roofBronze: '#3f3b38',
  roofSlate: '#535c63',
  iron: '#242930',
  steel: '#444b54',
  wood: '#7a5739',
  woodDeck: '#8c6947',
  dockFloat: '#3a4046',
  gold: '#cfb991',
  goldBright: '#e3c98a',
  black: '#1e2126',
  white: '#e7e4dc',
  rinkRed: '#a4352f',
  glassWarm: '#e6b25e',
  glassCool: '#5b7a8e',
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
  return { add, box, cyl, extrude, build };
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

function makeSign(text, bg, fg, border, widthM, heightM, name) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = fg;
  let fontSize = 44;
  ctx.font = `700 ${fontSize}px "Georgia", "Times New Roman", serif`;
  const maxW = 468;
  const measured = ctx.measureText(text).width;
  if (measured > maxW) {
    fontSize = Math.floor(fontSize * (maxW / measured));
    ctx.font = `700 ${fontSize}px "Georgia", "Times New Roman", serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 51);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.08 });
  const mesh = new T.Mesh(new T.PlaneGeometry(widthM, heightM), mat);
  mesh.name = name;
  return mesh;
}

// ============================================================================
// 1. JOHN T. MYERS PEDESTRIAN BRIDGE (Historic 1914 Concrete Arch Promenade)
// ============================================================================
function buildMyersPedestrianBridge(scene, world, material, glowList) {
  const group = new T.Group();
  group.name = 'John T. Myers Pedestrian Bridge';
  const m = makeBatch();
  const lampGeos = [];
  const archGlowGeos = [];

  const x0 = 1238.6, z0 = 941.8;
  const x1 = 1437.1, z1 = 1037.2;
  const dx = x1 - x0, dz = z1 - z0;
  const spanLen = Math.hypot(dx, dz); // ~220.4m
  const ux = dx / spanLen, uz = dz / spanLen;
  const nx = -uz, nz = ux;
  const yaw = Math.atan2(-uz, ux);

  const halfW = 4.6;
  const riverBedY = -34.0;
  const pt = (t, side = 0) => [x0 + dx * t + nx * side, z0 + dz * t + nz * side];
  // Smooth the LiDAR DEM slightly across bridge approaches so rails & arches sweep gracefully without kinks
  const deckYAt = (t) => {
    const [p0x, p0z] = pt(Math.max(0, t - 0.04));
    const [p1x, p1z] = pt(t);
    const [p2x, p2z] = pt(Math.min(1, t + 0.04));
    return Math.max(world.ground(p1x, p1z), (world.ground(p0x, p0z) + world.ground(p1x, p1z) * 2 + world.ground(p2x, p2z)) * 0.25);
  };

  // Segmented architectural deck fascia, limestone curbing & ornamental iron balustrades
  const deckSegs = 22;
  for (let i = 0; i < deckSegs; i++) {
    const ta = i / deckSegs, tb = (i + 1) / deckSegs, tm = (ta + tb) * 0.5;
    const segL = spanLen / deckSegs + 0.12;
    const ya = deckYAt(ta), yb = deckYAt(tb), ym = (ya + yb) * 0.5;
    const slope = Math.atan2(yb - ya, spanLen / deckSegs);
    const [cx, cz] = pt(tm);

    m.box(segL, 0.95, halfW * 2, cx, ym - 0.54, cz, P.concrete, 4, yaw, 0, slope);
    for (const s of [-1, 1]) {
      const [sx, sz] = pt(tm, s * (halfW - 0.16));
      m.box(segL, 0.34, 0.36, sx, ym + 0.06, sz, P.limestone, 3, yaw, 0, slope);
      const [rx, rz] = pt(tm, s * (halfW - 0.18));
      m.box(segL, 0.07, 0.09, rx, ym + 1.18, rz, P.iron, 0, yaw, 0, slope);
      m.box(segL, 0.05, 0.06, rx, ym + 0.70, rz, P.iron, 0, yaw, 0, slope);
      m.box(segL, 0.05, 0.06, rx, ym + 0.32, rz, P.iron, 0, yaw, 0, slope);
    }
  }

  // 6 historic concrete arch spans & 5 heavy river piers with pointed upstream/downstream cutwaters
  const spans = 6;
  for (let i = 0; i <= spans; i++) {
    const t = i / spans;
    const [px, pz] = pt(t);
    const py = deckYAt(t);
    const isAbutment = i === 0 || i === spans;
    const pierH = Math.max(4.0, py - riverBedY);
    const pierW = isAbutment ? 4.4 : 2.8;
    const pierD = isAbutment ? halfW * 2 + 2.4 : halfW * 2 + 3.2;

    m.box(pierW, pierH, pierD, px, riverBedY + pierH * 0.5 - 0.3, pz, P.concretePier, 4, yaw);
    m.box(pierW + 0.55, 0.55, pierD + 0.5, px, py - 0.72, pz, P.limestone, 3, yaw);
    if (!isAbutment) {
      for (const s of [-1, 1]) {
        const [cx, cz] = pt(t, s * (pierD * 0.5 + 0.35));
        m.cyl(0.95, 1.25, pierH * 0.72, 4, cx, riverBedY + pierH * 0.36, cz, P.concreteDark, 4, yaw + Math.PI * 0.25);
      }
    }

    for (const s of [-1, 1]) {
      const [bx, bz] = pt(t, s * (halfW - 0.14));
      m.box(0.56, 1.38, 0.56, bx, py + 0.69, bz, P.limestone, 3, yaw);
      m.box(0.68, 0.16, 0.68, bx, py + 1.44, bz, P.stoneDark, 3, yaw);
    }

    // Widened octagonal/semicircular central river overlook plaza (~62% across, matching 2025 aerial)
    if (i === 4) {
      for (const s of [-1, 1]) {
        const [ox, oz] = pt(t, s * (halfW + 2.2));
        m.cyl(3.6, 3.3, 0.92, 10, ox, py - 0.46, oz, P.concrete, 4);
        m.cyl(3.75, 3.75, 0.24, 10, ox, py + 0.08, oz, P.limestone, 3);
        for (const a of [-1.05, -0.52, 0, 0.52, 1.05]) {
          const ang = Math.atan2(s * nz, s * nx) + a;
          const rpx = ox + Math.cos(ang) * 3.45;
          const rpz = oz + Math.sin(ang) * 3.45;
          m.box(0.14, 1.18, 0.14, rpx, py + 0.68, rpz, P.iron, 0, yaw);
        }
        const [btx, btz] = pt(t, s * (halfW + 1.55));
        m.box(2.4, 0.12, 0.54, btx, py + 0.52, btz, P.wood, 0, yaw);
        m.box(2.4, 0.42, 0.09, btx - nx * s * 0.24, py + 0.78, btz - nz * s * 0.24, P.wood, 0, yaw);
        for (const leg of [-0.92, 0.92]) {
          m.box(0.12, 0.48, 0.48, btx + ux * leg, py + 0.28, btz + uz * leg, P.iron, 0, yaw);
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
        const lg = new T.BoxGeometry(8.5, 0.16, 0.18);
        lg.rotateY(yaw);
        lg.translate(gx, yMid, gz);
        archGlowGeos.push(lg);
      }
    }
  }

  // Paired ornamental historic globe lampposts along both bridge balustrades
  const lampCount = 11;
  for (let i = 0; i <= lampCount; i++) {
    const t = 0.04 + (i / lampCount) * 0.92;
    const py = deckYAt(t);
    for (const s of [-1, 1]) {
      const [lx, lz] = pt(t, s * (halfW - 0.18));
      m.cyl(0.08, 0.14, 3.35, 6, lx, py + 1.72, lz, P.iron, 0);
      m.cyl(0.24, 0.12, 0.22, 6, lx, py + 3.45, lz, P.iron, 0);
      const globe = new T.SphereGeometry(0.24, 7, 5);
      globe.translate(lx, py + 3.68, lz);
      lampGeos.push(globe);
    }
  }

  // East landing twin limestone stairway/elevator gateway piers into Riehle Plaza
  const eastY = deckYAt(0.99);
  for (const s of [-1, 1]) {
    const [ex, ez] = pt(1.0, s * (halfW + 0.65));
    m.box(2.2, 6.2, 2.2, ex, eastY + 1.2, ez, P.limestone, 3, yaw);
    m.box(2.5, 0.35, 2.5, ex, eastY + 4.45, ez, P.stoneDark, 3, yaw);
    const eGlobe = new T.SphereGeometry(0.34, 7, 5);
    eGlobe.translate(ex, eastY + 4.88, ez);
    lampGeos.push(eGlobe);
  }

  // West gateway entrance stone piers & Tapawingo Park Circular Fountain Plaza (exact OSM loop 1220, 932)
  const westY = deckYAt(0.01);
  for (const s of [-1, 1]) {
    const [wx, wz] = pt(0.0, s * (halfW + 0.45));
    m.box(1.15, 2.55, 1.15, wx, westY + 1.25, wz, P.limestone, 3, yaw);
    m.box(1.36, 0.24, 1.36, wx, westY + 2.60, wz, P.stoneDark, 3, yaw);
    const capGlobe = new T.SphereGeometry(0.32, 7, 5);
    capGlobe.translate(wx, westY + 2.95, wz);
    lampGeos.push(capGlobe);
  }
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
  const lamps = makeGlowMesh(lampGeos, '#fff4dc', '#ffd27d', 0.22, 2.2, glowList, 'Myers Bridge Lamps');
  if (lamps) group.add(lamps);
  const archLights = makeGlowMesh(archGlowGeos, '#ffe5b8', '#ffba5c', 0.0, 1.45, glowList, 'Myers Arch Uplights');
  if (archLights) group.add(archLights);

  scene.add(group);
  return { group, x: 1338.0, z: 990.0, radius: 640 };
}

// ============================================================================
// 2. WABASH RIVER ROAD BRIDGES (Harrison St / US-231, Columbia St, South St)
// ============================================================================
function buildHighwayBridge(world, m, lampGeos, {
  x0, z0, x1, z1, halfW, pierCount, lampStep = 34, riverBedY = -34.0,
}) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux;
  const yaw = Math.atan2(-uz, ux);
  const pt = (t, side = 0) => [x0 + dx * t + nx * side, z0 + dz * t + nz * side];
  const deckY = (t) => {
    const [px, pz] = pt(t);
    return world.ground(px, pz);
  };

  const segs = Math.max(8, Math.round(len / 16));
  for (let i = 0; i < segs; i++) {
    const ta = i / segs, tb = (i + 1) / segs, tm = (ta + tb) * 0.5;
    const segL = len / segs + 0.15;
    const ya = deckY(ta), yb = deckY(tb), ym = (ya + yb) * 0.5;
    const slope = Math.atan2(yb - ya, len / segs);
    const [cx, cz] = pt(tm);
    m.box(segL, 1.85, halfW * 2 + 0.4, cx, ym - 1.02, cz, P.concrete, 4, yaw, 0, slope);
    for (const s of [-1, 1]) {
      const [px, pz] = pt(tm, s * (halfW + 0.12));
      m.box(segL, 0.96, 0.42, px, ym + 0.44, pz, P.concreteLight, 4, yaw, 0, slope);
      m.box(segL, 0.08, 0.10, px, ym + 1.12, pz, P.steel, 0, yaw, 0, slope);
    }
  }

  for (let i = 1; i < pierCount; i++) {
    const t = i / pierCount;
    const [px, pz] = pt(t);
    const py = deckY(t);
    const h = Math.max(4.0, py - 1.8 - riverBedY);
    m.box(2.3, 1.4, halfW * 2 - 0.6, px, py - 2.3, pz, P.concretePier, 4, yaw);
    for (const s of [-0.48, 0.48]) {
      const [cx, cz] = pt(t, s * halfW);
      m.cyl(0.95, 1.15, h, 8, cx, riverBedY + h * 0.5, cz, P.concreteDark, 4);
    }
  }

  const lamps = Math.max(3, Math.floor(len / lampStep));
  for (let i = 1; i < lamps; i++) {
    const t = i / lamps;
    const py = deckY(t);
    const s = i % 2 === 0 ? 1 : -1;
    const [lx, lz] = pt(t, s * (halfW + 0.15));
    m.cyl(0.09, 0.14, 6.2, 5, lx, py + 3.4, lz, P.steel, 0);
    const [ax, az] = pt(t, s * (halfW - 0.85));
    m.box(0.10, 0.10, 2.0, ax, py + 6.45, az, P.steel, 0, yaw);
    const [fx, fz] = pt(t, s * (halfW - 1.65));
    const head = new T.BoxGeometry(0.42, 0.14, 0.72);
    head.rotateY(yaw);
    head.translate(fx, py + 6.36, fz);
    lampGeos.push(head);
  }
}

function buildRoadBridges(scene, world, material, glowList) {
  const hGroup = new T.Group();
  hGroup.name = 'Harrison Street Bridge';
  const hm = makeBatch();
  const hLamps = [];
  buildHighwayBridge(world, hm, hLamps, {
    x0: 1292.0, z0: 368.8, x1: 1541.0, z1: 373.0, halfW: 9.8, pierCount: 6, lampStep: 36,
  });
  const hMesh = hm.build(material, 'Harrison Bridge Structure', true);
  if (hMesh) hGroup.add(hMesh);
  const hGlow = makeGlowMesh(hLamps, '#fff2d8', '#ffd182', 0.18, 2.0, glowList, 'Harrison Bridge Lights');
  if (hGlow) hGroup.add(hGlow);
  scene.add(hGroup);

  const sGroup = new T.Group();
  sGroup.name = 'Columbia and South Street Bridges';
  const sm = makeBatch();
  const sLamps = [];
  buildHighwayBridge(world, sm, sLamps, {
    x0: 1223.1, z0: 1081.3, x1: 1406.4, z1: 1149.8, halfW: 5.5, pierCount: 5, lampStep: 38,
  });
  buildHighwayBridge(world, sm, sLamps, {
    x0: 1195.7, z0: 1080.0, x1: 1435.6, z1: 1225.0, halfW: 5.5, pierCount: 6, lampStep: 42,
  });
  const sMesh = sm.build(material, 'Columbia and South Bridges Structure', true);
  if (sMesh) sGroup.add(sMesh);
  const sGlow = makeGlowMesh(sLamps, '#fff2d8', '#ffd182', 0.18, 2.0, glowList, 'South Bridges Lights');
  if (sGlow) sGroup.add(sGlow);
  scene.add(sGroup);

  return [
    { group: hGroup, x: 1416.0, z: 371.0, radius: 640 },
    { group: sGroup, x: 1315.0, z: 1142.0, radius: 640 },
  ];
}

// ============================================================================
// 3. PURDUE CREW BOATHOUSE (283273616) + FLOATING ROWING DOCK & RACING SHELLS
// ============================================================================
function buildPurdueCrewBoathouse(scene, world, material, glowList) {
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

  const waterY = world.ground(1408.0, cz) + 0.18;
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

  // Two sleek 8-oared Purdue Crew racing shells (~17.5m matte-black & Old Gold hulls)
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

  const eastSign = makeSign('PURDUE CREW', '#1c1f24', '#dfc68c', '#cfb991', 15.0, 2.2, 'Purdue Crew River Sign');
  eastSign.position.set(1356.9, y + 9.45, cz);
  eastSign.rotation.y = Math.PI * 0.5;
  group.add(eastSign);
  const westSign = makeSign('PURDUE CREW · BOATHOUSE', '#1c1f24', '#dfc68c', '#cfb991', 16.0, 2.1, 'Purdue Crew West Sign');
  westSign.position.set(1313.5, y + 9.45, cz);
  westSign.rotation.y = -Math.PI * 0.5;
  group.add(westSign);

  scene.add(group);
  return { group, x: cx, z: cz, radius: 600 };
}

// ============================================================================
// 4. TAPAWINGO PARK, RIVERSIDE SKATING CENTER (547374963) & OVAL SKATING RINK
// ============================================================================
function buildTapawingoAndSkating(scene, world, material, glowList) {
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

    const sign = makeSign('RIVERSIDE SKATING CENTER', '#232830', '#f4ead8', '#cfb991', 12.6, 1.55, 'Skating Center Sign');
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
  // +Z semicircular end cap: angle 0 -> PI (from +rad to -rad along X, bulging toward +Z)
  for (let i = 0; i <= arcSteps; i++) {
    const a = (i / arcSteps) * Math.PI;
    ovalPts.push([Math.cos(a) * rad, straightHalf + Math.sin(a) * rad]);
  }
  // -Z semicircular end cap: angle PI -> 2*PI (from -rad to +rad along X, bulging toward -Z)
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

  for (const [lx, lz] of [[-12.2, -9.5], [12.2, -9.5], [-12.2, 9.5], [12.2, 9.5]]) {
    const [wx, wz] = toWorld(lx, lz);
    const ly = world.ground(wx, wz);
    m.cyl(0.11, 0.16, 8.2, 6, wx, ly + 4.1, wz, P.iron, 0);
    const fx = new T.BoxGeometry(1.1, 0.35, 0.45);
    fx.rotateY(rYaw);
    fx.translate(wx, ly + 8.35, wz);
    lampGeos.push(fx);
  }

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
  return { group, x: 1272.0, z: 896.0, radius: 600, rinkMat };
}

// ============================================================================
// ENTRY POINT + DISTANCE CULLING & EVENING / WINTER-ICE UPDATES
// ============================================================================
export function buildRiverfront(scene, world, material) {
  const glowList = [];
  const tapawingo = buildTapawingoAndSkating(scene, world, material, glowList);
  const clusters = [
    buildMyersPedestrianBridge(scene, world, material, glowList),
    ...buildRoadBridges(scene, world, material, glowList),
    buildPurdueCrewBoathouse(scene, world, material, glowList),
    tapawingo,
  ].filter(Boolean);

  const summerRink = new T.Color('#b6b8b5');
  const winterIce = new T.Color('#d4e8f6');

  let lastX = Infinity, lastZ = Infinity, lastTier = -1, lastEvening = -1, lastSnow = -1;

  return function updateRiverfront(camera, tier = 1) {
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
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 16) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.28;
    for (const c of clusters) {
      const r = c.radius * scale;
      const dx = c.x - x, dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
