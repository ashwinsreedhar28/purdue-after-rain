import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lafayetteRailX } from './east-bridges.js';

// Downtown Lafayette, Riehle Plaza, Historic 1902 Big Four Amtrak Depot & Tippecanoe County Courthouse Skyline:
// - Historic 1902 Big Four Depot / Lafayette Amtrak Station (283273586): weathered Richardsonian red-brown brick,
//   rough-cut Indiana limestone base & Romanesque arches, overhanging bracketed slate hipped roof, dormers,
//   brick chimney, central clock cupola, steel-truss trackside platform canopy & safety-yellow boarding platform
// - Active CSX/Amtrak railroad corridor: grey-brown crushed granite ballast, creosote wooden ties, twin steel rails,
//   wrought-iron corridor safety fencing, authentic grade crossings (Ferry St, Riehle Plaza, Columbia St, South St)
//   with red-and-white striped gate arms, crossbucks & twin red warning lamps, plus animated Amtrak P42DC + 3 coaches
// - Riehle Plaza brick promenade, Historic Downtown Lafayette gateway arch, fountain, café string lights & bistro tables
// - The MARQ Riverfront Apartments & BRU Burger Bar (888185694) + Old National Bank cylindrical corner rotunda (283537205)
// - 200 Block N. 2nd St & Main St (283537187 — Brookston Duplex, 5 stories): The Vault Bar & Billiards (with lively outdoor crowd),
//   Skin+Sol Salon, Society Yoga, Ritual Cocktail Bar, RedSeven Kitchen + Cocktail, and 210 Main St Capo Wine Bar / Star City Coffee
// - 201 Main Street / Centier Bank Tower (283537189, 10 stories) with 3-level precast podium, corner ribbon sculpture & curtain-wall tower
// - 200 Ferry St (301932454) Colonial Revival brick, Sgt. Preston's of the North (283537207), John Purdue Block (283537206)
// - The Blind Pig / Fountain Trust Co. (302 Ferry St, 1672.0, 928.5): 3-story historic brick & rusticated limestone with
//   curved dark forest-green barrel awning, white pig + down-arrows graphics & sunken basement pub stairs
// - Fifth Third Bank (301931875), CityBus Center (887914219), Parking Garages (283537188, 283273585), Social Security Admin (283537208)
// - Tippecanoe County Courthouse (1884 Second Empire Dome & Clocktower) crowning the east skyline + vintage Lafayette streetlamps

export const DEPOT_ID = 283273586;
export const MARQ_ID = 888185694;
export const SGT_PRESTONS_ID = 283537207;
export const MAIN_SECOND_BLOCK_ID = 283537187;
export const OLD_NATIONAL_BANK_ID = 283537205;
export const FIFTH_THIRD_BANK_ID = 301931875;
export const CITYBUS_CENTER_ID = 887914219;
export const GARAGE_NORTH_ID = 283537188;
export const GARAGE_SOUTH_ID = 283273585;
export const FERRY_BLOCK_ID = 301932454;
export const MAIN_COLUMBIA_OFFICE_ID = 283537189;
export const COLUMBIA_STOREFRONT_ID = 283537206;
export const SOCIAL_SECURITY_ID = 283537208;

export const lafayetteIds = [
  DEPOT_ID,
  MARQ_ID,
  SGT_PRESTONS_ID,
  MAIN_SECOND_BLOCK_ID,
  OLD_NATIONAL_BANK_ID,
  FIFTH_THIRD_BANK_ID,
  CITYBUS_CENTER_ID,
  GARAGE_NORTH_ID,
  GARAGE_SOUTH_ID,
  FERRY_BLOCK_ID,
  MAIN_COLUMBIA_OFFICE_ID,
  COLUMBIA_STOREFRONT_ID,
  SOCIAL_SECURITY_ID,
];

export const lafayetteHeights = {
  [DEPOT_ID]: 11.5,
  [MARQ_ID]: 18.2,
  [SGT_PRESTONS_ID]: 11.2,
  [MAIN_SECOND_BLOCK_ID]: 18.8,
  [OLD_NATIONAL_BANK_ID]: 9.2,
  [FIFTH_THIRD_BANK_ID]: 12.5,
  [CITYBUS_CENTER_ID]: 6.8,
  [GARAGE_NORTH_ID]: 15.0,
  [GARAGE_SOUTH_ID]: 16.0,
  [FERRY_BLOCK_ID]: 12.2,
  [MAIN_COLUMBIA_OFFICE_ID]: 38.5,
  [COLUMBIA_STOREFRONT_ID]: 16.5,
  [SOCIAL_SECURITY_ID]: 13.0,
};

// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const lafayetteLandmarks = [
  [
    'Lafayette Amtrak Station · Riehle Plaza',
    'Lafayette Amtrak Station',
    1499.2,
    1015.2,
    [1536.0, 1044.0, 0.06],
    '200 N. 2nd St. · Riehle Plaza',
    [1530.0, 1036.0],
    [1499.2, 1015.2],
  ],
  [
    'The Vault & Ritual · 2nd St',
    'The Vault Bar & Billiards',
    1564.0,
    994.0,
    [1553.0, 994.0, 0.06],
    '205–211 N. 2nd St. · Downtown Lafayette',
    [1557.0, 994.0],
    [1570.0, 994.0],
  ],
  [
    'The Blind Pig · 302 Ferry St',
    'The Blind Pig',
    1672.0,
    928.5,
    [1654.0, 916.5, 0.04],
    '302 Ferry St. · Downtown Lafayette',
    [1658.5, 917.5],
    [1669.0, 920.5],
  ],
  [
    'RedSeven & 201 Main St',
    'RedSeven Kitchen + Cocktail',
    1572.0,
    1048.0,
    [1553.0, 1048.0, 0.08],
    '200–201 Main St. · Downtown Lafayette',
    [1559.0, 1048.0],
    [1586.0, 1054.0],
  ],
  [
    'The MARQ & BRU Burger Bar',
    'MARQ',
    1536.0,
    1068.0,
    [1551.5, 1054.0, 0.07],
    '101 Main St. · Downtown Lafayette',
    [1547.0, 1058.0],
    [1532.0, 1074.0],
  ],
  [
    "Sgt. Preston's of the North",
    "Sgt Preston's of the North",
    1533.6,
    1210.4,
    [1553.0, 1236.0, 0.06],
    '6 N. 2nd St. · Downtown Lafayette',
    [1548.0, 1226.0],
    [1534.0, 1212.0],
  ],
];

// Grounded, photo-authentic weathered Midwest architectural palette
const P = {
  brickDepot: '#763a30',
  brickDepotDark: '#623027',
  brickRust: '#824336',
  brickDeep: '#6a342a',
  brickWarm: '#8b4c3d',
  brickBrookston: '#874636',
  brickCharcoal: '#423732',
  brickPierDark: '#4f3a31',
  brickTaupe: '#7d6352',
  brickTanTower: '#947961',
  brickBlindPig: '#7e3c30',
  brickOchre: '#996449',
  brickBuff: '#a78360',
  brickPaver: '#8d5344',
  brickPaverDark: '#774538',
  castStone: '#d2c8b6',
  castStoneLight: '#dfd7c6',
  limestone: '#cfc6b3',
  limestoneLight: '#dbd3c1',
  limestoneDark: '#a9a08d',
  limestoneRough: '#bfb6a2',
  limestoneWhite: '#dedbd4',
  concrete: '#afa99e',
  concreteDark: '#827e76',
  sidewalk: '#bcb8ae',
  asphalt: '#3f4348',
  precast: '#c3bdb1',
  precastLight: '#dad8d2',
  precastWhite: '#eceae4',
  marqSlate: '#62727e',
  marqWhite: '#e3dfd6',
  sagePanel: '#738576',
  sageShutter: '#6f7d73',
  sageDoor: '#5d7078',
  slate: '#3c4248',
  slateDark: '#2b3036',
  zinc: '#394047',
  spandrelDark: '#30343a',
  domeZinc: '#86949b',
  domeRib: '#66737a',
  bronze: '#453c34',
  bronzeDark: '#342d27',
  copper: '#5a736a',
  gold: '#c8ab66',
  goldBright: '#d9be76',
  iron: '#21252b',
  awningBlack: '#1c1e22',
  coralStripe: '#b84a45',
  blindPigGreen: '#1d4a32',
  sculptureRed: '#b5282c',
  sculptureBlue: '#1e4d8c',
  centierBlue: '#154a8a',
  steel: '#515860',
  steelLight: '#7b838c',
  silverTrim: '#aeb6be',
  railSteel: '#9aa4ad',
  ballast: '#6e685f',
  ballastEdge: '#5e584f',
  tieWood: '#46372b',
  wood: '#6d4d34',
  woodStained: '#7a5133',
  woodLight: '#876345',
  emerald: '#1e4634',
  navy: '#1d3756',
  amtrakBlue: '#1c3b60',
  amtrakSilver: '#b2bac2',
  amtrakStainless: '#c2cad1',
  amtrakFlute: '#98a2ac',
  amtrakRed: '#a82c2f',
  gateRed: '#a62a2a',
  gateWhite: '#dcd9d0',
  espresso: '#422a1f',
  burgundy: '#6e2c2f',
  cream: '#e3dccb',
  glassDark: '#25323d',
  glassBlue: '#465f70',
  waterBlue: '#315466',
  safetyYellow: '#d4b038',
  garageVoid: '#252a30',
};

// Fallback footprints matching data/world.json.gz in case a building record is missing
const FALLBACK_RINGS = {
  [DEPOT_ID]: [[1500, 995.7], [1486.2, 1030.1], [1498.5, 1034.8], [1512.1, 1000.2]],
  [MARQ_ID]: [
    [1490.8, 1063.8], [1543.3, 1063.1], [1543.6, 1089], [1540.6, 1089.1],
    [1540.8, 1100.5], [1543.4, 1100.6], [1543.5, 1104.4], [1525.3, 1104.7],
    [1525.2, 1087.5], [1529.1, 1087.2], [1529.1, 1082], [1510.7, 1082.1],
    [1510.8, 1137.5], [1490.5, 1137.6],
  ],
  [SGT_PRESTONS_ID]: [
    [1524.2, 1199.5], [1524.7, 1225.9], [1543, 1225.9], [1542.9, 1199.9],
    [1534.1, 1199.6], [1534.1, 1195], [1528.2, 1194.9], [1528, 1199],
  ],
  [MAIN_SECOND_BLOCK_ID]: [
    [1563.8, 959.4], [1563.9, 1033.7], [1598.5, 1033.3],
    [1598.4, 1013.9], [1582.7, 1013.5], [1582.1, 959.2],
  ],
  [OLD_NATIONAL_BANK_ID]: [
    [1542.7, 1104.4], [1525.3, 1104.7], [1525.3, 1103.2],
    [1516.8, 1103.5], [1517.3, 1138.2], [1543.2, 1137.7],
  ],
  [FIFTH_THIRD_BANK_ID]: [
    [1567.5, 1280.1], [1567.9, 1304.9], [1582.4, 1304.7], [1582.3, 1296.4],
    [1599.8, 1296.1], [1599.6, 1285.4], [1584.8, 1285.6], [1584.7, 1279.9],
  ],
  [CITYBUS_CENTER_ID]: [
    [1570.8, 868.3], [1570.8, 871.4], [1622.6, 870.8], [1630, 870.7], [1630.1, 867.6],
  ],
  [GARAGE_NORTH_ID]: [
    [1582.1, 959.2], [1617.8, 959.1], [1618.2, 1013.3], [1582.7, 1013.5],
  ],
  [GARAGE_SOUTH_ID]: [
    [1562, 1160], [1561.5, 1236.1], [1599, 1235.9], [1599.1, 1197.8],
    [1593.4, 1197.5], [1593, 1168.1], [1599.9, 1167.6], [1599.1, 1158.6],
  ],
  [FERRY_BLOCK_ID]: [
    [1562.4, 924.3], [1563.4, 940.2], [1593.5, 939.5], [1593.3, 923.6],
    [1580.7, 923.9], [1580.6, 921], [1575.2, 921.1], [1575.3, 924],
  ],
  [MAIN_COLUMBIA_OFFICE_ID]: [
    [1561.2, 1069.4], [1561.7, 1118.7], [1601.8, 1118.4], [1601.3, 1069.1],
  ],
  [COLUMBIA_STOREFRONT_ID]: [
    [1508.8, 1158.9], [1509, 1172], [1542.7, 1171.6], [1542.4, 1158.6],
  ],
  [SOCIAL_SECURITY_ID]: [
    [1507.9, 1292.7], [1508.2, 1327.7], [1539.1, 1327.3], [1539.1, 1292.9],
  ],
};

// Finish attribute tags matching src/world.js finishMaterial:
// 0 = matte/stone/plaster, 1 = brick, 2 = glass, 3 = limestone/trim, 4 = metal/roof
function makeBatch() {
  const parts = [];
  function add(source, color, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0, pitch = 0, roll = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    if (roll) g.rotateZ(roll);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0, yaw = 0, tiltX = 0, tiltZ = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (tiltX) g.rotateX(tiltX);
    if (tiltZ) g.rotateZ(tiltZ);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function cone(r, h, segs, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.ConeGeometry(r, h, segs);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function extrude(ring, baseY, height, color, finish = 0) {
    if (!ring || ring.length < 3 || height <= 0) return;
    const shape = new T.Shape();
    shape.moveTo(ring[0][0], -ring[0][1]);
    for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i][0], -ring[i][1]);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, baseY, 0);
    add(g, color, finish);
  }
  function build(material, name, castShadow = false) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    merged.computeBoundingSphere();
    const mesh = new T.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  }
  return { add, box, cyl, cone, extrude, build };
}

function makeGlowBatch() {
  const parts = [];
  function add(source, color = '#ffdd94') {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color = '#ffdd94', yaw = 0, pitch = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color);
  }
  function sphere(r, x, y, z, color = '#ffe8b0', segs = 6) {
    const g = new T.SphereGeometry(r, segs, Math.max(4, segs - 1));
    g.translate(x, y, z);
    add(g, color);
  }
  function cyl(rt, rb, h, segs, x, y, z, color = '#fff2ce', yaw = 0, tiltX = 0, tiltZ = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (tiltX) g.rotateX(tiltX);
    if (tiltZ) g.rotateZ(tiltZ);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color);
  }
  function build(emissive, dayIntensity, nightIntensity, glowList, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    merged.computeBoundingSphere();
    const mat = new T.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      emissive,
      emissiveIntensity: dayIntensity,
      roughness: 0.34,
      metalness: 0.04,
    });
    glowList.push({ mat, day: dayIntensity, night: nightIntensity });
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    return mesh;
  }
  return { add, box, sphere, cyl, build };
}

// Single packed 1024x1024 signage texture atlas (1 texture, 1 draw call for ALL Downtown Lafayette signs)
function drawPigSilhouette(ctx, cx, cy, s, fillStyle = '#f6f7f8') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = fillStyle;
  ctx.strokeStyle = fillStyle;
  // Plump pig body
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head & cheek
  ctx.beginPath();
  ctx.arc(24, -4, 12.5, 0, Math.PI * 2);
  ctx.fill();
  // Snout
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(33, -7, 8, 9, 3) : ctx.rect(33, -7, 8, 9);
  ctx.fill();
  // Perked ear
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.lineTo(24, -24);
  ctx.lineTo(29, -13);
  ctx.closePath();
  ctx.fill();
  // 4 little legs
  const legXs = [-16, -7, 10, 18];
  for (const lx of legXs) {
    ctx.fillRect(lx - 2.6, 12, 5.2, 12);
  }
  // Curly tail
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -3);
  ctx.bezierCurveTo(-36, -12, -38, 3, -31, 4);
  ctx.stroke();
  ctx.restore();
}

const SIGN_SLOTS = [
  // Rows 0..7: 16 wide banner slots (504x72 inside 512x80 cells)
  { key: 'depot', rect: [4, 4, 504, 72], title: 'LAFAYETTE · BIG FOUR DEPOT', sub: 'HISTORIC 1902 STATION', bg: '#45201c', fg: '#f2e6cf', border: '#c8ab66', accent: '#c9aa63' },
  { key: 'amtrak', rect: [516, 4, 504, 72], title: 'AMTRAK', sub: 'CARDINAL · HOOSIER STATE', bg: '#153459', fg: '#f6f8fa', border: '#a82c2f', accent: '#76acd6' },
  { key: 'gateway', rect: [4, 84, 504, 72], title: 'HISTORIC DOWNTOWN LAFAYETTE', sub: 'RIEHLE PLAZA · EST. 1825', bg: '#1d2127', fg: '#e6ca80', border: '#c7a75b', accent: '#c7a75b' },
  { key: 'marq', rect: [516, 84, 504, 72], title: 'THE MARQ', sub: '101 MAIN · RIVERFRONT RESIDENCES', bg: '#22262c', fg: '#f0ece4', border: '#b8a06a', accent: '#c8c4bc' },
  { key: 'bru', rect: [4, 164, 504, 72], title: 'BRU burger bar', sub: '101 MAIN ST · CRAFT BURGERS & SPIRITS', bg: '#1e1d1f', fg: '#f5f4f0', border: '#2e6da8', accent: '#9ec4e6', sans: true },
  { key: 'oldnat', rect: [516, 164, 504, 72], title: 'OLD NATIONAL BANK', sub: '100 N. 2ND ST · DOWNTOWN LAFAYETTE', bg: '#143868', fg: '#f5f8fc', border: '#d8e0ea', accent: '#a8c2df', sans: true },
  { key: 'prestons', rect: [4, 244, 504, 72], title: "SGT. PRESTON'S OF THE NORTH", sub: '6 N. 2ND ST · PUB & BEER GARDEN', bg: '#183f2f', fg: '#f0e4cc', border: '#c8a85c', accent: '#c8a85c' },
  { key: 'redseven', rect: [516, 244, 504, 72], title: 'RedSeven', sub: 'KITCHEN + COCKTAIL · 200 MAIN ST', bg: '#18181b', fg: '#d64440', border: '#b84a45', accent: '#e7ddd0', italic: true },
  { key: 'vault', rect: [4, 324, 504, 72], title: '205 · THE VAULT', sub: 'BAR & BILLIARDS · N. 2ND ST', bg: '#1d1c1a', fg: '#f7f3ea', border: '#c9ad6a', accent: '#d9c28a', sans: true },
  { key: 'ritual', rect: [516, 324, 504, 72], title: 'RITUAL · COCKTAIL BAR', sub: '211 N. 2ND ST', bg: '#141518', fg: '#e5ca85', border: '#c5a55e', accent: '#ebe4d2', sans: true },
  { key: 'capo', rect: [4, 404, 504, 72], title: '210 · CAPO · STAR CITY COFFEE', sub: 'WINE BAR · ROASTERY & PATIO', bg: '#26201c', fg: '#f2e8d8', border: '#b89460', accent: '#d8bc90' },
  { key: 'centier', rect: [516, 404, 504, 72], title: 'Centier Bank', sub: '201 MAIN STREET', bg: '#f1f3f6', fg: '#154a8a', border: '#154a8a', accent: '#486b96', sans: true },
  { key: 'fifththird', rect: [4, 484, 504, 72], title: 'FIFTH THIRD BANK', sub: 'FINANCIAL CENTER', bg: '#193257', fg: '#f4f6f9', border: '#2c764e', accent: '#6bb089', sans: true },
  { key: 'citybus', rect: [516, 484, 504, 72], title: 'CITYBUS CENTER', sub: 'GREATER LAFAYETTE TRANSIT', bg: '#1c4a78', fg: '#f5f8fb', border: '#d4b154', accent: '#e3c46f', sans: true },
  { key: 'ferry200', rect: [4, 564, 504, 72], title: '200 Ferry St', sub: 'HISTORIC DOWNTOWN LAFAYETTE', bg: '#1d2024', fg: '#f2ead8', border: '#d4c9b2', accent: '#c9bfa8' },
  { key: 'fountain_trust', rect: [516, 564, 504, 72], title: 'FOUNTAIN TRUST CO.', sub: '302 FERRY ST · HISTORIC BUILDING', bg: '#2c241d', fg: '#e5d4a6', border: '#b89b5c', accent: '#cbb889' },
  // Row 8: Blind Pig canopy side + 2nd St small hanging blade signs
  { key: 'blindpig_side', rect: [4, 644, 504, 72], custom: 'blindpig_side' },
  { key: 'skinsol', rect: [516, 644, 248, 72], title: 'Skin+Sol', sub: '231 · SALON', bg: '#1e1d20', fg: '#f0e7d8', border: '#b89e78', accent: '#cfc1ab', sans: true },
  { key: 'society_yoga', rect: [772, 644, 248, 72], title: 'SOCIETY YOGA', sub: '217 N. 2ND', bg: '#f2f0ea', fg: '#1c1e22', border: '#1c1e22', accent: '#4a4e54', sans: true },
  // Bottom band (y = 720..1024): Dedicated aspect-matched emblems & vertical blades
  { key: 'bru_circle', rect: [4, 724, 240, 240], custom: 'bru_circle' },
  { key: 'blindpig_front', rect: [252, 724, 260, 220], custom: 'blindpig_front' },
  { key: 'blindpig_blade', rect: [520, 724, 240, 220], custom: 'blindpig_blade' },
  { key: 'redseven_blade', rect: [768, 724, 120, 292], custom: 'redseven_blade' },
  { key: 'marq_vert', rect: [896, 724, 120, 292], custom: 'marq_vert' },
];

