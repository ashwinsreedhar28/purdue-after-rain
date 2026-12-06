import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Authentic ~5.5 ft (-1.65 m) sunken Krach Lawn bowl between Wiley Dining Court (north, z ~ 39.5),
// Krach Leadership Center (south, z ~ 90.0), N Martin Jischke Dr (west, x ~ -659), and Winifred Parker Hall (east, x ~ -562).
// Features matching North and South monumental concrete stairs + ADA switchback ramps descending
// from the upper perimeter sidewalks onto the sunken diagonal walkway (road#1607) across the lawn floor.
export const KRACH_LAWN_DROP = -1.65;

const KRACH_MIN_X = -658.4;
const KRACH_MAX_X = -562.2;
const KRACH_MIN_Z = 39.6;
const KRACH_MAX_Z = 89.8;

// Exact OSM stair & switchback ADA ramp geometry
const NORTH_STAIR = { x: -625.3, zTop: 42.1, zBot: 48.0, halfW: 2.55, wallT: 0.48 };
const SOUTH_STAIR = { x: -584.9, zBot: 81.6, zTop: 88.3, halfW: 2.05, wallT: 0.44 };

// North switchback ramp (road#1610): upper Wiley walk -> east landing (-0.825m) -> lower landing (-1.65m)
const NORTH_RAMP_UPPER = [[-618.0, 41.6], [-602.1, 45.1]];
const NORTH_RAMP_LOWER = [[-602.1, 46.9], [-615.4, 49.7], [-619.1, 50.1]];
const NORTH_RAMP_MID = { x0: -603.2, x1: -600.2, z0: 44.0, z1: 48.0 };

// South switchback ramp (road#1608): upper Krach walk (just west of South stair cheek wall) -> west landing (-0.825m) -> lower landing (-1.65m)
const SOUTH_RAMP_UPPER = [[-587.6, 88.5], [-592.4, 86.9], [-607.9, 84.2]];
const SOUTH_RAMP_LOWER = [[-607.9, 82.2], [-595.3, 78.8], [-592.3, 78.8]];
const SOUTH_RAMP_MID = { x0: -609.8, x1: -606.8, z0: 81.1, z1: 85.3 };

const RAMP_HALF_W = 1.05;

const concreteTop = '#aba79e';
const concreteTread = '#b8b3a8';
const concreteRiser = '#7c7870';
const limestoneCap = '#cfc5b3';
const wallConcrete = '#918d84';
const railDark = '#2a2e33';
const trimLine = '#615e57';

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function smooth(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// Distance and normalized arc-length parameter along a polyline
function projectPolyline(x, z, pts) {
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) {
    totalLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  let bestDist = Infinity;
  let bestS = 0;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i];
    const dx = bx - ax;
    const dz = bz - az;
    const segLen = Math.hypot(dx, dz) || 1;
    const t = clamp01(((x - ax) * dx + (z - az) * dz) / (segLen * segLen));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < bestDist) {
      bestDist = d;
      bestS = acc + segLen * t;
    }
    acc += segLen;
  }
  return { dist: bestDist, u: totalLen > 0 ? bestS / totalLen : 0 };
}

function boxDist(x, z, x0, x1, z0, z1) {
  const dx = Math.max(x0 - x, 0, x - x1);
  const dz = Math.max(z0 - z, 0, z - z1);
  return Math.hypot(dx, dz);
}

// Identifies the Krach Lawn grass polygon (area#432: x in [-659..-562], z in [38.8..90.1])
export function isKrachLawnRing(type, box) {
  if (type !== 'grass') return false;
  const [minX, minZ, maxX, maxZ] = box;
  return minX >= -662 && maxX <= -558 && minZ >= 37 && maxZ <= 92 && (maxX - minX) > 70 && (maxZ - minZ) > 38;
}

// Ring-only predicate used to skip automatic perimeter lawn curbs on Krach Lawn
export function isKrachLawnPolygon(ring) {
  if (!ring || ring.length < 4) return false;
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return isKrachLawnRing('grass', [minX, minZ, maxX, maxZ]);
}

