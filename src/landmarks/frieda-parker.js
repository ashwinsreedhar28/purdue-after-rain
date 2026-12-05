import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';

// Frieda Parker Hall (formerly Griffin Residence Hall North, 401 N. Russell St.)
// 6-story suite-style residence hall (Mackey Mitchell Architects / MSKTD, 2020) bridging over
// the 4th Street Pedestrian & Bike Mall.
//
// Calibrated to OSM building 886353320, Mackey Mitchell photography, and Google Maps:
// - West L-Wing 1st Floor (x = -526.3..-480.7, z = 12.8..32.7, north of 4th St Mall):
//   * CHICK-FIL-A on the west side extending toward Wiley Dining Court (x = -526.1..-502.5)
//     with transparent corner glazing, crimson-red fascia canopies on 4th St & Wiley sides,
//     full 3D interior counter/pickup rack/booths/window bars, and dynamic lunch/dinner queues.
//   * JERSEY MIKE'S SUBS inside Frieda Parker immediately east of Chick-fil-A (x = -502.0..-481.5)
//     opening onto 4th St Mall & the shared 1st-floor lobby, with navy/red fascia signage,
//     glass sneeze-guard sub line, meat slicer, bread racks, chip stand, Freestyle fountain,
//     interior seating, and dynamic lunch/dinner rush crowds.
//   * SHARED 1ST-FLOOR GLASS LOUNGE LOBBY (x = -481.5..-466.0, z = 22.6..31.8): transparent
//     ground-floor vestibule & study lounge below the proud 6-story Russell St glass tower.
// - Open 4th Street Mall Ground Portal (z = 30.85..40.15, y = 0..4.35m): fully walkable/bikeable
//   breezeway framed by 4 thick cylindrical limestone columns supporting a deep transfer beam.
// - Thick Multi-Story Glass Study-Lounge Skybridge (z = 30.85..40.15, y = 4.95..19.3m) with
//   visible interior study rooms, tables, chairs & glowing circular LED ceiling disk lights.

export const FRIEDA_PARKER_ID = 886353320;
export const FRIEDA_PARKER_HEIGHT = 22.2;

export const friedaParkerLandmark = [
  'Frieda Parker Hall',
  'Frieda Parker Hall',
  -477.5,
  35.5,
  [-442.0, 36.5, 0.14],
  '401 N. Russell St.',
  [-454.0, 36.8],
  [-476.5, 36.8],
];

// Portal passage bounds & 4 cylindrical limestone columns for exact ground-level walkability
const PORTAL_Z_MIN = 30.95;
const PORTAL_Z_MAX = 40.05;
const PORTAL_CLEARANCE = 4.35;
const PORTAL_COLUMNS = [
  [-472.85, 32.15],
  [-474.15, 38.95],
  [-479.85, 32.15],
  [-479.85, 38.95],
];
const COLUMN_RADIUS = 0.44;

export function belowFriedaParkerBridge(building, x, y, z) {
  if (!building || building.id !== FRIEDA_PARKER_ID || typeof y !== 'number') return false;
  if (z <= PORTAL_Z_MIN || z >= PORTAL_Z_MAX || y >= building.y + PORTAL_CLEARANCE) return false;
  for (let i = 0; i < PORTAL_COLUMNS.length; i++) {
    const [cx, cz] = PORTAL_COLUMNS[i];
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz < (COLUMN_RADIUS + 0.12) * (COLUMN_RADIUS + 0.12)) return false;
  }
  return true;
}

const P = {
  brick: '#8c5344',
  brickDeep: '#784539',
  brickBase: '#7c4b3f',
  champagne: '#c8bfb0',
  champagneLight: '#d8d0c2',
  champagneShade: '#a89f90',
  limestone: '#cfc7b8',
  limestoneLight: '#dbd4c6',
  limestoneShade: '#b3ab9c',
  mullion: '#9b9589',
  bronzeDark: '#36393e',
  metalSilver: '#b5bcc2',
  metalDark: '#262a2f',
  roofMembrane: '#50555c',
  roofMech: '#686e76',
  glassCoolA: '#4e6c7e',
  glassCoolB: '#5c7d90',
  glassWarmA: '#e4b363',
  glassWarmB: '#efc87e',
  ceilLight: '#fff3d4',
  soffitGlow: '#ffebb8',
  interiorWall: '#dcd5c7',
  interiorFloor: '#9d7c58',
  interiorCeil: '#e8e4dc',
  creamWall: '#f0eadf',
  tileFloor: '#dfd8cc',
  oakWarm: '#a97a4b',
  oakLight: '#c49b6c',
  deskWood: '#b58452',
  chairOrange: '#c95e2d',
  chairGold: '#c99b3b',
  chairSlate: '#3c5368',
  cfaRed: '#dd0031',
  cfaRedDeep: '#a80f28',
  cfaCream: '#f7f2e8',
  jmNavy: '#0f3b75',
  jmBlue: '#1c5aa6',
  jmRed: '#c81e2b',
  jmCream: '#f2efe8',
  signBlack: '#1c1d20',
  signGold: '#d6b05c',
};

const JACKETS = ['#2b3b52', '#7a2e2c', '#2f5542', '#3a3c42', '#b98d36', '#4c3e5e', '#26445c', '#5b4232', '#d6c8ad', '#23272c'];
const PANTS = ['#2c3442', '#26282d', '#49423a', '#313d4d', '#1f2227'];
const SKINS = ['#e5bc98', '#cf9c74', '#a87451', '#7d5239', '#efd0b5'];
const HAIRS = ['#221d1a', '#4b3626', '#8d6a3f', '#18181a', '#683b26'];

function makeCollector() {
  const parts = [];
  const tmpColor = new T.Color();
  function pushGeo(geo, hex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    const count = g.attributes.position.count;
    tmpColor.set(hex);
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = tmpColor.r;
      cols[i * 3 + 1] = tmpColor.g;
      cols[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(g);
  }
  return {
    box(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
      const g = new T.BoxGeometry(w, h, d);
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      if (rz) g.rotateZ(rz);
      g.translate(x, y, z);
      pushGeo(g, hex);
    },
    cyl(rt, rb, h, seg, x, y, z, hex, rx = 0, ry = 0) {
      const g = new T.CylinderGeometry(rt, rb, h, seg);
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      pushGeo(g, hex);
    },
    sphere(r, ws, hs, x, y, z, hex) {
      const g = new T.SphereGeometry(r, ws, hs);
      g.translate(x, y, z);
      pushGeo(g, hex);
    },
    merge() {
      if (!parts.length) return null;
      const merged = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      parts.length = 0;
      return merged;
    },
  };
}

function buildSignAtlas(scene, origin, entries) {
  if (typeof document === 'undefined') return null;
  const W = 1024;
  const rows = entries.length;
  const rowH = Math.floor(1024 / rows);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = rowH * rows;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#181c20';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const geos = [];
  entries.forEach((entry, i) => {
    const y0 = i * rowH;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, W, rowH);
    ctx.clip();
    ctx.translate(0, y0);
    entry.draw(ctx, W, rowH);
    ctx.restore();

    const vTop = 1 - (y0 + 3) / canvas.height;
    const vBot = 1 - (y0 + rowH - 3) / canvas.height;
    for (const p of entry.placements) {
      const g = new T.PlaneGeometry(p.w, p.h);
      const uv = g.attributes.uv;
      uv.setXY(0, 0.004, vTop);
      uv.setXY(1, 0.996, vTop);
      uv.setXY(2, 0.004, vBot);
      uv.setXY(3, 0.996, vBot);
      if (p.rx) g.rotateX(p.rx);
      if (p.yaw) g.rotateY(p.yaw);
      g.translate(p.x - origin.x, p.y - origin.y, p.z - origin.z);
      geos.push(g);
    }
  });

  if (!geos.length) return null;
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: new T.Color('#ffffff'),
    emissiveIntensity: 0.35,
    roughness: 0.42,
    metalness: 0.05,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(merged, mat);
  mesh.position.set(origin.x, origin.y, origin.z);
  mesh.name = 'Frieda Parker Chick-fil-A & Jersey Mike’s signage';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  return { mesh, mat, map };
}

// Sutherland-Hodgman half-plane clip: keeps points where a*x + b*z <= c
function clipHalfPlane(ring, a, b, c) {
  if (!ring || ring.length < 3) return [];
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % ring.length];
    const d1 = a * p1[0] + b * p1[1] - c;
    const d2 = a * p2[0] + b * p2[1] - c;
    const in1 = d1 <= 1e-5;
    const in2 = d2 <= 1e-5;
    if (in1) out.push(p1);
    if (in1 !== in2) {
      const t = d1 / (d1 - d2);
      out.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]);
    }
  }
  const clean = [];
  for (const pt of out) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.06) clean.push(pt);
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.06) {
    clean.pop();
  }
  return clean.length >= 3 ? clean : [];
}

function extrudeRing(m, b, ring, baseY, height, color, finish) {
  if (!ring || ring.length < 3 || height <= 0.02) return;
  const shape = new T.Shape(ring.map(([px, pz]) => new T.Vector2(px - b.x, -(pz - b.z))));
  const geo = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, baseY, 0);
  m.add(geo, color, finish);
}

