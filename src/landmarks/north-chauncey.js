import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// NORTH CHAUNCEY VILLAGE ARCHITECTURAL BUFF
// Verified directly against March-May 2026 Google Street View & Maps 3D:
//  1. 222 Northwestern Ave / North St (301838021)
//     1-story (4.5 m) flat-roof smooth red-brown brick commercial building with
//     L-shaped NW corner notch, dark metal coping, continuous bright-red
//     horizontal accent stripe wrapping all facades, storefront glazing, and
//     red metal service doors facing Northwestern Ave & North St.
//  2. 210 North St — Lucky Store Grocery & Liquor (1039675214)
//     2-story (7.6 m) mottled dark brown-red brick building, flat roof behind
//     parapet with central front-gable peak & round attic louver, white-trimmed
//     paired 2nd-floor windows, dark left-bay awning, recessed center entry,
//     and right-bay Lucky Store Grocery & Liquor storefront w/ blue/yellow sign.
//  3. 207 N Chauncey Ave — New Breed Tattoo (301838022)
//     1-story (4.4 m) salmon/orange-red brick corner commercial building with
//     chamfered NE corner, wide crisp white overhanging fascia, high ribbon
//     clerestory windows, recessed glass double-door corner entry, and
//     New Breed Tattoo signage facing N Chauncey Ave.
//  4. 300 North St Annex (301838020)
//     1-story (4.5 m) red-brown brick annex with cream limestone roof coping,
//     limestone water-table, signature limestone-framed 4x2 glass-block bays,
//     and tall limestone entry surround with concrete steps facing North St.
//  5. Margerum City Hall / West Lafayette City Hall (159752237)
//     2-story (9.6 m) historic Classical Revival red-brown brick civic hall
//     (former Morton School) with rusticated Indiana limestone base, corner
//     quoins, belt course, dentil cornice, glazed skylights, and a projecting
//     central triple-arch rusticated limestone entrance portal facing
//     N Chauncey Ave with broad granite plaza steps & globe pedestal lamps.
//  6. West Lafayette Fire Station #1 (671108497)
//     2-story main east block (9.0 m ridge) + 1-story west wing (6.3 m ridge),
//     hipped dark shingle roofs with wide white overhanging eaves, central
//     white wooden louvered rooftop cupola, rusticated cream limestone "WL FD"
//     arch framing white sectional apparatus bay doors facing North St, and
//     arched east entry hood facing Northwestern Ave.
//
// Performance budget: 3 draw calls total (1 merged finishMaterial static mesh,
// 1 merged emissive glow mesh, 1 single packed 512x512 CanvasTexture sign atlas),
// lazy-registered & distance-culled (+0 MB mobile spawn RAM).
// ============================================================================

export const NORTH_CHAUNCEY_222_ID = 301838021;
export const LUCKY_STORE_ID = 1039675214;
export const NEW_BREED_ID = 301838022;
export const NORTH_ANNEX_ID = 301838020;
export const CITY_HALL_ID = 159752237;
export const WL_FIRE_STATION_ID = 671108497;

export const northChaunceyIds = [
  NORTH_CHAUNCEY_222_ID,
  LUCKY_STORE_ID,
  NEW_BREED_ID,
  NORTH_ANNEX_ID,
  CITY_HALL_ID,
  WL_FIRE_STATION_ID,
];

export const northChaunceyHeights = {
  [NORTH_CHAUNCEY_222_ID]: 4.5,
  [LUCKY_STORE_ID]: 7.6,
  [NEW_BREED_ID]: 4.4,
  [NORTH_ANNEX_ID]: 4.5,
  [CITY_HALL_ID]: 9.6,
  [WL_FIRE_STATION_ID]: 9.0,
};

// Street-View-verified tree exclusion zones across North Chauncey aprons, driveways & bare sidewalks:
// - WL Fire Station #1 south apparatus bays (prunes OSM conifer at 440.4, 305.6) & east concrete island
// - 222 Northwestern Ave North St sidewalk + paved lot between 222 Northwestern & 210 North St (Lucky Store)
// - 207 N Chauncey (New Breed Tattoo) paved North St parking frontage
// - Margerum City Hall central triple-arch west portal steps & sightline
// - Hi-Vine west (Vine St) & south (North St) bare urban sidewalks (leaving SE corner 535.2, 307.2 open for its real spruce)
export function isNorthChaunceyTreeExclusion(x, z) {
  if (x >= 423.5 && x <= 451.8 && z >= 298.0 && z <= 311.5) return true; // WL Fire Station #1 south apparatus bay aprons
  if (x >= 455.5 && x <= 475.5 && z >= 283.0 && z <= 303.5) return true; // WL Fire Station #1 east concrete apron / Vine island
  if (x >= 499.0 && x <= 541.5 && z >= 314.5 && z <= 348.0) return true; // 222 Northwestern North St frontage & paved lot to Lucky Store
  if (x >= 556.0 && x <= 576.0 && z >= 317.0 && z <= 339.0) return true; // New Breed Tattoo North St paved parking apron
  if (x >= 585.5 && x <= 598.5 && z >= 355.5 && z <= 377.5) return true; // Margerum City Hall triple-arch west portal steps
  if (x >= 481.5 && x <= 495.5 && z >= 262.0 && z <= 311.5) return true; // Hi-Vine west Vine St bare sidewalk
  if (x >= 495.0 && x <= 531.5 && z >= 302.0 && z <= 311.5) return true; // Hi-Vine south North St bare sidewalk
  return false;
}

const P = {
  // 222 Northwestern Ave (301838021)
  brick222: '#85483c',
  brick222Shade: '#6f3b31',
  stripeRed: '#c62b2b',
  doorRed: '#a82525',

  // 210 North St — Lucky Store (1039675214)
  brickLucky: '#6e3e33',
  brickLuckyDark: '#5b3228',
  awningNavy: '#262d36',
  awningNavyDark: '#1b2028',

  // 207 N Chauncey — New Breed Tattoo (301838022)
  brickSalmon: '#a85c48',
  brickSalmonShade: '#8c4b3a',
  whiteFascia: '#eeece6',
  whiteFasciaShade: '#d9d5cc',

  // 300 North St Annex (301838020)
  brickAnnex: '#864b3e',
  glassBlock: '#8faab6',
  glassBlockGrid: '#cfd8dc',

  // Margerum City Hall (159752237)
  brickCity: '#8e4c3d',
  brickCityDeep: '#763d30',
  limestone: '#dfd7c5',
  limestoneLight: '#ece5d6',
  limestoneShade: '#c5bca8',
  limestoneRustic: '#d2c9b6',
  graniteStep: '#b9b4aa',
  graniteStepEdge: '#9f9a90',
  whiteRoof: '#c8c6be',

  // WL Fire Station #1 (671108497)
  brickFire: '#87483b',
  brickFireShade: '#703a2f',
  shingleDark: '#474341',
  shingleShadow: '#373432',
  cupolaWhite: '#ebe8e0',
  cupolaLouver: '#b9b5ab',
  garageWhite: '#e6e4de',
  garageGroove: '#b8b6af',
  fireRed: '#b42b27',
  brass: '#c59d45',

  // Shared materials
  darkCoping: '#2a2d33',
  blackMetal: '#1f2328',
  bronzeFrame: '#302c29',
  whiteTrim: '#ece8df',
  concrete: '#b7b2a7',
  concreteDark: '#99948a',
  roofMembrane: '#505258',
  hvacGray: '#8f949a',
  hvacDark: '#696e74',
  glassDark: '#2c3d48',
  glassMid: '#435866',
  glassWarm: '#5a6e76',
  glassShop: '#3d4f58',
  shrubA: '#335934',
  shrubB: '#426d3f',
  mulch: '#443528',

  // Emissive glows
  glowWarm: '#ffe09e',
  glowSoft: '#ffd180',
  glowShop: '#fff0c8',
  glowBeacon: '#ffbd66',
  glowFire: '#ff7d4d',
};

function makeBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex, finish = 0) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const finishes = new Float32Array(count);
    tmpColor.set(hex);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
      finishes[i] = finish;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('aFinish', new T.BufferAttribute(finishes, 1));
    parts.push(g);
  }

  function box(cx, cy, cz, w, h, d, hex, finish = 0, yaw = 0, pitch = 0, roll = 0) {
    if (w <= 0.002 || h <= 0.002 || d <= 0.002) return;
    const g = new T.BoxGeometry(w, h, d);
    if (roll) g.rotateZ(roll);
    if (pitch) g.rotateX(pitch);
    if (yaw) g.rotateY(yaw);
    g.translate(cx, cy, cz);
    add(g, hex, finish);
  }

  function cyl(cx, cy, cz, rt, rb, h, segs, hex, finish = 0, rotX = 0, rotY = 0, rotZ = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rotX) g.rotateX(rotX);
    if (rotZ) g.rotateZ(rotZ);
    if (rotY) g.rotateY(rotY);
    g.translate(cx, cy, cz);
    add(g, hex, finish);
  }

  function sphere(cx, cy, cz, r, hex, finish = 0, segs = 8) {
    const g = new T.SphereGeometry(r, segs, Math.max(5, Math.floor(segs * 0.75)));
    g.translate(cx, cy, cz);
    add(g, hex, finish);
  }

  // Extruded triangular gable wall facing +Z or -Z (span along X, depth along Z)
  function gableZ(cx, baseY, cz, spanW, riseH, depthZ, hex, finish = 0) {
    const shape = new T.Shape();
    shape.moveTo(-spanW / 2, 0);
    shape.lineTo(spanW / 2, 0);
    shape.lineTo(0, riseH);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, { depth: depthZ, bevelEnabled: false });
    g.translate(cx, baseY, cz - depthZ / 2);
    add(g, hex, finish);
  }

  // 4-sided hipped roof prism: bottom rect (w x d) at y = baseY, ridge line along X (length ridgeW) at y = baseY + riseH
  function hipRoof(cx, baseY, cz, w, d, riseH, ridgeLenX, hex, finish = 0) {
    const hw = w / 2;
    const hd = d / 2;
    const hr = Math.max(0.05, Math.min(hw - 0.1, ridgeLenX / 2));
    const y0 = baseY;
    const y1 = baseY + riseH;

    // Corners: 0=NW, 1=NE, 2=SE, 3=SW; Ridge: 4=W, 5=E
    const v = [
      [cx - hw, y0, cz - hd], // 0 NW
      [cx + hw, y0, cz - hd], // 1 NE
      [cx + hw, y0, cz + hd], // 2 SE
      [cx - hw, y0, cz + hd], // 3 SW
      [cx - hr, y1, cz],      // 4 W ridge
      [cx + hr, y1, cz],      // 5 E ridge
    ];

    const tris = [
      // North slope (normal points -Z, +Y)
      v[0], v[4], v[5],
      v[0], v[5], v[1],
      // South slope (normal points +Z, +Y)
      v[3], v[2], v[5],
      v[3], v[5], v[4],
      // East hip (normal points +X, +Y)
      v[1], v[5], v[2],
      // West hip (normal points -X, +Y)
      v[3], v[4], v[0],
      // Underside cap
      v[0], v[1], v[2],
      v[0], v[2], v[3],
    ];

    const pos = new Float32Array(tris.length * 3);
    for (let i = 0; i < tris.length; i++) {
      pos[i * 3] = tris[i][0];
      pos[i * 3 + 1] = tris[i][1];
      pos[i * 3 + 2] = tris[i][2];
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, hex, finish);
  }

  // Sloped 4-sided pyramid roof (used for cupola cap)
  function pyramidRoof(cx, baseY, cz, w, d, riseH, hex, finish = 0) {
    hipRoof(cx, baseY, cz, w, d, riseH, 0.1, hex, finish);
  }

  function build(material, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { add, box, cyl, sphere, gableZ, hipRoof, pyramidRoof, build };
}

function makeGlowBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    tmpColor.set(hex);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }

  function box(cx, cy, cz, w, h, d, hex, yaw = 0) {
    if (w <= 0.002 || h <= 0.002 || d <= 0.002) return;
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(cx, cy, cz);
    add(g, hex);
  }

  function sphere(cx, cy, cz, r, hex) {
    const g = new T.SphereGeometry(r, 7, 6);
    g.translate(cx, cy, cz);
    add(g, hex);
  }

  function build(name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: new T.Color('#ffcf84'),
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.05,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return { mesh, geo: merged, mat };
  }

  return { box, sphere, build };
}

// Helper: add a crisp rectangular sign quad to signQuads list
// facing: '+X' (East), '-X' (West), '+Z' (South), '-Z' (North)
function pushSignQuad(signQuads, cx, cy, cz, w, h, facing, slot) {
  let yaw = 0;
  if (facing === '+X') yaw = Math.PI / 2;
  else if (facing === '-X') yaw = -Math.PI / 2;
  else if (facing === '-Z') yaw = Math.PI;
  signQuads.push({ cx, cy, cz, w, h, yaw, slot });
}

// Packed 512x512 CanvasTexture atlas containing all North Chauncey signage (1 draw call!)
// Slots (4 horizontal bands of 512x128):
//   0 (y 0..128):   LUCKY STORE · BEER & WINE (210 North St)
//   1 (y 128..256): NEW BREED TATTOO (207 N Chauncey Ave)
//   2 (y 256..384): WEST LAFAYETTE CITY HALL · MARGERUM CITY HALL (159752237)
//   3 (y 384..512): WL FD · WEST LAFAYETTE FIRE STATION NO. 1 (671108497)
function createPackedSignAtlas(signQuads) {
  if (!signQuads.length || typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Slot 0: LUCKY STORE · BEER & WINE (bright blue fascia w/ crisp yellow lettering)
  ctx.fillStyle = '#184b8c';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f2c94c';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('LUCKY STORE', 256, 48);
  ctx.fillStyle = '#f5f7fa';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('GROCERY  ·  BEER & WINE', 256, 92);

  // Slot 1: NEW BREED TATTOO (clean black/cream graphic fascia)
  ctx.fillStyle = '#191a1d';
  ctx.fillRect(0, 128, 512, 128);
  ctx.fillStyle = '#c83e32';
  ctx.fillRect(14, 140, 484, 5);
  ctx.fillRect(14, 240, 484, 5);
  ctx.fillStyle = '#f4efe4';
  ctx.font = '800 40px "Georgia", serif';
  ctx.fillText('NEW BREED TATTOO', 256, 184);
  ctx.fillStyle = '#d2c8b6';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('207 N CHAUNCEY AVE  ·  EST. 1995', 256, 222);

  // Slot 2: WEST LAFAYETTE CITY HALL (carved Indiana limestone frieze)
  ctx.fillStyle = '#ded6c4';
  ctx.fillRect(0, 256, 512, 128);
  ctx.strokeStyle = '#b4aa96';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 264, 496, 112);
  ctx.fillStyle = '#474139';
  ctx.font = '700 27px "Georgia", "Times New Roman", serif';
  ctx.fillText('WEST LAFAYETTE CITY HALL', 256, 304);
  ctx.fillStyle = '#685f53';
  ctx.font = '600 17px "Georgia", serif';
  ctx.fillText('MARGERUM CITY HALL  ·  222 N CHAUNCEY', 256, 346);

  // Slot 3: WL FD carved limestone arch plaque
  ctx.fillStyle = '#e2dac9';
  ctx.fillRect(0, 384, 512, 128);
  ctx.strokeStyle = '#9a362e';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 394, 492, 108);
  ctx.fillStyle = '#8b2923';
  ctx.font = '900 50px "Georgia", serif';
  ctx.fillText('W L  F D', 256, 434);
  ctx.fillStyle = '#4a433c';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('WEST LAFAYETTE FIRE STATION NO. 1', 256, 480);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  const geos = [];
  for (const q of signQuads) {
    const g = new T.PlaneGeometry(q.w, q.h);
    const uv = g.attributes.uv;
    // Canvas y=0 is top (V=1 in Three.js), slot 0 occupies V [0.75..1.0], etc.
    const vTop = 1 - q.slot * 0.25 - 0.008;
    const vBot = 1 - (q.slot + 1) * 0.25 + 0.008;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, 0.01 + u * 0.98, vBot + v * (vTop - vBot));
    }
    if (q.yaw) g.rotateY(q.yaw);
    g.translate(q.cx, q.cy, q.cz);
    geos.push(g);
  }

  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();

  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new T.Color('#fff5e0'),
    emissiveIntensity: 0.12,
    roughness: 0.55,
    metalness: 0.05,
  });

  const mesh = new T.Mesh(merged, mat);
  mesh.name = 'North Chauncey Signage Atlas';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo: merged, mat, tex };
}

// Helper: add a framed recessed commercial window along an X-facing or Z-facing wall
function addWindow(m, glow, x, y, z, w, h, facing, opts = {}) {
  const {
    frameHex = P.whiteTrim,
    sillHex = P.limestone,
    lintelHex = null,
    glassHex = P.glassMid,
    glowHex = null,
    mullions = 1,
    transom = false,
  } = opts;
  const isX = facing === '+X' || facing === '-X';
  const dir = facing === '+X' || facing === '+Z' ? 1 : -1;
  const fT = 0.08;
  const out = dir * 0.04;
  const glassOut = dir * 0.02;

  if (isX) {
    // Backing glass
    m.box(x + glassOut, y, z, 0.06, h - fT, w - fT, glassHex, 0.55);
    if (glowHex) glow.box(x + dir * 0.035, y, z, 0.025, h - fT * 2.2, w - fT * 2.2, glowHex);
    // Outer frame rails
    m.box(x + out, y + h / 2 - fT / 2, z, 0.1, fT, w, frameHex, 0.15);
    m.box(x + out, y - h / 2 + fT / 2, z, 0.1, fT, w, frameHex, 0.15);
    m.box(x + out, y, z - w / 2 + fT / 2, 0.1, h, fT, frameHex, 0.15);
    m.box(x + out, y, z + w / 2 - fT / 2, 0.1, h, fT, frameHex, 0.15);
    // Mullions
    for (let k = 1; k <= mullions; k++) {
      const tz = z - w / 2 + (w * k) / (mullions + 1);
      m.box(x + out, y, tz, 0.08, h - fT, 0.055, frameHex, 0.15);
    }
    if (transom) m.box(x + out, y + h * 0.18, z, 0.08, 0.06, w - fT, frameHex, 0.15);
    // Sill & optional lintel
    if (sillHex) m.box(x + dir * 0.08, y - h / 2 - 0.06, z, 0.18, 0.11, w + 0.18, sillHex, 0.05);
    if (lintelHex) m.box(x + dir * 0.06, y + h / 2 + 0.08, z, 0.14, 0.16, w + 0.16, lintelHex, 0.05);
  } else {
    m.box(x, y, z + glassOut, w - fT, h - fT, 0.06, glassHex, 0.55);
    if (glowHex) glow.box(x, y, z + dir * 0.035, w - fT * 2.2, h - fT * 2.2, 0.025, glowHex);
    m.box(x, y + h / 2 - fT / 2, z + out, w, fT, 0.1, frameHex, 0.15);
    m.box(x, y - h / 2 + fT / 2, z + out, w, fT, 0.1, frameHex, 0.15);
    m.box(x - w / 2 + fT / 2, y, z + out, fT, h, 0.1, frameHex, 0.15);
    m.box(x + w / 2 - fT / 2, y, z + out, fT, h, 0.1, frameHex, 0.15);
    for (let k = 1; k <= mullions; k++) {
      const tx = x - w / 2 + (w * k) / (mullions + 1);
      m.box(tx, y, z + out, 0.055, h - fT, 0.08, frameHex, 0.15);
    }
    if (transom) m.box(x, y + h * 0.18, z + out, w - fT, 0.06, 0.08, frameHex, 0.15);
    if (sillHex) m.box(x, y - h / 2 - 0.06, z + dir * 0.08, w + 0.18, 0.11, 0.18, sillHex, 0.05);
    if (lintelHex) m.box(x, y + h / 2 + 0.08, z + dir * 0.06, w + 0.16, 0.16, 0.14, lintelHex, 0.05);
  }
}