function makeSignAtlasBatch(glowList) {
  const slotMap = new Map();
  SIGN_SLOTS.forEach((s) => slotMap.set(s.key, s));
  const geos = [];

  function addSign(key, x, y, z, w, h, nx, nz, doubleSided = false) {
    const slot = slotMap.get(key);
    if (!slot) return;
    const [px, py, pw, ph] = slot.rect;
    const u0 = px / 1024;
    const u1 = (px + pw) / 1024;
    const v1 = 1 - py / 1024;
    const v0 = 1 - (py + ph) / 1024;

    const pushFace = (fx, fz, offset) => {
      const yaw = Math.atan2(fx, fz);
      const raw = new T.PlaneGeometry(w, h);
      const uv = raw.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      }
      raw.rotateY(yaw);
      raw.translate(x + fx * offset, y, z + fz * offset);
      const g = raw.index ? raw.toNonIndexed() : raw;
      if (g !== raw) raw.dispose();
      geos.push(g);
    };

    const len = Math.hypot(nx, nz) || 1;
    const ux = nx / len, uz = nz / len;
    pushFace(ux, uz, 0.04);
    if (doubleSided) pushFace(-ux, -uz, 0.04);
  }

  function build(name) {
    if (!geos.length || typeof document === 'undefined') {
      for (const g of geos) g.dispose();
      return null;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(0, 0, 1024, 1024);

    for (const s of SIGN_SLOTS) {
      const [x, y, w, h] = s.rect;
      if (s.custom === 'blindpig_side') {
        ctx.fillStyle = '#1d4a32';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#e8eee9';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
        ctx.fillStyle = '#f6f8f6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 38px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('THE BLIND PIG', x + w * 0.5, y + h * 0.52);
        continue;
      }
      if (s.custom === 'bru_circle') {
        ctx.fillStyle = '#17202b';
        ctx.fillRect(x, y, w, h);
        const cx = x + w * 0.5, cy = y + h * 0.5, r = w * 0.44;
        ctx.fillStyle = '#1d69b8';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b9dcff';
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 66px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('BRU', cx, cy - 10);
        ctx.fillStyle = '#d7ebff';
        ctx.font = '700 20px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('BURGER BAR', cx, cy + 44);
        continue;
      }
      if (s.custom === 'blindpig_front') {
        ctx.fillStyle = '#1d4a32';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#d8e6dc';
        ctx.lineWidth = 5;
        ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
        drawPigSilhouette(ctx, x + w * 0.5 - 4, y + 72, 1.95, '#f7faf7');
        // Two crisp bold white down arrows (↓   ↓)
        for (const ax of [x + w * 0.30, x + w * 0.70]) {
          ctx.fillStyle = '#f7faf7';
          ctx.fillRect(ax - 7, y + 126, 14, 42);
          ctx.beginPath();
          ctx.moveTo(ax - 22, y + 164);
          ctx.lineTo(ax + 22, y + 164);
          ctx.lineTo(ax, y + 196);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#d4e8da';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('DOWNSTAIRS', x + w * 0.5, y + 154);
        continue;
      }
      if (s.custom === 'blindpig_blade') {
        ctx.fillStyle = '#181a1d';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#e2e6e8';
        ctx.lineWidth = 6;
        ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
        drawPigSilhouette(ctx, x + w * 0.5 - 4, y + 76, 1.85, '#f4f6f7');
        ctx.fillStyle = '#f6f8f9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 32px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('BLIND PIG', x + w * 0.5, y + 148);
        ctx.fillStyle = '#c8d6cc';
        ctx.font = '700 22px "Georgia", serif';
        ctx.fillText('· PUB ·', x + w * 0.5, y + 186);
        continue;
      }
      if (s.custom === 'redseven_blade') {
        ctx.fillStyle = '#161619';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#b84a45';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#d94440';
        ctx.font = 'italic 700 30px "Georgia", "Times New Roman", serif';
        ctx.fillText('Red', x + w * 0.5, y + 54);
        ctx.fillText('Seven', x + w * 0.5, y + 90);
        ctx.fillStyle = '#b84a45';
        ctx.fillRect(x + 22, y + 116, w - 44, 3);
        ctx.fillStyle = '#ece4d8';
        ctx.font = '700 20px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('BAR', x + w * 0.5, y + 150);
        ctx.fillText('&', x + w * 0.5, y + 184);
        ctx.fillText('GRILL', x + w * 0.5, y + 218);
        ctx.fillStyle = '#c9ab68';
        ctx.font = '700 16px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('200 MAIN', x + w * 0.5, y + 258);
        continue;
      }
      if (s.custom === 'marq_vert') {
        ctx.fillStyle = '#947961';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#e8e2d6';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
        ctx.fillStyle = '#f4f1ea';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 54px "Helvetica Neue", Arial, sans-serif';
        ['M', 'A', 'R', 'Q'].forEach((ch, idx) => {
          ctx.fillText(ch, x + w * 0.5, y + 48 + idx * 65);
        });
        continue;
      }

      ctx.fillStyle = s.bg;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = s.border;
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const family = s.sans ? '"Helvetica Neue", Arial, sans-serif' : '"Georgia", "Times New Roman", serif';
      const stylePrefix = s.italic ? 'italic 700' : '700';
      let fontSize = w < 300 ? 24 : 30;
      ctx.font = `${stylePrefix} ${fontSize}px ${family}`;
      const maxW = w - 24;
      const tw = ctx.measureText(s.title).width;
      if (tw > maxW) {
        fontSize = Math.max(15, Math.floor(fontSize * (maxW / tw)));
        ctx.font = `${stylePrefix} ${fontSize}px ${family}`;
      }
      ctx.fillStyle = s.fg;
      ctx.fillText(s.title, x + w * 0.5, y + (s.sub ? 27 : h * 0.52));

      if (s.sub) {
        ctx.fillStyle = s.accent;
        ctx.font = `600 ${w < 300 ? 13 : 14}px "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(s.sub, x + w * 0.5, y + 54);
      }
    }

    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;

    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    geos.length = 0;
    merged.computeBoundingSphere();

    const mat = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#fff2d8',
      emissiveIntensity: 0.14,
      roughness: 0.45,
      metalness: 0.08,
    });
    glowList.push({ mat, day: 0.14, night: 0.88 });
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    return mesh;
  }

  return { addSign, build };
}

function getBuildingData(world, id) {
  const rec = world.buildings?.find((b) => b.id === id);
  const ring = rec?.ring?.length >= 3 ? rec.ring : FALLBACK_RINGS[id];
  let minY = Infinity, maxY = -Infinity;
  let xMin = Infinity, xMax = -Infinity, zMin = Infinity, zMax = -Infinity;
  let sx = 0, sz = 0;
  for (const [x, z] of ring) {
    const gy = world.ground(x, z);
    if (gy < minY) minY = gy;
    if (gy > maxY) maxY = gy;
    if (x < xMin) xMin = x;
    if (x > xMax) xMax = x;
    if (z < zMin) zMin = z;
    if (z > zMax) zMax = z;
    sx += x;
    sz += z;
  }
  const n = ring.length;
  const cx = sx / n;
  const cz = sz / n;
  const cy = world.ground(cx, cz);
  const baseY = rec?.y !== undefined ? Math.min(rec.y, minY) : Math.min(minY, cy);
  const topY = (rec?.y !== undefined ? rec.y : cy) + (lafayetteHeights[id] || 12);
  return { ring, baseY, minY, maxY, topY, height: topY - baseY, cx, cz, xMin, xMax, zMin, zMax };
}

function ringEdges(ring) {
  let area2 = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    area2 += ax * bz - bx * az;
  }
  const sign = area2 >= 0 ? 1 : -1;
  const edges = [];
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = sign * uz;
    const nz = -sign * ux;
    const yaw = Math.atan2(-uz, ux);
    edges.push({ ax, az, bx, bz, mx: (ax + bx) * 0.5, mz: (az + bz) * 0.5, len, ux, uz, nx, nz, yaw });
  }
  return edges;
}

// High-craft historic Lafayette brick/limestone block facade generator along exact OSM footprint edges
function buildHistoricPolygonBlock(m, glow, b, opts) {
  const {
    wallColor = P.brickWarm,
    wallFinish = 1,
    baseColor = P.limestone,
    baseFinish = 3,
    trimColor = P.limestoneLight,
    corniceColor = P.iron,
    corniceFinish = 4,
    floors = 3,
    bayStep = 4.6,
    plinthH = 1.6,
    groundRetail = false,
    pilasters = false,
    glowTint = '#ffd382',
    skipEdge = null,
  } = opts;

  const sink = 1.5;
  const baseY = b.baseY;
  const topY = b.topY;
  const totalH = topY - baseY;

  // Main extruded core sunk 1.5m below lowest corner ground so zero floating walls on slopes
  m.extrude(b.ring, baseY - sink, totalH + sink, wallColor, wallFinish);
  m.extrude(b.ring, topY - 0.15, 0.25, P.slateDark, 4);

  const edges = ringEdges(b.ring);
  const floorStartY = baseY + (groundRetail ? 4.3 : plinthH + 0.6);
  const usableH = Math.max(2.6, topY - 1.2 - floorStartY);
  const upperFloors = Math.max(1, groundRetail ? floors - 1 : floors);
  const floorH = usableH / upperFloors;

  for (const e of edges) {
    // Dressed Indiana limestone foundation plinth
    m.box(e.len + 0.28, plinthH + sink, 0.34, e.mx + e.nx * 0.12, baseY + (plinthH - sink) * 0.5, e.mz + e.nz * 0.12, baseColor, baseFinish, e.yaw);
    if (groundRetail) {
      m.box(e.len + 0.34, 0.42, 0.44, e.mx + e.nx * 0.18, baseY + 4.15, e.mz + e.nz * 0.18, trimColor, 3, e.yaw);
    }
    // Projecting pressed-tin / stone cornice & parapet coping
    m.box(e.len + 0.48, 0.58, 0.68, e.mx + e.nx * 0.26, topY - 0.18, e.mz + e.nz * 0.26, corniceColor, corniceFinish, e.yaw);
    m.box(e.len + 0.32, 0.32, 0.42, e.mx + e.nx * 0.16, topY + 0.28, e.mz + e.nz * 0.16, trimColor, 3, e.yaw);

    if (e.len < 4.5 || (skipEdge && skipEdge(e))) continue;

    // Corner quoins / piers
    for (const end of [-0.5, 0.5]) {
      const px = e.mx + e.ux * (end * (e.len - 0.45)) + e.nx * 0.14;
      const pz = e.mz + e.uz * (end * (e.len - 0.45)) + e.nz * 0.14;
      m.box(0.55, totalH - 0.5, 0.32, px, baseY + totalH * 0.5, pz, trimColor, 3, e.yaw);
    }

    const bays = Math.max(1, Math.floor((e.len - 2.4) / bayStep));
    const span = e.len - 2.2;
    const step = span / bays;
    for (let i = 0; i < bays; i++) {
      const along = -span * 0.5 + (i + 0.5) * step;
      const bx = e.mx + e.ux * along;
      const bz = e.mz + e.uz * along;

      if (pilasters) {
        const px = e.mx + e.ux * (-span * 0.5 + i * step) + e.nx * 0.18;
        const pz = e.mz + e.uz * (-span * 0.5 + i * step) + e.nz * 0.18;
        m.box(0.46, totalH - 1.2, 0.36, px, baseY + totalH * 0.5, pz, trimColor, 3, e.yaw);
      }

      // Ground-floor retail glazing bays
      if (groundRetail) {
        const gw = Math.min(step * 0.72, 3.1);
        m.box(gw + 0.18, 2.85, 0.22, bx + e.nx * 0.08, baseY + 2.25, bz + e.nz * 0.08, P.iron, 4, e.yaw);
        glow.box(gw - 0.12, 2.45, 0.12, bx + e.nx * 0.16, baseY + 2.25, bz + e.nz * 0.16, glowTint, e.yaw);
      }

      // Upper rhythmic recessed windows with stone sills & lintels
      for (let f = 0; f < upperFloors; f++) {
        const wy = floorStartY + (f + 0.5) * floorH;
        const wh = Math.min(2.1, floorH * 0.62);
        const ww = Math.min(1.65, step * 0.44);
        m.box(ww + 0.22, 0.22, 0.34, bx + e.nx * 0.14, wy - wh * 0.5 - 0.08, bz + e.nz * 0.14, trimColor, 3, e.yaw);
        m.box(ww + 0.28, 0.28, 0.36, bx + e.nx * 0.15, wy + wh * 0.5 + 0.12, bz + e.nz * 0.15, trimColor, 3, e.yaw);
        m.box(ww + 0.12, wh + 0.06, 0.18, bx + e.nx * 0.07, wy, bz + e.nz * 0.07, P.glassDark, 2, e.yaw);
        if ((i * 7 + f * 3 + Math.round(e.mx)) % 3 !== 0) {
          glow.box(ww - 0.16, wh - 0.18, 0.10, bx + e.nx * 0.14, wy, bz + e.nz * 0.14, glowTint, e.yaw);
        }
      }
    }
  }
}

// ============================================================================
// 1. HISTORIC 1902 BIG FOUR DEPOT / LAFAYETTE AMTRAK STATION (283273586)
// ============================================================================
function buildBigFourDepot(m, glow, signs, world) {
  const b = getBuildingData(world, DEPOT_ID);
  const cx = 1499.2;
  const cz = 1015.2;
  // Local frame: +X = East toward Riehle Plaza (0.9281, 0.3724), +Z = South-Southwest along tracks (-0.3724, 0.9281)
  const wx = 0.9281, wz = 0.3724;
  const ux = -0.3724, uz = 0.9281;
  const yaw = Math.atan2(-wz, wx); // -0.3816 rad
  const toW = (lx, lz) => [cx + wx * lx + ux * lz, cz + wz * lx + uz * lz];
  const baseY = b.baseY;
  const sink = 1.6;
  const W = 13.0;
  const L = 37.0;

  const pBox = (bw, bh, bd, lx, ly, lz, col, fin = 0, pitch = 0, roll = 0) => {
    const [x, z] = toW(lx, lz);
    m.box(bw, bh, bd, x, baseY + ly, z, col, fin, yaw, pitch, roll);
  };
  const pGlow = (bw, bh, bd, lx, ly, lz, col = '#ffda8a') => {
    const [x, z] = toW(lx, lz);
    glow.box(bw, bh, bd, x, baseY + ly, z, col, yaw);
  };

  // Rough-cut buff Indiana limestone ashlar foundation plinth (sunk 1.6m below lowest ground)
  pBox(W + 0.56, 1.75 + sink, L + 0.56, 0, (1.75 - sink) * 0.5, 0, P.limestoneRough, 3);
  pBox(W + 0.78, 0.30, L + 0.78, 0, 1.82, 0, P.limestoneLight, 3);

  // Weathered dark red-brown Richardsonian Romanesque brick walls
  pBox(W, 5.2, L, 0, 1.75 + 2.6, 0, P.brickDepot, 1);
  // Central projecting ticket-hall pavilion (facing Riehle Plaza & tracks)
  pBox(W + 1.25, 6.0, 12.4, 0, 1.75 + 3.0, 0, P.brickDepot, 1);
  pBox(W + 1.55, 0.34, 12.75, 0, 1.82, 0, P.limestoneLight, 3);
  pBox(W + 1.45, 0.32, 12.65, 0, 5.05, 0, P.limestone, 3);

  // Limestone belt courses & weathered corner stone quoins
  pBox(W + 0.26, 0.28, L + 0.26, 0, 4.92, 0, P.limestone, 3);
  pBox(W + 0.36, 0.36, L + 0.36, 0, 6.82, 0, P.limestoneLight, 3);
  for (const sx of [-W * 0.5, W * 0.5]) {
    for (const sz of [-L * 0.5, L * 0.5]) {
      for (let q = 0; q < 6; q++) {
        const qz = sz > 0 ? sz - 0.38 : sz + 0.38;
        const qx = sx > 0 ? sx - 0.14 : sx + 0.14;
        pBox(0.58, 0.42, 0.88, qx, 2.15 + q * 0.82, qz, P.limestoneLight, 3);
      }
    }
  }

  // Authentic Richardsonian Romanesque Round-Arched Station Windows (radial stone voussoirs)
  const winZs = [-14.8, -11.4, -8.0, -3.6, 0, 3.6, 8.0, 11.4, 14.8];
  for (const side of [-1, 1]) {
    for (const lz of winZs) {
      const inPav = Math.abs(lz) < 5.5;
      const lx = side * (inPav ? W * 0.5 + 0.64 : W * 0.5 + 0.04);
      const ww = inPav ? 2.15 : 1.75;
      const wh = inPav ? 2.85 : 2.45;
      const wy = inPav ? 3.50 : 3.42;
      const archR = ww * 0.5 + 0.14;
      const springY = wy + wh * 0.5 - 0.12;
      // Stone sill & impost blocks
      pBox(0.36, 0.24, ww + 0.44, lx + side * 0.08, wy - wh * 0.5 - 0.08, lz, P.limestoneLight, 3);
      pBox(0.34, 0.22, 0.38, lx + side * 0.08, springY, lz - ww * 0.5 - 0.12, P.limestoneLight, 3);
      pBox(0.34, 0.22, 0.38, lx + side * 0.08, springY, lz + ww * 0.5 + 0.12, P.limestoneLight, 3);
      // 5 radial Romanesque limestone arch voussoirs forming a true semicircular arch
      for (let v = 0; v < 5; v++) {
        const ang = ((v + 0.5) / 5) * Math.PI;
        const vz = lz + Math.cos(ang) * archR;
        const vy = springY + Math.sin(ang) * archR;
        pBox(0.34, 0.34, 0.46, lx + side * 0.09, vy, vz, v === 2 ? P.limestoneLight : P.limestoneRough, 3, ang - Math.PI * 0.5, 0);
      }
      // Dark bronze window casing, warm illuminated station glass & arched fanlight transom
      pBox(0.24, wh, ww + 0.1, lx, wy, lz, P.iron, 4);
      pGlow(0.14, wh - 0.22, ww - 0.18, lx + side * 0.09, wy, lz, '#ffd47e');
      pGlow(0.14, archR * 0.68, ww * 0.72, lx + side * 0.09, springY + archR * 0.35, lz, '#ffd47e');
      pBox(0.26, 0.10, ww, lx + side * 0.08, wy + 0.35, lz, P.iron, 4);
      pBox(0.26, wh, 0.10, lx + side * 0.08, wy, lz, P.iron, 4);
    }
  }
  // North & South end arched windows
  for (const end of [-1, 1]) {
    for (const lx of [-3.2, 0, 3.2]) {
      const lz = end * (L * 0.5 + 0.04);
      pBox(1.95, 0.24, 0.34, lx, 2.12, lz + end * 0.08, P.limestoneLight, 3);
      pBox(2.1, 0.52, 0.36, lx, 4.98, lz + end * 0.08, P.limestoneRough, 3);
      pGlow(1.55, 2.45, 0.14, lx, 3.48, lz + end * 0.10, '#ffd47e');
    }
  }

  // Steep dark-grey slate hipped roof with deep overhanging eaves & carved timber/stone corbel brackets
  const eavesW = W + 2.8;
  const eavesL = L + 2.8;
  pBox(eavesW, 0.36, eavesL, 0, 7.06, 0, P.slateDark, 4);
  // Carved eaves corbel brackets along east & west rooflines
  for (let lz = -17.5; lz <= 17.5; lz += 2.5) {
    for (const side of [-1, 1]) {
      pBox(1.15, 0.42, 0.24, side * (W * 0.5 + 0.55), 6.72, lz, P.bronze, 4);
    }
  }
  // Smooth 4-sided pitched hipped dark-grey slate roof (true sloped geometry, zero stepped blocks!)
  {
    const hw = eavesW * 0.5, hl = eavesL * 0.5;
    const rw = 0.35, rl = L * 0.32;
    const y0 = 7.22, y1 = 11.15;
    const ptW = (lx, ly, lz) => {
      const [wxp, wzp] = toW(lx, lz);
      return [wxp, baseY + ly, wzp];
    };
    const bNW = ptW(-hw, y0, -hl), bNE = ptW(hw, y0, -hl), bSE = ptW(hw, y0, hl), bSW = ptW(-hw, y0, hl);
    const tNW = ptW(-rw, y1, -rl), tNE = ptW(rw, y1, -rl), tSE = ptW(rw, y1, rl), tSW = ptW(-rw, y1, rl);
    const roofCoords = [];
    const pushQuad = (a, b, c, d) => {
      roofCoords.push(...a, ...b, ...c, ...a, ...c, ...d);
    };
    // East, West, North, South sloped slate roof planes + narrow ridge top
    pushQuad(bNE, bSE, tSE, tNE);
    pushQuad(bSW, bNW, tNW, tSW);
    pushQuad(bNW, bNE, tNE, tNW);
    pushQuad(bSE, bSW, tSW, tSE);
    pushQuad(tNW, tNE, tSE, tSW);
    const roofGeo = new T.BufferGeometry();
    roofGeo.setAttribute('position', new T.Float32BufferAttribute(roofCoords, 3));
    roofGeo.computeVertexNormals();
    m.add(roofGeo, P.slate, 4);
  }
  // Copper/bronze ridge crest
  pBox(0.55, 0.36, L * 0.65, 0, 11.24, 0, P.bronze, 4);

  // Tall Historic Weathered Brick Chimney with corbeled limestone cap on the NW roof slope
  pBox(1.65, 5.6, 1.65, -3.4, 10.6, -11.8, P.brickDepotDark, 1);
  pBox(2.05, 0.36, 2.05, -3.4, 13.45, -11.8, P.limestone, 3);
  pBox(1.85, 0.42, 1.85, -3.4, 13.8, -11.8, P.brickDepot, 1);
  pBox(2.15, 0.24, 2.15, -3.4, 14.08, -11.8, P.limestoneLight, 3);

  // 4 Pitched Slate Roof Dormers (2 East facing Riehle Plaza, 2 West facing Amtrak tracks)
  for (const side of [-1, 1]) {
    for (const lz of [-9.5, 9.5]) {
      const lx = side * 4.2;
      pBox(2.4, 1.85, 2.6, lx, 8.75, lz, P.brickDepotDark, 1);
      pBox(2.75, 0.34, 3.05, lx, 9.85, lz, P.slateDark, 4);
      pBox(2.2, 0.68, 2.05, lx, 10.28, lz, P.slate, 4);
      pGlow(0.18, 1.15, 1.35, lx + side * 1.18, 8.70, lz, '#ffda90');
    }
  }

  // Iconic Central Brass-Trimmed Clock Cupola crowning the Big Four Depot
  pBox(5.2, 1.95, 5.2, 0, 11.35, 0, P.brickDepot, 1);
  pBox(5.6, 0.34, 5.6, 0, 12.42, 0, P.limestoneLight, 3);
  pBox(4.3, 2.55, 4.3, 0, 13.75, 0, P.limestone, 3);
  // 4 Illuminated Clock Faces with brass rims & iron hands
  for (const [cxOff, czOff, isX] of [[2.22, 0, true], [-2.22, 0, true], [0, 2.22, false], [0, -2.22, false]]) {
    const [fx, fz] = toW(cxOff, czOff);
    const tiltZ = isX ? Math.PI * 0.5 : 0;
    const tiltX = isX ? 0 : Math.PI * 0.5;
    m.cyl(1.18, 1.18, 0.16, 12, fx, baseY + 13.82, fz, P.gold, 4, yaw, tiltX, tiltZ);
    glow.cyl(0.98, 0.98, 0.19, 12, fx, baseY + 13.82, fz, '#fff3d2', yaw, tiltX, tiltZ);
    if (isX) {
      pBox(0.24, 0.68, 0.08, cxOff + Math.sign(cxOff) * 0.06, 14.05, czOff, P.iron, 4);
      pBox(0.24, 0.08, 0.52, cxOff + Math.sign(cxOff) * 0.06, 13.82, czOff + 0.18, P.iron, 4);
    } else {
      pBox(0.08, 0.68, 0.24, cxOff, 14.05, czOff + Math.sign(czOff) * 0.06, P.iron, 4);
      pBox(0.52, 0.08, 0.24, cxOff + 0.18, 13.82, czOff + Math.sign(czOff) * 0.06, P.iron, 4);
    }
  }
  pBox(4.8, 0.36, 4.8, 0, 15.1, 0, P.bronze, 4);
  const [cpX, cpZ] = toW(0, 0);
  m.cyl(1.4, 2.2, 1.35, 8, cpX, baseY + 15.95, cpZ, P.copper, 4, yaw);
  m.cone(1.45, 1.85, 8, cpX, baseY + 17.5, cpZ, P.bronze, 4, yaw);
  m.cyl(0.06, 0.12, 1.5, 6, cpX, baseY + 18.9, cpZ, P.goldBright, 4);

  // East Riehle Plaza Entrance Portico & Sign Canopy
  pBox(2.5, 5.0, 7.8, W * 0.5 + 1.5, 2.5, 0, P.limestoneRough, 3);
  pBox(2.9, 0.44, 8.4, W * 0.5 + 1.5, 5.2, 0, P.slateDark, 4);
  pGlow(0.18, 3.1, 4.2, W * 0.5 + 2.72, 2.05, 0, '#ffd984');
  const [eSignX, eSignZ] = toW(W * 0.5 + 3.0, 0);
  signs.addSign('depot', eSignX, baseY + 5.82, eSignZ, 7.4, 1.25, wx, wz);
  const [eAmX, eAmZ] = toW(W * 0.5 + 3.0, 8.2);
  signs.addSign('amtrak', eAmX, baseY + 4.85, eAmZ, 4.4, 0.85, wx, wz);

  // West Trackside Raised Concrete Amtrak Boarding Platform + Open Steel-Truss Platform Canopy
  // Canopy hugs the historic Depot west facade; raised concrete boarding platform & safety-yellow
  // tactile warning edge align seamlessly to lafayetteRailX(z) + 2.05m so the Amtrak Cardinal
  // glides right beside the platform edge with realistic ~0.40m boarding gap and zero clip.
  const platInnerX = -W * 0.5;
  const canopyOuterX = -12.45;
  const canopyW = Math.abs(canopyOuterX - platInnerX);
  const canopyCx = (platInnerX + canopyOuterX) * 0.5;
  const platTopY = baseY + 0.74;
  // Depot west facade X(z) runs from (1500.06, 995.61) to (1486.28, 1029.95)
  const depotWestWallX = (z) => 1500.06 + (z - 995.61) * -0.4013;
  const platZ0 = 990.0;
  const platZ1 = 1032.0;
  const platSteps = 14;
  const platRing = [];
  const yellowRing = [];
  for (let i = 0; i <= platSteps; i++) {
    const z = platZ0 + (platZ1 - platZ0) * (i / platSteps);
    const xEdge = lafayetteRailX(z) + 2.05;
    platRing.push([xEdge, z]);
    yellowRing.push([xEdge, z]);
  }
  for (let i = platSteps; i >= 0; i--) {
    const z = platZ0 + (platZ1 - platZ0) * (i / platSteps);
    platRing.push([depotWestWallX(z) + 0.35, z]);
    yellowRing.push([lafayetteRailX(z) + 2.51, z]);
  }
  // Raised monolithic concrete boarding platform sunk cleanly 2.4m into terrain
  m.extrude(platRing, platTopY - 2.4, 2.4, P.concrete, 0);
  // Crisp safety-yellow tactile warning strip along full trackside boarding edge
  m.extrude(yellowRing, platTopY - 0.01, 0.06, P.safetyYellow, 0);
  // Sloped dark standing-seam steel canopy roof & timber underside
  pBox(canopyW + 1.0, 0.22, L + 3.0, canopyCx - 0.2, 4.68, 0, P.slateDark, 4, 0, -0.09);
  pBox(canopyW + 0.7, 0.12, L + 2.6, canopyCx - 0.2, 4.50, 0, P.wood, 0, 0, -0.09);
  // Longitudinal steel eaves girder & ridge purlin
  pBox(0.24, 0.34, L + 2.8, canopyOuterX + 1.0, 4.22, 0, P.iron, 4);
  pBox(0.20, 0.24, L + 2.8, canopyCx, 4.32, 0, P.iron, 4);
  // Open steel-truss cross-bents, cast-iron columns & angled diagonal knee braces
  for (let lz = -17.5; lz <= 17.5; lz += 5.0) {
    const [colX, colZ] = toW(canopyOuterX + 1.0, lz);
    m.cyl(0.14, 0.18, 3.60, 8, colX, platTopY + 1.88, colZ, P.iron, 4);
    m.box(0.48, 0.48, 0.48, colX, platTopY + 0.24, colZ, P.limestoneRough, 3, yaw);
    // Horizontal steel truss bottom chord & diagonal web braces spanning depot wall to column
    pBox(canopyW - 0.8, 0.16, 0.14, canopyCx + 0.2, 4.02, lz, P.iron, 4);
    pBox(1.55, 0.12, 0.12, canopyOuterX + 1.65, 3.62, lz, P.iron, 4, 0, 0.62);
    pBox(1.55, 0.12, 0.12, platInnerX - 0.65, 3.62, lz, P.iron, 4, 0, -0.62);
    // Warm pendant station globe under truss canopy
    const [gx, gz] = toW(canopyCx, lz);
    glow.sphere(0.19, gx, baseY + 4.08, gz, '#ffe5a4', 6);
  }
  // Trackside Signage facing Myers Bridge & Amtrak passengers
  const [wSignX, wSignZ] = toW(canopyOuterX - 0.4, 0);
  signs.addSign('depot', wSignX, baseY + 5.08, wSignZ, 7.6, 1.25, -wx, -wz);
  const [wAmX, wAmZ] = toW(canopyOuterX - 0.4, -12.0);
  signs.addSign('amtrak', wAmX, baseY + 5.08, wAmZ, 4.4, 0.85, -wx, -wz);
}

// Smooth railroad subgrade elevation along lafayetteRailX(z) using world.baseGround (NEVER world.ground)
// so ballast, timber ties, steel rails & Amtrak train stay cleanly in the -27.45m carved trench
// 5.5m underneath MYERS_OVERPASS (-21.96m) with zero DEM bump or bridge-deck climb.
function railBedY(groundFn, z) {
  const rawAt = (zv) => groundFn(lafayetteRailX(zv), zv);
  const g0 = rawAt(z);
  if (z >= 990 && z <= 1094) {
    const avg = (rawAt(z - 8) + rawAt(z - 4) + g0 + rawAt(z + 4) + rawAt(z + 8)) * 0.2;
    const wSmooth = T.MathUtils.smoothstep(z, 990, 998) * (1 - T.MathUtils.smoothstep(z, 1084, 1094));
    const wClamp = T.MathUtils.smoothstep(z, 998, 1005) * (1 - T.MathUtils.smoothstep(z, 1075, 1086));
    const ySmooth = g0 + (avg - g0) * wSmooth;
    const yClamped = Math.min(ySmooth, -26.80);
    return ySmooth + (yClamped - ySmooth) * wClamp;
  }
  return g0;
}

// ============================================================================
// 2. RAILROAD CORRIDOR, GRADE CROSSINGS, SAFETY FENCING & ANIMATED AMTRAK TRAIN
// ============================================================================
function addGradeCrossing(m, glow, groundFn, cx, cz, trackYaw, roadDirYaw, dualSided = true, withBungalow = true) {
  // Forward along track (+Z rotated by trackYaw) and right/east perpendicular (+X rotated by trackYaw)
  const ux = Math.sin(trackYaw);
  const uz = Math.cos(trackYaw);
  const rx = Math.cos(trackYaw);
  const rz = -Math.sin(trackYaw);
  const cy = railBedY(groundFn, cz);
  // Twin steel rails in buildTracksAndAmtrakTrain follow exact road slope cleanly without a flat unsloped pad clipping angled streets.

  // Authentic railroad crossing signal masts + red-and-white striped gate arms + twin glowing red warning lamps
  const sides = dualSided ? [-1, 1] : [1];
  for (const side of sides) {
    // Offset cleanly outside track ballast & on the approaching shoulder of the street
    const mx = cx + rx * (side * 3.15) - ux * (side * 4.4);
    const mz = cz + rz * (side * 3.15) - uz * (side * 4.4);
    const my = groundFn(mx, mz);

    // Concrete mast base + galvanized steel signal pole
    m.box(0.55, 0.45, 0.55, mx, my + 0.22, mz, P.concreteDark, 0, trackYaw);
    m.cyl(0.08, 0.10, 4.35, 6, mx, my + 2.38, mz, P.steelLight, 4);
    // Black-and-white RAILROAD CROSSING X-crossbuck blades
    m.box(1.38, 0.20, 0.06, mx, my + 3.88, mz, P.gateWhite, 0, roadDirYaw, 0, 0.52);
    m.box(1.38, 0.20, 0.06, mx, my + 3.88, mz, P.gateWhite, 0, roadDirYaw, 0, -0.52);
    // Horizontal signal lamp crossbar + twin hooded ruby-red warning flashers
    m.box(1.15, 0.09, 0.09, mx, my + 2.88, mz, P.iron, 4, roadDirYaw);
    for (const loff of [-0.42, 0.42]) {
      const lx = mx + Math.cos(roadDirYaw) * loff;
      const lz = mz - Math.sin(roadDirYaw) * loff;
      m.cyl(0.18, 0.18, 0.16, 8, lx, my + 2.88, lz, P.iron, 4, roadDirYaw, Math.PI * 0.5, 0);
      glow.sphere(0.14, lx, my + 2.88, lz, '#ff3838', 6);
    }

    // Crossing gate counterweight mechanism box + red-and-white striped raised wooden gate arm (vertical/angled at 76 deg)
    const gx = mx - rx * (side * 0.48);
    const gz = mz - rz * (side * 0.48);
    m.box(0.46, 1.05, 0.46, gx, my + 0.65, gz, P.steel, 4, trackYaw);
    // Alternating red & white striped gate arm segments (raised cleanly so cars/players can pass freely)
    const armLen = 4.6;
    const armSegs = 6;
    const segL = armLen / armSegs;
    const armTilt = side * 0.22; // tilted slightly inward from vertical (authentic resting raised gate!)
    for (let k = 0; k < armSegs; k++) {
      const d = 0.65 + (k + 0.5) * segL;
      const ax = gx - rx * (Math.sin(armTilt) * d);
      const az = gz - rz * (Math.sin(armTilt) * d);
      const ay = my + 1.15 + Math.cos(armTilt) * d;
      const col = k % 2 === 0 ? P.gateRed : P.gateWhite;
      m.box(0.14, segL + 0.02, 0.08, ax, ay, az, col, 0, trackYaw, 0, armTilt);
    }
    // Counterweight steel arms at base of gate
    m.box(0.85, 0.14, 0.14, gx + rx * (side * 0.45), my + 1.05, gz + rz * (side * 0.45), P.iron, 4, trackYaw);
  }
  // Silver-grey steel railroad signal relay bungalow tucked beside east crossing quadrant (omitted on diagonal South St)
  if (withBungalow) {
    const bx = cx + rx * 4.9 + ux * 5.8;
    const bz = cz + rz * 4.9 + uz * 5.8;
    const by = groundFn(bx, bz);
    m.box(1.9, 2.2, 2.2, bx, by + 1.05, bz, P.steelLight, 4, trackYaw);
    m.box(2.05, 0.18, 2.35, bx, by + 2.22, bz, P.steel, 4, trackYaw);
  }
}

function buildTracksAndAmtrakTrain(m, glow, world, material, glowList) {
  // CRITICAL: Always sample world.baseGround (NEVER world.ground) so railroad tracks, ties,
  // ballast, fencing, and the Amtrak train stay down in the -27.45m carved trench 5.5m BELOW
  // MYERS_OVERPASS (-21.96m) instead of climbing onto the elevated pedestrian viaduct!
  const groundFn = world.baseGround || world.ground;

  // Continuous railroad centerline from north of Ferry St (z = 885) through Big Four Depot,
  // straight through the center of MYERS_OVERPASS (z = 1046, x = 1466.1, y = -27.45m),
  // and south through Columbia St (z = 1149.6) & South St (z = 1231.4) to z = 1270.
  const trackPts = [];
  for (let z = 885.0; z <= 1270.0; z += (z >= 1004 && z <= 1074 ? 3.0 : 4.0)) {
    trackPts.push([lafayetteRailX(z), z]);
  }

  // Render continuous crushed grey-brown granite ballast, weathered creosote wooden ties & gleaming twin steel rails
  for (let i = 0; i < trackPts.length - 1; i++) {
    const [ax, az] = trackPts[i];
    const [bx, bz] = trackPts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const tx = dx / len, tz = dz / len;
    // Right-hand side (+X local) perpendicular to forward (+Z = tx, tz): (tz, -tx)
    const rx = tz, rz = -tx;
    const segYaw = Math.atan2(tx, tz);
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    const ya = railBedY(groundFn, az);
    const yb = railBedY(groundFn, bz);
    const ym = (ya + yb) * 0.5;
    const slope = Math.atan2(yb - ya, len);
    const chord = Math.hypot(len, yb - ya) + 0.18;

    const inStreetCrossing =
      Math.abs(mz - 949.5) < 5.5 ||
      Math.abs(mz - 1149.6) < 6.0 ||
      Math.abs(mz - 1231.4) < 8.5;

    if (inStreetCrossing) {
      // Flush street grade crossing: twin embedded steel rails following exact road slope (+0.304 top), zero raised ballast/tie ridge!
      for (const side of [-0.72, 0.72]) {
        m.box(0.11, 0.08, chord, mx + rx * side, ym + 0.264, mz + rz * side, P.railSteel, 4, segYaw, -slope);
      }
      continue;
    }

    // Stepped crushed grey-brown granite ballast shoulder (sunk cleanly into terrain)
    m.box(4.6, 0.72, chord, mx, ym - 0.30, mz, P.ballastEdge, 0, segYaw, -slope);
    m.box(3.5, 0.32, chord, mx, ym - 0.04, mz, P.ballast, 0, segYaw, -slope);

    // Gleaming twin parallel steel rails (1.435m standard gauge => +/-0.72m; rail head top = ym + 0.275)
    for (const side of [-0.72, 0.72]) {
      m.box(0.11, 0.15, chord, mx + rx * side, ym + 0.20, mz + rz * side, P.railSteel, 4, segYaw, -slope);
    }

    // Creosote wooden railroad sleepers (ties) spaced ~1.45m along segment
    const nTies = Math.max(1, Math.round(len / 1.45));
    for (let k = 0; k < nTies; k++) {
      const t = (k + 0.5) / nTies;
      const px = ax + dx * t;
      const pz = az + dz * t;
      const py = railBedY(groundFn, pz);
      m.box(2.55, 0.12, 0.25, px, py + 0.12, pz, P.tieWood, 0, segYaw, -slope);
    }
  }

  // Black wrought-iron railroad corridor safety fencing cleanly east of tracks (x = lafayetteRailX(z) + 3.4)
  // Stay strictly clear of tracks, Big Four Depot platform (z = 990..1032), and MYERS_OVERPASS/ramps (z = 1044..1060, x >= 1479)
  const fenceRuns = [
    [955.0, 992.0],
    [1036.0, 1044.0],
    [1060.0, 1138.0],
  ];
  for (const [zStart, zEnd] of fenceRuns) {
    const segs = Math.max(2, Math.round((zEnd - zStart) / 3.6));
    const dzStep = (zEnd - zStart) / segs;
    for (let i = 0; i < segs; i++) {
      const za = zStart + i * dzStep;
      const zb = za + dzStep;
      const zm = (za + zb) * 0.5;
      const ax = lafayetteRailX(za) + 3.4;
      const bx = lafayetteRailX(zb) + 3.4;
      const mx = (ax + bx) * 0.5;
      const ya = groundFn(ax, za);
      const yb = groundFn(bx, zb);
      const ym = (ya + yb) * 0.5;
      const segLen = Math.hypot(bx - ax, zb - za);
      const segYaw = Math.atan2(bx - ax, zb - za);
      const slope = Math.atan2(yb - ya, segLen);
      // Fence post at start
      m.box(0.11, 1.32, 0.11, ax, ya + 0.62, za, P.iron, 4, segYaw);
      // Top & bottom wrought-iron horizontal rails + slender mid pickets
      m.box(0.06, 0.07, segLen + 0.04, mx, ym + 1.18, zm, P.iron, 4, segYaw, -slope);
      m.box(0.06, 0.07, segLen + 0.04, mx, ym + 0.24, zm, P.iron, 4, segYaw, -slope);
      for (const frac of [0.25, 0.5, 0.75]) {
        const pz = za + dzStep * frac;
        const px = lafayetteRailX(pz) + 3.4;
        const py = groundFn(px, pz);
        m.box(0.04, 0.96, 0.04, px, py + 0.72, pz, P.iron, 4, segYaw);
      }
    }
    const ex = lafayetteRailX(zEnd) + 3.4;
    const ey = groundFn(ex, zEnd);
    const endYaw = Math.atan2(lafayetteRailX(zEnd) - lafayetteRailX(zEnd - 2), 2);
    m.box(0.11, 1.32, 0.11, ex, ey + 0.62, zEnd, P.iron, 4, endYaw);
  }

  // Authentic Railroad Grade Crossings (red-and-white striped gate arms, crossbucks & twin glowing red warning lamps)
  // NOTE: Myers Pedestrian Bridge Overpass provides grade-separated crossing at Riehle Plaza (no conflicting crossing at z=1030).
  const railYawAt = (z) => Math.atan2(lafayetteRailX(z + 2) - lafayetteRailX(z - 2), 4);
  // 1) Ferry St crossing (z = 949.5)
  addGradeCrossing(m, glow, groundFn, lafayetteRailX(949.5), 949.5, railYawAt(949.5), Math.PI * 0.5, true);
  // 2) Columbia St highway grade crossing (z = 1149.6)
  addGradeCrossing(m, glow, groundFn, lafayetteRailX(1149.6), 1149.6, railYawAt(1149.6), Math.PI * 0.5, true);
  // 3) South St highway grade crossing (exact OSM roadway intersection at z = 1231.4; omit bungalow so diagonal road lanes stay 100% clear!)
  addGradeCrossing(m, glow, groundFn, lafayetteRailX(1231.4), 1231.4, railYawAt(1231.4), Math.PI * 0.5 - 0.433, false, false);

  // ---- ANIMATED AMTRAK PASSENGER TRAIN (GE Genesis P42DC + 3 Fluted Stainless-Steel Coaches) ----
  // 2 draw calls total: 1 body mesh + 1 glowing headlights/windows/marker lights mesh
  const trainGroup = new T.Group();
  trainGroup.name = 'Amtrak Cardinal / Hoosier State Train';
  const tm = makeBatch();
  const tg = makeGlowBatch();

  // Consist in local coords (local y = 0 sits flush on top of steel rail heads; +Z = forward southbound):
  // 1) Lead GE Genesis P42DC Locomotive (15.4m long: z = +11.6 to +27.0)
  const locoZ = 19.3;
  // Dark underframe fuel tank, air reservoirs & 2-axle Blomberg/Krupp bogies with wheelsets seated at y = 0
  tm.box(2.74, 0.58, 14.4, 0, 0.72, locoZ, P.iron, 4);
  tm.box(2.35, 0.48, 4.6, 0, 0.44, locoZ - 0.2, P.slateDark, 4); // fuel tank
  for (const bz of [locoZ - 4.7, locoZ + 4.3]) {
    tm.box(2.86, 0.48, 3.1, 0, 0.44, bz, P.slateDark, 4);
    for (const wzOff of [-0.96, 0.96]) {
      for (const sx of [-0.72, 0.72]) {
        // Steel wheel (radius 0.42 -> center at y = 0.42 => bottom at y = 0.00 dead-flush on rail head!)
        tm.cyl(0.42, 0.42, 0.16, 10, sx, 0.42, bz + wzOff, P.railSteel, 4, 0, 0, Math.PI * 0.5);
        tm.box(0.18, 0.22, 0.24, sx * 1.18, 0.42, bz + wzOff, P.iron, 4); // axle journal box
      }
    }
  }
  // Main monocoque metallic aluminum-silver carbody
  tm.box(3.04, 2.86, 12.8, 0, 2.38, locoZ - 0.7, P.amtrakSilver, 4);
  // Subtle chamfered upper roof bevel + Amtrak Midnight Blue roof band
  tm.box(2.68, 0.36, 12.9, 0, 3.96, locoZ - 0.65, P.amtrakBlue, 4);
  tm.box(3.08, 0.56, 13.0, 0, 3.68, locoZ - 0.6, P.amtrakBlue, 4);
  // Signature Phase V reflective crimson-red sill stripe + midnight-blue lower stripe
  tm.box(3.08, 0.18, 12.9, 0, 1.24, locoZ - 0.65, P.amtrakRed, 4);
  tm.box(3.08, 0.24, 12.9, 0, 1.48, locoZ - 0.65, P.amtrakBlue, 4);
  // Fluted rear radiator intake grilles along both sides
  for (const sx of [-1.54, 1.54]) {
    tm.box(0.06, 1.05, 4.4, sx, 2.85, locoZ - 4.2, P.slateDark, 4);
    tm.box(0.08, 0.74, 1.75, sx, 3.04, locoZ + 4.85, P.glassDark, 2); // side cab window
  }
  // Iconic faceted GE Genesis P42DC aerodynamic wedge nose (+Z front)
  tm.box(2.90, 2.48, 2.2, 0, 2.24, locoZ + 6.35, P.amtrakBlue, 4, 0, 0.16);
  tm.box(2.74, 1.22, 1.75, 0, 1.40, locoZ + 7.22, P.amtrakBlue, 4, 0, 0.26);
  tm.box(2.58, 0.42, 1.0, 0, 1.22, locoZ + 7.65, P.amtrakRed, 4); // nose red reflector bar
  // Steel snowplow pilot & front knuckle coupler
  tm.box(2.84, 0.62, 0.92, 0, 0.54, locoZ + 7.45, P.steel, 4, 0, 0.36);
  tm.box(0.42, 0.34, 0.68, 0, 0.88, locoZ + 8.05, P.iron, 4);
  // Split dark-tinted cab windshield + center mullion + brow visor
  tm.box(2.38, 0.78, 0.24, 0, 3.10, locoZ + 6.82, P.glassDark, 2, 0, -0.22);
  tm.box(0.14, 0.82, 0.28, 0, 3.10, locoZ + 6.88, P.amtrakBlue, 4, 0, -0.22);
  // Rooftop exhaust stack, dynamic brake blister, AC pod & 3-chime Nathan K5LA air horn (low-profile P42DC <= 4.20m)
  tm.box(1.55, 0.22, 3.4, 0, 4.08, locoZ - 2.6, P.slateDark, 4);
  tm.cyl(0.20, 0.24, 0.24, 8, 0, 4.10, locoZ + 0.8, P.iron, 4);
  tm.box(0.55, 0.16, 0.65, 0, 4.12, locoZ + 3.8, P.steelLight, 4); // K5LA air horn
  // Glowing Twin Headlights + Ditch Lights + Illuminated Numberboards
  tg.sphere(0.23, -0.44, 2.52, locoZ + 7.55, '#f2f8ff', 6);
  tg.sphere(0.23, 0.44, 2.52, locoZ + 7.55, '#f2f8ff', 6);
  tg.sphere(0.18, -0.98, 1.42, locoZ + 7.98, '#e8f4ff', 6);
  tg.sphere(0.18, 0.98, 1.42, locoZ + 7.98, '#e8f4ff', 6);
  tg.box(1.18, 0.22, 0.14, 0, 3.65, locoZ + 6.68, '#ffefc0');

  // 2) Three Fluted Stainless-Steel Superliner / Amfleet Passenger Coaches
  const coachCenters = [4.9, -8.1, -21.1];
  for (let c = 0; c < coachCenters.length; c++) {
    const czLocal = coachCenters[c];
    // Ribbed black rubber vestibule diaphragm connecting adjacent cars
    tm.box(2.15, 2.82, 0.92, 0, 2.26, czLocal + 6.5, P.iron, 0);
    // Heavy underframe, equipment boxes & 2-axle passenger bogies with wheels seated at y = 0
    tm.box(2.74, 0.54, 11.85, 0, 0.66, czLocal, P.iron, 4);
    tm.box(2.25, 0.38, 3.6, 0, 0.42, czLocal, P.slateDark, 4); // under-floor battery/HVAC pack
    for (const bz of [czLocal - 4.0, czLocal + 4.0]) {
      tm.box(2.82, 0.44, 2.45, 0, 0.42, bz, P.slateDark, 4);
      for (const wzOff of [-0.80, 0.80]) {
        for (const sx of [-0.72, 0.72]) {
          tm.cyl(0.38, 0.38, 0.14, 8, sx, 0.38, bz + wzOff, P.railSteel, 4, 0, 0, Math.PI * 0.5);
        }
      }
    }
    // Fluted stainless-steel passenger carbody + horizontal corrugation rib accents
    tm.box(3.04, 2.94, 12.15, 0, 2.38, czLocal, P.amtrakStainless, 4);
    tm.box(3.08, 0.10, 12.12, 0, 1.78, czLocal, P.amtrakFlute, 4);
    tm.box(3.08, 0.10, 12.12, 0, 1.98, czLocal, P.amtrakFlute, 4);
    tm.box(3.08, 0.10, 12.12, 0, 3.22, czLocal, P.amtrakFlute, 4);
    // Curved metallic roof crown + rooftop HVAC humps
    tm.box(2.68, 0.30, 12.1, 0, 3.94, czLocal, P.amtrakSilver, 4);
    tm.box(1.68, 0.18, 2.6, 0, 4.12, czLocal - 2.2, P.steel, 4);
    tm.box(1.68, 0.18, 2.2, 0, 4.12, czLocal + 2.6, P.steel, 4);
    // Authentic Amtrak Phase V dark-blue window stripe & reflective red sill stripe
    tm.box(3.08, 1.06, 12.12, 0, 2.58, czLocal, P.amtrakBlue, 4);
    tm.box(3.08, 0.15, 12.12, 0, 1.32, czLocal, P.amtrakRed, 4);
    tm.box(3.08, 0.18, 12.12, 0, 1.52, czLocal, P.amtrakBlue, 4);
    // Warm Evening-Lit Interior Passenger Windows (6 bays per side + vestibule door window)
    for (const sx of [-1.55, 1.55]) {
      for (let wIdx = 0; wIdx < 6; wIdx++) {
        const wzWin = czLocal - 4.45 + wIdx * 1.78;
        tg.box(0.08, 0.66, 1.16, sx, 2.58, wzWin, '#ffda84');
      }
    }
    // End rear vestibule door & twin ruby-red marker taillights on the tail coach
    if (c === coachCenters.length - 1) {
      tm.box(0.95, 2.15, 0.12, 0, 2.05, czLocal - 6.10, P.slateDark, 4);
      tg.sphere(0.18, -0.98, 2.25, czLocal - 6.15, '#ff4040', 6);
      tg.sphere(0.18, 0.98, 2.25, czLocal - 6.15, '#ff4040', 6);
    }
  }

  const bodyMesh = tm.build(material, 'Amtrak Train Body', true);
  if (bodyMesh) trainGroup.add(bodyMesh);
  const lightsMesh = tg.build('#ffe2a8', 0.45, 1.85, glowList, 'Amtrak Train Lights');
  if (lightsMesh) trainGroup.add(lightsMesh);

  // Seat wheels dead-flush on top of the steel rail heads (railBedY + 0.275) along lafayetteRailX(z)
  // Uses world.baseGround via railBedY so the train glides cleanly 5.5m UNDERNEATH MYERS_OVERPASS (y ≈ -27.18m)!
  function placeTrain(zCenter) {
    const mx = lafayetteRailX(zCenter);
    const zF = zCenter + 12.0;
    const zR = zCenter - 12.0;
    const fx = lafayetteRailX(zF);
    const rx = lafayetteRailX(zR);
    const segYaw = Math.atan2(fx - rx, zF - zR);
    const ym = railBedY(groundFn, zCenter);
    const yf = railBedY(groundFn, zF);
    const yr = railBedY(groundFn, zR);
    const railTopY = Math.max(ym, (yf + yr) * 0.5) + 0.275;
    const horizDist = Math.hypot(fx - rx, zF - zR);
    const slope = Math.atan2(yf - yr, horizDist);
    trainGroup.position.set(mx, railTopY, zCenter);
    trainGroup.rotation.set(-slope, segYaw, 0, 'YXZ');
  }
  trainGroup.userData.placeTrain = placeTrain;
  placeTrain(1002.0);

  return { trainGroup, placeTrain };
}

// ============================================================================
// 3. RIEHLE PLAZA, GATEWAY ARCH, FOUNTAIN, STRING LIGHTS & BISTRO TABLES
// ============================================================================
// Exact OSM circular Riehle Plaza pedestrian polygon (#4907) owned by world.js (+0.281)
// so our brick promenade apron kisses its rim cleanly with zero overlap or Z-fighting.
const RIEHLE_CIRCLE_RING = [
  [1514.5, 1035.4], [1516.6, 1038.9], [1520.1, 1041.6], [1524.9, 1042.0],
  [1529.7, 1040.3], [1532.2, 1037.1], [1535.7, 1028.8], [1538.1, 1021.4],
  [1537.9, 1016.7], [1535.9, 1012.5], [1532.8, 1010.2], [1530.0, 1009.6],
  [1527.0, 1009.8], [1524.0, 1010.9], [1519.8, 1014.4], [1516.2, 1018.6],
  [1514.4, 1022.5], [1513.8, 1026.6], [1513.8, 1031.7],
];

function pointInRing2D(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function buildRiehlePlaza(m, glow, signs, world) {
  const groundFn = world.baseGround || world.ground;

  // 3A) Cleanly bordered Herringbone Brick Promenade Entry Apron:
  // Connects Myers East Grand Staircase foot (1490.2, 1051.5) -> HISTORIC DOWNTOWN LAFAYETTE
  // Gateway Arch (1492.0, 1051.8) -> Big Four Depot East Entrance Portico (1512, 1018) &
  // Riehle Plaza stone circle SW rim (1515, 1042).
  // Sampled strictly on a fine <=2.5m grid at y = baseGround + 0.305 (safely above terrain & grass overlays),
  // leaving world.js's crisp circular Riehle Plaza stone pavers (#4907) 100% unobstructed!
  const depotEastWallX = (z) => 1512.12 + (z - 1000.45) * -0.4013;
  const inPromenadeApron = (x, z) => {
    // Strictly avoid circular Riehle Plaza stone polygon (#4907) & 2nd St asphalt/sidewalk
    if (x >= 1522.0) return false;
    if (pointInRing2D(x, z, RIEHLE_CIRCLE_RING)) return false;
    // 1) Main East-West Gateway Entry Promenade through the Arch (1489.5..1521.5, z = 1047.4..1056.2)
    if (x >= 1489.5 && x <= 1521.5 && z >= 1047.4 && z <= 1056.2) return true;
    // 2) North Connector Apron linking Gateway Promenade -> Riehle Plaza SW rim (1515, 1042) & Depot East Portico (1508..1513, 1018)
    if (z >= 1014.0 && z < 1047.4) {
      const westLimit = z <= 1035.5
        ? depotEastWallX(z) + 0.45
        : depotEastWallX(1035.5) + 0.45 + ((z - 1035.5) / (1047.4 - 1035.5)) * 1.1;
      const eastLimit = z >= 1041.2 ? 1521.5 : 1516.8;
      if (x >= westLimit && x <= eastLimit) return true;
    }
    return false;
  };

  const paverA = [];
  const paverB = [];
  const gridStep = 2.2;
  const xMin = 1489.5, xMax = 1521.5;
  const zMin = 1014.0, zMax = 1056.2;
  const nxSteps = Math.ceil((xMax - xMin) / gridStep);
  const nzSteps = Math.ceil((zMax - zMin) / gridStep);
  const dx = (xMax - xMin) / nxSteps;
  const dz = (zMax - zMin) / nzSteps;
  for (let ix = 0; ix < nxSteps; ix++) {
    for (let iz = 0; iz < nzSteps; iz++) {
      const ax = xMin + ix * dx, bx = ax + dx;
      const az = zMin + iz * dz, bz = az + dz;
      const cx = (ax + bx) * 0.5, cz = (az + bz) * 0.5;
      if (!inPromenadeApron(cx, cz)) continue;
      // Exclude any corner that pokes inside the circular Riehle Plaza stone pavers (#4907)
      if (
        pointInRing2D(ax, az, RIEHLE_CIRCLE_RING) ||
        pointInRing2D(bx, az, RIEHLE_CIRCLE_RING) ||
        pointInRing2D(bx, bz, RIEHLE_CIRCLE_RING) ||
        pointInRing2D(ax, bz, RIEHLE_CIRCLE_RING)
      ) continue;
      const y00 = groundFn(ax, az) + 0.305;
      const y10 = groundFn(bx, az) + 0.305;
      const y11 = groundFn(bx, bz) + 0.305;
      const y01 = groundFn(ax, bz) + 0.305;
      // Alternating herringbone-inspired brick paver tone across fine grid
      const dst = (ix + iz) % 2 === 0 ? paverA : paverB;
      dst.push(ax, y00, az, ax, y01, bz, bx, y11, bz, ax, y00, az, bx, y11, bz, bx, y10, az);
    }
  }
  for (const [arr, col] of [[paverA, P.brickPaver], [paverB, P.brickPaverDark]]) {
    if (!arr.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    m.add(g, col, 1);
  }
  // Neat buff Indiana limestone border curbs framing the north & south edges of the Entry Promenade
  const addCurbRun = (x0, z0, x1, z1) => {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const segs = Math.max(1, Math.round(dist / 3.2));
    const yawC = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs, tm = (t0 + t1) * 0.5;
      const xa = x0 + (x1 - x0) * t0, za = z0 + (z1 - z0) * t0;
      const xb = x0 + (x1 - x0) * t1, zb = z0 + (z1 - z0) * t1;
      const xm = x0 + (x1 - x0) * tm, zm = z0 + (z1 - z0) * tm;
      const ya = groundFn(xa, za), yb = groundFn(xb, zb), ym = (ya + yb) * 0.5;
      const segL = Math.hypot(xb - xa, zb - za);
      const roll = Math.atan2(yb - ya, segL);
      m.box(segL + 0.06, 0.42, 0.36, xm, ym + 0.16, zm, P.limestone, 3, yawC, 0, roll);
    }
  };
  // South border curb of Gateway Entry Promenade (Arch south pier to east promenade edge)
  addCurbRun(1492.8, 1056.35, 1521.6, 1056.35);
  // North border curb west of Depot connector (Arch north pier to connector corner)
  addCurbRun(1492.8, 1047.25, 1499.6, 1047.25);
  // West border curb between Depot SE corner and Gateway Promenade north edge
  addCurbRun(1498.8, 1035.5, 1499.6, 1047.25);
  // East border curb closing the Entry Promenade cleanly south of Riehle Plaza circle
  addCurbRun(1521.65, 1043.0, 1521.65, 1056.35);

  // 3B) "HISTORIC DOWNTOWN LAFAYETTE" Ornate Wrought-Iron & Gold Pedestrian Gateway Arch at (1492.0, 1051.8)
  // Aligned directly with the foot of the Myers East Grand Staircase (1490.2, 1051.5)
  const gx = 1492.0;
  const gz = 1051.8;
  const gHalfSpan = 4.6;
  const gyN = groundFn(gx, gz - gHalfSpan);
  const gyS = groundFn(gx, gz + gHalfSpan);
  const gBaseY = Math.max(gyN, gyS);
  for (const side of [-1, 1]) {
    const pz = gz + side * gHalfSpan;
    const py = groundFn(gx, pz);
    m.box(1.35, 2.4, 1.35, gx, py + 0.5, pz, P.limestoneRough, 3);
    m.box(1.08, 3.6, 1.08, gx, py + 3.1, pz, P.brickDepot, 1);
    m.box(1.38, 0.36, 1.38, gx, py + 5.05, pz, P.limestoneLight, 3);
    m.cyl(0.14, 0.24, 0.72, 6, gx, py + 5.55, pz, P.iron, 4);
    glow.sphere(0.28, gx, py + 6.10, pz, '#ffe7a6', 7);
  }
  const archSegs = 10;
  for (let i = 0; i < archSegs; i++) {
    const u0 = -1 + (2 * i) / archSegs;
    const u1 = -1 + (2 * (i + 1)) / archSegs;
    const za = gz + u0 * gHalfSpan;
    const zb = gz + u1 * gHalfSpan;
    const zm = (za + zb) * 0.5;
    const ya = gBaseY + 5.15 + 1.55 * (1 - u0 * u0);
    const yb = gBaseY + 5.15 + 1.55 * (1 - u1 * u1);
    const ym = (ya + yb) * 0.5;
    const segL = Math.hypot(zb - za, yb - ya) + 0.08;
    const pitch = Math.atan2(yb - ya, zb - za);
    m.box(0.42, 0.28, segL, gx, ym, zm, P.iron, 4, 0, -pitch);
    m.box(0.30, 0.16, segL, gx, ym + 0.72, zm, P.iron, 4, 0, -pitch);
    m.box(0.14, 0.70, 0.14, gx, ym + 0.36, zm, P.gold, 4);
  }
  m.box(0.42, 1.28, 7.2, gx, gBaseY + 6.25, gz, P.iron, 4);
  m.box(0.48, 0.12, 7.4, gx, gBaseY + 6.92, gz, P.gold, 4);
  m.box(0.48, 0.12, 7.4, gx, gBaseY + 5.58, gz, P.gold, 4);
  signs.addSign('gateway', gx - 0.24, gBaseY + 6.25, gz, 6.9, 1.12, -1, 0, false);
  signs.addSign('gateway', gx + 0.24, gBaseY + 6.25, gz, 6.9, 1.12, 1, 0, false);

  // 3C) Central Riehle Plaza Fountain & Performance Pavilion (1526.0, 1026.0)
  const fx = 1526.0, fz = 1026.0;
  const fy = world.ground(fx, fz);
  m.cyl(4.65, 4.85, 0.65, 12, fx, fy + 0.18, fz, P.limestoneDark, 3);
  m.cyl(4.15, 4.25, 0.85, 12, fx, fy + 0.52, fz, P.limestone, 3);
  m.cyl(3.55, 3.55, 0.16, 12, fx, fy + 0.78, fz, P.waterBlue, 2);
  m.cyl(0.65, 0.85, 1.45, 10, fx, fy + 1.48, fz, P.limestoneLight, 3);
  m.cyl(1.95, 0.95, 0.34, 12, fx, fy + 2.25, fz, P.bronze, 4);
  m.cyl(0.38, 0.48, 1.15, 10, fx, fy + 2.88, fz, P.limestoneLight, 3);
  m.cyl(1.05, 0.45, 0.24, 10, fx, fy + 3.45, fz, P.bronze, 4);
  m.cone(0.35, 0.78, 8, fx, fy + 3.92, fz, P.gold, 4);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    glow.sphere(0.18, fx + Math.cos(a) * 2.2, fy + 0.95, fz + Math.sin(a) * 2.2, '#ffe7a6', 5);
  }
  glow.sphere(0.24, fx, fy + 4.35, fz, '#fff3cf', 6);

  // 3D) Plaza Benches & Outdoor Bistro Tables with Muted Canvas Umbrellas
  const benchRing = [
    [1526.0, 1019.6, 0],
    [1526.0, 1032.4, Math.PI],
    [1519.6, 1026.0, Math.PI * 0.5],
    [1532.4, 1026.0, -Math.PI * 0.5],
    [1515.5, 1044.5, 0],
    [1534.0, 1046.5, 0],
  ];
  for (const [bx, bz, byaw] of benchRing) {
    const by = world.ground(bx, bz);
    m.box(2.3, 0.11, 0.54, bx, by + 0.52, bz, P.wood, 0, byaw);
    m.box(2.3, 0.42, 0.09, bx - Math.sin(byaw) * 0.24, by + 0.78, bz - Math.cos(byaw) * 0.24, P.wood, 0, byaw);
    for (const s of [-0.88, 0.88]) {
      m.box(0.12, 0.48, 0.48, bx + Math.cos(byaw) * s, by + 0.28, bz - Math.sin(byaw) * s, P.iron, 4, byaw);
    }
  }
  const bistroSpots = [
    [1517.0, 1014.5, P.burgundy],
    [1522.0, 1012.5, P.emerald],
    [1535.5, 1015.5, P.cream],
    [1538.0, 1023.0, P.burgundy],
    [1537.0, 1036.0, P.emerald],
    [1517.5, 1036.5, P.cream],
  ];
  for (const [tx, tz, umbCol] of bistroSpots) {
    const ty = world.ground(tx, tz);
    m.cyl(0.62, 0.62, 0.08, 8, tx, ty + 0.78, tz, P.woodLight, 0);
    m.cyl(0.06, 0.08, 0.78, 6, tx, ty + 0.39, tz, P.iron, 4);
    m.cyl(0.04, 0.05, 2.35, 6, tx, ty + 1.55, tz, P.iron, 4);
    m.cone(1.28, 0.52, 8, tx, ty + 2.65, tz, umbCol, 0);
  }

  // 3E) Vintage Lafayette Globe Streetlamps + Overhead Festooned Café String Lights crisscrossing Riehle Plaza
  const plazaPoles = [
    [1512.5, 1011.0],
    [1526.0, 1009.5],
    [1541.5, 1011.5],
    [1543.5, 1026.0],
    [1542.5, 1042.0],
    [1526.0, 1044.5],
    [1511.5, 1042.5],
    [1512.0, 1026.5],
    [1502.5, 1047.0],
    [1542.5, 1053.0],
  ];
  const poleTops = [];
  for (const [px, pz] of plazaPoles) {
    const py = world.ground(px, pz);
    m.cyl(0.14, 0.24, 0.75, 7, px, py + 0.37, pz, P.iron, 4);
    m.cyl(0.07, 0.11, 3.85, 6, px, py + 2.55, pz, P.iron, 4);
    m.cyl(0.18, 0.10, 0.22, 6, px, py + 4.48, pz, P.gold, 4);
    glow.sphere(0.26, px, py + 4.78, pz, '#ffe7a4', 7);
    poleTops.push([px, py + 4.35, pz]);
  }
  const stringRuns = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0],
    [0, 3], [2, 5], [1, 7], [4, 6], [6, 8], [4, 9], [5, 9],
  ];
  for (const [ia, ib] of stringRuns) {
    const [ax, ay, az] = poleTops[ia];
    const [bx, by, bz] = poleTops[ib];
    const dist = Math.hypot(bx - ax, bz - az);
    const bulbs = Math.max(4, Math.floor(dist / 2.6));
    const sag = Math.min(1.05, dist * 0.055);
    for (let s = 0; s < 3; s++) {
      const t0 = s / 3, t1 = (s + 1) / 3;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
      const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const y0 = ay + (by - ay) * t0 - sag * 4 * t0 * (1 - t0);
      const y1 = ay + (by - ay) * t1 - sag * 4 * t1 * (1 - t1);
      const segL = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
      const cyaw = Math.atan2(-(z1 - z0), x1 - x0);
      const cpitch = Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0));
      m.box(segL, 0.03, 0.03, (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5, P.iron, 4, cyaw, 0, cpitch);
    }
    for (let k = 1; k < bulbs; k++) {
      const t = k / bulbs;
      const bxP = ax + (bx - ax) * t;
      const bzP = az + (bz - az) * t;
      const byP = ay + (by - ay) * t - sag * 4 * t * (1 - t) - 0.12;
      glow.sphere(0.11, bxP, byP, bzP, '#ffeaad', 5);
    }
  }
}

// ============================================================================
// 4. THE MARQ RIVERFRONT APARTMENTS + BRU BURGER BAR (888185694)
// ============================================================================
function buildMarqAndBru(m, glow, signs, world) {
  const b = getBuildingData(world, MARQ_ID);
  const groundFn = world.baseGround || world.ground;
  const sink = 1.5;
  const baseY = b.baseY;
  const podiumH = 4.5;
  const topY = b.topY;
  const upperH = topY - (baseY + podiumH);

  // Ground floor (0..4.5m): dark charcoal-brown brick podium
  m.extrude(b.ring, baseY - sink, podiumH + sink, P.brickCharcoal, 1);
  // Crisp light-gray ground-floor cornice belt at y = 4.5m
  m.extrude(b.ring, baseY + podiumH - 0.08, 0.42, P.precastLight, 3);
  // Upper 4 floors (4.5..18.2m): off-white architectural core clad with slate-blue/gray & off-white panels
  m.extrude(b.ring, baseY + podiumH + 0.32, upperH - 0.32, P.marqWhite, 0);
  // Dark recessed roof membrane + rooftop mechanical penthouse
  m.extrude(b.ring, topY - 0.12, 0.18, P.slateDark, 4);
  m.box(15.5, 2.0, 9.5, 1516.0, topY + 1.0, 1074.0, P.steel, 4);
  m.box(8.0, 1.5, 6.2, 1500.5, topY + 0.75, 1114.0, P.steelLight, 4);

  const edges = ringEdges(b.ring);
  for (const e of edges) {
    // Flat overhanging white fascia roof (#eceae4)
    m.box(e.len + 1.05, 0.48, 0.95, e.mx + e.nx * 0.42, topY + 0.08, e.mz + e.nz * 0.42, P.precastWhite, 4, e.yaw);
    m.box(e.len + 0.55, 0.24, 0.36, e.mx + e.nx * 0.16, baseY + podiumH + 0.14, e.mz + e.nz * 0.16, P.precastLight, 3, e.yaw);

    if (e.len < 5.0) continue;

    // Dark brown brick corner framing piers
    for (const end of [-0.5, 0.5]) {
      const px = e.mx + e.ux * (end * (e.len - 0.95)) + e.nx * 0.14;
      const pz = e.mz + e.uz * (end * (e.len - 0.95)) + e.nz * 0.14;
      m.box(1.9, upperH - 0.35, 0.30, px, baseY + podiumH + 0.35 + (upperH - 0.35) * 0.5, pz, P.brickPierDark, 1, e.yaw);
    }

    const bays = Math.max(1, Math.floor((e.len - 3.2) / 5.4));
    const span = e.len - 3.0;
    const step = span / bays;
    const resFloorH = (upperH - 0.75) / 4;

    for (let i = 0; i < bays; i++) {
      const along = -span * 0.5 + (i + 0.5) * step;
      const bx = e.mx + e.ux * along;
      const bz = e.mz + e.uz * along;

      // Alternating slate-blue/gray (#62727e) and off-white (#e3dfd6) fiber-cement panel bays
      const isSlateBay = i % 2 === 0;
      const panelCol = isSlateBay ? P.marqSlate : P.marqWhite;
      m.box(step - 0.85, upperH - 0.55, 0.18, bx + e.nx * 0.08, baseY + podiumH + 0.35 + (upperH - 0.55) * 0.5, bz + e.nz * 0.08, panelCol, 0, e.yaw);

      // Vertical dark brown brick piers separating architectural panel bays
      if (i > 0) {
        const pierAlong = -span * 0.5 + i * step;
        const ppx = e.mx + e.ux * pierAlong + e.nx * 0.15;
        const ppz = e.mz + e.uz * pierAlong + e.nz * 0.15;
        m.box(0.88, upperH - 0.35, 0.32, ppx, baseY + podiumH + 0.35 + (upperH - 0.35) * 0.5, ppz, P.brickPierDark, 1, e.yaw);
      }

      // Ground-floor dark-mullioned glazing
      const gw = Math.min(step * 0.76, 3.8);
      m.box(gw + 0.18, 3.45, 0.20, bx + e.nx * 0.08, baseY + 2.2, bz + e.nz * 0.08, P.iron, 4, e.yaw);
      m.box(0.09, 3.45, 0.24, bx + e.nx * 0.11, baseY + 2.2, bz + e.nz * 0.11, P.iron, 4, e.yaw);
      glow.box(gw - 0.16, 3.05, 0.12, bx + e.nx * 0.15, baseY + 2.2, bz + e.nz * 0.15, '#ffd482', e.yaw);

      // Upper 4 residential floors: crisp windows + silver-gray metal balconies
      for (let f = 0; f < 4; f++) {
        const wy = baseY + podiumH + 0.55 + (f + 0.5) * resFloorH;
        const ww = Math.min(step * 0.58, 2.75);
        m.box(ww + 0.12, resFloorH * 0.66, 0.18, bx + e.nx * 0.12, wy, bz + e.nz * 0.12, P.iron, 4, e.yaw);
        m.box(ww - 0.06, resFloorH * 0.58, 0.20, bx + e.nx * 0.14, wy, bz + e.nz * 0.14, P.glassDark, 2, e.yaw);
        if ((i * 5 + f * 3) % 3 !== 0) {
          glow.box(ww - 0.24, resFloorH * 0.50, 0.10, bx + e.nx * 0.19, wy, bz + e.nz * 0.19, '#ffd888', e.yaw);
        }
        // Silver-gray metal balconies on alternating street-facing bays
        if (isSlateBay && e.len > 14) {
          const balY = wy - resFloorH * 0.42;
          m.box(ww + 0.48, 0.14, 1.12, bx + e.nx * 0.62, balY, bz + e.nz * 0.62, P.silverTrim, 4, e.yaw);
          m.box(ww + 0.50, 0.07, 0.08, bx + e.nx * 1.14, balY + 0.94, bz + e.nz * 1.14, P.silverTrim, 4, e.yaw);
          m.box(ww + 0.50, 0.05, 0.06, bx + e.nx * 1.14, balY + 0.52, bz + e.nz * 1.14, P.silverTrim, 4, e.yaw);
          for (const s of [-0.5, -0.25, 0, 0.25, 0.5]) {
            const rx = bx + e.ux * (s * (ww + 0.36)) + e.nx * 1.14;
            const rz = bz + e.uz * (s * (ww + 0.36)) + e.nz * 1.14;
            m.box(0.06, 0.96, 0.06, rx, balY + 0.48, rz, P.silverTrim, 4, e.yaw);
          }
        }
      }
    }
  }

  // Tall tan/brown brick stair tower at the south junction (x ≈ 1542, z ≈ 1104) reading M A R Q vertically
  const stX = 1541.9, stZ = 1102.6;
  const stH = topY - baseY + 2.6;
  m.box(4.6, stH + sink, 4.4, stX, baseY + (stH - sink) * 0.5, stZ, P.brickTanTower, 1);
  m.box(5.1, 0.42, 4.9, stX, baseY + stH + 0.16, stZ, P.precastWhite, 4);
  signs.addSign('marq_vert', stX + 2.34, baseY + stH - 4.4, stZ, 2.3, 5.6, 1, 0);
  signs.addSign('marq_vert', stX, baseY + stH - 4.4, stZ - 2.24, 2.3, 5.6, 0, -1);

  // "101" address plaque on the light-gray ground-floor cornice band + main MARQ sign
  const bruY = groundFn(1539.1, 1063.0);
  m.box(1.6, 0.72, 0.16, 1543.55, bruY + 4.62, 1064.2, P.iron, 4);
  m.box(1.42, 0.56, 0.18, 1543.58, bruY + 4.62, 1064.2, P.precastWhite, 3);
  signs.addSign('marq', 1514.5, bruY + 5.25, 1063.2, 6.4, 1.05, 0, -1);

  // BRU BURGER BAR (101 Main St): enclosed black-framed glass patio on north Main St / Riehle Plaza side (z = 1060..1063.1)
  const patX0 = 1527.2, patX1 = 1543.2, patZ0 = 1060.0, patZ1 = 1063.1;
  const patCx = (patX0 + patX1) * 0.5, patW = patX1 - patX0;
  const patCz = (patZ0 + patZ1) * 0.5, patD = patZ1 - patZ0;
  // Patio floor slab, black steel canopy fascia & perimeter glass enclosure frames
  m.box(patW + 0.2, 0.28, patD + 0.2, patCx, bruY + 0.24, patCz, P.concreteDark, 0);
  m.box(patW + 0.4, 0.34, patD + 0.45, patCx, bruY + 3.95, patCz, P.iron, 4);
  m.box(patW + 0.45, 0.10, patD + 0.5, patCx, bruY + 4.14, patCz, P.silverTrim, 4);
  // Black-framed glass windscreens enclosing the Main St patio
  m.box(patW - 0.2, 2.45, 0.08, patCx, bruY + 2.15, patZ0 + 0.06, P.glassBlue, 2);
  m.box(patW, 0.95, 0.16, patCx, bruY + 0.78, patZ0 + 0.06, P.iron, 4);
  m.box(0.08, 2.45, patD - 0.1, patX0 + 0.06, bruY + 2.15, patCz, P.glassBlue, 2);
  m.box(0.08, 2.45, patD - 0.1, patX1 - 0.06, bruY + 2.15, patCz, P.glassBlue, 2);
  for (let x = patX0; x <= patX1 + 0.05; x += patW / 5) {
    m.box(0.14, 3.85, 0.14, x, bruY + 2.02, patZ0 + 0.06, P.iron, 4);
  }
  for (let x = 1529.0; x <= 1541.5; x += 3.1) {
    const py = groundFn(x, 1061.5);
    glow.sphere(0.14, x, bruY + 3.70, 1061.5, '#ffd478', 5);
    m.cyl(0.50, 0.50, 0.08, 8, x, py + 0.96, 1061.5, P.woodLight, 0);
    m.cyl(0.05, 0.06, 0.72, 6, x, py + 0.60, 1061.5, P.iron, 4);
  }
  // Crisp white "BRU burger bar" stencil signage on Main St & N. 2nd St
  signs.addSign('bru', patCx, bruY + 4.65, patZ0 - 0.05, 6.2, 1.05, 0, -1);
  m.box(2.2, 0.28, 11.2, 1544.5, bruY + 4.15, 1069.2, P.iron, 4);
  signs.addSign('bru', 1544.7, bruY + 4.85, 1069.2, 5.4, 0.98, 1, 0);

  // Iconic glowing blue circular BRU corner sign at NE corner (1544.1, 1062.4)
  m.box(0.95, 0.14, 0.14, 1543.7, bruY + 5.75, 1062.7, P.iron, 4, -Math.PI * 0.25);
  m.cyl(0.98, 0.98, 0.22, 16, 1544.2, bruY + 5.75, 1062.2, P.centierBlue, 4, Math.PI * 0.25, Math.PI * 0.5, 0);
  signs.addSign('bru_circle', 1544.2, bruY + 5.75, 1062.2, 1.72, 1.72, 0.707, -0.707, true);
}

// ============================================================================
// 5. SGT. PRESTON'S OF THE NORTH (283537207) — 6 N. 2nd St Historic Pub & Beer Garden
// ============================================================================
function buildSgtPrestons(m, glow, signs, world) {
  const b = getBuildingData(world, SGT_PRESTONS_ID);
  const groundFn = world.baseGround || world.ground;
  const sink = 1.5;
  const baseY = b.baseY;
  const topY = b.topY;
  const totalH = topY - baseY;

  // 3-story warm red-brown brick core
  m.extrude(b.ring, baseY - sink, totalH + sink, P.brickRust, 1);
  m.extrude(b.ring, topY - 0.15, 0.22, P.slateDark, 4);

  const edges = ringEdges(b.ring);
  for (const e of edges) {
    // Ground-floor dark forest-green wood storefront framing & light limestone belt cornice
    m.box(e.len + 0.22, 0.55 + sink, 0.28, e.mx + e.nx * 0.10, baseY + (0.55 - sink) * 0.5, e.mz + e.nz * 0.10, P.limestoneDark, 3, e.yaw);
    m.box(e.len + 0.34, 0.44, 0.44, e.mx + e.nx * 0.18, baseY + 4.10, e.mz + e.nz * 0.18, P.limestoneLight, 3, e.yaw);
    // Dark forest-green parapet cornice with warm brass accent trim
    m.box(e.len + 0.50, 0.68, 0.66, e.mx + e.nx * 0.26, topY - 0.12, e.mz + e.nz * 0.26, P.emerald, 4, e.yaw);
    m.box(e.len + 0.56, 0.14, 0.72, e.mx + e.nx * 0.28, topY + 0.28, e.mz + e.nz * 0.28, P.gold, 4, e.yaw);

    if (e.len < 5.0) continue;
    const bays = Math.max(2, Math.floor((e.len - 2.0) / 4.2));
    const span = e.len - 2.0;
    const step = span / bays;
    for (let i = 0; i < bays; i++) {
      const along = -span * 0.5 + (i + 0.5) * step;
      const bx = e.mx + e.ux * along;
      const bz = e.mz + e.uz * along;

      // Ground-floor forest-green wood pub storefront surround + warm pub window
      const gw = Math.min(step * 0.74, 3.0);
      m.box(gw + 0.36, 3.35, 0.24, bx + e.nx * 0.08, baseY + 2.25, bz + e.nz * 0.08, P.emerald, 0, e.yaw);
      m.box(gw - 0.04, 2.55, 0.26, bx + e.nx * 0.11, baseY + 2.38, bz + e.nz * 0.11, P.glassDark, 2, e.yaw);
      glow.box(gw - 0.22, 2.25, 0.12, bx + e.nx * 0.17, baseY + 2.38, bz + e.nz * 0.17, '#ffcb6b', e.yaw);

      // Floors 2 & 3: flat limestone window lintels & sills
      for (let f = 0; f < 2; f++) {
        const wy = baseY + 5.75 + f * 3.15;
        const ww = Math.min(1.55, step * 0.42);
        const wh = 1.95;
        m.box(ww + 0.28, 0.22, 0.30, bx + e.nx * 0.13, wy - wh * 0.5 - 0.08, bz + e.nz * 0.13, P.limestoneLight, 3, e.yaw);
        m.box(ww + 0.36, 0.28, 0.32, bx + e.nx * 0.14, wy + wh * 0.5 + 0.12, bz + e.nz * 0.14, P.limestoneLight, 3, e.yaw);
        m.box(ww + 0.10, wh + 0.06, 0.18, bx + e.nx * 0.08, wy, bz + e.nz * 0.08, P.emerald, 0, e.yaw);
        m.box(ww - 0.08, wh - 0.12, 0.20, bx + e.nx * 0.11, wy, bz + e.nz * 0.11, P.glassDark, 2, e.yaw);
        if ((i * 5 + f * 3) % 3 !== 0) {
          glow.box(ww - 0.22, wh - 0.26, 0.10, bx + e.nx * 0.16, wy, bz + e.nz * 0.16, '#ffd27a', e.yaw);
        }
      }
    }
  }

  // 6 N. 2nd St East Entry: recessed wood door ("6" warm transom), small matte-black shed awning & 2 brass/iron gooseneck lamps
  const py = groundFn(1543.2, 1212.8);
  m.box(0.32, 3.4, 2.6, 1543.05, py + 1.95, 1212.8, P.emerald, 0);
  m.box(0.24, 2.35, 1.65, 1542.96, py + 1.45, 1212.8, P.wood, 0);
  glow.box(0.14, 0.52, 1.55, 1543.16, py + 3.02, 1212.8, '#ffe29c');
  // Small crisp matte-black shed awning over 2nd St entrance
  m.box(1.95, 0.14, 4.6, 1543.9, py + 3.65, 1212.8, P.awningBlack, 0, 0, 0, -0.45);
  m.box(0.10, 0.38, 4.6, 1544.82, py + 3.06, 1212.8, P.awningBlack, 0);
  // Two brass/iron gooseneck wall lamps flanking the pub entry
  for (const lz of [1209.6, 1216.0]) {
    m.box(0.62, 0.08, 0.08, 1543.4, py + 3.72, lz, P.iron, 4);
    m.cone(0.24, 0.22, 8, 1543.72, py + 3.55, lz, P.bronze, 4);
    glow.sphere(0.12, 1543.72, py + 3.38, lz, '#ffe299', 6);
  }

  // Classic pub signage facing N. 2nd St & South Beer Garden
  m.box(0.28, 1.28, 7.0, 1543.5, py + 4.88, 1212.8, P.emerald, 4);
  signs.addSign('prestons', 1543.68, py + 4.88, 1212.8, 6.8, 1.15, 1, 0);
  m.box(6.6, 1.22, 0.28, 1533.8, py + 4.88, 1226.2, P.emerald, 4);
  signs.addSign('prestons', 1533.8, py + 4.88, 1226.4, 6.4, 1.10, 0, 1);

  // Rooftop mechanical unit
  m.box(4.8, 1.2, 3.6, 1532.5, topY + 0.6, 1211.0, P.steelLight, 4);

  // Signature Enclosed Brick-Walled Outdoor Beer Garden Patio immediately south of pub
  const gx0 = 1524.2, gx1 = 1543.8, gz0 = 1226.4, gz1 = 1233.4;
  const gcx = (gx0 + gx1) * 0.5, gcz = (gz0 + gz1) * 0.5;
  const gy = groundFn(gcx, gcz);
  m.box(gx1 - gx0, 0.26, gz1 - gz0, gcx, gy + 0.18, gcz, P.brickPaver, 1);
  const wallH = 1.32;
  m.box(0.45, wallH, gz1 - gz0, gx0 + 0.22, gy + 0.28 + wallH * 0.5, gcz, P.brickDeep, 1);
  m.box(0.58, 0.16, gz1 - gz0 + 0.16, gx0 + 0.22, gy + 0.28 + wallH + 0.08, gcz, P.limestone, 3);
  m.box(gx1 - gx0, wallH, 0.45, gcx, gy + 0.28 + wallH * 0.5, gz1 - 0.22, P.brickDeep, 1);
  m.box(gx1 - gx0 + 0.16, 0.16, 0.58, gcx, gy + 0.28 + wallH + 0.08, gz1 - 0.22, P.limestone, 3);
  m.box(0.45, wallH, 2.5, gx1 - 0.22, gy + 0.28 + wallH * 0.5, gz0 + 1.25, P.brickDeep, 1);
  m.box(0.45, wallH, 2.5, gx1 - 0.22, gy + 0.28 + wallH * 0.5, gz1 - 1.25, P.brickDeep, 1);
  const posts = [
    [gx0 + 0.4, gz0 + 0.5], [gx1 - 0.4, gz0 + 0.5],
    [gx0 + 0.4, gz1 - 0.5], [gx1 - 0.4, gz1 - 0.5],
    [gcx, gz1 - 0.5],
  ];
  for (const [px, pz] of posts) {
    const ppy = groundFn(px, pz);
    m.box(0.22, 3.6, 0.22, px, ppy + 2.05, pz, P.wood, 0);
  }
  const patioStrings = [[0, 3], [1, 2], [2, 3], [0, 4], [1, 4]];
  for (const [ia, ib] of patioStrings) {
    const [ax, az] = posts[ia], [bx, bz] = posts[ib];
    for (let k = 1; k <= 5; k++) {
      const t = k / 6;
      const lx = ax + (bx - ax) * t;
      const lz = az + (bz - az) * t;
      const ly = gy + 3.68 - 0.42 * 4 * t * (1 - t);
      glow.sphere(0.11, lx, ly, lz, '#ffe39a', 5);
    }
  }
  for (const [tx, tz] of [[1527.8, 1229.8], [1533.2, 1229.8], [1538.6, 1229.8]]) {
    const ty = groundFn(tx, tz);
    m.box(2.1, 0.10, 0.95, tx, ty + 1.04, tz, P.woodLight, 0);
    m.box(2.1, 0.08, 0.32, tx, ty + 0.72, tz - 0.68, P.wood, 0);
    m.box(2.1, 0.08, 0.32, tx, ty + 0.72, tz + 0.68, P.wood, 0);
    m.box(0.14, 0.75, 1.55, tx - 0.72, ty + 0.64, tz, P.iron, 4);
    m.box(0.14, 0.75, 1.55, tx + 0.72, ty + 0.64, tz, P.iron, 4);
  }
}

// ============================================================================
// 6. 200 BLOCK N. 2ND ST & MAIN ST (283537187 — BROOKSTON DUPLEX, 5 STORIES)
//    The Vault, Skin+Sol, 225 Lobby, Society Yoga, Ritual, RedSeven, Capo/Star City
// ============================================================================
function buildMainSecondBlock(m, glow, signs, world) {
  const b = getBuildingData(world, MAIN_SECOND_BLOCK_ID);
  const groundFn = world.baseGround || world.ground;
  const sink = 1.6;
  const baseY = b.baseY;
  const topY = b.topY;
  // Ground floor cream/beige cast-stone band up to ~4.6m above upper sidewalk
  const beltY = Math.max(baseY + 5.1, b.maxY + 4.45);
  const upperH = Math.max(8.0, topY - beltY);
  const resFloorH = (upperH - 0.55) / 4;

  // Ground floor (0..4.6m): cream/beige cast-stone (#d2c8b6, finish 3)
  m.extrude(b.ring, baseY - sink, (beltY - baseY) + sink, P.castStone, 3);
  // Crisp light-beige precast horizontal cornice belt at beltY
  m.extrude(b.ring, beltY - 0.08, 0.44, P.castStoneLight, 3);
  // Upper 4 residential floors (4.6..18.8m): warm red-brown brick (#874636, finish 1)
  m.extrude(b.ring, beltY + 0.34, topY - (beltY + 0.34), P.brickBrookston, 1);
  // Flat dark roof membrane + crisp light-beige parapet coping + rooftop HVAC units
  m.extrude(b.ring, topY - 0.12, 0.18, P.slateDark, 4);
  const edges = ringEdges(b.ring);
  for (const e of edges) {
    m.box(e.len + 0.40, 0.38, 0.52, e.mx + e.nx * 0.20, beltY + 0.14, e.mz + e.nz * 0.20, P.castStoneLight, 3, e.yaw);
    m.box(e.len + 0.46, 0.42, 0.54, e.mx + e.nx * 0.22, topY + 0.14, e.mz + e.nz * 0.22, P.castStoneLight, 3, e.yaw);
  }
  for (const [hx, hz, hw, hd] of [[1573, 976, 5.2, 4.0], [1573, 1004, 4.8, 3.8], [1586, 1024, 5.6, 3.6]]) {
    m.box(hw, 1.45, hd, hx, topY + 0.72, hz, P.steelLight, 4);
    m.box(hw - 0.8, 0.22, hd - 0.8, hx, topY + 1.52, hz, P.concreteDark, 4);
  }

  // Helper: projecting light-beige precast balcony tower with black wrought-iron vertical-picket railings
  const addBalconyTower = (x, z, width, nx, nz, yaw) => {
    const proj = 1.15;
    const towerBase = beltY + 0.34;
    const towerH = topY - towerBase + 0.2;
    const tx = x + nx * (proj * 0.5);
    const tz = z + nz * (proj * 0.5);
    const ux = -nz, uz = nx;
    // Left & right light-beige precast side cheeks
    for (const s of [-0.5, 0.5]) {
      const cx = tx + ux * (s * (width - 0.34));
      const cz = tz + uz * (s * (width - 0.34));
      m.box(0.36, towerH, proj + 0.14, cx, towerBase + towerH * 0.5, cz, P.castStoneLight, 3, yaw);
    }
    // Top cap beam of balcony tower
    m.box(width + 0.12, 0.36, proj + 0.22, tx, topY + 0.14, tz, P.castStoneLight, 3, yaw);
    // 4 residential balcony floor slabs + black wrought-iron vertical-picket railings + sliding doors
    for (let f = 0; f < 4; f++) {
      const fy = beltY + 0.42 + f * resFloorH;
      m.box(width + 0.08, 0.22, proj + 0.18, tx, fy, tz, P.castStoneLight, 3, yaw);
      // Black wrought-iron railing (top rail, bottom rail, vertical pickets)
      const rx = x + nx * (proj + 0.02);
      const rz = z + nz * (proj + 0.02);
      m.box(width - 0.42, 0.07, 0.07, rx, fy + 1.02, rz, P.iron, 4, yaw);
      m.box(width - 0.42, 0.06, 0.06, rx, fy + 0.18, rz, P.iron, 4, yaw);
      const pickets = Math.max(6, Math.round((width - 0.5) / 0.32));
      for (let p = 0; p <= pickets; p++) {
        const uOff = (-0.5 + p / pickets) * (width - 0.54);
        m.box(0.04, 0.88, 0.04, rx + ux * uOff, fy + 0.60, rz + uz * uOff, P.iron, 4, yaw);
      }
      // Recessed dark-framed sliding balcony door + warm interior glow
      const dw = width - 1.15;
      const dh = resFloorH * 0.68;
      m.box(dw + 0.14, dh + 0.10, 0.18, x + nx * 0.06, fy + 0.18 + dh * 0.5, z + nz * 0.06, P.bronzeDark, 4, yaw);
      m.box(dw, dh, 0.20, x + nx * 0.09, fy + 0.18 + dh * 0.5, z + nz * 0.09, P.glassDark, 2, yaw);
      if ((f + Math.round(x + z)) % 3 !== 0) {
        glow.box(dw - 0.24, dh - 0.24, 0.10, x + nx * 0.15, fy + 0.18 + dh * 0.5, z + nz * 0.15, '#ffd98c', yaw);
      }
    }
  };

  // Helper: paired dark-framed rectangular residential windows with limestone sills on upper 4 floors
  const addPairedUpperWindows = (x, z, nx, nz, yaw, seed) => {
    const ux = -nz, uz = nx;
    for (let f = 0; f < 4; f++) {
      const wy = beltY + 0.45 + (f + 0.52) * resFloorH;
      const wh = Math.min(1.92, resFloorH * 0.58);
      for (const off of [-0.72, 0.72]) {
        const wx = x + ux * off, wz = z + uz * off;
        m.box(1.24, 0.16, 0.28, wx + nx * 0.10, wy - wh * 0.5 - 0.08, wz + nz * 0.10, P.castStoneLight, 3, yaw);
        m.box(1.22, 0.14, 0.22, wx + nx * 0.08, wy + wh * 0.5 + 0.07, wz + nz * 0.08, P.castStone, 3, yaw);
        m.box(1.14, wh + 0.06, 0.18, wx + nx * 0.06, wy, wz + nz * 0.06, P.bronzeDark, 4, yaw);
        m.box(1.00, wh - 0.10, 0.20, wx + nx * 0.09, wy, wz + nz * 0.09, P.glassDark, 2, yaw);
        if ((seed + f * 3 + (off > 0 ? 1 : 0)) % 3 !== 0) {
          glow.box(0.86, wh - 0.24, 0.10, wx + nx * 0.14, wy, wz + nz * 0.14, '#ffd784', yaw);
        }
      }
    }
  };

  // Projecting precast balcony towers along N. 2nd St (west face x = 1563.8)
  for (const bz of [969.5, 988.5, 1007.5, 1025.5]) {
    addBalconyTower(1563.85, bz, 4.9, -1, 0, Math.PI * 0.5);
  }
  for (const [idx, wz] of [962.8, 979.0, 998.0, 1016.5].entries()) {
    addPairedUpperWindows(1563.85, wz, -1, 0, Math.PI * 0.5, idx + 2);
  }
  // Projecting precast balcony towers along Main St (south face z = 1033.5)
  for (const bx of [1572.5, 1590.0]) {
    addBalconyTower(bx, 1033.5, 5.1, 0, 1, 0);
  }
  for (const [idx, wx] of [1566.8, 1581.2, 1595.5].entries()) {
    addPairedUpperWindows(wx, 1033.5, 0, 1, 0, idx + 7);
  }
  // Upper windows along Ferry St (north face z = 959.3)
  for (const [idx, wx] of [1567.8, 1573.0, 1578.2].entries()) {
    addPairedUpperWindows(wx, 959.3, 0, -1, Math.PI, idx + 11);
  }

  // Cast-stone ground-floor piers framing the N. 2nd St storefronts
  const westPierZs = [960.2, 964.2, 969.8, 975.2, 981.2, 990.5, 999.8, 1010.5, 1016.0, 1022.0, 1026.0, 1030.0, 1033.4];
  for (const pz of westPierZs) {
    m.box(0.46, beltY - baseY + 0.4, 0.85, 1563.72, baseY + (beltY - baseY) * 0.5, pz, P.castStone, 3);
  }

  // Helper: steep-sloped matte-black shed awning (optional vertical coral-red stripe)
  const addShedAwning = (x, y, z, width, proj, nx, nz, yaw, coralStripe = false) => {
    const slope = 0.52;
    const hyp = Math.hypot(proj, proj * Math.tan(slope));
    const ax = x + nx * (proj * 0.5);
    const az = z + nz * (proj * 0.5);
    // Main sloped matte-black awning deck
    m.box(width, 0.12, hyp, ax, y, az, P.awningBlack, 0, yaw, slope, 0);
    // Crisp front valance lip
    const vx = x + nx * proj;
    const vz = z + nz * proj;
    m.box(width, 0.34, 0.08, vx, y - proj * Math.tan(slope) * 0.5 - 0.14, vz, P.awningBlack, 0, yaw);
    // Side triangular cheek skirts
    const ux = -nz, uz = nx;
    for (const s of [-0.5, 0.5]) {
      m.box(0.08, proj * Math.tan(slope) * 0.88, proj, ax + ux * (s * (width - 0.08)), y - 0.22, az + uz * (s * (width - 0.08)), P.awningBlack, 0, yaw);
    }
    // RedSeven signature vertical faded coral/red accent stripe down the center
    if (coralStripe) {
      m.box(0.42, 0.14, hyp + 0.02, ax, y + 0.015, az, P.coralStripe, 0, yaw, slope, 0);
      m.box(0.42, 0.35, 0.10, vx, y - proj * Math.tan(slope) * 0.5 - 0.14, vz, P.coralStripe, 0, yaw);
    }
  };

  // --- STOREFRONT 1: THE VAULT BAR & BILLIARDS (205 N 2nd St, z = 964..981, NO awning!) ---
  const vy = groundFn(1562.8, 972.5);
  // Double bronze-framed glass entry doors at z = 972.5
  m.box(0.28, 3.65, 3.2, 1563.74, vy + 2.05, 972.5, P.bronzeDark, 4);
  m.box(0.22, 2.45, 2.3, 1563.68, vy + 1.50, 972.5, P.glassDark, 2);
  m.box(0.26, 2.45, 0.10, 1563.64, vy + 1.50, 972.5, P.bronzeDark, 4); // center door stile
  m.box(0.26, 0.42, 2.3, 1563.64, vy + 0.48, 972.5, P.bronze, 4); // kickplates
  m.box(0.10, 0.55, 0.06, 1563.56, vy + 1.35, 972.32, P.gold, 4); // brass handles
  m.box(0.10, 0.55, 0.06, 1563.56, vy + 1.35, 972.68, P.gold, 4);
  glow.box(0.12, 2.0, 2.0, 1563.60, vy + 1.60, 972.5, '#ffbe66');
  // Tall street-level bar glazing flanking the doors with warm amber + emerald billiard-table glow
  for (const [wz, ww, glowCol] of [[967.0, 4.4, '#ffbe62'], [978.2, 4.6, '#7bd99a']]) {
    m.box(0.24, 3.65, ww + 0.2, 1563.74, vy + 2.15, wz, P.bronzeDark, 4);
    m.box(0.20, 3.25, ww - 0.1, 1563.70, vy + 2.15, wz, P.glassDark, 2);
    // Warm amber upper bar light + billiard emerald interior accent
    glow.box(0.12, 1.75, ww - 0.35, 1563.62, vy + 2.75, wz, '#ffc66e');
    glow.box(0.12, 1.15, ww - 0.55, 1563.62, vy + 1.25, wz, glowCol);
    // Mullions
    for (const off of [-ww * 0.25, ww * 0.25]) {
      m.box(0.24, 3.35, 0.08, 1563.66, vy + 2.15, wz + off, P.bronzeDark, 4);
    }
  }
  // Crisp "205 · THE VAULT" transom signage (subtle glow at dusk)
  signs.addSign('vault', 1563.54, vy + 4.18, 972.5, 4.9, 0.78, -1, 0);

  // --- STOREFRONT 2: MID-BLOCK N. 2ND ST BAYS (z = 982..1009) ---
  // 231 N 2nd St (Skin+Sol Salon) + perpendicular blade sign at z = 985
  const ssY = groundFn(1563.0, 985.5);
  m.box(0.24, 3.5, 7.6, 1563.74, ssY + 2.05, 985.8, P.bronzeDark, 4);
  glow.box(0.12, 2.85, 7.0, 1563.64, ssY + 2.10, 985.8, '#ffe2b0');
  m.box(1.35, 0.08, 0.08, 1563.05, ssY + 3.85, 985.0, P.iron, 4);
  signs.addSign('skinsol', 1562.88, ssY + 3.45, 985.0, 1.38, 0.48, 0, 1, true);

  // 225 N 2nd St: recessed arched brick/limestone residential lobby at z = 995.2
  const lobY = groundFn(1563.0, 995.2);
  m.box(0.45, 4.1, 4.8, 1563.68, lobY + 2.25, 995.2, P.castStoneLight, 3);
  m.cyl(1.45, 1.45, 0.42, 12, 1563.68, lobY + 3.05, 995.2, P.castStoneLight, 3, 0, 0, Math.PI * 0.5);
  m.box(0.28, 2.65, 2.4, 1563.62, lobY + 1.55, 995.2, P.bronzeDark, 4);
  glow.box(0.14, 2.35, 2.0, 1563.56, lobY + 1.65, 995.2, '#ffe09c');
  glow.box(0.14, 0.44, 2.3, 1563.54, lobY + 3.35, 995.2, '#f5d482'); // warm gold 225 transom
  for (const lz of [993.2, 997.2]) {
    m.box(0.26, 0.42, 0.22, 1563.48, lobY + 2.55, lz, P.iron, 4);
    glow.sphere(0.12, 1563.42, lobY + 2.55, lz, '#ffe6a8', 5);
  }

  // 217 N 2nd St (Society Yoga) + crisp black/white hanging blade sign at z = 1005
  const syY = groundFn(1563.0, 1005.0);
  m.box(0.24, 3.5, 8.2, 1563.74, syY + 2.05, 1005.2, P.bronzeDark, 4);
  glow.box(0.12, 2.85, 7.6, 1563.64, syY + 2.10, 1005.2, '#fff0cc');
  m.box(1.38, 0.08, 0.08, 1563.05, syY + 3.85, 1005.0, P.iron, 4);
  signs.addSign('society_yoga', 1562.88, syY + 3.45, 1005.0, 1.42, 0.48, 0, 1, true);

  // --- STOREFRONT 3: RITUAL COCKTAIL BAR (211 N 2nd St, z = 1011..1022) ---
  const ritY = groundFn(1563.0, 1016.5);
  // Single bronze-framed glass entry door at z = 1013.8 ("211" transom) + candlelit lounge bay at z = 1019.0
  m.box(0.26, 3.6, 2.6, 1563.74, ritY + 2.05, 1013.8, P.bronzeDark, 4);
  glow.box(0.12, 2.2, 1.6, 1563.62, ritY + 1.55, 1013.8, '#ffb65c');
  m.box(0.26, 3.6, 4.9, 1563.74, ritY + 2.05, 1019.0, P.bronzeDark, 4);
  m.box(0.22, 3.2, 4.5, 1563.70, ritY + 2.05, 1019.0, P.glassDark, 2);
  // Warm candlelit amber lounge glow through lower glazing
  glow.box(0.12, 1.45, 4.2, 1563.62, ritY + 1.25, 1019.0, '#ffae4e');
  // TWO solid matte-black steep-sloped shed awnings
  addShedAwning(1563.72, ritY + 3.55, 1013.8, 2.8, 1.35, -1, 0, -Math.PI * 0.5, false);
  addShedAwning(1563.72, ritY + 3.55, 1019.0, 4.6, 1.35, -1, 0, -Math.PI * 0.5, false);
  // Small round brushed-gold pier medallion sign at z = 1016.0
  m.cyl(0.32, 0.32, 0.08, 12, 1563.48, ritY + 2.25, 1016.0, P.goldBright, 4, 0, 0, Math.PI * 0.5);
  // Sleek black horizontal window band reading RITUAL · COCKTAIL BAR
  signs.addSign('ritual', 1563.54, ritY + 2.55, 1019.0, 4.2, 0.58, -1, 0);

  // --- STOREFRONT 4: REDSEVEN KITCHEN + COCKTAIL (200 Main St, SW corner) ---
  const r7Y = groundFn(1566.0, 1034.0);
  // N. 2nd St RedSeven glazing (z = 1022..1033.4) + THREE matte-black shed awnings with coral-red stripe
  for (const az of [1024.0, 1028.0, 1031.6]) {
    m.box(0.24, 3.45, 3.1, 1563.74, r7Y + 2.0, az, P.bronzeDark, 4);
    glow.box(0.12, 2.65, 2.7, 1563.64, r7Y + 1.95, az, '#ffbe66');
    addShedAwning(1563.72, r7Y + 3.60, az, 3.2, 1.42, -1, 0, -Math.PI * 0.5, true);
  }
  // Vertical black corner blade sign reading red cursive "RedSeven Bar & Grill" on both sides
  m.box(0.95, 0.12, 0.12, 1563.38, r7Y + 5.65, 1033.9, P.iron, 4, Math.PI * 0.25);
  m.box(0.95, 0.12, 0.12, 1563.38, r7Y + 3.45, 1033.9, P.iron, 4, Math.PI * 0.25);
  m.box(0.14, 2.75, 1.12, 1563.02, r7Y + 4.55, 1034.26, P.awningBlack, 4, -Math.PI * 0.25);
  signs.addSign('redseven_blade', 1563.02, r7Y + 4.55, 1034.26, 1.08, 2.65, -0.707, -0.707, true);

  // Main St RedSeven recessed corner entry ("200" transom) + matching black/red-striped shed awnings
  for (const ax of [1567.2, 1572.4, 1577.6]) {
    m.box(4.2, 3.45, 0.24, ax, r7Y + 2.0, 1033.55, P.bronzeDark, 4);
    glow.box(3.8, 2.65, 0.12, ax, r7Y + 1.95, 1033.66, '#ffc66d');
    addShedAwning(ax, r7Y + 3.60, 1033.58, 4.4, 1.45, 0, 1, 0, true);
  }
  signs.addSign('redseven', 1572.4, r7Y + 4.55, 1033.76, 6.2, 0.96, 0, 1);
  // Black wrought-iron fenced sidewalk dining patio along Main St (x = 1566..1579.5, z = 1034.2..1037.2)
  const r7PatZ = 1037.1;
  m.box(13.6, 0.08, 0.08, 1572.8, r7Y + 1.18, r7PatZ, P.iron, 4);
  m.box(13.6, 0.06, 0.06, 1572.8, r7Y + 0.42, r7PatZ, P.iron, 4);
  for (let x = 1566.0; x <= 1579.6; x += 0.45) {
    const py = groundFn(x, r7PatZ);
    m.box(0.04, 0.88, 0.04, x, py + 0.74, r7PatZ, P.iron, 4);
  }
  for (const fx of [1566.0, 1579.6]) {
    m.box(0.08, 0.08, 3.2, fx, r7Y + 1.18, 1035.5, P.iron, 4);
    m.box(0.10, 0.96, 0.10, fx, r7Y + 0.76, r7PatZ, P.iron, 4);
  }
  for (const tx of [1568.0, 1571.2, 1574.4, 1577.6]) {
    const ty = groundFn(tx, 1035.7);
    m.cyl(0.48, 0.48, 0.07, 8, tx, ty + 1.05, 1035.7, P.iron, 4);
    m.cyl(0.05, 0.06, 0.76, 6, tx, ty + 0.66, 1035.7, P.gold, 4);
    glow.sphere(0.13, tx, r7Y + 2.95, 1034.05, '#ffcf76', 5); // warm glowing patio sconces
  }

  // --- STOREFRONT 5: 210 MAIN ST — CAPO WINE BAR / STAR CITY COFFEE (NO fabric awning + timber pergola!) ---
  const capY = groundFn(1590.0, 1034.0);
  // Recessed bronze-framed glass door ("210" transom) + display windows + black sconce lanterns
  m.box(15.2, 3.55, 0.24, 1589.6, capY + 2.05, 1033.55, P.bronzeDark, 4);
  glow.box(14.4, 2.75, 0.12, 1589.6, capY + 2.05, 1033.66, '#ffd894');
  // Circular window decals on glazing
  for (const dx of [1586.5, 1592.8]) {
    m.cyl(0.45, 0.45, 0.06, 12, dx, capY + 2.15, 1033.72, P.cream, 0, 0, Math.PI * 0.5, 0);
  }
  for (const lx of [1582.4, 1584.8, 1597.4]) {
    m.box(0.18, 0.36, 0.24, lx, capY + 2.75, 1033.82, P.iron, 4);
    glow.sphere(0.12, lx, capY + 2.72, 1033.92, '#ffe5a4', 5);
  }
  signs.addSign('capo', 1589.6, capY + 4.45, 1033.76, 6.8, 0.96, 0, 1);

  // Street-View signature warm stained-wood timber pergola with glowing overhead string lights (x = 1585..1597, z = 1034.5..1038.5)
  const pgX0 = 1585.0, pgX1 = 1597.0, pgZ0 = 1034.5, pgZ1 = 1038.5;
  const pgCx = (pgX0 + pgX1) * 0.5, pgCz = (pgZ0 + pgZ1) * 0.5, pgW = pgX1 - pgX0, pgD = pgZ1 - pgZ0;
  const pgTopY = capY + 3.45;
  // 6 warm stained-wood timber posts
  for (const px of [pgX0, pgCx, pgX1]) {
    for (const pz of [pgZ0, pgZ1]) {
      const ppy = groundFn(px, pz);
      m.box(0.22, pgTopY - ppy, 0.22, px, (pgTopY + ppy) * 0.5, pz, P.woodStained, 0);
    }
  }
  // Longitudinal header beams + 10 rhythmic timber cross-rafters
  m.box(pgW + 0.5, 0.24, 0.18, pgCx, pgTopY, pgZ0, P.woodStained, 0);
  m.box(pgW + 0.5, 0.24, 0.18, pgCx, pgTopY, pgZ1, P.woodStained, 0);
  for (let i = 0; i < 10; i++) {
    const rx = pgX0 + (i / 9) * pgW;
    m.box(0.11, 0.18, pgD + 0.55, rx, pgTopY + 0.16, pgCz, P.woodLight, 0);
  }
  // Glowing warm string lights draped beneath the pergola rafters
  for (let row = 0; row < 2; row++) {
    const sz = pgZ0 + 1.0 + row * 2.0;
    for (let k = 0; k < 7; k++) {
      const sx = pgX0 + 0.8 + (k / 6) * (pgW - 1.6);
      const sag = 0.20 * Math.sin((k / 6) * Math.PI);
      glow.sphere(0.10, sx, pgTopY - 0.16 - sag, sz, '#ffeaad', 5);
    }
  }
  // Black metal-fenced sidewalk patio + bistro tables under the pergola
  m.box(pgW, 0.07, 0.07, pgCx, capY + 1.15, pgZ1, P.iron, 4);
  m.box(0.07, 0.07, pgD, pgX0, capY + 1.15, pgCz, P.iron, 4);
  m.box(0.07, 0.07, pgD, pgX1, capY + 1.15, pgCz, P.iron, 4);
  for (let x = pgX0; x <= pgX1 + 0.05; x += 0.5) {
    const py = groundFn(x, pgZ1);
    m.box(0.04, 0.84, 0.04, x, py + 0.72, pgZ1, P.iron, 4);
  }
  for (const tx of [1587.4, 1591.0, 1594.6]) {
    const ty = groundFn(tx, pgCz);
    m.cyl(0.50, 0.50, 0.07, 8, tx, ty + 1.04, pgCz, P.woodLight, 0);
    m.cyl(0.05, 0.06, 0.75, 6, tx, ty + 0.65, pgCz, P.iron, 4);
  }
}

// ============================================================================
// 6B. LIVELY CROWD OUTSIDE THE VAULT (205 N 2nd St) — 1 Single GPU-Animated Mesh
// ============================================================================
function buildVaultCrowd(world, glowList) {
  const groundFn = world.baseGround || world.ground;
  const parts = [];

  const pushPart = (geom, colorHex, phase, localY, seed) => {
    const g = geom.index ? geom.toNonIndexed() : geom;
    if (g !== geom) geom.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const anim = new Float32Array(count * 3);
    const rgb = new T.Color(colorHex);
    for (let i = 0; i < count; i++) {
      rgb.toArray(colors, i * 3);
      anim[i * 3] = phase;
      anim[i * 3 + 1] = localY;
      anim[i * 3 + 2] = seed;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('crowdAnim', new T.BufferAttribute(anim, 3));
    parts.push(g);
  };

  // 10 patrons + 1 black-jacket doorman in 3 natural small clusters outside 205 N 2nd St
  // Strictly inside x = 1559.6..1562.6, z = 966..979 leaving outer N. 2nd St sidewalk passage clear!
  const crowdSpecs = [
    // Doorman in sleek black jacket standing just north of The Vault double doors
    { x: 1562.55, z: 970.8, yaw: -1.45, h: 1.84, coat: '#181a1f', pants: '#23262c', skin: '#d8a684', hair: '#231c18', phase: 0.4, seed: 0.2, isDoorman: true },
    // Cluster 1: North huddle (3 friends chatting)
    { x: 1561.25, z: 966.7, yaw: 0.65, h: 1.76, coat: '#6e2c32', pants: '#2c3a4c', skin: '#e2b695', hair: '#3b281e', phase: 1.1, seed: 0.55, cup: true },
    { x: 1562.10, z: 967.5, yaw: -2.25, h: 1.66, coat: '#ddd4c4', pants: '#3b4238', skin: '#c48d68', hair: '#1d1816', phase: 2.3, seed: 0.72 },
    { x: 1560.45, z: 968.1, yaw: 1.35, h: 1.80, coat: '#3c536e', pants: '#222428', skin: '#eabfa0', hair: '#6b4d32', phase: 3.4, seed: 0.38 },
    // Cluster 2: Mid-entry hangout (4 patrons near doors)
    { x: 1561.55, z: 974.1, yaw: -0.55, h: 1.78, coat: '#465442', pants: '#324256', skin: '#9a6544', hair: '#1a1715', phase: 4.2, seed: 0.85, cup: true },
    { x: 1560.25, z: 974.7, yaw: 1.20, h: 1.70, coat: '#34383f', pants: '#8a7a62', skin: '#e4b998', hair: '#4a3222', phase: 5.0, seed: 0.41 },
    { x: 1561.20, z: 975.7, yaw: -2.60, h: 1.74, coat: '#24354d', pants: '#262930', skin: '#d29e7a', hair: '#2a201b', phase: 0.8, seed: 0.64 },
    { x: 1562.35, z: 975.2, yaw: -1.85, h: 1.64, coat: '#a6653c', pants: '#2e3a4a', skin: '#ebbda0', hair: '#7d5233', phase: 1.9, seed: 0.92 },
    // Cluster 3: South Vault window trio (3 patrons)
    { x: 1560.15, z: 977.4, yaw: 0.85, h: 1.79, coat: '#264638', pants: '#2c394a', skin: '#d8a480', hair: '#241c18', phase: 2.8, seed: 0.30, cup: true },
    { x: 1561.45, z: 977.8, yaw: -2.05, h: 1.68, coat: '#593346', pants: '#25272d', skin: '#b37a56', hair: '#181514', phase: 3.9, seed: 0.77 },
    { x: 1560.75, z: 978.7, yaw: 2.55, h: 1.75, coat: '#4b5c6e', pants: '#2f3c4c', skin: '#e6bc9c', hair: '#563c28', phase: 5.6, seed: 0.48 },
  ];

  for (const p of crowdSpecs) {
    const footY = groundFn(p.x, p.z) + 0.29;
    const sc = p.h / 1.75;
    const cosY = Math.cos(p.yaw), sinY = Math.sin(p.yaw);
    const addLocalBox = (bw, bh, bd, lx, ly, lz, col, pitch = 0, roll = 0) => {
      const g = new T.BoxGeometry(bw * sc, bh * sc, bd * sc);
      if (pitch) g.rotateX(pitch);
      if (roll) g.rotateZ(roll);
      g.rotateY(p.yaw);
      const wx = p.x + (lx * cosY + lz * sinY) * sc;
      const wz = p.z + (-lx * sinY + lz * cosY) * sc;
      g.translate(wx, footY + ly * sc, wz);
      pushPart(g, col, p.phase, ly * sc, p.seed);
    };

    // Shoes + Legs
    for (const s of [-0.10, 0.10]) {
      addLocalBox(0.11, 0.10, 0.22, s, 0.04, 0.03, '#1e1f22');
      addLocalBox(0.13, 0.76, 0.14, s, 0.45, 0.0, p.pants);
    }
    // Hips & Torso jacket/hoodie
    addLocalBox(0.35, 0.18, 0.20, 0, 0.86, 0, p.pants);
    addLocalBox(0.40, 0.56, 0.23, 0, 1.18, 0, p.coat);
    // Subtle shirt/lanyard detail on chest
    addLocalBox(0.12, 0.28, 0.04, 0, 1.24, 0.12, p.isDoorman ? '#d8c27a' : '#d8d2c8');
    // Neck, Head & Hair cap
    addLocalBox(0.10, 0.10, 0.10, 0, 1.49, 0, p.skin);
    const headG = new T.SphereGeometry(0.115 * sc, 7, 6);
    headG.translate(p.x, footY + 1.61 * sc, p.z);
    pushPart(headG, p.skin, p.phase, 1.61 * sc, p.seed);
    addLocalBox(0.22, 0.11, 0.23, 0, 1.69, -0.01, p.hair);
    // Articulated arms (doorman arms folded; some patrons gesturing / holding a cup)
    if (p.isDoorman) {
      addLocalBox(0.11, 0.42, 0.12, -0.24, 1.20, 0.06, p.coat, -0.35, 0.12);
      addLocalBox(0.11, 0.42, 0.12, 0.24, 1.20, 0.06, p.coat, -0.35, -0.12);
      addLocalBox(0.32, 0.10, 0.11, 0, 1.08, 0.16, p.coat);
    } else {
      addLocalBox(0.11, 0.50, 0.11, -0.25, 1.15, 0.02, p.coat, 0, 0.08);
      if (p.cup) {
        addLocalBox(0.11, 0.34, 0.11, 0.24, 1.23, 0.05, p.coat, -0.45, -0.08);
        addLocalBox(0.10, 0.10, 0.24, 0.21, 1.10, 0.18, p.coat);
        addLocalBox(0.07, 0.12, 0.07, 0.21, 1.15, 0.28, '#e8e2d4');
      } else {
        addLocalBox(0.11, 0.50, 0.11, 0.25, 1.15, -0.02, p.coat, 0.15, -0.08);
      }
    }
  }

  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  merged.computeBoundingSphere();

  const crowdUniforms = { uTime: { value: 0 } };
  const mat = new T.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    emissive: '#ffd89a',
    emissiveIntensity: 0.04,
    roughness: 0.78,
    metalness: 0.04,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = crowdUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 crowdAnim;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float cH = max(0.0, crowdAnim.y);
         float cPh = crowdAnim.x;
         float cSd = crowdAnim.z;
         float sway = sin(uTime * (1.35 + cSd * 0.45) + cPh) * 0.018 * clamp(cH / 1.4, 0.0, 1.0);
         float breathe = sin(uTime * (2.1 + cSd * 0.3) + cPh * 1.7) * 0.006 * smoothstep(0.65, 1.35, cH);
         float nod = sin(uTime * (2.7 + cSd * 0.7) + cPh * 2.3) * 0.015 * smoothstep(1.38, 1.65, cH);
         transformed.x += sway + nod * cos(cPh);
         transformed.z += sway * 0.65 + nod * sin(cPh);
         transformed.y += breathe;`
      );
  };
  glowList.push({ mat, day: 0.04, night: 0.22 });

  const mesh = new T.Mesh(merged, mat);
  mesh.name = 'Vault Crowd';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { crowdMesh: mesh, crowdUniforms };
}

// ============================================================================
// 7. CENTIER BANK 10-STORY TOWER, OLD NATIONAL BANK ROTUNDA, 200 FERRY ST,
//    JOHN PURDUE BLOCK, GARAGES, FIFTH THIRD, CITYBUS & SOCIAL SECURITY
// ============================================================================
function buildCentierBankTower(m, glow, signs, world) {
  const b = getBuildingData(world, MAIN_COLUMBIA_OFFICE_ID);
  const groundFn = world.baseGround || world.ground;
  const sink = 1.6;
  const baseY = b.baseY;
  const podiumTopY = baseY + 11.5;
  const topY = b.topY; // +38.5m above grade (10 stories!)

  // 1) Recessed dark-glass ground-floor banking hall (0..4.4m) + perimeter light-gray precast columns
  const hallW = (b.xMax - b.xMin) - 4.4;
  const hallD = (b.zMax - b.zMin) - 4.4;
  const cx = (b.xMin + b.xMax) * 0.5;
  const cz = (b.zMin + b.zMax) * 0.5;
  m.box(hallW, 4.6 + sink, hallD, cx, baseY + (4.6 - sink) * 0.5, cz, P.glassDark, 2);
  glow.box(hallW + 0.12, 3.1, hallD - 2.4, cx, baseY + 2.3, cz, '#ffe0a2');
  glow.box(hallW - 2.4, 3.1, hallD + 0.12, cx, baseY + 2.3, cz, '#ffe0a2');

  const edges = ringEdges(b.ring);
  for (const e of edges) {
    const colCount = Math.max(4, Math.floor(e.len / 6.2));
    for (let c = 0; c <= colCount; c++) {
      const t = c / colCount - 0.5;
      const px = e.mx + e.ux * (t * (e.len - 1.2)) - e.nx * 0.45;
      const pz = e.mz + e.uz * (t * (e.len - 1.2)) - e.nz * 0.45;
      m.box(0.82, 4.7 + sink, 0.82, px, baseY + (4.7 - sink) * 0.5, pz, P.precastLight, 3, e.yaw);
    }
  }

  // Sleek projecting dark banking canopies + Centier Bank signage on BOTH Main St (north) & N. 2nd St (west)
  const mainY = groundFn(1576.0, 1068.5);
  m.box(14.8, 0.42, 3.2, 1577.5, mainY + 4.15, 1068.2, P.slateDark, 4);
  m.box(15.0, 0.12, 3.3, 1577.5, mainY + 4.38, 1068.2, P.centierBlue, 4);
  signs.addSign('centier', 1577.5, mainY + 4.95, 1068.9, 8.2, 1.18, 0, -1);

  const westY = groundFn(1560.5, 1082.0);
  m.box(3.0, 0.42, 13.0, 1560.4, westY + 4.15, 1082.0, P.slateDark, 4);
  m.box(3.1, 0.12, 13.2, 1560.4, westY + 4.38, 1082.0, P.centierBlue, 4);
  signs.addSign('centier', 1561.0, westY + 4.95, 1082.0, 8.0, 1.18, -1, 0);

  // Corner concrete plaza (x = 1558.8..1568.5, z = 1063.8..1070.8) + concrete benches + 4.8m red/blue twisted ribbon sculpture
  const pzY = groundFn(1562.5, 1067.2);
  m.box(10.0, 0.34, 7.2, 1563.6, pzY + 0.22, 1067.3, P.sidewalk, 0);
  for (const [bx, bz, byaw] of [[1565.5, 1065.5, 0], [1560.0, 1071.5, Math.PI * 0.5]]) {
    const by = groundFn(bx, bz);
    m.box(2.4, 0.52, 0.65, bx, by + 0.58, bz, P.precastLight, 3, byaw);
  }
  // Iconic tall red-and-blue abstract twisted ribbon sculpture (~4.8m tall!) at Main & 2nd corner
  const scX = 1561.2, scZ = 1067.0;
  const scY = groundFn(scX, scZ) + 0.36;
  m.box(1.45, 0.72, 1.45, scX, scY + 0.36, scZ, P.concrete, 3);
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    const ang = u * Math.PI * 1.85;
    const ry = scY + 0.85 + u * 3.85;
    const r = 0.42 * (1 - u * 0.42) + 0.14;
    const rx = scX + Math.cos(ang) * r;
    const rz = scZ + Math.sin(ang) * r;
    m.box(0.56 * (1 - u * 0.32), 0.48, 0.14, rx, ry, rz, i % 2 === 0 ? P.sculptureRed : P.sculptureBlue, 4, ang, 0.28, 0.34);
    const rx2 = scX - Math.cos(ang + 0.7) * r * 0.85;
    const rz2 = scZ - Math.sin(ang + 0.7) * r * 0.85;
    m.box(0.46 * (1 - u * 0.28), 0.46, 0.14, rx2, ry + 0.12, rz2, i % 2 === 0 ? P.sculptureBlue : P.sculptureRed, 4, ang + 1.1, -0.25, -0.32);
  }

  // 2) 2-story-tall white/light-gray vertically-ribbed precast concrete podium (4.4..11.5m)
  const podH = podiumTopY - (baseY + 4.4);
  m.extrude(b.ring, baseY + 4.4, podH, P.precastLight, 3);
  m.extrude(b.ring, podiumTopY - 0.15, 0.25, P.slateDark, 4);
  for (const e of edges) {
    // Crisp horizontal precast sill & parapet coping bands
    m.box(e.len + 0.40, 0.45, 0.46, e.mx + e.nx * 0.20, baseY + 4.55, e.mz + e.nz * 0.20, P.precastWhite, 3, e.yaw);
    m.box(e.len + 0.44, 0.48, 0.50, e.mx + e.nx * 0.22, podiumTopY + 0.12, e.mz + e.nz * 0.22, P.precastWhite, 3, e.yaw);
    // Crisp vertical precast ribs wrapping the entire 2-story podium
    const ribCount = Math.max(4, Math.floor(e.len / 1.55));
    for (let r = 0; r <= ribCount; r++) {
      const along = (r / ribCount - 0.5) * (e.len - 0.6);
      const rx = e.mx + e.ux * along + e.nx * 0.18;
      const rz = e.mz + e.uz * along + e.nz * 0.18;
      m.box(0.28, podH - 0.4, 0.34, rx, baseY + 4.4 + podH * 0.5, rz, P.precastWhite, 3, e.yaw);
    }
  }
  // 2 tiers of gray horizontal louver vents on the N. 2nd St (west) podium face (z = 1084..1113)
  for (const ly of [baseY + 6.3, baseY + 9.3]) {
    m.box(0.32, 1.85, 27.5, 1561.22, ly, 1098.5, P.slateDark, 4);
    for (let s = -2; s <= 2; s++) {
      m.box(0.38, 0.12, 27.3, 1561.14, ly + s * 0.34, 1098.5, P.steelLight, 4);
    }
  }
  // 3-story light-gray precast south annex toward Columbia St (z = 1106..1118.4)
  m.box(38.5, 3.2, 12.2, 1581.5, podiumTopY + 1.6, 1112.2, P.precastLight, 3);
  m.box(39.0, 0.42, 12.7, 1581.5, podiumTopY + 3.3, 1112.2, P.precastWhite, 3);

  // 3) 7-story Upper Curtain-Wall Tower (11.5..38.5m, inset over x = 1566..1599, z = 1072..1106)
  const twX0 = 1566.0, twX1 = 1599.0, twZ0 = 1072.0, twZ1 = 1105.5;
  const twCx = (twX0 + twX1) * 0.5, twCz = (twZ0 + twZ1) * 0.5;
  const twW = twX1 - twX0, twD = twZ1 - twZ0;
  const twH = topY - podiumTopY;
  const floors = 7;
  const floorH = (twH - 1.2) / floors;

  // Dark bronze/charcoal anodized metal curtain-wall core
  m.box(twW, twH, twD, twCx, podiumTopY + twH * 0.5, twCz, P.spandrelDark, 4);

  // 7 continuous horizontal dark ribbon-glass window bands + mullions + patterned dusk-lit offices
  for (let f = 0; f < floors; f++) {
    const fy = podiumTopY + 0.55 + (f + 0.5) * floorH;
    const glassH = floorH * 0.52;
    // Continuous horizontal ribbon glass wrapping all 4 faces
    m.box(twW + 0.24, glassH, twD - 0.5, twCx, fy, twCz, P.glassDark, 2);
    m.box(twW - 0.5, glassH, twD + 0.24, twCx, fy, twCz, P.glassDark, 2);
    // Crisp dark bronze spandrel trim lines
    m.box(twW + 0.36, 0.16, twD + 0.36, twCx, fy - glassH * 0.5 - 0.08, twCz, P.bronzeDark, 4);
    m.box(twW + 0.36, 0.16, twD + 0.36, twCx, fy + glassH * 0.5 + 0.08, twCz, P.bronzeDark, 4);

    // Patterned dusk-lit office window accents across all 4 facades
    const xBays = 9;
    for (let i = 0; i < xBays; i++) {
      const ox = twX0 + 1.8 + (i / (xBays - 1)) * (twW - 3.6);
      // North (Main St) & South faces
      if ((i * 7 + f * 5) % 3 === 0) {
        glow.box(2.5, glassH - 0.28, 0.10, ox, fy, twZ0 - 0.15, (i + f) % 2 === 0 ? '#ffe6a8' : '#ffd282');
      }
      if ((i * 5 + f * 3 + 1) % 3 === 0) {
        glow.box(2.5, glassH - 0.28, 0.10, ox, fy, twZ1 + 0.15, '#ffe1a2');
      }
    }
    const zBays = 9;
    for (let j = 0; j < zBays; j++) {
      const oz = twZ0 + 1.8 + (j / (zBays - 1)) * (twD - 3.6);
      // West (river-facing / N. 2nd St) & East faces
      if ((j * 5 + f * 7 + 2) % 3 === 0) {
        glow.box(0.10, glassH - 0.28, 2.5, twX0 - 0.15, fy, oz, (j + f) % 2 === 0 ? '#ffe6a8' : '#ffd282');
      }
      if ((j * 3 + f * 5) % 4 === 0) {
        glow.box(0.10, glassH - 0.28, 2.5, twX1 + 0.15, fy, oz, '#ffdc96');
      }
    }
  }
  // Vertical anodized mullions framing the curtain-wall bays
  for (let i = 0; i <= 10; i++) {
    const mx = twX0 + (i / 10) * twW;
    m.box(0.14, twH - 1.2, 0.28, mx, podiumTopY + (twH - 1.0) * 0.5, twZ0 - 0.08, P.steel, 4);
    m.box(0.14, twH - 1.2, 0.28, mx, podiumTopY + (twH - 1.0) * 0.5, twZ1 + 0.08, P.steel, 4);
  }
  for (let j = 0; j <= 10; j++) {
    const mz = twZ0 + (j / 10) * twD;
    m.box(0.28, twH - 1.2, 0.14, twX0 - 0.08, podiumTopY + (twH - 1.0) * 0.5, mz, P.steel, 4);
    m.box(0.28, twH - 1.2, 0.14, twX1 + 0.08, podiumTopY + (twH - 1.0) * 0.5, mz, P.steel, 4);
  }

  // Crisp flat parapet roof + white/silver crown band + rooftop mechanical penthouse
  m.box(twW + 0.65, 1.35, twD + 0.65, twCx, topY - 0.45, twCz, P.precastWhite, 4);
  m.box(twW + 0.85, 0.30, twD + 0.85, twCx, topY + 0.28, twCz, P.silverTrim, 4);
  m.box(14.5, 2.8, 12.0, twCx, topY + 1.4, twCz, P.steel, 4);
  // Skyline crown Centier Bank signage on BOTH West (river-facing) and North (Main St) faces
  signs.addSign('centier', twX0 - 0.38, topY - 0.45, twCz, 13.5, 1.95, -1, 0);
  signs.addSign('centier', twCx, topY - 0.45, twZ0 - 0.38, 13.5, 1.95, 0, -1);
}

function buildOldNationalBank(m, glow, signs, world) {
  const onb = getBuildingData(world, OLD_NATIONAL_BANK_ID);
  const sink = 1.5;
  const baseY = onb.baseY;
  const midY = baseY + 4.4;
  const topY = onb.topY; // +9.2m (2-story wing of The MARQ)

  // Ground floor (0..4.4m): warm brown/taupe brick
  m.extrude(onb.ring, baseY - sink, 4.4 + sink, P.brickTaupe, 1);
  // 2nd floor (4.4..8.6m): dark ribbon curtain wall core + silver framing
  m.extrude(onb.ring, midY, (topY - midY) - 0.45, P.glassDark, 2);
  // Overhanging white flat roof cornice
  m.extrude(onb.ring, topY - 0.55, 0.65, P.precastWhite, 4);

  const edges = ringEdges(onb.ring);
  for (const e of edges) {
    // Overhanging white roof fascia & mid-floor white belt
    m.box(e.len + 0.95, 0.68, 0.95, e.mx + e.nx * 0.42, topY - 0.12, e.mz + e.nz * 0.42, P.precastWhite, 4, e.yaw);
    m.box(e.len + 0.36, 0.34, 0.38, e.mx + e.nx * 0.16, midY, e.mz + e.nz * 0.16, P.precastWhite, 3, e.yaw);
    if (e.len < 6.0) continue;

    // Continuous silver-framed 2nd-floor ribbon curtain wall + mullions
    m.box(e.len - 0.4, 3.65, 0.18, e.mx + e.nx * 0.10, midY + 2.05, e.mz + e.nz * 0.10, P.glassBlue, 2, e.yaw);
    glow.box(e.len - 2.2, 2.85, 0.08, e.mx + e.nx * 0.14, midY + 2.05, e.mz + e.nz * 0.14, '#ffe4ab', e.yaw);
    const muls = Math.max(4, Math.floor(e.len / 2.2));
    for (let k = 0; k <= muls; k++) {
      const along = (k / muls - 0.5) * (e.len - 0.6);
      m.box(0.11, 3.85, 0.24, e.mx + e.ux * along + e.nx * 0.14, midY + 2.05, e.mz + e.uz * along + e.nz * 0.14, P.silverTrim, 4, e.yaw);
    }

    // Ground-floor bank windows with crisp white limestone lintels & sills
    const bays = Math.max(2, Math.floor((e.len - 4.0) / 4.2));
    const span = e.len - 4.5;
    const step = span / bays;
    for (let i = 0; i < bays; i++) {
      const along = -span * 0.5 + (i + 0.5) * step;
      const bx = e.mx + e.ux * along;
      const bz = e.mz + e.uz * along;
      const ww = Math.min(2.3, step * 0.62);
      m.box(ww + 0.38, 0.28, 0.34, bx + e.nx * 0.14, baseY + 3.55, bz + e.nz * 0.14, P.precastWhite, 3, e.yaw);
      m.box(ww + 0.28, 0.20, 0.32, bx + e.nx * 0.13, baseY + 0.95, bz + e.nz * 0.13, P.precastWhite, 3, e.yaw);
      m.box(ww, 2.45, 0.18, bx + e.nx * 0.08, baseY + 2.25, bz + e.nz * 0.08, P.glassDark, 2, e.yaw);
      glow.box(ww - 0.22, 2.15, 0.10, bx + e.nx * 0.15, baseY + 2.25, bz + e.nz * 0.15, '#ffe09c', e.yaw);
    }
  }

  // Iconic cylindrical 2-story glass corner rotunda (cx = 1540.5, cz = 1135.5, r = 5.4m)
  const rCx = 1540.5, rCz = 1135.5, rRad = 5.4;
  // Ground-floor base plinth & curved glazing
  m.cyl(rRad + 0.15, rRad + 0.22, 0.85 + sink, 18, rCx, baseY + (0.85 - sink) * 0.5, rCz, P.brickTaupe, 1);
  m.cyl(rRad, rRad, 7.9, 18, rCx, baseY + 4.65, rCz, P.glassBlue, 2);
  glow.cyl(rRad - 0.28, rRad - 0.28, 6.8, 16, rCx, baseY + 4.65, rCz, '#ffe5aa');
  // Mid-floor curved white spandrel ring + 12 slender silver vertical curtain-wall mullions
  m.cyl(rRad + 0.22, rRad + 0.22, 0.48, 18, rCx, midY, rCz, P.precastWhite, 3);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    m.box(0.14, 7.9, 0.18, rCx + Math.cos(a) * (rRad + 0.06), baseY + 4.65, rCz + Math.sin(a) * (rRad + 0.06), P.silverTrim, 4, -a);
  }
  // Overhanging white cylindrical drum cap crowning the rotunda
  m.cyl(rRad + 0.62, rRad + 0.62, 0.92, 20, rCx, topY + 0.05, rCz, P.precastWhite, 4);
  m.cyl(rRad + 0.72, rRad + 0.72, 0.18, 20, rCx, topY + 0.52, rCz, P.silverTrim, 4);

  // Crisp blue OLD NATIONAL BANK fascia signage (mounted cleanly on front face of overhanging white cornice)
  signs.addSign('oldnat', 1544.18, topY - 0.08, 1119.5, 7.4, 1.02, 1, 0);
  signs.addSign('oldnat', 1528.0, topY - 0.08, 1138.95, 7.2, 1.02, 0, 1);
}

