import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Authentic renovated Potter Engineering Center Quad & Engineering/Polytechnic Gateway Plaza
// (bounded by A.A. Potter Engineering Center [117147170], Brown Lab of Chemistry [117146480],
// Wilmeth Active Learning Center [508846031], and Dudley & Lambertus Hall [860822250]).
//
// Calibrated directly to Esri high-res ortho aerials & Rundell Ernstberger Associates (REA)
// Centennial Mall / Potter Quad / Gateway Plaza landscape architecture:
//  1. South Raised Lawn Embankments & Retaining Seat Walls (z = 174..191, x = 87..158):
//     - Center-South sculpted raised turf embankment (+1.05m) with diagonal Gateway edge,
//       split-face Indiana limestone retaining/seat walls, cantilevered stone caps & cedar benches.
//     - West-South raised lawn terrace (+0.55m) with limestone retaining curbs, corner plinths,
//       and 7 manicured boxwood hedges along the WALC east walkway.
//  2. East Gateway Faceted/Zig-Zag Stepped Amphitheater & Raised Embankments (x = 163..207, z = 179..191):
//     - Signature angular sawtooth concrete/limestone retaining walls fronting Dudley & Lambertus Hall,
//       3 broad stepped terrace tiers with integrated cedar bench seating, and flanking raised turf wedges.
//  3. 4-Bay Central Potter Quad Raised Indiana-Limestone Planter & Seat-Wall Spine (z = 164.5..169.4):
//     - Split-face limestone seat walls, thick cantilevered coping caps, paired north/south cedar-slat
//       benches, dark mulch beds, ornamental grasses & golden perennials framing existing OSM trees,
//       plus the matching North Gateway twin raised planter (x = 143.4..157.4, z = 156.8..160.0).
//  4. Potter South Facade Raised Embankments & Curved Amphitheater Wall (z = 147..159.4):
//     - Potter SW sloped woodland/turf embankment (+1.15m) with continuous limestone retaining wall.
//     - Potter Center-South raised limestone courtyard planter terrace with perimeter boxwood hedges.
//     - Potter SE sweeping curved semicircular limestone retaining & seat wall wrapping the brick drum.
//     - Potter East raised green lawn embankment (+0.72m) flanking the Gateway north-south bike path.
//  5. Warm tan/terracotta brick Gateway Plaza paver apron (x = 136..209, z = 151..179).
//
// Budget: 3 merged draw calls total (sculpted grass embankments + stone/hardscape shell + greenery/benches detail),
// 0 new textures, distance-culled around (145, 170) at 320m -> +0 draw calls at 210 W Wood St & PMU!

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function hash(x, z, s = 1) {
  return ((Math.imul(Math.round(x * 131) ^ (Math.round(z * 73) << 7) ^ s, 1597334677) >>> 0) % 8191) / 8190;
}

// Center-south embankment north edge follows z=174.4 to x=136.0, then angles SE to (157.8, 179.6)
function centerSouthZ0(x) {
  if (x <= 136.0) return 174.4;
  const t = clamp((x - 136.0) / (157.8 - 136.0), 0, 1);
  return 174.4 + t * 5.2;
}

function centerSouthZ1(x) {
  const t = clamp((x - 113.2) / (157.8 - 113.2), 0, 1);
  return 191.0 - t * 1.4;
}

// East faceted Gateway amphitheater diagonal step boundary (zig-zag retaining ridge)
function eastFacetSplitZ(x) {
  if (x < 176.0) {
    const t = clamp((x - 163.0) / 13.0, 0, 1);
    return 184.8 + t * 1.4;
  }
  if (x < 192.0) {
    const t = clamp((x - 176.0) / 16.0, 0, 1);
    return 186.2 - t * 3.8;
  }
  const t = clamp((x - 192.0) / 14.5, 0, 1);
  return 182.4 + t * 2.2;
}

// Potter SE curved semicircular retaining wall centered on Potter's cylindrical brick stair tower
const DRUM_CX = 136.6;
const DRUM_CZ = 149.2;
const ARC_R0 = 6.6;
const ARC_R1 = 9.5;

// 5 raised limestone planter boxes (lifts OSM trees cleanly onto the mulch bed + walkable step-up)
const PLANTER_BEDS = [
  { x0: 86.8, x1: 105.6, z0: 164.6, z1: 169.2, h: 0.56, benches: [89.4, 93.4, 99.6, 103.2], style: 'perennial' },
  { x0: 115.6, x1: 129.0, z0: 164.6, z1: 169.2, h: 0.56, benches: [118.2, 126.2], style: 'perennial' },
  { x0: 138.2, x1: 143.4, z0: 164.5, z1: 169.5, h: 0.62, benches: [], style: 'evergreen' },
  { x0: 144.4, x1: 157.4, z0: 165.0, z1: 169.4, h: 0.56, benches: [148.0, 153.8], style: 'autumn' },
  { x0: 143.4, x1: 157.4, z0: 156.8, z1: 160.0, h: 0.56, benches: [147.8, 153.4], style: 'perennial' },
];