// Add crisp punched 5-story dorm window grid + recessed glazed ground-floor storefront along wing edges
function detailWingFacades(m, b, ring, options = {}) {
  const { skipEdge, skipGroundEdge } = options;
  const n = ring.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % n];
    area += x1 * z2 - x2 * z1;
  }
  const cw = area < 0;

  const upperFloors = [6.3, 9.75, 13.2, 16.65, 20.1];
  const winW = 1.42;
  const winH = 2.02;

  for (let i = 0; i < n; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % n];
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const len = Math.hypot(dx, dz);
    if (len < 3.6) continue;

    const midX = (p1[0] + p2[0]) * 0.5;
    const midZ = (p1[1] + p2[1]) * 0.5;
    if (skipEdge && skipEdge(p1, p2, midX, midZ, len)) continue;

    const ux = dx / len;
    const uz = dz / len;
    // In Three.js XZ (+X east, +Z south), positive shoelace area is clockwise from +Y,
    // so the true outward normal is (uz, -ux) when area > 0 and (-uz, ux) when area < 0.
    const nx = cw ? -uz : uz;
    const nz = cw ? ux : -ux;
    const yaw = Math.atan2(-uz, ux);

    const place = (w, h, d, along, y, outOff, color, finish = 0) => {
      const wx = midX + along * ux + outOff * nx - b.x;
      const wz = midZ + along * uz + outOff * nz - b.z;
      m.box(w, h, d, wx, y, wz, color, finish, yaw);
    };
    const quadAngle = Math.atan2(nx, nz);
    const placeQuad = (w, h, along, y, outOff, color, finish = 0) => {
      const wx = midX + along * ux + outOff * nx - b.x;
      const wz = midZ + along * uz + outOff * nz - b.z;
      m.add(new T.PlaneGeometry(w, h).rotateY(quadAngle).translate(wx, y, wz), color, finish);
    };

    // Continuous champagne aluminum ground-floor fascia band & upper roof cornice trim
    place(len + 0.14, 0.34, 0.42, 0, 4.38, 0.14, P.champagneLight, 3);
    place(len + 0.16, 0.38, 0.34, 0, 22.02, 0.10, P.champagne, 3);

    // Ground-floor curtainwall glazing ONLY on non-retail dorm walls (skipped on open retail bays!)
    const skipGF = skipGroundEdge && skipGroundEdge(p1, p2, midX, midZ, len);
    const gfSpan = len - 1.2;
    if (!skipGF && gfSpan > 2.4) {
      const gfBays = Math.max(2, Math.round(gfSpan / 2.2));
      const gfStep = gfSpan / gfBays;
      // Place glass cleanly proud of wall (outOff 0.055, d 0.05 -> back at +0.03, front at +0.08) so zero Z-fighting!
      for (let k = 0; k < gfBays; k++) {
        const s = -gfSpan * 0.5 + (k + 0.5) * gfStep;
        const hash = Math.abs(Math.round(midX * 5 + midZ * 13 + k * 19));
        const lit = hash % 3 !== 0;
        const col = lit ? (hash % 2 === 0 ? P.glassWarmA : P.glassWarmB) : (hash % 2 === 0 ? P.glassCoolA : P.glassCoolB);
        place(gfStep - 0.08, 3.62, 0.05, s, 2.22, 0.055, col, lit ? 5 : 6);
      }
      place(gfSpan + 0.08, 0.12, 0.14, 0, 4.06, 0.09, P.champagneLight, 3);
      place(gfSpan + 0.08, 0.10, 0.14, 0, 3.16, 0.095, P.champagne, 3);
      place(gfSpan + 0.08, 0.24, 0.16, 0, 0.24, 0.09, P.limestoneShade, 3);
      for (let k = 0; k <= gfBays; k++) {
        const s = -gfSpan * 0.5 + k * gfStep;
        place(0.10, 3.82, 0.14, s, 2.15, 0.10, P.champagneLight, 3);
      }
    }

    // Upper 5 stories (floors 2–6) punched vertical paired dorm windows in champagne frames
    const pad = 1.55;
    const usable = len - pad * 2;
    if (usable < 1.8) continue;
    const cols = Math.max(1, Math.round(usable / 3.7));
    const step = usable / cols;
    for (let c = 0; c < cols; c++) {
      const s = -usable * 0.5 + (c + 0.5) * step;
      for (let f = 0; f < upperFloors.length; f++) {
        const wy = upperFloors[f];
        const hash = Math.abs(Math.round(midX * 7 + midZ * 11 + c * 17 + f * 29));
        const warm = hash % 3 === 0;
        placeQuad(winW + 0.18, winH + 0.18, s, wy, 0.045, P.champagne, 3);
        placeQuad(winW + 0.26, 0.13, s, wy - winH * 0.5 - 0.07, 0.085, P.champagneLight, 3);
        placeQuad(
          winW,
          winH,
          s,
          wy,
          0.08,
          warm ? (hash % 2 === 0 ? P.glassWarmA : P.glassWarmB) : (hash % 2 === 0 ? P.glassCoolA : P.glassCoolB),
          warm ? 5 : 6,
        );
        placeQuad(0.06, winH, s, wy, 0.105, P.mullion);
      }
    }
  }
}

