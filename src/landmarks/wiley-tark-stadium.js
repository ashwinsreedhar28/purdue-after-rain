import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Real-World Accuracy Streetscape & Courtyard Module (Apr 2026 Street View + Maps 3D ground truth):
// 1) Space Between Wiley Hall (12647701) & Tarkington Hall (12647702) (x=-656..-526, z=-194..-124)
//    - West frontage (N Martin Jischke Dr): open green lawns, flush concrete pads with uncovered
//      black metal U-loop bike racks, pairs of slatted wood/metal campus benches, mulch rings,
//      and classic black Purdue lantern lamps.
//    - Central shared asphalt parking & service court (AREA#470): concrete perimeter curbs,
//      wheel stops, yellow drive-lane entry markers, 4 double-head LED lot poles, 5 parked cars
//      in verified-empty stalls, plus loading/service bays and dark-blue/green commercial dumpsters
//      tucked cleanly along Wiley's north interior service wall (z~-132) & Tarkington's south
//      interior service wall (z~-186).
//    - East frontage (Tarkington Dr entry): authentic yellow-painted concrete curbs flanking the
//      E-W asphalt service driveway, neat concrete entry steps with metal handrails + low foundation
//      shrubs at the facing side doors, open grass lawns, and a pole-mounted streetlamp.
// 2) North of West Stadium Avenue (x=-632..+115, z=-338..-311)
//    - Owen Hall: open grass lawn, black fluted Purdue lantern lamps, yellow curb fire hydrant,
//      and low curved red-brick & Indiana-limestone seat-wall tucked back along Owen's central lobby path.
//    - Ford Dining Court: sloped green lawn bordered along W Stadium Ave / Steven Beering Dr by a
//      low black 2-rail post-and-rod fence (~0.68m tall), uncovered black bike racks, round concrete
//      planters & outdoor cafe tables near the south dining plaza, black Purdue lanterns, and a
//      CityBus blue/gold route sign pole near Steven Beering Dr (no glass shelter).
//    - Cary Quadrangle South: open grass lawn strip with black fluted Purdue lanterns, green
//      pad-mounted utility transformer boxes on the east lawn, and set back at the central curved
//      entry plaza a low red-brick knee-wall with Indiana-limestone coping & carved plaque reading
//      "CARY QUADRANGLE" framing the Collegiate Gothic arched portal.
//    - Lambert Fieldhouse / Mackey Arena frontage: low rectangular Indiana-limestone/concrete
//      benches flanking the wide entry walkway/plaza, uncovered black bike racks, black fluted
//      Purdue lantern lamps, and near Northwestern Ave a CityBus sign pole + black trash receptacle.
//    - East of Northwestern Ave: clean transition from campus Purdue lanterns to modern tall steel
//      cobra-head streetlights along the off-campus retail / Circle K frontage.
//
// Performance budget: <= 4 draw calls (1 static finishMaterial mesh + 1 emissive glow mesh +
// 2 compact canvas sign meshes), <= 35k tris, distance-culled via zoneAnchors.

const P = {
  brick: '#8e4d3f',
  brickDeep: '#763e32',
  limestone: '#d5cbb7',
  limestoneLight: '#e2dac9',
  limestoneShade: '#b8ae99',
  concrete: '#b5b0a6',
  concreteLight: '#c4bfb4',
  concreteDark: '#8b877f',
  steelDark: '#24282e',
  steelMid: '#4c535b',
  steelGalv: '#9fa7af',
  steelSilver: '#c6cdd3',
  bronze: '#332921',
  gold: '#cfb16a',
  goldBright: '#e0be6e',
  cedar: '#a47044',
  mulch: '#433529',
  shrubA: '#325634',
  shrubB: '#426a3d',
  shrubC: '#547b47',
  grassGold: '#a99552',
  trashBlack: '#22262b',
  curbYellow: '#d9ae30',
  hydrantYellow: '#e0b322',
  utilityGreen: '#2f523a',
  utilityGreenDark: '#233e2b',
  dumpsterBlue: '#1f456e',
  dumpsterGreen: '#234c3a',
  citybusBlue: '#1a4f8b',
  tireBlack: '#1b1f24',
  rimSilver: '#b8c0c8',
  glassTint: '#3e5968',
  // Emissive colors
  glowGlobe: '#ffe6b0',
  glowLed: '#fff5de',
  glowCobra: '#f0f5ff',
  glowHeadlight: '#fff6dc',
  glowTaillight: '#d9302a',
};

const BIKE_COLORS = [
  '#cfb16a', '#b83232', '#2b5d96', '#2aa48b', '#d97236', '#3a414a', '#557d42',
];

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
    emissiveIntensity: matOpts.emissiveIntensity ?? 0.16,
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

function addCampusBench(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const len = 1.82;
  // Twin black metal end frames + armrests + feet embedded below grade
  for (const sx of [-0.78, 0.78]) {
    f.box(0.065, 0.56, 0.065, sx, 0.16, 0.22, P.steelDark, 2);
    f.box(0.065, 0.94, 0.065, sx, 0.35, -0.22, P.steelDark, 2, -0.14, 0, 0);
    f.box(0.065, 0.06, 0.52, sx, 0.42, 0, P.steelDark, 2);
    f.box(0.055, 0.045, 0.46, sx, 0.64, 0.02, P.steelDark, 2);
    f.box(0.055, 0.24, 0.055, sx, 0.53, 0.22, P.steelDark, 2);
  }
  f.box(0.05, 0.05, 0.46, 0, 0.42, 0, P.steelDark, 2);
  // Slatted wood seat (3 slats)
  for (const sz of [-0.14, 0.01, 0.16]) {
    f.box(len, 0.042, 0.125, 0, 0.465, sz, P.cedar, 0);
  }
  // Slatted wood contoured backrest (3 slats)
  for (let i = 0; i < 3; i++) {
    f.box(len, 0.11, 0.038, 0, 0.62 + i * 0.135, -0.23 - i * 0.022, P.cedar, 0, -0.16, 0, 0);
  }
}

function addLimestoneSlabBench(sb, gb, x, y, z, yaw = 0, len = 2.15) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Grounded concrete plinth base + twin recessed architectural limestone supports
  f.box(len - 0.16, 0.22, 0.50, 0, -0.07, 0, P.concreteDark, 4);
  for (const sx of [-len * 0.34, len * 0.34]) {
    f.box(0.32, 0.36, 0.48, sx, 0.20, 0, P.limestoneShade, 3);
  }
  // Crisp beveled Indiana-limestone/concrete rectangular seat slab (0.48m tall)
  f.box(len, 0.12, 0.58, 0, 0.44, 0, P.limestoneLight, 3);
  f.box(len - 0.06, 0.025, 0.52, 0, 0.505, 0, P.limestone, 3);
}

function addLowPolyBike(f, lx, ly, lz, yaw, frameColor) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const pt = (bx, by, bz) => [lx + bx * c + bz * s, ly + by, lz - bx * s + bz * c];
  // Two slender wheels (front + rear)
  for (const wz of [-0.52, 0.52]) {
    const [wx, wy, wzz] = pt(0, 0.34, wz);
    f.cyl(0.32, 0.32, 0.055, wx, wy, wzz, P.tireBlack, 2, 0, yaw, Math.PI / 2, 8);
    f.cyl(0.23, 0.23, 0.062, wx, wy, wzz, P.steelSilver, 0, 0, yaw, Math.PI / 2, 6);
  }
  // Diamond frame tubes
  const [fx, fy, fz] = pt(0, 0.62, 0);
  f.box(0.044, 0.048, 0.72, fx, fy, fz, frameColor, 0, -0.10, yaw, 0);
  const [dx, dy, dz] = pt(0, 0.48, 0.05);
  f.box(0.044, 0.048, 0.76, dx, dy, dz, frameColor, 0, 0.52, yaw, 0);
  const [sx, sy, sz] = pt(0, 0.58, -0.22);
  f.box(0.044, 0.52, 0.044, sx, sy, sz, frameColor, 0, -0.22, yaw, 0);
  const [hx, hy, hz] = pt(0, 0.66, 0.38);
  f.box(0.044, 0.58, 0.044, hx, hy, hz, frameColor, 0, -0.22, yaw, 0);
  // Handlebars & saddle
  const [bx, by, bz] = pt(0, 0.94, 0.32);
  f.box(0.52, 0.035, 0.038, bx, by, bz, P.steelDark, 2, 0, yaw, 0);
  const [sdx, sdy, sdz] = pt(0, 0.85, -0.26);
  f.box(0.13, 0.048, 0.24, sdx, sdy, sdz, P.tireBlack, 2, 0, yaw, 0);
}