function evalCenterSouthBerm(x, z) {
  if (x < 113.2 || x > 157.8) return 0;
  const z0 = centerSouthZ0(x);
  const z1 = centerSouthZ1(x);
  if (z < z0 || z > z1) return 0;
  const u = (x - 113.2) / (157.8 - 113.2);
  const v = (z - z0) / Math.max(0.5, z1 - z0);
  // Broad flat-crowned architectural turf mound rising from crisp 0.48m retaining walls up to 1.24m
  const sx = smoothstep(0, 0.16, u) * smoothstep(1, 0.84, u);
  const sz = smoothstep(0, 0.22, v) * smoothstep(1, 0.78, v);
  const ridge = 0.48 + 0.74 * (0.28 + 0.72 * sx * sz);
  // Subtle gentle rise toward the east/center amphitheater crest
  const eastAccent = 1 + 0.08 * Math.sin(u * Math.PI);
  return ridge * eastAccent;
}

function evalWestSouthLawn(x, z) {
  if (x < 87.2 || x > 106.2 || z < 174.4 || z > 189.6) return 0;
  const u = (x - 87.2) / (106.2 - 87.2);
  const v = (z - 174.4) / (189.6 - 174.4);
  const crown = smoothstep(0, 0.22, u) * smoothstep(1, 0.78, u) * smoothstep(0, 0.22, v) * smoothstep(1, 0.78, v);
  return 0.24 + 0.34 * crown;
}

function evalEastGatewayEmbankment(x, z) {
  if (x < 163.0 || x > 206.5 || z < 179.6 || z > 190.8) return 0;
  const split = eastFacetSplitZ(x);
  const u = (x - 163.0) / (206.5 - 163.0);
  const endFade = smoothstep(0, 0.06, u) * smoothstep(1, 0.94, u);
  if (z <= split) {
    // Upper sloped turf embankment backing the zig-zag retaining wall (rises up toward Gateway Plaza)
    const t = clamp((split - z) / Math.max(0.6, split - 179.6), 0, 1);
    return (0.62 + 0.56 * smoothstep(0, 0.85, t)) * (0.72 + 0.28 * endFade);
  }
  // Lower stepped amphitheater terrace stepping cleanly down to Central Drive sidewalk
  const t = clamp((190.8 - z) / Math.max(0.6, 190.8 - split), 0, 1);
  const stepTier = Math.floor(t * 3) / 3;
  const smooth = t * 0.35 + stepTier * 0.65;
  return (0.14 + 0.50 * smooth) * (0.76 + 0.24 * endFade);
}

function evalPotterSwBerm(x, z) {
  // Wraps Potter's SW corner (x=87.4..111.8, z=148.0..159.3 plus west strip x=87.4..92.2 up to z=134)
  if (x < 87.4 || x > 111.8 || z < 134.0 || z > 159.3) return 0;
  if (z < 151.0 && x > 92.2) return 0; // Inside Potter building footprint
  if (z >= 151.0) {
    const v = clamp((159.3 - z) / (159.3 - 151.0), 0, 1);
    const u = (x - 87.4) / (111.8 - 87.4);
    const edge = smoothstep(0, 0.14, u) * smoothstep(1, 0.86, u);
    return 0.42 + 0.72 * smoothstep(0, 0.88, v) * (0.62 + 0.38 * edge);
  }
  // West woodland embankment strip beside Potter's west brick wing
  const u = clamp((x - 87.4) / (92.2 - 87.4), 0, 1);
  const v = smoothstep(134.0, 138.0, z);
  return (0.34 + 0.58 * smoothstep(0, 0.85, u)) * v;
}

function evalPotterCenterTerrace(x, z) {
  if (x < 115.0 || x > 125.6 || z < 151.6 || z > 158.8) return 0;
  return 0.64;
}

function evalPotterSeArcBerm(x, z) {
  if (x < 130.6 || x > 144.2 || z < 151.5 || z > 159.4) return 0;
  const dx = x - DRUM_CX, dz = z - DRUM_CZ;
  const r = Math.hypot(dx, dz);
  if (r < ARC_R0 || r > ARC_R1) return 0;
  const ang = Math.atan2(dz, dx); // South = +PI/2, East = 0
  if (ang < 0.34 || ang > 2.38) return 0;
  const t = clamp((ARC_R1 - r) / (ARC_R1 - ARC_R0), 0, 1);
  const endFade = smoothstep(0.34, 0.56, ang) * smoothstep(2.38, 2.16, ang);
  return (0.38 + 0.46 * smoothstep(0, 0.85, t)) * (0.68 + 0.32 * endFade);
}

function evalPotterEastBerm(x, z) {
  if (x < 145.4 || x > 157.8 || z < 118.0 || z > 149.2) return 0;
  const u = clamp((157.8 - x) / (157.8 - 145.4), 0, 1);
  const v = smoothstep(118.0, 122.0, z) * smoothstep(149.2, 145.5, z);
  return (0.20 + 0.52 * smoothstep(0, 0.82, u)) * (0.55 + 0.45 * v);
}

