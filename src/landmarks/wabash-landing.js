import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Wabash Landing & The Levee District (East Side West Lafayette: x = 935..1330, z = 450..1040)
// Architectural overhaul covering:
// - Wabash Landing 9 Cinema & Wabash Landing Mall (13928949 — BOTH west/north & east footprints)
// - Wabash Landing Apartments / The Hub at the Levee (860684567)
// - Wabash Landing Parking Garage (283273588)
// - Hilton Garden Inn (283273587) & Hampton Inn & Suites West Lafayette (555857540)
// - Levee Plaza Retail Strip (283273599) & West-of-Cactus Strip (283273598, keeping bar-line sidewalk clear)
// - Brown St / Levee Icons: JL Records (283273619), Better World Market (283273618), Speedway + Canopy (860777066)
// - North Levee 1-story commercial row (283273601, 283273600, 230052559, 860684560, 283273589, 283273593, 283273594)
// - West Lafayette Levee Gateway Monument & Wabash Landing pedestrian promenade streetscape

export const wabashLandingIds = [
  13928949,
  860684567,
  283273588,
  283273587,
  555857540,
  283273599,
  283273598,
  283273619,
  283273618,
  860777066,
  283273601,
  283273600,
  230052559,
  860684560,
  283273589,
  283273593,
  283273594,
];

export const wabashLandingHeights = {
  13928949: 11.5,
  860684567: 16.2,
  283273588: 15.5,
  283273587: 14.5,
  555857540: 16.5,
  283273599: 7.6,
  283273598: 7.2,
  283273619: 6.4,
  283273618: 6.2,
  860777066: 5.2,
  283273601: 6.0,
  283273600: 6.2,
  230052559: 6.5,
  860684560: 5.2,
  283273589: 5.8,
  283273593: 6.4,
  283273594: 5.8,
};

// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const wabashLandingLandmarks = [
  [
    'Wabash Landing 9',
    'Wabash Landing Mall',
    1062.5,
    753.4,
    [1070.0, 728.0, 0.05],
    '300 E. State St. · Wabash Landing',
    [1068.0, 736.0],
    [1062.5, 751.0],
  ],
  [
    'Hilton Garden Inn · The Levee',
    'Hilton Garden Inn',
    1175.9,
    881.6,
    [1206.0, 898.0, 0.05],
    '356 E. State St. · Tapawingo Dr.',
    [1198.0, 894.0],
    [1182.0, 884.0],
  ],
  [
    'JL Records & Levee Plaza',
    'JL Records',
    1220.1,
    683.8,
    [1220.0, 728.0, 0.04],
    '380 Brown St. · The Levee',
    [1220.0, 722.0],
    [1220.0, 704.0],
  ],
];

const P = {
  brickRed: '#854537',
  brickWarm: '#93503f',
  brickBrown: '#754135',
  brickDark: '#5e3229',
  brickBuff: '#9e7558',
  limestone: '#cec4b0',
  limestoneLight: '#dbd3c1',
  limestoneDark: '#aea38e',
  concrete: '#b2ada1',
  concreteLight: '#c4bfb4',
  concreteDark: '#737069',
  stuccoCream: '#d4cab6',
  stuccoTan: '#bfb098',
  charcoal: '#2d3035',
  slateDark: '#23262b',
  roofDark: '#36373a',
  roofBronze: '#453e38',
  metalDark: '#2b2623', // dark bronze architectural mullions & trim
  steelLight: '#b7bcc1',
  glassDark: '#263440',
  glassLobby: '#314452',
  oldGold: '#c4ae82',
  goldBright: '#cfad54',
  cinemaRed: '#842426',
  speedwayRed: '#b32429',
  speedwayWhite: '#e6e2d9',
  awningBurgundy: '#69282b',
  awningForest: '#264736',
  awningNavy: '#22364d',
  awningTerracotta: '#984c33',
  awningTeal: '#26575a',
  awningMustard: '#a67f34',
  awningBlack: '#1c1e22',
  bwwYellow: '#d9ae26',
  marketGreen: '#265e3b',
  foliage: '#385435',
  woodWarm: '#725036',
};

// ----------------------------------------------------------------------------
// 4x6 PACKED SIGN ATLAS (1024x512, 24 crisp storefront / monument signs)
// ----------------------------------------------------------------------------
const ATLAS_COLS = 4;
const ATLAS_ROWS = 6;
const ATLAS_W = 1024;
const ATLAS_H = 512;
const CELL_W = ATLAS_W / ATLAS_COLS; // 256
const CELL_H = Math.floor(ATLAS_H / ATLAS_ROWS); // 85

const SIGN_SPECS = [
  { key: 'WABASH_9', title: 'WABASH LANDING 9', sub: 'CINEMA · NOW SHOWING', bg: '#f2ead6', fg: '#821f22', border: '#9e2629', accent: '#cfa642', style: 'marquee' },
  { key: 'CINEMA_BLADE', title: 'WABASH 9', sub: 'CINEMA', bg: '#791f22', fg: '#f2d98c', border: '#cfa642', accent: '#ede6d6', style: 'cinema' },
  { key: 'PANERA', title: 'PANERA BREAD', sub: 'BAKERY · CAFE', bg: '#384a2e', fg: '#efe4cb', border: '#b8974f', accent: '#cbb06b' },
  { key: 'LATEA', title: 'LATEA', sub: 'BUBBLE TEA LOUNGE', bg: '#eae4d6', fg: '#294536', border: '#5f8467', accent: '#5f8467' },
  { key: 'PEPPERCORNS', title: 'PEPPERCORNS', sub: 'KITCHEN', bg: '#792124', fg: '#f0ddb0', border: '#c4963f', accent: '#d6ac57' },
  { key: 'DUSK_TILL_DAWN', title: 'DUSK TILL DAWN', sub: 'CHICKEN & SEAFOOD', bg: '#1c2638', fg: '#e5bc5b', border: '#bd7c2c', accent: '#e4dbc8' },
  { key: 'HILTON', title: 'HILTON GARDEN INN', sub: 'WEST LAFAYETTE', bg: '#1e2e3b', fg: '#f0ece2', border: '#b8a272', accent: '#c9b381' },
  { key: 'HAMPTON', title: 'HAMPTON INN & SUITES', sub: 'BY HILTON', bg: '#1b3052', fg: '#f4f2ec', border: '#a82a34', accent: '#c43640', style: 'stripe' },
  { key: 'PARKING', title: 'WABASH LANDING PARKING', sub: 'PUBLIC GARAGE', bg: '#213e63', fg: '#f2f4f7', border: '#7b9fc7', accent: '#f2f4f7', style: 'parking' },
  { key: 'BWW', title: 'BUFFALO WILD WINGS', sub: 'WINGS · BEER · SPORTS', bg: '#161719', fg: '#e0b724', border: '#d9ae26', accent: '#ece9e0', style: 'bold' },
  { key: 'KTV', title: 'KTV BUBBLE TEA', sub: 'TEA & SNACKS', bg: '#4e243e', fg: '#f2e4d0', border: '#cc7b68', accent: '#dfa18e' },
  { key: 'HODSONS', title: "HODSON'S BAY", sub: 'BICYCLES & OUTDOORS', bg: '#224533', fg: '#ede6d6', border: '#b5944c', accent: '#c9ab65' },
  { key: 'DOS_AMIGOS', title: 'DOS AMIGOS', sub: 'MEXICAN RESTAURANT', bg: '#8f3325', fg: '#f0d884', border: '#2e7362', accent: '#e0be53' },
  { key: 'VILLAGE_BOTTLE', title: 'VILLAGE BOTTLE SHOPPE', sub: 'WINE · SPIRITS · BEER', bg: '#521d26', fg: '#e6c882', border: '#b5924d', accent: '#d6b66d' },
  { key: 'UNIVERSAL_FIT', title: 'UNIVERSAL FITNESS', sub: 'TRAINING & GYM', bg: '#1f252d', fg: '#e8edf2', border: '#4b82b5', accent: '#6ea2d1' },
  { key: 'JL_RECORDS', title: 'JL RECORDS', sub: 'VINYL · CDs · EST. 1981', bg: '#20494d', fg: '#e8ca68', border: '#cfa03c', accent: '#1a1c1e', style: 'vinyl' },
  { key: 'BETTER_WORLD', title: 'BETTER WORLD MARKET', sub: 'INTERNATIONAL GROCERY', bg: '#215c38', fg: '#f4f2ec', border: '#ba3a33', accent: '#dfc054', style: 'stripe' },
  { key: 'SPEEDWAY', title: 'SPEEDWAY', sub: 'FUEL & CONVENIENCE', bg: '#b32429', fg: '#f4f2ec', border: '#e8e4da', accent: '#deb638', style: 'speedway' },
  { key: 'LEVEE_GATEWAY', title: 'THE LEVEE', sub: 'WABASH LANDING · WEST LAFAYETTE', bg: '#272a2f', fg: '#d9be7f', border: '#c4ae82', accent: '#e8e0ce', style: 'civic' },
  { key: 'LAUNDRY', title: 'LEVEE LAUNDRY & TAN', sub: 'WASH · DRY · FOLD', bg: '#26567a', fg: '#f2f5f7', border: '#7eb7db', accent: '#cfe7f5' },
  { key: 'CROSSFIT', title: 'CROSSFIT', sub: 'STRENGTH & CONDITIONING', bg: '#1b1d20', fg: '#ebecee', border: '#b3322b', accent: '#cf4239' },
  { key: 'UPCYCLE', title: 'BOILER UPCYCLE', sub: 'PURDUE SUSTAINABILITY', bg: '#1c1d20', fg: '#d4b86e', border: '#c4ae82', accent: '#eae3d2' },
  { key: 'HUB_LEVEE', title: 'THE HUB AT THE LEVEE', sub: 'WABASH LANDING APARTMENTS', bg: '#252930', fg: '#e6decb', border: '#b59052', accent: '#cca86a' },
  { key: 'TASTE_PLAZA', title: 'TASTE · LEVEE PLAZA', sub: 'DINING & SHOPS', bg: '#382620', fg: '#edd5b8', border: '#b57c45', accent: '#d49d62' },
];

const SIGN_INDEX = Object.fromEntries(SIGN_SPECS.map((s, idx) => [s.key, idx]));