// Natural sunken bowl elevation before local stair/ramp overrides
function bowlOffset(x, z) {
  if (x <= KRACH_MIN_X || x >= KRACH_MAX_X || z <= KRACH_MIN_Z || z >= KRACH_MAX_Z) return 0;
  const tW = smooth(0.0, 9.2, x - KRACH_MIN_X);
  const tE = smooth(0.0, 9.2, KRACH_MAX_X - x);
  const tN = smooth(0.0, 9.8, z - KRACH_MIN_Z);
  const tS = smooth(0.0, 9.8, KRACH_MAX_Z - z);
  return KRACH_LAWN_DROP * tW * tE * tN * tS;
}

// Evaluates exact walkable ground offset for Krach Lawn, including:
// - 0.0 m on all upper perimeter sidewalks (Wiley north, Krach south, Jischke west, Winifred Parker east)
// - -1.65 m flat sunken floor across the central lawn and diagonal concrete walkway (road#1607)
// - Exact linear stair profiles on North (road#1609) & South (road#1606) flights
// - Exact switchback ADA ramp leg & mid-landing profiles on North (road#1610) & South (road#1608) ramps
export function krachLawnOffset(x, z) {
  if (x < -660.5 || x > -560.0 || z < 37.5 || z > 91.5) return 0;

  const baseBowl = bowlOffset(x, z);

  // --- North Staircase & Top/Bottom Landings ---
  if (x >= NORTH_STAIR.x - NORTH_STAIR.halfW - 1.2 && x <= NORTH_STAIR.x + NORTH_STAIR.halfW + 1.2 && z >= 39.2 && z <= 51.4) {
    const wX = 1 - smooth(NORTH_STAIR.halfW + 0.15, NORTH_STAIR.halfW + 1.15, Math.abs(x - NORTH_STAIR.x));
    let target;
    if (z <= NORTH_STAIR.zTop) target = 0;
    else if (z >= NORTH_STAIR.zBot) target = KRACH_LAWN_DROP;
    else target = KRACH_LAWN_DROP * ((z - NORTH_STAIR.zTop) / (NORTH_STAIR.zBot - NORTH_STAIR.zTop));
    if (wX > 0.001) return baseBowl + (target - baseBowl) * wX;
  }

  // --- North Bottom Landing connector (links North Stairs at x=-625.3 to North Ramp bottom at x=-619.1) ---
  if (x >= -628.2 && x <= -617.5 && z >= 48.2 && z <= 51.6) {
    const d = boxDist(x, z, -627.6, -618.2, 48.6, 51.0);
    const w = 1 - smooth(0.0, 0.75, d);
    if (w > 0.001) return baseBowl + (KRACH_LAWN_DROP - baseBowl) * w;
  }

  // --- North Switchback ADA Ramp (road#1610) ---
  if (x >= -621.0 && x <= -599.0 && z >= 38.0 && z <= 51.5) {
    if (x >= -619.6 && x <= -616.4 && z <= 42.2) {
      const w = 1 - smooth(1.05, 1.65, Math.abs(x + 618.0));
      if (w > 0.001) return baseBowl * (1 - w);
    }
    const pUp = projectPolyline(x, z, NORTH_RAMP_UPPER);
    const pLo = projectPolyline(x, z, NORTH_RAMP_LOWER);
    const dMid = boxDist(x, z, NORTH_RAMP_MID.x0, NORTH_RAMP_MID.x1, NORTH_RAMP_MID.z0, NORTH_RAMP_MID.z1);
    const halfDrop = KRACH_LAWN_DROP * 0.5;
    if (dMid <= pUp.dist && dMid <= pLo.dist && dMid < 1.35) {
      const w = 1 - smooth(0.15, 1.25, dMid);
      return baseBowl + (halfDrop - baseBowl) * w;
    }
    if (pUp.dist <= pLo.dist && pUp.dist < RAMP_HALF_W + 0.9) {
      const target = halfDrop * pUp.u;
      const w = 1 - smooth(RAMP_HALF_W + 0.05, RAMP_HALF_W + 0.85, pUp.dist);
      return baseBowl + (target - baseBowl) * w;
    }
    if (pLo.dist < RAMP_HALF_W + 0.9) {
      const target = halfDrop + halfDrop * pLo.u;
      const w = 1 - smooth(RAMP_HALF_W + 0.05, RAMP_HALF_W + 0.85, pLo.dist);
      return baseBowl + (target - baseBowl) * w;
    }
  }

  // --- South Staircase & Top/Bottom Landings ---
  if (x >= SOUTH_STAIR.x - SOUTH_STAIR.halfW - 1.2 && x <= SOUTH_STAIR.x + SOUTH_STAIR.halfW + 1.2 && z >= 77.6 && z <= 91.2) {
    const wX = 1 - smooth(SOUTH_STAIR.halfW + 0.15, SOUTH_STAIR.halfW + 1.15, Math.abs(x - SOUTH_STAIR.x));
    let target;
    if (z >= SOUTH_STAIR.zTop) target = 0;
    else if (z <= SOUTH_STAIR.zBot) target = KRACH_LAWN_DROP;
    else target = KRACH_LAWN_DROP * (1 - (z - SOUTH_STAIR.zBot) / (SOUTH_STAIR.zTop - SOUTH_STAIR.zBot));
    if (wX > 0.001) return baseBowl + (target - baseBowl) * wX;
  }

  // --- South Bottom Landing connector (links South Stairs at x=-584.9 to South Ramp bottom at x=-592.3) ---
  if (x >= -593.8 && x <= -582.0 && z >= 77.2 && z <= 81.9) {
    const d = boxDist(x, z, -593.0, -582.7, 77.8, 81.4);
    const w = 1 - smooth(0.0, 0.75, d);
    if (w > 0.001) return baseBowl + (KRACH_LAWN_DROP - baseBowl) * w;
  }

  // --- South Switchback ADA Ramp (road#1608) ---
  if (x >= -611.0 && x <= -586.0 && z >= 77.2 && z <= 90.2) {
    const pUp = projectPolyline(x, z, SOUTH_RAMP_UPPER);
    const pLo = projectPolyline(x, z, SOUTH_RAMP_LOWER);
    const dMid = boxDist(x, z, SOUTH_RAMP_MID.x0, SOUTH_RAMP_MID.x1, SOUTH_RAMP_MID.z0, SOUTH_RAMP_MID.z1);
    const halfDrop = KRACH_LAWN_DROP * 0.5;
    if (dMid <= pUp.dist && dMid <= pLo.dist && dMid < 1.35) {
      const w = 1 - smooth(0.15, 1.25, dMid);
      return baseBowl + (halfDrop - baseBowl) * w;
    }
    if (pUp.dist <= pLo.dist && pUp.dist < RAMP_HALF_W + 0.9) {
      const target = halfDrop * pUp.u;
      const w = 1 - smooth(RAMP_HALF_W + 0.05, RAMP_HALF_W + 0.85, pUp.dist);
      return baseBowl + (target - baseBowl) * w;
    }
    if (pLo.dist < RAMP_HALF_W + 0.9) {
      const target = halfDrop + halfDrop * pLo.u;
      const w = 1 - smooth(RAMP_HALF_W + 0.05, RAMP_HALF_W + 0.85, pLo.dist);
      return baseBowl + (target - baseBowl) * w;
    }
  }

  return baseBowl;
}

