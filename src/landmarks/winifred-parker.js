import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';

// ============================================================================
// WINIFRED PARKER HALL (formerly Third Street Suites, OSM 327303065) — 22.2m
// ============================================================================
// Verified against Esri high-res ortho & Purdue Third Street Student Success Corridor
// photography:
// - 6-story contemporary Purdue red-brick & Indiana limestone residence hall matching
//   its twin Frieda Parker Hall, with signature angled SE white-louvered glass commons
//   corner and 4 projecting silver-aluminum south retail entry canopies.
// - Recessed ground-floor (y = 0..4.65m) see-through retail & lounge bays behind clear
//   dark-mullioned storefront glass along 3rd Street Mall:
//   * SW Corner (x = -577.2..-556.8): STARBUCKS — green Siren signage, glowing espresso
//     bar, pastry case, menu boards, green-apron baristas, window bar stools & interior
//     café tables with seated students drinking coffee & working on laptops.
//   * Center-East (x = -556.2..-541.4): 3RD STREET MARKET — campus convenience store
//     with illuminated back-wall drink coolers, stocked snack/grocery gondola aisles,
//     grab-and-go display, checkout counter, cashier & shopping students inside.
//   * SE Angled Glass Corner (x = -540.5..-533.0): Residence Hall Study Commons & lounge
//     with seated students visible behind the full-height glass corner.
// - Lively outdoor 3rd Street Mall terrace & plaza (x = -583..-522, z = 121.2..136.5):
//   4 raised concrete-and-cedar seat-wall planter beds, 12+ outdoor café & group tables,
//   Starbucks-green & Purdue Old Gold umbrellas, 40+ outdoor patio/lounge chairs,
//   chalkboard A-frames, bike racks, and 25+ seated/chatting Purdue students.
//
// Performance: main architecture uses shared landmarkBuilder (1 draw call); outdoor
// terrace, interiors, seated patrons, transparent glass, and backlit signage atlas are
// merged into 5 distance-culled draw calls (0 draw calls outside 3rd Street Mall).

export const WINIFRED_PARKER_ID = 327303065;
export const WINIFRED_PARKER_HEIGHT = 22.2;

export const winifredParkerLandmarks = [
  [
    'Winifred Parker Hall',
    'Winifred Parker Hall (Third Street Suites)',
    -553.5,
    102.0,
    [-554.0, 138.0, 0.14],
    '1196 Third St.',
    [-554.0, 132.0],
    [-554.0, 118.0],
  ],
  [
    'Starbucks (3rd Street)',
    'Starbucks · Winifred Parker Hall',
    -567.0,
    120.8,
    [-567.5, 134.5, 0.10],
    '1196 Third St. (SW Corner)',
    [-567.5, 128.0],
    [-567.0, 119.5],
  ],
  [
    '3rd Street Market',
    '3rd Street Market · Winifred Parker Hall',
    -548.8,
    120.8,
    [-548.8, 134.5, 0.10],
    '1196 Third St.',
    [-548.8, 128.0],
    [-548.8, 119.5],
  ],
];

// Thin the overgrown OSM double-row of 18 ornamental saplings along z=127.6..131.3
// down to 4 airy deciduous plaza trees framing the raised planter beds so Starbucks,
// 3rd Street Market, and the outdoor seating terrace aren't buried behind foliage.
const KEEP_PLAZA_TREES = [
  [-573.0, 128.0],
  [-562.5, 130.1],
  [-541.8, 130.8],
  [-524.5, 128.9],
];

export function isWinifredParkerPrunedTree(x, z) {
  if (x < -576.0 || x > -520.0 || z < 126.5 || z > 132.2) return false;
  for (let i = 0; i < KEEP_PLAZA_TREES.length; i++) {
    if (Math.hypot(x - KEEP_PLAZA_TREES[i][0], z - KEEP_PLAZA_TREES[i][1]) < 1.3) return false;
  }
  return true;
}

export function isWinifredParkerPlazaExclusion(x, z) {
  return x > -584.5 && x < -520.0 && z > 120.0 && z < 137.0;
}

const P = {
  brick: '#935444',
  brickDeep: '#7f4739',
  brickWarm: '#a05d4c',
  limestone: '#cfc4b0',
  limestoneLight: '#dcd2c0',
  limestoneShade: '#b5aa97',
  concrete: '#a8a69e',
  concreteDark: '#7b7c7a',
  metalSilver: '#bec6cc',
  metalDark: '#2c3137',
  bronzeMullion: '#272c32',
  roofMembrane: '#c9c8c2',
  roofDark: '#4d5258',
  glassCool: '#4b6678',
  glassMid: '#5a788b',
  glassWarmA: '#e0ab5d',
  glassWarmB: '#ecc478',
  soffitGlow: '#f6d899',
  sbGreen: '#00704a',
  sbDark: '#1e3932',
  walnut: '#5c3c26',
  woodWarm: '#8c5d38',
  cedar: '#9b6a42',
  purdueGold: '#cfb991',
  goldBright: '#d9b45a',
  marketGreen: '#3b7a4a',
  creamWall: '#e6ded0',
  coolerGlow: '#e7f5ff',
};

const JACKETS = ['#2b3e54', '#7e363c', '#3c5a46', '#c9a664', '#4d445c', '#8c553b', '#2c3138', '#4a6b78', '#a04e42', '#525b49'];
const PANTS = ['#27323d', '#31373d', '#4a463d', '#252f3e', '#383430'];
const SKINS = ['#d8ad8e', '#c5906e', '#9e6b4f', '#7a4d35', '#e4bea2'];
const HAIRS = ['#26201c', '#4a3525', '#1d1c20', '#7a5939', '#3b2b20'];

function ringWinding(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    area += ax * bz - bx * az;
  }
  return area;
}

function addPrism(m, worldPts, ox, oz, yBot, yTop, color, finish = 0) {
  if (worldPts.length < 3 || yTop <= yBot) return;
  const shape = new T.Shape(worldPts.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz))));
  const geo = new T.ExtrudeGeometry(shape, { depth: yTop - yBot, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, yBot, 0);
  m.add(geo, color, finish);
}

// Sutherland-Hodgman half-plane clip: keeps points with a*x + b*z <= c
function clipHalfPlane(ring, a, b, c) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % ring.length];
    const d1 = a * p1[0] + b * p1[1] - c;
    const d2 = a * p2[0] + b * p2[1] - c;
    if (d1 <= 1e-5) out.push(p1);
    if ((d1 <= 1e-5) !== (d2 <= 1e-5)) {
      const t = d1 / (d1 - d2);
      out.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]);
    }
  }
  return out;
}

function makeCollector() {
  const parts = [];
  function push(geo, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const c = new T.Color(color);
    const arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, color);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, color);
  }
  function cone(r, h, segs, x, y, z, color, ry = 0) {
    const g = new T.ConeGeometry(r, h, segs);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    push(g, color);
  }
  function sphere(r, sw, sh, x, y, z, color) {
    const g = new T.SphereGeometry(r, sw, sh);
    g.translate(x, y, z);
    push(g, color);
  }
  function merge() {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
    parts.length = 0;
    return merged;
  }
  return { box, cyl, cone, sphere, merge };
}

function makeEdgeFrame(m, ox, oz, a, b, winding) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const span = Math.hypot(dx, dz);
  const mx = (a[0] + b[0]) * 0.5 - ox;
  const mz = (a[1] + b[1]) * 0.5 - oz;
  const angle = Math.atan2(dz, -dx) + (winding < 0 ? Math.PI : 0);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const toLocal = (px, pz) => [mx + px * c + pz * s, mz - px * s + pz * c];

  return {
    span,
    angle,
    box(w, h, d, px, y, pz, color, finish = 0) {
      if (w <= 0.01 || h <= 0.01 || d <= 0.01) return;
      const [wx, wz] = toLocal(px, pz);
      m.box(w, h, d, wx, y, wz, color, finish, angle);
    },
    quad(w, h, px, y, pz, color, finish = 0) {
      if (w <= 0.01 || h <= 0.01) return;
      const [wx, wz] = toLocal(px, pz);
      m.add(new T.PlaneGeometry(w, h).rotateY(angle).translate(wx, y, wz), color, finish);
    },
  };
}