function createSignAtlasMaterial(glowList) {
  if (typeof document === 'undefined') {
    const mat = new T.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.42, metalness: 0.08 });
    glowList.push({ mat, day: 0.08, night: 0.45 });
    return mat;
  }
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

  for (let i = 0; i < SIGN_SPECS.length; i++) {
    const spec = SIGN_SPECS[i];
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    const x0 = col * CELL_W;
    const y0 = row * CELL_H;
    const w = CELL_W;
    const h = CELL_H;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    // Base fill
    ctx.fillStyle = spec.bg;
    ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);

    // Subtle top highlight gradient for physical sign sheen
    const grad = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    grad.addColorStop(0, 'rgba(255,255,255,0.10)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);

    // Border frame
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = spec.style === 'marquee' ? 4.5 : 3;
    ctx.strokeRect(x0 + 4.5, y0 + 4.5, w - 9, h - 9);

    let textCenterX = x0 + w * 0.5;
    let maxTextW = w - 22;

    if (spec.style === 'marquee') {
      // Marquee chase bulbs along top and bottom rails
      ctx.fillStyle = spec.accent;
      for (let bx = x0 + 14; bx <= x0 + w - 14; bx += 18) {
        ctx.beginPath();
        ctx.arc(bx, y0 + 9.5, 2.3, 0, Math.PI * 2);
        ctx.arc(bx, y0 + h - 9.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.style === 'stripe') {
      ctx.fillStyle = spec.accent;
      ctx.fillRect(x0 + 10, y0 + h - 14, w - 20, 4);
    } else if (spec.style === 'speedway') {
      // Classic racing stripe beneath Speedway wordmark
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x0 + 12, y0 + h - 18, w - 24, 3.5);
      ctx.fillStyle = spec.accent;
      ctx.fillRect(x0 + 12, y0 + h - 13, w - 24, 3.5);
    } else if (spec.style === 'parking') {
      // Circled P badge on left
      const cx = x0 + 34, cy = y0 + h * 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#20426d';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', cx, cy + 1);
      textCenterX = x0 + 150;
      maxTextW = w - 74;
    } else if (spec.style === 'vinyl') {
      // Drawn black vinyl record emblem with grooves & mustard label
      const cx = x0 + 38, cy = y0 + h * 0.5;
      ctx.fillStyle = '#121316';
      ctx.beginPath();
      ctx.arc(cx, cy, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      for (const r of [14, 18, 22]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8aa38';
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#121316';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
      textCenterX = x0 + 154;
      maxTextW = w - 82;
    } else if (spec.style === 'civic') {
      // Old Gold horizontal divider rule
      ctx.fillStyle = '#cfb991';
      ctx.fillRect(x0 + 28, y0 + 50, w - 56, 2);
    }

    // Main title
    const isSerif = spec.style === 'civic' || spec.key === 'VILLAGE_BOTTLE' || spec.key === 'PANERA' || spec.key === 'HILTON';
    const fontFamily = isSerif ? 'Georgia, "Times New Roman", serif' : 'system-ui, -apple-system, sans-serif';
    const italic = spec.style === 'speedway' ? 'italic ' : '';
    let fontSize = spec.style === 'speedway' ? 34 : 26;
    ctx.font = `${italic}800 ${fontSize}px ${fontFamily}`;
    const measured = ctx.measureText(spec.title).width;
    if (measured > maxTextW) {
      fontSize = Math.max(14, Math.floor(fontSize * (maxTextW / measured)));
      ctx.font = `${italic}800 ${fontSize}px ${fontFamily}`;
    }
    ctx.fillStyle = spec.fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleY = spec.sub ? y0 + h * 0.40 : y0 + h * 0.50;
    ctx.fillText(spec.title, textCenterX, titleY, maxTextW);

    // Subtitle
    if (spec.sub) {
      ctx.fillStyle = spec.style === 'marquee' ? '#2c2520' : (spec.accent || spec.fg);
      let subSize = 12;
      ctx.font = `700 ${subSize}px system-ui, sans-serif`;
      const sm = ctx.measureText(spec.sub).width;
      if (sm > maxTextW) {
        subSize = Math.max(9, Math.floor(subSize * (maxTextW / sm)));
        ctx.font = `700 ${subSize}px system-ui, sans-serif`;
      }
      ctx.fillText(spec.sub, textCenterX, y0 + h * 0.72, maxTextW);
    }

    ctx.restore();
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.14,
    roughness: 0.38,
    metalness: 0.08,
  });
  glowList.push({ mat, day: 0.14, night: 0.90 });
  return mat;
}

// ----------------------------------------------------------------------------
// GEOMETRY BATCH HELPERS (strictly <= 4 merged meshes total)
// ----------------------------------------------------------------------------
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
    if (w <= 0 || h <= 0 || d <= 0) return;
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    if (roll) g.rotateZ(roll);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0, yaw = 0, tiltX = 0, tiltZ = 0) {
    if (h <= 0) return;
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (tiltX) g.rotateX(tiltX);
    if (tiltZ) g.rotateZ(tiltZ);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function extrude(ring, baseY, height, color, finish = 0, holes = null) {
    if (!ring || ring.length < 3 || height <= 0) return;
    const shape = new T.Shape();
    shape.moveTo(ring[0][0], -ring[0][1]);
    for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i][0], -ring[i][1]);
    shape.closePath();
    if (holes && holes.length) {
      for (const hole of holes) {
        if (hole.length < 3) continue;
        const path = new T.Path();
        path.moveTo(hole[0][0], -hole[0][1]);
        for (let i = 1; i < hole.length; i++) path.lineTo(hole[i][0], -hole[i][1]);
        path.closePath();
        shape.holes.push(path);
      }
    }
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, baseY, 0);
    add(g, color, finish);
  }
  function build(material, name, castShadow = true) {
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

function makeGlowBatch() {
  const parts = [];
  function push(source) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
    parts.push(g);
  }
  function box(w, h, d, x, y, z, yaw = 0, pitch = 0) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    push(g);
  }
  function cyl(rt, rb, h, segs, x, y, z, yaw = 0) {
    if (h <= 0) return;
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    push(g);
  }
  function sphere(r, x, y, z) {
    const g = new T.SphereGeometry(r, 7, 5);
    g.translate(x, y, z);
    push(g);
  }
  function build(color, emissive, dayIntensity, nightIntensity, glowList, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    merged.computeBoundingSphere();
    const mat = new T.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: dayIntensity,
      roughness: 0.32,
      metalness: 0.04,
    });
    glowList.push({ mat, day: dayIntensity, night: nightIntensity });
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { box, cyl, sphere, build };
}

function makeSignBatch() {
  const parts = [];
  function quad(signKey, w, h, x, y, z, yaw) {
    const idx = SIGN_INDEX[signKey];
    if (idx === undefined) return;
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    const padX = 2.5 / ATLAS_W;
    const padY = 2.5 / ATLAS_H;
    const u0 = (col * CELL_W) / ATLAS_W + padX;
    const u1 = ((col + 1) * CELL_W) / ATLAS_W - padX;
    // Canvas y=0 is top -> WebGL v=1 is top
    const vTop = 1 - (row * CELL_H) / ATLAS_H - padY;
    const vBot = 1 - ((row + 1) * CELL_H) / ATLAS_H + padY;

    const raw = new T.PlaneGeometry(w, h);
    const g = raw.toNonIndexed();
    raw.dispose();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, u0 + u * (u1 - u0), vBot + v * (vTop - vBot));
    }
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    parts.push(g);
  }
  function build(mat, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    merged.computeBoundingSphere();
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { quad, build };
}

// ----------------------------------------------------------------------------
// RING & ARCHITECTURAL FACADE HELPERS
// ----------------------------------------------------------------------------
function ringEdges(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    area += ax * bz - az * bx;
  }
  const s = Math.sign(area) || 1;
  const edges = [];
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.8) continue;
    const tx = (bx - ax) / len;
    const tz = (bz - az) / len;
    const nx = tz * s;
    const nz = -tx * s;
    edges.push({
      ax, az, bx, bz, len,
      tx, tz, nx, nz,
      mx: (ax + bx) * 0.5,
      mz: (az + bz) * 0.5,
      yaw: Math.atan2(nx, nz),
    });
  }
  return edges;
}

function buildingGroundInfo(b, world, targetH) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, pz] of b.ring) {
    const gy = world.ground(px, pz);
    if (gy < minY) minY = gy;
    if (gy > maxY) maxY = gy;
  }
  if (!Number.isFinite(minY)) minY = b.y ?? 0;
  const medY = b.y ?? minY;
  const baseY = minY - 1.4;
  const topY = medY + targetH;
  return { minY, maxY, medY, baseY, topY };
}

function hash01(a, b, c = 0) {
  const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

function placeMountedSign(struct, signs, signKey, wx, wy, wz, w, h, nx, nz, cabinetColor = P.slateDark, depth = 0.18) {
  const yaw = Math.atan2(nx, nz);
  struct.box(w + 0.16, h + 0.16, depth, wx + nx * (depth * 0.5), wy, wz + nz * (depth * 0.5), cabinetColor, 4, yaw);
  signs.quad(signKey, w, h, wx + nx * (depth + 0.03), wy, wz + nz * (depth + 0.03), yaw);
}

function placeAwning(struct, wx, wy, wz, w, proj, nx, nz, color, trimColor = P.metalDark) {
  const yaw = Math.atan2(nx, nz);
  // Sloped fabric canopy
  struct.box(w, 0.12, proj, wx + nx * (proj * 0.48), wy + 0.16, wz + nz * (proj * 0.48), color, 0, yaw, 0.24);
  // Crisp front valance drop
  struct.box(w, 0.28, 0.07, wx + nx * (proj * 0.94), wy - 0.07, wz + nz * (proj * 0.94), color, 0, yaw);
  // End iron support rods
  for (const side of [-0.44, 0.44]) {
    const rx = wx + nz * (w * side) + nx * (proj * 0.45);
    const rz = wz - nx * (w * side) + nz * (proj * 0.45);
    struct.box(0.06, 0.06, proj * 0.85, rx, wy - 0.02, rz, trimColor, 4, yaw);
  }
}

function addCorniceEdge(struct, e, topY, color = P.limestone, bandH = 0.48, proj = 0.28, finish = 3) {
  if (e.len < 2.2) return;
  struct.box(e.len + proj * 1.4, bandH, proj, e.mx + e.nx * (proj * 0.42), topY - bandH * 0.4, e.mz + e.nz * (proj * 0.42), color, finish, e.yaw);
}

function addRoofEquipment(struct, cx, cz, topY, count = 2) {
  for (let i = 0; i < count; i++) {
    const ox = (i - (count - 1) * 0.5) * 7.2;
    const oz = ((i % 2) * 2 - 1) * 2.8;
    // Galvanized curb + weathered HVAC mechanical unit + top fan hood + dark intake louver
    struct.box(3.7, 0.24, 2.9, cx + ox, topY + 0.12, cz + oz, P.concreteDark, 4);
    struct.box(3.3, 1.15, 2.5, cx + ox, topY + 0.78, cz + oz, P.steelLight, 4);
    struct.box(3.45, 0.12, 2.65, cx + ox, topY + 1.38, cz + oz, P.concreteDark, 4);
    struct.box(1.5, 0.62, 2.58, cx + ox - 0.55, topY + 0.80, cz + oz, P.metalDark, 4);
    struct.cyl(0.52, 0.52, 0.24, 8, cx + ox + 0.85, topY + 1.50, cz + oz, P.metalDark, 4);
  }
}

function addStorefrontStrip(struct, warmGlow, e, groundFn, topY, opts = {}) {
  const {
    bayTarget = 5.4,
    pierColor = P.brickDark,
    pierFinish = 1,
    trimColor = P.limestone,
    awningColor = null,
    awningColors = null,
    awningProj = 1.45,
    upperFloors = 0,
    windowH = 2.45,
    glowChance = 0.85,
    pilasterInset = 0.22,
    skipGroundGlass = false,
  } = opts;
  if (e.len < 4.0) return;

  const bays = Math.max(1, Math.round(e.len / bayTarget));
  const bayW = e.len / bays;

  // Vertical brick/limestone piers between bays
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    const px = e.ax + (e.bx - e.ax) * t;
    const pz = e.az + (e.bz - e.az) * t;
    const gy = groundFn(px, pz);
    const pierH = Math.max(2.0, topY - gy + 0.4);
    struct.box(0.55, pierH, pilasterInset, px + e.nx * (pilasterInset * 0.4), gy + pierH * 0.5 - 0.2, pz + e.nz * (pilasterInset * 0.4), pierColor, pierFinish, e.yaw);
  }

  for (let i = 0; i < bays; i++) {
    const t = (i + 0.5) / bays;
    const bx = e.ax + (e.bx - e.ax) * t;
    const bz = e.az + (e.bz - e.az) * t;
    const gy = groundFn(bx, bz);
    const winW = Math.max(1.6, bayW - 1.05);

    if (!skipGroundGlass && topY - gy > 3.2) {
      // Limestone kickplate below display window
      struct.box(winW + 0.15, 0.65, 0.16, bx + e.nx * 0.08, gy + 0.32, bz + e.nz * 0.08, trimColor, 3, e.yaw);
      // Dark storefront frame + glazing
      const winY = gy + 0.68 + windowH * 0.5;
      struct.box(winW + 0.12, windowH + 0.14, 0.10, bx + e.nx * 0.05, winY, bz + e.nz * 0.05, P.metalDark, 4, e.yaw);
      if (hash01(bx, bz, i) < glowChance) {
        warmGlow.box(winW - 0.14, windowH - 0.16, 0.06, bx + e.nx * 0.10, winY, bz + e.nz * 0.10, e.yaw);
      } else {
        struct.box(winW - 0.14, windowH - 0.16, 0.06, bx + e.nx * 0.10, winY, bz + e.nz * 0.10, P.glassDark, 2, e.yaw);
      }
      // Transom bar & mullion
      struct.box(winW, 0.08, 0.13, bx + e.nx * 0.10, gy + 0.68 + windowH * 0.72, bz + e.nz * 0.10, P.metalDark, 4, e.yaw);
      struct.box(0.08, windowH, 0.13, bx + e.nx * 0.10, winY, bz + e.nz * 0.10, P.metalDark, 4, e.yaw);

      const ac = awningColors ? awningColors[i % awningColors.length] : awningColor;
      if (ac && topY - gy > 4.4) {
        placeAwning(struct, bx, gy + 0.78 + windowH + 0.18, bz, winW + 0.2, awningProj, e.nx, e.nz, ac);
      }
    }

    // Optional upper stories
    if (upperFloors > 0) {
      const startY = gy + 4.4;
      const avail = topY - 1.1 - startY;
      if (avail > 1.8) {
        const floorH = avail / upperFloors;
        for (let f = 0; f < upperFloors; f++) {
          const wy = startY + (f + 0.5) * floorH;
          const uw = Math.min(winW * 0.78, 3.0);
          const uh = Math.min(floorH * 0.58, 1.85);
          struct.box(uw + 0.24, 0.18, 0.24, bx + e.nx * 0.12, wy - uh * 0.5 - 0.09, bz + e.nz * 0.12, trimColor, 3, e.yaw);
          struct.box(uw + 0.20, 0.16, 0.18, bx + e.nx * 0.09, wy + uh * 0.5 + 0.08, bz + e.nz * 0.09, trimColor, 3, e.yaw);
          if (hash01(bx, bz, f * 17 + i) < 0.58) {
            warmGlow.box(uw, uh, 0.07, bx + e.nx * 0.08, wy, bz + e.nz * 0.08, e.yaw);
          } else {
            struct.box(uw, uh, 0.07, bx + e.nx * 0.08, wy, bz + e.nz * 0.08, P.glassDark, 2, e.yaw);
          }
        }
      }
    }
  }
}

