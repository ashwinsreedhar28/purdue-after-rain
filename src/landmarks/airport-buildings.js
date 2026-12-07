import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue University Airport (KLAF) — Terminals, FAA Control Tower, Historic Hangar 1,
// Niswonger Aviation Technology Building, ARFF Fire Station, Hangars 4/5/6/6W,
// Holleman-Niswonger Simulator Center, Purdue Aviation FBO, T-Hangars, and NW Aerospace Horizon.
// All 35 OSM footprints projected to Purdue After Rain world coordinates + 2025 Amelia Earhart Terminal.
// Strict draw-call budget: <= 4 draw calls total (opaqueMesh, emissiveMesh, signMesh, beaconGroup),
// distance-culled around (-1620, 1420) so central campus, PMU, and 210 W Wood St incur 0 draw calls.

const AIRPORT_Y = -4.0;
const CULL_CX = -1620;
const CULL_CZ = 1420;
const BEACON_OMEGA = (12 * Math.PI * 2) / 60; // 12 RPM FAA civilian rotating airport beacon

// The 2 OSM buildings inside campus bounds suppressed in world.js so our custom architecture owns them.
export const airportBuildingIds = [256667242, 301915052];
export const airportBuildingHeights = {
  256667242: 11.5,
  301915052: 14.5,
};

// Exact OSM footprints (counter-clockwise / closed-loop stripped) in world (x, z) coordinates
const OSM_FOOTPRINTS = {
  256667242: [[-1348.6, 1315.8], [-1356.0, 1349.6], [-1341.7, 1352.6], [-1341.2, 1380.6], [-1341.2, 1383.7], [-1330.2, 1384.0], [-1328.7, 1385.6], [-1323.4, 1385.7], [-1321.8, 1384.1], [-1311.3, 1384.1], [-1310.9, 1387.5], [-1298.3, 1387.6], [-1299.0, 1351.7], [-1295.4, 1351.7], [-1295.8, 1314.2], [-1311.4, 1314.3], [-1311.4, 1315.7]],
  301913302: [[-2467.0, 1366.5], [-2466.8, 1402.4], [-2455.1, 1402.3], [-2455.3, 1385.7], [-2422.3, 1385.4], [-2422.4, 1374.0], [-2454.6, 1374.3], [-2454.7, 1366.4]],
  301913303: [[-2316.2, 1422.2], [-2331.4, 1447.9], [-2341.0, 1442.3], [-2357.4, 1469.9], [-2332.7, 1484.4], [-2301.0, 1431.0]],
  301913305: [[-2358.2, 1355.7], [-2365.8, 1366.4], [-2342.3, 1382.8], [-2324.0, 1356.8], [-2334.6, 1349.4], [-2345.4, 1364.7]],
  301913306: [[-2285.2, 1406.0], [-2294.1, 1420.0], [-2287.1, 1424.4], [-2292.0, 1432.0], [-2280.1, 1439.4], [-2261.6, 1410.2], [-2271.7, 1403.9], [-2276.5, 1411.5]],
  301913850: [[-2367.2, 1307.9], [-2381.2, 1328.3], [-2369.8, 1336.0], [-2355.8, 1315.6]],
  301913851: [[-2351.0, 1323.4], [-2360.9, 1339.8], [-2351.9, 1345.2], [-2341.9, 1328.8]],
  301913852: [[-2207.8, 1504.0], [-2207.6, 1514.8], [-2204.9, 1514.7], [-2204.5, 1540.4], [-2173.7, 1540.0], [-2173.9, 1528.6], [-2178.1, 1528.7], [-2178.1, 1526.4], [-2177.2, 1526.4], [-2177.4, 1517.0], [-2183.2, 1517.1], [-2183.4, 1503.7]],
  301913853: [[-2159.5, 1511.0], [-2159.4, 1526.3], [-2156.4, 1526.3], [-2156.3, 1544.1], [-2142.6, 1544.0], [-2142.7, 1527.5], [-2139.4, 1527.4], [-2139.5, 1510.8]],
  301913854: [[-2127.8, 1202.4], [-2127.7, 1234.6], [-2114.8, 1234.5], [-2115.0, 1202.4]],
  301913855: [[-2116.9, 1239.8], [-2116.6, 1255.2], [-2106.0, 1255.0], [-2106.3, 1239.6]],
  301915045: [[-1938.0, 1525.5], [-1941.4, 1545.1], [-1944.6, 1563.4], [-1936.5, 1564.8], [-1905.2, 1570.2], [-1898.6, 1532.3]],
  301915046: [[-1835.0, 1555.1], [-1841.5, 1592.9], [-1767.9, 1603.1], [-1768.3, 1605.7], [-1756.0, 1607.4], [-1753.4, 1587.8], [-1749.8, 1588.4], [-1748.5, 1581.2], [-1752.3, 1580.6], [-1750.4, 1569.0], [-1759.9, 1567.4], [-1757.8, 1555.3], [-1797.9, 1548.5], [-1800.1, 1561.0]],
  301915047: [[-1659.5, 1523.2], [-1672.6, 1536.5], [-1663.6, 1545.3], [-1653.4, 1534.9], [-1650.5, 1535.2], [-1649.6, 1524.0]],
  301915048: [[-1664.2, 1477.2], [-1635.1, 1510.2], [-1565.0, 1449.1], [-1568.1, 1445.5], [-1575.6, 1452.1], [-1601.6, 1422.6]],
  301915049: [[-1584.2, 1322.3], [-1584.2, 1333.2], [-1529.2, 1333.3], [-1529.2, 1322.4]],
  301915050: [[-1486.9, 1341.1], [-1486.9, 1391.2], [-1423.7, 1391.2], [-1423.7, 1381.6], [-1423.7, 1341.1]],
  301915051: [[-1409.9, 1335.1], [-1409.7, 1350.7], [-1376.0, 1350.2], [-1376.2, 1338.2], [-1400.0, 1338.5], [-1400.0, 1335.0]],
  301915052: [[-1292.9, 1334.6], [-1292.3, 1373.3], [-1213.4, 1372.0], [-1214.1, 1333.3]],
  301915053: [[-1290.2, 1375.7], [-1289.8, 1388.7], [-1268.3, 1388.0], [-1268.7, 1375.0]],
  301915236: [[-1782.5, 1468.9], [-1788.2, 1508.5], [-1769.2, 1511.1], [-1763.5, 1471.6]],
  301915237: [[-1920.9, 1423.3], [-1924.0, 1441.3], [-1852.7, 1453.1], [-1849.7, 1435.1]],
  301915238: [[-1915.1, 1383.3], [-1918.2, 1402.2], [-1843.7, 1414.5], [-1840.5, 1395.5], [-1910.0, 1384.1]],
  301915239: [[-1904.3, 1345.7], [-1907.1, 1363.5], [-1836.8, 1374.8], [-1833.9, 1357.0]],
  301915240: [[-1815.1, 1422.6], [-1816.9, 1433.8], [-1756.7, 1443.2], [-1754.9, 1432.0]],
  301915241: [[-1810.6, 1393.5], [-1812.9, 1405.7], [-1752.8, 1416.9], [-1750.5, 1404.6]],
  301915242: [[-1898.5, 1312.8], [-1901.3, 1330.3], [-1839.4, 1340.1], [-1831.9, 1341.3], [-1829.1, 1323.8], [-1830.3, 1323.6], [-1891.8, 1313.9]],
  301915243: [[-1805.8, 1295.3], [-1808.8, 1312.6], [-1802.7, 1313.7], [-1806.3, 1334.3], [-1793.6, 1336.5], [-1792.0, 1336.8], [-1786.9, 1337.7], [-1780.3, 1299.7]],
  301915757: [[-1760.1, 1302.4], [-1766.7, 1341.4], [-1733.5, 1346.9], [-1729.6, 1323.3], [-1727.1, 1323.8], [-1700.3, 1328.1], [-1697.7, 1312.7]],
  301915758: [[-1727.1, 1323.8], [-1730.9, 1346.5], [-1695.0, 1352.3], [-1691.3, 1329.6], [-1700.3, 1328.1]],
  301915759: [[-1683.5, 1354.2], [-1652.8, 1359.0], [-1647.1, 1323.1], [-1677.7, 1318.3]],
  859496236: [[-2527.3, 2222.3], [-2529.1, 2231.1], [-2515.9, 2233.7], [-2516.7, 2237.6], [-2502.9, 2240.3], [-2500.9, 2230.4], [-2503.9, 2229.8], [-2503.4, 2227.0]],
  993769662: [[-2668.8, 1347.2], [-2668.9, 1328.1], [-2635.2, 1328.0], [-2635.3, 1320.3], [-2613.8, 1320.1], [-2613.7, 1327.9], [-2540.4, 1327.7], [-2540.3, 1346.4], [-2533.2, 1346.4], [-2532.8, 1403.9], [-2670.2, 1404.7], [-2670.5, 1347.2]],
  1420427356: [[-2149.5, 1333.9], [-2131.5, 1333.9], [-2131.5, 1332.5], [-2099.7, 1332.6], [-2100.0, 1421.0], [-2159.5, 1420.8], [-2159.4, 1373.6], [-2149.6, 1373.6]],
  1420427358: [[-2160.3, 1475.0], [-2151.0, 1474.8], [-2150.9, 1477.1], [-2139.5, 1477.0], [-2139.1, 1499.5], [-2159.9, 1499.8]],
};

// All 35 OSM KLAF building footprints + 2025 Amelia Earhart Terminal for Full Map & Minimap cartography
export const airportMapFootprints = [
  ...Object.values(OSM_FOOTPRINTS),
  [[-1552, 1342], [-1492, 1342], [-1492, 1384], [-1552, 1384]],
  [[-2278, 1478], [-2224, 1478], [-2224, 1522], [-2278, 1522]], // ZL9 High-Speed Propulsion Lab
];

// Exact AABB collision boxes for players & ground vehicles across KLAF
// (Angled Hangar 4 is stepped along its diagonal footprint so apron corners stay drivable!)
export const airportCollisionBoxes = [
  // 1. Niswonger Aviation Technology Building (256667242)
  { minX: -1356.0, maxX: -1295.4, minZ: 1314.2, maxZ: 1352.6, h: 11.5 },
  { minX: -1341.7, maxX: -1298.3, minZ: 1351.7, maxZ: 1387.6, h: 11.5 },
  // 2. Historic Hangar 1 (301915052) + Annex (301915053)
  { minX: -1292.9, maxX: -1213.4, minZ: 1333.3, maxZ: 1373.3, h: 14.5 },
  { minX: -1290.2, maxX: -1268.3, minZ: 1375.0, maxZ: 1388.7, h: 6.8 },
  // 3. 2025 Amelia Earhart Terminal + Aviation Dr Monument + Historic Main Terminal (301915050)
  { minX: -1552.0, maxX: -1492.0, minZ: 1342.0, maxZ: 1384.0, h: 7.2 },
  { minX: -1525.5, maxX: -1518.5, minZ: 1313.2, maxZ: 1314.8, h: 2.8 },
  { minX: -1486.9, maxX: -1423.7, minZ: 1341.1, maxZ: 1391.2, h: 9.5 },
  { minX: -1584.2, maxX: -1529.2, minZ: 1322.3, maxZ: 1333.3, h: 4.8 },
  // 4. FAA Air Traffic Control Tower & TRACON Base (301915047)
  { minX: -1672.6, maxX: -1649.6, minZ: 1523.2, maxZ: 1545.3, h: 27.5 },
  // 5. Airport Operations / ARFF Fire Station (301915051)
  { minX: -1409.9, maxX: -1376.0, minZ: 1335.0, maxZ: 1350.7, h: 7.2 },
  // 6. Hangar 4 (301915048, stepped along its -41 deg diagonal to avoid blocking empty apron corners)
  { minX: -1657.0, maxX: -1615.0, minZ: 1463.0, maxZ: 1502.0, h: 13.5 },
  { minX: -1635.0, maxX: -1594.0, minZ: 1444.0, maxZ: 1483.0, h: 13.5 },
  { minX: -1613.0, maxX: -1573.0, minZ: 1427.0, maxZ: 1465.0, h: 13.5 },
  // 7. Hangars 5, 6, 6W & Holleman-Niswonger Simulator Center
  { minX: -1683.5, maxX: -1647.1, minZ: 1318.3, maxZ: 1359.0, h: 9.6 },
  { minX: -1730.9, maxX: -1691.3, minZ: 1323.8, maxZ: 1352.3, h: 9.4 },
  { minX: -1766.7, maxX: -1697.7, minZ: 1302.4, maxZ: 1346.9, h: 9.8 },
  { minX: -1808.8, maxX: -1780.3, minZ: 1295.3, maxZ: 1337.7, h: 9.2 },
  // 8. Purdue Aviation LLC FBO (301915046), West FBO Hangar (301915045), Support (301915236)
  { minX: -1841.5, maxX: -1748.5, minZ: 1548.5, maxZ: 1607.4, h: 10.5 },
  { minX: -1944.6, maxX: -1898.6, minZ: 1525.5, maxZ: 1570.2, h: 9.5 },
  { minX: -1788.2, maxX: -1763.5, minZ: 1468.9, maxZ: 1511.1, h: 6.4 },
  // 9. Six T-Hangar Rows (301915237..301915242)
  { minX: -1924.0, maxX: -1849.7, minZ: 1423.3, maxZ: 1453.1, h: 5.8 },
  { minX: -1918.2, maxX: -1840.5, minZ: 1383.3, maxZ: 1414.5, h: 5.8 },
  { minX: -1907.1, maxX: -1833.9, minZ: 1345.7, maxZ: 1374.8, h: 5.8 },
  { minX: -1816.9, maxX: -1754.9, minZ: 1422.6, maxZ: 1443.2, h: 5.6 },
  { minX: -1812.9, maxX: -1750.5, minZ: 1393.5, maxZ: 1416.9, h: 5.6 },
  { minX: -1901.3, maxX: -1829.1, minZ: 1312.8, maxZ: 1341.3, h: 5.8 },
  // 10. NW Aerospace Horizon (Saab, Zucrow Labs ZL1-ZL9, Chaffee Hall, HARF)
  { minX: -2670.5, maxX: -2532.8, minZ: 1320.1, maxZ: 1404.7, h: 11.5 },
  { minX: -2357.4, maxX: -2301.0, minZ: 1422.2, maxZ: 1484.4, h: 10.5 },
  { minX: -2278.0, maxX: -2224.0, minZ: 1478.0, maxZ: 1522.0, h: 10.6 }, // ZL9 High-Speed Propulsion Lab (520 Allison Rd)
  { minX: -2467.0, maxX: -2422.3, minZ: 1366.4, maxZ: 1402.4, h: 8.5 },
  { minX: -2365.8, maxX: -2324.0, minZ: 1349.4, maxZ: 1382.8, h: 7.5 },
  { minX: -2294.1, maxX: -2261.6, minZ: 1403.9, maxZ: 1439.4, h: 7.5 },
  { minX: -2381.2, maxX: -2355.8, minZ: 1307.9, maxZ: 1336.0, h: 6.5 },
  { minX: -2360.9, maxX: -2341.9, minZ: 1323.4, maxZ: 1345.2, h: 6.5 },
  { minX: -2207.8, maxX: -2173.7, minZ: 1503.7, maxZ: 1540.4, h: 8.0 },
  { minX: -2159.5, maxX: -2139.4, minZ: 1510.8, maxZ: 1544.1, h: 7.5 },
  { minX: -2127.8, maxX: -2114.8, minZ: 1202.4, maxZ: 1234.6, h: 6.0 },
  { minX: -2116.9, maxX: -2106.0, minZ: 1239.6, maxZ: 1255.2, h: 5.5 },
  { minX: -2159.5, maxX: -2099.7, minZ: 1332.5, maxZ: 1421.0, h: 9.0 },
  { minX: -2160.3, maxX: -2139.1, minZ: 1474.8, maxZ: 1499.8, h: 7.0 },
  { minX: -2529.1, maxX: -2500.9, minZ: 2222.3, maxZ: 2240.3, h: 6.5 },
];

