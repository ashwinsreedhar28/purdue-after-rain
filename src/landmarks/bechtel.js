import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// BECHTEL INNOVATION DESIGN CENTER (BIDC) — 1090 THIRD ST (OSM 693623661)
// NE Corner of 3rd St & N Russell St
// ============================================================================
// Ground-truth Street View & Maps 3D bespoke landmark:
//   - Footprint: OSM 693623661 (x: -441.8..-405.3, z: 102.5..135.9), 3 stories (12.8m)
//   - White flat roof with 4 rooftop mechanical/skylight units
//   - South (3rd St) Iconic Facade — NO brick on south facade:
//       * Ground floor recessed behind projecting dark charcoal-grey metal entrance
//         portal/canopy wrapping SW corner & covering western ~2/3 of 3rd St frontage,
//         with flat dark charcoal-grey metal soffit underneath (NOT wood slats)
//       * Ground floor eastern ~1/3 has recessed south-facing storefront glazing;
//         SW corner vestibule has double glass entrance doors facing west onto plaza
//       * Upper 2 stories (floors 2-3): outward-slanted (cantilevered/battered) glass
//         curtain wall framed inside light-grey metal-panel C-frame box (#cfd5db),
//         divided into 7 crisp double-pane glazed bays by silver aluminum mullions
//         and 2 continuous horizontal projecting louver sunshade bands (floors 2 & 3),
//         with warm interior maker-bay glow visible through glass at dusk
//       * Signage: "BECHTEL INNOVATION DESIGN CENTER" in silver/white uppercase
//         dimensional letters standing directly atop the projecting dark charcoal-grey
//         fascia band along 3rd St (right in front of the 2nd-floor glazing)
//   - West (N Russell St) Facade:
//       * Southern portion: 2-story light-grey metal-panel wall with staggered narrow
//         vertical slit windows across floors 1-2, topped by continuous 3rd-floor
//         glazed clerestory/curtain-wall band
//       * Northern wing: red-brown brick topped by horizontal ribbed metal parapet screen
//   - East / SE Facade:
//       * 3-story red-brown brick vertical core with stacked corner windows beside
//         the east service driveway
//   - Surrounding SW Corner Plaza:
//       * Concrete SW corner plaza with subtle dark/light paver grid, 4 cylindrical
//         concrete planters with low evergreen shrubs, and evergreen foundation shrubs
//         along the west wall (clear of sidewalks and entrances)
//
// Performance budget: max 3 draw calls total (1 merged finishMaterial static mesh +
// 1 merged dusk emissive glow mesh + 1 packed CanvasTexture sign mesh), <= 6,500 tris,
// lazy-loaded & tier distance-culled around (-423, 119).

export const BECHTEL_ID = 693623661;
export const BECHTEL_HEIGHT = 12.8;

const P = {
  // Light-grey architectural metal cladding (C-frame & west 2-story panel wall)
  metalLight: '#cfd5db',
  metalMid: '#bcc4cc',
  metalShade: '#a4aeb8',
  metalCoping: '#dfe4e9',

  // Dark charcoal-grey entrance portal, canopy, flat soffit & door/window frames
  charcoal: '#2c3138',
  charcoalDeep: '#22262c',
  charcoalSoffit: '#272b31',
  charcoalMid: '#3a4048',

  // Silver aluminum mullions, louvers & storefront framing
  mullion: '#c4ccd4',
  mullionBright: '#dae0e6',
  louverFace: '#c8d0d8',
  louverEdge: '#9da7b2',

  // Red-brown brick (East/SE 3-story core, NW brick wing, North facade)
  brick: '#864538',
  brickDeep: '#6d362c',
  ribbedScreen: '#636b74',
  ribbedSlat: '#858e98',

  // Architectural glass & spandrel tones
  glassCurtain: '#4b6172',
  glassCool: '#384b59',
  glassSpandrel: '#2b3640',
  glassStore: '#465866',
  glassSkylight: '#5b7285',

  // Roof & mechanicals
  roofWhite: '#dadde1',
  hvacBody: '#b8bfc6',
  hvacDark: '#5b626a',
  hvacTop: '#cfd5db',

  // SW corner plaza, planters & landscaping
  plazaLight: '#c8c7c1',
  plazaDark: '#9e9f9b',
  plazaCurb: '#b2b1ab',
  planterBody: '#b6b5af',
  planterRim: '#cccbc5',
  mulch: '#433529',
  shrubA: '#2f5432',
  shrubB: '#3c673c',

  // Evening / dusk maker-bay emissive glows
  glowMakerA: '#ffda94',
  glowMakerB: '#ffe6b3',
  glowMakerC: '#ffcb78',
  glowLobby: '#ffe2a6',
  glowDownlight: '#fff0c8',
};

function makeBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex, finish = 0) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    tmpColor.set(hex);
    const colors = new Float32Array(count * 3);
    const finishes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
      finishes[i] = finish;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(finishes, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, hex, finish = 0, ry = 0, rx = 0, rz = 0) {
    if (w <= 0.004 || h <= 0.004 || d <= 0.004) return;
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function cyl(rt, rb, h, x, y, z, hex, finish = 0, segs = 10, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function quad(w, h, x, y, z, hex, finish = 0, ry = 0, rx = 0) {
    if (w <= 0.004 || h <= 0.004) return;
    const g = new T.PlaneGeometry(w, h);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function shrub(x, y, z, r, hex, sy = 0.78) {
    const g = new T.SphereGeometry(r, 5, 4);
    g.scale(1, sy, 1);
    g.translate(x, y, z);
    add(g, hex, 0);
  }

  // Extrude a 2D polygon defined in (z, y) coordinates along the X axis (centered at xCenter, width wX).
  // Ideal for trapezoidal outward-slanted C-frame cheeks and cantilevered returns with zero seams.
  function prismX(xCenter, wX, zyPts, hex, finish = 0) {
    // Pass (-pz, py) so after rotateY(+PI/2): newX = 0..wX, newY = py, newZ = +pz with outward normals.
    const shape = new T.Shape(zyPts.map(([pz, py]) => new T.Vector2(-pz, py)));
    const geo = new T.ExtrudeGeometry(shape, { depth: wX, bevelEnabled: false });
    geo.rotateY(Math.PI * 0.5);
    geo.translate(xCenter - wX * 0.5, 0, 0);
    add(geo, hex, finish);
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

  return { add, box, cyl, quad, shrub, prismX, build };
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
    tmpColor.set(hex);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }

  function quad(w, h, x, y, z, hex, ry = 0, rx = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex);
  }

  function box(w, h, d, x, y, z, hex, ry = 0, rx = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex);
  }

  function build(name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mat = new T.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      emissive: '#ffd58e',
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.0,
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

  return { quad, box, build };
}

// Single packed 1024x256 CanvasTexture sign mesh (1 draw call):
//   Top half (y 0..128):    Freestanding dimensional silver/white uppercase letters
//                           "BECHTEL INNOVATION DESIGN CENTER" on transparent alpha
//                           standing directly atop the dark charcoal 3rd St fascia!
//   Bottom half (y 128..256): Dark charcoal architectural entrance address plaque
//                           "1090  THIRD STREET  ·  BIDC" on west portal pier.
function buildSignMesh(placements) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const W = 1024;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Slot 0 (top half, y = 0..128): Transparent background, crisp freestanding silver-white dimensional lettering
  {
    const text = 'BECHTEL INNOVATION DESIGN CENTER';
    const font = '800 46px "Helvetica Neue", Arial, system-ui, sans-serif';
    ctx.font = font;
    // Subtle dark metallic edge return / shadow for crisp dimensional readability against daylight glass
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(26, 30, 36, 0.92)';
    ctx.strokeText(text, W * 0.5, 76, W - 28);
    // Slight downward extrusion drop shadow
    ctx.fillStyle = '#474f59';
    ctx.fillText(text, W * 0.5 + 2, 79, W - 28);
    // Crisp brushed silver-white front face
    const grad = ctx.createLinearGradient(0, 44, 0, 102);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#eef2f6');
    grad.addColorStop(1, '#cfd6de');
    ctx.fillStyle = grad;
    ctx.fillText(text, W * 0.5, 75, W - 28);
  }

  // Slot 1 (bottom half, y = 128..256): Crisp charcoal architectural entrance address sign ("1090 THIRD STREET")
  {
    ctx.fillStyle = '#252930';
    ctx.fillRect(16, 140, W - 32, 104);
    ctx.strokeStyle = '#9aa3ad';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 144, W - 40, 96);
    ctx.fillStyle = '#eef2f6';
    ctx.font = '800 44px "Helvetica Neue", Arial, system-ui, sans-serif';
    ctx.fillText('1090  THIRD STREET', W * 0.5, 178, W - 80);
    ctx.fillStyle = '#c9b078';
    ctx.font = '700 22px "Helvetica Neue", Arial, system-ui, sans-serif';
    ctx.fillText('PURDUE UNIVERSITY  ·  BECHTEL INNOVATION DESIGN CENTER', W * 0.5, 218, W - 80);
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  const geos = [];
  for (const p of placements) {
    const g = new T.PlaneGeometry(p.w, p.h);
    const uv = g.attributes.uv;
    // Slot 0 = top half (v 0.505..0.995), Slot 1 = bottom half (v 0.008..0.492)
    const vBot = p.slot === 0 ? 0.505 : 0.008;
    const vTop = p.slot === 0 ? 0.995 : 0.492;
    for (let i = 0; i < uv.count; i++) {
      const v = uv.getY(i);
      uv.setY(i, vBot + v * (vTop - vBot));
    }
    if (p.yaw) g.rotateY(p.yaw);
    g.translate(p.x, p.y, p.z);
    geos.push(g);
  }

  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();

  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: '#ffffff',
    emissiveIntensity: 0.14,
    roughness: 0.32,
    metalness: 0.25,
    alphaTest: 0.34,
    side: T.DoubleSide,
  });

  const mesh = new T.Mesh(merged, mat);
  mesh.name = 'Bechtel Signage';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo: merged, mat, tex };
}