// Walkable elevation lift integrated into world.ground(x, z) so players, NPCs, & OSM trees sit cleanly
// on the renovated embankments, stepped Gateway terraces, and raised limestone planters.
export function potterPlazaLift(x, z) {
  if (x < 86.5 || x > 207.0 || z < 117.5 || z > 191.5) return 0;

  let h = 0;
  if (z >= 174.0) {
    h = evalCenterSouthBerm(x, z);
    if (h > 0) return h;
    h = evalWestSouthLawn(x, z);
    if (h > 0) return h;
    h = evalEastGatewayEmbankment(x, z);
    if (h > 0) return h;
    return 0;
  }

  // Raised central limestone planters
  if (z >= 156.5 && z <= 169.8) {
    for (let i = 0; i < PLANTER_BEDS.length; i++) {
      const b = PLANTER_BEDS[i];
      if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return b.h - 0.12;
    }
  }

  // Potter south facade embankments, terrace, curved arc & east lawn
  h = evalPotterSwBerm(x, z);
  if (h > 0) return h;
  h = evalPotterCenterTerrace(x, z);
  if (h > 0) return h;
  h = evalPotterSeArcBerm(x, z);
  if (h > 0) return h;
  h = evalPotterEastBerm(x, z);
  return h;
}

// Material palette harmonized with REA Centennial Mall / Potter Quad / Dudley & Lambertus Hall
const limestone = '#cfc5b3';
const limestoneSplit = '#b8ad99';
const limestoneCap = '#dfd6c6';
const limestoneDark = '#8f8676';
const concreteDeck = '#c4beb2';
const concreteStep = '#b7b1a5';
const concreteCap = '#d6d0c4';
const brickGateway = '#a97b60';
const brickBorder = '#8d654d';
const cedarWood = '#9c6b43';
const cedarDark = '#784e2e';
const mulch = '#46372c';
const darkSteel = '#23282e';

const greens = ['#3c5f37', '#4b7040', '#587c47', '#305033'];
const hedgeGreen = '#2b4a2f';
const autumnShrub = '#854634';
const goldFlowers = ['#e3b938', '#d7a22b', '#ecc954'];

