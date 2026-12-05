// Shared mathematical geometry & smooth elevation profiles for all Wabash River bridges
// and the Myers Pedestrian Bridge Lafayette railroad overpass.
// Used identically by world.js (ground/roadGround/terrain carving/road suppression),
// road-markings.js (stripe/curb suppression), riverfront.js (3D bridge & ramp builds),
// and lafayette.js (railroad trench clearance under Myers overpass) so zero DEM bumps,
// zero double-decks, and zero Z-fighting ever occur.

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(x, edge0, edge1) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function buildPolylineSpan(spec) {
  const pts = spec.pts;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const totalLen = cum[cum.length - 1] || 1;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const pad = spec.halfW + 4;
  return {
    ...spec,
    cum,
    totalLen,
    minX: minX - pad,
    maxX: maxX + pad,
    minZ: minZ - pad,
    maxZ: maxZ + pad,
  };
}

// Smooth bridge deck elevation along normalized arc-length t in [0, 1]
export function spanDeckY(span, t) {
  const u = clamp(t, 0, 1);
  return span.y0 + (span.y1 - span.y0) * u + span.arch * 4 * u * (1 - u);
}

// Sample smooth position, tangent, right-normal, deck elevation, and slope along a polyline span.
// Uses smooth tangent blending near interior vertices so curved bridges (Columbia St) flow cleanly.
export function sampleBridgeSpan(span, t) {
  const u = clamp(t, 0, 1);
  const dist = u * span.totalLen;
  const { pts, cum } = span;
  let seg = pts.length - 2;
  for (let i = 0; i < pts.length - 1; i++) {
    if (dist <= cum[i + 1] || i === pts.length - 2) {
      seg = i;
      break;
    }
  }
  const segLen = Math.max(1e-4, cum[seg + 1] - cum[seg]);
  const f = clamp((dist - cum[seg]) / segLen, 0, 1);
  const [ax, az] = pts[seg];
  const [bx, bz] = pts[seg + 1];
  const x = ax + (bx - ax) * f;
  const z = az + (bz - az) * f;

  // Smooth tangent across segment joints using a 3m finite difference along arc length
  const dt = Math.min(0.015, 2.5 / span.totalLen);
  const posAt = (tu) => {
    const d = clamp(tu, 0, 1) * span.totalLen;
    let s = pts.length - 2;
    for (let i = 0; i < pts.length - 1; i++) {
      if (d <= cum[i + 1] || i === pts.length - 2) { s = i; break; }
    }
    const sl = Math.max(1e-4, cum[s + 1] - cum[s]);
    const sf = clamp((d - cum[s]) / sl, 0, 1);
    return [pts[s][0] + (pts[s + 1][0] - pts[s][0]) * sf, pts[s][1] + (pts[s + 1][1] - pts[s][1]) * sf];
  };
  const [px, pz] = posAt(Math.max(0, u - dt));
  const [qx, qz] = posAt(Math.min(1, u + dt));
  const tLen = Math.hypot(qx - px, qz - pz) || 1;
  const ux = (qx - px) / tLen;
  const uz = (qz - pz) / tLen;
  const nx = -uz;
  const nz = ux;
  const yaw = Math.atan2(-uz, ux);

  const y = spanDeckY(span, u);
  const yPrev = spanDeckY(span, Math.max(0, u - dt));
  const yNext = spanDeckY(span, Math.min(1, u + dt));
  const arcStep = Math.max(1e-4, (Math.min(1, u + dt) - Math.max(0, u - dt)) * span.totalLen);
  const slope = Math.atan2(yNext - yPrev, arcStep);

  return { x, z, y, ux, uz, nx, nz, yaw, slope, dist };
}