// Uncovered flush concrete pad holding black metal inverted-U bike racks + parked student bikes
function addBikeRackPad(sb, gb, x, y, z, yaw = 0, loops = 5, bikeCount = 3, seed = 0, padDepth = 2.15) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const spacing = 0.84;
  const span = (loops - 1) * spacing;
  const padW = span + 1.10;
  // Flush brushed concrete pad descending cleanly below grade (no roof/canopy)
  f.box(padW, 0.24, padDepth, 0, -0.09, 0, P.concrete, 4);
  f.box(padW + 0.04, 0.04, padDepth + 0.04, 0, -0.01, 0, P.concreteDark, 4);

  for (let i = 0; i < loops; i++) {
    const lx = -span * 0.5 + i * spacing;
    // Black powder-coated inverted-U steel hoop with flanged foot plates
    f.cyl(0.026, 0.026, 0.82, lx, 0.43, -0.25, P.steelDark, 2, 0, 0, 0, 6);
    f.cyl(0.026, 0.026, 0.82, lx, 0.43, 0.25, P.steelDark, 2, 0, 0, 0, 6);
    f.box(0.052, 0.052, 0.54, lx, 0.84, 0, P.steelDark, 2);
    f.box(0.11, 0.025, 0.11, lx, 0.04, -0.25, P.steelMid, 2);
    f.box(0.11, 0.025, 0.11, lx, 0.04, 0.25, P.steelMid, 2);
  }

  for (let b = 0; b < bikeCount && b < loops; b++) {
    const idx = (b * 2 + seed) % loops;
    const lx = -span * 0.5 + idx * spacing + 0.22;
    const bikeYaw = ((b + seed) % 2 === 0 ? 0.12 : Math.PI - 0.14);
    const col = BIKE_COLORS[(b + seed * 3) % BIKE_COLORS.length];
    addLowPolyBike(f, lx, 0.03, 0.06, bikeYaw, col);
  }
}

function addMulchRing(sb, gb, x, y, z, radius = 1.35) {
  const f = makeLocalFrame(sb, gb, x, y, z, 0);
  // Subtle dark-mulch bed ring flush on lawn with low trimmed ornamental shrubs
  f.cyl(radius, radius + 0.08, 0.12, 0, -0.01, 0, P.mulch, 0, 0, 0, 0, 12);
  f.sphere(0.36, -0.28, 0.22, 0.18, P.shrubA, 0, 1, 1.15, 0.72, 1.05);
  f.sphere(0.32, 0.30, 0.20, -0.20, P.shrubB, 0, 1, 1.10, 0.70, 1.00);
  f.sphere(0.28, 0.06, 0.24, 0.26, P.shrubC, 0, 1, 1.00, 0.75, 0.95);
}

// Classic black fluted Purdue lantern/acorn streetlamp on concrete base
function addPurdueLanternLamp(sb, gb, x, y, z, height = 3.85) {
  const f = makeLocalFrame(sb, gb, x, y, z, 0);
  // Grounded concrete footing + octagonal/fluted cast-iron base pedestal
  f.cyl(0.21, 0.25, 0.36, 0, -0.10, 0, P.concreteDark, 4, 0, 0, 0, 8);
  f.cyl(0.18, 0.22, 0.10, 0, 0.12, 0, P.concrete, 4, 0, 0, 0, 8);
  f.cyl(0.13, 0.19, 0.70, 0, 0.50, 0, P.steelDark, 2, 0, 0, 0, 8);
  f.cyl(0.15, 0.15, 0.055, 0, 0.85, 0, P.steelMid, 2, 0, 0, 0, 8);
  // Fluted tapered black lamp post
  const shaftH = height - 0.85;
  f.cyl(0.052, 0.085, shaftH, 0, 0.85 + shaftH * 0.5, 0, P.steelDark, 2, 0, 0, 0, 8);
  // Decorative fitter collar + glowing warm milk-glass Purdue acorn lantern + spire finial
  f.cyl(0.125, 0.06, 0.14, 0, height + 0.05, 0, P.steelDark, 2, 0, 0, 0, 8);
  f.glowSphere(0.195, 0, height + 0.29, 0, P.glowGlobe, 1, 0.95, 1.22, 0.95);
  f.cyl(0.14, 0.18, 0.055, 0, height + 0.49, 0, P.steelDark, 2, 0, 0, 0, 8);
  f.cyl(0.025, 0.11, 0.13, 0, height + 0.57, 0, P.steelDark, 2, 0, 0, 0, 6);
}

// Modern tall galvanized steel cobra-head streetlight (off-campus East of Northwestern Ave)
function addCobraHeadStreetlight(sb, gb, x, y, z, yaw = 0, height = 7.6) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Concrete anchor pedestal + steel flange base
  f.cyl(0.22, 0.26, 0.42, 0, -0.08, 0, P.concreteDark, 4, 0, 0, 0, 8);
  f.box(0.32, 0.06, 0.32, 0, 0.15, 0, P.steelMid, 2);
  // Tall tapered galvanized steel shaft
  f.cyl(0.065, 0.125, height, 0, 0.18 + height * 0.5, 0, P.steelGalv, 2, 0, 0, 0, 8);
  // Upswept arched cantilever mast arm extending toward +Z (over Stadium Ave)
  const armBaseY = height - 0.12;
  f.box(0.075, 0.075, 1.20, 0, armBaseY + 0.22, 0.56, P.steelGalv, 2, -0.34, 0, 0);
  f.box(0.068, 0.068, 1.10, 0, armBaseY + 0.50, 1.56, P.steelGalv, 2, -0.14, 0, 0);
  // Streamlined modern gray LED cobra-head luminaire housing + crisp underside LED glow panel
  f.box(0.34, 0.12, 0.72, 0, armBaseY + 0.58, 2.26, P.steelSilver, 2);
  f.box(0.28, 0.06, 0.52, 0, armBaseY + 0.65, 2.22, P.steelMid, 2);
  f.glowBox(0.24, 0.032, 0.54, 0, armBaseY + 0.51, 2.30, P.glowCobra);
}

// Real-world W Stadium Ave CityBus blue/gold route sign pole (NO glass transit shelter)
function addCityBusSignPole(sb, gb, signPlacements, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Grounded curb socket + slender dark steel U-channel sign post
  f.cyl(0.10, 0.13, 0.26, 0, -0.08, 0, P.concreteDark, 4, 0, 0, 0, 6);
  f.box(0.055, 2.68, 0.045, 0, 1.32, 0, P.steelGalv, 2);
  // CityBus blue/gold double-sided route sign backing plate (0.46m x 0.62m)
  f.box(0.46, 0.62, 0.032, 0, 2.34, 0, P.citybusBlue, 0);
  f.box(0.48, 0.05, 0.04, 0, 2.66, 0, P.goldBright, 0);
  // Small lower white/blue route schedule placard
  f.box(0.26, 0.34, 0.028, 0, 1.78, 0, P.steelSilver, 0);
  f.box(0.22, 0.08, 0.032, 0, 1.90, 0, P.citybusBlue, 0);

  // Register crisp front & back canvas sign planes
  const [fx, fy, fz] = f.worldPt(0, 2.34, 0.022);
  const [bx, by, bz] = f.worldPt(0, 2.34, -0.022);
  signPlacements.push(
    { x: fx, y: fy, z: fz, w: 0.44, h: 0.58, yaw },
    { x: bx, y: by, z: bz, w: 0.44, h: 0.58, yaw: yaw + Math.PI },
  );
}

