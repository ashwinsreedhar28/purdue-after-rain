import * as T from 'three';
import { isPmuGrantFlushCurb, isPmuGrantIslandCycleway } from './landmarks/pmu-east-portecochere.js';
import { isDemolishedEverWay } from './landmarks/ever.js';
import { isSuppressedEastBridgeWay, isSuppressedEastBridgeSegment } from './landmarks/east-bridges.js';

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
const CAST_IRON_Y_OFFSET = 0.315;
const BRICK_Y_OFFSET = 0.314;
const BIKE_PAINT_Y_OFFSET = 0.299;
const CURB_INNER_INSET = 0.04;
const CURB_BEVEL_W = 0.04;
const CURB_TOTAL_W = 0.22;
const CURB_BOT_Y = 0.24;
const CURB_TOP_Y = 0.39;
const CURB_BACK_BOT_Y = 0.22;

const COS_18_DEG = Math.cos((18 * Math.PI) / 180);
const COS_25_DEG = Math.cos((25 * Math.PI) / 180);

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

function mergeExclusions(intervals, length, out, minKeep = 0.35, startMinKeep = minKeep, endMinKeep = startMinKeep) {
  out.length = 0;
  if (!intervals.length) {
    if (length > Math.min(startMinKeep, endMinKeep)) out.push([0, length]);
    return out;
  }
  intervals.sort((a, b) => a[0] - b[0]);
  let cursor = 0;
  for (let i = 0; i < intervals.length; i++) {
    const a = Math.max(0, intervals[i][0]);
    const b = Math.min(length, intervals[i][1]);
    if (b <= cursor) continue;
    const req = cursor <= 0.05 ? startMinKeep : minKeep;
    if (a > cursor + req) out.push([cursor, a]);
    if (b > cursor) cursor = b;
  }
  if (length - cursor > endMinKeep) out.push([cursor, length]);
  return out;
}

function isCampusCore(x, z) {
  return x > -740 && x < 740 && z > -540 && z < 780;
}

function isStateBrickCycleTrack(x, z) {
  return (z >= 455 && z <= 565 && x >= -1020 && x <= 760) ||
    (x >= 255 && x <= 320 && z >= 450 && z <= 580);
}