// Project (x, z) onto a polyline span, returning { dist, t, lateral } or null outside bounding box or past endpoints
export function projectOntoSpan(span, x, z, extraWidth = 0, endPad = 0.5) {
  if (x < span.minX || x > span.maxX || z < span.minZ || z > span.maxZ) return null;
  const { pts, cum, totalLen } = span;
  let bestD2 = Infinity;
  let bestDist = 0;
  let bestSeg = 0;
  let bestRawF = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const abx = bx - ax, abz = bz - az;
    const len2 = abx * abx + abz * abz || 1;
    const rawF = ((x - ax) * abx + (z - az) * abz) / len2;
    const f = clamp(rawF, 0, 1);
    const px = ax + abx * f, pz = az + abz * f;
    const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestDist = cum[i] + f * (cum[i + 1] - cum[i]);
      bestSeg = i;
      bestRawF = rawF;
    }
  }
  // Reject points past either bridge abutment so approach roadways right outside the bridge are NEVER suppressed!
  if (bestSeg === 0 && bestRawF < 0) {
    const segLen = Math.max(1e-4, cum[1] - cum[0]);
    if (-bestRawF * segLen > endPad) return null;
  }
  if (bestSeg === pts.length - 2 && bestRawF > 1) {
    const segLen = Math.max(1e-4, cum[bestSeg + 1] - cum[bestSeg]);
    if ((bestRawF - 1) * segLen > endPad) return null;
  }
  const lat = Math.sqrt(bestD2);
  if (lat > span.halfW + extraWidth) return null;
  return { dist: bestDist, t: bestDist / totalLen, lateral: lat };
}

// 1. John T. Myers Pedestrian Bridge — dead-smooth gentle arch across the Wabash River
export const MYERS_SPAN = buildPolylineSpan({
  name: 'myers',
  pts: [[1238.6, 941.8], [1437.1, 1037.2]],
  halfW: 4.6,
  y0: -22.95,
  y1: -22.25,
  arch: 0.45,
});

// 2. Myers East Railroad Overpass — elevated concrete viaduct clearing active Amtrak rails by +5.5m
export const MYERS_OVERPASS = buildPolylineSpan({
  name: 'myers-overpass',
  pts: [[1437.1, 1037.2], [1454.2, 1044.5], [1481.5, 1051.5]],
  halfW: 4.3,
  y0: -22.25,
  y1: -21.95,
  arch: 0.10,
});

// 3. Columbia Street Car Bridge — follows exact 6-point curved OSM roadway (way 4825), flush with +0.30m road deck
export const COLUMBIA_SPAN = buildPolylineSpan({
  name: 'columbia',
  pts: [
    [1223.1, 1081.3],
    [1350.7, 1138.9],
    [1364.9, 1143.7],
    [1379.6, 1147.2],
    [1395.4, 1149.5],
    [1406.4, 1149.8],
  ],
  halfW: 5.4,
  y0: -21.55,
  y1: -21.20,
  arch: 2.55,
});

// 4. South Street Car Bridge — follows exact OSM roadway (way 4826), flush with +0.30m road deck
export const SOUTH_SPAN = buildPolylineSpan({
  name: 'south',
  pts: [[1195.7, 1080.0], [1435.6, 1225.0]],
  halfW: 5.5,
  y0: -22.20,
  y1: -19.05,
  arch: 1.35,
});

// 5. Harrison Street / Old US-231 Car Bridge — wide 4-lane divided bridge covering both WB 5092 & EB 5090
export const HARRISON_SPAN = buildPolylineSpan({
  name: 'harrison',
  pts: [[1292.7, 368.8], [1432.7, 371.3], [1541.8, 373.0]],
  halfW: 9.6,
  y0: -20.95,
  y1: -21.25,
  arch: 1.15,
});

export const ALL_EAST_BRIDGE_SPANS = [
  MYERS_SPAN,
  MYERS_OVERPASS,
  COLUMBIA_SPAN,
  SOUTH_SPAN,
  HARRISON_SPAN,
];