// Single Purdue black metal street trash receptacle
function addSingleTrashBin(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  f.cyl(0.32, 0.35, 0.16, 0, -0.04, 0, P.concreteDark, 4, 0, 0, 0, 8);
  f.cyl(0.27, 0.25, 0.84, 0, 0.44, 0, P.trashBlack, 2, 0, 0, 0, 10);
  f.cyl(0.29, 0.29, 0.06, 0, 0.87, 0, P.steelMid, 2, 0, 0, 0, 10);
  // Sloped rain-hood top with disposal opening collar
  f.cyl(0.18, 0.28, 0.16, 0, 0.98, 0, P.trashBlack, 2, 0, 0, 0, 10);
}

// Municipal yellow curb fire hydrant (Owen Hall frontage)
function addFireHydrant(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  f.cyl(0.19, 0.22, 0.14, 0, 0.02, 0, P.concreteDark, 4, 0, 0, 0, 8);
  f.cyl(0.125, 0.14, 0.58, 0, 0.36, 0, P.hydrantYellow, 0, 0, 0, 0, 8);
  f.cyl(0.15, 0.15, 0.06, 0, 0.64, 0, P.hydrantYellow, 0, 0, 0, 0, 8);
  // Domed bonnet + pentagon operating nut
  f.sphere(0.135, 0, 0.69, 0, P.hydrantYellow, 0, 1, 1.0, 0.65, 1.0);
  f.cyl(0.032, 0.036, 0.07, 0, 0.79, 0, P.steelSilver, 2, 0, 0, 0, 6);
  // Twin side hose nozzles + front steamer cap
  f.cyl(0.045, 0.045, 0.34, 0, 0.48, 0, P.hydrantYellow, 0, 0, 0, Math.PI / 2, 6);
  f.cyl(0.062, 0.062, 0.14, 0, 0.45, 0.12, P.steelSilver, 2, Math.PI / 2, 0, 0, 6);
}

// Green pad-mounted utility transformer box (Cary Quad east lawn)
function addUtilityTransformerBox(sb, gb, x, y, z, yaw = 0, w = 1.48, h = 1.24, d = 1.26) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Flush precast concrete equipment pad
  f.box(w + 0.34, 0.26, d + 0.34, 0, -0.07, 0, P.concrete, 4);
  // Heavy dark-green steel enclosure + slight rain-shedding lid lip
  f.box(w, h, d, 0, 0.06 + h * 0.5, 0, P.utilityGreen, 2);
  f.box(w + 0.06, 0.07, d + 0.06, 0, 0.06 + h + 0.02, 0, P.utilityGreenDark, 2);
  // Cooling radiator fins along back/sides + front latch seam
  for (let i = -2; i <= 2; i++) {
    f.box(0.045, h * 0.72, 0.12, i * (w * 0.18), 0.06 + h * 0.48, -d * 0.5 - 0.05, P.utilityGreenDark, 2);
  }
  f.box(0.03, h * 0.82, 0.03, 0, 0.06 + h * 0.5, d * 0.5 + 0.01, P.steelDark, 2);
  f.box(0.10, 0.14, 0.05, 0.12, 0.06 + h * 0.45, d * 0.5 + 0.02, P.steelSilver, 2);
}

// Low black 2-rail post-and-rod/cable fence (~0.68m tall, Ford Dining Court corner lawn)
function addTwoRailFencePolyline(sb, gb, gAt, yOff, points) {
  const postH = 0.68;
  const maxSpan = 2.45;
  for (let s = 0; s < points.length - 1; s++) {
    const [x0, z0] = points[s];
    const [x1, z1] = points[s + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.4) continue;
    const steps = Math.max(1, Math.round(segLen / maxSpan));
    const yaw = Math.atan2(-dz, dx);

    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const ax = x0 + dx * t0, az = z0 + dz * t0;
      const bx = x0 + dx * t1, bz = z0 + dz * t1;
      const yA = gAt(ax, az) + yOff;
      const yB = gAt(bx, bz) + yOff;

      // Place start post (and end post on final segment)
      if (i > 0 || s === 0) {
        const pf = makeLocalFrame(sb, gb, ax, yA, az, yaw);
        pf.box(0.058, postH + 0.24, 0.058, 0, (postH - 0.24) * 0.5, 0, P.steelDark, 2);
        pf.box(0.072, 0.028, 0.072, 0, postH + 0.01, 0, P.steelMid, 2);
      }
      if (i === steps - 1) {
        const ef = makeLocalFrame(sb, gb, bx, yB, bz, yaw);
        ef.box(0.058, postH + 0.24, 0.058, 0, (postH - 0.24) * 0.5, 0, P.steelDark, 2);
        ef.box(0.072, 0.028, 0.072, 0, postH + 0.01, 0, P.steelMid, 2);
      }

      // 2 horizontal black metal rails/rods connecting posts cleanly along grade
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      const yM = (yA + yB) * 0.5;
      const subLen = Math.hypot(bx - ax, bz - az);
      const slope = Math.atan2(yB - yA, subLen);
      const rf = makeLocalFrame(sb, gb, mx, yM, mz, yaw);
      rf.box(subLen + 0.02, 0.032, 0.032, 0, 0.61, 0, P.steelDark, 2, 0, 0, slope);
      rf.box(subLen + 0.02, 0.024, 0.024, 0, 0.34, 0, P.steelDark, 2, 0, 0, slope);
    }
  }
}

// Round precast concrete planter with boxwoods & ornamental grasses (Ford south dining plaza)
function addRoundConcretePlanter(sb, gb, x, y, z, radius = 0.72) {
  const f = makeLocalFrame(sb, gb, x, y, z, 0);
  f.cyl(radius * 0.94, radius * 0.88, 0.18, 0, -0.04, 0, P.concreteDark, 4, 0, 0, 0, 12);
  f.cyl(radius, radius * 0.92, 0.56, 0, 0.30, 0, P.concreteLight, 3, 0, 0, 0, 12);
  f.cyl(radius + 0.05, radius + 0.04, 0.08, 0, 0.59, 0, P.limestoneLight, 3, 0, 0, 0, 12);
  f.cyl(radius - 0.07, radius - 0.07, 0.06, 0, 0.60, 0, P.mulch, 0, 0, 0, 0, 10);
  // Layered evergreen shrubs & fountain grass crown
  f.sphere(radius * 0.44, -radius * 0.22, 0.76, radius * 0.14, P.shrubA, 0, 1, 1.08, 0.82, 1.0);
  f.sphere(radius * 0.40, radius * 0.24, 0.74, -radius * 0.16, P.shrubB, 0, 1, 1.02, 0.78, 1.0);
  f.sphere(radius * 0.34, 0.02, 0.94, 0.02, P.grassGold, 0, 1, 0.85, 1.25, 0.85);
}

// Outdoor cafe table + 3 minimalist black metal chairs (Ford south dining plaza)
function addCafeTableSet(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Round black perforated-metal dining table on pedestal base
  f.cyl(0.32, 0.36, 0.06, 0, 0.02, 0, P.steelDark, 2, 0, 0, 0, 10);
  f.cyl(0.045, 0.052, 0.72, 0, 0.38, 0, P.steelDark, 2, 0, 0, 0, 8);
  f.cyl(0.56, 0.55, 0.045, 0, 0.75, 0, P.steelMid, 2, 0, 0, 0, 12);
  // 3 sleek black metal cafe chairs arranged naturally around the table
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.35;
    const dist = 0.82;
    const cx = Math.sin(a) * dist;
    const cz = Math.cos(a) * dist;
    const cyaw = a + Math.PI;
    const cs = Math.cos(cyaw), sn = Math.sin(cyaw);
    const pt = (lx, ly, lz) => [cx + lx * cs + lz * sn, ly, cz - lx * sn + lz * cs];
    // Seat pan + 4 slender legs + curved backrest
    const [sx, sy, sz] = pt(0, 0.45, 0);
    f.box(0.42, 0.036, 0.40, sx, sy, sz, P.steelDark, 2, 0, cyaw, 0);
    for (const lx of [-0.18, 0.18]) {
      for (const lz of [-0.17, 0.17]) {
        const [px, py, pz] = pt(lx, 0.22, lz);
        f.box(0.032, 0.46, 0.032, px, py, pz, P.steelDark, 2, 0, cyaw, 0);
      }
    }
    const [bx, by, bz] = pt(0, 0.70, -0.19);
    f.box(0.42, 0.34, 0.034, bx, by, bz, P.steelDark, 2, -0.12, cyaw, 0);
  }
}