function buildFerry200(m, glow, signs, world) {
  const b = getBuildingData(world, FERRY_BLOCK_ID);
  const groundFn = world.baseGround || world.ground;
  const sink = 1.5;
  const baseY = b.baseY;
  const eaveY = baseY + 9.6; // 3 full stories below hipped roof eaves
  const ridgeY = baseY + 12.6;

  // 3-story Colonial Revival variegated red-brown brick + cream stone foundation plinth
  m.extrude(b.ring, baseY - sink, 1.25 + sink, P.castStone, 3);
  m.extrude(b.ring, baseY + 1.25, eaveY - (baseY + 1.25), P.brickRust, 1);

  // True sloped dark hipped shingle roof (clean multi-tier hipped silhouette + brick chimney)
  const cx = (b.xMin + b.xMax) * 0.5;
  const cz = (b.zMin + b.zMax) * 0.5;
  const rw = (b.xMax - b.xMin) + 0.9;
  const rd = (b.zMax - b.zMin) + 0.9;
  const tiers = 7;
  const roofH = ridgeY - eaveY;
  for (let t = 0; t < tiers; t++) {
    const f0 = t / tiers;
    const f1 = (t + 1) / tiers;
    const w = Math.max(8.0, rw * (1 - f0 * 0.66));
    const d = Math.max(1.2, rd * (1 - f0 * 0.90));
    const h = (f1 - f0) * roofH + 0.08;
    m.box(w, h, d, cx, eaveY + (f0 + f1) * 0.5 * roofH, cz, t % 2 === 0 ? P.slateDark : P.slate, 4);
  }
  // Historic brick chimney
  m.box(1.4, 3.6, 1.4, b.xMax - 4.2, eaveY + 2.6, cz - 1.5, P.brickDeep, 1);
  m.box(1.65, 0.26, 1.65, b.xMax - 4.2, eaveY + 4.45, cz - 1.5, P.castStoneLight, 3);

  const edges = ringEdges(b.ring);
  for (const e of edges) {
    // White dentil cornice along eaves
    m.box(e.len + 0.72, 0.44, 0.76, e.mx + e.nx * 0.34, eaveY - 0.05, e.mz + e.nz * 0.34, P.precastWhite, 3, e.yaw);
    const dentils = Math.max(4, Math.floor(e.len / 0.85));
    for (let d = 0; d < dentils; d++) {
      const along = ((d + 0.5) / dentils - 0.5) * (e.len - 0.4);
      m.box(0.24, 0.24, 0.36, e.mx + e.ux * along + e.nx * 0.26, eaveY - 0.36, e.mz + e.uz * along + e.nz * 0.26, P.precastWhite, 3, e.yaw);
    }

    if (e.len < 6.0) continue;

    // Cream limestone corner & bay quoins
    for (const end of [-0.5, 0.5]) {
      const qx = e.mx + e.ux * (end * (e.len - 0.42)) + e.nx * 0.14;
      const qz = e.mz + e.uz * (end * (e.len - 0.42)) + e.nz * 0.14;
      for (let q = 0; q < 10; q++) {
        m.box(q % 2 === 0 ? 0.82 : 0.52, 0.48, 0.30, qx, baseY + 1.55 + q * 0.78, qz, P.castStoneLight, 3, e.yaw);
      }
    }

    // 6-over-6 white-framed sash windows with sage-gray louvered shutters across 3 floors
    const bays = Math.max(3, Math.floor((e.len - 3.0) / 4.2));
    const span = e.len - 3.2;
    const step = span / bays;
    for (let i = 0; i < bays; i++) {
      const along = -span * 0.5 + (i + 0.5) * step;
      const bx = e.mx + e.ux * along;
      const bz = e.mz + e.uz * along;
      const isSouthEntryBay = e.nz > 0.7 && i === Math.floor(bays / 2);

      for (let f = 0; f < 3; f++) {
        if (isSouthEntryBay && f === 0) continue;
        const wy = baseY + 2.35 + f * 2.75;
        const ww = 1.25, wh = 1.72;
        // Cream limestone sill & header
        m.box(ww + 0.26, 0.16, 0.28, bx + e.nx * 0.12, wy - wh * 0.5 - 0.08, bz + e.nz * 0.12, P.castStoneLight, 3, e.yaw);
        m.box(ww + 0.30, 0.20, 0.26, bx + e.nx * 0.11, wy + wh * 0.5 + 0.10, bz + e.nz * 0.11, P.castStoneLight, 3, e.yaw);
        // White 6-over-6 sash window frame + muntin crossbars
        m.box(ww + 0.12, wh + 0.10, 0.18, bx + e.nx * 0.07, wy, bz + e.nz * 0.07, P.precastWhite, 3, e.yaw);
        m.box(ww - 0.06, wh - 0.08, 0.20, bx + e.nx * 0.10, wy, bz + e.nz * 0.10, P.glassDark, 2, e.yaw);
        m.box(ww - 0.04, 0.06, 0.22, bx + e.nx * 0.11, wy, bz + e.nz * 0.11, P.precastWhite, 3, e.yaw);
        m.box(0.06, wh - 0.06, 0.22, bx + e.nx * 0.11, wy, bz + e.nz * 0.11, P.precastWhite, 3, e.yaw);
        if ((i * 5 + f * 3) % 3 !== 0) {
          glow.box(ww - 0.20, wh - 0.22, 0.10, bx + e.nx * 0.15, wy, bz + e.nz * 0.15, '#ffdc96', e.yaw);
        }
        // Flanking sage-gray louvered shutters (#6f7d73)
        for (const s of [-1, 1]) {
          const sx = bx + e.ux * (s * (ww * 0.5 + 0.34)) + e.nx * 0.12;
          const sz = bz + e.uz * (s * (ww * 0.5 + 0.34)) + e.nz * 0.12;
          m.box(0.50, wh + 0.04, 0.12, sx, wy, sz, P.sageShutter, 0, e.yaw);
        }
      }
    }
  }

  // Ferry St (south) entrance: sage/blue-gray paneled double doors + white pedimented surround + "200 Ferry St" plaque
  const ex = 1578.4, ez = 939.85;
  const ey = groundFn(ex, ez);
  m.box(3.6, 3.8, 0.36, ex, ey + 2.05, ez, P.precastWhite, 3);
  m.box(3.9, 0.45, 0.55, ex, ey + 4.05, ez + 0.08, P.precastWhite, 3);
  m.box(2.15, 2.55, 0.24, ex, ey + 1.55, ez + 0.08, P.sageDoor, 0);
  m.box(0.08, 2.55, 0.28, ex, ey + 1.55, ez + 0.10, P.precastWhite, 3);
  glow.box(1.9, 0.48, 0.12, ex, ey + 3.15, ez + 0.14, '#ffe4a2');
  signs.addSign('ferry200', ex + 3.2, ey + 2.35, ez + 0.14, 2.1, 0.55, 0, 1);
}

