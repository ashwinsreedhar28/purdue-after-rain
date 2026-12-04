import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// EVER West Lafayette (Subtext / ESG Architecture & Design, completed 2025)
// 147 W. Wood St., directly across West Wood Street from VERVE West Lafayette.
// Replaces demolished OSM buildings The Arches (886359913) & The Arches II (886359914).
export const EVER_ID = -3150;
export const EVER_HEIGHT = 21.8;
export const EVER_REPLACED_IDS = new Set([886359913, 886359914]);

// Exact 11-vertex U-shaped footprint digitized from Tippecanoe Spring 2025 5cm true-ortho aerial
// (clockwise in world XZ meters; opens south toward the alley into the central pool courtyard).
export const EVER_RING = [
  [567.2, 764.4], // 0: NW corner on W Wood St (golden "ever" main entrance)
  [624.2, 811.8], // 1: NE corner (W Wood St & S Salisbury St)
  [601.5, 859.2], // 2: SE corner (S Salisbury St & south alley)
  [584.5, 849.2], // 3: East wing SW corner (courtyard SE edge)
  [601.4, 814.4], // 4: Courtyard inner NE corner
  [582.8, 798.8], // 5: Courtyard inner NW corner
  [580.6, 800.4], // 6: Courtyard NW bevel
  [558.2, 825.9], // 7: West wing SE corner (courtyard SW edge)
  [544.5, 814.1], // 8: West wing SW corner
  [566.1, 789.1], // 9: West recess inner corner
  [554.7, 779.5], // 10: NW west-most corner (beside Crossing At Chauncey Hill)
];

// Center for spatial culling & landmark lookup.
const EVER_CX = 585.5;
const EVER_CZ = 809.5;

export const everLandmark = [
  'EVER West Lafayette',
  'EVER West Lafayette',
  585.5,
  809.5,
  [574.0, 756.5, 0.16],
  '147 W. Wood St.',
  [571.0, 766.5],
  [585.5, 809.5],
];

// Identify the 3 demolished pre-2025 service/footway stubs that ran through The Arches site
// (checked by endpoint coords so data/world.json.gz road indices never shift).
export function isDemolishedEverWay(cls, pts) {
  if (cls !== 'service' && cls !== 'footway') return false;
  if (!pts || pts.length < 2) return false;
  const a = pts[0], b = pts[pts.length - 1];
  const near = (p, x, z, tol = 2.0) => Math.hypot(p[0] - x, p[1] - z) < tol;
  // Old Arches service alley (597.2, 775.6) -> (569.6, 836.8)
  if (cls === 'service' && ((near(a, 597.2, 775.6) && near(b, 569.6, 836.8)) || (near(b, 597.2, 775.6) && near(a, 569.6, 836.8)))) return true;
  // Old Arches II driveway stub (580.4, 850.6) -> (599.7, 805.9)
  if (cls === 'service' && ((near(a, 580.4, 850.6) && near(b, 599.7, 805.9)) || (near(b, 580.4, 850.6) && near(a, 599.7, 805.9)))) return true;
  // Old Arches interior walkway (574.3, 766.8) -> (565.8, 817.7)
  if (cls === 'footway' && ((near(a, 574.3, 766.8) && near(b, 565.8, 817.7)) || (near(b, 574.3, 766.8) && near(a, 565.8, 817.7)))) return true;
  return false;
}

// Replace demolished Arches footprints & places in-memory before buildWorld().
export function addEverFootprint(data) {
  data.buildings = data.buildings.filter(([id]) => !EVER_REPLACED_IDS.has(id));
  if (!data.buildings.some(([id]) => id === EVER_ID)) {
    const ringDm = EVER_RING.map(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]);
    data.buildings.push([EVER_ID, 'EVER West Lafayette', 'apartments', EVER_HEIGHT, ringDm, [], 'flat']);
  }
  if (Array.isArray(data.places)) {
    data.places = data.places.filter(p => p[0] !== 'The Arches' && p[0] !== 'The Arches II');
    if (!data.places.some(p => p[0] === 'EVER West Lafayette')) {
      data.places.push(['EVER West Lafayette', Math.round(EVER_CX * 10), Math.round(EVER_CZ * 10), 'apartments', false]);
    }
  }
}

// Color palette sampled from ESG Architecture & Design completed photography of EVER West Lafayette.
const C = {
  brickTan: '#bfb19d',
  brickTanDark: '#ab9c87',
  charcoal: '#3d4249',
  charcoalDeep: '#2e3339',
  charcoalTrim: '#23272c',
  rustMetal: '#5d3c36',
  rustRib: '#492e29',
  goldBand: '#d9aa3c',
  goldPortal: '#e2b546',
  cedarWood: '#b97c4e',
  cedarDeep: '#95613c',
  concrete: '#c6c1b7',
  concreteLight: '#d8d3c9',
  paverDark: '#7b7974',
  tpoRoof: '#d3d5d1',
  glassCoolA: '#455966',
  glassCoolB: '#536a78',
  glassWarmA: '#dda85a',
  glassWarmB: '#e7be78',
  poolWater: '#42c4d4',
  poolTile: '#c7d3d4',
  umbrellaMint: '#99ded0',
  umbrellaMintTop: '#aee8dc',
  turfGreen: '#4f7c3b',
  foliage: '#3d5e35',
  loungerWhite: '#e6e4de',
  loungerStripe: '#2e3338',
  hvacGray: '#8a8e92',
};

function makeWallFrame(a, b, outwardSign = 1) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tx = (b[0] - a[0]) / len;
  const tz = (b[1] - a[1]) / len;
  // For a clockwise ring in XZ (x east, z south), left-hand normal (+tz, -tx) points OUTWARD.
  const nx = outwardSign * tz;
  const nz = outwardSign * -tx;
  const yaw = Math.atan2(-tz, tx);
  const facing = Math.atan2(nx, nz);
  const pos = (u, y, out = 0) => [a[0] + tx * u + nx * out, y, a[1] + tz * u + nz * out];
  return { a, b, len, tx, tz, nx, nz, yaw, facing, pos };
}

function windowColor(seed) {
  const m = ((seed * 19 + 7) % 11 + 11) % 11;
  if (m === 0 || m === 4 || m === 8) return { color: C.glassWarmA, finish: 5 };
  if (m === 2) return { color: C.glassWarmB, finish: 5 };
  return { color: m % 2 ? C.glassCoolA : C.glassCoolB, finish: 6 };
}

