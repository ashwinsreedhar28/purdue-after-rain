import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Sinninger Pond (Reflection Park) — naturalistic stone-rimmed pond & cascading limestone
// boulder waterfall nestled 24m SSW of the Purdue Bell Tower at (-31.15, 168.85).
export const SINNINGER_CENTER = { x: -31.15, z: 168.85 };

export const sinningerPondLandmark = [
  'Sinninger Pond',
  'Sinninger Pond',
  SINNINGER_CENTER.x,
  SINNINGER_CENTER.z,
  [-21.5, 174.2, -0.04],
  'Reflection Park · Purdue Bell Tower',
  [-24.2, 171.8],
  [SINNINGER_CENTER.x, SINNINGER_CENTER.z],
];

// Detects the raw 6-vertex OSM `water` polygon at Sinninger Pond so world.js can
// skip rendering the flat teal triangle underneath our sculpted basin.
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

// Smooth organic kidney-shaped contour matching the real Sinninger Pond footprint
// while covering the full OSM polygon (-34.7..-27.6, 164.6..173.1).
function pondRadius(angle) {
  return (
    4.18
    + 0.62 * Math.cos(angle * 2 - 2.35)
    + 0.34 * Math.sin(angle * 3 + 0.55)
    + 0.16 * Math.cos(angle - 0.85)
    - 0.14 * Math.sin(angle * 4 - 0.4)
  );
}

function contourPoint(angle, scale = 1) {
  const r = pondRadius(angle) * scale;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
}