// Build Frieda Parker Hall (886353320):
// - Upper 5 stories brick wings + open 4th St portal + proud 6-story Russell St glass lounge tower
//   + thick 3-story cantilevered glass study-lounge skybridge
// - Ground-floor West L-Wing Retail Pavilion: Chick-fil-A (west toward Wiley) + Jersey Mike's Subs
//   (east-adjacent inside Frieda Parker along 4th St Mall) + transparent glass tower lobby
// - Dynamic time-of-day busy crowd layers inside (staff, steady diners, peak lunch & dinner rushes!)
export function buildFriedaParkerHall(scene, b, worldOrMaterial, maybeMaterial) {
  const hasWorld = maybeMaterial !== undefined;
  const world = hasWorld ? worldOrMaterial : null;
  const material = hasWorld ? maybeMaterial : worldOrMaterial;

  const m = landmarkBuilder(scene, b, material);
  const glassParts = [];
  const gfTop = 4.35;

  function addBridgeGlass(w, h, d, wx, y, wz, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d).rotateY(yaw).translate(wx - b.x, y, wz - b.z);
    glassParts.push(g);
  }

  // 1. Split OSM 24-vertex polygon across the exact 4th St bridge neck (z = 30.9..40.1)
  const northFull = b.ring.length === 24
    ? [...b.ring.slice(0, 6), ...b.ring.slice(16)]
    : clipHalfPlane(b.ring, 0, 1, 30.85);
  const southRing = b.ring.length === 24
    ? b.ring.slice(6, 16)
    : clipHalfPlane(b.ring, 0, -1, -40.15);

  // Split North Wing around proud Russell St glass lounge tower (z = 22.6..30.9, x = -472.4..-465.4)
  const northMain = clipHalfPlane(northFull, 0, 1, 22.55);
  const northWestConnector = clipHalfPlane(clipHalfPlane(northFull, 0, -1, -22.50), 1, 0, -472.45);
  // North residential ground-floor core (north of the West L-Wing retail pavilion, z <= 12.85)
  const northResBase = clipHalfPlane(northMain, 0, 1, 12.85);

  // Ground floor bases:
  // - South Wing & North Residential Leg keep solid recessed dark base (y = 0..4.35)
  // - West L-Wing (x = -526.3..-472.4, z = 12.8..32.7) is carved OPEN for transparent Chick-fil-A & Jersey Mike's!
  extrudeRing(m, b, northResBase, 0, gfTop, P.bronzeDark, 0);
  extrudeRing(m, b, southRing, 0, gfTop, P.bronzeDark, 0);

  // Upper 5 stories brick shaft & roof membrane across 100% of original OSM wings
  for (const wing of [northMain, northWestConnector, southRing]) {
    if (!wing || wing.length < 3) continue;
    extrudeRing(m, b, wing, gfTop, 17.85, P.brick, 1);
    extrudeRing(m, b, wing, 22.20, 0.16, P.roofMembrane, 2);
  }

  // Wing brick facade windows; skip opaque ground-floor strip on West L-Wing retail facades so interiors shine through!
  const isRetailGroundFace = (p1, p2, midX, midZ) =>
    (midZ >= 12.6 && midX <= -480.4) || (midX >= -486.0 && midZ >= 19.5 && midZ <= 32.8);

  detailWingFacades(m, b, northMain, {
    skipEdge: (p1, p2, midX, midZ) =>
      Math.abs(midZ - 22.55) < 0.35 || (midX > -473.0 && midZ > 21.5),
    skipGroundEdge: isRetailGroundFace,
  });
  detailWingFacades(m, b, northWestConnector, {
    skipEdge: (p1, p2, midX, midZ) =>
      Math.abs(midZ - 22.50) < 0.35 || Math.abs(midX - -472.45) < 0.35 || (midZ > 30.2 && midX > -481.2),
    skipGroundEdge: isRetailGroundFace,
  });
  detailWingFacades(m, b, southRing, {
    skipEdge: (p1, p2, midX, midZ) =>
      Math.abs(midZ - 40.15) < 0.35 && midX > -481.2 && midX < -471.5,
  });

  // =========================================================================
  // 1B. CARVED-OUT 1ST-FLOOR RETAIL PAVILION ARCHITECTURE (WEST L-WING)
  //     Chick-fil-A (west toward Wiley: x = -526.1..-502.5, z = 13.0..32.6)
  //     Jersey Mike's Subs (east-adjacent inside Frieda Parker: x = -502.0..-481.0, z = 13.0..30.6)
  //     Shared Lobby & Glass Tower Ground Floor (x = -481.0..-466.0, z = 20.2..31.6)
  // =========================================================================
  // Continuous ground-floor retail floor slab & recessed acoustic ceiling soffit
  m.box(46.0, 0.24, 18.2, -503.4 - b.x, -0.02, 21.8 - b.z, P.tileFloor, 4);
  m.box(10.6, 0.24, 2.3, -521.0 - b.x, -0.02, 31.6 - b.z, P.tileFloor, 4); // SW Chick-fil-A prow floor
  m.box(14.5, 0.24, 11.4, -474.5 - b.x, -0.02, 26.2 - b.z, P.tileFloor, 4); // East lobby floor
  // Bright acoustic ceiling slab across retail dining rooms
  m.box(45.8, 0.22, 18.0, -503.4 - b.x, gfTop - 0.11, 21.8 - b.z, P.creamWall, 4);
  m.box(10.5, 0.22, 2.2, -521.0 - b.x, gfTop - 0.11, 31.6 - b.z, P.creamWall, 4);

  // Recessed Back-of-House / Kitchen Core tucked behind the two ordering counters (z = 13.0..19.9)
  // Leaves a generous 5m-deep sunlit West dining gallery facing Wiley (x = -526.2..-521.2)
  // and a 10.6–12.6m-deep South dining & queue hall facing 4th Street Mall (z = 20.0..32.6)!
  m.box(34.5, gfTop, 6.8, -503.5 - b.x, gfTop * 0.5, 16.4 - b.z, P.bronzeDark, 0);
  // East-north stairwell/elevator service core north of lobby (x = -485.8..-468.6, z = 12.8..20.2)
  m.box(17.2, gfTop, 7.4, -477.2 - b.x, gfTop * 0.5, 16.5 - b.z, P.bronzeDark, 0);

  // Interior branded back-walls & partition separating Chick-fil-A (west) from Jersey Mike's (east)
  // Chick-fil-A warm white subway-tile back wall + crimson upper valance wash (z = 19.86)
  m.box(18.8, gfTop - 0.16, 0.18, -511.6 - b.x, gfTop * 0.5, 19.86 - b.z, P.cfaCream, 4);
  m.box(18.4, 0.62, 0.10, -511.6 - b.x, 3.72, 19.98 - b.z, P.cfaRed, 0);
  m.box(18.0, 0.22, 0.08, -511.6 - b.x, 4.10, 20.00 - b.z, P.soffitGlow, 5);
  // Chick-fil-A kitchen west return wall facing Wiley window bar (x = -520.9)
  m.box(0.18, gfTop - 0.16, 6.8, -520.9 - b.x, gfTop * 0.5, 16.5 - b.z, P.cfaCream, 4);
  m.box(0.10, 0.52, 6.4, -521.02 - b.x, 3.74, 16.5 - b.z, P.cfaRed, 0);

  // Jersey Mike's clean coastal-white & navy/red accent back wall (x = -501.6..-482.5, z = 19.86)
  m.box(19.2, gfTop - 0.16, 0.18, -492.0 - b.x, gfTop * 0.5, 19.86 - b.z, P.jmCream, 4);
  m.box(18.8, 0.68, 0.10, -492.0 - b.x, 3.68, 19.98 - b.z, P.jmNavy, 0);
  m.box(18.8, 0.14, 0.12, -492.0 - b.x, 3.28, 20.00 - b.z, P.jmRed, 0);
  m.box(18.2, 0.18, 0.08, -492.0 - b.x, 4.10, 20.00 - b.z, '#fff7e6', 5);

  // Partial interior divider wall between Chick-fil-A & Jersey Mike's (x = -502.2, leaves wide open front concourse!)
  m.box(0.28, gfTop - 0.14, 6.6, -502.2 - b.x, gfTop * 0.5, 23.2 - b.z, P.creamWall, 4);
  m.box(0.32, 1.05, 3.8, -502.2 - b.x, 0.525, 28.4 - b.z, P.oakWarm, 0); // low wood dining divider pony wall

  // Bright warm glowing interior ceiling LED light strips & pendants (finish = 5 so interior reads clearly day & night!)
  // Chick-fil-A ceiling lights (west Wiley gallery + south dining room + counter wash)
  for (const lz of [22.2, 26.2, 29.6]) {
    m.box(18.2, 0.07, 0.44, -513.5 - b.x, gfTop - 0.24, lz - b.z, '#fff2d2', 5);
  }
  for (const lz of [15.4, 18.8, 22.8, 26.8, 30.2]) {
    m.box(0.05, 0.72, 0.05, -523.6 - b.x, gfTop - 0.56, lz - b.z, P.metalDark, 0);
    m.add(new T.SphereGeometry(0.22, 8, 6).translate(-523.6 - b.x, gfTop - 0.96, lz - b.z), P.soffitGlow, 5);
  }
  // Jersey Mike's bright coastal-daylight LED ceiling strips
  for (const lz of [22.2, 25.8, 28.8]) {
    m.box(17.4, 0.07, 0.46, -491.8 - b.x, gfTop - 0.24, lz - b.z, '#fff8e8', 5);
  }
  // East Lobby warm ceiling LED disk lights
  for (const lx of [-478.0, -474.5, -470.5]) {
    for (const lz of [24.2, 28.4]) {
      m.add(new T.CylinderGeometry(0.42, 0.42, 0.06, 8).translate(lx - b.x, gfTop - 0.24, lz - b.z), P.ceilLight, 5);
    }
  }

  // Structural Indiana-limestone storefront piers, dark-bronze glazing transoms & vertical mullions
  // 1) South 4th St facade: SW Chick-fil-A prow (x = -526.1..-515.8, z = 32.68)
  for (const px of [-526.05, -521.0, -515.85]) {
    m.box(0.56, gfTop + 0.08, 0.56, px - b.x, gfTop * 0.5, 32.68 - b.z, P.limestoneLight, 3);
  }
  m.box(10.3, 0.22, 0.22, -521.0 - b.x, 3.32, 32.68 - b.z, P.bronzeDark, 0);
  m.box(10.3, 0.44, 0.30, -521.0 - b.x, 0.22, 32.68 - b.z, P.limestoneShade, 3);
  for (let x = -524.2; x <= -517.2; x += 2.2) {
    m.box(0.08, gfTop - 0.48, 0.14, x - b.x, (gfTop + 0.42) * 0.5, 32.68 - b.z, P.bronzeDark, 0);
  }
  // Step-back east return of SW prow (x = -515.8, z = 30.6..32.7)
  m.box(0.24, gfTop, 2.15, -515.8 - b.x, gfTop * 0.5, 31.65 - b.z, P.limestoneLight, 3);

  // 2) South 4th St main retail storefront (x = -515.8..-480.7, z = 30.62) — Chick-fil-A + Jersey Mike's!
  const southPierXs = [-515.8, -509.2, -502.2, -495.5, -488.2, -480.75];
  for (const px of southPierXs) {
    const major = px === -515.8 || px === -502.2 || px === -480.75;
    m.box(major ? 0.62 : 0.42, gfTop + 0.08, major ? 0.58 : 0.40, px - b.x, gfTop * 0.5, 30.62 - b.z, P.limestoneLight, 3);
  }
  // Low limestone knee-wall bulkheads skipping double-door entry vestibules (CFA door at -512.5, JM door at -491.8)
  for (const [x0, x1] of [[-515.5, -513.8], [-511.2, -502.2], [-502.2, -493.2], [-490.4, -480.9]]) {
    m.box(x1 - x0, 0.44, 0.30, (x0 + x1) * 0.5 - b.x, 0.22, 30.62 - b.z, P.limestoneShade, 3);
  }
  m.box(35.2, 0.22, 0.22, -498.3 - b.x, 3.32, 30.62 - b.z, P.bronzeDark, 0);
  m.box(35.2, 0.18, 0.22, -498.3 - b.x, gfTop - 0.12, 30.62 - b.z, P.bronzeDark, 0);
  for (let x = -514.0; x <= -482.2; x += 2.15) {
    m.box(0.08, gfTop - 0.48, 0.14, x - b.x, (gfTop + 0.42) * 0.5, 30.62 - b.z, P.bronzeDark, 0);
  }

  // 3) West Wiley-facing Chick-fil-A glass storefront (x = -526.25, z = 12.8..32.7)
  const westPierZs = [12.9, 17.8, 22.8, 27.8, 32.65];
  for (const pz of westPierZs) {
    const major = pz === 12.9 || pz === 22.8 || pz === 32.65;
    m.box(major ? 0.58 : 0.40, gfTop + 0.08, major ? 0.60 : 0.40, -526.25 - b.x, gfTop * 0.5, pz - b.z, P.limestoneLight, 3);
  }
  // Low bulkhead skipping west Chick-fil-A entry doors (z = 24.0..26.6)
  for (const [z0, z1] of [[13.1, 23.8], [26.8, 32.5]]) {
    m.box(0.30, 0.44, z1 - z0, -526.25 - b.x, 0.22, (z0 + z1) * 0.5 - b.z, P.limestoneShade, 3);
  }
  m.box(0.22, 0.22, 19.8, -526.25 - b.x, 3.32, 22.8 - b.z, P.bronzeDark, 0);
  m.box(0.22, 0.18, 19.8, -526.25 - b.x, gfTop - 0.12, 22.8 - b.z, P.bronzeDark, 0);
  for (let z = 14.5; z <= 31.2; z += 2.2) {
    m.box(0.14, gfTop - 0.48, 0.08, -526.25 - b.x, (gfTop + 0.42) * 0.5, z - b.z, P.bronzeDark, 0);
  }
  // North corner glass return facing NW courtyard (x = -526.2..-521.0, z = 12.85)
  m.box(5.3, 0.44, 0.30, -523.6 - b.x, 0.22, 12.85 - b.z, P.limestoneShade, 3);
  m.box(5.3, 0.22, 0.22, -523.6 - b.x, 3.32, 12.85 - b.z, P.bronzeDark, 0);
  m.box(0.44, gfTop, 0.44, -521.0 - b.x, gfTop * 0.5, 12.85 - b.z, P.limestoneLight, 3);

  // PROJECTING SILVER-ALUMINUM RETAIL ENTRY CANOPIES + SIGN BACKING HOUSINGS
  // 1) Chick-fil-A South (4th St Mall) canopies (SW prow + main south CFA door)
  m.box(9.6, 0.22, 2.25, -520.9 - b.x, 3.92, 33.82 - b.z, P.metalSilver, 4);
  m.box(9.7, 0.08, 2.32, -520.9 - b.x, 4.06, 33.82 - b.z, P.metalDark, 2);
  m.box(8.6, 0.05, 0.34, -520.9 - b.x, 3.79, 33.84 - b.z, P.soffitGlow, 5);
  m.box(7.8, 1.24, 0.16, -520.9 - b.x, 4.62, 34.90 - b.z, P.cfaRedDeep, 2); // CFA south sign backing

  m.box(12.2, 0.22, 2.25, -509.2 - b.x, 3.92, 31.76 - b.z, P.metalSilver, 4);
  m.box(12.3, 0.08, 2.32, -509.2 - b.x, 4.06, 31.76 - b.z, P.metalDark, 2);
  m.box(11.0, 0.05, 0.34, -509.2 - b.x, 3.79, 31.78 - b.z, P.soffitGlow, 5);

  // 2) Chick-fil-A West (facing Wiley Dining Court) projecting entry canopy + sign backing
  m.box(2.25, 0.22, 11.4, -527.38 - b.x, 3.92, 24.4 - b.z, P.metalSilver, 4);
  m.box(2.32, 0.08, 11.5, -527.38 - b.x, 4.06, 24.4 - b.z, P.metalDark, 2);
  m.box(0.34, 0.05, 10.2, -527.40 - b.x, 3.79, 24.4 - b.z, P.soffitGlow, 5);
  m.box(0.16, 1.24, 7.6, -528.46 - b.x, 4.62, 24.4 - b.z, P.cfaRedDeep, 2); // CFA west Wiley sign backing

  // 3) Jersey Mike's Subs South (4th St Mall) projecting entry canopy + sign backing
  m.box(17.6, 0.22, 2.25, -491.8 - b.x, 3.92, 31.76 - b.z, P.metalSilver, 4);
  m.box(17.7, 0.08, 2.32, -491.8 - b.x, 4.06, 31.76 - b.z, P.metalDark, 2);
  m.box(16.2, 0.05, 0.34, -491.8 - b.x, 3.79, 31.78 - b.z, P.soffitGlow, 5);
  m.box(8.2, 1.24, 0.16, -491.8 - b.x, 4.62, 32.84 - b.z, P.jmNavy, 2); // Jersey Mike's sign backing

  // Rooftop mechanical penthouses set cleanly back on North & South brick roofs
  m.box(10.5, 2.2, 6.4, -478.0 - b.x, 23.3, 4.0 - b.z, P.roofMech, 4);
  m.box(9.0, 2.0, 5.8, -477.5 - b.x, 23.2, 62.0 - b.z, P.roofMech, 4);

  // 2. OPEN WALKABLE 4TH STREET MALL GROUND PORTAL (z = 30.85..40.15, y = 0..4.35m)
  for (const [cx, cz] of PORTAL_COLUMNS) {
    const col = new T.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, PORTAL_CLEARANCE, 12)
      .translate(cx - b.x, PORTAL_CLEARANCE * 0.5, cz - b.z);
    m.add(col, P.limestone, 3);
    const baseRing = new T.CylinderGeometry(COLUMN_RADIUS + 0.06, COLUMN_RADIUS + 0.08, 0.22, 12)
      .translate(cx - b.x, 0.11, cz - b.z);
    m.add(baseRing, P.limestoneShade, 3);
  }

  const bridgeCX = -476.6;
  const bridgeCZ = 35.5;
  const bridgeW = 8.4;
  const bridgeSpan = 9.7;
  m.box(bridgeW + 0.3, 0.62, bridgeSpan + 0.4, bridgeCX - b.x, 4.66, bridgeCZ - b.z, P.champagne, 3);
  for (const ox of [-2.4, 2.4]) {
    m.box(0.28, 0.04, bridgeSpan - 1.6, bridgeCX + ox - b.x, 4.33, bridgeCZ - b.z, P.ceilLight, 5);
  }

  // 3. THICK MULTI-STORY GLASS STUDY-LOUNGE SKYBRIDGE (z = 30.85..40.15, y = 4.95..19.3m)
  const bridgeLevels = [
    { floorY: 4.95, ceilY: 8.05, depthX: 7.4, centerX: -476.9, chairs: true },
    { floorY: 8.65, ceilY: 11.60, depthX: 8.3, centerX: -476.55, chairs: true },
    { floorY: 11.75, ceilY: 14.70, depthX: 8.3, centerX: -476.55, chairs: true },
    { floorY: 14.85, ceilY: 17.85, depthX: 8.3, centerX: -476.55, chairs: true },
  ];

  m.box(8.85, 0.56, bridgeSpan + 0.35, -476.55 - b.x, 8.36, bridgeCZ - b.z, P.champagneLight, 3);
  m.box(8.60, 0.12, bridgeSpan + 0.2, -476.55 - b.x, 8.06, bridgeCZ - b.z, P.champagneShade, 3);

  for (let li = 0; li < bridgeLevels.length; li++) {
    const lv = bridgeLevels[li];
    const h = lv.ceilY - lv.floorY;
    const midY = (lv.floorY + lv.ceilY) * 0.5;
    const halfD = lv.depthX * 0.5;

    m.box(lv.depthX, 0.22, bridgeSpan, lv.centerX - b.x, lv.floorY + 0.11, bridgeCZ - b.z, P.interiorFloor, 0);
    m.box(lv.depthX + 0.16, 0.24, bridgeSpan + 0.2, lv.centerX - b.x, lv.ceilY + 0.12, bridgeCZ - b.z, P.champagne, 3);
    m.box(lv.depthX - 0.18, 0.08, bridgeSpan - 0.2, lv.centerX - b.x, lv.ceilY - 0.04, bridgeCZ - b.z, P.interiorCeil, 0);

    const partZ = bridgeCZ + (li % 2 === 0 ? -1.4 : 1.4);
    m.box(lv.depthX * 0.52, h - 0.28, 0.16, lv.centerX - 0.6 - b.x, midY, partZ - b.z, P.interiorWall, 0);
    m.box(0.14, h - 0.34, 3.2, lv.centerX - 0.2 - b.x, midY, bridgeCZ + (li % 2 === 0 ? 1.8 : -1.8) - b.z, P.interiorWall, 0);

    for (const lx of [-2.1, 0.2, 2.3]) {
      for (const lz of [-2.5, 0.0, 2.5]) {
        const disk = new T.CylinderGeometry(0.42, 0.42, 0.06, 8)
          .translate(lv.centerX + lx - b.x, lv.ceilY - 0.10, bridgeCZ + lz - b.z);
        m.add(disk, P.ceilLight, 5);
      }
    }

    if (lv.chairs) {
      const chairColors = [P.chairOrange, P.chairGold, P.chairSlate];
      const bayZs = [-3.0, -0.4, 2.4];
      for (let bi = 0; bi < bayZs.length; bi++) {
        const bz = bridgeCZ + bayZs[bi];
        for (const side of [-1, 1]) {
          const tx = lv.centerX + side * (halfD - 1.35);
          m.box(1.15, 0.08, 1.65, tx - b.x, lv.floorY + 0.94, bz - b.z, P.deskWood, 0);
          m.box(0.16, 0.72, 0.16, tx - b.x, lv.floorY + 0.56, bz - b.z, P.bronzeDark, 0);
          for (const czOff of [-0.52, 0.52]) {
            const cCol = chairColors[(li + bi + (side > 0 ? 1 : 0)) % chairColors.length];
            const cxChair = tx - side * 0.72;
            const czChair = bz + czOff;
            m.box(0.56, 0.22, 0.54, cxChair - b.x, lv.floorY + 0.56, czChair - b.z, cCol, 0);
            m.box(0.14, 0.52, 0.54, cxChair - side * 0.22 - b.x, lv.floorY + 0.88, czChair - b.z, cCol, 0);
          }
        }
      }
    }

    for (const side of [-1, 1]) {
      const faceX = lv.centerX + side * halfD;
      m.box(0.18, 0.18, bridgeSpan, faceX - b.x, lv.floorY + 0.16, bridgeCZ - b.z, P.champagneLight, 3);
      m.box(0.18, 0.16, bridgeSpan, faceX - b.x, lv.ceilY - 0.08, bridgeCZ - b.z, P.champagneLight, 3);
      const bays = 5;
      for (let k = 0; k <= bays; k++) {
        const mz = (bridgeCZ - bridgeSpan * 0.5 + 0.25) + (k / bays) * (bridgeSpan - 0.5);
        m.box(0.16, h, 0.12, faceX - b.x, midY, mz - b.z, P.champagne, 3);
      }
      addBridgeGlass(0.08, h - 0.22, bridgeSpan - 0.3, faceX - side * 0.02, midY, bridgeCZ);
    }
  }

  m.box(6.6, 1.25, bridgeSpan - 0.2, -477.1 - b.x, 18.62, bridgeCZ - b.z, P.glassCoolB, 6);
  m.box(6.85, 0.22, bridgeSpan + 0.1, -477.1 - b.x, 19.30, bridgeCZ - b.z, P.champagne, 3);
  m.box(8.5, 0.20, bridgeSpan + 0.1, -476.55 - b.x, 18.02, bridgeCZ - b.z, P.roofMembrane, 2);

  // 4. PROUD 6-STORY RUSSELL STREET GLASS LOUNGE TOWER (x = -472.5..-465.7, z = 22.6..31.7)
  //    Ground floor is opened up with transparent glass & visible warm lobby interior!
  const twCX = -469.2;
  const twCZ = 27.15;
  const twW = 6.9;
  const twL = 9.0;
  const twYaw = 0.21;

  for (const colOffZ of [-3.65, 3.65]) {
    const wx = twCX + Math.cos(twYaw) * 2.85 + Math.sin(twYaw) * colOffZ;
    const wz = twCZ - Math.sin(twYaw) * 2.85 + Math.cos(twYaw) * colOffZ;
    const col = new T.CylinderGeometry(0.40, 0.40, 4.25, 12).translate(wx - b.x, 2.125, wz - b.z);
    m.add(col, P.limestone, 3);
  }
  // Ground-floor bronze mullions + transparent glass on East & South faces of the glass tower lobby
  for (const mz of [-4.2, -1.8, 0.0, 1.8, 4.2]) {
    const wx = twCX + Math.cos(twYaw) * (twW * 0.5 - 0.15) + Math.sin(twYaw) * mz;
    const wz = twCZ - Math.sin(twYaw) * (twW * 0.5 - 0.15) + Math.cos(twYaw) * mz;
    m.box(0.14, 4.15, 0.12, wx - b.x, 2.08, wz - b.z, P.bronzeDark, 0, twYaw);
  }
  const twEastX = twCX + Math.cos(twYaw) * (twW * 0.5 - 0.18);
  const twEastZ = twCZ - Math.sin(twYaw) * (twW * 0.5 - 0.18);
  addBridgeGlass(0.06, 4.05, twL - 0.4, twEastX, 2.08, twEastZ, twYaw);
  addBridgeGlass(twW - 0.4, 4.05, 0.06, twCX + Math.sin(twYaw) * (twL * 0.5 - 0.1), 2.08, twCZ + Math.cos(twYaw) * (twL * 0.5 - 0.1), twYaw);
  // Deep champagne entrance header beam + dining directory backing on Russell St glass tower fascia
  m.box(twW + 0.35, 0.82, twL + 0.35, twCX - b.x, 4.58, twCZ - b.z, P.champagneLight, 3, twYaw);
  m.box(0.16, 0.78, 6.2, twCX + Math.cos(twYaw) * (twW * 0.5 + 0.22) - b.x, 4.58, twCZ - Math.sin(twYaw) * (twW * 0.5 + 0.22) - b.z, P.signBlack, 2, twYaw);

  const towerFloors = [5.0, 8.6, 12.2, 15.8, 19.4];
  for (let fi = 0; fi < towerFloors.length; fi++) {
    const fy = towerFloors[fi];
    const fh = 3.6;
    const fMid = fy + fh * 0.5;
    m.box(twW - 0.3, 0.24, twL - 0.3, twCX - b.x, fy + 0.12, twCZ - b.z, P.interiorFloor, 0, twYaw);
    m.box(twW - 1.1, fh - 0.4, twL - 1.1, twCX - 0.3 - b.x, fMid, twCZ - b.z, fi < 3 ? P.glassWarmB : P.glassCoolA, fi < 3 ? 5 : 6, twYaw);
    m.box(twW + 0.22, 0.28, twL + 0.22, twCX - b.x, fy + fh, twCZ - b.z, P.champagneLight, 3, twYaw);
    for (const mz of [-4.4, -2.2, 0, 2.2, 4.4]) {
      const wx = twCX + Math.cos(twYaw) * (twW * 0.5 + 0.04) + Math.sin(twYaw) * mz;
      const wz = twCZ - Math.sin(twYaw) * (twW * 0.5 + 0.04) + Math.cos(twYaw) * mz;
      m.box(0.18, fh, 0.14, wx - b.x, fMid, wz - b.z, P.champagne, 3, twYaw);
    }
    const eX = twCX + Math.cos(twYaw) * (twW * 0.5);
    const eZ = twCZ - Math.sin(twYaw) * (twW * 0.5);
    addBridgeGlass(0.08, fh - 0.26, twL - 0.2, eX, fMid, eZ, twYaw);
    for (const sSide of [-1, 1]) {
      const sX = twCX + Math.sin(twYaw) * (sSide * twL * 0.5);
      const sZ = twCZ + Math.cos(twYaw) * (sSide * twL * 0.5);
      addBridgeGlass(twW - 0.2, fh - 0.26, 0.08, sX, fMid, sZ, twYaw);
    }
  }
  m.box(twW + 0.95, 0.42, twL + 0.75, twCX + 0.25 - b.x, 23.28, twCZ - b.z, P.champagne, 3, twYaw);
  m.box(twW + 1.25, 0.26, twL + 0.90, twCX + 0.35 - b.x, 23.68, twCZ - b.z, P.champagneLight, 3, twYaw);

  // 5. Purdue University / Frieda Parker Hall brick-and-gold lawn monument sign on NE Russell St corner
  m.box(0.55, 0.65, 2.1, -464.5 - b.x, 0.325, 16.5 - b.z, P.brickBase, 1);
  m.box(0.62, 0.10, 2.2, -464.5 - b.x, 0.68, 16.5 - b.z, P.limestone, 3);
  m.box(0.32, 1.15, 1.85, -464.5 - b.x, 1.30, 16.5 - b.z, P.signBlack, 0);
  m.box(0.36, 0.10, 1.88, -464.5 - b.x, 1.90, 16.5 - b.z, P.signGold, 0);

  // Finalize opaque merged building mesh (1 draw call)
  const model = m.finish('Frieda Parker Hall');

  // Finalize semi-transparent architectural skybridge & tower glass (1 draw call)
  if (glassParts.length) {
    const mergedGlass = mergeGeometries(glassParts);
    for (const g of glassParts) g.dispose();
    const glassMat = new T.MeshStandardMaterial({
      color: '#9ec4d8',
      roughness: 0.12,
      metalness: 0.28,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const glassMesh = new T.Mesh(mergedGlass, glassMat);
    glassMesh.renderOrder = 2;
    model.add(glassMesh);
  }

  // =========================================================================
  // 6. DETAILED 1ST-FLOOR INTERIORS (CHICK-FIL-A + JERSEY MIKE'S + LOBBY)
  //    & DYNAMIC TIME-OF-DAY BUSY CROWDS (DISTANCE-CULLED DETAIL GROUP)
  // =========================================================================
  const detailGroup = new T.Group();
  detailGroup.name = 'Frieda Parker 1st Floor Chick-fil-A & Jersey Mike’s';
  scene.add(detailGroup);

  const staticCol = makeCollector();
  const staffCol = makeCollector();  // Open hours (10:00–22:00): crew + baseline lobby studiers
  const steadyCol = makeCollector(); // Regular open hours (10:15–21:30): steady diners + short counter line
  const rushCol = makeCollector();   // Peak busy hours (11:15–14:15 lunch & 16:45–20:15 dinner/meal-swipe rush!)

  const groundAt = (x, z) => (world?.ground ? world.ground(x, z) : b.y) + 0.288;
  const inFloorY = b.y + 0.10;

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

  function addSeatedPerson(col, x, y, z, yaw, seed, opts = {}) {
    const { laptop = false, meal = null, barStool = false } = opts;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const lift = barStool ? 0.28 : 0;
    const jCol = JACKETS[seed % JACKETS.length];
    const pCol = PANTS[(seed * 3) % PANTS.length];
    const sCol = SKINS[(seed * 5) % SKINS.length];
    const hCol = HAIRS[(seed * 7) % HAIRS.length];

    const [tx, tz] = toW(0, -0.04);
    col.box(0.34, 0.45, 0.20, tx, y + lift + 0.76, tz, jCol, 0.08, yaw);
    const [hx, hz] = toW(0, -0.01);
    col.sphere(0.125, 7, 5, hx, y + lift + 1.12, hz, sCol);
    const [hhx, hhz] = toW(0, -0.025);
    col.sphere(0.132, 7, 5, hhx, y + lift + 1.165, hhz, hCol);
    for (const lx of [-0.095, 0.095]) {
      const [ux, uz] = toW(lx, 0.14);
      col.box(0.11, 0.11, 0.34, ux, y + lift + 0.54, uz, pCol, 0, yaw);
      const [kx, kz] = toW(lx, 0.29);
      col.box(0.10, 0.43 + lift * 0.65, 0.10, kx, y + (0.28 + lift * 0.68), kz, pCol, 0, yaw);
      col.box(0.11, 0.06, 0.20, kx + s * 0.04, y + 0.05 + lift * 0.35, kz + c * 0.04, '#24292e', 0, yaw);
    }
    for (const lx of [-0.19, 0.19]) {
      const [ax, az] = toW(lx, 0.14);
      col.box(0.085, 0.085, 0.32, ax, y + lift + 0.78, az, jCol, 0.22, yaw);
    }
    if (laptop) {
      const [lx, lz] = toW(0, 0.44);
      col.box(0.32, 0.018, 0.22, lx, y + lift + 0.77, lz, '#d2d7dd', 0, yaw);
      const [sx, sz] = toW(0, 0.53);
      col.box(0.32, 0.20, 0.016, sx, y + lift + 0.87, sz, '#c5cbd2', -0.22, yaw);
    }
    if (meal === 'cfa') {
      // Iconic Chick-fil-A white drink cup with red stripe + white bag/fry box
      const [cx, cz] = toW(0.18, 0.38);
      col.cyl(0.044, 0.032, 0.15, 7, cx, y + lift + 0.83, cz, '#f7f5f0');
      col.cyl(0.046, 0.038, 0.04, 7, cx, y + lift + 0.84, cz, P.cfaRed);
      const [bx, bz] = toW(-0.12, 0.40);
      col.box(0.18, 0.14, 0.12, bx, y + lift + 0.82, bz, '#f6f2e8', 0, yaw);
      col.box(0.19, 0.03, 0.13, bx, y + lift + 0.84, bz, P.cfaRed, 0, yaw);
    } else if (meal === 'jm') {
      // Jersey Mike's white wrapped sub + navy/red cup
      const [bx, bz] = toW(-0.04, 0.40);
      col.box(0.28, 0.07, 0.11, bx, y + lift + 0.79, bz, '#f8f6f0', 0, yaw + 0.2);
      col.box(0.08, 0.075, 0.115, bx, y + lift + 0.795, bz, P.jmBlue, 0, yaw + 0.2);
      const [cx, cz] = toW(0.20, 0.38);
      col.cyl(0.044, 0.032, 0.15, 7, cx, y + lift + 0.83, cz, '#f7f5f0');
      col.cyl(0.046, 0.038, 0.04, 7, cx, y + lift + 0.84, cz, P.jmNavy);
    }
  }

  function addStandingPerson(col, x, y, z, yaw, seed, opts = {}) {
    const { shirtColor = null, apronColor = null, capColor = null, bagColor = null, backpack = false } = opts;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const jCol = shirtColor || JACKETS[seed % JACKETS.length];
    const pCol = PANTS[(seed * 3) % PANTS.length];
    const sCol = SKINS[(seed * 5) % SKINS.length];
    const hCol = HAIRS[(seed * 7) % HAIRS.length];
    col.box(0.36, 0.54, 0.22, x, y + 1.15, z, jCol, 0, yaw);
    if (apronColor) {
      const [ax, az] = toW(0, 0.118);
      col.box(0.32, 0.62, 0.03, ax, y + 0.98, az, apronColor, 0, yaw);
    }
    if (backpack) {
      const [bkx, bkz] = toW(0, -0.17);
      col.box(0.30, 0.42, 0.15, bkx, y + 1.16, bkz, seed % 2 ? '#23282e' : '#3d4c5c', 0, yaw);
    }
    if (bagColor) {
      const [bgx, bgz] = toW(0.24, 0.14);
      col.box(0.16, 0.24, 0.12, bgx, y + 0.84, bgz, bagColor, 0, yaw);
    }
    col.sphere(0.13, 7, 5, x, y + 1.58, z, sCol);
    const [hhx, hhz] = toW(0, -0.025);
    col.sphere(0.136, 7, 5, hhx, y + 1.625, hhz, capColor || hCol);
    if (capColor) {
      const [vx, vz] = toW(0, 0.11);
      col.box(0.20, 0.03, 0.12, vx, y + 1.64, vz, capColor, 0, yaw);
    }
    for (const lx of [-0.10, 0.10]) {
      const [wx, wz] = toW(lx, 0);
      col.box(0.11, 0.78, 0.11, wx, y + 0.44, wz, pCol, 0, yaw);
      col.box(0.12, 0.07, 0.22, wx + s * 0.04, y + 0.04, wz + c * 0.04, '#23282c', 0, yaw);
    }
    for (const lx of [-0.22, 0.22]) {
      const [wx, wz] = toW(lx, 0.05);
      col.box(0.085, 0.44, 0.085, wx, y + 1.12, wz, jCol, 0.16, yaw);
    }
  }

  function addDiningTable(x, y, z, opts = {}) {
    const {
      w = 1.05,
      d = 0.85,
      topColor = P.oakWarm,
      seatColor = P.cfaRedDeep,
      chairs = [],
    } = opts;
    staticCol.cyl(0.24, 0.27, 0.04, 8, x, y + 0.02, z, '#1f2328');
    staticCol.cyl(0.045, 0.052, 0.72, 8, x, y + 0.37, z, '#25292e');
    staticCol.box(w, 0.05, d, x, y + 0.745, z, topColor);
    for (const ch of chairs) {
      const ang = ch.ang;
      const dist = ch.dist ?? 0.68;
      const cx = x + Math.sin(ang) * dist;
      const cz = z + Math.cos(ang) * dist;
      const faceYaw = ang + Math.PI;
      addChairAt(cx, y, cz, faceYaw, ch.seatColor || seatColor);
      if (ch.tier) {
        const target = ch.tier === 'steady' ? steadyCol : ch.tier === 'rush' ? rushCol : staffCol;
        addSeatedPerson(target, cx, y, cz, faceYaw, ch.seed, { laptop: !!ch.laptop, meal: ch.meal || null });
      }
    }
  }

  // -------------------------------------------------------------------------
  // A. INSIDE CHICK-FIL-A (WEST L-WING TOWARD WILEY: x = -526.0..-502.5, z = 13.0..32.4)
  // -------------------------------------------------------------------------
  // Long Chick-fil-A warm-oak & red-accent ordering counter + pickup shelf + POS terminals (z = 22.0)
  staticCol.box(13.2, 1.04, 0.96, -511.6, inFloorY + 0.52, 22.05, P.oakWarm);
  staticCol.box(13.4, 0.08, 1.08, -511.6, inFloorY + 1.06, 22.05, P.cfaCream);
  staticCol.box(13.2, 0.22, 0.06, -511.6, inFloorY + 0.86, 22.54, P.cfaRed);
  // 3 POS order registers + glowing red mobile-pickup rack on west end of counter
  for (const rx of [-514.2, -511.4, -508.6]) {
    staticCol.box(0.40, 0.32, 0.24, rx, inFloorY + 1.24, 22.02, '#22262b');
    staticCol.box(0.34, 0.22, 0.04, rx, inFloorY + 1.26, 21.88, '#95d4ff');
  }
  // Mobile order & meal-swipe pickup cubby shelving (west end of counter) with white CFA bags waiting!
  staticCol.box(2.2, 1.48, 0.62, -517.4, inFloorY + 0.74, 22.0, '#2c3035');
  for (let s = 0; s < 3; s++) {
    const sy = inFloorY + 0.42 + s * 0.38;
    staticCol.box(2.1, 0.04, 0.58, -517.4, sy, 22.02, '#cfd6dc');
    for (let k = 0; k < 4; k++) {
      staticCol.box(0.22, 0.24, 0.16, -518.1 + k * 0.46, sy + 0.14, 22.05, '#f6f2e8');
      staticCol.box(0.23, 0.05, 0.17, -518.1 + k * 0.46, sy + 0.17, 22.05, P.cfaRed);
    }
  }
  // Stainless steel food-warming chute & back beverage/milkshake prep station (z = 20.3)
  staticCol.box(11.8, 0.94, 0.64, -511.6, inFloorY + 0.47, 20.32, '#9fa8b0');
  staticCol.box(3.4, 0.42, 0.54, -511.8, inFloorY + 1.18, 20.32, '#c8d0d6');
  staticCol.box(2.4, 0.62, 0.52, -507.2, inFloorY + 1.26, 20.32, P.cfaRedDeep); // Red fountain/lemonade tower
  // Chick-fil-A red-polo team members working behind counter (visible during open hours!)
  addStandingPerson(staffCol, -516.8, inFloorY, 21.15, 0.12, 1, { shirtColor: P.cfaRed, capColor: '#1f2226' });
  addStandingPerson(staffCol, -514.0, inFloorY, 21.15, -0.05, 2, { shirtColor: P.cfaRed, capColor: '#1f2226' });
  addStandingPerson(staffCol, -511.2, inFloorY, 21.15, 0.08, 3, { shirtColor: P.cfaRed, capColor: '#1f2226' });
  addStandingPerson(staffCol, -508.2, inFloorY, 21.15, -0.15, 4, { shirtColor: P.cfaRed, capColor: '#1f2226' });

  // Chick-fil-A West Window Bar (right behind glass facing Wiley Dining Court! x = -525.4, z = 14.2..22.2 & 27.6..31.8)
  staticCol.box(0.56, 0.07, 7.6, -525.35, inFloorY + 1.02, 18.2, P.oakWarm);
  for (const lz of [14.6, 18.2, 21.8]) staticCol.box(0.44, 1.02, 0.08, -525.35, inFloorY + 0.51, lz, '#24292e');
  [15.2, 16.6, 18.0, 19.4, 20.8].forEach((sz, idx) => {
    addChairAt(-524.75, inFloorY, sz, -Math.PI / 2, P.cfaRedDeep, '#24292e', true);
    const tier = idx % 2 === 0 ? steadyCol : rushCol;
    addSeatedPerson(tier, -524.75, inFloorY, sz, -Math.PI / 2, 10 + idx, { barStool: true, meal: 'cfa', laptop: idx === 0 });
  });
  // SW Prow Window Bar facing 4th Street Mall (z = 31.95, x = -525.0..-516.8)
  staticCol.box(7.8, 0.07, 0.56, -520.9, inFloorY + 1.02, 31.92, P.oakWarm);
  for (const lx of [-524.5, -520.9, -517.3]) staticCol.box(0.08, 1.02, 0.44, lx, inFloorY + 0.51, 31.92, '#24292e');
  [-523.8, -522.3, -520.8, -519.3, -517.8].forEach((sx, idx) => {
    addChairAt(sx, inFloorY, 31.32, 0, P.cfaRedDeep, '#24292e', true);
    const tier = idx % 2 === 0 ? steadyCol : rushCol;
    addSeatedPerson(tier, sx, inFloorY, 31.32, 0, 16 + idx, { barStool: true, meal: 'cfa', laptop: idx === 2 });
  });

  // Chick-fil-A Interior Dining Tables (west gallery & south dining room)
  addDiningTable(-522.8, inFloorY, 17.6, {
    w: 1.0, d: 0.9, seatColor: P.cfaRedDeep,
    chairs: [
      { ang: 0, tier: 'steady', seed: 22, meal: 'cfa' },
      { ang: Math.PI, tier: 'rush', seed: 23, meal: 'cfa' },
    ],
  });
  addDiningTable(-522.8, inFloorY, 21.2, {
    w: 1.0, d: 0.9, seatColor: P.cfaRedDeep,
    chairs: [
      { ang: 0, tier: 'rush', seed: 24, meal: 'cfa' },
      { ang: Math.PI, tier: 'steady', seed: 25, meal: 'cfa', laptop: true },
    ],
  });
  addDiningTable(-521.4, inFloorY, 28.6, {
    w: 1.2, d: 0.9, seatColor: P.cfaRedDeep,
    chairs: [
      { ang: -Math.PI / 2, tier: 'steady', seed: 26, meal: 'cfa' },
      { ang: Math.PI / 2, tier: 'steady', seed: 27, meal: 'cfa' },
      { ang: Math.PI, tier: 'rush', seed: 28, meal: 'cfa' },
    ],
  });
  addDiningTable(-517.8, inFloorY, 28.6, {
    w: 1.2, d: 0.9, seatColor: P.cfaRedDeep,
    chairs: [
      { ang: -Math.PI / 2, tier: 'rush', seed: 29, meal: 'cfa' },
      { ang: Math.PI / 2, tier: 'steady', seed: 30, meal: 'cfa', laptop: true },
      { ang: Math.PI, tier: 'rush', seed: 31, meal: 'cfa' },
    ],
  });
  addDiningTable(-506.4, inFloorY, 28.4, {
    w: 1.15, d: 0.88, seatColor: P.cfaRedDeep,
    chairs: [
      { ang: -Math.PI / 2, tier: 'steady', seed: 32, meal: 'cfa' },
      { ang: Math.PI / 2, tier: 'rush', seed: 33, meal: 'cfa' },
    ],
  });

  // Chick-fil-A Ordering & Pickup Queue (steady = 2 students; rush = 9-person Purdue meal-swipe line!)
  addStandingPerson(steadyCol, -514.1, inFloorY, 23.45, Math.PI, 40, { backpack: true });
  addStandingPerson(steadyCol, -511.3, inFloorY, 23.55, Math.PI - 0.1, 41, { backpack: true });
  const cfaRushQueue = [
    [-517.2, 23.4, Math.PI, 42, '#f6f2e8'],
    [-514.0, 24.7, Math.PI + 0.1, 43, null],
    [-512.8, 25.5, Math.PI + 0.2, 44, null],
    [-511.4, 24.8, Math.PI - 0.1, 45, null],
    [-510.2, 25.8, Math.PI + 0.15, 46, null],
    [-508.6, 23.5, Math.PI, 47, null],
    [-509.4, 26.9, Math.PI - 0.3, 48, null],
    [-511.2, 27.3, -Math.PI * 0.65, 49, null],
    [-513.0, 27.5, -Math.PI * 0.55, 50, '#f6f2e8'],
  ];
  for (const [qx, qz, qy, qs, bag] of cfaRushQueue) {
    addStandingPerson(rushCol, qx, inFloorY, qz, qy, qs, { backpack: true, bagColor: bag });
  }

  // -------------------------------------------------------------------------
  // B. INSIDE JERSEY MIKE'S SUBS (EAST-ADJACENT INSIDE FRIEDA PARKER: x = -501.8..-481.5, z = 20.0..30.4)
  // -------------------------------------------------------------------------
  // Long coastal-wood & stainless sub-making counter + glass sneeze guard + meat slicer (z = 22.0)
  staticCol.box(12.4, 1.02, 0.98, -492.4, inFloorY + 0.51, 22.05, P.oakLight);
  staticCol.box(12.6, 0.08, 1.08, -492.4, inFloorY + 1.04, 22.05, '#dce2e8'); // stainless top
  staticCol.box(12.4, 0.24, 0.06, -492.4, inFloorY + 0.78, 22.55, P.jmNavy);  // Jersey Mike's navy stripe
  staticCol.box(12.4, 0.08, 0.07, -492.4, inFloorY + 0.62, 22.55, P.jmRed);   // Jersey Mike's red stripe
  // Sneeze guard frame & cold topping wells (lettuce, tomato, cheese, oil/vinegar)
  staticCol.box(7.4, 0.36, 0.42, -494.2, inFloorY + 1.24, 22.15, '#c8d6df');
  for (const [tx, colHex] of [[-497.2, '#4e9642'], [-496.3, '#d63b2f'], [-495.4, '#f0d878'], [-494.5, '#d69a68'], [-493.6, '#4e9642'], [-492.7, '#d63b2f']]) {
    staticCol.box(0.72, 0.08, 0.30, tx, inFloorY + 1.12, 22.14, colHex);
  }
  // Iconic Jersey Mike's red/stainless deli meat slicer & POS register at east end of counter
  staticCol.box(0.62, 0.46, 0.52, -497.8, inFloorY + 1.30, 21.96, '#c8d0d8');
  staticCol.cyl(0.18, 0.18, 0.04, 10, -497.7, inFloorY + 1.36, 22.06, '#e2e8ee', 0.3, Math.PI / 2);
  staticCol.box(0.42, 0.34, 0.26, -487.8, inFloorY + 1.24, 22.02, '#22262b');
  // Fresh-baked sub bread rack on back wall + colorful chip display stand + red Coke Freestyle machine!
  staticCol.box(4.8, 1.95, 0.56, -494.6, inFloorY + 0.98, 20.30, '#30363d');
  for (let s = 0; s < 4; s++) {
    for (let k = 0; k < 5; k++) {
      staticCol.box(0.68, 0.14, 0.24, -496.5 + k * 0.92, inFloorY + 0.46 + s * 0.40, 20.40, '#d29b56');
    }
  }
  // Chip rack stand beside checkout (-485.4, 22.2)
  staticCol.box(1.15, 1.48, 0.56, -485.4, inFloorY + 0.74, 22.2, '#252a30');
  const chipCols = ['#e0b832', '#cf382b', '#2b6cb0', '#408c46', '#e07a2f'];
  for (let s = 0; s < 4; s++) {
    for (let k = 0; k < 3; k++) {
      staticCol.box(0.28, 0.26, 0.16, -485.75 + k * 0.35, inFloorY + 0.38 + s * 0.33, 22.44, chipCols[(s + k) % chipCols.length]);
    }
  }
  // Coca-Cola Freestyle fountain machine (-483.4, 20.4)
  staticCol.box(0.92, 1.85, 0.74, -483.4, inFloorY + 0.925, 20.45, '#c81e2b');
  staticCol.box(0.58, 0.52, 0.06, -483.4, inFloorY + 1.38, 20.84, '#1b1f24');

  // Jersey Mike's crew members slicing & dressing subs Mike's Way (navy polos + white aprons + caps!)
  addStandingPerson(staffCol, -497.4, inFloorY, 21.15, 0.08, 5, { shirtColor: P.jmNavy, apronColor: '#f5f4f0', capColor: P.jmNavy });
  addStandingPerson(staffCol, -493.8, inFloorY, 21.15, -0.05, 6, { shirtColor: P.jmNavy, apronColor: '#f5f4f0', capColor: P.jmNavy });
  addStandingPerson(staffCol, -488.2, inFloorY, 21.15, 0.12, 7, { shirtColor: P.jmNavy, apronColor: '#f5f4f0', capColor: P.jmRed });

  // Jersey Mike's Sunny 4th Street Window Counter Bar (z = 29.85, x = -500.6..-493.6 & -489.6..-482.2)
  for (const [bx, bw, stools] of [
    [-497.1, 6.6, [-499.6, -498.0, -496.4, -494.8]],
    [-485.9, 6.8, [-488.6, -487.0, -485.4, -483.8]],
  ]) {
    staticCol.box(bw, 0.07, 0.54, bx, inFloorY + 1.02, 29.85, P.oakLight);
    staticCol.box(0.08, 1.02, 0.44, bx - bw * 0.44, inFloorY + 0.51, 29.85, '#24292e');
    staticCol.box(0.08, 1.02, 0.44, bx + bw * 0.44, inFloorY + 0.51, 29.85, '#24292e');
    stools.forEach((sx, idx) => {
      addChairAt(sx, inFloorY, 29.25, 0, idx % 2 === 0 ? P.jmNavy : P.jmRed, '#24292e', true);
      const tier = idx % 2 === 0 ? steadyCol : rushCol;
      addSeatedPerson(tier, sx, inFloorY, 29.25, 0, 52 + idx + (bx > -490 ? 4 : 0), { barStool: true, meal: 'jm', laptop: idx === 1 });
    });
  }

  // Jersey Mike's Interior Dining Tables (between the sub counter & 4th Street windows)
  addDiningTable(-498.6, inFloorY, 27.2, {
    w: 1.15, d: 0.85, topColor: P.oakLight, seatColor: P.jmNavy,
    chairs: [
      { ang: -Math.PI / 2, tier: 'steady', seed: 60, meal: 'jm' },
      { ang: Math.PI / 2, tier: 'rush', seed: 61, meal: 'jm' },
    ],
  });
  addDiningTable(-494.8, inFloorY, 27.2, {
    w: 1.15, d: 0.85, topColor: P.oakLight, seatColor: P.jmNavy,
    chairs: [
      { ang: -Math.PI / 2, tier: 'rush', seed: 62, meal: 'jm' },
      { ang: Math.PI / 2, tier: 'steady', seed: 63, meal: 'jm', laptop: true },
    ],
  });
  addDiningTable(-484.2, inFloorY, 26.8, {
    w: 1.15, d: 0.85, topColor: P.oakLight, seatColor: P.jmRed,
    chairs: [
      { ang: -Math.PI / 2, tier: 'steady', seed: 64, meal: 'jm' },
      { ang: Math.PI / 2, tier: 'rush', seed: 65, meal: 'jm' },
    ],
  });

  // Jersey Mike's Sub Queue (steady = 2 students; rush = 6-person sub-line along sneeze guard!)
  addStandingPerson(steadyCol, -496.6, inFloorY, 23.45, Math.PI, 66, { backpack: true });
  addStandingPerson(steadyCol, -491.8, inFloorY, 23.45, Math.PI - 0.1, 67, { backpack: true });
  const jmRushQueue = [
    [-497.8, 23.5, Math.PI + 0.1, 68, null],
    [-495.2, 23.6, Math.PI, 69, null],
    [-493.5, 23.55, Math.PI - 0.1, 70, null],
    [-489.8, 23.5, Math.PI, 71, '#f8f6f0'],
    [-488.2, 23.65, Math.PI + 0.15, 72, '#f8f6f0'],
    [-491.2, 24.9, Math.PI - 0.25, 73, null],
  ];
  for (const [qx, qz, qy, qs, bag] of jmRushQueue) {
    addStandingPerson(rushCol, qx, inFloorY, qz, qy, qs, { backpack: true, bagColor: bag });
  }

  // -------------------------------------------------------------------------
  // C. SHARED 1ST-FLOOR GLASS TOWER LOUNGE LOBBY (x = -480.5..-467.2, z = 22.8..30.6)
  // -------------------------------------------------------------------------
  addDiningTable(-475.8, inFloorY, 26.8, {
    w: 1.4, d: 0.95, topColor: P.deskWood, seatColor: P.chairGold,
    chairs: [
      { ang: 0, tier: 'staff', seed: 74, laptop: true },
      { ang: Math.PI, tier: 'steady', seed: 75, laptop: true, meal: 'cfa' },
      { ang: Math.PI / 2, tier: 'rush', seed: 76, meal: 'jm' },
    ],
  });
  addDiningTable(-470.4, inFloorY, 26.8, {
    w: 1.35, d: 0.92, topColor: P.deskWood, seatColor: P.chairSlate,
    chairs: [
      { ang: 0.2, tier: 'staff', seed: 77, laptop: true },
      { ang: Math.PI + 0.2, tier: 'rush', seed: 78, laptop: true },
    ],
  });

  // -------------------------------------------------------------------------
  // D. OUTDOOR 4TH STREET MALL & WILEY COURTYARD PATIO TABLES + A-FRAME SIGNS
  //    (Kept tight to building at z = 33.1..34.0 / x = -528.8 so 4th St bikeway z = 36.9 stays 100% clear!)
  // -------------------------------------------------------------------------
  const outdoorTables = [
    { x: -510.2, z: 33.1, seat: P.cfaRedDeep, meal: 'cfa', p1: ['steady', 80], p2: ['rush', 81] },
    { x: -505.4, z: 33.1, seat: P.cfaRedDeep, meal: 'cfa', p1: ['rush', 82], p2: [null, 0] },
    { x: -496.4, z: 33.1, seat: P.jmNavy, meal: 'jm', p1: ['steady', 83], p2: ['rush', 84] },
    { x: -486.4, z: 33.1, seat: P.jmNavy, meal: 'jm', p1: ['rush', 85], p2: [null, 0] },
    // West terrace facing Wiley Dining Court
    { x: -528.6, z: 19.6, seat: P.cfaRedDeep, meal: 'cfa', p1: ['steady', 86], p2: ['rush', 87] },
    { x: -528.6, z: 29.4, seat: P.cfaRedDeep, meal: 'cfa', p1: ['rush', 88], p2: [null, 0] },
  ];
  for (const ot of outdoorTables) {
    const ty = groundAt(ot.x, ot.z);
    const chs = [
      { ang: -Math.PI / 2, dist: 0.66, seatColor: ot.seat, tier: ot.p1[0], seed: ot.p1[1], meal: ot.meal },
      { ang: Math.PI / 2, dist: 0.66, seatColor: ot.seat, tier: ot.p2[0], seed: ot.p2[1], meal: ot.meal },
    ];
    addDiningTable(ot.x, ty, ot.z, { w: 0.96, d: 0.82, topColor: '#5c4636', seatColor: ot.seat, chairs: chs });
  }

  // Sidewalk A-frame menu boards (Chick-fil-A & Jersey Mike's) clear of bike path
  const aFrames = [
    { x: -514.4, z: 33.4, yaw: 0.25, col: P.cfaRedDeep },
    { x: -490.2, z: 33.1, yaw: -0.22, col: P.jmNavy },
  ];
  for (const af of aFrames) {
    const ay = groundAt(af.x, af.z);
    const s = Math.sin(af.yaw), c = Math.cos(af.yaw);
    staticCol.box(0.66, 0.94, 0.06, af.x + s * 0.14, ay + 0.46, af.z + c * 0.14, af.col, -0.18, af.yaw);
    staticCol.box(0.66, 0.94, 0.06, af.x - s * 0.14, ay + 0.46, af.z - c * 0.14, af.col, 0.18, af.yaw);
  }

  // Bake merged furnishings & the 3 dynamic crowd tiers into lean single draw calls!
  const staticGeo = staticCol.merge();
  const staticMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12 });
  const staticMesh = staticGeo ? new T.Mesh(staticGeo, staticMat) : null;
  if (staticMesh) {
    staticMesh.name = 'Frieda Parker 1st-floor retail furnishings';
    staticMesh.castShadow = true;
    staticMesh.receiveShadow = true;
    staticMesh.matrixAutoUpdate = false;
    staticMesh.updateMatrix();
    detailGroup.add(staticMesh);
  }

  const patronMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  function bakeCrowd(col, name) {
    const geo = col.merge();
    if (!geo) return null;
    const mesh = new T.Mesh(geo, patronMat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    detailGroup.add(mesh);
    return mesh;
  }
  const staffMesh = bakeCrowd(staffCol, 'Frieda Parker retail crew & baseline lobby');
  const steadyMesh = bakeCrowd(steadyCol, 'Frieda Parker steady dining patrons');
  const rushMesh = bakeCrowd(rushCol, 'Frieda Parker peak lunch/dinner rush crowd');

  // Crystal-clear lightly tinted transparent storefront glass wrapping Chick-fil-A & Jersey Mike's!
  const retailGlassParts = [
    new T.PlaneGeometry(10.1, gfTop - 0.56).translate(-521.0, inFloorY + (gfTop + 0.34) * 0.5, 32.70), // CFA SW prow
    new T.PlaneGeometry(34.8, gfTop - 0.56).translate(-498.3, inFloorY + (gfTop + 0.34) * 0.5, 30.66), // CFA + JM 4th St
    new T.PlaneGeometry(19.6, gfTop - 0.56).rotateY(-Math.PI / 2).translate(-526.28, inFloorY + (gfTop + 0.34) * 0.5, 22.8), // CFA Wiley west
    new T.PlaneGeometry(5.1, gfTop - 0.56).rotateY(Math.PI).translate(-523.6, inFloorY + (gfTop + 0.34) * 0.5, 12.82), // CFA NW corner
  ];
  const retailGlassGeo = mergeGeometries(retailGlassParts);
  for (const g of retailGlassParts) g.dispose();
  const retailGlassMat = new T.MeshStandardMaterial({
    color: '#9ec4d8',
    roughness: 0.12,
    metalness: 0.28,
    transparent: true,
    opacity: 0.20,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const retailGlassMesh = new T.Mesh(retailGlassGeo, retailGlassMat);
  retailGlassMesh.name = 'Frieda Parker retail storefront glass';
  retailGlassMesh.matrixAutoUpdate = false;
  retailGlassMesh.updateMatrix();
  detailGroup.add(retailGlassMesh);

  // =========================================================================
  // 7. CRISP BACKLIT BRANDED SIGNAGE ATLAS (1 DRAW CALL, 1 SHARED TEXTURE)
  // =========================================================================
  const signAtlas = buildSignAtlas(scene, { x: b.x, y: b.y, z: b.z }, [
    {
      // Row 0: CHICK-FIL-A crimson & white fascia (4th Street Mall + West Wiley-facing canopies!)
      draw(ctx, w, h) {
        ctx.fillStyle = P.cfaRed;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, h - 12, w, 12);
        // Classic Chick-fil-A script emblem feel
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 112px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Chick-fil-A', w * 0.5, h * 0.43);
        ctx.fillStyle = '#ffe5e9';
        ctx.font = '700 28px system-ui, sans-serif';
        ctx.fillText('FRIEDA PARKER HALL  ·  CHICKEN  ·  WAFFLE FRIES  ·  SHAKES', w * 0.5, h * 0.79);
      },
      placements: [
        { w: 7.6, h: 1.16, x: -520.9, y: b.y + 4.62, z: 35.00, yaw: 0 },
        { w: 7.4, h: 1.16, x: -528.56, y: b.y + 4.62, z: 24.4, yaw: -Math.PI / 2 },
      ],
    },
    {
      // Row 1: JERSEY MIKE'S SUBS navy, red & white fascia (4th Street Mall inside Frieda Parker!)
      draw(ctx, w, h) {
        ctx.fillStyle = P.jmNavy;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = P.jmRed;
        ctx.fillRect(0, 0, w, 14);
        ctx.fillRect(0, h - 16, w, 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 92px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Jersey Mike’s', w * 0.43, h * 0.42);
        // Signature red SUBS pill badge
        ctx.fillStyle = P.jmRed;
        ctx.fillRect(w * 0.74, h * 0.22, 200, h * 0.42);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 54px system-ui, sans-serif';
        ctx.fillText('SUBS', w * 0.74 + 100, h * 0.44);
        ctx.fillStyle = '#d7e6fa';
        ctx.font = '700 28px system-ui, sans-serif';
        ctx.fillText('A SUB ABOVE  ·  MIKE’S WAY  ·  FRESH SLICED DAILY', w * 0.5, h * 0.80);
      },
      placements: [
        { w: 8.0, h: 1.16, x: -491.8, y: b.y + 4.62, z: 32.94, yaw: 0 },
      ],
    },
    {
      // Row 2: Chick-fil-A interior backlit digital menu board + sidewalk A-frame
      draw(ctx, w, h) {
        ctx.fillStyle = '#24181b';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = P.cfaRed;
        ctx.fillRect(0, 0, w, 34);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 800 32px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Chick-fil-A  ·  MENU & MEAL SWIPES', w * 0.5, 19);
        ctx.fillStyle = '#fff5e6';
        ctx.font = '700 34px system-ui, sans-serif';
        ctx.fillText('CHICKEN SANDWICH   ·   SPICY DELUXE   ·   8-CT NUGGETS', w * 0.5, h * 0.50);
        ctx.fillStyle = '#f5c79e';
        ctx.font = '600 28px system-ui, sans-serif';
        ctx.fillText('WAFFLE POTATO FRIES   ·   SUNJOY   ·   COOKIES & CREAM SHAKE', w * 0.5, h * 0.78);
      },
      placements: [
        { w: 9.2, h: 1.18, x: -511.6, y: inFloorY + 2.62, z: 20.02, yaw: 0 },
        { w: 0.58, h: 0.76, x: -514.4 + Math.sin(0.25) * 0.18, y: groundAt(-514.4, 33.4) + 0.50, z: 33.4 + Math.cos(0.25) * 0.18, yaw: 0.25, rx: -0.18 },
      ],
    },
    {
      // Row 3: Jersey Mike's interior backlit menu board + sidewalk A-frame
      draw(ctx, w, h) {
        ctx.fillStyle = '#142742';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = P.jmRed;
        ctx.fillRect(0, 0, w, 34);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('JERSEY MIKE’S SUBS  ·  ORDER IT MIKE’S WAY', w * 0.5, 19);
        ctx.fillStyle = '#f5f8fc';
        ctx.font = '700 32px system-ui, sans-serif';
        ctx.fillText('#13 ORIGINAL ITALIAN   ·   #7 TURKEY & PROVOLONE   ·   #17 PHILLY', w * 0.5, h * 0.50);
        ctx.fillStyle = '#b9d4f5';
        ctx.font = '600 28px system-ui, sans-serif';
        ctx.fillText('ONIONS · LETTUCE · TOMATOES · RED WINE VINEGAR · OLIVE OIL · MEAL SWIPES', w * 0.5, h * 0.78);
      },
      placements: [
        { w: 9.2, h: 1.18, x: -492.4, y: inFloorY + 2.62, z: 20.02, yaw: 0 },
        { w: 0.58, h: 0.76, x: -490.2 + Math.sin(-0.22) * 0.18, y: groundAt(-490.2, 33.1) + 0.50, z: 33.1 + Math.cos(-0.22) * 0.18, yaw: -0.22, rx: -0.18 },
      ],
    },
    {
      // Row 4: Russell St Glass Tower retail dining directory fascia pointing to 4th St Retail Pavilion
      draw(ctx, w, h) {
        ctx.fillStyle = '#1b1d20';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = P.signGold;
        ctx.lineWidth = 8;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = P.cfaRed;
        ctx.fillRect(28, 30, 448, h - 60);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 58px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Chick-fil-A', 252, h * 0.50);
        ctx.fillStyle = P.jmNavy;
        ctx.fillRect(504, 30, 492, h - 60);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 52px Georgia, serif';
        ctx.fillText('Jersey Mike’s', 750, h * 0.50);
      },
      placements: [
        {
          w: 6.0,
          h: 0.72,
          x: twCX + Math.cos(twYaw) * (twW * 0.5 + 0.32),
          y: b.y + 4.58,
          z: twCZ - Math.sin(twYaw) * (twW * 0.5 + 0.32),
          yaw: Math.PI / 2 + twYaw,
        },
      ],
    },
  ]);

  const retailCX = -504.0;
  const retailCZ = 25.5;
  let lastEvening = -1;
  let lastCrowdBucket = -1;

  // Update distance culling, evening signage glow & time-of-day busy crowd state!
  // Peak Purdue dining rushes: Lunch (11:15–14:15) and Dinner / Meal-Swipe rush (16:45–20:15).
  function update(camera, tier = 1) {
    if (!camera) return;
    const { x, z } = camera.position;
    const dist = Math.hypot(x - retailCX, z - retailCZ);
    const maxDist = tier === 0 ? 155 : tier === 1 ? 215 : 320;
    const vis = dist < maxDist;
    detailGroup.visible = vis;
    if (signAtlas) signAtlas.mesh.visible = vis;

    if (!vis) return;

    const hour = world?.evening?.clock ? world.evening.clock.value.x : 12.5;
    const isOpen = hour >= 10.0 && hour < 22.0;
    const isSteady = hour >= 10.25 && hour < 21.5;
    const isBusyRush = (hour >= 11.25 && hour < 14.25) || (hour >= 16.75 && hour < 20.25);
    const bucket = (isOpen ? 1 : 0) | (isSteady ? 2 : 0) | (isBusyRush ? 4 : 0);

    if (bucket !== lastCrowdBucket) {
      lastCrowdBucket = bucket;
      if (staffMesh) staffMesh.visible = isOpen;
      if (steadyMesh) steadyMesh.visible = isSteady;
      if (rushMesh) rushMesh.visible = isBusyRush;
    }

    if (signAtlas) {
      const evening = world?.evening?.value ?? 0.5;
      if (Math.abs(evening - lastEvening) > 0.02) {
        lastEvening = evening;
        const dusk = Math.max(0, Math.min(1, (evening - 0.16) / 0.56));
        signAtlas.mat.emissiveIntensity = (isOpen ? 0.28 : 0.08) + dusk * (isOpen ? 0.86 : 0.24);
      }
    }
  }

  function dispose() {
    if (staticGeo) staticGeo.dispose();
    staticMat.dispose();
    if (staffMesh) staffMesh.geometry.dispose();
    if (steadyMesh) steadyMesh.geometry.dispose();
    if (rushMesh) rushMesh.geometry.dispose();
    patronMat.dispose();
    retailGlassGeo.dispose();
    retailGlassMat.dispose();
    if (signAtlas) {
      signAtlas.mesh.geometry.dispose();
      signAtlas.mat.dispose();
      signAtlas.map.dispose();
      scene.remove(signAtlas.mesh);
    }
    scene.remove(detailGroup);
  }

  return { group: model, update, dispose };
}