function buildJohnPurdueBlock(m, glow, world) {
  const b = getBuildingData(world, COLUMBIA_STOREFRONT_ID);
  const sink = 1.5;
  const baseY = b.baseY;
  const midY = baseY + 4.2;
  const topY = b.topY; // +16.5m (5 stories!)
  const upperH = topY - midY;

  // Ground floor retail podium: dark limestone/brick
  m.extrude(b.ring, baseY - sink, 4.2 + sink, P.brickDeep, 1);
  m.extrude(b.ring, midY - 0.08, 0.38, P.castStoneLight, 3);
  // Upper 4 stories: contemporary red brick + sage-green architectural panels
  m.extrude(b.ring, midY + 0.30, topY - (midY + 0.30), P.brickBrookston, 1);
  m.extrude(b.ring, topY - 0.14, 0.22, P.slateDark, 4);

  const edges = ringEdges(b.ring);
  const resFloorH = (upperH - 0.65) / 4;
  for (const e of edges) {
    m.box(e.len + 0.42, 0.42, 0.48, e.mx + e.nx * 0.20, topY + 0.12, e.mz + e.nz * 0.20, P.iron, 4, e.yaw);
    if (e.len < 6.0) continue;
    const bays = Math.max(2, Math.floor((e.len - 2.4) / 4.8));
    const span = e.len - 2.4;
    const step = span / bays;
    for (let i = 0; i < bays; i++) {
      const along = -span * 0.5 + (i + 0.5) * step;
      const bx = e.mx + e.ux * along;
      const bz = e.mz + e.uz * along;
      // Alternating sage-green architectural fiber-cement panel bays between red brick corner bays
      if (i > 0 && i < bays - 1) {
        m.box(step - 0.55, upperH - 0.45, 0.20, bx + e.nx * 0.09, midY + 0.35 + (upperH - 0.45) * 0.5, bz + e.nz * 0.09, P.sagePanel, 0, e.yaw);
      }
      // Ground-floor modern retail glazing
      const gw = Math.min(step * 0.74, 3.2);
      m.box(gw + 0.16, 3.1, 0.22, bx + e.nx * 0.08, baseY + 2.1, bz + e.nz * 0.08, P.iron, 4, e.yaw);
      glow.box(gw - 0.18, 2.65, 0.12, bx + e.nx * 0.16, baseY + 2.1, bz + e.nz * 0.16, '#ffd686', e.yaw);
      // 4 residential upper floors
      for (let f = 0; f < 4; f++) {
        const wy = midY + 0.45 + (f + 0.5) * resFloorH;
        const ww = Math.min(step * 0.54, 2.35);
        m.box(ww + 0.12, resFloorH * 0.62, 0.18, bx + e.nx * 0.14, wy, bz + e.nz * 0.14, P.iron, 4, e.yaw);
        m.box(ww - 0.06, resFloorH * 0.54, 0.20, bx + e.nx * 0.16, wy, bz + e.nz * 0.16, P.glassDark, 2, e.yaw);
        if ((i * 3 + f * 5) % 3 !== 0) {
          glow.box(ww - 0.24, resFloorH * 0.44, 0.10, bx + e.nx * 0.20, wy, bz + e.nz * 0.20, '#ffd888', e.yaw);
        }
      }
    }
  }
  m.box(5.6, 1.35, 3.8, b.cx, topY + 0.68, b.cz, P.steelLight, 4);
}