function createSignAtlas() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  // Top half (y: 0..160): Warm backlit lowercase "ever" wordmark on transparent background
  ctx.save();
  ctx.shadowColor = 'rgba(255, 224, 150, 0.9)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff9ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 108px Georgia, "Times New Roman", serif';
  ctx.fillText('ever', 256, 82);
  ctx.restore();

  // Mid-left (x: 0..256, y: 160..280): Crisp white "147" address numerals
  ctx.fillStyle = '#fbf8f2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 68px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('147', 128, 220);

  // Mid-right (x: 256..512, y: 160..280): Circular warm-bronze "P" parking garage blade sign
  ctx.save();
  ctx.beginPath();
  ctx.arc(384, 220, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#8b5e3c';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#efe7da';
  ctx.stroke();
  ctx.fillStyle = '#fbf8f2';
  ctx.font = 'bold 58px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('P', 384, 223);
  ctx.restore();

  // Bottom half (y: 288..512): Courtyard Jumbotron vibrant coastal wave screen
  const g = ctx.createLinearGradient(0, 288, 0, 512);
  g.addColorStop(0, '#58b7dc');
  g.addColorStop(0.45, '#1d82a8');
  g.addColorStop(0.75, '#0f5c78');
  g.addColorStop(1, '#09384a');
  ctx.fillStyle = g;
  ctx.fillRect(8, 296, 496, 208);
  // Stylized wave crest highlight
  ctx.fillStyle = 'rgba(235, 250, 255, 0.78)';
  ctx.beginPath();
  ctx.moveTo(8, 412);
  ctx.bezierCurveTo(130, 358, 230, 362, 340, 418);
  ctx.bezierCurveTo(410, 444, 460, 424, 504, 400);
  ctx.lineTo(504, 434);
  ctx.bezierCurveTo(400, 456, 290, 440, 175, 422);
  ctx.bezierCurveTo(100, 410, 48, 426, 8, 440);
  ctx.closePath();
  ctx.fill();
  // Subtle warm sun glow in top right of screen
  const sg = ctx.createRadialGradient(420, 340, 6, 420, 340, 72);
  sg.addColorStop(0, 'rgba(255, 244, 196, 0.92)');
  sg.addColorStop(1, 'rgba(255, 244, 196, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(340, 296, 164, 140);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function addAtlasQuad(parts, w, h, pos, facing, u0, v0, u1, v1) {
  const geo = new T.PlaneGeometry(w, h);
  const uv = geo.attributes.uv;
  // PlaneGeometry vertex order: TL(0), TR(1), BL(2), BR(3); UV v=1 is top of canvas
  uv.setXY(0, u0, 1 - v0);
  uv.setXY(1, u1, 1 - v0);
  uv.setXY(2, u0, 1 - v1);
  uv.setXY(3, u1, 1 - v1);
  geo.rotateY(facing);
  geo.translate(pos[0], pos[1], pos[2]);
  const flat = geo.toNonIndexed();
  geo.dispose();
  parts.push(flat);
}

export function buildEver(scene, world, material) {
  const building = world.buildings.find(b => b.id === EVER_ID);
  if (!building) return () => {};

  const ring = building.ring;
  const nwGround = world.ground(ring[0][0], ring[0][1]);
  const cornerGrounds = ring.map(([x, z]) => world.ground(x, z));
  const minGround = Math.min(...cornerGrounds);

  // Vertical architecture matched to ESG photography & Tippecanoe terrain slope:
  // Floor 1 (lobby/podium) = 4.15m at NW Wood St entry, deepening to 7.4m (2 full stories) on Salisbury St.
  // Floors 2-6 = 5 upper stories @ 3.12m each.
  const baseBottom = minGround - 0.85;
  const podiumTop = nwGround + 4.15;
  const upperFloors = 5;
  const floorH = 3.12;
  const roofY = podiumTop + upperFloors * floorH;
  const parapetH = 0.72;
  const deckY = nwGround - 0.12;

  const shellGroup = new T.Group();
  shellGroup.name = 'EVER West Lafayette';
  const detailGroup = new T.Group();
  detailGroup.name = 'EVER West Lafayette courtyard details';
  const signGroup = new T.Group();
  signGroup.name = 'EVER West Lafayette signage';

  const b = landmarkBuilder(shellGroup, building, material);
  const cx = building.x;
  const cz = building.z;
  const local = ([x, z]) => [x - cx, z - cz];
  const localPt = (x, y, z) => [x - cx, y - building.y, z - cz];

  // Helper to place a box in world coordinates via landmarkBuilder (which is rooted at building.x, building.y, building.z)
  const wBox = (w, h, d, wx, wy, wz, color, finish = 0, yaw = 0) => {
    b.box(w, h, d, wx - cx, wy - building.y, wz - cz, color, finish, yaw);
  };

  // Helper to extrude a world XZ ring cleanly via landmarkBuilder
  const wSlab = (pts, yBottom, height, color, finish = 0) => {
    const shape = new T.Shape(pts.map(([x, z]) => new T.Vector2(x - cx, -(z - cz))));
    const geo = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, yBottom - building.y, 0);
    b.add(geo, color, finish);
  };

  // 1) MAIN BUILDING MASSING
  // Podium base (light tan variegated brick from below grade up to podiumTop)
  wSlab(ring, baseBottom, podiumTop - baseBottom, C.brickTan, 1);
  // Upper 5 stories main core (dark charcoal-slate horizontal lap siding)
  wSlab(ring, podiumTop, roofY - podiumTop, C.charcoal, 2);
  // Recessed white TPO membrane roof slab
  wSlab(ring, roofY, 0.14, C.tpoRoof, 4);

  // Build outward wall helpers for all 11 edges of EVER_RING
  const walls = ring.map((a, i) => makeWallFrame(a, ring[(i + 1) % ring.length], 1));

  // Helper to place a box relative to a wall frame: u along edge, wy in world Y, out along outward normal
  const wallBox = (wf, u, wy, w, h, d, color, finish = 0, out = 0) => {
    const [wx, y, wz] = wf.pos(u, wy, out);
    wBox(w, h, d, wx, y, wz, color, finish, wf.yaw);
  };

  // Helper to place an outward-facing plane relative to a wall frame (2 tris vs 12 tris for a box)
  const wallPlane = (wf, u, wy, w, h, color, finish = 0, out = 0) => {
    const [wx, y, wz] = wf.pos(u, wy, out);
    const geo = new T.PlaneGeometry(w, h)
      .rotateY(wf.facing)
      .translate(wx - cx, y - building.y, wz - cz);
    b.add(geo, color, finish);
  };

  // Helper to add a crisp apartment window (3D dark frame + outward glass plane + crisp mullion)
  const addWindow = (wf, u, wy, w, h, seed, out = 0.08, wide = false) => {
    const { color, finish } = windowColor(seed);
    wallBox(wf, u, wy, w + 0.16, h + 0.14, 0.11, C.charcoalTrim, 0, out);
    wallPlane(wf, u, wy, w, h, color, finish, out + 0.062);
    if (wide) {
      wallPlane(wf, u + w * 0.14, wy, 0.065, h, C.charcoalTrim, 0, out + 0.072);
    } else {
      wallPlane(wf, u, wy - h * 0.04, w, 0.055, C.charcoalTrim, 0, out + 0.072);
    }
  };

  // Helper to clad an upper-5-floor dark charcoal section with signature golden-yellow horizontal belly bands
  const cladCharcoalSection = (wf, u0, u1, seedBase, opts = {}) => {
    const span = u1 - u0;
    if (span < 1.2) return;
    const mid = (u0 + u1) * 0.5;
    const out = opts.out ?? 0.06;
    // Continuous golden-yellow horizontal belly bands between every upper floor (Floors 2..6)
    for (let f = 0; f < upperFloors; f++) {
      const bandY = podiumTop + f * floorH + (f === 0 ? 0.12 : 0.02);
      const bandH = f === 0 && opts.boldBaseGold ? 0.34 : 0.17;
      wallBox(wf, mid, bandY, span + 0.10, bandH, 0.18, C.goldBand, 0, out + 0.08);
    }
    // Dark charcoal parapet cap at roof
    wallBox(wf, mid, roofY + parapetH * 0.5, span + 0.12, parapetH, 0.32, C.charcoalDeep, 2, out);
    wallBox(wf, mid, roofY + parapetH + 0.05, span + 0.18, 0.10, 0.38, C.charcoalTrim, 0, out);

    // Disciplined modern window grid across all 5 upper floors
    const bayStep = opts.bayStep ?? 3.65;
    const cols = Math.max(1, Math.round((span - 1.2) / bayStep));
    const step = (span - 1.0) / cols;
    for (let i = 0; i < cols; i++) {
      const u = u0 + 0.5 + (i + 0.5) * step;
      const wide = (i % 3 === 0) || (opts.allWide ?? false);
      const ww = Math.min(step * 0.64, wide ? 2.05 : 1.26);
      // Subtle recessed dark spandrel column on narrow single windows
      if (!wide && i % 2 === 1) {
        wallBox(wf, u, podiumTop + upperFloors * floorH * 0.5, ww + 0.16, upperFloors * floorH - 0.3, 0.07, C.charcoalDeep, 2, out + 0.02);
      }
      for (let f = 0; f < upperFloors; f++) {
        const wy = podiumTop + (f + 0.52) * floorH + 0.06;
        addWindow(wf, u, wy, ww, 1.88, seedBase + i * 7 + f * 13, out + 0.04, wide);
      }
    }
  };

  // Helper to clad an upper-5-floor proud oxidized-bronze / deep rust-brown vertical corrugated section
  const cladRustSection = (wf, u0, u1, seedBase, opts = {}) => {
    const span = u1 - u0;
    if (span < 1.2) return;
    const mid = (u0 + u1) * 0.5;
    const extraTop = opts.extraTop ?? 0.55;
    const sectionH = upperFloors * floorH + parapetH + extraTop;
    const out = opts.out ?? 0.24;
    // Proud oxidized-bronze vertical metal volume
    wallBox(wf, mid, podiumTop + sectionH * 0.5, span, sectionH, 0.36, C.rustMetal, 2, out * 0.55);
    // Subtle dark-bronze cornice & base drip edge
    wallBox(wf, mid, podiumTop + 0.06, span + 0.08, 0.14, 0.42, C.rustRib, 0, out * 0.60);
    wallBox(wf, mid, podiumTop + sectionH + 0.05, span + 0.12, 0.12, 0.44, C.charcoalTrim, 0, out * 0.60);
    // Vertical corrugated shadow ribs along the facade
    const ribStep = 2.6;
    for (let u = u0 + 0.4; u < u1 - 0.3; u += ribStep) {
      wallBox(wf, u, podiumTop + sectionH * 0.5, 0.10, sectionH - 0.2, 0.08, C.rustRib, 0, out + 0.12);
    }
    // Window grid on oxidized-bronze wing (recessed charcoal slot bay if requested)
    const bayStep = 3.55;
    const cols = Math.max(1, Math.round((span - 1.2) / bayStep));
    const step = (span - 1.0) / cols;
    for (let i = 0; i < cols; i++) {
      const u = u0 + 0.5 + (i + 0.5) * step;
      const isRecessedSlot = opts.slotCol !== undefined && i === opts.slotCol;
      if (isRecessedSlot) {
        wallBox(wf, u, podiumTop + upperFloors * floorH * 0.5, step * 0.92, upperFloors * floorH - 0.1, 0.26, C.charcoal, 2, out - 0.02);
        for (let f = 0; f < upperFloors; f++) {
          wallBox(wf, u, podiumTop + f * floorH + 0.04, step * 0.90, 0.15, 0.16, C.goldBand, 0, out + 0.08);
          addWindow(wf, u, podiumTop + (f + 0.52) * floorH + 0.06, Math.min(step * 0.68, 2.0), 1.92, seedBase + i * 11 + f * 5, out + 0.05, true);
        }
      } else {
        const ww = Math.min(step * 0.54, 1.38);
        for (let f = 0; f < upperFloors; f++) {
          const wy = podiumTop + (f + 0.52) * floorH + 0.06;
          addWindow(wf, u, wy, ww, 1.90, seedBase + i * 9 + f * 17, out + 0.10, false);
        }
      }
    }
  };

  // =========================================================================
  // 2) EDGE 0 (NORTH / WEST WOOD STREET, 74.1m — DIRECTLY ACROSS FROM VERVE)
  // =========================================================================
  const wNorth = walls[0];
  // Upper 5 stories: West half dark charcoal + gold bands (0..38.5m), East half proud rust-brown corrugated (38.5..74.1m)
  cladCharcoalSection(wNorth, 0.0, 38.5, 101, { boldBaseGold: true, bayStep: 3.7 });
  cladRustSection(wNorth, 38.5, wNorth.len, 211, { extraTop: 0.62, slotCol: 4 });

  // Ground-floor NW Iconic Golden "ever" Main Entrance Portal (u = 0.0 .. 11.4m, esg_1.jpg & esg_31.jpg)
  const entryGround = world.ground(...wNorth.pos(5.5, 0, 1.5).filter((_, idx) => idx !== 1));
  const portalTop = podiumTop + 0.36;
  const portalH = portalTop - entryGround;
  // Bold projecting golden-yellow portal frame wrapping the NW entrance
  wallBox(wNorth, 5.4, portalTop - 0.20, 11.8, 0.42, 2.25, C.goldPortal, 0, 1.05); // top golden fascia beam
  wallBox(wNorth, -0.25, entryGround + portalH * 0.5, 0.48, portalH, 2.25, C.goldPortal, 0, 1.05); // west golden return pier
  wallBox(wNorth, 11.05, entryGround + portalH * 0.5, 0.40, portalH, 0.55, C.goldPortal, 0, 0.25); // east portal transition pier
  // Warm honey-cedar slatted sign frieze + recessed soffit & west return wall
  wallBox(wNorth, 3.8, portalTop - 0.85, 7.6, 0.96, 0.24, C.cedarWood, 0, 1.98);
  wallBox(wNorth, 5.4, portalTop - 0.52, 11.1, 0.16, 2.05, C.cedarDeep, 0, 0.98);
  wallBox(wNorth, 0.22, entryGround + portalH * 0.46, 0.18, portalH - 0.4, 1.95, C.cedarWood, 0, 0.95);
  // Concrete structural column + recessed warm-glowing lobby glass double doors & transom
  wallBox(wNorth, 5.6, entryGround + portalH * 0.45, 0.46, portalH - 0.5, 0.46, C.concrete, 4, 1.35);
  wallBox(wNorth, 6.2, entryGround + (portalH - 0.6) * 0.52, 6.6, portalH - 0.75, 0.16, C.charcoalTrim, 0, 0.12);
  wallBox(wNorth, 6.2, entryGround + (portalH - 0.6) * 0.52, 6.1, portalH - 0.95, 0.08, C.glassWarmA, 5, 0.18);
  for (const du of [-1.8, 0, 1.8]) {
    wallBox(wNorth, 6.2 + du, entryGround + (portalH - 0.6) * 0.52, 0.09, portalH - 0.8, 0.12, C.charcoalTrim, 0, 0.22);
  }
  // Right-side (west) dark barred courtyard/service gate beside ramp (esg_1.jpg)
  wallBox(wNorth, 2.1, entryGround + (portalH - 0.9) * 0.48, 2.2, portalH - 1.1, 0.14, C.charcoalTrim, 0, 0.24);
  // Wide 4-step concrete entrance stoop + dark ADA handrails + black corner planters
  for (let s = 0; s < 4; s++) {
    wallBox(wNorth, 5.4, entryGround + 0.10 + s * 0.14, 7.8, 0.16, 1.55 - s * 0.26, C.concreteLight, 4, 1.35 - s * 0.13);
  }
  for (const hu of [1.4, 9.2]) {
    wallBox(wNorth, hu, entryGround + 0.95, 0.07, 0.07, 1.65, C.charcoalTrim, 0, 1.45);
    wallBox(wNorth, hu, entryGround + 0.50, 0.07, 0.92, 0.07, C.charcoalTrim, 0, 2.22);
  }
  for (const pu of [0.9, 5.4, 9.8]) {
    wallBox(wNorth, pu, entryGround + 0.42, 0.72, 0.68, 0.62, C.charcoalTrim, 0, 2.18);
    wallBox(wNorth, pu, entryGround + 0.92, 0.64, 0.46, 0.54, C.foliage, 0, 2.18);
  }

  // Ground-Floor Lobby Storefront Bay (u = 11.4 .. 36.2m, esg_31.jpg): tan brick piers + tall lobby glass + gold canopy band
  wallBox(wNorth, 23.8, podiumTop + 0.04, 25.0, 0.38, 0.42, C.goldPortal, 0, 0.20);
  const lobbyBays = 7;
  const lobbySpan = 24.4;
  const lobbyStep = lobbySpan / lobbyBays;
  for (let i = 0; i < lobbyBays; i++) {
    const u = 11.6 + (i + 0.5) * lobbyStep;
    const [gx, , gz] = wNorth.pos(u, 0, 0.5);
    const gy = world.ground(gx, gz);
    const bh = Math.max(2.6, podiumTop - gy - 0.55);
    const cyB = gy + 0.35 + bh * 0.5;
    wallBox(wNorth, u, cyB, lobbyStep - 0.85, bh, 0.16, C.charcoalTrim, 0, 0.10);
    wallBox(wNorth, u, cyB, lobbyStep - 1.05, bh - 0.22, 0.07, i % 2 === 0 ? C.glassWarmA : C.glassWarmB, 5, 0.16);
    wallBox(wNorth, u, cyB, 0.08, bh - 0.15, 0.08, C.charcoalTrim, 0, 0.19);
    wallBox(wNorth, u, cyB + bh * 0.22, lobbyStep - 0.95, 0.08, 0.08, C.charcoalTrim, 0, 0.19);
  }

  // Secondary Golden-Framed Cedar Portal at transition to Rust Wing (u = 36.4 .. 40.6m, esg_18.jpg right edge)
  {
    const [gx, , gz] = wNorth.pos(38.5, 0, 0.6);
    const gy = world.ground(gx, gz);
    const ph = podiumTop - gy;
    wallBox(wNorth, 38.5, podiumTop - 0.16, 4.4, 0.36, 0.52, C.goldPortal, 0, 0.24);
    wallBox(wNorth, 36.45, gy + ph * 0.5, 0.36, ph, 0.52, C.goldPortal, 0, 0.24);
    wallBox(wNorth, 38.5, gy + ph * 0.48, 3.9, ph - 0.36, 0.22, C.cedarWood, 0, 0.14);
    wallBox(wNorth, 39.2, gy + 1.35, 1.6, 2.5, 0.14, C.charcoalTrim, 0, 0.24);
  }

  // East Wood St 2-Story Tan Brick Base (u = 41.0 .. 74.1m, esg_18.jpg)
  {
    const [gxE, , gzE] = wNorth.pos(69.0, 0, 0.6);
    const gyE = world.ground(gxE, gzE);
    // Recessed 2-story entrance bay with cantilevered black steel canopy at u = 52.5m (esg_18.jpg)
    for (const bayU of [44.2, 49.0, 54.0, 59.5, 65.5]) {
      const [bx, , bz] = wNorth.pos(bayU, 0, 0.6);
      const gy = world.ground(bx, bz);
      const isEntry = bayU === 54.0;
      const bw = isEntry ? 3.8 : 1.55;
      const topH = podiumTop - gy - 0.55;
      if (isEntry) {
        wallBox(wNorth, bayU, gy + topH * 0.52, bw + 0.3, topH, 0.24, C.charcoalDeep, 0, 0.08);
        wallBox(wNorth, bayU, gy + topH * 0.52, bw - 0.2, topH - 0.2, 0.07, C.glassWarmA, 5, 0.16);
        wallBox(wNorth, bayU, gy + 3.05, bw + 0.5, 0.18, 1.10, C.charcoalTrim, 0, 0.58);
      } else {
        // Full-height 2-story dark-spandrel vertical window strip (esg_18.jpg)
        wallBox(wNorth, bayU, gy + topH * 0.52, bw + 0.16, topH, 0.16, C.charcoalTrim, 0, 0.08);
        wallBox(wNorth, bayU, podiumTop - 1.9, bw - 0.06, 2.15, 0.06, C.glassCoolA, 6, 0.14);
        if (topH > 4.6) {
          wallBox(wNorth, bayU, gy + 1.55, bw - 0.06, 2.05, 0.06, C.glassWarmA, 5, 0.14);
        }
      }
    }
    // Signature 2-story corner glass bay at Wood & Salisbury NE corner (u = 71.2 .. 74.1m, esg_18.jpg)
    const ch = podiumTop - gyE - 0.5;
    wallBox(wNorth, wNorth.len - 1.5, gyE + 0.35 + ch * 0.5, 2.9, ch, 0.20, C.charcoalTrim, 0, 0.10);
    wallBox(wNorth, wNorth.len - 1.5, podiumTop - 1.9, 2.4, 2.2, 0.07, C.glassCoolB, 6, 0.18);
    wallBox(wNorth, wNorth.len - 1.5, gyE + 1.65, 2.4, 2.1, 0.07, C.glassWarmB, 5, 0.18);
  }

  // =========================================================================
  // 3) EDGE 1 (EAST / SOUTH SALISBURY STREET, 52.6m — esg_18.jpg & esg_4.jpg)
  // =========================================================================
  const wEast = walls[1];
  // Upper 5 stories: NE proud rust-brown (0..11.8m), Central dark charcoal + gold bands (11.8..39.8m), SE proud rust-brown (39.8..52.6m)
  cladRustSection(wEast, 0.0, 11.8, 301, { extraTop: 0.62 });
  cladCharcoalSection(wEast, 11.8, 39.8, 401, { bayStep: 3.5 });
  cladRustSection(wEast, 39.8, wEast.len, 501, { extraTop: 0.45 });

  // 2-story wrap-around glass corner at NE corner (u = 0..2.6m)
  {
    const [gx, , gz] = wEast.pos(1.4, 0, 0.6);
    const gy = world.ground(gx, gz);
    const ch = podiumTop - gy - 0.5;
    wallBox(wEast, 1.4, gy + 0.35 + ch * 0.5, 2.7, ch, 0.20, C.charcoalTrim, 0, 0.10);
    wallBox(wEast, 1.4, podiumTop - 1.9, 2.2, 2.2, 0.07, C.glassCoolA, 6, 0.18);
    wallBox(wEast, 1.4, gy + 1.65, 2.2, 2.1, 0.07, C.glassWarmA, 5, 0.18);
  }

  // 4 Authentic 2-Story Walk-Up Townhomes with Black Steel Stoops, Stairs & Canopies (esg_4.jpg & esg_18.jpg)
  for (const tu of [7.0, 15.0, 22.8, 45.2]) {
    const [gx, , gz] = wEast.pos(tu, 0, 0.8);
    const gy = world.ground(gx, gz);
    const th = podiumTop - gy - 0.55;
    // Recessed 2-story dark-framed townhome opening + honey-cedar upper soffit accent (esg_4.jpg)
    wallBox(wEast, tu, gy + 0.30 + th * 0.5, 4.4, th, 0.20, C.charcoalDeep, 0, 0.08);
    wallBox(wEast, tu, podiumTop - 0.42, 4.4, 0.18, 0.34, C.cedarWood, 0, 0.16);
    // Upper triple-pane townhome window
    wallBox(wEast, tu, podiumTop - 1.95, 3.8, 2.35, 0.07, C.glassCoolB, 6, 0.16);
    for (const mu of [-1.2, 1.2]) {
      wallBox(wEast, tu + mu, podiumTop - 1.95, 0.09, 2.4, 0.10, C.charcoalTrim, 0, 0.20);
    }
    // Lower townhome entry door + sidelights + black cantilevered canopy
    wallBox(wEast, tu, gy + 1.70, 3.8, 2.25, 0.07, C.glassWarmA, 5, 0.16);
    wallBox(wEast, tu, gy + 3.05, 4.55, 0.16, 0.95, C.charcoalTrim, 0, 0.52);
    // Flanking narrow 2-story vertical dark spandrel window strips
    for (const su of [-3.1, 3.1]) {
      if (tu + su > 3.0 && tu + su < wEast.len - 1.2) {
        wallBox(wEast, tu + su, gy + 0.35 + th * 0.5, 1.15, th - 0.1, 0.14, C.charcoalTrim, 0, 0.08);
        wallBox(wEast, tu + su, podiumTop - 1.95, 0.96, 2.0, 0.06, C.glassCoolA, 6, 0.14);
        wallBox(wEast, tu + su, gy + 1.55, 0.96, 1.9, 0.06, C.glassCoolB, 6, 0.14);
      }
    }
    // Projecting black steel stoop landing, stairs & horizontal steel railings (esg_4.jpg)
    wallBox(wEast, tu, gy + 0.65, 3.9, 0.18, 1.35, C.charcoalTrim, 0, 0.85);
    wallBox(wEast, tu - 1.0, gy + 0.34, 1.45, 0.65, 1.55, C.charcoalDeep, 0, 1.85);
    wallBox(wEast, tu + 0.9, gy + 1.18, 2.0, 0.88, 0.07, C.charcoalTrim, 0, 1.50);
  }

  // Residents-Only Parking Garage Entry along South Salisbury St (u = 29.0 .. 38.5m, esg_4.jpg right)
  {
    const gu = 33.8;
    const [gx, , gz] = wEast.pos(gu, 0, 0.8);
    const gy = world.ground(gx, gz);
    const gh = podiumTop - gy - 0.5;
    wallBox(wEast, gu, gy + gh * 0.5, 7.6, gh, 0.24, C.charcoalDeep, 0, 0.08);
    // Dark overhead garage door (lower) + dark horizontal steel louver screen (mid) + 2nd-floor windows (upper)
    wallBox(wEast, gu, gy + 1.50, 6.8, 2.85, 0.14, C.charcoalTrim, 0, 0.14);
    for (let li = 0; li < 4; li++) {
      wallBox(wEast, gu, gy + 3.10 + li * 0.22, 7.0, 0.10, 0.22, C.charcoalTrim, 0, 0.22);
    }
    for (const wu of [-2.1, 0, 2.1]) {
      wallBox(wEast, gu + wu, podiumTop - 1.55, 1.45, 1.95, 0.07, C.glassCoolA, 6, 0.18);
    }
  }

  // =========================================================================
  // 4) INNER COURTYARD FACADES (EDGES 3, 4, 5, 6 — esg_29.jpg & esg_26.jpg)
  // =========================================================================
  for (const idx of [3, 4, 6]) {
    const wf = walls[idx];
    // 5 upper stories of dark charcoal lap siding with continuous signature golden-yellow horizontal floor bands
    cladCharcoalSection(wf, 0.2, wf.len - 0.2, 600 + idx * 50, { boldBaseGold: true, bayStep: 3.45 });
    // Ground-floor light tan brick lobby/courtyard openings
    const bays = Math.max(2, Math.round(wf.len / 4.2));
    const step = (wf.len - 1.2) / bays;
    for (let i = 0; i < bays; i++) {
      const u = 0.6 + (i + 0.5) * step;
      const wy = deckY + (podiumTop - deckY) * 0.50;
      const wh = Math.max(2.2, podiumTop - deckY - 0.8);
      wallBox(wf, u, wy, step * 0.56, wh, 0.14, C.charcoalTrim, 0, 0.08);
      wallBox(wf, u, wy, step * 0.50, wh - 0.18, 0.06, i % 2 === 0 ? C.glassWarmA : C.glassCoolA, i % 2 === 0 ? 5 : 6, 0.14);
      // Small black-railed ground-floor courtyard patio balconies on East & West wings (esg_26.jpg)
      if ((idx === 3 || idx === 6) && i % 2 === 1) {
        wallBox(wf, u, deckY + 0.14, step * 0.68, 0.18, 1.35, C.concreteLight, 4, 0.72);
        wallBox(wf, u, deckY + 0.72, step * 0.68, 0.96, 0.07, C.charcoalTrim, 0, 1.36);
      }
    }
  }
  // Small NW courtyard bevel edge (5 -> 6)
  cladCharcoalSection(walls[5], 0, walls[5].len, 690, { bayStep: 2.5 });

  // =========================================================================
  // 5) WEST & SOUTH OUTER FACADES (EDGES 2, 7, 8, 9, 10)
  // =========================================================================
  // Edge 10 (NW corner return beside Crossing At Chauncey Hill, right side of esg_31.jpg): wraps charcoal + gold bands!
  cladCharcoalSection(walls[10], 0.0, walls[10].len, 710, { boldBaseGold: true, bayStep: 3.6 });
  // Warm vertical wood-slat service screen along NW ground corner (esg_31.jpg right!)
  wallBox(walls[10], walls[10].len - 3.6, nwGround + 2.0, 6.8, 3.8, 0.24, C.cedarDeep, 0, 0.14);

  // Edge 2 (East wing South end), Edge 7 (West wing South end), Edge 8 (West wing West wall), Edge 9 (West recess)
  cladRustSection(walls[2], 0.0, walls[2].len, 750, { extraTop: 0.45 });
  cladCharcoalSection(walls[7], 0.0, walls[7].len, 790, { boldBaseGold: true, bayStep: 3.6 });
  cladCharcoalSection(walls[8], 0.0, walls[8].len * 0.52, 830, { boldBaseGold: true, bayStep: 3.6 });
  cladRustSection(walls[8], walls[8].len * 0.52, walls[8].len, 870, { extraTop: 0.35 });
  cladCharcoalSection(walls[9], 0.0, walls[9].len, 910, { boldBaseGold: true, bayStep: 3.7 });

  // Ground-floor windows on south & west outer walls so zero faces look blank
  for (const idx of [2, 7, 8, 9]) {
    const wf = walls[idx];
    const bays = Math.max(2, Math.round(wf.len / 4.8));
    const step = (wf.len - 1.4) / bays;
    for (let i = 0; i < bays; i++) {
      const u = 0.7 + (i + 0.5) * step;
      const [gx, , gz] = wf.pos(u, 0, 0.5);
      const gy = world.ground(gx, gz);
      const gh = Math.max(2.1, podiumTop - gy - 0.85);
      addWindow(wf, u, gy + 0.45 + gh * 0.48, Math.min(step * 0.52, 1.9), Math.min(gh * 0.72, 2.3), 950 + idx * 17 + i * 7, 0.08, false);
    }
  }

  // =========================================================================
  // 6) ROOFTOP PENTHOUSES & COMPACT HVAC CLUSTERS (exact 2025 aerial layout!)
  // =========================================================================
  const woodYaw = wNorth.yaw;
  // NW stair/elevator penthouse (574.6, 785.8) & SE penthouse (599.2, 845.2)
  wBox(7.2, 3.1, 4.6, 574.6, roofY + 1.55, 785.8, C.charcoal, 2, woodYaw);
  wBox(7.5, 0.18, 4.9, 574.6, roofY + 3.16, 785.8, C.charcoalTrim, 0, woodYaw);
  wBox(4.8, 3.1, 6.8, 599.2, roofY + 1.55, 845.2, C.charcoal, 2, walls[1].yaw);
  wBox(5.1, 0.18, 7.1, 599.2, roofY + 3.16, 845.2, C.charcoalTrim, 0, walls[1].yaw);
  // Grouped rooftop HVAC condenser pads (lean single boxes per cluster)
  for (const [hx, hz, hw, hd, hyaw] of [
    [567.5, 779.0, 5.2, 2.6, woodYaw],
    [590.5, 796.0, 6.4, 2.8, woodYaw],
    [611.0, 813.0, 5.6, 2.8, woodYaw],
    [560.5, 809.0, 5.4, 2.6, woodYaw],
    [597.5, 833.0, 4.8, 2.6, walls[1].yaw],
  ]) {
    wBox(hw, 1.05, hd, hx, roofY + 0.62, hz, C.hvacGray, 0, hyaw);
  }

  // =========================================================================
  // 7) SOUTH U-SHAPED RESORT POOL COURTYARD SHELL (esg_26.jpg, esg_29.jpg, esg_15.jpg)
  // =========================================================================
  // Courtyard basis aligned with the inner U-pocket (origin near courtyard center)
  const courtRing = [
    ring[7], // SW corner (558.2, 825.9)
    ring[6], // NW bevel (580.6, 800.4)
    ring[5], // NW inner (582.8, 798.8)
    ring[4], // NE inner (601.4, 814.4)
    ring[3], // SE corner (584.5, 849.2)
  ];
  // Solid retaining base + cream concrete pool deck slab
  wSlab(courtRing, baseBottom, deckY - baseBottom, C.concrete, 4);

  // Sleek dark charcoal horizontal-slat privacy fence along the South courtyard opening (7 -> 3)
  const wSouthOpen = makeWallFrame(ring[7], ring[3], -1);
  wallBox(wSouthOpen, wSouthOpen.len * 0.5, deckY + 0.15, wSouthOpen.len, 0.30, 0.34, C.concreteLight, 4, 0);
  for (let fi = 0; fi < 4; fi++) {
    wallBox(wSouthOpen, wSouthOpen.len * 0.5, deckY + 0.48 + fi * 0.38, wSouthOpen.len - 0.2, 0.18, 0.10, C.charcoalTrim, 0, 0);
  }
  for (let fu = 0.5; fu < wSouthOpen.len; fu += 3.2) {
    wallBox(wSouthOpen, fu, deckY + 0.95, 0.14, 1.85, 0.16, C.charcoalTrim, 0, 0);
  }

  // Local courtyard coordinate helper (aligned to Wood St angle, centered inside pool terrace)
  const cOriginX = 583.4;
  const cOriginZ = 821.6;
  const cosC = wNorth.tx, sinC = wNorth.tz; // +u goes SE along Wood St, +v goes SW toward south alley
  const cPos = (u, v) => [cOriginX + u * cosC - v * sinC, cOriginZ + u * sinC + v * cosC];
  const cBox = (builder, u, v, y, w, h, d, color, finish = 0) => {
    const [wx, wz] = cPos(u, v);
    builder.box(w, h, d, wx - cx, y - building.y, wz - cz, color, finish, woodYaw);
  };

  // Resort Swimming Pool (turquoise heated pool + sun-shelf + attached bubbling hot tub, esg_26.jpg)
  cBox(b, -1.5, 4.4, deckY + 0.12, 12.2, 0.24, 6.2, C.concreteLight, 4); // raised white pool coping
  cBox(b, -1.5, 4.4, deckY + 0.22, 11.2, 0.08, 5.2, C.poolWater, 6); // main turquoise pool water
  cBox(b, 4.9, 6.2, deckY + 0.16, 3.6, 0.32, 3.4, C.concreteLight, 4); // hot tub coping
  cBox(b, 4.9, 6.2, deckY + 0.30, 2.9, 0.08, 2.7, C.poolWater, 6); // bubbling hot tub water

  // Synthetic Green Turf Social Lawn in the north/inner courtyard pocket (esg_26.jpg)
  cBox(b, 0.2, -5.6, deckY + 0.08, 9.8, 0.16, 8.2, C.turfGreen, 0);

  // Two Dark-Steel Courtyard Shade Cabanas / Pergolas (SW & SE pool lounge, esg_26.jpg)
  for (const [cu, cv, cw, cd] of [
    [4.2, 10.6, 7.6, 3.2],  // South lounge pergola behind pool
    [-8.6, -2.5, 5.2, 4.8], // West side metal-roof shade pavilion
  ]) {
    cBox(b, cu, cv, deckY + 2.95, cw, 0.22, cd, C.charcoalDeep, 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      cBox(b, cu + sx * (cw * 0.45), cv + sz * (cd * 0.42), deckY + 1.48, 0.18, 2.95, 0.18, C.charcoalTrim, 0);
    }
  }

  // Outdoor Jumbotron Steel Frame on the South Fence facing the pool (esg_26.jpg & esg_15.jpg)
  cBox(b, -4.4, 10.8, deckY + 3.05, 5.4, 3.05, 0.42, C.charcoalTrim, 0);
  cBox(b, -6.4, 10.8, deckY + 0.95, 0.22, 1.9, 0.22, C.charcoalTrim, 0);
  cBox(b, -2.4, 10.8, deckY + 0.95, 0.22, 1.9, 0.22, C.charcoalTrim, 0);

  // Finish merged shell mesh (1 draw call)
  const shellMesh = b.finish('EVER West Lafayette');
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;

  // =========================================================================
  // 8) COURTYARD DETAIL MESH (TIGHTLY DISTANCE-CULLED — 1 DRAW CALL)
  // =========================================================================
  const dB = landmarkBuilder(detailGroup, building, material);

  // Checkerboard dark-gray patio paver accents around pool deck
  for (let pu = -9; pu <= 9; pu += 3.0) {
    for (let pv = -1; pv <= 9; pv += 3.0) {
      if (pu > -7.5 && pu < 6.8 && pv > 1.0 && pv < 8.4) continue; // skip inside pool/hot tub
      if ((Math.round(pu + pv) & 1) === 0) {
        cBox(dB, pu, pv, deckY + 0.04, 1.45, 0.06, 1.45, C.paverDark, 4);
      }
    }
  }
  // 3 White submerged sun-shelf chaise loungers inside the shallow pool shelf
  for (let li = 0; li < 3; li++) {
    cBox(dB, 2.4, 2.9 + li * 1.45, deckY + 0.34, 1.75, 0.16, 0.72, C.loungerWhite, 0);
  }
  // 7 Iconic Scalloped Mint-Green Tiered Resort Umbrellas + Striped Loungers (esg_29.jpg & esg_26.jpg)
  const umbrellas = [
    [-8.4, 2.2], [-8.4, 5.8], [-8.4, 9.0],
    [8.2, 2.4], [8.2, 6.0],
    [-2.0, -0.2], [2.4, -0.2],
  ];
  for (const [uu, uv] of umbrellas) {
    const [wx, wz] = cPos(uu, uv);
    const lx = wx - cx, lz = wz - cz, ly = deckY - building.y;
    // Aluminum umbrella pole
    dB.box(0.08, 2.55, 0.08, lx, ly + 1.28, lz, C.concreteLight, 0, woodYaw);
    // Main mint-green square/octagonal tiered canopy + top vent cap
    const lowerCone = new T.ConeGeometry(1.75, 0.55, 6).translate(lx, ly + 2.48, lz);
    const upperCone = new T.ConeGeometry(0.78, 0.28, 6).translate(lx, ly + 2.74, lz);
    dB.add(lowerCone, C.umbrellaMint, 0);
    dB.add(upperCone, C.umbrellaMintTop, 0);
    // Paired black-and-white resort lounger beneath each umbrella
    cBox(dB, uu + 0.15, uv + 0.45, deckY + 0.34, 1.85, 0.18, 0.72, C.loungerWhite, 0);
    cBox(dB, uu + 0.15, uv + 0.45, deckY + 0.44, 1.65, 0.05, 0.56, C.loungerStripe, 0);
  }
  // Turf social lawn ping-pong table + dark planter boxes + bistro string-light posts (esg_15.jpg)
  cBox(dB, 0.2, -5.8, deckY + 0.82, 2.74, 0.10, 1.52, C.charcoalDeep, 0);
  cBox(dB, 0.2, -5.8, deckY + 0.94, 0.06, 0.18, 1.54, C.loungerWhite, 0);
  cBox(dB, 0.2, -5.8, deckY + 0.42, 1.6, 0.72, 0.9, C.cedarWood, 0);
  for (const [bu, bv] of [[-4.8, -5.8], [5.2, -5.8], [0.2, -1.6]]) {
    cBox(dB, bu, bv, deckY + 0.45, 2.4, 0.72, 0.85, C.charcoalDeep, 0);
    cBox(dB, bu, bv, deckY + 0.95, 2.1, 0.36, 0.65, C.foliage, 0);
  }
  const detailMesh = dB.finish('EVER courtyard amenities');
  detailMesh.castShadow = false;
  detailMesh.receiveShadow = true;

  // =========================================================================
  // 9) SHARED SIGNAGE & JUMBOTRON ATLAS MESH (1 DRAW CALL)
  // =========================================================================
  const signMap = createSignAtlas();
  if (signMap) {
    const signParts = [];
    // Main illuminated lowercase "ever" sign centered on the cedar fascia above the NW Wood St entrance
    addAtlasQuad(
      signParts,
      3.55, 1.12,
      wNorth.pos(3.8, portalTop - 0.84, 2.13),
      wNorth.facing,
      0.04, 0.02, 0.96, 0.30
    );
    // Crisp white "147" address numerals on the left lobby transom glass (esg_1.jpg)
    addAtlasQuad(
      signParts,
      0.86, 0.42,
      wNorth.pos(10.0, portalTop - 1.15, 0.32),
      wNorth.facing,
      0.04, 0.33, 0.46, 0.54
    );
    // Circular brown-and-white "P" parking garage blade sign on Salisbury St (esg_18.jpg)
    const pPos = wEast.pos(29.8, podiumTop - 1.45, 0.75);
    addAtlasQuad(signParts, 0.78, 0.78, pPos, wEast.facing, 0.54, 0.32, 0.96, 0.55);
    addAtlasQuad(signParts, 0.78, 0.78, pPos, wEast.facing + Math.PI, 0.54, 0.32, 0.96, 0.55);
    // Courtyard Jumbotron glowing display face (facing north toward the pool & building)
    const [jx, jz] = cPos(-4.4, 10.54);
    addAtlasQuad(
      signParts,
      4.95, 2.65,
      [jx, deckY + 3.05, jz],
      wNorth.facing,
      0.02, 0.58, 0.98, 0.98
    );

    const signGeo = mergeGeometries(signParts);
    signParts.forEach(g => g.dispose());
    const signMat = new T.MeshBasicMaterial({
      map: signMap,
      transparent: true,
      alphaTest: 0.12,
      toneMapped: false,
    });
    const signMesh = new T.Mesh(signGeo, signMat);
    signMesh.name = 'EVER West Lafayette signs';
    signMesh.matrixAutoUpdate = false;
    signMesh.updateMatrix();
    signGroup.add(signMesh);
  }

  scene.add(shellGroup);
  scene.add(detailGroup);
  scene.add(signGroup);

  // Distance culling: +0 tris / +0 draw calls at Engineering Fountain, Bell Tower, WALC, PMU, Mackey, CoRec, Neon Cactus!
  let lastVisShell = null;
  let lastVisDetail = null;
  let lastVisSign = null;
  return function updateEver(camera, tier = 1) {
    if (!camera) return;
    const dx = camera.position.x - EVER_CX;
    const dz = camera.position.z - EVER_CZ;
    const d2 = dx * dx + dz * dz;
    const shellR = tier <= 0 ? 300 : tier === 1 ? 350 : 450;
    const detailR = tier <= 0 ? 165 : tier === 1 ? 215 : 340;
    const signR = tier <= 0 ? 200 : tier === 1 ? 260 : 420;
    const vs = d2 <= shellR * shellR;
    const vd = d2 <= detailR * detailR;
    const vg = d2 <= signR * signR;
    if (vs !== lastVisShell) { shellGroup.visible = vs; lastVisShell = vs; }
    if (vd !== lastVisDetail) { detailGroup.visible = vd; lastVisDetail = vd; }
    if (vg !== lastVisSign) { signGroup.visible = vg; lastVisSign = vg; }
  };
}
