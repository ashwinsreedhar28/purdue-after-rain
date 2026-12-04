import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Northwestern Ave & W Stadium Ave Commercial District:
//  - 345144282: Circle K Gas Station & Convenience Store (706 Northwestern Ave)
//  - 256639574: FUSE Apartments w/ CVS Pharmacy, Stadium University Book Store, Subway & Jimmy John's (720 Northwestern Ave)
//  - 301606214: 102–118 E Stadium Ave (Ohana Eats, Discount Den, Domino's — iconic green standing-seam pitched roof)
//  - 305920203: 124 E Stadium Ave (Insomnia Cookies & Renu Hair Studio)
export const northwesternStadiumIds = [345144282, 256639574, 301606214, 305920203];

export const northwesternStadiumHeights = {
  345144282: 5.8,
  256639574: 18.5,
  301606214: 14.5,
  305920203: 5.4,
};

// Ready-to-spread landmark entries matching src/main.js tuple contract:
// [name, osmName, cx, cz, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const northwesternStadiumLandmarks = [
  [
    'Circle K Gas Station',
    'Circle K',
    -16.6,
    -353.8,
    [-19.0, -327.0, 0.06],
    '706 Northwestern Ave.',
    [-18.0, -333.0],
    [-17.2, -346.0],
  ],
  [
    'FUSE & CVS Pharmacy',
    'FUSE',
    -57.3,
    -467.4,
    [-112.0, -488.0, 0.14],
    '720 Northwestern Ave.',
    [-106.0, -488.0],
    [-96.0, -487.0],
  ],
];

// Keep procedural grass trees out of the Circle K fuel forecourt & canopy pad
export function isCircleKForecourt(x, z) {
  return x > -36 && x < -3 && z > -362 && z < -321;
}

const C = {
  brick: '#8f5546',
  brickWarm: '#9b5e4d',
  brickDeep: '#74453a',
  brickTan: '#b89f82',
  stucco: '#d8ceb9',
  stuccoLight: '#e4dccb',
  limestone: '#c9beaa',
  limestoneLight: '#d8cebc',
  charcoal: '#2d3238',
  metalDark: '#3f464d',
  metalSilver: '#bac2c8',
  slateRoof: '#464d54',
  greenRoof: '#5c8573',
  greenRoofDark: '#47695a',
  concrete: '#a8aaa6',
  asphalt: '#42474e',
  glassCool: '#466171',
  glassMid: '#587687',
  glassWarmA: '#e5b96b',
  glassWarmB: '#f2ce84',
  glowWhite: '#fff5df',
  circleKRed: '#c81f26',
  circleKOrange: '#e66c22',
  circleKWhite: '#f1efe8',
  cvsRed: '#cc141d',
  cvsWhite: '#f6f5f0',
  denRed: '#c42228',
  denYellow: '#f2cc3d',
  insomniaPurple: '#2f1f52',
  yellowBollard: '#e0ad26',
};

function freezeGroup(group) {
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  for (const child of group.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }
}

function addPrism(m, worldPts, ox, oz, yBot, yTop, color, finish = 0) {
  const shape = new T.Shape(worldPts.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz))));
  const geo = new T.ExtrudeGeometry(shape, { depth: yTop - yBot, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, yBot, 0);
  m.add(geo, color, finish);
}

let _activeSignGroup = null;

// Create a crisp, backlit-capable architectural sign mesh
function makeSignMesh(scene, origin, name, canvasW, canvasH, drawFn, placements, emissiveIntensity = 0.45) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, canvasW, canvasH);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.48,
    metalness: 0.08,
    emissive: new T.Color('#ffffff'),
    emissiveMap: map,
    emissiveIntensity,
  });

  const geos = placements.map(p =>
    new T.PlaneGeometry(p.w, p.h).rotateY(p.yaw).translate(p.x, p.y, p.z)
  );
  const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos);
  if (geos.length > 1) {
    for (const g of geos) g.dispose();
  }

  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(origin.x, origin.y, origin.z);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  (_activeSignGroup || scene).add(mesh);
  return mesh;
}

function drawBanner(ctx, w, h, { bg, stripe, fg, title, subtitle, font = '900 72px system-ui, sans-serif', badge = null, badgeBg = null }) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (stripe) {
    ctx.fillStyle = stripe;
    ctx.fillRect(0, h - Math.round(h * 0.16), w, Math.round(h * 0.16));
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let textCx = w * 0.5;
  if (badge) {
    const r = Math.round(h * 0.36);
    const bx = Math.round(h * 0.62);
    const by = Math.round(h * 0.46);
    ctx.fillStyle = badgeBg || fg;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = badgeBg ? fg : bg;
    ctx.font = `900 ${Math.round(r * 1.15)}px system-ui, sans-serif`;
    ctx.fillText(badge, bx, by + 2, r * 1.7);
    textCx = w * 0.56;
  }
  ctx.fillStyle = fg;
  ctx.font = font;
  ctx.fillText(title, textCx, subtitle ? h * 0.39 : h * 0.48, w - (badge ? h * 1.35 : 44));
  if (subtitle) {
    ctx.font = `700 ${Math.round(h * 0.19)}px system-ui, sans-serif`;
    ctx.globalAlpha = 0.92;
    ctx.fillText(subtitle, textCx, h * 0.72, w - (badge ? h * 1.35 : 48));
    ctx.globalAlpha = 1;
  }
}