function buildRemainingDowntownBuildings(m, glow, signs, world) {
  // 201 Main Street / Centier Bank 10-story Tower (283537189)
  buildCentierBankTower(m, glow, signs, world);

  // 100 N 2nd St / Old National Bank 2-story Rotunda Wing (283537205)
  buildOldNationalBank(m, glow, signs, world);

  // 200 Ferry St Colonial Revival Brick (301932454)
  buildFerry200(m, glow, signs, world);

  // SW Corner Columbia & 2nd / John Purdue Block 5-story (283537206)
  buildJohnPurdueBlock(m, glow, world);

  // Fifth Third Bank (301931875) + refined rooftop HVAC
  const ftb = getBuildingData(world, FIFTH_THIRD_BANK_ID);
  buildHistoricPolygonBlock(m, glow, ftb, {
    wallColor: P.brickOchre,
    wallFinish: 1,
    baseColor: P.limestone,
    trimColor: P.limestoneLight,
    corniceColor: P.navy,
    corniceFinish: 4,
    floors: 3,
    bayStep: 4.6,
    groundRetail: true,
    glowTint: '#ffe09c',
  });
  m.box(5.2, 1.35, 4.4, ftb.cx, ftb.topY + 0.68, ftb.cz, P.steelLight, 4);
  signs.addSign('fifththird', 1567.2, ftb.baseY + 4.9, 1292.5, 6.6, 1.12, -1, 0);

  // CityBus Center (887914219)
  const cbc = getBuildingData(world, CITYBUS_CENTER_ID);
  const cbY = cbc.baseY;
  const cbW = cbc.xMax - cbc.xMin;
  const cbCx = (cbc.xMin + cbc.xMax) * 0.5;
  const cbCz = (cbc.zMin + cbc.zMax) * 0.5;
  m.box(cbW + 2.0, 1.75, 6.8, cbCx, cbY + 0.35 - 0.875, cbCz, P.concrete, 0);
  m.box(cbW + 2.0, 0.08, 0.38, cbCx, cbY + 0.38, cbCz - 3.15, P.safetyYellow, 0);
  m.box(cbW + 2.0, 0.08, 0.38, cbCx, cbY + 0.38, cbCz + 3.15, P.safetyYellow, 0);
  m.box(cbW + 1.2, 0.24, 5.4, cbCx, cbY + 5.65, cbCz, P.glassBlue, 2);
  m.box(cbW + 1.4, 0.22, 3.0, cbCx, cbY + 6.28, cbCz, P.steel, 4);
  m.box(cbW + 1.6, 0.34, 0.32, cbCx, cbY + 5.38, cbCz - 2.75, P.navy, 4);
  m.box(cbW + 1.6, 0.34, 0.32, cbCx, cbY + 5.38, cbCz + 2.75, P.navy, 4);
  const bents = 10;
  for (let i = 0; i <= bents; i++) {
    const px = cbc.xMin + (i / bents) * cbW;
    const py = world.ground(px, cbCz);
    for (const sz of [-1.85, 1.85]) {
      m.cyl(0.14, 0.16, 5.15, 6, px, py + 2.9, cbCz + sz, P.steel, 4);
    }
    m.box(0.24, 0.32, 5.6, px, cbY + 5.45, cbCz, P.iron, 4);
    if (i < bents) {
      const mx = px + (cbW / bents) * 0.5;
      glow.box(cbW / bents - 1.2, 0.14, 0.42, mx, cbY + 5.22, cbCz, '#fff0c8');
      if (i % 3 === 1) {
        m.box(4.2, 2.7, 0.14, mx, py + 1.75, cbCz, P.glassBlue, 2);
        m.box(2.6, 0.12, 0.54, mx, py + 0.82, cbCz + 0.85, P.wood, 0);
        m.box(2.6, 0.12, 0.54, mx, py + 0.82, cbCz - 0.85, P.wood, 0);
      }
    }
  }
  signs.addSign('citybus', cbc.xMin - 0.4, cbY + 5.55, cbCz, 4.8, 0.95, -1, 0);
  signs.addSign('citybus', cbCx - 8.0, cbY + 5.55, cbCz + 2.95, 6.2, 1.05, 0, 1);

  // Downtown 5-Story Beige & Reddish-Brown Precast Parking Garages (283537188 North & 283273585 South across from Sgt. Preston's)
  for (const gid of [GARAGE_NORTH_ID, GARAGE_SOUTH_ID]) {
    const g = getBuildingData(world, gid);
    const sink = 1.5;
    m.extrude(g.ring, g.baseY - sink, g.height + sink - 0.3, P.garageVoid, 0);
    const decks = 5;
    const deckH = g.height / decks;
    const edges = ringEdges(g.ring);
    for (const e of edges) {
      for (let d = 0; d < decks; d++) {
        const dy = g.baseY + d * deckH;
        // Beige precast deck spandrel with reddish-brown horizontal accent band
        m.box(e.len + 0.36, 1.15, 0.42, e.mx + e.nx * 0.18, dy + 0.72, e.mz + e.nz * 0.18, P.castStone, 3, e.yaw);
        m.box(e.len + 0.40, 0.22, 0.46, e.mx + e.nx * 0.20, dy + 1.24, e.mz + e.nz * 0.20, P.brickWarm, 1, e.yaw);
        if (e.len > 14 && d > 0 && d < decks) {
          glow.box(e.len - 4.0, 0.22, 0.14, e.mx + e.nx * 0.08, dy + deckH - 0.38, e.mz + e.nz * 0.08, '#ffe6b0', e.yaw);
        }
      }
      m.box(e.len + 0.42, 0.98, 0.46, e.mx + e.nx * 0.18, g.topY + 0.2, e.mz + e.nz * 0.18, P.castStoneLight, 3, e.yaw);
      const cols = Math.max(2, Math.floor(e.len / 7.0));
      for (let c = 0; c <= cols; c++) {
        const t = c / cols - 0.5;
        const cxP = e.mx + e.ux * (t * (e.len - 0.8)) + e.nx * 0.20;
        const czP = e.mz + e.uz * (t * (e.len - 0.8)) + e.nz * 0.20;
        m.box(0.82, g.height + 0.5, 0.54, cxP, g.baseY + g.height * 0.5, czP, c === 0 || c === cols ? P.brickWarm : P.castStone, c === 0 || c === cols ? 1 : 3, e.yaw);
      }
    }
    const stX = g.xMin + 3.4;
    const stZ = g.zMin + 3.4;
    m.box(6.2, g.height + 2.8, 6.2, stX, g.baseY + (g.height + 2.8) * 0.5, stZ, P.brickWarm, 1);
    m.box(6.6, 0.42, 6.6, stX, g.topY + 2.85, stZ, P.castStoneLight, 3);
    glow.box(1.6, g.height - 1.5, 0.22, stX, g.baseY + g.height * 0.5, stZ - 3.12, '#ffdf98');
  }

  // Social Security Administration (283537208) + rooftop HVAC
  const ssa = getBuildingData(world, SOCIAL_SECURITY_ID);
  buildHistoricPolygonBlock(m, glow, ssa, {
    wallColor: P.precast,
    wallFinish: 3,
    baseColor: P.concreteDark,
    baseFinish: 0,
    trimColor: P.limestoneLight,
    corniceColor: P.limestone,
    corniceFinish: 3,
    floors: 3,
    bayStep: 4.6,
    groundRetail: false,
    pilasters: true,
    glowTint: '#ffe3a8',
  });
  m.box(6.4, 1.4, 5.0, ssa.cx, ssa.topY + 0.7, ssa.cz, P.steelLight, 4);
}