function addUpperWindowBand(struct, warmGlow, e, startY, topY, floors, opts = {}) {
  const {
    bayWTarget = 4.2,
    sillColor = P.limestone,
    balcony = false,
    juliet = false,
    glowRate = 0.56,
    winWFrac = 0.58,
    accentBayColor = null,
    accentFinish = 3,
  } = opts;
  if (e.len < 4.5 || floors < 1) return;
  const bays = Math.max(1, Math.round(e.len / bayWTarget));
  const bayW = e.len / bays;
  const spanH = topY - 0.85 - startY;
  if (spanH < 1.8) return;
  const floorH = spanH / floors;
  const winW = Math.min(bayW * winWFrac, 2.75);
  const winH = Math.min(floorH * 0.58, 1.75);

  for (let i = 0; i < bays; i++) {
    const t = (i + 0.5) / bays;
    const bx = e.ax + (e.bx - e.ax) * t;
    const bz = e.az + (e.bz - e.az) * t;

    // Rhythmic vertical architectural accent cladding on alternating bay clusters
    if (accentBayColor && i % 4 === 1) {
      struct.box(bayW * 0.96, spanH + 0.6, 0.16, bx + e.nx * 0.07, startY + spanH * 0.5, bz + e.nz * 0.07, accentBayColor, accentFinish, e.yaw);
    }

    for (let f = 0; f < floors; f++) {
      const wy = startY + (f + 0.5) * floorH;
      struct.box(winW + 0.18, 0.15, 0.22, bx + e.nx * 0.12, wy - winH * 0.5 - 0.07, bz + e.nz * 0.12, sillColor, 3, e.yaw);
      struct.box(winW + 0.14, winH + 0.12, 0.10, bx + e.nx * 0.09, wy, bz + e.nz * 0.09, P.metalDark, 4, e.yaw);
      if (hash01(bx * 0.3, bz * 0.3, f * 13 + i * 7) < glowRate) {
        warmGlow.box(winW - 0.12, winH - 0.12, 0.07, bx + e.nx * 0.14, wy, bz + e.nz * 0.14, e.yaw);
      } else {
        struct.box(winW - 0.12, winH - 0.12, 0.07, bx + e.nx * 0.14, wy, bz + e.nz * 0.14, P.glassDark, 2, e.yaw);
      }

      if (balcony && i % 2 === 0 && f >= 0) {
        const bProj = 1.05;
        const bW = winW + 0.6;
        const floorY = wy - winH * 0.5 - 0.16;
        struct.box(bW, 0.18, bProj, bx + e.nx * (bProj * 0.5), floorY, bz + e.nz * (bProj * 0.5), P.concreteLight, 3, e.yaw);
        // Dark iron balustrade rail
        struct.box(bW, 0.08, 0.08, bx + e.nx * (bProj - 0.06), floorY + 1.0, bz + e.nz * (bProj - 0.06), P.metalDark, 4, e.yaw);
        struct.box(bW, 0.06, 0.06, bx + e.nx * (bProj - 0.06), floorY + 0.52, bz + e.nz * (bProj - 0.06), P.metalDark, 4, e.yaw);
        for (const s of [-0.48, 0, 0.48]) {
          const px = bx + e.nz * (bW * s) + e.nx * (bProj - 0.06);
          const pz = bz - e.nx * (bW * s) + e.nz * (bProj - 0.06);
          struct.box(0.07, 0.95, 0.07, px, floorY + 0.52, pz, P.metalDark, 4, e.yaw);
        }
      } else if (juliet && i % 2 === 1) {
        const jY = wy - winH * 0.5 + 0.45;
        struct.box(winW + 0.15, 0.07, 0.07, bx + e.nx * 0.28, jY + 0.42, bz + e.nz * 0.28, P.metalDark, 4, e.yaw);
        struct.box(winW + 0.15, 0.06, 0.06, bx + e.nx * 0.28, jY, bz + e.nz * 0.28, P.metalDark, 4, e.yaw);
      }
    }
  }
}

function addLampPost(struct, warmGlow, x, z, world, h = 4.2) {
  const gy = world.ground(x, z);
  struct.cyl(0.14, 0.22, 0.65, 6, x, gy + 0.25, z, P.metalDark, 4);
  struct.cyl(0.065, 0.10, h, 6, x, gy + h * 0.5 + 0.2, z, P.metalDark, 4);
  struct.cyl(0.24, 0.12, 0.14, 6, x, gy + h + 0.22, z, P.metalDark, 4);
  warmGlow.sphere(0.23, x, gy + h + 0.46, z);
  struct.cyl(0.04, 0.26, 0.18, 6, x, gy + h + 0.72, z, P.metalDark, 4);
}