function buildEmbankmentGrid(segU, segV, sampleXZ, evalLift, baseGround, opts = {}) {
  const cols = segU + 1, rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const baseGrass = new T.Color(opts.baseColor || '#465d3d');
  const midGrass = new T.Color(opts.midColor || '#597248');
  const sunGrass = new T.Color(opts.sunColor || '#6c8455');
  const c = new T.Color();
  const peakNorm = opts.peakNorm || 1.1;

  for (let r = 0; r < rows; r++) {
    const tv = r / segV;
    for (let k = 0; k < cols; k++) {
      const tu = k / segU;
      const [wx, wz] = sampleXZ(tu, tv);
      const lift = evalLift(wx, wz, tu, tv);
      const by = baseGround(wx, wz);
      const onRim = r === 0 || r === segV || k === 0 || k === segU;
      const y = by + 0.28 + (onRim ? Math.max(-0.12, lift - 0.14) : lift);
      const idx = (r * cols + k) * 3;
      positions[idx] = wx;
      positions[idx + 1] = y;
      positions[idx + 2] = wz;

      const lush = clamp(lift / peakNorm, 0, 1);
      const wave = 0.06 * Math.sin(wx * 0.23 + wz * 0.19);
      c.copy(baseGrass)
        .lerp(midGrass, clamp(lush * 1.12 + wave, 0, 1))
        .lerp(sunGrass, clamp((lush - 0.42) * 1.05, 0, 0.72));
      if (onRim) c.multiplyScalar(0.87);
      c.toArray(colors, idx);
    }
  }

  const indices = [];
  for (let r = 0; r < segV; r++) {
    for (let k = 0; k < segU; k++) {
      const a = r * cols + k, b = a + 1, d = (r + 1) * cols + k, e = d + 1;
      indices.push(a, d, e, a, e, b);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  return nonIdx;
}

export function buildPotterPlaza(scene, world, material) {
  const origin = { x: 145.0, y: 0, z: 170.0 };
  const baseGround = world.baseGround || ((x, z) => world.ground(x, z) - potterPlazaLift(x, z));
  const lx = x => x - origin.x;
  const lz = z => z - origin.z;

  const shell = landmarkBuilder(scene, origin, material);
  const detail = landmarkBuilder(scene, origin, material);

  const foliageGeo = new T.IcosahedronGeometry(1, 1);
  const bloomGeo = new T.DodecahedronGeometry(1, 0);

  function addBox(target, w, h, d, x, y, z, color, finish = 3, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(lx(x), y, lz(z));
    target.add(g, color, finish);
  }

  function addShrub(x, y, z, rx, ry, rz, color, yaw = 0, small = false) {
    // Organic multi-tuft foliage cluster (avoids single faceted pyramid/diamond look)
    const tufts = small ? 2 : 3;
    for (let t = 0; t < tufts; t++) {
      const g = (t === 0 ? foliageGeo : bloomGeo).clone();
      const s = t === 0 ? 1.0 : (0.68 + hash(x + t, z, 31) * 0.24);
      g.scale(rx * s, ry * (t === 0 ? 0.92 : 0.78), rz * s);
      g.rotateY(yaw + t * 1.9);
      const ox = t === 0 ? 0 : Math.cos(yaw + t * 2.3) * rx * 0.42;
      const oz = t === 0 ? 0 : Math.sin(yaw + t * 2.3) * rz * 0.42;
      const oy = t === 0 ? 0 : -ry * 0.14;
      g.translate(lx(x + ox), y + oy, lz(z + oz));
      detail.add(g, color, 4);
    }
  }

  // Add a terrain-following split-face Indiana limestone retaining & seat wall segment between two points
  function addRetainingWall(x0, z0, x1, z1, h0 = 0.56, h1 = h0, thickness = 0.42, capOverhang = 0.08, seatCap = true) {
    const dx = x1 - x0, dz = z1 - z0;
    const totalLen = Math.hypot(dx, dz);
    if (totalLen < 0.2) return;
    const segs = Math.max(1, Math.round(totalLen / 4.2));
    const yaw = -Math.atan2(dz, dx);
    for (let i = 0; i < segs; i++) {
      const f0 = i / segs, f1 = (i + 1) / segs;
      const ax = x0 + dx * f0, az = z0 + dz * f0;
      const bx = x0 + dx * f1, bz = z0 + dz * f1;
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      const segLen = totalLen / segs + 0.06;
      const ya = baseGround(ax, az) + 0.28, yb = baseGround(bx, bz) + 0.28;
      const ym = (ya + yb) * 0.5;
      const hm = h0 + (h1 - h0) * (f0 + f1) * 0.5;
      const rz = Math.atan2(yb - ya, totalLen / segs);
      // Embedded footing + split-face stone wall body
      addBox(shell, segLen, hm + 0.16, thickness, mx, ym + (hm - 0.16) * 0.5, mz, limestoneSplit, 3, 0, yaw, rz);
      if (seatCap) {
        addBox(shell, segLen + 0.04, 0.11, thickness + capOverhang * 2, mx, ym + hm + 0.045, mz, limestoneCap, 3, 0, yaw, rz);
      }
    }
  }

  // Modern architectural cedar-slat bench mounted atop or alongside a limestone seat wall
  function addCedarBench(x, z, len, yaw = 0, topHeight = 0.56) {
    const y = baseGround(x, z) + 0.28 + topHeight;
    // Steel stanchion supports
    for (const s of [-0.36, 0.36]) {
      const sx = x + Math.cos(yaw) * (s * len);
      const sz = z - Math.sin(yaw) * (s * len);
      addBox(detail, 0.08, 0.10, 0.42, sx, y + 0.05, sz, darkSteel, 0, 0, yaw);
    }
    // 3 warm cedar seating slats
    for (const off of [-0.14, 0, 0.14]) {
      const ox = x + Math.sin(yaw) * off;
      const oz = z + Math.cos(yaw) * off;
      addBox(detail, len, 0.048, 0.11, ox, y + 0.115, oz, cedarWood, 4, 0, yaw);
    }
    // Subtle dark trim rails
    addBox(detail, len - 0.06, 0.03, 0.40, x, y + 0.085, z, cedarDark, 4, 0, yaw);
  }

  // =========================================================================
  // 1. MERGED SCULPTED GRASS EMBANKMENTS (1 draw call)
  // =========================================================================
  const grassParts = [];

  // 1a. Center-South Potter Quad Raised Turf Embankment (x=113.2..157.8, diagonal NE edge)
  grassParts.push(buildEmbankmentGrid(
    22, 10,
    (tu, tv) => {
      const x = 113.2 + tu * (157.8 - 113.2);
      const z0 = centerSouthZ0(x);
      const z1 = centerSouthZ1(x);
      return [x, z0 + tv * (z1 - z0)];
    },
    (wx, wz) => evalCenterSouthBerm(wx, wz),
    baseGround,
    { peakNorm: 1.08 }
  ));

  // 1b. West-South Raised Lawn Terrace (x=87.2..106.2, z=174.4..189.6)
  grassParts.push(buildEmbankmentGrid(
    10, 8,
    (tu, tv) => [87.2 + tu * (106.2 - 87.2), 174.4 + tv * (189.6 - 174.4)],
    (wx, wz) => evalWestSouthLawn(wx, wz),
    baseGround,
    { peakNorm: 0.65 }
  ));

  // 1c. East Gateway Upper Sloped Embankment Wedges behind the faceted amphitheater retaining wall
  grassParts.push(buildEmbankmentGrid(
    22, 6,
    (tu, tv) => {
      const x = 163.0 + tu * (206.5 - 163.0);
      const z0 = 179.6;
      const z1 = eastFacetSplitZ(x);
      return [x, z0 + tv * (z1 - z0)];
    },
    (wx, wz) => evalEastGatewayEmbankment(wx, wz),
    baseGround,
    { peakNorm: 1.15 }
  ));

  // 1d. Potter SW Raised Woodland/Turf Embankment (south strip + west corner wrap)
  grassParts.push(buildEmbankmentGrid(
    12, 6,
    (tu, tv) => [87.4 + tu * (111.8 - 87.4), 151.0 + tv * (159.3 - 151.0)],
    (wx, wz) => evalPotterSwBerm(wx, wz),
    baseGround,
    { baseColor: '#425638', midColor: '#526843', sunColor: '#61794e', peakNorm: 1.15 }
  ));
  grassParts.push(buildEmbankmentGrid(
    4, 8,
    (tu, tv) => [87.4 + tu * (92.2 - 87.4), 134.0 + tv * (151.2 - 134.0)],
    (wx, wz) => evalPotterSwBerm(wx, wz),
    baseGround,
    { baseColor: '#425638', midColor: '#526843', sunColor: '#61794e', peakNorm: 1.0 }
  ));

  // 1e. Potter SE Curved Semicircular Embankment Arc (wrapping Potter's cylindrical brick stair tower)
  grassParts.push(buildEmbankmentGrid(
    14, 5,
    (tu, tv) => {
      const ang = 0.36 + tu * (2.36 - 0.36);
      const r = ARC_R0 + tv * (ARC_R1 - ARC_R0);
      return [DRUM_CX + Math.cos(ang) * r, DRUM_CZ + Math.sin(ang) * r];
    },
    (wx, wz) => evalPotterSeArcBerm(wx, wz),
    baseGround,
    { peakNorm: 0.90 }
  ));

  // 1f. Potter East Raised Green Lawn Embankment (between Potter & Gateway N-S bike path)
  grassParts.push(buildEmbankmentGrid(
    6, 12,
    (tu, tv) => [145.4 + tu * (157.8 - 145.4), 118.0 + tv * (149.2 - 118.0)],
    (wx, wz) => evalPotterEastBerm(wx, wz),
    baseGround,
    { peakNorm: 0.80 }
  ));

  const grassGeo = mergeGeometries(grassParts);
  for (const g of grassParts) g.dispose();
  const grassMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    side: T.DoubleSide,
  });
  const grassMesh = new T.Mesh(grassGeo, grassMat);
  grassMesh.name = 'Potter Quad Raised Embankments';
  grassMesh.receiveShadow = true;
  grassMesh.castShadow = false;
  scene.add(grassMesh);

  // =========================================================================
  // 2. RETAINING SEAT WALLS AROUND SOUTH & WEST EMBANKMENTS
  // =========================================================================
  // Center-South Embankment perimeter limestone retaining/seat walls
  addRetainingWall(113.2, 174.4, 136.0, 174.4, 0.54, 0.56, 0.44, 0.08, true);
  addRetainingWall(136.0, 174.4, 157.8, 179.6, 0.56, 0.62, 0.44, 0.08, true);
  addRetainingWall(157.8, 179.6, 157.8, 189.6, 0.62, 0.56, 0.44, 0.08, true);
  addRetainingWall(113.2, 191.0, 157.8, 189.6, 0.52, 0.56, 0.44, 0.08, true);
  addRetainingWall(113.2, 174.4, 113.2, 191.0, 0.54, 0.52, 0.44, 0.08, true);

  // Built-in cedar bench strips facing Potter Quad promenade & Central Drive (visible in aerial)
  addCedarBench(124.5, 174.4, 4.2, 0, 0.56);
  addCedarBench(146.5, 176.9, 4.6, -Math.atan2(5.2, 21.8), 0.60);
  addCedarBench(131.5, 190.4, 5.4, 0.03, 0.55);

  // Ornamental grass & perennial border clusters tucked behind the retaining walls
  for (let i = 0; i < 9; i++) {
    const px = 115.5 + i * 4.9;
    const pz = centerSouthZ0(px) + 0.95;
    const py = baseGround(px, pz) + 0.28 + evalCenterSouthBerm(px, pz);
    addShrub(px, py + 0.22, pz, 0.56, 0.34, 0.50, i % 3 === 0 ? autumnShrub : greens[i % greens.length], i * 0.9, true);
    if (i % 2 === 0) addShrub(px + 0.24, py + 0.34, pz + 0.14, 0.24, 0.18, 0.24, goldFlowers[i % goldFlowers.length], i, true);
  }

  // West-South Raised Lawn Terrace limestone curbs, corner plinths & 7 manicured boxwood hedges
  addRetainingWall(87.2, 174.4, 106.2, 174.4, 0.28, 0.28, 0.26, 0.04, true);
  addRetainingWall(106.2, 174.4, 106.2, 189.6, 0.28, 0.34, 0.26, 0.04, true);
  addRetainingWall(87.2, 189.6, 106.2, 189.6, 0.38, 0.34, 0.30, 0.05, true);
  addRetainingWall(87.2, 174.4, 87.2, 189.6, 0.28, 0.38, 0.26, 0.04, true);
  for (const [cx, cz] of [[87.3, 189.5], [106.1, 189.5]]) {
    const cy = baseGround(cx, cz) + 0.28;
    addBox(shell, 0.64, 0.58, 0.64, cx, cy + 0.29, cz, limestone, 3);
    addBox(shell, 0.74, 0.10, 0.74, cx, cy + 0.62, cz, limestoneCap, 3);
  }
  // 7 crisp boxwood shrubs along WALC east walk (exact aerial row at x=88.2, z=175.6..185.8)
  for (let i = 0; i < 7; i++) {
    const hz = 175.6 + i * 1.70;
    const hx = 88.2;
    const hy = baseGround(hx, hz) + 0.28 + evalWestSouthLawn(hx, hz);
    addShrub(hx, hy + 0.38, hz, 0.52, 0.44, 0.56, hedgeGreen, i * 0.4, false);
  }

  // =========================================================================
  // 3. EAST GATEWAY FACETED / ZIG-ZAG STEPPED AMPHITHEATER EMBANKMENT
  //    Fronting Dudley & Lambertus Hall (x = 163.0..206.5, z = 179.6..190.8)
  // =========================================================================
  // Signature zig-zag angular retaining ridge wall separating upper green berm & stepped seating tiers
  addRetainingWall(163.0, 184.8, 176.0, 186.2, 0.74, 0.80, 0.46, 0.09, true);
  addRetainingWall(176.0, 186.2, 192.0, 182.4, 0.80, 0.88, 0.46, 0.09, true);
  addRetainingWall(192.0, 182.4, 206.5, 184.6, 0.88, 0.76, 0.46, 0.09, true);
  // North Plaza top retaining curb along Gateway brick plaza edge
  addRetainingWall(163.0, 179.6, 206.5, 179.6, 0.32, 0.32, 0.28, 0.04, true);

  // 3 broad concrete/limestone stepped amphitheater tiers built cleanly along each exact zig-zag facet
  const eastFacets = [
    [163.0, 176.0],
    [176.0, 192.0],
    [192.0, 206.5],
  ];
  for (let tier = 0; tier < 3; tier++) {
    const frac = (tier + 0.5) / 3;
    const stepH = 0.60 - tier * 0.19;
    for (const [xa, xb] of eastFacets) {
      const spA = eastFacetSplitZ(xa), spB = eastFacetSplitZ(xb);
      const za = spA + (190.6 - spA) * frac;
      const zb = spB + (190.6 - spB) * frac;
      const xm = (xa + xb) * 0.5, zm = (za + zb) * 0.5;
      const treadD = ((190.6 - (spA + spB) * 0.5) / 3) + 0.26;
      const yaw = -Math.atan2(zb - za, xb - xa);
      const len = Math.hypot(xb - xa, zb - za) + 0.22;
      const ya = baseGround(xa, za) + 0.28, yb = baseGround(xb, zb) + 0.28;
      const ym = (ya + yb) * 0.5;
      const rz = Math.atan2(yb - ya, len);
      addBox(shell, len, stepH + 0.16, treadD, xm, ym + (stepH - 0.16) * 0.5, zm, tier === 1 ? concreteDeck : concreteStep, 3, 0, yaw, rz);
      addBox(shell, len + 0.04, 0.06, treadD + 0.06, xm, ym + stepH + 0.02, zm, concreteCap, 3, 0, yaw, rz);
    }
  }
  // Integrated cedar bench strips on the faceted amphitheater seating wall
  addCedarBench(169.5, 185.5, 4.4, -Math.atan2(1.4, 13.0), 0.78);
  addCedarBench(184.0, 184.3, 5.2, -Math.atan2(-3.8, 16.0), 0.85);
  addCedarBench(199.0, 183.5, 4.6, -Math.atan2(2.2, 14.5), 0.82);

  // Native grass clusters nestled along the upper Gateway embankment wedge
  for (let i = 0; i < 8; i++) {
    const gx = 166.0 + i * 5.3;
    const gz = 180.8 + hash(gx, 181, 3) * 1.4;
    const gy = baseGround(gx, gz) + 0.28 + evalEastGatewayEmbankment(gx, gz);
    addShrub(gx, gy + 0.24, gz, 0.60, 0.38, 0.52, greens[i % greens.length], i * 1.1, true);
  }

  // =========================================================================
  // 4. 4-BAY CENTRAL POTTER QUAD RAISED LIMESTONE PLANTER & SEAT-WALL SPINE
  //    + NORTH GATEWAY TWIN PLANTER
  // =========================================================================
  for (const b of PLANTER_BEDS) {
    const cx = (b.x0 + b.x1) * 0.5;
    const cz = (b.z0 + b.z1) * 0.5;
    const w = b.x1 - b.x0;
    const d = b.z1 - b.z0;
    const ym = baseGround(cx, cz) + 0.28;

    // 4 crisp split-face Indiana limestone perimeter seat walls with overhanging coping caps
    addRetainingWall(b.x0, b.z0, b.x1, b.z0, b.h, b.h, 0.40, 0.08, true);
    addRetainingWall(b.x0, b.z1, b.x1, b.z1, b.h, b.h, 0.40, 0.08, true);
    addRetainingWall(b.x0, b.z0, b.x0, b.z1, b.h, b.h, 0.40, 0.08, true);
    addRetainingWall(b.x1, b.z0, b.x1, b.z1, b.h, b.h, 0.40, 0.08, true);

    // Raised dark mulch / topsoil fill inside the limestone retaining walls
    addBox(shell, w - 0.55, b.h - 0.06, d - 0.55, cx, ym + (b.h - 0.06) * 0.5, cz, mulch, 4);

    // Paired cedar-slat seating benches along the north & south limestone seat walls
    for (const bx of b.benches) {
      addCedarBench(bx, b.z0, 2.35, 0, b.h + 0.02);
      addCedarBench(bx, b.z1, 2.35, 0, b.h + 0.02);
    }

    // Lush ornamental grasses, evergreen shrubs & golden perennials inside each raised planter
    const count = Math.max(3, Math.min(8, Math.round(w / 2.2)));
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const px = b.x0 + 0.95 + f * Math.max(0.5, w - 1.9);
      const pz = cz + (hash(px, cz, 19) - 0.5) * Math.max(0.4, d - 1.7);
      const py = baseGround(px, pz) + 0.28 + b.h - 0.04;
      if (b.style === 'evergreen') {
        addShrub(px, py + 0.36, pz, 0.62, 0.50, 0.58, hedgeGreen, i * 0.8, false);
      } else {
        const col = b.style === 'autumn' && i % 2 === 0 ? autumnShrub : greens[i % greens.length];
        addShrub(px, py + 0.22, pz, 0.52, 0.34, 0.48, col, hash(px, pz, 7) * 3, true);
        if (i % 2 === 0) {
          addShrub(px + 0.16, py + 0.36, pz + 0.12, 0.24, 0.16, 0.24, goldFlowers[i % goldFlowers.length], i, true);
        }
      }
    }
  }

  // =========================================================================
  // 5. POTTER SOUTH FACADE EMBANKMENTS, COURTYARD TERRACE & CURVED AMPHITHEATER
  // =========================================================================
  // 5a. Potter SW Embankment limestone retaining/seat wall along north promenade & west walk
  addRetainingWall(87.4, 159.3, 111.8, 159.3, 0.56, 0.58, 0.42, 0.08, true);
  addRetainingWall(111.8, 151.0, 111.8, 159.3, 0.72, 0.58, 0.40, 0.07, true);
  addRetainingWall(87.4, 134.5, 87.4, 159.3, 0.38, 0.56, 0.38, 0.06, true);
  addCedarBench(99.5, 159.3, 4.0, 0, 0.58);
  for (let i = 0; i < 6; i++) {
    const px = 90.0 + i * 3.8;
    const pz = 156.5 + hash(px, 156, 5) * 1.4;
    const py = baseGround(px, pz) + 0.28 + evalPotterSwBerm(px, pz);
    addShrub(px, py + 0.32, pz, 0.62, 0.44, 0.56, i % 2 === 0 ? hedgeGreen : greens[1], i, false);
  }

  // 5b. Potter Center-South Raised Limestone Courtyard Planter Terrace (x=115.0..125.6, z=151.6..158.8)
  {
    const x0 = 115.0, x1 = 125.6, z0 = 151.6, z1 = 158.8;
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    const ym = baseGround(cx, cz) + 0.28;
    addRetainingWall(x0, z1, x1, z1, 0.68, 0.68, 0.44, 0.08, true);
    addRetainingWall(x0, z0, x0, z1, 0.68, 0.68, 0.42, 0.08, true);
    addRetainingWall(x1, z0, x1, z1, 0.68, 0.68, 0.42, 0.08, true);
    addRetainingWall(x0, z0, x1, z0, 0.68, 0.68, 0.42, 0.08, true);
    // Raised pale stone terrace platform + dark raised central planting/planter bed
    addBox(shell, x1 - x0 - 0.5, 0.64, z1 - z0 - 0.5, cx, ym + 0.32, cz, concreteDeck, 3);
    addBox(shell, 6.8, 0.24, 3.8, cx, ym + 0.74, cz - 0.4, limestoneSplit, 3);
    addBox(shell, 7.0, 0.08, 4.0, cx, ym + 0.88, cz - 0.4, limestoneCap, 3);
    addBox(shell, 6.2, 0.14, 3.2, cx, ym + 0.84, cz - 0.4, mulch, 4);
    addCedarBench(cx, z1, 3.8, 0, 0.70);
    // Crisp boxwood hedge perimeter framing the courtyard terrace
    for (let i = 0; i < 6; i++) {
      const hx = x0 + 1.0 + i * 1.72;
      addShrub(hx, ym + 0.94, z1 - 0.85, 0.54, 0.42, 0.50, hedgeGreen, i * 0.5, false);
    }
    for (let i = 0; i < 4; i++) {
      const px = cx - 2.2 + i * 1.48;
      addShrub(px, ym + 1.12, cz - 0.4, 0.56, 0.38, 0.52, greens[i % greens.length], i * 0.7, true);
    }
  }

  // 5c. Potter SE Sweeping Curved Semicircular Retaining Wall & Stepped Arc
  {
    const segs = 10;
    const a0 = 0.36, a1 = 2.36;
    for (let i = 0; i < segs; i++) {
      const ang0 = a0 + (a1 - a0) * (i / segs);
      const ang1 = a0 + (a1 - a0) * ((i + 1) / segs);
      // Outer sweeping limestone seat wall (r = ARC_R1)
      addRetainingWall(
        DRUM_CX + Math.cos(ang0) * ARC_R1, DRUM_CZ + Math.sin(ang0) * ARC_R1,
        DRUM_CX + Math.cos(ang1) * ARC_R1, DRUM_CZ + Math.sin(ang1) * ARC_R1,
        0.54, 0.54, 0.42, 0.08, true
      );
      // Inner curved upper retaining ledge (r = ARC_R0)
      addRetainingWall(
        DRUM_CX + Math.cos(ang0) * ARC_R0, DRUM_CZ + Math.sin(ang0) * ARC_R0,
        DRUM_CX + Math.cos(ang1) * ARC_R0, DRUM_CZ + Math.sin(ang1) * ARC_R0,
        0.84, 0.84, 0.36, 0.07, true
      );
    }
    // Ornamental grasses along the curved arc
    for (let i = 0; i < 6; i++) {
      const ang = 0.52 + (i / 5) * (2.20 - 0.52);
      const r = (ARC_R0 + ARC_R1) * 0.5;
      const px = DRUM_CX + Math.cos(ang) * r;
      const pz = DRUM_CZ + Math.sin(ang) * r;
      const py = baseGround(px, pz) + 0.28 + evalPotterSeArcBerm(px, pz);
      addShrub(px, py + 0.22, pz, 0.48, 0.32, 0.48, i % 2 === 0 ? greens[1] : autumnShrub, ang, true);
    }
  }

  // 5d. Potter East Raised Lawn Embankment curb along Gateway N-S bike path
  addRetainingWall(157.8, 118.5, 157.8, 149.0, 0.30, 0.34, 0.28, 0.05, true);
  addRetainingWall(145.4, 149.0, 157.8, 149.0, 0.42, 0.34, 0.28, 0.05, true);

  // =========================================================================
  // 6. GATEWAY PLAZA WARM TAN/TERRACOTTA BRICK PAVER APRON (x = 138..209)
  //    4m-subdivided X/Z terrain-draped quads at baseGround + 0.285 (zero floating slabs, zero cycleway Z-fighting)
  // =========================================================================
  function addDrapedQuad(x0, x1, z0, z1, yOff, color, finish = 3, step = 4) {
    if (x1 <= x0 + 0.01 || z1 <= z0 + 0.01) return;
    const cols = Math.max(1, Math.ceil((x1 - x0) / step));
    const rows = Math.max(1, Math.ceil((z1 - z0) / step));
    const pos = new Float32Array((cols + 1) * (rows + 1) * 3);
    for (let r = 0; r <= rows; r++) {
      const wz = z0 + ((z1 - z0) * r) / rows;
      for (let c = 0; c <= cols; c++) {
        const wx = x0 + ((x1 - x0) * c) / cols;
        const idx = (r * (cols + 1) + c) * 3;
        pos[idx] = lx(wx);
        pos[idx + 1] = baseGround(wx, wz) + yOff;
        pos[idx + 2] = lz(wz);
      }
    }
    const indices = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c, b = a + 1, d = (r + 1) * (cols + 1) + c, e = d + 1;
        indices.push(a, d, e, a, e, b);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    shell.add(g, color, finish);
  }
  const brickPads = [
    [138.0, 161.2, 160.2, 164.4], // North Gateway promenade between North & South planters
    [138.0, 158.6, 169.5, 174.0], // South Gateway promenade
    [158.4, 164.6, 151.0, 178.4], // N-S Gateway Plaza throat between Potter & Dudley/Lambertus
    [164.4, 208.5, 174.6, 179.4], // Dudley & Lambertus south terracotta arcade promenade
  ];
  for (const [x0, x1, z0, z1] of brickPads) {
    addDrapedQuad(x0, x1, z0, z0 + 0.22, 0.285, limestone, 3, 4);
    addDrapedQuad(x0, x1, z0 + 0.22, z1 - 0.22, 0.285, brickGateway, 3, 4);
    addDrapedQuad(x0, x1, z1 - 0.22, z1, 0.285, limestone, 3, 4);
  }

  // Modern black tubular steel bike-rack loops tucked into the Gateway Plaza north planter niche
  for (let i = 0; i < 6; i++) {
    const rx = 149.2 + i * 0.85;
    const rz = 162.8;
    const ry = baseGround(rx, rz) + 0.295;
    addBox(detail, 0.04, 0.72, 0.04, rx, ry + 0.36, rz - 0.30, darkSteel, 0);
    addBox(detail, 0.04, 0.72, 0.04, rx, ry + 0.36, rz + 0.30, darkSteel, 0);
    addBox(detail, 0.04, 0.04, 0.64, rx, ry + 0.72, rz, darkSteel, 0);
  }

  const shellMesh = shell.finish('Potter Quad & Gateway Plaza');
  const detailMesh = detail.finish('Potter Quad & Gateway Plaza Details');

  // Distance culling: +0 draw calls & +0 tris beyond 320m (zero cost at 210 W Wood St & PMU!)
  return function updatePotterPlaza(camPos, tier = 1) {
    const dx = camPos.x - origin.x;
    const dz = camPos.z - origin.z;
    const d2 = dx * dx + dz * dz;
    const maxShell = tier === 0 ? 220 : 320;
    const maxDetail = tier === 0 ? 110 : tier === 1 ? 185 : 260;
    const showShell = d2 < maxShell * maxShell;
    const showDetail = d2 < maxDetail * maxDetail;
    grassMesh.visible = showShell;
    if (shellMesh) shellMesh.visible = showShell;
    if (detailMesh) detailMesh.visible = showDetail;
  };
}