// ============================================================================
// 1. CIRCLE K GAS STATION & CONVENIENCE STORE (345144282 — 706 Northwestern Ave)
// ============================================================================
function buildCircleK(scene, b, material, world) {
  const m = landmarkBuilder(scene, b, material);
  const gAt = (wx, wz) => (world ? world.ground(wx, wz) : b.y) - b.y;
  const baseDrop = -1.1;
  const wallH = 4.25;
  const fasciaTop = 5.15;

  // Store footprint & warm tan/brick walls + bold Circle K red/orange/white wrap-around fascia
  m.footprint(wallH - baseDrop, C.brickTan, 1, baseDrop);
  m.footprint(0.70, C.circleKRed, 4, wallH);
  m.footprint(0.20, C.circleKOrange, 4, wallH + 0.70);
  m.footprint(0.16, C.circleKWhite, 4, wallH + 0.90);

  // Low hipped standing-seam roof cap matching Esri satellite ortho
  const hipGeo = new T.ConeGeometry(11.6, 1.35, 4)
    .rotateY(Math.PI / 4)
    .scale(1.26, 1, 0.68)
    .translate(0, fasciaTop + 0.65, 0);
  m.add(hipGeo, C.slateRoof, 2);

  // Store south entrance facade (facing the fuel canopy at z = -348.5, local z ≈ +5.3)
  const sfz = 5.35;
  // Wide concrete convenience-store sidewalk apron + protective yellow bollards
  m.box(22.2, 0.22, 2.5, 0, 0.11, sfz + 1.15, C.concrete, 4);
  for (const bx of [-8.8, -5.2, -2.0, 2.0, 5.2, 8.8]) {
    m.add(new T.CylinderGeometry(0.08, 0.08, 0.95, 8).translate(bx, 0.68, sfz + 2.1), C.yellowBollard, 4);
  }
  // Brightly lit convenience store glazing + centered double glass doors
  m.box(17.8, 2.95, 0.20, 0, 1.72, sfz + 0.08, C.charcoal, 0);
  for (let i = 0; i < 6; i++) {
    const ux = -7.2 + i * 2.88;
    const isDoor = i === 2 || i === 3;
    m.box(2.58, isDoor ? 2.55 : 2.35, 0.08, ux, isDoor ? 1.55 : 1.80, sfz + 0.18, isDoor ? C.glowWhite : C.glassWarmB, 5);
    m.box(0.10, 2.85, 0.16, ux - 1.44, 1.72, sfz + 0.20, C.metalSilver, 4);
  }
  // Overhanging red entry eyebrow awning + classic outdoor Ice Chest & Blue Rhino Propane Cage
  m.box(18.6, 0.24, 1.25, 0, 3.45, sfz + 0.65, C.circleKRed, 4);
  m.box(17.4, 0.06, 0.32, 0, 3.31, sfz + 0.72, C.glowWhite, 5);
  m.box(1.95, 1.35, 0.82, -7.2, 0.88, sfz + 0.62, '#eef3f6', 4); // ICE freezer chest
  m.box(1.45, 1.40, 0.76, 7.6, 0.90, sfz + 0.60, '#365882', 4);  // Propane exchange cage

  // -------------------------------------------------------------------------
  // OVERHEAD FUEL CANOPY (aerial-verified: x = -28.5..-7.0, z = -342.4..-336.4)
  // -------------------------------------------------------------------------
  const canWx = -17.75;
  const canWz = -339.4;
  const canLx = canWx - b.x;
  const canLz = canWz - b.z;
  const canG = gAt(canWx, canWz) + 0.295;
  const canW = 21.6;
  const canD = 6.2;
  const clearH = 4.65;

  // Paved concrete forecourt slab spanning store-to-canopy & driveways
  m.box(25.0, 0.18, 17.5, canLx, canG - 0.09, canLz - 2.6, C.concrete, 4);

  // Canopy roof deck, iconic white + red + orange Circle K fascia bands
  m.box(canW, 0.22, canD, canLx, canG + clearH + 0.11, canLz, C.circleKWhite, 4);
  m.box(canW + 0.16, 0.56, canD + 0.16, canLx, canG + clearH + 0.48, canLz, C.circleKWhite, 4);
  m.box(canW + 0.22, 0.28, canD + 0.22, canLx, canG + clearH + 0.90, canLz, C.circleKRed, 4);
  m.box(canW + 0.22, 0.14, canD + 0.22, canLx, canG + clearH + 1.11, canLz, C.circleKOrange, 4);
  m.box(canW + 0.12, 0.10, canD + 0.12, canLx, canG + clearH + 1.23, canLz, C.slateRoof, 2);

  // Bright recessed LED canopy soffit light panels (illuminates gas station vividly at night!)
  for (let i = 0; i < 6; i++) {
    const lx = canLx - 8.5 + i * 3.4;
    for (const dz of [-1.45, 1.45]) {
      m.box(1.55, 0.07, 0.72, lx, canG + clearH - 0.02, canLz + dz, C.glowWhite, 5);
    }
  }

  // 4 sturdy steel support columns + 4 dual-sided Circle K fuel dispensers on raised concrete pump islands
  const pumpOffsets = [-7.2, -2.4, 2.4, 7.2];
  for (const px of pumpOffsets) {
    const lx = canLx + px;
    // Raised concrete island curb (north-south orientation so cars pull in on east & west sides!)
    m.box(1.35, 0.20, 4.15, lx, canG + 0.10, canLz, C.limestone, 4);
    // Steel canopy support column rising through center of island
    m.box(0.46, clearH, 0.46, lx, canG + clearH * 0.5, canLz - 1.15, C.circleKWhite, 4);
    m.box(0.50, 0.42, 0.50, lx, canG + 0.40, canLz - 1.15, C.circleKRed, 4);
    // Dual-sided fuel pump dispenser cabinet (red valance + white/charcoal screen body + glowing LED display)
    m.box(0.86, 2.05, 0.62, lx, canG + 1.22, canLz + 0.55, C.circleKWhite, 4);
    m.box(0.92, 0.34, 0.68, lx, canG + 2.12, canLz + 0.55, C.circleKRed, 4);
    m.box(0.92, 0.10, 0.68, lx, canG + 1.92, canLz + 0.55, C.circleKOrange, 4);
    m.box(0.76, 0.55, 0.66, lx, canG + 1.42, canLz + 0.55, C.charcoal, 0);
    // Glowing green/amber pump price screen on both sides
    m.box(0.52, 0.24, 0.69, lx, canG + 1.50, canLz + 0.55, C.glassWarmB, 5);
    // Protective yellow steel safety bollards at both ends of pump island
    for (const bz of [-1.85, 1.85]) {
      m.add(new T.CylinderGeometry(0.085, 0.085, 1.05, 8).translate(lx, canG + 0.62, canLz + bz), C.yellowBollard, 4);
    }
    // Windshield squeegee & trash station
    m.box(0.44, 0.86, 0.44, lx, canG + 0.62, canLz + 1.38, C.metalDark, 2);
  }

  // -------------------------------------------------------------------------
  // ILLUMINATED CIRCLE K LED GAS PRICE PYLON SIGN (SW corner at Northwestern & Stadium)
  // -------------------------------------------------------------------------
  const pyWx = -26.4;
  const pyWz = -326.2;
  const pyLx = pyWx - b.x;
  const pyLz = pyWz - b.z;
  const pyG = gAt(pyWx, pyWz) + 0.295;
  const pyYaw = Math.atan2(1, 1.1); // angled toward Northwestern & W Stadium Ave traffic
  m.box(1.95, 0.48, 0.82, pyLx, pyG + 0.24, pyLz, C.brickTan, 1, pyYaw);
  m.box(0.42, 5.4, 0.36, pyLx, pyG + 2.95, pyLz, C.circleKWhite, 4, pyYaw);
  m.box(2.15, 3.15, 0.46, pyLx, pyG + 4.45, pyLz, C.charcoal, 2, pyYaw);
  m.box(2.24, 0.14, 0.52, pyLx, pyG + 6.05, pyLz, C.circleKRed, 4, pyYaw);

  const model = m.finish(b.name);
  freezeGroup(model);

  // Backlit Circle K fascia signs on store + all 4 faces of fuel canopy
  makeSignMesh(
    scene, b, 'Circle K signs', 1024, 256,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: C.circleKRed,
      stripe: C.circleKOrange,
      fg: '#ffffff',
      title: 'CIRCLE K',
      subtitle: 'FUEL · COFFEE · COLD DRINKS',
      font: '900 108px system-ui, sans-serif',
      badge: 'K',
      badgeBg: '#ffffff',
    }),
    [
      { w: 7.4, h: 1.05, x: 0, y: wallH + 0.45, z: sfz + 0.16, yaw: 0 },
      { w: 6.4, h: 0.92, x: canLx, y: canG + clearH + 0.65, z: canLz + canD * 0.5 + 0.14, yaw: 0 },
      { w: 6.4, h: 0.92, x: canLx, y: canG + clearH + 0.65, z: canLz - canD * 0.5 - 0.14, yaw: Math.PI },
      { w: 4.8, h: 0.92, x: canLx - canW * 0.5 - 0.14, y: canG + clearH + 0.65, z: canLz, yaw: -Math.PI / 2 },
      { w: 4.8, h: 0.92, x: canLx + canW * 0.5 + 0.14, y: canG + clearH + 0.65, z: canLz, yaw: Math.PI / 2 },
    ],
    0.58
  );

  // Illuminated double-sided LED Gas Price Pylon artwork
  const cP = Math.cos(pyYaw), sP = Math.sin(pyYaw);
  makeSignMesh(
    scene, b, 'Circle K price pylon', 512, 768,
    (ctx, w, h) => {
      ctx.fillStyle = '#1d2126';
      ctx.fillRect(0, 0, w, h);
      // Red Circle K header
      ctx.fillStyle = C.circleKRed;
      ctx.fillRect(0, 0, w, 210);
      ctx.fillStyle = C.circleKOrange;
      ctx.fillRect(0, 190, w, 24);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 84px system-ui, sans-serif';
      ctx.fillText('CIRCLE K', w * 0.5, 98);
      // LED fuel grade rows
      const rows = [
        ['UNLEADED', '3.29', '#ff4b3a'],
        ['PLUS', '3.59', '#ff9933'],
        ['PREMIUM', '3.89', '#ffd447'],
        ['DIESEL', '3.69', '#57e378'],
      ];
      rows.forEach(([label, price, col], idx) => {
        const y = 265 + idx * 116;
        ctx.fillStyle = '#111418';
        ctx.fillRect(28, y - 40, w - 56, 88);
        ctx.strokeStyle = '#39404a';
        ctx.lineWidth = 4;
        ctx.strokeRect(28, y - 40, w - 56, 88);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#dce2e8';
        ctx.font = '800 34px system-ui, sans-serif';
        ctx.fillText(label, 48, y + 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = col;
        ctx.font = '900 58px monospace';
        ctx.fillText(price, w - 48, y + 4);
      });
    },
    [
      { w: 2.02, h: 3.0, x: pyLx + sP * 0.25, y: pyG + 4.45, z: pyLz + cP * 0.25, yaw: pyYaw },
      { w: 2.02, h: 3.0, x: pyLx - sP * 0.25, y: pyG + 4.45, z: pyLz - cP * 0.25, yaw: pyYaw + Math.PI },
    ],
    0.72
  );

  return model;
}