// Material palette (calibrated to Purdue West Lafayette masonry & KLAF aviation steel)
const COL = {
  brick: '#8f4938',
  brickWarm: '#964f3c',
  brickDark: '#7b3e2f',
  brickTan: '#b69775',
  limestone: '#d7ceb8',
  limestoneLight: '#e2dac8',
  limestoneTrim: '#c7bea9',
  concrete: '#c6c2b9',
  concreteLight: '#d5d2ca',
  concreteDark: '#9e9b93',
  steelLight: '#c4cbd2',
  steelMid: '#aeb6be',
  steelRib: '#959fa8',
  steelDark: '#3c444d',
  charcoal: '#293038',
  charcoalTrim: '#343c45',
  roofMembrane: '#787e84',
  roofDark: '#4a5058',
  soffit: '#e3e6ea',
  crimson: '#a12024',
  glassCool: '#263c4d',
  glassModern: '#22384a',
  glassTower: '#2f655c',
  saabSlate: '#39434f',
  saabSilver: '#c2cad2',
  warmA: '#ffcf7d',
  warmB: '#ffe2a6',
  warmC: '#f5b85b',
  hangarGlow: '#ffcb6b',
  soffitGlow: '#fff0cc',
  cabGlow: '#a8e3c4',
  obsRed: '#ff2424',
  arffAmber: '#ff9624',
};

// Local Y relative to AIRPORT_Y so root sits at y = AIRPORT_Y (-4.0)
// and landmarkMaterialLibrary dampBase activates naturally near y = 0.
function localGroundY(world, x, z) {
  const g = typeof world?.ground === 'function' ? world.ground(x, z) : AIRPORT_Y;
  const wy = Number.isFinite(g) ? Math.min(AIRPORT_Y, g) : AIRPORT_Y;
  return wy - AIRPORT_Y;
}

function polyCenter(pts) {
  let sx = 0, sz = 0;
  for (let i = 0; i < pts.length; i++) {
    sx += pts[i][0];
    sz += pts[i][1];
  }
  const n = pts.length || 1;
  return [sx / n, sz / n];
}

function polyBounds(pts) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ, cx: (minX + maxX) * 0.5, cz: (minZ + maxZ) * 0.5, w: maxX - minX, d: maxZ - minZ };
}

function makeFrame(cx, cz, ux, uz) {
  const len = Math.hypot(ux, uz) || 1;
  const nx = ux / len;
  const nz = uz / len;
  const fx = -nz;
  const fz = nx; // local +Z
  const yaw = Math.atan2(-nz, nx);
  return {
    cx, cz, ux: nx, uz: nz, fx, fz, yaw,
    toWorld(u, f) {
      return [cx + u * nx + f * fx, cz + u * nz + f * fz];
    },
    box(batch, w, h, d, u, yCenter, f, color, finish = 0, extraYaw = 0, rx = 0, rz = 0) {
      const [wx, wz] = this.toWorld(u, f);
      batch.box(w, h, d, wx, yCenter, wz, color, finish, yaw + extraYaw, rx, rz);
    },
    boxBase(batch, w, h, d, u, yBot, f, color, finish = 0, extraYaw = 0) {
      const [wx, wz] = this.toWorld(u, f);
      batch.box(w, h, d, wx, yBot + h * 0.5, wz, color, finish, yaw + extraYaw);
    },
    cyl(batch, rt, rb, h, segs, u, yCenter, f, color, finish = 0, extraYaw = 0) {
      const [wx, wz] = this.toWorld(u, f);
      batch.cyl(rt, rb, h, segs, wx, yCenter, wz, color, finish, yaw + extraYaw);
    },
    emBox(emBatch, w, h, d, u, yCenter, f, color, extraYaw = 0) {
      const [wx, wz] = this.toWorld(u, f);
      emBatch.box(w, h, d, wx, yCenter, wz, color, yaw + extraYaw);
    },
    sign(signs, w, h, u, yCenter, f, slotIndex, extraYaw = 0, pitch = 0) {
      const [wx, wz] = this.toWorld(u, f);
      signs.add(wx, yCenter, wz, w, h, yaw + extraYaw, slotIndex, pitch);
    },
  };
}

// ---------- Batch Builders ----------
function createOpaqueBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, color, finish = 0) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    if (!count) { g.dispose(); return; }
    tmpColor.set(color);
    const cols = new Float32Array(count * 3);
    const fins = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = tmpColor.r;
      cols[i * 3 + 1] = tmpColor.g;
      cols[i * 3 + 2] = tmpColor.b;
      fins[i] = finish;
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    g.setAttribute('finish', new T.BufferAttribute(fins, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, color, finish = 0, ry = 0, rx = 0, rz = 0) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function boxBase(w, h, d, x, yBot, z, color, finish = 0, ry = 0) {
    box(w, h, d, x, yBot + h * 0.5, z, color, finish, ry);
  }

  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0, ry = 0, rx = 0, rz = 0) {
    if (h <= 0.005) return;
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function extrudePoly(pts, yBot, h, color, finish = 0, scaleInset = 1.0) {
    if (!pts || pts.length < 3 || h <= 0.01) return;
    const [cx, cz] = polyCenter(pts);
    const v2 = pts.map(([px, pz]) => new T.Vector2((px - cx) * scaleInset, -(pz - cz) * scaleInset));
    const shape = new T.Shape(v2);
    const g = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(cx, yBot, cz);
    add(g, color, finish);
  }

  // Curved barrel-vault roof arching across local X (spanU) and running along local Z (lengthF)
  function barrelVault(spanU, lengthF, rise, segs, cx, ySpring, cz, yaw, color, finish = 0, ribColor = null, ribCount = 0) {
    const half = spanU * 0.5;
    const shape = new T.Shape();
    shape.moveTo(-half, 0);
    for (let i = 1; i <= segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      const ux = Math.cos(a) * half;
      const uy = Math.sin(a) * rise;
      shape.lineTo(ux, uy);
    }
    shape.lineTo(-half, 0);
    const g = new T.ExtrudeGeometry(shape, { depth: lengthF, bevelEnabled: false });
    g.translate(0, 0, -lengthF * 0.5);
    if (yaw) g.rotateY(yaw);
    g.translate(cx, ySpring, cz);
    add(g, color, finish);

    // Optional external structural roof arch ribs for corrugated truss realism
    if (ribColor && ribCount > 0) {
      const ribShape = new T.Shape();
      const rOut = 0.24;
      ribShape.moveTo(-half - rOut, -0.05);
      for (let i = 0; i <= segs; i++) {
        const a = Math.PI - (i / segs) * Math.PI;
        ribShape.lineTo(Math.cos(a) * (half + rOut), Math.sin(a) * (rise + rOut));
      }
      for (let i = segs; i >= 0; i--) {
        const a = Math.PI - (i / segs) * Math.PI;
        ribShape.lineTo(Math.cos(a) * (half - 0.08), Math.max(0, Math.sin(a) * (rise - 0.08)));
      }
      ribShape.closePath();
      for (let r = 0; r < ribCount; r++) {
        const t = ribCount === 1 ? 0 : (r / (ribCount - 1) - 0.5) * (lengthF - 1.2);
        const rg = new T.ExtrudeGeometry(ribShape, { depth: 0.42, bevelEnabled: false });
        rg.translate(0, 0, t - 0.21);
        if (yaw) rg.rotateY(yaw);
        rg.translate(cx, ySpring, cz);
        add(rg, ribColor, 0);
      }
    }
  }

  // Low-slope gable roof running along local X (lengthU) with peak across local Z (spanF)
  function gableRoof(lengthU, spanF, rise, cx, yEave, cz, yaw, color, finish = 0) {
    const half = spanF * 0.5;
    const shape = new T.Shape();
    shape.moveTo(-half, 0);
    shape.lineTo(0, rise);
    shape.lineTo(half, 0);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, { depth: lengthU, bevelEnabled: false });
    g.translate(0, 0, -lengthU * 0.5);
    g.rotateY(Math.PI / 2 + yaw);
    g.translate(cx, yEave, cz);
    add(g, color, finish);
  }

  function merge() {
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    return merged;
  }

  return { add, box, boxBase, cyl, extrudePoly, barrelVault, gableRoof, merge };
}

function createEmissiveBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, color) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    if (!count) { g.dispose(); return; }
    tmpColor.set(color);
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = tmpColor.r;
      cols[i * 3 + 1] = tmpColor.g;
      cols[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, color, ry = 0, rx = 0, rz = 0) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color);
  }

  function cyl(rt, rb, h, segs, x, y, z, color, ry = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color);
  }

  function sphere(r, x, y, z, color) {
    const g = new T.SphereGeometry(r, 8, 6);
    g.translate(x, y, z);
    add(g, color);
  }

  function merge() {
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    return merged;
  }

  return { add, box, cyl, sphere, merge };
}

// ---------- Packed 1024x512 Signage Atlas (16 crisp architectural signs in 1 draw call) ----------
const SIGN_SPECS = [
  { bg: '#20262e', border: '#cfb991', fg: '#ffffff', subFg: '#cfb991', text: 'AMELIA EARHART TERMINAL', sub: 'CONCOURSE · UNITED EXPRESS GATE 1' },
  { bg: '#1c2128', border: '#cfb991', fg: '#ffffff', subFg: '#cfb991', text: 'PURDUE UNIVERSITY AIRPORT · LAF', sub: 'WEST LAFAYETTE · INDIANA' },
  { bg: '#2a221d', border: '#cfb991', fg: '#ffffff', subFg: '#e2cba0', text: 'NISWONGER AVIATION TECHNOLOGY BUILDING', sub: 'SCHOOL OF AVIATION & TRANSPORTATION TECHNOLOGY' },
  { bg: '#272a2e', border: '#d8c9a8', fg: '#f6efe0', subFg: '#cfb991', text: 'PURDUE UNIVERSITY AIRPORT · HANGAR 1', sub: 'HISTORIC AMELIA EARHART HANGAR · EST. 1935' },
  { bg: '#162538', border: '#cfb991', fg: '#ffffff', subFg: '#d9c59d', text: 'PURDUE AVIATION', sub: 'FBO · CHARTER · FLIGHT TRAINING · MAINTENANCE' },
  { bg: '#8c191d', border: '#f0d79a', fg: '#ffffff', subFg: '#fce8b8', text: 'PURDUE AIRPORT FIRE · ARFF', sub: 'AIRCRAFT RESCUE & FIREFIGHTING · STATION 1' },
  { bg: '#262422', border: '#cfb991', fg: '#ffffff', subFg: '#d8c298', text: 'HOLLEMAN-NISWONGER SIMULATOR CENTER', sub: 'FLIGHT SIMULATION & AVIONICS LAB' },
  { bg: '#262d35', border: '#c4cbd2', fg: '#ffffff', subFg: '#cfb991', text: 'HANGAR 4', sub: 'PURDUE AVIATION MAINTENANCE' },
  { bg: '#262d35', border: '#c4cbd2', fg: '#ffffff', subFg: '#cfb991', text: 'HANGAR 5', sub: 'FLIGHT OPERATIONS' },
  { bg: '#262d35', border: '#c4cbd2', fg: '#ffffff', subFg: '#cfb991', text: 'HANGAR 6', sub: 'AIRCRAFT STORAGE & TECH OPS' },
  { bg: '#23201d', border: '#cfb991', fg: '#ffffff', subFg: '#d8c298', text: 'ZUCROW LABS', sub: 'MAURICE J. ZUCROW PROPULSION LABORATORIES' },
  { bg: '#142234', border: '#7b93ad', fg: '#ffffff', subFg: '#b8c8d8', text: 'SAAB', sub: 'WEST LAFAYETTE AEROSPACE FACILITY' },
  { bg: '#161616', border: '#cfb991', fg: '#ffffff', subFg: '#e0c488', text: 'MAURICE J. ZUCROW LABORATORIES', sub: 'PURDUE UNIVERSITY · 500 ALLISON RD' },
  { bg: '#3e2d25', border: '#d8cfb8', fg: '#f4f0e8', subFg: '#d8c298', text: 'CHAFFEE HALL', sub: 'ZUCROW PROPULSION ADMINISTRATION' },
  { bg: '#252a30', border: '#aeb6be', fg: '#ffffff', subFg: '#cfb991', text: 'HIGH-SPEED PROPULSION LABORATORY', sub: '520 ALLISON RD · ZUCROW LABS ZL9' },
  { bg: '#242b33', border: '#aeb6be', fg: '#ffffff', subFg: '#cfb991', text: 'PURDUE HYPERSONICS & APPLIED RESEARCH', sub: 'HYPERSONIC AERODYNAMICS FACILITY · HARF' },
];

const SIGN_SLOT = {
  AMELIA_EARHART: 0,
  PURDUE_AIRPORT: 1,
  NISWONGER: 2,
  HANGAR_1: 3,
  PURDUE_AVIATION: 4,
  ARFF: 5,
  SIMULATOR: 6,
  HANGAR_4: 7,
  HANGAR_5: 8,
  HANGAR_6: 9,
  ZUCROW: 10,
  SAAB: 11,
  ZUCROW_MONUMENT: 12,
  CHAFFEE: 13,
  ZL9: 14,
  HARF: 15,
};

function createSignAtlasTexture() {
  if (typeof document === 'undefined') {
    const tex = new T.DataTexture(new Uint8Array([36, 42, 50, 255]), 1, 1);
    tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  const W = 1024, H = 512;
  const cols = 2, rows = 8;
  const cellW = W / cols; // 512
  const cellH = Math.floor(H / rows); // 64
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1d2228';
  ctx.fillRect(0, 0, W, H);

  SIGN_SPECS.forEach((spec, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x0 = col * cellW;
    const y0 = row * cellH;
    const w = cellW;
    const h = cellH;

    ctx.fillStyle = spec.bg;
    ctx.fillRect(x0 + 2, y0 + 2, w - 4, h - 4);

    // Subtle architectural brushed gradient sheen
    const grad = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    grad.addColorStop(0, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.00)');
    grad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(x0 + 2, y0 + 2, w - 4, h - 4);

    // Top & bottom accent rules
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 + 7, y0 + 7, w - 14, h - 14);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Fit main title cleanly inside cell width
    let mainSize = spec.text.length <= 10 ? 36 : spec.text.length <= 24 ? 26 : 19;
    ctx.font = `700 ${mainSize}px "Helvetica Neue", Arial, sans-serif`;
    while (ctx.measureText(spec.text).width > w - 34 && mainSize > 12) {
      mainSize -= 1;
      ctx.font = `700 ${mainSize}px "Helvetica Neue", Arial, sans-serif`;
    }
    ctx.fillStyle = spec.fg;
    ctx.fillText(spec.text, x0 + w * 0.5, y0 + h * 0.42);

    ctx.fillStyle = spec.subFg;
    let subSize = 12;
    ctx.font = `600 ${subSize}px "Helvetica Neue", Arial, sans-serif`;
    while (ctx.measureText(spec.sub).width > w - 36 && subSize > 9) {
      subSize -= 1;
      ctx.font = `600 ${subSize}px "Helvetica Neue", Arial, sans-serif`;
    }
    ctx.fillText(spec.sub, x0 + w * 0.5, y0 + h * 0.74);
  });

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSignBatch() {
  const parts = [];
  const W = 1024, H = 512, cellW = 512, cellH = 64;

  function add(x, y, z, w, h, yaw, slotIndex, pitch = 0) {
    const col = slotIndex % 2;
    const row = Math.floor(slotIndex / 2);
    const pad = 4;
    const u0 = (col * cellW + pad) / W;
    const u1 = ((col + 1) * cellW - pad) / W;
    const yTop = row * cellH + pad;
    const yBot = (row + 1) * cellH - pad;
    const vTop = 1 - yTop / H;
    const vBot = 1 - yBot / H;

    const raw = new T.PlaneGeometry(w, h);
    const g = raw.toNonIndexed();
    raw.dispose();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const ou = uv.getX(i);
      const ov = uv.getY(i);
      uv.setXY(i, u0 + ou * (u1 - u0), vBot + ov * (vTop - vBot));
    }
    if (pitch) g.rotateX(pitch);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    parts.push(g);
  }

  function merge() {
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    return merged;
  }

  return { add, merge };
}