// Single merged signage atlas for Starbucks, 3rd Street Market, Winifred Parker Hall & chalkboard A-frames
function buildSignAtlas(scene, origin, items) {
  if (typeof document === 'undefined' || !items.length) return null;
  const cols = 1024;
  const rowH = 224;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rowH * items.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const geos = [];
  items.forEach((item, idx) => {
    const y0 = idx * rowH;
    ctx.save();
    ctx.translate(0, y0);
    item.draw(ctx, cols, rowH);
    ctx.restore();

    for (const p of item.placements) {
      const plane = new T.PlaneGeometry(p.w, p.h);
      if (p.rx) plane.rotateX(p.rx);
      if (p.yaw) plane.rotateY(p.yaw);
      plane.translate(p.x - origin.x, p.y - origin.y, p.z - origin.z);
      const uv = plane.attributes.uv;
      const vTop = 1 - idx / items.length;
      const vBot = 1 - (idx + 1) / items.length;
      for (let k = 0; k < uv.count; k++) {
        uv.setY(k, vBot + uv.getY(k) * (vTop - vBot));
      }
      geos.push(plane);
    }
  });

  const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos);
  if (geos.length > 1) for (const g of geos) g.dispose();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.45,
    metalness: 0.08,
    emissive: new T.Color('#ffffff'),
    emissiveMap: map,
    emissiveIntensity: 0.35,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Winifred Parker Starbucks & Market signage';
  mesh.position.set(origin.x, origin.y, origin.z);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  return { mesh, mat, map };
}

function drawStarbucksSiren(ctx, cx, cy, r) {
  ctx.fillStyle = P.sbGreen;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4f7f2';
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
  ctx.stroke();
  // Stylized white siren crown + silhouette waves
  ctx.fillStyle = '#f4f7f2';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.05, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  // 3-point crown
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.26, cy - r * 0.30);
  ctx.lineTo(cx - r * 0.14, cy - r * 0.56);
  ctx.lineTo(cx, cy - r * 0.36);
  ctx.lineTo(cx, cy - r * 0.62);
  ctx.lineTo(cx + r * 0.14, cy - r * 0.36);
  ctx.lineTo(cx + r * 0.26, cy - r * 0.56);
  ctx.lineTo(cx + r * 0.26, cy - r * 0.30);
  ctx.closePath();
  ctx.fill();
  // Flowing twin waves below
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * r * 0.32, cy + r * 0.30, r * 0.22, r * 0.34, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = P.sbGreen;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.02, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