// ============================================================================
// 2. FUSE APARTMENTS WITH FLAGSHIP CVS PHARMACY & RETAIL PODIUM (256639574)
// ============================================================================
function buildFuse(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.2;
  const podiumH = 4.65;
  const totalH = 18.5;

  // Contemporary 5-story mixed-use body (dark charcoal retail podium + warm brick/slate residential upper)
  m.footprint(podiumH - baseDrop, C.charcoal, 2, baseDrop);
  m.footprint(totalH - podiumH, C.brick, 1, podiumH);
  m.footprint(0.24, C.slateRoof, 2, totalH);
  m.footprint(0.55, C.limestoneLight, 3, podiumH - 0.25);

  // Subtle rooftop mechanical penthouses
  m.box(22, 1.8, 12, -14, totalH + 0.9, -18, C.metalDark, 2);
  m.box(18, 1.8, 12, 16, totalH + 0.9, 14, C.metalDark, 2);

  // Bounding extents of FUSE in local coordinates
  const minX = -98.2 - b.x; // West Northwestern Ave face (~ -40.9)
  const maxX = -16.2 - b.x; // East face (~ +41.1)
  const minZ = -508.2 - b.z; // North face (~ -40.8)
  const maxZ = -426.7 - b.z; // South Dodge St face (~ +40.7)

  // Upper 4-story modern student-housing window bands + contrasting vertical stucco/charcoal accent bays
  function addUpperResidentialWall(isNS, fixedCoord, spanMin, spanMax, sign) {
    const span = spanMax - spanMin;
    const bays = Math.max(8, Math.floor(span / 4.8));
    const step = span / bays;
    for (let i = 0; i < bays; i++) {
      const u = spanMin + (i + 0.5) * step;
      // Alternating contemporary charcoal/stucco accent piers matching modern FUSE design
      if (i % 4 === 0) {
        if (isNS) m.box(step * 0.92, totalH - podiumH, 0.34, u, (totalH + podiumH) * 0.5, fixedCoord + sign * 0.14, C.stucco, 3);
        else m.box(0.34, totalH - podiumH, step * 0.92, fixedCoord + sign * 0.14, (totalH + podiumH) * 0.5, u, C.stucco, 3);
      }
      for (let fl = 0; fl < 4; fl++) {
        const fy = podiumH + 1.85 + fl * 3.25;
        const warm = (i + fl * 3) % 3 === 1;
        const col = warm ? C.glassWarmA : C.glassCool;
        const fin = warm ? 5 : 6;
        if (isNS) {
          m.box(step * 0.68, 1.95, 0.18, u, fy, fixedCoord + sign * 0.24, col, fin);
          m.box(step * 0.72, 0.14, 0.24, u, fy - 1.02, fixedCoord + sign * 0.26, C.metalDark, 2);
        } else {
          m.box(0.18, 1.95, step * 0.68, fixedCoord + sign * 0.24, fy, u, col, fin);
          m.box(0.24, 0.14, step * 0.72, fixedCoord + sign * 0.26, fy - 1.02, u, C.metalDark, 2);
        }
      }
    }
    // Crisp top coping cornice
    if (isNS) m.box(span + 0.5, 0.45, 0.55, (spanMin + spanMax) * 0.5, totalH - 0.1, fixedCoord + sign * 0.15, C.limestoneLight, 3);
    else m.box(0.55, 0.45, span + 0.5, fixedCoord + sign * 0.15, totalH - 0.1, (spanMin + spanMax) * 0.5, C.limestoneLight, 3);
  }

  addUpperResidentialWall(false, minX, minZ + 2, maxZ - 2, -1); // West Northwestern Ave
  addUpperResidentialWall(false, maxX, minZ + 2, maxZ - 2, 1);  // East
  addUpperResidentialWall(true, minZ, minX + 2, maxX - 2, -1);  // North
  addUpperResidentialWall(true, maxZ, minX + 2, maxX - 2, 1);   // South Dodge St

  // -------------------------------------------------------------------------
  // FLAGSHIP GROUND-FLOOR CVS PHARMACY (NW corner facing Northwestern Ave & Mackey Arena!)
  // World coords: x ≈ -98.2, z = -506 .. -481 (plus north return z ≈ -508.2, x = -98 .. -84)
  // -------------------------------------------------------------------------
  const cvsZ0 = -505.5 - b.z;
  const cvsZ1 = -481.5 - b.z;
  const cvsZm = (cvsZ0 + cvsZ1) * 0.5;
  const cvsSpan = cvsZ1 - cvsZ0;
  // Crisp white & red CVS Pharmacy architectural fascia wrap on West + North corner
  m.box(0.55, 1.28, cvsSpan + 0.6, minX - 0.22, 3.85, cvsZm, C.cvsWhite, 4);
  m.box(0.60, 0.22, cvsSpan + 0.65, minX - 0.24, 4.46, cvsZm, C.cvsRed, 4);
  m.box(0.60, 0.16, cvsSpan + 0.65, minX - 0.24, 3.22, cvsZm, C.cvsRed, 4);
  // North return fascia
  const cvsNorthX = (-91.2) - b.x;
  m.box(14.0, 1.28, 0.55, cvsNorthX, 3.85, minZ - 0.22, C.cvsWhite, 4);
  m.box(14.1, 0.22, 0.60, cvsNorthX, 4.46, minZ - 0.24, C.cvsRed, 4);
  // Floor-to-ceiling brightly lit CVS Pharmacy retail windows + automatic sliding double glass doors
  for (let i = 0; i < 7; i++) {
    const pz = cvsZ0 + 1.6 + i * 3.45;
    const isEntry = i === 3;
    m.box(0.16, isEntry ? 2.85 : 2.55, 3.05, minX - 0.12, isEntry ? 1.52 : 1.78, pz, isEntry ? C.glowWhite : C.glassWarmB, 5);
    m.box(0.24, 3.15, 0.16, minX - 0.16, 1.65, pz - 1.72, C.metalSilver, 4);
  }
  // Projecting CVS entrance canopy over automatic sliding doors
  m.box(1.65, 0.24, 5.2, minX - 0.85, 3.16, cvsZm, C.cvsRed, 4);
  m.box(1.35, 0.06, 4.6, minX - 0.78, 3.02, cvsZm, C.glowWhite, 5);
  // Iconic double-sided projecting vertical red CVS corner blade sign (visible down Northwestern Ave!)
  m.box(1.55, 2.65, 0.24, minX - 1.05, 5.95, cvsZ0 + 0.8, C.cvsRed, 4);

  // -------------------------------------------------------------------------
  // STADIUM UNIVERSITY BOOK STORE (just south of CVS along Northwestern Ave: z = -480..-464)
  // -------------------------------------------------------------------------
  const bsZ = -472.5 - b.z;
  m.box(0.50, 1.12, 15.2, minX - 0.20, 3.85, bsZ, '#1a1b1e', 2);
  m.box(0.56, 0.14, 15.3, minX - 0.22, 3.26, bsZ, '#d8b468', 4);
  for (let i = 0; i < 4; i++) {
    const pz = bsZ - 5.4 + i * 3.6;
    m.box(0.16, 2.55, 3.1, minX - 0.12, 1.75, pz, i % 2 === 0 ? C.glassWarmA : C.glassMid, i % 2 === 0 ? 5 : 6);
  }

  // Sleek FUSE Residential Lobby Portal (SW corner along Northwestern Ave: z = -454..-442)
  const fuseZ = -448.0 - b.z;
  m.box(1.85, 0.28, 8.6, minX - 0.92, 3.75, fuseZ, C.metalDark, 2);
  m.box(1.45, 0.06, 7.6, minX - 0.85, 3.59, fuseZ, C.glowWhite, 5);
  m.box(0.18, 3.15, 7.2, minX - 0.12, 1.72, fuseZ, C.glassWarmB, 5);

  // -------------------------------------------------------------------------
  // SOUTH DODGE ST RETAIL: SUBWAY (-43.7, -426.8) & JIMMY JOHN'S (-33.6, -426.8)
  // -------------------------------------------------------------------------
  const subX = -43.7 - b.x;
  const jjX = -33.6 - b.x;
  // Subway storefront
  m.box(8.8, 1.05, 0.48, subX, 3.85, maxZ + 0.20, '#0a7a45', 4);
  m.box(8.8, 0.14, 0.54, subX, 3.28, maxZ + 0.22, '#ffe049', 4);
  m.box(7.8, 2.55, 0.16, subX, 1.72, maxZ + 0.14, C.glassWarmB, 5);
  // Jimmy John's storefront
  m.box(8.8, 1.05, 0.48, jjX, 3.85, maxZ + 0.20, '#1c1d20', 2);
  m.box(8.8, 0.14, 0.54, jjX, 3.28, maxZ + 0.22, '#cc1c24', 4);
  m.box(7.8, 2.55, 0.16, jjX, 1.72, maxZ + 0.14, C.glassWarmA, 5);

  const model = m.finish(b.name);
  freezeGroup(model);

  // Backlit CVS Pharmacy channel-letter signage (West Northwestern Ave main facade + North return)
  makeSignMesh(
    scene, b, 'FUSE CVS Pharmacy sign', 1024, 224,
    (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = C.cvsRed;
      ctx.fillRect(0, 0, w, 16);
      ctx.fillRect(0, h - 16, w, 16);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = C.cvsRed;
      ctx.font = '900 112px system-ui, sans-serif';
      ctx.fillText('CVS pharmacy', w * 0.5, h * 0.48, w - 56);
    },
    [
      { w: 13.5, h: 1.12, x: minX - 0.53, y: 3.85, z: cvsZm, yaw: -Math.PI / 2 },
      { w: 9.8, h: 1.08, x: cvsNorthX, y: 3.85, z: minZ - 0.53, yaw: Math.PI },
    ],
    0.62
  );

  // Double-sided red CVS vertical corner blade sign
  makeSignMesh(
    scene, b, 'FUSE CVS blade sign', 256, 384,
    (ctx, w, h) => {
      ctx.fillStyle = C.cvsRed;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 94px system-ui, sans-serif';
      ctx.fillText('CVS', w * 0.5, h * 0.42);
      ctx.font = '700 36px system-ui, sans-serif';
      ctx.fillText('PHARMACY', w * 0.5, h * 0.72);
    },
    [
      { w: 1.48, h: 2.55, x: minX - 1.05, y: 5.95, z: cvsZ0 + 0.94, yaw: 0 },
      { w: 1.48, h: 2.55, x: minX - 1.05, y: 5.95, z: cvsZ0 + 0.66, yaw: Math.PI },
    ],
    0.68
  );

  // University Book Store, FUSE, Subway & Jimmy John's signs on FUSE podium
  makeSignMesh(
    scene, b, 'FUSE University Book Store sign', 1024, 192,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: '#18191b', stripe: '#d8b468', fg: '#f3d896',
      title: 'UNIVERSITY BOOK STORE', subtitle: 'PURDUE BOOKS · SPIRIT GEAR',
      font: '700 66px Georgia, serif',
    }),
    [{ w: 12.2, h: 0.96, x: minX - 0.48, y: 3.85, z: bsZ, yaw: -Math.PI / 2 }],
    0.45
  );

  makeSignMesh(
    scene, b, 'FUSE Lobby sign', 512, 160,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: '#23282e', stripe: '#e0ad26', fg: '#ffffff',
      title: 'FUSE', subtitle: '720 NORTHWESTERN AVE',
      font: '900 78px system-ui, sans-serif',
    }),
    [{ w: 5.4, h: 0.85, x: minX - 1.86, y: 4.18, z: fuseZ, yaw: -Math.PI / 2 }],
    0.48
  );

  makeSignMesh(
    scene, b, 'FUSE Subway sign', 512, 160,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: '#087b46', stripe: '#ffe049', fg: '#ffe049',
      title: 'SUBWAY', subtitle: 'EAT FRESH',
      font: '900 76px system-ui, sans-serif',
    }),
    [{ w: 7.4, h: 0.92, x: subX, y: 3.85, z: maxZ + 0.48, yaw: 0 }],
    0.50
  );

  makeSignMesh(
    scene, b, 'FUSE Jimmy Johns sign', 512, 160,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: '#1c1d20', stripe: '#cc1c24', fg: '#ffffff',
      title: 'JIMMY JOHN’S', subtitle: 'FREAKY FAST SANDWICHES',
      font: '900 62px system-ui, sans-serif',
    }),
    [{ w: 7.4, h: 0.92, x: jjX, y: 3.85, z: maxZ + 0.48, yaw: 0 }],
    0.50
  );

  return model;
}