// ---------- Shared Architectural Motif Helpers ----------
function addWindowRow(op, em, frame, uStart, uEnd, count, yCenter, winW, winH, faceF, outwardSign, sillColor = COL.limestone) {
  const step = count > 1 ? (uEnd - uStart) / (count - 1) : 0;
  const tones = [COL.warmA, COL.warmB, COL.warmC];
  for (let i = 0; i < count; i++) {
    const u = count > 1 ? uStart + i * step : (uStart + uEnd) * 0.5;
    // Recessed dark frame & cool glass backing
    frame.box(op, winW + 0.24, winH + 0.24, 0.16, u, yCenter, faceF + outwardSign * 0.04, COL.charcoal, 2);
    frame.box(op, winW, winH, 0.08, u, yCenter, faceF + outwardSign * 0.09, COL.glassCool, 6);
    // Warm emissive interior glow pane
    frame.emBox(em, winW - 0.16, winH - 0.16, 0.04, u, yCenter, faceF + outwardSign * 0.14, tones[i % tones.length]);
    // Limestone sill
    if (sillColor) {
      frame.box(op, winW + 0.36, 0.16, 0.28, u, yCenter - winH * 0.5 - 0.12, faceF + outwardSign * 0.10, sillColor, 3);
    }
  }
}

function addSlidingHangarDoors(op, em, frame, uCenter, spanW, doorH, yBot, faceF, outwardSign, panels = 6, openSlot = -1) {
  const panelW = spanW / panels;
  // Continuous top steel door track beam + bottom steel track
  frame.box(op, spanW + 1.2, 0.45, 0.55, uCenter, yBot + doorH + 0.22, faceF + outwardSign * 0.22, COL.charcoal, 2);
  frame.box(op, spanW + 0.8, 0.08, 0.35, uCenter, yBot + 0.04, faceF + outwardSign * 0.14, COL.steelDark, 0);

  for (let i = 0; i < panels; i++) {
    const pu = uCenter - spanW * 0.5 + (i + 0.5) * panelW;
    if (i === openSlot) {
      // Recessed warm illuminated hangar interior bay!
      const recessD = 3.6;
      frame.box(op, panelW - 0.15, doorH - 0.1, 0.25, pu, yBot + doorH * 0.5, faceF - outwardSign * recessD, '#3a342c', 4);
      frame.box(op, 0.25, doorH, recessD, pu - panelW * 0.48, yBot + doorH * 0.5, faceF - outwardSign * (recessD * 0.5), '#46413b', 4);
      frame.box(op, 0.25, doorH, recessD, pu + panelW * 0.48, yBot + doorH * 0.5, faceF - outwardSign * (recessD * 0.5), '#46413b', 4);
      // Warm golden interior shop illumination & high-bay ceiling light fixtures
      frame.emBox(em, panelW - 0.6, doorH * 0.72, 0.08, pu, yBot + doorH * 0.48, faceF - outwardSign * (recessD - 0.22), COL.hangarGlow);
      frame.emBox(em, panelW * 0.78, 0.22, 0.55, pu, yBot + doorH - 0.35, faceF - outwardSign * 1.4, COL.soffitGlow);
      // Partially slid-open leaf edge peeking out on the left
      frame.box(op, panelW * 0.24, doorH - 0.12, 0.22, pu - panelW * 0.36, yBot + doorH * 0.5, faceF + outwardSign * 0.18, '#535c66', 0);
      continue;
    }
    const stagger = (i % 2) * 0.14;
    const pz = faceF + outwardSign * (0.06 + stagger);
    // Steel leaf body
    frame.box(op, panelW - 0.10, doorH - 0.08, 0.16, pu, yBot + doorH * 0.5, pz, i % 2 === 0 ? '#5c656f' : '#525b65', 0);
    // Horizontal steel transom rail + multi-pane upper industrial clerestory glass band
    frame.box(op, panelW - 0.06, 0.18, 0.22, pu, yBot + doorH * 0.66, pz + outwardSign * 0.04, COL.charcoal, 2);
    frame.box(op, panelW - 0.45, doorH * 0.24, 0.08, pu, yBot + doorH * 0.81, pz + outwardSign * 0.08, COL.glassCool, 6);
    if (i % 2 === 0) {
      frame.emBox(em, panelW - 0.65, doorH * 0.18, 0.04, pu, yBot + doorH * 0.81, pz + outwardSign * 0.12, COL.warmC);
    }
    // Vertical steel stile dividers
    frame.box(op, 0.14, doorH, 0.22, pu - panelW * 0.5 + 0.07, yBot + doorH * 0.5, pz + outwardSign * 0.04, COL.charcoal, 2);
  }
}

function addRampDownlights(em, frame, uStart, uEnd, count, yPos, faceF, outwardSign) {
  const step = count > 1 ? (uEnd - uStart) / (count - 1) : 0;
  for (let i = 0; i < count; i++) {
    const u = count > 1 ? uStart + i * step : (uStart + uEnd) * 0.5;
    frame.emBox(em, 0.72, 0.14, 0.26, u, yPos, faceF + outwardSign * 0.24, COL.soffitGlow);
  }
}

// ---------- 1. Niswonger Aviation Technology Building (256667242) ----------
function buildNiswonger(op, em, signs, world) {
  const pts = OSM_FOOTPRINTS[256667242];
  const b = polyBounds(pts);
  const y0 = localGroundY(world, b.cx, b.cz);

  // Main warm Purdue red brick volume + Indiana limestone plinth + brushed-silver upper clerestory fascia
  op.extrudePoly(pts, y0 - 0.6, 1.95, COL.limestone, 3);
  op.extrudePoly(pts, y0 + 1.35, 8.15, COL.brick, 1);
  op.extrudePoly(pts, y0 + 5.15, 0.42, COL.limestoneTrim, 3, 1.006);
  op.extrudePoly(pts, y0 + 9.5, 2.0, COL.steelLight, 0, 1.005);
  op.extrudePoly(pts, y0 + 11.45, 0.35, COL.charcoal, 2, 1.008);

  // Inset rooftop mechanical penthouse & curved solar/ventilation screens
  op.boxBase(22, 1.4, 14, -1324, y0 + 11.5, 1344, COL.steelMid, 0);
  op.boxBase(12, 1.2, 10, -1318, y0 + 11.5, 1368, COL.steelMid, 0);

  // Limestone pilasters along East facade (x = -1295.4, z = 1316..1351) & South-East (x = -1298.6, z = 1353..1386)
  for (let z = 1317; z <= 1350; z += 6.4) {
    op.boxBase(0.65, 9.6, 0.85, -1295.4, y0, z, COL.limestone, 3);
  }
  for (let z = 1355; z <= 1385; z += 6.2) {
    op.boxBase(0.65, 9.6, 0.85, -1298.6, y0, z, COL.limestone, 3);
  }
  // West academic wing pilasters (x = -1341.4, z = 1354..1382)
  for (let z = 1355; z <= 1381; z += 6.4) {
    op.boxBase(0.65, 9.6, 0.85, -1341.5, y0, z, COL.limestone, 3);
  }

  // Dramatic double-height projecting glass atrium entrance facing Aviation Dr (North, z ~ 1315.7)
  const atrCx = -1326.5, atrZ = 1313.6;
  op.boxBase(20.0, 9.6, 3.6, atrCx, y0 - 0.5, atrZ, COL.charcoal, 2);
  op.boxBase(19.2, 8.9, 3.7, atrCx, y0 + 0.25, atrZ - 0.05, COL.glassModern, 6);
  // Crisp vertical & horizontal aluminum curtain-wall mullions across the double-height atrium
  for (let dx = -8.8; dx <= 8.9; dx += 2.2) {
    op.boxBase(0.16, 9.3, 0.26, atrCx + dx, y0 + 0.1, atrZ - 1.92, COL.steelLight, 0);
  }
  for (const hy of [3.2, 6.2, 9.1]) {
    op.box(19.6, 0.18, 0.26, atrCx, y0 + hy, atrZ - 1.92, COL.steelLight, 0);
  }
  // Glowing double-height atrium lobby interior glass panes
  for (let i = 0; i < 6; i++) {
    const px = atrCx - 7.5 + i * 3.0;
    em.box(2.5, 3.4, 0.06, px, y0 + 2.1, atrZ - 1.96, i % 2 === 0 ? COL.warmB : COL.warmA);
    em.box(2.5, 2.7, 0.06, px, y0 + 7.5, atrZ - 1.96, i % 2 === 1 ? COL.warmB : COL.warmC);
  }
  // Overhanging steel entrance canopy projecting toward Aviation Dr
  op.box(22.8, 0.45, 5.4, atrCx, y0 + 4.45, atrZ - 3.6, COL.charcoal, 2);
  op.box(22.4, 0.10, 5.0, atrCx, y0 + 4.20, atrZ - 3.6, COL.soffit, 0);
  // Limestone & steel canopy support piers
  for (const sx of [-9.4, -3.2, 3.2, 9.4]) {
    op.boxBase(0.65, 1.35, 0.65, atrCx + sx, y0 - 0.4, atrZ - 5.6, COL.limestone, 3);
    op.cyl(0.16, 0.16, 3.2, 8, atrCx + sx, y0 + 2.8, atrZ - 5.6, COL.charcoal, 2);
    em.box(1.1, 0.08, 0.45, atrCx + sx, y0 + 4.13, atrZ - 4.0, COL.soffitGlow);
  }
  // Crisp NISWONGER AVIATION TECHNOLOGY BUILDING signage on north canopy & upper parapet
  signs.add(atrCx, y0 + 4.95, atrZ - 6.36, 15.8, 1.65, Math.PI, SIGN_SLOT.NISWONGER);
  signs.add(atrCx, y0 + 10.5, 1315.4, 16.5, 1.75, Math.PI, SIGN_SLOT.NISWONGER);

  // Classroom ribbon windows along East & West facades (Floors 1 & 2)
  const eastFrame = makeFrame(-1295.4, 1333.5, 0, -1); // +u = North, +f = East (+X)
  addWindowRow(op, em, eastFrame, -14, 14, 7, y0 + 2.8, 3.1, 1.9, 0.02, 1);
  addWindowRow(op, em, eastFrame, -14, 14, 7, y0 + 7.2, 3.1, 2.0, 0.02, 1);

  const seEastFrame = makeFrame(-1298.6, 1369.5, 0, -1);
  addWindowRow(op, em, seEastFrame, -13, 13, 6, y0 + 2.8, 3.0, 1.9, 0.02, 1);
  addWindowRow(op, em, seEastFrame, -13, 13, 6, y0 + 7.2, 3.0, 2.0, 0.02, 1);

  const westFrame = makeFrame(-1341.4, 1368.0, 0, 1); // +u = South, +f = West (-X)
  addWindowRow(op, em, westFrame, -11, 11, 5, y0 + 2.8, 3.0, 1.9, 0.02, 1);
  addWindowRow(op, em, westFrame, -11, 11, 5, y0 + 7.2, 3.0, 2.0, 0.02, 1);

  // Airside South flight-ops hangar bay doors facing the apron (z = 1384..1387.6)
  const southFrame = makeFrame(-1320.0, 1385.5, 1, 0);
  addSlidingHangarDoors(op, em, southFrame, -1.5, 34.0, 5.4, y0, 0.25, 1, 4, -1);
  addWindowRow(op, em, southFrame, -16, 15, 6, y0 + 7.6, 3.6, 1.8, 0.2, 1);
  addRampDownlights(em, southFrame, -17, 16, 6, y0 + 6.0, 0.35, 1);
}

// ---------- 2. Historic Hangar 1 — 1935 Amelia Earhart Hangar (301915052 + Annex 301915053) ----------
function buildHangar1(op, em, signs, world) {
  const pts = OSM_FOOTPRINTS[301915052];
  const b = polyBounds(pts);
  const y0 = localGroundY(world, b.cx, b.cz);

  // Edge 1 runs [-1292.3, 1373.3] -> [-1213.4, 1372.0] (78.9m East-ish, -0.9 deg)
  const frame = makeFrame(b.cx, b.cz, 78.9, -1.3); // +u = East, +f = South (onto ramp)
  const W = 78.8, D = 38.7, springH = 9.2, archRise = 5.3; // Total height 14.5m!

  // Lower Purdue red brick perimeter walls + Indiana limestone plinth
  frame.boxBase(op, W, 1.5, D, 0, y0 - 0.6, 0, COL.limestone, 3);
  frame.boxBase(op, W, springH - 0.9, D, 0, y0 + 0.9, 0, COL.brickDark, 1);
  // Limestone cornice belt wrapping east/west/north walls
  frame.box(op, W + 0.5, 0.42, D + 0.5, 0, y0 + springH - 0.15, 0, COL.limestone, 3);

  // 4 Iconic Stepped Art-Deco Purdue Red-Brick Corner Pylons with limestone flutes & caps
  for (const su of [-1, 1]) {
    for (const sf of [-1, 1]) {
      const pu = su * (W * 0.5 - 1.4);
      const pf = sf * (D * 0.5 - 1.4);
      frame.boxBase(op, 4.4, 11.4, 4.4, pu, y0 - 0.5, pf, COL.brick, 1);
      frame.boxBase(op, 3.2, 1.35, 3.2, pu, y0 + 10.9, pf, COL.brickWarm, 1);
      // Stepped Indiana limestone Art-Deco caps & corner trim bands
      frame.box(op, 4.75, 0.36, 4.75, pu, y0 + 10.95, pf, COL.limestoneLight, 3);
      frame.box(op, 3.55, 0.32, 3.55, pu, y0 + 12.35, pf, COL.limestoneLight, 3);
      // Vertical Art-Deco limestone flute ribs on outer faces
      frame.boxBase(op, 0.36, 10.6, 0.25, pu, y0 + 0.3, pf + sf * 2.22, COL.limestone, 3);
      frame.boxBase(op, 0.25, 10.6, 0.36, pu + su * 2.22, y0 + 0.3, pf, COL.limestone, 3);
    }
  }

  // Broad 8-segment curved corrugated steel barrel-vault roof arching across the 71m hangar bay (rising to 14.5m!)
  op.barrelVault(71.5, D + 0.8, archRise, 8, b.cx, y0 + springH, b.cz, frame.yaw, COL.steelLight, 0, COL.steelRib, 7);

  // Curved upper steel-framed clerestory transom lunette recessed just beneath the south & north arches
  frame.box(op, 52.0, 2.2, 0.35, 0, y0 + springH + 1.5, D * 0.5 + 0.12, COL.glassCool, 6);
  frame.box(op, 52.0, 2.2, 0.35, 0, y0 + springH + 1.5, -D * 0.5 - 0.12, COL.glassCool, 6);
  for (let u = -24; u <= 20; u += 4.0) {
    frame.box(op, 0.18, 2.3, 0.42, u, y0 + springH + 1.5, D * 0.5 + 0.16, COL.charcoal, 2);
    const [wx, wz] = frame.toWorld(u + 2.0, D * 0.5 + 0.22);
    em.box(2.8, 1.4, 0.05, wx, y0 + springH + 1.4, wz, COL.warmC, frame.yaw);
  }
  frame.box(op, 0.18, 2.3, 0.42, 24, y0 + springH + 1.5, D * 0.5 + 0.16, COL.charcoal, 2);

  // Huge Multi-Pane Sliding Industrial Steel/Glass Hangar Doors facing south onto the ramp (slot 4 partially OPEN!)
  addSlidingHangarDoors(op, em, frame, 0, 62.0, 7.8, y0, D * 0.5, 1, 8, 4);
  addRampDownlights(em, frame, -29, 29, 9, y0 + 8.6, D * 0.5 + 0.3, 1);

  // North facade vintage industrial steel sash windows along Aviation Dr
  addWindowRow(op, em, frame, -30, 30, 10, y0 + 4.8, 4.0, 2.8, -D * 0.5, -1);

  // Crisp PURDUE UNIVERSITY AIRPORT · HANGAR 1 signage on South ramp fascia & North fascia
  frame.sign(signs, 24.0, 2.2, 0, y0 + 8.85, D * 0.5 + 0.55, SIGN_SLOT.HANGAR_1, 0);
  frame.sign(signs, 22.0, 2.1, 0, y0 + 8.5, -D * 0.5 - 0.38, SIGN_SLOT.HANGAR_1, Math.PI);

  // Hangar 1 South-West Brick Operations Annex (301915053)
  const annPts = OSM_FOOTPRINTS[301915053];
  const ab = polyBounds(annPts);
  const ay0 = localGroundY(world, ab.cx, ab.cz);
  op.extrudePoly(annPts, ay0 - 0.5, 1.2, COL.limestone, 3);
  op.extrudePoly(annPts, ay0 + 0.7, 5.9, COL.brick, 1);
  op.extrudePoly(annPts, ay0 + 6.6, 0.35, COL.limestoneTrim, 3, 1.015);
  const annFrame = makeFrame(ab.cx, ab.cz, 21.5, -0.7);
  addWindowRow(op, em, annFrame, -7.5, 7.5, 4, ay0 + 3.6, 2.4, 1.7, 6.55, 1);
}

