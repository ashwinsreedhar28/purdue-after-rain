import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Sinninger Pond (Reflection Park) — architectural geometric reflecting pool remodeled
// in 2016–2017 by Rundell Ernstberger Associates & Delta Fountains, nestled 24m SSW of
// the Purdue Bell Tower at (-31.15, 168.85):
// - Circular light-gray rectangular stone-paver courtyard with continuous curved metal trench drain
// - Truncated equilateral-triangular dark-mirror reflecting pool with charcoal walls & smooth coping
// - Three stepped cast-stone corner spillway piers with Sheer Descent glass waterfall sheets & amber LEDs
// - Three convex crescent split-face Indiana-limestone planter beds filled with upright green irises
// - Curved split-face limestone perimeter seat walls, fluted black bollards & memorial plaques
export const SINNINGER_CENTER = { x: -31.15, z: 168.85 };

export const sinningerPondLandmark = [
  'Sinninger Pond',
  'Sinninger Pond',
  SINNINGER_CENTER.x,
  SINNINGER_CENTER.z,
  [-21.5, 174.2, -0.04],
  'Reflecting Pool · Reflection Park',
  [-24.2, 171.8],
  [SINNINGER_CENTER.x, SINNINGER_CENTER.z],
];

// Detects the raw 6-vertex OSM `water` polygon at Sinninger Pond so world.js skips
// rendering the flat teal polygon underneath our sculpted reflecting pool basin.
export function isSinningerPondRing(ring) {
  if (!ring || ring.length < 3 || ring.length > 12) return false;
  let sx = 0, sz = 0;
  for (let i = 0; i < ring.length; i++) {
    sx += ring[i][0];
    sz += ring[i][1];
  }
  const cx = sx / ring.length, cz = sz / ring.length;
  return Math.hypot(cx - SINNINGER_CENTER.x, cz - SINNINGER_CENTER.z) < 8.5;
}

function hash(n) {
  return ((Math.imul((n | 0) ^ 0x9e3779b9, 1597334677) >>> 0) % 8191) / 8190;
}

function addColoredPart(parts, source, color, finish = 0) {
  const geo = source.index ? source.toNonIndexed() : source;
  if (geo !== source) source.dispose();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const c = new T.Color(color);
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setAttribute('finish', new T.BufferAttribute(new Uint8Array(count).fill(finish), 1));
  parts.push(geo);
}

// Low-poly natural perimeter accent boulder tucked in outer mulch beds behind the seat walls.
function makeAccentBoulder(rx, ry, rz, seed, toneHex) {
  const raw = new T.IcosahedronGeometry(1, 1);
  const geo = raw.index ? raw.toNonIndexed() : raw;
  if (geo !== raw) raw.dispose();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const pos = geo.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const base = new T.Color(toneHex);
  const shade = new T.Color('#6b6358');
  const light = new T.Color('#cfc7b8');
  const c = new T.Color();
  const s1 = seed * 1.37, s2 = seed * 2.13;
  for (let i = 0; i < count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const warp = 1
      + 0.14 * Math.sin(x * 3.1 + s1) * Math.cos(z * 2.6 + s2)
      + 0.09 * Math.sin(y * 3.9 - s1);
    const yFlat = y < 0 ? y * 0.62 : y;
    x *= rx * warp;
    y = yFlat * ry * warp;
    z *= rz * warp;
    pos.setXYZ(i, x, y, z);
    c.copy(base);
    if (y < 0) c.lerp(shade, 0.35);
    if (y > ry * 0.25) c.lerp(light, 0.16);
    c.toArray(colors, i * 3);
  }
  geo.computeVertexNormals();
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setAttribute('finish', new T.BufferAttribute(new Uint8Array(count).fill(4), 1));
  return geo;
}

// Upright sword-shaped green iris / sweet-flag leaf blade for the 3 crescent planter beds.
function addIrisBlade(parts, x, y, z, yaw, lean, height, width, colorHex) {
  const dx = Math.cos(yaw), dz = Math.sin(yaw);
  const px = -dz * width * 0.5, pz = dx * width * 0.5;
  const midX = dx * height * lean * 0.36, midZ = dz * height * lean * 0.36;
  const tipX = dx * height * lean, tipZ = dz * height * lean;
  const mw = 0.72;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([
    // Lower quad (double-sided so crisp from all angles)
    x - px, y, z - pz,
    x + px, y, z + pz,
    x + midX + px * mw, y + height * 0.56, z + midZ + pz * mw,
    x - px, y, z - pz,
    x + midX + px * mw, y + height * 0.56, z + midZ + pz * mw,
    x + midX - px * mw, y + height * 0.56, z + midZ - pz * mw,
    // Upper tapered sword tip
    x + midX - px * mw, y + height * 0.56, z + midZ - pz * mw,
    x + midX + px * mw, y + height * 0.56, z + midZ + pz * mw,
    x + tipX, y + height, z + tipZ,
    // Back face
    x + px, y, z + pz,
    x - px, y, z - pz,
    x + midX - px * mw, y + height * 0.56, z + midZ - pz * mw,
    x + px, y, z + pz,
    x + midX - px * mw, y + height * 0.56, z + midZ - pz * mw,
    x + midX + px * mw, y + height * 0.56, z + midZ + pz * mw,
    x + midX + px * mw, y + height * 0.56, z + midZ + pz * mw,
    x + midX - px * mw, y + height * 0.56, z + midZ - pz * mw,
    x + tipX, y + height, z + tipZ,
  ], 3));
  geo.computeVertexNormals();
  addColoredPart(parts, geo, colorHex, 0);
}

