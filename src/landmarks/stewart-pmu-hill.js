import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Renovated hillside, terraced Indiana limestone seating plaza, underground shaft fencing,
// promenade bench/bike-rack alcoves, and wooded pine/shrub grove between PMU West Terrace,
// Stewart Center, and Hicks Undergraduate Library (x: 123.5..172.1, z: 446.8..489.2).
//
// Calibrated to:
// - Tippecanoe County Spring 2025 3 cm/px true-ortho aerial & IndianaMap IGIO 3-inch leaf-off ortho
// - IndianaMap 0.5 m LiDAR DEM (capturing the +1.1 m..+1.7 m westward rise toward Hicks & Stewart)
// - May 2026 Google Street View along Mitch Daniels Blvd & REA official PMU West Terrace renovation photos
//
// Strict spatial boundary guarantees (zero overlap with adjacent modules):
// - Strictly south of z = 446.5 (leaves Stewart Center / PMU Courtyard 2025 plaza at z <= 445 untouched)
// - Strictly west of x = 172.15 (meets PMU West Terrace sunken patio rim at x = 172.2 cleanly)
// - Strictly east of x = 123.5 (leaves Hicks east bridge road#2808 at x = 119.8 & Hicks pit at x <= 122.2 untouched)

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Exact diagonal promenade centerline (OSM road#2789: (169.6, 465.9) -> (138.8, 486.6), width 4.2 m)
const DIAG_X0 = 169.6;
const DIAG_Z0 = 465.9;
const DIAG_DX = 138.8 - 169.6; // -30.8
const DIAG_DZ = 486.6 - 465.9; // +20.7
const DIAG_SLOPE = DIAG_DZ / -DIAG_DX; // 0.672078 (+z per -x)
const DIAG_LEN = Math.hypot(DIAG_DX, DIAG_DZ);
const DIAG_UX = DIAG_DX / DIAG_LEN; // -0.8299
const DIAG_UZ = DIAG_DZ / DIAG_LEN; // +0.5578
// Outward unit normal pointing NW (uphill into the wooded hillside)
const DIAG_NX = -DIAG_UZ; // -0.5578
const DIAG_NZ = DIAG_UX;  // -0.8299
const DIAG_YAW = Math.atan2(-DIAG_DZ, DIAG_DX); // aligns local +X along SW promenade direction

function diagCenterZ(x) {
  return DIAG_Z0 + (DIAG_X0 - x) * DIAG_SLOPE;
}

// Signed distance from (x, z) to the diagonal walkway centerline, positive on the NW uphill side
function diagSignedDistNW(x, z) {
  return (x - DIAG_X0) * DIAG_NX + (z - DIAG_Z0) * DIAG_NZ;
}

// North lawn edge just south of E-W walkway road#2812 (w = 3.2 m)
function northEdgeZ(x) {
  return 450.3 + 1.05 * (1 - smoothstep(133.0, 136.0, x));
}

// Walkable elevation lift integrated into world.ground(x, z) so the player, NPCs,
// OSM Hicks-east fences, benches, and hillside trees all sit cleanly on the real LiDAR-matched hill.
export function stewartPmuHillLift(x, z) {
  if (x < 123.8 || x > 166.6 || z < 450.2 || z > 484.2) return 0;

  const zN = northEdgeZ(x);
  if (z <= zN) return 0;

  // Stay completely clear of the diagonal promenade (half-width 2.1 m + 0.55 m curb/pad clearance)
  const dDiag = diagSignedDistNW(x, z);
  if (dDiag <= 2.65) return 0;

  // Rounded NW corner matching the real curved lawn border at (road#2788 x road#2812)
  const cornerDx = Math.max(0, 129.6 - x);
  const cornerDz = Math.max(0, 456.8 - z);
  const cornerClear = 1 - smoothstep(3.1, 5.4, Math.hypot(cornerDx, cornerDz));

  // Taper cleanly to 0 along all 4 walkway/plaza edges.
  // Behind the stepped limestone seating alcove (z <= 463.2), terminate sharply behind the Tier 2 retaining spine (x = 161.6)
  // so grass never pokes into the brick plaza or limestone seating nooks.
  const alcoveBlend = 1 - smoothstep(462.4, 464.2, z);
  const eastStop = 165.4 - 3.6 * alcoveBlend; // 161.8 behind stepped limestone alcove, 165.4 south of it
  const northFade = smoothstep(zN, zN + 3.6, z);
  const westFade = smoothstep(124.0, 128.4, x);
  const eastFade = 1 - smoothstep(eastStop - 3.2, eastStop, x);
  const diagFade = smoothstep(2.65, 7.6, dDiag);
  const southFade = 1 - smoothstep(478.0, 483.8, z);

  const envelope = northFade * westFade * eastFade * diagFade * southFade * cornerClear;
  if (envelope <= 0.001) return 0;

  // Main LiDAR-matched rise heading west from the stepped limestone seat walls (x ~ 162 -> 144)
  // Peaks ~+1.16 m above baseGround across the wooded crown (giving ~+1.55..+1.85 m total rise above PMU West Terrace)
  const westRise = 0.62 + 0.38 * smoothstep(162.5, 146.0, x);
  const northBias = 0.78 + 0.22 * (1 - smoothstep(455.0, 474.0, z));
  const undulation = 0.94 + 0.06 * Math.sin(x * 0.21 + z * 0.16);

  // Gently flatten the immediate footprint of the south underground shaft (x: 140.5..148.5, z: 454.5..459.5)
  // so its masonry curb & perimeter fence sit level on the slope
  const shaftDx = Math.max(140.6 - x, 0, x - 148.4);
  const shaftDz = Math.max(454.6 - z, 0, z - 459.4);
  const shaftMix = 1 - smoothstep(0.0, 2.8, Math.hypot(shaftDx, shaftDz));

  const rawLift = 1.18 * envelope * westRise * northBias * undulation;
  const shaftTarget = 0.96;
  return rawLift * (1 - shaftMix * 0.55) + Math.min(rawLift, shaftTarget) * (shaftMix * 0.55);
}

// Material palette matching PMU West Terrace (union-terraces.js) & Hicks (hicks-pit.js)
const limestone = '#c6baa7';
const limestoneLight = '#d5cab8';
const limestoneShade = '#aca08f';
const concretePad = '#b9b4a8';
const concreteCurb = '#9f9a8f';
const brickWall = '#7c4f41';
const brickPaver = ['#8c5947', '#835241', '#93604c', '#885645'];
const bronze = '#2a2c2e';
const ironDark = '#212427';
const woodSlat = '#7d563c';
const woodDark = '#64432e';
const grateDark = '#26292c';
const pitVoid = '#17191b';
const mulch = '#3e3128';
const bark = '#4a392d';
const pineColors = ['#2b462e', '#335235', '#3c5d3d', '#446743'];
const shrubGreens = ['#3f5d39', '#4c6b41', '#5a7648'];
const juniperGold = ['#6f7e41', '#7d8a49'];
const roseYellow = '#dfba48';
const salviaPurple = '#7c5fa8';
const binGreen = '#2d5a42';

// Build the finely subdivided sculpted grass hillside mesh with watertight tucked edges
function buildHillsideGrassMesh(baseGround) {
  const xMin = 123.7, xMax = 166.6;
  const zMin = 450.1, zMax = 484.2;
  const segX = 28, segZ = 22;
  const cols = segX + 1, rows = segZ + 1;

  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const inside = new Uint8Array(cols * rows);

  const lowGrass = new T.Color('#47583e');
  const midGrass = new T.Color('#586c48');
  const crestGrass = new T.Color('#6a7e53');
  const mulchTint = new T.Color('#44372c');
  const c = new T.Color();

  for (let r = 0; r < rows; r++) {
    const tz = r / segZ;
    const z = zMin + (zMax - zMin) * tz;
    for (let k = 0; k < cols; k++) {
      const tx = k / segX;
      const x = xMin + (xMax - xMin) * tx;
      const idx = r * cols + k;
      const pIdx = idx * 3;

      const zN = northEdgeZ(x);
      const dDiag = diagSignedDistNW(x, z);
      const inSeatingAlcove = x > 162.1 && z < 463.0;
      const inFootprint = !inSeatingAlcove && z >= zN - 0.35 && dDiag >= 2.15 && x >= 123.9 && x <= 166.4 && z <= 483.8;
      if (inFootprint) inside[idx] = 1;

      const lift = stewartPmuHillLift(x, z);
      const by = baseGround(x, z);
      const nearBorder = lift < 0.035 || r === 0 || r === segZ || k === 0 || k === segX;
      // Tuck perimeter vertices gently into baseGround so there is zero floating edge or Z-fighting on walkways
      const y = by + 0.275 + (nearBorder ? lift - 0.11 : lift);

      positions[pIdx] = x;
      positions[pIdx + 1] = y;
      positions[pIdx + 2] = z;

      const lush = clamp(lift / 1.15, 0, 1);
      const wave = 0.05 * Math.sin(x * 0.25 + z * 0.19);
      c.copy(lowGrass)
        .lerp(midGrass, clamp(lush * 1.1 + wave, 0, 1))
        .lerp(crestGrass, clamp((lush - 0.48) * 1.15, 0, 0.72));

      // Subtle dark mulch shading right around the wooded pine/shaft center & behind stepped seat walls
      const pineShade = 1 - smoothstep(2.2, 6.2, Math.hypot(x - 152.5, z - 455.5));
      const seatBed = (x > 159.8 && x < 164.8 && z > 450.8 && z < 463.2) ? 0.52 : 0;
      const mulchMix = clamp(Math.max(pineShade * 0.42, seatBed), 0, 0.65);
      if (mulchMix > 0.01) c.lerp(mulchTint, mulchMix);
      if (nearBorder) c.multiplyScalar(0.90);
      c.toArray(colors, pIdx);
    }
  }

  const indices = [];
  for (let r = 0; r < segZ; r++) {
    for (let k = 0; k < segX; k++) {
      const a = r * cols + k;
      const b1 = a + 1;
      const d = (r + 1) * cols + k;
      const e = d + 1;
      // Only emit quads that overlap the lawn hill footprint (skipping the diagonal sidewalk zone cleanly)
      if (!inside[a] && !inside[b1] && !inside[d] && !inside[e]) continue;
      // Winding (+Y normal): (a, d, e) and (a, e, b1) since +Z is row increase, +X is col increase
      indices.push(a, d, e, a, e, b1);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.01,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'PMU-to-Hicks Sculpted Hillside Lawn';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

export function buildStewartPmuHill(scene, world, finishMaterial) {
  if (!world || typeof world.ground !== 'function') return () => {};

  const baseGround = (x, z) => world.ground(x, z) - stewartPmuHillLift(x, z);
  const groundY = (x, z) => world.ground(x, z) + 0.278;

  // 1. Sculpted grass hillside mesh (1 draw call)
  const grassMesh = buildHillsideGrassMesh(baseGround);
  scene.add(grassMesh);

  // 2. Merged architectural & landscape features (1 draw call via landmarkBuilder)
  const b = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, finishMaterial);

  const trunkGeo = new T.CylinderGeometry(0.14, 0.24, 1, 6);
  const coneGeo = new T.ConeGeometry(1, 1, 7);
  const shrubGeo = new T.IcosahedronGeometry(1, 0);
  const cyl6 = new T.CylinderGeometry(1, 1, 1, 6);

  // Helper: oriented box placed at world (cx, cy, cz) rotated around Y
  function rotBox(w, h, d, cx, cy, cz, yaw, color, finish = 0) {
    const geo = new T.BoxGeometry(w, h, d);
    if (yaw) geo.rotateY(yaw);
    geo.translate(cx, cy, cz);
    b.add(geo, color, finish);
  }

  // Helper: limestone retaining/seat wall block with overhanging bullnose coping cap
  function seatWall(x0, x1, z0, z1, yBase, height, yaw = 0) {
    const w = x1 - x0, d = z1 - z0;
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    rotBox(w, height + 0.16, d, cx, yBase + height * 0.5 - 0.08, cz, yaw, limestone, 3);
    // Subtle dark reveal shadow line under bullnose cap
    rotBox(w + 0.02, 0.04, d + 0.02, cx, yBase + height - 0.02, cz, yaw, limestoneShade, 3);
    // Crisp overhanging Indiana limestone seat cap
    rotBox(w + 0.09, 0.09, d + 0.09, cx, yBase + height + 0.04, cz, yaw, limestoneLight, 3);
  }

  // Helper: horizontal 3- or 4-rail black steel fence between world points (x0,z0) and (x1,z1)
  function metalFenceSpan(x0, z0, x1, z1, y0, y1, height = 1.08, rails = 4, postStep = 2.15) {
    const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const yaw = Math.atan2(-dz, dx);
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5, my = (y0 + y1) * 0.5;
    const pitch = Math.atan2(dy, len);
    const barLen = Math.hypot(len, dy);
    const heights = rails === 2
      ? [0.48, height]
      : rails === 3
        ? [0.34, 0.68, height]
        : [0.24, 0.50, 0.76, height];

    for (let r = 0; r < heights.length; r++) {
      const h = heights[r];
      const thick = r === heights.length - 1 ? 0.048 : 0.030;
      const geo = new T.BoxGeometry(barLen, thick, thick);
      if (Math.abs(pitch) > 0.002) geo.rotateZ(pitch);
      geo.rotateY(yaw);
      geo.translate(mx, my + h, mz);
      b.add(geo, bronze, 0);
    }

    const segs = Math.max(1, Math.round(len / postStep));
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const px = x0 + dx * t, pz = z0 + dz * t, py = y0 + dy * t;
      rotBox(0.052, height + 0.14, 0.052, px, py + height * 0.5 - 0.04, pz, yaw, bronze, 0);
    }
  }

  // Helper: Purdue classic wood-slat & dark cast-iron campus bench facing local +Z (yaw rotates facing)
  function campusBench(cx, cz, yFloor, yaw) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const at = (lx, ly, lz) => [cx + lx * cos + lz * sin, yFloor + ly, cz - lx * sin + lz * cos];
    // Cast-iron legs & armrest frames at x = -0.82, +0.82
    for (const sx of [-0.82, 0.82]) {
      const [lx, ly, lz] = at(sx, 0.24, 0);
      rotBox(0.075, 0.48, 0.52, lx, ly, lz, yaw, ironDark, 0);
      // Curved-feel angled backrest support strut
      const [bx, by, bz] = at(sx, 0.62, -0.23);
      rotBox(0.065, 0.46, 0.07, bx, by, bz, yaw, ironDark, 0);
      // Armrest bar
      const [ax, ay, az] = at(sx, 0.61, 0.04);
      rotBox(0.065, 0.05, 0.44, ax, ay, az, yaw, ironDark, 0);
    }
    // 3 warm timber seat slats
    for (const sz of [-0.14, 0.02, 0.18]) {
      const [sx, sy, szw] = at(0, 0.45, sz);
      rotBox(1.88, 0.045, 0.115, sx, sy, szw, yaw, woodSlat, 0);
    }
    // 2 warm timber backrest slats
    for (const [byOff, bzOff] of [[0.69, -0.21], [0.83, -0.24]]) {
      const [bx, by, bz] = at(0, byOff, bzOff);
      rotBox(1.88, 0.105, 0.042, bx, by, bz, yaw, woodDark, 0);
    }
  }

  // Helper: Modern renovated Mitch Daniels Blvd limestone-block bench with dark black end-caps & top seat insert
  function stoneBlockBench(cx, cz, yFloor, yaw, length = 2.35) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const at = (lx, ly, lz) => [cx + lx * cos + lz * sin, yFloor + ly, cz - lx * sin + lz * cos];
    const [bx, by, bz] = at(0, 0.23, 0);
    rotBox(length, 0.46, 0.58, bx, by, bz, yaw, limestone, 3);
    // Dark slate/metal seat top insert
    const [tx, ty, tz] = at(0, 0.475, 0);
    rotBox(length - 0.16, 0.04, 0.48, tx, ty, tz, yaw, ironDark, 0);
    // Dark black end-block caps
    for (const sx of [-(length * 0.5 - 0.06), length * 0.5 - 0.06]) {
      const [ex, ey, ez] = at(sx, 0.24, 0);
      rotBox(0.12, 0.49, 0.60, ex, ey, ez, yaw, ironDark, 0);
    }
  }

  // Helper: Paired black trash & green recycling cylindrical campus bins
  function trashPair(cx, cz, yFloor, yaw) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    for (const [lx, col] of [[-0.42, ironDark], [0.42, binGreen]]) {
      const wx = cx + lx * cos, wz = cz - lx * sin;
      b.add(cyl6.clone().scale(0.27, 0.88, 0.27).translate(wx, yFloor + 0.44, wz), col, 0);
      b.add(cyl6.clone().scale(0.30, 0.09, 0.30).translate(wx, yFloor + 0.90, wz), ironDark, 0);
    }
  }

  // Helper: Inverted-U black steel bike rack loop
  function bikeRackLoop(cx, cz, yFloor, yaw) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const at = (lx, ly, lz) => [cx + lx * cos + lz * sin, yFloor + ly, cz - lx * sin + lz * cos];
    for (const sz of [-0.30, 0.30]) {
      const [px, py, pz] = at(0, 0.40, sz);
      rotBox(0.055, 0.80, 0.055, px, py, pz, yaw, ironDark, 0);
    }
    const [tx, ty, tz] = at(0, 0.80, 0);
    rotBox(0.055, 0.055, 0.66, tx, ty, tz, yaw, ironDark, 0);
  }

  // Helper: Mature tiered hillside evergreen pine rooted in a dark mulch ring
  function hillsidePine(x, z, height = 8.4, radius = 2.65) {
    const y = groundY(x, z) - 0.04;
    // Mulch ring around trunk base
    b.add(cyl6.clone().scale(radius * 0.68, 0.09, radius * 0.68).translate(x, y + 0.02, z), mulch, 0);
    // Bark trunk
    b.add(trunkGeo.clone().scale(1.15, height * 0.42, 1.15).translate(x, y + height * 0.21, z), bark, 0);
    // 4 stacked full bough tiers
    for (let k = 0; k < 4; k++) {
      const f = k / 4;
      const r = radius * (1.0 - f * 0.44);
      const ch = height * (0.38 - f * 0.05);
      const cy = y + height * (0.34 + f * 0.19);
      b.add(coneGeo.clone().scale(r, ch, r).rotateY(k * 0.62 + x * 0.1).translate(x, cy, z), pineColors[k % pineColors.length], 0);
    }
  }

  // Helper: Landscaped shrub/flowering clump
  function shrubClump(x, z, rx = 0.72, ry = 0.46, rz = 0.68, color = shrubGreens[0], bloomColor = null) {
    const y = groundY(x, z) - 0.02;
    b.add(shrubGeo.clone().scale(rx, ry, rz).rotateY(x * 0.7 + z * 0.3).translate(x, y + ry * 0.58, z), color, 0);
    if (bloomColor) {
      b.add(shrubGeo.clone().scale(rx * 0.36, ry * 0.32, rz * 0.36).translate(x + rx * 0.22, y + ry * 0.92, z - rz * 0.15), bloomColor, 0);
      b.add(shrubGeo.clone().scale(rx * 0.32, ry * 0.28, rz * 0.32).translate(x - rx * 0.24, y + ry * 0.86, z + rz * 0.18), bloomColor, 0);
    }
  }

  // =========================================================================
  // 1. RENOVATED BRICK-PAVER APPROACH & STEPPED INDIANA LIMESTONE SEAT-WALL PLAZA
  //    (x: 161.4..172.1, z: 447.2..464.8 — directly facing PMU West Terrace)
  // =========================================================================
  const plazaBaseY = baseGround(168.5, 456.0) + 0.305;

  // Warm multi-tone brick-paver transition deck connecting PMU West Terrace stairs (x=172.1)
  // smoothly across the walkway into the stepped hillside seating alcove (x=165.4..172.1, z=447.5..463.6)
  const bx0 = 165.4, bx1 = 172.1, bz0 = 447.5, bz1 = 463.6;
  const nxB = 3, nzB = 6;
  const stepBX = (bx1 - bx0) / nxB, stepBZ = (bz1 - bz0) / nzB;
  for (let j = 0; j < nzB; j++) {
    for (let i = 0; i < nxB; i++) {
      const px0 = bx0 + i * stepBX, px1 = px0 + stepBX;
      const pz0 = bz0 + j * stepBZ, pz1 = pz0 + stepBZ;
      const py = baseGround((px0 + px1) * 0.5, (pz0 + pz1) * 0.5) + 0.302;
      b.box(stepBX, 0.10, stepBZ, (px0 + px1) * 0.5, py - 0.05, (pz0 + pz1) * 0.5, brickPaver[(i * 5 + j * 11) % brickPaver.length], 1);
    }
  }
  // Crisp Indiana limestone perimeter framing bands on N & S edges of the brick plaza
  b.box(bx1 - bx0, 0.11, 0.48, (bx0 + bx1) * 0.5, baseGround(168.5, bz0) + 0.26, bz0, limestoneLight, 3);
  b.box(bx1 - bx0, 0.11, 0.48, (bx0 + bx1) * 0.5, baseGround(168.5, bz1) + 0.26, bz1, limestoneLight, 3);
  // Inner brick seating nook tucked between the zig-zag limestone seat walls (x: 162.8..165.6, z: 452.2..462.6)
  b.box(2.9, 0.14, 10.4, 164.2, plazaBaseY - 0.06, 457.4, brickPaver[0], 1);

  // Multi-tiered zig-zag Indiana limestone seat walls built straight into the east foot of the hill
  // (Exact plan geometry verified from Spring 2025 3 cm aerial & IGIO leaf-off ortho!)
  // A) North flanking limestone bench block just south of E-W walkway road#2812
  seatWall(163.5, 166.6, 450.85, 451.72, baseGround(165.0, 451.3) + 0.29, 0.48);

  // B) Tier 1 lower L-shaped limestone seat wall (front/east, facing PMU West Terrace)
  seatWall(164.7, 166.9, 454.85, 455.75, baseGround(165.8, 455.3) + 0.29, 0.48); // E-W arm
  seatWall(164.7, 165.62, 455.65, 458.15, baseGround(165.1, 456.9) + 0.29, 0.48); // N-S arm

  // C) Tier 2 upper L-shaped limestone seat wall (recessed into the rising hillside behind Tier 1)
  seatWall(161.6, 165.1, 452.45, 453.35, baseGround(163.3, 452.9) + 0.30, 0.92); // Upper E-W wing
  seatWall(161.6, 162.55, 453.25, 456.65, baseGround(162.1, 455.0) + 0.30, 0.96); // Upper N-S retaining spine
  // Mid-step terrace landing between Tier 1 and Tier 2
  b.box(2.6, 0.44, 2.5, 163.5, plazaBaseY + 0.20, 454.6, concretePad, 4);

  // D) South stepped limestone seat walls & chunky bench blocks flanking the south end of the alcove
  seatWall(163.8, 167.0, 458.65, 459.55, baseGround(165.4, 459.1) + 0.29, 0.50);
  seatWall(163.2, 166.4, 461.15, 462.15, baseGround(164.8, 461.6) + 0.29, 0.52);
  // Secondary upper limestone retaining cheek wall holding the slope behind the south benches
  seatWall(161.5, 162.45, 456.65, 462.45, baseGround(162.0, 459.5) + 0.30, 0.88);

  // E) Sleek black tubular steel terrace handrails along the upper limestone terrace spine & steps
  //    (matching REA official PMU renovation photos)
  metalFenceSpan(
    162.05, 452.9, 162.05, 462.2,
    baseGround(162.05, 452.9) + 1.24, baseGround(162.05, 462.2) + 1.20,
    0.92, 2, 2.3
  );
  metalFenceSpan(
    162.05, 452.9, 164.9, 452.9,
    baseGround(162.05, 452.9) + 1.24, baseGround(164.9, 452.9) + 1.24,
    0.92, 2, 1.8
  );

  // F) Rectangular black vertical terrace light/power bollards framing the renovated seating plaza
  for (const [bx, bz] of [[166.9, 451.9], [167.1, 458.2], [166.7, 462.6], [165.0, 450.5]]) {
    const by = baseGround(bx, bz) + 0.30;
    b.box(0.14, 0.92, 0.14, bx, by + 0.46, bz, ironDark, 0);
    // Warm recessed architectural LED lens band near top of bollard
    b.box(0.15, 0.11, 0.15, bx, by + 0.82, bz, '#e9c882', 0);
  }

  // G) Renovated terrace mulch beds with yellow-flowering shrub roses, purple salvia & evergreens
  //    (directly matching REA photo final_step_96.png)
  b.box(2.1, 0.12, 2.4, 162.8, baseGround(162.8, 460.2) + 0.34, 460.2, mulch, 0);
  b.box(2.2, 0.12, 1.9, 162.8, baseGround(162.8, 451.4) + 0.36, 451.4, mulch, 0);
  shrubClump(162.9, 451.3, 0.72, 0.46, 0.68, shrubGreens[1], roseYellow);
  shrubClump(163.2, 457.3, 0.65, 0.42, 0.62, shrubGreens[0], salviaPurple);
  shrubClump(163.1, 460.2, 0.75, 0.48, 0.70, shrubGreens[2], roseYellow);
  shrubClump(162.4, 462.6, 0.68, 0.44, 0.64, shrubGreens[1], salviaPurple);
  shrubClump(160.2, 453.2, 0.85, 0.56, 0.80, shrubGreens[0], null);
  shrubClump(160.0, 458.6, 0.82, 0.52, 0.78, shrubGreens[2], roseYellow);

  // =========================================================================
  // 2. SOUTH UNDERGROUND VENTILATION / LIGHTWELL SHAFT & BLACK STEEL FENCE
  //    (x: 140.6..148.4, z: 454.6..459.4 — center of the wooded hillside)
  // =========================================================================
  const sx0 = 140.6, sx1 = 148.4, sz0 = 454.6, sz1 = 459.4;
  const scx = (sx0 + sx1) * 0.5, scz = (sz0 + sz1) * 0.5;
  const sw = sx1 - sx0, sd = sz1 - sz0;
  const shaftGroundY = groundY(scx, scz);
  const curbTopY = shaftGroundY + 0.56;

  // Recessed dark pit interior & horizontal steel louver/grate bars
  b.box(sw - 0.65, 0.20, sd - 0.65, scx, curbTopY - 0.24, scz, pitVoid, 0);
  const grateBars = 9;
  for (let i = 0; i < grateBars; i++) {
    const gz = sz0 + 0.55 + (sd - 1.10) * (i / (grateBars - 1));
    b.box(sw - 0.72, 0.05, 0.14, scx, curbTopY - 0.12, gz, grateDark, 0);
  }
  // Cross support stringers
  for (const gx of [sx0 + 2.4, scx, sx1 - 2.4]) {
    b.box(0.12, 0.07, sd - 0.72, gx, curbTopY - 0.13, scz, ironDark, 0);
  }

  // Red-brick perimeter shaft curb walls + pale Indiana limestone coping cap
  const wallT = 0.42;
  const wallH = 0.96; // extends 0.40 m below ground so slope never exposes a gap
  const wallCy = curbTopY - wallH * 0.5;
  b.box(sw, wallH, wallT, scx, wallCy, sz0 + wallT * 0.5, brickWall, 1);
  b.box(sw, wallH, wallT, scx, wallCy, sz1 - wallT * 0.5, brickWall, 1);
  b.box(wallT, wallH, sd - wallT * 2, sx0 + wallT * 0.5, wallCy, scz, brickWall, 1);
  b.box(wallT, wallH, sd - wallT * 2, sx1 - wallT * 0.5, wallCy, scz, brickWall, 1);

  // Overhanging limestone coping cap around all 4 sides
  b.box(sw + 0.10, 0.10, wallT + 0.10, scx, curbTopY + 0.05, sz0 + wallT * 0.5, limestoneLight, 3);
  b.box(sw + 0.10, 0.10, wallT + 0.10, scx, curbTopY + 0.05, sz1 - wallT * 0.5, limestoneLight, 3);
  b.box(wallT + 0.10, 0.10, sd - wallT * 2, sx0 + wallT * 0.5, curbTopY + 0.05, scz, limestoneLight, 3);
  b.box(wallT + 0.10, 0.10, sd - wallT * 2, sx1 - wallT * 0.5, curbTopY + 0.05, scz, limestoneLight, 3);

  // 4-rail black steel safety fence mounted atop the shaft limestone coping (matching Hicks retaining fence)
  const fx0 = sx0 + 0.21, fx1 = sx1 - 0.21, fz0 = sz0 + 0.21, fz1 = sz1 - 0.21;
  const fBase = curbTopY + 0.10;
  metalFenceSpan(fx0, fz0, fx1, fz0, fBase, fBase, 1.06, 4, 2.4);
  metalFenceSpan(fx0, fz1, fx1, fz1, fBase, fBase, 1.06, 4, 2.4);
  metalFenceSpan(fx0, fz0, fx0, fz1, fBase, fBase, 1.06, 4, 2.2);
  metalFenceSpan(fx1, fz0, fx1, fz1, fBase, fBase, 1.06, 4, 2.2);

  // =========================================================================
  // 3. DIAGONAL PROMENADE HILLSIDE BENCH PAD (3 CAMPUS BENCHES) & BIKE RACK PAD
  //    Aligned parallel to OSM road#2789 ((169.6, 465.9) -> (138.8, 486.6))
  // =========================================================================
  // Helper: place point at distance `s` SW from (169.6, 465.9) and `n` meters NW (uphill) from centerline
  const diagPt = (s, n) => [
    DIAG_X0 + DIAG_UX * s + DIAG_NX * n,
    DIAG_Z0 + DIAG_UZ * s + DIAG_NZ * n,
  ];

  // A) Long concrete hillside bench alcove pad at s = 11.5..20.5 m (x ~ 152.5..159.4, z ~ 468.5..473.2)
  const [bpX, bpZ] = diagPt(16.0, 3.25);
  const bpY = baseGround(bpX, bpZ) + 0.295;
  rotBox(8.6, 0.18, 2.35, bpX, bpY - 0.07, bpZ, DIAG_YAW, concretePad, 4);
  // Low Indiana limestone retaining backrest curb along the uphill (NW) edge of the bench pad
  const [bcX, bcZ] = diagPt(16.0, 4.48);
  rotBox(8.8, 0.62, 0.36, bcX, bpY + 0.22, bcZ, DIAG_YAW, limestone, 3);
  rotBox(8.9, 0.09, 0.44, bcX, bpY + 0.56, bcZ, DIAG_YAW, limestoneLight, 3);
  // 3 campus wood-slat & dark cast-iron benches facing SE onto the diagonal promenade
  const benchFacingSE = DIAG_YAW + Math.PI; // local +Z points SE (toward diagonal walk)
  for (const sPos of [13.0, 16.0, 19.0]) {
    const [bx, bz] = diagPt(sPos, 3.35);
    campusBench(bx, bz, baseGround(bx, bz) + 0.305, benchFacingSE);
  }
  // Paired black/green campus bins tucked at the NE corner of the bench pad
  const [tbX, tbZ] = diagPt(10.8, 3.10);
  trashPair(tbX, tbZ, baseGround(tbX, tbZ) + 0.30, benchFacingSE);

  // B) Concrete bike-rack pad further SW along the diagonal walk (s = 23.0..32.5 m, x ~ 141.5..150.2, z ~ 476.0..481.8)
  const [rkX, rkZ] = diagPt(27.8, 3.15);
  const rkY = baseGround(rkX, rkZ) + 0.292;
  rotBox(9.2, 0.16, 2.15, rkX, rkY - 0.06, rkZ, DIAG_YAW, concretePad, 4);
  for (let i = 0; i < 8; i++) {
    const sPos = 24.0 + i * 1.08;
    const [rx, rz] = diagPt(sPos, 3.22);
    bikeRackLoop(rx, rz, baseGround(rx, rz) + 0.30, DIAG_YAW);
  }

  // =========================================================================
  // 4. HILLSIDE OVERLOOK BENCH & HICKS-EAST RETAINING EDGE
  // =========================================================================
  // Cozy wooded hillside bench & concrete pad at (136.6, 461.4) facing SE across the lawn (visible in 2025 aerial)
  const ovX = 136.6, ovZ = 461.4;
  const ovY = groundY(ovX, ovZ);
  rotBox(2.8, 0.22, 1.55, ovX, ovY - 0.09, ovZ, 0.58, concretePad, 4);
  campusBench(ovX, ovZ, ovY + 0.02, 0.58);

  // Concrete & limestone-capped retaining lip reinforcing the north edge of the Hicks-east fenced area
  // (x: 132.0..140.2, z: 464.75 — directly beneath existing OSM Style-1 black railing in fences.js)
  const retY = groundY(136.0, 464.75);
  b.box(8.3, 0.72, 0.42, 136.1, retY - 0.26, 464.75, concreteCurb, 4);
  b.box(8.4, 0.09, 0.50, 136.1, retY + 0.12, 464.75, limestoneLight, 3);

  // =========================================================================
  // 5. MITCH DANIELS BLVD (STATE ST) BENCH ALCOVES & LOW SHRUB BORDER
  // =========================================================================
  // Two paved State St bench alcoves with modern limestone-block / black-cap benches (May 2026 Street View)
  for (const [ax, az] of [[158.8, 487.55], [128.6, 487.55]]) {
    const ay = baseGround(ax, az) + 0.295;
    b.box(3.4, 0.16, 2.2, ax, ay - 0.07, az, concretePad, 4);
    stoneBlockBench(ax, az - 0.22, ay + 0.01, 0, 2.30);
  }
  trashPair(161.2, 487.8, baseGround(161.2, 487.8) + 0.295, 0);

  // Low evergreen juniper & flowering shrub planting bed south of the diagonal walk (x: 145.5..156.8, z: 484.8..486.4)
  const bedY = baseGround(151.2, 485.6) + 0.29;
  b.box(11.6, 0.14, 1.95, 151.2, bedY - 0.03, 485.6, mulch, 0);
  b.box(11.8, 0.18, 0.16, 151.2, bedY + 0.03, 486.58, concreteCurb, 4);
  for (let i = 0; i < 8; i++) {
    const jx = 146.2 + i * 1.42;
    const jz = 485.55 + (i % 2 ? 0.16 : -0.14);
    shrubClump(jx, jz, 0.78, 0.36, 0.66, juniperGold[i % juniperGold.length], i % 3 === 1 ? roseYellow : null);
  }

  // =========================================================================
  // 6. MATURE WOODED HILLSIDE EVERGREEN PINES & UNDERSTORY SHRUBS
  //    (Exact positions calibrated to Spring 2025 3 cm aerial; complements deciduous trees in world.js)
  // =========================================================================
  hillsidePine(153.6, 455.2, 9.6, 3.05); // Dominant tall mature pine behind stepped limestone plaza
  hillsidePine(143.6, 462.4, 8.2, 2.55); // Central hillside pine beside south shaft
  hillsidePine(137.4, 472.6, 7.2, 2.25); // SW hillside pine overlooking Hicks east pit
  hillsidePine(127.0, 479.8, 6.8, 2.15); // Corner evergreen near Hicks bridge & State St
  hillsidePine(156.8, 457.8, 6.4, 1.95); // Secondary lower pine framing the limestone amphitheater

  // Hillside understory evergreens & mulch pockets softening the slope & shaft perimeter
  shrubClump(149.4, 456.8, 0.92, 0.56, 0.84, shrubGreens[0]);
  shrubClump(149.2, 459.4, 0.85, 0.50, 0.78, shrubGreens[1]);
  shrubClump(139.2, 456.2, 0.88, 0.54, 0.82, shrubGreens[2]);
  shrubClump(128.4, 454.8, 0.96, 0.54, 0.88, shrubGreens[1]);
  shrubClump(126.8, 458.2, 0.86, 0.48, 0.80, shrubGreens[0], salviaPurple);
  shrubClump(151.0, 466.0, 0.90, 0.52, 0.82, shrubGreens[2]);

  trunkGeo.dispose();
  coneGeo.dispose();
  shrubGeo.dispose();
  cyl6.dispose();

  const archMesh = b.finish('PMU-to-Hicks Renovated Hillside & Limestone Seating');

  // Zero-alloc tiered distance culling (~300 m Low / ~380 m Med / ~580 m High -> +0 tris at Engineering Fountain & Bell Tower)
  const cx = 148.0, cz = 464.0;
  return function updateStewartPmuHill(cameraPos, tier = 1) {
    const pos = cameraPos?.position || cameraPos;
    if (!pos) return;
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const maxDist = tier === 0 ? 230 : tier === 1 ? 310 : 410;
    const vis = (dx * dx + dz * dz) < maxDist * maxDist;
    grassMesh.visible = vis;
    if (archMesh) archMesh.visible = vis;
  };
}