// ---------- 3. Brand-New 2025 Amelia Earhart Terminal + Historic Main Terminal + Monument ----------
function buildTerminals(op, em, signs, world) {
  // === 3A. Brand-New 2025 Amelia Earhart Terminal (x=-1552..-1492, z=1342..1384, h=7.2m) ===
  const aCx = -1522.0, aCz = 1363.0;
  const aW = 60.0, aD = 42.0, aH = 7.2;
  const y0 = localGroundY(world, aCx, aCz);
  const aFrame = makeFrame(aCx, aCz, 1, 0); // +u = East, +f = South (airside jet ramp)

  // Concrete terminal plinth apron + curb walkway
  aFrame.boxBase(op, aW + 7.5, 0.85, aD + 7.5, 0, y0 - 0.65, 0, COL.concreteLight, 4);

  // East & West side accent wings in warm Purdue red brick & pale Indiana limestone vertical panels
  for (const side of [-1, 1]) {
    aFrame.boxBase(op, 9.2, aH - 0.5, aD - 1.2, side * (aW * 0.5 - 4.6), y0, 0, COL.brickWarm, 1);
    aFrame.boxBase(op, 9.5, 1.25, aD - 0.8, side * (aW * 0.5 - 4.6), y0, 0, COL.limestoneLight, 3);
    // Pale Indiana limestone accent fins on north/south wing corners
    for (const fSign of [-1, 1]) {
      aFrame.boxBase(op, 4.2, aH - 0.45, 0.55, side * (aW * 0.5 - 2.3), y0, fSign * (aD * 0.5 - 0.4), COL.limestoneLight, 3);
    }
    // Side clerestory slit windows
    aFrame.box(op, 0.25, 2.2, 24.0, side * (aW * 0.5 + 0.05), y0 + 4.4, 0, COL.glassModern, 6);
    aFrame.emBox(em, 0.08, 1.7, 22.5, side * (aW * 0.5 + 0.14), y0 + 4.4, 0, COL.warmA);
  }

  // Central concourse interior core (set back behind sweeping floor-to-ceiling glass curtain walls)
  aFrame.boxBase(op, 41.8, aH - 0.5, aD - 2.2, 0, y0, 0, '#2e343c', 4);

  // Sweeping floor-to-ceiling warm-lit glass curtain walls (South Airside + North Arrival Lobby)
  for (const fSign of [-1, 1]) {
    const wallF = fSign * (aD * 0.5 - 0.5);
    const glassW = fSign > 0 ? 44.0 : 40.0;
    // Cool reflective glass curtain backing
    aFrame.boxBase(op, glassW, 6.2, 0.24, 0, y0 + 0.2, wallF, COL.glassModern, 6);
    // Warm golden terminal interior glow panels spanning the concourse
    const bays = 14;
    const bayW = glassW / bays;
    const tones = [COL.warmB, COL.warmA, COL.warmB, COL.warmC];
    for (let i = 0; i < bays; i++) {
      const bu = -glassW * 0.5 + (i + 0.5) * bayW;
      aFrame.emBox(em, bayW - 0.28, 5.4, 0.06, bu, y0 + 3.2, wallF + fSign * 0.14, tones[i % tones.length]);
    }
    // Crisp dark charcoal anodized vertical curtain-wall mullions + transom bars
    for (let i = 0; i <= bays; i++) {
      const mu = -glassW * 0.5 + i * bayW;
      aFrame.boxBase(op, 0.16, 6.4, 0.34, mu, y0 + 0.15, wallF + fSign * 0.08, COL.charcoal, 2);
    }
    aFrame.box(op, glassW + 0.4, 0.18, 0.34, 0, y0 + 3.4, wallF + fSign * 0.08, COL.charcoal, 2);
  }

  // Cantilevered Wing-Like Overhanging Roof Canopy (+3.5m overhang North, South, East & West!)
  const roofW = aW + 7.2; // 67.2m
  const roofD = aD + 7.2; // 49.2m (+3.6m overhang each side!)
  aFrame.box(op, roofW, 0.55, roofD, 0, y0 + aH - 0.15, 0, COL.charcoal, 2);
  aFrame.box(op, roofW - 0.6, 0.14, roofD - 0.6, 0, y0 + aH - 0.48, 0, COL.soffit, 0);
  // Sleek silver metallic trim nose edge along the overhanging wing eaves
  aFrame.box(op, roofW + 0.15, 0.16, 0.22, 0, y0 + aH + 0.08, -roofD * 0.5, COL.steelLight, 0);
  aFrame.box(op, roofW + 0.15, 0.16, 0.22, 0, y0 + aH + 0.08, roofD * 0.5, COL.steelLight, 0);
  // Subtle raised clerestory roof monitor over central concourse
  aFrame.boxBase(op, 38.0, 1.15, 16.0, 0, y0 + aH + 0.1, 0, COL.charcoal, 2);
  aFrame.box(op, 36.4, 0.72, 16.25, 0, y0 + aH + 0.62, 0, COL.glassModern, 6);
  aFrame.emBox(em, 35.0, 0.52, 16.34, 0, y0 + aH + 0.62, 0, COL.warmB);

  // Architecturally Exposed Dark Charcoal Structural Steel Columns along North & South overhangs
  for (let u = -28.0; u <= 28.1; u += 7.0) {
    for (const fSign of [-1, 1]) {
      const colF = fSign * (aD * 0.5 + 2.8);
      aFrame.cyl(op, 0.22, 0.24, aH - 0.3, 8, u, y0 + (aH - 0.3) * 0.5, colF, COL.charcoal, 2);
      // Limestone column base plinth
      aFrame.boxBase(op, 0.72, 0.45, 0.72, u, y0 + 0.1, colF, COL.limestone, 3);
      // Recessed warm soffit downlights under the overhanging eaves
      aFrame.emBox(em, 0.9, 0.06, 0.9, u, y0 + aH - 0.56, fSign * (aD * 0.5 + 1.8), COL.soffitGlow);
    }
  }

  // North Passenger Drop-Off Curbside Canopy extending out toward Aviation Dr (z = 1334..1342)
  const dropF = -(aD * 0.5 + 4.8);
  aFrame.box(op, 28.0, 0.38, 6.2, 0, y0 + 4.35, dropF, COL.charcoal, 2);
  aFrame.box(op, 27.4, 0.09, 5.8, 0, y0 + 4.12, dropF, COL.soffit, 0);
  for (let u = -12; u <= 12.1; u += 6.0) {
    aFrame.cyl(op, 0.18, 0.20, 4.3, 8, u, y0 + 2.15, dropF - 2.3, COL.charcoal, 2);
    aFrame.emBox(em, 1.2, 0.06, 0.5, u, y0 + 4.06, dropF, COL.soffitGlow);
  }
  // Sliding glass entry vestibule box on north facade
  aFrame.boxBase(op, 8.6, 3.6, 2.2, 0, y0 + 0.15, -(aD * 0.5 + 0.7), COL.charcoal, 2);
  aFrame.emBox(em, 7.2, 2.9, 0.08, 0, y0 + 1.75, -(aD * 0.5 + 1.85), COL.warmB);

  // Crisp AMELIA EARHART TERMINAL & PURDUE UNIVERSITY AIRPORT · LAF signage (North & South)
  aFrame.sign(signs, 15.5, 1.55, 0, y0 + 4.95, dropF - 3.16, SIGN_SLOT.AMELIA_EARHART, Math.PI);
  aFrame.sign(signs, 17.5, 1.65, 0, y0 + aH + 0.12, -roofD * 0.5 - 0.18, SIGN_SLOT.PURDUE_AIRPORT, Math.PI);
  aFrame.sign(signs, 16.0, 1.55, -11.0, y0 + aH + 0.05, roofD * 0.5 + 0.18, SIGN_SLOT.AMELIA_EARHART, 0);
  aFrame.sign(signs, 16.0, 1.55, 11.0, y0 + aH + 0.05, roofD * 0.5 + 0.18, SIGN_SLOT.PURDUE_AIRPORT, 0);

  // === Aviation Dr Stone Entrance Monument Sign (x = -1522, z = 1314) ===
  const mX = -1522.0, mZ = 1314.0;
  const my0 = localGroundY(world, mX, mZ);
  op.boxBase(7.6, 1.0, 1.35, mX, my0 - 0.45, mZ, COL.brick, 1);
  op.boxBase(6.8, 2.2, 0.85, mX, my0 + 0.55, mZ, COL.limestoneLight, 3);
  op.box(7.8, 0.24, 1.45, mX, my0 + 2.85, mZ, COL.limestone, 3);
  for (const sx of [-3.4, 3.4]) {
    op.boxBase(0.95, 3.1, 1.25, mX + sx, my0 - 0.4, mZ, COL.brickWarm, 1);
    op.box(1.12, 0.22, 1.42, mX + sx, my0 + 2.8, mZ, COL.limestoneLight, 3);
  }
  // Double-sided signage & warm monument uplight wash
  signs.add(mX, my0 + 2.05, mZ - 0.45, 5.4, 0.82, Math.PI, SIGN_SLOT.AMELIA_EARHART);
  signs.add(mX, my0 + 1.15, mZ - 0.45, 5.4, 0.72, Math.PI, SIGN_SLOT.PURDUE_AIRPORT);
  signs.add(mX, my0 + 2.05, mZ + 0.45, 5.4, 0.82, 0, SIGN_SLOT.AMELIA_EARHART);
  signs.add(mX, my0 + 1.15, mZ + 0.45, 5.4, 0.72, 0, SIGN_SLOT.PURDUE_AIRPORT);
  em.box(5.2, 0.10, 0.14, mX, my0 + 0.62, mZ - 0.54, COL.soffitGlow);
  em.box(5.2, 0.10, 0.14, mX, my0 + 0.62, mZ + 0.54, COL.soffitGlow);

  // === 3B. Historic Main Terminal Building (301915050, x=-1486.9..-1423.7, z=1341.1..1391.2, h=9.5m) ===
  const tPts = OSM_FOOTPRINTS[301915050];
  const tb = polyBounds(tPts);
  const ty0 = localGroundY(world, tb.cx, tb.cz);
  const tFrame = makeFrame(tb.cx, tb.cz, 1, 0);

  // 2-story warm Purdue red brick + Indiana limestone base, belt course & parapet
  tFrame.boxBase(op, tb.w, 1.5, tb.d, 0, ty0 - 0.6, 0, COL.limestone, 3);
  tFrame.boxBase(op, tb.w, 8.1, tb.d, 0, ty0 + 0.9, 0, COL.brick, 1);
  tFrame.box(op, tb.w + 0.5, 0.42, tb.d + 0.5, 0, ty0 + 4.75, 0, COL.limestone, 3);
  tFrame.box(op, tb.w + 0.6, 0.55, tb.d + 0.6, 0, ty0 + 9.25, 0, COL.limestoneLight, 3);
  tFrame.boxBase(op, 28.0, 1.1, 18.0, 0, ty0 + 9.5, -4.0, COL.steelMid, 0); // inset HVAC screen

  // Limestone pilasters along North & South walls
  for (let u = -28; u <= 28.1; u += 7.0) {
    tFrame.boxBase(op, 0.65, 9.2, 0.45, u, ty0, -tb.d * 0.5, COL.limestone, 3);
    tFrame.boxBase(op, 0.65, 4.6, 0.45, u, ty0, tb.d * 0.5, COL.limestone, 3);
  }

  // Airside South wrap-around 2nd-floor observation gallery windows + cantilevered brow
  tFrame.box(op, tb.w + 2.4, 0.36, 3.2, 0, ty0 + 4.75, tb.d * 0.5 + 1.1, COL.concreteLight, 4); // viewing deck slab
  tFrame.box(op, tb.w + 2.4, 0.28, 2.2, 0, ty0 + 8.65, tb.d * 0.5 + 0.65, COL.limestoneLight, 3); // upper brow
  tFrame.box(op, tb.w - 2.0, 3.1, 0.26, 0, ty0 + 6.75, tb.d * 0.5 + 0.12, COL.glassModern, 6);
  for (let i = 0; i < 12; i++) {
    const bu = -27.5 + i * 5.0;
    tFrame.emBox(em, 4.3, 2.45, 0.06, bu, ty0 + 6.75, tb.d * 0.5 + 0.26, i % 2 === 0 ? COL.warmA : COL.warmB);
    tFrame.box(op, 0.16, 3.2, 0.32, bu - 2.5, ty0 + 6.75, tb.d * 0.5 + 0.18, COL.charcoal, 2);
  }
  // Wrap-around observation glass onto East & West south corners
  for (const side of [-1, 1]) {
    tFrame.box(op, 0.25, 3.1, 16.0, side * (tb.w * 0.5 + 0.12), ty0 + 6.75, tb.d * 0.5 - 8.5, COL.glassModern, 6);
    tFrame.emBox(em, 0.06, 2.45, 14.5, side * (tb.w * 0.5 + 0.26), ty0 + 6.75, tb.d * 0.5 - 8.5, COL.warmA);
  }

  // Ground-floor airside & landside windows
  addWindowRow(op, em, tFrame, -25, 25, 8, ty0 + 2.6, 3.8, 2.1, tb.d * 0.5, 1);
  addWindowRow(op, em, tFrame, -25, 25, 8, ty0 + 2.6, 3.8, 2.1, -tb.d * 0.5, -1);
  addWindowRow(op, em, tFrame, -25, 25, 8, ty0 + 6.8, 3.8, 2.1, -tb.d * 0.5, -1);

  // North entrance limestone portico
  tFrame.box(op, 15.0, 0.55, 4.2, 0, ty0 + 4.35, -tb.d * 0.5 - 2.0, COL.limestoneLight, 3);
  for (const cu of [-6.4, -2.2, 2.2, 6.4]) {
    tFrame.cyl(op, 0.28, 0.32, 4.2, 8, cu, ty0 + 2.1, -tb.d * 0.5 - 3.6, COL.limestone, 3);
  }
  addRampDownlights(em, tFrame, -24, 24, 7, ty0 + 4.45, tb.d * 0.5 + 1.4, 1);

  // Historic Main Terminal PURDUE UNIVERSITY AIRPORT · LAF signage
  tFrame.sign(signs, 16.5, 1.55, 0, ty0 + 5.15, -tb.d * 0.5 - 4.16, SIGN_SLOT.PURDUE_AIRPORT, Math.PI);
  tFrame.sign(signs, 18.0, 1.65, 0, ty0 + 9.15, tb.d * 0.5 + 1.82, SIGN_SLOT.PURDUE_AIRPORT, 0);

  // === 3C. North Utility / Airport Service Strip (301915049, z=1322.3..1333.3) ===
  const uPts = OSM_FOOTPRINTS[301915049];
  const ub = polyBounds(uPts);
  const uy0 = localGroundY(world, ub.cx, ub.cz);
  op.extrudePoly(uPts, uy0 - 0.5, 4.8, COL.steelLight, 0);
  op.extrudePoly(uPts, uy0 + 4.2, 0.35, COL.charcoal, 2, 1.01);
}