// ----------------------------------------------------------------------------
// 1. WABASH LANDING 9 CINEMA & WABASH LANDING MALL (id 13928949 — BOTH WINGS!)
// ----------------------------------------------------------------------------
function buildWabashLandingMall(buildings, world, struct, warmGlow, coolGlow, signs) {
  const h = wabashLandingHeights[13928949];
  const mallColors = [P.awningBurgundy, P.awningForest, P.awningNavy, P.awningMustard];

  for (const b of buildings) {
    const { baseY, topY, medY } = buildingGroundInfo(b, world, h);
    const isMainWing = b.ring.length > 25;
    const edges = ringEdges(b.ring);

    // Warm Indiana red-brick primary massing + limestone base plinth + dark roof membrane
    struct.extrude(b.ring, baseY, topY - baseY - 0.25, P.brickRed, 1, b.holes);
    struct.extrude(b.ring, topY - 0.25, 0.28, P.roofDark, 4, b.holes);

    // Limestone cornice & mid-level stringcourse around perimeter
    for (const e of edges) {
      addCorniceEdge(struct, e, topY + 0.15, P.limestone, 0.58, 0.34, 3);
      if (e.len >= 5.0) {
        struct.box(e.len + 0.2, 0.34, 0.22, e.mx + e.nx * 0.10, medY + 4.55, e.mz + e.nz * 0.10, P.limestone, 3, e.yaw);
      }
    }

    if (isMainWing) {
      // Dress every outward wall >= 5m with retail storefronts & upper commercial bays
      for (const e of edges) {
        if (e.len < 5.2) continue;
        // Identify the grand north cinema entrance edge (~1062.3, 748.8, n=[0.25, -0.97])
        const isCinemaFace = e.len > 16 && e.nz < -0.85 && Math.abs(e.mx - 1062.3) < 8;
        if (isCinemaFace) {
          buildCinemaRotundaAndMarquee(e, world, topY, struct, warmGlow, coolGlow, signs);
          continue;
        }
        addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
          bayTarget: 5.8,
          pierColor: P.brickDark,
          trimColor: P.limestone,
          awningColors: mallColors,
          awningProj: 1.4,
          upperFloors: 1,
          glowChance: 0.88,
        });
        // Stepped parapet accent on prominent long facades
        if (e.len >= 13) {
          struct.box(Math.min(e.len * 0.55, 11.0), 1.05, 0.45, e.mx + e.nx * 0.08, topY + 0.55, e.mz + e.nz * 0.08, P.brickWarm, 1, e.yaw);
          struct.box(Math.min(e.len * 0.55, 11.0) + 0.4, 0.26, 0.58, e.mx + e.nx * 0.10, topY + 1.15, e.mz + e.nz * 0.10, P.limestoneLight, 3, e.yaw);
        }
      }

      // Crisp retail storefront signs at their real OSM POI locations along Wabash Landing Mall
      // 1) DUSK TILL DAWN (~1035.7, 797.5) -> south-facing edge mid [1039.0, 804.1], n=[-0.26, 0.96]
      const eDusk = edges.find(e => e.len > 8 && Math.abs(e.mx - 1039.0) < 5 && e.nz > 0.8);
      if (eDusk) {
        const gy = world.ground(eDusk.mx, eDusk.mz);
        placeMountedSign(struct, signs, 'DUSK_TILL_DAWN', eDusk.mx, gy + 4.45, eDusk.mz, 5.4, 1.35, eDusk.nx, eDusk.nz, P.slateDark);
      }

      // 2) PEPPERCORNS KITCHEN (~1094.8, 835.8) -> SW edge mid [1091.0, 840.5] or [1083.3, 832.6]
      const ePep = edges.find(e => e.len > 6 && Math.abs(e.mx - 1083.3) < 6 && e.nz > 0.8);
      if (ePep) {
        const gy = world.ground(ePep.mx, ePep.mz);
        placeMountedSign(struct, signs, 'PEPPERCORNS', ePep.mx, gy + 4.45, ePep.mz, 5.6, 1.35, ePep.nx, ePep.nz, '#4d1417');
      }

      // 3) PANERA BREAD (~1100.5, 831.4) & LATEA (~1100.5, 843.4) along the grand 44.6m SW State St facade
      const eStateSw = edges.find(e => e.len > 35 && e.nx < -0.7 && e.nz > 0.3);
      if (eStateSw) {
        const p1x = eStateSw.ax + (eStateSw.bx - eStateSw.ax) * 0.28;
        const p1z = eStateSw.az + (eStateSw.bz - eStateSw.az) * 0.28;
        placeMountedSign(struct, signs, 'PANERA', p1x, world.ground(p1x, p1z) + 4.6, p1z, 6.6, 1.55, eStateSw.nx, eStateSw.nz, '#2a3822');

        const p2x = eStateSw.ax + (eStateSw.bx - eStateSw.ax) * 0.62;
        const p2z = eStateSw.az + (eStateSw.bz - eStateSw.az) * 0.62;
        placeMountedSign(struct, signs, 'LATEA', p2x, world.ground(p2x, p2z) + 4.5, p2z, 5.0, 1.35, eStateSw.nx, eStateSw.nz, '#2d4537');
      }

      // Courtyard-side Panera sign facing the pedestrian plaza (~1130.7, 827.5)
      const ePlazaEast = edges.find(e => e.len > 7 && e.nx > 0.8 && Math.abs(e.mz - 827.5) < 6);
      if (ePlazaEast) {
        const gy = world.ground(ePlazaEast.mx, ePlazaEast.mz);
        placeMountedSign(struct, signs, 'PANERA', ePlazaEast.mx, gy + 4.45, ePlazaEast.mz, 5.6, 1.35, ePlazaEast.nx, ePlazaEast.nz, '#2a3822');
      }

      addRoofEquipment(struct, b.x - 8, b.z, topY, 3);
    } else {
      // EAST WING (cx ~1147.1, cz ~785.2): dress west pedestrian-plaza facade & south facade
      for (const e of edges) {
        if (e.len < 4.5) continue;
        // Skip north wall touching apartments (z ~760.4)
        if (e.nz < -0.8 && e.mz < 762) continue;
        const isPlazaWest = e.nx < -0.85 && e.len > 25;
        addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
          bayTarget: 5.5,
          pierColor: P.brickDark,
          trimColor: P.limestone,
          awningColors: isPlazaWest ? [P.awningForest, P.awningBurgundy, P.awningNavy] : null,
          awningProj: 1.45,
          upperFloors: 1,
          glowChance: isPlazaWest ? 0.90 : 0.68,
        });
      }
      // Subtle stepped parapet over east wing plaza front
      const eWest = edges.find(e => e.nx < -0.85 && e.len > 25);
      if (eWest) {
        struct.box(12.0, 1.1, 0.45, eWest.mx + eWest.nx * 0.08, topY + 0.55, eWest.mz + eWest.nz * 0.08, P.brickWarm, 1, eWest.yaw);
        struct.box(12.5, 0.28, 0.60, eWest.mx + eWest.nx * 0.10, topY + 1.18, eWest.mz + eWest.nz * 0.10, P.limestoneLight, 3, eWest.yaw);
      }
      addRoofEquipment(struct, b.x, b.z, topY, 2);
    }
  }

  // Pedestrian Courtyard Cafe Tables, Planters & Warm Promenade Lamps (x ~1138..1143, z ~788..828)
  const cafeSpots = [
    [1140.5, 792.0, P.awningBurgundy],
    [1141.5, 801.5, P.awningForest],
    [1140.5, 811.0, P.awningMustard],
    [1141.5, 820.5, P.awningBurgundy],
    [1139.0, 829.0, P.awningNavy],
  ];
  for (const [tx, tz, umbColor] of cafeSpots) {
    const gy = world.ground(tx, tz);
    struct.cyl(0.06, 0.12, 0.78, 6, tx, gy + 0.39, tz, P.metalDark, 4);
    struct.cyl(0.68, 0.68, 0.07, 8, tx, gy + 0.79, tz, P.woodWarm, 0);
    // Cafe umbrella
    struct.cyl(0.035, 0.04, 2.35, 6, tx, gy + 1.35, tz, P.metalDark, 4);
    struct.cyl(0.12, 1.38, 0.42, 8, tx, gy + 2.52, tz, umbColor, 0);
    // Two bistro chairs
    for (const s of [-1, 1]) {
      struct.box(0.42, 0.06, 0.42, tx + s * 0.85, gy + 0.46, tz, P.metalDark, 4);
      struct.box(0.06, 0.48, 0.42, tx + s * 1.04, gy + 0.70, tz, P.metalDark, 4);
    }
  }

  // Brick/limestone courtyard planters with lush clipped shrubs
  const planterSpots = [
    [1143.0, 786.5],
    [1143.0, 806.0],
    [1143.0, 825.5],
    [1086.0, 742.5],
    [1044.0, 738.5],
  ];
  for (const [px, pz] of planterSpots) {
    const gy = world.ground(px, pz);
    struct.box(1.9, 0.72, 1.9, px, gy + 0.28, pz, P.brickWarm, 1);
    struct.box(2.08, 0.14, 2.08, px, gy + 0.68, pz, P.limestone, 3);
    struct.cyl(0.55, 0.78, 0.75, 7, px, gy + 1.08, pz, P.foliage, 0);
  }
}

function buildCinemaRotundaAndMarquee(e, world, topY, struct, warmGlow, coolGlow, signs) {
  const gy = world.ground(e.mx, e.mz);
  const cx = e.mx + e.nx * 0.4;
  const cz = e.mz + e.nz * 0.4;
  const rotTop = topY + 2.5;
  const drumH = rotTop - (gy - 1.4);
  const r = 6.9;

  // Sweeping curved brick & glass rotunda drum
  struct.cyl(r, r, drumH, 16, cx, gy - 1.4 + drumH * 0.5, cz, P.brickWarm, 1);
  // Limestone belt rings around the rotunda
  struct.cyl(r + 0.28, r + 0.28, 0.52, 16, cx, gy + 4.9, cz, P.limestone, 3);
  struct.cyl(r + 0.34, r + 0.34, 0.56, 16, cx, rotTop - 0.15, cz, P.limestoneLight, 3);
  // Warm backlit upper clerestory drum window band
  warmGlow.cyl(r + 0.08, r + 0.08, 2.2, 16, cx, rotTop - 2.0, cz);
  // Radial brick/metal pilasters framing the curved glass
  for (let k = -3; k <= 3; k++) {
    const ang = e.yaw + k * 0.32;
    const px = cx + Math.sin(ang) * (r + 0.18);
    const pz = cz + Math.cos(ang) * (r + 0.18);
    struct.box(0.45, drumH - 0.4, 0.35, px, gy - 1.0 + drumH * 0.5, pz, P.limestone, 3, ang);
  }
  // Stepped dark bronze rotunda dome cap + finial
  struct.cyl(r * 0.86, r + 0.18, 0.95, 16, cx, rotTop + 0.55, cz, P.roofBronze, 4);
  struct.cyl(r * 0.42, r * 0.84, 1.15, 16, cx, rotTop + 1.55, cz, P.roofBronze, 4);
  struct.cyl(0.22, 0.45, 0.85, 10, cx, rotTop + 2.45, cz, P.oldGold, 4);

  // Glowing ground-floor curved lobby glazing beneath the marquee
  warmGlow.cyl(r + 0.06, r + 0.06, 3.3, 14, cx, gy + 1.9, cz);

  // Projecting grand cinema marquee canopy
  const mqDist = r + 1.75;
  const mqX = cx + e.nx * mqDist;
  const mqZ = cz + e.nz * mqDist;
  const mqY = gy + 4.35;
  struct.box(13.2, 1.45, 3.8, mqX, mqY, mqZ, P.cinemaRed, 4, e.yaw);
  struct.box(13.5, 0.22, 4.05, mqX, mqY + 0.78, mqZ, P.goldBright, 4, e.yaw);
  struct.box(13.5, 0.18, 4.05, mqX, mqY - 0.72, mqZ, P.goldBright, 4, e.yaw);
  // Warm under-canopy marquee ceiling glow
  warmGlow.box(12.2, 0.10, 3.2, mqX, mqY - 0.78, mqZ, e.yaw);
  // Glowing marquee fascia board ("WABASH LANDING 9") on front and side returns
  signs.quad('WABASH_9', 11.4, 1.25, mqX + e.nx * 1.94, mqY, mqZ + e.nz * 1.94, e.yaw);
  // Side marquee boards
  const leftYaw = e.yaw - Math.PI * 0.5;
  const rightYaw = e.yaw + Math.PI * 0.5;
  signs.quad('WABASH_9', 3.2, 1.1, mqX - e.nz * 6.64, mqY, mqZ + e.nx * 6.64, leftYaw);
  signs.quad('WABASH_9', 3.2, 1.1, mqX + e.nz * 6.64, mqY, mqZ - e.nx * 6.64, rightYaw);

  // Supporting cinema entry columns & glowing movie poster lightboxes
  for (const s of [-1, 1]) {
    const colX = mqX + e.nz * (s * 5.2) + e.nx * 0.9;
    const colZ = mqZ - e.nx * (s * 5.2) + e.nz * 0.9;
    struct.cyl(0.24, 0.28, 3.7, 8, colX, gy + 1.85, colZ, P.limestone, 3);
    // Illuminated movie poster box on outer rotunda flank
    const boxX = cx + e.nz * (s * 7.8) + e.nx * 2.2;
    const boxZ = cz - e.nx * (s * 7.8) + e.nz * 2.2;
    struct.box(1.55, 2.25, 0.24, boxX, gy + 2.05, boxZ, P.metalDark, 4, e.yaw);
    warmGlow.box(1.28, 1.92, 0.08, boxX + e.nx * 0.13, gy + 2.05, boxZ + e.nz * 0.13, e.yaw);
  }

  // Tall vertical retro illuminated CINEMA blade sign jutting out from the rotunda crown!
  const bladeX = cx + e.nx * (r + 1.85);
  const bladeZ = cz + e.nz * (r + 1.85);
  const bladeY = gy + 8.6;
  struct.box(0.56, 5.4, 2.35, bladeX, bladeY, bladeZ, P.cinemaRed, 4, e.yaw);
  struct.box(0.64, 5.56, 0.16, bladeX + e.nx * 1.18, bladeY, bladeZ + e.nz * 1.18, P.goldTrim, 4, e.yaw);
  // Retro warm marquee chase-bulbs running up the front spine of the cinema blade sign
  for (let b = 0; b < 7; b++) {
    const by = bladeY - 2.25 + b * 0.75;
    warmGlow.box(0.22, 0.22, 0.12, bladeX + e.nx * 1.28, by, bladeZ + e.nz * 1.28, e.yaw);
  }
  warmGlow.box(0.62, 0.18, 2.48, bladeX, bladeY + 2.75, bladeZ, e.yaw);
  warmGlow.box(0.62, 0.18, 2.48, bladeX, bladeY - 2.75, bladeZ, e.yaw);
  // Double-sided blade sign panels facing east & west along Brown St
  signs.quad('CINEMA_BLADE', 2.05, 4.6, bladeX + e.nz * 0.31, bladeY, bladeZ - e.nx * 0.31, rightYaw);
  signs.quad('CINEMA_BLADE', 2.05, 4.6, bladeX - e.nz * 0.31, bladeY, bladeZ + e.nx * 0.31, leftYaw);
}