export function buildWinifredParker(scene, world, finishMaterial) {
  const b = world.buildings.find(item => item.id === WINIFRED_PARKER_ID);
  if (!b) return { update() {}, dispose() {} };

  const m = landmarkBuilder(scene, b, finishMaterial);
  const baseDrop = -1.1;
  const gfTop = 4.65;
  const roofY = WINIFRED_PARKER_HEIGHT;

  // =========================================================================
  // 1. ARCHITECTURAL SHELL (Floors 2-6 full OSM footprint + Recessed GF bay!)
  // =========================================================================
  // Ground floor solid masonry core is clipped at z <= 115.6 so the entire
  // south retail frontage (Starbucks + 3rd Street Market + SE Glass Lounge,
  // x = -577.5..-532.6, z = 115.6..123.0) is an OPEN 5.2m-deep 3D interior!
  const gfCoreRing = clipHalfPlane(b.ring, 0, 1, 115.6);
  addPrism(m, gfCoreRing, b.x, b.z, baseDrop, gfTop, P.limestone, 3);

  // Full 6-story upper residence hall massing (Floors 2..6: y = 4.65..22.2m)
  addPrism(m, b.ring, b.x, b.z, gfTop, gfTop + 0.42, P.limestoneLight, 3);
  addPrism(m, b.ring, b.x, b.z, gfTop + 0.42, roofY - 0.55, P.brick, 1);
  addPrism(m, b.ring, b.x, b.z, roofY - 0.55, roofY, P.limestoneLight, 3);
  addPrism(m, b.ring, b.x, b.z, roofY, roofY + 0.18, P.roofMembrane, 4);

  // Rooftop mechanical penthouses strictly inside the L-shaped footprint
  for (const [px, pz, w, h, d] of [
    [-555.0, 111.5, 32.0, 1.95, 7.5],
    [-535.0, 82.0, 8.2, 2.05, 22.0],
    [-545.0, 52.0, 14.0, 1.85, 9.5],
  ]) {
    m.box(w, h, d, px - b.x, roofY + h * 0.5, pz - b.z, P.roofDark, 2);
    m.box(w + 0.35, 0.16, d + 0.35, px - b.x, roofY + h + 0.08, pz - b.z, P.metalSilver, 4);
  }

  // Interior floor slab & warm ceiling soffit spanning the recessed ground-floor retail bay
  const bayFloorY = 0.06;
  addPrism(m, b.ring, b.x, b.z, baseDrop, bayFloorY, P.concrete, 4);
  // Warm interior ceiling underside above Starbucks / Market / Lounge
  m.box(46.0, 0.24, 6.2, -555.5 - b.x, gfTop - 0.12, 118.4 - b.z, P.creamWall, 4);

  // Structural Indiana limestone columns & dark-bronze storefront framing along the south glass wall
  const southZ = 120.75;
  const pierXs = [-577.3, -571.6, -565.8, -560.2, -556.5, -551.2, -546.0, -540.9];
  for (const px of pierXs) {
    const isMajor = px === -577.3 || px === -556.5 || px === -540.9;
    m.box(isMajor ? 0.72 : 0.44, gfTop + 0.1, isMajor ? 0.68 : 0.42, px - b.x, gfTop * 0.5, southZ - b.z, P.limestoneLight, 3);
  }
  // Low limestone storefront knee-wall bulkhead (y = 0..0.46m) under display glass (skip doorways!)
  for (const [x0, x1] of [[-577.3, -572.4], [-569.6, -556.5], [-556.5, -550.2], [-547.4, -540.9]]) {
    const xm = (x0 + x1) * 0.5;
    m.box(x1 - x0, 0.46, 0.34, xm - b.x, 0.23, southZ - b.z, P.limestoneShade, 3);
  }
  // Horizontal dark bronze transom beam + vertical intermediate window mullions along south storefront
  m.box(37.0, 0.22, 0.26, -559.1 - b.x, 3.35, southZ - b.z, P.bronzeMullion, 0);
  m.box(37.0, 0.20, 0.26, -559.1 - b.x, gfTop - 0.12, southZ - b.z, P.bronzeMullion, 0);
  for (let x = -575.6; x <= -542.2; x += 1.95) {
    m.box(0.08, gfTop - 0.5, 0.16, x - b.x, (gfTop + 0.4) * 0.5, southZ - b.z, P.bronzeMullion, 0);
  }
  // West Starbucks corner return framing (x = -579.2, z = 114.2..118.6) & SW vestibule doors
  m.box(0.48, gfTop + 0.1, 0.48, -579.2 - b.x, gfTop * 0.5, 118.6 - b.z, P.limestoneLight, 3);
  m.box(0.48, gfTop + 0.1, 0.48, -579.2 - b.x, gfTop * 0.5, 114.2 - b.z, P.limestoneLight, 3);
  m.box(0.24, 0.22, 4.6, -579.2 - b.x, 3.35, 116.4 - b.z, P.bronzeMullion, 0);

  // 4 SIGNATURE PROJECTING SILVER-ALUMINUM RETAIL ENTRY CANOPIES (verified on winifred_parker_aerial.jpg!)
  for (const cx of [-571.0, -562.2, -553.2, -544.8]) {
    m.box(6.4, 0.22, 2.55, cx - b.x, 4.02, southZ + 1.32 - b.z, P.metalSilver, 4);
    m.box(6.5, 0.08, 2.62, cx - b.x, 4.16, southZ + 1.32 - b.z, P.metalDark, 2);
    // Warm recessed soffit uplight strip under each canopy!
    m.box(5.6, 0.05, 0.36, cx - b.x, 3.89, southZ + 1.35 - b.z, P.soffitGlow, 5);
    // Crisp diagonal steel tie-rods suspending each canopy from the limestone belt
    for (const sx of [-2.4, 2.4]) {
      m.box(0.06, 0.06, 2.35, cx + sx - b.x, 4.45, southZ + 1.05 - b.z, P.metalDark, 0, 0.36);
    }
  }
  // West Starbucks entrance awning canopy (x = -579.3 -> -581.5, z = 117.3)
  m.box(2.2, 0.22, 4.4, -580.4 - b.x, 4.02, 116.6 - b.z, P.metalSilver, 4);
  m.box(0.32, 0.05, 3.8, -580.4 - b.x, 3.89, 116.6 - b.z, P.soffitGlow, 5);
  // Sleek dark-aluminum fascia sign backing housings mounted atop the projecting canopies
  m.box(7.56, 1.22, 0.16, -566.6 - b.x, 4.58, southZ + 2.55 - b.z, P.metalDark, 2);
  m.box(7.76, 1.22, 0.16, -549.0 - b.x, 4.58, southZ + 2.55 - b.z, P.metalDark, 2);
  m.box(0.16, 0.92, 4.32, -581.46 - b.x, 4.46, 116.6 - b.z, P.metalDark, 2);

  // SE ANGLED GLASS COMMONS PROW (pt[8] (-540.9, 120.8) -> pt[9] (-532.6, 123.0) -> pt[10] (-532.6, 118.2))
  // Full-height 6-story glass atrium corner with signature horizontal white sunshade louvers!
  const winding = ringWinding(b.ring);
  for (let i = 0; i < b.ring.length; i++) {
    const a = b.ring[i];
    const next = b.ring[(i + 1) % b.ring.length];
    const span = Math.hypot(next[0] - a[0], next[1] - a[1]);
    if (span < 1.6) continue;
    const wall = makeEdgeFrame(m, b.x, b.z, a, next, winding);

    // Edge 8: SE Angled Glass Commons Front (pt[8] -> pt[9])
    if (i === 8) {
      // Limestone vertical framing piers + 6 stories of gleaming curtain wall glass
      wall.box(0.55, roofY, 0.42, -span * 0.5 + 0.25, roofY * 0.5, 0.14, P.limestoneLight, 3);
      wall.box(0.55, roofY, 0.42, span * 0.5 - 0.25, roofY * 0.5, 0.14, P.limestoneLight, 3);
      // Floors 2-6 tall glass curtain wall with signature horizontal white aluminum louver fins
      wall.quad(span - 0.8, roofY - gfTop - 0.8, 0, (roofY + gfTop) * 0.5, 0.08, P.bronzeMullion, 0);
      const bays = 4;
      const bw = (span - 1.1) / bays;
      for (let fl = 0; fl < 5; fl++) {
        const fy = gfTop + 2.1 + fl * 3.35;
        for (let k = 0; k < bays; k++) {
          const u = -(span - 1.1) * 0.5 + (k + 0.5) * bw;
          const warm = (fl + k) % 2 === 0;
          wall.quad(bw - 0.14, 2.55, u, fy, 0.12, warm ? P.glassWarmA : P.glassMid, warm ? 5 : 6);
        }
        // Signature projecting cream-white sunshade louver blade on every floor!
        wall.box(span - 0.4, 0.20, 0.62, 0, fy + 1.48, 0.34, P.limestoneLight, 3);
      }
      // Ground-floor bronze transom & entry canopy over the SE lounge
      wall.box(span + 0.2, 0.24, 1.85, 0, 4.02, 0.92, P.metalSilver, 4);
      wall.box(span - 0.6, 0.05, 0.32, 0, 3.89, 0.95, P.soffitGlow, 5);
      wall.box(6.36, 0.98, 0.16, 0, 4.52, 1.76, P.metalDark, 2);
      continue;
    }

    // Edge 9: SE Main Residence Hall Portal (pt[9] -> pt[10], entrance at -532.6, 120.6)
    if (i === 9) {
      wall.box(span + 0.3, 0.28, 2.2, 0, 4.02, 1.1, P.metalSilver, 4);
      wall.box(span - 0.4, 0.06, 0.35, 0, 3.88, 1.15, P.soffitGlow, 5);
      // Tall upper glass stairwell bay
      for (let fl = 0; fl < 5; fl++) {
        const fy = gfTop + 2.1 + fl * 3.35;
        wall.quad(span - 1.2, 2.45, 0, fy, 0.12, fl % 2 === 0 ? P.glassWarmB : P.glassCool, fl % 2 === 0 ? 5 : 6);
        wall.box(span - 0.6, 0.18, 0.45, 0, fy + 1.42, 0.24, P.limestoneLight, 3);
      }
      continue;
    }

    // Upper-story (Floors 2-6) contemporary brick pilasters & grouped residence windows on all main walls
    wall.box(span + 0.14, 0.30, 0.28, 0, gfTop + 0.24, 0.10, P.limestoneLight, 3);
    wall.box(span + 0.16, 0.28, 0.30, 0, roofY - 0.24, 0.12, P.limestoneLight, 3);

    if (span >= 5.0) {
      const bays = Math.max(1, Math.min(12, Math.floor((span - 1.8) / 3.4)));
      const usable = span - 1.8;
      const step = usable / bays;
      // 5 upper residence stories (y = 6.6 .. 20.0m) + ground-floor dorm windows on non-retail north/east wings
      const startFloor = (i === 7 || i === 4 || i === 5 || i === 6) ? 1 : 0;
      for (let fl = startFloor; fl < 6; fl++) {
        const fy = fl === 0 ? 2.45 : (gfTop + 2.05 + (fl - 1) * 3.32);
        const fh = fl === 0 ? 2.55 : 2.18;
        for (let k = 0; k < bays; k++) {
          const u = -usable * 0.5 + (k + 0.5) * step;
          const ww = Math.min(2.15, step - 0.72);
          const warm = (fl * 7 + k * 3 + i) % 4 === 1;
          wall.quad(ww + 0.14, fh + 0.14, u, fy, 0.06, P.bronzeMullion, 0);
          wall.quad(ww, fh, u, fy, 0.10, warm ? (k % 2 ? P.glassWarmA : P.glassWarmB) : (k % 2 ? P.glassCool : P.glassMid), warm ? 5 : 6);
          wall.quad(0.07, fh, u, fy, 0.12, P.bronzeMullion, 0);
          wall.box(ww + 0.24, 0.14, 0.22, u, fy - fh * 0.5 - 0.08, 0.08, P.limestone, 3);
        }
      }
      // Subtle vertical brick pilasters every 2 bays
      for (let k = 0; k <= bays; k += 2) {
        const u = -usable * 0.5 + k * step;
        wall.box(0.46, roofY - gfTop - 0.6, 0.24, u, (roofY + gfTop) * 0.5, 0.10, P.brickDeep, 1);
      }
    }
  }

  // Interior partition walls & glowing ceiling lights INSIDE the recessed retail bay (y = 0.06..4.55m)
  // Partition separating Starbucks (west) from 3rd Street Market (center-east) at x = -556.5
  m.box(0.28, gfTop - 0.1, 5.2, -556.5 - b.x, gfTop * 0.5, 118.2 - b.z, P.walnut, 0);
  // Partition separating 3rd Street Market from SE Residence Lounge at x = -540.9
  m.box(0.28, gfTop - 0.1, 5.2, -540.9 - b.x, gfTop * 0.5, 118.2 - b.z, P.creamWall, 4);
  // Back interior wall warm paneling (z = 115.72)
  m.box(20.4, gfTop - 0.2, 0.16, -566.9 - b.x, gfTop * 0.5, 115.72 - b.z, '#5c4130', 0); // Starbucks warm espresso back wall
  m.box(19.6, 1.35, 0.08, -566.9 - b.x, 3.65, 115.84 - b.z, '#f4d69c', 5);              // Starbucks warm backlit upper wall-wash
  m.box(15.2, gfTop - 0.2, 0.16, -548.7 - b.x, gfTop * 0.5, 115.72 - b.z, '#ece8de', 4); // 3rd St Market clean bright wall
  m.box(14.4, 1.10, 0.08, -548.7 - b.x, 3.72, 115.84 - b.z, '#fff4dc', 5);              // 3rd St Market bright upper signage cove
  m.box(7.8, gfTop - 0.2, 0.16, -536.8 - b.x, gfTop * 0.5, 116.2 - b.z, '#d9cfc0', 4);  // SE Commons bright cream study wall
  m.box(7.2, 1.25, 0.08, -536.8 - b.x, 3.45, 116.32 - b.z, '#f7dca4', 5);               // SE Commons warm backlit wall-wash

  // Bright warm glowing interior ceiling fixtures & back-wall cooler glow (finish = 5 so interior glows day & night!)
  m.box(19.2, 0.08, 2.2, -566.9 - b.x, 4.38, 118.6 - b.z, '#f6d694', 5);
  for (let x = -575.5; x <= -558.5; x += 3.4) {
    // Starbucks pendant globe lamps hanging above counter & window bar
    m.box(0.05, 0.95, 0.05, x - b.x, 4.05, 118.2 - b.z, P.metalDark, 0);
    m.add(new T.SphereGeometry(0.22, 8, 6).translate(x - b.x, 3.48, 118.2 - b.z), P.soffitGlow, 5);
    m.box(0.05, 0.75, 0.05, x - b.x, 4.15, 119.8 - b.z, P.metalDark, 0);
    m.add(new T.SphereGeometry(0.18, 8, 6).translate(x - b.x, 3.68, 119.8 - b.z), P.soffitGlow, 5);
  }
  // 3rd Street Market bright recessed LED ceiling light strips + glowing back-wall beverage coolers!
  for (const lz of [117.2, 119.2]) {
    m.box(13.8, 0.08, 0.52, -548.7 - b.x, 4.38, lz - b.z, '#fff7e4', 5);
  }
  // Illuminated glass-door beverage cooler bank along 3rd Street Market back wall
  m.box(12.2, 2.35, 0.72, -548.8 - b.x, 1.24, 116.18 - b.z, P.metalDark, 2);
  for (let c = 0; c < 6; c++) {
    const cx = -553.8 + c * 2.0;
    m.box(1.76, 1.96, 0.10, cx - b.x, 1.32, 116.52 - b.z, P.coolerGlow, 5);
  }
  // SE Commons ceiling glow bars + ground-floor storefront mullions
  m.box(6.8, 0.08, 2.4, -536.8 - b.x, 4.36, 119.2 - b.z, '#f7dca4', 5);
  for (const frac of [0.22, 0.50, 0.78]) {
    const mx = -540.9 + 8.3 * frac;
    const mz = 120.8 + 2.2 * frac;
    m.box(0.10, gfTop - 0.4, 0.16, mx - b.x, gfTop * 0.5, mz - b.z, P.bronzeMullion, 0);
  }
  m.box(5.6, 0.08, 0.30, -536.8 - b.x, 4.38, 119.0 - b.z, P.soffitGlow, 5);

  const shellModel = m.finish(b.name);
  shellModel.matrixAutoUpdate = false;
  shellModel.updateMatrix();
  for (const ch of shellModel.children) {
    ch.matrixAutoUpdate = false;
    ch.updateMatrix();
  }

  // =========================================================================
  // 2. DETAILED 3D INTERIORS (STARBUCKS + 3RD ST MARKET + LOUNGE) & OUTDOOR PLAZA
  // =========================================================================
  const detailGroup = new T.Group();
  detailGroup.name = 'Winifred Parker Starbucks, 3rd St Market & Outdoor Plaza';
  scene.add(detailGroup);

  const staticCol = makeCollector();
  const patronCol = makeCollector();
  const groundAt = (x, z) => world.ground(x, z) + 0.288;
  const inFloorY = b.y + bayFloorY;

  function addChairAt(x, y, z, yaw, seatColor, frameColor = '#25292e', barStool = false) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const seatH = barStool ? 0.74 : 0.46;
    for (const lx of [-0.18, 0.18]) {
      for (const lz of [-0.18, 0.18]) {
        const [wx, wz] = toW(lx, lz);
        staticCol.box(0.032, seatH, 0.032, wx, y + seatH * 0.5, wz, frameColor, 0, yaw);
      }
    }
    staticCol.box(0.42, 0.042, 0.42, x, y + seatH, z, frameColor, 0, yaw);
    staticCol.box(0.37, 0.032, 0.37, x, y + seatH + 0.028, z, seatColor, 0, yaw);
    const [bx, bz] = toW(0, -0.19);
    const backH = barStool ? 0.22 : 0.36;
    staticCol.box(0.41, 0.18, 0.036, bx, y + seatH + backH, bz, seatColor, 0, yaw);
    for (const lx of [-0.18, 0.18]) {
      const [px, pz] = toW(lx, -0.19);
      staticCol.box(0.030, backH + 0.06, 0.030, px, y + seatH + backH * 0.55, pz, frameColor, 0, yaw);
    }
  }

  function addLoungeChair(x, z, yaw, seatColor) {
    const y = groundAt(x, z);
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    // Modern Purdue outdoor wide slatted Adirondack / lounge chair
    staticCol.box(0.64, 0.06, 0.62, x, y + 0.38, z, seatColor, -0.14, yaw);
    const [bx, bz] = toW(0, -0.28);
    staticCol.box(0.60, 0.62, 0.06, bx, y + 0.68, bz, seatColor, -0.24, yaw);
    for (const side of [-1, 1]) {
      const [ax, az] = toW(side * 0.34, 0.02);
      staticCol.box(0.11, 0.05, 0.66, ax, y + 0.56, az, seatColor, 0, yaw);
      const [fx, fz] = toW(side * 0.30, 0.24);
      staticCol.box(0.05, 0.54, 0.06, fx, y + 0.27, fz, '#262b30', 0, yaw);
      const [rx, rz] = toW(side * 0.30, -0.26);
      staticCol.box(0.05, 0.44, 0.06, rx, y + 0.22, rz, '#262b30', 0, yaw);
    }
  }

  function addSeatedPerson(x, y, z, yaw, seed, opts = {}) {
    const { laptop = false, cup = true, barStool = false } = opts;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const lift = barStool ? 0.28 : 0;
    const jCol = JACKETS[seed % JACKETS.length];
    const pCol = PANTS[(seed * 3) % PANTS.length];
    const sCol = SKINS[(seed * 5) % SKINS.length];
    const hCol = HAIRS[(seed * 7) % HAIRS.length];

    const [tx, tz] = toW(0, -0.04);
    patronCol.box(0.34, 0.45, 0.20, tx, y + lift + 0.76, tz, jCol, 0.08, yaw);
    const [hx, hz] = toW(0, -0.01);
    patronCol.sphere(0.125, 7, 5, hx, y + lift + 1.12, hz, sCol);
    const [hhx, hhz] = toW(0, -0.025);
    patronCol.sphere(0.132, 7, 5, hhx, y + lift + 1.165, hhz, hCol);
    for (const lx of [-0.095, 0.095]) {
      const [ux, uz] = toW(lx, 0.14);
      patronCol.box(0.11, 0.11, 0.34, ux, y + lift + 0.54, uz, pCol, 0, yaw);
      const [kx, kz] = toW(lx, 0.29);
      patronCol.box(0.10, 0.43 + lift * 0.65, 0.10, kx, y + (0.28 + lift * 0.68), kz, pCol, 0, yaw);
      patronCol.box(0.11, 0.06, 0.20, kx + s * 0.04, y + 0.05 + lift * 0.35, kz + c * 0.04, '#24292e', 0, yaw);
    }
    for (const lx of [-0.19, 0.19]) {
      const [ax, az] = toW(lx, 0.14);
      patronCol.box(0.085, 0.085, 0.32, ax, y + lift + 0.78, az, jCol, 0.22, yaw);
    }
    if (laptop) {
      const [lx, lz] = toW(0, 0.44);
      patronCol.box(0.32, 0.018, 0.22, lx, y + lift + 0.77, lz, '#d2d7dd', 0, yaw);
      const [sx, sz] = toW(0, 0.53);
      patronCol.box(0.32, 0.20, 0.016, sx, y + lift + 0.87, sz, '#c5cbd2', -0.22, yaw);
    }
    if (cup) {
      const [cx, cz] = toW(0.18, 0.38);
      staticCol.cyl(0.042, 0.032, 0.14, 7, cx, y + lift + 0.82, cz, '#f5f2ea');
      staticCol.cyl(0.044, 0.038, 0.045, 7, cx, y + lift + 0.82, cz, P.sbGreen); // iconic green Starbucks cup sleeve!
    }
  }

  function addStandingPerson(x, y, z, yaw, seed, apronColor = null) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const jCol = apronColor ? '#26292d' : JACKETS[seed % JACKETS.length];
    const pCol = PANTS[(seed * 3) % PANTS.length];
    const sCol = SKINS[(seed * 5) % SKINS.length];
    const hCol = HAIRS[(seed * 7) % HAIRS.length];
    patronCol.box(0.36, 0.54, 0.22, x, y + 1.15, z, jCol, 0, yaw);
    if (apronColor) {
      const [ax, az] = toW(0, 0.115);
      patronCol.box(0.32, 0.62, 0.03, ax, y + 0.98, az, apronColor, 0, yaw);
    }
    patronCol.sphere(0.13, 7, 5, x, y + 1.58, z, sCol);
    const [hhx, hhz] = toW(0, -0.025);
    patronCol.sphere(0.136, 7, 5, hhx, y + 1.625, hhz, hCol);
    for (const lx of [-0.10, 0.10]) {
      const [wx, wz] = toW(lx, 0);
      patronCol.box(0.11, 0.78, 0.11, wx, y + 0.44, wz, pCol, 0, yaw);
      patronCol.box(0.12, 0.07, 0.22, wx + s * 0.04, y + 0.04, wz + c * 0.04, '#23282c', 0, yaw);
    }
    for (const lx of [-0.22, 0.22]) {
      const [wx, wz] = toW(lx, 0.05);
      patronCol.box(0.085, 0.44, 0.085, wx, y + 1.12, wz, jCol, 0.16, yaw);
    }
  }

  function addCafeTable(x, y, z, opts = {}) {
    const {
      radius = 0.46,
      topColor = '#7d5636',
      rimColor = '#25292e',
      umbrella = null,
      umbrellaTrim = null,
      chairs = [],
    } = opts;
    staticCol.cyl(0.24, 0.27, 0.04, 8, x, y + 0.02, z, '#1f2328');
    staticCol.cyl(0.042, 0.048, 0.72, 8, x, y + 0.37, z, '#25292e');
    staticCol.cyl(radius, radius, 0.045, 10, x, y + 0.745, z, topColor);
    staticCol.cyl(radius + 0.018, radius + 0.018, 0.032, 10, x, y + 0.735, z, rimColor);

    if (umbrella) {
      staticCol.cyl(0.026, 0.028, 2.38, 8, x, y + 1.24, z, '#2c3034');
      staticCol.cone(1.22, 0.40, 8, x, y + 2.46, z, umbrella, 0.39);
      if (umbrellaTrim) {
        staticCol.cyl(1.23, 1.25, 0.08, 8, x, y + 2.24, z, umbrellaTrim, 0, 0.39);
      }
    }

    for (let i = 0; i < chairs.length; i++) {
      const ch = chairs[i];
      const ang = ch.ang;
      const dist = ch.dist ?? (radius + 0.36);
      const cx = x + Math.sin(ang) * dist;
      const cz = z + Math.cos(ang) * dist;
      const faceYaw = ang + Math.PI;
      addChairAt(cx, y, cz, faceYaw, ch.seatColor || P.purdueGold);
      if (ch.patron !== undefined) {
        addSeatedPerson(cx, y, cz, faceYaw, ch.patron, { laptop: !!ch.laptop, cup: ch.cup !== false });
      }
    }
  }

  // -------------------------------------------------------------------------
  // A. INSIDE STARBUCKS (x = -577.0..-557.0, z = 115.8..120.5)
  // -------------------------------------------------------------------------
  // Long walnut & dark-slate espresso counter + pastry case + espresso machines
  staticCol.box(11.6, 1.04, 0.92, -567.8, inFloorY + 0.52, 117.35, P.walnut);
  staticCol.box(11.8, 0.07, 1.04, -567.8, inFloorY + 1.06, 117.35, '#2b2d30');
  // Illuminated glass bakery/pastry display case on east end of counter
  staticCol.box(1.9, 0.58, 0.66, -563.4, inFloorY + 1.38, 117.35, '#ebe3d0');
  for (let p = 0; p < 5; p++) {
    staticCol.sphere(0.09, 6, 5, -564.1 + p * 0.35, inFloorY + 1.24, 117.38, p % 2 ? '#b8763e' : '#7a4a2a');
  }
  // Dual stainless espresso machines & syrup rack
  for (const ex of [-570.6, -567.4]) {
    staticCol.box(0.85, 0.52, 0.54, ex, inFloorY + 1.35, 117.28, '#b6bfc6');
    staticCol.box(0.75, 0.16, 0.44, ex, inFloorY + 1.66, 117.22, '#23282d');
  }
  // Back bar shelving + menu chalkboard backdrop
  staticCol.box(10.5, 0.92, 0.52, -567.8, inFloorY + 0.46, 116.05, P.sbDark);
  staticCol.box(8.8, 1.25, 0.08, -567.8, inFloorY + 2.55, 115.85, '#1d2421');
  // 2 Starbucks baristas in iconic green aprons behind the espresso bar!
  addStandingPerson(-569.2, inFloorY, 116.65, 0.15, 2, P.sbGreen);
  addStandingPerson(-565.4, inFloorY, 116.65, -0.25, 5, P.sbGreen);

  // Sunny south window counter bar inside Starbucks (right behind the glass!) + 5 bar stools & 4 seated students!
  staticCol.box(8.2, 0.07, 0.52, -571.6, inFloorY + 1.02, 120.22, P.woodWarm);
  for (const lx of [-575.4, -571.6, -567.8]) {
    staticCol.box(0.08, 1.02, 0.44, lx, inFloorY + 0.51, 120.22, '#24292e');
  }
  const sbBarXs = [-574.8, -573.2, -571.6, -570.0, -568.4];
  sbBarXs.forEach((sx, idx) => {
    addChairAt(sx, inFloorY, 119.62, 0, P.woodWarm, '#24292e', true);
    if (idx !== 2) {
      addSeatedPerson(sx, inFloorY, 119.62, 0, 10 + idx, { barStool: true, laptop: idx % 2 === 0, cup: true });
    }
  });

  // 4 interior café tables in the east lounge half of Starbucks with seated students studying & chatting!
  addCafeTable(-564.8, inFloorY, 119.55, {
    radius: 0.44, topColor: P.woodWarm,
    chairs: [
      { ang: -Math.PI * 0.5, seatColor: P.sbDark, patron: 15, laptop: true },
      { ang: Math.PI * 0.5, seatColor: P.sbDark, patron: 16 },
    ],
  });
  addCafeTable(-561.6, inFloorY, 119.55, {
    radius: 0.44, topColor: P.woodWarm,
    chairs: [
      { ang: -Math.PI * 0.5, seatColor: P.sbDark, patron: 17, laptop: true },
      { ang: Math.PI * 0.5, seatColor: P.sbDark },
    ],
  });
  addCafeTable(-558.5, inFloorY, 119.50, {
    radius: 0.44, topColor: P.woodWarm,
    chairs: [
      { ang: -Math.PI * 0.45, seatColor: P.sbDark, patron: 18 },
      { ang: Math.PI * 0.55, seatColor: P.sbDark, patron: 19, laptop: true },
    ],
  });
  addCafeTable(-559.4, inFloorY, 117.55, {
    radius: 0.46, topColor: P.woodWarm,
    chairs: [
      { ang: 0.2, seatColor: P.purdueGold, patron: 20, laptop: true },
      { ang: Math.PI + 0.2, seatColor: P.purdueGold, patron: 21 },
    ],
  });

  // -------------------------------------------------------------------------
  // B. INSIDE 3RD STREET MARKET (x = -556.0..-541.4, z = 115.8..120.5)
  // -------------------------------------------------------------------------
  // Colorful rows of drinks inside the 6 back-wall illuminated beverage coolers
  const drinkCols = ['#d94032', '#2f7ac7', '#4ea84f', '#e8b338', '#f0ede4', '#7a45a8'];
  for (let c = 0; c < 6; c++) {
    const cx = -553.8 + c * 2.0;
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = inFloorY + 0.56 + shelf * 0.44;
      staticCol.box(1.66, 0.04, 0.34, cx, sy, 116.45, '#cfd6dc');
      for (let bIdx = 0; bIdx < 5; bIdx++) {
        staticCol.box(0.24, 0.24, 0.16, cx - 0.62 + bIdx * 0.31, sy + 0.14, 116.56, drinkCols[(c + shelf + bIdx) % drinkCols.length]);
      }
    }
  }
  // 2 double-sided grocery/snack merchandise gondola aisles stocked with colorful snack boxes!
  const snackCols = ['#e05a3a', '#e8c24a', '#3c78b8', '#4d9c52', '#d4843e', '#a8446c'];
  for (const [gx, gz, gw] of [[-552.2, 118.2, 5.2], [-546.2, 118.2, 4.4]]) {
    staticCol.box(gw, 1.52, 0.72, gx, inFloorY + 0.76, gz, '#2c3137');
    for (let s = 0; s < 4; s++) {
      const sy = inFloorY + 0.32 + s * 0.36;
      staticCol.box(gw + 0.06, 0.04, 0.82, gx, sy, gz, '#d6d2c8');
      const itemsN = Math.floor(gw / 0.58);
      for (let k = 0; k < itemsN; k++) {
        const ix = gx - gw * 0.44 + k * 0.58;
        staticCol.box(0.38, 0.22, 0.26, ix, sy + 0.13, gz + 0.28, snackCols[(k * 3 + s) % snackCols.length]);
      }
    }
  }
  // Fresh grab-and-go produce/snack island + front checkout counter with POS terminal & cashier!
  staticCol.box(2.4, 0.92, 1.05, -552.4, inFloorY + 0.46, 119.65, P.marketGreen);
  staticCol.box(2.2, 0.22, 0.85, -552.4, inFloorY + 1.02, 119.65, '#d88c3a'); // fruit/pastry basket display
  staticCol.box(2.6, 0.98, 0.82, -543.2, inFloorY + 0.49, 119.55, '#2b3036'); // checkout counter
  staticCol.box(0.38, 0.32, 0.22, -543.0, inFloorY + 1.14, 119.52, '#d5dde3'); // POS monitor
  addStandingPerson(-543.1, inFloorY, 118.85, 0.0, 22, '#22262b'); // cashier
  // 4 Purdue students browsing & checking out inside 3rd Street Market!
  addStandingPerson(-553.0, inFloorY, 117.15, Math.PI, 24);
  addStandingPerson(-549.2, inFloorY, 119.45, -0.4, 25);
  addStandingPerson(-546.0, inFloorY, 119.25, 0.5, 26);
  addStandingPerson(-544.5, inFloorY, 117.20, Math.PI - 0.3, 27);

  // -------------------------------------------------------------------------
  // C. INSIDE SE GLASS COMMONS STUDY LOUNGE (x = -540.4..-533.4, z = 116.5..121.6)
  // -------------------------------------------------------------------------
  addCafeTable(-537.8, inFloorY, 119.4, {
    radius: 0.52, topColor: P.woodWarm,
    chairs: [
      { ang: 0.3, seatColor: P.purdueGold, patron: 28, laptop: true },
      { ang: Math.PI + 0.3, seatColor: P.purdueGold, patron: 29 },
      { ang: Math.PI * 0.5 + 0.3, seatColor: P.purdueGold, patron: 30, laptop: true },
    ],
  });
  addCafeTable(-535.2, inFloorY, 118.2, {
    radius: 0.48, topColor: P.woodWarm,
    chairs: [
      { ang: -0.4, seatColor: P.sbDark, patron: 31, laptop: true },
      { ang: Math.PI - 0.4, seatColor: P.sbDark },
    ],
  });

  // -------------------------------------------------------------------------
  // D. BUFFED OUTDOOR 3RD STREET MALL PLAZA, PLANTER SEAT-WALLS & SEATING!
  // -------------------------------------------------------------------------
  // 1. Four aerial-verified raised concrete-and-cedar seat-wall planter beds (z = 127.6..131.2)
  // matching winifred_parker_aerial.jpg!
  const planterBeds = [
    { x: -571.8, z: 129.3, w: 6.8, d: 3.1 },
    { x: -560.4, z: 129.3, w: 6.4, d: 3.1 },
    { x: -546.4, z: 129.4, w: 7.4, d: 3.1 },
    { x: -524.8, z: 129.2, w: 4.8, d: 3.0 },
  ];
  planterBeds.forEach((pb, pIdx) => {
    const py = groundAt(pb.x, pb.z);
    // Low concrete planter curbing wall + rich dark mulch bed
    staticCol.box(pb.w, 0.50, pb.d, pb.x, py + 0.25, pb.z, P.concrete);
    staticCol.box(pb.w + 0.12, 0.08, pb.d + 0.12, pb.x, py + 0.52, pb.z, P.limestoneLight);
    staticCol.box(pb.w - 0.34, 0.14, pb.d - 0.34, pb.x, py + 0.48, pb.z, '#44392e');
    // Lush ornamental grasses & low boxwood shrubs inside each planter bed
    const shrubCount = Math.max(4, Math.floor(pb.w / 1.15));
    for (let k = 0; k < shrubCount; k++) {
      const sx = pb.x - pb.w * 0.38 + (pb.w * 0.76) * (k / (shrubCount - 1));
      const sz = pb.z + ((k + pIdx) % 2 === 0 ? -0.52 : 0.52);
      staticCol.sphere(0.46 + ((k + pIdx) % 3) * 0.08, 7, 5, sx, py + 0.78, sz, k % 2 === 0 ? '#4a6835' : '#5e7a41');
    }
    // Warm cedar wood seating slats mounted along the south & north concrete planter edges!
    for (const side of [-1, 1]) {
      const bz = pb.z + side * (pb.d * 0.5 + 0.16);
      staticCol.box(pb.w - 1.2, 0.07, 0.38, pb.x, py + 0.47, bz, P.cedar);
      for (const lx of [-pb.w * 0.32, 0, pb.w * 0.32]) {
        staticCol.box(0.08, 0.44, 0.32, pb.x + lx, py + 0.22, bz, P.metalDark);
      }
    }
    // Students casually seated on the sunny south planter seat-wall ledge!
    const sitZ = pb.z + pb.d * 0.5 + 0.18;
    addSeatedPerson(pb.x - 1.0, py, sitZ, 0.08, 32 + pIdx * 2, { laptop: pIdx % 2 === 0, cup: true });
    if (pb.w >= 6.0) {
      addSeatedPerson(pb.x + 1.2, py, sitZ, -0.14, 33 + pIdx * 2, { laptop: false, cup: true });
    }
  });

  // 2. Dense Under-Canopy Outdoor Café Seating Row (z = 122.4..125.0) right in front of Starbucks & 3rd St Market!
  const terraceTables = [
    // Starbucks outdoor patio (Starbucks forest-green umbrellas + warm wood café tables + seated students!)
    { x: -576.2, z: 123.3, umbrella: P.sbGreen, trim: '#f2f0e8', chairs: [{ ang: 0.4, patron: 40, laptop: true }, { ang: 2.3, patron: 41 }, { ang: -1.4 }] },
    { x: -572.6, z: 123.5, umbrella: P.sbGreen, trim: '#f2f0e8', chairs: [{ ang: 0.2, patron: 42 }, { ang: -1.6, patron: 43, laptop: true }, { ang: 1.9 }] },
    { x: -568.4, z: 123.4, umbrella: P.sbGreen, trim: '#f2f0e8', chairs: [{ ang: 0.5, patron: 44, laptop: true }, { ang: 2.6 }, { ang: -1.2, patron: 45 }] },
    { x: -564.2, z: 123.5, umbrella: P.sbGreen, trim: '#f2f0e8', chairs: [{ ang: -0.3, patron: 46 }, { ang: 1.7, patron: 47, laptop: true }, { ang: -2.2 }] },
    { x: -560.2, z: 123.3, umbrella: P.sbGreen, trim: '#f2f0e8', chairs: [{ ang: 0.6 }, { ang: 2.5, patron: 48 }, { ang: -1.3, patron: 49 }] },
    // 3rd Street Market outdoor patio (Purdue Old Gold & charcoal umbrellas!)
    { x: -554.6, z: 123.4, umbrella: '#2b3036', trim: P.goldBright, chairs: [{ ang: 0.3, patron: 50 }, { ang: 2.4, patron: 51, laptop: true }, { ang: -1.5 }] },
    { x: -550.6, z: 123.5, umbrella: P.goldBright, trim: '#2b3036', chairs: [{ ang: -0.2, patron: 52 }, { ang: 1.8 }, { ang: -2.1, patron: 53 }] },
    { x: -545.2, z: 123.4, umbrella: '#2b3036', trim: P.goldBright, chairs: [{ ang: 0.4, patron: 54, laptop: true }, { ang: 2.5 }, { ang: -1.4, patron: 55 }] },
  ];
  for (const t of terraceTables) {
    addCafeTable(t.x, groundAt(t.x, t.z), t.z, {
      radius: 0.48,
      topColor: P.woodWarm,
      umbrella: t.umbrella,
      umbrellaTrim: t.trim,
      chairs: t.chairs.map(c => ({ ...c, seatColor: t.x < -557 ? P.sbDark : P.purdueGold })),
    });
  }

  // 3. Sunny Mid-Plaza Outdoor Seating Clusters tucked between the 4 planter beds & along the 3rd St Mall edge!
  const plazaTables = [
    // Open plaza bay between Planter 1 & Planter 2 (x = -566.0, z = 129.2)
    { x: -566.1, z: 129.2, umbrella: P.goldBright, trim: '#24292e', chairs: [{ ang: 0.3, patron: 56, laptop: true }, { ang: 1.9, patron: 57 }, { ang: -1.3 }, { ang: -2.8, patron: 58 }] },
    // Open plaza bay between Planter 2 & Planter 3 (x = -553.6, z = 129.3)
    { x: -553.6, z: 129.3, umbrella: P.sbGreen, trim: '#f2f0e8', chairs: [{ ang: 0.5, patron: 59 }, { ang: 2.1, patron: 60, laptop: true }, { ang: -1.1, patron: 61 }, { ang: -2.6 }] },
    // Open plaza bay east of Planter 3 directly in front of the SE Glass Commons (x = -536.6, z = 128.4)
    { x: -536.6, z: 128.4, umbrella: '#2b3036', trim: P.goldBright, chairs: [{ ang: 0.2, patron: 62, laptop: true }, { ang: 1.8 }, { ang: -1.4, patron: 63 }, { ang: -2.9 }] },
    // Sunny west terrace cluster by the SW Starbucks door (x = -580.6, z = 123.5)
    { x: -580.6, z: 123.5, umbrella: P.sbGreen, trim: '#f2f0e8', chairs: [{ ang: 0.6, patron: 64 }, { ang: 2.6, patron: 65, laptop: true }, { ang: -1.2 }] },
  ];
  for (const t of plazaTables) {
    addCafeTable(t.x, groundAt(t.x, t.z), t.z, {
      radius: 0.52,
      topColor: '#5c4636',
      umbrella: t.umbrella,
      umbrellaTrim: t.trim,
      chairs: t.chairs.map(c => ({ ...c, seatColor: P.purdueGold })),
    });
  }

  // 4. Casual Purdue Old Gold & Charcoal Outdoor Adirondack Lounge Chairs facing 3rd Street Mall (z = 132.4..133.4)
  for (const [lx, lz, yaw, col, pat] of [
    [-576.2, 132.5, 0.35, P.goldBright, 66],
    [-574.6, 132.7, -0.25, '#2c3137', null],
    [-566.8, 132.8, 0.28, P.goldBright, null],
    [-565.2, 132.9, -0.32, P.sbGreen, 67],
    [-554.4, 132.8, 0.25, P.goldBright, 68],
    [-552.8, 132.9, -0.28, '#2c3137', null],
    [-539.6, 132.6, 0.30, P.goldBright, 69],
    [-538.0, 132.8, -0.30, P.sbGreen, null],
  ]) {
    addLoungeChair(lx, lz, yaw, col);
    if (pat !== null) {
      addSeatedPerson(lx, groundAt(lx, lz) - 0.06, lz, yaw, pat, { laptop: false, cup: true });
    }
  }

  // 5. Chalkboard A-frame sidewalk signs (Starbucks & 3rd Street Market) + steel hoop bike racks
  const aFrames = [
    { x: -577.8, z: 126.4, yaw: 0.35 },
    { x: -549.2, z: 126.2, yaw: -0.18 },
  ];
  for (const af of aFrames) {
    const ay = groundAt(af.x, af.z);
    const s = Math.sin(af.yaw), c = Math.cos(af.yaw);
    staticCol.box(0.68, 0.96, 0.06, af.x + s * 0.14, ay + 0.46, af.z + c * 0.14, P.walnut, -0.18, af.yaw);
    staticCol.box(0.68, 0.96, 0.06, af.x - s * 0.14, ay + 0.46, af.z - c * 0.14, P.walnut, 0.18, af.yaw);
  }
  // Sleek black inverted-U bike rack bays (west & east plaza edges)
  for (const baseX of [-582.2, -533.8]) {
    for (let r = 0; r < 5; r++) {
      const rz = 125.0 + r * 0.95;
      const ry = groundAt(baseX, rz);
      staticCol.box(0.05, 0.78, 0.05, baseX - 0.32, ry + 0.39, rz, P.metalDark);
      staticCol.box(0.05, 0.78, 0.05, baseX + 0.32, ry + 0.39, rz, P.metalDark);
      staticCol.box(0.68, 0.05, 0.05, baseX, ry + 0.78, rz, P.metalDark);
    }
  }

  // Bake merged static furnishings & seated/standing patrons into 2 ultra-lean meshes!
  const staticGeo = staticCol.merge();
  const staticMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12 });
  const staticMesh = staticGeo ? new T.Mesh(staticGeo, staticMat) : null;
  if (staticMesh) {
    staticMesh.name = 'Winifred Parker patio & interior furnishings';
    staticMesh.castShadow = true;
    staticMesh.receiveShadow = true;
    staticMesh.matrixAutoUpdate = false;
    staticMesh.updateMatrix();
    detailGroup.add(staticMesh);
  }

  const patronGeo = patronCol.merge();
  const patronMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const patronMesh = patronGeo ? new T.Mesh(patronGeo, patronMat) : null;
  if (patronMesh) {
    patronMesh.name = 'Winifred Parker Starbucks & Market patrons';
    patronMesh.castShadow = true;
    patronMesh.matrixAutoUpdate = false;
    patronMesh.updateMatrix();
    detailGroup.add(patronMesh);
  }

  // Lightly tinted transparent storefront glass panes (so you see right inside Starbucks, Market & Lounge!)
  const glassParts = [
    new T.PlaneGeometry(36.4, gfTop - 0.56).translate(-559.1, inFloorY + (gfTop + 0.36) * 0.5, southZ + 0.04),
    new T.PlaneGeometry(4.5, gfTop - 0.56).rotateY(-Math.PI / 2).translate(-579.28, inFloorY + (gfTop + 0.36) * 0.5, 116.4),
    // SE Angled Glass Commons ground-floor pane (edge runs from (-540.9,120.8) to (-532.6,123.0) => yaw = -atan2(2.2, 8.3))
    new T.PlaneGeometry(8.5, gfTop - 0.4).rotateY(-Math.atan2(2.2, 8.3)).translate(-536.75, inFloorY + gfTop * 0.5, 121.92),
  ];
  const glassGeo = mergeGeometries(glassParts);
  for (const g of glassParts) g.dispose();
  const glassMat = new T.MeshStandardMaterial({
    color: '#9ec4d8',
    roughness: 0.12,
    metalness: 0.30,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const glassMesh = new T.Mesh(glassGeo, glassMat);
  glassMesh.name = 'Winifred Parker storefront glass';
  glassMesh.matrixAutoUpdate = false;
  glassMesh.updateMatrix();
  detailGroup.add(glassMesh);

  // =========================================================================
  // 3. CRISP BACKLIT BRANDED SIGNAGE ATLAS (Starbucks, 3rd St Market & Chalkboards)
  // =========================================================================
  const signAtlas = buildSignAtlas(scene, { x: b.x, y: b.y, z: b.z }, [
    {
      // Row 0: STARBUCKS main south fascia + west entrance sign
      draw(ctx, w, h) {
        ctx.fillStyle = P.sbDark;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = P.sbGreen;
        ctx.fillRect(0, h - 14, w, 14);
        drawStarbucksSiren(ctx, 138, h * 0.47, 74);
        ctx.fillStyle = '#f5f8f4';
        ctx.font = '900 104px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('STARBUCKS', 248, h * 0.44);
        ctx.fillStyle = '#cde2d7';
        ctx.font = '700 32px system-ui, sans-serif';
        ctx.fillText('COFFEE · ESPRESSO · COLD BREW · BAKERY', 252, h * 0.77);
      },
      placements: [
        // Mounted cleanly atop the projecting south canopy fascia so 100% visible from 3rd Street Mall!
        { w: 7.4, h: 1.15, x: -566.6, y: b.y + 4.58, z: southZ + 2.66, yaw: 0 },
        { w: 4.2, h: 0.85, x: -581.56, y: b.y + 4.46, z: 116.6, yaw: -Math.PI / 2 },
      ],
    },
    {
      // Row 1: 3RD STREET MARKET main south fascia
      draw(ctx, w, h) {
        ctx.fillStyle = '#202428';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = P.goldBright;
        ctx.fillRect(0, h - 14, w, 14);
        ctx.fillStyle = P.marketGreen;
        ctx.fillRect(0, 0, 26, h);
        ctx.fillStyle = '#f7f4ec';
        ctx.font = '900 92px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('3RD STREET MARKET', w * 0.52, h * 0.41);
        ctx.fillStyle = P.goldBright;
        ctx.font = '700 34px system-ui, sans-serif';
        ctx.fillText('PURDUE DINING · SNACKS · GROCERIES · GRAB & GO', w * 0.52, h * 0.76);
      },
      placements: [
        { w: 7.6, h: 1.15, x: -549.0, y: b.y + 4.58, z: southZ + 2.66, yaw: 0 },
      ],
    },
    {
      // Row 2: WINIFRED PARKER HALL SE commons portal sign
      draw(ctx, w, h) {
        ctx.fillStyle = '#272c32';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = P.purdueGold;
        ctx.lineWidth = 8;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#f6f2e8';
        ctx.font = '800 72px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('WINIFRED PARKER HALL', w * 0.5, h * 0.42);
        ctx.fillStyle = P.purdueGold;
        ctx.font = '700 30px system-ui, sans-serif';
        ctx.fillText('THIRD STREET SUITES · 1196 THIRD ST.', w * 0.5, h * 0.76);
      },
      placements: [
        // Aligned parallel to angled edge 8 (-atan2(2.2, 8.3)), proud of the SE entry canopy!
        { w: 6.2, h: 0.92, x: -537.1, y: b.y + 4.52, z: 123.72, yaw: -Math.atan2(2.2, 8.3) },
      ],
    },
    {
      // Row 3: Starbucks interior menu board + sidewalk A-frame chalkboard
      draw(ctx, w, h) {
        ctx.fillStyle = '#1b2621';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = P.sbGreen;
        ctx.lineWidth = 10;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        drawStarbucksSiren(ctx, 110, h * 0.5, 58);
        ctx.fillStyle = '#f4f2ea';
        ctx.font = '800 48px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('ESPRESSO  ·  COLD BREW  ·  REFRESHERS', 195, h * 0.34);
        ctx.fillStyle = '#c8dfd1';
        ctx.font = '600 34px system-ui, sans-serif';
        ctx.fillText('Caramel Macchiato   Pink Drink   Matcha Latte   Pastries', 195, h * 0.68);
      },
      placements: [
        { w: 8.2, h: 1.15, x: -567.8, y: inFloorY + 2.55, z: 115.92, yaw: 0 },
        { w: 0.60, h: 0.78, x: -577.8 + Math.sin(0.35) * 0.18, y: groundAt(-577.8, 126.4) + 0.50, z: 126.4 + Math.cos(0.35) * 0.18, yaw: 0.35, rx: -0.18 },
      ],
    },
    {
      // Row 4: 3rd Street Market sidewalk A-frame chalkboard
      draw(ctx, w, h) {
        ctx.fillStyle = '#222528';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = P.goldBright;
        ctx.lineWidth = 10;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = P.goldBright;
        ctx.font = '900 58px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('3RD ST. MARKET', w * 0.5, h * 0.34);
        ctx.fillStyle = '#f3efe6';
        ctx.font = '700 36px system-ui, sans-serif';
        ctx.fillText('SNACKS · DRINKS · MEAL SWIPES · OPEN LATE', w * 0.5, h * 0.70);
      },
      placements: [
        { w: 0.60, h: 0.78, x: -549.2 + Math.sin(-0.18) * 0.18, y: groundAt(-549.2, 126.2) + 0.50, z: 126.2 + Math.cos(-0.18) * 0.18, yaw: -0.18, rx: -0.18 },
      ],
    },
  ]);

  const cx = -556.0;
  const cz = 124.0;
  let lastEvening = -1;

  function update(camX, camZ, active = true, tier = 1) {
    const dist = Math.hypot(camX - cx, camZ - cz);
    const maxDist = tier === 0 ? 155 : tier === 1 ? 215 : 320;
    const vis = active && dist < maxDist;
    shellModel.visible = active && dist < 680;
    detailGroup.visible = vis;
    if (signAtlas) {
      signAtlas.mesh.visible = vis;
      if (vis) {
        const evening = world.evening?.value ?? 0.5;
        if (Math.abs(evening - lastEvening) > 0.02) {
          lastEvening = evening;
          const dusk = Math.max(0, Math.min(1, (evening - 0.16) / 0.56));
          signAtlas.mat.emissiveIntensity = 0.25 + dusk * 0.85;
        }
      }
    }
  }

  function dispose() {
    if (staticGeo) staticGeo.dispose();
    staticMat.dispose();
    if (patronGeo) patronGeo.dispose();
    patronMat.dispose();
    glassGeo.dispose();
    glassMat.dispose();
    if (signAtlas) {
      signAtlas.mesh.geometry.dispose();
      signAtlas.mat.dispose();
      signAtlas.map.dispose();
      scene.remove(signAtlas.mesh);
    }
    scene.remove(detailGroup);
  }

  return { update, dispose };
}