// ---------- 4. KLAF FAA Air Traffic Control Tower (301915047, h = 27.5m + Rotating Beacon!) ----------
function buildControlTower(op, em, world) {
  const pts = OSM_FOOTPRINTS[301915047];
  const b = polyBounds(pts);
  const y0 = localGroundY(world, b.cx, b.cz);

  // 2-story tan brick & precast concrete TRACON / base block on exact OSM footprint
  op.extrudePoly(pts, y0 - 0.6, 1.35, COL.concreteDark, 4);
  op.extrudePoly(pts, y0 + 0.75, 6.25, COL.brickTan, 1);
  op.extrudePoly(pts, y0 + 3.85, 0.32, COL.concreteLight, 4, 1.012);
  op.extrudePoly(pts, y0 + 6.95, 0.45, COL.concreteLight, 4, 1.018);

  // Base TRACON ribbon windows (aligned along SE runway-facing edge 1)
  const baseFrame = makeFrame(b.cx, b.cz, 0.707, 0.707);
  addWindowRow(op, em, baseFrame, -4.5, 4.5, 3, y0 + 5.2, 2.2, 1.3, 6.4, 1, COL.concreteLight);
  addWindowRow(op, em, baseFrame, -4.5, 4.5, 3, y0 + 2.3, 2.2, 1.2, -6.2, -1, COL.concreteLight);

  // Tower shaft center inside polygon
  const tx = -1661.2, tz = 1534.0;

  // Slender tapered octagonal cream/light-grey concrete tower shaft (7.0m .. 22.5m)
  const shaftH = 15.5;
  op.cyl(2.65, 3.35, shaftH, 8, tx, y0 + 7.0 + shaftH * 0.5, tz, COL.concreteLight, 4, Math.PI / 8);

  // Architectural concrete reveal rings along the shaft + vertical elevator/stairwell spine
  for (const ry of [10.5, 14.0, 17.5, 21.0]) {
    const t = (ry - 7.0) / shaftH;
    const rad = 3.35 + (2.65 - 3.35) * t + 0.14;
    op.cyl(rad, rad, 0.28, 8, tx, y0 + ry, tz, COL.concreteDark, 4, Math.PI / 8);
  }
  // Vertical stairwell slit windows on NE & SW faces of shaft
  for (const sy of [11.8, 15.3, 18.8]) {
    em.box(0.45, 1.5, 0.12, tx + 2.1, y0 + sy, tz - 2.1, COL.warmB, Math.PI / 4);
    em.box(0.45, 1.5, 0.12, tx - 2.1, y0 + sy, tz + 2.1, COL.warmB, Math.PI / 4);
  }

  // Overhanging octagonal steel catwalk (y = 22.0m .. 22.5m) + underside radial support gussets
  op.cyl(4.65, 4.55, 0.42, 8, tx, y0 + 22.25, tz, COL.steelDark, 0, Math.PI / 8);
  op.cyl(4.78, 4.78, 0.14, 8, tx, y0 + 22.48, tz, COL.charcoal, 2, Math.PI / 8);

  // 8 radial steel gusset brackets & perimeter safety railing stanchions + top/mid rails
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const nextA = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
    const ca = Math.cos(a), sa = Math.sin(a);
    // Underside steel bracket
    op.box(0.22, 1.25, 1.85, tx + ca * 3.35, y0 + 21.5, tz + sa * 3.35, COL.steelDark, 0, -a + Math.PI / 2, 0.45);
    // Perimeter safety railing corner stanchion post
    const rRail = 4.48;
    op.cyl(0.06, 0.06, 1.15, 6, tx + ca * rRail, y0 + 23.08, tz + sa * rRail, COL.steelLight, 0);
    // Top & mid handrail segments spanning to next corner
    const x1 = tx + ca * rRail, z1 = tz + sa * rRail;
    const x2 = tx + Math.cos(nextA) * rRail, z2 = tz + Math.sin(nextA) * rRail;
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    const segYaw = Math.atan2(-(z2 - z1), x2 - x1);
    op.box(segLen, 0.07, 0.07, (x1 + x2) * 0.5, y0 + 23.60, (z1 + z2) * 0.5, COL.steelLight, 0, segYaw);
    op.box(segLen, 0.06, 0.06, (x1 + x2) * 0.5, y0 + 23.05, (z1 + z2) * 0.5, COL.steelLight, 0, segYaw);
  }

  // Iconic canted-outward octagonal green-tinted FAA Control Cab (22.5m .. 26.0m)
  op.cyl(3.35, 3.25, 0.72, 8, tx, y0 + 22.86, tz, COL.charcoalTrim, 2, Math.PI / 8); // solid cab console apron
  // Outward-canted green-tinted reflective FAA glass (rBot 3.35 -> rTop 4.18!)
  op.cyl(4.18, 3.35, 2.82, 8, tx, y0 + 24.62, tz, COL.glassTower, 6, Math.PI / 8);
  // Softly glowing ATC interior radar consoles & control cab inner glass glow
  em.cyl(3.92, 3.12, 2.38, 8, tx, y0 + 24.55, tz, COL.cabGlow, Math.PI / 8);
  // 8 canted charcoal steel cab corner mullions
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rMid = 3.80;
    op.box(0.14, 2.95, 0.18, tx + Math.cos(a) * rMid, y0 + 24.62, tz + Math.sin(a) * rMid, COL.charcoal, 2, -a + Math.PI / 2, 0.27);
  }

  // Flat overhanging radar roof cap (26.0m .. 27.5m)
  op.cyl(4.85, 4.72, 0.58, 8, tx, y0 + 26.32, tz, COL.concreteLight, 4, Math.PI / 8);
  op.cyl(4.92, 4.92, 0.16, 8, tx, y0 + 26.64, tz, COL.charcoal, 2, Math.PI / 8);
  // Rooftop mechanical/radar penthouse cap up to 27.5m
  op.cyl(2.4, 2.55, 0.85, 8, tx, y0 + 27.08, tz, COL.steelMid, 0, Math.PI / 8);

  // Rooftop VHF communications & weather radar masts + glowing red FAA obstruction beacons
  op.cyl(0.08, 0.14, 3.8, 6, tx - 1.6, y0 + 28.5, tz - 1.1, COL.steelLight, 0);
  op.cyl(0.05, 0.08, 2.6, 6, tx + 1.8, y0 + 27.9, tz + 1.3, COL.steelLight, 0);
  op.cyl(0.45, 0.45, 0.75, 8, tx + 1.4, y0 + 27.1, tz - 1.4, '#e6e8ec', 0); // radome
  // Pedestal supporting the rotating civilian airport beacon
  op.cyl(0.28, 0.38, 1.15, 8, tx, y0 + 28.0, tz, COL.steelDark, 0);

  // Red FAA aviation obstruction lights on mast apex & cab roof perimeter
  em.sphere(0.22, tx - 1.6, y0 + 30.48, tz - 1.1, COL.obsRed);
  em.sphere(0.17, tx + 1.8, y0 + 29.25, tz + 1.3, COL.obsRed);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    em.sphere(0.14, tx + Math.cos(a) * 4.5, y0 + 26.82, tz + Math.sin(a) * 4.5, COL.obsRed);
  }

  return { beaconX: tx, beaconY: y0 + 28.85, beaconZ: tz };
}

// Single merged vertex-colored mesh for the rotating green-and-white civilian FAA airport beacon (1 draw call!)
function buildRotatingBeacon(bx, by, bz) {
  const parts = [];
  const tmpColor = new T.Color();

  function pushPart(rawGeo, colorHex) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    tmpColor.set(colorHex);
    const cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      cols[i * 3] = tmpColor.r;
      cols[i * 3 + 1] = tmpColor.g;
      cols[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    parts.push(g);
  }

  // Central dark metallic rotating drum housing
  const drum = new T.CylinderGeometry(0.42, 0.42, 0.72, 10);
  drum.rotateX(Math.PI / 2);
  pushPart(drum, '#2e353d');

  // Vertical yoke & pivot cap
  pushPart(new T.CylinderGeometry(0.14, 0.18, 0.48, 8).translate(0, -0.36, 0), '#4a525c');

  // Emerald-green civilian airport Fresnel lens (+Z) + subtle luminous beam cone
  const greenLens = new T.CylinderGeometry(0.34, 0.38, 0.24, 10);
  greenLens.rotateX(Math.PI / 2);
  greenLens.translate(0, 0, 0.42);
  pushPart(greenLens, '#24ff6a');

  const greenGlow = new T.ConeGeometry(0.55, 2.2, 8, 1, true);
  greenGlow.rotateX(-Math.PI / 2);
  greenGlow.translate(0, 0, 1.55);
  pushPart(greenGlow, '#42ff80');

  // Crisp aviation white Fresnel lens (-Z) + subtle luminous beam cone
  const whiteLens = new T.CylinderGeometry(0.38, 0.34, 0.24, 10);
  whiteLens.rotateX(Math.PI / 2);
  whiteLens.translate(0, 0, -0.42);
  pushPart(whiteLens, '#ffffff');

  const whiteGlow = new T.ConeGeometry(0.55, 2.2, 8, 1, true);
  whiteGlow.rotateX(Math.PI / 2);
  whiteGlow.translate(0, 0, -1.55);
  pushPart(whiteGlow, '#f6f8ff');

  const beaconGeo = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  const beaconMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const beaconMesh = new T.Mesh(beaconGeo, beaconMat);
  beaconMesh.name = 'KLAF Rotating Airport Beacon';

  const beaconGroup = new T.Group();
  beaconGroup.name = 'KLAF Airport Beacon Group';
  beaconGroup.position.set(bx, by, bz);
  beaconGroup.add(beaconMesh);

  return { beaconGroup, beaconGeo, beaconMat };
}

// ---------- 5. Airport Operations / ARFF Fire Station (301915051) ----------
function buildArffStation(op, em, signs, world) {
  const pts = OSM_FOOTPRINTS[301915051];
  const b = polyBounds(pts);
  const y0 = localGroundY(world, b.cx, b.cz);
  const frame = makeFrame(b.cx, b.cz, 33.7, -0.5);

  // Brick & precast concrete apparatus hall
  op.extrudePoly(pts, y0 - 0.5, 1.0, COL.concrete, 4);
  op.extrudePoly(pts, y0 + 0.5, 5.9, COL.brick, 1);
  op.extrudePoly(pts, y0 + 6.3, 0.55, COL.concreteLight, 4, 1.015);
  // Taller west hose/comms parapet wing
  frame.boxBase(op, 9.8, 7.6, 15.5, -11.8, y0 - 0.3, 0, COL.brickDark, 1);
  frame.box(op, 10.2, 0.42, 15.9, -11.8, y0 + 7.45, 0, COL.concreteLight, 4);

  // Crimson firehouse fascia header band along South apparatus bays
  const southF = 7.75;
  frame.box(op, 24.5, 0.85, 0.32, 4.0, y0 + 5.65, southF, COL.crimson, 0);

  // 3 Tall Crimson-Trimmed Overhead Apparatus Bay Doors facing south onto the ramp
  for (let i = 0; i < 3; i++) {
    const bu = -3.6 + i * 7.6;
    // Crimson door jamb surround
    frame.boxBase(op, 5.8, 4.95, 0.30, bu, y0, southF, COL.crimson, 0);
    // Sectional aluminum overhead door
    frame.boxBase(op, 5.1, 4.55, 0.22, bu, y0, southF + 0.08, COL.steelLight, 0);
    // Horizontal panel ribs
    for (const ry of [1.0, 2.0, 3.8]) {
      frame.box(op, 5.05, 0.08, 0.26, bu, y0 + ry, southF + 0.12, COL.steelDark, 0);
    }
    // Glazed mid-row vision window strip (warm lit bay interior)
    frame.box(op, 4.6, 0.72, 0.16, bu, y0 + 2.95, southF + 0.16, COL.glassCool, 6);
    frame.emBox(em, 4.3, 0.54, 0.05, bu, y0 + 2.95, southF + 0.24, COL.warmB);
    // Red/amber bay alert lights above each door
    frame.emBox(em, 0.32, 0.22, 0.22, bu - 2.3, y0 + 5.15, southF + 0.22, COL.obsRed);
    frame.emBox(em, 0.32, 0.22, 0.22, bu + 2.3, y0 + 5.15, southF + 0.22, COL.arffAmber);
  }

  // Crew quarters windows on West wing & North Aviation Dr facade
  addWindowRow(op, em, frame, -15, -9, 2, y0 + 2.8, 2.2, 1.5, southF, 1, COL.concreteLight);
  addWindowRow(op, em, frame, -5, 14, 4, y0 + 2.8, 2.4, 1.6, -4.5, -1, COL.concreteLight);

  // Crisp PURDUE AIRPORT FIRE · ARFF signs (South ramp & North street)
  frame.sign(signs, 14.5, 1.35, 4.0, y0 + 6.0, southF + 0.32, SIGN_SLOT.ARFF, 0);
  frame.sign(signs, 13.5, 1.30, 4.0, y0 + 5.3, -4.75, SIGN_SLOT.ARFF, Math.PI);
}