// ----------------------------------------------------------------------------
// 2. WABASH LANDING APARTMENTS / THE HUB AT THE LEVEE (id 860684567, h = 16.2)
// ----------------------------------------------------------------------------
function buildHubApartments(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[860684567];
  const { baseY, topY, medY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  // Dark charcoal ground-floor podium + warm red-brown brick upper stories + dark roof
  const podiumTop = medY + 3.7;
  struct.extrude(b.ring, baseY, podiumTop - baseY, P.charcoal, 0, b.holes);
  struct.extrude(b.ring, podiumTop, topY - podiumTop - 0.25, P.brickBrown, 1, b.holes);
  struct.extrude(b.ring, topY - 0.25, 0.28, P.roofDark, 4, b.holes);

  for (const e of edges) {
    // Skip inner walls abutting the parking garage (x ~1209.8 n=[-1,0], z ~753.3 n=[0,1])
    const facesGarage = (e.nx < -0.8 && e.mx > 1205) || (e.nz > 0.8 && e.mz < 756 && e.mx > 1170);
    if (facesGarage) continue;

    // Overhanging contemporary dark-metal cornice
    addCorniceEdge(struct, e, topY + 0.15, P.metalDark, 0.52, 0.55, 4);
    if (e.len < 6.0) continue;

    // Podium limestone beltcourse
    struct.box(e.len + 0.3, 0.36, 0.28, e.mx + e.nx * 0.12, podiumTop + 0.12, e.mz + e.nz * 0.12, P.limestone, 3, e.yaw);

    // Ground-floor modern retail / residential lobby glazing
    addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), podiumTop + 0.2, {
      bayTarget: 6.2,
      pierColor: P.charcoal,
      pierFinish: 0,
      trimColor: P.concreteDark,
      windowH: 2.3,
      glowChance: 0.72,
    });

    // 4 upper residential floors with alternating light limestone bays, glowing dusk windows & balconies
    const isStreetFront = e.nz < -0.8 || e.nx > 0.8 || (e.nx < -0.4 && e.nz > 0.5);
    addUpperWindowBand(struct, warmGlow, e, podiumTop + 0.4, topY, 4, {
      bayWTarget: 4.5,
      sillColor: P.limestoneLight,
      balcony: isStreetFront,
      juliet: isStreetFront,
      glowRate: 0.58,
      accentBayColor: P.limestone,
      accentFinish: 3,
    });
  }

  // Prominent residential signage facing Brown St (north) and Tapawingo Dr (east)
  const eNorth = edges.find(e => e.nz < -0.85 && e.len > 45);
  if (eNorth) {
    const gy = world.ground(eNorth.mx, eNorth.mz);
    placeMountedSign(struct, signs, 'HUB_LEVEE', eNorth.mx, gy + 4.35, eNorth.mz, 7.6, 1.5, eNorth.nx, eNorth.nz, P.slateDark);
  }
  const eEast = edges.find(e => e.nx > 0.85 && e.len > 50);
  if (eEast) {
    const gy = world.ground(eEast.mx, eEast.mz);
    placeMountedSign(struct, signs, 'HUB_LEVEE', eEast.mx, gy + 4.35, eEast.mz, 7.6, 1.5, eEast.nx, eEast.nz, P.slateDark);
  }

  addRoofEquipment(struct, 1140, 751, topY, 2);
  addRoofEquipment(struct, 1215, 795, topY, 2);
}

// ----------------------------------------------------------------------------
// 3. WABASH LANDING PARKING GARAGE (id 283273588, h = 15.5)
// ----------------------------------------------------------------------------
function buildParkingGarage(b, world, struct, warmGlow, coolGlow, signs) {
  const h = wabashLandingHeights[283273588];
  const { baseY, topY, medY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  // Dark interior deck shadow core
  struct.extrude(b.ring, baseY, topY - baseY - 0.8, P.slateDark, 0, b.holes);
  // Top roof deck concrete slab
  struct.extrude(b.ring, topY - 0.8, 0.82, P.concrete, 3, b.holes);

  const deckHeights = [0.0, 3.7, 7.4, 11.1, 14.5];
  for (const e of edges) {
    // Only dress exposed west & south faces (north & east are wrapped by 860684567 apartments)
    const isExposed = e.nx < -0.8 || e.nz > 0.8;
    if (!isExposed || e.len < 5.0) continue;

    // Horizontal precast concrete spandrel bands + interior deck light strips
    for (let lvl = 0; lvl < deckHeights.length; lvl++) {
      const bandY = medY + deckHeights[lvl] + 0.68;
      const bandH = lvl === 0 ? 1.35 : (lvl === deckHeights.length - 1 ? 1.25 : 1.30);
      struct.box(e.len + 0.4, bandH, 0.42, e.mx + e.nx * 0.22, bandY, e.mz + e.nz * 0.22, P.concreteLight, 3, e.yaw);
      // Coping lip on each spandrel
      struct.box(e.len + 0.5, 0.16, 0.52, e.mx + e.nx * 0.26, bandY + bandH * 0.52, e.mz + e.nz * 0.26, P.limestone, 3, e.yaw);

      // Cool fluorescent parking deck strip glowing underneath the slab above
      if (lvl < deckHeights.length - 1) {
        const lightY = medY + deckHeights[lvl] + 3.25;
        coolGlow.box(e.len - 2.4, 0.16, 0.14, e.mx + e.nx * 0.08, lightY, e.mz + e.nz * 0.08, e.yaw);
      }
    }

    // Rhythmic vertical concrete structural columns between bays
    const cols = Math.max(2, Math.round(e.len / 8.0));
    for (let c = 0; c <= cols; c++) {
      const t = c / cols;
      const px = e.ax + (e.bx - e.ax) * t;
      const pz = e.az + (e.bz - e.az) * t;
      const gy = world.ground(px, pz);
      const colH = topY - gy + 0.3;
      struct.box(0.72, colH, 0.54, px + e.nx * 0.25, gy + colH * 0.5, pz + e.nz * 0.25, P.concrete, 3, e.yaw);
    }

    // South vehicle entry header & sign
    if (e.nz > 0.8 && e.len > 20) {
      const gy = world.ground(e.mx, e.mz);
      // Entry portal surround
      struct.box(10.5, 4.2, 0.55, e.mx + e.nx * 0.30, gy + 2.1, e.mz + e.nz * 0.30, P.brickDark, 1, e.yaw);
      struct.box(8.4, 3.1, 0.65, e.mx + e.nx * 0.32, gy + 1.55, e.mz + e.nz * 0.32, '#14171c', 0, e.yaw);
      placeMountedSign(struct, signs, 'PARKING', e.mx, gy + 4.35, e.mz + e.nz * 0.42, 8.6, 1.55, e.nx, e.nz, '#1a3252');
    }

    // West promenade-facing parking sign
    if (e.nx < -0.8 && e.len > 50) {
      const sx = e.ax + (e.bx - e.ax) * 0.72;
      const sz = e.az + (e.bz - e.az) * 0.72;
      const gy = world.ground(sx, sz);
      placeMountedSign(struct, signs, 'PARKING', sx + e.nx * 0.35, gy + 4.5, sz + e.nz * 0.35, 8.2, 1.5, e.nx, e.nz, '#1a3252');
    }
  }

  // Two vertical corner brick & glowing-glass stair/elevator towers (SW & NW corners)
  const towers = [
    [1176.2, 840.2, 0],
    [1176.2, 756.2, -Math.PI * 0.5],
  ];
  for (const [tx, tz, tyaw] of towers) {
    const gy = world.ground(tx, tz);
    const tH = topY + 2.3 - (gy - 1.4);
    struct.box(5.4, tH, 5.4, tx, gy - 1.4 + tH * 0.5, tz, P.brickRed, 1, tyaw);
    struct.box(5.8, 0.42, 5.8, tx, topY + 2.35, tz, P.limestone, 3, tyaw);
    // Vertical glowing stairwell glass slot facing west & south
    warmGlow.box(0.14, tH - 3.0, 2.2, tx - 2.72, gy + (tH - 2.2) * 0.5, tz);
    warmGlow.box(2.2, tH - 3.0, 0.14, tx, gy + (tH - 2.2) * 0.5, tz + 2.72);
  }
}

// ----------------------------------------------------------------------------
// 4. HILTON GARDEN INN (id 283273587, h = 14.5)
// ----------------------------------------------------------------------------
function buildHiltonGardenInn(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[283273587];
  const { baseY, topY, medY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  // Warm Indiana brick lower 2 stories + warm cream stucco upper 2 stories + bronze roof
  const midY = medY + 7.2;
  struct.extrude(b.ring, baseY, midY - baseY, P.brickWarm, 1, b.holes);
  struct.extrude(b.ring, midY, topY - midY - 0.3, P.stuccoCream, 0, b.holes);
  struct.extrude(b.ring, topY - 0.3, 0.32, P.roofBronze, 4, b.holes);

  let mainEntryEdge = null;
  let southGableEdge = null;

  for (const e of edges) {
    // Skip NW party wall touching 283273589 (nx < -0.7 && mz < 890)
    const touchesNeighbor = e.nx < -0.7 && e.mz < 890;
    if (touchesNeighbor) continue;

    addCorniceEdge(struct, e, topY + 0.18, P.limestoneLight, 0.56, 0.45, 3);
    if (e.len < 4.2) continue;

    // Limestone beltcourse between brick and stucco
    struct.box(e.len + 0.25, 0.38, 0.28, e.mx + e.nx * 0.12, midY, e.mz + e.nz * 0.12, P.limestone, 3, e.yaw);

    // Track main Tapawingo Dr entrance face (long east-SE wall) & south State St gable face
    if (e.nx > 0.8 && e.len > 14 && (!mainEntryEdge || e.len > mainEntryEdge.len)) {
      mainEntryEdge = e;
    }
    if (e.nz > 0.8 && e.len > 10 && (!southGableEdge || e.len > southGableEdge.len)) {
      southGableEdge = e;
    }

    // Ground-floor lobby/guestroom glazing
    addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), medY + 3.9, {
      bayTarget: 4.8,
      pierColor: P.brickDark,
      trimColor: P.limestone,
      windowH: 2.35,
      glowChance: 0.78,
    });

    // Floors 2–4 hotel windows
    addUpperWindowBand(struct, warmGlow, e, medY + 4.1, topY, 3, {
      bayWTarget: 4.1,
      sillColor: P.limestoneLight,
      glowRate: 0.62,
      winWFrac: 0.54,
    });

    // Stepped gabled pediment roof accent on long facades
    if (e.len >= 12) {
      struct.box(8.8, 1.4, 0.65, e.mx + e.nx * 0.10, topY + 0.75, e.mz + e.nz * 0.10, P.stuccoCream, 0, e.yaw);
      struct.box(9.4, 0.32, 0.82, e.mx + e.nx * 0.14, topY + 1.52, e.mz + e.nz * 0.14, P.roofBronze, 4, e.yaw);
    }
  }

  // Grand covered driveway porte-cochere on Tapawingo Dr face
  if (mainEntryEdge) {
    const e = mainEntryEdge;
    const gy = world.ground(e.mx, e.mz);
    const proj = 6.2;
    const pcW = 11.4;
    const pcX = e.mx + e.nx * (proj * 0.5);
    const pcZ = e.mz + e.nz * (proj * 0.5);
    const deckY = gy + 4.35;

    // Porte-cochere fascia & hipped bronze cap
    struct.box(pcW, 0.88, proj, pcX, deckY, pcZ, P.limestone, 3, e.yaw);
    struct.box(pcW - 0.8, 0.95, proj - 0.8, pcX, deckY + 0.85, pcZ, P.roofBronze, 4, e.yaw);
    // Warm lit coffered soffit ceiling under driveway canopy
    warmGlow.box(pcW - 1.2, 0.12, proj - 1.2, pcX, deckY - 0.46, pcZ, e.yaw);

    // Brick & limestone piers supporting the porte-cochere outer corners
    for (const s of [-0.42, 0.42]) {
      const px = e.mx + e.nx * (proj - 0.65) + e.nz * (pcW * s);
      const pz = e.mz + e.nz * (proj - 0.65) - e.nx * (pcW * s);
      const pgy = world.ground(px, pz);
      const pH = deckY - 0.4 - (pgy - 1.4);
      struct.box(0.95, pH, 0.95, px, pgy - 1.4 + pH * 0.5, pz, P.brickWarm, 1, e.yaw);
      struct.box(1.12, 0.35, 1.12, px, pgy + 0.45, pz, P.limestone, 3, e.yaw);
      struct.box(1.12, 0.28, 1.12, px, deckY - 0.55, pz, P.limestone, 3, e.yaw);
    }

    // Porte-cochere entrance sign & roofline parapet sign
    placeMountedSign(struct, signs, 'HILTON', pcX + e.nx * (proj * 0.5), deckY + 0.05, pcZ + e.nz * (proj * 0.5), 7.6, 1.25, e.nx, e.nz, '#162533');
    placeMountedSign(struct, signs, 'HILTON', e.mx, topY + 0.78, e.mz + e.nz * 0.2, 8.6, 1.45, e.nx, e.nz, '#162533');
  }

  // Secondary Hilton Garden Inn roofline sign facing State St / roundabout
  if (southGableEdge) {
    const e = southGableEdge;
    placeMountedSign(struct, signs, 'HILTON', e.mx, topY + 0.78, e.mz, 7.8, 1.35, e.nx, e.nz, '#162533');
  }

  addRoofEquipment(struct, b.x, b.z, topY, 2);
}