// Helper: lean punched brick or metal window along X or Z face (1 frame box + crisp glass/mullion quads)
function addPunchedWindow(m, glow, x, y, z, w, h, facing, opts = {}) {
  const {
    frameHex = P.charcoal,
    sillHex = P.charcoalMid,
    glassHex = P.glassCool,
    glassFinish = 6,
    glowHex = null,
    mullions = 1,
    transom = false,
  } = opts;
  const isX = facing === '+X' || facing === '-X';
  const dir = facing === '+X' || facing === '+Z' ? 1 : -1;
  const fT = 0.085;
  const ry = facing === '+X' ? Math.PI * 0.5 : facing === '-X' ? -Math.PI * 0.5 : facing === '-Z' ? Math.PI : 0;

  if (isX) {
    // Frame backing box + outward glass quad + optional dusk glow + crisp mullions
    m.box(0.11, h, w, x + dir * 0.04, y, z, frameHex, 2);
    m.quad(w - fT * 2, h - fT * 2, x + dir * 0.10, y, z, glassHex, glassFinish, ry);
    if (glowHex) glow.quad(w - fT * 2.1, h - fT * 2.1, x + dir * 0.108, y, z, glowHex, ry);
    for (let k = 1; k <= mullions; k++) {
      const tz = z - w * 0.5 + (w * k) / (mullions + 1);
      m.quad(0.055, h - fT * 1.6, x + dir * 0.114, y, tz, P.mullion, 0, ry);
    }
    if (transom) m.quad(w - fT * 1.6, 0.06, x + dir * 0.114, y + h * 0.16, z, P.mullion, 0, ry);
    if (sillHex) m.box(0.16, 0.09, w + 0.12, x + dir * 0.07, y - h * 0.5 - 0.04, z, sillHex, 2);
  } else {
    m.box(w, h, 0.11, x, y, z + dir * 0.04, frameHex, 2);
    m.quad(w - fT * 2, h - fT * 2, x, y, z + dir * 0.10, glassHex, glassFinish, ry);
    if (glowHex) glow.quad(w - fT * 2.1, h - fT * 2.1, x, y, z + dir * 0.108, glowHex, ry);
    for (let k = 1; k <= mullions; k++) {
      const tx = x - w * 0.5 + (w * k) / (mullions + 1);
      m.quad(0.055, h - fT * 1.6, tx, y, z + dir * 0.114, P.mullion, 0, ry);
    }
    if (transom) m.quad(w - fT * 1.6, 0.06, x, y + h * 0.16, z + dir * 0.114, P.mullion, 0, ry);
    if (sillHex) m.box(w + 0.12, 0.09, 0.16, x, y - h * 0.5 - 0.04, z + dir * 0.07, sillHex, 2);
  }
}