// ---------- 6. Hangars 4, 5, 6, 6W + Simulator Center + Purdue Aviation FBO + 6 T-Hangars ----------
function buildHangarsAndFbo(op, em, signs, world) {
  // === 6A. Hangar 4 (301915048 — huge arched-roof main maintenance hangar, angled -41.1 deg) ===
  {
    const pts = OSM_FOOTPRINTS[301915048];
    const b = polyBounds(pts);
    const y0 = localGroundY(world, b.cx, b.cz);
    // Edge 1: [-1635.1, 1510.2] -> [-1565.0, 1449.1] (dx=+70.1, dz=-61.1, len=93m)
    const frame = makeFrame(-1616.5, 1465.5, 70.1, -61.1); // +u = NE along ramp wall, +f = SE onto apron!
    const hW = 84.0, hD = 43.0, wallH = 8.8, archRise = 4.7; // total 13.5m!

    // Lower brick base + corrugated light-grey steel walls on exact footprint
    op.extrudePoly(pts, y0 - 0.6, 1.8, COL.brickDark, 1);
    op.extrudePoly(pts, y0 + 1.2, wallH - 1.2, COL.steelLight, 0);
    // Massive 8-segment barrel-vault steel roof arching across the 43m depth along the 84m hangar length
    // (Rotated 90 deg from frame.yaw so arch spans across local F depth, running along local U length!)
    op.barrelVault(hD + 0.8, hW, archRise, 8, -1616.5, y0 + wallH, 1465.5, frame.yaw + Math.PI / 2, COL.steelMid, 0, COL.steelRib, 8);

    // Massive sliding hangar doors along the SE ramp facade (facing apron +f)
    addSlidingHangarDoors(op, em, frame, 0, 72.0, 7.2, y0, hD * 0.5 + 0.2, 1, 8, 2);
    addRampDownlights(em, frame, -34, 34, 9, y0 + 8.1, hD * 0.5 + 0.4, 1);
    // NW shop clerestory windows
    addWindowRow(op, em, frame, -34, 34, 9, y0 + 5.5, 4.4, 1.8, -hD * 0.5 - 0.1, -1, COL.concreteDark);

    // Crisp HANGAR 4 signage facing the main apron & taxiways
    frame.sign(signs, 14.0, 1.9, 0, y0 + 8.35, hD * 0.5 + 0.68, SIGN_SLOT.HANGAR_4, 0);
  }

  // === 6B. Hangar 5 (301915759) ===
  {
    const pts = OSM_FOOTPRINTS[301915759];
    const b = polyBounds(pts);
    const y0 = localGroundY(world, b.cx, b.cz);
    const frame = makeFrame(b.cx, b.cz, 30.7, 4.8); // +u = East-SE, +f = South-SW (toward apron)
    op.extrudePoly(pts, y0 - 0.5, 1.2, COL.concreteDark, 4);
    op.extrudePoly(pts, y0 + 0.7, 7.6, COL.steelLight, 0);
    op.gableRoof(31.2, 36.6, 1.4, b.cx, y0 + 8.3, b.cz, frame.yaw, COL.steelMid, 0);
    addSlidingHangarDoors(op, em, frame, 0, 26.0, 6.4, y0, 18.2, 1, 4, -1);
    addRampDownlights(em, frame, -12, 12, 5, y0 + 7.3, 18.4, 1);
    frame.sign(signs, 10.5, 1.55, 0, y0 + 7.6, 18.65, SIGN_SLOT.HANGAR_5, 0);
  }

  // === 6C. Hangar 6 (301915758) & Hangar 6W (301915757) ===
  {
    const p6 = OSM_FOOTPRINTS[301915758];
    const b6 = polyBounds(p6);
    const y6 = localGroundY(world, b6.cx, b6.cz);
    const f6 = makeFrame(b6.cx, b6.cz, 35.9, 5.8);
    op.extrudePoly(p6, y6 - 0.5, 1.2, COL.concreteDark, 4);
    op.extrudePoly(p6, y6 + 0.7, 7.4, COL.steelLight, 0);
    op.gableRoof(36.5, 23.4, 1.3, b6.cx, y6 + 8.1, b6.cz, f6.yaw, COL.steelMid, 0);
    addSlidingHangarDoors(op, em, f6, 0, 30.0, 6.2, y6, 11.6, 1, 4, -1);
    addRampDownlights(em, f6, -13, 13, 5, y6 + 7.1, 11.8, 1);
    f6.sign(signs, 10.5, 1.55, 0, y6 + 7.4, 12.05, SIGN_SLOT.HANGAR_6, 0);

    const p6w = OSM_FOOTPRINTS[301915757];
    const b6w = polyBounds(p6w);
    const y6w = localGroundY(world, b6w.cx, b6w.cz);
    const f6w = makeFrame(-1748.5, 1324.5, 33.2, 5.5);
    op.extrudePoly(p6w, y6w - 0.5, 1.2, COL.brickDark, 1);
    op.extrudePoly(p6w, y6w + 0.7, 7.9, COL.steelLight, 0);
    op.extrudePoly(p6w, y6w + 8.5, 0.45, COL.charcoal, 2, 1.008);
    addSlidingHangarDoors(op, em, f6w, 0, 28.0, 6.4, y6w, 19.6, 1, 4, -1);
    addRampDownlights(em, f6w, -12, 12, 4, y6w + 7.4, 19.8, 1);
  }

  // === 6D. Holleman-Niswonger Simulator Center (301915243) ===
  {
    const pts = OSM_FOOTPRINTS[301915243];
    const b = polyBounds(pts);
    const y0 = localGroundY(world, b.cx, b.cz);
    const frame = makeFrame(b.cx, b.cz, 25.5, 4.4); // +u = East, +f = South
    op.extrudePoly(pts, y0 - 0.5, 1.1, COL.limestone, 3);
    op.extrudePoly(pts, y0 + 0.6, 7.8, COL.brick, 1);
    op.extrudePoly(pts, y0 + 8.35, 0.85, COL.charcoal, 2, 1.01);
    // Sleek dark-glass curtain wall along North Aviation Dr entry & East facade
    frame.boxBase(op, 16.0, 6.8, 0.35, 0, y0 + 0.8, -19.2, COL.glassModern, 6);
    for (let i = 0; i < 5; i++) {
      frame.emBox(em, 2.5, 2.4, 0.06, -6.0 + i * 3.0, y0 + 2.4, -19.42, COL.warmB);
      frame.emBox(em, 2.5, 2.2, 0.06, -6.0 + i * 3.0, y0 + 5.8, -19.42, COL.warmA);
    }
    // Modern north entrance steel canopy + sign
    frame.box(op, 12.5, 0.35, 3.6, 0, y0 + 3.85, -21.0, COL.charcoal, 2);
    frame.emBox(em, 10.5, 0.06, 0.45, 0, y0 + 3.64, -21.0, COL.soffitGlow);
    frame.sign(signs, 14.0, 1.35, 0, y0 + 8.65, -19.55, SIGN_SLOT.SIMULATOR, Math.PI);
  }

  // === 6E. Purdue Aviation LLC FBO (301915046) ===
  {
    const pts = OSM_FOOTPRINTS[301915046];
    const b = polyBounds(pts);
    const y0 = localGroundY(world, b.cx, b.cz);
    // Edge 1: [-1841.5, 1592.9] -> [-1767.9, 1603.1] (dx=+73.6, dz=+10.2, len=74.3m)
    const frame = makeFrame(-1803.0, 1577.5, 73.6, 10.2); // +u = East, +f = South (FBO apron)
    op.extrudePoly(pts, y0 - 0.6, 1.3, COL.limestone, 3);
    op.extrudePoly(pts, y0 + 0.7, 9.2, COL.steelLight, 0);
    op.extrudePoly(pts, y0 + 9.8, 0.72, '#1a2a3e', 2, 1.008); // signature Purdue Aviation navy fascia

    // East corporate FBO passenger lounge curtain wall & brick accent bay (cleanly east of hangar doors, clear of floodlight pole)
    frame.boxBase(op, 12.0, 5.4, 1.8, 39.0, y0, 19.6, COL.brickWarm, 1);
    frame.boxBase(op, 10.2, 4.2, 0.28, 39.0, y0 + 0.4, 20.55, COL.glassModern, 6);
    frame.emBox(em, 9.2, 3.4, 0.06, 39.0, y0 + 2.3, 20.72, COL.warmB);
    frame.box(op, 12.6, 0.34, 2.2, 39.0, y0 + 4.85, 21.1, '#1a2a3e', 2);
    frame.emBox(em, 10.0, 0.06, 0.40, 39.0, y0 + 4.66, 21.1, COL.soffitGlow);

    // Massive FBO corporate jet hangar doors facing south onto the FBO ramp
    addSlidingHangarDoors(op, em, frame, -2.0, 66.0, 7.6, y0, 20.6, 1, 8, 5);
    addRampDownlights(em, frame, -32, 32, 8, y0 + 8.5, 20.9, 1);

    // North Aviation Dr office ribbon windows
    addWindowRow(op, em, frame, -30, 26, 7, y0 + 3.2, 4.2, 1.9, -18.0, -1, COL.limestone);

    // Crisp PURDUE AVIATION FBO signage on BOTH South apron & North street facades
    frame.sign(signs, 18.0, 2.0, 0, y0 + 9.45, 21.15, SIGN_SLOT.PURDUE_AVIATION, 0);
    frame.sign(signs, 16.0, 1.85, -4, y0 + 8.8, -18.3, SIGN_SLOT.PURDUE_AVIATION, Math.PI);
  }

  // === 6F. West FBO Hangar (301915045) & Flight-Line Support (301915236) ===
  {
    const p45 = OSM_FOOTPRINTS[301915045];
    const b45 = polyBounds(p45);
    const y45 = localGroundY(world, b45.cx, b45.cz);
    const f45 = makeFrame(b45.cx, b45.cz, 39.4, -6.8);
    op.extrudePoly(p45, y45 - 0.5, 8.8, COL.steelMid, 0);
    op.extrudePoly(p45, y45 + 8.2, 0.5, COL.charcoal, 2, 1.008);
    addSlidingHangarDoors(op, em, f45, 0, 32.0, 6.6, y45, 19.2, 1, 4, -1);

    const p36 = OSM_FOOTPRINTS[301915236];
    const b36 = polyBounds(p36);
    const y36 = localGroundY(world, b36.cx, b36.cz);
    op.extrudePoly(p36, y36 - 0.5, 6.2, COL.steelLight, 0);
    op.extrudePoly(p36, y36 + 5.7, 0.35, COL.charcoal, 2, 1.01);
  }

  // === 6G. All 6 T-Hangar Rows (301915237 .. 301915242) ===
  const tHangars = [
    { id: 301915237, len: 72.0, dep: 18.2, bays: 7, ux: 71.3, uz: 11.8 },
    { id: 301915238, len: 75.0, dep: 19.2, bays: 7, ux: 74.5, uz: 12.3 },
    { id: 301915239, len: 71.0, dep: 18.0, bays: 7, ux: 70.3, uz: 11.3 },
    { id: 301915240, len: 61.0, dep: 11.3, bays: 6, ux: 60.2, uz: 9.4 },
    { id: 301915241, len: 61.0, dep: 12.4, bays: 6, ux: 60.1, uz: 11.2 },
    { id: 301915242, len: 70.0, dep: 17.6, bays: 7, ux: 69.4, uz: 11.0 },
  ];
  for (const th of tHangars) {
    const pts = OSM_FOOTPRINTS[th.id];
    const b = polyBounds(pts);
    const y0 = localGroundY(world, b.cx, b.cz);
    const frame = makeFrame(b.cx, b.cz, th.ux, th.uz);
    const wallH = 4.6;
    op.extrudePoly(pts, y0 - 0.5, wallH + 0.5, COL.steelLight, 0);
    // Low-pitched corrugated steel gable roof + dark ridge cap
    op.gableRoof(th.len + 0.5, th.dep + 0.8, 1.15, b.cx, y0 + wallH, b.cz, frame.yaw, COL.steelMid, 0);
    frame.box(op, th.len + 0.6, 0.14, 0.35, 0, y0 + wallH + 1.18, 0, COL.charcoal, 2);

    // Alternating bi-fold T-hangar bay doors on BOTH long sides
    const bayStep = (th.len - 4.0) / th.bays;
    for (const fSign of [-1, 1]) {
      const faceF = fSign * (th.dep * 0.5 + 0.05);
      for (let i = 0; i < th.bays; i++) {
        const bu = -(th.len - 4.0) * 0.5 + (i + 0.5) * bayStep;
        const doorW = bayStep * 0.82;
        frame.boxBase(op, doorW, 3.65, 0.16, bu, y0, faceF, i % 2 === 0 ? '#dadce0' : '#bfc6cd', 0);
        frame.box(op, doorW + 0.15, 0.18, 0.24, bu, y0 + 3.74, faceF + fSign * 0.04, COL.charcoal, 2);
        frame.box(op, doorW - 0.1, 0.08, 0.22, bu, y0 + 1.85, faceF + fSign * 0.04, COL.steelDark, 0);
        if (i % 2 === 0) {
          frame.emBox(em, 0.32, 0.16, 0.16, bu + bayStep * 0.48, y0 + 3.95, faceF + fSign * 0.10, COL.soffitGlow);
        }
      }
    }
  }
}