// Smoothly levels sideways DEM tilt and blends elevation over 18m beyond BOTH ends of
// Columbia, South, and Harrison car bridges so approach asphalt & grass polygons meet every
// bridge abutment flush to the exact millimeter (zero vertical steps, zero grass burying roads!).
const APPROACH_CAR_SPANS = [COLUMBIA_SPAN, SOUTH_SPAN, HARRISON_SPAN];
export function blendEastBridgeApproachY(x, z, rawY, baseGroundFn) {
  if (x < 1155 || x > 1590 || z < 335 || z > 1275) return rawY;
  for (let i = 0; i < APPROACH_CAR_SPANS.length; i++) {
    const span = APPROACH_CAR_SPANS[i];
    const blendLen = (span === COLUMBIA_SPAN) ? 42.0 : 28.0;
    const padLat = (span === COLUMBIA_SPAN) ? 16.0 : 12.0;
    if (x < span.minX - blendLen - 4 || x > span.maxX + blendLen + 4 || z < span.minZ - blendLen - 4 || z > span.maxZ + blendLen + 4) continue;
    const pts = span.pts;
    for (const endIdx of [0, 1]) {
      const pEnd = endIdx === 0 ? pts[0] : pts[pts.length - 1];
      const pAdj = endIdx === 0 ? pts[1] : pts[pts.length - 2];
      // Outward unit direction along the approach road away from the bridge abutment
      const dx = pEnd[0] - pAdj[0], dz = pEnd[1] - pAdj[1];
      const dLen = Math.hypot(dx, dz) || 1;
      const ox = dx / dLen, oz = dz / dLen;
      const rx = x - pEnd[0], rz = z - pEnd[1];
      const along = rx * ox + rz * oz; // >0 moving away from bridge along approach
      if (along < -2.0 || along > blendLen) continue;
      const lat = Math.abs(-rx * oz + rz * ox);
      if (lat > span.halfW + padLat) continue;
      const wLat = 1 - smoothstep(lat, span.halfW + 2.4, span.halfW + padLat);
      const wAlong = along < 0 ? 1.0 : (1 - smoothstep(along, 0.0, blendLen));
      const w = wLat * wAlong;
      if (w <= 0.001) continue;
      // Target elevation: flush with bridge asphalt at along=0 (spanDeckY - 0.28 so roadGround + 0.302 === bridge deck + 0.02!),
      // smoothly grading into the centerline's natural terrain height over blendLen (eliminating sideways DEM tilt!).
      const endGroundY = spanDeckY(span, endIdx) - 0.28;
      const clAlong = clamp(along, 0, blendLen);
      const cx = pEnd[0] + ox * clAlong, cz = pEnd[1] + oz * clAlong;
      const clNatural = baseGroundFn ? baseGroundFn(cx, cz) : rawY;
      const tBlend = smoothstep(clAlong, 0.0, blendLen);
      const targetY = endGroundY + (clNatural - endGroundY) * tBlend;
      return rawY + (targetY - rawY) * w;
    }
  }
  return rawY;
}

// Clamp terrain & ground-cover vertices strictly below every Wabash bridge deck so green DEM humps NEVER poke through decks!
export function clampTerrainBelowEastBridges(x, z, ty) {
  if (x < 1175 || x > 1565 || z < 340 || z > 1255) return ty;
  for (let i = 0; i < ALL_EAST_BRIDGE_SPANS.length; i++) {
    const span = ALL_EAST_BRIDGE_SPANS[i];
    const isElevatedPed = (span === MYERS_SPAN || span === MYERS_OVERPASS);
    const extraW = isElevatedPed ? 5.5 : 12.0;
    const endPad = isElevatedPed ? 3.0 : 3.5;
    const hit = projectOntoSpan(span, x, z, extraW, endPad);
    if (!hit) continue;
    const deckY = spanDeckY(span, hit.t);
    // Near car-bridge abutments, smoothly allow terrain up to deckY - 0.28 (flush with approach road);
    // everywhere across the bridge span interior (and all of Myers), keep terrain strictly <= deckY - 0.65!
    const nearEnd = isElevatedPed
      ? 0.0
      : (1 - smoothstep(hit.dist, 0.5, 4.5)) + smoothstep(hit.dist, span.totalLen - 4.5, span.totalLen - 0.5);
    const maxAllowed = deckY - (0.65 - 0.37 * clamp(nearEnd, 0, 1));
    if (ty > maxAllowed) {
      const wLat = 1 - smoothstep(hit.lateral, span.halfW + (isElevatedPed ? 2.0 : 3.8), span.halfW + extraW);
      const wEnd = isElevatedPed
        ? 1.0
        : (smoothstep(hit.dist, -3.5, 0.0) * (1 - smoothstep(hit.dist, span.totalLen, span.totalLen + 3.5)));
      const w = wLat * wEnd;
      ty = ty + (maxAllowed - ty) * w;
    }
  }
  return ty;
}