// ============================================================================
// 1. 222 NORTHWESTERN AVE / NORTH ST (301838021) — 1-STORY RED-STRIPE BRICK
// Ring: [505.8,332.7], [505.4,354.2], [524.2,354.5], [524.5,326.0], [509.6,325.9], [509.7,332.7]
// ============================================================================
function build222Northwestern(m, glow, localGround) {
  const gY = Math.min(
    localGround(505.6, 333.0),
    localGround(505.6, 354.0),
    localGround(524.3, 326.0),
    localGround(524.3, 354.0),
  );
  const baseY = localGround(514.0, 340.0);
  const skirtBot = gY - 1.25;
  const h = 4.5;
  const topY = baseY + h;
  const totalH = topY - skirtBot;
  const midY = (topY + skirtBot) / 2;

  // Main East bar: x 509.6..524.4 (w=14.8), z 326.0..354.4 (d=28.4)
  m.box(517.0, midY, 340.2, 14.8, totalH, 28.4, P.brick222, 0.04);
  // West wing south of NW notch: x 505.5..509.9 (w=4.4), z 332.7..354.3 (d=21.6)
  m.box(507.7, midY, 343.5, 4.4, totalH, 21.6, P.brick222, 0.04);

  // Subtle concrete foundation plinth
  const plinthH = 0.52;
  const plinthTop = baseY + plinthH;
  const plinthMid = (plinthTop + skirtBot) / 2;
  m.box(517.0, plinthMid, 340.2, 14.94, plinthTop - skirtBot, 28.54, P.concreteDark, 0.02);
  m.box(507.7, plinthMid, 343.5, 4.54, plinthTop - skirtBot, 21.74, P.concreteDark, 0.02);

  // Recessed dark membrane roof + crisp dark bronze/charcoal parapet coping
  m.box(517.0, topY + 0.02, 340.2, 14.3, 0.08, 27.9, P.roofMembrane, 0.1);
  m.box(507.7, topY + 0.02, 343.5, 4.1, 0.08, 21.1, P.roofMembrane, 0.1);

  const copeY = topY + 0.07;
  // Parapet coping bands around the L-footprint
  m.box(517.0, copeY, 326.0, 15.04, 0.16, 0.34, P.darkCoping, 0.25); // North main
  m.box(524.4, copeY, 340.2, 0.34, 0.16, 28.64, P.darkCoping, 0.25); // East
  m.box(514.95, copeY, 354.4, 19.1, 0.16, 0.34, P.darkCoping, 0.25); // South
  m.box(505.5, copeY, 343.5, 0.34, 0.16, 21.84, P.darkCoping, 0.25); // West (Northwestern)
  m.box(507.6, copeY, 332.7, 4.3, 0.16, 0.34, P.darkCoping, 0.25);   // NW notch south edge
  m.box(509.6, copeY, 329.35, 0.34, 0.16, 6.9, P.darkCoping, 0.25);  // NW notch east edge

  // SIGNATURE CONTINUOUS BRIGHT-RED HORIZONTAL ACCENT STRIPE (y = 3.55..3.83m)
  const strY = baseY + 3.68;
  const strH = 0.28;
  m.box(517.0, strY, 325.95, 14.96, strH, 0.12, P.stripeRed, 0.2); // North main
  m.box(524.45, strY, 340.2, 0.12, strH, 28.56, P.stripeRed, 0.2); // East
  m.box(514.95, strY, 354.45, 19.04, strH, 0.12, P.stripeRed, 0.2); // South
  m.box(505.45, strY, 343.5, 0.12, strH, 21.74, P.stripeRed, 0.2); // West (Northwestern Ave)
  m.box(507.55, strY, 332.65, 4.24, strH, 0.12, P.stripeRed, 0.2); // NW notch south
  m.box(509.55, strY, 329.35, 0.12, strH, 6.84, P.stripeRed, 0.2); // NW notch east

  // WEST FACADE (Northwestern Ave, x = 505.5, z = 332.7..354.3 — Ashwin's Screenshot 1 view!)
  const westWinZ = [335.2, 338.6, 345.6, 349.0];
  for (let i = 0; i < westWinZ.length; i++) {
    addWindow(m, glow, 505.5, baseY + 1.98, westWinZ[i], 2.45, 2.05, '-X', {
      frameHex: P.bronzeFrame,
      sillHex: P.limestoneShade,
      glassHex: P.glassShop,
      glowHex: i % 2 === 0 ? P.glowSoft : null,
      mullions: 1,
      transom: true,
    });
  }
  // Recessed center-west commercial entry bay at z = 342.1
  m.box(505.48, baseY + 1.48, 342.1, 0.16, 2.65, 2.55, P.bronzeFrame, 0.25);
  m.box(505.44, baseY + 1.42, 342.1, 0.08, 2.38, 2.15, P.glassDark, 0.55);
  glow.box(505.42, baseY + 1.48, 342.1, 0.03, 1.9, 1.8, P.glowWarm);
  m.box(505.42, baseY + 1.38, 342.1, 0.1, 2.38, 0.07, P.bronzeFrame, 0.3); // center door stile
  // Slim flat bronze entrance canopy over west entry
  m.box(504.88, baseY + 2.95, 342.1, 1.25, 0.16, 2.95, P.darkCoping, 0.3);
  // Concrete entry stoop
  m.box(504.95, baseY + 0.08, 342.1, 1.15, 0.28, 2.85, P.concrete, 0.04);
  // Red metal service door on far south end of west wall (z = 352.3)
  m.box(505.46, baseY + 1.22, 352.3, 0.12, 2.15, 1.08, P.darkCoping, 0.25);
  m.box(505.42, baseY + 1.2, 352.3, 0.08, 2.02, 0.94, P.doorRed, 0.25);

  // NORTH FACADE (North Street, z = 326.0, x = 509.6..524.4 — Ashwin's Screenshot 2 view!)
  const northWinX = [511.8, 515.3, 518.8, 522.1];
  for (let i = 0; i < northWinX.length; i++) {
    addWindow(m, glow, northWinX[i], baseY + 1.98, 326.0, 2.35, 2.05, '-Z', {
      frameHex: P.bronzeFrame,
      sillHex: P.limestoneShade,
      glassHex: P.glassShop,
      glowHex: i === 1 || i === 2 ? P.glowSoft : null,
      mullions: 1,
      transom: true,
    });
  }
  // NW corner notch red service door + small flat canopy facing North Street (z = 332.7)
  m.box(507.6, baseY + 1.24, 332.66, 1.12, 2.18, 0.14, P.darkCoping, 0.25);
  m.box(507.6, baseY + 1.22, 332.62, 0.96, 2.04, 0.08, P.doorRed, 0.25);
  m.box(507.6, baseY + 2.52, 332.15, 1.65, 0.14, 1.05, P.darkCoping, 0.3);
  m.box(507.6, baseY + 0.06, 332.0, 1.85, 0.26, 1.25, P.concrete, 0.04);
  // Window on inner notch east face (x = 509.6, z = 329.4)
  addWindow(m, glow, 509.6, baseY + 1.98, 329.4, 2.4, 1.95, '-X', {
    frameHex: P.bronzeFrame,
    sillHex: P.limestoneShade,
    glassHex: P.glassDark,
    mullions: 1,
  });

  // EAST FACADE (x = 524.4) — clean office windows & red service door
  for (const wz of [330.5, 335.5, 340.5, 345.5, 350.5]) {
    addWindow(m, glow, 524.4, baseY + 2.02, wz, 2.1, 1.8, '+X', {
      frameHex: P.bronzeFrame,
      sillHex: P.limestoneShade,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }

  // SOUTH FACADE (z = 354.4, facing WLPL alley) — clean high windows & service door
  for (const wx of [508.8, 513.2, 517.6, 521.4]) {
    addWindow(m, glow, wx, baseY + 2.18, 354.4, 2.0, 1.45, '+Z', {
      frameHex: P.bronzeFrame,
      sillHex: P.limestoneShade,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }

  // Low-profile rooftop HVAC units (tucked well back from edges)
  m.box(517.8, topY + 0.42, 338.5, 2.4, 0.85, 1.9, P.hvacGray, 0.25);
  m.box(517.8, topY + 0.88, 338.5, 2.2, 0.08, 1.7, P.hvacDark, 0.3);
  m.box(514.2, topY + 0.34, 346.2, 1.8, 0.72, 1.5, P.hvacGray, 0.25);
}

// ============================================================================
// 2. 210 NORTH ST — LUCKY STORE GROCERY & LIQUOR (1039675214)
// Ring: [539.7,329.0], [539.3,345.1], [556.8,345.4], [557.2,329.3], [545.5,328.5], [545.5,329.1]
// ============================================================================
function buildLuckyStore(m, glow, signQuads, localGround) {
  const gY = Math.min(
    localGround(539.5, 329.0),
    localGround(557.0, 329.2),
    localGround(539.5, 345.2),
    localGround(557.0, 345.2),
  );
  const baseY = localGround(548.25, 337.15);
  const skirtBot = gY - 1.25;
  const h = 7.6;
  const topY = baseY + h;
  const totalH = topY - skirtBot;
  const midY = (topY + skirtBot) / 2;

  const cx = 548.25;
  const cz = 337.15;
  const w = 17.7;
  const d = 16.3;
  const zN = cz - d / 2; // 329.0 (faces North St)
  const zS = cz + d / 2; // 345.3
  const xW = cx - w / 2; // 539.4
  const xE = cx + w / 2; // 557.1

  // Main 2-story dark mottled brick volume
  m.box(cx, midY, cz, w, totalH, d, P.brickLucky, 0.04);

  // Dark stone base plinth & subtle mid-floor belt course
  const pTop = baseY + 0.48;
  m.box(cx, (pTop + skirtBot) / 2, cz, w + 0.14, pTop - skirtBot, d + 0.14, P.concreteDark, 0.03);
  m.box(cx, baseY + 3.85, cz, w + 0.16, 0.2, d + 0.16, P.limestoneShade, 0.05);

  // Recessed flat roof + cream limestone parapet coping
  m.box(cx, topY + 0.02, cz, w - 0.5, 0.08, d - 0.5, P.roofMembrane, 0.1);
  m.box(cx, topY + 0.08, zN, w + 0.22, 0.18, 0.36, P.limestone, 0.06);
  m.box(cx, topY + 0.08, zS, w + 0.22, 0.18, 0.36, P.limestone, 0.06);
  m.box(xW, topY + 0.08, cz, 0.36, 0.18, d + 0.22, P.limestone, 0.06);
  m.box(xE, topY + 0.08, cz, 0.36, 0.18, d + 0.22, P.limestone, 0.06);

  // SIGNATURE CENTRAL FRONT-GABLE PARAPET PEAK + ROUND ATTIC LOUVER (North St face)
  const gabW = 6.2;
  const gabH = 1.65;
  m.gableZ(cx, topY - 0.02, zN + 0.18, gabW, gabH, 0.42, P.brickLucky, 0.04);
  // Sloped limestone gable rakes
  const rakeLen = Math.hypot(gabW / 2 + 0.18, gabH + 0.08);
  const rakeAng = Math.atan2(gabH, gabW / 2);
  m.box(cx - gabW / 4 - 0.04, topY + gabH / 2 + 0.08, zN + 0.16, rakeLen, 0.16, 0.52, P.limestoneLight, 0.06, 0, 0, rakeAng);
  m.box(cx + gabW / 4 + 0.04, topY + gabH / 2 + 0.08, zN + 0.16, rakeLen, 0.16, 0.52, P.limestoneLight, 0.06, 0, 0, -rakeAng);
  // Round white-trimmed louvered attic vent centered in the gable
  m.cyl(cx, topY + 0.66, zN - 0.06, 0.48, 0.48, 0.14, 14, P.whiteTrim, 0.15, Math.PI / 2);
  m.cyl(cx, topY + 0.66, zN - 0.09, 0.36, 0.36, 0.12, 12, P.cupolaLouver, 0.1, Math.PI / 2);

  // Vertical brick accent pilasters framing the center bay on North Street (cleanly between windows & center entry)
  m.box(cx - 2.35, baseY + h / 2, zN - 0.04, 0.3, h, 0.14, P.brickLuckyDark, 0.04);
  m.box(cx + 2.35, baseY + h / 2, zN - 0.04, 0.3, h, 0.14, P.brickLuckyDark, 0.04);

  // 2ND FLOOR NORTH STREET FACADE — 5 white-trimmed paired double-hung windows
  const upX = [541.5, 544.5, 548.25, 552.0, 555.0];
  for (let i = 0; i < upX.length; i++) {
    addWindow(m, glow, upX[i], baseY + 5.65, zN, 1.85, 1.95, '-Z', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      lintelHex: P.limestoneShade,
      glassHex: P.glassWarm,
      glowHex: i === 1 || i === 3 ? P.glowSoft : null,
      mullions: 1,
      transom: true,
    });
  }

  // 1ST FLOOR NORTH STREET FACADE (3 distinct bays!)
  // Left bay (x 540.3..545.4): Storefront glazing + sloped dark navy fabric awning
  addWindow(m, glow, 542.85, baseY + 1.72, zN, 4.5, 2.25, '-Z', {
    frameHex: P.bronzeFrame,
    sillHex: P.limestoneShade,
    glassHex: P.glassShop,
    glowHex: P.glowSoft,
    mullions: 2,
    transom: true,
  });
  m.box(542.85, baseY + 3.08, zN - 0.56, 4.95, 0.18, 1.25, P.awningNavy, 0.15, 0, -0.34);
  m.box(542.85, baseY + 2.86, zN - 1.12, 4.95, 0.24, 0.06, P.awningNavyDark, 0.15);

  // Center bay (x 546.8..549.7): Recessed entry door w/ glass transom & warm light
  m.box(cx, baseY + 1.56, zN - 0.03, 2.3, 2.75, 0.16, P.bronzeFrame, 0.2);
  m.box(cx, baseY + 1.48, zN - 0.06, 1.85, 2.48, 0.1, P.glassDark, 0.5);
  glow.box(cx, baseY + 1.55, zN - 0.08, 1.45, 2.0, 0.03, P.glowWarm);
  m.box(cx, baseY + 0.08, zN - 0.45, 2.5, 0.24, 0.9, P.concrete, 0.04);

  // Right bay (x 551.1..556.3): LUCKY STORE GROCERY & LIQUOR
  addWindow(m, glow, 553.65, baseY + 1.65, zN, 4.6, 2.25, '-Z', {
    frameHex: P.bronzeFrame,
    sillHex: P.limestoneShade,
    glassHex: P.glassShop,
    glowHex: P.glowShop,
    mullions: 2,
    transom: true,
  });
  // Signboard backing box + crisp Atlas quad ("LUCKY STORE · GROCERY · BEER & WINE")
  m.box(553.65, baseY + 3.22, zN - 0.14, 5.15, 0.96, 0.22, '#143c70', 0.2);
  pushSignQuad(signQuads, 553.65, baseY + 3.22, zN - 0.27, 5.0, 0.88, '-Z', 0);

  // Street-View-verified low clipped foundation shrubs along front brick beds (flanking center entry)
  for (const sx of [540.6, 541.8, 543.0, 544.2, 552.0, 553.3, 554.6, 555.8]) {
    m.sphere(sx, baseY + 0.36, zN - 0.55, 0.38, sx % 2 < 1 ? P.shrubA : P.shrubB, 0.05, 6);
  }

  // WEST, EAST & SOUTH FACADES — clean 2-story matching windows
  for (const wz of [332.6, 337.2, 341.8]) {
    addWindow(m, glow, xW, baseY + 5.65, wz, 1.65, 1.85, '-X', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      glassHex: P.glassDark,
      mullions: 1,
    });
    addWindow(m, glow, xE, baseY + 5.65, wz, 1.65, 1.85, '+X', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }
  for (const wx of [542.5, 546.5, 550.5, 554.5]) {
    addWindow(m, glow, wx, baseY + 5.65, zS, 1.65, 1.85, '+Z', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }
  // Rear service door on south wall
  m.box(548.2, baseY + 1.2, zS + 0.04, 1.05, 2.15, 0.12, P.darkCoping, 0.25);
}

// ============================================================================
// 3. 207 N CHAUNCEY AVE — NEW BREED TATTOO (301838022)
// Ring: [557.8,336.0], [557.3,356.0], [573.4,356.3], [573.2,345.8], [568.5,345.6], [565.4,341.6], [565.4,336.3]
// ============================================================================
function buildNewBreed(m, glow, signQuads, localGround) {
  const gY = Math.min(
    localGround(557.5, 336.2),
    localGround(557.5, 356.0),
    localGround(573.3, 346.0),
    localGround(573.3, 356.2),
  );
  const baseY = localGround(565.0, 347.0);
  const skirtBot = gY - 1.25;
  const h = 4.4;
  const topY = baseY + h;
  const totalH = topY - skirtBot;
  const midY = (topY + skirtBot) / 2;

  // Main South wing: x 557.4..573.3 (w=15.9), z 345.6..356.2 (d=10.6)
  m.box(565.35, midY, 350.9, 15.9, totalH, 10.6, P.brickSalmon, 0.04);
  // NW wing: x 557.6..565.4 (w=7.8), z 336.1..346.0 (d=9.9)
  m.box(561.5, midY, 341.05, 7.8, totalH, 9.9, P.brickSalmon, 0.04);
  // Subtle brick base plinth
  const pTop = baseY + 0.45;
  m.box(565.35, (pTop + skirtBot) / 2, 350.9, 16.04, pTop - skirtBot, 10.74, P.brickSalmonShade, 0.03);
  m.box(561.5, (pTop + skirtBot) / 2, 341.05, 7.94, pTop - skirtBot, 10.04, P.brickSalmonShade, 0.03);

  // Chamfered NE corner infill block connecting (565.4, 341.6) to (568.5, 345.6)
  m.box(566.2, midY, 344.8, 3.6, totalH, 3.6, P.brickSalmon, 0.04, Math.PI / 4);

  // SIGNATURE WIDE CRISP WHITE OVERHANGING ROOF FASCIA (y = 3.98..4.44m, projecting 0.55m!)
  const fY = baseY + 4.22;
  const fH = 0.46;
  m.box(565.35, fY, 350.9, 17.0, fH, 11.7, P.whiteFascia, 0.14);
  m.box(561.5, fY, 341.05, 8.9, fH, 11.0, P.whiteFascia, 0.14);
  m.box(566.2, fY, 344.8, 4.2, fH, 4.2, P.whiteFascia, 0.14, Math.PI / 4);
  // Dark roof deck inset inside white fascia
  m.box(565.35, topY + 0.03, 350.9, 15.6, 0.08, 10.3, P.roofMembrane, 0.12);
  m.box(561.5, topY + 0.03, 341.05, 7.5, 0.08, 9.6, P.roofMembrane, 0.12);

  // HIGH RIBBON CLERESTORY WINDOWS tucked neatly beneath the white soffit (y = 2.95..3.78m)
  // East facade (N Chauncey Ave, x = 573.3)
  addWindow(m, glow, 573.3, baseY + 3.35, 348.2, 3.8, 0.82, '+X', {
    frameHex: P.bronzeFrame,
    sillHex: P.whiteFasciaShade,
    glassHex: P.glassShop,
    glowHex: P.glowSoft,
    mullions: 3,
  });
  addWindow(m, glow, 573.3, baseY + 3.35, 353.5, 3.8, 0.82, '+X', {
    frameHex: P.bronzeFrame,
    sillHex: P.whiteFasciaShade,
    glassHex: P.glassShop,
    glowHex: P.glowSoft,
    mullions: 3,
  });
  // North facade (North St, z = 336.1)
  addWindow(m, glow, 561.5, baseY + 3.35, 336.1, 6.2, 0.82, '-Z', {
    frameHex: P.bronzeFrame,
    sillHex: P.whiteFasciaShade,
    glassHex: P.glassShop,
    glowHex: P.glowSoft,
    mullions: 4,
  });
  // West facade (x = 557.5)
  addWindow(m, glow, 557.5, baseY + 3.35, 341.2, 6.2, 0.82, '-X', {
    frameHex: P.bronzeFrame,
    sillHex: P.whiteFasciaShade,
    glassHex: P.glassDark,
    mullions: 3,
  });
  addWindow(m, glow, 557.5, baseY + 3.35, 350.9, 6.8, 0.82, '-X', {
    frameHex: P.bronzeFrame,
    sillHex: P.whiteFasciaShade,
    glassHex: P.glassDark,
    mullions: 3,
  });

  // EAST FACADE (N Chauncey Ave, x = 573.3) — Recessed glass double-door corner entry + shop glazing
  m.box(573.32, baseY + 1.46, 350.9, 0.16, 2.55, 2.5, P.blackMetal, 0.28);
  m.box(573.36, baseY + 1.42, 350.9, 0.08, 2.34, 2.15, P.glassDark, 0.55);
  glow.box(573.39, baseY + 1.45, 350.9, 0.03, 1.95, 1.85, P.glowWarm);
  m.box(573.38, baseY + 1.42, 350.9, 0.1, 2.34, 0.07, P.blackMetal, 0.3);
  // Display window south of entry
  addWindow(m, glow, 573.3, baseY + 1.62, 354.1, 2.5, 1.9, '+X', {
    frameHex: P.blackMetal,
    sillHex: P.concrete,
    glassHex: P.glassShop,
    glowHex: P.glowSoft,
    mullions: 1,
  });
  // Concrete entry apron
  m.box(573.95, baseY + 0.06, 350.9, 1.2, 0.24, 2.9, P.concrete, 0.04);

  // "NEW BREED TATTOO" fascia sign mounted prominently on the East white fascia facing N Chauncey Ave
  m.box(573.92, fY, 350.9, 0.14, 0.72, 4.4, '#191a1d', 0.2);
  pushSignQuad(signQuads, 574.02, fY, 350.9, 4.25, 0.64, '+X', 1);
  // Secondary sign facing North St on the NW fascia
  m.box(561.5, fY, 335.48, 3.9, 0.68, 0.14, '#191a1d', 0.2);
  pushSignQuad(signQuads, 561.5, fY, 335.38, 3.75, 0.6, '-Z', 1);

  // Low clipped evergreen planter shrubs along East N Chauncey Ave frontage (flanking entry)
  for (const sz of [347.2, 348.2, 353.3, 354.3, 355.3]) {
    m.sphere(573.95, baseY + 0.36, sz, 0.36, sz % 2 < 1 ? P.shrubA : P.shrubB, 0.05, 6);
  }
}

// ============================================================================
// 4. 300 NORTH ST BRICK & GLASS-BLOCK ANNEX (301838020)
// Ring: [445.7,322.8], [445.6,342.1], [457.5,342.1], [457.6,322.8]
// ============================================================================
function buildNorthAnnex(m, glow, localGround) {
  const gY = Math.min(
    localGround(445.6, 322.8),
    localGround(457.6, 322.8),
    localGround(445.6, 342.1),
    localGround(457.6, 342.1),
  );
  const baseY = localGround(451.6, 332.45);
  const skirtBot = gY - 1.25;
  const h = 4.5;
  const topY = baseY + h;
  const totalH = topY - skirtBot;
  const midY = (topY + skirtBot) / 2;

  const cx = 451.6;
  const cz = 332.45;
  const w = 12.0;
  const d = 19.3;
  const zN = 322.8;
  const zS = 342.1;
  const xW = 445.6;
  const xE = 457.6;

  // Main 1-story brick volume
  m.box(cx, midY, cz, w, totalH, d, P.brickAnnex, 0.04);

  // Cream Indiana limestone water-table & parapet coping
  const wtTop = baseY + 0.68;
  m.box(cx, (wtTop + skirtBot) / 2, cz, w + 0.18, wtTop - skirtBot, d + 0.18, P.limestoneShade, 0.05);
  m.box(cx, topY + 0.02, cz, w - 0.5, 0.08, d - 0.5, P.roofMembrane, 0.1);
  m.box(cx, topY + 0.09, zN, w + 0.24, 0.2, 0.38, P.limestoneLight, 0.06);
  m.box(cx, topY + 0.09, zS, w + 0.24, 0.2, 0.38, P.limestoneLight, 0.06);
  m.box(xW, topY + 0.09, cz, 0.38, 0.2, d + 0.24, P.limestoneLight, 0.06);
  m.box(xE, topY + 0.09, cz, 0.38, 0.2, d + 0.24, P.limestoneLight, 0.06);

  // Helper for signature cream limestone-framed 4x2 glass-block bays
  function addGlassBlockBay(bx, by, bz, bw, bh, facing) {
    const isX = facing === '+X' || facing === '-X';
    const dir = facing === '+X' || facing === '+Z' ? 1 : -1;
    const framePad = 0.22;
    if (isX) {
      // Projecting cream limestone surround
      m.box(bx + dir * 0.05, by, bz, 0.14, bh + framePad * 2, bw + framePad * 2, P.limestone, 0.05);
      // Translucent frosted glass-block recess
      m.box(bx + dir * 0.08, by, bz, 0.1, bh, bw, P.glassBlock, 0.45);
      // 4x2 grid bars
      for (let c = 1; c <= 3; c++) {
        m.box(bx + dir * 0.11, by, bz - bw / 2 + (bw * c) / 4, 0.05, bh, 0.04, P.glassBlockGrid, 0.2);
      }
      m.box(bx + dir * 0.11, by, bz, 0.05, 0.04, bw, P.glassBlockGrid, 0.2);
    } else {
      m.box(bx, by, bz + dir * 0.05, bw + framePad * 2, bh + framePad * 2, 0.14, P.limestone, 0.05);
      m.box(bx, by, bz + dir * 0.08, bw, bh, 0.1, P.glassBlock, 0.45);
      for (let c = 1; c <= 3; c++) {
        m.box(bx - bw / 2 + (bw * c) / 4, by, bz + dir * 0.11, 0.04, bh, 0.05, P.glassBlockGrid, 0.2);
      }
      m.box(bx, by, bz + dir * 0.11, bw, 0.04, 0.05, P.glassBlockGrid, 0.2);
    }
  }

  // NORTH FACADE (North St, z = 322.8): Tall limestone door surround + flanking glass-block bays
  addGlassBlockBay(447.9, baseY + 2.38, zN, 2.25, 1.35, '-Z');
  addGlassBlockBay(455.3, baseY + 2.38, zN, 2.25, 1.35, '-Z');
  // Low clipped foundation shrubs under the two North St glass-block bays
  for (const sx of [446.8, 447.9, 449.0, 454.2, 455.3, 456.4]) {
    m.sphere(sx, baseY + 0.38, zN - 0.62, 0.4, sx % 2 < 1 ? P.shrubA : P.shrubB, 0.05, 6);
  }

  // Tall cream limestone entry portal & raised concrete steps
  m.box(cx, baseY + 1.92, zN - 0.12, 2.35, 3.35, 0.28, P.limestoneLight, 0.06);
  m.box(cx, baseY + 3.68, zN - 0.18, 2.68, 0.26, 0.42, P.limestone, 0.06);
  m.box(cx, baseY + 1.78, zN - 0.22, 1.35, 2.55, 0.12, P.bronzeFrame, 0.25);
  glow.box(cx, baseY + 2.72, zN - 0.25, 1.15, 0.42, 0.04, P.glowWarm); // lit transom
  // Raised concrete steps (3 risers) + black metal handrails
  m.box(cx, baseY + 0.48, zN - 0.72, 2.5, 0.65, 1.15, P.concrete, 0.04);
  m.box(cx, baseY + 0.3, zN - 1.42, 2.5, 0.45, 0.42, P.concrete, 0.04);
  m.box(cx, baseY + 0.14, zN - 1.78, 2.5, 0.28, 0.42, P.concrete, 0.04);
  for (const sx of [-1.12, 1.12]) {
    m.box(cx + sx, baseY + 1.05, zN - 0.72, 0.06, 0.82, 0.06, P.blackMetal, 0.35);
    m.box(cx + sx, baseY + 0.72, zN - 1.85, 0.06, 0.82, 0.06, P.blackMetal, 0.35);
    m.box(cx + sx, baseY + 1.24, zN - 1.28, 0.06, 0.06, 1.35, P.blackMetal, 0.35, 0, 0.28);
  }

  // EAST & WEST FACADES — 4 rhythmic limestone-framed glass-block bays each
  for (const wz of [326.2, 330.3, 334.6, 338.8]) {
    addGlassBlockBay(xE, baseY + 2.38, wz, 2.3, 1.35, '+X');
    addGlassBlockBay(xW, baseY + 2.38, wz, 2.3, 1.35, '-X');
  }
}

// ============================================================================
// 5. MARGERUM CITY HALL / WEST LAFAYETTE CITY HALL (159752237)
// Symmetrical Classical Revival T-plan facing West toward N Chauncey Ave (x~583.4)
// ============================================================================
function buildMargerumCityHall(m, glow, signQuads, localGround) {
  const gY = Math.min(
    localGround(596.0, 333.0),
    localGround(596.0, 399.0),
    localGround(622.0, 333.0),
    localGround(637.5, 366.0),
    localGround(620.5, 399.0),
  );
  const baseY = localGround(598.5, 366.0);
  const skirtBot = gY - 1.4;
  const h = 9.6;
  const topY = baseY + h;
  const totalH = topY - skirtBot;
  const midY = (topY + skirtBot) / 2;

  // 4 clean intersecting structural volumes matching the exact OSM ring:
  // A) Center main hall: x 599.5..619.0 (w=19.5), z 332.5..399.6 (d=67.1)
  // B) North projecting pavilion: x 597.6..622.6 (w=25.0), z 332.5..349.9 (d=17.4)
  // C) South projecting pavilion: x 595.8..620.8 (w=25.0), z 382.4..399.6 (d=17.2)
  // D) East council/gym wing: x 618.3..637.9 (w=19.6), z 360.1..372.6 (d=12.5)
  const vols = [
    { cx: 609.25, cz: 366.05, w: 19.5, d: 67.1 },
    { cx: 610.1, cz: 341.2, w: 25.0, d: 17.4 },
    { cx: 608.3, cz: 391.0, w: 25.0, d: 17.2 },
    { cx: 628.1, cz: 366.35, w: 19.6, d: 12.5 },
  ];

  for (const v of vols) {
    // Brick main body
    m.box(v.cx, midY, v.cz, v.w, totalH, v.d, P.brickCity, 0.04);
    // Tall rusticated Indiana limestone basement plinth (1.48m above grade)
    const plinthTop = baseY + 1.48;
    m.box(v.cx, (plinthTop + skirtBot) / 2, v.cz, v.w + 0.24, plinthTop - skirtBot, v.d + 0.24, P.limestoneRustic, 0.05);
    m.box(v.cx, plinthTop + 0.09, v.cz, v.w + 0.34, 0.18, v.d + 0.34, P.limestoneLight, 0.06);
    // Continuous limestone mid-story belt course (y = 5.25m)
    m.box(v.cx, baseY + 5.25, v.cz, v.w + 0.22, 0.26, v.d + 0.22, P.limestone, 0.06);
    // Classical limestone cornice & parapet coping (y = 8.95..9.72m)
    m.box(v.cx, baseY + 8.98, v.cz, v.w + 0.42, 0.34, v.d + 0.42, P.limestoneLight, 0.06);
    m.box(v.cx, topY + 0.08, v.cz, v.w + 0.28, 0.2, v.d + 0.28, P.limestone, 0.06);
    // White membrane roof deck inset behind parapet
    m.box(v.cx, topY - 0.14, v.cz, v.w - 0.8, 0.14, v.d - 0.8, P.whiteRoof, 0.12);
  }

  // Alternating cream Indiana limestone CORNER QUOINS on the 4 prominent West/North/South pavilion corners
  const quoinCorners = [
    [597.6, 332.5], [597.6, 349.9], [622.6, 332.5], [622.6, 349.9],
    [595.8, 382.4], [595.8, 399.6], [620.8, 382.4], [620.8, 399.6],
    [637.9, 360.1], [637.9, 372.6],
  ];
  for (const [qx, qz] of quoinCorners) {
    for (let k = 0; k < 10; k++) {
      const qy = baseY + 1.85 + k * 0.7;
      const longX = k % 2 === 0;
      m.box(qx, qy, qz, longX ? 0.92 : 0.52, 0.44, longX ? 0.52 : 0.92, P.limestoneLight, 0.06);
    }
  }

  // ==========================================================================
  // SIGNATURE CENTERPIECE: PROJECTING CENTRAL TRIPLE-ARCH RUSTICATED LIMESTONE
  // ENTRANCE PORTAL ON WEST FACADE (N Chauncey Ave, centered at z = 366.0)
  // ==========================================================================
  const pZ = 366.0;
  const pFrontX = 595.8; // projects 3.7m west from center block wall x=599.5
  const pBackX = 600.0;
  const pCx = (pFrontX + pBackX) / 2;
  const pD = pBackX - pFrontX; // 4.2m deep
  const pW = 13.6; // spans z = 359.2..372.8

  // Solid limestone portal attic & upper story backing (above arch springs y = 4.65..10.95m)
  const atticTop = baseY + 10.95;
  m.box(pCx, (baseY + 4.45 + atticTop) / 2, pZ, pD, atticTop - (baseY + 4.45), pW, P.limestone, 0.06);
  // Classical projecting cornice & stepped civic parapet crowning the portal
  m.box(pCx - 0.15, baseY + 9.25, pZ, pD + 0.6, 0.42, pW + 0.7, P.limestoneLight, 0.06);
  m.box(pCx - 0.1, atticTop + 0.12, pZ, pD + 0.4, 0.26, pW + 0.4, P.limestoneLight, 0.06);
  m.box(pCx - 0.1, atticTop + 0.52, pZ, pD * 0.7, 0.6, 7.6, P.limestone, 0.06);

  // Dark recessed triple-arch vestibule backing wall (at x = 598.4)
  m.box(598.5, baseY + 3.0, pZ, 1.4, 3.6, pW - 1.2, P.brickCityDeep, 0.04);

  // 4 Heavy Rusticated Limestone Piers flanking the 3 entrance arches (z offsets -5.4, -1.8, +1.8, +5.4)
  const pierZ = [pZ - 5.6, pZ - 1.85, pZ + 1.85, pZ + 5.6];
  for (const pz of pierZ) {
    m.box(pFrontX + 0.65, (baseY + 4.6 + skirtBot) / 2, pz, 1.35, baseY + 4.6 - skirtBot, 1.32, P.limestoneRustic, 0.06);
    // Rusticated horizontal stone coursing bands on each pier
    for (let r = 0; r < 5; r++) {
      m.box(pFrontX + 0.62, baseY + 1.8 + r * 0.58, pz, 1.46, 0.22, 1.44, P.limestoneLight, 0.06);
    }
    // Molded pier capital at arch spring line
    m.box(pFrontX + 0.62, baseY + 4.42, pz, 1.56, 0.24, 1.56, P.limestoneLight, 0.06);
  }

  // 3 Semicircular Arched Doorways (centered at z = pZ - 3.72, pZ, pZ + 3.72)
  const archCentersZ = [pZ - 3.72, pZ, pZ + 3.72];
  for (const az of archCentersZ) {
    // Segmented limestone arch voussoir ring above spring line y = 4.45m (radius 1.2m)
    const springY = baseY + 4.1;
    const rad = 1.22;
    const segs = 7;
    for (let s = 0; s < segs; s++) {
      const ang = ((s + 0.5) / segs) * Math.PI; // 0..PI
      const vz = az - Math.cos(ang) * rad;
      const vy = springY + Math.sin(ang) * rad;
      m.box(pFrontX + 0.42, vy, vz, 0.95, 0.42, 0.56, s === 3 ? P.limestoneLight : P.limestoneRustic, 0.06, 0, ang - Math.PI / 2);
    }
    // Recessed white-framed arched double glass civic door inside vestibule (x = 597.4)
    m.box(597.5, baseY + 2.85, az, 0.16, 2.75, 2.15, P.whiteTrim, 0.18);
    m.box(597.42, baseY + 2.82, az, 0.1, 2.52, 1.85, P.glassDark, 0.55);
    glow.box(597.38, baseY + 2.9, az, 0.03, 2.2, 1.55, P.glowWarm);
    m.box(597.38, baseY + 2.82, az, 0.12, 2.52, 0.08, P.whiteTrim, 0.18); // center mullion
    m.box(597.38, baseY + 3.68, az, 0.12, 0.08, 1.85, P.whiteTrim, 0.18); // fanlight transom bar
  }

  // 2nd-floor tall triple civic windows on the projecting portal face
  for (const az of archCentersZ) {
    addWindow(m, glow, pFrontX, baseY + 7.25, az, 1.95, 2.45, '-X', {
      frameHex: P.whiteTrim,
      sillHex: P.limestoneLight,
      lintelHex: P.limestoneShade,
      glassHex: P.glassWarm,
      glowHex: P.glowSoft,
      mullions: 1,
      transom: true,
    });
  }

  // Carved limestone civic frieze plaque: "WEST LAFAYETTE CITY HALL · MARGERUM CITY HALL"
  m.box(pFrontX - 0.06, baseY + 10.08, pZ, 0.14, 1.12, 9.6, P.limestoneLight, 0.06);
  pushSignQuad(signQuads, pFrontX - 0.15, baseY + 10.08, pZ, 9.3, 1.0, '-X', 2);

  // Broad Granite & Limestone Civic Plaza Steps descending West toward N Chauncey Ave (x = 595.8 -> 591.4)
  const stepCount = 6;
  const stepTopY = baseY + 1.44;
  const landingD = 1.6;
  // Upper portal landing
  m.box(pFrontX - landingD / 2 + 0.1, (stepTopY + skirtBot) / 2, pZ, landingD, stepTopY - skirtBot, 12.2, P.graniteStep, 0.06);
  for (let s = 0; s < stepCount; s++) {
    const treadY = stepTopY - (s + 1) * (1.42 / stepCount);
    const treadX = pFrontX - landingD - s * 0.44 - 0.22;
    m.box(treadX, (treadY + skirtBot) / 2, pZ, 0.48, Math.max(0.2, treadY - skirtBot), 11.4, s % 2 === 0 ? P.graniteStep : P.graniteStepEdge, 0.06);
  }
  // Limestone flanking cheek walls & twin classic globe pedestal lamps
  for (const side of [-1, 1]) {
    const czWall = pZ + side * 6.05;
    m.box(pFrontX - 1.9, (baseY + 1.65 + skirtBot) / 2, czWall, 4.4, baseY + 1.65 - skirtBot, 0.72, P.limestone, 0.06);
    m.box(pFrontX - 1.9, baseY + 1.72, czWall, 4.56, 0.16, 0.86, P.limestoneLight, 0.06);
    // Pedestal lamp column + glowing milk-glass globe at bottom of steps
    const lx = pFrontX - 3.85;
    m.cyl(lx, baseY + 2.38, czWall, 0.09, 0.14, 1.2, 8, P.blackMetal, 0.35);
    m.sphere(lx, baseY + 3.12, czWall, 0.24, P.whiteTrim, 0.45, 8);
    glow.sphere(lx, baseY + 3.12, czWall, 0.26, P.glowWarm);
  }
  // Center & outer bronze step handrails
  for (const hz of [pZ - 5.4, pZ - 1.85, pZ + 1.85, pZ + 5.4]) {
    m.box(pFrontX - 2.9, baseY + 1.48, hz, 2.8, 0.06, 0.06, P.blackMetal, 0.35, 0, 0, 0.42);
  }

  // Rhythmic historic windows across West facade (N/S pavilions & center wings)
  for (const flY of [baseY + 3.25, baseY + 7.05]) {
    const isUpper = flY > baseY + 5;
    // North pavilion West face (x = 597.6, z = 335..347)
    for (const wz of [336.2, 341.2, 346.2]) {
      addWindow(m, glow, 597.6, flY, wz, 2.15, 2.35, '-X', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        lintelHex: P.limestoneLight,
        glassHex: P.glassWarm,
        glowHex: isUpper && wz === 341.2 ? P.glowSoft : null,
        mullions: 1,
        transom: true,
      });
    }
    // Center wing flanking the portal (x = 599.5, z = 353.8 and 378.2)
    for (const wz of [353.8, 378.2]) {
      addWindow(m, glow, 599.5, flY, wz, 2.1, 2.35, '-X', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        lintelHex: P.limestoneLight,
        glassHex: P.glassWarm,
        mullions: 1,
        transom: true,
      });
    }
    // South pavilion West face (x = 595.8, z = 385..397)
    for (const wz of [386.0, 391.0, 396.0]) {
      addWindow(m, glow, 595.8, flY, wz, 2.15, 2.35, '-X', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        lintelHex: P.limestoneLight,
        glassHex: P.glassWarm,
        glowHex: !isUpper && wz === 391.0 ? P.glowSoft : null,
        mullions: 1,
        transom: true,
      });
    }
    // North facade (z = 332.5) & South facade (z = 399.6)
    for (const wx of [602.0, 606.8, 611.6, 616.4]) {
      addWindow(m, glow, wx, flY, 332.5, 2.1, 2.35, '-Z', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        lintelHex: P.limestoneLight,
        glassHex: P.glassDark,
        mullions: 1,
        transom: true,
      });
      addWindow(m, glow, wx - 1.5, flY, 399.6, 2.1, 2.35, '+Z', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        lintelHex: P.limestoneLight,
        glassHex: P.glassDark,
        mullions: 1,
        transom: true,
      });
    }
    // East council wing facades (x = 637.9, z = 360.1, z = 372.6)
    for (const wz of [363.2, 366.4, 369.6]) {
      addWindow(m, glow, 637.9, flY, wz, 1.85, 2.3, '+X', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        lintelHex: P.limestoneLight,
        glassHex: P.glassDark,
        mullions: 1,
      });
    }
    for (const wx of [623.0, 628.0, 633.0]) {
      addWindow(m, glow, wx, flY, 360.1, 2.0, 2.25, '-Z', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        glassHex: P.glassDark,
        mullions: 1,
      });
      addWindow(m, glow, wx, flY, 372.6, 2.0, 2.25, '+Z', {
        frameHex: P.whiteTrim,
        sillHex: P.limestone,
        glassHex: P.glassDark,
        mullions: 1,
      });
    }
  }

  // Rooftop glazed skylights along center spine (visible from elevated views!)
  for (const sz of [348.0, 366.0, 384.0]) {
    m.box(609.25, topY + 0.35, sz, 4.4, 0.55, 7.6, P.limestoneShade, 0.08);
    m.hipRoof(609.25, topY + 0.62, sz, 4.2, 7.4, 0.95, 3.6, P.glassMid, 0.6);
  }

  // Neat evergreen foundation boxwood beds flanking the West civic plaza steps + North & South brick walls
  for (const bedZ of [355.5, 376.5]) {
    m.box(597.8, baseY + 0.14, bedZ, 2.2, 0.28, 6.2, P.mulch, 0.02);
    for (let k = -2; k <= 2; k++) {
      m.sphere(597.8, baseY + 0.62, bedZ + k * 1.25, 0.54, k % 2 === 0 ? P.shrubA : P.shrubB, 0.05, 7);
    }
  }
  // North St & W Columbia St continuous low clipped foundation shrub beds against City Hall brick walls
  for (let wx = 600.2; wx <= 618.5; wx += 1.55) {
    m.sphere(wx, baseY + 0.45, 331.65, 0.46, Math.round(wx) % 2 === 0 ? P.shrubA : P.shrubB, 0.05, 6);
    m.sphere(wx - 1.2, baseY + 0.45, 400.45, 0.46, Math.round(wx) % 2 === 0 ? P.shrubB : P.shrubA, 0.05, 6);
  }
}