// ---------- 7. NW Aerospace Horizon Buildings (Saab, Zucrow, Chaffee & Research Campus) ----------
function buildAerospaceHorizon(op, em, signs, world) {
  // === 7A. Saab West Lafayette (993769662, 137.4m x 84.6m, h=11.5m) ===
  {
    const pts = OSM_FOOTPRINTS[993769662];
    const b = polyBounds(pts);
    const y0 = localGroundY(world, b.cx, b.cz);
    // Modern dark-slate & brushed-silver aerospace manufacturing hall
    op.extrudePoly(pts, y0 - 0.6, 1.4, COL.concreteDark, 4);
    op.extrudePoly(pts, y0 + 0.8, 9.6, COL.saabSlate, 2);
    op.extrudePoly(pts, y0 + 10.35, 1.15, COL.saabSilver, 0, 1.005);
    // Crisp brushed-silver horizontal architectural reveal stripes
    op.extrudePoly(pts, y0 + 5.6, 0.38, COL.saabSilver, 0, 1.005);
    // Rooftop aerospace manufacturing penthouses
    op.boxBase(42, 1.6, 16, -2600, y0 + 11.5, 1370, COL.steelDark, 0);

    // North corporate office wing ribbon glass (x=-2635..-2613, z=1320.2) + long north glass band
    const sFrame = makeFrame(-2601.5, 1362.4, 1, 0);
    sFrame.boxBase(op, 20.5, 6.2, 0.32, -23.0, y0 + 1.5, -42.3, COL.glassModern, 6);
    for (let i = 0; i < 6; i++) {
      sFrame.emBox(em, 2.8, 2.2, 0.06, -31.0 + i * 3.2, y0 + 3.0, -42.5, COL.warmB);
      sFrame.emBox(em, 2.8, 2.2, 0.06, -31.0 + i * 3.2, y0 + 6.1, -42.5, COL.warmA);
    }
    addWindowRow(op, em, sFrame, -5, 55, 8, y0 + 6.5, 5.2, 2.0, -34.7, -1, null);
    // Bold SAAB signage facing East (toward airport/campus) & North
    sFrame.sign(signs, 15.0, 2.4, -23.0, y0 + 9.4, -42.6, SIGN_SLOT.SAAB, Math.PI);
    signs.add(-2532.4, y0 + 8.6, 1374.0, 15.0, 2.4, Math.PI / 2, SIGN_SLOT.SAAB);
  }

  // === 7B. Zucrow Labs Site Grounding: Allison Rd, Service Drives, Parking Lots, Blast Berm, Tank Farms, Fencing & Trees ===
  {
    const y0 = 0; // local y on flat AIRPORT_Y plateau
    const asphalt = '#3c4047';
    const asphaltDark = '#32363c';
    const concretePad = '#b9b6ae';
    const gravelApron = '#9b8d79';
    const stripeYellow = '#d8b448';
    const stripeWhite = '#dcdbd4';
    const tankWhite = '#ecefe9';
    const tankSilver = '#cfd5dc';
    const rustTower = '#84523a';

    // Allison Rd approaching from north (-2492, z=1260..1422), 90-deg turn east into Zucrow entrance (-2492..-2150, z=1416),
    // plus branch drives serving 508, 512, ZL9 (520 Allison Rd), ZL8, and HARF
    op.boxBase(9.4, 0.08, 166, -2492, y0 + 0.01, 1343, asphalt, 4);
    op.boxBase(0.28, 0.09, 158, -2492, y0 + 0.012, 1340, stripeYellow, 4);
    op.boxBase(346, 0.08, 8.8, -2319, y0 + 0.01, 1416, asphalt, 4);
    op.boxBase(336, 0.09, 0.24, -2319, y0 + 0.012, 1416, stripeYellow, 4);
    // Internal connector loop south around 512 -> ZL9 -> ZL8 & north to HARF
    op.boxBase(10.0, 0.08, 135, -2216, y0 + 0.01, 1476, asphalt, 4);
    op.boxBase(175, 0.08, 9.0, -2296, y0 + 0.01, 1546, asphalt, 4);
    op.boxBase(9.0, 0.08, 118, -2170, y0 + 0.01, 1388, asphalt, 4);

    // Asphalt visitor/staff parking lots (south of Chaffee Hall, north of ZL9, NW of HARF) + crisp stall lines
    op.boxBase(56, 0.08, 28, -2444, y0 + 0.012, 1434, asphaltDark, 4);
    op.boxBase(58, 0.08, 24, -2251, y0 + 0.012, 1460, asphaltDark, 4);
    op.boxBase(34, 0.08, 28, -2186, y0 + 0.012, 1346, asphaltDark, 4);
    for (let i = 0; i < 11; i++) {
      op.boxBase(0.16, 0.09, 5.0, -2466 + i * 4.4, y0 + 0.015, 1425, stripeWhite, 4);
      op.boxBase(0.16, 0.09, 5.0, -2466 + i * 4.4, y0 + 0.015, 1442, stripeWhite, 4);
      op.boxBase(0.16, 0.09, 5.0, -2273 + i * 4.4, y0 + 0.015, 1455, stripeWhite, 4);
    }

    // Concrete industrial pads & test-cell aprons under 512, ZL9, ZL8, HARF, and tank farms
    op.boxBase(78, 0.09, 76, -2332, y0 + 0.015, 1454, concretePad, 4);
    op.boxBase(68, 0.09, 56, -2251, y0 + 0.015, 1502, concretePad, 4);
    op.boxBase(84, 0.09, 54, -2175, y0 + 0.015, 1524, concretePad, 4);
    op.boxBase(74, 0.09, 102, -2130, y0 + 0.015, 1380, concretePad, 4);
    // Warm dirt/gravel outdoor test-cell apron SE of 512
    op.boxBase(32, 0.09, 26, -2304, y0 + 0.018, 1496, gravelApron, 4);

    // Black-and-Gold Purdue Entrance Monument Sign at Allison Rd turn (-2476, 1409)
    op.boxBase(5.8, 0.20, 2.2, -2476, y0 + 0.02, 1409, '#3e3329', 4); // dark mulch planter bed
    op.cyl(0.11, 0.11, 2.75, 8, -2478.2, y0 + 1.38, 1409, COL.charcoal, 2);
    op.cyl(0.11, 0.11, 2.75, 8, -2473.8, y0 + 1.38, 1409, COL.charcoal, 2);
    op.boxBase(4.35, 1.55, 0.22, -2476, y0 + 0.92, 1409, '#191a1c', 2);
    op.boxBase(4.42, 0.18, 0.26, -2476, y0 + 2.42, 1409, '#cfb991', 2); // gold header bar
    op.boxBase(4.42, 0.10, 0.26, -2476, y0 + 0.88, 1409, '#cfb991', 2); // gold bottom stripe
    signs.add(-2476, y0 + 1.72, 1408.87, 4.15, 1.25, Math.PI, SIGN_SLOT.ZUCROW_MONUMENT);
    signs.add(-2476, y0 + 1.72, 1409.13, 4.15, 1.25, 0, SIGN_SLOT.ZUCROW_MONUMENT);

    // SW High-Pressure Stainless Cylinder Tank Farm (5 horizontal hemispherical-end cylinders on concrete saddles!)
    op.boxBase(32, 0.16, 26, -2396, y0 + 0.02, 1474, concretePad, 4);
    for (let i = 0; i < 5; i++) {
      const tz = 1463 + i * 5.2;
      op.boxBase(1.1, 1.35, 2.4, -2404, y0 + 0.12, tz, COL.concreteDark, 4);
      op.boxBase(1.1, 1.35, 2.4, -2388, y0 + 0.12, tz, COL.concreteDark, 4);
      // Horizontal cylinder aligned along X
      const cylGeo = new T.CylinderGeometry(1.15, 1.15, 18.5, 12);
      cylGeo.rotateZ(Math.PI / 2);
      cylGeo.translate(-2396, y0 + 2.45, tz);
      op.add(cylGeo, tankSilver, 0);
      for (const sx of [-2405.25, -2386.75]) {
        const cap = new T.SphereGeometry(1.14, 10, 8);
        cap.translate(sx, y0 + 2.45, tz);
        op.add(cap, tankSilver, 0);
      }
    }
    // Overhead silver piping manifold bridge feeding from SW tank farm into Building 512
    op.boxBase(34, 0.36, 0.36, -2375, y0 + 4.8, 1468, tankSilver, 0);
    op.boxBase(34, 0.28, 0.28, -2375, y0 + 4.3, 1471, tankWhite, 0);
    for (const px of [-2390, -2376, -2362]) {
      op.boxBase(0.32, 4.9, 0.32, px, y0 + 0.1, 1468, COL.steelDark, 2);
      op.boxBase(0.32, 4.9, 0.32, px, y0 + 0.1, 1471, COL.steelDark, 2);
      op.boxBase(0.28, 0.28, 3.4, px, y0 + 4.5, 1469.5, COL.steelDark, 2);
    }

    // Stepped Green Earthen Blast Berm immediately south of the SW tank farm (facing KLAF Runway 10/28)
    op.boxBase(58, 1.4, 15.0, -2396, y0, 1506, '#486043', 4);
    op.boxBase(54, 1.3, 10.5, -2396, y0 + 1.4, 1506, '#506a49', 4);
    op.boxBase(48, 1.2, 6.2, -2396, y0 + 2.7, 1506, '#597450', 4);
    op.boxBase(48, 0.08, 0.08, -2396, y0 + 4.8, 1506, COL.steelLight, 0); // top fence rail

    // Central & SE White Cryogenic LOX / LN2 / Methane Tank Farms (tall vertical towers + large horizontal tanks)
    const vertTanks = [
      [-2294, 1468, 1.65, 12.2],
      [-2289, 1474, 1.55, 11.4],
      [-2218, 1510, 1.60, 11.8],
      [-2218, 1518, 1.40, 9.8],
    ];
    for (const [tx, tz, r, th] of vertTanks) {
      op.boxBase(r * 2.8, 0.35, r * 2.8, tx, y0 + 0.05, tz, COL.concreteDark, 4);
      // Support skirt + tall white cylindrical vacuum-jacketed cryo vessel + top dome
      op.cyl(r * 0.88, r * 0.96, 1.8, 10, tx, y0 + 1.25, tz, COL.steelMid, 0);
      op.cyl(r, r, th - 2.4, 12, tx, y0 + 2.1 + (th - 2.4) * 0.5, tz, tankWhite, 0);
      const dome = new T.SphereGeometry(r * 0.99, 12, 8);
      dome.translate(tx, y0 + th - 0.35, tz);
      op.add(dome, tankWhite, 0);
      op.cyl(r * 1.03, r * 1.03, 0.28, 12, tx, y0 + th * 0.62, tz, '#385d8a', 0); // cryogenic band stripe
    }
    // Horizontal white cryogenic tanks flanking ZL9 east side (-2217, 1492) & SE of HARF (-2125, 1444)
    const horizCryo = [
      [-2216, 1488, 1.35, 13.5, true],
      [-2216, 1496, 1.25, 12.0, true],
      [-2124, 1446, 1.45, 16.0, false],
    ];
    for (const [tx, tz, r, len, alongZ] of horizCryo) {
      op.boxBase(alongZ ? r * 2.4 : len + 2.4, 0.25, alongZ ? len + 2.4 : r * 2.4, tx, y0 + 0.05, tz, concretePad, 4);
      const g = new T.CylinderGeometry(r, r, len, 12);
      if (alongZ) g.rotateX(Math.PI / 2); else g.rotateZ(Math.PI / 2);
      g.translate(tx, y0 + r + 1.15, tz);
      op.add(g, tankWhite, 0);
      for (const s of [-1, 1]) {
        const cap = new T.SphereGeometry(r * 0.99, 10, 8);
        cap.translate(tx + (alongZ ? 0 : s * len * 0.5), y0 + r + 1.15, tz + (alongZ ? s * len * 0.5 : 0));
        op.add(cap, tankWhite, 0);
        op.boxBase(alongZ ? r * 1.8 : 0.9, 1.25, alongZ ? 0.9 : r * 1.8,
          tx + (alongZ ? 0 : s * len * 0.32), y0 + 0.2, tz + (alongZ ? s * len * 0.32 : 0), COL.concreteDark, 4);
      }
    }

    // Galvanized chain-link security fence along KLAF airfield southern perimeter (z=1558)
    op.boxBase(370, 0.08, 0.08, -2298, y0 + 2.35, 1558, COL.steelLight, 0);
    op.boxBase(370, 0.06, 0.06, -2298, y0 + 1.20, 1558, COL.steelMid, 0);
    for (let fx = -2480; fx <= -2115; fx += 14) {
      op.cyl(0.06, 0.06, 2.55, 6, fx, y0 + 1.28, 1558, COL.steelMid, 0);
    }

    // Warm LED parking lot poles along Allison Rd, Chaffee lot, and ZL9 north lot
    for (const [lx, lz] of [[-2462, 1418], [-2426, 1418], [-2270, 1448], [-2232, 1448], [-2184, 1362]]) {
      op.cyl(0.09, 0.12, 6.8, 6, lx, y0 + 3.4, lz, COL.charcoal, 2);
      op.boxBase(0.9, 0.16, 0.42, lx, y0 + 6.75, lz, COL.charcoal, 2);
      em.box(0.72, 0.08, 0.30, lx, y0 + 6.68, lz, COL.warmA);
    }

    // Evergreen spruce windbreak screening NW corner of Chaffee Hall + deciduous lawn shade trees
    for (const [tx, tz, h] of [[-2478, 1368, 9.2], [-2478, 1378, 10.4], [-2478, 1388, 8.8], [-2478, 1398, 9.6], [-2468, 1358, 9.8], [-2456, 1358, 8.6]]) {
      op.cyl(0.24, 0.34, 2.2, 6, tx, y0 + 1.1, tz, '#523b2c', 4);
      op.cyl(0.2, 2.5, h * 0.55, 7, tx, y0 + 2.0 + h * 0.27, tz, '#25442b', 4);
      op.cyl(0.1, 1.9, h * 0.48, 7, tx, y0 + 3.6 + h * 0.24, tz, '#2d5232', 4);
    }
    for (const [tx, tz, r] of [[-2412, 1396, 3.2], [-2398, 1404, 3.5], [-2384, 1394, 3.0], [-2412, 1432, 3.4], [-2318, 1398, 3.1]]) {
      op.cyl(0.22, 0.32, 3.2, 6, tx, y0 + 1.6, tz, '#5a4332', 4);
      const crown = new T.IcosahedronGeometry(r, 1);
      crown.scale(1.12, 0.86, 1.12);
      crown.translate(tx, y0 + 4.8, tz);
      op.add(crown, '#3b6434', 4);
    }

    // === 7C. Building 512 / ZL1-ZL7 Main Combustion & Propulsion Lab (301913303) ===
    {
      const pts = OSM_FOOTPRINTS[301913303];
      const b = polyBounds(pts);
      const yB = localGroundY(world, b.cx, b.cz);
      const frame = makeFrame(b.cx, b.cz, 31.7, -53.4); // +u = NE along SE wall, +f = SE
      // White/light-gray painted metal-clad industrial shell on concrete plinth + white membrane flat roof
      op.extrudePoly(pts, yB - 0.6, 1.6, COL.concreteDark, 4);
      op.extrudePoly(pts, yB + 1.0, 8.6, '#d9dde0', 0);
      op.extrudePoly(pts, yB + 9.55, 0.65, COL.charcoal, 2, 1.01);
      op.extrudePoly(pts, yB + 10.18, 0.14, '#e6e8ea', 4);
      // Horizontal cladding seam & ribbon windows along SE face
      op.extrudePoly(pts, yB + 5.2, 0.22, COL.steelMid, 0, 1.006);
      addWindowRow(op, em, frame, -24, 24, 7, yB + 4.4, 4.2, 1.7, 12.9, 1, COL.charcoal);
      addWindowRow(op, em, frame, -24, 24, 7, yB + 7.4, 4.2, 1.5, 12.9, 1, COL.charcoal);
      // Overhead rooftop silver piping manifolds + HVAC units
      frame.boxBase(op, 44, 0.45, 0.45, 0, yB + 11.4, -2.5, tankSilver, 0);
      frame.boxBase(op, 44, 0.38, 0.38, 0, yB + 11.0, 1.5, tankWhite, 0);
      for (const uPos of [-18, -6, 6, 18]) {
        frame.boxBase(op, 0.35, 1.4, 4.8, uPos, yB + 10.2, -0.5, COL.steelDark, 2);
      }
      // Signature tall weathered rust-brown cylindrical steel vertical exhaust/diffuser tower (+8.2m above roof!)
      op.cyl(1.65, 1.85, 8.6, 12, -2344, yB + 14.3, 1468, rustTower, 2);
      op.cyl(1.85, 1.85, 0.45, 12, -2344, yB + 18.6, 1468, COL.charcoal, 2);
      em.sphere(0.18, -2344, yB + 19.0, 1468, COL.obsRed);
      // 3 stainless propulsion test-cell vertical exhaust stacks
      for (const [sx, sz] of [[-2320, 1440], [-2329, 1451], [-2337, 1460]]) {
        op.cyl(1.02, 1.20, 5.6, 10, sx, yB + 12.9, sz, tankSilver, 0);
        op.cyl(1.16, 1.16, 0.35, 10, sx, yB + 15.6, sz, COL.charcoal, 2);
        em.sphere(0.14, sx, yB + 15.9, sz, COL.obsRed);
      }
      // Two circular fan/exhaust shrouds mounted on SW side of 512
      for (const [fx, fz] of [[-2352, 1462], [-2347, 1472]]) {
        const sh = new T.CylinderGeometry(1.65, 1.65, 1.2, 12);
        sh.rotateZ(Math.PI / 2);
        sh.translate(fx, yB + 3.6, fz);
        op.add(sh, COL.steelMid, 0);
        op.boxBase(0.3, 2.2, 2.2, fx - 0.65, yB + 2.5, fz, COL.charcoal, 2);
      }
      // Reinforced-concrete outdoor test-cell blast walls on SE apron
      for (const [wx, wz] of [[-2314, 1492], [-2304, 1498], [-2294, 1504]]) {
        op.boxBase(0.75, 4.6, 12.5, wx, yB, wz, COL.concrete, 4);
        op.boxBase(0.95, 0.32, 12.7, wx, yB + 4.55, wz, COL.concreteDark, 4);
      }
      // Crisp ZUCROW LABS sign on SE wall facing airport
      frame.sign(signs, 15.5, 2.0, 0, yB + 8.9, 13.3, SIGN_SLOT.ZUCROW, 0);
    }

    // === 7D. Chaffee Hall (301913302, 500 Allison Rd, NW corner) ===
    {
      const pts = OSM_FOOTPRINTS[301913302];
      const b = polyBounds(pts);
      const yB = localGroundY(world, b.cx, b.cz);
      op.extrudePoly(pts, yB - 0.6, 1.1, COL.concrete, 4); // tan concrete plinth
      op.extrudePoly(pts, yB + 0.5, 7.6, '#6e4738', 1); // dark brown/tan brick core
      op.extrudePoly(pts, yB + 8.05, 0.55, COL.steelMid, 0, 1.012); // gray metal fascia
      op.extrudePoly(pts, yB + 8.58, 0.12, '#dcdfe2', 4); // flat light-gray roof
      // White/light-gray horizontal metal siding on Allison-facing N-S west wing
      op.boxBase(0.35, 6.9, 34.5, -2467.1, yB + 0.9, 1384.4, '#dde1e4', 0);
      op.boxBase(0.35, 6.9, 16.5, -2455.0, yB + 0.9, 1393.8, '#dde1e4', 0);
      // 12 vertical tan precast concrete fins framing narrow recessed vertical window strips along E-W wing!
      const cFrame = makeFrame(-2438.5, 1379.7, 1, 0);
      for (let i = 0; i < 12; i++) {
        const u = -15.4 + i * 2.8;
        cFrame.boxBase(op, 0.55, 6.8, 0.65, u, yB + 0.95, 5.85, COL.limestone, 3);
        cFrame.boxBase(op, 0.55, 6.8, 0.65, u, yB + 0.95, -5.85, COL.limestone, 3);
        if (i < 11) {
          cFrame.boxBase(op, 1.75, 5.8, 0.14, u + 1.4, yB + 1.35, 5.68, COL.glassModern, 6);
          cFrame.emBox(em, 1.45, 2.1, 0.05, u + 1.4, yB + 2.7, 5.78, i % 2 ? COL.warmA : COL.warmB);
          cFrame.emBox(em, 1.45, 2.0, 0.05, u + 1.4, yB + 5.6, 5.78, i % 3 ? COL.warmB : COL.warmC);
        }
      }
      // Raised CHAFFEE HALL signage on south dark-brown brick end wall
      signs.add(-2461.0, yB + 6.4, 1402.65, 8.8, 1.25, 0, SIGN_SLOT.CHAFFEE);
    }

    // === 7E. ZL9 — High-Speed Propulsion Laboratory (520 Allison Rd, opened 2024!) ===
    {
      const cx = -2251, cz = 1500, w = 54, d = 44, h = 10.6;
      const yB = localGroundY(world, cx, cz);
      // Smooth light-gray architectural precast concrete shell + dark charcoal parapet coping + white flat roof
      op.boxBase(w, 1.2, d, cx, yB - 0.4, cz, COL.concreteDark, 4);
      op.boxBase(w, h - 1.5, d, cx, yB + 0.8, cz, '#cfd3d7', 4);
      op.boxBase(w + 0.6, 0.75, d + 0.6, cx, yB + h - 0.7, cz, COL.charcoal, 2);
      op.boxBase(w - 0.8, 0.14, d - 0.8, cx, yB + h + 0.02, cz, '#e8eaec', 4);
      // Subtle vertical precast panel reveal seams on north & east facades
      for (let px = cx - 24; px <= cx + 24; px += 6) {
        op.boxBase(0.14, h - 1.5, d + 0.16, px, yB + 0.8, cz, '#b2b7bc', 4);
      }
      // North facade (z = cz - 22 = 1478, facing visitor parking lot):
      // Recessed 2-story dark-framed 5x4 glass curtain-wall lobby bay (east-center) + warm dusk interior glow!
      const nFace = cz - d * 0.5;
      op.boxBase(16.4, 8.2, 0.55, cx + 8, yB + 0.5, nFace - 0.08, COL.charcoal, 2);
      op.boxBase(15.6, 7.6, 0.20, cx + 8, yB + 0.8, nFace - 0.24, COL.glassModern, 6);
      for (let col = 0; col < 5; col++) {
        const wx = cx + 1.4 + col * 3.1;
        op.boxBase(0.16, 7.8, 0.34, wx - 1.55, yB + 0.7, nFace - 0.26, COL.charcoal, 2);
        for (let row = 0; row < 4; row++) {
          em.box(2.7, 1.45, 0.05, wx, yB + 1.85 + row * 1.82, nFace - 0.36, (col + row) % 2 === 0 ? COL.warmA : COL.warmB);
        }
      }
      for (let row = 1; row < 4; row++) {
        op.boxBase(15.8, 0.16, 0.34, cx + 8, yB + 0.8 + row * 1.85, nFace - 0.26, COL.charcoal, 2);
      }
      // Landscaped planter beds flanking ZL9 north lobby entrance
      for (const bx of [cx - 3.5, cx + 19.5]) {
        op.boxBase(6.2, 0.55, 2.4, bx, yB + 0.02, nFace - 1.6, COL.concrete, 4);
        op.boxBase(5.6, 0.72, 1.7, bx, yB + 0.45, nFace - 1.6, '#335830', 4);
      }
      // North facade west half: two horizontal bands of vertical rectangular windows + double service doors
      const zl9Frame = makeFrame(cx, cz, 1, 0);
      addWindowRow(op, em, zl9Frame, -23, -5, 6, yB + 3.2, 1.7, 2.3, -d * 0.5, -1, COL.charcoal);
      addWindowRow(op, em, zl9Frame, -23, -5, 6, yB + 6.9, 1.7, 2.3, -d * 0.5, -1, COL.charcoal);
      // Raised HIGH-SPEED PROPULSION LABORATORY signage above north glass lobby!
      signs.add(cx + 8, yB + 9.45, nFace - 0.42, 16.5, 1.55, Math.PI, SIGN_SLOT.ZL9);
      signs.add(cx, yB + 9.45, cz + d * 0.5 + 0.42, 16.5, 1.55, 0, SIGN_SLOT.ZL9);
      // South half: 5 heavy reinforced-concrete test-cell bays + 5 large rectangular rooftop exhaust silencers/mufflers!
      const sFace = cz + d * 0.5;
      for (let i = 0; i < 5; i++) {
        const bx = cx - 20 + i * 10;
        // Projecting thick concrete blast bay wing walls on south side
        op.boxBase(1.1, 7.6, 4.4, bx - 4.4, yB + 0.2, sFace + 2.0, COL.concreteDark, 4);
        op.boxBase(6.6, 5.2, 0.25, bx, yB + 0.4, sFace + 0.14, COL.steelDark, 2); // armored blast door
        // Large rectangular steel/concrete rooftop exhaust silencer/muffler stack above each test cell!
        op.boxBase(5.4, 4.4, 7.6, bx, yB + h, cz + 11.5, '#b6bcc2', 0);
        op.boxBase(5.7, 0.45, 7.9, bx, yB + h + 4.3, cz + 11.5, COL.charcoal, 2);
      }
      op.boxBase(1.1, 7.6, 4.4, cx + 24.4, yB + 0.2, sFace + 2.0, COL.concreteDark, 4);
      // Rooftop HVAC penthouse on north wing
      op.boxBase(14, 2.2, 7.5, cx - 8, yB + h, cz - 10, COL.steelMid, 0);
    }

    // === 7F. ZL8 — High Pressure Research / Combustion Laboratory (301913852 & 301913853) ===
    {
      const pts = OSM_FOOTPRINTS[301913852];
      const b = polyBounds(pts);
      const yB = localGroundY(world, b.cx, b.cz);
      op.extrudePoly(pts, yB - 0.6, 1.0, COL.concreteDark, 4);
      op.extrudePoly(pts, yB + 0.4, 8.6, COL.steelLight, 0); // light silver-gray metal panels
      op.extrudePoly(pts, yB + 8.95, 0.65, COL.charcoal, 2, 1.012);
      op.extrudePoly(pts, yB + 9.58, 0.12, '#e8eaec', 4);
      // Two vertical columns of dark-framed glass windows + horizontal ribbon band
      const f8 = makeFrame(b.cx, b.cz, 1, 0);
      addWindowRow(op, em, f8, -11, 11, 5, yB + 5.8, 3.2, 1.6, -18.2, -1, COL.charcoal);
      for (const ux of [-7.5, 7.5]) {
        f8.boxBase(op, 3.6, 7.2, 0.22, ux, yB + 1.2, -18.3, COL.charcoal, 2);
        f8.emBox(em, 3.0, 2.6, 0.06, ux, yB + 2.9, -18.45, COL.warmA);
        f8.emBox(em, 3.0, 2.6, 0.06, ux, yB + 6.3, -18.45, COL.warmB);
      }
      // Two tall vertical cylindrical stainless-steel exhaust stacks on west roof
      for (const sz of [1514, 1528]) {
        op.cyl(1.05, 1.20, 6.2, 10, -2198, yB + 12.6, sz, tankSilver, 0);
        op.cyl(1.18, 1.18, 0.35, 10, -2198, yB + 15.6, sz, COL.charcoal, 2);
      }
      // Three open-top reinforced-concrete blast/test-cell bays projecting east
      for (let i = 0; i < 4; i++) {
        op.boxBase(8.5, 5.8, 0.85, -2171.5, yB + 0.1, 1509 + i * 9.0, COL.concrete, 4);
      }
      for (let i = 0; i < 3; i++) {
        op.boxBase(0.28, 4.4, 5.8, -2175.4, yB + 0.3, 1513.5 + i * 9.0, COL.steelDark, 2);
      }
      // Adjacent ZL8 east support annex (301913853)
      const p53 = OSM_FOOTPRINTS[301913853];
      op.extrudePoly(p53, yB - 0.6, 7.8, '#c8ced4', 0);
      op.extrudePoly(p53, yB + 7.15, 0.55, COL.charcoal, 2, 1.012);
    }

    // === 7G. HARF — Hypersonics & Applied Research Facility (1420427356 & 1420427358) ===
    {
      const pts = OSM_FOOTPRINTS[1420427356];
      const b = polyBounds(pts);
      const yB = localGroundY(world, b.cx, b.cz);
      op.extrudePoly(pts, yB - 0.6, 1.2, COL.concreteDark, 4);
      op.extrudePoly(pts, yB + 0.6, 10.2, '#cfd5db', 0); // tall light silver-gray precast/metal
      op.extrudePoly(pts, yB + 10.75, 0.65, COL.charcoal, 2, 1.01);
      op.extrudePoly(pts, yB + 11.38, 0.12, '#e6e8ea', 4);
      const hf = makeFrame(b.cx, b.cz, 0, 1); // faces west & east along Z
      addWindowRow(op, em, hf, -34, 34, 8, yB + 7.2, 5.4, 2.0, -29.8, -1, COL.charcoal);
      // South concrete apron roll-up bay doors + HARF signage
      for (const dx of [-2146, -2132, -2116]) {
        op.boxBase(5.8, 4.8, 0.26, dx, yB + 0.3, 1421.1, COL.steelDark, 2);
      }
      signs.add(-2130, yB + 9.4, 1421.35, 16.5, 1.6, 0, SIGN_SLOT.HARF);
      signs.add(-2159.8, yB + 9.4, 1392, 16.5, 1.6, -Math.PI / 2, SIGN_SLOT.HARF);
      op.boxBase(18, 2.0, 12, -2128, yB + 11.4, 1372, COL.steelMid, 0);
      // South HARF test annex (1420427358)
      const p58 = OSM_FOOTPRINTS[1420427358];
      op.extrudePoly(p58, yB - 0.6, 7.2, COL.concrete, 4);
      op.extrudePoly(p58, yB + 6.55, 0.50, COL.charcoal, 2, 1.012);
    }

    // === 7H. Building 508 (Turbomachinery Lab 301913305), ZL3 (301913306) & Support Buildings ===
    const supportSpecs = [
      { id: 301913305, h: 7.8, col: '#dce0e3', fin: 0, cap: COL.charcoal, windows: true },
      { id: 301913306, h: 7.8, col: '#cfd4d8', fin: 0, cap: COL.charcoal, windows: true },
      { id: 301913850, h: 6.4, col: '#e2e5e8', fin: 0, cap: COL.steelDark, windows: false },
      { id: 301913851, h: 6.4, col: COL.concrete, fin: 4, cap: COL.charcoal, windows: false },
      { id: 301913854, h: 6.0, col: COL.steelLight, fin: 0, cap: COL.charcoal, windows: false },
      { id: 301913855, h: 5.5, col: COL.steelLight, fin: 0, cap: COL.charcoal, windows: false },
      { id: 859496236, h: 6.5, col: COL.steelLight, fin: 0, cap: COL.charcoal, windows: false },
    ];
    for (const spec of supportSpecs) {
      const pts = OSM_FOOTPRINTS[spec.id];
      const b = polyBounds(pts);
      const yB = localGroundY(world, b.cx, b.cz);
      op.extrudePoly(pts, yB - 0.6, spec.h + 0.15, spec.col, spec.fin);
      op.extrudePoly(pts, yB + spec.h - 0.45, 0.48, spec.cap, 2, 1.01);
      if (spec.windows) {
        const sf = makeFrame(b.cx, b.cz, 1, 0);
        addWindowRow(op, em, sf, -10, 10, 4, yB + 4.2, 3.0, 1.6, (b.maxZ - b.minZ) * 0.48, 1, COL.charcoal);
      }
    }
  }
}