// Low curved red-brick & Indiana-limestone seat-wall (Owen Hall central lobby path)
function addCurvedBrickSeatWall(sb, gb, gAt, yOff, cx, cz, radius = 9.5, arcSpan = 1.05, segs = 7) {
  for (let i = 0; i < segs; i++) {
    const t0 = -0.5 + i / segs;
    const t1 = -0.5 + (i + 1) / segs;
    const tm = (t0 + t1) * 0.5;
    const a0 = t0 * arcSpan;
    const a1 = t1 * arcSpan;
    const am = tm * arcSpan;
    // Curve concave toward north (-Z, Owen's lobby), convex gently toward south (+Z)
    const x0 = cx + Math.sin(a0) * radius;
    const z0 = cz - radius + Math.cos(a0) * radius;
    const x1 = cx + Math.sin(a1) * radius;
    const z1 = cz - radius + Math.cos(a1) * radius;
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.08;
    const yaw = Math.atan2(-(z1 - z0), x1 - x0);
    const yM = gAt(mx, mz) + yOff;

    const f = makeLocalFrame(sb, gb, mx, yM, mz, yaw);
    // Concrete footing + low red-brick wall + wide Indiana-limestone seat coping (~0.52m high)
    f.box(segLen, 0.28, 0.54, 0, -0.11, 0, P.concreteDark, 4);
    f.box(segLen, 0.39, 0.46, 0, 0.22, 0, P.brick, 1);
    f.box(segLen + 0.03, 0.11, 0.58, 0, 0.465, 0, P.limestoneLight, 3);

    // Subtle limestone end piers at both tips of the curved seat-wall
    if (i === 0 || i === segs - 1) {
      const ex = i === 0 ? x0 : x1;
      const ez = i === 0 ? z0 : z1;
      const ey = gAt(ex, ez) + yOff;
      const ef = makeLocalFrame(sb, gb, ex, ey, ez, am);
      ef.box(0.64, 0.26, 0.64, 0, -0.10, 0, P.concreteDark, 4);
      ef.box(0.58, 0.54, 0.58, 0, 0.30, 0, P.brick, 1);
      ef.box(0.68, 0.12, 0.68, 0, 0.62, 0, P.limestoneLight, 3);
    }
  }
}

// Cary Quadrangle South low red-brick monument knee-wall + carved limestone/bronze plaque
function addCaryMonumentWall(sb, gb, signPlacements, x, y, z, yaw = 0.022) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const w = 6.20;
  // Grounded concrete footing + limestone plinth
  f.box(w + 0.30, 0.34, 0.64, 0, -0.13, 0, P.concreteDark, 4);
  f.box(w + 0.16, 0.20, 0.56, 0, 0.12, 0, P.limestone, 3);
  // Central red-brick monument knee-wall + stepped Indiana-limestone coping
  f.box(w, 0.78, 0.46, 0, 0.61, 0, P.brick, 1);
  f.box(w + 0.18, 0.12, 0.60, 0, 1.05, 0, P.limestoneLight, 3);
  // Slight raised center limestone tablet backing the carved CARY QUADRANGLE plaque
  f.box(3.46, 0.64, 0.52, 0, 0.66, 0, P.limestoneLight, 3);
  f.box(3.26, 0.54, 0.55, 0, 0.66, 0, P.bronze, 2);

  // Flanking low stepped brick & limestone end piers with angled subtle wing returns
  for (const sx of [-w * 0.5 - 0.28, w * 0.5 + 0.28]) {
    f.box(0.68, 0.32, 0.68, sx, -0.12, 0, P.concreteDark, 4);
    f.box(0.64, 0.22, 0.64, sx, 0.13, 0, P.limestone, 3);
    f.box(0.58, 0.94, 0.58, sx, 0.71, 0, P.brick, 1);
    f.box(0.70, 0.12, 0.70, sx, 1.23, 0, P.limestoneLight, 3);
    f.box(0.52, 0.07, 0.52, sx, 1.32, 0, P.limestone, 3);
  }
  // Low angled wing returns curving softly back toward the plaza
  for (const dir of [-1, 1]) {
    f.box(1.25, 0.26, 0.48, dir * (w * 0.5 + 0.98), -0.10, -0.26, P.concreteDark, 4, 0, -dir * 0.34, 0);
    f.box(1.20, 0.52, 0.40, dir * (w * 0.5 + 0.98), 0.28, -0.26, P.brick, 1, 0, -dir * 0.34, 0);
    f.box(1.28, 0.10, 0.50, dir * (w * 0.5 + 0.98), 0.58, -0.26, P.limestoneLight, 3, 0, -dir * 0.34, 0);
  }

  // Neat mulch & trimmed boxwood foundation bed along south face of wall
  f.box(w + 1.1, 0.08, 0.85, 0, 0.03, 0.64, P.mulch, 0);
  for (const sx of [-2.4, -1.7, 1.7, 2.4]) {
    f.sphere(0.28, sx, 0.24, 0.64, sx > 0 ? P.shrubA : P.shrubB, 0, 1, 1.15, 0.78, 0.95);
  }

  // Crisp south-facing (+Z) carved limestone/bronze plaque reading "CARY QUADRANGLE"
  const [px, py, pz] = f.worldPt(0, 0.66, 0.286);
  signPlacements.push({ x: px, y: py, z: pz, w: 3.16, h: 0.48, yaw });
}

// Commercial front-load steel dumpster (dark-blue / dark-green) for Wiley & Tarkington service walls
function addCommercialDumpster(sb, gb, x, y, z, yaw = 0, bodyHex = P.dumpsterGreen) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  const w = 1.92;
  const h = 1.32;
  const d = 1.48;
  // Heavy steel caster skids + main corrugated steel bin
  for (const sx of [-0.72, 0.72]) {
    f.box(0.14, 0.12, d - 0.16, sx, 0.06, 0, P.steelDark, 2);
  }
  f.box(w, h, d, 0, 0.12 + h * 0.5, 0, bodyHex, 2);
  // Top structural rim lip + side fork-lift pockets
  f.box(w + 0.08, 0.08, d + 0.08, 0, 0.12 + h, 0, bodyHex, 2);
  for (const sx of [-w * 0.5 - 0.05, w * 0.5 + 0.05]) {
    f.box(0.10, 0.24, 0.56, sx, 0.62, 0, P.steelDark, 2);
  }
  // Twin slanted black hinged HDPE plastic lids
  for (const sx of [-w * 0.24, w * 0.24]) {
    f.box(w * 0.46, 0.065, d + 0.04, sx, 0.12 + h + 0.08, -0.02, P.trashBlack, 0, 0.09, 0, 0);
  }
}

