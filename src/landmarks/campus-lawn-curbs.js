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
const CURB_TOP_LIFT = 0.312;  // ~2.6cm subtle crisp concrete curb lip above +0.286 sidewalks
const CURB_BOT_LIFT = 0.04;   // anchored cleanly below flat grass (+0.225) and landcover (+0.00)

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
  } = opts;

  // Spatial index of all paved road/walkway segments for fast O(1) perimeter checks
  const roadGrid = new Map();
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const [type, name, width, pts] = roads[rIdx];
    if (!pts || pts.length < 2 || type === 'corridor' || /tunnel/i.test(name || '')) continue;
    const isVeh = VEHICLE_CURB_TYPES.has(type) && width >= 5.5;
    const isWalk = WALK_TYPES.has(type) && width >= 1.2;
    if (!isVeh && !isWalk && type !== 'service') continue;
    for (let j = 1; j < pts.length; j++) {
      const [ax, az] = pts[j - 1];
      const [bx, bz] = pts[j];
      if (Math.hypot(bx - ax, bz - az) < 0.25) continue;
      addSegToGrid(roadGrid, { ax, az, bx, bz, halfW: width * 0.5, isVeh, isWalk }, width * 0.5 + 3.0);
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

  const containedRings = new Set();
  const curbedSpecs = [];

  for (let i = 0; i < grassEntries.length; i++) {
    const e = grassEntries[i];
    const { ring, cx, cz, area, wind } = e;
    if (terraceRings?.has(ring)) continue;
    if (area < 5 || area > 12000) continue;
    // Focus on Purdue campus + Chauncey / West Lafayette corridor
    if (cx < -1150 || cx > 820 || cz < -780 || cz > 920) continue;
    // Exclude Birck Golf Complex fairways/greens (NW)
    if (cx < -620 && cz < -490) continue;
    // Exclude Sinninger Pond & Armstrong Kirk Plaza custom concrete apron
    if (Math.hypot(cx + 31.15, cz - 168.85) < 16) continue;
    if (cx > -186 && cx < -160 && cz > -286 && cz < -263) continue;
    // Skip polygons whose centroid sits inside a building or bespoke hardscape courtyard
    if (buildingAt(cx, cz) || isExcludedHardscape(cx, cz)) continue;

    let totalSamples = 0;
    let hardSamples = 0;
    const edgeCurb = new Uint8Array(ring.length);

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
      let eHard = 0, eBlocked = 0;

      for (let s = 0; s < steps; s++) {
        const f = (s + 0.5) / steps;
        const mx = ax + dx * f, mz = az + dz * f;
        const ox = mx + outX * 1.45, oz = mz + outZ * 1.45;
        totalSamples++;

        const nearPaved = queryRoad(mx, mz, 2.2, 'any') || isPavedLandcover(ox, oz) || !!buildingAt(ox, oz);
        if (nearPaved) {
          hardSamples++;
          eHard++;
        }
        // Skip curb along: building walls, vehicle street curbs (already built by road-markings.js),
        // walkway interiors (never slice across a sidewalk), bespoke hardscapes, or shared grass-to-grass seams
        if (
          buildingAt(mx, mz) ||
          buildingAt(mx + outX * 0.55, mz + outZ * 0.55) ||
          isExcludedHardscape(mx, mz) ||
          queryRoad(mx, mz, 0.95, 'vehCurb') ||
          queryRoad(mx, mz, 0, 'walkInterior') ||
          inOtherGrass(mx + outX * 0.85, mz + outZ * 0.85, ring)
        ) {
          eBlocked++;
        }
      }
      if (eHard / steps >= 0.5 && eBlocked / steps < 0.5) {
        edgeCurb[j] = 1;
      }
    }

    if (totalSamples > 0 && hardSamples / totalSamples >= 0.45) {
      containedRings.add(ring);
      curbedSpecs.push({ ring, wind, edgeCurb });
    }
  }

  function buildCurbs(scene, ground) {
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

    // Emit beveled concrete edging curb strictly along concrete-facing edges of contained grass islands.
    // Travel along edge so outward vector is ALWAYS to the left/right consistently for outward CCW normals:
    // If wind === +1 (CW), walking ax->bx has outward = (+dz, -dx) on the LEFT (-right), so walk bx->ax
    // so outward is on the RIGHT! If wind === -1 (CCW), walking ax->bx already has outward on the RIGHT!
    for (let sIdx = 0; sIdx < curbedSpecs.length; sIdx++) {
      const { ring, wind, edgeCurb } = curbedSpecs[sIdx];
      for (let j = 0; j < ring.length; j++) {
        if (!edgeCurb[j]) continue;
        const pA = ring[j];
        const pB = ring[(j + 1) % ring.length];
        // Orient start->end so `out` is strictly to the RIGHT of (end - start)
        const sx = wind > 0 ? pB[0] : pA[0];
        const sz = wind > 0 ? pB[1] : pA[1];
        const ex = wind > 0 ? pA[0] : pB[0];
        const ez = wind > 0 ? pA[1] : pB[1];
        const dx = ex - sx, dz = ez - sz;
        const len = Math.hypot(dx, dz);
        if (len < 0.35) continue;
        const tx = dx / len, tz = dz / len;
        // Right of (tx, tz) is (-tz, tx) — verify: for CW pA=(0,0)->pB=(1,0), start=(1,0)->end=(0,0), t=(-1,0), right=(0,-1) = NORTH = OUTWARD!
        const outX = -tz, outZ = tx;
        const buf = getBuf((sx + ex) * 0.5, (sz + ez) * 0.5);
        const steps = Math.max(1, Math.ceil(len / 6.0));

        const sample = (f) => {
          const cx = sx + dx * f, cz = sz + dz * f;
          // Grass-side inner skirt -> inner top bevel -> outer top edge -> outer skirt down into concrete/base
          const x0 = cx - outX * 0.06, z0 = cz - outZ * 0.06;
          const x1 = cx - outX * 0.02, z1 = cz - outZ * 0.02;
          const x2 = cx + outX * (CURB_WIDTH - CURB_BEVEL), z2 = cz + outZ * (CURB_WIDTH - CURB_BEVEL);
          const x3 = cx + outX * CURB_WIDTH, z3 = cz + outZ * CURB_WIDTH;
          const gIn = ground(x0, z0);
          const gMid = ground(cx, cz);
          const gOut = baseGround(x3, z3);
          const topY = Math.max(gMid, gOut) + CURB_TOP_LIFT;
          return [
            x0, gIn + CURB_BOT_LIFT, z0,
            x1, topY, z1,
            x2, topY, z2,
            x3, gOut + CURB_BOT_LIFT, z3,
          ];
        };

        let prev = sample(0);
        for (let k = 1; k <= steps; k++) {
          const cur = sample(k / steps);
          // Inner grass-facing cheek (p0 -> p1)
          pushTri(buf, prev[0], prev[1], prev[2], cur[3], cur[4], cur[5], cur[0], cur[1], cur[2], faceRGB);
          pushTri(buf, prev[0], prev[1], prev[2], prev[3], prev[4], prev[5], cur[3], cur[4], cur[5], faceRGB);
          // Flat top concrete cap (p1 -> p2)
          pushTri(buf, prev[3], prev[4], prev[5], cur[6], cur[7], cur[8], cur[3], cur[4], cur[5], topRGB);
          pushTri(buf, prev[3], prev[4], prev[5], prev[6], prev[7], prev[8], cur[6], cur[7], cur[8], topRGB);
          // Outer sidewalk-facing beveled face (p2 -> p3)
          pushTri(buf, prev[6], prev[7], prev[8], cur[9], cur[10], cur[11], cur[6], cur[7], cur[8], faceRGB);
          pushTri(buf, prev[6], prev[7], prev[8], prev[9], prev[10], prev[11], cur[9], cur[10], cur[11], faceRGB);
          prev = cur;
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