// Fast AABB test for triangle subdivision in world.js — returns true only when a triangle touches a bridge, its 12m carved skirt, or Columbia east approach.
export function overlapsEastBridgeAABB(minX, minZ, maxX, maxZ) {
  if (maxX < 1170 || minX > 1570 || maxZ < 335 || minZ > 1260) return false;
  if (maxX >= 1400 && minX <= 1462 && maxZ >= 1138 && minZ <= 1162) return true;
  for (let i = 0; i < ALL_EAST_BRIDGE_SPANS.length; i++) {
    const s = ALL_EAST_BRIDGE_SPANS[i];
    if (maxX >= s.minX - 14 && minX <= s.maxX + 14 && maxZ >= s.minZ - 14 && minZ <= s.maxZ + 14) return true;
  }
  return false;
}

// Exact point-in-bridge-footprint test for skipping stray OSM grass/park/wood triangles directly on top of bridge decks.
export function isInsideEastBridgeFootprint(x, z, extraW = 2.2) {
  if (x < 1185 || x > 1555 || z < 350 || z > 1245) return false;
  for (let i = 0; i < ALL_EAST_BRIDGE_SPANS.length; i++) {
    const span = ALL_EAST_BRIDGE_SPANS[i];
    const hit = projectOntoSpan(span, x, z, extraW, 1.5);
    if (hit) return true;
  }
  return false;
}

// Fast ground/roadGround override returning smooth mathematical bridge deck elevation (or null)
export function eastBridgeDeckY(x, z) {
  if (x < 1185 || x > 1555 || z < 350 || z > 1245) return null;
  for (let i = 0; i < ALL_EAST_BRIDGE_SPANS.length; i++) {
    const span = ALL_EAST_BRIDGE_SPANS[i];
    const hit = projectOntoSpan(span, x, z, 0.75);
    if (hit) return spanDeckY(span, hit.t);
  }
  return null;
}

// Active Amtrak/CSX railroad centerline X coordinate as a function of Z through the Lafayette waterfront.
// Passes cleanly underneath the center of MYERS_OVERPASS (x ≈ 1465 at z = 1046) with 5.5m vertical headroom,
// lines up with the Big Four Depot trackside boarding platform (x ≈ 1474.5 at z = 1015),
// and stays cleanly west of the Riehle Plaza east switchback ramps (x >= 1480).
export function lafayetteRailX(z) {
  // Smooth continuous alignment from Ferry St north through Depot & Myers Overpass south to South St
  if (z <= 1015) {
    // North of/at Depot: straight tangent parallel to Big Four Depot west facade
    return 1474.5 + (1015 - z) * 0.401;
  }
  // South of Depot (z = 1015..1265): gentle SSW sweep under Myers Overpass (1465.2, 1046) -> Columbia (1453, 1149) -> South (1446, 1245)
  const dz = z - 1015;
  if (dz <= 45) {
    const u = dz / 45;
    return 1474.5 - 12.2 * u; // at z=1046 (u=0.689): x=1466.1; at z=1060: x=1462.3
  }
  const d2 = z - 1060;
  return 1462.3 - d2 * 0.088; // at z=1149 (Columbia): x=1454.5; at z=1245 (South): x=1446.0
}

