import * as T from 'three';
import { isPmuGrantFlushCurb } from './landmarks/pmu-east-portecochere.js';

const CELL_SIZE = 250;
const VEHICLE_STREET_TYPES = new Set([
  'primary', 'secondary', 'tertiary', 'residential',
  'unclassified', 'living_street', 'trunk',
  'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link',
]);
const WALK_CROSSING_TYPES = new Set(['footway', 'pedestrian', 'cycleway']);
const CURB_BREAK_TYPES = new Set([...VEHICLE_STREET_TYPES, 'service']);
const WALK_CURB_BREAK_TYPES = new Set(['footway', 'cycleway', 'pedestrian', 'steps']);
const BRICK_CROSSWALK_STREETS = /mitch daniels|state st|grant st|university st|northwestern|pierce|chauncey/i;
const PRIORITY_CAMPUS_STREETS = /mitch daniels|state st|northwestern|grant st|stadium ave|jischke|university st|oval dr|wood st|pierce|chauncey|russell st|waldron|marsteller|harrison st|williams st|3rd st|fowler/i;

const PAINT_Y_OFFSET = 0.321;
const BRICK_Y_OFFSET = 0.314;
const CURB_INNER_INSET = 0.04;
const CURB_BEVEL_W = 0.04;
const CURB_TOTAL_W = 0.22;
const CURB_BOT_Y = 0.24;
const CURB_TOP_Y = 0.39;
const CURB_BACK_BOT_Y = 0.22;

const cellKey = (x, z, size = CELL_SIZE) => Math.floor(x / size) + ',' + Math.floor(z / size);

function addToGrid(grid, x, z, size, value) {
  const k = cellKey(x, z, size);
  let bucket = grid.get(k);
  if (!bucket) { bucket = []; grid.set(k, bucket); }
  bucket.push(value);
}

function queryGrid(grid, minX, minZ, maxX, maxZ, size, out) {
  out.length = 0;
  const x0 = Math.floor(minX / size), x1 = Math.floor(maxX / size);
  const z0 = Math.floor(minZ / size), z1 = Math.floor(maxZ / size);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const b = grid.get(gx + ',' + gz);
      if (!b) continue;
      for (let i = 0; i < b.length; i++) out.push(b[i]);
    }
  }
  return out;
}

function addSegToGrid(grid, seg, size, pad = 0) {
  const x0 = Math.floor((Math.min(seg.ax, seg.bx) - pad) / size);
  const x1 = Math.floor((Math.max(seg.ax, seg.bx) + pad) / size);
  const z0 = Math.floor((Math.min(seg.az, seg.bz) - pad) / size);
  const z1 = Math.floor((Math.max(seg.az, seg.bz) + pad) / size);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const k = gx + ',' + gz;
      let b = grid.get(k);
      if (!b) { b = []; grid.set(k, b); }
      b.push(seg);
    }
  }
}

// 2D segment-segment intersection: returns { t, u, x, z } or null.
function intersect2D(ax, az, bx, bz, cx, cz, dx, dz) {
  const rx = bx - ax, rz = bz - az;
  const sx = dx - cx, sz = dz - cz;
  const denom = rx * sz - rz * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = cx - ax, qpz = cz - az;
  const t = (qpx * sz - qpz * sx) / denom;
  const u = (qpx * rz - qpz * rx) / denom;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, u, x: ax + t * rx, z: az + t * rz };
}

function mergeExclusions(intervals, length, out, minKeep = 0.35, edgeMinKeep = minKeep) {
  out.length = 0;
  if (!intervals.length) {
    if (length > edgeMinKeep) out.push([0, length]);
    return out;
  }
  intervals.sort((a, b) => a[0] - b[0]);
  let cursor = 0;
  for (let i = 0; i < intervals.length; i++) {
    const a = Math.max(0, intervals[i][0]);
    const b = Math.min(length, intervals[i][1]);
    if (b <= cursor) continue;
    const req = cursor <= 0.05 ? edgeMinKeep : minKeep;
    if (a > cursor + req) out.push([cursor, a]);
    if (b > cursor) cursor = b;
  }
  if (length - cursor > edgeMinKeep) out.push([cursor, length]);
  return out;
}

function isCampusCore(x, z) {
  return x > -740 && x < 740 && z > -540 && z < 780;
}