// Loading / service bay apron + yellow safety bollards + twin commercial dumpsters
function addServiceDumpsterBay(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Heavy brushed-concrete service pad descending below grade
  f.box(5.40, 0.26, 2.85, 0, -0.10, 0, P.concrete, 4);
  f.box(5.48, 0.05, 0.14, 0, 0.045, 1.38, P.curbYellow, 0);
  // 4 steel yellow-painted protective pipe bollards at corners
  for (const bx of [-2.45, 2.45]) {
    for (const bz of [-1.18, 1.18]) {
      f.cyl(0.068, 0.068, 1.05, bx, 0.52, bz, P.curbYellow, 2, 0, 0, 0, 8);
      f.sphere(0.068, bx, 1.05, bz, P.curbYellow, 2, 0);
    }
  }
  // Twin commercial dumpsters (1 dark-green trash, 1 dark-blue recycling)
  const [gx, gy, gz] = f.worldPt(-1.12, 0.03, -0.12);
  const [bx, by, bz] = f.worldPt(1.12, 0.03, -0.12);
  addCommercialDumpster(sb, gb, gx, gy, gz, yaw, P.dumpsterGreen);
  addCommercialDumpster(sb, gb, bx, by, bz, yaw, P.dumpsterBlue);
}

// Low concrete loading dock platform with rubber bumpers & yellow safety stripes
function addLoadingDockBay(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Concrete apron + raised dock platform
  f.box(5.60, 0.24, 3.10, 0, -0.09, 0.35, P.concrete, 4);
  f.box(4.80, 0.54, 1.75, 0, 0.28, -0.35, P.concreteLight, 4);
  f.box(4.86, 0.06, 0.16, 0, 0.56, 0.48, P.curbYellow, 0);
  // Twin heavy black rubber dock bumpers
  for (const bx of [-1.45, 1.45]) {
    f.box(0.32, 0.28, 0.12, bx, 0.38, 0.56, P.tireBlack, 2);
  }
  // Safety yellow guardrails along dock sides + protective corner bollards
  for (const sx of [-2.28, 2.28]) {
    f.cyl(0.032, 0.032, 0.96, sx, 1.02, -1.05, P.steelDark, 2, 0, 0, 0, 6);
    f.cyl(0.032, 0.032, 0.96, sx, 1.02, 0.35, P.steelDark, 2, 0, 0, 0, 6);
    f.box(0.045, 0.045, 1.46, sx, 1.48, -0.35, P.steelDark, 2);
    f.box(0.04, 0.04, 1.44, sx, 1.02, -0.35, P.steelDark, 2);
    f.cyl(0.068, 0.068, 1.02, sx * 1.12, 0.52, 0.96, P.curbYellow, 2, 0, 0, 0, 8);
  }
}

// Neat concrete entry steps with metal handrails + low foundation shrubs (Wiley/Tark east side doors)
function addEntryStoopWithRails(sb, gb, x, y, z, yaw = 0, width = 2.65) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  // Top concrete landing pad (against wall at -Z, descending toward +Z)
  f.box(width, 0.62, 1.35, 0, 0.24, -0.32, P.concreteLight, 4);
  // 3 clean concrete stair risers stepping out toward +Z
  f.box(width, 0.44, 0.36, 0, 0.15, 0.52, P.concrete, 4);
  f.box(width, 0.28, 0.36, 0, 0.07, 0.86, P.concrete, 4);
  f.box(width, 0.16, 0.38, 0, 0.00, 1.20, P.concreteDark, 4);

  // Twin slender black tubular metal handrails flanking the steps
  const railPitch = 0.44;
  for (const sx of [-width * 0.46, width * 0.46]) {
    f.cyl(0.024, 0.024, 0.94, sx, 1.00, -0.78, P.steelDark, 2, 0, 0, 0, 6);
    f.cyl(0.024, 0.024, 0.94, sx, 0.96, 0.26, P.steelDark, 2, 0, 0, 0, 6);
    f.cyl(0.024, 0.024, 0.92, sx, 0.52, 1.22, P.steelDark, 2, 0, 0, 0, 6);
    // Horizontal landing rail + angled stair rail
    f.box(0.042, 0.042, 1.12, sx, 1.44, -0.26, P.steelDark, 2);
    f.box(0.042, 0.042, 1.14, sx, 1.18, 0.76, P.steelDark, 2, railPitch, 0, 0);
  }

  // Low foundation mulch strips & trimmed boxwood shrubs flanking the stoop
  for (const dir of [-1, 1]) {
    f.box(2.10, 0.10, 0.88, dir * (width * 0.5 + 1.18), 0.02, -0.22, P.mulch, 0);
    f.sphere(0.36, dir * (width * 0.5 + 0.62), 0.32, -0.22, P.shrubA, 0, 1, 1.15, 0.82, 0.95);
    f.sphere(0.32, dir * (width * 0.5 + 1.48), 0.28, -0.20, P.shrubB, 0, 1, 1.12, 0.78, 0.92);
  }
}

// Precast concrete parking wheel stop (AREA#470)
function addWheelStop(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  f.box(1.74, 0.13, 0.20, 0, 0.065, 0, P.concreteLight, 4);
  f.box(1.66, 0.03, 0.14, 0, 0.135, 0, P.concrete, 4);
}