// ============================================================================
// 3. STADIUM AVE RETAIL STRIP (301606214 — Ohana Eats, Discount Den, Domino's)
// ============================================================================
function buildStadiumRetailStrip(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.1;
  const retailH = 4.25;
  const eaveH = 10.85;

  // Ground-floor retail base + warm brick & cream upper apartment stories
  m.footprint(retailH - baseDrop, C.charcoal, 2, baseDrop);
  m.footprint(eaveH - retailH, C.brickWarm, 1, retailH);
  m.footprint(0.28, C.limestoneLight, 3, retailH - 0.14);
  m.footprint(0.32, C.limestoneLight, 3, eaveH - 0.10);

  // Signature seafoam-green standing-seam hipped & gabled metal roof (verified on Esri aerial!)
  const mainRoof = new T.ConeGeometry(19.5, 4.1, 4)
    .rotateY(Math.PI / 4)
    .scale(1.22, 1, 0.92)
    .translate(4.5, eaveH + 2.05, -2.0);
  m.add(mainRoof, C.greenRoof, 2);
  const westWingRoof = new T.ConeGeometry(12.2, 3.2, 4)
    .rotateY(Math.PI / 4)
    .scale(1.05, 1, 0.85)
    .translate(-11.0, eaveH + 1.55, 4.5);
  m.add(westWingRoof, C.greenRoofDark, 2);

  // South retail facade facing W/E Stadium Ave (z ≈ -318.0, local z ≈ +13.9)
  const sfz = -318.0 - b.z;
  const minX = 7.3 - b.x;
  const maxX = 46.5 - b.x;

  // Upper 2 stories of crisp apartment windows facing Stadium Ave & Allen St
  for (let i = 0; i < 9; i++) {
    const ux = minX + 2.2 + i * 4.35;
    for (const fy of [6.15, 8.95]) {
      const warm = (i + Math.round(fy)) % 3 === 1;
      m.box(2.15, 1.85, 0.18, ux, fy, sfz + 0.18, warm ? C.glassWarmA : C.glassCool, warm ? 5 : 6);
      m.box(2.30, 0.14, 0.26, ux, fy - 0.98, sfz + 0.22, C.limestoneLight, 3);
    }
  }
  // West face upper windows facing Allen St / Circle K
  const wfx = 7.2 - b.x;
  for (let i = 0; i < 4; i++) {
    const uz = -334.0 - b.z + i * 4.4;
    for (const fy of [6.15, 8.95]) {
      m.box(0.18, 1.85, 2.0, wfx - 0.18, fy, uz, i % 2 ? C.glassWarmA : C.glassCool, i % 2 ? 5 : 6);
    }
  }

  // Three distinct ground-floor retail storefronts along Stadium Ave:
  // 1. OHANA EATS (west bay: x = 8.0..17.5)
  const ohanaX = 12.6 - b.x;
  m.box(9.2, 1.08, 0.44, ohanaX, 3.62, sfz + 0.24, '#2d2d34', 2);
  m.box(8.4, 2.55, 0.18, ohanaX, 1.65, sfz + 0.16, C.glassWarmB, 5);
  m.box(9.4, 0.18, 1.05, ohanaX, 3.04, sfz + 0.52, '#3d5846', 4);

  // 2. DISCOUNT DEN (center hero bay: x = 18.2..36.2 — Purdue's iconic pop shop!)
  const denX = 27.2 - b.x;
  m.box(17.4, 1.18, 0.48, denX, 3.66, sfz + 0.26, C.denRed, 4);
  m.box(17.6, 0.14, 0.54, denX, 3.04, sfz + 0.28, C.denYellow, 4);
  for (let i = 0; i < 5; i++) {
    const ux = denX - 6.6 + i * 3.3;
    m.box(2.9, 2.55, 0.18, ux, 1.65, sfz + 0.16, i === 2 ? C.glowWhite : C.glassWarmB, 5);
  }

  // 3. DOMINO'S PIZZA (east bay: x = 37.0..46.0)
  const domX = 41.6 - b.x;
  m.box(8.8, 1.08, 0.44, domX, 3.62, sfz + 0.24, '#006491', 4);
  m.box(8.8, 0.14, 0.50, domX, 3.04, sfz + 0.26, '#e31837', 4);
  m.box(7.8, 2.55, 0.18, domX, 1.65, sfz + 0.16, C.glassWarmA, 5);

  const model = m.finish('Stadium Ave Shops (Discount Den)');
  freezeGroup(model);

  makeSignMesh(
    scene, b, 'Ohana Eats sign', 512, 160,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: '#2c2d34', stripe: '#f0ce89', fg: '#f6dfaa',
      title: 'OHANA EATS', subtitle: 'HAWAIIAN GRILL & POKE',
      font: '900 62px system-ui, sans-serif',
    }),
    [{ w: 8.6, h: 0.94, x: ohanaX, y: 3.62, z: sfz + 0.50, yaw: 0 }],
    0.48
  );

  makeSignMesh(
    scene, b, 'Discount Den sign', 1024, 192,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: C.denRed, stripe: C.denYellow, fg: '#fff3a8',
      title: 'DISCOUNT DEN', subtitle: 'DEN POPS · SNACKS · CANDY · BOOKS',
      font: '900 84px system-ui, sans-serif',
    }),
    [{ w: 15.8, h: 1.04, x: denX, y: 3.66, z: sfz + 0.54, yaw: 0 }],
    0.58
  );

  makeSignMesh(
    scene, b, 'Dominos Stadium sign', 512, 160,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: '#006491', stripe: '#e31837', fg: '#ffffff',
      title: 'Domino’s', subtitle: 'PIZZA · DELIVERY · CARRYOUT',
      font: '900 72px system-ui, sans-serif',
    }),
    [{ w: 8.2, h: 0.94, x: domX, y: 3.62, z: sfz + 0.50, yaw: 0 }],
    0.52
  );

  return model;
}

