import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue University Airport (KLAF) — Airfield, Runways 10/28 & 05/23, OSM Taxiways & Aprons,
// FAA Markings & Hold-Short Signs, Static Fleet (CRJ-200 + 5 Purdue Flight-School Aircraft),
// Purdue Aviation Fuel Farm, Night Airfield Lighting (HIRL/MIRL, PAPI-4, Taxiway LEDs),
// and Animated Windsock.
//
// Embedded coordinates come directly from OpenStreetMap projected to Purdue After Rain meters.
// Strict draw-call budget: <= 6 merged meshes total, distance-culled to 0 draw calls on campus.

export const AIRPORT_Y = -4.00;
export const AIRPORT_BOUNDS = [-3340, 1250, -1060, 2360];

export function isInAirportZone(x, z) {
  return x >= -3340 && x <= -1060 && z >= 1250 && z <= 2360;
}

export function airportGround(x, z, baseY) {
  if (!isInAirportZone(x, z)) return baseY;
  // Smooth 40m feather along the east (x=-1100..-1060) and north (z=1250..1290) edges of the airport zone
  // so there is zero vertical cliff step across residential roads, footways, or border parking lots.
  const ex = x > -1100 ? Math.max(0, Math.min(1, (-1060 - x) / 40.0)) : 1;
  const nz = z < 1290 ? Math.max(0, Math.min(1, (z - 1250) / 40.0)) : 1;
  const edgeFade = (ex * ex * (3 - 2 * ex)) * (nz * nz * (3 - 2 * nz));
  if (edgeFade <= 0) return baseY;
  // Outside the SW campus elevation grid (west of x=-1372.8 or south of z=1337.9): flat airfield plateau
  if (x < -1372.8 || z > 1337.9) return baseY + (AIRPORT_Y - baseY) * edgeFade;
  // Smooth 40m blend collar inside the SW campus border so there is zero step or cliff
  const tx = x < -1332.8 ? (-1332.8 - x) / 40.0 : 0;
  const tz = z > 1297.9 ? (z - 1297.9) / 40.0 : 0;
  const tRaw = Math.max(tx, tz);
  if (tRaw <= 0) return baseY;
  const t = (tRaw >= 1 ? 1 : tRaw * tRaw * (3 - 2 * tRaw)) * edgeFade;
  return baseY + (AIRPORT_Y - baseY) * t;
}

export const airportLandmarks = [
  [
    'Purdue University Airport (KLAF)',
    'Purdue University Airport (KLAF)',
    -1460,
    1420,
    [-1448, 1418, -0.02],
    '1501 Aviation Dr. · Runways 10/28 & 5/23',
    [-1448, 1418],
    [-1560, 1520],
  ],
  [
    'Amelia Earhart Terminal',
    'Amelia Earhart Terminal',
    -1522,
    1363,
    [-1522, 1326, 0.04],
    '1501 Aviation Dr. · Commercial Terminal',
    [-1522, 1326],
    [-1522, 1363],
  ],
  [
    'Niswonger Aviation Technology Building',
    'Niswonger Aviation Technology Building',
    -1325,
    1350,
    [-1325, 1304, 0.06],
    '1401 Aviation Dr. · School of Aviation',
    [-1325, 1304],
    [-1325, 1350],
  ],
  [
    'Maurice J. Zucrow Laboratories',
    'Maurice J. Zucrow Laboratories',
    -2295,
    1475,
    [-2254, 1460, 0.04],
    '500 Allison Rd. · Propulsion & Hypersonics',
    [-2254, 1460],
    [-2251, 1500],
  ],
];

// Distance-culling center & radii (Low: 760m, Medium: 980m, High: 1220m)
// Center (-1780, 1650) is ~2,456m from 210 W Wood St (485, 700) and ~2,339m from PMU (228, 450) -> 0 draw calls!
const CULL_CENTER_X = -1780;
const CULL_CENTER_Z = 1650;
const CULL_RADII = [760, 980, 1220];

// Reserved clear parking boxes for flyable player aircraft (zero static obstacles placed inside!)
const RESERVED_PARKING_BOXES = [
  { name: 'Main Terminal Ramp', minX: -1475, maxX: -1430, minZ: 1405, maxZ: 1445, cx: -1455, cz: 1425, yaw: -0.78 },
  { name: 'Niswonger Ramp', minX: -1365, maxX: -1325, minZ: 1405, maxZ: 1442, cx: -1345, cz: 1420, yaw: -0.62 },
  { name: 'Purdue Aviation FBO Ramp', minX: -1835, maxX: -1785, minZ: 1610, maxZ: 1648, cx: -1810, cz: 1625, yaw: 0.16 },
];

function isInReservedBox(x, z, pad = 2.0) {
  for (let i = 0; i < RESERVED_PARKING_BOXES.length; i++) {
    const b = RESERVED_PARKING_BOXES[i];
    if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Exact OpenStreetMap KLAF Runway, Apron & Taxiway Geometry (world meters)
// ---------------------------------------------------------------------------

const RWY_10_28 = {
  ref: '10/28',
  a: [-3198.3, 1610.8], // Runway 10 (West end, landing heading ~099° ESE)
  b: [-1134.4, 1940.6], // Runway 28 (East end, landing heading ~279° WNW)
  width: 45.72,
  y: AIRPORT_Y + 0.075,
  paintY: AIRPORT_Y + 0.088,
};

const RWY_05_23 = {
  ref: '05/23',
  a: [-2129.9, 2250.4], // Runway 5  (SW end, landing heading ~050° NE)
  b: [-1167.2, 1430.2], // Runway 23 (NE end, landing heading ~230° SW)
  width: 30.48,
  y: AIRPORT_Y + 0.060,
  paintY: AIRPORT_Y + 0.073,
};

// Runway intersection point (exact OSM shared node)
const RWY_INTERSECT = [-1664.7, 1854.1];

// All 3 real OSM KLAF Aprons (closed rings without duplicate closing vertex)
const OSM_APRONS = [
  {
    id: 74163121, // Purdue Aviation FBO Apron
    pts: [
      [-1932.1, 1580.6], [-1942.1, 1639.4], [-1768.6, 1667.2], [-1756.0, 1607.4],
      [-1768.3, 1605.7], [-1767.9, 1603.1], [-1841.5, 1592.9], [-1842.9, 1596.1],
      [-1907.5, 1584.6], [-1905.8, 1574.1], [-1905.2, 1570.2], [-1936.5, 1564.8],
      [-1939.7, 1579.6],
    ],
  },
  {
    id: 74163129, // Main Terminal, Amelia Earhart Terminal, Hangar 4 & Niswonger Apron
    pts: [
      [-1635.1, 1510.2], [-1565.0, 1449.1], [-1529.0, 1419.8], [-1528.8, 1372.8],
      [-1530.6, 1368.5], [-1533.1, 1365.4], [-1537.9, 1364.4], [-1584.7, 1363.6],
      [-1584.2, 1333.2], [-1529.2, 1333.3], [-1529.2, 1322.4], [-1524.7, 1308.7],
      [-1520.4, 1315.5], [-1513.6, 1328.5], [-1487.0, 1328.8], [-1486.9, 1341.1],
      [-1486.9, 1391.2], [-1423.7, 1391.2], [-1423.7, 1381.6], [-1341.2, 1380.6],
      [-1341.2, 1383.7], [-1330.2, 1384.0], [-1328.7, 1385.6], [-1323.4, 1385.7],
      [-1321.8, 1384.1], [-1311.3, 1384.1], [-1310.9, 1387.5], [-1298.3, 1387.6],
      [-1298.8, 1395.2], [-1269.0, 1395.2], [-1252.2, 1380.7], [-1241.1, 1380.3],
      [-1224.7, 1399.2], [-1237.7, 1410.6], [-1268.8, 1437.8], [-1268.3, 1491.0],
      [-1357.4, 1491.6], [-1357.7, 1483.1], [-1363.6, 1483.3], [-1434.7, 1483.5],
      [-1435.4, 1484.4], [-1447.1, 1471.7], [-1452.8, 1476.3], [-1468.2, 1488.2],
      [-1468.7, 1487.8], [-1519.8, 1531.4], [-1552.1, 1559.0], [-1551.7, 1559.3],
      [-1557.0, 1565.9], [-1567.7, 1574.1], [-1574.1, 1579.9], [-1617.2, 1529.5],
    ],
  },
  {
    id: 74163141, // Hangar 5 & Hangar 6 Ramp Apron
    pts: [
      [-1799.3, 1373.3], [-1726.5, 1383.1], [-1720.6, 1384.3], [-1734.3, 1466.1],
      [-1732.7, 1463.2], [-1730.7, 1461.4], [-1728.6, 1460.4], [-1726.2, 1460.0],
      [-1700.0, 1464.3], [-1612.0, 1394.6], [-1610.4, 1384.3], [-1584.7, 1363.6],
      [-1584.2, 1333.2], [-1584.2, 1322.3], [-1529.2, 1322.4], [-1524.7, 1308.7],
      [-1603.1, 1309.6], [-1603.4, 1324.9], [-1647.1, 1323.1], [-1652.8, 1359.0],
      [-1683.5, 1354.2], [-1695.0, 1352.3], [-1730.9, 1346.5], [-1733.5, 1346.9],
      [-1766.7, 1341.4], [-1786.9, 1337.7], [-1792.0, 1336.8],
    ],
  },
];

// Major OSM Taxiway Network (exact coordinates from klaf_osm.json, simplified where dense curves occur)
const OSM_TAXIWAYS = [
  // Primary named taxiways (width 14m)
  {
    ref: 'A', width: 14, lights: true,
    pts: [[-1452.8, 1476.3], [-1391.4, 1546.0], [-1363.2, 1577.7], [-1353.7, 1588.8], [-1217.4, 1748.1], [-1210.1, 1756.1]],
  },
  {
    ref: 'A1', width: 14, lights: true,
    pts: [[-1210.1, 1756.1], [-1199.7, 1770.1], [-1190.0, 1785.6], [-1181.0, 1803.8], [-1169.9, 1839.6], [-1165.8, 1867.8], [-1165.6, 1885.5], [-1170.4, 1935.6]],
  },
  {
    ref: 'A2', width: 14, lights: true,
    pts: [[-1210.1, 1756.1], [-1203.1, 1774.2], [-1202.3, 1789.6], [-1206.2, 1803.4], [-1212.4, 1809.1], [-1234.2, 1824.9], [-1246.0, 1836.5], [-1254.0, 1855.5], [-1260.9, 1898.7], [-1266.4, 1909.3], [-1277.6, 1914.4], [-1341.8, 1904.5]],
  },
  {
    ref: 'B', width: 14, lights: true,
    pts: [[-1567.7, 1574.1], [-1571.7, 1628.1], [-1574.0, 1659.8], [-1577.9, 1676.0], [-1586.8, 1688.0], [-1653.9, 1744.8], [-1724.2, 1804.7], [-1764.1, 1838.4], [-1840.3, 1903.9], [-2094.2, 2120.0], [-2165.0, 2180.3]],
  },
  {
    ref: 'B1', width: 14, lights: true,
    pts: [[-1309.2, 1439.9], [-1278.8, 1475.7], [-1254.4, 1504.4]],
  },
  {
    ref: 'B2', width: 14, lights: true,
    pts: [[-1363.6, 1483.3], [-1363.4, 1532.0], [-1363.2, 1577.7]],
  },
  {
    ref: 'B3', width: 14, lights: true,
    pts: [[-1653.9, 1744.8], [-1632.3, 1770.0], [-1604.1, 1802.4]],
  },
  {
    ref: 'B4', width: 14, lights: true,
    pts: [[-2094.2, 2120.0], [-2100.5, 2133.4], [-2096.8, 2148.8], [-2080.6, 2166.9], [-2062.5, 2174.2], [-2049.9, 2174.0], [-2026.7, 2162.1]],
  },
  {
    ref: 'B5', width: 14, lights: true,
    pts: [[-2165.0, 2180.3], [-2172.0, 2193.0], [-2169.6, 2207.0], [-2156.9, 2223.4], [-2129.9, 2250.4]],
  },
  {
    ref: 'C', width: 14, lights: true,
    pts: [[-3082.1, 1506.6], [-3001.4, 1517.9], [-2412.5, 1611.9], [-1930.8, 1688.7], [-1690.6, 1727.2], [-1667.5, 1732.0], [-1659.9, 1737.5], [-1653.9, 1744.8]],
  },
  {
    ref: 'C1', width: 14, lights: true,
    pts: [[-1930.8, 1688.7], [-1938.2, 1735.7], [-1947.0, 1791.1], [-1954.5, 1801.6], [-1966.0, 1804.5], [-2027.7, 1795.1]],
  },
  {
    ref: 'C2', width: 14, lights: true,
    pts: [[-2412.5, 1611.9], [-2425.9, 1614.4], [-2437.4, 1622.8], [-2443.4, 1634.0], [-2458.4, 1727.9]],
  },
  {
    ref: 'C3', width: 14, lights: true,
    pts: [[-3001.4, 1517.9], [-3015.3, 1520.7], [-3025.3, 1527.7], [-3031.5, 1537.6], [-3047.4, 1633.6]],
  },
  {
    ref: 'C4', width: 14, lights: true,
    pts: [[-3139.6, 1619.0], [-3127.6, 1543.6], [-3117.0, 1523.6], [-3107.5, 1514.8], [-3094.8, 1508.9], [-3082.1, 1506.6]],
  },
  {
    ref: 'D', width: 14, lights: true,
    pts: [[-1726.5, 1383.1], [-1738.1, 1453.4], [-1747.0, 1508.1], [-1745.1, 1521.6], [-1741.9, 1526.7], [-1679.9, 1584.4], [-1622.2, 1638.1], [-1613.5, 1641.7], [-1572.6, 1644.2]],
  },
  {
    ref: 'E', width: 14, lights: true,
    pts: [[-1617.2, 1529.5], [-1679.9, 1584.4], [-1755.9, 1650.9], [-1776.1, 1661.4]],
  },
  {
    ref: 'FBO-C', width: 14, lights: true,
    pts: [[-1776.1, 1661.4], [-1915.3, 1639.6], [-1923.4, 1643.0], [-1930.8, 1688.7]],
  },
  // Secondary T-Hangar taxilanes (width 8.5m)
  {
    ref: '', width: 8.5, lights: false,
    pts: [[-1733.6, 1425.9], [-1828.8, 1410.3]],
  },
  {
    ref: '', width: 8.5, lights: false,
    pts: [[-1831.2, 1425.0], [-1918.9, 1411.2]],
  },
  {
    ref: '', width: 8.5, lights: false,
    pts: [[-1795.9, 1354.7], [-1819.5, 1350.9], [-1901.6, 1337.5]],
  },
  {
    ref: '', width: 8.5, lights: false,
    pts: [[-1833.3, 1438.5], [-1824.6, 1383.3], [-1815.7, 1326.1], [-1817.9, 1317.9], [-1890.2, 1305.1]],
  },
  {
    ref: '', width: 8.5, lights: false,
    pts: [[-1738.1, 1453.4], [-1833.3, 1438.5], [-1836.9, 1463.3], [-1925.0, 1449.1]],
  },
  {
    ref: '', width: 8.5, lights: false,
    pts: [[-1729.0, 1398.4], [-1824.6, 1383.3], [-1839.9, 1383.6], [-1908.0, 1373.1]],
  },
];

// Read-only cartographic data shared with src/map.js for Full Map & Minimap rendering
export const airportMapData = {
  bounds: AIRPORT_BOUNDS,
  runways: [RWY_10_28, RWY_05_23],
  aprons: [
    ...OSM_APRONS.map(a => a.pts),
    [[-1576, 1336], [-1476, 1336], [-1476, 1446], [-1576, 1446]],
  ],
  parkingLot: [[-1565, 1248], [-1390, 1248], [-1390, 1294], [-1565, 1294]],
  roads: [
    [[-1240, 1303], [-2120, 1303]],
    [[-1375, 1250], [-1375, 1303]],
    [[-1945, 1303], [-1962, 1545], [-1948, 1650]],
  ],
  taxiways: OSM_TAXIWAYS,
};

// FAA Runway Hold-Short locations: [x, z, dirX, dirZ, signSlot]
// dir points from taxiway toward the runway being entered
const HOLD_SHORT_SPOTS = [
  // Runway 10/28 hold-short lines (offset ~38m from RWY 10/28 centerline)
  { x: -3133.0, z: 1577.5, dx: -0.158, dz: 0.987, slot: 2 }, // C4 -> RWY 10
  { x: -3040.5, z: 1591.5, dx: -0.158, dz: 0.987, slot: 2 }, // C3 -> RWY 10/28
  { x: -2451.8, z: 1686.5, dx: -0.158, dz: 0.987, slot: 2 }, // C2 -> RWY 10/28
  { x: -1942.5, z: 1762.0, dx: -0.158, dz: 0.987, slot: 2 }, // C1 -> RWY 10/28
  { x: -1730.0, z: 1809.5, dx: -0.760, dz: 0.650, slot: 1 }, // B  -> RWY 10/28 (N side)
  { x: -1798.0, z: 1868.0, dx: 0.760, dz: -0.650, slot: 1 }, // B  -> RWY 10/28 (S side)
  { x: -1257.2, z: 1874.5, dx: -0.158, dz: 0.987, slot: 0 }, // A2 -> RWY 10/28
  { x: -1166.5, z: 1894.0, dx: -0.110, dz: 0.994, slot: 0 }, // A1 -> RWY 28
  // Runway 05/23 hold-short lines (offset ~30m from RWY 05/23 centerline)
  { x: -1278.0, z: 1476.5, dx: 0.650, dz: 0.760, slot: 4 }, // B1 -> RWY 23
  { x: -1374.0, z: 1565.5, dx: 0.650, dz: 0.760, slot: 3 }, // A  -> RWY 05/23 (N side)
  { x: -1332.0, z: 1613.5, dx: -0.650, dz: -0.760, slot: 3 }, // A -> RWY 05/23 (S side)
  { x: -1626.0, z: 1777.0, dx: 0.650, dz: 0.760, slot: 4 }, // B3 -> RWY 05/23
  { x: -2066.0, z: 2171.5, dx: 0.650, dz: 0.760, slot: 4 }, // B4 -> RWY 5
  { x: -2156.5, z: 2223.8, dx: 0.650, dz: 0.760, slot: 4 }, // B5 -> RWY 5
];

// ---------------------------------------------------------------------------
// Low-level Geometry Accumulators (zero NaNs, upward normals, merged batches)
// ---------------------------------------------------------------------------

function makeTriBuilder() {
  const pos = [];
  const norm = [];
  const col = [];
  const uv = [];

  function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, nx, ny, nz, ca, cb, cc) {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    if (ca && cb && cc) {
      col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
    } else {
      col.push(r, g, b, r, g, b, r, g, b);
    }
    uv.push(0, 0, 1, 0, 0, 1);
  }

  // Ensures upward +Y normal on horizontal triangles
  function pushUpTri(ax, ay, az, bx, by, bz, cx, cy, cz, cA, cB, cC) {
    const crossY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (crossY >= 0) {
      pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, 0, 0, 0, 0, 1, 0, cA, cB, cC);
    } else {
      pushTri(ax, ay, az, cx, cy, cz, bx, by, bz, 0, 0, 0, 0, 1, 0, cA, cC, cB);
    }
  }

  function pushUpQuad(p0, p1, p2, p3, c0, c1, c2, c3) {
    const col1 = c1 || c0;
    const col2 = c2 || c0;
    const col3 = c3 || c0;
    pushUpTri(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], c0, col1, col2);
    pushUpTri(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], c0, col2, col3);
  }

  function build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    return g;
  }

  return { pushTri, pushUpTri, pushUpQuad, build };
}

function makeOpaqueBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(geometry, color, finish = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry.index) geometry.dispose();
    const count = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    tmpColor.set(color);
    const col = new Float32Array(count * 3);
    const fin = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      col[i * 3] = tmpColor.r;
      col[i * 3 + 1] = tmpColor.g;
      col[i * 3 + 2] = tmpColor.b;
      fin[i] = finish;
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('finish', new T.Float32BufferAttribute(fin, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, color, finish = 0, ry = 0, rx = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0, rx = 0, rz = 0, ry = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function build() {
    if (!parts.length) return new T.BufferGeometry();
    const merged = mergeGeometries(parts, false);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
    merged.computeBoundingSphere();
    return merged;
  }

  return { add, box, cyl, build };
}

function makeLightBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(geometry, color) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry.index) geometry.dispose();
    const count = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    tmpColor.set(color);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      col[i * 3] = tmpColor.r;
      col[i * 3 + 1] = tmpColor.g;
      col[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    parts.push(g);
  }

  function bulb(x, y, z, radius, color) {
    const g = new T.OctahedronGeometry(radius, 0);
    g.translate(x, y, z);
    add(g, color);
  }

  function box(w, h, d, x, y, z, color, ry = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color);
  }

  function build() {
    if (!parts.length) return new T.BufferGeometry();
    const merged = mergeGeometries(parts, false);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
    merged.computeBoundingSphere();
    return merged;
  }

  return { add, bulb, box, build };
}

function colorRGB(hex) {
  const c = new T.Color(hex);
  return [c.r, c.g, c.b];
}

// Compute unit forward (fx, fz), right (rx, rz) = forward x up = (-fz, fx), and length
function runwayFrame(rwy) {
  const dx = rwy.b[0] - rwy.a[0];
  const dz = rwy.b[1] - rwy.a[1];
  const len = Math.hypot(dx, dz) || 1;
  const fx = dx / len;
  const fz = dz / len;
  const rx = -fz;
  const rz = fx;
  return { fx, fz, rx, rz, len };
}

function distToRunwayCenterline(px, pz, rwy, frame) {
  const vx = px - rwy.a[0];
  const vz = pz - rwy.a[1];
  const along = vx * frame.fx + vz * frame.fz;
  const across = Math.abs(vx * frame.rx + vz * frame.rz);
  return { along, across };
}

function isOnAnyRunway(px, pz, margin = 4.0) {
  const f1 = runwayFrame(RWY_10_28);
  const d1 = distToRunwayCenterline(px, pz, RWY_10_28, f1);
  if (d1.along >= -margin && d1.along <= f1.len + margin && d1.across <= RWY_10_28.width * 0.5 + margin) {
    return true;
  }
  const f2 = runwayFrame(RWY_05_23);
  const d2 = distToRunwayCenterline(px, pz, RWY_05_23, f2);
  if (d2.along >= -margin && d2.along <= f2.len + margin && d2.across <= RWY_05_23.width * 0.5 + margin) {
    return true;
  }
  return false;
}

// Ribbon polyline helper with clamped miter joins
function addPolylineRibbon(builder, pts, width, y, colorFn, endExtend = 0) {
  const n = pts.length;
  if (n < 2) return;
  const hw = width * 0.5;
  const leftPts = [];
  const rightPts = [];

  for (let i = 0; i < n; i++) {
    const p = pts[i];
    let ax, az;
    if (i === 0) {
      const dx = pts[1][0] - p[0];
      const dz = pts[1][1] - p[1];
      const l = Math.hypot(dx, dz) || 1;
      ax = dx / l; az = dz / l;
      const rx = -az, rz = ax;
      const ex = p[0] - ax * endExtend;
      const ez = p[1] - az * endExtend;
      leftPts.push([ex - rx * hw, y, ez - rz * hw]);
      rightPts.push([ex + rx * hw, y, ez + rz * hw]);
    } else if (i === n - 1) {
      const dx = p[0] - pts[i - 1][0];
      const dz = p[1] - pts[i - 1][1];
      const l = Math.hypot(dx, dz) || 1;
      ax = dx / l; az = dz / l;
      const rx = -az, rz = ax;
      const ex = p[0] + ax * endExtend;
      const ez = p[1] + az * endExtend;
      leftPts.push([ex - rx * hw, y, ez - rz * hw]);
      rightPts.push([ex + rx * hw, y, ez + rz * hw]);
    } else {
      const d1x = p[0] - pts[i - 1][0], d1z = p[1] - pts[i - 1][1];
      const d2x = pts[i + 1][0] - p[0], d2z = pts[i + 1][1] - p[1];
      const l1 = Math.hypot(d1x, d1z) || 1;
      const l2 = Math.hypot(d2x, d2z) || 1;
      const n1x = -d1z / l1, n1z = d1x / l1;
      const n2x = -d2z / l2, n2z = d2x / l2;
      let mx = n1x + n2x;
      let mz = n1z + n2z;
      const ml = Math.hypot(mx, mz);
      if (ml < 0.05) {
        mx = n1x; mz = n1z;
      } else {
        mx /= ml; mz /= ml;
      }
      const dot = Math.max(0.55, mx * n1x + mz * n1z);
      const miter = Math.min(hw * 1.45, hw / dot);
      leftPts.push([p[0] - mx * miter, y, p[1] - mz * miter]);
      rightPts.push([p[0] + mx * miter, y, p[1] + mz * miter]);
    }
  }

  for (let i = 0; i < n - 1; i++) {
    const cA = colorFn(pts[i][0], pts[i][1]);
    const cB = colorFn(pts[i + 1][0], pts[i + 1][1]);
    builder.pushUpQuad(leftPts[i], rightPts[i], rightPts[i + 1], leftPts[i + 1], cA, cA, cB, cB);
  }
}

// ---------------------------------------------------------------------------
// 1. Airfield Turf Plateau, Seamless Collar, Aviation Dr & Terminal Parking Lot
// ---------------------------------------------------------------------------