// ============================================================================
// 7B. THE BLIND PIG / FOUNTAIN TRUST CO. (302 Ferry St — 1672.0, 928.5)
//     Seamless Ferry St & N. 3rd St extension + 3-Story Historic Brick & Limestone
//     + Iconic Curved Forest-Green Barrel Canopy Awning & Sunken Basement Stairs
// ============================================================================
function buildBlindPig302Ferry(m, glow, signs, world) {
  const groundFn = world.baseGround || world.ground;
  const gEast = (x, z) => groundFn(Math.min(x, 1593.0), z);

  // Helper: add sloped/conformal ground-hugging horizontal quad strip across a rect
  const addPavedGrid = (x0, x1, z0, z1, yOff, col, finish, step = 4.5, skipFn = null) => {
    const nx = Math.max(1, Math.ceil((x1 - x0) / step));
    const nz = Math.max(1, Math.ceil((z1 - z0) / step));
    const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    const coords = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) {
        const ax = x0 + ix * dx, bx = ax + dx;
        const az = z0 + iz * dz, bz = az + dz;
        if (skipFn && skipFn((ax + bx) * 0.5, (az + bz) * 0.5)) continue;
        const y00 = gEast(ax, az) + yOff;
        const y10 = gEast(bx, az) + yOff;
        const y11 = gEast(bx, bz) + yOff;
        const y01 = gEast(ax, bz) + yOff;
        coords.push(ax, y00, az, ax, y01, bz, bx, y11, bz, ax, y00, az, bx, y11, bz, bx, y10, az);
      }
    }
    if (!coords.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    g.computeVertexNormals();
    m.add(g, col, finish);
  };

  // 1) Seamless Ferry St & N. 3rd St Asphalt + Concrete Sidewalks & Curbs (x = 1590..1690, z = 908..960)
  // Base urban ground pad east of terrain boundary so zero gap above horizon skirt (skipping stairwell pit!)
  const inStairPit = (x, z) => x >= 1661.2 && x <= 1671.8 && z >= 916.5 && z <= 919.6;
  addPavedGrid(1592.5, 1692.0, 906.0, 962.0, 0.24, '#565a54', 0, 5.0, inStairPit);

  // Weathered asphalt Ferry St extension (z = 944.5..953.0) + N. 3rd St corner (x = 1648.0..1658.0, z = 908.0..960.0)
  addPavedGrid(1591.0, 1690.0, 944.5, 953.0, 0.312, P.asphalt, 0, 4.5);
  addPavedGrid(1648.0, 1658.0, 908.0, 960.0, 0.316, P.asphalt, 0, 4.5);
  // Subtle yellow dashed center stripes on Ferry St & crosswalk bars at Ferry & 3rd
  for (let sx = 1596.0; sx <= 1686.0; sx += 7.5) {
    if (sx > 1645.0 && sx < 1661.0) continue;
    const sy = gEast(sx, 948.75) + 0.328;
    m.box(3.2, 0.02, 0.16, sx, sy, 948.75, '#c6a244', 0);
  }
  for (let cz = 945.4; cz <= 952.0; cz += 1.25) {
    m.box(2.0, 0.02, 0.45, 1659.2, gEast(1659.2, cz) + 0.328, cz, '#d8d5cc', 0);
  }
  for (let cx = 1649.2; cx <= 1656.8; cx += 1.35) {
    m.box(0.45, 0.02, 2.0, cx, gEast(cx, 943.5) + 0.328, 943.5, '#d8d5cc', 0);
  }

  // Concrete sidewalks & curbs seated smoothly on gEast (leaving sunken Blind Pig stairwell cleanly open!)
  addPavedGrid(1592.0, 1690.0, 937.4, 944.5, 0.42, P.sidewalk, 0, 4.0); // Ferry St north sidewalk
  addPavedGrid(1592.0, 1690.0, 953.0, 957.8, 0.42, P.sidewalk, 0, 4.0); // Ferry St south sidewalk
  addPavedGrid(1658.0, 1661.5, 908.0, 937.5, 0.42, P.sidewalk, 0, 3.5); // N. 3rd St east sidewalk
  addPavedGrid(1661.5, 1686.0, 908.0, 916.7, 0.42, P.sidewalk, 0, 3.5); // Sidewalk north of Blind Pig stairwell
  addPavedGrid(1671.6, 1686.0, 916.7, 919.6, 0.42, P.sidewalk, 0, 3.5); // Concrete apron east of stairwell
  addPavedGrid(1644.5, 1648.0, 908.0, 944.5, 0.42, P.sidewalk, 0, 3.5); // N. 3rd St west sidewalk
  // Crisp raised concrete street curbs along Ferry St & N. 3rd St
  m.box(55.5, 0.16, 0.24, 1620.0, gEast(1620.0, 944.4) + 0.36, 944.4, P.concrete, 3);
  m.box(31.5, 0.16, 0.24, 1674.0, gEast(1674.0, 944.4) + 0.36, 944.4, P.concrete, 3);
  m.box(97.0, 0.16, 0.24, 1641.0, gEast(1641.0, 953.1) + 0.36, 953.1, P.concrete, 3);
  m.box(0.24, 0.16, 36.2, 1658.1, gEast(1658.1, 926.2) + 0.36, 926.2, P.concrete, 3);

  // 2) 3-Story Historic Brick & Rusticated Limestone Building (302 Ferry St: cx = 1672.0, cz = 928.5, w = 22.0, d = 18.0)
  const cx = 1672.0, cz = 928.5, W = 22.0, D = 18.0;
  const xMin = cx - W * 0.5, xMax = cx + W * 0.5; // 1661.0 .. 1683.0
  const zMin = cz - D * 0.5, zMax = cz + D * 0.5; // 919.5 .. 937.5
  const baseY = gEast(cx, cz) + 0.42;
  const sink = 2.4;
  const baseLimestoneH = 2.6;
  const brickTopY = baseY + 13.4;
  const roofPeakY = baseY + 15.8;

  // Raised rusticated white/light-gray limestone basement (0..2.6m) with stepped courses
  m.box(W + 0.24, baseLimestoneH + sink, D + 0.24, cx, baseY + (baseLimestoneH - sink) * 0.5, cz, P.limestoneWhite, 3);
  for (let c = 0; c < 4; c++) {
    const cy = baseY + 0.35 + c * 0.62;
    m.box(W + 0.38, 0.42, D + 0.38, cx, cy, cz, c % 2 === 0 ? P.precastWhite : P.precastLight, 3);
  }
  // Crisp projecting limestone water-table sill band
  m.box(W + 0.58, 0.28, D + 0.58, cx, baseY + baseLimestoneH + 0.08, cz, P.precastWhite, 3);

  // 3 stories of rich weathered red brick (2.6..13.4m)
  const brickH = brickTopY - (baseY + baseLimestoneH + 0.16);
  m.box(W, brickH, D, cx, baseY + baseLimestoneH + 0.16 + brickH * 0.5, cz, P.brickBlindPig, 1);

  // Rusticated limestone corner quoins on all 4 corners
  for (const qx of [xMin + 0.25, xMax - 0.25]) {
    for (const qz of [zMin + 0.25, zMax - 0.25]) {
      for (let q = 0; q < 12; q++) {
        m.box(q % 2 === 0 ? 0.92 : 0.62, 0.52, q % 2 === 0 ? 0.62 : 0.92, qx, baseY + 3.0 + q * 0.84, qz, P.castStoneLight, 3);
      }
    }
  }

  // Helper: arched brick window topped by buff limestone keystone & sill
  const addArchedWindow = (wx, wy, wz, nx, nz, yaw, lit) => {
    const ww = 1.48, wh = 2.05;
    // Buff limestone sill
    m.box(ww + 0.32, 0.20, 0.30, wx + nx * 0.13, wy - wh * 0.5 - 0.09, wz + nz * 0.13, P.limestoneLight, 3, yaw);
    // Dark recessed frame & glass
    m.box(ww + 0.10, wh + 0.06, 0.18, wx + nx * 0.06, wy, wz + nz * 0.06, P.iron, 4, yaw);
    m.box(ww - 0.08, wh - 0.08, 0.20, wx + nx * 0.09, wy, wz + nz * 0.09, P.glassDark, 2, yaw);
    // Arched brick fanlight header + projecting buff limestone keystone
    m.cyl(ww * 0.56, ww * 0.56, 0.24, 10, wx + nx * 0.07, wy + wh * 0.44, wz + nz * 0.07, P.brickDeep, 1, yaw, Math.PI * 0.5, 0);
    m.box(0.32, 0.48, 0.34, wx + nx * 0.16, wy + wh * 0.5 + 0.22, wz + nz * 0.16, P.limestoneLight, 3, yaw);
    if (lit) {
      glow.box(ww - 0.24, wh - 0.26, 0.10, wx + nx * 0.15, wy - 0.04, wz + nz * 0.15, '#ffd786', yaw);
    }
  };

  // Arched windows across all 3 brick stories on South (Ferry), North (Alley/Blind Pig), West (3rd St) & East faces
  for (let f = 0; f < 3; f++) {
    const wy = baseY + 4.35 + f * 3.35;
    for (let i = 0; i < 5; i++) {
      const wx = xMin + 2.8 + i * 4.1;
      // Skip center Ferry St main door bay on floor 1
      if (!(f === 0 && i === 2)) {
        addArchedWindow(wx, wy, zMax, 0, 1, 0, (i * 5 + f * 3) % 3 !== 0);
      }
      addArchedWindow(wx, wy, zMin, 0, -1, Math.PI, (i * 7 + f * 2) % 3 !== 0);
    }
    for (let j = 0; j < 4; j++) {
      const wz = zMin + 2.8 + j * 4.15;
      addArchedWindow(xMin, wy, wz, -1, 0, -Math.PI * 0.5, (j * 5 + f * 4) % 3 !== 0);
      addArchedWindow(xMax, wy, wz, 1, 0, Math.PI * 0.5, (j * 3 + f * 5) % 4 === 0);
    }
  }
  // Small glowing barred basement pub windows along West (3rd St) rusticated limestone wall
  for (const wz of [zMin + 4.5, zMin + 9.2, zMin + 13.8]) {
    m.box(0.24, 1.05, 1.45, xMin - 0.08, baseY + 1.35, wz, P.iron, 4);
    glow.box(0.14, 0.82, 1.18, xMin - 0.16, baseY + 1.35, wz, '#ffbe5c');
  }

  // Carved bracketed eaves cornice & true sloped dark hipped/pitched slate roof
  m.box(W + 1.25, 0.58, D + 1.25, cx, brickTopY + 0.12, cz, P.bronze, 4);
  m.box(W + 1.45, 0.24, D + 1.45, cx, brickTopY + 0.48, cz, P.limestoneDark, 3);
  for (let bx = xMin + 0.8; bx <= xMax - 0.8; bx += 1.65) {
    m.box(0.20, 0.52, 0.44, bx, brickTopY - 0.28, zMin - 0.34, P.limestoneDark, 3);
    m.box(0.20, 0.52, 0.44, bx, brickTopY - 0.28, zMax + 0.34, P.limestoneDark, 3);
  }
  for (let bz = zMin + 0.8; bz <= zMax - 0.8; bz += 1.65) {
    m.box(0.44, 0.52, 0.20, xMin - 0.34, brickTopY - 0.28, bz, P.limestoneDark, 3);
    m.box(0.44, 0.52, 0.20, xMax + 0.34, brickTopY - 0.28, bz, P.limestoneDark, 3);
  }
  const rTiers = 7;
  const rStart = brickTopY + 0.58;
  const rH = roofPeakY - rStart;
  for (let t = 0; t < rTiers; t++) {
    const f0 = t / rTiers, f1 = (t + 1) / rTiers;
    const tw = Math.max(5.5, (W + 1.1) * (1 - f0 * 0.72));
    const td = Math.max(1.4, (D + 1.1) * (1 - f0 * 0.88));
    m.box(tw, (f1 - f0) * rH + 0.08, td, cx, rStart + (f0 + f1) * 0.5 * rH, cz, t % 2 === 0 ? P.slateDark : P.slate, 4);
  }
  m.box(5.8, 0.22, 0.26, cx, roofPeakY + 0.08, cz, P.copper, 4);
  m.box(1.3, 3.2, 1.3, xMax - 4.0, brickTopY + 2.4, cz - 2.0, P.brickDeep, 1);

  // 3) Ferry St (South) Facade: Weathered double wood doors + FOUNTAIN TRUST CO. plaque + black steel double-run stair UP
  const fBaseY = gEast(cx, zMax + 1.0) + 0.42;
  const landY = baseY + baseLimestoneH + 0.12;
  // Arched stone entry surround + weathered double wooden doors
  m.box(3.4, 3.45, 0.38, cx, landY + 1.72, zMax + 0.10, P.castStoneLight, 3);
  m.box(2.25, 2.55, 0.28, cx, landY + 1.28, zMax + 0.18, '#5a3b25', 0);
  m.box(0.08, 2.55, 0.32, cx, landY + 1.28, zMax + 0.20, P.iron, 4);
  glow.box(1.9, 0.52, 0.12, cx, landY + 2.86, zMax + 0.22, '#ffe09c');
  // FOUNTAIN TRUST CO. heritage corner plaque
  signs.addSign('fountain_trust', xMin + 3.6, baseY + 3.45, zMax + 0.18, 2.6, 0.62, 0, 1);
  // Black steel double-run exterior stair going UP to the main-floor Ferry St entry
  m.box(3.6, 0.22, 1.85, cx, landY - 0.11, zMax + 1.0, P.iron, 4);
  for (const sx of [cx - 1.7, cx + 1.7]) {
    m.box(0.14, landY - fBaseY, 0.14, sx, (landY + fBaseY) * 0.5, zMax + 1.85, P.iron, 4);
  }
  m.box(3.7, 0.08, 0.08, cx, landY + 0.98, zMax + 1.88, P.iron, 4);
  for (const dir of [-1, 1]) {
    const stepsUp = 9;
    const runLen = 3.2;
    const rise = landY - fBaseY;
    for (let s = 0; s < stepsUp; s++) {
      const f = (s + 0.5) / stepsUp;
      const sx = cx + dir * (1.8 + f * runLen);
      const sy = landY - f * rise;
      m.box(runLen / stepsUp + 0.06, 0.08, 1.35, sx, sy, zMax + 1.05, P.iron, 4);
    }
    // Sloped steel stringer & handrail
    const slLen = Math.hypot(runLen, rise);
    const slRoll = -dir * Math.atan2(rise, runLen);
    m.box(slLen, 0.22, 0.10, cx + dir * (1.8 + runLen * 0.5), fBaseY + rise * 0.5, zMax + 1.72, P.iron, 4, 0, 0, slRoll);
    m.box(slLen, 0.07, 0.07, cx + dir * (1.8 + runLen * 0.5), fBaseY + rise * 0.5 + 0.96, zMax + 1.72, P.iron, 4, 0, 0, slRoll);
    for (let p = 0; p <= 4; p++) {
      const f = p / 4;
      const px = cx + dir * (1.8 + f * runLen);
      const py = landY - f * rise;
      m.box(0.05, 0.98, 0.05, px, py + 0.49, zMax + 1.72, P.iron, 4);
    }
  }

  // 4) NW Corner (N. 3rd St, x = 1660.6, z = 920.2): ornate wrought-iron bracket & double-sided BLIND PIG · PUB blade sign
  const nwY = gEast(1660.6, 920.2) + 0.42;
  m.box(1.55, 0.10, 0.10, 1660.25, nwY + 4.45, 920.2, P.iron, 4);
  m.box(1.25, 0.08, 0.08, 1660.45, nwY + 4.02, 920.2, P.iron, 4, 0, 0, 0.58);
  m.box(0.14, 0.85, 0.22, 1660.96, nwY + 4.18, 920.2, P.iron, 4);
  for (const cxHook of [1659.82, 1660.58]) {
    m.box(0.05, 0.28, 0.05, cxHook, nwY + 4.28, 920.2, P.iron, 4);
  }
  m.box(1.36, 1.24, 0.10, 1660.20, nwY + 3.56, 920.2, P.iron, 4);
  signs.addSign('blindpig_blade', 1660.20, nwY + 3.56, 920.11, 1.30, 1.18, 0, -1, false);
  signs.addSign('blindpig_blade', 1660.20, nwY + 3.56, 920.29, 1.30, 1.18, 0, 1, false);

  // 5) North Facade (z = 919.5): ICONIC BLIND PIG SUNKEN BASEMENT STAIRS & CURVED FOREST-GREEN BARREL CANOPY AWNING
  const stX0 = 1661.5, stX1 = 1671.5, stZ0 = 916.8, stZ1 = 919.5;
  const stW = stX1 - stX0; // 10.0m
  const stD = stZ1 - stZ0; // 2.7m
  const stCx = (stX0 + stX1) * 0.5;
  const stCz = (stZ0 + stZ1) * 0.5;
  const swY = gEast(stCx, stCz) + 0.42;
  // Bottom of sunken stairwell sits cleanly at gEast - 0.43 (0.85m below sidewalk, staying safely above horizonSkirt!)
  const pitDepth = 0.86;
  const pitFloorY = swY - pitDepth;

  // Sunken concrete stairwell retaining walls & floor
  m.box(stW + 0.3, 0.14, stD + 0.2, stCx, pitFloorY - 0.05, stCz, '#4e5052', 0);
  m.box(stW + 0.35, pitDepth + 0.26, 0.24, stCx, pitFloorY + (pitDepth + 0.26) * 0.5, stZ0 - 0.08, P.concrete, 3); // north curb wall
  m.box(0.26, pitDepth + 0.26, stD + 0.24, stX1 + 0.08, pitFloorY + (pitDepth + 0.26) * 0.5, stCz, P.concrete, 3); // east return wall

  // 8 concrete steps descending EASTWARD from N. 3rd St sidewalk (x = 1661.7 -> 1668.5) down to sunken pub entry landing
  const stepCount = 8;
  const stairRun = 6.8;
  const treadW = stairRun / stepCount;
  for (let s = 0; s < stepCount; s++) {
    const stepTopY = swY - ((s + 1) / stepCount) * pitDepth;
    const stepH = Math.max(0.08, stepTopY - pitFloorY);
    const sx = stX0 + 0.25 + (s + 0.5) * treadW;
    m.box(treadW + 0.04, stepH, stD - 0.16, sx, pitFloorY + stepH * 0.5, stCz, s % 2 === 0 ? P.sidewalk : '#aaa69c', 0);
    // Crisp dark riser shadow nosing so each descending step reads sharply from street view
    m.box(0.06, 0.04, stD - 0.16, sx - treadW * 0.5, stepTopY + 0.01, stCz, '#36383b', 0);
  }

  // Warm-glowing recessed basement pub entrance door at the bottom east end (x = 1670.5, z = 919.45)
  const doorX = 1670.0;
  m.box(1.95, 2.25, 0.34, doorX, pitFloorY + 1.12, stZ1 - 0.04, P.blindPigGreen, 0);
  m.box(1.45, 2.08, 0.24, doorX, pitFloorY + 1.06, stZ1 - 0.10, '#3a261a', 0);
  // Frosted amber pub glass upper panel + warm neon beer-sign glow inside basement pub window
  glow.box(1.05, 1.05, 0.12, doorX, pitFloorY + 1.46, stZ1 - 0.20, '#ffbd58');
  glow.box(0.95, 0.42, 0.10, doorX - 1.9, pitFloorY + 1.55, stZ1 - 0.14, '#ff6a44'); // warm red-amber neon beer sign glow
  glow.sphere(0.14, doorX, pitFloorY + 2.38, stZ1 - 0.32, '#ffe49e', 6); // warm pub entry sconce

  // Black vertical-picket metal safety railings along outer north & east stairwell concrete curbs
  const curbTopY = swY + 0.24;
  m.box(stW + 0.28, 0.07, 0.07, stCx, curbTopY + 1.02, stZ0 - 0.08, P.iron, 4);
  m.box(stW + 0.28, 0.05, 0.05, stCx, curbTopY + 0.14, stZ0 - 0.08, P.iron, 4);
  for (let px = stX0; px <= stX1 + 0.1; px += 0.28) {
    m.box(0.035, 0.96, 0.035, px, curbTopY + 0.56, stZ0 - 0.08, P.iron, 4);
  }
  m.box(0.07, 0.07, stD + 0.12, stX1 + 0.08, curbTopY + 1.02, stCz, P.iron, 4);
  for (let pz = stZ0; pz <= stZ1; pz += 0.28) {
    m.box(0.035, 0.96, 0.035, stX1 + 0.08, curbTopY + 0.56, pz, P.iron, 4);
  }
  // Continuous black pipe handrail mounted along rusticated limestone north wall descending down the stairs
  const hrLen = Math.hypot(stairRun, pitDepth);
  const hrRoll = -Math.atan2(pitDepth, stairRun);
  m.box(hrLen, 0.06, 0.06, stX0 + 0.25 + stairRun * 0.5, swY - pitDepth * 0.5 + 0.94, stZ1 - 0.18, P.iron, 4, 0, 0, hrRoll);
  for (const frac of [0.1, 0.5, 0.9]) {
    const bx = stX0 + 0.25 + stairRun * frac;
    const by = swY - pitDepth * frac + 0.92;
    m.box(0.06, 0.06, 0.22, bx, by, stZ1 - 0.08, P.iron, 4);
  }

  // Signature Dark Forest-Green Curved Barrel Canopy Awning (#1d4a32) spanning over the descending stairs
  const eaveH = swY + 2.38;
  const barrelR = stD * 0.5; // 1.35m
  const barrelRise = 0.96;
  // Slender silver-gray metal support posts + horizontal eave rail
  for (const px of [stX0 + 0.12, stX0 + 3.4, stX0 + 6.7, stX1 - 0.12]) {
    m.cyl(0.045, 0.048, eaveH - curbTopY, 8, px, (eaveH + curbTopY) * 0.5, stZ0 - 0.04, P.silverTrim, 4);
  }
  m.box(stW + 0.1, 0.08, 0.08, stCx, eaveH, stZ0 - 0.04, P.silverTrim, 4);
  // Smooth 10-segment curved barrel vault canopy
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI;
    const a1 = ((i + 1) / segs) * Math.PI;
    const z0 = stCz - Math.cos(a0) * barrelR;
    const y0 = eaveH + Math.sin(a0) * barrelRise;
    const z1 = stCz - Math.cos(a1) * barrelR;
    const y1 = eaveH + Math.sin(a1) * barrelRise;
    const segL = Math.hypot(z1 - z0, y1 - y0) + 0.05;
    const pitch = Math.atan2(y1 - y0, z1 - z0);
    m.box(stW + 0.14, 0.10, segL, stCx, (y0 + y1) * 0.5, (z0 + z1) * 0.5, P.blindPigGreen, 0, 0, -pitch, 0);
  }
  // Forest-green north outer valance skirt + closed curved west front tympanum facing N. 3rd St
  m.box(stW + 0.14, 0.44, 0.08, stCx, eaveH - 0.18, stZ0 - 0.02, P.blindPigGreen, 0);
  m.box(0.10, 0.92, stD - 0.12, stX0 - 0.04, eaveH + 0.36, stCz, P.blindPigGreen, 0);
  m.box(0.10, 0.44, stD * 0.72, stX0 - 0.04, eaveH + 0.74, stCz, P.blindPigGreen, 0);
  // Warm under-canopy downlights illuminating the descending stairs at night
  for (const lx of [stX0 + 1.8, stX0 + 5.0, stX0 + 8.2]) {
    glow.sphere(0.13, lx, eaveH + 0.65, stCz, '#ffe5a4', 5);
  }
  // Crisp painted atlas graphics:
  // West-facing front valance: white pig silhouette logo + two white down arrows (↓ ↓)
  signs.addSign('blindpig_front', stX0 - 0.09, eaveH + 0.38, stCz, 2.25, 1.12, -1, 0);
  // North canopy side panel: bold white "THE BLIND PIG" lettering
  signs.addSign('blindpig_side', stCx, eaveH + 0.10, stZ0 - 0.09, 6.6, 0.68, 0, -1);
}