export function buildRoadMarkings(scene, world) {
  const ground = world.ground;
  const roads = world.roads || [];
  const traffic = world.traffic || [];

  // Shared materials (3 total across entire campus: vertex-colored paint, brick paver crosswalk beds, 3D concrete curbs).
  const paintMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const brickCrosswalkMaterial = new T.MeshStandardMaterial({
    color: '#7d5246',
    roughness: 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const curbMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
  });

  // Precomputed linear RGB vertex colors (zero per-vertex Color allocations).
  const cWhite = new T.Color('#e8e6de');
  const cEdgeWhite = new T.Color('#dfddd5');
  const cYellow = new T.Color('#d9a73a');
  const cCurbTop = new T.Color('#c4c0b5');
  const cCurbFace = new T.Color('#9e9a90');
  const cCurbBack = new T.Color('#928e85');

  const whiteRGB = [cWhite.r, cWhite.g, cWhite.b];
  const edgeRGB = [cEdgeWhite.r, cEdgeWhite.g, cEdgeWhite.b];
  const yellowRGB = [cYellow.r, cYellow.g, cYellow.b];
  const curbTopRGB = [cCurbTop.r, cCurbTop.g, cCurbTop.b];
  const curbFaceRGB = [cCurbFace.r, cCurbFace.g, cCurbFace.b];
  const curbBackRGB = [cCurbBack.r, cCurbBack.g, cCurbBack.b];

  // Cell accumulators keyed by 250m grid cell.
  const paintCells = new Map();
  const brickCells = new Map();
  const curbCells = new Map();

  function getCellBuf(map, x, z, hasColor, forcedKey) {
    const k = forcedKey || cellKey(x, z, CELL_SIZE);
    let buf = map.get(k);
    if (!buf) {
      buf = hasColor ? { pos: [], col: [] } : { pos: [] };
      map.set(k, buf);
    }
    return buf;
  }

  function pushTri(buf, ax, ay, az, bx, by, bz, cx, cy, cz, rgb) {
    const p = buf.pos;
    p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    if (rgb) {
      const c = buf.col;
      c.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
    }
  }

  // Upward-facing (+Y) terrain-following flat quad from a->b along tangent (tx, tz), right vector (rx, rz) = (-tz, tx).
  function pushFlatQuad(map, ax, az, bx, bz, rx, rz, halfW, yOff, rgb, forcedKey) {
    const buf = getCellBuf(map, (ax + bx) * 0.5, (az + bz) * 0.5, !!rgb, forcedKey);
    const ox = rx * halfW, oz = rz * halfW;
    const aLx = ax - ox, aLz = az - oz;
    const aRx = ax + ox, aRz = az + oz;
    const bLx = bx - ox, bLz = bz - oz;
    const bRx = bx + ox, bRz = bz + oz;
    const aLy = ground(aLx, aLz) + yOff;
    const aRy = ground(aRx, aRz) + yOff;
    const bLy = ground(bLx, bLz) + yOff;
    const bRy = ground(bRx, bRz) + yOff;
    // CCW upward (+Y) winding: (aL, bR, bL) and (aL, aR, bR)
    pushTri(buf, aLx, aLy, aLz, bRx, bRy, bRz, bLx, bLy, bLz, rgb);
    pushTri(buf, aLx, aLy, aLz, aRx, aRy, aRz, bRx, bRy, bRz, rgb);
  }

  // Terrain-subdivided flat paint ribbon along a segment interval [s0, s1] at lateral offset `lat` along right vector (rx, rz).
  function pushPaintRibbon(ax, az, tx, tz, rx, rz, s0, s1, lat, halfW, rgb) {
    const span = s1 - s0;
    if (span < 0.25) return;
    const steps = Math.max(1, Math.ceil(span / 5.0));
    const latX = rx * lat, latZ = rz * lat;
    for (let i = 0; i < steps; i++) {
      const d0 = s0 + (span * i) / steps;
      const d1 = s0 + (span * (i + 1)) / steps;
      pushFlatQuad(
        paintCells,
        ax + tx * d0 + latX, az + tz * d0 + latZ,
        ax + tx * d1 + latX, az + tz * d1 + latZ,
        rx, rz, halfW, PAINT_Y_OFFSET, rgb
      );
    }
  }

  // 3D beveled concrete curb ribbon along [s0, s1] on `side` (-1 = left of tangent, +1 = right of tangent).
  function pushCurbRibbon(ax, az, tx, tz, rx, rz, s0, s1, halfRoadW, side) {
    const span = s1 - s0;
    if (span < 0.6) return;
    const steps = Math.max(1, Math.ceil(span / 6.5));
    const mx = ax + tx * ((s0 + s1) * 0.5) + rx * (side * halfRoadW);
    const mz = az + tz * ((s0 + s1) * 0.5) + rz * (side * halfRoadW);
    if (isPmuGrantFlushCurb(mx, mz)) return;
    const buf = getCellBuf(curbCells, mx, mz, true);

    // Orient ribbon so `out` always points to the RIGHT of travel (ut), giving consistent outward CCW normals.
    const outX = rx * side, outZ = rz * side;
    const inner = halfRoadW - CURB_INNER_INSET;
    const lip = inner + CURB_BEVEL_W;
    const outer = inner + CURB_TOTAL_W;

    const sampleProfile = (d) => {
      const cx = ax + tx * d, cz = az + tz * d;
      const x0 = cx + outX * inner, z0 = cz + outZ * inner;
      const x1 = cx + outX * lip, z1 = cz + outZ * lip;
      const x2 = cx + outX * outer, z2 = cz + outZ * outer;
      const gIn = ground(x0, z0);
      const gOut = ground(x2, z2);
      const gMid = (gIn + gOut) * 0.5;
      return [
        x0, gIn + CURB_BOT_Y, z0,
        x1, gMid + CURB_TOP_Y, z1,
        x2, gOut + CURB_TOP_Y, z2,
        x2, gOut + CURB_BACK_BOT_Y, z2,
      ];
    };

    const emitCap = (p, flip) => {
      // Closed end-cap quad (p0, p1, p2, p3)
      if (!flip) {
        pushTri(buf, p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], curbFaceRGB);
        pushTri(buf, p[0], p[1], p[2], p[6], p[7], p[8], p[9], p[10], p[11], curbFaceRGB);
      } else {
        pushTri(buf, p[0], p[1], p[2], p[6], p[7], p[8], p[3], p[4], p[5], curbFaceRGB);
        pushTri(buf, p[0], p[1], p[2], p[9], p[10], p[11], p[6], p[7], p[8], curbFaceRGB);
      }
    };

    // Walk along s in direction that puts `out` to the right of step vector:
    // side === +1: s0 -> s1; side === -1: s1 -> s0.
    let prev = sampleProfile(side > 0 ? s0 : s1);
    emitCap(prev, true);

    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const d = side > 0 ? s0 + span * f : s1 - span * f;
      const cur = sampleProfile(d);

      // Face 1: Beveled road-facing curb cheek (p0 -> p1)
      pushTri(buf, prev[0], prev[1], prev[2], cur[3], cur[4], cur[5], cur[0], cur[1], cur[2], curbFaceRGB);
      pushTri(buf, prev[0], prev[1], prev[2], prev[3], prev[4], prev[5], cur[3], cur[4], cur[5], curbFaceRGB);

      // Face 2: Flat top cap (p1 -> p2)
      pushTri(buf, prev[3], prev[4], prev[5], cur[6], cur[7], cur[8], cur[3], cur[4], cur[5], curbTopRGB);
      pushTri(buf, prev[3], prev[4], prev[5], prev[6], prev[7], prev[8], cur[6], cur[7], cur[8], curbTopRGB);

      // Face 3: Back skirt down into lawn/sidewalk (p2 -> p3)
      pushTri(buf, prev[6], prev[7], prev[8], cur[9], cur[10], cur[11], cur[6], cur[7], cur[8], curbBackRGB);
      pushTri(buf, prev[6], prev[7], prev[8], prev[9], prev[10], prev[11], cur[9], cur[10], cur[11], curbBackRGB);

      prev = cur;
    }
    emitCap(prev, false);
  }

  // ---------------------------------------------------------------------------
  // 1. Collect vehicle street segments & build spatial indexes + node graph
  // ---------------------------------------------------------------------------
  const streetSegs = [];
  const curbBreakSegs = [];
  const streetSegGrid = new Map();
  const curbBreakGrid = new Map();

  let segIdCounter = 0;
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const [type, name, width, points, , oneway = 0, lanes = 0] = roads[rIdx];
    if (type === 'corridor' || /tunnel/i.test(name || '')) continue;
    const isVehicleStreet = VEHICLE_STREET_TYPES.has(type) && width >= 5.0;
    const isWalkBreak = WALK_CURB_BREAK_TYPES.has(type) && width >= 1.5;
    const isCurbBreaker = (CURB_BREAK_TYPES.has(type) && width >= 4.0) || isWalkBreak;
    if (!isVehicleStreet && !isCurbBreaker) continue;

    for (let j = 1; j < points.length; j++) {
      const [ax, az] = points[j - 1];
      const [bx, bz] = points[j];
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const seg = {
        id: segIdCounter++,
        roadIdx: rIdx,
        type,
        name: name || '',
        width,
        oneway: oneway || 0,
        lanes: lanes || 0,
        isWalk: isWalkBreak,
        ax, az, bx, bz,
        tx: dx / len,
        tz: dz / len,
        rx: -dz / len,
        rz: dx / len,
        len,
      };
      if (isCurbBreaker) {
        curbBreakSegs.push(seg);
        addSegToGrid(curbBreakGrid, seg, 16, width * 0.5 + 1.5);
      }
      if (isVehicleStreet) {
        streetSegs.push(seg);
        addSegToGrid(streetSegGrid, seg, 16, width * 0.5 + 2.0);
      }
    }
  }

  // Build snapped intersection node graph (1.5m snap + merge neighbors within 2.4m).
  const nodeSnapGrid = new Map();
  const allNodes = [];
  const SNAP = 1.5;

  function findOrCreateNode(x, z) {
    const gx = Math.round(x / SNAP), gz = Math.round(z / SNAP);
    let best = null, bestD2 = 2.4 * 2.4;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const list = nodeSnapGrid.get((gx + dx) + ',' + (gz + dz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const n = list[i];
          const d2 = (n.x - x) ** 2 + (n.z - z) ** 2;
          if (d2 < bestD2) { bestD2 = d2; best = n; }
        }
      }
    }
    if (best) {
      const c = best.count + 1;
      best.x = (best.x * best.count + x) / c;
      best.z = (best.z * best.count + z) / c;
      best.count = c;
      return best;
    }
    const node = { id: allNodes.length, x, z, count: 1, arms: [], maxWidth: 0, controlled: false, isIntersection: false };
    allNodes.push(node);
    const k = gx + ',' + gz;
    let bucket = nodeSnapGrid.get(k);
    if (!bucket) { bucket = []; nodeSnapGrid.set(k, bucket); }
    bucket.push(node);
    return node;
  }

  function addArm(node, tx, tz, width, name, segLen, segId, outFlow = 0) {
    if (width > node.maxWidth) node.maxWidth = width;
    for (let i = 0; i < node.arms.length; i++) {
      const a = node.arms[i];
      if (a.tx * tx + a.tz * tz > 0.95) {
        if (width > a.width) { a.width = width; a.name = name || a.name; }
        if (segLen > a.segLen) a.segLen = segLen;
        if (a.outFlow !== outFlow) a.outFlow = 0;
        return;
      }
    }
    node.arms.push({ tx, tz, width, name, segLen, segId, outFlow });
  }

  for (let i = 0; i < streetSegs.length; i++) {
    const s = streetSegs[i];
    const na = findOrCreateNode(s.ax, s.az);
    const nb = findOrCreateNode(s.bx, s.bz);
    // outFlow: +1 = one-way exiting node along arm.t; -1 = one-way entering node along -arm.t; 0 = two-way
    addArm(na, s.tx, s.tz, s.width, s.name, s.len, s.id, s.oneway);
    addArm(nb, -s.tx, -s.tz, s.width, s.name, s.len, s.id, -s.oneway);
  }

  // Classify true intersections & index them spatially.
  const intersections = [];
  const intersectionGrid = new Map();
  for (let i = 0; i < allNodes.length; i++) {
    const n = allNodes[i];
    const deg = n.arms.length;
    let isInter = deg >= 3;
    if (!isInter && deg === 2) {
      const a = n.arms[0], b = n.arms[1];
      const dot = a.tx * b.tx + a.tz * b.tz;
      if (a.name && b.name && a.name !== b.name && dot > -0.78) isInter = true;
    }
    if (isInter) {
      n.isIntersection = true;
      intersections.push(n);
      addToGrid(intersectionGrid, n.x, n.z, 24, n);
    }
  }

  // Match traffic signals & stop signs to nearest intersection nodes (or collect mid-block controls).
  const midBlockControls = [];
  const queryBuf = [];
  for (let i = 0; i < traffic.length; i++) {
    const ctrl = traffic[i];
    queryGrid(intersectionGrid, ctrl.x - 15, ctrl.z - 15, ctrl.x + 15, ctrl.z + 15, 24, queryBuf);
    let nearest = null, bestD = 14.5;
    for (let j = 0; j < queryBuf.length; j++) {
      const n = queryBuf[j];
      const d = Math.hypot(n.x - ctrl.x, n.z - ctrl.z);
      if (d < bestD) { bestD = d; nearest = n; }
    }
    if (nearest) {
      nearest.controlled = true;
    } else {
      midBlockControls.push(ctrl);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Detect & deduplicate crosswalks (intersections, signals/stops, walkways)
  // ---------------------------------------------------------------------------
  const crosswalks = [];
  const crosswalkGrid = new Map();
  const CW_DEDUP_DIST = 6.5;

  function registerCrosswalk(cx, cz, tx, tz, roadWidth, streetName, controlled, approachDir, sourceNodeId, onewayFlow = 0) {
    if (roadWidth < 5.0) return;
    // Do not drop a crosswalk inside a DIFFERENT intersection's box.
    queryGrid(intersectionGrid, cx - 12, cz - 12, cx + 12, cz + 12, 24, queryBuf);
    for (let i = 0; i < queryBuf.length; i++) {
      const n = queryBuf[i];
      if (n.id === sourceNodeId) continue;
      const d = Math.hypot(n.x - cx, n.z - cz);
      if (d < n.maxWidth * 0.5 + 0.9) return;
    }

    const brick = BRICK_CROSSWALK_STREETS.test(streetName) && isCampusCore(cx, cz);

    // Deduplicate within ~6.5m so crosswalks never double-stack.
    queryGrid(crosswalkGrid, cx - CW_DEDUP_DIST - 1, cz - CW_DEDUP_DIST - 1, cx + CW_DEDUP_DIST + 1, cz + CW_DEDUP_DIST + 1, 10, queryBuf);
    for (let i = 0; i < queryBuf.length; i++) {
      const existing = queryBuf[i];
      const d = Math.hypot(existing.cx - cx, existing.cz - cz);
      if (d < CW_DEDUP_DIST) {
        if (controlled) existing.controlled = true;
        if (brick) existing.brick = true;
        return;
      }
    }

    const cw = {
      cx, cz, tx, tz,
      rx: -tz, rz: tx,
      width: roadWidth,
      name: streetName,
      controlled: !!controlled,
      brick,
      approachDir, // +1: intersection arm (outgoing t); 0: mid-block
      onewayFlow,  // for intersection: +1 exiting, -1 incoming, 0 two-way; for mid-block: +1/+t, -1/-t, 0 two-way
    };
    crosswalks.push(cw);
    addToGrid(crosswalkGrid, cx, cz, 10, cw);
  }

  // Source A: Street intersections (setback cleanly past perpendicular road edge).
  for (let i = 0; i < intersections.length; i++) {
    const n = intersections[i];
    for (let aIdx = 0; aIdx < n.arms.length; aIdx++) {
      const arm = n.arms[aIdx];
      if (arm.width < 5.5) continue;
      // Estimate perpendicular cross-street width for clean curb-line setback.
      let crossW = 6.0;
      for (let bIdx = 0; bIdx < n.arms.length; bIdx++) {
        if (bIdx === aIdx) continue;
        const other = n.arms[bIdx];
        const dot = Math.abs(arm.tx * other.tx + arm.tz * other.tz);
        if (dot < 0.78 && other.width > crossW) crossW = other.width;
      }
      const setback = Math.min(6.4, Math.max(3.1, crossW * 0.5 + 1.35));
      if (arm.segLen < setback + 1.4) continue;
      const cx = n.x + arm.tx * setback;
      const cz = n.z + arm.tz * setback;
      const isControlled = n.controlled || (arm.width >= 8.0 && crossW >= 8.0);
      registerCrosswalk(cx, cz, arm.tx, arm.tz, arm.width, arm.name, isControlled, 1, n.id, arm.outFlow || 0);
    }
  }

  // Source B: Mid-block traffic signals & stop signs.
  for (let i = 0; i < midBlockControls.length; i++) {
    const ctrl = midBlockControls[i];
    queryGrid(streetSegGrid, ctrl.x - 14, ctrl.z - 14, ctrl.x + 14, ctrl.z + 14, 16, queryBuf);
    let bestSeg = null, bestD = 12.0, bestT = 0.5;
    for (let j = 0; j < queryBuf.length; j++) {
      const s = queryBuf[j];
      if (s.width < 5.5) continue;
      const proj = ((ctrl.x - s.ax) * s.tx + (ctrl.z - s.az) * s.tz);
      const clamped = Math.max(0, Math.min(s.len, proj));
      const px = s.ax + s.tx * clamped, pz = s.az + s.tz * clamped;
      const d = Math.hypot(ctrl.x - px, ctrl.z - pz);
      if (d < bestD) { bestD = d; bestSeg = s; bestT = clamped; }
    }
    if (bestSeg) {
      const cx = bestSeg.ax + bestSeg.tx * bestT;
      const cz = bestSeg.az + bestSeg.tz * bestT;
      registerCrosswalk(cx, cz, bestSeg.tx, bestSeg.tz, bestSeg.width, bestSeg.name, true, 0, -1, bestSeg.oneway || 0);
    }
  }

  // Source C: Campus pedestrian walkways / bikeways crossing or meeting streets.
  const seenSegIds = new Set();
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const [type, , , points] = roads[rIdx];
    if (!WALK_CROSSING_TYPES.has(type)) continue;
    for (let j = 1; j < points.length; j++) {
      const [wx0, wz0] = points[j - 1];
      const [wx1, wz1] = points[j];
      const wdx = wx1 - wx0, wdz = wz1 - wz0;
      const wLen = Math.hypot(wdx, wdz);
      if (wLen < 0.4) continue;
      const wtx = wdx / wLen, wtz = wdz / wLen;

      const minX = Math.min(wx0, wx1) - 6, maxX = Math.max(wx0, wx1) + 6;
      const minZ = Math.min(wz0, wz1) - 6, maxZ = Math.max(wz0, wz1) + 6;
      queryGrid(streetSegGrid, minX, minZ, maxX, maxZ, 16, queryBuf);
      seenSegIds.clear();

      for (let k = 0; k < queryBuf.length; k++) {
        const s = queryBuf[k];
        if (s.width < 5.5 || seenSegIds.has(s.id)) continue;
        seenSegIds.add(s.id);

        const crossMag = Math.abs(wtx * s.tz - wtz * s.tx);
        if (crossMag < 0.35) continue;

        const isPriority = PRIORITY_CAMPUS_STREETS.test(s.name);
        const hit = intersect2D(s.ax, s.az, s.bx, s.bz, wx0, wz0, wx1, wz1);
        if (hit && hit.t > 0.04 && hit.t < 0.96) {
          registerCrosswalk(hit.x, hit.z, s.tx, s.tz, s.width, s.name, isPriority && s.width >= 8.5, 0, -1, s.oneway || 0);
          continue;
        }
        // Check endpoints touching priority campus street edges (footways ending at curb lines).
        if (!isPriority || crossMag < 0.5) continue;
        for (let end = 0; end < 2; end++) {
          const ex = end === 0 ? wx0 : wx1;
          const ez = end === 0 ? wz0 : wz1;
          const proj = (ex - s.ax) * s.tx + (ez - s.az) * s.tz;
          if (proj < 1.5 || proj > s.len - 1.5) continue;
          const px = s.ax + s.tx * proj, pz = s.az + s.tz * proj;
          const dist = Math.hypot(ex - px, ez - pz);
          if (dist < s.width * 0.5 + 0.85) {
            registerCrosswalk(px, pz, s.tx, s.tz, s.width, s.name, s.width >= 9.0, 0, -1, s.oneway || 0);
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Emit Crosswalk Geometry (Brick Beds + Continental Ladder Bars + Stop Bars)
  // ---------------------------------------------------------------------------
  let brickCrosswalkCount = 0;
  let stopBarCount = 0;

  for (let i = 0; i < crosswalks.length; i++) {
    const cw = crosswalks[i];
    const { cx, cz, tx, tz, rx, rz, width, controlled, brick, approachDir } = cw;

    // Authentic Purdue / State Street Redevelopment terracotta-brick paver crosswalk bed.
    // Subdivide across width (<=2.2m) and length (2 slices) so crosswalks hug convex hill crests (e.g. Chauncey Hill) cleanly.
    if (brick) {
      brickCrosswalkCount++;
      const bedHalfL = 1.58; // 3.16m along street framing the 2.60m white bars
      const bedSpan = width - 0.36;
      const strips = Math.max(2, Math.ceil(bedSpan / 2.2));
      const stripW = bedSpan / strips;
      for (let st = 0; st < strips; st++) {
        const lat = -bedSpan * 0.5 + stripW * (st + 0.5);
        for (let sl = 0; sl < 2; sl++) {
          const d0 = -bedHalfL + bedHalfL * sl;
          const d1 = d0 + bedHalfL;
          const bx0 = cx + tx * d0 + rx * lat;
          const bz0 = cz + tz * d0 + rz * lat;
          const bx1 = cx + tx * d1 + rx * lat;
          const bz1 = cz + tz * d1 + rz * lat;
          pushFlatQuad(brickCells, bx0, bz0, bx1, bz1, rx, rz, stripW * 0.5, BRICK_Y_OFFSET, null, 'core');
        }
      }
    }

    // Continental / Zebra ladder bars: 0.48m wide x 2.60m long, spaced every 1.05m across road width.
    const barW = 0.48;
    const barHalfL = 1.30;
    const pitch = 1.05;
    const usable = Math.max(barW, width - 0.72);
    const barCount = Math.max(3, Math.floor((usable - barW) / pitch) + 1);
    const totalSpan = (barCount - 1) * pitch;
    for (let b = 0; b < barCount; b++) {
      const lat = -totalSpan * 0.5 + b * pitch;
      for (let sl = 0; sl < 2; sl++) {
        const d0 = -barHalfL + barHalfL * sl;
        const d1 = d0 + barHalfL;
        const bx0 = cx + tx * d0 + rx * lat;
        const bz0 = cz + tz * d0 + rz * lat;
        const bx1 = cx + tx * d1 + rx * lat;
        const bz1 = cz + tz * d1 + rz * lat;
        pushFlatQuad(paintCells, bx0, bz0, bx1, bz1, rx, rz, barW * 0.5, PAINT_Y_OFFSET, whiteRGB);
      }
    }

    // Crisp 0.40m-wide white stop bars 1.3m upstream of crosswalk in travel lane(s).
    // On one-way streets, span the full carriageway width ONLY on the incoming approach side!
    if (controlled) {
      const stopOffset = barHalfL + 1.30 + 0.20; // 2.80m from crosswalk center
      const laneInner = 0.28;
      const laneOuter = Math.max(laneInner + 1.2, width * 0.5 - 0.42);
      const laneMid = (laneInner + laneOuter) * 0.5;
      const laneHalfW = (laneOuter - laneInner) * 0.5;
      const owFlow = cw.onewayFlow || 0;

      const emitStopBar = (dirSign, fullWidth = false) => {
        const latShift = fullWidth ? 0 : (-laneMid * dirSign);
        const halfBar = fullWidth ? Math.max(1.4, width * 0.5 - 0.42) : laneHalfW;
        const sCx = cx + tx * (stopOffset * dirSign) + rx * latShift;
        const sCz = cz + tz * (stopOffset * dirSign) + rz * latShift;
        pushFlatQuad(
          paintCells,
          sCx - tx * 0.20, sCz - tz * 0.20,
          sCx + tx * 0.20, sCz + tz * 0.20,
          rx, rz, halfBar, PAINT_Y_OFFSET, whiteRGB
        );
        stopBarCount++;
      };

      if (approachDir === 1) {
        if (owFlow === -1) emitStopBar(1, true);       // One-way incoming to intersection: full-width stop bar
        else if (owFlow === 0) emitStopBar(1, false);  // Two-way approach: right-hand lane stop bar
        // owFlow === +1: one-way exiting intersection -> no stop bar!
      } else {
        if (owFlow === 1) emitStopBar(-1, true);       // Mid-block one-way (+t): upstream is at -t
        else if (owFlow === -1) emitStopBar(1, true);  // Mid-block one-way (-t): upstream is at +t
        else { emitStopBar(1, false); emitStopBar(-1, false); }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Emit Centerlines, Dashed Lane Dividers, Edge Lines & 3D Concrete Curbs
  // ---------------------------------------------------------------------------
  const paintExcl = [];
  const curbExclL = [];
  const curbExclR = [];
  const paintKeep = [];
  const curbKeep = [];
  const nearInterBuf = [];
  const nearCwBuf = [];
  const nearBreakBuf = [];
  const seenBreakIds = new Set();

  for (let i = 0; i < streetSegs.length; i++) {
    const s = streetSegs[i];
    const { ax, az, bx, bz, tx, tz, rx, rz, len, width } = s;
    const halfW = width * 0.5;
    const minX = Math.min(ax, bx) - (halfW + 8);
    const maxX = Math.max(ax, bx) + (halfW + 8);
    const minZ = Math.min(az, bz) - (halfW + 8);
    const maxZ = Math.max(az, bz) + (halfW + 8);

    paintExcl.length = 0;
    curbExclL.length = 0;
    curbExclR.length = 0;

    // Exclude intersection boxes.
    queryGrid(intersectionGrid, minX, minZ, maxX, maxZ, 24, nearInterBuf);
    for (let j = 0; j < nearInterBuf.length; j++) {
      const n = nearInterBuf[j];
      const proj = (n.x - ax) * tx + (n.z - az) * tz;
      if (proj < -12 || proj > len + 12) continue;
      const perp = Math.abs((n.x - ax) * rx + (n.z - az) * rz);
      if (perp > halfW + 2.4) continue;
      const paintTrim = Math.max(6.5, n.maxWidth * 0.5 + 2.2);
      paintExcl.push([proj - paintTrim, proj + paintTrim]);
      const curbTrim = Math.max(4.0, n.maxWidth * 0.5 + 1.65);
      // Only break each curb side if a non-collinear cross-street arm actually exits on that side (preserves unbroken through-curb at T-intersections).
      let hasLeftArm = false, hasRightArm = false;
      for (let a = 0; a < n.arms.length; a++) {
        const arm = n.arms[a];
        if (Math.abs(arm.tx * tx + arm.tz * tz) >= 0.85) continue;
        const sideDot = arm.tx * rx + arm.tz * rz;
        if (sideDot < -0.25) hasLeftArm = true;
        if (sideDot > 0.25) hasRightArm = true;
      }
      if (hasLeftArm) curbExclL.push([proj - curbTrim, proj + curbTrim]);
      if (hasRightArm) curbExclR.push([proj - curbTrim, proj + curbTrim]);
    }

    // Exclude crosswalks (paint trims 2.4m back; curbs open 1.9m for ADA curb-cut ramps).
    queryGrid(crosswalkGrid, minX, minZ, maxX, maxZ, 10, nearCwBuf);
    for (let j = 0; j < nearCwBuf.length; j++) {
      const cw = nearCwBuf[j];
      const proj = (cw.cx - ax) * tx + (cw.cz - az) * tz;
      if (proj < -4 || proj > len + 4) continue;
      const perp = Math.abs((cw.cx - ax) * rx + (cw.cz - az) * rz);
      if (perp > halfW + 1.6) continue;
      paintExcl.push([proj - 2.4, proj + 2.4]);
      curbExclL.push([proj - 1.9, proj + 1.9]);
      curbExclR.push([proj - 1.9, proj + 1.9]);
    }

    // Emit MUTCD-accurate road paint lines on unclipped intervals.
    // One-way carriageways (Northwestern Ave, Wiggins St, Fowler Ave, divided River Rd, etc.):
    //   - Left edge (median side in travel direction) = solid YELLOW edge line
    //   - Right edge (curb side) = solid WHITE edge line
    //   - Interior lane dividers = WHITE DASHED lines (1 dash for 2 lanes, 2 dashes for 3 lanes, etc.) — NEVER double yellow!
    // Two-way streets:
    //   - Centerline = DOUBLE YELLOW
    //   - Outer edges = solid WHITE
    //   - Interior WHITE DASHED dividers ONLY on true 4+ lane undivided arterials (lanes >= 4)
    const isOneWay = s.oneway !== 0;
    const laneCount = s.lanes > 0 ? s.lanes : (isOneWay ? (width >= 9.6 ? 3 : width >= 6.4 ? 2 : 1) : 2);
    const wantDoubleYellow = !isOneWay && width >= 6.2;
    const wantEdgeLines = width >= (isOneWay ? 5.6 : 6.5);
    const wantDashedLanes = isOneWay ? (laneCount >= 2 && width >= 5.8) : (laneCount >= 4 && width >= 9.4);

    if (wantDoubleYellow || wantEdgeLines || wantDashedLanes) {
      mergeExclusions(paintExcl, len, paintKeep, 1.6);
      const edgeLat = halfW - 0.35;
      const travelDir = s.oneway >= 0 ? 1 : -1; // +1 along +t (left=-r, right=+r); -1 along -t (left=+r, right=-r)
      const usableW = Math.max(2.0, width - 0.70);

      for (let k = 0; k < paintKeep.length; k++) {
        const [d0, d1] = paintKeep[k];
        if (wantDoubleYellow) {
          // Two 0.11m yellow stripes with 0.11m inner gap (centers at ±0.11m).
          pushPaintRibbon(ax, az, tx, tz, rx, rz, d0, d1, -0.11, 0.055, yellowRGB);
          pushPaintRibbon(ax, az, tx, tz, rx, rz, d0, d1, 0.11, 0.055, yellowRGB);
        }
        if (wantEdgeLines) {
          if (isOneWay) {
            // MUTCD divided/one-way edge lines: solid yellow on left (median) edge, solid white on right (curb) edge.
            pushPaintRibbon(ax, az, tx, tz, rx, rz, d0, d1, -travelDir * edgeLat, 0.06, yellowRGB);
            pushPaintRibbon(ax, az, tx, tz, rx, rz, d0, d1, travelDir * edgeLat, 0.06, edgeRGB);
          } else {
            // Crisp 0.12m white shoulder/edge lines inset 0.35m from road edges.
            pushPaintRibbon(ax, az, tx, tz, rx, rz, d0, d1, -edgeLat, 0.06, edgeRGB);
            pushPaintRibbon(ax, az, tx, tz, rx, rz, d0, d1, edgeLat, 0.06, edgeRGB);
          }
        }
        if (wantDashedLanes) {
          // 3.0m dash / 5.5m gap white lane dividers.
          const dashLen = 3.0, period = 8.5;
          let pos = Math.ceil(d0 / period) * period;
          if (pos - period + dashLen > d0 + 0.6) pos -= period;
          while (pos < d1 - 0.4) {
            const a = Math.max(d0, pos);
            const b = Math.min(d1, pos + dashLen);
            if (b - a >= 0.7) {
              if (isOneWay) {
                const nDiv = Math.min(3, laneCount - 1);
                const lw = usableW / (nDiv + 1);
                for (let d = 1; d <= nDiv; d++) {
                  const lat = -usableW * 0.5 + lw * d;
                  pushPaintRibbon(ax, az, tx, tz, rx, rz, a, b, lat, 0.055, edgeRGB);
                }
              } else {
                const laneLat = Math.min(2.6, Math.max(1.9, usableW * 0.25));
                pushPaintRibbon(ax, az, tx, tz, rx, rz, a, b, -laneLat, 0.055, edgeRGB);
                pushPaintRibbon(ax, az, tx, tz, rx, rz, a, b, laneLat, 0.055, edgeRGB);
              }
            }
            pos += period;
          }
        }
      }
    }

    // Emit 3D beveled concrete curbs on both sides of major streets (width >= 5.5m).
    if (width >= 5.5) {
      // Break curbs cleanly wherever a perpendicular street or service driveway enters this curb edge.
      queryGrid(curbBreakGrid, minX, minZ, maxX, maxZ, 16, nearBreakBuf);
      seenBreakIds.clear();
      for (let j = 0; j < nearBreakBuf.length; j++) {
        const o = nearBreakBuf[j];
        if (o.id === s.id || o.roadIdx === s.roadIdx || seenBreakIds.has(o.id)) continue;
        seenBreakIds.add(o.id);
        const crossMag = Math.abs(tx * o.tz - tz * o.tx);
        if (crossMag < (o.isWalk ? 0.45 : 0.25)) continue;

        const gapHalf = o.isWalk ? Math.max(1.2, o.width * 0.5 + 0.35) : (o.width * 0.5 + 1.15);
        const p0 = (o.ax - ax) * rx + (o.az - az) * rz;
        const p1 = (o.bx - ax) * rx + (o.bz - az) * rz;
        // Check both curb sides (-1 left, +1 right).
        for (let side = -1; side <= 1; side += 2) {
          const cx0 = ax + rx * (side * halfW), cz0 = az + rz * (side * halfW);
          const cx1 = bx + rx * (side * halfW), cz1 = bz + rz * (side * halfW);
          const hit = intersect2D(cx0, cz0, cx1, cz1, o.ax, o.az, o.bx, o.bz);
          if (hit) {
            const p = hit.t * len;
            (side < 0 ? curbExclL : curbExclR).push([p - gapHalf, p + gapHalf]);
            continue;
          }
          // Check endpoints of driveway/side-street/walkway touching this exact curb side (never blow through the opposite unbroken curb!).
          const endTol = o.isWalk ? 0.35 : (o.width * 0.5 + 1.4);
          for (let end = 0; end < 2; end++) {
            const ex = end === 0 ? o.ax : o.bx;
            const ez = end === 0 ? o.az : o.bz;
            const proj = (ex - ax) * tx + (ez - az) * tz;
            if (proj < -gapHalf || proj > len + gapHalf) continue;
            const perp = end === 0 ? p0 : p1;
            const perpOther = end === 0 ? p1 : p0;
            if (o.isWalk) {
              if (Math.abs(perp) <= halfW + endTol && perpOther * side > halfW * 0.5) {
                (side < 0 ? curbExclL : curbExclR).push([proj - gapHalf, proj + gapHalf]);
              }
            } else if (perpOther * side > 0.5 && (Math.abs(perp - side * halfW) < endTol || Math.abs(perp) < halfW + 1.2)) {
              (side < 0 ? curbExclL : curbExclR).push([proj - gapHalf, proj + gapHalf]);
            }
          }
        }
      }

      mergeExclusions(curbExclL, len, curbKeep, 2.4, 1.4);
      for (let k = 0; k < curbKeep.length; k++) {
        pushCurbRibbon(ax, az, tx, tz, rx, rz, curbKeep[k][0], curbKeep[k][1], halfW, -1);
      }
      mergeExclusions(curbExclR, len, curbKeep, 2.4, 1.4);
      for (let k = 0; k < curbKeep.length; k++) {
        pushCurbRibbon(ax, az, tx, tz, rx, rz, curbKeep[k][0], curbKeep[k][1], halfW, 1);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Bake per-250m cell meshes (frozen matrixAutoUpdate = false, distance-culled)
  // ---------------------------------------------------------------------------
  const chunks = [];
  let totalTriangles = 0;
  let paintTriangles = 0;
  let brickTriangles = 0;
  let curbTriangles = 0;

  function finalizeCells(cellMap, material, isCurb, namePrefix) {
    let tris = 0;
    for (const [key, buf] of cellMap.entries()) {
      if (!buf.pos.length) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(buf.pos, 3));
      if (buf.col) geo.setAttribute('color', new T.Float32BufferAttribute(buf.col, 3));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();

      const mesh = new T.Mesh(geo, material);
      mesh.name = namePrefix + '_' + key;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      scene.add(mesh);

      const bs = geo.boundingSphere;
      chunks.push({
        mesh,
        x: bs ? bs.center.x : 0,
        z: bs ? bs.center.z : 0,
        r: bs ? bs.radius : 177,
        isCurb,
        isCoreBrick: key === 'core',
      });
      tris += buf.pos.length / 9;
    }
    return tris;
  }

  paintTriangles = finalizeCells(paintCells, paintMaterial, false, 'road_paint');
  brickTriangles = finalizeCells(brickCells, brickCrosswalkMaterial, false, 'road_brick_cw');
  curbTriangles = finalizeCells(curbCells, curbMaterial, true, 'road_curb');
  totalTriangles = paintTriangles + brickTriangles + curbTriangles;

  // ---------------------------------------------------------------------------
  // 6. Zero-allocation distance culling & clean disposal
  // ---------------------------------------------------------------------------
  let lastX = Infinity, lastZ = Infinity, lastTier = -1;
  let disposed = false;

  function resolveTier(tier) {
    if (typeof tier === 'number') return tier <= 0 ? 0 : tier >= 2 ? 2 : 1;
    if (tier === 'Low') return 0;
    if (tier === 'High') return 2;
    return 1;
  }

  function updateRoadMarkings(camera, tier = 1) {
    if (disposed || !camera) return;
    const pos = camera.position || camera;
    const x = pos.x, z = pos.z;
    const t = resolveTier(tier);
    if (t === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 12) return;
    lastX = x; lastZ = z; lastTier = t;

    const paintCullDist = t === 0 ? 280 : t === 1 ? 480 : 720;
    const curbCullDist = t === 0 ? 0 : t === 1 ? 340 : 480;
    const paintDistSq = (paintCullDist + 40) * (paintCullDist + 40);
    const curbDistSq = (curbCullDist + 40) * (curbCullDist + 40);
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      if (c.isCurb) {
        if (t === 0) {
          c.mesh.visible = false;
          continue;
        }
        const dx = c.x - x, dz = c.z - z;
        c.mesh.visible = dx * dx + dz * dz <= curbDistSq;
      } else {
        const dx = c.x - x, dz = c.z - z;
        const limit = c.isCoreBrick ? (paintCullDist + c.r) : 0;
        c.mesh.visible = c.isCoreBrick
          ? dx * dx + dz * dz <= limit * limit
          : dx * dx + dz * dz <= paintDistSq;
      }
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (let i = 0; i < chunks.length; i++) {
      const m = chunks[i].mesh;
      scene.remove(m);
      m.geometry.dispose();
    }
    chunks.length = 0;
    paintMaterial.dispose();
    brickCrosswalkMaterial.dispose();
    curbMaterial.dispose();
  }

  updateRoadMarkings.dispose = dispose;
  updateRoadMarkings.stats = {
    intersections: intersections.length,
    crosswalks: crosswalks.length,
    brickCrosswalks: brickCrosswalkCount,
    stopBars: stopBarCount,
    chunks: chunks.length,
    paintChunks: paintCells.size,
    brickChunks: brickCells.size,
    curbChunks: curbCells.size,
    paintTriangles,
    brickTriangles,
    curbTriangles,
    totalTriangles,
  };

  return updateRoadMarkings;
}