// ============================================================================
// 4. INSOMNIA COOKIES & RENU HAIR STUDIO (305920203 — 124 E Stadium Ave)
// ============================================================================
function buildInsomniaStrip(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.0;
  const wallH = 4.65;

  m.footprint(wallH - baseDrop, C.brickDeep, 1, baseDrop);
  m.footprint(0.45, C.limestone, 3, wallH);
  m.footprint(0.18, C.slateRoof, 2, wallH + 0.45);

  const sfz = -322.2 - b.z;
  const insX = 66.4 - b.x;
  const renuX = 72.1 - b.x;

  // Insomnia Cookies (west half — deep purple late-night fascia + warm bakery glow!)
  m.box(5.4, 1.05, 0.40, insX, 3.68, sfz + 0.22, C.insomniaPurple, 4);
  m.box(4.8, 2.55, 0.16, insX, 1.65, sfz + 0.16, C.glassWarmB, 5);
  m.box(5.5, 0.22, 0.95, insX, 3.08, sfz + 0.50, '#442b75', 4);

  // Renu Hair Studio (east half — warm espresso salon fascia + glowing glass)
  m.box(5.0, 1.05, 0.40, renuX, 3.68, sfz + 0.22, '#3d3339', 2);
  m.box(4.4, 2.55, 0.16, renuX, 1.65, sfz + 0.16, C.glassWarmA, 5);

  const model = m.finish('Insomnia Cookies & Renu Hair Studio');
  freezeGroup(model);

  makeSignMesh(
    scene, b, 'Insomnia Cookies sign', 512, 160,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: C.insomniaPurple, stripe: '#f5c542', fg: '#f8f0ff',
      title: 'INSOMNIA COOKIES', subtitle: 'WARM COOKIES · LATE NIGHT',
      font: '900 46px system-ui, sans-serif',
    }),
    [{ w: 5.1, h: 0.92, x: insX, y: 3.68, z: sfz + 0.46, yaw: 0 }],
    0.58
  );

  makeSignMesh(
    scene, b, 'Renu Hair Studio sign', 512, 160,
    (ctx, w, h) => drawBanner(ctx, w, h, {
      bg: '#3d3339', stripe: '#d9bfa3', fg: '#f7ead9',
      title: 'RENU HAIR STUDIO', subtitle: 'SALON & STYLING',
      font: '700 44px Georgia, serif',
    }),
    [{ w: 4.7, h: 0.92, x: renuX, y: 3.68, z: sfz + 0.46, yaw: 0 }],
    0.45
  );

  return model;
}

const builders = new Map([
  [345144282, buildCircleK],
  [256639574, buildFuse],
  [301606214, buildStadiumRetailStrip],
  [305920203, buildInsomniaStrip],
]);

export function buildNorthwesternStadium(scene, world, finishMaterial) {
  const signGroup = new T.Group();
  signGroup.name = 'Northwestern & Stadium Retail Signs';
  scene.add(signGroup);
  _activeSignGroup = signGroup;

  const built = [];
  for (const id of northwesternStadiumIds) {
    const b = world.buildings.find(item => item.id === id);
    if (!b) continue;
    const fn = builders.get(id);
    if (fn) built.push(fn(scene, b, finishMaterial, world));
  }
  _activeSignGroup = null;

  return (x, z, active = true) => {
    const dist = Math.hypot(x + 20, z + 400);
    signGroup.visible = active && dist < 320;
    const bVis = active && dist < 640;
    for (let i = 0; i < built.length; i++) built[i].visible = bVis;
  };
}