// Sleek black cast-iron Reflection Park bench (matching the outer courtyard perimeter bench).
function addCourtyardBench(parts, x, y, z, yaw) {
  const iron = '#22272b';
  const slat = '#2b3136';
  const put = (geo, color) => {
    geo.rotateY(yaw).translate(x, y, z);
    addColoredPart(parts, geo, color, 0);
  };
  for (const sx of [-0.78, 0.78]) {
    put(new T.BoxGeometry(0.07, 0.44, 0.44).translate(sx, 0.22, 0), iron);
    put(new T.BoxGeometry(0.06, 0.44, 0.06).rotateX(-0.16).translate(sx, 0.65, -0.22), iron);
    put(new T.BoxGeometry(0.055, 0.045, 0.42).translate(sx, 0.59, -0.02), iron);
  }
  for (let i = 0; i < 4; i++) {
    put(new T.BoxGeometry(1.86, 0.036, 0.088).translate(0, 0.44, -0.16 + i * 0.108), slat);
  }
  for (let i = 0; i < 3; i++) {
    put(new T.BoxGeometry(1.86, 0.072, 0.032).rotateX(-0.16).translate(0, 0.60 + i * 0.115, -0.22 - i * 0.018), slat);
  }
}

// Fluted matte-black cast-iron bollard path light (matching real Reflection Park bollards).
function addFlutedBollard(parts, x, y, z) {
  const iron = '#1f2428';
  addColoredPart(parts, new T.CylinderGeometry(0.105, 0.125, 0.10, 8).translate(x, y + 0.05, z), iron, 0);
  addColoredPart(parts, new T.CylinderGeometry(0.082, 0.092, 0.56, 8).translate(x, y + 0.38, z), iron, 0);
  addColoredPart(parts, new T.CylinderGeometry(0.095, 0.095, 0.04, 8).translate(x, y + 0.68, z), iron, 0);
  addColoredPart(parts, new T.CylinderGeometry(0.074, 0.074, 0.12, 8).translate(x, y + 0.76, z), '#f0cc7e', 5);
  addColoredPart(parts, new T.ConeGeometry(0.115, 0.08, 8).translate(x, y + 0.86, z), iron, 0);
  addColoredPart(parts, new T.SphereGeometry(0.032, 6, 4).translate(x, y + 0.91, z), iron, 0);
}