// Suppresses redundant flat 2D OSM footway/steps ribbons strictly on our 3D Krach stairs & switchback ramps,
// while preserving all upper perimeter sidewalks AND the sunken diagonal lawn walkway (road#1607 across z=50.5..78.5).
export function isKrachStairOrRampSurface(type, mx, mz) {
  if (mx < -630.0 || mx > -581.5 || mz < 39.2 || mz > 89.2) return false;

  // North stairs (road#1609) & North bottom stair landing
  if (mx >= -628.0 && mx <= -622.6 && mz >= 41.5 && mz <= 50.3) return true;
  // North switchback ramp (road#1610)
  if (mx >= -620.0 && mx <= -599.5 && mz >= 40.0 && mz <= 50.3) {
    if (type === 'steps') return true;
    const pUp = projectPolyline(mx, mz, NORTH_RAMP_UPPER);
    const pLo = projectPolyline(mx, mz, NORTH_RAMP_LOWER);
    const dMid = boxDist(mx, mz, NORTH_RAMP_MID.x0, NORTH_RAMP_MID.x1, NORTH_RAMP_MID.z0, NORTH_RAMP_MID.z1);
    if (pUp.dist < 1.6 || pLo.dist < 1.6 || dMid < 1.4 || (Math.abs(mx + 618.0) < 1.2 && mz <= 42.5)) return true;
  }

  // South stairs (road#1606) & South bottom stair landing
  if (mx >= -587.6 && mx <= -582.2 && mz >= 78.5 && mz <= 88.8) return true;
  // South switchback ramp (road#1608)
  if (mx >= -610.2 && mx <= -584.4 && mz >= 78.4 && mz <= 88.8) {
    if (type === 'steps') return true;
    const pUp = projectPolyline(mx, mz, SOUTH_RAMP_UPPER);
    const pLo = projectPolyline(mx, mz, SOUTH_RAMP_LOWER);
    const dMid = boxDist(mx, mz, SOUTH_RAMP_MID.x0, SOUTH_RAMP_MID.x1, SOUTH_RAMP_MID.z0, SOUTH_RAMP_MID.z1);
    if (pUp.dist < 1.6 || pLo.dist < 1.6 || dMid < 1.4) return true;
  }

  return false;
}