// ============================================================================
// 8. TIPPECANOE COUNTY COURTHOUSE (1884 Second Empire Dome & Clocktower Skyline)
// ============================================================================
function buildCourthouseSkyline(m, glow, world) {
  const cx = 1658.0;
  const cz = 1102.0;
  const baseY = world.ground(cx, cz);

  // Deep rusticated Indiana limestone terrace plinth (sunk 6.5m so zero gap on east horizon skirt!)
  m.box(50.0, 10.5, 42.0, cx, baseY - 1.25, cz, P.limestoneDark, 3);
  m.box(48.0, 0.55, 40.0, cx, baseY + 4.2, cz, P.limestoneLight, 3);

  // Monumental 3-story Beaux-Arts / Second Empire Indiana Limestone Main Pavilion
  m.box(44.0, 13.5, 36.0, cx, baseY + 11.0, cz, P.limestone, 3);
  for (const sx of [-19.0, 19.0]) {
    for (const sz of [-15.0, 15.0]) {
      m.box(10.5, 14.2, 10.5, cx + sx, baseY + 11.35, cz + sz, P.limestoneLight, 3);
      m.cyl(3.8, 5.8, 4.4, 4, cx + sx, baseY + 20.6, cz + sz, P.slate, 4, Math.PI * 0.25);
      m.box(5.6, 0.42, 5.6, cx + sx, baseY + 22.9, cz + sz, P.gold, 4);
    }
  }
  m.box(46.2, 1.1, 38.2, cx, baseY + 18.0, cz, P.limestoneLight, 3);
  m.box(42.0, 3.8, 34.0, cx, baseY + 20.2, cz, P.slate, 4);
  m.box(38.0, 1.4, 30.0, cx, baseY + 22.4, cz, P.slateDark, 4);

  // 4 Classical Pedimented Porticos with fluted columns
  for (const [dx, dz, rot] of [[-23.2, 0, Math.PI * 0.5], [23.2, 0, -Math.PI * 0.5], [0, -19.2, 0], [0, 19.2, Math.PI]]) {
    const px = cx + dx, pz = cz + dz;
    m.box(12.4, 1.2, 3.6, px, baseY + 16.9, pz, P.limestoneLight, 3, rot);
    m.box(10.2, 1.35, 2.8, px, baseY + 18.1, pz, P.limestone, 3, rot);
    m.box(6.4, 1.15, 2.6, px, baseY + 19.25, pz, P.limestoneLight, 3, rot);
    for (const off of [-4.5, -1.5, 1.5, 4.5]) {
      const colX = px + Math.cos(rot) * off;
      const colZ = pz - Math.sin(rot) * off;
      m.cyl(0.46, 0.54, 12.2, 8, colX, baseY + 10.3, colZ, P.limestoneLight, 3);
    }
  }
  for (const sx of [-22.15, 22.15]) {
    for (const sz of [-10.0, -5.0, 5.0, 10.0]) {
      glow.box(0.24, 4.2, 2.0, cx + sx, baseY + 11.4, cz + sz, '#ffd988');
    }
  }
  for (const sz of [-18.15, 18.15]) {
    for (const sx of [-12.0, -6.5, 6.5, 12.0]) {
      glow.box(2.0, 4.2, 0.24, cx + sx, baseY + 11.4, cz + sz, '#ffd988');
    }
  }

  // Grand Central Square Tower Base & Octagonal Clocktower Drum
  m.box(14.8, 9.0, 14.8, cx, baseY + 24.5, cz, P.limestone, 3);
  m.box(15.6, 0.85, 15.6, cx, baseY + 29.2, cz, P.limestoneLight, 3);
  m.cyl(6.5, 6.9, 7.6, 8, cx, baseY + 33.0, cz, P.limestoneLight, 3, Math.PI * 0.125);
  m.cyl(7.1, 7.1, 0.72, 8, cx, baseY + 37.0, cz, P.limestone, 3, Math.PI * 0.125);

  // 4 Grand Illuminated Courthouse Clock Faces
  for (const [ox, oz, isX] of [[-6.7, 0, true], [6.7, 0, true], [0, -6.7, false], [0, 6.7, false]]) {
    const tiltZ = isX ? Math.PI * 0.5 : 0;
    const tiltX = isX ? 0 : Math.PI * 0.5;
    m.cyl(2.45, 2.45, 0.42, 14, cx + ox, baseY + 33.2, cz + oz, P.gold, 4, 0, tiltX, tiltZ);
    glow.cyl(2.05, 2.05, 0.48, 14, cx + ox, baseY + 33.2, cz + oz, '#fff4d4', 0, tiltX, tiltZ);
    if (isX) {
      const s = Math.sign(ox);
      m.box(0.32, 1.38, 0.18, cx + ox + s * 0.16, baseY + 33.75, cz, P.iron, 4);
      m.box(0.32, 0.18, 1.05, cx + ox + s * 0.16, baseY + 33.2, cz + 0.4, P.iron, 4);
    } else {
      const s = Math.sign(oz);
      m.box(0.18, 1.38, 0.32, cx, baseY + 33.75, cz + oz + s * 0.16, P.iron, 4);
      m.box(1.05, 0.18, 0.32, cx + 0.4, baseY + 33.2, cz + oz + s * 0.16, P.iron, 4);
    }
  }

  // Sweeping Ribbed Zinc-Silver Second Empire Dome
  const domeTiers = [
    [6.1, 6.7, 2.4, 38.4],
    [5.0, 6.1, 2.4, 40.8],
    [3.5, 5.0, 2.2, 43.1],
    [1.9, 3.5, 1.8, 45.1],
  ];
  for (const [rt, rb, h, yOff] of domeTiers) {
    m.cyl(rt, rb, h, 12, cx, baseY + yOff, cz, P.domeZinc, 4);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 5.2;
    const rz = cz + Math.sin(a) * 5.2;
    m.box(0.38, 8.2, 0.55, rx, baseY + 41.2, rz, P.domeRib, 4, -a, 0, 0.34);
    glow.sphere(0.42, cx + Math.cos(a) * 6.9, baseY + 37.5, cz + Math.sin(a) * 6.9, '#ffe39c', 6);
  }

  // Open Colonnaded Lantern Cupola & Golden Lady Justice Finial (~54m above grade)
  m.cyl(2.1, 2.2, 0.5, 8, cx, baseY + 46.2, cz, P.limestoneLight, 3);
  glow.cyl(1.35, 1.35, 2.7, 8, cx, baseY + 47.8, cz, '#ffe9a8');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.cyl(0.18, 0.20, 3.0, 6, cx + Math.cos(a) * 1.85, baseY + 47.9, cz + Math.sin(a) * 1.85, P.limestoneLight, 3);
  }
  m.cone(2.25, 2.4, 8, cx, baseY + 50.6, cz, P.domeZinc, 4);
  m.cyl(0.28, 0.42, 2.2, 8, cx, baseY + 52.8, cz, P.goldBright, 4);
  m.cyl(0.08, 0.14, 1.4, 6, cx, baseY + 54.4, cz, P.goldBright, 4);
}