export function buildBechtel(scene, world, material) {
  if (!scene || !world?.buildings?.length) {
    return { update() {}, dispose() {} };
  }
  const b = world.buildings.find((item) => item.id === BECHTEL_ID);
  if (!b) return { update() {}, dispose() {} };

  const group = new T.Group();
  group.name = 'Bechtel Innovation Design Center (BIDC)';

  const m = makeBatch();
  const glow = makeGlowBatch();
  const signPlacements = [];

  const groundAt = (x, z) => (world.ground ? world.ground(x, z) : b.y);

  // Exact OSM 693623661 footprint coordinates:
  //   xW_sw   = -441.80 (SW entrance portal & upper south C-frame west edge, z = 128.30..135.90)
  //   xW_mid  = -441.00 (West 2-story light-grey metal wall, z = 108.10..128.30)
  //   xW_nw   = -439.60 (NW red-brown brick wing, z = 102.50..108.10)
  //   xE_core = -409.60 (Step between south metal/glass volume and East/SE 3-story brick core)
  //   xE      = -405.30 (East wall of brick core beside east service driveway, z = 102.50..134.60)
  //   zN      =  102.50 (North facade)
  //   zS_brk  =  134.60 (South face of stepped-back East/SE 3-story brick core)
  //   zS_main =  135.90 (South outer line of main 3rd St facade)
  const xW_sw = -441.80;
  const xW_mid = -441.00;
  const xW_nw = -439.60;
  const xE_core = -409.60;
  const xE = -405.30;
  const zN = 102.50;
  const zS_brk = 134.60;
  const zS_main = 135.90;
  const zStepSW = 128.30;
  const zStepNW = 108.10;

  // Culling center (-423, 119)
  const cullX = -423.0;
  const cullZ = 119.0;

  // Sample ground elevations around footprint so zero floating on slope
  const gSW = groundAt(xW_sw, zS_main);
  const gSE = groundAt(xE, zS_brk);
  const gNW = groundAt(xW_nw, zN);
  const gNE = groundAt(xE, zN);
  const minG = Math.min(gSW, gSE, gNW, gNE);
  const baseY = b.y ?? groundAt(cullX, cullZ);
  const skirtBot = minG - 1.85;

  // Story elevations (relative to baseY, total BECHTEL_HEIGHT = 12.80m)
  const f2Y = 4.35;       // Bottom of upper 2-story C-frame / top of charcoal canopy fascia
  const f3Y = 8.55;       // Floor 3 slab line
  const roofY = 12.48;    // White flat membrane roof surface
  const parapetY = BECHTEL_HEIGHT; // 12.80m top parapet coping

  // Outward-slanted (battered) south upper curtain wall geometry:
  // Outer C-frame plane leans outward southward from zBot = 135.10 (at y = 4.35) to zTop = 136.05 (at y = 12.80)
  const zBotOuter = 135.10;
  const zTopOuter = 136.05;
  const batter = Math.atan2(zTopOuter - zBotOuter, parapetY - f2Y); // ~6.41 deg outward tilt (+rx leans top toward +Z)
  const zOuterAt = (ly) => zBotOuter + ((ly - f2Y) / (parapetY - f2Y)) * (zTopOuter - zBotOuter);

  // ==========================================================================
  // 1. CORE 3-STORY MASSING (STRICT MATERIAL SEPARATION BY WING)
  // ==========================================================================
  {
    const mainFullH = roofY - (skirtBot - baseY);
    const mainMidY = (baseY + roofY + skirtBot) * 0.5;

    // A) East / SE 3-story red-brown brick vertical core (x = -409.60..-405.30, z = 102.50..134.60)
    const eastW = xE - xE_core; // 4.30m
    const eastD = zS_brk - zN;  // 32.10m
    m.box(eastW, mainFullH, eastD, (xE_core + xE) * 0.5, mainMidY, (zN + zS_brk) * 0.5, P.brick, 1);

    // B) North wing red-brown brick mass (x = -439.60..-409.60, z = 102.50..108.10)
    const nwW = xE_core - xW_nw; // 30.00m
    const nwD = zStepNW - zN;    // 5.60m
    m.box(nwW, mainFullH, nwD, (xW_nw + xE_core) * 0.5, mainMidY, (zN + zStepNW) * 0.5, P.brick, 1);

    // C) Central interior structural core (x = -441.00..-409.60, z = 108.10..133.25)
    //    - Floors 1-2 (y = skirtBot..f3Y): light-grey metal-panel exterior on West (-441.00)
    //    - Floor 3 (y = f3Y..roofY): inset slightly on West so the continuous 3rd-floor clerestory wraps cleanly!
    const midW = xE_core - xW_mid; // 31.40m
    const midZBack = zStepNW;      // 108.10
    const midZFront = 133.25;      // Recessed ground-floor south wall plane!
    const midD = midZFront - midZBack; // 25.15m
    const midZCenter = (midZBack + midZFront) * 0.5;

    // Floors 1-2 solid volume (y = skirtBot .. f3Y), recessed at SW vestibule (x = -441.0..-439.2, z = 128.3..133.25)
    const lowerTop = baseY + f3Y;
    const lowerH = lowerTop - skirtBot;
    const lowerMidY = (lowerTop + skirtBot) * 0.5;
    // Main north/mid portion of floors 1-2 (z = 108.10..128.30, full width x = -441.00..-409.60)
    m.box(midW, lowerH, zStepSW - midZBack, (xW_mid + xE_core) * 0.5, lowerMidY, (midZBack + zStepSW) * 0.5, P.metalLight, 0);
    // Floor 1 south-central core behind recessed storefront & SW vestibule (x = -439.20..-409.60, z = 128.30..133.25)
    const f1Top = baseY + f2Y;
    const f1H = f1Top - skirtBot;
    const f1MidY = (f1Top + skirtBot) * 0.5;
    const f1SouthW = xE_core - (-439.20); // 29.60m
    m.box(f1SouthW, f1H, midZFront - zStepSW, (-439.20 + xE_core) * 0.5, f1MidY, (zStepSW + midZFront) * 0.5, P.charcoalMid, 2);

    // Floor 2 & 3 upper structural core behind the outward-slanted south glass curtain wall
    // (x = -440.65..-409.60, z = 128.30..134.55; plus central floor 3 core z = 108.10..128.30 inset 0.35m from west clerestory)
    const upH = roofY - f2Y;
    const upMidY = baseY + (f2Y + roofY) * 0.5;
    // Floor 3 center backing (z = 108.10..128.30, inset 0.35m from west clerestory wall at -441.00)
    const f3CoreH = roofY - f3Y;
    const f3CoreW = xE_core - (xW_mid + 0.35);
    m.box(f3CoreW, f3CoreH, zStepSW - midZBack, (xW_mid + 0.35 + xE_core) * 0.5, baseY + (f3Y + roofY) * 0.5, (midZBack + zStepSW) * 0.5, P.metalShade, 0);
    // Upper floors 2-3 backing volume behind south curtain wall (z = 128.30..134.45, cleanly behind slanted glass!)
    const swUpperBackW = xE_core - (xW_sw + 1.10);
    m.box(swUpperBackW, upH, 134.45 - zStepSW, (xW_sw + 1.10 + xE_core) * 0.5, upMidY, (zStepSW + 134.45) * 0.5, P.charcoalDeep, 2);
  }

  // ==========================================================================
  // 2. SOUTH (3RD ST) ICONIC FACADE — ZERO BRICK!
  //    A) Projecting dark charcoal-grey entrance portal/canopy + flat charcoal soffit
  //    B) Recessed ground-floor storefront glazing (east 1/3) & SW west-facing entry doors
  //    C) Outward-slanted light-grey metal C-frame box (#cfd5db)
  //    D) Outward-slanted 7-bay double-pane glass curtain wall + 2 louver sunshade bands
  //    E) Standing silver/white dimensional signage atop charcoal fascia
  // ==========================================================================
  {
    const xCanopyW = xW_sw;    // -441.80
    const xCanopyE = -420.20;  // Western ~2/3 (21.60m of 32.20m)
    const canopyW = xCanopyE - xCanopyW;
    const canopyXc = (xCanopyW + xCanopyE) * 0.5;
    const zCanopyOuter = 136.06;
    const zCanopyBack = 133.20;
    const canopyD = zCanopyOuter - zCanopyBack; // 2.86m overhang
    const soffitY = 3.65;
    const fasciaTopY = 4.38;
    const fasciaH = fasciaTopY - soffitY; // 0.73m

    // --- A) Dark charcoal-grey metal entrance portal/canopy (South western 2/3 + SW west wrap) ---
    // South projecting canopy roof/fascia slab
    m.box(canopyW, fasciaH, canopyD, canopyXc, baseY + soffitY + fasciaH * 0.5, (zCanopyBack + zCanopyOuter) * 0.5, P.charcoal, 2);
    // Flat dark charcoal-grey metal soffit panel underneath (explicitly flat dark charcoal, NOT wood slats!)
    m.box(canopyW - 0.16, 0.06, canopyD - 0.14, canopyXc, baseY + soffitY + 0.02, (zCanopyBack + zCanopyOuter) * 0.5, P.charcoalSoffit, 2);
    // Subtle dark charcoal outer fascia drip trim & top mounting rail for standing letters
    m.box(canopyW + 0.08, 0.07, 0.10, canopyXc, baseY + fasciaTopY - 0.03, zCanopyOuter + 0.02, P.charcoalDeep, 2);
    m.box(canopyW + 0.08, 0.06, 0.08, canopyXc, baseY + soffitY + 0.03, zCanopyOuter + 0.02, P.charcoalDeep, 2);

    // SW West-wrapping canopy arm (x = -441.80..-439.15, z = 128.30..133.25)
    const westCanW = -439.15 - xW_sw; // 2.65m deep over west vestibule
    const westCanD = zCanopyBack - zStepSW + 0.15;
    m.box(westCanW, fasciaH, westCanD, (xW_sw - 439.15) * 0.5, baseY + soffitY + fasciaH * 0.5, (zStepSW + zCanopyBack) * 0.5, P.charcoal, 2);
    m.box(westCanW - 0.12, 0.06, westCanD - 0.12, (xW_sw - 439.15) * 0.5, baseY + soffitY + 0.02, (zStepSW + zCanopyBack) * 0.5, P.charcoalSoffit, 2);

    // Structural dark charcoal portal support legs/columns grounded cleanly into plaza
    const portalCols = [
      [xCanopyE - 0.24, zCanopyOuter - 0.24, 0.48, 0.48], // East portal return leg
      [xCanopyW + 0.24, zCanopyOuter - 0.24, 0.46, 0.46], // SW corner portal column
      [xCanopyW + 0.26, zStepSW + 0.26, 0.52, 0.52],      // West portal north frame leg
    ];
    for (const [cx, cz, cw, cd] of portalCols) {
      const colBot = groundAt(cx, cz) - 0.45;
      const colTop = baseY + soffitY + 0.05;
      m.box(cw, colTop - colBot, cd, cx, (colTop + colBot) * 0.5, cz, P.charcoalDeep, 2);
    }
    // East portal side cheek connecting canopy to recessed south wall (creates crisp architectural portal frame)
    {
      const cBot = groundAt(xCanopyE, 134.6) - 0.45;
      const cTop = baseY + soffitY + 0.05;
      m.box(0.32, cTop - cBot, canopyD - 0.35, xCanopyE - 0.18, (cTop + cBot) * 0.5, (zCanopyBack + zCanopyOuter) * 0.5, P.charcoal, 2);
    }

    // Recessed warm LED soffit downlights along underside of dark charcoal canopy
    for (const lx of [-439.5, -435.5, -431.5, -427.5, -423.5]) {
      glow.box(0.36, 0.03, 0.36, lx, baseY + soffitY - 0.02, 134.75, P.glowDownlight);
    }
    for (const lz of [130.0, 132.4]) {
      glow.box(0.36, 0.03, 0.36, -440.5, baseY + soffitY - 0.02, lz, P.glowDownlight);
    }

    // --- B) Ground-floor recessed glazing behind SW portal + Eastern 1/3 storefront + West double doors ---
    // Western recessed south glazing (x = -438.90..-420.55 at z = 133.25)
    {
      const gx0 = -438.90;
      const gx1 = -420.55;
      const gw = gx1 - gx0;
      const gxc = (gx0 + gx1) * 0.5;
      const gFloor = groundAt(gxc, 133.4);
      const sillY = gFloor + 0.28;
      const headY = baseY + 3.60;
      const gh = headY - sillY;
      const gMidY = (sillY + headY) * 0.5;

      // Low charcoal/concrete base curb
      m.box(gw + 0.2, sillY - (gFloor - 0.45), 0.28, gxc, (sillY + gFloor - 0.45) * 0.5, 133.28, P.charcoalDeep, 2);
      // Glazed curtain backdrop + dusk maker-bay glow
      m.box(gw, gh, 0.08, gxc, gMidY, 133.26, P.glassStore, 18);
      glow.quad(gw - 0.3, gh - 0.25, gxc, gMidY, 133.32, P.glowLobby, 0);
      // Crisp aluminum mullions & transom bar
      const bays = 6;
      for (let i = 0; i <= bays; i++) {
        const mx = gx0 + (i / bays) * gw;
        m.box(0.08, gh + 0.06, 0.16, mx, gMidY, 133.32, P.charcoal, 2);
      }
      m.box(gw + 0.08, 0.09, 0.16, gxc, baseY + 2.55, 133.32, P.charcoal, 2);
      m.box(gw + 0.08, 0.10, 0.16, gxc, headY, 133.32, P.charcoal, 2);
    }

    // SW Corner Vestibule: double glass entrance doors facing WEST onto SW corner plaza (x = -439.20, z = 128.60..133.20)
    {
      const vx = -439.20;
      const vz0 = 128.65;
      const vz1 = 133.15;
      const vw = vz1 - vz0;
      const vzc = (vz0 + vz1) * 0.5;
      const vFloor = groundAt(vx - 0.5, vzc);
      const vHead = baseY + 3.60;
      const vh = vHead - vFloor;
      const vMidY = (vFloor + vHead) * 0.5;

      // Full-height dark charcoal aluminum vestibule frame + reflective lobby glass
      m.box(0.12, vh, vw, vx, vMidY, vzc, P.glassStore, 20);
      glow.quad(vw - 0.24, vh - 0.25, vx - 0.08, vMidY, vzc, P.glowLobby, -Math.PI * 0.5);
      // Outer stiles, head & transom bar at door height (2.38m)
      m.box(0.18, vh, 0.10, vx - 0.03, vMidY, vz0, P.charcoalDeep, 2);
      m.box(0.18, vh, 0.10, vx - 0.03, vMidY, vz1, P.charcoalDeep, 2);
      m.box(0.18, 0.11, vw + 0.10, vx - 0.03, vHead, vzc, P.charcoalDeep, 2);
      m.box(0.18, 0.10, vw, vx - 0.03, vFloor + 2.40, vzc, P.charcoalDeep, 2);
      // Double glass entrance doors centered at vzc (each leaf 1.02m wide)
      const doorHalf = 1.04;
      for (const dz of [-doorHalf, 0, doorHalf]) {
        m.box(0.18, 2.40, 0.075, vx - 0.04, vFloor + 1.20, vzc + dz, P.charcoal, 2);
      }
      // Kickplates & brushed silver horizontal push-bars on both entrance door leaves
      m.box(0.10, 0.22, doorHalf * 2 - 0.12, vx - 0.06, vFloor + 0.13, vzc, P.charcoalMid, 2);
      for (const side of [-1, 1]) {
        m.box(0.08, 0.055, 0.72, vx - 0.11, vFloor + 1.06, vzc + side * 0.52, P.mullionBright, 0);
        m.box(0.06, 0.42, 0.045, vx - 0.12, vFloor + 1.12, vzc + side * 0.16, P.mullionBright, 0);
      }
      // Subtle concrete entry threshold mat flush with plaza
      m.box(0.95, 0.04, 2.45, vx - 0.48, vFloor + 0.03, vzc, P.plazaDark, 4);

      // Address plaque ("1090 THIRD STREET") mounted cleanly on north portal pier facing west
      signPlacements.push({
        x: xW_sw - 0.03,
        y: baseY + 2.15,
        z: zStepSW + 0.26,
        w: 0.46,
        h: 0.26,
        yaw: -Math.PI * 0.5,
        slot: 1,
      });
    }

    // Ground-floor eastern ~1/3 recessed south-facing storefront glazing (x = -420.20..-409.60 at z = 133.90)
    {
      const ex0 = -420.15;
      const ex1 = xE_core - 0.12; // -409.72
      const ew = ex1 - ex0;       // 10.43m
      const exc = (ex0 + ex1) * 0.5;
      const eFloor = groundAt(exc, 134.2);
      const eSill = eFloor + 0.34;
      const eHead = baseY + f2Y - 0.06;
      const eh = eHead - eSill;
      const eMidY = (eSill + eHead) * 0.5;

      // Light-grey metal underside soffit over eastern 1/3 cantilevered bay
      m.box(ew + 0.24, 0.14, 1.45, exc, baseY + f2Y - 0.04, 134.50, P.metalMid, 0);
      // Low concrete curb bulkhead
      m.box(ew + 0.16, eSill - (eFloor - 0.45), 0.30, exc, (eSill + eFloor - 0.45) * 0.5, 133.92, P.plazaCurb, 4);
      // Recessed glazing + dusk glow
      m.box(ew, eh, 0.08, exc, eMidY, 133.90, P.glassStore, 22);
      glow.quad(ew - 0.25, eh - 0.25, exc, eMidY, 133.96, P.glowMakerA, 0);
      // 3 crisp silver-framed storefront bays + transom
      const eBays = 3;
      for (let i = 0; i <= eBays; i++) {
        const mx = ex0 + (i / eBays) * ew;
        m.box(0.09, eh + 0.08, 0.16, mx, eMidY, 133.96, P.mullion, 0);
      }
      m.box(ew + 0.08, 0.09, 0.16, exc, baseY + 2.85, 133.96, P.mullion, 0);
      m.box(ew + 0.10, 0.10, 0.16, exc, eHead, 133.96, P.mullion, 0);
    }

    // --- C) Upper 2-Story Light-Grey Metal-Panel C-Frame Box (#cfd5db), outward-slanted ---
    const cheekW = 1.10;
    const xGlassW = xW_sw + cheekW;   // -440.70
    const xGlassE = xE_core - cheekW; // -410.70
    const glassSpan = xGlassE - xGlassW; // 30.00m exact!
    const yFrameBot = f2Y;            // 4.35
    const yGlassBot = 4.62;
    const yGlassTop = 12.22;
    const yFrameTop = parapetY;       // 12.80

    // Left (West) outward-battered trapezoidal C-frame cheek (x = -441.80..-440.70, z = 128.30..zOuterAt(y))
    m.prismX(
      (xW_sw + xGlassW) * 0.5,
      cheekW,
      [
        [zStepSW, baseY + yFrameBot],
        [zBotOuter, baseY + yFrameBot],
        [zTopOuter, baseY + yFrameTop],
        [zStepSW, baseY + yFrameTop],
      ],
      P.metalLight,
      0
    );
    // Crisp horizontal architectural metal panel reveal seams on west side of SW C-frame box
    for (const sy of [6.45, 8.55, 10.65]) {
      const zFront = zOuterAt(sy);
      m.box(0.05, 0.055, zFront - zStepSW - 0.10, xW_sw - 0.015, baseY + sy, (zStepSW + zFront) * 0.5, P.metalShade, 0);
    }

    // Right (East) outward-battered trapezoidal C-frame cheek (x = -410.70..-409.60, z = 133.40..zOuterAt(y))
    m.prismX(
      (xGlassE + xE_core) * 0.5,
      cheekW,
      [
        [133.40, baseY + yFrameBot],
        [zBotOuter, baseY + yFrameBot],
        [zTopOuter, baseY + yFrameTop],
        [133.40, baseY + yFrameTop],
      ],
      P.metalLight,
      0
    );

    // Top horizontal C-frame header/parapet soffit & fascia (x = -441.80..-409.60, y = 12.22..12.80)
    m.prismX(
      (xW_sw + xE_core) * 0.5,
      xE_core - xW_sw,
      [
        [134.30, baseY + yGlassTop],
        [zOuterAt(yGlassTop), baseY + yGlassTop],
        [zTopOuter, baseY + yFrameTop],
        [134.30, baseY + yFrameTop],
      ],
      P.metalLight,
      0
    );
    // Crisp top coping trim along south C-frame roof edge
    m.box(xE_core - xW_sw + 0.10, 0.10, 0.32, (xW_sw + xE_core) * 0.5, baseY + yFrameTop + 0.03, zTopOuter - 0.14, P.metalCoping, 0);

    // Bottom horizontal C-frame sill/return (x = -441.80..-409.60, y = 4.35..4.62)
    m.prismX(
      (xW_sw + xE_core) * 0.5,
      xE_core - xW_sw,
      [
        [133.40, baseY + yFrameBot],
        [zBotOuter, baseY + yFrameBot],
        [zOuterAt(yGlassBot), baseY + yGlassBot],
        [133.40, baseY + yGlassBot],
      ],
      P.metalLight,
      0
    );

    // --- D) Outward-Slanted (Battered) 7-Bay Double-Pane Glass Curtain Wall + 2 Louver Sunshade Bands ---
    const glassInset = 0.36; // Crisp shadow-box reveal inside the light-grey C-frame
    const zGlassAt = (ly) => zOuterAt(ly) - glassInset;
    const glassMidY = (yGlassBot + yGlassTop) * 0.5;
    const glassSlopeLen = (yGlassTop - yGlassBot) / Math.cos(batter);
    const glassXc = (xGlassW + xGlassE) * 0.5;
    const bays = 7;
    const bayW = glassSpan / bays; // 4.2857m per bay

    // Main outward-slanted reflective architectural glass plane (curtain-wall shader finish = 98!)
    m.box(glassSpan, glassSlopeLen, 0.08, glassXc, baseY + glassMidY, zGlassAt(glassMidY), P.glassCurtain, 98, 0, batter, 0);

    // Horizontal floor 2/3 spandrel band (dark metallic spandrel glass + crisp silver top/bottom rails)
    const spandrelY = 8.42;
    m.box(glassSpan, 0.48, 0.14, glassXc, baseY + spandrelY, zGlassAt(spandrelY) + 0.03, P.glassSpandrel, 6, 0, batter, 0);
    m.box(glassSpan, 0.08, 0.18, glassXc, baseY + spandrelY + 0.25, zGlassAt(spandrelY + 0.25) + 0.06, P.mullion, 0, 0, batter, 0);
    m.box(glassSpan, 0.08, 0.18, glassXc, baseY + spandrelY - 0.25, zGlassAt(spandrelY - 0.25) + 0.06, P.mullion, 0, 0, batter, 0);

    // Secondary horizontal aluminum transoms across floors 2 and 3
    for (const ty of [6.42, 10.38]) {
      m.box(glassSpan, 0.065, 0.15, glassXc, baseY + ty, zGlassAt(ty) + 0.05, P.mullion, 0, 0, batter, 0);
    }

    // 8 primary vertical slanted silver aluminum mullions + 7 center double-pane mullions + warm maker-bay dusk glow
    const makerTones = [P.glowMakerA, P.glowMakerB, P.glowMakerA, P.glowMakerC, P.glowMakerB, P.glowMakerA, P.glowMakerB];
    for (let i = 0; i <= bays; i++) {
      const mx = xGlassW + i * bayW;
      // Bold primary bay mullion (outward-slanted to match curtain wall!)
      m.box(0.13, glassSlopeLen + 0.04, 0.24, mx, baseY + glassMidY, zGlassAt(glassMidY) + 0.09, P.mullionBright, 0, 0, batter, 0);

      if (i < bays) {
        const bXc = mx + bayW * 0.5;
        // Center double-pane vertical mullion splitting each bay into 2 crisp panes
        m.box(0.065, glassSlopeLen, 0.15, bXc, baseY + glassMidY, zGlassAt(glassMidY) + 0.06, P.mullion, 0, 0, batter, 0);

        // Warm interior maker-bay glow panes for Floor 2 & Floor 3 (recessed behind mullions/louvers, proud of opaque glass by 0.015m)
        const f2GlowY = 6.40;
        const f2GlowH = (8.14 - 4.68) / Math.cos(batter);
        glow.quad(bayW - 0.22, f2GlowH, bXc, baseY + f2GlowY, zGlassAt(f2GlowY) + 0.055, makerTones[i], 0, batter);

        const f3GlowY = 10.42;
        const f3GlowH = (12.16 - 8.70) / Math.cos(batter);
        glow.quad(bayW - 0.22, f3GlowH, bXc, baseY + f3GlowY, zGlassAt(f3GlowY) + 0.055, makerTones[(i + 2) % bays], 0, batter);
      }
    }

    // TWO Continuous Horizontal Projecting Louver Sunshade Bands (Floor 2 & Floor 3)
    const shadeDepth = 0.78;
    for (const sy of [7.46, 11.26]) {
      const zStart = zGlassAt(sy) + 0.06;
      const zMid = zStart + shadeDepth * 0.5;
      const zTip = zStart + shadeDepth;
      // 8 crisp silver aluminum outrigger brackets aligned with the 8 primary mullions
      for (let i = 0; i <= bays; i++) {
        const bx = xGlassW + i * bayW;
        m.box(0.065, 0.14, shadeDepth, bx, baseY + sy, zMid, P.louverEdge, 0);
      }
      // 3 continuous horizontal airfoil louver slats + crisp outer silver fascia bar across all 7 bays
      for (const frac of [0.22, 0.54, 0.84]) {
        m.box(glassSpan + 0.04, 0.042, 0.15, glassXc, baseY + sy + 0.01, zStart + shadeDepth * frac, P.louverFace, 0, 0, 0.18, 0);
      }
      m.box(glassSpan + 0.08, 0.085, 0.055, glassXc, baseY + sy, zTip, P.mullionBright, 0);
    }

    // --- E) Signage: "BECHTEL INNOVATION DESIGN CENTER" standing atop dark charcoal fascia ---
    const signW = 19.2;
    const signH = 0.74;
    const signXc = (xCanopyW + 1.0 + (xCanopyE - 1.0)) * 0.5; // -431.0 (centered cleanly on dark charcoal fascia)
    const signY = baseY + fasciaTopY + signH * 0.48;
    const signZ = zCanopyOuter - 0.06;
    // Slim dark charcoal mounting base bar anchoring the freestanding letters to top of canopy fascia
    m.box(signW + 0.3, 0.06, 0.10, signXc, baseY + fasciaTopY + 0.03, signZ, P.charcoalDeep, 2);
    // Double-layered dimensional letter quads (front bright face + 0.035m inset return) = 1 draw call!
    signPlacements.push({ x: signXc, y: signY, z: signZ + 0.02, w: signW, h: signH, yaw: 0, slot: 0 });
    signPlacements.push({ x: signXc, y: signY, z: signZ - 0.02, w: signW, h: signH, yaw: 0, slot: 0 });
  }

  // ==========================================================================
  // 3. WEST (N RUSSELL ST) FACADE (z = 102.50..128.30)
  //    - Southern/Middle (z = 108.10..128.30, x = -441.00):
  //        * 2-story light-grey metal-panel wall w/ staggered narrow vertical slit windows
  //        * Topped by continuous 3rd-floor glazed clerestory/curtain-wall band
  //    - Northern Wing (z = 102.50..108.10, x = -439.60):
  //        * Red-brown brick topped by horizontal ribbed metal parapet screen
  // ==========================================================================
  {
    const zW0 = zStepNW; // 108.10
    const zW1 = zStepSW; // 128.30
    const westSpan = zW1 - zW0; // 20.20m
    const westZc = (zW0 + zW1) * 0.5;

    // Subtle concrete water-table base plinth along west metal wall
    const plinthTop = baseY + 0.38;
    m.box(0.18, plinthTop - skirtBot, westSpan + 0.06, xW_mid - 0.04, (plinthTop + skirtBot) * 0.5, westZc, P.plazaCurb, 4);

    // Crisp horizontal & vertical metal-panel reveal joints across 2-story light-grey wall
    for (const ry of [4.35, 8.48]) {
      m.box(0.08, 0.09, westSpan + 0.06, xW_mid - 0.02, baseY + ry, westZc, P.metalShade, 0);
    }
    for (let k = 1; k < 6; k++) {
      const rz = zW0 + (k / 6) * westSpan;
      m.box(0.05, 8.15, 0.055, xW_mid - 0.015, baseY + 4.42, rz, P.metalMid, 0);
    }

    // STAGGERED NARROW VERTICAL SLIT WINDOWS across Floors 1 & 2 (signature BIDC west facade!)
    const f1SlitZs = [110.2, 114.0, 118.2, 121.8, 125.5];
    const f2SlitZs = [109.1, 112.3, 116.1, 120.0, 123.6, 126.9];

    for (let i = 0; i < f1SlitZs.length; i++) {
      const sz = f1SlitZs[i];
      addPunchedWindow(m, glow, xW_mid, baseY + 2.48, sz, 0.62, 2.55, '-X', {
        frameHex: P.charcoal,
        sillHex: P.metalShade,
        glassHex: P.glassCool,
        glassFinish: 24,
        glowHex: i % 2 === 0 ? P.glowMakerA : P.glowMakerC,
        mullions: 0,
      });
    }
    for (let i = 0; i < f2SlitZs.length; i++) {
      const sz = f2SlitZs[i];
      addPunchedWindow(m, glow, xW_mid, baseY + 6.42, sz, 0.62, 2.85, '-X', {
        frameHex: P.charcoal,
        sillHex: P.metalShade,
        glassHex: P.glassCool,
        glassFinish: 38 + i * 2,
        glowHex: i % 2 === 1 ? P.glowMakerB : P.glowMakerA,
        mullions: 0,
      });
    }

    // CONTINUOUS 3RD-FLOOR GLAZED CLERESTORY / CURTAIN-WALL BAND (y = 8.55..12.35, z = 108.15..128.25)
    const clBot = 8.55;
    const clTop = 12.35;
    const clH = clTop - clBot;
    const clMidY = (clBot + clTop) * 0.5;
    // Clerestory glass band + warm dusk studio glow
    m.box(0.08, clH, westSpan - 0.12, xW_mid + 0.06, baseY + clMidY, westZc, P.glassCurtain, 100);
    glow.quad(westSpan - 0.28, clH - 0.24, xW_mid + 0.01, baseY + clMidY, westZc, P.glowMakerB, -Math.PI * 0.5);
    // Crisp silver aluminum horizontal sill, transom, and head rails
    m.box(0.20, 0.12, westSpan + 0.06, xW_mid - 0.02, baseY + clBot, westZc, P.mullionBright, 0);
    m.box(0.14, 0.065, westSpan, xW_mid - 0.01, baseY + 10.55, westZc, P.mullion, 0);
    m.box(0.20, 0.12, westSpan + 0.06, xW_mid - 0.02, baseY + clTop, westZc, P.mullionBright, 0);
    // Vertical clerestory mullions (8 equal bays along 20.2m)
    const clBays = 8;
    for (let i = 0; i <= clBays; i++) {
      const mz = zW0 + (i / clBays) * westSpan;
      m.box(0.16, clH + 0.08, 0.085, xW_mid - 0.01, baseY + clMidY, mz, P.mullionBright, 0);
    }
    // Crisp light-grey metal upper parapet fascia above 3rd-floor clerestory
    m.box(0.32, parapetY - clTop, westSpan + 0.08, xW_mid + 0.04, baseY + (clTop + parapetY) * 0.5, westZc, P.metalLight, 0);
    m.box(0.38, 0.09, westSpan + 0.14, xW_mid + 0.04, baseY + parapetY + 0.03, westZc, P.metalCoping, 0);

    // NORTHERN WING OF WEST FACADE (z = 102.50..108.10, x = -439.60):
    // Red-brown brick topped by HORIZONTAL RIBBED METAL PARAPET SCREEN!
    const nwZc = (zN + zStepNW) * 0.5;
    const nwSpan = zStepNW - zN; // 5.60m
    // Brick service door + stacked narrow dark-framed windows on NW brick wing
    const nwDoorY = groundAt(xW_nw - 0.4, 105.3);
    m.box(0.12, 2.25, 1.18, xW_nw - 0.03, nwDoorY + 1.12, 105.3, P.charcoalDeep, 2);
    m.box(0.16, 0.12, 1.42, xW_nw - 0.06, nwDoorY + 2.30, 105.3, P.charcoalMid, 2);
    for (const wy of [6.35, 10.15]) {
      addPunchedWindow(m, glow, xW_nw, baseY + wy, nwZc, 1.85, 2.05, '-X', {
        frameHex: P.charcoal,
        sillHex: P.charcoalMid,
        glassHex: P.glassCool,
        glassFinish: 68,
        mullions: 1,
      });
    }

    // HORIZONTAL RIBBED METAL PARAPET SCREEN crowning NW brick wing (west face + north return!)
    const scrBot = 11.45;
    const scrTop = 13.45;
    const scrH = scrTop - scrBot;
    const scrMidY = (scrBot + scrTop) * 0.5;
    // West face of ribbed screen (x = -439.60, z = 102.50..108.15)
    m.box(0.24, scrH, nwSpan + 0.12, xW_nw - 0.02, baseY + scrMidY, nwZc, P.ribbedScreen, 2);
    for (let r = 0; r < 6; r++) {
      const ry = scrBot + 0.18 + r * 0.33;
      m.box(0.12, 0.09, nwSpan + 0.18, xW_nw - 0.14, baseY + ry, nwZc, P.ribbedSlat, 0);
    }
    m.box(0.32, 0.10, nwSpan + 0.22, xW_nw - 0.04, baseY + scrTop + 0.04, nwZc, P.metalCoping, 0);

    // North return of ribbed screen along NW roof edge (z = 102.50, x = -439.60..-424.50)
    const scrNorthW = 15.10;
    const scrNorthXc = xW_nw + scrNorthW * 0.5;
    m.box(scrNorthW, scrH, 0.24, scrNorthXc, baseY + scrMidY, zN - 0.02, P.ribbedScreen, 2);
    for (let r = 0; r < 6; r++) {
      const ry = scrBot + 0.18 + r * 0.33;
      m.box(scrNorthW + 0.08, 0.09, 0.12, scrNorthXc, baseY + ry, zN - 0.14, P.ribbedSlat, 0);
    }
    m.box(scrNorthW + 0.14, 0.10, 0.32, scrNorthXc, baseY + scrTop + 0.04, zN - 0.04, P.metalCoping, 0);
  }

  // ==========================================================================
  // 4. EAST / SE FACADE — 3-STORY RED-BROWN BRICK VERTICAL CORE WITH STACKED
  //    CORNER WINDOWS BESIDE EAST SERVICE DRIVEWAY
  // ==========================================================================
  {
    // Crisp dark charcoal parapet cap wrapping the 3-story East/SE brick core
    const eastD = zS_brk - zN;
    const eastZc = (zN + zS_brk) * 0.5;
    m.box(0.34, 0.36, eastD + 0.10, xE - 0.12, baseY + roofY + 0.18, eastZc, P.brickDeep, 1);
    m.box(0.42, 0.10, eastD + 0.18, xE - 0.10, baseY + parapetY + 0.02, eastZc, P.charcoal, 2);
    m.box(xE - xE_core + 0.16, 0.10, 0.42, (xE_core + xE) * 0.5, baseY + parapetY + 0.02, zS_brk - 0.10, P.charcoal, 2);

    // STACKED CORNER WINDOWS wrapping the SE corner of the 3-story brick core (floors 1, 2, 3)!
    const floorYs = [2.35, 6.40, 10.45];
    for (let fl = 0; fl < 3; fl++) {
      const wy = baseY + floorYs[fl];
      const wh = fl === 0 ? 2.45 : 2.35;
      // SE corner dark aluminum corner post uniting the East & SE stacked corner glazing
      m.box(0.24, wh + 0.16, 0.24, xE - 0.02, wy, zS_brk - 0.02, P.charcoalDeep, 2);
      // East leg of stacked corner window (x = -405.30, z = 131.6..134.5)
      addPunchedWindow(m, glow, xE, wy, zS_brk - 1.55, 2.75, wh, '+X', {
        frameHex: P.charcoal,
        sillHex: P.charcoalMid,
        glassHex: P.glassCool,
        glassFinish: fl === 0 ? 22 : 40 + fl * 4,
        glowHex: fl === 1 ? P.glowMakerB : P.glowMakerA,
        mullions: 1,
        transom: true,
      });
      // South return leg of stacked corner window on SE brick core (z = 134.60, x = -408.2..-405.4)
      addPunchedWindow(m, glow, xE - 1.48, wy, zS_brk, 2.65, wh, '+Z', {
        frameHex: P.charcoal,
        sillHex: P.charcoalMid,
        glassHex: P.glassCool,
        glassFinish: fl === 0 ? 22 : 42 + fl * 4,
        glowHex: fl === 1 ? P.glowMakerB : P.glowMakerA,
        mullions: 1,
        transom: true,
      });
    }

    // Stacked punched brick windows along East facade facing the east service driveway
    for (const wz of [124.2, 117.4, 110.6]) {
      for (let fl = 0; fl < 3; fl++) {
        addPunchedWindow(m, glow, xE, baseY + floorYs[fl], wz, 2.15, 2.10, '+X', {
          frameHex: P.charcoal,
          sillHex: P.charcoalMid,
          glassHex: P.glassCool,
          glassFinish: fl === 0 ? 6 : 64 + fl * 3,
          glowHex: fl === 1 && wz > 115 ? P.glowMakerA : null,
          mullions: 1,
        });
      }
    }

    // East NE service/loading steel door & slim dark metal canopy (clear of driveway at x = -404.1)
    const servY = groundAt(xE + 0.4, 105.6);
    m.box(0.14, 2.55, 2.30, xE + 0.03, servY + 1.28, 105.6, P.charcoalDeep, 2);
    m.box(0.10, 2.40, 2.05, xE + 0.06, servY + 1.22, 105.6, P.charcoalMid, 2);
    m.box(0.85, 0.14, 2.65, xE + 0.42, servY + 2.68, 105.6, P.charcoal, 2);
  }

  // ==========================================================================
  // 5. NORTH FACADE (z = 102.50) — CLEAN RED-BROWN BRICK REAR ELEVATION
  // ==========================================================================
  {
    const nSpan = xE - xW_nw; // 34.30m
    const nXc = (xW_nw + xE) * 0.5;
    m.box(nSpan + 0.16, 0.10, 0.38, nXc, baseY + parapetY + 0.02, zN + 0.10, P.charcoal, 2);

    // Punched dark-framed windows on floors 2 & 3 across North brick facade
    for (const wx of [-434.5, -427.5, -420.5, -413.5, -408.0]) {
      for (const wy of [6.40, 10.45]) {
        addPunchedWindow(m, glow, wx, baseY + wy, zN, 2.40, 2.10, '-Z', {
          frameHex: P.charcoal,
          sillHex: P.charcoalMid,
          glassHex: P.glassCool,
          glassFinish: 66,
          mullions: 1,
        });
      }
    }
    // North loading/maker-bay overhead roll-up service door
    const nDoorY = groundAt(-416.0, zN - 0.5);
    m.box(3.80, 3.25, 0.16, -416.0, nDoorY + 1.62, zN - 0.04, P.charcoalDeep, 2);
    m.box(3.52, 3.02, 0.10, -416.0, nDoorY + 1.54, zN - 0.08, P.hvacBody, 2);
    for (let r = 1; r <= 4; r++) {
      m.box(3.50, 0.05, 0.12, -416.0, nDoorY + r * 0.60, zN - 0.09, P.charcoalMid, 2);
    }
  }

  // ==========================================================================
  // 6. WHITE FLAT ROOF & 4 ROOFTOP MECHANICAL / SKYLIGHT UNITS
  // ==========================================================================
  {
    // White flat membrane roof surface across full footprint
    m.box(xE - xW_nw - 0.5, 0.14, zS_brk - zN - 0.5, (xW_nw + xE) * 0.5, baseY + roofY + 0.04, (zN + zS_brk) * 0.5, P.roofWhite, 4);
    m.box(xE_core - xW_sw - 0.6, 0.14, 7.2, (xW_sw + xE_core) * 0.5, baseY + roofY + 0.04, 132.0, P.roofWhite, 4);

    // Units 1 & 2: Two wide glazed skylight monitors illuminating the maker bays below
    for (const sx of [-431.2, -418.2]) {
      const sz = 124.8;
      // Raised silver metal skylight curb
      m.box(9.2, 0.72, 4.0, sx, baseY + roofY + 0.42, sz, P.metalMid, 0);
      // Slightly pitched double-slope skylight glazing + aluminum ridge cap
      m.box(9.0, 0.10, 2.15, sx, baseY + roofY + 0.94, sz - 0.95, P.glassSkylight, 6, 0, -0.22, 0);
      m.box(9.0, 0.10, 2.15, sx, baseY + roofY + 0.94, sz + 0.95, P.glassSkylight, 6, 0, 0.22, 0);
      m.box(9.24, 0.14, 0.16, sx, baseY + roofY + 1.18, sz, P.mullionBright, 0);
    }

    // Unit 3: NW mechanical air-handling penthouse unit (tucked behind NW ribbed screen)
    {
      const ux = -431.0;
      const uz = 111.4;
      m.box(7.8, 1.95, 5.0, ux, baseY + roofY + 1.02, uz, P.hvacBody, 0);
      m.box(8.0, 0.12, 5.2, ux, baseY + roofY + 2.02, uz, P.hvacTop, 0);
      m.box(5.4, 1.15, 0.12, ux, baseY + roofY + 1.05, uz + 2.52, P.hvacDark, 2);
      for (const fx of [ux - 2.0, ux + 2.0]) {
        m.cyl(0.68, 0.72, 0.34, fx, baseY + roofY + 2.22, uz, P.hvacDark, 2, 10);
      }
    }

    // Unit 4: NE packaged rooftop mechanical/exhaust unit
    {
      const ux = -414.8;
      const uz = 112.2;
      m.box(6.4, 1.55, 4.2, ux, baseY + roofY + 0.82, uz, P.hvacBody, 0);
      m.box(6.6, 0.12, 4.4, ux, baseY + roofY + 1.62, uz, P.hvacTop, 0);
      m.box(4.2, 0.90, 0.12, ux, baseY + roofY + 0.86, uz + 2.12, P.hvacDark, 2);
      for (const ex of [ux - 1.5, ux + 1.5]) {
        m.cyl(0.28, 0.34, 0.95, ex, baseY + roofY + 2.05, uz - 0.6, P.mullion, 0, 8);
      }
    }
  }

  // ==========================================================================
  // 7. SURROUNDING SW CORNER PLAZA, PAVER GRID, 4 CYLINDRICAL PLANTERS &
  //    EVERGREEN FOUNDATION SHRUBS ALONG WEST WALL (CLEAR OF SIDEWALKS!)
  // ==========================================================================
  {
    // Concrete SW corner plaza covering under-canopy apron & east storefront walk
    // Sidewalk boundaries: south sidewalk north edge ~ z=136.6, west sidewalk east edge ~ x=-442.1..442.9
    const pY_sw = groundAt(-436.0, 134.8) + 0.045;
    const pY_se = groundAt(-415.0, 135.2) + 0.045;
    const pY_w = groundAt(-440.5, 131.5) + 0.045;

    // Main SW plaza slab (x = -442.25..-420.00, z = 133.10..136.45)
    m.box(22.25, 0.42, 3.35, -431.125, pY_sw - 0.21, 134.775, P.plazaLight, 4);
    // West entrance vestibule plaza apron (x = -442.25..-439.10, z = 128.25..133.20)
    m.box(3.15, 0.42, 4.95, -440.675, pY_w - 0.21, 130.725, P.plazaLight, 4);
    // East 1/3 south walk under cantilevered glass box (x = -420.00..-409.50, z = 133.80..136.50)
    m.box(10.50, 0.42, 2.70, -414.75, pY_se - 0.21, 135.15, P.plazaLight, 4);

    // Subtle dark/light architectural concrete paver grid bands inlaid flush atop plaza
    for (const px of [-440.2, -436.6, -433.0, -429.4, -425.8, -422.2]) {
      m.box(0.28, 0.024, 3.30, px, pY_sw + 0.004, 134.78, P.plazaDark, 4);
    }
    for (const pz of [133.85, 135.55]) {
      m.box(22.15, 0.022, 0.24, -431.12, pY_sw + 0.003, pz, P.plazaDark, 4);
    }
    for (const pz of [129.6, 131.4, 133.1]) {
      m.box(3.05, 0.024, 0.24, -440.68, pY_w + 0.004, pz, P.plazaDark, 4);
    }
    for (const px of [-417.5, -414.0, -410.8]) {
      m.box(0.26, 0.024, 2.65, px, pY_se + 0.004, 135.15, P.plazaDark, 4);
    }

    // 4 Cylindrical concrete planters with low evergreen shrubs (clear of west entry doors & sidewalks!)
    const planters = [
      [-440.75, 134.85], // SW corner accent (clear of column at -441.56,135.82 & clear of west doors)
      [-434.40, 135.48], // South canopy plaza bay 1
      [-427.60, 135.48], // South canopy plaza bay 2
      [-441.15, 127.55], // North edge of SW west portal transitioning to west shrub bed
    ];
    for (let i = 0; i < planters.length; i++) {
      const [px, pz] = planters[i];
      const py = groundAt(px, pz) + 0.04;
      // Cylindrical concrete planter drum + slightly flared rim + dark mulch soil cap
      m.cyl(0.54, 0.48, 0.56, px, py + 0.28, pz, P.planterBody, 4, 10);
      m.cyl(0.58, 0.56, 0.08, px, py + 0.56, pz, P.planterRim, 4, 10);
      // Low rounded evergreen shrub cluster inside planter
      m.shrub(px, py + 0.72, pz, 0.43, i % 2 === 0 ? P.shrubA : P.shrubB, 0.74);
      m.shrub(px + 0.15, py + 0.67, pz - 0.12, 0.29, i % 2 === 0 ? P.shrubB : P.shrubA, 0.72);
    }

    // Evergreen foundation shrubs along the West wall (x = -441.48, z = 108.8..126.4)
    // Safely tucked between west wall (x = -441.00) and west sidewalk east edge (x <= -442.05)!
    const bedY = groundAt(-441.48, 117.5) + 0.03;
    m.box(0.86, 0.16, 17.8, -441.46, bedY - 0.04, 117.6, P.mulch, 0);
    for (let k = 0; k < 14; k++) {
      const sz = 109.1 + k * 1.32;
      const sx = -441.48 + (k % 2 === 0 ? 0.04 : -0.05);
      const sy = groundAt(sx, sz);
      const r = 0.35 + (k % 3) * 0.035; // Max west extent -441.95 -> zero sidewalk clipping!
      m.shrub(sx, sy + r * 0.68, sz, r, k % 2 === 0 ? P.shrubA : P.shrubB, 0.76);
    }
    // Tucked evergreen shrubs along recessed NW brick wing (x = -440.30, z = 103.8..107.4)
    for (const sz of [103.9, 106.8]) {
      const sy = groundAt(-440.30, sz);
      m.shrub(-440.30, sy + 0.28, sz, 0.38, P.shrubA, 0.76);
    }
  }

  // ==========================================================================
  // 8. FINALIZE MAX 3 DRAW CALLS + DISTANCE CULLING & DUSK UPDATE
  // ==========================================================================
  const disposables = [];
  const mainMesh = m.build(material, 'Bechtel Structure');
  if (mainMesh) {
    group.add(mainMesh);
    disposables.push(mainMesh.geometry);
  }

  const glowBuilt = glow.build('Bechtel Maker-Bay Glow');
  if (glowBuilt) {
    group.add(glowBuilt.mesh);
    disposables.push(glowBuilt.geo, glowBuilt.mat);
  }

  const signBuilt = buildSignMesh(signPlacements);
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
      const maxDist = tier === 0 ? 180 : tier === 1 ? 260 : 420;
      const dx = cameraOrEvening.position.x - cullX;
      const dz = cameraOrEvening.position.z - cullZ;
      group.visible = dx * dx + dz * dz < maxDist * maxDist;
    }
    const ev =
      typeof evening === 'number'
        ? evening
        : typeof cameraOrEvening === 'number'
          ? cameraOrEvening
          : (world.evening?.value ?? 0.5);
    if (Math.abs(ev - lastEvening) < 0.012) return;
    lastEvening = ev;
    const dusk = T.MathUtils.smoothstep(ev, 0.18, 0.72);
    if (glowBuilt) {
      glowBuilt.mesh.visible = dusk > 0.02;
      glowBuilt.mat.opacity = dusk * 0.68;
      glowBuilt.mat.emissiveIntensity = 0.22 + dusk * 1.55;
    }
    if (signBuilt) {
      signBuilt.mat.emissiveIntensity = 0.14 + dusk * 0.72;
    }
  }

  update(world.evening?.value ?? 0.5);

  function dispose() {
    scene.remove(group);
    for (const d of disposables) d?.dispose?.();
    disposables.length = 0;
  }

  return { update, dispose };
}