// ----------------------------------------------------------------------------
// 5. HAMPTON INN & SUITES WEST LAFAYETTE (id 555857540, h = 16.5)
// ----------------------------------------------------------------------------
function buildHamptonInn(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[555857540];
  const { baseY, topY, medY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  // Modern warm-tan masonry with charcoal base accents & stepped parapet roof
  const baseTop = medY + 3.6;
  struct.extrude(b.ring, baseY, baseTop - baseY, P.charcoal, 0, b.holes);
  struct.extrude(b.ring, baseTop, topY - baseTop - 0.3, P.stuccoTan, 3, b.holes);
  struct.extrude(b.ring, topY - 0.3, 0.32, P.roofDark, 4, b.holes);

  let stateEdge = null;
  let tapawingoEdge = null;
  let arrivalEdge = null;

  for (const e of edges) {
    addCorniceEdge(struct, e, topY + 0.16, P.charcoal, 0.54, 0.42, 4);
    if (e.len < 6.0) continue;

    // Horizontal modern floor slab band above base
    struct.box(e.len + 0.2, 0.32, 0.24, e.mx + e.nx * 0.10, baseTop, e.mz + e.nz * 0.10, P.limestoneLight, 3, e.yaw);

    // Track primary facades: NE overlooking East State St, SE along Tapawingo Dr, NW driveway court
    if (e.nx > 0.7 && e.nz < -0.3 && (!stateEdge || e.len > stateEdge.len)) stateEdge = e;
    if (e.nx > 0.3 && e.nz > 0.7 && (!tapawingoEdge || e.len > tapawingoEdge.len)) tapawingoEdge = e;
    if (e.nx < -0.3 && e.nz < -0.6 && Math.abs(e.mx - 1059.6) < 8) arrivalEdge = e;

    // Ground-floor glazed lobby / guestroom band
    addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), baseTop + 0.2, {
      bayTarget: 5.0,
      pierColor: P.charcoal,
      pierFinish: 0,
      trimColor: P.concreteLight,
      windowH: 2.3,
      glowChance: 0.75,
    });

    // 4 upper guestroom stories with crisp charcoal accent bays
    addUpperWindowBand(struct, warmGlow, e, baseTop + 0.35, topY, 4, {
      bayWTarget: 4.3,
      sillColor: P.limestoneLight,
      glowRate: 0.58,
      winWFrac: 0.58,
      accentBayColor: P.brickBrown,
      accentFinish: 1,
    });
  }

  // 2-story glazed lobby atrium & covered porte-cochere over the NW arrival driveway
  if (arrivalEdge) {
    const e = arrivalEdge;
    const gy = world.ground(e.mx, e.mz);
    // Tall 2-story glowing lobby curtain wall
    struct.box(9.4, 6.8, 0.35, e.mx + e.nx * 0.18, gy + 3.4, e.mz + e.nz * 0.18, P.metalDark, 4, e.yaw);
    warmGlow.box(8.4, 6.0, 0.14, e.mx + e.nx * 0.36, gy + 3.4, e.mz + e.nz * 0.36, e.yaw);

    // Porte-cochere canopy projecting 5.6m over the driveway
    const proj = 5.6;
    const pcW = 10.6;
    const pcX = e.mx + e.nx * (proj * 0.5);
    const pcZ = e.mz + e.nz * (proj * 0.5);
    const deckY = gy + 4.3;
    struct.box(pcW, 0.85, proj, pcX, deckY, pcZ, P.charcoal, 4, e.yaw);
    struct.box(pcW + 0.24, 0.18, proj + 0.24, pcX, deckY + 0.48, pcZ, P.limestoneLight, 3, e.yaw);
    warmGlow.box(pcW - 1.2, 0.10, proj - 1.2, pcX, deckY - 0.44, pcZ, e.yaw);
    for (const s of [-0.42, 0.42]) {
      const px = e.mx + e.nx * (proj - 0.6) + e.nz * (pcW * s);
      const pz = e.mz + e.nz * (proj - 0.6) - e.nx * (pcW * s);
      const pgy = world.ground(px, pz);
      const pH = deckY - 0.4 - (pgy - 1.4);
      struct.box(0.85, pH, 0.85, px, pgy - 1.4 + pH * 0.5, pz, P.stuccoTan, 3, e.yaw);
    }
    placeMountedSign(struct, signs, 'HAMPTON', pcX + e.nx * (proj * 0.5), deckY + 0.04, pcZ + e.nz * (proj * 0.5), 7.8, 1.25, e.nx, e.nz, '#122647');
  }

  // Prominent illuminated parapet signs facing BOTH East State St (NE) and Tapawingo Dr (SE)
  for (const e of [stateEdge, tapawingoEdge]) {
    if (!e) continue;
    struct.box(10.6, 1.5, 0.6, e.mx + e.nx * 0.12, topY + 0.78, e.mz + e.nz * 0.12, P.charcoal, 4, e.yaw);
    placeMountedSign(struct, signs, 'HAMPTON', e.mx + e.nx * 0.35, topY + 0.82, e.mz + e.nz * 0.35, 9.6, 1.55, e.nx, e.nz, '#122647');
  }

  addRoofEquipment(struct, b.x, b.z, topY, 3);
}

// ----------------------------------------------------------------------------
// 6. LEVEE PLAZA RETAIL STRIP (id 283273599, h = 7.6)
// ----------------------------------------------------------------------------
function buildLeveePlazaStrip(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[283273599];
  const { baseY, topY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  struct.extrude(b.ring, baseY, topY - baseY - 0.2, P.brickWarm, 1, b.holes);
  struct.extrude(b.ring, topY - 0.2, 0.22, P.roofDark, 4, b.holes);

  const eSouth = edges.find(e => e.nz > 0.85 && e.len > 90);
  const eEast = edges.find(e => e.nx > 0.85 && e.len > 40);

  for (const e of edges) {
    // Keep west party wall (x=1150.3, touching Neon Cactus 230052563) completely clean!
    if (e.nx < -0.85) continue;
    addCorniceEdge(struct, e, topY + 0.14, P.limestone, 0.46, 0.28, 3);
  }

  if (eSouth) {
    // Helper to map an exact world X coordinate onto the south storefront wall (1150.3..1260.4)
    const wallAtX = (wx) => {
      const t = T.MathUtils.clamp((wx - eSouth.ax) / (eSouth.bx - eSouth.ax), 0.02, 0.98);
      const x = eSouth.ax + (eSouth.bx - eSouth.ax) * t;
      const z = eSouth.az + (eSouth.bz - eSouth.az) * t;
      return { x, z, y: world.ground(x, z) };
    };

    // Articulated retail bays across the full 110m south front
    addStorefrontStrip(struct, warmGlow, eSouth, (x, z) => world.ground(x, z), topY, {
      bayTarget: 7.3,
      pierColor: P.brickDark,
      trimColor: P.limestone,
      windowH: 2.65,
      glowChance: 0.90,
    });

    // Tenant bays at real OSM POI x-coordinates along Levee Plaza:
    const tenants = [
      { key: 'KTV', x: 1154.6, w: 6.0, signH: 1.35, awning: '#7a2b56', parapetH: 0.7, cab: '#3e1830' },
      { key: 'BWW', x: 1168.5, w: 13.8, signH: 1.75, awning: P.awningBlack, parapetH: 1.65, cab: '#111214', bwwBand: true },
      { key: 'TASTE_PLAZA', x: 1188.5, w: 10.5, signH: 1.40, awning: P.awningBurgundy, parapetH: 0.85, cab: '#2e1c16' },
      { key: 'HODSONS', x: 1208.5, w: 8.6, signH: 1.45, awning: P.awningForest, parapetH: 0.95, cab: '#183828' },
      { key: 'DOS_AMIGOS', x: 1221.5, w: 9.2, signH: 1.45, awning: P.awningTerracotta, parapetH: 1.0, cab: '#6b1e16' },
      { key: 'VILLAGE_BOTTLE', x: 1241.0, w: 13.0, signH: 1.55, awning: P.awningBurgundy, parapetH: 1.15, cab: '#45131c' },
    ];

    for (const t of tenants) {
      const p = wallAtX(t.x);
      // Stepped architectural parapet crown over each tenant bay
      const pColor = t.bwwBand ? P.awningBlack : P.brickRed;
      struct.box(t.w + 1.4, t.parapetH, 0.55, p.x + eSouth.nx * 0.14, topY + t.parapetH * 0.5, p.z + eSouth.nz * 0.14, pColor, t.bwwBand ? 4 : 1, eSouth.yaw);
      struct.box(t.w + 1.8, 0.24, 0.68, p.x + eSouth.nx * 0.16, topY + t.parapetH + 0.10, p.z + eSouth.nz * 0.16, t.bwwBand ? P.bwwYellow : P.limestoneLight, t.bwwBand ? 4 : 3, eSouth.yaw);

      // Iconic black & yellow-gold signature band for Buffalo Wild Wings
      if (t.bwwBand) {
        struct.box(t.w + 2.0, 2.35, 0.26, p.x + eSouth.nx * 0.12, p.y + 5.65, p.z + eSouth.nz * 0.12, P.awningBlack, 4, eSouth.yaw);
        struct.box(t.w + 2.2, 0.26, 0.34, p.x + eSouth.nx * 0.15, p.y + 4.45, p.z + eSouth.nz * 0.15, P.bwwYellow, 4, eSouth.yaw);
        struct.box(t.w + 2.2, 0.22, 0.34, p.x + eSouth.nx * 0.15, p.y + 6.90, p.z + eSouth.nz * 0.15, P.bwwYellow, 4, eSouth.yaw);
      }

      // Storefront fabric awning & crisp illuminated fascia sign
      placeAwning(struct, p.x, p.y + 3.62, p.z, t.w, 1.55, eSouth.nx, eSouth.nz, t.awning);
      placeMountedSign(struct, signs, t.key, p.x, p.y + 5.65, p.z + eSouth.nz * 0.12, Math.min(t.w - 0.4, 9.6), t.signH, eSouth.nx, eSouth.nz, t.cab);
    }
  }

  // Clean brick pilasters & high clerestory windows on the east side wall
  if (eEast) {
    addStorefrontStrip(struct, warmGlow, eEast, (x, z) => world.ground(x, z), topY, {
      bayTarget: 9.2,
      pierColor: P.brickDark,
      trimColor: P.limestone,
      windowH: 2.1,
      glowChance: 0.45,
    });
  }

  addRoofEquipment(struct, b.x, b.z, topY, 4);
}

// ----------------------------------------------------------------------------
// 7. WEST-OF-CACTUS STRIP (id 283273598, h = 7.2) — BAR-LINE SIDEWALK CLEAR!
// ----------------------------------------------------------------------------
function buildWestOfCactusStrip(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[283273598];
  const { baseY, topY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  struct.extrude(b.ring, baseY, topY - baseY - 0.2, P.brickRed, 1, b.holes);
  struct.extrude(b.ring, topY - 0.2, 0.22, P.roofDark, 4, b.holes);

  for (const e of edges) {
    // Skip east party wall touching Neon Cactus (x ~1109.0)
    if (e.nx > 0.85) continue;
    addCorniceEdge(struct, e, topY + 0.14, P.limestone, 0.46, 0.24, 3);

    // South face (z ~591.5): keep south sidewalk (x=1074..1118, z=591..599) 100% clear of blocking ground props!
    if (e.nz > 0.85 && e.len > 25) {
      addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
        bayTarget: 6.1,
        pierColor: P.limestoneDark,
        pierFinish: 3,
        trimColor: P.limestone,
        windowH: 2.55,
        glowChance: 0.86,
        pilasterInset: 0.16,
      });
      // High-mounted slim fascia awning (y >= 3.85m, well above pedestrian heads) & UNIVERSAL FITNESS sign
      const fx = e.ax + (e.bx - e.ax) * 0.36;
      const fz = e.az + (e.bz - e.az) * 0.36;
      const gy = world.ground(fx, fz);
      placeAwning(struct, fx, gy + 3.95, fz, 10.5, 1.05, e.nx, e.nz, P.awningNavy);
      placeMountedSign(struct, signs, 'UNIVERSAL_FIT', fx, gy + 5.55, fz, 8.2, 1.45, e.nx, e.nz, P.slateDark);
    } else if (e.nx < -0.85 && e.len > 10) {
      addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
        bayTarget: 6.0,
        pierColor: P.brickDark,
        trimColor: P.limestone,
        windowH: 2.2,
        glowChance: 0.55,
      });
    }
  }
  addRoofEquipment(struct, b.x, b.z, topY, 2);
}