function buildTurfAndRoadsMesh(world) {
  const b = makeTriBuilder();
  const sampleY = (x, z) => {
    if (x > -1372.8 && z < 1337.9 && world?.ground) {
      return airportGround(x, z, world.ground(x, z));
    }
    return AIRPORT_Y;
  };

  // Mowed airfield turf grid: x = -3380..-1040, z = 1260..2400
  const minX = -3380, maxX = -1040;
  const minZ = 1260, maxZ = 2400;
  const cols = 58;
  const rows = 28;
  const dx = (maxX - minX) / cols;
  const dz = (maxZ - minZ) / rows;

  const cGrassA = new T.Color('#4c6b3d');
  const cGrassB = new T.Color('#587a46');
  const cEdge = new T.Color('#43563c');
  const cTmp = new T.Color();

  // Align mowing stripes along Runway 10/28 direction
  const r10 = runwayFrame(RWY_10_28);
  const gridY = [];
  const gridCol = [];

  for (let j = 0; j <= rows; j++) {
    const z = minZ + j * dz;
    const rowY = [];
    const rowC = [];
    for (let i = 0; i <= cols; i++) {
      const x = minX + i * dx;
      const inCampusCorner = x > -1372.8 && z < 1337.9;
      const base = inCampusCorner ? sampleY(x, z) - 0.055 : AIRPORT_Y - 0.02;
      rowY.push(base);

      // Subtle alternating mowed grass strips + organic meadow mottling
      const across = x * r10.rx + z * r10.rz;
      const stripe = 0.5 + 0.5 * Math.sin(across * (Math.PI / 22.0));
      const mottle = 0.5 + 0.5 * Math.sin(x * 0.009 + Math.sin(z * 0.011) * 1.4);
      const t = T.MathUtils.clamp(stripe * 0.65 + mottle * 0.35, 0, 1);
      cTmp.copy(cGrassA).lerp(cGrassB, t);

      // Slight edge darkening on the outer perimeter
      const edgeDist = Math.min(x - minX, maxX - x, maxZ - z);
      if (edgeDist < 85) {
        cTmp.lerp(cEdge, (1 - edgeDist / 85) * 0.55);
      }
      rowC.push([cTmp.r, cTmp.g, cTmp.b]);
    }
    gridY.push(rowY);
    gridCol.push(rowC);
  }

  for (let j = 0; j < rows; j++) {
    const z0 = minZ + j * dz;
    const z1 = z0 + dz;
    for (let i = 0; i < cols; i++) {
      const x0 = minX + i * dx;
      const x1 = x0 + dx;
      b.pushUpQuad(
        [x0, gridY[j][i], z0],
        [x1, gridY[j][i + 1], z0],
        [x1, gridY[j + 1][i + 1], z1],
        [x0, gridY[j + 1][i], z1],
        gridCol[j][i],
        gridCol[j][i + 1],
        gridCol[j + 1][i + 1],
        gridCol[j + 1][i]
      );
    }
  }

  // Sloped outer plateau skirt (West, South, East edges) so aerial views see grounded terrain
  const skirtCol = [cEdge.r, cEdge.g, cEdge.b];
  const skirtFarCol = colorRGB('#4a584d');
  const skirtOut = 75;
  const skirtDrop = AIRPORT_Y - 2.6;
  // South skirt
  for (let i = 0; i < cols; i++) {
    const x0 = minX + i * dx, x1 = x0 + dx;
    b.pushUpQuad(
      [x0, gridY[rows][i], maxZ],
      [x1, gridY[rows][i + 1], maxZ],
      [x1, skirtDrop, maxZ + skirtOut],
      [x0, skirtDrop, maxZ + skirtOut],
      skirtCol, skirtCol, skirtFarCol, skirtFarCol
    );
  }
  // West skirt
  for (let j = 0; j < rows; j++) {
    const z0 = minZ + j * dz, z1 = z0 + dz;
    b.pushUpQuad(
      [minX - skirtOut, skirtDrop, z0],
      [minX, gridY[j][0], z0],
      [minX, gridY[j + 1][0], z1],
      [minX - skirtOut, skirtDrop, z1],
      skirtFarCol, skirtCol, skirtCol, skirtFarCol
    );
  }
  // East skirt (south of campus boundary z >= 1340)
  for (let j = 0; j < rows; j++) {
    const z0 = minZ + j * dz, z1 = z0 + dz;
    if (z1 <= 1340) continue;
    b.pushUpQuad(
      [maxX, gridY[j][cols], z0],
      [maxX + skirtOut, skirtDrop, z0],
      [maxX + skirtOut, skirtDrop, z1],
      [maxX, gridY[j + 1][cols], z1],
      skirtCol, skirtFarCol, skirtFarCol, skirtCol
    );
  }

  // Aviation Dr Asphalt Access Road (x = -1240..-2120, z = 1295..1312)
  const cRoad = colorRGB('#35393f');
  const cRoadCurb = colorRGB('#8c8f8a');
  const cYellowLine = colorRGB('#dfb330');
  const cWhiteLine = colorRGB('#e5e4de');

  const roadSegs = 22;
  const roadX0 = -2120, roadX1 = -1240;
  for (let i = 0; i < roadSegs; i++) {
    const xa = roadX0 + (roadX1 - roadX0) * (i / roadSegs);
    const xb = roadX0 + (roadX1 - roadX0) * ((i + 1) / roadSegs);
    const ya = sampleY(xa, 1303.5) + 0.015;
    const yb = sampleY(xb, 1303.5) + 0.015;
    // Main roadway
    b.pushUpQuad(
      [xa, ya, 1295], [xb, yb, 1295], [xb, yb, 1312], [xa, ya, 1312],
      cRoad, cRoad, cRoad, cRoad
    );
    // North & south concrete curbs
    b.pushUpQuad(
      [xa, ya + 0.008, 1294.2], [xb, yb + 0.008, 1294.2], [xb, yb + 0.008, 1295.0], [xa, ya + 0.008, 1295.0],
      cRoadCurb, cRoadCurb, cRoadCurb, cRoadCurb
    );
    b.pushUpQuad(
      [xa, ya + 0.008, 1312.0], [xb, yb + 0.008, 1312.0], [xb, yb + 0.008, 1312.8], [xa, ya + 0.008, 1312.8],
      cRoadCurb, cRoadCurb, cRoadCurb, cRoadCurb
    );
    // Double yellow centerline
    b.pushUpQuad(
      [xa, ya + 0.01, 1303.1], [xb, yb + 0.01, 1303.1], [xb, yb + 0.01, 1303.45], [xa, ya + 0.01, 1303.45],
      cYellowLine, cYellowLine, cYellowLine, cYellowLine
    );
    b.pushUpQuad(
      [xa, ya + 0.01, 1303.65], [xb, yb + 0.01, 1303.65], [xb, yb + 0.01, 1304.0], [xa, ya + 0.01, 1304.0],
      cYellowLine, cYellowLine, cYellowLine, cYellowLine
    );
  }

  // Airport Rd connector stub from north into Aviation Dr (x = -1419..-1407, z = 1252..1296)
  {
    const yn = sampleY(-1413, 1252) + 0.014;
    const ys = sampleY(-1413, 1296) + 0.014;
    b.pushUpQuad(
      [-1419, yn, 1252], [-1407, yn, 1252], [-1407, ys, 1296], [-1419, ys, 1296],
      cRoad, cRoad, cRoad, cRoad
    );
  }

  // Western Aviation Dr access loop down to Purdue Aviation FBO & Fuel Farm
  addPolylineRibbon(
    b,
    [[-1905.5, 1303.5], [-1949.5, 1512.8], [-1884.5, 1523.1], [-1758.5, 1543.1], [-1745.2, 1558.2]],
    10.0,
    AIRPORT_Y + 0.015,
    () => cRoad,
    2.0
  );

  // Terminal Parking Lot (x = -1565..-1390, z = 1248..1294) with white stall markings
  const lotY = AIRPORT_Y + 0.018;
  const cLot = colorRGB('#3a3e44');
  b.pushUpQuad(
    [-1565, lotY, 1248], [-1390, lotY, 1248], [-1390, lotY, 1294], [-1565, lotY, 1294],
    cLot, cLot, cLot, cLot
  );
  // Concrete sidewalk along south front of parking lot
  b.pushUpQuad(
    [-1565, lotY + 0.008, 1292.2], [-1390, lotY + 0.008, 1292.2], [-1390, lotY + 0.008, 1294.2], [-1565, lotY + 0.008, 1294.2],
    cRoadCurb, cRoadCurb, cRoadCurb, cRoadCurb
  );
  // White parking stall lines (3 double-loaded rows across the terminal lot)
  const stallY = lotY + 0.010;
  for (const rowZ of [1255, 1272, 1286]) {
    // Horizontal spine line
    b.pushUpQuad(
      [-1556, stallY, rowZ - 0.14], [-1398, stallY, rowZ - 0.14],
      [-1398, stallY, rowZ + 0.14], [-1556, stallY, rowZ + 0.14],
      cWhiteLine, cWhiteLine, cWhiteLine, cWhiteLine
    );
    const halfLen = rowZ === 1286 ? 4.8 : 5.2;
    for (let sx = -1556; sx <= -1398; sx += 3.2) {
      // Leave drive aisle gaps every 18 stalls
      if (Math.abs(sx + 1480) < 4.5 || Math.abs(sx + 1413) < 6.0) continue;
      const zA = rowZ === 1286 ? rowZ - halfLen : rowZ - halfLen;
      const zB = rowZ === 1286 ? rowZ : rowZ + halfLen;
      b.pushUpQuad(
        [sx - 0.09, stallY, zA], [sx + 0.09, stallY, zA],
        [sx + 0.09, stallY, zB], [sx - 0.09, stallY, zB],
        cWhiteLine, cWhiteLine, cWhiteLine, cWhiteLine
      );
    }
  }

  const geo = b.build();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'KLAF Airfield Turf & Access Roads';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return { mesh, geo, mat };
}

// ---------------------------------------------------------------------------
// 2. Runways 10/28 & 05/23, All 3 Real OSM Aprons & OSM Taxiway Network
// ---------------------------------------------------------------------------