function addParkingLotPole(sb, gb, x, y, z, yaw = 0) {
  const f = makeLocalFrame(sb, gb, x, y, z, yaw);
  f.cyl(0.26, 0.30, 0.95, 0, 0.32, 0, P.concrete, 4, 0, 0, 0, 8);
  f.cyl(0.28, 0.28, 0.06, 0, 0.79, 0, P.curbYellow, 0, 0, 0, 0, 8);
  f.box(0.14, 5.75, 0.14, 0, 3.65, 0, P.steelDark, 2);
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

  for (const sx of [-wid * 0.46, wid * 0.46]) {
    for (const sz of [-len * 0.31, len * 0.31]) {
      f.cyl(0.32, 0.32, 0.22, sx, 0.32, sz, P.tireBlack, 2, 0, 0, Math.PI / 2, 10);
      f.cyl(0.19, 0.19, 0.24, sx, 0.32, sz, P.rimSilver, 0, 0, 0, Math.PI / 2, 8);
    }
  }
  f.box(wid - 0.04, 0.18, len + 0.06, 0, 0.28, 0, P.steelDark, 2);
  f.box(wid, bodyH, len, 0, 0.34 + bodyH * 0.5, 0, color, 0);
  const cabBase = 0.34 + bodyH;
  f.box(wid * 0.85, cabH, cabLen, 0, cabBase + cabH * 0.46, cabZ, P.glassTint, 6);
  f.box(wid * 0.87, 0.075, cabLen * 0.94, 0, cabBase + cabH - 0.02, cabZ, color, 0);
  if (isSuv) {
    for (const rx of [-wid * 0.34, wid * 0.34]) {
      f.box(0.05, 0.06, cabLen * 0.76, rx, cabBase + cabH + 0.04, cabZ, P.steelDark, 2);
    }
  }
  for (const sx of [-wid * 0.53, wid * 0.53]) {
    f.box(0.14, 0.10, 0.14, sx, cabBase + 0.08, cabZ + cabLen * 0.42, color, 0);
  }
  for (const sx of [-wid * 0.34, wid * 0.34]) {
    f.glowBox(0.30, 0.12, 0.04, sx, 0.34 + bodyH * 0.55, len * 0.505, P.glowHeadlight);
    f.glowBox(0.32, 0.12, 0.04, sx, 0.34 + bodyH * 0.55, -len * 0.505, P.glowTaillight);
  }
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

  const carySignPlacements = [];
  const citybusSignPlacements = [];

  // ==========================================================================
  // 1. AREA 5: SPACE BETWEEN WILEY HALL (12647701) & TARKINGTON HALL (12647702)
  //    (x = -656..-526, z = -194..-124)
  // ==========================================================================

  // 1A. West Frontage along N Martin Jischke Dr (AREA#602: x=-654..-637, z=-179..-140)
  // Clean open green lawn with uncovered black metal U-loop bike racks on flush concrete pads,
  // pairs of slatted wood/metal campus park benches along the front sidewalk, mulch rings,
  // and classic black Purdue lantern lamps. (No invented gateway piers/sign, shelters, cornhole, or Adirondacks.)
  const westBikePads = [
    [-648.2, -166.5, GRASS_CONTAINED_Y, Math.PI * 0.5, 5, 3, 1],
    [-648.2, -152.2, GRASS_CONTAINED_Y, Math.PI * 0.5, 5, 3, 4],
    [-608.5, -139.0, 0, 0.0, 5, 3, 2],
    [-608.5, -179.0, 0, 0.0, 5, 2, 5],
  ];
  for (const [rx, rz, yOff, ryaw, loops, bikes, seed] of westBikePads) {
    addBikeRackPad(sb, gb, rx, gAt(rx, rz) + yOff, rz, ryaw, loops, bikes, seed);
  }

  // Pairs of slatted wood/metal-frame campus park benches flanking the west front & inner sidewalks
  const wileyTarkBenches = [
    [-651.6, -163.2, GRASS_CONTAINED_Y, -Math.PI * 0.5],
    [-651.6, -155.6, GRASS_CONTAINED_Y, -Math.PI * 0.5],
    [-638.4, -163.0, GRASS_CONTAINED_Y, Math.PI * 0.5],
    [-638.4, -155.8, GRASS_CONTAINED_Y, Math.PI * 0.5],
    [-602.0, -165.5, 0, -Math.PI * 0.5],
    [-602.0, -152.5, 0, -Math.PI * 0.5],
  ];
  for (const [bx, bz, yOff, byaw] of wileyTarkBenches) {
    addCampusBench(sb, gb, bx, gAt(bx, bz) + yOff, bz, byaw);
  }

  // Mulch rings on the open west frontage lawn (clear of diagonal walkways)
  addMulchRing(sb, gb, -644.6, gAt(-644.6, -164.2) + GRASS_CONTAINED_Y, -164.2, 1.32);
  addMulchRing(sb, gb, -644.6, gAt(-644.6, -154.6) + GRASS_CONTAINED_Y, -154.6, 1.32);

  // Classic black Purdue lantern lamps along N Martin Jischke Dr frontage & inner west walkway
  const westLamps = [
    [-652.0, -168.5, GRASS_CONTAINED_Y],
    [-652.0, -150.2, GRASS_CONTAINED_Y],
    [-637.8, -166.8, GRASS_CONTAINED_Y],
    [-637.8, -152.0, GRASS_CONTAINED_Y],
    [-602.0, -172.0, 0],
    [-602.0, -146.0, 0],
  ];
  for (const [lx, lz, yOff] of westLamps) {
    addPurdueLanternLamp(sb, gb, lx, gAt(lx, lz) + yOff, lz, 3.70);
  }
  addSingleTrashBin(sb, gb, -651.6, gAt(-651.6, -159.4) + GRASS_CONTAINED_Y, -159.4, -Math.PI * 0.5);

  // 1B. Central Shared Asphalt Parking & Service Court (AREA#470: x=-599.2..-571.1, z=-190.7..-128.7)
  // Concrete perimeter curbs broken cleanly at both drive lanes (x=-585.5, z=-159.0)
  const lotCurbSegments = [
    [-599.15, -129.4, -598.85, -154.6],
    [-598.70, -163.4, -598.48, -190.2],
    [-571.85, -129.2, -571.55, -154.6],
    [-571.40, -163.4, -571.15, -190.0],
    [-598.48, -190.55, -589.2, -190.45],
    [-581.8, -190.38, -571.15, -190.28],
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
  // Yellow painted drive-lane entry edge markers at lot mouths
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

  // Precast concrete wheel stops at head of stalls along west & east rows (strictly inside curb edge)
  const wheelStopCoords = [
    [-598.10, -136.5, Math.PI * 0.5],
    [-598.06, -142.02, Math.PI * 0.5],
    [-598.02, -147.5, Math.PI * 0.5],
    [-597.88, -163.46, Math.PI * 0.5],
    [-597.80, -171.5, Math.PI * 0.5],
    [-597.72, -179.54, Math.PI * 0.5],
    [-572.65, -138.0, Math.PI * 0.5],
    [-572.52, -152.50, Math.PI * 0.5],
    [-572.36, -168.5, Math.PI * 0.5],
    [-572.24, -179.30, Math.PI * 0.5],
  ];
  for (const [wx, wz, wyaw] of wheelStopCoords) {
    addWheelStop(sb, gb, wx, gAt(wx, wz) + LOT_Y, wz, wyaw);
  }

  // 4 Double-head architectural LED parking lot light poles
  const lotPoles = [
    [-598.4, -155.2, Math.PI * 0.5],
    [-598.2, -162.8, Math.PI * 0.5],
    [-572.2, -155.2, Math.PI * 0.5],
    [-572.0, -162.8, Math.PI * 0.5],
  ];
  for (const [lx, lz, lyaw] of lotPoles) {
    addParkingLotPole(sb, gb, lx, gAt(lx, lz) + LOT_Y, lz, lyaw);
  }

  // 5 Cleanly parked student sedans & SUVs inside 5 verified-EMPTY stalls (zero overlap with parking-lots.js!)
  const parkedCars = [
    { x: -595.95, z: -142.02, yaw: Math.PI * 0.5 + 0.03, color: '#bfa158', suv: false },
    { x: -595.71, z: -163.46, yaw: Math.PI * 0.5 - 0.02, color: '#8a2f36', suv: true },
    { x: -595.53, z: -179.54, yaw: -Math.PI * 0.5 + 0.02, color: '#2b4360', suv: false },
    { x: -574.63, z: -152.50, yaw: -Math.PI * 0.5 - 0.03, color: '#3b5848', suv: true },
    { x: -574.33, z: -179.30, yaw: Math.PI * 0.5 - 0.02, color: '#cdd3d9', suv: false },
  ];
  for (const car of parkedCars) {
    addParkedStudentCar(sb, gb, car.x, gAt(car.x, car.z) + LOT_Y, car.z, car.yaw, car);
  }

  // Loading/service bays & dark-blue/green commercial dumpsters tucked cleanly along:
  // - Wiley's north interior service wall (z ~ -132 & -124.2, strictly clear of AREA#470 & drive aisle)
  // - Tarkington's south interior service wall (z ~ -186 & -194.2, strictly clear of AREA#470 & drive aisle)
  addServiceDumpsterBay(sb, gb, -563.0, gAt(-563.0, -132.2), -132.2, -Math.PI * 0.5);
  addLoadingDockBay(sb, gb, -594.8, gAt(-594.8, -124.2), -124.2, Math.PI);
  addServiceDumpsterBay(sb, gb, -563.0, gAt(-563.0, -186.0), -186.0, -Math.PI * 0.5);
  addLoadingDockBay(sb, gb, -594.8, gAt(-594.8, -194.2), -194.2, 0.0);

  // 1C. East Frontage (Tarkington Dr entry, x = -554..-534, z ~ -159)
  // Authentic yellow-painted concrete curbs flanking the E-W asphalt service driveway (z = -158.9, w = 4.3m)
  const eastDriveCurbs = [
    [-554.8, -161.25, -533.8, -161.18], // North curb along Tarkington lawn edge
    [-554.8, -156.65, -533.8, -156.58], // South curb along Wiley lawn edge
  ];
  for (const [ax, az, bx, bz] of eastDriveCurbs) {
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(-(bz - az), bx - ax);
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    const f = makeLocalFrame(sb, gb, mx, gAt(mx, mz) + LOT_Y, mz, yaw);
    f.box(len, 0.24, 0.24, 0, 0.03, 0, P.curbYellow, 4);
    f.box(len + 0.04, 0.045, 0.26, 0, 0.16, 0, P.curbYellow, 0);
  }
  // Short returned yellow curb flares at Tarkington Dr entry mouth (x = -533.8)
  for (const [fx, fz, dir] of [[-533.8, -161.65, -1], [-533.8, -156.15, 1]]) {
    const ff = makeLocalFrame(sb, gb, fx, gAt(fx, fz) + LOT_Y, fz, 0);
    ff.box(0.24, 0.24, 0.96, 0, 0.03, dir * 0.20, P.curbYellow, 4);
    ff.box(0.26, 0.045, 0.98, 0, 0.16, dir * 0.20, P.curbYellow, 0);
  }

  // Neat concrete entry steps with metal handrails + low foundation shrubs at facing east-wing side doors
  // Tarkington east wing south wall is at z = -170.35 (facing +Z south)
  addEntryStoopWithRails(sb, gb, -548.0, gAt(-548.0, -169.35), -169.35, 0.0, 2.65);
  // Wiley east wing north wall is at z = -147.85 (facing -Z north)
  addEntryStoopWithRails(sb, gb, -548.0, gAt(-548.0, -148.85), -148.85, Math.PI, 2.65);

  // Pole-mounted streetlamp at the Tarkington Dr service driveway entry (open grass lawns preserved)
  addPurdueLanternLamp(sb, gb, -535.6, gAt(-535.6, -162.4), -162.4, 4.10);

  // ==========================================================================
  // 2. AREA 6: NORTH OF WEST STADIUM AVENUE (x = -632..+115, z = -338..-311)
  // ==========================================================================

  // 2A. OWEN HALL (x = -625..-545, z = -338..-318)
  // Open green grass lawn along W Stadium Ave (no sidewalk-edge knee-wall!), black fluted Purdue
  // lantern streetlamps on concrete bases, yellow curb fire hydrant, and low curved red-brick &
  // Indiana-limestone seat-wall tucked back along Owen's central lobby path (clear of sidewalks & walls).
  const owenLamps = [
    [-622.0, -322.6, GRASS_CONTAINED_Y],
    [-598.0, -322.6, GRASS_CONTAINED_Y],
    [-572.0, -322.6, GRASS_CONTAINED_Y],
    [-548.0, -322.6, GRASS_CONTAINED_Y],
  ];
  for (const [lx, lz, yOff] of owenLamps) {
    addPurdueLanternLamp(sb, gb, lx, gAt(lx, lz) + yOff, lz, 3.90);
  }
  // Yellow municipal fire hydrant near W Stadium Ave north curb
  addFireHydrant(sb, gb, -612.5, gAt(-612.5, -319.6) + SIDEWALK_Y, -319.6, 0.0);
  // Low curved red-brick & Indiana-limestone seat-wall tucked back at Owen's central lobby path (x=-585, z=-336.0)
  addCurvedBrickSeatWall(sb, gb, gAt, GRASS_CONTAINED_Y, -585.0, -335.4, 9.2, 1.05, 7);

  // 2B. FORD DINING COURT (x = -540..-452, z = -336..-316)
  // Sloped green grass lawn bordered cleanly along W Stadium Ave / Steven Beering Dr corner sidewalk
  // by a low black 2-rail post-and-rod fence (~0.68m tall), uncovered black bike racks, round concrete
  // planters & outdoor cafe tables near Ford's south dining plaza, black fluted Purdue lanterns,
  // and a CityBus blue/gold route sign pole near Steven Beering Dr (NO glass shelter!).
  addTwoRailFencePolyline(sb, gb, gAt, GRASS_CONTAINED_Y, [
    [-534.0, -322.2],
    [-518.0, -322.2],
    [-501.5, -322.2],
  ]);
  addTwoRailFencePolyline(sb, gb, gAt, GRASS_CONTAINED_Y, [
    [-495.5, -322.2],
    [-482.0, -322.2],
    [-468.5, -322.0],
    [-466.0, -324.2],
    [-466.0, -326.6],
  ]);
  addTwoRailFencePolyline(sb, gb, gAt, GRASS_CONTAINED_Y, [
    [-466.2, -333.5],
    [-466.2, -344.8],
  ]);

  // Uncovered black metal U-loop bike racks near Ford's west & south approaches
  addBikeRackPad(sb, gb, -506.2, gAt(-506.2, -326.5) + GRASS_CONTAINED_Y, -326.5, 0.0, 5, 3, 1, 2.05);
  addBikeRackPad(sb, gb, -472.2, gAt(-472.2, -324.5) + GRASS_CONTAINED_Y, -324.5, 0.08, 4, 2, 3, 2.00);

  // Round concrete planters & outdoor cafe tables near Ford's south dining plaza
  const fordPlanters = [
    [-493.2, -333.8, 0.72],
    [-487.8, -328.8, 0.70],
    [-479.8, -330.2, 0.72],
  ];
  for (const [px, pz, pr] of fordPlanters) {
    addRoundConcretePlanter(sb, gb, px, gAt(px, pz) + GRASS_CONTAINED_Y, pz, pr);
  }
  const fordCafeTables = [
    [-490.0, -332.5, 0.25],
    [-485.8, -331.0, 1.15],
    [-482.2, -333.6, 2.10],
  ];
  for (const [tx, tz, tyaw] of fordCafeTables) {
    addCafeTableSet(sb, gb, tx, gAt(tx, tz) + GRASS_CONTAINED_Y, tz, tyaw);
  }

  // Black fluted Purdue lantern streetlamps along Ford Dining Court frontage
  const fordLamps = [
    [-524.0, -322.6, GRASS_CONTAINED_Y],
    [-501.0, -322.6, GRASS_CONTAINED_Y],
    [-482.0, -322.0, GRASS_CONTAINED_Y],
    [-466.5, -321.5, SIDEWALK_Y],
  ];
  for (const [lx, lz, yOff] of fordLamps) {
    addPurdueLanternLamp(sb, gb, lx, gAt(lx, lz) + yOff, lz, 3.90);
  }

  // CityBus blue/gold route sign pole near Steven Beering Dr (curb/sidewalk edge, NO glass shelter!)
  addCityBusSignPole(sb, gb, citybusSignPlacements, -462.2, gAt(-462.2, -319.5) + SIDEWALK_Y, -319.5, 0.0);
  addSingleTrashBin(sb, gb, -463.4, gAt(-463.4, -319.8) + SIDEWALK_Y, -319.8, 0.0);

  // 2C. CARY QUADRANGLE SOUTH (x = -425..-250, z = -332..-317)
  // Open green grass lawn strip along the curb (NO continuous sidewalk knee-wall, NO glass shelter!),
  // black fluted Purdue lantern streetlamps, green utility transformer boxes tucked on the east lawn,
  // and set back behind the front lawn at the central curved entry plaza (x=-352.5, z=-331.2) a low
  // red-brick knee-wall with Indiana-limestone coping & carved "CARY QUADRANGLE" plaque.
  const caryLamps = [
    [-426.0, -320.8, GRASS_CONTAINED_Y],
    [-402.0, -320.4, GRASS_CONTAINED_Y],
    [-379.0, -319.9, GRASS_CONTAINED_Y],
    [-358.5, -319.4, GRASS_CONTAINED_Y],
    [-346.5, -319.1, GRASS_CONTAINED_Y],
    [-322.0, -318.6, GRASS_CONTAINED_Y],
    [-296.0, -318.0, GRASS_CONTAINED_Y],
    [-270.0, -317.4, GRASS_CONTAINED_Y],
  ];
  for (const [lx, lz, yOff] of caryLamps) {
    addPurdueLanternLamp(sb, gb, lx, gAt(lx, lz) + yOff, lz, 3.90);
  }

  // Green pad-mounted utility transformer boxes tucked neatly on Cary South's east lawn
  addUtilityTransformerBox(sb, gb, -264.0, gAt(-264.0, -325.2) + GRASS_CONTAINED_Y, -325.2, 0.022, 1.52, 1.26, 1.28);
  addUtilityTransformerBox(sb, gb, -260.4, gAt(-260.4, -325.8) + GRASS_CONTAINED_Y, -325.8, 0.022, 1.18, 1.06, 1.08);

  // Set-back low red-brick knee-wall + Indiana-limestone coping + carved "CARY QUADRANGLE" plaque
  // Positioned cleanly in AREA#771 at (x=-352.5, z=-331.2), clear of both front & inner sidewalks
  // and on axis with Cary South's central Collegiate Gothic arched entry portal.
  addCaryMonumentWall(sb, gb, carySignPlacements, -352.5, gAt(-352.5, -331.2) + GRASS_CONTAINED_Y, -331.2, 0.022);

  // 2D. LAMBERT FIELDHOUSE / MACKEY ARENA FRONTAGE (x = -235..-80, z = -328..-315)
  // Wide concrete entry walkway/plaza flanked by low rectangular Indiana-limestone/concrete benches,
  // uncovered black bike racks, black fluted Purdue lantern lamps, and near Northwestern Ave
  // (x ~ -40..-10) a CityBus sign pole + black trash receptacle.
  const lambertBenches = [
    [-187.4, -321.2, GRASS_CONTAINED_Y, Math.PI * 0.5],
    [-177.6, -321.2, GRASS_CONTAINED_Y, -Math.PI * 0.5],
    [-187.4, -327.6, GRASS_CONTAINED_Y, Math.PI * 0.5],
    [-177.6, -327.6, GRASS_CONTAINED_Y, -Math.PI * 0.5],
    [-214.0, -317.8, GRASS_CONTAINED_Y, 0.02],
    [-150.0, -317.2, GRASS_CONTAINED_Y, 0.02],
    [-104.0, -320.2, GRASS_CONTAINED_Y, 0.02],
  ];
  for (const [bx, bz, yOff, byaw] of lambertBenches) {
    addLimestoneSlabBench(sb, gb, bx, gAt(bx, bz) + yOff, bz, byaw, 2.15);
  }

  // Uncovered black metal U-loop bike racks along Lambert/Mackey frontage
  addBikeRackPad(sb, gb, -195.0, gAt(-195.0, -319.4) + GRASS_CONTAINED_Y, -319.4, 0.02, 4, 2, 2, 1.95);
  addBikeRackPad(sb, gb, -170.5, gAt(-170.5, -318.8) + GRASS_CONTAINED_Y, -318.8, 0.02, 5, 3, 5, 1.95);

  // Black fluted Purdue lantern streetlamps along Lambert / Mackey frontage
  const lambertLamps = [
    [-226.0, -316.8, GRASS_CONTAINED_Y],
    [-200.0, -315.8, GRASS_CONTAINED_Y],
    [-174.0, -315.5, GRASS_CONTAINED_Y],
    [-146.0, -316.2, GRASS_CONTAINED_Y],
    [-112.0, -317.8, GRASS_CONTAINED_Y],
    [-88.0, -318.2, GRASS_CONTAINED_Y],
  ];
  for (const [lx, lz, yOff] of lambertLamps) {
    addPurdueLanternLamp(sb, gb, lx, gAt(lx, lz) + yOff, lz, 3.90);
  }

  // Near Northwestern Ave (x ~ -40..-10): CityBus blue/gold sign pole + black trash receptacle
  // Placed cleanly on north sidewalk verge at (-10.5, -314.2), clear of both Northwestern & Stadium lanes
  addCityBusSignPole(sb, gb, citybusSignPlacements, -10.5, gAt(-10.5, -314.2) + SIDEWALK_Y, -314.2, 0.02);
  addSingleTrashBin(sb, gb, -9.2, gAt(-9.2, -314.2) + SIDEWALK_Y, -314.2, 0.02);

  // 2E. EAST OF NORTHWESTERN AVE (x = +32..+115, z = -322..-311)
  // Transition cleanly from campus Purdue lanterns to modern tall steel cobra-head streetlights
  // along the off-campus retail / Circle K frontage (NO Purdue globe lamps east of Northwestern!).
  const cobraHeadPoles = [
    [34.0, -312.2, SIDEWALK_Y, 0.01],
    [58.5, -312.0, SIDEWALK_Y, 0.01],
    [79.5, -311.8, SIDEWALK_Y, 0.01],
    [102.0, -311.6, SIDEWALK_Y, 0.0],
    [115.0, -311.5, SIDEWALK_Y, 0.0],
  ];
  for (const [lx, lz, yOff, lyaw] of cobraHeadPoles) {
    addCobraHeadStreetlight(sb, gb, lx, gAt(lx, lz) + yOff, lz, lyaw, 7.6);
  }
  // Minimal off-campus storefront bike rack & black trash bins (clear of building doors)
  addBikeRackPad(sb, gb, 38.6, gAt(38.6, -316.2) + SIDEWALK_Y, -316.2, 0.02, 3, 2, 6, 1.55);
  addSingleTrashBin(sb, gb, 41.4, gAt(41.4, -315.8) + SIDEWALK_Y, -315.8, 0.02);
  addSingleTrashBin(sb, gb, 64.5, gAt(64.5, -315.6) + SIDEWALK_Y, -315.6, 0.02);

  // ==========================================================================
  // MERGE INTO 1 STATIC FINISH MESH + 1 EMISSIVE GLOW MESH + 2 CANVAS SIGNS
  // ==========================================================================
  const root = new T.Group();
  root.name = 'Wiley-Tarkington & North Stadium Ave';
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

  // Sign 1: Carved Indiana-limestone & bronze "CARY QUADRANGLE" monument plaque
  const carySign = createCanvasSignMesh(
    'cary-quadrangle-plaque',
    1024,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#2a221b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d5c7ab';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.strokeStyle = '#9a865b';
      ctx.lineWidth = 3;
      ctx.strokeRect(26, 26, w - 52, h - 52);

      ctx.fillStyle = '#efe5cf';
      ctx.font = '700 66px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CARY QUADRANGLE', w * 0.5, h * 0.44, w * 0.88);

      ctx.fillStyle = '#cfb16a';
      ctx.font = '600 26px Georgia, serif';
      ctx.fillText('PURDUE UNIVERSITY  ·  EST. 1928', w * 0.5, h * 0.77, w * 0.86);
    },
    carySignPlacements,
    { emissive: '#fff0cc', emissiveIntensity: 0.08 }
  );
  if (carySign) {
    root.add(carySign.mesh);
    disposables.push(carySign.geo, carySign.mat, carySign.tex);
  }

  // Sign 2: CityBus Blue & Gold Route Sign Pole Plates (Ford/Steven Beering Dr & Northwestern Ave)
  const citybusSign = createCanvasSignMesh(
    'stadium-ave-citybus-signs',
    256,
    340,
    (ctx, w, h) => {
      ctx.fillStyle = '#1a4f8b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f2f0e8';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      // Gold header banner
      ctx.fillStyle = '#e0be6e';
      ctx.fillRect(16, 16, w - 32, 74);
      ctx.fillStyle = '#142236';
      ctx.font = '800 38px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CityBus', w * 0.5, 54);

      // Bus icon silhouette
      ctx.fillStyle = '#f7f5ee';
      ctx.fillRect(72, 114, 112, 82);
      ctx.fillStyle = '#1a4f8b';
      ctx.fillRect(82, 126, 92, 34);
      ctx.fillStyle = '#e0be6e';
      ctx.fillRect(82, 170, 22, 14);
      ctx.fillRect(152, 170, 22, 14);

      // Route label
      ctx.fillStyle = '#f7f5ee';
      ctx.font = '700 28px system-ui, -apple-system, sans-serif';
      ctx.fillText('BUS STOP', w * 0.5, 240);
      ctx.fillStyle = '#e0be6e';
      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      ctx.fillText('1B · 4B · 15', w * 0.5, 286);
    },
    citybusSignPlacements,
    { emissive: '#e6f0ff', emissiveIntensity: 0.14 }
  );
  if (citybusSign) {
    root.add(citybusSign.mesh);
    disposables.push(citybusSign.geo, citybusSign.mat, citybusSign.tex);
  }

  root.matrixAutoUpdate = false;
  root.updateMatrix();
  scene.add(root);

  const zoneAnchors = [
    [-586, -160],
    [-555, -324],
    [-320, -322],
    [45, -316],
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
    if (carySign) carySign.mat.emissiveIntensity = 0.05 + e * 0.28;
    if (citybusSign) citybusSign.mat.emissiveIntensity = 0.08 + e * 0.34;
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