// ============================================================================
// 9. DOWNTOWN LAFAYETTE VINTAGE STREETLAMPS (2nd St, Main St, Ferry St & Columbia St)
// ============================================================================
function buildDowntownStreetlamps(m, glow, world) {
  const groundFn = world.baseGround || world.ground;
  const lampCoords = [
    // North & South 2nd Street corridor
    [1546.5, 962], [1558.5, 962],
    [1546.5, 992], [1558.5, 992],
    [1558.5, 1022],
    [1546.5, 1072], [1558.5, 1072],
    [1546.5, 1102], [1558.5, 1102],
    [1546.5, 1134], [1558.5, 1134],
    [1546.5, 1172], [1558.5, 1172],
    [1546.5, 1204], [1558.5, 1204],
    [1546.5, 1236], [1558.5, 1236],
    [1546.5, 1272], [1558.5, 1272],
    [1546.5, 1304], [1558.5, 1304],
    // Main Street east from 2nd St toward Courthouse Square
    [1574.0, 1043.2], [1574.0, 1055.2],
    [1594.0, 1043.0], [1594.0, 1055.0],
    // Ferry Street corridor east toward 302 Ferry St / The Blind Pig
    [1608.0, 943.6], [1632.0, 943.6],
    [1659.0, 943.4], [1682.0, 943.4],
    [1659.0, 914.5],
    // Columbia Street corridor
    [1502.0, 1143.5], [1502.0, 1154.5],
    [1528.0, 1143.5], [1528.0, 1154.5],
    [1578.0, 1143.2], [1578.0, 1154.2],
  ];

  for (const [lx, lz] of lampCoords) {
    const ly = groundFn(Math.min(lx, 1593.0), lz) + (lx > 1593.0 ? 0.42 : 0);
    m.cyl(0.14, 0.24, 0.72, 6, lx, ly + 0.36, lz, P.iron, 4);
    m.cyl(0.07, 0.11, 4.1, 6, lx, ly + 2.65, lz, P.iron, 4);
    m.box(1.1, 0.08, 0.08, lx, ly + 4.45, lz, P.iron, 4);
    glow.sphere(0.22, lx - 0.52, ly + 4.72, lz, '#ffe5a2', 6);
    glow.sphere(0.22, lx + 0.52, ly + 4.72, lz, '#ffe5a2', 6);
  }
}

// ============================================================================
// ENTRY POINT + DISTANCE CULLING, EVENING GLOW, CROWD SWAY & AMTRAK ANIMATION
// ============================================================================
export function buildLafayette(scene, world, material) {
  const group = new T.Group();
  group.name = 'Downtown Lafayette & Riehle Plaza';

  const m = makeBatch();
  const glow = makeGlowBatch();
  const glowList = [];
  const signs = makeSignAtlasBatch(glowList);

  buildBigFourDepot(m, glow, signs, world);
  const { trainGroup, placeTrain } = buildTracksAndAmtrakTrain(m, glow, world, material, glowList);
  buildRiehlePlaza(m, glow, signs, world);
  buildMarqAndBru(m, glow, signs, world);
  buildSgtPrestons(m, glow, signs, world);
  buildMainSecondBlock(m, glow, signs, world);
  buildRemainingDowntownBuildings(m, glow, signs, world);
  buildBlindPig302Ferry(m, glow, signs, world);
  buildCourthouseSkyline(m, glow, world);
  buildDowntownStreetlamps(m, glow, world);
  const { crowdMesh, crowdUniforms } = buildVaultCrowd(world, glowList);

  // Draw Call 1: Single merged opaque finish-tagged Downtown Lafayette structure mesh
  const structureMesh = m.build(material, 'Lafayette Structure', true);
  if (structureMesh) {
    structureMesh.matrixAutoUpdate = false;
    structureMesh.updateMatrix();
    group.add(structureMesh);
  }
  // Draw Call 2: Single merged evening-emissive glow mesh
  const glowMesh = glow.build('#ffcf78', 0.18, 1.55, glowList, 'Lafayette Evening Glow');
  if (glowMesh) {
    glowMesh.matrixAutoUpdate = false;
    glowMesh.updateMatrix();
    group.add(glowMesh);
  }
  // Draw Call 3: Single merged 1024x1024 packed Signage Atlas mesh
  const signMesh = signs.build('Lafayette Signage Atlas');
  if (signMesh) {
    signMesh.matrixAutoUpdate = false;
    signMesh.updateMatrix();
    group.add(signMesh);
  }
  // Draw Calls 4 & 5: Animated Amtrak Train (body + lights)
  group.add(trainGroup);
  // Draw Call 6: Single GPU-animated Vault Crowd mesh (205 N 2nd St)
  if (crowdMesh) {
    group.add(crowdMesh);
  }

  scene.add(group);

  // Distance culling center & base radius (680 * 1.25 = 850m on High -> 0 draw calls from Spawn, PMU & 210 W Wood St,
  // while keeping The Blind Pig at 1672, 929 visible from Riehle Plaza & Myers Bridge!)
  const cullX = 1555.0;
  const cullZ = 1065.0;
  const baseRadius = 680.0;

  // Train cycle: 64s smooth arrival -> 12s station dwell at Big Four Depot (z = 1002) ->
  // southbound departure gliding 5.5m cleanly UNDER MYERS_OVERPASS (z = 1046) -> turnaround
  // Start at t = 16.0s so the train greets players immediately beside the Big Four Depot platform!
  const CYCLE = 64.0;
  const Z_NORTH = 925.0;
  const Z_DEPOT = 1002.0;
  const Z_SOUTH = 1068.0;
  let trainTime = 16.0;
  let lastNow = typeof performance !== 'undefined' ? performance.now() : 0;
  let lastEvening = -1;
  let lastCamX = Infinity, lastCamZ = Infinity, lastTier = -1;

  const smoothstep01 = (t) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };

  // Supports both update(dt, camera, tier) and update(camera, tier)
  return function updateLafayette(a, b, c) {
    let dt = 0;
    let camera = null;
    let tier = 1;

    if (typeof a === 'number') {
      dt = Math.min(Math.max(a, 0), 0.1);
      camera = b || null;
      tier = c ?? 1;
    } else {
      const now = typeof performance !== 'undefined' ? performance.now() : lastNow + 16;
      dt = Math.min(Math.max((now - lastNow) * 0.001, 0), 0.05);
      lastNow = now;
      camera = a || null;
      tier = b ?? 1;
    }

    if (camera?.position) {
      const { x, z } = camera.position;
      if (tier !== lastTier || Math.abs(x - lastCamX) + Math.abs(z - lastCamZ) >= 12) {
        lastCamX = x;
        lastCamZ = z;
        lastTier = tier;
        const scale = tier === 0 ? 0.58 : tier === 1 ? 0.78 : 1.25;
        const r = baseRadius * scale;
        const dx = cullX - x;
        const dz = cullZ - z;
        group.visible = dx * dx + dz * dz < r * r;
      }
    }

    if (!group.visible) return;

    const evening = world.evening?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.18, 0.72);
      for (const item of glowList) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
    }

    if (dt > 0) {
      crowdUniforms.uTime.value += dt;
      trainTime = (trainTime + dt) % CYCLE;
      let zPos = Z_DEPOT;
      if (trainTime < 14.0) {
        zPos = Z_NORTH + (Z_DEPOT - Z_NORTH) * smoothstep01(trainTime / 14.0);
      } else if (trainTime < 26.0) {
        zPos = Z_DEPOT;
      } else if (trainTime < 40.0) {
        zPos = Z_DEPOT + (Z_SOUTH - Z_DEPOT) * smoothstep01((trainTime - 26.0) / 14.0);
      } else if (trainTime < 46.0) {
        zPos = Z_SOUTH;
      } else if (trainTime < 60.0) {
        zPos = Z_SOUTH + (Z_NORTH - Z_SOUTH) * smoothstep01((trainTime - 46.0) / 14.0);
      } else {
        zPos = Z_NORTH;
      }
      placeTrain(zPos);
    }
  };
}
