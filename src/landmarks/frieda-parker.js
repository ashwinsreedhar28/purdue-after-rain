import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Frieda Parker Hall (formerly Griffin Residence Hall North, 401 N. Russell St. / 1196 Third St.)
// 6-story suite-style residence hall (Mackey Mitchell Architects / MSKTD, 2020) bridging over
// the 4th Street Pedestrian & Bike Mall.
//
// Calibrated to OSM building 886353320 and Mackey Mitchell architectural photography:
// - North Wing (+ West L-wing): z <= 30.85, 6 stories (22.2m) Purdue red-brown brick above
//   recessed glazed ground floor (housing Chick-fil-A / Jersey Mike's along Russell St).
// - South Wing: z >= 40.15, 6 stories (22.2m) matching Purdue brick & recessed glazed base.
// - Open 4th Street Mall Ground Portal (z = 30.85..40.15, y = 0..4.35m): fully walkable/bikeable
//   breezeway framed by 4 thick cylindrical limestone columns supporting a deep transfer beam.
// - Proud 6-Story Glass Lounge Tower (x = -472.5..-465.5, z = 22.6..31.8): cantilevered 5-story
//   study-lounge curtain wall rising above the brick eaves with angled champagne roof hood (23.8m).
// - Thick Multi-Story Glass Study-Lounge Skybridge (z = 30.85..40.15, x = -480.7..-472.6):
//   * Floor 2 (y = 4.95..8.15m): slightly recessed glazed lower bridge level
//   * Floors 3–5 (y = 8.65..17.95m): thick 3-story cantilevered glass skybridge packed with
//     visible interior study rooms, glass partitions, study tables, colorful lounge chairs, and
//     glowing circular LED ceiling lights seen straight through semi-transparent bridge glass
//   * Stops ~1.5 stories below the 22.2m brick parapet (and ~2 stories below the 23.8m tower)
//     with a modest setback clerestory cap at y = 19.3m.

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
  limestoneShade: '#b3ab9c',
  mullion: '#9b9589',
  bronzeDark: '#36393e',
  roofMembrane: '#50555c',
  roofMech: '#686e76',
  glassCoolA: '#4e6c7e',
  glassCoolB: '#5c7d90',
  glassWarmA: '#e4b363',
  glassWarmB: '#efc87e',
  ceilLight: '#fff3d4',
  interiorWall: '#dcd5c7',
  interiorFloor: '#9d7c58',
  interiorCeil: '#e8e4dc',
  deskWood: '#b58452',
  chairOrange: '#c95e2d',
  chairGold: '#c99b3b',
  chairSlate: '#3c5368',
  signBlack: '#1c1d20',
  signGold: '#d6b05c',
};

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
function detailWingFacades(m, b, ring, options) {
  const { skipEdge } = options;
  const n = ring.length;
  // Determine winding so outward normal points outside polygon
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % n];
    area += x1 * z2 - x2 * z1;
  }
  const cw = area < 0;

  const upperFloors = [6.3, 9.75, 13.2, 16.65, 20.1]; // floors 2–6 window center Ys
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
    // Outward normal
    const nx = cw ? uz : -uz;
    const nz = cw ? -ux : ux;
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

    // Continuous champagne aluminum ground-floor fascia canopy & upper roof cornice trim
    place(len + 0.14, 0.34, 0.42, 0, 4.38, 0.14, P.champagneLight, 3);
    place(len + 0.16, 0.38, 0.34, 0, 22.02, 0.10, P.champagne, 3);

    // Ground-floor continuous champagne-mullioned storefront ribbon on street/courtyard facades
    const gfSpan = len - 1.2;
    if (gfSpan > 2.4) {
      const gfBays = Math.max(2, Math.round(gfSpan / 2.2));
      const gfStep = gfSpan / gfBays;
      // Glazed ribbon (alternating warm lounge/retail glow)
      place(gfSpan, 3.65, 0.08, 0, 2.22, 0.04, P.glassWarmA, 5);
      // Top & bottom aluminum glazing channels
      place(gfSpan + 0.08, 0.12, 0.14, 0, 4.06, 0.08, P.champagneLight, 3);
      place(gfSpan + 0.08, 0.24, 0.16, 0, 0.24, 0.08, P.limestoneShade, 3);
      for (let k = 0; k <= gfBays; k++) {
        const s = -gfSpan * 0.5 + k * gfStep;
        place(0.10, 3.82, 0.14, s, 2.15, 0.09, P.champagneLight, 3);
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
        // Champagne frame & lean sill bar + glass pane + center mullion (8 tris vs 48 tris per window!)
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

// Build Frieda Parker Hall (886353320): split brick wings + open 4th St portal + proud 6-story
// Russell St glass lounge tower + thick 3-story cantilevered glass study-lounge skybridge with
// real visible interior study rooms, tables, chairs & glowing circular ceiling lights.
export function buildFriedaParkerHall(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const glassParts = [];

  function addBridgeGlass(w, h, d, wx, y, wz, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d).rotateY(yaw).translate(wx - b.x, y, wz - b.z);
    glassParts.push(g);
  }

  // 1. Split OSM 24-vertex polygon cleanly across the exact 4th St bridge neck (z = 30.9..40.1):
  //    - North+West Wing keeps 100% of original OSM vertices (including west L-wing tip z=32.7)
  //    - South Wing keeps 100% of original OSM vertices (z = 40.1..85.2)
  //    Also clip out the proud Russell St Glass Lounge Tower footprint (x > -472.45, z > 22.5)
  //    so the 6-story cantilevered glass tower renders with zero Z-fighting against brick.
  const northFull = b.ring.length === 24
    ? [...b.ring.slice(0, 6), ...b.ring.slice(16)]
    : clipHalfPlane(b.ring, 0, 1, 30.85);
  const southRing = b.ring.length === 24
    ? b.ring.slice(6, 16)
    : clipHalfPlane(b.ring, 0, -1, -40.15);

  // Split North Wing cleanly around the proud glass tower bay (z = 22.6..30.9, x = -472.4..-465.4)
  const northMain = clipHalfPlane(northFull, 0, 1, 22.55);
  const northWestConnector = clipHalfPlane(clipHalfPlane(northFull, 0, -1, -22.50), 1, 0, -472.45);

  // Extrude 6-story Purdue brick wings (y = 0..4.35 recessed dark base + y = 4.35..22.2 brick shaft)
  for (const wing of [northMain, northWestConnector, southRing]) {
    if (!wing || wing.length < 3) continue;
    extrudeRing(m, b, wing, 0, 4.35, P.bronzeDark, 0);
    extrudeRing(m, b, wing, 4.35, 17.85, P.brick, 1);
    extrudeRing(m, b, wing, 22.20, 0.16, P.roofMembrane, 2);
  }

  // Wing brick facade windows & recessed glazed ground-floor storefronts
  // (Skip interior seams between northMain & northWestConnector, and skip the portal faces where skybridge connects)
  detailWingFacades(m, b, northMain, {
    skipEdge: (p1, p2, midX, midZ) =>
      Math.abs(midZ - 22.55) < 0.35 || (midX > -473.0 && midZ > 21.5),
  });
  detailWingFacades(m, b, northWestConnector, {
    skipEdge: (p1, p2, midX, midZ) =>
      Math.abs(midZ - 22.50) < 0.35 || Math.abs(midX - -472.45) < 0.35 || (midZ > 30.2 && midX > -481.2),
  });
  detailWingFacades(m, b, southRing, {
    skipEdge: (p1, p2, midX, midZ) =>
      Math.abs(midZ - 40.15) < 0.35 && midX > -481.2 && midX < -471.5,
  });

  // Rooftop mechanical penthouses set cleanly back on North & South brick roofs
  m.box(10.5, 2.2, 6.4, -478.0 - b.x, 23.3, 4.0 - b.z, P.roofMech, 4);
  m.box(9.0, 2.0, 5.8, -477.5 - b.x, 23.2, 62.0 - b.z, P.roofMech, 4);

  // 2. OPEN WALKABLE 4TH STREET MALL GROUND PORTAL (z = 30.85..40.15, y = 0..4.35m)
  // 4 thick round Indiana-limestone cylindrical columns supporting the deep transfer beam
  for (const [cx, cz] of PORTAL_COLUMNS) {
    const col = new T.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, PORTAL_CLEARANCE, 12)
      .translate(cx - b.x, PORTAL_CLEARANCE * 0.5, cz - b.z);
    m.add(col, P.limestone, 3);
    // Subtle dark base plinth ring & capital collar
    const baseRing = new T.CylinderGeometry(COLUMN_RADIUS + 0.06, COLUMN_RADIUS + 0.08, 0.22, 12)
      .translate(cx - b.x, 0.11, cz - b.z);
    m.add(baseRing, P.limestoneShade, 3);
  }

  // Deep limestone/champagne portal transfer beam & recessed acoustic soffit (y = 4.35..4.95m)
  const bridgeCX = -476.6;
  const bridgeCZ = 35.5;
  const bridgeW = 8.4; // east-west depth of skybridge
  const bridgeSpan = 9.7; // north-south span embedding slightly into North & South wings
  m.box(bridgeW + 0.3, 0.62, bridgeSpan + 0.4, bridgeCX - b.x, 4.66, bridgeCZ - b.z, P.champagne, 3);
  // Warm underside LED downlight strips illuminating the 4th Street Mall bike/walkway below
  for (const ox of [-2.4, 2.4]) {
    m.box(0.28, 0.04, bridgeSpan - 1.6, bridgeCX + ox - b.x, 4.33, bridgeCZ - b.z, P.ceilLight, 5);
  }

  // 3. THICK MULTI-STORY GLASS STUDY-LOUNGE SKYBRIDGE (z = 30.85..40.15, y = 4.95..19.3m)
  //    - Floor 2 (y = 4.95..8.15m): slightly recessed glazed lower bridge level
  //    - Floors 3–5 (y = 8.65..17.95m): thick 3-story cantilevered glass study-lounge mass
  //    - Clerestory setback roof cap (y = 17.95..19.35m): stops ~1.5 stories below the 22.2m brick roof
  const bridgeLevels = [
    { floorY: 4.95, ceilY: 8.05, depthX: 7.4, centerX: -476.9, chairs: true },   // Floor 2 (recessed)
    { floorY: 8.65, ceilY: 11.60, depthX: 8.3, centerX: -476.55, chairs: true }, // Floor 3 (cantilevered thick bridge)
    { floorY: 11.75, ceilY: 14.70, depthX: 8.3, centerX: -476.55, chairs: true }, // Floor 4
    { floorY: 14.85, ceilY: 17.85, depthX: 8.3, centerX: -476.55, chairs: true }, // Floor 5
  ];

  // Heavy projecting horizontal champagne transfer cornice between Floor 2 & the thick 3-story upper bridge
  m.box(8.85, 0.56, bridgeSpan + 0.35, -476.55 - b.x, 8.36, bridgeCZ - b.z, P.champagneLight, 3);
  // Subtle underside soffit shadow trim under the cantilevered Floor 3 lip
  m.box(8.60, 0.12, bridgeSpan + 0.2, -476.55 - b.x, 8.06, bridgeCZ - b.z, P.champagneShade, 3);

  for (let li = 0; li < bridgeLevels.length; li++) {
    const lv = bridgeLevels[li];
    const h = lv.ceilY - lv.floorY;
    const midY = (lv.floorY + lv.ceilY) * 0.5;
    const halfD = lv.depthX * 0.5;

    // Structural floor slab + warm wood lounge flooring & crisp acoustic ceiling slab
    m.box(lv.depthX, 0.22, bridgeSpan, lv.centerX - b.x, lv.floorY + 0.11, bridgeCZ - b.z, P.interiorFloor, 0);
    m.box(lv.depthX + 0.16, 0.24, bridgeSpan + 0.2, lv.centerX - b.x, lv.ceilY + 0.12, bridgeCZ - b.z, P.champagne, 3);
    m.box(lv.depthX - 0.18, 0.08, bridgeSpan - 0.2, lv.centerX - b.x, lv.ceilY - 0.04, bridgeCZ - b.z, P.interiorCeil, 0);

    // Interior study-room dividing glass-and-drywall partition core (splits north/south study rooms & central corridor)
    const partZ = bridgeCZ + (li % 2 === 0 ? -1.4 : 1.4);
    m.box(lv.depthX * 0.52, h - 0.28, 0.16, lv.centerX - 0.6 - b.x, midY, partZ - b.z, P.interiorWall, 0);
    // Interior back/side study whiteboard & warm illuminated wall panels
    m.box(0.14, h - 0.34, 3.2, lv.centerX - 0.2 - b.x, midY, bridgeCZ + (li % 2 === 0 ? 1.8 : -1.8) - b.z, P.interiorWall, 0);

    // Glowing circular LED ceiling disk lights visible straight through the bridge glass (signature Mackey Mitchell look!)
    for (const lx of [-2.1, 0.2, 2.3]) {
      for (const lz of [-2.5, 0.0, 2.5]) {
        const disk = new T.CylinderGeometry(0.42, 0.42, 0.06, 8)
          .translate(lv.centerX + lx - b.x, lv.ceilY - 0.10, bridgeCZ + lz - b.z);
        m.add(disk, P.ceilLight, 5);
      }
    }

    // Visible 3D study tables & colorful Purdue lounge chairs inside every skybridge floor!
    if (lv.chairs) {
      const chairColors = [P.chairOrange, P.chairGold, P.chairSlate];
      const bayZs = [-3.0, -0.4, 2.4];
      for (let bi = 0; bi < bayZs.length; bi++) {
        const bz = bridgeCZ + bayZs[bi];
        // Window-side study table facing east (Russell St) & west (courtyard)
        for (const side of [-1, 1]) {
          const tx = lv.centerX + side * (halfD - 1.35);
          // Table top + pedestal
          m.box(1.15, 0.08, 1.65, tx - b.x, lv.floorY + 0.94, bz - b.z, P.deskWood, 0);
          m.box(0.16, 0.72, 0.16, tx - b.x, lv.floorY + 0.56, bz - b.z, P.bronzeDark, 0);
          // Pair of stylized lounge/study armchairs tucked beside each table
          for (const czOff of [-0.52, 0.52]) {
            const cCol = chairColors[(li + bi + (side > 0 ? 1 : 0)) % chairColors.length];
            const cxChair = tx - side * 0.72;
            const czChair = bz + czOff;
            // Seat cushion + backrest
            m.box(0.56, 0.22, 0.54, cxChair - b.x, lv.floorY + 0.56, czChair - b.z, cCol, 0);
            m.box(0.14, 0.52, 0.54, cxChair - side * 0.22 - b.x, lv.floorY + 0.88, czChair - b.z, cCol, 0);
          }
        }
      }
    }

    // East (Russell St) & West (Courtyard) full-height curtain wall mullions + translucent glass
    for (const side of [-1, 1]) {
      const faceX = lv.centerX + side * halfD;
      // Top & bottom champagne curtain-wall framing transoms
      m.box(0.18, 0.18, bridgeSpan, faceX - b.x, lv.floorY + 0.16, bridgeCZ - b.z, P.champagneLight, 3);
      m.box(0.18, 0.16, bridgeSpan, faceX - b.x, lv.ceilY - 0.08, bridgeCZ - b.z, P.champagneLight, 3);
      // Slim vertical champagne-silver mullions dividing the 9.3m span into 5 panoramic bays
      const bays = 5;
      for (let k = 0; k <= bays; k++) {
        const mz = (bridgeCZ - bridgeSpan * 0.5 + 0.25) + (k / bays) * (bridgeSpan - 0.5);
        m.box(0.16, h, 0.12, faceX - b.x, midY, mz - b.z, P.champagne, 3);
      }
      // Semi-transparent tinted architectural skybridge glass so interior rooms/chairs/lights read clearly!
      addBridgeGlass(0.08, h - 0.22, bridgeSpan - 0.3, faceX - side * 0.02, midY, bridgeCZ);
    }
  }

  // Modest recessed upper clerestory / setback parapet on top of the skybridge (y = 17.95..19.35m)
  // Stops ~2.85m (~1 story) below the 22.2m brick wings and ~4.45m (~1.5 stories) below the 23.8m tower!
  m.box(6.6, 1.25, bridgeSpan - 0.2, -477.1 - b.x, 18.62, bridgeCZ - b.z, P.glassCoolB, 6);
  m.box(6.85, 0.22, bridgeSpan + 0.1, -477.1 - b.x, 19.30, bridgeCZ - b.z, P.champagne, 3);
  m.box(8.5, 0.20, bridgeSpan + 0.1, -476.55 - b.x, 18.02, bridgeCZ - b.z, P.roofMembrane, 2);

  // 4. PROUD 6-STORY RUSSELL STREET GLASS LOUNGE TOWER (x = -472.5..-465.7, z = 22.6..31.7)
  //    Signature protruding cantilevered glass volume right north of the 4th Street portal!
  const twCX = -469.2;
  const twCZ = 27.15;
  const twW = 6.9;  // east-west depth
  const twL = 9.0;  // north-south width
  const twYaw = 0.21; // matches OSM's slight angled turn from (-465.4, 23.4) to (-467.3, 31.9)

  // Ground-floor recessed main entry vestibule + twin round limestone entrance columns
  m.box(twW - 1.2, 4.15, twL - 1.1, twCX - 0.55 - b.x, 2.08, twCZ - b.z, P.glassWarmB, 5, twYaw);
  for (const colOffZ of [-3.65, 3.65]) {
    const wx = twCX + Math.cos(twYaw) * 2.85 + Math.sin(twYaw) * colOffZ;
    const wz = twCZ - Math.sin(twYaw) * 2.85 + Math.cos(twYaw) * colOffZ;
    const col = new T.CylinderGeometry(0.40, 0.40, 4.25, 12).translate(wx - b.x, 2.125, wz - b.z);
    m.add(col, P.limestone, 3);
  }
  // Deep champagne entrance header beam
  m.box(twW + 0.35, 0.82, twL + 0.35, twCX - b.x, 4.58, twCZ - b.z, P.champagneLight, 3, twYaw);

  // 5 stacked cantilevered glass study-lounge floors (y = 5.0..23.0m, rising above brick eaves)
  const towerFloors = [5.0, 8.6, 12.2, 15.8, 19.4];
  for (let fi = 0; fi < towerFloors.length; fi++) {
    const fy = towerFloors[fi];
    const fh = 3.6;
    const fMid = fy + fh * 0.5;
    // Floor slab + bright interior lounge glow core + ceiling disk lights
    m.box(twW - 0.3, 0.24, twL - 0.3, twCX - b.x, fy + 0.12, twCZ - b.z, P.interiorFloor, 0, twYaw);
    m.box(twW - 1.1, fh - 0.4, twL - 1.1, twCX - 0.3 - b.x, fMid, twCZ - b.z, fi < 3 ? P.glassWarmB : P.glassCoolA, fi < 3 ? 5 : 6, twYaw);
    // Horizontal champagne spandrel band at floor line
    m.box(twW + 0.22, 0.28, twL + 0.22, twCX - b.x, fy + fh, twCZ - b.z, P.champagneLight, 3, twYaw);
    // Corner & intermediate vertical champagne mullions on east face
    for (const mz of [-4.4, -2.2, 0, 2.2, 4.4]) {
      const wx = twCX + Math.cos(twYaw) * (twW * 0.5 + 0.04) + Math.sin(twYaw) * mz;
      const wz = twCZ - Math.sin(twYaw) * (twW * 0.5 + 0.04) + Math.cos(twYaw) * mz;
      m.box(0.18, fh, 0.14, wx - b.x, fMid, wz - b.z, P.champagne, 3, twYaw);
    }
    // Outer translucent glass wrapper on East, South, and North faces of the tower
    const eX = twCX + Math.cos(twYaw) * (twW * 0.5);
    const eZ = twCZ - Math.sin(twYaw) * (twW * 0.5);
    addBridgeGlass(0.08, fh - 0.26, twL - 0.2, eX, fMid, eZ, twYaw);
    for (const sSide of [-1, 1]) {
      const sX = twCX + Math.sin(twYaw) * (sSide * twL * 0.5);
      const sZ = twCZ + Math.cos(twYaw) * (sSide * twL * 0.5);
      addBridgeGlass(twW - 0.2, fh - 0.26, 0.08, sX, fMid, sZ, twYaw);
    }
  }
  // Signature angled cantilevered champagne roof hood crowning the glass tower (y = 23.0..23.85m)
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
      opacity: 0.40,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const glassMesh = new T.Mesh(mergedGlass, glassMat);
    glassMesh.renderOrder = 2;
    model.add(glassMesh);
  }

  return model;
}