// Procedural 512x512 top-down circular courtyard plaza texture:
// - Running-bond light cool-gray rectangular bluestone/concrete unit pavers
// - Continuous curved slotted metal trench drain channel around the outer perimeter
// - Warm concrete border collar outside the drain
function plazaPaverTexture(plazaRadius) {
  if (typeof document === 'undefined') {
    const tex = new T.DataTexture(new Uint8Array([174, 180, 182, 255]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5, cy = size * 0.5;
  const pxPerMeter = (size * 0.5) / plazaRadius;

  // Base grout / joint mortar tone
  ctx.fillStyle = '#8b9295';
  ctx.fillRect(0, 0, size, size);

  // Running-bond rectangular cool-gray unit pavers (~0.62m x 0.34m)
  const pw = Math.round(0.62 * pxPerMeter);
  const ph = Math.round(0.34 * pxPerMeter);
  const tones = ['#b5bcbe', '#aeb6b9', '#bcc3c5', '#a7afb2', '#b9c0c2', '#b0b8ba'];
  let idx = 0;
  for (let row = 0; row * ph < size + ph; row++) {
    const y0 = row * ph;
    const xShift = (row % 2) * Math.round(pw * 0.5);
    for (let col = -1; col * pw < size + pw; col++) {
      const x0 = col * pw + xShift;
      const t = tones[Math.floor(hash(++idx * 17 + row * 31) * tones.length)];
      ctx.fillStyle = t;
      ctx.fillRect(x0 + 1, y0 + 1, pw - 2, ph - 2);
      // Subtle weathered tonal streak on each paver
      ctx.fillStyle = (idx % 3 === 0) ? 'rgba(255,255,255,0.05)' : 'rgba(50,58,64,0.04)';
      ctx.fillRect(x0 + 1, y0 + 1, pw - 2, Math.max(2, (ph - 2) * 0.45));
    }
  }

  // Subtle warm concrete collar framing the perimeter trench drain
  const rInnerCollar = 6.96 * pxPerMeter;
  const rDrainIn = 7.12 * pxPerMeter;
  const rDrainOut = 7.36 * pxPerMeter;
  const rOuterCollar = 7.62 * pxPerMeter;

  ctx.beginPath();
  ctx.arc(cx, cy, (rInnerCollar + rOuterCollar) * 0.5, 0, Math.PI * 2);
  ctx.lineWidth = rOuterCollar - rInnerCollar;
  ctx.strokeStyle = '#bcb9b0';
  ctx.stroke();

  // Continuous curved brushed-metal trench drain channel
  ctx.beginPath();
  ctx.arc(cx, cy, (rDrainIn + rDrainOut) * 0.5, 0, Math.PI * 2);
  ctx.lineWidth = rDrainOut - rDrainIn;
  ctx.strokeStyle = '#53585c';
  ctx.stroke();

  // Radial metal grate slats around the full 360-degree trench drain
  ctx.strokeStyle = '#8b9094';
  ctx.lineWidth = 1.6;
  const grateCount = 144;
  for (let i = 0; i < grateCount; i++) {
    const a = (i / grateCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (rDrainIn + 0.5), cy + Math.sin(a) * (rDrainIn + 0.5));
    ctx.lineTo(cx + Math.cos(a) * (rDrainOut - 0.5), cy + Math.sin(a) * (rDrainOut - 0.5));
    ctx.stroke();
  }

  // Crisp inner & outer metal drain rail edges
  for (const rEdge of [rDrainIn, rDrainOut]) {
    ctx.beginPath();
    ctx.arc(cx, cy, rEdge, 0, Math.PI * 2);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#3c4044';
    ctx.stroke();
  }

  // Outer perimeter stone/mulch transition edge
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.5 - 2, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#97958d';
  ctx.stroke();

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function softDropTexture() {
  if (typeof document === 'undefined') {
    const tex = new T.DataTexture(new Uint8Array([255, 255, 255, 220]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.5, 'rgba(225,242,252,0.52)');
  g.addColorStop(1, 'rgba(205,232,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function combinedPlaqueTexture() {
  if (typeof document === 'undefined') {
    const tex = new T.DataTexture(new Uint8Array([92, 78, 56, 255]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  // Top half (v: 0.5..1.0): Inset cast-stone Class Gift plaque on SE spillway pier
  ctx.fillStyle = '#85827a';
  ctx.fillRect(0, 0, 384, 192);
  ctx.strokeStyle = '#b7b3a9';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 364, 172);
  ctx.strokeStyle = '#65625b';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 348, 156);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eceae4';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('GIFT OF THE', 192, 74);
  ctx.fillStyle = '#dad7d0';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('PURDUE ALUMNI · CLASS GIFT', 192, 126);

  // Bottom half (v: 0.0..0.5): Original bronze James D. Sinninger memorial plaque
  ctx.fillStyle = '#2d241c';
  ctx.fillRect(0, 192, 384, 192);
  ctx.strokeStyle = '#c8a869';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 202, 364, 172);
  ctx.strokeStyle = '#8b7042';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 210, 348, 156);
  ctx.fillStyle = '#e7cf98';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('SINNINGER POND', 192, 266);
  ctx.fillStyle = '#d4bc88';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('JAMES D. SINNINGER · REFLECTION PARK', 192, 318);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function buildSinningerPond(scene, world, finishMaterial) {
  const cx = SINNINGER_CENTER.x;
  const cz = SINNINGER_CENTER.z;
  const baseY = world.ground(cx, cz) + 0.24;

  const group = new T.Group();
  group.name = 'Sinninger Pond';
  group.position.set(cx, baseY, cz);
  scene.add(group);

  // Architectural constants matching real remodeled Sinninger Pond (2016–2017):
  // Equilateral triangle with 3 truncated corners anchored by stepped limestone spillway piers:
  // Corner 0: NE (-58.4 deg, facing Bell Tower / WALC)
  // Corner 1: SE (+61.6 deg, bears Class Gift plaque on outer face)
  // Corner 2: W  (+181.6 deg, matching the OSM polygon's west apex)
  const PLAZA_Y = 0.056;       // Cleanly above park grass (+0.22) and adjacent footways (+0.286)
  const WATER_Y = 0.252;       // High mirror water level ~6.5cm below straight inner coping
  const COPING_TOP_Y = 0.318;  // Smooth light-gray coping along the 3 straight sides
  const R_IN = 3.00;           // Radial distance to inner spillway face
  const W_IN = 0.78;           // Half-width of each truncated corner notch (1.56m total)
  const PLAZA_RADIUS = 7.72;
  const CORNER_ANGLES = [-1.02, -1.02 + (Math.PI * 2) / 3, -1.02 + (Math.PI * 4) / 3];

  // Compute the 6 inner vertices of the truncated equilateral triangle & 3 plunge targets
  const innerVerts = [];
  const plungePts = [];
  for (let k = 0; k < 3; k++) {
    const a = CORNER_ANGLES[k];
    const ux = Math.cos(a), uz = Math.sin(a);
    const tx = -uz, tz = ux;
    // Ordered counter-clockwise in XZ (+angle): left (-t) then right (+t) at each corner
    innerVerts.push([R_IN * ux - W_IN * tx, R_IN * uz - W_IN * tz]);
    innerVerts.push([R_IN * ux + W_IN * tx, R_IN * uz + W_IN * tz]);
    // Waterfall plunge impact center ~0.68m inward from spillway lip
    const rPlunge = R_IN - 0.68;
    plungePts.push(new T.Vector2(rPlunge * ux, rPlunge * uz));
  }

  // 1. Circular Courtyard Paver Deck + Curved Metal Trench Drain (1 draw call, 48 tris!)
  const plazaTex = plazaPaverTexture(PLAZA_RADIUS);
  const plazaGeo = new T.CircleGeometry(PLAZA_RADIUS, 48).rotateX(-Math.PI / 2).translate(0, PLAZA_Y, 0);
  const plazaMat = new T.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.76,
    metalness: 0.06,
  });
  const plazaMesh = new T.Mesh(plazaGeo, plazaMat);
  plazaMesh.name = 'Sinninger Pond courtyard pavers';
  plazaMesh.receiveShadow = true;
  plazaMesh.matrixAutoUpdate = false;
  plazaMesh.updateMatrix();
  group.add(plazaMesh);

  // 2. Batched Architectural Stonework, 3 Spillway Piers, 3 Crescent Iris Beds,
  //    Perimeter Split-Face Limestone Seat Walls, Bollards & Accent Boulders (1 draw call!)
  const parts = [];

  // Subtle dark beveled outer curb skirt below the circular plaza edge so it seats cleanly into terrain
  addColoredPart(
    parts,
    new T.CylinderGeometry(PLAZA_RADIUS + 0.04, PLAZA_RADIUS + 0.22, 0.14, 48, 1, true).translate(0, PLAZA_Y - 0.07, 0),
    '#8c8a82',
    4,
  );

  // Three paved radial entry connector aprons bridging cleanly through the perimeter seat-wall openings
  const entryAngles = [-0.84, 1.59, 3.10]; // NE (Bell Tower/WALC), South (Memorial Mall), West path
  for (const ea of entryAngles) {
    const ux = Math.cos(ea), uz = Math.sin(ea);
    const apron = new T.BoxGeometry(2.45, 0.06, 2.75)
      .rotateY(-ea + Math.PI * 0.5)
      .translate(ux * (PLAZA_RADIUS + 0.92), PLAZA_Y - 0.032, uz * (PLAZA_RADIUS + 0.92));
    addColoredPart(parts, apron, '#aeb5b8', 4);
  }

  // Submerged dark charcoal-black reflecting-pool basin floor (creates deep mirror reflections!)
  const basinShape = new T.Shape();
  for (let i = 0; i < 6; i++) {
    const [vx, vz] = innerVerts[i];
    if (i === 0) basinShape.moveTo(vx, -vz);
    else basinShape.lineTo(vx, -vz);
  }
  basinShape.closePath();
  addColoredPart(
    parts,
    new T.ShapeGeometry(basinShape).rotateX(-Math.PI / 2).translate(0, PLAZA_Y + 0.02, 0),
    '#121619',
    0,
  );

  // Three straight dark charcoal inner walls, smooth precast coping strips, and
  // convex crescent split-face Indiana-limestone iris planter beds
  const rockTones = ['#c9c5bc', '#beb9af', '#d1cdc4', '#b6b2a8'];
  const irisGreens = ['#4b7d31', '#5c8f3b', '#3f6d28', '#689c43', '#528436'];

  for (let k = 0; k < 3; k++) {
    const pA = innerVerts[2 * k + 1];
    const pB = innerVerts[(2 * ((k + 1) % 3)) % 6];
    const mx = (pA[0] + pB[0]) * 0.5;
    const mz = (pA[1] + pB[1]) * 0.5;
    const edgeDx = pB[0] - pA[0];
    const edgeDz = pB[1] - pA[1];
    const edgeLen = Math.hypot(edgeDx, edgeDz);
    const edgeYaw = Math.atan2(edgeDx, edgeDz);
    // Outward normal pointing from pool center through side midpoint
    const midLen = Math.hypot(mx, mz);
    const nx = mx / midLen, nz = mz / midLen;

    // Dark charcoal vertical inner basin wall (faces water cleanly)
    addColoredPart(
      parts,
      new T.BoxGeometry(0.16, 0.24, edgeLen + 0.08)
        .rotateY(edgeYaw)
        .translate(mx + nx * 0.08, PLAZA_Y + 0.12, mz + nz * 0.08),
      '#1a1f23',
      0,
    );

    // Smooth overhanging light-gray precast coping lip separating water from iris bed
    addColoredPart(
      parts,
      new T.BoxGeometry(0.24, 0.072, edgeLen + 0.16)
        .rotateY(edgeYaw)
        .translate(mx + nx * 0.11, COPING_TOP_Y - 0.036, mz + nz * 0.11),
      '#c8c5be',
      4,
    );

    // Convex crescent outer planter bed geometry (parabolic bow outward to +2.02m from straight edge)
    const bowMax = 2.02;
    const segs = 10;
    const soilPts = [[pA[0] + nx * 0.20, pA[1] + nz * 0.20]];
    const curbPts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const bow = 4 * t * (1 - t) * bowMax;
      const sx = pA[0] + edgeDx * t + nx * (0.20 + bow);
      const sz = pA[1] + edgeDz * t + nz * (0.20 + bow);
      curbPts.push([sx, sz]);
      if (i > 0 && i < segs) soilPts.push([sx, sz]);
    }
    soilPts.push([pB[0] + nx * 0.20, pB[1] + nz * 0.20]);

    // Rich dark soil & lush low foliage base inside the crescent planter
    const soilShape = new T.Shape();
    for (let i = 0; i < soilPts.length; i++) {
      if (i === 0) soilShape.moveTo(soilPts[i][0], -soilPts[i][1]);
      else soilShape.lineTo(soilPts[i][0], -soilPts[i][1]);
    }
    soilShape.closePath();
    addColoredPart(
      parts,
      new T.ShapeGeometry(soilShape).rotateX(-Math.PI / 2).translate(0, PLAZA_Y + 0.17, 0),
      '#2f4724',
      0,
    );

    // Thick rock-faced curved Indiana limestone blocks forming the outer crescent curb
    for (let i = 0; i < segs; i++) {
      const c0 = curbPts[i], c1 = curbPts[i + 1];
      const cxB = (c0[0] + c1[0]) * 0.5;
      const czB = (c0[1] + c1[1]) * 0.5;
      const segDx = c1[0] - c0[0], segDz = c1[1] - c0[1];
      const segLen = Math.hypot(segDx, segDz);
      const segYaw = Math.atan2(segDx, segDz);
      const blockW = 0.36 + (hash(k * 97 + i * 19) - 0.5) * 0.03;
      const blockH = 0.245 + (hash(k * 73 + i * 23) - 0.5) * 0.016;
      const tone = rockTones[(k * 3 + i) % rockTones.length];
      addColoredPart(
        parts,
        new T.BoxGeometry(blockW, blockH, segLen + 0.03)
          .rotateY(segYaw)
          .translate(cxB, PLAZA_Y + blockH * 0.5, czB),
        tone,
        3,
      );
    }

    // Lush dense upright green iris / reed sword blades filling the crescent planter
    // (strictly inside the crescent, zero encroachment into the reflecting pool!)
    const bladeCount = 104;
    for (let b = 0; b < bladeCount; b++) {
      const seed = k * 500 + b * 17 + 11;
      const u = 0.05 + hash(seed) * 0.90;
      const maxOff = 4 * u * (1 - u) * (bowMax - 0.30);
      if (maxOff < 0.10) continue;
      const v = 0.12 + hash(seed + 5) * Math.max(0.04, maxOff - 0.14);
      const bx = pA[0] + edgeDx * u + nx * (0.26 + v);
      const bz = pA[1] + edgeDz * u + nz * (0.26 + v);
      const yaw = hash(seed + 9) * Math.PI * 2;
      const lean = 0.14 + hash(seed + 13) * 0.28;
      const centerBoost = 0.78 + 0.32 * Math.sin(u * Math.PI);
      const h = (0.48 + hash(seed + 21) * 0.42) * centerBoost;
      const w = 0.072 + hash(seed + 29) * 0.036;
      addIrisBlade(parts, bx, PLAZA_Y + 0.16, bz, yaw, lean, h, w, irisGreens[(b + k) % irisGreens.length]);
    }
  }

  // Three Monumental Stepped Cast-Stone Corner Spillway Weir Blocks (`Sheer Descent` Water Bars)
  const ledColor = '#ffbe4a';
  let sePlaquePos = null;
  let sePlaqueYaw = 0;

  for (let k = 0; k < 3; k++) {
    const a = CORNER_ANGLES[k];
    const ux = Math.cos(a), uz = Math.sin(a); // outward radial
    const tx = -uz, tz = ux;
    // Align local +Z along outward radial u_k, local -Z facing inward toward pool center
    const pierYaw = Math.atan2(ux, uz);
    const pierR = R_IN + 0.52;
    const px = ux * pierR, pz = uz * pierR;
    const putPier = (geo, color, finish = 3) => {
      geo.rotateY(pierYaw).translate(px, PLAZA_Y, pz);
      addColoredPart(parts, geo, color, finish);
    };

    // Submerged dark charcoal plinth lip right at water edge
    putPier(new T.BoxGeometry(1.62, 0.22, 0.22).translate(0, 0.11, -0.56), '#1a1f23', 0);

    // Lower cast-stone base course (y = 0..0.28 above plaza)
    putPier(new T.BoxGeometry(1.58, 0.28, 1.12).translate(0, 0.14, 0.02), '#c5c0b5', 3);

    // Middle weir course (y = 0.28..0.41): left & right cheek piers + solid recessed back wall
    // creating the authentic horizontal recessed Sheer Descent waterfall slot!
    putPier(new T.BoxGeometry(0.35, 0.13, 1.12).translate(-0.615, 0.345, 0.02), '#c9c4b9', 3);
    putPier(new T.BoxGeometry(0.35, 0.13, 1.12).translate(0.615, 0.345, 0.02), '#c9c4b9', 3);
    putPier(new T.BoxGeometry(0.90, 0.13, 0.78).translate(0, 0.345, 0.19), '#bdb8ad', 3);
    // Recessed dark stainless Sheer Descent slot channel inside the niche
    putPier(new T.BoxGeometry(0.88, 0.06, 0.34).translate(0, 0.35, -0.36), '#20262a', 0);

    // Recessed waterproof warm amber-gold linear LED light bar directly beneath the weir lip
    putPier(new T.BoxGeometry(0.84, 0.045, 0.07).translate(0, 0.242, -0.525), ledColor, 5);

    // Thick overhanging chamfered monolithic capstone slab (bench height ~0.56m above pavers)
    putPier(new T.BoxGeometry(1.68, 0.125, 1.22).translate(0, 0.472, 0.02), '#d3cec3', 4);
    putPier(new T.BoxGeometry(1.60, 0.042, 1.14).translate(0, 0.555, 0.02), '#d8d3c9', 4);

    // Record exact inset plaque position on outer face of SE pier (k === 1, matching real photos)
    if (k === 1) {
      sePlaquePos = [px + ux * 0.595, PLAZA_Y + 0.23, pz + uz * 0.595];
      sePlaqueYaw = pierYaw;
    }
  }

  // Three Curved Split-Face Indiana-Limestone Perimeter Seat / Retaining Walls
  // framing the circular courtyard with wide walkways at NE, South & West
  const wallArcs = [
    [-0.46, 1.24, 9],  // East arc (between NE Bell Tower entry and South entry)
    [1.94, 2.74, 5],   // SW arc (between South entry and West entry)
    [3.46, 5.06, 10],  // NW/North arc (between West entry and NE Bell Tower entry)
  ];
  const wallR = PLAZA_RADIUS + 0.44;
  for (let wIdx = 0; wIdx < wallArcs.length; wIdx++) {
    const [a0, a1, segs] = wallArcs[wIdx];
    const step = (a1 - a0) / segs;
    for (let i = 0; i < segs; i++) {
      const am = a0 + (i + 0.5) * step;
      const segLen = wallR * step + 0.05;
      const wx = Math.cos(am) * wallR, wz = Math.sin(am) * wallR;
      const yaw = Math.atan2(Math.cos(am), Math.sin(am));
      const tone = rockTones[(wIdx * 5 + i) % rockTones.length];
      // Split-face limestone seat wall body
      addColoredPart(
        parts,
        new T.BoxGeometry(segLen, 0.40, 0.50).rotateY(yaw).translate(wx, PLAZA_Y + 0.19, wz),
        tone,
        3,
      );
      // Smooth overhanging honed limestone seat cap
      addColoredPart(
        parts,
        new T.BoxGeometry(segLen + 0.02, 0.075, 0.56).rotateY(yaw).translate(wx, PLAZA_Y + 0.425, wz),
        '#d1cdc4',
        4,
      );
    }
  }

  // Five Matte-Black Fluted Cast-Iron Bollard Path Lights around perimeter planting beds
  const bollardAngles = [-0.52, 0.78, 2.26, 3.68, 4.78];
  for (const ba of bollardAngles) {
    const br = PLAZA_RADIUS + 1.05;
    addFlutedBollard(parts, Math.cos(ba) * br, PLAZA_Y - 0.02, Math.sin(ba) * br);
  }

  // Six Natural Tan/Gray Landscape Accent Boulders tucked in the outer mulch beds behind the seat walls
  const boulderSpecs = [
    [3.92, 9.15, 0.72, 0.44, 0.58, '#b2a694'],
    [4.28, 9.25, 0.80, 0.52, 0.62, '#a89c8a'], // Bears original James D. Sinninger memorial plaque
    [4.62, 9.10, 0.58, 0.36, 0.48, '#b8ad9b'],
    [2.42, 9.15, 0.66, 0.40, 0.52, '#ad9f8d'],
    [0.24, 9.10, 0.62, 0.38, 0.54, '#b5aa98'],
    [0.98, 9.20, 0.56, 0.34, 0.46, '#a59a89'],
  ];
  let plaqueBoulder = null;
  for (let i = 0; i < boulderSpecs.length; i++) {
    const [ba, br, rx, ry, rz, tone] = boulderSpecs[i];
    const bx = Math.cos(ba) * br, bz = Math.sin(ba) * br;
    parts.push(
      makeAccentBoulder(rx, ry, rz, 600 + i * 31, tone)
        .rotateY(ba + 0.6)
        .translate(bx, PLAZA_Y + ry * 0.44, bz),
    );
    if (i === 1) plaqueBoulder = [bx, bz, ba];
  }

  // Sleek black cast-iron park bench nestled on the outer SW perimeter
  addCourtyardBench(parts, -6.15, PLAZA_Y - 0.01, 6.25, -Math.PI * 0.25);

  const masonryGeo = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const masonryMat = finishMaterial || new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const masonryMesh = new T.Mesh(masonryGeo, masonryMat);
  masonryMesh.name = 'Sinninger Pond stonework & plantings';
  masonryMesh.castShadow = true;
  masonryMesh.receiveShadow = true;
  masonryMesh.matrixAutoUpdate = false;
  masonryMesh.updateMatrix();
  group.add(masonryMesh);

  // Merged memorial & class-gift plaques (1 draw call, 1 shared atlas texture!)
  const plaqueTex = combinedPlaqueTexture();
  const classGeo = new T.PlaneGeometry(0.46, 0.22);
  const cUv = classGeo.attributes.uv;
  for (let i = 0; i < cUv.count; i++) cUv.setY(i, 0.5 + cUv.getY(i) * 0.5);
  classGeo.rotateY(sePlaqueYaw).translate(sePlaquePos[0], sePlaquePos[1], sePlaquePos[2]);

  const memGeo = new T.PlaneGeometry(0.56, 0.28);
  const mUv = memGeo.attributes.uv;
  for (let i = 0; i < mUv.count; i++) mUv.setY(i, mUv.getY(i) * 0.5);
  const [pbx, pbz, pba] = plaqueBoulder;
  const memMat4 = new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(-0.56, Math.atan2(-Math.cos(pba), -Math.sin(pba)), 0, 'YXZ'))
    .setPosition(pbx - Math.cos(pba) * 0.68, PLAZA_Y + 0.56, pbz - Math.sin(pba) * 0.68);
  memGeo.applyMatrix4(memMat4);

  const plaqueGeo = mergeGeometries([classGeo, memGeo]);
  classGeo.dispose();
  memGeo.dispose();
  const plaqueMat = new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.48, metalness: 0.36 });
  const plaqueMesh = new T.Mesh(plaqueGeo, plaqueMat);
  plaqueMesh.name = 'Sinninger Pond plaques';
  plaqueMesh.matrixAutoUpdate = false;
  plaqueMesh.updateMatrix();
  group.add(plaqueMesh);

  // 3. Mirror-Like Dark Architectural Reflecting Pool Water Surface (1 draw call)
  // Exact 6-vertex truncated equilateral triangle, subdivided radially into 4 smooth rings
  const perimeterPts = [];
  const edgeSub = 4;
  for (let i = 0; i < 6; i++) {
    const a = innerVerts[i], b = innerVerts[(i + 1) % 6];
    for (let s = 0; s < edgeSub; s++) {
      const f = s / edgeSub;
      perimeterPts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
  }
  const perimN = perimeterPts.length;
  const rings = 4;
  const wPos = [0, WATER_Y, 0];
  const wEdge = [1];
  const wIdx = [];
  for (let r = 1; r <= rings; r++) {
    const frac = r / rings;
    const inward = 1 - frac;
    for (let i = 0; i < perimN; i++) {
      wPos.push(perimeterPts[i][0] * frac, WATER_Y, perimeterPts[i][1] * frac);
      wEdge.push(inward);
    }
  }
  for (let i = 0; i < perimN; i++) {
    const next = (i + 1) % perimN;
    wIdx.push(0, 1 + next, 1 + i);
  }
  for (let r = 1; r < rings; r++) {
    const inStart = 1 + (r - 1) * perimN;
    const outStart = 1 + r * perimN;
    for (let i = 0; i < perimN; i++) {
      const next = (i + 1) % perimN;
      const a = inStart + i, b = inStart + next;
      const c = outStart + i, d = outStart + next;
      wIdx.push(a, b, d, a, d, c);
    }
  }
  const waterGeo = new T.BufferGeometry();
  waterGeo.setAttribute('position', new T.Float32BufferAttribute(wPos, 3));
  waterGeo.setAttribute('edgeDepth', new T.Float32BufferAttribute(wEdge, 1));
  waterGeo.setIndex(wIdx);
  waterGeo.computeVertexNormals();

  const waterUniforms = {
    uTime: { value: 0 },
    uEvening: world.evening || { value: 0.2 },
    uSky: world.groundFX?.wetSky || { value: new T.Color('#6c88a8') },
    uHorizon: world.groundFX?.wetHorizon || { value: new T.Color('#bdd0df') },
    uPlunge0: { value: plungePts[0] },
    uPlunge1: { value: plungePts[1] },
    uPlunge2: { value: plungePts[2] },
    uRunner: (world.fountainRunner ??= { value: new T.Vector4(0, 0, 0, 0) }),
  };
  const waterMat = new T.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: `
      attribute float edgeDepth;
      varying vec3 vWorld;
      varying vec2 vLocal;
      varying float vDepth;
      void main() {
        vLocal = position.xz;
        vDepth = edgeDepth;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime, uEvening;
      uniform vec3 uSky, uHorizon;
      uniform vec2 uPlunge0, uPlunge1, uPlunge2;
      uniform vec4 uRunner;
      varying vec3 vWorld;
      varying vec2 vLocal;
      varying float vDepth;

      void plungeContrib(vec2 p, vec2 target, float t, inout vec2 grad, inout float foam, inout float ripple, inout float led) {
        vec2 d = p - target;
        float dist = length(d);
        float att = exp(-dist * 0.72);
        float wave = sin(dist * 12.5 - t * 5.2) * att;
        grad += normalize(d + vec2(0.0001)) * cos(dist * 12.5 - t * 5.2) * att * 0.068;
        float n = 0.5 + 0.5 * sin(p.x * 18.0 + t * 3.8) * cos(p.y * 18.0 - t * 3.1);
        foam += smoothstep(0.68, 0.12, dist) * (0.48 + 0.52 * n);
        ripple += smoothstep(0.42, 0.96, wave) * smoothstep(1.9, 0.35, dist) * 0.24;
        // Warm amber LED light shimmer reflected in dark water beneath each Sheer Descent weir
        led += exp(-dist * 1.15) * (0.72 + 0.28 * sin(dist * 16.0 - t * 4.5));
      }

      void main() {
        vec2 grad = vec2(0.0);
        float foam = 0.0;
        float ripple = 0.0;
        float led = 0.0;
        plungeContrib(vLocal, uPlunge0, uTime, grad, foam, ripple, led);
        plungeContrib(vLocal, uPlunge1, uTime + 0.9, grad, foam, ripple, led);
        plungeContrib(vLocal, uPlunge2, uTime + 1.8, grad, foam, ripple, led);

        // Very subtle architectural capillary breeze micro-ripples so the pool reads mirror-calm
        float b1 = sin(vLocal.x * 5.2 + uTime * 1.2) * cos(vLocal.y * 4.8 - uTime * 0.95);
        float b2 = sin((vLocal.x - vLocal.y) * 8.4 + uTime * 1.65) * 0.45;
        vec3 n = normalize(vec3(grad.x + (b1 + b2) * 0.018, 1.0, grad.y + (b1 - b2) * 0.018));

        vec3 viewDir = normalize(cameraPosition - vWorld);
        float ndotv = clamp(dot(n, viewDir), 0.0, 1.0);
        // True dark-bottomed reflecting pool Fresnel: deep glossy ink-slate mirror
        float fresnel = 0.06 + 0.64 * pow(1.0 - ndotv, 3.2);

        vec3 basinBlack = vec3(0.018, 0.032, 0.044);
        vec3 reflDir = reflect(-viewDir, n);
        vec3 skyRefl = mix(uHorizon * 0.72, uSky * 0.92, smoothstep(0.0, 0.45, max(reflDir.y, 0.0)));
        // Darken reflections at dusk so the dark slate mirror & golden LED bars pop cleanly
        skyRefl *= mix(0.88, 0.36, smoothstep(0.20, 0.78, uEvening));
        float rimAO = mix(0.62, 1.0, smoothstep(0.0, 0.24, vDepth));
        vec3 col = mix(basinBlack * rimAO, skyRefl * rimAO, clamp(fresnel, 0.05, 0.68));

        // Crisp daytime sun specular glint across the 3 waterfall wavelets
        vec3 sunDir = normalize(vec3(0.35, 0.74, 0.42));
        float glint = pow(max(dot(reflect(-sunDir, n), viewDir), 0.0), 64.0) * (1.0 - uEvening * 0.84);
        col += vec3(0.98, 0.99, 1.0) * glint * 0.65;

        // Aerated crisp white foam collars where the 3 Sheer Descent sheets strike the dark pool + live runner wake
        float wakeFoam = 0.0;
        if (uRunner.w > 0.005) {
          float rd = length(vWorld.xz - uRunner.xy);
          float wRing = sin(rd * 11.5 - uTime * 9.8) * exp(-rd * 1.35);
          wakeFoam = (smoothstep(0.82, 0.14, rd) * 0.65 + smoothstep(0.28, 0.92, wRing) * smoothstep(2.2, 0.25, rd) * 0.42) * uRunner.w;
        }
        vec3 foamCol = vec3(0.90, 0.95, 0.98) * (0.98 - 0.38 * uEvening);
        col = mix(col, foamCol, clamp(foam * 0.78 + ripple + wakeFoam, 0.0, 0.92));

        // Signature Delta Fountains golden-amber LED bar reflections at dusk & night
        float dusk = smoothstep(0.18, 0.72, uEvening);
        col += vec3(1.0, 0.60, 0.14) * led * (0.12 + 0.88 * dusk) * 0.68;

        gl_FragColor = vec4(col, 0.96);
        #include <colorspace_fragment>
      }
    `,
  });
  const waterMesh = new T.Mesh(waterGeo, waterMat);
  waterMesh.name = 'Sinninger Pond water';
  waterMesh.matrixAutoUpdate = false;
  waterMesh.updateMatrix();
  group.add(waterMesh);

  // 4. Three Glassy Arcing Sheer Descent Waterfall Sheets (merged into 1 draw call!)
  const ribbonCols = 6, ribbonRows = 12;
  const rPositions = [], rUVs = [], rIndices = [];
  let vertOffset = 0;
  for (let k = 0; k < 3; k++) {
    const a = CORNER_ANGLES[k];
    const inX = -Math.cos(a), inZ = -Math.sin(a); // points inward toward pool center
    const sideX = -inZ, sideZ = inX;
    const lipR = R_IN + 0.05;
    const lipX = Math.cos(a) * lipR, lipZ = Math.sin(a) * lipR;

    for (let r = 0; r <= ribbonRows; r++) {
      const t = r / ribbonRows; // 0 = weir slot lip, 1 = water plunge impact
      // Smooth laminar parabolic projectile arc matching Delta Fountains Sheer Descent photo
      const forward = t * 0.74;
      const y = (PLAZA_Y + 0.332) - (0.155 * t * t + 0.008 * t);
      const halfW = 0.425 + t * 0.035;
      for (let c = 0; c <= ribbonCols; c++) {
        const u = c / ribbonCols;
        const across = (u - 0.5) * 2 * halfW;
        // Very slight laminar crown at center of sheet
        const crown = (1 - Math.pow((u - 0.5) * 2, 2)) * 0.014;
        const px = lipX + inX * (forward + crown) + sideX * across;
        const pz = lipZ + inZ * (forward + crown) + sideZ * across;
        rPositions.push(px, y, pz);
        rUVs.push(u, t);
      }
    }
    for (let r = 0; r < ribbonRows; r++) {
      for (let c = 0; c < ribbonCols; c++) {
        const a0 = vertOffset + r * (ribbonCols + 1) + c;
        const b0 = a0 + 1;
        const d0 = a0 + (ribbonCols + 1);
        const e0 = d0 + 1;
        rIndices.push(a0, d0, b0, b0, d0, e0);
      }
    }
    vertOffset += (ribbonRows + 1) * (ribbonCols + 1);
  }
  const cascadeGeo = new T.BufferGeometry();
  cascadeGeo.setAttribute('position', new T.Float32BufferAttribute(rPositions, 3));
  cascadeGeo.setAttribute('uv', new T.Float32BufferAttribute(rUVs, 2));
  cascadeGeo.setIndex(rIndices);
  cascadeGeo.computeVertexNormals();

  const cascadeMat = new T.ShaderMaterial({
    uniforms: {
      uTime: waterUniforms.uTime,
      uEvening: waterUniforms.uEvening,
      uSky: waterUniforms.uSky,
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uEvening;
      uniform vec3 uSky;
      varying vec2 vUv;
      void main() {
        // Laminar glassy water sheet streaks + frothy plunge tip
        float streak1 = 0.5 + 0.5 * sin(vUv.x * 28.0 + sin(vUv.y * 12.0 - uTime * 8.5) * 0.65);
        float streak2 = 0.5 + 0.5 * sin(vUv.x * 52.0 + vUv.y * 24.0 - uTime * 11.5);
        float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float edgeHighlight = (smoothstep(0.14, 0.03, vUv.x) + smoothstep(0.86, 0.97, vUv.x)) * 0.45;
        float foam = smoothstep(0.55, 0.96, streak1 * 0.6 + streak2 * 0.4) * 0.55 + smoothstep(0.76, 1.0, vUv.y) * 0.52;
        vec3 glassWater = mix(vec3(0.58, 0.70, 0.78), uSky * 1.25, 0.45);
        vec3 whiteFoam = vec3(0.94, 0.97, 1.0) * (1.0 - 0.30 * uEvening);
        vec3 col = mix(glassWater, whiteFoam, clamp(foam + edgeHighlight, 0.0, 1.0));
        // Warm amber-gold LED underside illumination glowing through the arcing glass sheet
        float dusk = smoothstep(0.18, 0.72, uEvening);
        float ledWash = (1.0 - vUv.y * 0.55) * (0.18 + 0.82 * dusk);
        col += vec3(1.0, 0.68, 0.24) * ledWash * (0.42 + 0.45 * streak1);
        float alpha = edge * (0.46 + 0.42 * clamp(foam + edgeHighlight * 0.6, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const cascadeMesh = new T.Mesh(cascadeGeo, cascadeMat);
  cascadeMesh.name = 'Sinninger Pond sheer descent cascades';
  cascadeMesh.matrixAutoUpdate = false;
  cascadeMesh.updateMatrix();
  group.add(cascadeMesh);

  // 5. Subtle Aerated Splash Droplets Across All 3 Plunge Zones (zero per-frame allocations)
  const dropCount = 54;
  const dropPositions = new Float32Array(dropCount * 3);
  const dropPhase = new Float32Array(dropCount);
  const dropAngle = new Float32Array(dropCount);
  const dropSpread = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPhase[i] = (i * 0.61803399) % 1;
    dropAngle[i] = ((i * 0.381966) % 1) * Math.PI * 2;
    dropSpread[i] = 0.14 + ((i * 0.754877) % 1) * 0.42;
  }
  const dropGeo = new T.BufferGeometry();
  dropGeo.setAttribute('position', new T.BufferAttribute(dropPositions, 3).setUsage(T.DynamicDrawUsage));
  const dropMap = softDropTexture();
  const dropMat = new T.PointsMaterial({
    color: '#e6f3fa',
    map: dropMap,
    size: 0.10,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const spray = new T.Points(dropGeo, dropMat);
  spray.name = 'Sinninger Pond splash';
  spray.boundingSphere = new T.Sphere(new T.Vector3(0, 0.45, 0), 3.6);
  group.add(spray);

  const dayDrop = new T.Color('#e6f3fa');
  const duskDrop = new T.Color('#ffcf84');
  const dryPlazaCol = new T.Color('#ffffff');
  const snowPlazaCol = new T.Color('#dde6ef');
  let seconds = 0;

  function update(dt) {
    seconds += dt;
    waterUniforms.uTime.value = seconds;
    const ev = world.evening?.value ?? 0.2;
    const snow = world.snowCover?.value ?? 0;
    const wet = world.groundFX?.wetness?.value ?? 0;
    plazaMat.color.copy(dryPlazaCol).lerp(snowPlazaCol, T.MathUtils.clamp(snow * 0.55, 0, 0.55));
    plazaMat.roughness = T.MathUtils.lerp(0.76, 0.34, T.MathUtils.clamp(wet * (1 - snow), 0, 1));
    dropMat.color.copy(dayDrop).lerp(duskDrop, T.MathUtils.clamp((ev - 0.18) * 1.4, 0, 0.78));
    for (let i = 0; i < dropCount; i++) {
      const p = plungePts[i % 3];
      const age = (dropPhase[i] + seconds * 1.35) % 1;
      const a = dropAngle[i];
      const rad = (0.08 + age * 0.56) * dropSpread[i];
      dropPositions[i * 3] = p.x + Math.cos(a) * rad;
      dropPositions[i * 3 + 1] = WATER_Y + 0.02 + 0.58 * age * (1 - age);
      dropPositions[i * 3 + 2] = p.y + Math.sin(a) * rad;
    }
    dropGeo.attributes.position.needsUpdate = true;
  }

  update.dispose = () => {
    plazaGeo.dispose();
    plazaMat.dispose();
    plazaTex.dispose();
    masonryGeo.dispose();
    plaqueGeo.dispose();
    plaqueMat.dispose();
    plaqueTex.dispose();
    waterGeo.dispose();
    waterMat.dispose();
    cascadeGeo.dispose();
    cascadeMat.dispose();
    dropGeo.dispose();
    dropMat.dispose();
    dropMap.dispose();
    if (!finishMaterial) masonryMat.dispose();
    scene.remove(group);
  };

  update(0);
  return update;
}