// ============================================================================
// 6. WEST LAFAYETTE FIRE STATION #1 (671108497) — 300 NORTH ST
// Ring: [419.0,286.4], [418.7,298.5], [455.7,299.3], [455.9,288.0], ...
// ============================================================================
function buildWlFireStation(m, glow, signQuads, localGround) {
  const gY = Math.min(
    localGround(419.0, 286.5),
    localGround(419.0, 298.5),
    localGround(455.8, 288.0),
    localGround(455.8, 299.2),
  );
  const baseY = localGround(438.0, 293.0);
  const skirtBot = gY - 1.25;

  // A) Main 2-story East Block: x 435.5..455.8 (w=20.3), z 286.6..299.2 (d=12.6)
  //    Eave height = 6.95m, Hipped shingle roof rising +2.15m to ridge = 9.1m
  const eCx = 445.65;
  const eCz = 292.9;
  const eW = 20.3;
  const eD = 12.6;
  const eEaveY = baseY + 6.95;
  m.box(eCx, (eEaveY + skirtBot) / 2, eCz, eW, eEaveY - skirtBot, eD, P.brickFire, 0.04);
  // North rear stair/hose bumpout: x 436.2..446.9 (w=10.7), z 282.1..287.2 (d=5.1)
  m.box(441.55, (eEaveY - 0.4 + skirtBot) / 2, 284.65, 10.7, eEaveY - 0.4 - skirtBot, 5.1, P.brickFire, 0.04);

  // B) 1-story West Apparatus / Office Wing: x 418.8..436.0 (w=17.2), z 286.5..298.8 (d=12.3)
  //    Eave height = 4.65m, Hipped shingle roof rising +1.75m to ridge = 6.4m
  const wCx = 427.4;
  const wCz = 292.65;
  const wW = 17.2;
  const wD = 12.3;
  const wEaveY = baseY + 4.65;
  m.box(wCx, (wEaveY + skirtBot) / 2, wCz, wW, wEaveY - skirtBot, wD, P.brickFire, 0.04);

  // Cream Indiana limestone water-table plinth around both wings
  const wtTop = baseY + 0.65;
  m.box(eCx, (wtTop + skirtBot) / 2, eCz, eW + 0.18, wtTop - skirtBot, eD + 0.18, P.limestoneShade, 0.05);
  m.box(wCx, (wtTop + skirtBot) / 2, wCz, wW + 0.18, wtTop - skirtBot, wD + 0.18, P.limestoneShade, 0.05);

  // WIDE CRISP WHITE OVERHANGING EAVES & FRIEZE BOARDS + HIPPED DARK SHINGLE ROOFS
  m.box(eCx, eEaveY - 0.12, eCz, eW + 1.15, 0.34, eD + 1.15, P.whiteTrim, 0.14);
  m.hipRoof(eCx, eEaveY + 0.04, eCz, eW + 1.25, eD + 1.25, 2.18, 9.2, P.shingleDark, 0.08);
  // North bumpout eaves & hipped roof
  m.box(441.55, eEaveY - 0.52, 284.65, 11.4, 0.28, 5.8, P.whiteTrim, 0.14);
  m.hipRoof(441.55, eEaveY - 0.38, 284.65, 11.5, 5.9, 1.35, 5.6, P.shingleDark, 0.08);
  // West 1-story wing eaves & hipped roof
  m.box(wCx, wEaveY - 0.12, wCz, wW + 1.1, 0.32, wD + 1.1, P.whiteTrim, 0.14);
  m.hipRoof(wCx, wEaveY + 0.04, wCz, wW + 1.2, wD + 1.2, 1.78, 7.6, P.shingleDark, 0.08);

  // ==========================================================================
  // SIGNATURE CENTRAL WOODEN LOUVERED ROOFTOP CUPOLA (atop 2-story hipped roof)
  // ==========================================================================
  const cupBaseY = eEaveY + 1.75;
  // White wood-paneled square pedestal base
  m.box(eCx, cupBaseY + 0.52, eCz, 2.55, 1.18, 2.55, P.cupolaWhite, 0.12);
  m.box(eCx, cupBaseY + 1.14, eCz, 2.82, 0.16, 2.82, P.whiteTrim, 0.14);
  // Louvered white lantern section with warm dusk interior glow
  m.box(eCx, cupBaseY + 1.85, eCz, 2.18, 1.28, 2.18, P.cupolaWhite, 0.12);
  m.box(eCx, cupBaseY + 1.85, eCz, 2.26, 0.88, 1.38, P.cupolaLouver, 0.08);
  m.box(eCx, cupBaseY + 1.85, eCz, 1.38, 0.88, 2.26, P.cupolaLouver, 0.08);
  // Cupola base milk-glass beacon lens visible in daylight too
  m.box(eCx, cupBaseY + 1.85, eCz, 2.27, 0.56, 0.88, P.glassMid, 0.5);
  m.box(eCx, cupBaseY + 1.85, eCz, 0.88, 0.56, 2.27, P.glassMid, 0.5);
  glow.box(eCx, cupBaseY + 1.85, eCz, 2.29, 0.56, 0.88, P.glowBeacon);
  glow.box(eCx, cupBaseY + 1.85, eCz, 0.88, 0.56, 2.29, P.glowBeacon);
  // Cupola cornice + pyramidal dark shingle/metal cap + brass finial
  m.box(eCx, cupBaseY + 2.54, eCz, 2.75, 0.16, 2.75, P.whiteTrim, 0.14);
  m.pyramidRoof(eCx, cupBaseY + 2.62, eCz, 2.8, 2.8, 1.18, P.shingleShadow, 0.18);
  m.cyl(eCx, cupBaseY + 4.08, eCz, 0.04, 0.06, 0.65, 6, P.brass, 0.7);
  m.sphere(eCx, cupBaseY + 4.42, eCz, 0.11, P.brass, 0.75, 7);

  // ==========================================================================
  // SIGNATURE SOUTH FACADE (North Street, z = 299.2):
  // RUSTICATED CREAM LIMESTONE "WL FD" ARCHES OVER WHITE APPARATUS BAY DOORS
  // ==========================================================================
  function addApparatusBay(bx, bz) {
    const bw = 3.85;
    const doorTopY = baseY + 3.65;
    const sidewalkY = localGround(bx, bz + 1.2) - 0.26;
    const bh = Math.max(3.4, doorTopY - sidewalkY);
    const doorMidY = (doorTopY + sidewalkY) / 2;
    // Heavy rusticated cream limestone piers & arch surround (grounded to skirtBot)
    m.box(bx - bw / 2 - 0.34, (doorTopY + 0.2 + skirtBot) / 2, bz + 0.06, 0.68, doorTopY + 0.2 - skirtBot, 0.32, P.limestoneRustic, 0.06);
    m.box(bx + bw / 2 + 0.34, (doorTopY + 0.2 + skirtBot) / 2, bz + 0.06, 0.68, doorTopY + 0.2 - skirtBot, 0.32, P.limestoneRustic, 0.06);
    // Segmental rusticated limestone arch header + proud keystone
    m.box(bx, doorTopY + 0.24, bz + 0.08, bw + 1.38, 0.56, 0.36, P.limestone, 0.06);
    m.box(bx, doorTopY + 0.32, bz + 0.14, 0.62, 0.76, 0.42, P.limestoneLight, 0.06);

    // White sectional overhead fire-truck garage door (flush down to North St sidewalk!)
    m.box(bx, doorMidY, bz + 0.05, bw, bh, 0.18, P.garageWhite, 0.2);
    // Horizontal sectional panel grooves
    for (let p = 1; p <= 4; p++) {
      m.box(bx, sidewalkY + (bh * p) / 5, bz + 0.15, bw - 0.08, 0.05, 0.04, P.garageGroove, 0.15);
    }
    // Row of 4 glazed upper garage door lites
    for (let c = 0; c < 4; c++) {
      const gx = bx - bw * 0.36 + c * (bw * 0.24);
      m.box(gx, doorTopY - 0.98, bz + 0.15, 0.72, 0.46, 0.05, P.glassMid, 0.55);
      glow.box(gx, doorTopY - 0.98, bz + 0.18, 0.64, 0.38, 0.02, P.glowWarm);
    }
    // Thin concrete threshold strip right beneath the door
    m.box(bx, (sidewalkY + 0.03 + skirtBot) / 2, bz + 0.25, bw + 0.35, Math.max(0.2, sidewalkY + 0.03 - skirtBot), 0.55, P.concrete, 0.04);
    // Red fire-house lantern sconce on right pier
    m.box(bx + bw / 2 + 0.34, baseY + 2.55, bz + 0.26, 0.22, 0.36, 0.18, P.fireRed, 0.3);
    glow.sphere(bx + bw / 2 + 0.34, baseY + 2.48, bz + 0.32, 0.1, P.glowFire);
  }

  // 2 main apparatus bays in the 2-story east block + 1 apparatus bay in the west wing
  addApparatusBay(442.0, 299.2);
  addApparatusBay(449.2, 299.2);
  addApparatusBay(429.6, 298.8);

  // Prominent carved cream limestone plaque inscribed "WL FD" cleanly above the 2 main apparatus bay headers
  m.box(445.6, baseY + 4.58, 299.32, 5.4, 0.86, 0.22, P.limestoneLight, 0.06);
  pushSignQuad(signQuads, 445.6, baseY + 4.58, 299.45, 5.15, 0.76, '+Z', 3);

  // 2nd-floor dorm/station windows across South facade (cleanly above WL FD plaque)
  for (const wx of [438.4, 442.0, 445.6, 449.2, 452.8]) {
    addWindow(m, glow, wx, baseY + 5.9, 299.2, 1.38, 1.48, '+Z', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      lintelHex: P.limestoneShade,
      glassHex: P.glassWarm,
      glowHex: wx === 442.0 || wx === 449.2 ? P.glowSoft : null,
      mullions: 1,
    });
  }
  // West 1-story wing South windows (west of apparatus bay)
  for (const wx of [421.2, 424.2]) {
    addWindow(m, glow, wx, baseY + 2.38, 298.8, 1.55, 1.75, '+Z', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      lintelHex: P.limestoneShade,
      glassHex: P.glassWarm,
      glowHex: P.glowSoft,
      mullions: 1,
    });
  }

  // EAST FACADE (facing Northwestern Ave, x = 455.8): Arched entry hood + 2nd-floor windows
  const entryZ = 293.0;
  // Projecting brick/limestone arched porch hood
  m.box(456.6, baseY + 3.45, entryZ, 1.65, 0.55, 3.1, P.limestoneLight, 0.06);
  m.hipRoof(456.6, baseY + 3.72, entryZ, 1.85, 3.3, 0.85, 0.8, P.shingleDark, 0.1);
  // Twin limestone porch piers
  for (const dz of [-1.25, 1.25]) {
    m.box(457.15, (baseY + 3.2 + skirtBot) / 2, entryZ + dz, 0.42, baseY + 3.2 - skirtBot, 0.42, P.limestone, 0.06);
  }
  // Red fire-station entrance door + glass sidelites
  m.box(455.82, baseY + 1.55, entryZ, 0.14, 2.55, 1.95, P.whiteTrim, 0.16);
  m.box(455.86, baseY + 1.48, entryZ, 0.08, 2.32, 1.05, P.fireRed, 0.25);
  glow.box(455.89, baseY + 2.12, entryZ, 0.03, 0.72, 0.72, P.glowWarm);
  m.box(456.65, baseY + 0.12, entryZ, 1.8, 0.34, 3.1, P.concrete, 0.04);

  // East 2nd-floor & flanking 1st-floor windows
  for (const wz of [289.2, 293.0, 296.6]) {
    addWindow(m, glow, 455.8, baseY + 5.75, wz, 1.42, 1.65, '+X', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      lintelHex: P.limestoneShade,
      glassHex: P.glassWarm,
      glowHex: wz === 293.0 ? P.glowSoft : null,
      mullions: 1,
    });
  }
  for (const wz of [289.2, 296.6]) {
    addWindow(m, glow, 455.8, baseY + 2.38, wz, 1.42, 1.75, '+X', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }

  // West & North matching windows
  for (const wz of [289.5, 292.65, 295.8]) {
    addWindow(m, glow, 418.8, baseY + 2.38, wz, 1.45, 1.65, '-X', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }
  for (const wx of [423.0, 427.4, 431.8]) {
    addWindow(m, glow, wx, baseY + 2.38, 286.5, 1.45, 1.65, '-Z', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }
  for (const wx of [439.2, 443.8, 451.4]) {
    addWindow(m, glow, wx, baseY + 5.75, wx < 447 ? 282.1 : 286.6, 1.45, 1.65, '-Z', {
      frameHex: P.whiteTrim,
      sillHex: P.limestone,
      glassHex: P.glassDark,
      mullions: 1,
    });
  }

  // Neat boxwood shrubs flanking the east entrance on Northwestern Ave
  for (const dz of [-2.4, 2.4]) {
    m.sphere(456.6, baseY + 0.56, entryZ + dz, 0.52, P.shrubA, 0.05, 7);
    m.sphere(456.6, baseY + 0.5, entryZ + dz + (dz > 0 ? 0.95 : -0.95), 0.46, P.shrubB, 0.05, 7);
  }
}

// ============================================================================
// PUBLIC BUILDER — LAZY-REGISTERED & DISTANCE-CULLED (+0 MB SPAWN RAM)
// ============================================================================
export function buildNorthChauncey(scene, world, material) {
  if (!scene || !world?.buildings) {
    return { update() {}, dispose() {} };
  }

  const lookup = new Map(world.buildings.map((item) => [item.id, item]));
  const b222 = lookup.get(NORTH_CHAUNCEY_222_ID);
  const bLucky = lookup.get(LUCKY_STORE_ID);
  const bNewBreed = lookup.get(NEW_BREED_ID);
  const bAnnex = lookup.get(NORTH_ANNEX_ID);
  const bCityHall = lookup.get(CITY_HALL_ID);
  const bFire = lookup.get(WL_FIRE_STATION_ID);

  if (!b222 && !bLucky && !bNewBreed && !bAnnex && !bCityHall && !bFire) {
    return { update() {}, dispose() {} };
  }

  const refY = b222?.y ?? bCityHall?.y ?? bFire?.y ?? 0;
  const localGround = (wx, wz) => (world.ground ? world.ground(wx, wz) + 0.28 - refY : 0);

  const group = new T.Group();
  group.name = 'North Chauncey Village (222 Northwestern / Lucky Store / New Breed / City Hall / WL Fire #1)';
  group.position.set(0, refY, 0);

  const m = makeBatch();
  const glow = makeGlowBatch();
  const signQuads = [];

  if (b222) build222Northwestern(m, glow, localGround);
  if (bLucky) buildLuckyStore(m, glow, signQuads, localGround);
  if (bNewBreed) buildNewBreed(m, glow, signQuads, localGround);
  if (bAnnex) buildNorthAnnex(m, glow, localGround);
  if (bCityHall) buildMargerumCityHall(m, glow, signQuads, localGround);
  if (bFire) buildWlFireStation(m, glow, signQuads, localGround);

  const disposables = [];
  const mainMesh = m.build(material, 'North Chauncey Architecture');
  if (mainMesh) {
    group.add(mainMesh);
    disposables.push(mainMesh.geometry);
  }

  const glowBuilt = glow.build('North Chauncey Glow');
  if (glowBuilt) {
    group.add(glowBuilt.mesh);
    disposables.push(glowBuilt.geo, glowBuilt.mat);
  }

  const signBuilt = createPackedSignAtlas(signQuads);
  if (signBuilt) {
    group.add(signBuilt.mesh);
    disposables.push(signBuilt.geo, signBuilt.mat, signBuilt.tex);
  }

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);

  let lastEvening = -1;

  function update(cameraOrEvening, tier = 1, evening) {
    if (cameraOrEvening && typeof cameraOrEvening === 'object' && cameraOrEvening.position) {
      const maxDist = tier === 0 ? 220 : tier === 1 ? 300 : 420;
      const dx = cameraOrEvening.position.x - 530;
      const dz = cameraOrEvening.position.z - 345;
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
    if (glowBuilt) {
      glowBuilt.mesh.visible = dusk > 0.02;
      glowBuilt.mat.opacity = dusk * 0.94;
      glowBuilt.mat.emissiveIntensity = 0.2 + dusk * 1.75;
    }
    if (signBuilt) signBuilt.mat.emissiveIntensity = 0.12 + dusk * 0.72;
  }

  update(world.evening?.value ?? 0);

  function dispose() {
    scene.remove(group);
    for (const d of disposables) d.dispose();
    disposables.length = 0;
  }

  return { update, dispose };
}