function buildPavedAirfieldMesh() {
  const b = makeTriBuilder();

  // --- Layer A: All 3 Real OSM Aprons at y = AIRPORT_Y + 0.030 ---
  const apronY = AIRPORT_Y + 0.030;
  const cConcreteA = new T.Color('#80837e');
  const cConcreteB = new T.Color('#8c8e88');
  const cTmp = new T.Color();

  for (let a = 0; a < OSM_APRONS.length; a++) {
    const pts = OSM_APRONS[a].pts;
    const contour = pts.map(([x, z]) => new T.Vector2(x, z));
    const tris = T.ShapeUtils.triangulateShape(contour, []);
    for (let i = 0; i < tris.length; i++) {
      const [i0, i1, i2] = tris[i];
      const p0 = pts[i0], p1 = pts[i1], p2 = pts[i2];
      const shade = (px, pz) => {
        const slab = 0.5 + 0.5 * Math.sin(px * 0.14) * Math.cos(pz * 0.14);
        cTmp.copy(cConcreteA).lerp(cConcreteB, slab);
        return [cTmp.r, cTmp.g, cTmp.b];
      };
      b.pushUpTri(
        p0[0], apronY, p0[1],
        p1[0], apronY, p1[1],
        p2[0], apronY, p2[1],
        shade(p0[0], p0[1]),
        shade(p1[0], p1[1]),
        shade(p2[0], p2[1])
      );
    }
  }
  // 2025 Amelia Earhart Terminal airside concrete ramp & north curbside forecourt (bridges OSM aprons 74163129 & 74163141)
  const earhartPads = [
    [-1576, 1336, -1476, 1446], // Airside commercial gate apron under CRJ-200 & Amelia Earhart Terminal
    [-1568, 1310, -1418, 1342], // North Aviation Dr terminal curbside drop-off plaza
  ];
  for (let p = 0; p < earhartPads.length; p++) {
    const [x0, z0, x1, z1] = earhartPads[p];
    const py = apronY + 0.002;
    const cA = [cConcreteB.r, cConcreteB.g, cConcreteB.b];
    const cB = [cConcreteA.r, cConcreteA.g, cConcreteA.b];
    b.pushUpQuad([x0, py, z0], [x1, py, z0], [x1, py, z1], [x0, py, z1], cA, cB, cA, cB);
  }

  // --- Layer B: Real OSM Taxiway Network at y = AIRPORT_Y + 0.045 ---
  const twyY = AIRPORT_Y + 0.045;
  const twyLineY = AIRPORT_Y + 0.052;
  const cTwy = colorRGB('#3c4047');
  const cTwyAlt = colorRGB('#42474e');
  const cTwyYellow = colorRGB('#e8b828');
  const cTwyBlack = colorRGB('#181a1e');

  for (let t = 0; t < OSM_TAXIWAYS.length; t++) {
    const twy = OSM_TAXIWAYS[t];
    addPolylineRibbon(
      b,
      twy.pts,
      twy.width,
      twyY,
      (x, z) => ((Math.sin(x * 0.03 + z * 0.03) > 0) ? cTwy : cTwyAlt),
      1.8
    );
    // Crisp yellow painted taxiway centerlines with dark contrast border on primary taxiways
    if (twy.width >= 12) {
      addPolylineRibbon(b, twy.pts, 0.52, twyLineY - 0.002, () => cTwyBlack, 0);
      addPolylineRibbon(b, twy.pts, 0.30, twyLineY, () => cTwyYellow, 0);
    } else {
      addPolylineRibbon(b, twy.pts, 0.22, twyLineY, () => cTwyYellow, 0);
    }
  }

  // Crisp FAA Pattern-A Hold-Short Bars across every runway entry taxiway
  for (let h = 0; h < HOLD_SHORT_SPOTS.length; h++) {
    const hs = HOLD_SHORT_SPOTS[h];
    const dl = Math.hypot(hs.dx, hs.dz) || 1;
    const fx = hs.dx / dl, fz = hs.dz / dl;
    const rx = -fz, rz = fx;
    const hw = 6.8;
    const barY = twyLineY + 0.002;

    // Dark asphalt backing bar for high visual contrast
    b.pushUpQuad(
      [hs.x - rx * hw - fx * 1.4, barY - 0.001, hs.z - rz * hw - fz * 1.4],
      [hs.x + rx * hw - fx * 1.4, barY - 0.001, hs.z + rz * hw - fz * 1.4],
      [hs.x + rx * hw + fx * 1.4, barY - 0.001, hs.z + rz * hw + fz * 1.4],
      [hs.x - rx * hw + fx * 1.4, barY - 0.001, hs.z - rz * hw + fz * 1.4],
      cTwyBlack, cTwyBlack, cTwyBlack, cTwyBlack
    );
    // Two solid yellow lines on the taxiway (hold) side
    for (const off of [-0.85, -0.30]) {
      b.pushUpQuad(
        [hs.x - rx * hw + fx * (off - 0.14), barY, hs.z - rz * hw + fz * (off - 0.14)],
        [hs.x + rx * hw + fx * (off - 0.14), barY, hs.z + rz * hw + fz * (off - 0.14)],
        [hs.x + rx * hw + fx * (off + 0.14), barY, hs.z + rz * hw + fz * (off + 0.14)],
        [hs.x - rx * hw + fx * (off + 0.14), barY, hs.z - rz * hw + fz * (off + 0.14)],
        cTwyYellow, cTwyYellow, cTwyYellow, cTwyYellow
      );
    }
    // Two dashed yellow lines on the runway side
    for (const off of [0.30, 0.85]) {
      for (let u = -hw + 0.3; u < hw - 0.5; u += 2.2) {
        const u2 = Math.min(hw - 0.2, u + 1.2);
        b.pushUpQuad(
          [hs.x + rx * u + fx * (off - 0.14), barY, hs.z + rz * u + fz * (off - 0.14)],
          [hs.x + rx * u2 + fx * (off - 0.14), barY, hs.z + rz * u2 + fz * (off - 0.14)],
          [hs.x + rx * u2 + fx * (off + 0.14), barY, hs.z + rz * u2 + fz * (off + 0.14)],
          [hs.x + rx * u + fx * (off + 0.14), barY, hs.z + rz * u + fz * (off + 0.14)],
          cTwyYellow, cTwyYellow, cTwyYellow, cTwyYellow
        );
      }
    }
  }

  // --- Helper for subdivided grooved asphalt runways with rubber touchdown zones & edge stripes ---
  function addRunwaySurface(rwy, baseHex, tdzHex, shoulderW, edgeStripeW, addBlastPads) {
    const fr = runwayFrame(rwy);
    const hw = rwy.width * 0.5;
    const segs = Math.max(16, Math.round(fr.len / 60));
    const cBase = new T.Color(baseHex);
    const cTdz = new T.Color(tdzHex);
    const cSh = colorRGB('#34383f');
    const cEdgeWhite = colorRGB('#eeede6');
    const cMix = new T.Color();

    for (let i = 0; i < segs; i++) {
      const s0 = (i / segs) * fr.len;
      const s1 = ((i + 1) / segs) * fr.len;
      const shadeAt = (s) => {
        const dEnd = Math.min(s, fr.len - s);
        // Rubber tire skid darkening in the touchdown zones (140m..460m from thresholds)
        const tdz = dEnd > 110 && dEnd < 490
          ? Math.sin(((dEnd - 110) / 380) * Math.PI) * 0.68
          : 0;
        const grain = 0.04 * Math.sin(s * 0.045);
        cMix.copy(cBase).lerp(cTdz, tdz);
        return [
          T.MathUtils.clamp(cMix.r + grain, 0, 1),
          T.MathUtils.clamp(cMix.g + grain, 0, 1),
          T.MathUtils.clamp(cMix.b + grain, 0, 1),
        ];
      };
      const c0 = shadeAt(s0);
      const c1 = shadeAt(s1);
      const x0 = rwy.a[0] + fr.fx * s0, z0 = rwy.a[1] + fr.fz * s0;
      const x1 = rwy.a[0] + fr.fx * s1, z1 = rwy.a[1] + fr.fz * s1;

      b.pushUpQuad(
        [x0 - fr.rx * hw, rwy.y, z0 - fr.rz * hw],
        [x0 + fr.rx * hw, rwy.y, z0 + fr.rz * hw],
        [x1 + fr.rx * hw, rwy.y, z1 + fr.rz * hw],
        [x1 - fr.rx * hw, rwy.y, z1 - fr.rz * hw],
        c0, c0, c1, c1
      );

      // Paved runway shoulders (on RWY 10/28)
      if (shoulderW > 0) {
        for (const side of [-1, 1]) {
          const inOff = side * hw;
          const outOff = side * (hw + shoulderW);
          b.pushUpQuad(
            [x0 + fr.rx * inOff, rwy.y - 0.004, z0 + fr.rz * inOff],
            [x0 + fr.rx * outOff, rwy.y - 0.004, z0 + fr.rz * outOff],
            [x1 + fr.rx * outOff, rwy.y - 0.004, z1 + fr.rz * outOff],
            [x1 + fr.rx * inOff, rwy.y - 0.004, z1 + fr.rz * inOff],
            cSh, cSh, cSh, cSh
          );
        }
      }
    }

    // Crisp continuous FAA white runway side edge stripes
    const ey = rwy.y + 0.006;
    for (const side of [-1, 1]) {
      const inner = side * (hw - edgeStripeW - 0.6);
      const outer = side * (hw - 0.6);
      b.pushUpQuad(
        [rwy.a[0] + fr.rx * inner, ey, rwy.a[1] + fr.rz * inner],
        [rwy.a[0] + fr.rx * outer, ey, rwy.a[1] + fr.rz * outer],
        [rwy.b[0] + fr.rx * outer, ey, rwy.b[1] + fr.rz * outer],
        [rwy.b[0] + fr.rx * inner, ey, rwy.b[1] + fr.rz * inner],
        cEdgeWhite, cEdgeWhite, cEdgeWhite, cEdgeWhite
      );
    }

    // Yellow FAA Blast-Pad Chevrons at both ends of Runway 10/28 (60m paved blast pads)
    if (addBlastPads) {
      const padLen = 58.0;
      const padY = rwy.y - 0.003;
      const chevY = rwy.y + 0.007;
      for (const end of [-1, 1]) {
        const origin = end === -1 ? rwy.a : rwy.b;
        const outX = end === -1 ? -fr.fx : fr.fx;
        const outZ = end === -1 ? -fr.fz : fr.fz;
        const rightX = -outZ, rightZ = outX;

        // Blast pad dark asphalt slab
        const p0x = origin[0], p0z = origin[1];
        const p1x = origin[0] + outX * padLen, p1z = origin[1] + outZ * padLen;
        b.pushUpQuad(
          [p0x - rightX * (hw + 2), padY, p0z - rightZ * (hw + 2)],
          [p0x + rightX * (hw + 2), padY, p0z + rightZ * (hw + 2)],
          [p1x + rightX * (hw + 2), padY, p1z + rightZ * (hw + 2)],
          [p1x - rightX * (hw + 2), padY, p1z - rightZ * (hw + 2)],
          cSh, cSh, cSh, cSh
        );

        // Crisp angled yellow FAA blast-pad chevrons (V-bars pointing toward runway threshold)
        for (let d = 10; d <= padLen - 8; d += 15) {
          const apexX = origin[0] + outX * d;
          const apexZ = origin[1] + outZ * d;
          const wingReach = hw - 3.5;
          const backSweep = 13.5;
          const barW = 1.05;
          for (const side of [-1, 1]) {
            const tipX = apexX + rightX * (side * wingReach) + outX * backSweep;
            const tipZ = apexZ + rightZ * (side * wingReach) + outZ * backSweep;
            const vx = tipX - apexX, vz = tipZ - apexZ;
            const vl = Math.hypot(vx, vz) || 1;
            const px = (-vz / vl) * (barW * 0.5);
            const pz = (vx / vl) * (barW * 0.5);
            b.pushUpQuad(
              [apexX - px, chevY, apexZ - pz],
              [apexX + px, chevY, apexZ + pz],
              [tipX + px, chevY, tipZ + pz],
              [tipX - px, chevY, tipZ - pz],
              cTwyYellow, cTwyYellow, cTwyYellow, cTwyYellow
            );
          }
        }
      }
    }
  }

  // --- Layer C: Runway 05/23 at y = AIRPORT_Y + 0.060 ---
  addRunwaySurface(RWY_05_23, '#2b2f36', '#1c1f24', 0, 0.65, false);

  // --- Layer D: Runway 10/28 at y = AIRPORT_Y + 0.075 (cleanly on top of RWY 05/23) ---
  addRunwaySurface(RWY_10_28, '#252930', '#181a1f', 3.0, 0.90, true);

  const geo = b.build();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'KLAF Runways, Taxiways & Aprons';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return { mesh, geo, mat };
}

// ---------------------------------------------------------------------------
// 3. FAA Runway Markings, Numerals (10, 28, 5, 23), Tie-Down T-Marks & Hold Signs
//    (Single 1024x512 CanvasTexture Atlas -> 1 merged draw call)
// ---------------------------------------------------------------------------