// Organic weathered Indiana-limestone boulder with flat-ish seated bottom, mossy
// crevices, and darkened damp waterline band.
function makeBoulder(rx, ry, rz, seed, toneHex, mossy = 0.25) {
  const raw = new T.IcosahedronGeometry(1, 1);
  const geo = raw.index ? raw.toNonIndexed() : raw;
  if (geo !== raw) raw.dispose();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const pos = geo.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const base = new T.Color(toneHex);
  const moss = new T.Color('#4a5b3b');
  const wet = new T.Color('#4d4b44');
  const topTint = new T.Color('#cfc7b6');
  const c = new T.Color();
  const s1 = seed * 1.37, s2 = seed * 2.13, s3 = seed * 0.79;

  for (let i = 0; i < count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const warp = 1
      + 0.17 * Math.sin(x * 3.1 + s1) * Math.cos(z * 2.7 + s2)
      + 0.11 * Math.sin(y * 4.2 - s3)
      + 0.08 * Math.cos((x + z) * 5.3 + s1);
    // Flatten underside slightly so boulders seat firmly into soil/water.
    const yFlat = y < 0 ? y * 0.68 : y;
    x *= rx * warp;
    y = yFlat * ry * warp;
    z *= rz * warp;
    pos.setXYZ(i, x, y, z);

    c.copy(base);
    if (y < -ry * 0.05) c.lerp(wet, Math.min(0.55, (-y / Math.max(0.1, ry)) * 0.65));
    if (y > ry * 0.22) c.lerp(topTint, 0.14);
    const mossPatch = 0.5 + 0.5 * Math.sin(x * 4.5 + z * 3.9 + s2);
    if (mossy > 0 && mossPatch > 0.52 && y > -ry * 0.15) {
      c.lerp(moss, mossy * (mossPatch - 0.52) * 1.45);
    }
    c.toArray(colors, i * 3);
  }
  geo.computeVertexNormals();
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setAttribute('finish', new T.BufferAttribute(new Uint8Array(count).fill(3), 1));
  return geo;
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

// Notched circular lily pad mesh (flat disc with classic V-notch).
function lilyPadGeometry(radius, notchAngle) {
  const segs = 12;
  const positions = [];
  const start = notchAngle + 0.22;
  const span = Math.PI * 2 - 0.44;
  for (let i = 0; i < segs; i++) {
    const a0 = start + (i / segs) * span;
    const a1 = start + ((i + 1) / segs) * span;
    // Slight cupped rim lift
    positions.push(
      0, 0, 0,
      Math.cos(a1) * radius, 0.012, Math.sin(a1) * radius,
      Math.cos(a0) * radius, 0.012, Math.sin(a0) * radius,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

// Organic grass/sedge/cattail clump built from gracefully arching blades.
function addAquaticClump(parts, x, y, z, seed, height = 0.72, withCattails = false) {
  const bladeCount = 7;
  const greens = ['#446238', '#537341', '#3b5732', '#647f47'];
  for (let i = 0; i < bladeCount; i++) {
    const a = (i / bladeCount) * Math.PI * 2 + hash(seed + i * 17) * 0.6;
    const lean = 0.26 + hash(seed + i * 31) * 0.34;
    const h = height * (0.68 + hash(seed + i * 47) * 0.52);
    const w = 0.055;
    const dx = Math.cos(a), dz = Math.sin(a);
    const px = -dz * w, pz = dx * w;
    const tipX = dx * h * lean, tipZ = dz * h * lean;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute([
      x - px, y, z - pz,
      x + px, y, z + pz,
      x + tipX, y + h, z + tipZ,
      x + px, y, z + pz,
      x - px, y, z - pz,
      x + tipX, y + h, z + tipZ,
    ], 3));
    geo.computeVertexNormals();
    addColoredPart(parts, geo, greens[(seed + i) % greens.length], 0);
  }
  if (withCattails) {
    for (let k = 0; k < 2; k++) {
      const a = hash(seed + k * 73) * Math.PI * 2;
      const sx = x + Math.cos(a) * 0.16, sz = z + Math.sin(a) * 0.16;
      const ch = height * (1.18 + k * 0.14);
      addColoredPart(parts, new T.CylinderGeometry(0.014, 0.018, ch, 5).translate(sx, y + ch * 0.5, sz), '#49633a', 0);
      addColoredPart(parts, new T.CapsuleGeometry(0.032, 0.16, 3, 6).translate(sx, y + ch * 0.84, sz), '#4b3326', 0);
    }
  }
}

function addHostaRosette(parts, x, y, z, seed, radius = 0.52) {
  const leafColors = ['#4d7244', '#5b824d', '#3e6238'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + hash(seed + i * 11) * 0.35;
    const tilt = 0.48 + hash(seed + i * 29) * 0.25;
    const leaf = new T.SphereGeometry(radius * 0.42, 6, 4)
      .scale(0.68, 0.22, 1.35)
      .rotateX(tilt)
      .rotateY(a)
      .translate(x + Math.sin(a) * radius * 0.42, y + 0.14, z + Math.cos(a) * radius * 0.42);
    addColoredPart(parts, leaf, leafColors[(seed + i) % leafColors.length], 0);
  }
}

function addReflectionBench(parts, x, y, z, yaw) {
  const iron = '#2c3236';
  const cedarA = '#866045';
  const cedarB = '#79563e';
  const put = (geo, color, finish = 0) => {
    geo.rotateY(yaw).translate(x, y, z);
    addColoredPart(parts, geo, color, finish);
  };
  for (const sx of [-0.76, 0.76]) {
    put(new T.BoxGeometry(0.08, 0.46, 0.44).translate(sx, 0.23, 0), iron);
    put(new T.BoxGeometry(0.07, 0.46, 0.07).rotateX(-0.16).translate(sx, 0.68, -0.22), iron);
    put(new T.BoxGeometry(0.06, 0.05, 0.42).translate(sx, 0.61, -0.02), iron);
  }
  for (let i = 0; i < 4; i++) {
    put(new T.BoxGeometry(1.88, 0.048, 0.095).translate(0, 0.46, -0.17 + i * 0.115), i % 2 ? cedarB : cedarA);
  }
  for (let i = 0; i < 3; i++) {
    put(new T.BoxGeometry(1.88, 0.085, 0.042).rotateX(-0.16).translate(0, 0.62 + i * 0.125, -0.22 - i * 0.02), i % 2 ? cedarA : cedarB);
  }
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
  g.addColorStop(0.5, 'rgba(225,242,250,0.55)');
  g.addColorStop(1, 'rgba(205,232,245,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function plaqueTexture() {
  if (typeof document === 'undefined') {
    const tex = new T.DataTexture(new Uint8Array([90, 72, 48, 255]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2d241c';
  ctx.fillRect(0, 0, 384, 192);
  ctx.strokeStyle = '#c8a869';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 364, 172);
  ctx.strokeStyle = '#8b7042';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 348, 156);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e7cf98';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('SINNINGER POND', 192, 74);
  ctx.fillStyle = '#d4bc88';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('REFLECTION PARK · EST. 1984', 192, 126);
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

  // Waterfall grotto sits on the NNW bank (-2.2, -2.55 in local coords), cascading toward pond center.
  const fallAngle = -2.28; // NNW bank facing Bell Tower & west path
  const [fallBankX, fallBankZ] = contourPoint(fallAngle, 0.98);
  const plungeX = fallBankX * 0.68;
  const plungeZ = fallBankZ * 0.68;

  // 1. Batched stonework, boulders, waterfall rocks, flagstone overlook, benches, lily pads & reeds (1 draw call!)
  const parts = [];
  const limestoneTones = ['#b4aa97', '#9e9686', '#c2b8a4', '#8e887a', '#a89f8e'];

  // Subtle submerged river-pebble & slate pond bed lining below water surface so edge depth reads naturally.
  const bedShape = new T.Shape();
  const bedSegs = 40;
  for (let i = 0; i <= bedSegs; i++) {
    const a = (i / bedSegs) * Math.PI * 2;
    const [px, pz] = contourPoint(a, 1.03);
    if (i === 0) bedShape.moveTo(px, -pz);
    else bedShape.lineTo(px, -pz);
  }
  const bedGeo = new T.ShapeGeometry(bedShape).rotateX(-Math.PI / 2).translate(0, 0.04, 0);
  addColoredPart(parts, bedGeo, '#2a3836', 0);

  // Low flagstone viewing terrace / garden overlook on the NE-E Bell-Tower-facing edge (angles -0.55..+0.68)
  for (let i = 0; i < 8; i++) {
    const a = -0.58 + (i / 7) * 1.24;
    const [bx, bz] = contourPoint(a, 1.15);
    const slab = new T.BoxGeometry(1.18, 0.16, 1.48)
      .rotateY(-a + Math.PI * 0.5)
      .translate(bx, 0.09, bz);
    addColoredPart(parts, slab, i % 2 ? '#b6ad9a' : '#aba290', 3);
    // Low stone border curb facing water
    const [ex, ez] = contourPoint(a, 0.99);
    const curb = new T.BoxGeometry(1.08, 0.24, 0.24)
      .rotateY(-a + Math.PI * 0.5)
      .translate(ex, 0.13, ez);
    addColoredPart(parts, curb, '#9d9585', 3);
  }

  // Flagstone stepping stones leading NE toward the Bell Tower walkway
  for (let i = 0; i < 4; i++) {
    const stepX = 4.5 + i * 0.98;
    const stepZ = -1.6 - i * 0.72 + Math.sin(i * 1.7) * 0.18;
    const stone = new T.CylinderGeometry(0.42, 0.46, 0.09, 7)
      .scale(1.15, 1, 0.85)
      .rotateY(i * 0.7)
      .translate(stepX, 0.06, stepZ);
    addColoredPart(parts, stone, i % 2 ? '#b5ac9a' : '#a49c8b', 3);
  }

  // Natural ring of 32 varied weathered limestone boulders & flat river cobbles framing the entire shoreline
  const rockCount = 32;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2;
    // Keep the flagstone overlook rim clean with lower flat stones
    const onOverlook = a > -0.52 && a < 0.62;
    const nearWaterfall = Math.abs(Math.atan2(Math.sin(a - fallAngle), Math.cos(a - fallAngle))) < 0.52;
    const [rxPos, rzPos] = contourPoint(a, onOverlook ? 0.94 : 0.99 + (hash(i * 13) - 0.5) * 0.10);
    const sx = (onOverlook ? 0.42 : nearWaterfall ? 0.85 : 0.52) + hash(i * 23) * (nearWaterfall ? 0.48 : 0.42);
    const sy = (onOverlook ? 0.20 : nearWaterfall ? 0.62 : 0.28) + hash(i * 37) * (nearWaterfall ? 0.42 : 0.28);
    const sz = (onOverlook ? 0.36 : nearWaterfall ? 0.76 : 0.46) + hash(i * 53) * 0.36;
    const rock = makeBoulder(sx, sy, sz, i * 19 + 7, limestoneTones[i % limestoneTones.length], nearWaterfall ? 0.48 : 0.28)
      .rotateY(hash(i * 41) * Math.PI * 2)
      .translate(rxPos, sy * 0.38 + 0.04, rzPos);
    parts.push(rock);

    // Occasional secondary smaller cobble tucked beside main boulder
    if (!onOverlook && i % 2 === 0) {
      const [cx2, cz2] = contourPoint(a + 0.08, 1.12);
      const cobble = makeBoulder(0.32 + hash(i * 71) * 0.24, 0.18 + hash(i * 83) * 0.14, 0.28 + hash(i * 97) * 0.22, i * 31 + 3, limestoneTones[(i + 2) % limestoneTones.length], 0.32)
        .rotateY(i * 1.1)
        .translate(cx2, 0.12, cz2);
      parts.push(cobble);
    }
  }

  // Multi-tier stacked mossy limestone waterfall grotto on the NNW bank (3 tiers rising to +1.38m)
  const dirX = -Math.cos(fallAngle), dirZ = -Math.sin(fallAngle); // points inward toward pond center
  const sideX = -dirZ, sideZ = dirX;
  const grottoSpecs = [
    // Upper crest capstone & flanking waterfall boulders
    [-0.95, 0.0, 1.18, 0.95, 0.72, 0.82, 0.50],
    [-0.75, -0.95, 0.88, 0.78, 0.58, 0.72, 0.44],
    [-0.70, 0.98, 0.92, 0.82, 0.62, 0.74, 0.46],
    // Back mossy berm stones supporting the cascade
    [-1.45, -0.45, 0.76, 0.88, 0.64, 0.85, 0.52],
    [-1.40, 0.55, 0.72, 0.85, 0.58, 0.80, 0.48],
    // Middle cascade spillway ledge rock
    [-0.20, 0.0, 0.70, 0.74, 0.28, 0.66, 0.58],
    [-0.12, -0.82, 0.52, 0.62, 0.44, 0.58, 0.42],
    [-0.08, 0.86, 0.55, 0.65, 0.46, 0.56, 0.44],
    // Lower submerged splash-ledge rocks
    [0.42, -0.18, 0.34, 0.52, 0.20, 0.48, 0.60],
    [0.46, 0.28, 0.30, 0.48, 0.18, 0.44, 0.55],
  ];
  for (let i = 0; i < grottoSpecs.length; i++) {
    const [along, across, yOff, rx, ry, rz, mossy] = grottoSpecs[i];
    const px = fallBankX + dirX * along + sideX * across;
    const pz = fallBankZ + dirZ * along + sideZ * across;
    const rock = makeBoulder(rx, ry, rz, 400 + i * 29, limestoneTones[(i + 1) % limestoneTones.length], mossy)
      .rotateY(fallAngle + (hash(i * 61) - 0.5) * 0.9)
      .translate(px, yOff, pz);
    parts.push(rock);
  }

  // Memorial plaque boulder on the east entrance flank
  const plaqueX = 4.65, plaqueZ = 1.95;
  parts.push(
    makeBoulder(0.68, 0.48, 0.52, 911, '#a99f8d', 0.16)
      .rotateY(-0.55)
      .translate(plaqueX, 0.32, plaqueZ)
  );

  // Two Reflection Park cedar & cast-iron benches facing the pond and Bell Tower
  addReflectionBench(parts, 5.25, 0.08, 0.35, -Math.PI * 0.52);
  addReflectionBench(parts, 2.25, 0.08, 5.25, Math.PI * 0.88);

  // Subtle low bronze landscape uplight bollards around the waterfall & pond bank (warm glow at dusk!)
  const lightAngles = [fallAngle - 0.58, fallAngle + 0.58, 0.85, 2.35];
  for (let i = 0; i < lightAngles.length; i++) {
    const [lx, lz] = contourPoint(lightAngles[i], 1.18);
    addColoredPart(parts, new T.CylinderGeometry(0.055, 0.072, 0.42, 7).translate(lx, 0.24, lz), '#2a3033', 0);
    addColoredPart(parts, new T.CylinderGeometry(0.068, 0.068, 0.07, 7).translate(lx, 0.45, lz), '#e8c47a', 5);
    addColoredPart(parts, new T.ConeGeometry(0.11, 0.06, 7).translate(lx, 0.51, lz), '#252a2d', 0);
  }

  // Floating lily pads & water-lily blossoms nestled in the calmer SE & SW coves (away from waterfall plunge)
  const lilySpots = [
    [1.45, 1.85, 0.30, true], [1.98, 1.48, 0.25, false], [1.18, 2.32, 0.22, false],
    [1.82, 2.15, 0.27, true], [0.75, 2.48, 0.24, false],
    [-1.45, 2.10, 0.29, true], [-1.95, 1.72, 0.24, false], [-1.05, 2.46, 0.21, false],
    [2.15, -0.65, 0.26, false], [2.42, -0.18, 0.22, true],
  ];
  const padColors = ['#3b6334', '#46703c', '#33582e'];
  for (let i = 0; i < lilySpots.length; i++) {
    const [lx, lz, rad, bloom] = lilySpots[i];
    const pad = lilyPadGeometry(rad, hash(i * 43) * Math.PI * 2).translate(lx, 0.265, lz);
    addColoredPart(parts, pad, padColors[i % padColors.length], 0);
    if (bloom) {
      // Multi-petal cream/blush water lily flower
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + i;
        const petal = new T.ConeGeometry(0.042, 0.11, 4)
          .rotateZ(0.68)
          .rotateY(pa)
          .translate(lx + Math.cos(pa) * 0.03, 0.305, lz + Math.sin(pa) * 0.03);
        addColoredPart(parts, petal, i % 2 ? '#f6efe4' : '#f2d9dc', 0);
      }
      addColoredPart(parts, new T.SphereGeometry(0.03, 5, 4).translate(lx, 0.305, lz), '#e5be52', 0);
    }
  }

  // Lush shoreline maiden grasses, cattails & hosta rosettes tucked around the boulders
  const plantAngles = [
    -2.95, -2.62, -1.88, -1.48, -1.05,
    0.88, 1.28, 1.65, 2.02, 2.48, 2.86, 3.10,
  ];
  for (let i = 0; i < plantAngles.length; i++) {
    const a = plantAngles[i];
    const [px, pz] = contourPoint(a, 1.14 + (i % 3) * 0.06);
    addAquaticClump(parts, px, 0.06, pz, 700 + i * 37, 0.62 + hash(i * 29) * 0.38, i % 3 === 0);
    if (i % 2 === 0) {
      const [hx, hz] = contourPoint(a + 0.14, 1.26);
      addHostaRosette(parts, hx, 0.05, hz, 850 + i * 19, 0.46 + hash(i * 13) * 0.18);
    }
  }

  const masonryGeo = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const masonryMat = finishMaterial || new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  const masonryMesh = new T.Mesh(masonryGeo, masonryMat);
  masonryMesh.name = 'Sinninger Pond stonework & plantings';
  masonryMesh.castShadow = true;
  masonryMesh.receiveShadow = true;
  masonryMesh.matrixAutoUpdate = false;
  masonryMesh.updateMatrix();
  group.add(masonryMesh);

  // Bronze memorial plaque panel seated cleanly on the sloped plaque boulder
  const plaqueMap = plaqueTexture();
  const plaqueGeo = new T.PlaneGeometry(0.62, 0.31);
  const plaqueMat = new T.MeshStandardMaterial({ map: plaqueMap, roughness: 0.42, metalness: 0.55 });
  const plaqueMesh = new T.Mesh(plaqueGeo, plaqueMat);
  plaqueMesh.position.set(plaqueX + 0.34, 0.72, plaqueZ + 0.24);
  plaqueMesh.rotation.set(-0.68, 0.82, 0, 'YXZ');
  plaqueMesh.matrixAutoUpdate = false;
  plaqueMesh.updateMatrix();
  group.add(plaqueMesh);

  // 2. Picture-Real Animated Pond Water Surface (1 draw call, ShaderMaterial, radially subdivided for smooth depth gradient)
  const waterSegs = 40, radialRings = 5;
  const wPositions = [0, 0.252, 0];
  const wDepths = [1];
  const wIndices = [];
  for (let ring = 1; ring <= radialRings; ring++) {
    const frac = ring / radialRings;
    const depthVal = 1 - frac;
    for (let s = 0; s < waterSegs; s++) {
      const a = (s / waterSegs) * Math.PI * 2;
      const [px, pz] = contourPoint(a, frac);
      wPositions.push(px, 0.252, pz);
      wDepths.push(depthVal);
    }
  }
  for (let s = 0; s < waterSegs; s++) {
    const next = (s + 1) % waterSegs;
    wIndices.push(0, 1 + next, 1 + s);
  }
  for (let ring = 1; ring < radialRings; ring++) {
    const innerStart = 1 + (ring - 1) * waterSegs;
    const outerStart = 1 + ring * waterSegs;
    for (let s = 0; s < waterSegs; s++) {
      const next = (s + 1) % waterSegs;
      const a = innerStart + s, b = innerStart + next;
      const c = outerStart + s, d = outerStart + next;
      wIndices.push(a, b, d, a, d, c);
    }
  }
  const waterGeo = new T.BufferGeometry();
  waterGeo.setAttribute('position', new T.Float32BufferAttribute(wPositions, 3));
  waterGeo.setAttribute('edgeDepth', new T.Float32BufferAttribute(wDepths, 1));
  waterGeo.setIndex(wIndices);
  waterGeo.computeVertexNormals();

  const waterUniforms = {
    uTime: { value: 0 },
    uEvening: world.evening || { value: 0.2 },
    uSky: world.groundFX?.wetSky || { value: new T.Color('#6c849f') },
    uHorizon: world.groundFX?.wetHorizon || { value: new T.Color('#b6c5d2') },
    uPlunge: { value: new T.Vector2(plungeX, plungeZ) },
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
      uniform vec2 uPlunge;
      varying vec3 vWorld;
      varying vec2 vLocal;
      varying float vDepth;
      void main() {
        vec2 toFall = vLocal - uPlunge;
        float fd = length(toFall);
        // Concentric waterfall plunge ripples + gentle crossed breeze wavelets
        float ring = sin(fd * 9.5 - uTime * 4.4) * exp(-fd * 0.36);
        float w1 = sin(vLocal.x * 4.6 + uTime * 1.45) * cos(vLocal.y * 4.1 - uTime * 1.15);
        float w2 = sin((vLocal.x - vLocal.y) * 7.8 + uTime * 2.1) * 0.5;
        vec2 grad = normalize(toFall + vec2(0.0001)) * cos(fd * 9.5 - uTime * 4.4) * exp(-fd * 0.36) * 0.085;
        vec3 n = normalize(vec3(grad.x + (w1 + w2) * 0.032, 1.0, grad.y + (w1 - w2) * 0.032));

        vec3 viewDir = normalize(cameraPosition - vWorld);
        float ndotv = clamp(dot(n, viewDir), 0.0, 1.0);
        float fresnel = 0.07 + 0.93 * pow(1.0 - ndotv, 4.0);

        // Shallow olive-amber pebble shoal at shoreline deepening into serene emerald-slate pond water
        float depth = smoothstep(0.0, 0.55, vDepth);
        vec3 shallowBed = vec3(0.24, 0.28, 0.21) * (0.9 + 0.1 * sin(vLocal.x * 16.0) * cos(vLocal.y * 16.0));
        vec3 deepWater = vec3(0.06, 0.14, 0.15);
        vec3 body = mix(shallowBed, deepWater, depth);

        // Reflected sky, overcast horizon, and subtle warm Bell-Tower / tree-canopy reflection
        vec3 reflDir = reflect(-viewDir, n);
        vec3 skyRefl = mix(uHorizon, uSky, smoothstep(0.0, 0.65, max(reflDir.y, 0.0)));
        float canopyShadow = 1.0 - 0.18 * smoothstep(0.0, 0.35, 1.0 - vDepth);
        vec3 col = mix(body * (0.85 + 0.22 * (1.0 - uEvening)), skyRefl * canopyShadow, clamp(fresnel * 0.88 + 0.12, 0.0, 0.94));

        // Subtle crisp daytime sun glint across capillary ripples
        vec3 sunDir = normalize(vec3(0.35, 0.72, 0.45));
        float glint = pow(max(dot(reflect(-sunDir, n), viewDir), 0.0), 42.0) * (1.0 - uEvening * 0.82);
        col += vec3(0.95, 0.97, 1.0) * glint * 0.52;

        // Aerated white-cream foam collar around the waterfall plunge pool
        float foamNoise = 0.5 + 0.5 * sin(vLocal.x * 14.0 + uTime * 3.0) * cos(vLocal.y * 14.0 - uTime * 2.4);
        float foam = smoothstep(1.32, 0.18, fd) * (0.45 + 0.55 * foamNoise);
        float rippleCrest = smoothstep(0.45, 0.95, ring) * smoothstep(2.6, 0.6, fd) * 0.32;
        col = mix(col, vec3(0.86, 0.92, 0.94) * (0.95 - 0.30 * uEvening), clamp(foam * 0.72 + rippleCrest, 0.0, 0.88));

        // Warm subtle dusk reflection from landscape uplights & Bell Tower
        float dusk = smoothstep(0.22, 0.78, uEvening);
        float lampGlow = exp(-fd * 0.55) * 0.45 + smoothstep(0.55, 0.0, vDepth) * 0.22;
        col += vec3(0.96, 0.68, 0.34) * lampGlow * dusk * 0.42;

        float alpha = mix(0.76, 0.95, depth);
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const waterMesh = new T.Mesh(waterGeo, waterMat);
  waterMesh.name = 'Sinninger Pond water';
  waterMesh.matrixAutoUpdate = false;
  waterMesh.updateMatrix();
  group.add(waterMesh);

  // 3. Animated Cascading Waterfall Ribbon flowing down the 3 limestone tiers (1 draw call)
  const ribbonCols = 6, ribbonRows = 14;
  const rPositions = [], rUVs = [], rIndices = [];
  for (let r = 0; r <= ribbonRows; r++) {
    const t = r / ribbonRows; // 0 = upper rock crest, 1 = pond plunge pool
    // Stepped cascading profile over upper & mid ledges
    const along = -0.82 + t * 1.62;
    const step1 = Math.max(0, 1 - Math.abs(t - 0.36) * 5) * 0.08;
    const step2 = Math.max(0, 1 - Math.abs(t - 0.72) * 5) * 0.06;
    const y = 1.24 * (1 - t * t * 0.86) + 0.24 * t + step1 + step2;
    const halfW = 0.34 + t * 0.32;
    for (let c = 0; c <= ribbonCols; c++) {
      const u = c / ribbonCols;
      const across = (u - 0.5) * 2 * halfW;
      const bow = (1 - Math.pow((u - 0.5) * 2, 2)) * 0.06;
      const px = fallBankX + dirX * (along + bow) + sideX * across;
      const pz = fallBankZ + dirZ * (along + bow) + sideZ * across;
      rPositions.push(px, y, pz);
      rUVs.push(u, t);
    }
  }
  for (let r = 0; r < ribbonRows; r++) {
    for (let c = 0; c < ribbonCols; c++) {
      const a = r * (ribbonCols + 1) + c;
      const b = a + 1;
      const d = a + (ribbonCols + 1);
      const e = d + 1;
      rIndices.push(a, d, b, b, d, e);
    }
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
        float flow1 = 0.5 + 0.5 * sin(vUv.x * 22.0 + sin(vUv.y * 10.0 - uTime * 6.5) * 1.4);
        float flow2 = 0.5 + 0.5 * sin(vUv.x * 38.0 - uTime * 2.0 + vUv.y * 28.0 - uTime * 9.5);
        float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float foam = smoothstep(0.35, 0.92, flow1 * 0.55 + flow2 * 0.45) + smoothstep(0.75, 1.0, vUv.y) * 0.45;
        vec3 baseWater = mix(vec3(0.46, 0.62, 0.68), uSky * 1.15, 0.4);
        vec3 whiteFoam = vec3(0.92, 0.96, 0.98) * (1.0 - 0.34 * uEvening) + vec3(0.28, 0.20, 0.10) * smoothstep(0.25, 0.8, uEvening);
        vec3 col = mix(baseWater, whiteFoam, clamp(foam, 0.0, 1.0));
        float alpha = edge * (0.48 + 0.40 * clamp(foam, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const cascadeMesh = new T.Mesh(cascadeGeo, cascadeMat);
  cascadeMesh.name = 'Sinninger Pond waterfall';
  cascadeMesh.matrixAutoUpdate = false;
  cascadeMesh.updateMatrix();
  group.add(cascadeMesh);

  // 4. Lightweight waterfall splash & mist particles (zero per-frame allocations)
  const dropCount = 72;
  const dropPositions = new Float32Array(dropCount * 3);
  const dropPhase = new Float32Array(dropCount);
  const dropAngle = new Float32Array(dropCount);
  const dropSpread = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPhase[i] = (i * 0.61803399) % 1;
    dropAngle[i] = ((i * 0.381966) % 1) * Math.PI * 2;
    dropSpread[i] = 0.22 + ((i * 0.754877) % 1) * 0.68;
  }
  const dropGeo = new T.BufferGeometry();
  dropGeo.setAttribute('position', new T.BufferAttribute(dropPositions, 3).setUsage(T.DynamicDrawUsage));
  const dropMap = softDropTexture();
  const dropMat = new T.PointsMaterial({
    color: '#dceef5',
    map: dropMap,
    size: 0.14,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const spray = new T.Points(dropGeo, dropMat);
  spray.name = 'Sinninger Pond splash';
  spray.boundingSphere = new T.Sphere(new T.Vector3(plungeX, 0.65, plungeZ), 2.5);
  group.add(spray);

  const dayDrop = new T.Color('#dceef5');
  const duskDrop = new T.Color('#f2cfa0');
  let seconds = 0;

  function update(dt) {
    seconds += dt;
    waterUniforms.uTime.value = seconds;
    const ev = world.evening?.value ?? 0.2;
    dropMat.color.copy(dayDrop).lerp(duskDrop, T.MathUtils.clamp((ev - 0.25) * 1.4, 0, 0.65));
    for (let i = 0; i < dropCount; i++) {
      const age = (dropPhase[i] + seconds * 1.15) % 1;
      const a = dropAngle[i];
      const rad = (0.15 + age * 0.95) * dropSpread[i];
      dropPositions[i * 3] = plungeX + Math.cos(a) * rad;
      dropPositions[i * 3 + 1] = 0.28 + 1.55 * age * (1 - age);
      dropPositions[i * 3 + 2] = plungeZ + Math.sin(a) * rad;
    }
    dropGeo.attributes.position.needsUpdate = true;
  }

  update.dispose = () => {
    masonryGeo.dispose();
    plaqueGeo.dispose();
    plaqueMat.dispose();
    plaqueMap.dispose();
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