// Carves the +5.5m DEM overpass dirt mound beneath MYERS_OVERPASS down to true railroad grade (-27.45m)
// so terrain & tracks pass cleanly UNDER the elevated steel-caged pedestrian viaduct with zero mound/clipping.
export function carveEastRailroadTrenchY(x, z, rawY) {
  if (x < 1438 || x > 1484 || z < 1010 || z > 1098) return rawY;
  const rx = lafayetteRailX(z);
  const dx = Math.abs(x - rx);
  if (dx > 16) return rawY;
  // Longitudinal envelope centered on the overpass hump (z = 1020..1084)
  const wz = smoothstep(z, 1012, 1030) * (1 - smoothstep(z, 1068, 1094));
  if (wz <= 0.001) return rawY;
  const wx = 1 - smoothstep(dx, 6.5, 16.0);
  const w = wz * wx;
  if (w <= 0.001) return rawY;
  const targetY = -27.45;
  return rawY < targetY ? rawY : rawY + (targetY - rawY) * w;
}

// Suppresses raw OSM road/cycleway/footway/steps visual ribbons (and road-markings) that are
// replaced by our crisp, flat, non-Z-fighting bridge decks and Myers east/west architectural ramps.
// NOTE: world.roads still keeps every way intact for walking/navigation graphs!
export function isSuppressedEastBridgeWay(type, name, points) {
  if (!points || points.length < 2) return false;
  if (name === 'John T. Meyers Pedestrian Bridge') return true;
  // Compute quick AABB
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  if (maxX < 1220 || minX > 1555) return false;

  // Suppress the Lafayette Myers Bridge ramp/overpass OSM spaghetti (ways 4867, 4868, 4869, 4905, 4952, 4956, 4957, 5005-5007, 5022, 5058-5060)
  // while KEEPING Riehle Plaza (pedestrian), 2nd St / Main St approaches, and the Depot north plaza walkways!
  if ((type === 'cycleway' || type === 'steps' || type === 'footway') && name !== 'Riehle Plaza') {
    const inLafayetteBridgehead =
      minX >= 1433 && maxX <= 1498 && minZ >= 1028 && maxZ <= 1098;
    if (inLafayetteBridgehead) return true;
    // Also suppress the west staircase stub right on Tapawingo bridgehead (way 4997: 1229..1239, 936..943)
    if (type === 'steps' && minX >= 1226 && maxX <= 1242 && minZ >= 933 && maxZ <= 945) return true;
    // Also suppress the north riverbank ramp dropping off mid-Myers Bridge (way 5019: 1399..1458, 1010..1031)
    if (type === 'cycleway' && name === 'Wabash Heritage Trail' && minX >= 1395 && maxX <= 1460 && minZ >= 1008 && maxZ <= 1033) return true;
  }
  return false;
}

// Per-segment suppression for car-bridge river-crossing spans & rail-corridor footways overlapping Myers Overpass.
// Keeps approach roads right up to the bridge abutments 100% rendered so road-to-bridge handoff is seamless!
export function isSuppressedEastBridgeSegment(type, name, ax, az, bx, bz) {
  const mx = (ax + bx) * 0.5;
  const mz = (az + bz) * 0.5;
  if (mx < 1185 || mx > 1550) return false;
  // Suppress vehicle roadway segments ON Columbia, South, and Harrison bridge spans (our 3D bridge owns the asphalt & striping!)
  if (projectOntoSpan(COLUMBIA_SPAN, mx, mz, 1.8)) return true;
  if (projectOntoSpan(SOUTH_SPAN, mx, mz, 1.8)) return true;
  if (projectOntoSpan(HARRISON_SPAN, mx, mz, 2.2)) return true;
  if (projectOntoSpan(MYERS_SPAN, mx, mz, 1.5)) return true;
  if (projectOntoSpan(MYERS_OVERPASS, mx, mz, 1.5)) return true;
  // Suppress the footway segment running straight down the carved railroad tracks under Myers Overpass (way 4918: z=1020..1072)
  if ((type === 'footway' || type === 'path' || type === 'track') && mx >= 1448 && mx <= 1476 && mz >= 1018 && mz <= 1074) {
    return true;
  }
  return false;
}