// ----------------------------------------------------------------------------
// 8. BROWN ST / LEVEE ICONS: JL RECORDS, BETTER WORLD MARKET, SPEEDWAY + CANOPY
// ----------------------------------------------------------------------------
function buildJLRecords(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[283273619];
  const { baseY, topY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  struct.extrude(b.ring, baseY, topY - baseY - 0.18, P.brickWarm, 1, b.holes);
  struct.extrude(b.ring, topY - 0.18, 0.20, P.roofDark, 4, b.holes);

  for (const e of edges) {
    addCorniceEdge(struct, e, topY + 0.14, P.limestone, 0.44, 0.26, 3);
    if (e.nz > 0.85) {
      // Iconic south Brown St storefront: stepped retro parapet, teal/mustard awning & vinyl JL RECORDS marquee
      const gy = world.ground(e.mx, e.mz);
      struct.box(11.2, 1.35, 0.52, e.mx + e.nx * 0.12, topY + 0.68, e.mz + e.nz * 0.12, P.brickRed, 1, e.yaw);
      struct.box(11.7, 0.26, 0.64, e.mx + e.nx * 0.14, topY + 1.42, e.mz + e.nz * 0.14, P.awningMustard, 4, e.yaw);

      addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
        bayTarget: 4.9,
        pierColor: P.brickDark,
        trimColor: P.limestone,
        windowH: 2.5,
        glowChance: 1.0,
      });
      placeAwning(struct, e.mx, gy + 3.55, e.mz, 11.8, 1.55, e.nx, e.nz, P.awningTeal, P.awningMustard);
      // Retro mustard stripe on awning fascia
      struct.box(11.8, 0.12, 0.10, e.mx + e.nx * 1.49, gy + 3.40, e.mz + e.nz * 1.49, P.awningMustard, 0, e.yaw);
      placeMountedSign(struct, signs, 'JL_RECORDS', e.mx, gy + 5.15, e.mz + e.nz * 0.08, 8.6, 1.65, e.nx, e.nz, '#14383b');
    } else if (e.nx > 0.85) {
      // East parking-lot elevation with retro windows & secondary JL RECORDS sign
      addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
        bayTarget: 8.0,
        pierColor: P.brickDark,
        trimColor: P.limestone,
        awningColors: [P.awningTeal, P.awningMustard],
        awningProj: 1.25,
        windowH: 2.25,
        glowChance: 0.72,
      });
      const gy = world.ground(e.mx, e.mz);
      placeMountedSign(struct, signs, 'JL_RECORDS', e.mx, gy + 4.95, e.mz, 7.2, 1.45, e.nx, e.nz, '#14383b');
    }
  }
  addRoofEquipment(struct, b.x, b.z, topY, 1);
}

function buildBetterWorldMarket(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[283273618];
  const { baseY, topY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  struct.extrude(b.ring, baseY, topY - baseY - 0.18, P.stuccoCream, 0, b.holes);
  struct.extrude(b.ring, topY - 0.18, 0.20, P.roofDark, 4, b.holes);

  for (const e of edges) {
    addCorniceEdge(struct, e, topY + 0.14, P.marketGreen, 0.56, 0.28, 4);
    if (e.nz > 0.85 || e.nx < -0.85) {
      // Fresh green & crimson grocery fascia on both Brown St (south) & parking lot (west) fronts
      struct.box(e.len + 0.3, 0.22, 0.34, e.mx + e.nx * 0.14, topY - 0.38, e.mz + e.nz * 0.14, P.speedwayRed, 4, e.yaw);
      addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
        bayTarget: 6.8,
        pierColor: P.limestoneDark,
        pierFinish: 3,
        trimColor: P.limestoneLight,
        awningColor: P.marketGreen,
        awningProj: 1.45,
        windowH: 2.5,
        glowChance: 0.88,
      });
      const gy = world.ground(e.mx, e.mz);
      placeMountedSign(struct, signs, 'BETTER_WORLD', e.mx, gy + 4.95, e.mz, 9.2, 1.55, e.nx, e.nz, '#164d2d');
    }
  }
  addRoofEquipment(struct, b.x, b.z, topY, 2);
}