export function buildRoadMarkings(scene, world) {
  const roadY = world.roadGround || world.baseGround || world.ground;
  const baseY = world.baseGround || world.ground;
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
  const cAdaRed = new T.Color('#9e3b2e');
  const cIronFrame = new T.Color('#2c3035');
  const cIronLid = new T.Color('#3f454c');
  const cIronSlot = new T.Color('#16191c');

  const whiteRGB = [cWhite.r, cWhite.g, cWhite.b];
  const edgeRGB = [cEdgeWhite.r, cEdgeWhite.g, cEdgeWhite.b];
  const yellowRGB = [cYellow.r, cYellow.g, cYellow.b];
  const curbTopRGB = [cCurbTop.r, cCurbTop.g, cCurbTop.b];
  const curbFaceRGB = [cCurbFace.r, cCurbFace.g, cCurbFace.b];
  const curbBackRGB = [cCurbBack.r, cCurbBack.g, cCurbBack.b];
  const adaRedRGB = [cAdaRed.r, cAdaRed.g, cAdaRed.b];
  const ironFrameRGB = [cIronFrame.r, cIronFrame.g, cIronFrame.b];
  const ironLidRGB = [cIronLid.r, cIronLid.g, cIronLid.b];
  const ironSlotRGB = [cIronSlot.r, cIronSlot.g, cIronSlot.b];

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

  // Exact cross-slope surface interpolation matching world.js road/path ribbons:
  //  - width > 6.5m (halfW > 3.25m): piecewise-linear 2-quad cross-section (left curb <-> centerline <-> right curb)
  //  - width <= 6.5m: linear 1-quad cross-section (left curb <-> right curb)
  function surfaceYAt(heightFn, cx, cz, rx, rz, halfW, lat) {
    const u = halfW > 1e-4 ? Math.max(-1, Math.min(1, lat / halfW)) : 0;
    if (halfW > 3.25) {
      const yC = heightFn(cx, cz);
      if (u <= 0) {
        const yL = heightFn(cx - rx * halfW, cz - rz * halfW);
        return yL + (yC - yL) * (u + 1);
      }
      const yR = heightFn(cx + rx * halfW, cz + rz * halfW);
      return yC + (yR - yC) * u;
    }
    const yL = heightFn(cx - rx * halfW, cz - rz * halfW);
    const yR = heightFn(cx + rx * halfW, cz + rz * halfW);
    return yL + (yR - yL) * ((u + 1) * 0.5);
  }

  function roadSurfaceY(cx, cz, rx, rz, halfW, lat) {
    return surfaceYAt(roadY, cx, cz, rx, rz, halfW, lat);
  }

  // Emit upward-facing (+Y) terrain-following quad(s) on a host road/path segment from centerline
  // a=(acx,acz) to b=(bcx,bcz) across lateral interval [lat0, lat1] along unit right normal (rx, rz).
  // Automatically splits across centerline lat=0 (for width > 6.5m) and subdivides into <= 2.2m strips
  // so crowned/sloped intersections never let asphalt triangles poke through crosswalks or stop bars.
  function pushRoadQuad(map, acx, acz, bcx, bcz, rx, rz, roadHalfW, lat0, lat1, yOff, rgb, forcedKey, heightFn = roadY) {
    const lo = Math.min(lat0, lat1);
    const hi = Math.max(lat0, lat1);
    if (hi - lo < 1e-4) return;
    const midLat = (lo + hi) * 0.5;
    const buf = getCellBuf(
      map,
      (acx + bcx) * 0.5 + rx * midLat,
      (acz + bcz) * 0.5 + rz * midLat,
      !!rgb,
      forcedKey
    );

    const emitSub = (s0, s1) => {
      const strips = Math.max(1, Math.ceil((s1 - s0) / 6.0));
      for (let i = 0; i < strips; i++) {
        const l0 = s0 + ((s1 - s0) * i) / strips;
        const l1 = s0 + ((s1 - s0) * (i + 1)) / strips;
        const aLx = acx + rx * l0, aLz = acz + rz * l0;
        const aRx = acx + rx * l1, aRz = acz + rz * l1;
        const bLx = bcx + rx * l0, bLz = bcz + rz * l0;
        const bRx = bcx + rx * l1, bRz = bcz + rz * l1;
        const aLy = surfaceYAt(heightFn, acx, acz, rx, rz, roadHalfW, l0) + yOff;
        const aRy = surfaceYAt(heightFn, acx, acz, rx, rz, roadHalfW, l1) + yOff;
        const bLy = surfaceYAt(heightFn, bcx, bcz, rx, rz, roadHalfW, l0) + yOff;
        const bRy = surfaceYAt(heightFn, bcx, bcz, rx, rz, roadHalfW, l1) + yOff;
        // CCW upward (+Y) winding: (aL, bR, bL) and (aL, aR, bR)
        pushTri(buf, aLx, aLy, aLz, bRx, bRy, bRz, bLx, bLy, bLz, rgb);
        pushTri(buf, aLx, aLy, aLz, aRx, aRy, aRz, bRx, bRy, bRz, rgb);
      }
    };

    if (roadHalfW > 3.25 && lo < -1e-4 && hi > 1e-4) {
      emitSub(lo, 0);
      emitSub(0, hi);
    } else {
      emitSub(lo, hi);
    }
  }

  // Terrain-subdivided flat paint ribbon along a segment interval [s0, s1] at lateral offset `lat` along right vector (rx, rz).
  function pushPaintRibbon(ax, az, tx, tz, rx, rz, roadHalfW, s0, s1, lat, halfW, rgb) {
    const span = s1 - s0;
    if (span < 0.25) return;
    const steps = Math.max(1, Math.ceil(span / 5.0));
    for (let i = 0; i < steps; i++) {
      const d0 = s0 + (span * i) / steps;
      const d1 = s0 + (span * (i + 1)) / steps;
      pushRoadQuad(
        paintCells,
        ax + tx * d0, az + tz * d0,
        ax + tx * d1, az + tz * d1,
        rx, rz, roadHalfW, lat - halfW, lat + halfW, PAINT_Y_OFFSET, rgb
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
      const gIn = roadSurfaceY(cx, cz, rx, rz, halfRoadW, side * inner);
      const gOut = roadY(x2, z2);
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
  // 1. Collect vehicle street segments, curb breakers, cycleways & node graph
  // ---------------------------------------------------------------------------
  const streetSegs = [];
  const nodeStreetSegs = [];
  const curbBreakSegs = [];
  const streetSegGrid = new Map();
  const curbBreakGrid = new Map();
  const roadSegsByRoad = new Map();

  // Bike-path zebra crosswalk inputs
  const allCycleSegs = [];
  const eligibleCycleSegs = [];
  const cycleSegGrid = new Map();
  const bikeFootSegs = [];

  let segIdCounter = 0;
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    let [type, name, width, points, , oneway = 0, lanes = 0] = roads[rIdx];
    if (type === 'corridor' || /tunnel/i.test(name || '') || isDemolishedEverWay(type, points) || isSuppressedEastBridgeWay(type, name, points)) continue;
    // Match world.js South Street west dead-end stub trim so markings/curbs stop cleanly at Chauncey Plaza
    if (name === 'South Street' && points.length >= 2 && points[0][0] < 538 && points[0][0] > 533 && points[0][1] > 515 && points[0][1] < 521) {
      points = [[540.4, 518.0], ...points.slice(1)];
    }

    const isVehicleStreet = VEHICLE_STREET_TYPES.has(type) && width >= 5.0;
    const isNodeStreet = VEHICLE_STREET_TYPES.has(type) && width >= 3.0;
    const isWalkBreak = WALK_CURB_BREAK_TYPES.has(type) && width >= 1.5;
    const isCurbBreaker = (VEHICLE_STREET_TYPES.has(type) && width >= 2.8) ||
      (CURB_BREAK_TYPES.has(type) && width >= 4.0) || isWalkBreak;
    const isCycleway = type === 'cycleway';
    const isBikeCrossWalk = (type === 'footway' || type === 'pedestrian') && width >= 2.0;

    if (!isVehicleStreet && !isNodeStreet && !isCurbBreaker && !isCycleway && !isBikeCrossWalk) continue;

    let along = 0;
    let roadSegList = null;
    if (isVehicleStreet) {
      roadSegList = [];
      roadSegsByRoad.set(rIdx, roadSegList);
    }

    for (let j = 1; j < points.length; j++) {
      const [ax, az] = points[j - 1];
      const [bx, bz] = points[j];
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      if (isSuppressedEastBridgeSegment(type, name, ax, az, bx, bz)) { along += len; continue; }
      const tx = dx / len, tz = dz / len;
      const seg = {
        id: segIdCounter++,
        roadIdx: rIdx,
        segIdxInRoad: roadSegList ? roadSegList.length : -1,
        type,
        name: name || '',
        width,
        oneway: oneway || 0,
        lanes: lanes || 0,
        isWalk: isWalkBreak,
        ax, az, bx, bz,
        tx, tz,
        rx: -tz,
        rz: tx,
        len,
        along0: along,
      };
      along += len;

      if (isCurbBreaker) {
        curbBreakSegs.push(seg);
        addSegToGrid(curbBreakGrid, seg, 16, width * 0.5 + 1.5);
      }
      if (isNodeStreet) {
        nodeStreetSegs.push(seg);
      }
      if (isVehicleStreet) {
        roadSegList.push(seg);
        streetSegs.push(seg);
        addSegToGrid(streetSegGrid, seg, 16, width * 0.5 + 2.0);
      }
      if (isCycleway) {
        allCycleSegs.push(seg);
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        if (width >= 2.0 && len >= 2.4 && !isStateBrickCycleTrack(mx, mz) && !isPmuGrantIslandCycleway(mx, mz)) {
          eligibleCycleSegs.push(seg);
          addSegToGrid(cycleSegGrid, seg, 16, width * 0.5 + 1.0);
        }
      }
      if (isBikeCrossWalk) {
        bikeFootSegs.push(seg);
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

  function addArm(node, tx, tz, width, name, segLen, seg, startS, dirSign, outFlow = 0) {
    if (width > node.maxWidth) node.maxWidth = width;
    for (let i = 0; i < node.arms.length; i++) {
      const a = node.arms[i];
      if (a.tx * tx + a.tz * tz > 0.95) {
        if (width > a.width || (width === a.width && segLen > a.segLen)) {
          a.width = Math.max(a.width, width);
          a.name = name || a.name;
          a.segLen = Math.max(a.segLen, segLen);
          a.seg = seg;
          a.startS = startS;
          a.dirSign = dirSign;
        }
        if (a.outFlow !== outFlow) a.outFlow = 0;
        return;
      }
    }
    node.arms.push({ tx, tz, width, name, segLen, seg, startS, dirSign, outFlow });
  }

  for (let i = 0; i < nodeStreetSegs.length; i++) {
    const s = nodeStreetSegs[i];
    const na = findOrCreateNode(s.ax, s.az);
    const nb = findOrCreateNode(s.bx, s.bz);
    // outFlow: +1 = one-way exiting node along arm.t; -1 = one-way entering node along -arm.t; 0 = two-way
    addArm(na, s.tx, s.tz, s.width, s.name, s.len, s, 0, 1, s.oneway);
    addArm(nb, -s.tx, -s.tz, s.width, s.name, s.len, s, s.len, -1, -s.oneway);
  }

  // Fast grid-indexed intersect2D pass on streetSegs to register mid-segment vehicle crossings
  // (e.g. Union St / Old US-231 x N River Rd) as true intersection nodes.
  const midCrossQueryBuf = [];
  const midCrossSeen = new Set();
  for (let i = 0; i < streetSegs.length; i++) {
    const s = streetSegs[i];
    const minX = Math.min(s.ax, s.bx) - 1, maxX = Math.max(s.ax, s.bx) + 1;
    const minZ = Math.min(s.az, s.bz) - 1, maxZ = Math.max(s.az, s.bz) + 1;
    queryGrid(streetSegGrid, minX, minZ, maxX, maxZ, 16, midCrossQueryBuf);
    midCrossSeen.clear();
    for (let j = 0; j < midCrossQueryBuf.length; j++) {
      const o = midCrossQueryBuf[j];
      if (o.id <= s.id || o.roadIdx === s.roadIdx || midCrossSeen.has(o.id)) continue;
      midCrossSeen.add(o.id);
      const crossMag = Math.abs(s.tx * o.tz - s.tz * o.tx);
      if (crossMag < 0.25) continue;
      const hit = intersect2D(s.ax, s.az, s.bx, s.bz, o.ax, o.az, o.bx, o.bz);
      if (!hit) continue;
      const sEnd = Math.min(hit.t * s.len, (1 - hit.t) * s.len);
      const oEnd = Math.min(hit.u * o.len, (1 - hit.u) * o.len);
      if (sEnd <= 1.5 && oEnd <= 1.5) continue;
      const n = findOrCreateNode(hit.x, hit.z);
      const sHit = hit.t * s.len;
      const oHit = hit.u * o.len;
      if (s.len - sHit > 0.5) addArm(n, s.tx, s.tz, s.width, s.name, s.len - sHit, s, sHit, 1, s.oneway);
      if (sHit > 0.5) addArm(n, -s.tx, -s.tz, s.width, s.name, sHit, s, sHit, -1, -s.oneway);
      if (o.len - oHit > 0.5) addArm(n, o.tx, o.tz, o.width, o.name, o.len - oHit, o, oHit, 1, o.oneway);
      if (oHit > 0.5) addArm(n, -o.tx, -o.tz, o.width, o.name, oHit, o, oHit, -1, -o.oneway);
    }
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

  // Helper: walk collinear continuation segments along a vehicle street (same roadIdx first, then connected streetSegs).
  // Returns { seg, s, dirSign, cx, cz, tx, tz, rx, rz, width } in the forward orientation of (startSeg, dirSign),
  // or null if walking `dist` overhangs past the paved street end.
  const traceQueryBuf = [];
  const traceVisited = new Set();

  function findContinuationSeg(curSeg, atEndB, outTx, outTz) {
    const ex = atEndB ? curSeg.bx : curSeg.ax;
    const ez = atEndB ? curSeg.bz : curSeg.az;

    // 1. Fast path: immediate neighbor in the same OSM roadIdx polyline.
    const list = roadSegsByRoad.get(curSeg.roadIdx);
    if (list && curSeg.segIdxInRoad >= 0) {
      const candIdx = atEndB ? curSeg.segIdxInRoad + 1 : curSeg.segIdxInRoad - 1;
      if (candIdx >= 0 && candIdx < list.length) {
        const next = list[candIdx];
        if (!traceVisited.has(next.id)) {
          const dA = Math.hypot(next.ax - ex, next.az - ez);
          const dB = Math.hypot(next.bx - ex, next.bz - ez);
          if (dA < 0.65 && (next.tx * outTx + next.tz * outTz) > 0.88) {
            return { seg: next, atA: true };
          }
          if (dB < 0.65 && (-next.tx * outTx - next.tz * outTz) > 0.88) {
            return { seg: next, atA: false };
          }
        }
      }
    }

    // 2. Fallback: connected collinear streetSeg (handles split OSM ways at name/lane changes).
    queryGrid(streetSegGrid, ex - 1.5, ez - 1.5, ex + 1.5, ez + 1.5, 16, traceQueryBuf);
    let best = null, bestDot = 0.88;
    for (let i = 0; i < traceQueryBuf.length; i++) {
      const cand = traceQueryBuf[i];
      if (cand.id === curSeg.id || cand.width < 5.0 || traceVisited.has(cand.id)) continue;
      const dA = Math.hypot(cand.ax - ex, cand.az - ez);
      if (dA < 0.65) {
        const dot = cand.tx * outTx + cand.tz * outTz;
        if (dot > bestDot) { bestDot = dot; best = { seg: cand, atA: true }; }
      }
      const dB = Math.hypot(cand.bx - ex, cand.bz - ez);
      if (dB < 0.65) {
        const dot = -cand.tx * outTx - cand.tz * outTz;
        if (dot > bestDot) { bestDot = dot; best = { seg: cand, atA: false }; }
      }
    }
    return best;
  }

  function traceOnStreet(startSeg, startS, dirSign, dist) {
    if (!startSeg || startSeg.width < 5.0) return null;
    const forwardSign = dist >= 0 ? 1 : -1;
    let dSign = dist >= 0 ? dirSign : -dirSign;
    let rem = Math.abs(dist);
    let cur = startSeg;
    let s = Math.max(0, Math.min(cur.len, startS));
    traceVisited.clear();
    traceVisited.add(cur.id);

    for (let hop = 0; hop < 12; hop++) {
      if (dSign > 0) {
        const avail = cur.len - s;
        if (rem <= avail + 1e-4) {
          const finalS = Math.min(cur.len, s + rem);
          const outDir = dSign * forwardSign;
          const tx = cur.tx * outDir, tz = cur.tz * outDir;
          return {
            seg: cur, s: finalS, dirSign: outDir,
            cx: cur.ax + cur.tx * finalS,
            cz: cur.az + cur.tz * finalS,
            tx, tz, rx: -tz, rz: tx,
            width: cur.width,
          };
        }
        rem -= avail;
        const cont = findContinuationSeg(cur, true, cur.tx, cur.tz);
        if (!cont) return null;
        cur = cont.seg;
        traceVisited.add(cur.id);
        s = cont.atA ? 0 : cur.len;
        dSign = cont.atA ? 1 : -1;
      } else {
        const avail = s;
        if (rem <= avail + 1e-4) {
          const finalS = Math.max(0, s - rem);
          const outDir = dSign * forwardSign;
          const tx = cur.tx * outDir, tz = cur.tz * outDir;
          return {
            seg: cur, s: finalS, dirSign: outDir,
            cx: cur.ax + cur.tx * finalS,
            cz: cur.az + cur.tz * finalS,
            tx, tz, rx: -tz, rz: tx,
            width: cur.width,
          };
        }
        rem -= avail;
        const cont = findContinuationSeg(cur, false, -cur.tx, -cur.tz);
        if (!cont) return null;
        cur = cont.seg;
        traceVisited.add(cur.id);
        s = cont.atA ? 0 : cur.len;
        dSign = cont.atA ? 1 : -1;
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // 2. Detect & deduplicate crosswalks (intersections, signals/stops, walkways)
  // ---------------------------------------------------------------------------
  const crosswalks = [];
  const crosswalkGrid = new Map();
  const CW_DEDUP_DIST = 6.5;

  function registerCrosswalk(
    cx, cz, tx, tz, roadWidth, streetName, controlled, approachDir,
    sourceNodeId, onewayFlow = 0, hostSeg = null, hostS = 0, hostDir = 1
  ) {
    if (roadWidth < 5.0 || !hostSeg) return;

    // Guard against crosswalk overhanging past dead-end host street ends or straddling a street narrowing.
    const brick = BRICK_CROSSWALK_STREETS.test(streetName) && isCampusCore(cx, cz);
    const needHalf = brick ? 1.45 : 1.25;
    const trPos = traceOnStreet(hostSeg, hostS, hostDir, needHalf);
    if (!trPos) return;
    const trNeg = traceOnStreet(hostSeg, hostS, hostDir, -needHalf);
    if (approachDir === 0 && !trNeg) return;
    roadWidth = Math.min(roadWidth, trPos.width, trNeg ? trNeg.width : roadWidth);
    if (roadWidth < 5.0) return;

    // Do not drop a crosswalk inside a DIFFERENT intersection's box.
    queryGrid(intersectionGrid, cx - 12, cz - 12, cx + 12, cz + 12, 24, queryBuf);
    for (let i = 0; i < queryBuf.length; i++) {
      const n = queryBuf[i];
      if (n.id === sourceNodeId) continue;
      const d = Math.hypot(n.x - cx, n.z - cz);
      if (d < n.maxWidth * 0.5 + 0.9) return;
    }

    // Direction-aware deduplication: always dedup within 2.8m, and within CW_DEDUP_DIST only when parallel (|dot| > 0.70),
    // preserving perpendicular intersection crosswalks.
    queryGrid(crosswalkGrid, cx - CW_DEDUP_DIST - 1, cz - CW_DEDUP_DIST - 1, cx + CW_DEDUP_DIST + 1, cz + CW_DEDUP_DIST + 1, 10, queryBuf);
    for (let i = 0; i < queryBuf.length; i++) {
      const existing = queryBuf[i];
      const d = Math.hypot(existing.cx - cx, existing.cz - cz);
      const parallel = Math.abs(existing.tx * tx + existing.tz * tz) > 0.70;
      if (d < 2.8 || (d < CW_DEDUP_DIST && parallel)) {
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
      hostSeg,
      hostS,
      hostDir,
      hasStopPos: false,
      hasStopNeg: false,
    };
    crosswalks.push(cw);
    addToGrid(crosswalkGrid, cx, cz, 10, cw);
  }

  // Source A: Street intersections (setback cleanly past perpendicular road edge, walking collinear continuations on short arms).
  for (let i = 0; i < intersections.length; i++) {
    const n = intersections[i];
    for (let aIdx = 0; aIdx < n.arms.length; aIdx++) {
      const arm = n.arms[aIdx];
      if (arm.width < 5.5 || !arm.seg || arm.seg.width < 5.0) continue;
      // Estimate perpendicular cross-street width for clean curb-line setback.
      let crossW = 6.0;
      let hasRealCrossStreet = false;
      for (let bIdx = 0; bIdx < n.arms.length; bIdx++) {
        if (bIdx === aIdx) continue;
        const other = n.arms[bIdx];
        const dot = Math.abs(arm.tx * other.tx + arm.tz * other.tz);
        if (dot < 0.78) {
          if (other.width >= 5.0 || other.name) hasRealCrossStreet = true;
          if (other.width > crossW) crossW = other.width;
        }
      }
      if (!hasRealCrossStreet && !n.controlled) continue;
      const setback = Math.min(6.4, Math.max(3.1, crossW * 0.5 + 1.35));

      // Account for small snap offset between intersection centroid (n.x, n.z) and arm start point.
      const armStartX = arm.seg.ax + arm.seg.tx * arm.startS;
      const armStartZ = arm.seg.az + arm.seg.tz * arm.startS;
      const nodeAlong = (armStartX - n.x) * arm.tx + (armStartZ - n.z) * arm.tz;
      const walkDist = Math.max(0.5, setback - nodeAlong);

      // Walk connected collinear continuation segments if the immediate arm segment is shorter than setback + 1.4m.
      const trCw = traceOnStreet(arm.seg, arm.startS, arm.dirSign, walkDist);
      if (!trCw) continue;
      const trFar = traceOnStreet(trCw.seg, trCw.s, trCw.dirSign, 1.4);
      if (!trFar) continue;

      const cwWidth = Math.min(arm.width, trCw.width);
      const isControlled = n.controlled || (cwWidth >= 8.0 && crossW >= 8.0);
      registerCrosswalk(
        trCw.cx, trCw.cz, trCw.tx, trCw.tz, cwWidth, arm.name || trCw.seg.name,
        isControlled, 1, n.id, arm.outFlow || 0,
        trCw.seg, trCw.s, trCw.dirSign
      );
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
      registerCrosswalk(
        cx, cz, bestSeg.tx, bestSeg.tz, bestSeg.width, bestSeg.name,
        true, 0, -1, bestSeg.oneway || 0,
        bestSeg, bestT, 1
      );
    }
  }

  // Source C: Campus pedestrian walkways / bikeways crossing or meeting streets.
  const seenSegIds = new Set();
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const [type, name, , points] = roads[rIdx];
    if (!WALK_CROSSING_TYPES.has(type) || isDemolishedEverWay(type, points) || isSuppressedEastBridgeWay(type, name, points)) continue;
    if (/tunnel/i.test(name || '')) continue;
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
          registerCrosswalk(
            hit.x, hit.z, s.tx, s.tz, s.width, s.name,
            isPriority && s.width >= 8.5, 0, -1, s.oneway || 0,
            s, hit.t * s.len, 1
          );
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
            registerCrosswalk(
              px, pz, s.tx, s.tz, s.width, s.name,
              s.width >= 9.0, 0, -1, s.oneway || 0,
              s, proj, 1
            );
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Emit Street Crosswalk Geometry (Brick Beds + Continental Bars + Stop Bars)
  // ---------------------------------------------------------------------------
  let brickCrosswalkCount = 0;
  let stopBarCount = 0;
  let adaStripCount = 0;
  const adaStreetBuf = [];

  for (let i = 0; i < crosswalks.length; i++) {
    const cw = crosswalks[i];
    const { cx, cz, tx, tz, rx, rz, width, controlled, brick, approachDir, hostSeg, hostS, hostDir } = cw;
    const roadHalfW = width * 0.5;
    const nearSegEnd = hostS < 1.65 || hostS > hostSeg.len - 1.65;
    const sliceHalfW = (dMid) => {
      if (!nearSegEnd) return hostSeg.width * 0.5;
      const tr = traceOnStreet(hostSeg, hostS, hostDir, dMid);
      return tr ? tr.seg.width * 0.5 : hostSeg.width * 0.5;
    };

    // Authentic Purdue / State Street Redevelopment terracotta-brick paver crosswalk bed.
    // Subdivided across width (<= 2.2m, split across centerline for width > 6.5m) and length (2 slices).
    if (brick) {
      brickCrosswalkCount++;
      const bedHalfL = 1.58; // 3.16m along street framing the 2.60m white bars
      const bedHalfW = Math.max(1.0, roadHalfW - 0.18);
      for (let sl = 0; sl < 2; sl++) {
        const d0 = -bedHalfL + bedHalfL * sl;
        const d1 = d0 + bedHalfL;
        pushRoadQuad(
          brickCells,
          cx + tx * d0, cz + tz * d0,
          cx + tx * d1, cz + tz * d1,
          rx, rz, sliceHalfW((d0 + d1) * 0.5), -bedHalfW, bedHalfW, BRICK_Y_OFFSET, null, 'core'
        );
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
        pushRoadQuad(
          paintCells,
          cx + tx * d0, cz + tz * d0,
          cx + tx * d1, cz + tz * d1,
          rx, rz, sliceHalfW((d0 + d1) * 0.5), lat - barW * 0.5, lat + barW * 0.5, PAINT_Y_OFFSET, whiteRGB
        );
      }
    }

    // Brick-red ADA truncated-dome tactile warning strips (#9e3b2e) flush at both curb ends of campus & Chauncey crosswalks (+0 draw calls).
    if (isCampusCore(cx, cz)) {
      const cwKey = cellKey(cx, cz, CELL_SIZE);
      const adaBuf = getCellBuf(paintCells, cx, cz, true, cwKey);
      const adaHalfL = 0.98;
      const emitAdaQuad = (d0, d1, latA, latB, yLift, rgb) => {
        const lo = Math.min(latA, latB);
        const hi = Math.max(latA, latB);
        const acx = cx + tx * d0, acz = cz + tz * d0;
        const bcx = cx + tx * d1, bcz = cz + tz * d1;
        const sHalf = sliceHalfW((d0 + d1) * 0.5);
        const aLx = acx + rx * lo, aLz = acz + rz * lo;
        const aRx = acx + rx * hi, aRz = acz + rz * hi;
        const bLx = bcx + rx * lo, bLz = bcz + rz * lo;
        const bRx = bcx + rx * hi, bRz = bcz + rz * hi;
        const clampApronY = (scx, scz, px, pz, lat) => {
          const gEdge = roadSurfaceY(scx, scz, rx, rz, sHalf, Math.max(-sHalf, Math.min(sHalf, lat)));
          if (Math.abs(lat) <= sHalf + 0.05) return gEdge + 0.320 + yLift;
          const gOut = roadY(px, pz);
          const delta = Math.max(-0.06, Math.min(0.14, gOut - gEdge));
          return gEdge + delta + 0.323 + yLift;
        };
        const aLy = clampApronY(acx, acz, aLx, aLz, lo);
        const aRy = clampApronY(acx, acz, aRx, aRz, hi);
        const bLy = clampApronY(bcx, bcz, bLx, bLz, lo);
        const bRy = clampApronY(bcx, bcz, bRx, bRz, hi);
        pushTri(adaBuf, aLx, aLy, aLz, bRx, bRy, bRz, bLx, bLy, bLz, rgb);
        pushTri(adaBuf, aLx, aLy, aLz, aRx, aRy, aRz, bRx, bRy, bRz, rgb);
      };

      for (let side = -1; side <= 1; side += 2) {
        const latIn = side * (roadHalfW + 0.04);
        const latOut = side * (roadHalfW + 0.58);
        const midLat = (latIn + latOut) * 0.5;
        const mx = cx + rx * midLat, mz = cz + rz * midLat;
        const ox = cx + rx * latOut, oz = cz + rz * latOut;
        if (world.buildingAt && (world.buildingAt(mx, mz) || world.buildingAt(ox, oz))) continue;
        // Ensure curb apron strip never lands inside a perpendicular vehicle carriageway.
        queryGrid(streetSegGrid, mx - 8, mz - 8, mx + 8, mz + 8, 16, adaStreetBuf);
        let inOtherStreet = false;
        for (let sIdx = 0; sIdx < adaStreetBuf.length; sIdx++) {
          const os = adaStreetBuf[sIdx];
          if (os.id === hostSeg.id || os.roadIdx === hostSeg.roadIdx) continue;
          const pr = (mx - os.ax) * os.tx + (mz - os.az) * os.tz;
          if (pr < -0.5 || pr > os.len + 0.5) continue;
          const pp = Math.abs((mx - os.ax) * os.rx + (mz - os.az) * os.rz);
          if (pp < os.width * 0.5 + 0.25) { inOtherStreet = true; break; }
        }
        if (inOtherStreet) continue;

        // Crisp brick-red ADA truncated-dome warning pad (2 tris per curb ramp, +0 draw calls)
        emitAdaQuad(-adaHalfL, adaHalfL, latIn, latOut, 0, adaRedRGB);
        adaStripCount++;
      }
    }

    // Crisp 0.40m-wide white stop bars 1.3m upstream of crosswalk in travel lane(s).
    // Guarded against overhanging host segment ends (walks continuations) & entering intersection boxes.
    if (controlled) {
      const stopOffset = barHalfL + 1.30 + 0.20; // 2.80m from crosswalk center
      const owFlow = cw.onewayFlow || 0;

      const emitStopBar = (dirSign, fullWidth = false) => {
        const sb = traceOnStreet(cw.hostSeg, cw.hostS, cw.hostDir, stopOffset * dirSign);
        if (!sb) return false;
        if (!traceOnStreet(cw.hostSeg, cw.hostS, cw.hostDir, (stopOffset + 0.22) * dirSign)) return false;
        if (!traceOnStreet(cw.hostSeg, cw.hostS, cw.hostDir, (stopOffset - 0.22) * dirSign)) return false;

        // Verify stop bar center stays strictly outside every vehicle intersection box.
        queryGrid(intersectionGrid, sb.cx - 14, sb.cz - 14, sb.cx + 14, sb.cz + 14, 24, queryBuf);
        for (let j = 0; j < queryBuf.length; j++) {
          const n = queryBuf[j];
          if (Math.hypot(n.x - sb.cx, n.z - sb.cz) < n.maxWidth * 0.5 + 0.5) return false;
        }

        const hostHalfW = sb.seg.width * 0.5;
        const sbRoadW = Math.min(width, sb.width);
        const sbHalfRoadW = sbRoadW * 0.5;
        const laneInner = 0.28;
        const laneOuter = Math.max(laneInner + 1.2, sbHalfRoadW - 0.42);
        const laneMid = (laneInner + laneOuter) * 0.5;
        const laneHalfW = (laneOuter - laneInner) * 0.5;
        const latShift = fullWidth ? 0 : (-laneMid * dirSign);
        const halfBar = fullWidth ? Math.max(1.4, sbHalfRoadW - 0.42) : laneHalfW;

        pushRoadQuad(
          paintCells,
          sb.cx - sb.tx * 0.20, sb.cz - sb.tz * 0.20,
          sb.cx + sb.tx * 0.20, sb.cz + sb.tz * 0.20,
          sb.rx, sb.rz, hostHalfW,
          latShift - halfBar, latShift + halfBar,
          PAINT_Y_OFFSET, whiteRGB
        );
        stopBarCount++;
        if (dirSign > 0) cw.hasStopPos = true;
        else cw.hasStopNeg = true;
        return true;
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

    const bikeCrossings = [];
    // Collect bike crossings now; emit into existing paintCells after Section 4 (+0 extra draw calls).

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
    let interAtStart = false, interAtEnd = false;
    queryGrid(intersectionGrid, minX, minZ, maxX, maxZ, 24, nearInterBuf);
    for (let j = 0; j < nearInterBuf.length; j++) {
      const n = nearInterBuf[j];
      const proj = (n.x - ax) * tx + (n.z - az) * tz;
      if (proj < -12 || proj > len + 12) continue;
      const perp = Math.abs((n.x - ax) * rx + (n.z - az) * rz);
      if (perp > halfW + 2.4) continue;

      let hasLeftArm = false, hasRightArm = false;
      let leftCrossW = 0, rightCrossW = 0, crossMaxW = 0;
      for (let a = 0; a < n.arms.length; a++) {
        const arm = n.arms[a];
        if (Math.abs(arm.tx * tx + arm.tz * tz) >= 0.85) continue;
        if (arm.width > crossMaxW) crossMaxW = arm.width;
        const sideDot = arm.tx * rx + arm.tz * rz;
        if (sideDot < -0.25) { hasLeftArm = true; if (arm.width > leftCrossW) leftCrossW = arm.width; }
        if (sideDot > 0.25) { hasRightArm = true; if (arm.width > rightCrossW) rightCrossW = arm.width; }
      }

      const paintTrim = crossMaxW >= 5.0
        ? Math.max(6.5, n.maxWidth * 0.5 + 2.2)
        : Math.max(3.5, crossMaxW * 0.5 + 1.8);
      paintExcl.push([proj - paintTrim, proj + paintTrim]);
      if (proj - paintTrim <= 0.5) interAtStart = true;
      if (proj + paintTrim >= len - 0.5) interAtEnd = true;

      // Only break each curb side if a non-collinear cross-street/ramp arm exits on that side.
      if (hasLeftArm) {
        const curbTrimL = leftCrossW >= 5.0
          ? Math.max(4.0, n.maxWidth * 0.5 + 1.65)
          : Math.max(3.4, leftCrossW * 0.5 + 1.65);
        curbExclL.push([proj - curbTrimL, proj + curbTrimL]);
      }
      if (hasRightArm) {
        const curbTrimR = rightCrossW >= 5.0
          ? Math.max(4.0, n.maxWidth * 0.5 + 1.65)
          : Math.max(3.4, rightCrossW * 0.5 + 1.65);
        curbExclR.push([proj - curbTrimR, proj + curbTrimR]);
      }
    }

    // Exclude crosswalks: require parallelism (|dot| > 0.72) so cross-street crosswalks never leak into this segment,
    // and expand upstream paintExcl to 3.25m for controlled stop bars (directional via approachDir/onewayFlow).
    queryGrid(crosswalkGrid, minX, minZ, maxX, maxZ, 10, nearCwBuf);
    for (let j = 0; j < nearCwBuf.length; j++) {
      const cw = nearCwBuf[j];
      const dotCw = cw.tx * tx + cw.tz * tz;
      if (Math.abs(dotCw) <= 0.72) continue;
      const proj = (cw.cx - ax) * tx + (cw.cz - az) * tz;
      if (proj < -4.2 || proj > len + 4.2) continue;
      const perp = Math.abs((cw.cx - ax) * rx + (cw.cz - az) * rz);
      if (perp > halfW + 1.6) continue;

      const extPos = cw.hasStopPos ? 3.25 : 2.4;
      const extNeg = cw.hasStopNeg ? 3.25 : 2.4;
      if (dotCw >= 0) {
        paintExcl.push([proj - extNeg, proj + extPos]);
      } else {
        paintExcl.push([proj - extPos, proj + extNeg]);
      }
      curbExclL.push([proj - 1.9, proj + 1.9]);
      curbExclR.push([proj - 1.9, proj + 1.9]);
    }

    // Detect sharp inner bends (> 25 deg) at non-intersection polyline vertices so inner curb & edge ribbons don't Z-fight.
    const edgeLat = halfW - 0.35;
    let edgeTrimStartL = 0, edgeTrimStartR = 0;
    let edgeTrimEndL = 0, edgeTrimEndR = 0;
    let hasBendStart = false, hasBendEnd = false;
    const roadList = roadSegsByRoad.get(s.roadIdx);
    if (roadList && s.segIdxInRoad >= 0) {
      if (!interAtStart && s.segIdxInRoad > 0) {
        const prev = roadList[s.segIdxInRoad - 1];
        if (Math.hypot(prev.bx - ax, prev.bz - az) < 0.65) {
          hasBendStart = true;
          const dot = prev.tx * tx + prev.tz * tz;
          if (dot < COS_25_DEG && dot > -0.85) {
            const cross = prev.tx * tz - prev.tz * tx;
            const tanHalf = Math.min(1.6, Math.sqrt(Math.max(0, (1 - dot) / Math.max(0.05, 1 + dot))));
            const curbMiter = Math.min(len * 0.45, (halfW + CURB_TOTAL_W) * tanHalf + 0.08);
            const edgeMiter = Math.min(len * 0.45, edgeLat * tanHalf + 0.06);
            if (cross > 0) {
              curbExclR.push([0, curbMiter]);
              edgeTrimStartR = edgeMiter;
            } else if (cross < 0) {
              curbExclL.push([0, curbMiter]);
              edgeTrimStartL = edgeMiter;
            }
          }
        }
      }
      if (!interAtEnd && s.segIdxInRoad + 1 < roadList.length) {
        const next = roadList[s.segIdxInRoad + 1];
        if (Math.hypot(next.ax - bx, next.az - bz) < 0.65) {
          hasBendEnd = true;
          const dot = tx * next.tx + tz * next.tz;
          if (dot < COS_25_DEG && dot > -0.85) {
            const cross = tx * next.tz - tz * next.tx;
            const tanHalf = Math.min(1.6, Math.sqrt(Math.max(0, (1 - dot) / Math.max(0.05, 1 + dot))));
            const curbMiter = Math.min(len * 0.45, (halfW + CURB_TOTAL_W) * tanHalf + 0.08);
            const edgeMiter = Math.min(len * 0.45, edgeLat * tanHalf + 0.06);
            if (cross > 0) {
              curbExclR.push([len - curbMiter, len]);
              edgeTrimEndR = edgeMiter;
            } else if (cross < 0) {
              curbExclL.push([len - curbMiter, len]);
              edgeTrimEndL = edgeMiter;
            }
          }
        }
      }
    }

    // Emit MUTCD-accurate road paint lines on unclipped intervals.
    const isOneWay = s.oneway !== 0;
    const laneCount = s.lanes > 0 ? s.lanes : (isOneWay ? (width >= 9.6 ? 3 : width >= 6.4 ? 2 : 1) : 2);
    const wantDoubleYellow = !isOneWay && width >= 6.2;
    const wantEdgeLines = width >= (isOneWay ? 5.6 : 6.5);
    const wantDashedLanes = isOneWay ? (laneCount >= 2 && width >= 5.8) : (laneCount >= 4 && width >= 9.4);

    if (wantDoubleYellow || wantEdgeLines || wantDashedLanes) {
      // Relax short-segment drop to 0.5m at non-intersection bends while keeping 1.6m minimum between exclusions.
      const startMin = hasBendStart ? 0.5 : 1.6;
      const endMin = hasBendEnd ? 0.5 : 1.6;
      mergeExclusions(paintExcl, len, paintKeep, 1.6, startMin, endMin);
      const travelDir = s.oneway >= 0 ? 1 : -1; // +1 along +t (left=-r, right=+r); -1 along -t (left=+r, right=-r)
      const usableW = Math.max(2.0, width - 0.70);

      for (let k = 0; k < paintKeep.length; k++) {
        const [d0, d1] = paintKeep[k];
        if (wantDoubleYellow) {
          // Two 0.11m yellow stripes with 0.11m inner gap (centers at +-0.11m).
          pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, d0, d1, -0.11, 0.055, yellowRGB);
          pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, d0, d1, 0.11, 0.055, yellowRGB);
        }
        if (wantEdgeLines) {
          const l0 = Math.max(d0, edgeTrimStartL), l1 = Math.min(d1, len - edgeTrimEndL);
          const r0 = Math.max(d0, edgeTrimStartR), r1 = Math.min(d1, len - edgeTrimEndR);
          if (isOneWay) {
            // MUTCD divided/one-way edge lines: solid yellow on left (median) edge, solid white on right (curb) edge.
            const leftColor = travelDir > 0 ? yellowRGB : edgeRGB;
            const rightColor = travelDir > 0 ? edgeRGB : yellowRGB;
            if (l1 - l0 >= 0.25) pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, l0, l1, -edgeLat, 0.06, leftColor);
            if (r1 - r0 >= 0.25) pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, r0, r1, edgeLat, 0.06, rightColor);
          } else {
            // Crisp 0.12m white shoulder/edge lines inset 0.35m from road edges.
            if (l1 - l0 >= 0.25) pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, l0, l1, -edgeLat, 0.06, edgeRGB);
            if (r1 - r0 >= 0.25) pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, r0, r1, edgeLat, 0.06, edgeRGB);
          }
        }
        if (wantDashedLanes) {
          // 3.0m dash / 5.5m gap white lane dividers, phase-locked via cumulative polyline `s.along0`.
          const dashLen = 3.0, period = 8.5;
          const g0 = s.along0 + d0, g1 = s.along0 + d1;
          let idx = Math.floor(g0 / period);
          for (; ; idx++) {
            const da = idx * period;
            if (da >= g1 - 0.25) break;
            const a = Math.max(g0, da) - s.along0;
            const b = Math.min(g1, da + dashLen) - s.along0;
            if (b - a >= 0.35) {
              if (isOneWay) {
                const nDiv = Math.min(3, laneCount - 1);
                const lw = usableW / (nDiv + 1);
                for (let d = 1; d <= nDiv; d++) {
                  const lat = -usableW * 0.5 + lw * d;
                  pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, a, b, lat, 0.055, edgeRGB);
                }
              } else {
                const laneLat = Math.min(2.6, Math.max(1.9, usableW * 0.25));
                pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, a, b, -laneLat, 0.055, edgeRGB);
                pushPaintRibbon(ax, az, tx, tz, rx, rz, halfW, a, b, laneLat, 0.055, edgeRGB);
              }
            }
          }
        }
      }
    }

    // Emit 3D beveled concrete curbs on both sides of major streets (width >= 5.5m).
    if (width >= 5.5) {
      // Break curbs cleanly wherever a perpendicular street, ramp, service driveway, or walkway enters this curb edge.
      queryGrid(curbBreakGrid, minX, minZ, maxX, maxZ, 16, nearBreakBuf);
      seenBreakIds.clear();
      for (let j = 0; j < nearBreakBuf.length; j++) {
        const o = nearBreakBuf[j];
        if (o.id === s.id || o.roadIdx === s.roadIdx || seenBreakIds.has(o.id)) continue;
        seenBreakIds.add(o.id);
        const crossMag = Math.abs(tx * o.tz - tz * o.tx);
        const isVehicleBreaker = !o.isWalk && VEHICLE_STREET_TYPES.has(o.type);
        const p0 = (o.ax - ax) * rx + (o.az - az) * rz;
        const p1 = (o.bx - ax) * rx + (o.bz - az) * rz;

        // Handle shallow-angle highway merge/diverge ramps (e.g. primary_link / secondary_link) that run
        // right along or graze across a curb edge at < 15 deg.
        if (isVehicleBreaker && crossMag < 0.25) {
          const projA = (o.ax - ax) * tx + (o.az - az) * tz;
          const projB = (o.bx - ax) * tx + (o.bz - az) * tz;
          const oMinP = Math.min(projA, projB);
          const oMaxP = Math.max(projA, projB);
          if (oMaxP >= -2.0 && oMinP <= len + 2.0) {
            const rampTol = o.width * 0.5 + 0.55;
            for (let side = -1; side <= 1; side += 2) {
              const curbLat = side * halfW;
              const cx0 = ax + rx * curbLat, cz0 = az + rz * curbLat;
              const cx1 = bx + rx * curbLat, cz1 = bz + rz * curbLat;
              const hit = intersect2D(cx0, cz0, cx1, cz1, o.ax, o.az, o.bx, o.bz);
              if (hit) {
                const p = hit.t * len;
                const shallowGap = Math.min(6.5, (o.width * 0.5 + 1.15) / Math.max(0.25, crossMag));
                (side < 0 ? curbExclL : curbExclR).push([p - shallowGap, p + shallowGap]);
              }
              const d0 = Math.abs(p0 - curbLat);
              const d1 = Math.abs(p1 - curbLat);
              if (d0 < rampTol || d1 < rampTol || (p0 - curbLat) * (p1 - curbLat) < 0) {
                // Clip interval along s where the narrow ramp centerline stays within rampTol of this curb edge.
                let tLo = 0, tHi = 1;
                const dp = p1 - p0;
                if (Math.abs(dp) > 1e-4) {
                  const ta = (curbLat - rampTol - p0) / dp;
                  const tb = (curbLat + rampTol - p0) / dp;
                  tLo = Math.max(0, Math.min(ta, tb));
                  tHi = Math.min(1, Math.max(ta, tb));
                }
                if (tHi >= tLo) {
                  const pa = projA + (projB - projA) * tLo;
                  const pb = projA + (projB - projA) * tHi;
                  (side < 0 ? curbExclL : curbExclR).push([Math.min(pa, pb) - 1.2, Math.max(pa, pb) + 1.2]);
                }
              }
            }
          }
          continue;
        }
        if (crossMag < (o.isWalk ? 0.45 : 0.25)) continue;

        const gapHalf = o.isWalk ? Math.max(1.2, o.width * 0.5 + 0.35) : (o.width * 0.5 + 1.15);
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

      const curbStartMin = hasBendStart ? 0.6 : 1.4;
      const curbEndMin = hasBendEnd ? 0.6 : 1.4;
      mergeExclusions(curbExclL, len, curbKeep, 2.4, curbStartMin, curbEndMin);
      for (let k = 0; k < curbKeep.length; k++) {
        pushCurbRibbon(ax, az, tx, tz, rx, rz, curbKeep[k][0], curbKeep[k][1], halfW, -1);
      }
      mergeExclusions(curbExclR, len, curbKeep, 2.4, curbStartMin, curbEndMin);
      for (let k = 0; k < curbKeep.length; k++) {
        pushCurbRibbon(ax, az, tx, tz, rx, rz, curbKeep[k][0], curbKeep[k][1], halfW, 1);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 4b. Data-Driven Bike-Path Zebra Crosswalks (merged into existing paintCells, +0 draw calls)
  // ---------------------------------------------------------------------------
  let bikeCrosswalkCount = 0;
  {
    const cycNodeGrid = new Map();
    const cycNodes = [];
    const CYC_SNAP = 0.6;

    function findOrCreateCycNode(x, z) {
      const gx = Math.round(x / CYC_SNAP), gz = Math.round(z / CYC_SNAP);
      let best = null, bestD2 = 0.65 * 0.65;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const list = cycNodeGrid.get((gx + dx) + ',' + (gz + dz));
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
      const node = { x, z, count: 1, arms: [], maxWidth: 0 };
      cycNodes.push(node);
      const k = gx + ',' + gz;
      let bucket = cycNodeGrid.get(k);
      if (!bucket) { bucket = []; cycNodeGrid.set(k, bucket); }
      bucket.push(node);
      return node;
    }

    function addCycArm(node, tx, tz, width) {
      if (width > node.maxWidth) node.maxWidth = width;
      for (let i = 0; i < node.arms.length; i++) {
        const a = node.arms[i];
        if (a.tx * tx + a.tz * tz > 0.96) {
          if (width > a.width) a.width = width;
          return;
        }
      }
      node.arms.push({ tx, tz, width });
    }

    for (let i = 0; i < allCycleSegs.length; i++) {
      const s = allCycleSegs[i];
      const na = findOrCreateCycNode(s.ax, s.az);
      const nb = findOrCreateCycNode(s.bx, s.bz);
      addCycArm(na, s.tx, s.tz, s.width);
      addCycArm(nb, -s.tx, -s.tz, s.width);
    }

    // Index restricted cycleway nodes: deg >= 3 junctions, sharp bends > 18 deg, dead ends, or width drops.
    const cycFilterGrid = new Map();
    for (let i = 0; i < cycNodes.length; i++) {
      const n = cycNodes[i];
      const deg = n.arms.length;
      if (deg >= 3) {
        n.clearR = n.maxWidth * 0.5 + 1.4;
        addToGrid(cycFilterGrid, n.x, n.z, 12, n);
      } else if (deg === 2) {
        const throughDot = -(n.arms[0].tx * n.arms[1].tx + n.arms[0].tz * n.arms[1].tz);
        const minArmW = Math.min(n.arms[0].width, n.arms[1].width);
        const widthStep = Math.abs(n.arms[0].width - n.arms[1].width) > 0.3;
        if (throughDot < COS_18_DEG) {
          n.clearR = 1.2;
          addToGrid(cycFilterGrid, n.x, n.z, 12, n);
        } else if (minArmW < 2.0 || widthStep) {
          n.clearR = 1.05;
          addToGrid(cycFilterGrid, n.x, n.z, 12, n);
        }
      } else if (deg === 1) {
        n.clearR = 1.05;
        addToGrid(cycFilterGrid, n.x, n.z, 12, n);
      }
    }

    const bikeCrossGrid = new Map();
    const cycQueryBuf = [];
    const filterBuf = [];
    const seenCycIds = new Set();

    for (let i = 0; i < bikeFootSegs.length; i++) {
      const f = bikeFootSegs[i];
      const minX = Math.min(f.ax, f.bx) - 1, maxX = Math.max(f.ax, f.bx) + 1;
      const minZ = Math.min(f.az, f.bz) - 1, maxZ = Math.max(f.az, f.bz) + 1;
      queryGrid(cycleSegGrid, minX, minZ, maxX, maxZ, 16, cycQueryBuf);
      seenCycIds.clear();

      for (let j = 0; j < cycQueryBuf.length; j++) {
        const c = cycQueryBuf[j];
        if (seenCycIds.has(c.id)) continue;
        seenCycIds.add(c.id);

        const crossMag = Math.abs(c.tx * f.tz - c.tz * f.tx);
        if (crossMag < 0.45) continue;

        const hit = intersect2D(c.ax, c.az, c.bx, c.bz, f.ax, f.az, f.bx, f.bz);
        if (!hit) continue;

        const hx = hit.x, hz = hit.z;
        // Skip brick State St cycle tracks, skipped PMU island, Gumball Alley, or building interiors.
        if (isStateBrickCycleTrack(hx, hz) || isPmuGrantIslandCycleway(hx, hz)) continue;
        if (hx > 440.0 && hx < 444.2 && hz > 461.5 && hz < 502.5) continue;
        if (world.buildingAt && world.buildingAt(hx, hz)) continue;

        // Filter out crossings near deg >= 3 cycleway junctions, sharp > 18 deg bends, dead ends, or width drops.
        queryGrid(cycFilterGrid, hx - 8, hz - 8, hx + 8, hz + 8, 12, filterBuf);
        let blocked = false;
        for (let k = 0; k < filterBuf.length; k++) {
          const fn = filterBuf[k];
          if (Math.hypot(fn.x - hx, fn.z - hz) < fn.clearR) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        // Skip crossings overlapping any vehicle street carriageway (streets sit at +0.302 above bike +0.299).
        queryGrid(streetSegGrid, hx - 10, hz - 10, hx + 10, hz + 10, 16, filterBuf);
        for (let k = 0; k < filterBuf.length; k++) {
          const st = filterBuf[k];
          const proj = (hx - st.ax) * st.tx + (hz - st.az) * st.tz;
          if (proj < -1.2 || proj > st.len + 1.2) continue;
          const perp = Math.abs((hx - st.ax) * st.rx + (hz - st.az) * st.rz);
          if (perp < st.width * 0.5 + 1.2) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        // Deduplicate crossings within 5.0m along the same / collinear cycleway (and within 2.5m unconditionally).
        queryGrid(bikeCrossGrid, hx - 6, hz - 6, hx + 6, hz + 6, 10, filterBuf);
        for (let k = 0; k < filterBuf.length; k++) {
          const ex = filterBuf[k];
          const d = Math.hypot(ex.cx - hx, ex.cz - hz);
          const sameWay = ex.roadIdx === c.roadIdx || Math.abs(ex.tx * c.tx + ex.tz * c.tz) > 0.70;
          if (d < 2.5 || (d < 5.0 && sameWay)) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        const bc = {
          cx: hx, cz: hz,
          tx: c.tx, tz: c.tz,
          rx: c.rx, rz: c.rz,
          width: c.width,
          roadIdx: c.roadIdx,
        };
        bikeCrossings.push(bc);
        addToGrid(bikeCrossGrid, hx, hz, 10, bc);
      }
    }

    // Route every bike crosswalk into an existing paintCells chunk so draw calls are strictly +0.
    const existingPaintKeys = [];
    for (const key of paintCells.keys()) {
      const [gx, gz] = key.split(',').map(Number);
      existingPaintKeys.push({ key, cx: (gx + 0.5) * CELL_SIZE, cz: (gz + 0.5) * CELL_SIZE });
    }
    const resolveBikePaintKey = (x, z) => {
      const own = cellKey(x, z, CELL_SIZE);
      if (paintCells.has(own) || !existingPaintKeys.length) return own;
      let bestKey = own, bestD2 = Infinity;
      for (let i = 0; i < existingPaintKeys.length; i++) {
        const e = existingPaintKeys[i];
        const d2 = (e.cx - x) ** 2 + (e.cz - z) ** 2;
        if (d2 < bestD2) { bestD2 = d2; bestKey = e.key; }
      }
      return bestKey;
    };

    // Emit 3 or 4 crisp continental white zebra bars strictly inside +-(halfW - 0.22) at baseY + 0.299.
    const bikeBarW = 0.32;
    const bikeBarHalfL = 0.90;
    for (let i = 0; i < bikeCrossings.length; i++) {
      const bc = bikeCrossings[i];
      const halfW = bc.width * 0.5;
      const maxEdge = halfW - 0.22;
      const maxCenter = maxEdge - bikeBarW * 0.5;
      if (maxCenter < 0.28) continue;

      const barCount = bc.width >= 2.55 ? 4 : 3;
      const pitch = Math.min((2 * maxCenter) / (barCount - 1), 0.78);
      const totalSpan = (barCount - 1) * pitch;
      const targetKey = resolveBikePaintKey(bc.cx, bc.cz);

      for (let b = 0; b < barCount; b++) {
        const lat = -totalSpan * 0.5 + b * pitch;
        for (let sl = 0; sl < 2; sl++) {
          const d0 = -bikeBarHalfL + bikeBarHalfL * sl;
          const d1 = d0 + bikeBarHalfL;
          pushRoadQuad(
            paintCells,
            bc.cx + bc.tx * d0, bc.cz + bc.tz * d0,
            bc.cx + bc.tx * d1, bc.cz + bc.tz * d1,
            bc.rx, bc.rz, halfW,
            lat - bikeBarW * 0.5, lat + bikeBarW * 0.5,
            BIKE_PAINT_Y_OFFSET, whiteRGB, targetKey, baseY
          );
        }
      }
      bikeCrosswalkCount++;
    }
  }

  // ---------------------------------------------------------------------------
  // 4c. Cast-Iron Storm Drain Grates & Circular Manhole Covers (merged into existing paintCells, +0 draw calls)
  // ---------------------------------------------------------------------------
  let manholeCount = 0;
  let stormGrateCount = 0;
  {
    const existingPaintKeys = [];
    for (const key of paintCells.keys()) {
      const [gx, gz] = key.split(',').map(Number);
      existingPaintKeys.push({ key, cx: (gx + 0.5) * CELL_SIZE, cz: (gz + 0.5) * CELL_SIZE });
    }
    const resolveIronPaintKey = (x, z) => {
      const own = cellKey(x, z, CELL_SIZE);
      if (paintCells.has(own) || !existingPaintKeys.length) return own;
      let bestKey = own, bestD2 = Infinity;
      for (let i = 0; i < existingPaintKeys.length; i++) {
        const e = existingPaintKeys[i];
        const d2 = (e.cx - x) ** 2 + (e.cz - z) ** 2;
        if (d2 < bestD2) { bestD2 = d2; bestKey = e.key; }
      }
      return bestKey;
    };

    const ironGrid = new Map();
    const ironCheckBuf = [];
    const nearIron = (x, z, minDist) => {
      queryGrid(ironGrid, x - minDist, z - minDist, x + minDist, z + minDist, 40, ironCheckBuf);
      const m2 = minDist * minDist;
      for (let i = 0; i < ironCheckBuf.length; i++) {
        const p = ironCheckBuf[i];
        const dx = p.x - x, dz = p.z - z;
        if (dx * dx + dz * dz < m2) return true;
      }
      return false;
    };
    const nearAnyCrosswalk = (x, z, pad) => {
      queryGrid(crosswalkGrid, x - pad - 2, z - pad - 2, x + pad + 2, z + pad + 2, 10, ironCheckBuf);
      for (let i = 0; i < ironCheckBuf.length; i++) {
        const cw = ironCheckBuf[i];
        if (Math.hypot(cw.cx - x, cw.cz - z) < pad) return true;
      }
      return false;
    };
    const nearAnyIntersection = (x, z, pad) => {
      queryGrid(intersectionGrid, x - pad - 4, z - pad - 4, x + pad + 4, z + pad + 4, 24, ironCheckBuf);
      for (let i = 0; i < ironCheckBuf.length; i++) {
        const n = ironCheckBuf[i];
        if (Math.hypot(n.x - x, n.z - z) < n.maxWidth * 0.5 + pad) return true;
      }
      return false;
    };

    const emitManholeDisc = (seg, sDist, lat) => {
      const halfW = seg.width * 0.5;
      const cx = seg.ax + seg.tx * sDist;
      const cz = seg.az + seg.tz * sDist;
      const mx = cx + seg.rx * lat;
      const mz = cz + seg.rz * lat;
      const buf = getCellBuf(paintCells, mx, mz, true, resolveIronPaintKey(mx, mz));
      const yCenter = roadSurfaceY(cx, cz, seg.rx, seg.rz, halfW, lat);
      const emitHex = (radius, yOff, rgb) => {
        for (let k = 0; k < 6; k++) {
          const a0 = (k * Math.PI) / 3;
          const a1 = ((k + 1) * Math.PI) / 3;
          const c0 = Math.cos(a0) * radius, s0 = Math.sin(a0) * radius;
          const c1 = Math.cos(a1) * radius, s1 = Math.sin(a1) * radius;
          const l0 = Math.max(-halfW, Math.min(halfW, lat + c0));
          const l1 = Math.max(-halfW, Math.min(halfW, lat + c1));
          const p0x = cx + seg.tx * (-s0) + seg.rx * (lat + c0);
          const p0z = cz + seg.tz * (-s0) + seg.rz * (lat + c0);
          const p1x = cx + seg.tx * (-s1) + seg.rx * (lat + c1);
          const p1z = cz + seg.tz * (-s1) + seg.rz * (lat + c1);
          const y0 = roadSurfaceY(cx + seg.tx * (-s0), cz + seg.tz * (-s0), seg.rx, seg.rz, halfW, l0) + yOff;
          const y1 = roadSurfaceY(cx + seg.tx * (-s1), cz + seg.tz * (-s1), seg.rx, seg.rz, halfW, l1) + yOff;
          // CCW +Y winding: (center, p0, p1) in (r, -t) plane -> r x (-t) = +Y
          pushTri(buf, mx, yCenter + yOff, mz, p0x, y0, p0z, p1x, y1, p1z, rgb);
        }
      };
      emitHex(0.37, CAST_IRON_Y_OFFSET, ironFrameRGB);
      emitHex(0.30, CAST_IRON_Y_OFFSET + 0.002, ironLidRGB);
      manholeCount++;
    };

    const emitStormGrate = (seg, sDist, side) => {
      const halfW = seg.width * 0.5;
      const cx = seg.ax + seg.tx * sDist;
      const cz = seg.az + seg.tz * sDist;
      const gutterCenter = side * (halfW - 0.34);
      const gx = cx + seg.rx * gutterCenter;
      const gz = cz + seg.rz * gutterCenter;
      const targetKey = resolveIronPaintKey(gx, gz);
      // Dark cast-iron outer gutter grate frame (0.42m wide x 0.78m long)
      pushRoadQuad(
        paintCells,
        cx - seg.tx * 0.39, cz - seg.tz * 0.39,
        cx + seg.tx * 0.39, cz + seg.tz * 0.39,
        seg.rx, seg.rz, halfW,
        gutterCenter - 0.21, gutterCenter + 0.21,
        CAST_IRON_Y_OFFSET, ironFrameRGB, targetKey
      );
      // Twin crisp recessed cast-iron drainage slots across the grate
      for (const sd of [-0.15, 0.15]) {
        pushRoadQuad(
          paintCells,
          cx + seg.tx * (sd - 0.09), cz + seg.tz * (sd - 0.09),
          cx + seg.tx * (sd + 0.09), cz + seg.tz * (sd + 0.09),
          seg.rx, seg.rz, halfW,
          gutterCenter - 0.16, gutterCenter + 0.16,
          CAST_IRON_Y_OFFSET + 0.002, ironSlotRGB, targetKey
        );
      }
      stormGrateCount++;
    };

    // Place circular manholes & curb-gutter storm drain grates (campus core first, then outer Chauncey/west campus)
    for (const coreOnly of [true, false]) {
      const mhCap = coreOnly ? 52 : 68;
      const grCap = coreOnly ? 64 : 84;
      for (let i = 0; i < streetSegs.length; i++) {
        const s = streetSegs[i];
        if (s.width < 6.0 || s.len < 8.0) continue;
        const midX = (s.ax + s.bx) * 0.5, midZ = (s.az + s.bz) * 0.5;
        if (midX < -1380 || midX > 740 || midZ < -560 || midZ > 820) continue;
        if (isCampusCore(midX, midZ) !== coreOnly) continue;
        const halfW = s.width * 0.5;

        // 1) Circular cast-iron manhole covers (~96m street rhythm, offset slightly from centerline)
        if (manholeCount < mhCap) {
          const mhStep = 96;
          const firstD = 12 + ((s.id * 37) % 40);
          for (let d = firstD; d < s.len - 6 && manholeCount < mhCap; d += mhStep) {
            const lat = ((s.id & 1) ? 1 : -1) * Math.min(1.45, Math.max(0.65, halfW * 0.34));
            const mx = s.ax + s.tx * d + s.rx * lat;
            const mz = s.az + s.tz * d + s.rz * lat;
            if (nearIron(mx, mz, 48) || nearAnyCrosswalk(mx, mz, 5.2)) continue;
            emitManholeDisc(s, d, lat);
            addToGrid(ironGrid, mx, mz, 40, { x: mx, z: mz });
          }
        }

        // 2) Curb-gutter cast-iron storm drain grates (~84m spacing strictly along curb edge, clear of curb cuts)
        if (stormGrateCount < grCap) {
          const grStep = 84;
          const firstG = 9 + ((s.id * 53) % 34);
          for (let d = firstG; d < s.len - 5 && stormGrateCount < grCap; d += grStep) {
            const side = ((s.id + Math.floor(d / grStep)) & 1) ? 1 : -1;
            const gx = s.ax + s.tx * d + s.rx * (side * (halfW - 0.34));
            const gz = s.az + s.tz * d + s.rz * (side * (halfW - 0.34));
            if (nearIron(gx, gz, 40) || nearAnyCrosswalk(gx, gz, 4.8) || nearAnyIntersection(gx, gz, 3.2)) continue;
            emitStormGrate(s, d, side);
            addToGrid(ironGrid, gx, gz, 40, { x: gx, z: gz });
          }
        }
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
    bikeCrosswalks: bikeCrosswalkCount,
    adaStrips: adaStripCount,
    manholes: manholeCount,
    stormGrates: stormGrateCount,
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