function cullRadiusForTier(tier) {
  if (tier === 0 || tier === 'Low') return 760;
  if (tier === 2 || tier === 'High') return 1220;
  return 980;
}

export function buildAirportBuildings(scene, world, finishMaterial) {
  const root = new T.Group();
  root.name = 'KLAF Airport Buildings';
  root.position.set(0, AIRPORT_Y, 0);

  const op = createOpaqueBatch();
  const em = createEmissiveBatch();
  const signs = createSignBatch();

  buildNiswonger(op, em, signs, world);
  buildHangar1(op, em, signs, world);
  buildTerminals(op, em, signs, world);
  const { beaconX, beaconY, beaconZ } = buildControlTower(op, em, world);
  buildArffStation(op, em, signs, world);
  buildHangarsAndFbo(op, em, signs, world);
  buildAerospaceHorizon(op, em, signs, world);

  // Draw Call 1: Merged vertex-colored architectural opaque mesh
  const opaqueGeo = op.merge();
  const ownsOpaqueMat = !finishMaterial;
  const opaqueMat = finishMaterial || new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const opaqueMesh = new T.Mesh(opaqueGeo, opaqueMat);
  opaqueMesh.name = 'KLAF Buildings Opaque';
  opaqueMesh.castShadow = true;
  opaqueMesh.receiveShadow = true;
  root.add(opaqueMesh);

  // Draw Call 2: Merged warm lit windows, tower cab glow, ramp downlights & FAA red beacons
  const emissiveGeo = em.merge();
  const emissiveMat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.45,
  });
  const emissiveMesh = new T.Mesh(emissiveGeo, emissiveMat);
  emissiveMesh.name = 'KLAF Buildings Emissive';
  root.add(emissiveMesh);

  // Draw Call 3: Merged signage mesh on 1 packed 1024x512 CanvasTexture atlas
  const signGeo = signs.merge();
  const signTex = createSignAtlasTexture();
  const signMat = new T.MeshLambertMaterial({ map: signTex });
  const signMesh = new T.Mesh(signGeo, signMat);
  signMesh.name = 'KLAF Buildings Signage';
  root.add(signMesh);

  // Draw Call 4: Rotating green-and-white civilian FAA airport beacon atop Control Tower
  const { beaconGroup, beaconGeo, beaconMat } = buildRotatingBeacon(beaconX, beaconY, beaconZ);
  root.add(beaconGroup);

  if (scene) scene.add(root);

  let lastEvening = -1;

  function update(dt = 0.016, runtime = null, camera = null, tier = 1, evening = undefined) {
    const camObj = camera || runtime?.camera || null;
    const camPos = camObj?.position || camObj || null;
    const resolvedTier = tier ?? runtime?.tier ?? 1;

    if (camPos && Number.isFinite(camPos.x) && Number.isFinite(camPos.z)) {
      const r = cullRadiusForTier(resolvedTier);
      const dx = camPos.x - CULL_CX;
      const dz = camPos.z - CULL_CZ;
      // Dual-center visibility keeps Zucrow Labs & Saab visible when visiting (-2330, 1430) on Low/Medium while keeping 0 draw calls on campus!
      const zx = camPos.x + 2330;
      const zz = camPos.z - 1430;
      root.visible = dx * dx + dz * dz <= r * r || zx * zx + zz * zz <= r * r;
    }

    if (!root.visible) return;

    const stepDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0.016;
    beaconGroup.rotation.y = (beaconGroup.rotation.y + stepDt * BEACON_OMEGA) % (Math.PI * 2);

    const rawEv =
      typeof evening === 'number'
        ? evening
        : (evening?.value ?? runtime?.evening ?? world?.evening?.value ?? 0);
    const ev = Number.isFinite(rawEv) ? T.MathUtils.clamp(rawEv, 0, 1) : 0;

    if (Math.abs(ev - lastEvening) > 0.004) {
      lastEvening = ev;
      const dusk = T.MathUtils.smoothstep(ev, 0.14, 0.72);
      emissiveMat.opacity = 0.28 + 0.68 * dusk;
      emissiveMat.color.setScalar(0.58 + 0.62 * dusk);
      beaconMat.color.setScalar(0.65 + 0.85 * dusk);
    }
  }

  function dispose() {
    opaqueGeo.dispose();
    if (ownsOpaqueMat) opaqueMat.dispose();
    emissiveGeo.dispose();
    emissiveMat.dispose();
    signGeo.dispose();
    signMat.dispose();
    signTex.dispose();
    beaconGeo.dispose();
    beaconMat.dispose();
    root.removeFromParent();
  }

  return { update, dispose };
}