function buildSpeedwayAndCanopy(b, world, struct, warmGlow, coolGlow, signs) {
  const h = wabashLandingHeights[860777066];
  const { baseY, topY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  // Brick convenience store with classic red & white Speedway fascia band
  struct.extrude(b.ring, baseY, topY - baseY - 0.18, P.brickWarm, 1, b.holes);
  struct.extrude(b.ring, topY - 0.18, 0.20, P.roofDark, 4, b.holes);

  let frontEdge = null;
  for (const e of edges) {
    struct.box(e.len + 0.35, 0.72, 0.30, e.mx + e.nx * 0.14, topY - 0.30, e.mz + e.nz * 0.14, P.speedwayRed, 4, e.yaw);
    struct.box(e.len + 0.40, 0.18, 0.34, e.mx + e.nx * 0.16, topY - 0.74, e.mz + e.nz * 0.16, P.speedwayWhite, 4, e.yaw);
    // NW face overlooking the gas canopy (nx < -0.7 && nz < -0.2)
    if (e.nx < -0.7 && e.nz < -0.2) frontEdge = e;
  }

  if (frontEdge) {
    addStorefrontStrip(struct, warmGlow, frontEdge, (x, z) => world.ground(x, z), topY - 0.7, {
      bayTarget: 4.8,
      pierColor: P.brickDark,
      trimColor: P.limestone,
      windowH: 2.35,
      glowChance: 0.95,
    });
    const gy = world.ground(frontEdge.mx, frontEdge.mz);
    placeMountedSign(struct, signs, 'SPEEDWAY', frontEdge.mx, gy + 4.25, frontEdge.mz + frontEdge.nz * 0.14, 7.4, 1.3, frontEdge.nx, frontEdge.nz, '#a5141a');
  }

  // Iconic glowing Speedway fuel canopy centered near OSM fuel node (982.3, 845.5)
  const cx = 982.3;
  const cz = 845.5;
  const cgy = world.ground(cx, cz);
  // Align canopy parallel to store front (normal = [-0.90, -0.44])
  const nx = frontEdge ? frontEdge.nx : -0.90;
  const nz = frontEdge ? frontEdge.nz : -0.44;
  const cyaw = Math.atan2(nx, nz);
  const tx = nz;
  const tz = -nx;

  const canopyW = 16.4;
  const canopyD = 8.6;
  const clearH = 4.65;
  const fasciaH = 1.18;
  const deckY = cgy + clearH + fasciaH * 0.5;

  // Main canopy box + bright red/white/gold perimeter fascia
  struct.box(canopyW, fasciaH, canopyD, cx, deckY, cz, P.speedwayRed, 4, cyaw);
  struct.box(canopyW + 0.18, 0.22, canopyD + 0.18, cx, deckY - fasciaH * 0.42, cz, P.speedwayWhite, 4, cyaw);
  struct.box(canopyW + 0.16, 0.14, canopyD + 0.16, cx, deckY + fasciaH * 0.46, cz, P.goldBright, 4, cyaw);

  // Bright cool-white glowing under-canopy ceiling
  coolGlow.box(canopyW - 1.2, 0.12, canopyD - 1.2, cx, cgy + clearH - 0.04, cz, cyaw);

  // Illuminated SPEEDWAY signs on BOTH long canopy faces (NW street side & SE store side)
  signs.quad('SPEEDWAY', 7.8, 0.98, cx + nx * (canopyD * 0.5 + 0.06), deckY + 0.05, cz + nz * (canopyD * 0.5 + 0.06), cyaw);
  signs.quad('SPEEDWAY', 7.8, 0.98, cx - nx * (canopyD * 0.5 + 0.06), deckY + 0.05, cz - nz * (canopyD * 0.5 + 0.06), cyaw + Math.PI);

  // 4 steel canopy support columns + 4 fuel pump islands
  const islandOffsets = [-5.4, -1.8, 1.8, 5.4];
  for (let i = 0; i < islandOffsets.length; i++) {
    const along = islandOffsets[i];
    const ix = cx + tx * along;
    const iz = cz + tz * along;
    const igy = world.ground(ix, iz);

    // Raised concrete fuel island curb
    struct.box(1.15, 0.34, 3.6, ix, igy + 0.06, iz, P.concreteLight, 3, cyaw);
    // Red protective end bollards
    for (const bs of [-1.45, 1.45]) {
      struct.cyl(0.11, 0.11, 1.05, 6, ix + nx * bs, igy + 0.52, iz + nz * bs, P.speedwayRed, 4);
    }
    // Modern fuel pump dispenser body + top red header + glowing screen
    struct.box(0.86, 1.85, 1.15, ix, igy + 1.05, iz, P.speedwayWhite, 4, cyaw);
    struct.box(0.92, 0.36, 1.22, ix, igy + 1.98, iz, P.speedwayRed, 4, cyaw);
    coolGlow.box(0.90, 0.34, 0.62, ix, igy + 1.48, iz, cyaw);

    // Steel structural canopy columns on outer & inner islands
    if (i === 0 || i === 3) {
      for (const cs of [-2.2, 2.2]) {
        const colX = ix + nx * cs;
        const colZ = iz + nz * cs;
        const cH = (cgy + clearH) - (igy - 1.4);
        struct.box(0.46, cH, 0.46, colX, igy - 1.4 + cH * 0.5, colZ, P.speedwayWhite, 4, cyaw);
        struct.box(0.52, 0.95, 0.52, colX, igy + 0.48, colZ, P.speedwayRed, 4, cyaw);
      }
    }
  }
  addRoofEquipment(struct, b.x, b.z, topY, 1);
}

// ----------------------------------------------------------------------------
// 9. NORTH LEVEE COHESIVE 1-STORY COMMERCIAL ROW (7 buildings)
// ----------------------------------------------------------------------------
const NORTH_LEVEE_META = {
  283273601: { body: P.brickWarm, awning: P.awningBurgundy, sign: 'VILLAGE_BOTTLE', signDir: [0, 1], cab: '#45131c' },
  283273600: { body: P.brickBuff, awning: P.awningNavy, sign: 'LAUNDRY', signDir: [0, 1], cab: '#1a4263' },
  230052559: { body: P.brickBrown, awning: P.awningBlack, sign: 'CROSSFIT', signDir: [1, 0], cab: '#181a1d' },
  860684560: { body: P.brickRed, awning: P.awningMustard, sign: 'UPCYCLE', signDir: [0, 1], cab: '#1b1c1f' },
  283273589: { body: P.brickWarm, awning: P.awningForest, sign: null, signDir: [-1, 0], skipHiltonWall: true },
  283273593: { body: P.brickRed, awning: P.awningNavy, sign: null, signDir: [0, 1] },
  283273594: { body: P.brickBuff, awning: P.awningBurgundy, sign: null, signDir: [0, 1] },
};

function buildNorthLeveeBuilding(b, world, struct, warmGlow, signs) {
  const h = wabashLandingHeights[b.id] ?? 6.0;
  const meta = NORTH_LEVEE_META[b.id] || { body: P.brickWarm, awning: P.awningNavy, sign: null, signDir: [0, 1] };
  const { baseY, topY } = buildingGroundInfo(b, world, h);
  const edges = ringEdges(b.ring);

  struct.extrude(b.ring, baseY, topY - baseY - 0.18, meta.body, 1, b.holes);
  struct.extrude(b.ring, topY - 0.18, 0.20, P.roofDark, 4, b.holes);

  let bestSignEdge = null;
  let bestDot = -2;

  for (const e of edges) {
    // On 283273589 (Tapawingo Retail), skip the SE shared wall against Hilton Garden Inn
    if (meta.skipHiltonWall && e.nx > 0.7 && e.nz > 0.25) continue;

    addCorniceEdge(struct, e, topY + 0.14, P.limestone, 0.44, 0.26, 3);
    if (e.len < 4.5) continue;

    const dot = e.nx * meta.signDir[0] + e.nz * meta.signDir[1];
    const isPrimary = dot > 0.45;
    if (dot > bestDot && e.len >= 7.0) {
      bestDot = dot;
      bestSignEdge = e;
    }

    addStorefrontStrip(struct, warmGlow, e, (x, z) => world.ground(x, z), topY, {
      bayTarget: 5.8,
      pierColor: P.brickDark,
      trimColor: P.limestone,
      awningColor: isPrimary ? meta.awning : null,
      awningProj: 1.35,
      windowH: Math.min(2.3, h - 2.6),
      glowChance: isPrimary ? 0.85 : 0.45,
    });
  }

  if (meta.sign && bestSignEdge) {
    const e = bestSignEdge;
    const gy = world.ground(e.mx, e.mz);
    const sw = Math.min(e.len * 0.62, 8.2);
    // Small stepped sign parapet
    struct.box(sw + 1.0, 0.85, 0.46, e.mx + e.nx * 0.10, topY + 0.44, e.mz + e.nz * 0.10, meta.body, 1, e.yaw);
    struct.box(sw + 1.3, 0.22, 0.56, e.mx + e.nx * 0.12, topY + 0.92, e.mz + e.nz * 0.12, P.limestoneLight, 3, e.yaw);
    placeMountedSign(struct, signs, meta.sign, e.mx, Math.min(gy + 4.45, topY - 0.55), e.mz, sw, 1.35, e.nx, e.nz, meta.cab || P.slateDark);
  }
  addRoofEquipment(struct, b.x, b.z, topY, 1);
}

// ----------------------------------------------------------------------------
// 10. WEST LAFAYETTE LEVEE GATEWAY MONUMENT & PROMENADE STREETSCAPE
// ----------------------------------------------------------------------------
function buildGatewayMonumentAndLamps(world, struct, warmGlow, signs) {
  // Landscaped triangular green SW of East State St (~1042, 888 — verified >= 13m clear of all roads/footways)
  const gx = 1042.0;
  const gz = 888.0;
  const gy = world.ground(gx, gz);
  // Facing NE toward East State St traffic & Wabash Landing
  const nx = 0.72;
  const nz = -0.69;
  const yaw = Math.atan2(nx, nz);
  const tx = nz;
  const tz = -nx;

  // Stepped Indiana limestone plinth & planting bed (sunk 1.4m below ground for slope safety)
  struct.box(10.8, 1.95, 2.8, gx, gy - 0.45, gz, P.limestoneDark, 3, yaw);
  struct.box(10.0, 0.36, 2.1, gx, gy + 0.58, gz, P.limestone, 3, yaw);

  // Main Indiana limestone monument wall
  struct.box(8.4, 2.45, 0.95, gx, gy + 1.85, gz, P.limestoneLight, 3, yaw);
  // Top stepped limestone capstone
  struct.box(8.8, 0.28, 1.18, gx, gy + 3.16, gz, P.limestone, 3, yaw);
  // Old Gold Purdue/West Lafayette metallic accent band
  struct.box(8.56, 0.22, 1.04, gx, gy + 2.88, gz, P.oldGold, 4, yaw);
  struct.box(8.56, 0.14, 1.04, gx, gy + 1.06, gz, P.oldGold, 4, yaw);

  // Flanking brick & limestone end piers
  for (const s of [-4.45, 4.45]) {
    const px = gx + tx * s;
    const pz = gz + tz * s;
    struct.box(1.18, 3.35, 1.28, px, gy + 1.85, pz, P.brickWarm, 1, yaw);
    struct.box(1.38, 0.28, 1.48, px, gy + 3.60, pz, P.limestoneLight, 3, yaw);
    warmGlow.sphere(0.22, px, gy + 3.92, pz);
  }

  // Double-sided civic monument plaque ("THE LEVEE · WABASH LANDING")
  signs.quad('LEVEE_GATEWAY', 7.2, 1.48, gx + nx * 0.52, gy + 1.98, gz + nz * 0.52, yaw);
  signs.quad('LEVEE_GATEWAY', 7.2, 1.48, gx - nx * 0.52, gy + 1.98, gz - nz * 0.52, yaw + Math.PI);

  // Warm architectural uplight strips along both bases
  warmGlow.box(6.8, 0.14, 0.22, gx + nx * 0.78, gy + 0.82, gz + nz * 0.78, yaw);
  warmGlow.box(6.8, 0.14, 0.22, gx - nx * 0.78, gy + 0.82, gz - nz * 0.78, yaw);

  // Flanking evergreen shrub clusters at ends of monument bed
  for (const s of [-5.5, 5.5]) {
    const sx = gx + tx * s;
    const sz = gz + tz * s;
    struct.cyl(0.55, 0.88, 0.92, 7, sx, gy + 0.42, sz, P.foliage, 0);
  }

  // Warm pedestrian promenade lamps along Wabash Landing plaza, Brown St cinema front & Tapawingo overlook
  // (Zero lamps anywhere near 283273598's south bar-line strip x=1074..1118, z=591..599!)
  const lampCoords = [
    [1048.5, 738.0],
    [1062.0, 738.5],
    [1078.0, 740.0],
    [1102.0, 756.0],
    [1124.0, 777.0],
    [1138.0, 795.0],
    [1139.0, 816.0],
    [1138.0, 838.0],
    [1139.8, 864.0],
    [1152.0, 892.0],
    [1186.0, 912.0],
    [1224.0, 719.0],
    [1296.0, 720.2],
  ];
  for (const [lx, lz] of lampCoords) {
    addLampPost(struct, warmGlow, lx, lz, world, 4.1);
  }
}

// ----------------------------------------------------------------------------
// ENTRY POINT + DISTANCE CULLING & EVENING GLOW UPDATES
// ----------------------------------------------------------------------------
export function buildWabashLanding(scene, world, material) {
  const group = new T.Group();
  group.name = 'Wabash Landing and The Levee District';

  const struct = makeBatch();
  const warmGlow = makeGlowBatch();
  const coolGlow = makeGlowBatch();
  const signs = makeSignBatch();
  const glowList = [];

  const byId = new Map();
  for (const b of world.buildings || []) {
    if (!wabashLandingHeights[b.id]) continue;
    if (!byId.has(b.id)) byId.set(b.id, []);
    byId.get(b.id).push(b);
  }

  // 1. Wabash Landing 9 Cinema & Wabash Landing Mall (BOTH footprints for id 13928949!)
  const mallParts = byId.get(13928949);
  if (mallParts && mallParts.length) {
    buildWabashLandingMall(mallParts, world, struct, warmGlow, coolGlow, signs);
  }

  // 2. Wabash Landing Apartments / The Hub at the Levee
  for (const b of byId.get(860684567) || []) buildHubApartments(b, world, struct, warmGlow, signs);

  // 3. Wabash Landing Parking Garage
  for (const b of byId.get(283273588) || []) buildParkingGarage(b, world, struct, warmGlow, coolGlow, signs);

  // 4. Hilton Garden Inn
  for (const b of byId.get(283273587) || []) buildHiltonGardenInn(b, world, struct, warmGlow, signs);

  // 5. Hampton Inn & Suites West Lafayette
  for (const b of byId.get(555857540) || []) buildHamptonInn(b, world, struct, warmGlow, signs);

  // 6. Levee Plaza Retail Strip
  for (const b of byId.get(283273599) || []) buildLeveePlazaStrip(b, world, struct, warmGlow, signs);

  // 7. West-of-Cactus Strip (keeping Neon Cactus south bar-line sidewalk 100% open)
  for (const b of byId.get(283273598) || []) buildWestOfCactusStrip(b, world, struct, warmGlow, signs);

  // 8. Brown St / Levee Icons
  for (const b of byId.get(283273619) || []) buildJLRecords(b, world, struct, warmGlow, signs);
  for (const b of byId.get(283273618) || []) buildBetterWorldMarket(b, world, struct, warmGlow, signs);
  for (const b of byId.get(860777066) || []) buildSpeedwayAndCanopy(b, world, struct, warmGlow, coolGlow, signs);

  // 9. North Levee 1-story commercial row
  for (const id of [283273601, 283273600, 230052559, 860684560, 283273589, 283273593, 283273594]) {
    for (const b of byId.get(id) || []) buildNorthLeveeBuilding(b, world, struct, warmGlow, signs);
  }

  // 10. West Lafayette Levee Gateway Monument & Promenade Streetscape
  buildGatewayMonumentAndLamps(world, struct, warmGlow, signs);

  // Merge into strictly <= 4 meshes total:
  // 1) Structure (finish-tagged opaque)
  // 2) Warm Evening Glow (windows, cinema marquee, hotel lobbies, plaza lamps)
  // 3) Cool Evening Glow (Speedway canopy ceiling, parking garage deck strips, cinema blade accents)
  // 4) Signage (1 single 1024x512 packed CanvasTexture atlas with emissiveMap)
  const structMesh = struct.build(material, 'Wabash Landing Structure', true);
  if (structMesh) group.add(structMesh);

  const warmMesh = warmGlow.build('#fff4de', '#ffcb72', 0.18, 2.15, glowList, 'Wabash Landing Warm Glow');
  if (warmMesh) group.add(warmMesh);

  const coolMesh = coolGlow.build('#f2f8ff', '#d6eeff', 0.35, 2.40, glowList, 'Wabash Landing Cool Glow');
  if (coolMesh) group.add(coolMesh);

  const signMat = createSignAtlasMaterial(glowList);
  const signMesh = signs.build(signMat, 'Wabash Landing Signage');
  if (signMesh) group.add(signMesh);

  scene.add(group);

  // Distance culling: center (1135, 760), base radius 520 (High tier 598m -> 0 draw calls at 210 W Wood / PMU / Spawn)
  const centerX = 1135;
  const centerZ = 760;
  const baseRadius = 520;
  let lastX = Infinity;
  let lastZ = Infinity;
  let lastTier = -1;
  let lastEvening = -1;

  return function updateWabashLanding(camera, tier = 1) {
    const evening = world.evening?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.18, 0.72);
      for (const item of glowList) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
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