function createMarkingsAtlasTexture() {
  if (typeof document === 'undefined') {
    const tex = new T.DataTexture(new Uint8Array([240, 240, 235, 255]), 1, 1);
    tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  const W = 1024, H = 512;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // Helper: authentic FAA elongated block runway numerals (bold tall geometric font)
  function drawRunwayNumber(text, cx, cy, cellW, cellH) {
    ctx.save();
    ctx.translate(cx, cy);
    // Elongate vertically to match real FAA AC 150/5340-1M 3:1 aspect ratio
    ctx.scale(0.82, 1.48);
    ctx.fillStyle = '#f4f3ec';
    ctx.font = '900 132px "Arial Black", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 4);
    ctx.restore();
  }

  // Top half (y = 0..256): Runway numerals 10, 28, 5, 23
  drawRunwayNumber('10', 96, 128, 192, 256);
  drawRunwayNumber('28', 288, 128, 192, 256);
  drawRunwayNumber('5', 480, 128, 192, 256);
  drawRunwayNumber('23', 672, 128, 192, 256);

  // Cell (768..1024, 0..128): Solid FAA white marking paint with subtle asphalt texture speckles
  ctx.fillStyle = '#f3f2eb';
  ctx.fillRect(772, 4, 248, 120);
  ctx.fillStyle = 'rgba(42, 46, 54, 0.08)';
  for (let i = 0; i < 180; i++) {
    const rx = 774 + ((i * 73) % 242);
    const ry = 6 + ((i * 41) % 114);
    ctx.fillRect(rx, ry, 3, 2);
  }

  // Cell (768..1024, 128..256): Crisp Yellow & White Tie-Down T-Mark (for flyable & static ramp spots!)
  {
    const ox = 768, oy = 128, cw = 256, ch = 128;
    const midX = ox + cw * 0.5;
    // White outer border halo for crisp ramp readability
    ctx.fillStyle = '#f4f3ec';
    ctx.fillRect(midX - 10, oy + 14, 20, 100);       // vertical nosewheel shaft
    ctx.fillRect(ox + 34, oy + 20, cw - 68, 18);     // horizontal wing/nose stop T-bar
    // Bold aviation yellow inner T
    ctx.fillStyle = '#f2bf26';
    ctx.fillRect(midX - 6, oy + 18, 12, 92);
    ctx.fillRect(ox + 38, oy + 24, cw - 76, 10);
    // Wing & tail tie-down ring target circles
    ctx.strokeStyle = '#f4f3ec';
    ctx.lineWidth = 3;
    for (const [rx, ry] of [[ox + 48, oy + 62], [ox + cw - 48, oy + 62], [midX, oy + 112]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f2bf26';
      ctx.beginPath();
      ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bottom half (y = 256..512): 8 FAA Illuminated Hold-Short & Taxiway Sign Faces (256x128 each)
  function drawHoldSign(col, row, leftLabel, rightLabel, isDirectionOnly = false) {
    const x = col * 256;
    const y = 256 + row * 128;
    const pad = 6;
    const sw = 256 - pad * 2;
    const sh = 128 - pad * 2;
    const sx = x + pad;
    const sy = y + pad;

    // Outer aluminum bezel
    ctx.fillStyle = '#181b20';
    ctx.fillRect(sx, sy, sw, sh);

    if (isDirectionOnly) {
      // Yellow direction sign with black lettering
      ctx.fillStyle = '#f2c124';
      ctx.fillRect(sx + 5, sy + 5, sw - 10, sh - 10);
      ctx.strokeStyle = '#14161a';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx + 8, sy + 8, sw - 16, sh - 16);
      ctx.fillStyle = '#14161a';
      ctx.font = '900 54px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(leftLabel, sx + sw * 0.5, sy + sh * 0.5 + 3);
      return;
    }

    if (leftLabel) {
      // Left 32%: Black Taxiway Location box with yellow border & yellow text
      const lw = Math.round(sw * 0.31);
      ctx.fillStyle = '#15171b';
      ctx.fillRect(sx + 4, sy + 4, lw - 4, sh - 8);
      ctx.strokeStyle = '#f5c528';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx + 8, sy + 8, lw - 12, sh - 16);
      ctx.fillStyle = '#f5c528';
      ctx.font = '900 58px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(leftLabel, sx + lw * 0.5 + 1, sy + sh * 0.5 + 3);

      // Right 68%: Mandatory Crimson Red Runway Hold-Short box with white border & text
      const rx = sx + lw;
      const rw = sw - lw - 4;
      ctx.fillStyle = '#c81e26';
      ctx.fillRect(rx + 2, sy + 4, rw - 2, sh - 8);
      ctx.strokeStyle = '#f6f5f0';
      ctx.lineWidth = 4;
      ctx.strokeRect(rx + 6, sy + 8, rw - 10, sh - 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 52px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rightLabel, rx + rw * 0.5 + 1, sy + sh * 0.5 + 3);
    } else {
      // Full-width Crimson Red Mandatory Hold-Short sign
      ctx.fillStyle = '#c81e26';
      ctx.fillRect(sx + 5, sy + 5, sw - 10, sh - 10);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx + 9, sy + 9, sw - 18, sh - 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 60px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rightLabel, sx + sw * 0.5, sy + sh * 0.5 + 3);
    }
  }

  drawHoldSign(0, 0, 'A', '10-28'); // slot 0
  drawHoldSign(1, 0, 'B', '10-28'); // slot 1
  drawHoldSign(2, 0, 'C', '10-28'); // slot 2
  drawHoldSign(3, 0, 'A', '5-23');  // slot 3
  drawHoldSign(0, 1, 'B', '5-23');  // slot 4
  drawHoldSign(1, 1, 'D  E →', '', true); // slot 5
  drawHoldSign(2, 1, '', '10-28');  // slot 6
  drawHoldSign(3, 1, '', '5-23');   // slot 7

  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildMarkingsAndSignsMesh(atlasTex) {
  const pos = [];
  const norm = [];
  const uv = [];

  // Ground quad oriented along (fx, fz) forward & right = (-fz, fx), upward +Y normal
  function addGroundQuad(cx, y, cz, fx, fz, width, length, u0, v0, u1, v1) {
    const rx = -fz, rz = fx;
    const hw = width * 0.5;
    const hl = length * 0.5;
    // BL, BR, TR, TL (verified +Y normal: (BR-BL) x (TR-BL) = right x forward = +Y)
    const blx = cx - rx * hw - fx * hl, blz = cz - rz * hw - fz * hl;
    const brx = cx + rx * hw - fx * hl, brz = cz + rz * hw - fz * hl;
    const trx = cx + rx * hw + fx * hl, trz = cz + rz * hw + fz * hl;
    const tlx = cx - rx * hw + fx * hl, tlz = cz - rz * hw + fz * hl;

    pos.push(
      blx, y, blz, brx, y, brz, trx, y, trz,
      blx, y, blz, trx, y, trz, tlx, y, tlz
    );
    norm.push(
      0, 1, 0, 0, 1, 0, 0, 1, 0,
      0, 1, 0, 0, 1, 0, 0, 1, 0
    );
    uv.push(
      u0, v0, u1, v0, u1, v1,
      u0, v0, u1, v1, u0, v1
    );
  }

  // Vertical sign face quad facing (nx, nz)
  function addVerticalQuad(cx, yBot, cz, nx, nz, width, height, u0, v0, u1, v1) {
    // Right along sign face when viewing front (+n): right = up x n = (nz, 0, -nx)
    const rx = nz, rz = -nx;
    const hw = width * 0.5;
    const yTop = yBot + height;

    const blx = cx - rx * hw, blz = cz - rz * hw;
    const brx = cx + rx * hw, brz = cz + rz * hw;

    pos.push(
      blx, yBot, blz, brx, yBot, brz, brx, yTop, brz,
      blx, yBot, blz, brx, yTop, brz, blx, yTop, blz
    );
    norm.push(
      nx, 0, nz, nx, 0, nz, nx, 0, nz,
      nx, 0, nz, nx, 0, nz, nx, 0, nz
    );
    uv.push(
      u0, v0, u1, v0, u1, v1,
      u0, v0, u1, v1, u0, v1
    );
  }

  // UV rects in the 1024x512 atlas (with tiny inset to prevent mipmap bleed)
  const UV_WHITE = [0.76, 0.76, 0.99, 0.99];
  const UV_TMARK = [0.755, 0.505, 0.995, 0.745];
  const UV_NUM = {
    '10': [0.005, 0.505, 0.182, 0.995],
    '28': [0.192, 0.505, 0.370, 0.995],
    '5': [0.380, 0.505, 0.557, 0.995],
    '23': [0.567, 0.505, 0.745, 0.995],
  };

  function signUV(slot) {
    const col = slot % 4;
    const row = Math.floor(slot / 4);
    const u0 = col * 0.25 + 0.004;
    const u1 = (col + 1) * 0.25 - 0.004;
    // Canvas row 0 (y=256..384) -> v = 0.25..0.50; row 1 (y=384..512) -> v = 0.00..0.25
    const v1 = row === 0 ? 0.496 : 0.246;
    const v0 = row === 0 ? 0.254 : 0.004;
    return [u0, v0, u1, v1];
  }

  // Paint a complete FAA runway marking suite for a runway
  function paintRunwayMarkings(rwy, numA, numB, opts) {
    const fr = runwayFrame(rwy);
    const y = rwy.paintY;
    const hw = rwy.width * 0.5;
    const [wu0, wv0, wu1, wv1] = UV_WHITE;

    for (const end of [0, 1]) {
      const origin = end === 0 ? rwy.a : rwy.b;
      const fx = end === 0 ? fr.fx : -fr.fx;
      const fz = end === 0 ? fr.fz : -fr.fz;
      const rx = -fz, rz = fx;
      const numKey = end === 0 ? numA : numB;

      // 1. Threshold Piano Keys (symmetric pairs left & right of centerline)
      const keyPairs = opts.pianoPairs;
      const keyLen = opts.pianoLen;
      const keyW = opts.pianoW;
      const keyPitch = (hw - 4.2) / keyPairs;
      const keyCenterDist = 6.5 + keyLen * 0.5;
      for (const side of [-1, 1]) {
        for (let k = 0; k < keyPairs; k++) {
          const lat = side * (2.6 + (k + 0.5) * keyPitch);
          const cx = origin[0] + fx * keyCenterDist + rx * lat;
          const cz = origin[1] + fz * keyCenterDist + rz * lat;
          addGroundQuad(cx, y, cz, fx, fz, keyW, keyLen, wu0, wv0, wu1, wv1);
        }
      }

      // 2. Runway Designator Numerals (10, 28, 5, 23)
      const numDist = keyCenterDist + keyLen * 0.5 + 20.0;
      const [nu0, nv0, nu1, nv1] = UV_NUM[numKey];
      addGroundQuad(
        origin[0] + fx * numDist, y + 0.001, origin[1] + fz * numDist,
        fx, fz, opts.numW, opts.numH,
        nu0, nv0, nu1, nv1
      );

      // 3. Aiming Point Bars (1,000 ft markers)
      for (const side of [-1, 1]) {
        const lat = side * opts.aimLat;
        const ax = origin[0] + fx * opts.aimDist + rx * lat;
        const az = origin[1] + fz * opts.aimDist + rz * lat;
        addGroundQuad(ax, y, az, fx, fz, opts.aimW, opts.aimLen, wu0, wv0, wu1, wv1);
      }

      // 4. Touchdown Zone Markings (paired bars on precision RWY 10/28)
      if (opts.tdzDists) {
        for (let t = 0; t < opts.tdzDists.length; t++) {
          const td = opts.tdzDists[t];
          const barsPerSide = t === 0 ? 2 : 1;
          for (const side of [-1, 1]) {
            for (let m = 0; m < barsPerSide; m++) {
              const lat = side * (opts.aimLat - 1.5 + m * 2.6);
              const tx = origin[0] + fx * td + rx * lat;
              const tz = origin[1] + fz * td + rz * lat;
              addGroundQuad(tx, y, tz, fx, fz, 1.85, 22.0, wu0, wv0, wu1, wv1);
            }
          }
        }
      }
    }

    // 5. Dashed Centerline along the entire length between numerals
    const startD = 76;
    const endD = fr.len - 76;
    const dashLen = 36.0;
    const pitch = 60.0;
    for (let d = startD; d + dashLen <= endD; d += pitch) {
      const mid = d + dashLen * 0.5;
      const cx = rwy.a[0] + fr.fx * mid;
      const cz = rwy.a[1] + fr.fz * mid;
      // On secondary RWY 05/23, skip centerlines inside primary RWY 10/28 intersection
      if (opts.skipPrimaryIntersect) {
        const ix = cx - RWY_INTERSECT[0];
        const iz = cz - RWY_INTERSECT[1];
        if (ix * ix + iz * iz < 38 * 38) continue;
      }
      addGroundQuad(cx, y, cz, fr.fx, fr.fz, opts.centerW, dashLen, wu0, wv0, wu1, wv1);
    }
  }

  // Runway 10/28 (Primary 150ft precision commercial runway)
  paintRunwayMarkings(RWY_10_28, '10', '28', {
    pianoPairs: 6,
    pianoLen: 30.0,
    pianoW: 1.75,
    numW: 17.0,
    numH: 19.5,
    aimDist: 305.0,
    aimLat: 11.2,
    aimW: 5.8,
    aimLen: 45.0,
    tdzDists: [155, 455, 605],
    centerW: 0.92,
    skipPrimaryIntersect: false,
  });

  // Runway 05/23 (100ft crosswind runway)
  paintRunwayMarkings(RWY_05_23, '5', '23', {
    pianoPairs: 4,
    pianoLen: 26.0,
    pianoW: 1.65,
    numW: 13.5,
    numH: 15.5,
    aimDist: 225.0,
    aimLat: 8.2,
    aimW: 4.2,
    aimLen: 34.0,
    tdzDists: null,
    centerW: 0.68,
    skipPrimaryIntersect: true,
  });

  // --- Ramp Tie-Down T-Marks (including all 3 reserved flyable boxes + static fleet + CRJ-200 gate) ---
  const [tu0, tv0, tu1, tv1] = UV_TMARK;
  const tMarkY = AIRPORT_Y + 0.041;
  // 1) All 3 Reserved Flyable Player Aircraft Boxes (crisp 14m x 13m T-marks!)
  for (let i = 0; i < RESERVED_PARKING_BOXES.length; i++) {
    const b = RESERVED_PARKING_BOXES[i];
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    addGroundQuad(b.cx, tMarkY, b.cz, fx, fz, 14.0, 12.5, tu0, tv0, tu1, tv1);
  }
  // 2) Static flight-school tie-down T-marks & CRJ-200 commercial gate lead-in T-mark
  const extraTMarks = [
    [-1525, 1412, -0.62, 22.0, 20.0], // CRJ-200 Gate outside Amelia Earhart Terminal
    [-1402, 1430, -0.68, 12.5, 11.0], // Static PA-28 #1
    [-1382, 1434, -0.68, 12.5, 11.0], // Static PA-28 #2
    [-1548, 1488, -0.74, 12.5, 11.0], // Static PA-28 #3 (Hangar 4 ramp)
    [-1665, 1405, -0.60, 13.5, 12.0], // Static PA-44 #1 (Hangar 5/6 ramp)
    [-1872, 1620, 0.16, 13.5, 12.0],  // Static PA-44 #2 (FBO ramp)
  ];
  for (let i = 0; i < extraTMarks.length; i++) {
    const [tx, tz, yaw, tw, tl] = extraTMarks[i];
    addGroundQuad(tx, tMarkY, tz, Math.sin(yaw), Math.cos(yaw), tw, tl, tu0, tv0, tu1, tv1);
  }

  // --- Illuminated FAA Runway Hold-Short & Taxiway Signs (double-sided faceplates) ---
  for (let i = 0; i < HOLD_SHORT_SPOTS.length; i++) {
    const hs = HOLD_SHORT_SPOTS[i];
    const dl = Math.hypot(hs.dx, hs.dz) || 1;
    const fx = hs.dx / dl, fz = hs.dz / dl;
    const rx = -fz, rz = fx;
    // Place sign cleanly 10.5m to the left of taxiway centerline
    const sx = hs.x - rx * 10.5;
    const sz = hs.z - rz * 10.5;
    if (isInReservedBox(sx, sz, 3.0)) continue;
    const [su0, sv0, su1, sv1] = signUV(hs.slot);
    // Front face (facing approaching aircraft on taxiway, i.e., -forward)
    addVerticalQuad(sx - fx * 0.13, AIRPORT_Y + 0.34, sz - fz * 0.13, -fx, -fz, 2.70, 0.88, su0, sv0, su1, sv1);
    // Back face
    addVerticalQuad(sx + fx * 0.13, AIRPORT_Y + 0.34, sz + fz * 0.13, fx, fz, 2.70, 0.88, su0, sv0, su1, sv1);
  }
  // Extra Taxiway D/E ramp direction sign at (-1693, 1590)
  {
    const [su0, sv0, su1, sv1] = signUV(5);
    addVerticalQuad(-1693, AIRPORT_Y + 0.34, 1590, 0.65, -0.76, 2.50, 0.84, su0, sv0, su1, sv1);
    addVerticalQuad(-1693.18, AIRPORT_Y + 0.34, 1590.2, -0.65, 0.76, 2.50, 0.84, su0, sv0, su1, sv1);
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();

  const mat = new T.MeshLambertMaterial({
    map: atlasTex,
    emissive: new T.Color('#ffffff'),
    emissiveMap: atlasTex,
    emissiveIntensity: 0.04,
    alphaTest: 0.35,
    side: T.FrontSide,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'KLAF FAA Runway Markings & Hold Signs';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return { mesh, geo, mat };
}

// ---------------------------------------------------------------------------
// 4. Static Fleet (CRJ-200 + 5 Flight-School Aircraft), Fuel Farm, Ground Ops,
//    8 Apron Floodlight Towers, Segmented Circle, Perimeter Fence & Cabinets
// ---------------------------------------------------------------------------

function addCRJ200RegionalJet(batch, lights, cx, cz, yaw) {
  const y0 = AIRPORT_Y + 0.03;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  // Local frame: +z = nose forward, +x = starboard wing, +y = up
  const toW = (lx, ly, lz) => [
    cx + lx * cos + lz * sin,
    y0 + ly,
    cz - lx * sin + lz * cos,
  ];
  const boxL = (w, h, d, lx, ly, lz, col, fin = 0, lry = 0, lrx = 0, lrz = 0) => {
    const [wx, wy, wz] = toW(lx, ly, lz);
    batch.box(w, h, d, wx, wy, wz, col, fin, yaw + lry, lrx, lrz);
  };
  const cylL = (rt, rb, h, segs, lx, ly, lz, col, fin = 0, lrx = 0, lrz = 0, lry = 0) => {
    const [wx, wy, wz] = toW(lx, ly, lz);
    batch.cyl(rt, rb, h, segs, wx, wy, wz, col, fin, lrx, lrz, yaw + lry);
  };

  const cWhite = '#eff2f6';
  const cBelly = '#223a63'; // United Express deep blue lower fuselage & tail
  const cGold = '#cfb991';  // Purdue Old Gold / United gold cheatline accent
  const cWing = '#d8dde3';
  const cGlass = '#26384d';
  const cMetal = '#aeb6c0';
  const cDark = '#1c2026';

  const fuseY = 2.42;

  // Main cylindrical fuselage (17.5m barrel + tapered nose + tapered tail cone = 26.8m total)
  cylL(1.34, 1.34, 17.2, 12, 0, fuseY, 0.2, cWhite, 0, Math.PI * 0.5);
  // Tapered forward nose section & radome
  cylL(0.68, 1.34, 3.6, 12, 0, fuseY - 0.08, 10.6, cWhite, 0, Math.PI * 0.5);
  cylL(0.18, 0.68, 1.5, 10, 0, fuseY - 0.16, 13.1, '#d8dde3', 0, Math.PI * 0.5);
  // Tapered aft tail cone
  cylL(1.34, 0.42, 4.6, 12, 0, fuseY + 0.16, -10.7, cWhite, 0, Math.PI * 0.5);
  // Deep blue belly fairing & United gold cheatline
  boxL(2.10, 0.68, 15.8, 0, fuseY - 1.02, 0.4, cBelly, 0);
  boxL(2.74, 0.14, 16.4, 0, fuseY - 0.15, 0.3, cGold, 0);
  boxL(2.72, 0.16, 16.4, 0, fuseY - 0.32, 0.3, cBelly, 0);

  // Wrap-around dark cockpit windshields (cool glass finish = 6)
  boxL(1.94, 0.50, 1.15, 0, fuseY + 0.64, 9.65, cGlass, 6, 0, -0.28);
  boxL(2.26, 0.44, 1.10, 0, fuseY + 0.50, 9.05, cGlass, 6);

  // Passenger cabin window strip along both sides
  for (let wz = -5.6; wz <= 7.2; wz += 0.96) {
    boxL(2.74, 0.30, 0.44, 0, fuseY + 0.28, wz, cGlass, 6);
  }

  // Swept low main wings (21.2m wingspan, 24° sweep, upturned blue winglets)
  for (const side of [-1, 1]) {
    // Wing root fairing
    boxL(2.6, 0.44, 4.4, side * 1.4, fuseY - 0.72, -0.2, cWing, 0);
    // Inner swept wing panel (positive Y rot on +X sweeps tip aft toward -Z)
    boxL(4.8, 0.28, 3.0, side * 4.3, fuseY - 0.60, -1.1, cWing, 0, side * 0.40, 0, side * 0.04);
    // Outer swept wing panel
    boxL(4.6, 0.20, 2.0, side * 8.2, fuseY - 0.42, -2.8, cWing, 0, side * 0.42, 0, side * 0.05);
    // Upturned United blue winglet
    boxL(0.14, 1.35, 1.05, side * 10.45, fuseY + 0.18, -3.75, cBelly, 0, side * 0.20, 0, -side * 0.18);
    // Flap track fairings under wings
    for (const fx of [3.5, 6.2]) {
      boxL(0.22, 0.26, 1.3, side * fx, fuseY - 0.80, -1.8 - fx * 0.25, cMetal, 0);
    }
    // Port (red) / Starboard (green) wingtip nav lights
    const [nlx, nly, nlz] = toW(side * 10.55, fuseY + 0.22, -3.55);
    lights.bulb(nlx, nly, nlz, 0.24, side < 0 ? '#ff2424' : '#1eff58');
  }

  // Twin rear-mounted CF34 turbofan engines on stub pylons
  for (const side of [-1, 1]) {
    // Engine pylon
    boxL(1.25, 0.22, 1.7, side * 1.55, fuseY + 0.24, -7.2, cMetal, 0);
    // Nacelle cowling
    cylL(0.72, 0.68, 3.4, 10, side * 2.18, fuseY + 0.28, -7.2, cWhite, 0, Math.PI * 0.5);
    // Metallic intake lip & dark fan core
    cylL(0.74, 0.74, 0.28, 10, side * 2.18, fuseY + 0.28, -5.45, cMetal, 0, Math.PI * 0.5);
    cylL(0.62, 0.62, 0.14, 10, side * 2.18, fuseY + 0.28, -5.36, cDark, 0, Math.PI * 0.5);
    // Exhaust nozzle (wider forward, narrower aft)
    cylL(0.62, 0.46, 0.55, 10, side * 2.18, fuseY + 0.28, -9.05, '#596068', 0, Math.PI * 0.5);
  }

  // Signature CRJ-200 T-Tail (deep United blue fin with Old Gold stripe + high horizontal stabilizer)
  boxL(0.32, 3.85, 3.2, 0, fuseY + 2.35, -10.8, cBelly, 0, 0, -0.36);
  boxL(0.36, 0.55, 2.5, 0, fuseY + 2.45, -10.8, cGold, 0, 0, -0.36);
  for (const side of [-1, 1]) {
    boxL(3.3, 0.18, 1.35, side * 1.55, fuseY + 4.15, -11.9, cWing, 0, side * 0.36);
  }

  // Upper anti-collision red beacon light
  const [bx, by, bz] = toW(0, fuseY + 1.48, 1.2);
  lights.bulb(bx, by, bz, 0.24, '#ff2620');

  // Tricycle landing gear struts & rubber tires
  cylL(0.11, 0.11, 1.35, 6, 0, 0.85, 9.4, cMetal, 0);
  for (const s of [-0.20, 0.20]) {
    cylL(0.34, 0.34, 0.18, 8, s, 0.34, 9.4, cDark, 0, 0, Math.PI * 0.5);
  }
  for (const side of [-1, 1]) {
    cylL(0.14, 0.14, 1.55, 6, side * 2.05, 0.92, -0.8, cMetal, 0);
    for (const s of [-0.24, 0.24]) {
      cylL(0.46, 0.46, 0.24, 8, side * 2.05 + s, 0.46, -0.8, cDark, 0, 0, Math.PI * 0.5);
    }
  }

  // Boarding airstairs rolled up to forward port cabin door (L1)
  boxL(1.5, 0.18, 1.5, -2.55, 1.65, 8.1, '#8c929a', 0);
  boxL(0.18, 1.65, 1.4, -2.55, 0.82, 8.1, '#686e76', 0);
  boxL(3.6, 0.36, 1.38, -4.25, 0.88, 8.1, '#7a8088', 0, 0, 0, 0.42);
  // Safety-yellow airstair handrails
  for (const dz of [-0.66, 0.66]) {
    boxL(3.7, 0.08, 0.08, -4.15, 1.68, 8.1 + dz, '#ebb824', 0, 0, 0, 0.42);
    boxL(1.5, 0.08, 0.08, -2.55, 2.48, 8.1 + dz, '#ebb824', 0);
  }
}

function addPurdueTrainerAircraft(batch, cx, cz, yaw, isTwin = false) {
  const y0 = AIRPORT_Y + 0.03;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const toW = (lx, ly, lz) => [
    cx + lx * cos + lz * sin,
    y0 + ly,
    cz - lx * sin + lz * cos,
  ];
  const boxL = (w, h, d, lx, ly, lz, col, fin = 0, lry = 0, lrx = 0, lrz = 0) => {
    const [wx, wy, wz] = toW(lx, ly, lz);
    batch.box(w, h, d, wx, wy, wz, col, fin, yaw + lry, lrx, lrz);
  };
  const cylL = (rt, rb, h, segs, lx, ly, lz, col, fin = 0, lrx = 0, lrz = 0, lry = 0) => {
    const [wx, wy, wz] = toW(lx, ly, lz);
    batch.cyl(rt, rb, h, segs, wx, wy, wz, col, fin, lrx, lrz, yaw + lry);
  };

  const cWhite = '#f3f2ee';
  const cGold = '#cfb991';
  const cBlack = '#1f2228';
  const cGlass = '#283c52';
  const cMetal = '#adb3bc';

  const lenScale = isTwin ? 1.15 : 1.0;
  const wingSpan = isTwin ? 11.8 : 10.6;
  const fuseY = 1.18;

  // Fuselage cabin & nose cowling
  boxL(1.22, 1.15, 3.2 * lenScale, 0, fuseY, 0.4, cWhite, 0);
  boxL(1.06, 0.86, 1.65 * lenScale, 0, fuseY - 0.10, 2.65 * lenScale, cWhite, 0);
  // Old Gold & Black Purdue Aviation side stripes
  boxL(1.26, 0.16, 4.4 * lenScale, 0, fuseY - 0.14, 0.5, cGold, 0);
  boxL(1.26, 0.10, 4.4 * lenScale, 0, fuseY - 0.28, 0.5, cBlack, 0);
  // Tapered tail boom
  cylL(0.58, 0.24, 3.6 * lenScale, 8, 0, fuseY + 0.06, -2.7 * lenScale, cWhite, 0, Math.PI * 0.5);
  // Wrap-around dark tinted cabin windows
  boxL(1.28, 0.48, 1.95 * lenScale, 0, fuseY + 0.26, 0.55, cGlass, 6);
  boxL(1.14, 0.48, 0.68, 0, fuseY + 0.22, 1.65 * lenScale, cGlass, 6, 0, -0.45);

  // Low wings with Old Gold wingtip fairings
  boxL(wingSpan, 0.16, 1.55, 0, fuseY - 0.36, 0.35, cWhite, 0);
  for (const side of [-1, 1]) {
    boxL(0.42, 0.20, 1.58, side * (wingSpan * 0.5 + 0.1), fuseY - 0.34, 0.35, cGold, 0);
  }

  if (isTwin) {
    // Piper PA-44 Seminole: Twin wing-mounted engine nacelles + spinners + T-Tail
    for (const side of [-1, 1]) {
      boxL(0.76, 0.62, 1.85, side * 2.05, fuseY - 0.22, 0.95, cWhite, 0);
      boxL(0.78, 0.14, 1.75, side * 2.05, fuseY - 0.24, 0.95, cGold, 0);
      cylL(0.06, 0.24, 0.42, 8, side * 2.05, fuseY - 0.22, 2.05, cMetal, 0, Math.PI * 0.5);
      // 2-blade prop
      boxL(1.65, 0.10, 0.05, side * 2.05, fuseY - 0.22, 2.05, cBlack, 0, 0, 0, side * 0.55);
    }
    // Tall swept vertical fin & high T-tail horizontal stabilizer
    boxL(0.16, 1.85, 1.35, 0, fuseY + 1.05, -4.35, cBlack, 0, 0, -0.28);
    boxL(0.18, 0.35, 1.10, 0, fuseY + 1.05, -4.35, cGold, 0, 0, -0.28);
    boxL(3.6, 0.12, 0.85, 0, fuseY + 1.92, -4.65, cWhite, 0);
  } else {
    // Piper PA-28 Archer: Single nose spinner + 2-blade prop + low stabilator
    cylL(0.06, 0.26, 0.44, 8, 0, fuseY - 0.12, 3.62, cMetal, 0, Math.PI * 0.5);
    boxL(1.75, 0.11, 0.05, 0, fuseY - 0.12, 3.62, cBlack, 0, 0, 0, 0.42);
    // Vertical fin + gold band + low horizontal stabilator
    boxL(0.15, 1.50, 1.18, 0, fuseY + 0.86, -3.75, cBlack, 0, 0, -0.26);
    boxL(0.17, 0.30, 0.95, 0, fuseY + 0.88, -3.75, cGold, 0, 0, -0.26);
    boxL(3.2, 0.11, 0.78, 0, fuseY + 0.16, -3.85, cWhite, 0);
  }

  // Tricycle landing gear + aerodynamic wheel fairings
  cylL(0.06, 0.06, 0.72, 6, 0, 0.48, 2.35 * lenScale, cMetal, 0);
  boxL(0.24, 0.36, 0.72, 0, 0.22, 2.35 * lenScale, cWhite, 0);
  for (const side of [-1, 1]) {
    cylL(0.06, 0.06, 0.70, 6, side * 1.48, 0.46, 0.05, cMetal, 0);
    boxL(0.26, 0.38, 0.78, side * 1.48, 0.22, 0.05, cWhite, 0);
  }
}

function buildStructuresAndFleetMesh(finishMaterial, lights) {
  const batch = makeOpaqueBatch();

  // 1. United Express / SkyWest CRJ-200 Regional Jet outside Amelia Earhart Terminal
  addCRJ200RegionalJet(batch, lights, -1525, 1412, -0.62);

  // 2. 5 Static Parked Purdue Flight-School Aircraft (strictly OUTSIDE all 3 reserved flyable boxes!)
  const staticFleet = [
    { x: -1402, z: 1430, yaw: -0.68, twin: false }, // PA-28 Archer #1 (Main ramp)
    { x: -1382, z: 1434, yaw: -0.68, twin: false }, // PA-28 Archer #2 (Main ramp)
    { x: -1548, z: 1488, yaw: -0.74, twin: false }, // PA-28 Archer #3 (Hangar 4 ramp)
    { x: -1665, z: 1405, yaw: -0.60, twin: true },  // PA-44 Seminole #1 (Hangar 5/6 ramp)
    { x: -1872, z: 1620, yaw: 0.16, twin: true },   // PA-44 Seminole #2 (Purdue Aviation FBO ramp)
  ];
  for (let i = 0; i < staticFleet.length; i++) {
    const p = staticFleet[i];
    if (!isInReservedBox(p.x, p.z, 5.0)) {
      addPurdueTrainerAircraft(batch, p.x, p.z, p.yaw, p.twin);
    }
  }

  // 3. Purdue Aviation Fuel Farm (x = -1730..-1705, z = 1545..1565)
  {
    const fx = -1717.5, fz = 1555.0;
    const fy = AIRPORT_Y;
    // Concrete secondary containment basin pad & low perimeter dike walls (finish = 4 concrete)
    batch.box(22.5, 0.24, 16.5, fx, fy + 0.12, fz, '#979a95', 4);
    batch.box(22.5, 0.72, 0.42, fx, fy + 0.42, fz - 8.05, '#a4a7a1', 4);
    batch.box(22.5, 0.72, 0.42, fx, fy + 0.42, fz + 8.05, '#a4a7a1', 4);
    batch.box(0.42, 0.72, 16.5, fx - 11.05, fy + 0.42, fz, '#a4a7a1', 4);
    batch.box(0.42, 0.72, 16.5, fx + 11.05, fy + 0.42, fz, '#a4a7a1', 4);

    // Twin horizontal cylindrical aviation fuel tanks (100LL Avgas + Jet-A)
    const tanks = [
      { zOff: -3.4, bandColor: '#2566b8' }, // 100LL Avgas (aviation blue bands)
      { zOff: 3.4, bandColor: '#1d2026' },  // Jet-A (black & gold bands)
    ];
    for (let t = 0; t < tanks.length; t++) {
      const tz = fz + tanks[t].zOff;
      // Steel tank saddles
      for (const sx of [-4.2, 0, 4.2]) {
        batch.box(0.55, 1.35, 2.75, fx + sx, fy + 0.85, tz, '#626870', 0);
      }
      // Horizontal white tank cylinder
      batch.cyl(1.58, 1.58, 11.6, 14, fx, fy + 2.48, tz, '#f1f3f5', 0, 0, Math.PI * 0.5);
      // Identification stripes
      for (const bx of [-3.4, 3.4]) {
        batch.cyl(1.61, 1.61, 0.72, 14, fx + bx, fy + 2.48, tz, tanks[t].bandColor, 0, 0, Math.PI * 0.5);
      }
      if (t === 1) {
        batch.cyl(1.61, 1.61, 0.32, 14, fx, fy + 2.48, tz, '#cfb991', 0, 0, Math.PI * 0.5);
      }
      // Inspection hatches & top walkway
      batch.box(8.8, 0.12, 0.95, fx, fy + 4.14, tz, '#7b8189', 0);
    }
    // Pumping manifold cabinet & canopy roof
    batch.box(2.2, 1.75, 4.6, fx + 8.6, fy + 1.05, fz, '#525860', 0);
    batch.box(2.8, 0.14, 5.4, fx + 8.6, fy + 2.65, fz, '#8b9198', 0);
    // 16 safety-yellow protective steel bollards around the fuel farm
    for (let bx = -12.0; bx <= 12.0; bx += 4.8) {
      batch.cyl(0.12, 0.12, 1.15, 6, fx + bx, fy + 0.58, fz - 9.1, '#ebb824', 0);
      batch.cyl(0.12, 0.12, 1.15, 6, fx + bx, fy + 0.58, fz + 9.1, '#ebb824', 0);
    }
    for (const bz of [-4.5, 4.5]) {
      batch.cyl(0.12, 0.12, 1.15, 6, fx - 12.0, fy + 0.58, fz + bz, '#ebb824', 0);
      batch.cyl(0.12, 0.12, 1.15, 6, fx + 12.0, fy + 0.58, fz + bz, '#ebb824', 0);
    }
  }

  // 4. Avgas 100LL Fuel Truck parked near Fuel Farm at (-1718, 1574)
  {
    const tx = -1718.0, tz = 1574.0, ty = AIRPORT_Y + 0.03, yaw = 0.25;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const toW = (lx, ly, lz) => [tx + lx * cos + lz * sin, ty + ly, tz - lx * sin + lz * cos];
    const bL = (w, h, d, lx, ly, lz, col, fin = 0) => {
      const [wx, wy, wz] = toW(lx, ly, lz);
      batch.box(w, h, d, wx, wy, wz, col, fin, yaw);
    };
    const cL = (rt, rb, h, segs, lx, ly, lz, col, rx = 0, rz = 0) => {
      const [wx, wy, wz] = toW(lx, ly, lz);
      batch.cyl(rt, rb, h, segs, wx, wy, wz, col, 0, rx, rz, yaw);
    };
    // Chassis & cab
    bL(2.35, 0.42, 7.6, 0, 0.78, 0, '#2c3138');
    bL(2.28, 1.75, 2.2, 0, 1.82, 2.5, '#f0f2f5');
    bL(2.14, 0.72, 0.14, 0, 2.08, 3.62, '#24364a', 6); // windshield
    bL(2.32, 0.32, 2.24, 0, 1.25, 2.5, '#2566b8');     // Avgas blue trim
    // Cylindrical fuel tank body
    cL(1.12, 1.12, 4.6, 12, 0, 2.02, -1.1, '#f1f3f5', Math.PI * 0.5, 0);
    cL(1.14, 1.14, 0.55, 12, 0, 2.02, -1.1, '#2566b8', Math.PI * 0.5, 0);
    // 6 wheels
    for (const wz of [-2.4, -1.0, 2.4]) {
      for (const side of [-1.15, 1.15]) {
        cL(0.46, 0.46, 0.28, 8, side, 0.46, wz, '#1c1f24', 0, Math.PI * 0.5);
      }
    }
    const [ax, ay, az] = toW(0, 2.86, 2.5);
    lights.bulb(ax, ay, az, 0.22, '#ffaa18');
  }

  // 5. Yellow Ramp Baggage Tug + Luggage Cart near Amelia Earhart Terminal at (-1505, 1396)
  {
    const gx = -1505.0, gz = 1396.0, gy = AIRPORT_Y + 0.03, yaw = -0.58;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const toW = (lx, ly, lz) => [gx + lx * cos + lz * sin, gy + ly, gz - lx * sin + lz * cos];
    const bL = (w, h, d, lx, ly, lz, col, fin = 0) => {
      const [wx, wy, wz] = toW(lx, ly, lz);
      batch.box(w, h, d, wx, wy, wz, col, fin, yaw);
    };
    // Baggage tractor
    bL(1.45, 0.78, 2.75, 0, 0.68, 0, '#e5b320');
    bL(1.36, 0.65, 0.95, 0, 1.38, -0.35, '#2b3038');
    bL(1.52, 0.26, 0.22, 0, 0.45, 1.40, '#1f2228');
    // Towed luggage cart + colorful suitcases
    bL(1.55, 0.22, 2.95, 0, 0.52, -3.5, '#7e848c');
    bL(1.52, 0.12, 2.95, 0, 1.65, -3.5, '#c4c8ce');
    bL(0.65, 0.48, 0.92, -0.32, 0.88, -3.0, '#2a4d7c');
    bL(0.58, 0.44, 0.85, 0.34, 0.86, -3.7, '#9c3232');
    bL(0.60, 0.42, 0.78, -0.24, 0.85, -4.1, '#cfb991');
  }

  // 6. 8 Tall Steel Apron Floodlight Towers (along terminal & hangar apron edges)
  const floodTowers = [
    [-1490, 1393],
    [-1422, 1393],
    [-1372, 1388],
    [-1296, 1392],
    [-1570, 1445],
    [-1655, 1362],
    [-1770, 1605],
    [-1895, 1585],
  ];
  for (let i = 0; i < floodTowers.length; i++) {
    const [tx, tz] = floodTowers[i];
    if (isInReservedBox(tx, tz, 2.5)) continue;
    // Concrete footing pedestal
    batch.cyl(0.45, 0.52, 1.15, 8, tx, AIRPORT_Y + 0.58, tz, '#9ea19c', 4);
    // Tapered 15m steel light pole
    batch.cyl(0.14, 0.26, 14.6, 8, tx, AIRPORT_Y + 8.3, tz, '#8c939b', 0);
    // Top cross-arm gantry & twin lamp housings
    batch.box(2.9, 0.22, 0.26, tx, AIRPORT_Y + 15.4, tz, '#646b73', 0);
    for (const dx of [-1.05, 0, 1.05]) {
      batch.box(0.68, 0.36, 0.42, tx + dx, AIRPORT_Y + 15.22, tz + 0.18, '#383d44', 0);
      // Glowing warm-white LED floodlight lamp face
      lights.box(0.60, 0.26, 0.14, tx + dx, AIRPORT_Y + 15.16, tz + 0.42, '#fff0c8', 0);
    }
  }

  // 7. White FAA Segmented Circle & Windsock Mast at (-1680, 1650)
  {
    const scX = -1680, scZ = 1650, scR = 14.5;
    const segCount = 16;
    for (let i = 0; i < segCount; i++) {
      const ang = (i / segCount) * Math.PI * 2;
      const px = scX + Math.cos(ang) * scR;
      const pz = scZ + Math.sin(ang) * scR;
      batch.box(3.3, 0.16, 1.15, px, AIRPORT_Y + 0.06, pz, '#f0efe8', 0, -ang + Math.PI * 0.5);
    }
    // Central white & red-striped windsock mast pole (swaying cloth is Mesh 6!)
    batch.cyl(0.32, 0.38, 0.36, 8, scX, AIRPORT_Y + 0.18, scZ, '#9d9f9a', 4);
    batch.cyl(0.08, 0.12, 5.55, 8, scX, AIRPORT_Y + 2.95, scZ, '#ecebe4', 0);
    batch.cyl(0.095, 0.105, 1.10, 8, scX, AIRPORT_Y + 4.35, scZ, '#d9481c', 0);
    batch.cyl(0.105, 0.115, 1.10, 8, scX, AIRPORT_Y + 2.05, scZ, '#d9481c', 0);
  }

  // 8. Perimeter Chain-Link Security Fence along Aviation Dr (z = 1316, cleanly gapped at buildings/gates)
  const fenceRuns = [
    [-2040, 1316, -1812, 1316],
    [-1642, 1316, -1536, 1316],
    [-1416, 1316, -1356, 1316],
    [-1290, 1316, -1080, 1316],
  ];
  for (let r = 0; r < fenceRuns.length; r++) {
    const [x0, z0, x1, z1] = fenceRuns[r];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
    // Top, middle, and bottom galvanized steel rails + semi-open mesh bar
    batch.box(0.08, 0.07, len, mx, AIRPORT_Y + 2.35, mz, '#9ca3ab', 0, yaw);
    batch.box(0.08, 0.06, len, mx, AIRPORT_Y + 1.25, mz, '#8e959d', 0, yaw);
    batch.box(0.06, 0.05, len, mx, AIRPORT_Y + 0.25, mz, '#828890', 0, yaw);
    // Barbed-wire angled top rail
    batch.box(0.06, 0.05, len, mx, AIRPORT_Y + 2.68, mz - 0.18, '#7c828a', 0, yaw);
    // Steel posts every 12m
    const posts = Math.max(2, Math.round(len / 12));
    for (let p = 0; p <= posts; p++) {
      const t = p / posts;
      const px = x0 + (x1 - x0) * t;
      const pz = z0 + (z1 - z0) * t;
      batch.cyl(0.055, 0.055, 2.55, 5, px, AIRPORT_Y + 1.28, pz, '#9299a1', 0);
    }
  }

  // 9. Aluminum Hold-Short Sign Cabinets & PAPI Optical Housing Boxes
  for (let i = 0; i < HOLD_SHORT_SPOTS.length; i++) {
    const hs = HOLD_SHORT_SPOTS[i];
    const dl = Math.hypot(hs.dx, hs.dz) || 1;
    const fx = hs.dx / dl, fz = hs.dz / dl;
    const rx = -fz, rz = fx;
    const sx = hs.x - rx * 10.5;
    const sz = hs.z - rz * 10.5;
    if (isInReservedBox(sx, sz, 3.0)) continue;
    const yaw = Math.atan2(fx, fz);
    batch.box(2.76, 0.94, 0.24, sx, AIRPORT_Y + 0.78, sz, '#22262c', 0, yaw);
    // Dual frangible legs
    for (const s of [-0.95, 0.95]) {
      batch.box(0.10, 0.38, 0.10, sx + rx * s, AIRPORT_Y + 0.19, sz + rz * s, '#8a9098', 0, yaw);
    }
  }
  // Direction sign cabinet at (-1693, 1590)
  batch.box(2.56, 0.90, 0.22, -1693.09, AIRPORT_Y + 0.76, 1590.10, '#22262c', 0, Math.atan2(0.65, -0.76));

  // PAPI-4 dark metal housing boxes beside all 4 runway aiming points
  for (const rwy of [RWY_10_28, RWY_05_23]) {
    const fr = runwayFrame(rwy);
    const hw = rwy.width * 0.5;
    const papiDist = rwy === RWY_10_28 ? 305.0 : 225.0;
    for (const end of [0, 1]) {
      const origin = end === 0 ? rwy.a : rwy.b;
      const fx = end === 0 ? fr.fx : -fr.fx;
      const fz = end === 0 ? fr.fz : -fr.fz;
      const rx = -fz, rz = fx;
      const yaw = Math.atan2(fx, fz);
      // 4 PAPI boxes on the LEFT side of the approaching pilot
      for (let k = 0; k < 4; k++) {
        const lat = -(hw + 14.0 + k * 6.5);
        const px = origin[0] + fx * papiDist + rx * lat;
        const pz = origin[1] + fz * papiDist + rz * lat;
        batch.box(1.25, 0.72, 0.85, px, AIRPORT_Y + 0.42, pz, '#23272d', 0, yaw);
        // Glowing PAPI optical lens (2 inner red + 2 outer white = on glideslope!)
        const lensCol = k < 2 ? '#ff2424' : '#ffffff';
        lights.box(1.05, 0.56, 0.22, px - fx * 0.46, AIRPORT_Y + 0.48, pz - fz * 0.46, lensCol, yaw);
      }
    }
  }

  const geo = batch.build();
  let mat = finishMaterial;
  let ownsMat = false;
  if (!mat) {
    mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
    ownsMat = true;
  }
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'KLAF Ground Fleet, Fuel Farm & Airfield Structures';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, geo, mat, ownsMat };
}

// ---------------------------------------------------------------------------
// 5. Glowing Night Airfield Lighting (HIRL/MIRL, Threshold/End Bars, PAPI-4,
//    Blue LED Taxiway Edge Lights, Floodlight Heads & Aircraft Nav Lights)
// ---------------------------------------------------------------------------

function buildAirfieldLightsMesh(lights) {
  // 1. HIRL/MIRL Runway Edge Lights + Green Threshold / Red Runway-End Bars
  function addRunwayLighting(rwy, amberZoneLen, spacing) {
    const fr = runwayFrame(rwy);
    const hw = rwy.width * 0.5;
    const edgeLat = hw + 2.8;
    const steps = Math.max(8, Math.floor(fr.len / spacing));

    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * fr.len;
      const px = rwy.a[0] + fr.fx * s;
      const pz = rwy.a[1] + fr.fz * s;
      const nearEnd = s < amberZoneLen || (fr.len - s) < amberZoneLen;
      const col = nearEnd ? '#ffaa18' : '#fff8e6';

      for (const side of [-1, 1]) {
        const lx = px + fr.rx * (side * edgeLat);
        const lz = pz + fr.rz * (side * edgeLat);
        // Skip edge lights right inside the runway intersection
        const ix = lx - RWY_INTERSECT[0];
        const iz = lz - RWY_INTERSECT[1];
        if (ix * ix + iz * iz < 30 * 30) continue;
        lights.bulb(lx, AIRPORT_Y + 0.52, lz, 0.42, col);
      }
    }

    // Green Threshold & Red Runway-End Light Bars at both ends
    for (const end of [0, 1]) {
      const origin = end === 0 ? rwy.a : rwy.b;
      const fx = end === 0 ? fr.fx : -fr.fx;
      const fz = end === 0 ? fr.fz : -fr.fz;
      const rx = -fz, rz = fx;
      const count = rwy === RWY_10_28 ? 8 : 6;
      for (let k = 0; k < count; k++) {
        const u = (k / (count - 1)) * 2 - 1;
        const lat = u * (hw - 2.5);
        // Emerald-green threshold bar (approach side)
        lights.bulb(
          origin[0] - fx * 1.2 + rx * lat,
          AIRPORT_Y + 0.48,
          origin[1] - fz * 1.2 + rz * lat,
          0.46,
          '#18ff5e'
        );
        // Crimson-red runway-end bar (departure side)
        lights.bulb(
          origin[0] + fx * 0.8 + rx * lat,
          AIRPORT_Y + 0.48,
          origin[1] + fz * 0.8 + rz * lat,
          0.42,
          '#ff2428'
        );
      }
    }
  }

  addRunwayLighting(RWY_10_28, 600, 60);
  addRunwayLighting(RWY_05_23, 360, 60);

  // 2. Blue LED Taxiway Edge Lights along all major OSM taxiways
  const twySpacing = 46;
  for (let t = 0; t < OSM_TAXIWAYS.length; t++) {
    const twy = OSM_TAXIWAYS[t];
    if (!twy.lights) continue;
    const edgeOff = twy.width * 0.5 + 1.4;
    let carry = 16;

    for (let i = 0; i < twy.pts.length - 1; i++) {
      const [x0, z0] = twy.pts[i];
      const [x1, z1] = twy.pts[i + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 1) continue;
      const fx = dx / segLen, fz = dz / segLen;
      const rx = -fz, rz = fx;

      let d = carry;
      while (d < segLen) {
        const px = x0 + fx * d;
        const pz = z0 + fz * d;
        for (const side of [-1, 1]) {
          const lx = px + rx * (side * edgeOff);
          const lz = pz + rz * (side * edgeOff);
          if (isOnAnyRunway(lx, lz, 4.5)) continue;
          if (isInReservedBox(lx, lz, 2.5)) continue;
          lights.bulb(lx, AIRPORT_Y + 0.44, lz, 0.34, '#2480ff');
        }
        d += twySpacing;
      }
      carry = d - segLen;
    }
  }

  const geo = lights.build();
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    toneMapped: false,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'KLAF Airfield Lighting (HIRL, PAPI-4, Taxiway LEDs)';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return { mesh, geo, mat };
}

// ---------------------------------------------------------------------------
// 6. Animated Swaying Orange-and-White Windsock at (-1680, 1650)
// ---------------------------------------------------------------------------

function buildWindsockMesh() {
  const bands = 5;
  const radSegs = 8;
  const sockLen = 3.25;
  const rStart = 0.46;
  const rEnd = 0.22;

  const pos = [];
  const col = [];
  const restLocal = []; // [lx, ly, lz, uAlong] per vertex

  const cOrange = colorRGB('#f05318');
  const cWhite = colorRGB('#f5f4ef');

  for (let b = 0; b < bands; b++) {
    const u0 = b / bands;
    const u1 = (b + 1) / bands;
    const z0 = u0 * sockLen;
    const z1 = u1 * sockLen;
    const rad0 = rStart + (rEnd - rStart) * u0;
    const rad1 = rStart + (rEnd - rStart) * u1;
    const c = (b % 2 === 0) ? cOrange : cWhite;

    for (let s = 0; s < radSegs; s++) {
      const a0 = (s / radSegs) * Math.PI * 2;
      const a1 = ((s + 1) / radSegs) * Math.PI * 2;
      const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
      const ca1 = Math.cos(a1), sa1 = Math.sin(a1);

      const v00 = [ca0 * rad0, sa0 * rad0, z0, u0];
      const v10 = [ca1 * rad0, sa1 * rad0, z0, u0];
      const v11 = [ca1 * rad1, sa1 * rad1, z1, u1];
      const v01 = [ca0 * rad1, sa0 * rad1, z1, u1];

      const verts = [v00, v10, v11, v00, v11, v01];
      for (let k = 0; k < 6; k++) {
        const v = verts[k];
        pos.push(v[0], v[1], v[2]);
        col.push(c[0], c[1], c[2]);
        restLocal.push(v[0], v[1], v[2], v[3]);
      }
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    side: T.DoubleSide,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'KLAF Animated Windsock';
  mesh.position.set(-1680, AIRPORT_Y + 5.55, 1650);
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  const rest = new Float32Array(restLocal);

  function animate(t) {
    // Prevailing Indiana SW breeze with gentle gusting & traveling fabric wave
    mesh.rotation.y = 0.68 + 0.14 * Math.sin(t * 0.42) + 0.06 * Math.sin(t * 1.15);
    const attr = geo.attributes.position;
    const arr = attr.array;
    const count = attr.count;
    for (let i = 0; i < count; i++) {
      const rx = rest[i * 4];
      const ry = rest[i * 4 + 1];
      const rz = rest[i * 4 + 2];
      const u = rest[i * 4 + 3];
      const flutter = Math.sin(t * 5.2 - u * 4.5) * u * 0.18 + Math.cos(t * 8.1 - u * 6.0) * u * 0.06;
      const droop = -u * u * 0.34 + Math.sin(t * 3.1 - u * 3.2) * u * 0.10;
      arr[i * 3] = rx + flutter;
      arr[i * 3 + 1] = ry + droop;
      arr[i * 3 + 2] = rz;
    }
    attr.needsUpdate = true;
  }

  return { mesh, geo, mat, animate };
}

// ---------------------------------------------------------------------------
// Main Builder: <= 6 Merged Draw Calls, Distance-Culled, Clean Dispose
// ---------------------------------------------------------------------------

export function buildAirport(scene, world, finishMaterial) {
  const group = new T.Group();
  group.name = 'Purdue University Airport (KLAF)';
  group.visible = false; // Culled by default on central campus until camera enters range

  const lightsBuilder = makeLightBatch();
  const atlasTex = createMarkingsAtlasTexture();

  // 1. Airfield Turf, Seamless Plateau Skirt, Aviation Dr & Terminal Parking Lot
  const turf = buildTurfAndRoadsMesh(world);
  group.add(turf.mesh);

  // 2. Runways 10/28 & 05/23, All 3 Real OSM Aprons & OSM Taxiway Network
  const paved = buildPavedAirfieldMesh();
  group.add(paved.mesh);

  // 3. FAA Runway Markings, Numerals (10, 28, 5, 23), Tie-Down T-Marks & Hold Signs
  const markings = buildMarkingsAndSignsMesh(atlasTex);
  group.add(markings.mesh);

  // 4. Static Fleet (CRJ-200 + 5 Flight-School Planes), Fuel Farm, Flood Towers, Circle & Fence
  const structures = buildStructuresAndFleetMesh(finishMaterial, lightsBuilder);
  group.add(structures.mesh);

  // 5. Glowing Night Airfield Lighting (HIRL/MIRL, Threshold/End Bars, PAPI-4, Taxiway LEDs)
  const lights = buildAirfieldLightsMesh(lightsBuilder);
  group.add(lights.mesh);

  // 6. Animated Swaying Orange-and-White Windsock
  const windsock = buildWindsockMesh();
  group.add(windsock.mesh);

  scene.add(group);

  let elapsed = 0;
  let lastCx = Infinity;
  let lastCz = Infinity;
  let lastTier = -1;
  let disposed = false;

  function update(dt, runtime, camera, tier = 1, evening = null) {
    if (disposed) return;

    const tierIdx = tier === 0 || tier === 'Low'
      ? 0
      : (tier === 2 || tier === 'High' ? 2 : 1);

    if (camera?.position) {
      const cx = camera.position.x;
      const cz = camera.position.z;
      if (tierIdx !== lastTier || Math.abs(cx - lastCx) + Math.abs(cz - lastCz) >= 12) {
        lastCx = cx;
        lastCz = cz;
        lastTier = tierIdx;
        const dx = cx - CULL_CENTER_X;
        const dz = cz - CULL_CENTER_Z;
        const r = CULL_RADII[tierIdx];
        group.visible = isInAirportZone(cx, cz) || (dx * dx + dz * dz <= r * r);
      }
    }

    if (!group.visible) return;

    const t = typeof runtime === 'number' && Number.isFinite(runtime)
      ? runtime
      : (elapsed += (typeof dt === 'number' && Number.isFinite(dt) ? dt : 0.016));

    // Modulate night airfield lighting & hold-sign backlighting with evening level
    let ev = 0;
    if (typeof evening === 'number' && Number.isFinite(evening)) {
      ev = evening;
    } else if (evening && typeof evening.value === 'number') {
      ev = evening.value;
    } else if (world?.evening && typeof world.evening.value === 'number') {
      ev = world.evening.value;
    }
    const dusk = T.MathUtils.smoothstep(ev, 0.18, 0.72);
    const glowScale = 0.58 + dusk * 1.15;
    lights.mat.color.setScalar(glowScale);
    lights.mat.opacity = 0.62 + dusk * 0.36;
    markings.mat.emissiveIntensity = 0.03 + dusk * 0.24;

    // Animate windsock rippling in the breeze
    windsock.animate(t);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    scene.remove(group);
    turf.geo.dispose();
    turf.mat.dispose();
    paved.geo.dispose();
    paved.mat.dispose();
    markings.geo.dispose();
    markings.mat.dispose();
    atlasTex.dispose();
    structures.geo.dispose();
    if (structures.ownsMat) structures.mat.dispose();
    lights.geo.dispose();
    lights.mat.dispose();
    windsock.geo.dispose();
    windsock.mat.dispose();
  }

  return { update, dispose };
}