// Clears trees/shrubs strictly inside our concrete stairs, ramps & cheek wall footprints
export function isKrachStructureTreeExclusion(x, z) {
  if (x < -630.5 || x > -581.0 || z < 38.8 || z > 90.2) return false;
  if (x >= -629.2 && x <= -621.4 && z >= 39.2 && z <= 51.6) return true;
  if (x >= -620.8 && x <= -599.0 && z >= 39.2 && z <= 51.4) return true;
  if (x >= -588.6 && x <= -581.2 && z >= 77.6 && z <= 90.0) return true;
  if (x >= -611.0 && x <= -584.2 && z >= 77.6 && z <= 89.6) return true;
  return false;
}

// Builds crisp 3D architectural North & South staircases, switchback ADA ramps, stepped limestone-capped
// retaining walls, terrain-pitched landings, and sleek dark tubular steel handrails on Krach Lawn.
export function buildKrachLawn(scene, world, finishMaterial) {
  const b = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, finishMaterial);
  const baseAt = (x, z) => world.ground(x, z) - krachLawnOffset(x, z);
  const SURFACE_Y = 0.286;

  // Helper: extruded ribbon prism from A -> B with exact top elevations yA, yB and solid skirt down to depth
  function addSlopedSlab(pA, pB, yA, yB, halfW, depth, topColor, sideColor, topFinish = 4, sideFinish = 4) {
    const dx = pB[0] - pA[0];
    const dz = pB[1] - pA[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const nx = (dz / len) * halfW;
    const nz = -(dx / len) * halfW;

    const aL = [pA[0] - nx, yA, pA[1] - nz];
    const aR = [pA[0] + nx, yA, pA[1] + nz];
    const bL = [pB[0] - nx, yB, pB[1] - nz];
    const bR = [pB[0] + nx, yB, pB[1] + nz];

    const aLb = [aL[0], yA - depth, aL[2]];
    const aRb = [aR[0], yA - depth, aR[2]];
    const bLb = [bL[0], yB - depth, bL[2]];
    const bRb = [bR[0], yB - depth, bR[2]];

    const pushQuad = (q0, q1, q2, q3, col, fin) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([
        ...q0, ...q1, ...q2,
        ...q0, ...q2, ...q3,
      ], 3));
      geo.computeVertexNormals();
      b.add(geo, col, fin);
    };

    // Ensure +Y upward normal for top face
    const cr = (bL[2] - aL[2]) * (aR[0] - aL[0]) - (bL[0] - aL[0]) * (aR[2] - aL[2]);
    if (cr >= 0) {
      pushQuad(aL, bL, bR, aR, topColor, topFinish);
      pushQuad(aLb, bLb, bL, aL, sideColor, sideFinish);
      pushQuad(bRb, aRb, aR, bR, sideColor, sideFinish);
      pushQuad(aRb, aLb, aL, aR, sideColor, sideFinish);
      pushQuad(bLb, bRb, bR, bL, sideColor, sideFinish);
    } else {
      pushQuad(aL, aR, bR, bL, topColor, topFinish);
      pushQuad(aL, bL, bLb, aLb, sideColor, sideFinish);
      pushQuad(bR, aR, aRb, bRb, sideColor, sideFinish);
      pushQuad(aR, aL, aLb, aRb, sideColor, sideFinish);
      pushQuad(bL, bR, bRb, bLb, sideColor, sideFinish);
    }
  }

  // Helper: pitched tubular steel handrail (top rail + ADA mid-rail + vertical stanchions)
  function addHandrail(pA, pB, yA, yB, railHeight = 0.90, postSpacing = 2.0) {
    const dx = pB[0] - pA[0];
    const dz = pB[1] - pA[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.25) return;
    const posts = Math.max(2, Math.round(len / postSpacing) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const px = pA[0] + dx * t;
      const pz = pA[1] + dz * t;
      const py = yA + (yB - yA) * t;
      b.box(0.055, railHeight + 0.08, 0.055, px, py + railHeight * 0.5 - 0.04, pz, railDark, 2);
    }
    const zAxis = new T.Vector3(0, 0, 1);
    for (const hOff of [railHeight, railHeight * 0.54]) {
      const vA = new T.Vector3(pA[0], yA + hOff, pA[1]);
      const vB = new T.Vector3(pB[0], yB + hOff, pB[1]);
      const dir = vB.clone().sub(vA);
      const dist = dir.length();
      if (dist < 0.05) continue;
      const mid = vA.clone().add(vB).multiplyScalar(0.5);
      const geo = new T.BoxGeometry(0.052, 0.052, dist);
      const q = new T.Quaternion().setFromUnitVectors(zAxis, dir.normalize());
      geo.applyQuaternion(q);
      geo.translate(mid.x, mid.y, mid.z);
      b.add(geo, railDark, 2);
    }
  }

  // Helper: architectural staircase with individual treads/risers, stepped limestone-capped cheek walls, and 3 handrails
  function buildStaircase({ x, zTop, zBot, halfW, wallT, steps, dirZ }) {
    const span = Math.abs(zBot - zTop);
    const treadD = span / steps;
    const yTop = baseAt(x, zTop) + SURFACE_Y + 0.012;
    const yBot = baseAt(x, zBot) + SURFACE_Y + 0.012 + KRACH_LAWN_DROP;

    // Solid concrete stair carriage beneath treads so zero side/bottom gaps exist
    addSlopedSlab([x, zTop], [x, zBot], yTop - 0.05, yBot - 0.05, halfW + 0.04, 1.6, wallConcrete, wallConcrete, 4, 4);

    // Individual concrete treads + recessed darker risers + dark anti-slip nosing strips
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const zMid = zTop + dirZ * (i + 0.5) * treadD;
      const treadY = yTop + (yBot - yTop) * t0;
      const nextY = yTop + (yBot - yTop) * t1;
      const riseH = Math.abs(treadY - nextY);
      // Solid riser/step body extending down into carriage
      b.box(halfW * 2, riseH + 0.28, treadD + 0.01, x, treadY - (riseH + 0.28) * 0.5, zMid, concreteRiser, 4);
      // Crisp slightly-overhanging brushed concrete tread top
      b.box(halfW * 2 + 0.02, 0.055, treadD + 0.035, x, treadY - 0.025, zMid, concreteTread, 4);
      // Subtle anti-slip dark nosing strip along the leading edge of each step
      const noseZ = zTop + dirZ * (i + 0.94) * treadD;
      b.box(halfW * 1.96, 0.022, 0.055, x, treadY + 0.008, noseZ, trimLine, 2);
    }

    // Sloped concrete cheek walls with overhanging Indiana limestone coping caps flanking both sides
    for (const side of [-1, 1]) {
      const wx = x + side * (halfW + wallT * 0.5);
      addSlopedSlab([wx, zTop - dirZ * 0.55], [wx, zBot + dirZ * 0.45], yTop + 0.44, yBot + 0.44, wallT * 0.5, 2.3, wallConcrete, wallConcrete, 4, 4);
      addSlopedSlab([wx, zTop - dirZ * 0.60], [wx, zBot + dirZ * 0.50], yTop + 0.54, yBot + 0.54, wallT * 0.5 + 0.06, 0.11, limestoneCap, limestoneCap, 3, 3);
      addHandrail([x + side * (halfW - 0.14), zTop], [x + side * (halfW - 0.14), zBot], yTop, yBot, 0.90, 2.0);
    }
    // Center dividing steel handrail
    addHandrail([x, zTop], [x, zBot], yTop, yBot, 0.90, 2.0);
  }

  // Helper: ADA switchback ramp leg with concrete slab, raised limestone-capped wheel-stop curbs, retaining skirt & double-sided handrails
  function buildRampPolyline(pts, dropStart, dropEnd) {
    let totalLen = 0;
    for (let i = 1; i < pts.length; i++) {
      totalLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const pA = pts[i - 1];
      const pB = pts[i];
      const segLen = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
      if (segLen < 0.05) continue;
      const u0 = acc / totalLen;
      const u1 = (acc + segLen) / totalLen;
      const yA = baseAt(pA[0], pA[1]) + SURFACE_Y + 0.015 + dropStart + (dropEnd - dropStart) * u0;
      const yB = baseAt(pB[0], pB[1]) + SURFACE_Y + 0.015 + dropStart + (dropEnd - dropStart) * u1;

      addSlopedSlab(pA, pB, yA, yB, RAMP_HALF_W, 1.9, concreteTop, wallConcrete, 4, 4);

      const nx = (pB[1] - pA[1]) / segLen;
      const nz = -(pB[0] - pA[0]) / segLen;
      for (const side of [-1, 1]) {
        const cxA = pA[0] + nx * side * (RAMP_HALF_W + 0.11);
        const czA = pA[1] + nz * side * (RAMP_HALF_W + 0.11);
        const cxB = pB[0] + nx * side * (RAMP_HALF_W + 0.11);
        const czB = pB[1] + nz * side * (RAMP_HALF_W + 0.11);
        addSlopedSlab([cxA, czA], [cxB, czB], yA + 0.14, yB + 0.14, 0.11, 2.0, limestoneCap, wallConcrete, 3, 4);
        const rxA = pA[0] + nx * side * (RAMP_HALF_W + 0.09);
        const rzA = pA[1] + nz * side * (RAMP_HALF_W + 0.09);
        const rxB = pB[0] + nx * side * (RAMP_HALF_W + 0.09);
        const rzB = pB[1] + nz * side * (RAMP_HALF_W + 0.09);
        addHandrail([rxA, rzA], [rxB, rzB], yA + 0.12, yB + 0.12, 0.86, 2.2);
      }
      acc += segLen;
    }
  }

  // Helper: terrain-pitched concrete landing pad following gentle natural E-W baseGround slope seamlessly
  function buildLanding(x0, x1, z0, z1, dropOffset, borderSides = []) {
    const cz = (z0 + z1) * 0.5;
    const d = z1 - z0;
    const yL = baseAt(x0, cz) + SURFACE_Y + 0.012 + dropOffset;
    const yR = baseAt(x1, cz) + SURFACE_Y + 0.012 + dropOffset;
    addSlopedSlab([x0, cz], [x1, cz], yL, yR, d * 0.5, 1.85, concreteTop, wallConcrete, 4, 4);

    for (const side of borderSides) {
      if (side === 'E') {
        addSlopedSlab([x1 + 0.11, z0 - 0.11], [x1 + 0.11, z1 + 0.11], yR + 0.14, yR + 0.14, 0.11, 1.95, limestoneCap, wallConcrete, 3, 4);
        addHandrail([x1 + 0.09, z0], [x1 + 0.09, z1], yR + 0.12, yR + 0.12, 0.86, 1.9);
      } else if (side === 'W') {
        addSlopedSlab([x0 - 0.11, z0 - 0.11], [x0 - 0.11, z1 + 0.11], yL + 0.14, yL + 0.14, 0.11, 1.95, limestoneCap, wallConcrete, 3, 4);
        addHandrail([x0 - 0.09, z0], [x0 - 0.09, z1], yL + 0.12, yL + 0.12, 0.86, 1.9);
      } else if (side === 'N') {
        addSlopedSlab([x0, z0 - 0.11], [x1, z0 - 0.11], yL + 0.14, yR + 0.14, 0.11, 1.95, limestoneCap, wallConcrete, 3, 4);
        addHandrail([x0, z0 - 0.09], [x1, z0 - 0.09], yL + 0.12, yR + 0.12, 0.86, 1.9);
      } else if (side === 'S') {
        addSlopedSlab([x0, z1 + 0.11], [x1, z1 + 0.11], yL + 0.14, yR + 0.14, 0.11, 1.95, limestoneCap, wallConcrete, 3, 4);
        addHandrail([x0, z1 + 0.09], [x1, z1 + 0.09], yL + 0.12, yR + 0.12, 0.86, 1.9);
      }
    }
  }

  // =========================================================================
  // 1. NORTH SIDE (Wiley Dining Court side, z = 38.2 .. 51.2)
  // =========================================================================
  // Top approach apron connecting Wiley sidewalk (road#1593 & road#1886) flush to top of North Stairs
  buildLanding(NORTH_STAIR.x - NORTH_STAIR.halfW - 0.20, NORTH_STAIR.x + NORTH_STAIR.halfW + 0.20, 38.6, 42.20, 0);
  // North Staircase descending south into Krach Lawn (-1.65 m)
  buildStaircase({ ...NORTH_STAIR, steps: 10, dirZ: 1 });
  // North Bottom Plaza Landing uniting bottom of North Stairs (x=-625.3) & North Ramp (x=-619.1) into road#1607
  buildLanding(-628.0, -618.2, 47.9, 51.2, KRACH_LAWN_DROP);

  // North Switchback ADA Ramp: upper entry apron + Leg 1 -> East Mid-Landing -> Leg 2
  buildLanding(-619.2, -616.8, 38.2, 42.3, 0);
  buildRampPolyline(NORTH_RAMP_UPPER, 0, KRACH_LAWN_DROP * 0.5);
  buildLanding(NORTH_RAMP_MID.x0, NORTH_RAMP_MID.x1, NORTH_RAMP_MID.z0, NORTH_RAMP_MID.z1, KRACH_LAWN_DROP * 0.5, ['E', 'N', 'S']);
  buildRampPolyline(NORTH_RAMP_LOWER, KRACH_LAWN_DROP * 0.5, KRACH_LAWN_DROP);

  // =========================================================================
  // 2. SOUTH SIDE (Krach Leadership Center / Winifred Parker side, z = 77.7 .. 91.4)
  // =========================================================================
  // South Bottom Plaza Landing uniting road#1607, bottom of South Ramp (x=-592.3) & bottom of South Stairs (x=-584.9)
  buildLanding(-593.2, -582.6, 77.7, 81.7, KRACH_LAWN_DROP);
  // South Staircase ascending south out of Krach Lawn back up to Krach Leadership Center promenade
  buildStaircase({ ...SOUTH_STAIR, steps: 11, dirZ: -1 });
  // Top approach apron merging seamlessly with wide promenade road#1296 & road#1295
  buildLanding(SOUTH_STAIR.x - SOUTH_STAIR.halfW - 0.30, SOUTH_STAIR.x + SOUTH_STAIR.halfW + 0.30, 88.15, 91.8, 0);

  // South Switchback ADA Ramp: upper entry west of South stair cheek wall -> Leg 1 -> West Mid-Landing -> Leg 2
  buildLanding(-589.6, -587.3, 88.0, 91.8, 0);
  buildRampPolyline(SOUTH_RAMP_UPPER, 0, KRACH_LAWN_DROP * 0.5);
  buildLanding(SOUTH_RAMP_MID.x0, SOUTH_RAMP_MID.x1, SOUTH_RAMP_MID.z0, SOUTH_RAMP_MID.z1, KRACH_LAWN_DROP * 0.5, ['W', 'N', 'S']);
  buildRampPolyline(SOUTH_RAMP_LOWER, KRACH_LAWN_DROP * 0.5, KRACH_LAWN_DROP);

  // Seal the two narrow OSM area#432 grass cutout tails extending beyond the North & South switchback mid-landings
  // so underlying terrainChunks/landcover never peeks through as a gray strip beside the ramp landings.
  function addTurfPatch(x0, x1, z0, z1, segX = 6, segZ = 3) {
    const turfColor = '#505d46';
    const pos = [];
    for (let ix = 0; ix < segX; ix++) {
      const xa = x0 + (x1 - x0) * (ix / segX);
      const xb = x0 + (x1 - x0) * ((ix + 1) / segX);
      for (let iz = 0; iz < segZ; iz++) {
        const za = z0 + (z1 - z0) * (iz / segZ);
        const zb = z0 + (z1 - z0) * ((iz + 1) / segZ);
        const ya = baseAt(xa, za) + krachLawnOffset(xa, za) + 0.145;
        const yb = baseAt(xb, za) + krachLawnOffset(xb, za) + 0.145;
        const yc = baseAt(xb, zb) + krachLawnOffset(xb, zb) + 0.145;
        const yd = baseAt(xa, zb) + krachLawnOffset(xa, zb) + 0.145;
        // Upward +Y winding: (A, D, C) & (A, C, B)
        pos.push(xa, ya, za, xa, yd, zb, xb, yc, zb);
        pos.push(xa, ya, za, xb, yc, zb, xb, yb, za);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    b.add(geo, turfColor, 0);
  }
  addTurfPatch(-600.4, -590.8, 44.3, 47.6, 6, 3);
  addTurfPatch(-618.4, -609.4, 81.5, 84.4, 6, 3);

  return b.finish('Krach Lawn Sunken Stairs & ADA Ramps');
}
