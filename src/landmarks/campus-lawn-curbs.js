import * as T from 'three';

// Campus-wide exact concrete-contained grass & garden island detector + 3D concrete curbing builder.
// Ensures every mapped Purdue campus grass/garden patch surrounded by concrete sidewalks, plazas,
// or road medians renders with:
//   1. Exact vector turf boundaries (areaSurf = -1, never smeared/erased by the 2m/px landcover raster)
//   2. Crisp, terrain-conformed 3D beveled Indiana-concrete edging curbs along its concrete-facing edges
//      (skipping building walls, adjacent grass-to-grass seams, walkway interiors, and existing street curbs).

const CELL_SIZE = 250;
const ROAD_GRID_SIZE = 24;
const VEHICLE_CURB_TYPES = new Set([
  'primary', 'secondary', 'tertiary', 'residential',
  'unclassified', 'living_street', 'trunk',
  'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link',
]);
const WALK_TYPES = new Set(['footway', 'pedestrian', 'cycleway', 'steps', 'path']);

const CURB_WIDTH = 0.17;
const CURB_BEVEL = 0.04;
const CURB_TOP_LIFT = 0.324;  // crisp concrete curb lip cleanly above +0.286 sidewalks & +0.225 contained lawns
const CURB_BOT_LIFT = 0.02;   // anchored cleanly below flat grass (+0.225) and terrain surface (+0.00)

function cellKey(x, z, size = CELL_SIZE) {
  return Math.floor(x / size) + ',' + Math.floor(z / size);
}

function addSegToGrid(grid, seg, pad) {
  const x0 = Math.floor((Math.min(seg.ax, seg.bx) - pad) / ROAD_GRID_SIZE);
  const x1 = Math.floor((Math.max(seg.ax, seg.bx) + pad) / ROAD_GRID_SIZE);
  const z0 = Math.floor((Math.min(seg.az, seg.bz) - pad) / ROAD_GRID_SIZE);
  const z1 = Math.floor((Math.max(seg.az, seg.bz) + pad) / ROAD_GRID_SIZE);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const k = gx + ',' + gz;
      let b = grid.get(k);
      if (!b) { b = []; grid.set(k, b); }
      b.push(seg);
    }
  }
}

export function createCampusLawnCurbs(areas, roads, baseGround, inRing, opts = {}) {
  const {
    terraceRings = null,
    isPavedLandcover = () => false,
    isExcludedHardscape = () => false,
    buildingAt = () => null,
    isSculptedRing = () => false,
    isGolfArea = () => false,
    isCentennialPlanter = () => false,
  } = opts;

  // Spatial index of all paved road/walkway segments (using world.js's effective widened widths)
  // so curbs never protrude into widened promenades or campus sidewalks.
  const roadGrid = new Map();
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const [type, name, rawWidth, pts] = roads[rIdx];
    if (!pts || pts.length < 2 || type === 'corridor' || /tunnel/i.test(name || '')) continue;
    let width = rawWidth;
    const closed = pts.length >= 4 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.8;
    const midPt = pts[pts.length >> 1];
    if (type === 'pedestrian') {
      if (/3rd street/i.test(name || '')) width = Math.max(width, 5.6);
      else if (midPt[0] > -20 && midPt[0] < 28 && midPt[1] > 50 && midPt[1] < 305) width = Math.max(width, 8.4);
    } else if (type === 'footway' && !closed && name !== 'Stadium Mall') {
      const spanEst = Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]);
      if (spanEst >= 4) {
        if (midPt[0] > 280 && midPt[0] < 595 && midPt[1] > 355 && midPt[1] < 565) width = Math.max(width, 3.6);
        else if (midPt[0] > 270 && midPt[0] < 315 && midPt[1] > -260 && midPt[1] < 760) width = Math.max(width, 3.3);
        else if (
          (midPt[0] > -10 && midPt[0] < 280 && midPt[1] > 455 && midPt[1] < 535) ||
          (midPt[0] > -690 && midPt[0] < -150 && midPt[1] > 85 && midPt[1] < 185) ||
          (midPt[0] > -60 && midPt[0] < 190 && midPt[1] > -135 && midPt[1] < 140)
        ) width = Math.max(width, 3.1);
      }
    }
    const isVeh = VEHICLE_CURB_TYPES.has(type) && width >= 5.5;
    const isWalk = WALK_TYPES.has(type) && width >= 1.2;
    if (!isVeh && !isWalk && type !== 'service') continue;
    const halfW = width * 0.5;
    for (let j = 1; j < pts.length; j++) {
      const [ax, az] = pts[j - 1];
      const [bx, bz] = pts[j];
      if (Math.hypot(bx - ax, bz - az) < 0.25) continue;
      addSegToGrid(roadGrid, { ax, az, bx, bz, halfW, isVeh, isWalk }, halfW + 3.0);
    }
  }

  function queryRoad(x, z, pad, mode) {
    // mode: 'any' | 'vehCurb' | 'walkInterior'
    const bucket = roadGrid.get(cellKey(x, z, ROAD_GRID_SIZE));
    if (!bucket) return false;
    for (let i = 0; i < bucket.length; i++) {
      const s = bucket[i];
      if (mode === 'vehCurb' && !s.isVeh) continue;
      if (mode === 'walkInterior' && !s.isWalk) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
      const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
      if (mode === 'walkInterior') {
        if (d < Math.max(0.25, s.halfW - 0.30)) return true;
      } else if (d <= s.halfW + pad) {
        return true;
      }
    }
    return false;
  }

  // Spatial index of all grass/garden polygons so we never emit a concrete curb between two adjacent grass patches
  const grassEntries = [];
  const grassGrid = new Map();
  for (let i = 0; i < areas.length; i++) {
    const [type, ring] = areas[i];
    if ((type !== 'grass' && type !== 'garden') || ring.length < 3) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, area2 = 0;
    for (let j = 0; j < ring.length; j++) {
      const [ax, az] = ring[j];
      const [bx, bz] = ring[(j + 1) % ring.length];
      if (ax < minX) minX = ax;
      if (ax > maxX) maxX = ax;
      if (az < minZ) minZ = az;
      if (az > maxZ) maxZ = az;
      area2 += ax * bz - bx * az;
    }
    const entry = {
      type, ring, minX, maxX, minZ, maxZ,
      cx: (minX + maxX) * 0.5,
      cz: (minZ + maxZ) * 0.5,
      area: Math.abs(area2) * 0.5,
      wind: area2 >= 0 ? 1 : -1,
    };
    grassEntries.push(entry);
    const x0 = Math.floor(minX / 48), x1 = Math.floor(maxX / 48);
    const z0 = Math.floor(minZ / 48), z1 = Math.floor(maxZ / 48);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const k = gx + ',' + gz;
        let b = grassGrid.get(k);
        if (!b) { b = []; grassGrid.set(k, b); }
        b.push(entry);
      }
    }
  }

  function inOtherGrass(x, z, selfRing) {
    const bucket = grassGrid.get(cellKey(x, z, 48));
    if (!bucket) return false;
    for (let i = 0; i < bucket.length; i++) {
      const e = bucket[i];
      if (e.ring === selfRing) continue;
      if (x >= e.minX && x <= e.maxX && z >= e.minZ && z <= e.maxZ && inRing(x, z, e.ring)) return true;
    }
    return false;
  }

  function isSinningerPondApron(x, z) {
    return Math.hypot(x + 31.15, z - 168.85) < 11.2;
  }

  const containedRings = new Set();
  const curbedSpecs = [];

  for (let i = 0; i < grassEntries.length; i++) {
    const e = grassEntries[i];
    const { type, ring, cx, cz, area, wind } = e;
    if (terraceRings?.has(ring)) continue;
    if (isSculptedRing(ring)) continue;
    if (isGolfArea(type, ring)) continue;
    if (area < 5 || area > 12000) continue;
    // Focus on Purdue campus + Chauncey / West Lafayette corridor
    if (cx < -1150 || cx > 820 || cz < -780 || cz > 920) continue;
    // Exclude Birck Golf Complex fairways/greens (NW)
    if (cx < -620 && cz < -490) continue;
    // Exclude Armstrong Kirk Plaza custom concrete apron
    if (cx > -186 && cx < -160 && cz > -286 && cz < -263) continue;
    // Exclude the 6 OSM garden polygons that duplicate Centennial Mall's bespoke limestone planter beds
    if (type === 'garden' && cx > -2 && cx < 13 && cz > 199 && cz < 276) continue;
    // Skip polygons whose centroid sits inside a building, bespoke hardscape courtyard, Sinninger Pond apron, or Centennial planter
    if (buildingAt(cx, cz) || isExcludedHardscape(cx, cz) || isSinningerPondApron(cx, cz) || isCentennialPlanter(cx, cz, 0.35)) continue;

    // 1. Determine whether this grass/garden polygon is a concrete-contained campus lawn island
    let totalSamples = 0;
    let hardSamples = 0;
    for (let j = 0; j < ring.length; j++) {
      const [ax, az] = ring[j];
      const [bx, bz] = ring[(j + 1) % ring.length];
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.35) continue;
      // Proven outward normal: for CW in screen (x, z) (wind=+1), (+dz, -dx) points strictly outward!
      const outX = (dz / len) * wind;
      const outZ = -(dx / len) * wind;
      const steps = Math.max(1, Math.ceil(len / 3.0));
      for (let s = 0; s < steps; s++) {
        const f = (s + 0.5) / steps;
        const mx = ax + dx * f, mz = az + dz * f;
        const ox = mx + outX * 1.45, oz = mz + outZ * 1.45;
        totalSamples++;
        if (queryRoad(mx, mz, 2.2, 'any') || isPavedLandcover(ox, oz) || !!buildingAt(ox, oz)) {
          hardSamples++;
        }
      }
    }

    if (totalSamples === 0 || hardSamples / totalSamples < 0.45) continue;
    containedRings.add(ring);

    // 2. Normalize ring winding so walking pts[j] -> pts[j+1] ALWAYS has outward normal on the RIGHT (-tz, tx),
    //    remove duplicate/tiny vertices, and subdivide edges > 6 m into ~3 m sub-segments for crisp partial blocking.
    const clean = [];
    const nRaw = ring.length;
    for (let j = 0; j < nRaw; j++) {
      const pt = wind > 0 ? ring[nRaw - 1 - j] : ring[j];
      if (!clean.length || Math.hypot(pt[0] - clean[clean.length - 1][0], pt[1] - clean[clean.length - 1][1]) >= 0.15) {
        clean.push(pt);
      }
    }
    while (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.15) {
      clean.pop();
    }
    if (clean.length < 3) continue;

    const pts = [];
    for (let j = 0; j < clean.length; j++) {
      const a = clean[j];
      const b = clean[(j + 1) % clean.length];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      const subCount = len > 9.0 ? Math.max(2, Math.round(len / 6.0)) : 1;
      for (let s = 0; s < subCount; s++) {
        const f = s / subCount;
        pts.push([a[0] + dx * f, a[1] + dz * f]);
      }
    }

    // 3. Emit curbs on ALL non-blocked sub-segments of every containedRings island
    //    (never dropping edges for eHard < 0.5, since addFilledPlaza aprons & widened walks are not in raw 2 m landcover).
    const edgeCurb = new Uint8Array(pts.length);
    let hasAnyCurb = false;
    for (let j = 0; j < pts.length; j++) {
      const [ax, az] = pts[j];
      const [bx, bz] = pts[(j + 1) % pts.length];
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.15) continue;
      // Since pts is oriented CCW in (x, z), outward normal is strictly RIGHT of (tx, tz) = (-tz, tx)
      const outX = -dz / len;
      const outZ = dx / len;
      const subSteps = Math.max(1, Math.ceil(len / 1.5));
      let eBlocked = 0;
      for (let s = 0; s < subSteps; s++) {
        const f = (s + 0.5) / subSteps;
        const mx = ax + dx * f, mz = az + dz * f;
        if (
          buildingAt(mx, mz) ||
          buildingAt(mx + outX * 0.55, mz + outZ * 0.55) ||
          isExcludedHardscape(mx, mz) ||
          isSinningerPondApron(mx, mz) ||
          isCentennialPlanter(mx, mz, 0.35) ||
          isCentennialPlanter(mx + outX * 0.25, mz + outZ * 0.25, 0.35) ||
          queryRoad(mx, mz, 0.95, 'vehCurb') ||
          queryRoad(mx, mz, 0, 'walkInterior') ||
          inOtherGrass(mx + outX * 0.85, mz + outZ * 0.85, ring)
        ) {
          eBlocked++;
        }
      }
      if (eBlocked / subSteps < 0.5) {
        edgeCurb[j] = 1;
        hasAnyCurb = true;
      }
    }

    if (hasAnyCurb) {
      curbedSpecs.push({ pts, edgeCurb });
    }
  }

  function buildCurbs(scene, _ground) {
    const curbMaterial = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
    });
    const cTop = new T.Color('#c6c1b6');
    const cFace = new T.Color('#9f9a90');
    const topRGB = [cTop.r, cTop.g, cTop.b];
    const faceRGB = [cFace.r, cFace.g, cFace.b];

    const cells = new Map();
    function getBuf(x, z) {
      const k = cellKey(x, z, CELL_SIZE);
      let b = cells.get(k);
      if (!b) { b = { pos: [], col: [] }; cells.set(k, b); }
      return b;
    }
    function pushTri(buf, ax, ay, az, bx, by, bz, cx, cy, cz, rgb) {
      buf.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      buf.col.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
    }
    function sampleCross(cx, cz, vx, vz) {
      // Grass-side inner skirt -> inner top bevel -> outer top edge -> outer skirt down into concrete/base
      const x0 = cx - vx * 0.06, z0 = cz - vz * 0.06;
      const x1 = cx - vx * 0.02, z1 = cz - vz * 0.02;
      const x2 = cx + vx * (CURB_WIDTH - CURB_BEVEL), z2 = cz + vz * (CURB_WIDTH - CURB_BEVEL);
      const x3 = cx + vx * CURB_WIDTH, z3 = cz + vz * CURB_WIDTH;
      // Use baseGround consistently across all 3 points to match world.js lawns (+0.225) & walkways (+0.286)
      const gIn = baseGround(x0, z0);
      const gMid = baseGround(cx, cz);
      const gOut = baseGround(x3, z3);
      const topY = Math.max(gIn, gMid, gOut) + CURB_TOP_LIFT;
      return [
        x0, gIn + CURB_BOT_LIFT, z0,
        x1, topY, z1,
        x2, topY, z2,
        x3, gOut + CURB_BOT_LIFT, z3,
      ];
    }

    // Emit mitered, end-capped beveled concrete edging curbs along every curbed sub-segment.
    // All pts arrays are oriented CCW in (x, z) so outward normal is strictly RIGHT (-tz, tx).
    for (let sIdx = 0; sIdx < curbedSpecs.length; sIdx++) {
      const { pts, edgeCurb } = curbedSpecs[sIdx];
      const n = pts.length;
      const nx = new Float64Array(n);
      const nz = new Float64Array(n);
      const tx = new Float64Array(n);
      const tz = new Float64Array(n);
      const lens = new Float64Array(n);

      for (let j = 0; j < n; j++) {
        const [ax, az] = pts[j];
        const [bx, bz] = pts[(j + 1) % n];
        const dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz);
        lens[j] = len;
        if (len >= 1e-6) {
          tx[j] = dx / len;
          tz[j] = dz / len;
          nx[j] = -tz[j];
          nz[j] = tx[j];
        }
      }

      // Compute shared clamped outward miter vectors at every vertex joining two curbed edges
      const miterX = new Float64Array(n);
      const miterZ = new Float64Array(n);
      for (let v = 0; v < n; v++) {
        const prev = (v + n - 1) % n;
        if (!edgeCurb[prev] || !edgeCurb[v]) continue;
        let mx = nx[prev] + nx[v];
        let mz = nz[prev] + nz[v];
        const mLen = Math.hypot(mx, mz);
        if (mLen < 1e-4) {
          miterX[v] = nx[v];
          miterZ[v] = nz[v];
        } else {
          mx /= mLen;
          mz /= mLen;
          const dot = mx * nx[v] + mz * nz[v];
          let scale = Math.min(1.8, 1.0 / Math.max(0.55, dot));
          // Prevent self-folding on very short concave edges while keeping both meeting edges identical
          const tangProj = Math.abs(mx * tx[v] + mz * tz[v]);
          const minLen = Math.min(lens[prev], lens[v]);
          if (tangProj > 1e-4 && tangProj * scale * CURB_WIDTH > 0.42 * minLen) {
            scale = Math.max(0.5, (0.42 * minLen) / (tangProj * CURB_WIDTH));
          }
          miterX[v] = mx * scale;
          miterZ[v] = mz * scale;
        }
      }

      for (let j = 0; j < n; j++) {
        if (!edgeCurb[j] || lens[j] < 0.15) continue;
        const prev = (j + n - 1) % n;
        const next = (j + 1) % n;
        const hasPrev = !!edgeCurb[prev] && lens[prev] >= 0.15;
        const hasNext = !!edgeCurb[next] && lens[next] >= 0.15;

        const [sx, sz] = pts[j];
        const [ex, ez] = pts[next];
        const dx = ex - sx, dz = ez - sz;
        const outX = nx[j], outZ = nz[j];
        const startVX = hasPrev ? miterX[j] : outX;
        const startVZ = hasPrev ? miterZ[j] : outZ;
        const endVX = hasNext ? miterX[next] : outX;
        const endVZ = hasNext ? miterZ[next] : outZ;

        const buf = getBuf((sx + ex) * 0.5, (sz + ez) * 0.5);
        let steps = 1;
        if (lens[j] > 4.5) {
          const gA = baseGround(sx, sz), gB = baseGround(ex, ez), gM = baseGround((sx + ex) * 0.5, (sz + ez) * 0.5);
          steps = Math.abs(gM - (gA + gB) * 0.5) > 0.014 ? Math.ceil(lens[j] / 3.0) : Math.ceil(lens[j] / 8.0);
        }

        let prevCross = sampleCross(sx, sz, startVX, startVZ);
        // Closed 4-vertex start end-cap when the preceding edge is not curbed (outward normal along -t)
        if (!hasPrev) {
          pushTri(buf,
            prevCross[0], prevCross[1], prevCross[2],
            prevCross[9], prevCross[10], prevCross[11],
            prevCross[6], prevCross[7], prevCross[8],
            faceRGB);
          pushTri(buf,
            prevCross[0], prevCross[1], prevCross[2],
            prevCross[6], prevCross[7], prevCross[8],
            prevCross[3], prevCross[4], prevCross[5],
            faceRGB);
        }

        for (let k = 1; k <= steps; k++) {
          const f = k / steps;
          const vx = k === steps ? endVX : outX;
          const vz = k === steps ? endVZ : outZ;
          const cur = sampleCross(sx + dx * f, sz + dz * f, vx, vz);
          // Inner grass-facing cheek (p0 -> p1)
          pushTri(buf, prevCross[0], prevCross[1], prevCross[2], cur[3], cur[4], cur[5], cur[0], cur[1], cur[2], faceRGB);
          pushTri(buf, prevCross[0], prevCross[1], prevCross[2], prevCross[3], prevCross[4], prevCross[5], cur[3], cur[4], cur[5], faceRGB);
          // Flat top concrete cap (p1 -> p2)
          pushTri(buf, prevCross[3], prevCross[4], prevCross[5], cur[6], cur[7], cur[8], cur[3], cur[4], cur[5], topRGB);
          pushTri(buf, prevCross[3], prevCross[4], prevCross[5], prevCross[6], prevCross[7], prevCross[8], cur[6], cur[7], cur[8], topRGB);
          // Outer sidewalk-facing beveled face (p2 -> p3)
          pushTri(buf, prevCross[6], prevCross[7], prevCross[8], cur[9], cur[10], cur[11], cur[6], cur[7], cur[8], faceRGB);
          pushTri(buf, prevCross[6], prevCross[7], prevCross[8], prevCross[9], prevCross[10], prevCross[11], cur[9], cur[10], cur[11], faceRGB);
          prevCross = cur;
        }

        // Closed 4-vertex end end-cap when the following edge is not curbed (outward normal along +t)
        if (!hasNext) {
          pushTri(buf,
            prevCross[0], prevCross[1], prevCross[2],
            prevCross[6], prevCross[7], prevCross[8],
            prevCross[9], prevCross[10], prevCross[11],
            faceRGB);
          pushTri(buf,
            prevCross[0], prevCross[1], prevCross[2],
            prevCross[3], prevCross[4], prevCross[5],
            prevCross[6], prevCross[7], prevCross[8],
            faceRGB);
        }
      }
    }

    const chunks = [];
    for (const [key, buf] of cells.entries()) {
      if (!buf.pos.length) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(buf.pos, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(buf.col, 3));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();

      const mesh = new T.Mesh(geo, curbMaterial);
      mesh.name = 'campus_lawn_curbs_' + key;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      scene.add(mesh);

      const bs = geo.boundingSphere;
      chunks.push({ mesh, x: bs.center.x, z: bs.center.z, r: bs.radius });
    }

    let lastX = Infinity, lastZ = Infinity, lastTier = -1;
    function update(camera, tier = 1) {
      if (!camera) return;
      const pos = camera.position || camera;
      const x = pos.x, z = pos.z;
      const t = typeof tier === 'number' ? tier : (tier === 'Low' ? 0 : tier === 'High' ? 2 : 1);
      if (t === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 12) return;
      lastX = x; lastZ = z; lastTier = t;
      const cullDist = t <= 0 ? 115 : t === 1 ? 185 : 380;
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i];
        c.mesh.visible = Math.hypot(c.x - x, c.z - z) < cullDist + c.r;
      }
    }

    function dispose() {
      for (let i = 0; i < chunks.length; i++) {
        scene.remove(chunks[i].mesh);
        chunks[i].mesh.geometry.dispose();
      }
      curbMaterial.dispose();
    }

    return { update, dispose, count: curbedSpecs.length, chunks: chunks.length };
  }

  return { containedRings, buildCurbs };
}
