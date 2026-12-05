import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

export const engineeringIconIds = [117146481, 159752222, 117147176, 117146495];

export const engineeringIconHeights = {
  117146481: 18.5,
  159752222: 17.6,
  117147176: 26.7,
  117146495: 19.0,
};

// Ready-to-spread landmark entries matching src/main.js tuple contract:
// [name, osmName, cx, cz, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const engineeringIconLandmarks = [
  [
    'Neil Armstrong Hall of Engineering',
    'Neil Armstrong Hall of Engineering (ARMS)',
    -100.3,
    -256.3,
    [-196.0, -266.2, 0.28],
    '701 W. Stadium Ave.',
    [-186.0, -273.5],
    [-172.0, -278.5],
  ],
  [
    'Lawson Computer Science Building',
    'Lawson Hall (LWSN)',
    -270.7,
    88.9,
    [-232.0, 146.0, 0.14],
    '305 N. University St.',
    [-246.0, 136.0],
    [-258.4, 128.8],
  ],
  [
    'Beering Hall',
    'Beering Hall (BRNG)',
    -191.55,
    334.5,
    [-158.0, 362.0, 0.18],
    '100 N. University St.',
    [-172.0, 344.0],
    [-188.1, 339.3],
  ],
  [
    'Hampton Hall of Civil Engineering',
    'Hampton Hall of Civil Engineering (HAMP)',
    -81.8,
    -181.0,
    [-126.0, -142.0, 0.14],
    '550 Stadium Mall Dr.',
    [-112.0, -152.0],
    [-103.2, -160.1],
  ],
];

// Shared stylized-PBR Purdue campus architectural palette
const P = {
  brick: '#8e5546',
  brickDeep: '#7d493c',
  brickWarm: '#995c4c',
  brickDark: '#694037',
  limestone: '#c9beaa',
  limestoneLight: '#d6ccb9',
  limestoneShade: '#b0a591',
  mortar: '#a39987',
  concrete: '#92989c',
  metalSilver: '#b8c2ca',
  metalPewter: '#8d979f',
  metalDark: '#474f56',
  slateRoof: '#4d545a',
  roofCap: '#5c6369',
  mullionDark: '#30373d',
  mullionAlum: '#a6afb5',
  bladeAlum: '#bcc4ca',
  glassCool: '#4a687a',
  glassDeep: '#3d5869',
  glassMid: '#58788a',
  glassWarmA: '#dfad60',
  glassWarmB: '#e8be76',
  soffitGlow: '#f2cf8c',
  copperTop: '#8b5542',
  copperSoffit: '#a5624a',
  copperEdge: '#543328',
  copperClerestory: '#b3553c',
  clerestoryWhite: '#e4dfd3',
  clerestoryTrim: '#cbc4b6',
  bronzeDark: '#4a3b2e',
  bronzeMid: '#68523e',
  bronzeHi: '#8a6f52',
  graniteDark: '#26292d',
  footprintPale: '#d2cdc0',
};

function ringWinding(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    area += ax * bz - bx * az;
  }
  return area;
}

function makeEdgeFrame(m, originX, originZ, a, b, winding) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const span = Math.hypot(dx, dz);
  const mx = (a[0] + b[0]) * 0.5 - originX;
  const mz = (a[1] + b[1]) * 0.5 - originZ;
  const angle = Math.atan2(dz, -dx) + (winding < 0 ? Math.PI : 0);
  const c = Math.cos(angle);
  const s = Math.sin(angle);

  function toLocal(px, pz) {
    return [mx + px * c + pz * s, mz - px * s + pz * c];
  }

  function box(w, h, d, px, y, pz, color, finish = 0) {
    if (w <= 0.01 || h <= 0.01 || d <= 0.01) return;
    const [wx, wz] = toLocal(px, pz);
    m.box(w, h, d, wx, y, wz, color, finish, angle);
  }

  function quad(w, h, px, y, pz, color, finish = 0) {
    if (w <= 0.01 || h <= 0.01) return;
    const [wx, wz] = toLocal(px, pz);
    const geo = new T.PlaneGeometry(w, h).rotateY(angle).translate(wx, y, wz);
    m.add(geo, color, finish);
  }

  function column(rTop, rBot, h, px, y, pz, color, finish = 0, segs = 8) {
    const [wx, wz] = toLocal(px, pz);
    const geo = new T.CylinderGeometry(rTop, rBot, h, segs).translate(wx, y, wz);
    m.add(geo, color, finish);
  }

  // Extrude a 2D profile defined in (pz_outward, y) along the edge span [u0..u1]
  function sweepProfile(profileZY, u0, u1, color, finish = 0) {
    const width = u1 - u0;
    if (width <= 0.05) return;
    const shape = new T.Shape(profileZY.map(([zOut, yVal]) => new T.Vector2(zOut, yVal)));
    // ExtrudeGeometry extrudes along +Z from 0..width.
    // RotateY(+Math.PI/2) maps shape X (zOut) -> -Z, extrude Z -> +X.
    // Better: rotateY(-Math.PI/2) maps shape X (zOut) -> +Z, shape Y -> +Y, extrude Z (0..width) -> -X.
    // So translate Z by -width/2 first, then rotateY(-Math.PI/2) -> spans X in [-width/2, +width/2], Z = zOut, Y = yVal!
    const uMid = (u0 + u1) * 0.5;
    const geo = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
      .translate(0, 0, -width * 0.5)
      .rotateY(-Math.PI / 2)
      .translate(uMid, 0, 0)
      .rotateY(angle)
      .translate(mx, 0, mz);
    m.add(geo, color, finish);
  }

  // Extrude a front-facing 2D silhouette (px, y) with depth along outward +Z
  function frontShape(pointsXY, depth, px, y, pz, color, finish = 0) {
    const shape = new T.Shape(pointsXY.map(([u, v]) => new T.Vector2(u, v)));
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      .translate(px, y, pz)
      .rotateY(angle)
      .translate(mx, 0, mz);
    m.add(geo, color, finish);
  }

  function signSpec(width, height, px, y, pz) {
    const [wx, wz] = toLocal(px, pz);
    return { width, height, x: wx, y, z: wz, angle };
  }

  return { span, angle, mx, mz, box, quad, column, sweepProfile, frontShape, signSpec };
}

function forEachEdge(m, b, visit) {
  const ring = b.ring;
  const winding = ringWinding(ring);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const next = ring[(i + 1) % ring.length];
    const span = Math.hypot(next[0] - a[0], next[1] - a[1]);
    if (span < 1.2) continue;
    visit(makeEdgeFrame(m, b.x, b.z, a, next, winding), span, i, a, next);
  }
}

function addPrism(m, worldPts, originX, originZ, yBot, yTop, color, finish = 0) {
  const shape = new T.Shape(worldPts.map(([px, pz]) => new T.Vector2(px - originX, -(pz - originZ))));
  const geo = new T.ExtrudeGeometry(shape, { depth: yTop - yBot, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, yBot, 0);
  m.add(geo, color, finish);
}

// Watertight 6-face sloped quad slab (for Armstrong Hall's soaring cantilevered copper-bronze wing)
// Corners p0..p3 are [wx, wz, yBot, yTop] ordered CCW when viewed from above (+Y).
function addSlopedQuadSlab(m, originX, originZ, corners, topColor, botColor, edgeColor, topFinish = 4, botFinish = 4) {
  const t = corners.map(([wx, wz, , yT]) => [wx - originX, yT, wz - originZ]);
  const b = corners.map(([wx, wz, yB]) => [wx - originX, yB, wz - originZ]);

  function addQuadFace(a, c1, c2, d, color, finish) {
    const pos = new Float32Array([
      ...a, ...c1, ...c2,
      ...a, ...c2, ...d,
    ]);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    m.add(geo, color, finish);
  }

  // Top face (+Y normal): a -> d -> c2 -> c1 when corners are CW in (x, z), so verify orientation with signed area
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const [x0, , z0] = t[i];
    const [x1, , z1] = t[(i + 1) % 4];
    area += x0 * z1 - x1 * z0;
  }
  const topOrder = area > 0 ? [t[0], t[3], t[2], t[1]] : [t[0], t[1], t[2], t[3]];
  const botOrder = area > 0 ? [b[0], b[1], b[2], b[3]] : [b[0], b[3], b[2], b[1]];
  addQuadFace(topOrder[0], topOrder[1], topOrder[2], topOrder[3], topColor, topFinish);
  addQuadFace(botOrder[0], botOrder[1], botOrder[2], botOrder[3], botColor, botFinish);

  // 4 outward side fascia faces
  const ringT = area > 0 ? t : [t[0], t[3], t[2], t[1]];
  const ringB = area > 0 ? b : [b[0], b[3], b[2], b[1]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    addQuadFace(ringB[i], ringT[i], ringT[j], ringB[j], edgeColor, 2);
  }
}

// 3D rectangular structural strut between any two world points pA=[wx,y,wz] and pB=[wx,y,wz]
function addBeam3D(m, originX, originZ, pA, pB, width, height, color, finish = 4) {
  const a = new T.Vector3(pA[0] - originX, pA[1], pA[2] - originZ);
  const b = new T.Vector3(pB[0] - originX, pB[1], pB[2] - originZ);
  const dir = new T.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.05) return;
  const mid = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir.normalize());
  const geo = new T.BoxGeometry(width, height, len).applyQuaternion(quat).translate(mid.x, mid.y, mid.z);
  m.add(geo, color, finish);
}

function pointInPoly2D(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function addPitchedMonitor(m, cx, cz, length, width, baseY, ridgeY, yaw, wallColor, roofColor) {
  const eaveY = baseY + (ridgeY - baseY) * 0.48;
  // Concrete/metal base curb
  m.box(length, eaveY - baseY, width, cx, (baseY + eaveY) * 0.5, cz, wallColor, 4, yaw);
  // Gabled pitched slate-metal roof prism along length (local X)
  const hw = width * 0.5 + 0.25;
  const peak = ridgeY - eaveY;
  const gable = new T.Shape([
    new T.Vector2(-hw, 0),
    new T.Vector2(hw, 0),
    new T.Vector2(0, peak),
  ]);
  const roofGeo = new T.ExtrudeGeometry(gable, { depth: length + 0.4, bevelEnabled: false })
    .translate(0, 0, -(length + 0.4) * 0.5)
    .rotateY(Math.PI / 2)
    .translate(0, eaveY, 0)
    .rotateY(yaw)
    .translate(cx, 0, cz);
  m.add(roofGeo, roofColor, 2);
}

function freezeGroup(group) {
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  for (const child of group.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }
}

function createSignMesh(scene, b, name, text, placements, style = {}) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const {
    bg = null,
    border = null,
    fg = '#2e2620',
    font = '700 54px Georgia, serif',
    subtitle = null,
    subColor = '#d2b47c',
    canvasW = 1024,
    canvasH = 112,
  } = style;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvasW, canvasH);

  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvasW - 8, canvasH - 8);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  if (!bg) {
    ctx.shadowColor = 'rgba(255, 248, 236, 0.45)';
    ctx.shadowOffsetY = 2;
  }
  ctx.fillStyle = fg;
  ctx.fillText(text, canvasW * 0.5, subtitle ? canvasH * 0.39 : canvasH * 0.52, canvasW - 44);
  if (subtitle) {
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = subColor;
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(subtitle, canvasW * 0.5, canvasH * 0.76, canvasW - 60);
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  const mat = bg
    ? new T.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.14 })
    : new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.22, depthWrite: false });

  const planes = placements.map(p =>
    new T.PlaneGeometry(p.width, p.height).rotateY(p.angle).translate(p.x, p.y, p.z)
  );
  const geo = planes.length === 1 ? planes[0] : mergeGeometries(planes);
  if (planes.length > 1) {
    for (const g of planes) g.dispose();
  }

  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(b.x, b.y, b.z);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  return mesh;
}

// Shared helper: continuous horizontal ribbon window band (triangle-efficient & crisp)
function ribbonBand(wall, u0, u1, yMid, h, bays, seedOffset, opts = {}) {
  const width = u1 - u0;
  if (width < 1.6) return;
  const {
    out = 0.08,
    mullionColor = P.mullionDark,
    sillColor = P.limestone,
    lintelColor = null,
    warmEvery = 3,
    sunshade = false,
  } = opts;
  const uMid = (u0 + u1) * 0.5;
  const step = width / bays;

  // Continuous dark frame backdrop + 3D limestone sill (and optional lintel)
  wall.quad(width + 0.16, h + 0.16, uMid, yMid, out + 0.03, mullionColor, 0);
  if (sillColor) wall.box(width + 0.24, 0.16, 0.22, uMid, yMid - h * 0.5 - 0.10, out + 0.05, sillColor, 3);
  if (lintelColor) wall.box(width + 0.20, 0.14, 0.18, uMid, yMid + h * 0.5 + 0.09, out + 0.03, lintelColor, 3);

  // Flush outward-facing glass panes (cool sky-reflective finish=6 & warm dusk interior glow finish=5)
  for (let i = 0; i < bays; i++) {
    const u = u0 + (i + 0.5) * step;
    const isWarm = (i + seedOffset) % warmEvery === 1;
    const tint = isWarm
      ? ((i + seedOffset) % 2 === 0 ? P.glassWarmA : P.glassWarmB)
      : (i % 2 === 0 ? P.glassCool : P.glassMid);
    wall.quad(step - 0.14, h - 0.06, u, yMid, out + 0.06, tint, isWarm ? 5 : 6);
  }
  // Vertical mullions between bays
  for (let i = 1; i < bays; i++) {
    wall.quad(0.09, h + 0.04, u0 + i * step, yMid, out + 0.08, mullionColor, 0);
  }
  // Optional 3D aluminum brise-soleil sunshade blade
  if (sunshade) {
    wall.box(width + 0.18, 0.08, 0.62, uMid, yMid + h * 0.5 + 0.10, out + 0.34, P.bladeAlum, 0);
  }
}

// ============================================================================
// 1. NEIL ARMSTRONG HALL OF ENGINEERING (117146481, ARMS) — h = 22.5m (prow)
// ============================================================================
// Actual enclosed wall polygons pulled back underneath the soaring NW (pt[9]) &
// SE (pt[12]) cantilevered copper-bronze roof awnings (verified against Tippecanoe
// 3 cm/px aerials & Wikimedia Commons DSLR photos).
const ARMS_MAIN_RING = [
  [-168.1, -269.9], // pt[8] junction with West Brick Wing
  [-160.2, -276.4], // recessed NW glass atrium inner corner
  [-165.4, -282.6], // projecting 3-story NW glass curtain-wall corner prow
  [-92.4, -283.1],  // pt[10] W Stadium Ave north facade
  [-39.8, -281.1],  // pt[11] NE corner
  [-29.2, -254.0],  // recessed SE glass corner under SE copper prow
  [-27.1, -250.4],  // pt[13]
  [-50.2, -231.3],  // pt[14]
  [-67.0, -251.4],  // pt[15]
  [-144.9, -253.6], // pt[16]
];

const ARMS_WEST_RING = [
  [-144.9, -253.6], // pt[16]
  [-136.6, -243.7], // pt[0]
  [-140.9, -240.5], // pt[1]
  [-150.9, -227.5], // pt[2]
  [-155.6, -229.8], // pt[3]
  [-157.2, -228.4], // pt[4]
  [-181.4, -257.5], // pt[5]
  [-179.3, -259.4], // pt[6]
  [-180.0, -260.4], // pt[7]
  [-168.1, -269.9], // pt[8]
];

export function belowArmstrongAwning(building, x, y, z) {
  if (building.id !== 117146481 || y >= building.y + 15.0) return false;
  return !pointInPoly2D(x, z, ARMS_MAIN_RING) && !pointInPoly2D(x, z, ARMS_WEST_RING);
}

// Helper: 3-story gleaming glass curtain wall with pale-limestone mullions & warm interior atrium glow
function addArmstrongCurtainWall(wall, u0, u1, baseDrop, topY, bays, seed, includeDoors = false) {
  const w = u1 - u0;
  if (w < 1.2) return;
  const uMid = (u0 + u1) * 0.5;
  const step = w / bays;
  const glassBot = 0.65;
  const glassTop = topY - 0.55;
  const glassH = glassTop - glassBot;

  // Grounded limestone curb & pale-limestone top coping fascia
  wall.box(w + 0.25, glassBot - baseDrop, 0.34, uMid, (glassBot + baseDrop) * 0.5, 0.14, P.limestoneLight, 3);
  wall.box(w + 0.28, 0.58, 0.38, uMid, topY - 0.28, 0.16, P.limestoneLight, 3);

  // Dark structural glazing backing
  wall.quad(w + 0.10, glassH + 0.10, uMid, (glassBot + glassTop) * 0.5, 0.08, P.mullionDark, 0);

  // 3 stories of tall crisp glass panels — rich warm glowing interior atrium at night!
  const floors = [
    [glassBot + 0.1, 4.75, 0],
    [5.15, 9.55, 1],
    [9.95, glassTop - 0.08, 2],
  ];
  for (const [y0, y1, fIdx] of floors) {
    const fh = y1 - y0;
    const ym = (y0 + y1) * 0.5;
    for (let j = 0; j < bays; j++) {
      const u = u0 + (j + 0.5) * step;
      // Atrium glows invitingly warmly on ground & upper galleries at night
      const warm = fIdx === 0 || (j + fIdx + seed) % 3 !== 0;
      const col = warm
        ? ((j + fIdx) % 2 === 0 ? P.glassWarmB : P.glassWarmA)
        : (j % 2 === 0 ? P.glassMid : P.glassCool);
      wall.quad(step - 0.12, fh - 0.08, u, ym, 0.13, col, warm ? 5 : 6);
    }
  }

  // Crisp vertical silver-aluminum curtain-wall mullions + interior floor slab spandrels
  for (let j = 0; j <= bays; j++) {
    const thick = j === 0 || j === bays ? 0.26 : 0.11;
    wall.box(thick, glassH + 0.12, 0.24, u0 + j * step, (glassBot + glassTop) * 0.5, 0.17, P.limestoneLight, 3);
  }
  for (const sy of [4.95, 9.75]) {
    wall.box(w + 0.16, 0.34, 0.26, uMid, sy, 0.16, P.metalSilver, 4);
  }

  // Sleek silver entrance doorway marquee & double glass vestibule doors
  if (includeDoors) {
    const doorW = Math.min(w - 0.6, 8.6);
    wall.box(doorW + 0.8, 0.26, 2.35, uMid, 3.65, 1.18, P.metalSilver, 4);
    wall.box(doorW + 0.86, 0.10, 2.42, uMid, 3.80, 1.18, P.clerestoryWhite, 4);
    wall.box(doorW - 0.4, 0.06, 0.55, uMid, 3.49, 1.35, P.soffitGlow, 5);
    // Twin aluminum-framed vestibule doors
    for (const dx of [-2.0, 2.0]) {
      wall.box(2.6, 2.85, 0.14, uMid + dx, 1.48, 0.22, P.metalSilver, 4);
      wall.quad(2.25, 2.55, uMid + dx, 1.46, 0.30, P.glassWarmB, 5);
      wall.box(0.08, 2.6, 0.10, uMid + dx, 1.48, 0.31, P.metalSilver, 4);
    }
  }
}

// Chas Fagan's Neil Armstrong Bronze Statue + Apollo 11 Moon Footprints & Kirk Plaza Walk
function buildArmstrongStatueAndFootprints(m, b, world) {
  const groundAt = (wx, wz) => (world ? world.ground(wx, wz) : b.y) - b.y;

  // 1. Kirk Plaza light-gray concrete entrance apron underneath the soaring NW cantilevered awning
  const apronPts = [
    [-182.8, -262.8],
    [-168.0, -269.6],
    [-159.8, -276.2],
    [-165.4, -283.2],
    [-177.8, -285.8],
    [-186.2, -276.0],
  ];
  const apronY = groundAt(-172.5, -277.5) + 0.290;
  addPrism(m, apronPts, b.x, b.z, apronY - 0.18, apronY, '#b5b2aa', 4);

  // 2. Apollo 11 Moon Footprints — dark charcoal-black granite trajectory band across Kirk Plaza
  // Aerial-verified on Tippecanoe 2025 3 cm/px ortho: (-195.8, -264.8) NE to (-174.6, -282.4)
  const fpStart = [-195.8, -264.8];
  const fpEnd = [-174.6, -282.4];
  const fpDx = fpEnd[0] - fpStart[0];
  const fpDz = fpEnd[1] - fpStart[1];
  const fpLen = Math.hypot(fpDx, fpDz);
  const ux = fpDx / fpLen;
  const uz = fpDz / fpLen;
  // Local +X along footprints (NE), local +Z perpendicular toward SE
  const fpAngle = Math.atan2(-uz, ux);
  const segCount = 10;
  const segLen = fpLen / segCount;

  for (let s = 0; s < segCount; s++) {
    const t0 = (s + 0.5) / segCount;
    const wx = fpStart[0] + fpDx * t0;
    const wz = fpStart[1] + fpDz * t0;
    const ly = groundAt(wx, wz) + 0.298;
    // Polished dark charcoal-black granite strip (1.68 m wide) with crisp pale limestone curbing
    m.box(segLen + 0.08, 0.14, 1.68, wx - b.x, ly - 0.06, wz - b.z, P.graniteDark, 2, fpAngle);
    for (const side of [-1, 1]) {
      const cx = wx + (-uz) * side * 0.91;
      const cz = wz + ux * side * 0.91;
      m.box(segLen + 0.08, 0.14, 0.15, cx - b.x, ly - 0.06, cz - b.z, P.limestoneLight, 3, fpAngle);
    }
  }

  // 17 alternating left/right Apollo A7L lunar boot footprints inlaid in pale stone along the black granite band
  const stepCount = 17;
  for (let k = 0; k < stepCount; k++) {
    const dist = 1.25 + k * ((fpLen - 2.5) / (stepCount - 1));
    const side = k % 2 === 0 ? -0.27 : 0.27;
    const wx = fpStart[0] + ux * dist + (-uz) * side;
    const wz = fpStart[1] + uz * dist + ux * side;
    const fy = groundAt(wx, wz) + 0.312;
    const lx = wx - b.x;
    const lz = wz - b.z;
    // Sculpted rounded Apollo lunar boot silhouette: rounded toe + contoured mid-sole + rounded heel
    m.box(0.30, 0.024, 0.215, lx, fy, lz, P.footprintPale, 3, fpAngle);
    m.add(
      new T.CylinderGeometry(0.108, 0.108, 0.024, 10).translate(lx + ux * 0.145, fy, lz + uz * 0.145),
      P.footprintPale,
      3
    );
    m.add(
      new T.CylinderGeometry(0.095, 0.095, 0.024, 10).translate(lx - ux * 0.145, fy, lz - uz * 0.145),
      P.footprintPale,
      3
    );
    // Crisp dark horizontal Apollo overshoe ribbed tread grooves across the boot sole
    for (const tread of [-0.13, -0.06, 0.01, 0.08, 0.15]) {
      m.box(0.022, 0.028, 0.185, lx + ux * tread, fy + 0.002, lz + uz * tread, P.graniteDark, 2, fpAngle);
    }
  }

  // Sloped limestone & bronze Apollo 11 commemorative quote lectern beside the SW trailhead
  {
    const qx = fpStart[0] + ux * 0.85 + (-uz) * 1.48;
    const qz = fpStart[1] + uz * 0.85 + ux * 1.48;
    const qy = groundAt(qx, qz) + 0.30;
    m.box(0.96, 0.42, 0.54, qx - b.x, qy + 0.21, qz - b.z, P.limestoneShade, 3, fpAngle);
    m.add(
      new T.BoxGeometry(1.04, 0.10, 0.60).rotateX(0.32).rotateY(fpAngle).translate(qx - b.x, qy + 0.45, qz - b.z),
      P.limestoneLight,
      3
    );
    m.add(
      new T.BoxGeometry(0.84, 0.03, 0.42).rotateX(0.32).rotateY(fpAngle).translate(qx - b.x, qy + 0.51, qz - b.z),
      P.bronzeMid,
      4
    );
  }

  // 3. Neil Armstrong Bronze Statue (Chas Fagan) on Monolithic Cream Indiana Limestone Plinth Bench
  // Positioned closer to W Stadium Ave right in line with the Apollo 11 Moon Footprints walk on the
  // building side (directly in front of the NW glass atrium corner, verified against arms_photo_1/3/5).
  // Heroic ~1.28x life-scale (total height ~2.68m) facing W-by-WNW toward W Stadium Ave & Gateway Arch!
  const sx = -170.8;
  const sz = -282.6;
  const sy = Math.max(groundAt(sx, sz) + 0.292, apronY);
  // Local +Z (front) points W-by-WNW (-0.96, -0.28) toward W Stadium Ave & Gateway Arch
  const yaw = Math.atan2(-0.96, -0.28);
  const cY = Math.cos(yaw);
  const sY = Math.sin(yaw);

  function sPart(geo, lx, ly, lz, color, finish = 4, rx = 0, ry = 0, rz = 0) {
    if (rx) geo.rotateX(rx);
    if (ry) geo.rotateY(ry);
    if (rz) geo.rotateZ(rz);
    geo.rotateY(yaw);
    const wx = sx - b.x + lx * cY + lz * sY;
    const wz = sz - b.z - lx * sY + lz * cY;
    geo.translate(wx, sy + ly, wz);
    m.add(geo, color, finish);
  }
  function sBox(w, h, d, lx, ly, lz, color, finish = 4, rx = 0, ry = 0, rz = 0) {
    sPart(new T.BoxGeometry(w, h, d), lx, ly, lz, color, finish, rx, ry, rz);
  }
  function sCyl(rT, rB, h, lx, ly, lz, color, finish = 4, rx = 0, ry = 0, rz = 0, segs = 10) {
    sPart(new T.CylinderGeometry(rT, rB, h, segs), lx, ly, lz, color, finish, rx, ry, rz);
  }
  function sEgg(rxS, ryS, rzS, lx, ly, lz, color, finish = 4, rx = 0, ry = 0, rz = 0) {
    sPart(new T.SphereGeometry(1, 12, 9).scale(rxS, ryS, rzS), lx, ly, lz, color, finish, rx, ry, rz);
  }
  function sLimb(from, to, rA, rB, color, finish = 4) {
    const p0 = new T.Vector3(...from);
    const p1 = new T.Vector3(...to);
    const dir = p1.clone().sub(p0);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new T.CylinderGeometry(rB, rA, len, 10)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
      .translate((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5, (p0.z + p1.z) * 0.5);
    g.rotateY(yaw);
    g.translate(sx - b.x, sy, sz - b.z);
    m.add(g, color, finish);
  }

  // Heroic monolithic cream Indiana limestone bench plinth (~2.82m wide x 1.28m deep x 1.08m seat height)
  // Recessed toe-kick skirt embeds -0.24m below sy so no slope gap ever appears under the bench.
  sBox(2.58, 0.40, 1.10, 0, -0.04, 0, P.limestoneShade, 3);
  sBox(2.78, 0.80, 1.24, 0, 0.56, 0, P.limestoneLight, 3);
  sBox(2.90, 0.14, 1.32, 0, 1.03, 0.02, P.limestone, 3);
  // Subtle sculpted rear chamfer backrest curb & front dedication bronze nameplate
  sBox(2.74, 0.18, 0.28, 0, 1.19, -0.50, P.limestoneLight, 3);
  sBox(1.12, 0.24, 0.035, 0.44, 0.62, 0.635, P.bronzeMid, 4);
  // Recessed warm nighttime ground uplight lenses illuminating the statue & limestone plinth
  for (const uxOff of [-1.02, 1.02]) {
    sBox(0.28, 0.038, 0.20, uxOff, 0.019, 0.84, P.soffitGlow, 5);
  }
  sBox(0.48, 0.03, 0.16, -0.44, 1.11, 0.48, P.soffitGlow, 5);

  // Bronze stack of 3 engineering textbooks resting on the limestone bench beside Neil (local +X = SSW, open seat side)
  sBox(0.40, 0.085, 0.30, 0.52, 1.145, 0.05, P.bronzeDark, 4, 0, 0.12, 0);
  sBox(0.36, 0.078, 0.28, 0.54, 1.226, 0.03, P.bronzeMid, 4, 0, -0.08, 0);
  sBox(0.32, 0.068, 0.25, 0.53, 1.298, 0.04, P.bronzeDark, 4, 0, 0.24, 0);

  // Heroic ~1.28x life-scale bronze young undergraduate Neil Armstrong (seated on NW/W Stadium Ave half, nx = -0.44)
  const nx = -0.44;
  const seatY = 1.10;
  // Grounded seated hips & pelvis
  sEgg(0.28, 0.17, 0.25, nx, seatY + 0.14, 0.16, P.bronzeDark, 4);
  // Sculpted thighs extending naturally over the front lip of the limestone bench
  sLimb([nx - 0.16, seatY + 0.13, 0.18], [nx - 0.20, seatY + 0.05, 0.74], 0.135, 0.112, P.bronzeDark, 4);
  sLimb([nx + 0.16, seatY + 0.13, 0.18], [nx + 0.18, seatY + 0.07, 0.72], 0.135, 0.112, P.bronzeDark, 4);
  sEgg(0.108, 0.105, 0.108, nx - 0.20, seatY + 0.05, 0.74, P.bronzeMid, 4);
  sEgg(0.108, 0.105, 0.108, nx + 0.18, seatY + 0.07, 0.72, P.bronzeMid, 4);
  // Relaxed lower legs hanging downward in front of the limestone plinth (slightly crossed ankles)
  sLimb([nx - 0.20, seatY + 0.05, 0.74], [nx - 0.16, seatY - 0.66, 0.84], 0.102, 0.078, P.bronzeDark, 4);
  sLimb([nx + 0.18, seatY + 0.07, 0.72], [nx + 0.06, seatY - 0.68, 0.88], 0.102, 0.078, P.bronzeMid, 4);
  // Sculpted 1950s penny loafers
  sEgg(0.082, 0.064, 0.175, nx - 0.17, seatY - 0.71, 0.94, P.bronzeDark, 4, 0.14, -0.10, 0);
  sEgg(0.082, 0.064, 0.175, nx + 0.05, seatY - 0.73, 0.98, P.bronzeDark, 4, 0.18, 0.16, 0);
  // Sculpted torso in 1950s bomber/letterman jacket leaning gently forward in thoughtful gaze
  sEgg(0.28, 0.38, 0.20, nx, seatY + 0.56, 0.15, P.bronzeMid, 4, 0.12, 0, 0);
  sEgg(0.34, 0.15, 0.19, nx, seatY + 0.88, 0.20, P.bronzeHi, 4, 0.08, 0, 0);
  // Jacket collar, lapels & neck
  sCyl(0.105, 0.125, 0.18, nx, seatY + 1.03, 0.23, P.bronzeDark, 4, 0.08, 0, 0, 10);
  // Sculpted head, nose & 1950s parted hair looking WNW/upward toward the sky
  sEgg(0.152, 0.192, 0.162, nx, seatY + 1.24, 0.26, P.bronzeHi, 4, -0.10, 0.14, 0);
  sEgg(0.156, 0.108, 0.165, nx, seatY + 1.32, 0.23, P.bronzeDark, 4, -0.08, 0.14, 0);
  sEgg(0.028, 0.044, 0.048, nx + 0.02, seatY + 1.22, 0.42, P.bronzeHi, 4, 0, 0.14, 0);
  // Sculpted arms & forearms resting comfortably over his thighs holding his slide rule
  sLimb([nx - 0.30, seatY + 0.86, 0.18], [nx - 0.38, seatY + 0.46, 0.34], 0.098, 0.080, P.bronzeMid, 4);
  sLimb([nx + 0.30, seatY + 0.86, 0.18], [nx + 0.38, seatY + 0.46, 0.34], 0.098, 0.080, P.bronzeMid, 4);
  sLimb([nx - 0.38, seatY + 0.46, 0.34], [nx - 0.18, seatY + 0.30, 0.62], 0.076, 0.062, P.bronzeDark, 4);
  sLimb([nx + 0.38, seatY + 0.46, 0.34], [nx + 0.18, seatY + 0.30, 0.62], 0.076, 0.062, P.bronzeDark, 4);
  sEgg(0.064, 0.052, 0.072, nx - 0.16, seatY + 0.29, 0.65, P.bronzeHi, 4);
  sEgg(0.064, 0.052, 0.072, nx + 0.16, seatY + 0.29, 0.65, P.bronzeHi, 4);
  // Iconic bronze engineering slide rule held across Neil's hands
  sBox(0.58, 0.032, 0.068, nx, seatY + 0.30, 0.68, P.bronzeHi, 4, 0.16, 0.12, -0.05);
}

function buildArmstrong(scene, b, material, world) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.25;
  const plinthH = 1.35;
  const mainTop = 15.25;
  const westBrickTop = 11.75;
  const westClerestoryBot = 12.10;
  const westClerestoryTop = 14.35;
  const westFasciaTop = 15.40;

  // -------------------------------------------------------------------------
  // A. ENCLOSED BUILDING VOLUMES (recessed cleanly under NW & SE prows!)
  // -------------------------------------------------------------------------
  // 1. Main North-South Block (3-story brick + gleaming NW & SE glass curtain walls)
  addPrism(m, ARMS_MAIN_RING, b.x, b.z, baseDrop, plinthH, P.limestoneShade, 3);
  addPrism(m, ARMS_MAIN_RING, b.x, b.z, plinthH, mainTop, P.brick, 1);
  addPrism(m, ARMS_MAIN_RING, b.x, b.z, mainTop, mainTop + 0.20, P.slateRoof, 2);

  // Recessed burnt-copper clerestory box directly behind the NW triangular sky cutout (visible in arms_photo_1/3/5)
  addPrism(
    m,
    [[-161.2, -277.6], [-149.2, -278.4], [-148.5, -267.5], [-159.5, -269.6]],
    b.x,
    b.z,
    mainTop,
    17.65,
    P.copperClerestory,
    4
  );
  addPrism(
    m,
    [[-161.2, -277.6], [-149.2, -278.4], [-148.5, -267.5], [-159.5, -269.6]],
    b.x,
    b.z,
    17.65,
    17.85,
    P.copperEdge,
    2
  );

  // 2. West Brick Wing (lower warm red-brown brick + crisp pale-white overhanging clerestory box!)
  addPrism(m, ARMS_WEST_RING, b.x, b.z, baseDrop, 1.05, P.limestoneShade, 3);
  addPrism(m, ARMS_WEST_RING, b.x, b.z, 1.05, westBrickTop, P.brickWarm, 1);
  addPrism(m, ARMS_WEST_RING, b.x, b.z, westBrickTop, westClerestoryBot, P.limestoneLight, 3);
  // Recessed clerestory core & overhanging bright cream-white parapet fascia
  addPrism(m, ARMS_WEST_RING, b.x, b.z, westClerestoryBot, westClerestoryTop, P.mullionDark, 0);
  addPrism(m, ARMS_WEST_RING, b.x, b.z, westClerestoryTop, westFasciaTop, P.clerestoryWhite, 4);
  addPrism(m, ARMS_WEST_RING, b.x, b.z, westFasciaTop, westFasciaTop + 0.16, '#c8c6be', 4);

  // Rooftop mechanical penthouses strictly inside the main block footprint
  const ph = [
    [-104.0 - b.x, -268.5 - b.z, 76.0, 2.05, 13.5],
    [-49.0 - b.x, -264.0 - b.z, 18.0, 1.80, 14.0],
  ];
  for (const [px, pz, w, h, d] of ph) {
    m.box(w, h, d, px, mainTop + h * 0.5, pz, P.metalDark, 2);
    m.box(w + 0.4, 0.18, d + 0.4, px, mainTop + h + 0.08, pz, P.metalSilver, 4);
  }

  // -------------------------------------------------------------------------
  // B. SIGNATURE SOARING CANTILEVERED COPPER-BRONZE ROOF AWNING (NW & SE!)
  // -------------------------------------------------------------------------
  // Verified against Tippecanoe 3cm/px ortho (armstrong_nw_zoom & armstrong_ne_se_zoom)
  // & Wikimedia DSLR photos (arms_photo_1/3/4/5):
  // NW Prow Tip A = pt[9] (-181.2, -286.0) soaring steeply upward to y = 24.15m (matching arms_photo_1/3/4/5!),
  // splitting around the open triangular sky cutout at inner apex B = (-166.8, -279.0)!
  const nwTip = [-181.2, -286.0, 23.45, 24.15];
  const nwApex = [-166.8, -279.0, 18.25, 19.05];
  const nwNorthOuter = [-149.0, -284.4, 15.60, 16.60];
  const nwNorthInner = [-149.0, -278.6, 15.50, 16.40];
  const nwSwOuter = [-168.1, -269.9, 16.90, 17.75];
  const nwSwInner = [-159.5, -270.4, 15.50, 16.40];

  // NW North soaring copper-bronze wing arm (warm bronze-copper soffit catch!)
  addSlopedQuadSlab(
    m, b.x, b.z,
    [nwTip, nwNorthOuter, nwNorthInner, nwApex],
    P.copperTop, '#b66c50', P.copperEdge
  );
  // NW SW soaring copper-bronze wing arm (open sky triangle between nwApex, nwNorthInner, nwSwInner!)
  addSlopedQuadSlab(
    m, b.x, b.z,
    [nwTip, nwApex, nwSwInner, nwSwOuter],
    P.copperTop, '#b66c50', P.copperEdge
  );
  // Central diagonal copper structural spine strut slicing across the open triangular sky cutout!
  addBeam3D(m, b.x, b.z, [-166.9, 18.55, -279.05], [-154.2, 16.65, -274.0], 0.80, 0.80, '#b66c50', 4);

  // Subtle dark-bronze architectural soffit panel seams & warm nighttime soffit uplight cove along the NW prow
  for (const frac of [0.22, 0.44, 0.66, 0.84]) {
    const lx = (a, c) => a + (c - a) * frac;
    addBeam3D(
      m, b.x, b.z,
      [lx(nwTip[0], nwNorthOuter[0]), lx(nwTip[2], nwNorthOuter[2]) - 0.04, lx(nwTip[1], nwNorthOuter[1])],
      [lx(nwTip[0], nwNorthInner[0]), lx(nwTip[2], nwNorthInner[2]) - 0.04, lx(nwTip[1], nwNorthInner[1])],
      0.10, 0.06, P.copperEdge, 2
    );
    addBeam3D(
      m, b.x, b.z,
      [lx(nwTip[0], nwSwOuter[0]), lx(nwTip[2], nwSwOuter[2]) - 0.04, lx(nwTip[1], nwSwOuter[1])],
      [lx(nwTip[0], nwSwInner[0]), lx(nwTip[2], nwSwInner[2]) - 0.04, lx(nwTip[1], nwSwInner[1])],
      0.10, 0.06, P.copperEdge, 2
    );
  }
  // Recessed warm soffit architectural uplight bands illuminating the soaring cantilevered copper canopy at night!
  addBeam3D(m, b.x, b.z, [-179.6, 22.85, -285.2], [-167.2, 18.28, -279.1], 0.34, 0.08, P.soffitGlow, 5);
  addBeam3D(m, b.x, b.z, [-179.2, 22.72, -285.1], [-150.5, 15.65, -284.1], 0.22, 0.08, '#e39a62', 5);
  addBeam3D(m, b.x, b.z, [-179.2, 22.72, -284.8], [-168.0, 16.82, -270.2], 0.22, 0.08, '#e39a62', 5);
  addBeam3D(m, b.x, b.z, [-166.5, 18.08, -279.2], [-151.5, 15.55, -279.5], 0.22, 0.07, P.soffitGlow, 5);
  addBeam3D(m, b.x, b.z, [-166.5, 18.08, -278.7], [-160.2, 15.60, -270.6], 0.22, 0.07, P.soffitGlow, 5);

  // Continuous copper-bronze roof fascia framing the entire main parallelogram roof (matching armstrong_full.jpg!)
  addSlopedQuadSlab(
    m, b.x, b.z,
    [
      [-149.0, -284.4, 15.45, 16.45],
      [-39.2, -281.7, 15.45, 16.45],
      [-40.5, -276.6, 15.35, 16.30],
      [-149.0, -278.6, 15.35, 16.30],
    ],
    P.copperTop, P.copperSoffit, P.copperEdge
  );
  addSlopedQuadSlab(
    m, b.x, b.z,
    [
      nwSwOuter,
      nwSwInner,
      [-148.0, -256.8, 15.35, 16.25],
      [-154.5, -252.6, 15.40, 16.30],
    ],
    P.copperTop, P.copperSoffit, P.copperEdge
  );
  addSlopedQuadSlab(
    m, b.x, b.z,
    [
      [-154.5, -252.6, 15.35, 16.30],
      [-148.0, -256.8, 15.35, 16.25],
      [-28.0, -255.8, 15.45, 16.35],
      [-27.0, -250.4, 15.50, 16.45],
    ],
    P.copperTop, P.copperSoffit, P.copperEdge
  );

  // Matching SE Cantilevered Copper-Bronze Prow at pt[12] (-19.2, -252.1) with open triangular cutout!
  const seTip = [-19.2, -252.1, 19.85, 20.45];
  const seApex = [-29.2, -256.5, 16.65, 17.45];
  const seNorthOuter = [-39.2, -281.7, 15.45, 16.45];
  const seNorthInner = [-40.5, -276.6, 15.35, 16.30];
  const seSouthOuter = [-27.0, -250.4, 15.50, 16.45];
  const seSouthInner = [-35.5, -255.8, 15.40, 16.30];

  addSlopedQuadSlab(
    m, b.x, b.z,
    [seNorthOuter, seTip, seApex, seNorthInner],
    P.copperTop, P.copperSoffit, P.copperEdge
  );
  addSlopedQuadSlab(
    m, b.x, b.z,
    [seTip, seSouthOuter, seSouthInner, seApex],
    P.copperTop, P.copperSoffit, P.copperEdge
  );
  addBeam3D(m, b.x, b.z, [-29.3, 17.0, -256.5], [-36.5, 15.9, -261.2], 0.65, 0.65, P.copperSoffit, 4);
  addBeam3D(m, b.x, b.z, [-21.5, 19.05, -253.2], [-29.2, 16.65, -256.5], 0.22, 0.06, P.soffitGlow, 5);

  // -------------------------------------------------------------------------
  // C. FACADE ARCHITECTURAL DETAIL — MAIN BLOCK & WEST BRICK WING
  // -------------------------------------------------------------------------
  const signPlacements = [];
  const mainWinding = ringWinding(ARMS_MAIN_RING);

  for (let i = 0; i < ARMS_MAIN_RING.length; i++) {
    const a = ARMS_MAIN_RING[i];
    const next = ARMS_MAIN_RING[(i + 1) % ARMS_MAIN_RING.length];
    const span = Math.hypot(next[0] - a[0], next[1] - a[1]);
    if (span < 1.2) continue;
    const wall = makeEdgeFrame(m, b.x, b.z, a, next, mainWinding);

    // Edge 0: Recessed 3-story NW Entrance Glass Atrium Wall (pt[8] -> nwRecessN) with twin vestibule doors!
    if (i === 0) {
      addArmstrongCurtainWall(wall, -span * 0.5, span * 0.5, baseDrop, mainTop, 6, 1, true);
      continue;
    }

    // Edge 1: Projecting 3-story NW Glass Curtain-Wall Protruding Flank (nwRecessN -> nwGlassCorner)
    if (i === 1) {
      addArmstrongCurtainWall(wall, -span * 0.5, span * 0.5, baseDrop, mainTop, 5, 2, false);
      continue;
    }

    // Edge 2: North Facade along W Stadium Ave (nwGlassCorner -> pt[10]):
    // First 14.5m at NW corner is full 3-story glass curtain wall; remaining ~58m is classic brick + limestone rhythm!
    if (i === 2) {
      const glassLen = 14.5;
      addArmstrongCurtainWall(wall, -span * 0.5, -span * 0.5 + glassLen, baseDrop, mainTop, 8, 3, false);
      const brickStart = -span * 0.5 + glassLen + 0.8;
      const brickEnd = span * 0.5 - 1.6;
      const brickSpan = brickEnd - brickStart;
      wall.box(brickSpan + 1.8, 0.22, 0.24, (brickStart + brickEnd) * 0.5, plinthH, 0.08, P.limestoneLight, 3);
      wall.box(brickSpan + 1.8, 0.28, 0.26, (brickStart + brickEnd) * 0.5, mainTop - 0.15, 0.10, P.limestone, 3);
      const bays = 12;
      for (const [yMid, h, off] of [[3.5, 2.35, 0], [7.6, 2.55, 2], [11.75, 2.55, 1]]) {
        ribbonBand(wall, brickStart, brickEnd, yMid, h, bays, off, {
          out: 0.08,
          mullionColor: P.mullionDark,
          sillColor: P.limestone,
          lintelColor: P.limestoneShade,
          warmEvery: 3,
        });
      }
      for (let p = 0; p <= 6; p++) {
        const u = brickStart + brickSpan * (p / 6);
        wall.box(0.75, mainTop - plinthH, 0.28, u, (mainTop + plinthH) * 0.5, 0.12, P.brickDeep, 1);
      }
      continue;
    }

    // Edge 4: Recessed SE Glass Atrium Corner under the SE Copper Prow (pt[11] -> seGlassCorner)
    if (i === 4) {
      const cw = span - 3.6;
      addArmstrongCurtainWall(wall, -cw * 0.5, cw * 0.5, baseDrop, mainTop, 10, 4, true);
      continue;
    }

    // Continuous limestone water-table & cornice on remaining main facades
    wall.box(span + 0.14, 0.22, 0.24, 0, plinthH, 0.08, P.limestoneLight, 3);
    wall.box(span + 0.14, 0.28, 0.26, 0, mainTop - 0.15, 0.10, P.limestone, 3);

    // South Atrium Courtyard & East Facades (edges 6, 7, 8)
    if (i === 6 || i === 7 || i === 8) {
      const inset = i === 8 ? 6.0 : 2.2;
      const cw = span - inset * 2;
      const bays = Math.max(4, Math.min(16, Math.floor(cw / 4.2)));
      for (const [yMid, h, off] of [[3.35, 2.85, 0], [7.55, 3.1, 1], [11.85, 3.1, 2]]) {
        ribbonBand(wall, -cw * 0.5, cw * 0.5, yMid, h, bays, off + i, {
          out: 0.10,
          mullionColor: P.mullionAlum,
          sillColor: P.limestone,
          warmEvery: 3,
          sunshade: yMid > 6,
        });
      }
      continue;
    }

    // Remaining brick facades (edge 3 NE Stadium Ave, etc.)
    if (span >= 8.0) {
      const bays = Math.max(2, Math.min(12, Math.floor((span - 3.0) / 5.0)));
      const usable = span - 3.2;
      for (const [yMid, h, off] of [[3.5, 2.35, 0], [7.6, 2.55, 2], [11.75, 2.55, 1]]) {
        ribbonBand(wall, -usable * 0.5, usable * 0.5, yMid, h, bays, off + i, {
          out: 0.08,
          mullionColor: P.mullionDark,
          sillColor: P.limestone,
          lintelColor: P.limestoneShade,
          warmEvery: 4,
        });
      }
    }
  }

  // West Brick Wing Facades (including the hero NW Brick Wall with "NEIL ARMSTRONG HALL OF ENGINEERING"!)
  const westWinding = ringWinding(ARMS_WEST_RING);
  for (let i = 0; i < ARMS_WEST_RING.length; i++) {
    const a = ARMS_WEST_RING[i];
    const next = ARMS_WEST_RING[(i + 1) % ARMS_WEST_RING.length];
    const span = Math.hypot(next[0] - a[0], next[1] - a[1]);
    if (span < 1.2 || i === 0 || i === 9) continue; // skip shared internal seam with main block
    const wall = makeEdgeFrame(m, b.x, b.z, a, next, westWinding);

    // Continuous cream limestone belt at brick top + overhanging pale cream-white clerestory roof cornice
    wall.box(span + 0.16, 0.24, 0.26, 0, westBrickTop + 0.12, 0.08, P.limestoneLight, 3);
    wall.box(span + 0.75, 1.05, 0.65, 0, (westClerestoryTop + westFasciaTop) * 0.5, 0.30, P.clerestoryWhite, 4);
    wall.box(span + 0.80, 0.10, 0.68, 0, westFasciaTop, 0.30, P.clerestoryTrim, 4);

    // Continuous upper white-aluminum & glass clerestory ribbon (y = 12.1..14.35m)
    if (span >= 4.0) {
      const cBays = Math.max(2, Math.floor((span - 0.8) / 2.6));
      ribbonBand(wall, -span * 0.5 + 0.4, span * 0.5 - 0.4, 13.22, 2.05, cBays, i + 5, {
        out: 0.04,
        mullionColor: P.clerestoryWhite,
        sillColor: null,
        warmEvery: 3,
      });
    }

    // Edge 8: HERO NW RED-BRICK WALL (pt[7] -> pt[8], right beside the NW Glass Atrium & Statue!)
    // Clean uninterrupted Purdue red brick, limestone planter bed + grasses, one accent vertical window at far SW,
    // and crisp silver-white architectural lettering "NEIL ARMSTRONG HALL OF ENGINEERING"!
    if (i === 8) {
      // Limestone planter curb & ornamental grass strip along the wall base
      wall.box(span - 0.6, 0.62, 1.45, 0, 0.31, 0.72, P.limestoneLight, 3);
      wall.box(span - 1.0, 0.44, 1.05, 0, 0.76, 0.72, '#4a6035', 0);
      // Single tall vertical glass accent bay near the far SW corner (matching arms_photo_4.jpg)
      const accU = -span * 0.5 + 2.2;
      wall.quad(1.9, 4.8, accU, 3.6, 0.09, P.mullionDark, 0);
      wall.quad(1.65, 4.5, accU, 3.6, 0.13, P.glassMid, 6);
      wall.quad(0.95, 1.75, accU - 1.5, 8.6, 0.13, P.glassCool, 6);
      // Crisp silver-white architectural lettering mounted directly on the brick wall at y = 3.25m
      signPlacements.push(wall.signSpec(9.8, 0.72, 1.35, 3.25, 0.16));
      continue;
    }

    // Remaining West Wing brick facades (Stadium Mall SW face edge 5, etc.)
    if (span >= 8.0) {
      const bays = Math.max(2, Math.min(10, Math.floor((span - 3.0) / 4.8)));
      const usable = span - 3.0;
      for (const [yMid, h, off] of [[3.5, 2.3, 0], [7.6, 2.45, 1]]) {
        ribbonBand(wall, -usable * 0.5, usable * 0.5, yMid, h, bays, off + i, {
          out: 0.07,
          mullionColor: P.mullionDark,
          sillColor: P.limestone,
          lintelColor: P.limestoneShade,
          warmEvery: 4,
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // D. NEIL ARMSTRONG BRONZE STATUE & APOLLO 11 MOON FOOTPRINTS WALK
  // -------------------------------------------------------------------------
  buildArmstrongStatueAndFootprints(m, b, world);

  const model = m.finish(b.name);
  freezeGroup(model);
  createSignMesh(
    scene,
    b,
    'Neil Armstrong Hall of Engineering sign',
    'NEIL ARMSTRONG HALL OF ENGINEERING',
    signPlacements,
    {
      bg: null,
      fg: '#f7f4ec',
      font: '700 44px system-ui, sans-serif',
      canvasW: 1024,
      canvasH: 96,
    }
  );
  return model;
}

// ============================================================================
// 2. LAWSON COMPUTER SCIENCE BUILDING (159752222, LWSN) — h = 17.6m
//    + Sculpted Third St / University St Embankment, Limestone Seat-Wall & Curbs
// ============================================================================
const lwsnSmooth = (a, b, x) => {
  const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Piecewise-linear centerline of Lawson's south concrete walk (road#1319, rendered halfW = 1.55m)
const LWSN_SOUTH_WALK = [
  [-297.4, 142.8],
  [-289.3, 140.4],
  [-282.0, 139.4],
  [-265.3, 140.1],
  [-251.5, 141.0],
];

function lawsonWalk1319Z(x) {
  if (x <= LWSN_SOUTH_WALK[0][0]) return LWSN_SOUTH_WALK[0][1];
  for (let i = 1; i < LWSN_SOUTH_WALK.length; i++) {
    const [x0, z0] = LWSN_SOUTH_WALK[i - 1];
    const [x1, z1] = LWSN_SOUTH_WALK[i];
    if (x <= x1) return z0 + ((x - x0) / (x1 - x0)) * (z1 - z0);
  }
  return LWSN_SOUTH_WALK[LWSN_SOUTH_WALK.length - 1][1];
}

// North edge of Third Street Mall pedestrian promenade (road#1414, halfW = 2.80m)
function lawsonThirdMallNorthZ(x) {
  if (x >= -254.6) return 145.20;
  return 148.0 - 1.9 * ((-254.6 - x) / 84.9) - 2.80;
}

// South facade z-envelope of Lawson (e16..e20) extending west to -296
function lawsonSouthWallZ(x) {
  if (x >= -267.7) return 131.4;
  if (x >= -277.6) return 130.2 + ((x - -267.7) / (-277.6 - -267.7)) * 1.1;
  if (x >= -282.4) return 131.3 + ((x - -277.6) / (-282.4 - -277.6)) * -1.1;
  return 130.2;
}

// South boundary of Lawson's north embankment (hugs road#1319 north edge & road#1453 NW edge)
function lawsonEmbankmentSouthZ(x) {
  const walkN = lawsonWalk1319Z(x) - 1.56;
  if (x <= -265.0) return walkN;
  // Angles NE parallel to road#1453 (-265.3,140.1)->(-258.6,136.2)->(-254.0,132.8)
  const diag = 138.54 - ((x - -265.0) / 5.4) * 4.25;
  return Math.min(walkN, diag);
}

// Centerline z of the architectural Indiana limestone retaining / seat-wall along Lawson's south embankment
function lawsonSeatWallZ(x) {
  return lawsonEmbankmentSouthZ(x) - 0.84;
}

// Walkable elevation lift integrated into world.ground(x, z) for Lawson's median island,
// south sloped embankment behind the limestone seat-wall, and east University St parkway.
export function lawsonEmbankmentLift(x, z) {
  if (x < -297.5 || x > -248.4 || z < 49.0 || z > 145.5) return 0;

  // 1. Third Street Median Turf Island (between road#1319 south edge & 3rd St Mall north edge, clear of East Gateway PURDUE mural)
  if (x >= -295.6 && x <= -258.9) {
    const zN = lawsonWalk1319Z(x) + 1.58;
    const zS = lawsonThirdMallNorthZ(x) - 0.04;
    if (z >= zN && z <= zS && zS - zN > 0.35) {
      const v = (z - zN) / (zS - zN);
      const endFade = lwsnSmooth(-295.6, -291.5, x) * lwsnSmooth(-258.9, -260.4, x);
      return 0.11 * Math.sin(v * Math.PI) * endFade;
    }
  }

  // 2. Lawson South Embankment (between road#1319 / road#1453 north curb & Lawson south wall)
  if (x >= -296.0 && x <= -259.6 && z >= 129.8 && z <= 141.6) {
    const zNorth = lawsonSouthWallZ(x) - 0.25;
    const zSouth = lawsonEmbankmentSouthZ(x);
    if (z >= zNorth && z <= zSouth && zSouth - zNorth > 0.6) {
      const zWall = lawsonSeatWallZ(x);
      const westFade = lwsnSmooth(-295.8, -287.6, x);
      const eastFade = lwsnSmooth(-259.6, -261.2, x);
      const endEnv = westFade * eastFade;
      if (z > zWall) {
        // Lower 0.84m reveal strip between sidewalk curb and limestone seat-wall
        const uLow = lwsnSmooth(zSouth, zWall + 0.22, z);
        return 0.04 * uLow * endEnv;
      }
      // Raised embankment behind limestone seat-wall rising smoothly up to Lawson's limestone plinth
      const uSlope = lwsnSmooth(zWall, zNorth + 0.6, z);
      const wallStep = lwsnSmooth(zWall + 0.18, zWall - 0.28, z);
      const baseTerrace = 0.44 + 0.32 * uSlope;
      // Gentle level soil bench around the 3 mature embankment trees
      let treeFlat = 0;
      for (const [tx, tz] of [[-284.2, 135.4], [-276.2, 135.0], [-268.3, 135.4]]) {
        const d = Math.hypot(x - tx, z - tz);
        if (d < 1.8) treeFlat = Math.max(treeFlat, 1 - lwsnSmooth(0.75, 1.8, d));
      }
      const lift = T.MathUtils.lerp(baseTerrace, 0.50, treeFlat * 0.45);
      return lift * wallStep * endEnv;
    }
  }

  // 3. East N University St parkway strip & building foundation bed
  if (z >= 49.5 && z <= 133.5) {
    if (x >= -251.1 && x <= -248.8) {
      const v = (x - -251.1) / (-248.8 - -251.1);
      const zFade = lwsnSmooth(49.5, 51.5, z) * lwsnSmooth(133.5, 131.5, z);
      return 0.06 * Math.sin(v * Math.PI) * zFade;
    }
    if (x >= -256.6 && x <= -254.55 && z >= 50.0 && z <= 88.2) {
      const u = lwsnSmooth(-254.55, -256.2, x);
      const zFade = lwsnSmooth(50.0, 52.0, z) * lwsnSmooth(88.2, 86.2, z);
      return 0.18 * u * zFade;
    }
  }

  return 0;
}

function buildLawsonGrounds(m, b, world) {
  const baseGround = (wx, wz) => (world ? world.ground(wx, wz) - lawsonEmbankmentLift(wx, wz) : b.y);
  const relY = (wx, wz, off = 0) => baseGround(wx, wz) + off - b.y;

  // Helper: emits a crisp beveled 3D ribbon (curb or limestone retaining wall) along an open or closed polyline
  function addBeveledRibbon(pts, opts) {
    const {
      width = 0.22,
      bevel = 0.04,
      topOff = 0.32,
      botOff = -0.14,
      closed = false,
      topColor = '#ccc6ba',
      faceColor = '#a7a196',
      finish = 4,
      capWidth = 0,
      capThick = 0,
      capColor = '#dfd9cc',
      capFinish = 3,
      perPtTopOff = null,
    } = opts;

    const n = pts.length;
    if (n < 2) return;
    const count = closed ? n : n - 1;
    const half = width * 0.5;
    const inner = Math.max(0.01, half - bevel);

    // Precompute mitered normals at each vertex (clamped so tight corners never spike)
    const segNorms = [];
    for (let i = 0; i < count; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[(i + 1) % n];
      const len = Math.hypot(bx - ax, bz - az) || 1;
      segNorms.push([-(bz - az) / len, (bx - ax) / len]);
    }
    const vertNorms = [];
    for (let i = 0; i < n; i++) {
      if (closed) {
        const n0 = segNorms[(i - 1 + count) % count];
        const n1 = segNorms[i];
        const nx = n0[0] + n1[0], nz = n0[1] + n1[1];
        const l = Math.hypot(nx, nz) || 1;
        const scale = Math.min(1.35, 1 / Math.max(0.72, n0[0] * (nx / l) + n0[1] * (nz / l)));
        vertNorms.push([(nx / l) * scale, (nz / l) * scale]);
      } else if (i === 0) {
        vertNorms.push(segNorms[0]);
      } else if (i === n - 1) {
        vertNorms.push(segNorms[count - 1]);
      } else {
        const n0 = segNorms[i - 1];
        const n1 = segNorms[i];
        const nx = n0[0] + n1[0], nz = n0[1] + n1[1];
        const l = Math.hypot(nx, nz) || 1;
        const scale = Math.min(1.35, 1 / Math.max(0.72, n0[0] * (nx / l) + n0[1] * (nz / l)));
        vertNorms.push([(nx / l) * scale, (nz / l) * scale]);
      }
    }

    const topPos = [];
    const facePos = [];
    const capPos = [];
    // Emit quad with verified outward/upward normal direction (refDir = [rx, ry, rz])
    const pushQ = (arr, a, b0, c, d, rx, ry, rz) => {
      const e1x = b0[0] - a[0], e1y = b0[1] - a[1], e1z = b0[2] - a[2];
      const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
      const nx = e1y * e2z - e1z * e2y;
      const ny = e1z * e2x - e1x * e2z;
      const nz = e1x * e2y - e1y * e2x;
      if (nx * rx + ny * ry + nz * rz >= 0) {
        arr.push(
          a[0], a[1], a[2], b0[0], b0[1], b0[2], c[0], c[1], c[2],
          a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2],
        );
      } else {
        arr.push(
          a[0], a[1], a[2], c[0], c[1], c[2], b0[0], b0[1], b0[2],
          a[0], a[1], a[2], d[0], d[1], d[2], c[0], c[1], c[2],
        );
      }
    };

    for (let i = 0; i < count; i++) {
      const i1 = (i + 1) % n;
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i1];
      const [nax, naz] = vertNorms[i];
      const [nbx, nbz] = vertNorms[i1];
      const [snx, snz] = segNorms[i];
      const tx = bx - ax, tz = bz - az;
      const tOffA = perPtTopOff ? perPtTopOff(i, ax, az) : topOff;
      const tOffB = perPtTopOff ? perPtTopOff(i1, bx, bz) : topOff;

      const pt = (wx, wz, off) => [wx - b.x, relY(wx, wz, off), wz - b.z];
      const aLBot = pt(ax - nax * half, az - naz * half, botOff);
      const aLTop = pt(ax - nax * half, az - naz * half, tOffA - bevel);
      const aLIn = pt(ax - nax * inner, az - naz * inner, tOffA);
      const aRIn = pt(ax + nax * inner, az + naz * inner, tOffA);
      const aRTop = pt(ax + nax * half, az + naz * half, tOffA - bevel);
      const aRBot = pt(ax + nax * half, az + naz * half, botOff);

      const bLBot = pt(bx - nbx * half, bz - nbz * half, botOff);
      const bLTop = pt(bx - nbx * half, bz - nbz * half, tOffB - bevel);
      const bLIn = pt(bx - nbx * inner, bz - nbz * inner, tOffB);
      const bRIn = pt(bx + nbx * inner, bz + nbz * inner, tOffB);
      const bRTop = pt(bx + nbx * half, bz + nbz * half, tOffB - bevel);
      const bRBot = pt(bx + nbx * half, bz + nbz * half, botOff);

      // Guaranteed outward-facing side walls & upward-facing top/bevels
      pushQ(facePos, aLBot, bLBot, bLTop, aLTop, -snx, 0, -snz);
      pushQ(topPos, aLTop, bLTop, bLIn, aLIn, -snx * 0.5, 1, -snz * 0.5);
      pushQ(topPos, aLIn, bLIn, bRIn, aRIn, 0, 1, 0);
      pushQ(topPos, aRIn, bRIn, bRTop, aRTop, snx * 0.5, 1, snz * 0.5);
      pushQ(facePos, aRTop, bRTop, bRBot, aRBot, snx, 0, snz);

      if (!closed && i === 0) pushQ(facePos, aRBot, aLBot, aLIn, aRIn, -tx, 0, -tz);
      if (!closed && i === count - 1) pushQ(facePos, bLBot, bRBot, bRIn, bLIn, tx, 0, tz);

      // Optional overhanging limestone coping cap slab (for architectural seat-walls)
      if (capWidth > 0 && capThick > 0) {
        const ch = capWidth * 0.5;
        const cBotA = tOffA - 0.01;
        const cTopA = tOffA + capThick;
        const cBotB = tOffB - 0.01;
        const cTopB = tOffB + capThick;
        const caLB = pt(ax - nax * ch, az - naz * ch, cBotA);
        const caLT = pt(ax - nax * ch, az - naz * ch, cTopA);
        const caRT = pt(ax + nax * ch, az + naz * ch, cTopA);
        const caRB = pt(ax + nax * ch, az + naz * ch, cBotA);
        const cbLB = pt(bx - nbx * ch, bz - nbz * ch, cBotB);
        const cbLT = pt(bx - nbx * ch, bz - nbz * ch, cTopB);
        const cbRT = pt(bx + nbx * ch, bz + nbz * ch, cTopB);
        const cbRB = pt(bx + nbx * ch, bz + nbz * ch, cBotB);
        pushQ(capPos, caLB, cbLB, cbLT, caLT, -snx, 0, -snz);
        pushQ(capPos, caLT, cbLT, cbRT, caRT, 0, 1, 0);
        pushQ(capPos, caRT, cbRT, cbRB, caRB, snx, 0, snz);
        pushQ(capPos, caRB, cbRB, cbLB, caLB, 0, -1, 0);
        if (!closed && i === 0) pushQ(capPos, caRB, caLB, caLT, caRT, -tx, 0, -tz);
        if (!closed && i === count - 1) pushQ(capPos, cbLB, cbRB, cbRT, cbLT, tx, 0, tz);
      }
    }

    const emit = (arr, color, fin) => {
      if (!arr.length) return;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
      g.computeVertexNormals();
      m.add(g, color, fin);
    };
    emit(facePos, faceColor, finish);
    emit(topPos, topColor, finish);
    emit(capPos, capColor, capFinish);
  }

  // Helper: emits a flush concrete slab polygon (with anchored perimeter skirt) into Lawson's landmark mesh
  function addConcreteSlab(ring, topOff = 0.281, botOff = -0.14, color = '#949894') {
    const pts2 = ring.map(([wx, wz]) => new T.Vector2(wx - b.x, -(wz - b.z)));
    const shape = new T.Shape(pts2);
    const flat = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).toNonIndexed();
    const pos = flat.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = b.x + pos.getX(i);
      const wz = b.z + pos.getZ(i);
      pos.setY(i, relY(wx, wz, topOff));
    }
    flat.computeVertexNormals();
    m.add(flat, color, 4);

    // Perimeter vertical skirt down into terrain so zero gaps ever appear on slopes
    const skirt = [];
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i];
      const [bx, bz] = ring[(i + 1) % ring.length];
      const aT = [ax - b.x, relY(ax, az, topOff), az - b.z];
      const bT = [bx - b.x, relY(bx, bz, topOff), bz - b.z];
      const aB = [ax - b.x, relY(ax, az, botOff), az - b.z];
      const bB = [bx - b.x, relY(bx, bz, botOff), bz - b.z];
      skirt.push(
        aB[0], aB[1], aB[2], bB[0], bB[1], bB[2], bT[0], bT[1], bT[2],
        aB[0], aB[1], aB[2], bT[0], bT[1], bT[2], aT[0], aT[1], aT[2],
      );
    }
    const sg = new T.BufferGeometry();
    sg.setAttribute('position', new T.Float32BufferAttribute(skirt, 3));
    sg.computeVertexNormals();
    m.add(sg, '#81847f', 4);
  }

  // Collector for smooth vertex-shaded sculpted green turf patches (merged into 1 single draw call)
  const grassParts = [];
  const cShade = new T.Color('#475c3e');
  const cMid = new T.Color('#5a7249');
  const cSun = new T.Color('#6c8455');
  const cTmp = new T.Color();

  function addGrassGrid(segU, segV, sampleFn) {
    const cols = segU + 1, rows = segV + 1;
    const gridPts = new Array(rows * cols);
    const gridCol = new Array(rows * cols);
    for (let j = 0; j < rows; j++) {
      const v = j / segV;
      for (let i = 0; i < cols; i++) {
        const u = i / segU;
        const [wx, wz, lift, shadeBias = 0] = sampleFn(u, v);
        const ly = relY(wx, wz, 0.282 + lift);
        gridPts[j * cols + i] = [wx - b.x, ly, wz - b.z];
        const ripple = 0.08 * Math.sin(wx * 0.29 + wz * 0.23) + 0.05 * Math.cos(wx * 0.55 - wz * 0.41);
        const tone = T.MathUtils.clamp(0.28 + lift * 0.62 + shadeBias + ripple, 0, 1);
        cTmp.copy(cShade).lerp(cMid, Math.min(1, tone * 1.45)).lerp(cSun, Math.max(0, (tone - 0.5) * 1.35));
        gridCol[j * cols + i] = [cTmp.r, cTmp.g, cTmp.b];
      }
    }
    const pos = [];
    const col = [];
    const pushV = idx => {
      const p = gridPts[idx], c = gridCol[idx];
      pos.push(p[0], p[1], p[2]);
      col.push(c[0], c[1], c[2]);
    };
    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const a = j * cols + i;
        const b0 = a + 1;
        const c = a + cols;
        const d = c + 1;
        // Choose winding so face normal points strictly UP (+Y)
        const pA = gridPts[a], pB = gridPts[b0], pC = gridPts[c];
        const ny = (pB[2] - pA[2]) * (pC[0] - pA[0]) - (pB[0] - pA[0]) * (pC[2] - pA[2]);
        if (ny >= 0) {
          pushV(a); pushV(b0); pushV(c);
          pushV(b0); pushV(d); pushV(c);
        } else {
          pushV(a); pushV(c); pushV(b0);
          pushV(b0); pushV(c); pushV(d);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    grassParts.push(geo);
  }

  // --------------------------------------------------------------------------
  // ZONE 1: Third Street Median Turf Island (clear of East Gateway PURDUE mural)
  //         + Curbed Plaza Tree Pit for the corner tree (-257.8, 142.0)
  // --------------------------------------------------------------------------
  {
    const xs = [-295.4, -293.0, -289.3, -282.0, -274.0, -265.3, -260.4, -259.2];
    const topEdge = [];
    const botEdge = [];
    for (const x of xs) {
      topEdge.push([x, lawsonWalk1319Z(x) + 1.57]);
      botEdge.push([x, lawsonThirdMallNorthZ(x) - 0.04]);
    }
    const eastN = topEdge[topEdge.length - 1];
    const eastS = botEdge[botEdge.length - 1];
    const eastMidZ = (eastN[1] + eastS[1]) * 0.5;
    const westN = topEdge[0];
    const westS = botEdge[0];
    const westMidZ = (westN[1] + westS[1]) * 0.5;
    const medianLoop = [
      ...topEdge,
      [-258.9, eastMidZ - 0.45],
      [-258.9, eastMidZ + 0.45],
      ...[...botEdge].reverse(),
      [-295.85, westMidZ],
    ];
    addBeveledRibbon(medianLoop, {
      width: 0.22,
      bevel: 0.04,
      topOff: 0.324,
      botOff: -0.14,
      closed: true,
      topColor: '#d0cac0',
      faceColor: '#a6a095',
      finish: 4,
    });
    addGrassGrid(20, 5, (u, v) => {
      const x = T.MathUtils.lerp(-295.3, -259.0, u);
      const zN = lawsonWalk1319Z(x) + 1.60;
      const zS = lawsonThirdMallNorthZ(x) - 0.08;
      const z = T.MathUtils.lerp(zN, zS, v);
      const endFade = lwsnSmooth(-295.3, -291.5, x) * lwsnSmooth(-259.0, -260.4, x);
      const lift = 0.01 + 0.105 * Math.sin(v * Math.PI) * endFade;
      return [x, z, lift, 0.06];
    });
    // Crisp flush concrete apron + stone-curbed tree pit framing the SE corner tree (-257.8, 142.0) beside the PURDUE mural
    addConcreteSlab(
      [[-259.1, 140.4], [-252.8, 140.8], [-252.8, 145.6], [-259.1, 145.2]],
      0.281,
      -0.14,
      '#929692'
    );
    const tx = -257.8, tz = 142.0;
    const yPit = relY(tx, tz, 0.282);
    addBeveledRibbon(
      [[tx - 1.05, tz - 1.05], [tx + 1.05, tz - 1.05], [tx + 1.05, tz + 1.05], [tx - 1.05, tz + 1.05]],
      { width: 0.16, bevel: 0.03, topOff: 0.33, botOff: -0.12, closed: true, topColor: '#d0cac0', faceColor: '#a6a095', finish: 4 }
    );
    m.box(1.94, 0.14, 1.94, tx - b.x, yPit - 0.04, tz - b.z, '#47372a', 0);
  }

  // --------------------------------------------------------------------------
  // ZONE 2: Lawson South Embankment, Limestone Retaining Seat-Wall & Curbing
  // --------------------------------------------------------------------------
  {
    // 2a. Continuous beveled concrete sidewalk curb along north edge of road#1319 -> angled NW edge of road#1453 into e15
    const southCurbPts = [
      [-296.6, lawsonWalk1319Z(-296.6) - 1.56],
      [-293.0, lawsonWalk1319Z(-293.0) - 1.56],
      [-289.3, lawsonWalk1319Z(-289.3) - 1.56],
      [-282.0, lawsonWalk1319Z(-282.0) - 1.56],
      [-273.5, lawsonWalk1319Z(-273.5) - 1.56],
      [-265.0, lawsonWalk1319Z(-265.0) - 1.56],
      [-262.4, 136.45],
      [-260.0, 134.55],
      [-259.1, 132.45],
    ];
    addBeveledRibbon(southCurbPts, {
      width: 0.22,
      bevel: 0.04,
      topOff: 0.324,
      botOff: -0.14,
      closed: false,
      topColor: '#cec8bc',
      faceColor: '#a59f94',
      finish: 4,
    });

    // 2b. Architectural Indiana limestone retaining / seat-wall (tapers smoothly on west wing into natural grade)
    const seatPts = [
      [-288.4, 132.0], // West return wing-wall tucked into rising hill beside SW corner
      [-288.4, lawsonSeatWallZ(-288.4)],
      [-282.0, lawsonSeatWallZ(-282.0)],
      [-274.0, lawsonSeatWallZ(-274.0)],
      [-265.0, lawsonSeatWallZ(-265.0)],
      [-262.6, 135.75],
      [-260.4, 133.90],
      [-259.7, 132.15], // Ties cleanly into e15's SW stepped concrete planter cheek!
    ];
    addBeveledRibbon(seatPts, {
      width: 0.44,
      bevel: 0.03,
      topOff: 0.72,
      botOff: -0.16,
      closed: false,
      topColor: '#c3baaa',
      faceColor: '#b0a695',
      finish: 3,
      capWidth: 0.56,
      capThick: 0.09,
      capColor: '#ded7c9',
      capFinish: 3,
      perPtTopOff: idx => (idx === 0 ? 0.54 : 0.72),
    });

    // 2c. Lower manicured turf reveal strip (0.84m between sidewalk curb & limestone seat-wall)
    addGrassGrid(20, 3, (u, v) => {
      const x = T.MathUtils.lerp(-295.6, -260.2, u);
      const zS = lawsonEmbankmentSouthZ(x) - 0.05;
      const zW = lawsonSeatWallZ(x) + 0.16;
      const z = T.MathUtils.lerp(zS, zW, v);
      const endEnv = lwsnSmooth(-295.6, -289.5, x) * lwsnSmooth(-260.2, -261.2, x);
      const lift = 0.015 + 0.035 * v * endEnv;
      return [x, z, lift, -0.02];
    });

    // 2d. Upper sculpted sloped grassy embankment rising smoothly from behind the seat-wall up to Lawson's limestone plinth!
    addGrassGrid(28, 8, (u, v) => {
      const x = T.MathUtils.lerp(-295.6, -260.0, u);
      const zWall = lawsonSeatWallZ(x) - 0.12;
      // Tuck north edge smoothly behind Lawson's solid plinth (z = 129.8) so recessed bay e17 never creases the slope
      const zNorth = 129.8;
      const z = T.MathUtils.lerp(zWall, zNorth, v);
      const westFade = lwsnSmooth(-295.6, -287.6, x);
      const eastFade = lwsnSmooth(-260.0, -261.2, x);
      const endEnv = westFade * eastFade;
      // Behind the limestone wall (x > -288.4) hold flush near top of wall (0.44m) rising smoothly to 0.76m against Lawson plinth
      const baseTerrace = 0.43 + 0.33 * lwsnSmooth(0.0, 0.92, v);
      let treeFlat = 0;
      for (const [tx, tz] of [[-284.2, 135.4], [-276.2, 135.0], [-268.3, 135.4]]) {
        const d = Math.hypot(x - tx, z - tz);
        if (d < 1.8) treeFlat = Math.max(treeFlat, 1 - lwsnSmooth(0.75, 1.8, d));
      }
      const lift = T.MathUtils.lerp(baseTerrace, 0.49, treeFlat * 0.45) * endEnv + 0.02 * (1 - endEnv);
      return [x, z, lift, 0.10 * v];
    });

    // 2e. Clean architectural limestone-edged cedar-mulch tree wells around the 4 south Lawson trees
    for (const [tx, tz, liftY] of [
      [-284.2, 135.4, 0.52],
      [-276.2, 135.0, 0.54],
      [-268.3, 135.4, 0.51],
      [-292.0, 134.8, 0.24],
    ]) {
      const yWell = relY(tx, tz, 0.28 + liftY);
      // Low beveled stone edging ring + recessed dark cedar mulch bed
      m.add(
        new T.CylinderGeometry(1.12, 1.18, 0.30, 12).translate(tx - b.x, yWell - 0.06, tz - b.z),
        '#b8afa0',
        3
      );
      m.add(
        new T.CylinderGeometry(0.98, 1.00, 0.28, 12).translate(tx - b.x, yWell - 0.03, tz - b.z),
        '#47372a',
        0
      );
    }
  }

  // --------------------------------------------------------------------------
  // ZONE 3: SE Main Staircase Concrete Entry Plaza Apron (eliminates raw corner wedge)
  // --------------------------------------------------------------------------
  {
    const sePlazaRing = [
      [-265.2, 139.8],
      [-259.6, 135.1],
      [-258.5, 131.6],
      [-254.2, 125.0],
      [-251.5, 126.2],
      [-251.6, 140.8],
    ];
    addConcreteSlab(sePlazaRing, 0.281, -0.14, '#929692');
  }

  // --------------------------------------------------------------------------
  // ZONE 4: East N University St Parkway Strip, Foundation Bed & Concrete Curbing
  // --------------------------------------------------------------------------
  {
    // 4a. East parkway strip between road#1441 east edge and N University St west curb (z = 50..133)
    const parkwayLoop = [
      [-251.15, 50.2],
      [-248.95, 50.2],
      [-248.90, 92.0],
      [-248.85, 132.8],
      [-250.35, 133.2],
      [-250.05, 118.8],
      [-251.60, 110.0],
      [-250.25, 97.5],
      [-251.35, 86.0],
      [-251.25, 50.2],
    ];
    addBeveledRibbon(parkwayLoop, {
      width: 0.18,
      bevel: 0.035,
      topOff: 0.320,
      botOff: -0.14,
      closed: true,
      topColor: '#cec8bc',
      faceColor: '#a6a095',
      finish: 4,
    });
    const eastWalkEdgeX = z => {
      if (z < 85) return -251.25;
      if (z < 98) return T.MathUtils.lerp(-251.25, -250.25, (z - 85) / 13);
      if (z < 110) return T.MathUtils.lerp(-250.25, -251.55, (z - 98) / 12);
      if (z < 120) return T.MathUtils.lerp(-251.55, -250.05, (z - 110) / 10);
      return T.MathUtils.lerp(-250.05, -250.35, (z - 120) / 13);
    };
    addGrassGrid(4, 18, (u, v) => {
      const z = T.MathUtils.lerp(50.6, 132.5, v);
      const xW = eastWalkEdgeX(z) + 0.08;
      const xE = -248.95;
      const x = T.MathUtils.lerp(xW, xE, u);
      const zFade = lwsnSmooth(50.6, 52.5, z) * lwsnSmooth(132.5, 130.5, z);
      return [x, z, 0.015 + 0.055 * Math.sin(u * Math.PI) * zFade, 0.04];
    });

    // 4b. East foundation curb & gently sloped landscaped bed along Lawson's north-east brick flank (e5, z = 50..87.5)
    addBeveledRibbon(
      [
        [-256.35, 50.2],
        [-254.65, 50.2],
        [-254.65, 87.6],
        [-256.35, 87.6],
      ],
      {
        width: 0.18,
        bevel: 0.035,
        topOff: 0.322,
        botOff: -0.14,
        closed: false,
        topColor: '#cec8bc',
        faceColor: '#a6a095',
        finish: 4,
      }
    );
    addGrassGrid(4, 12, (u, v) => {
      const z = T.MathUtils.lerp(50.5, 87.3, v);
      const x = T.MathUtils.lerp(-254.72, -256.45, u);
      const zFade = lwsnSmooth(50.5, 52.0, z) * lwsnSmooth(87.3, 85.8, z);
      return [x, z, 0.02 + 0.18 * u * zFade, 0.05 * u];
    });
  }

  return grassParts;
}

function buildLawson(scene, b, material, world) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.15;
  const plinthH = 1.35;
  const brickTop = 11.95;
  const metalTop = 15.45;
  const groundAt = (wx, wz) => (world ? world.ground(wx, wz) + 0.28 : b.y) - b.y;
  const lawsonGrassParts = buildLawsonGrounds(m, b, world);

  // Indiana limestone plinth + warm Purdue red brick lower/mid stories + brushed slate-silver metal upper crown
  m.footprint(plinthH - baseDrop, P.limestoneShade, 3, baseDrop);
  m.footprint(brickTop - plinthH, P.brickWarm, 1, plinthH);
  m.footprint(metalTop - brickTop, P.metalPewter, 4, brickTop);
  m.footprint(0.22, P.slateRoof, 2, metalTop);

  // Rooftop mechanical penthouse & skylight monitor strictly inside footprint
  m.box(20.0, 2.05, 46.0, -270.5 - b.x, metalTop + 1.02, 78.0 - b.z, P.metalDark, 2);
  m.box(20.4, 0.18, 46.4, -270.5 - b.x, metalTop + 2.10, 78.0 - b.z, P.metalSilver, 4);
  m.box(17.5, 1.55, 16.0, -272.5 - b.x, metalTop + 0.78, 114.5 - b.z, P.metalPewter, 4);
  m.box(16.0, 0.35, 14.5, -272.5 - b.x, metalTop + 1.65, 114.5 - b.z, P.glassCool, 6);

  const signPlacements = [];
  const creamStone = '#ddd4c2';
  const creamStoneHi = '#e8e1d2';
  const creamStoneShade = '#c6bba6';
  const railWhite = '#efede7';

  function addULoopRacks(wall, uStart, stepU, count, dOut, yBase) {
    const rackW = Math.max(0.8, (count - 1) * stepU + 0.9);
    const uMid = uStart + ((count - 1) * stepU) * 0.5;
    wall.box(rackW, 0.05, 0.86, uMid, yBase + 0.025, dOut, '#a8a298', 4);
    for (let k = 0; k < count; k++) {
      const u = uStart + k * stepU;
      for (const sd of [-0.28, 0.28]) {
        wall.column(0.024, 0.024, 0.74, u, yBase + 0.39, dOut + sd, '#343a40', 2, 6);
      }
      wall.box(0.052, 0.052, 0.60, u, yBase + 0.77, dOut, '#343a40', 2);
      wall.box(0.052, 0.045, 0.56, u, yBase + 0.79, dOut, '#495057', 2);
    }
  }

  forEachEdge(m, b, (wall, span, i) => {
    // Limestone plinth cap & brushed-metal cornice line
    wall.box(span + 0.12, 0.20, 0.24, 0, plinthH, 0.08, P.limestoneLight, 3);
    wall.box(span + 0.14, 0.22, 0.24, 0, brickTop, 0.10, P.metalSilver, 4);

    // Signature SE Glass Commons Atrium (e10, e12..e16) & bowed East Glass Bay (e6..e9) & South Third St Atrium (e18..e19)
    const isCommons = (i >= 12 && i <= 16) || i === 10 || i === 18 || i === 19;
    const isBowedBay = i >= 6 && i <= 9;

    if (isCommons || isBowedBay) {
      const bays = Math.max(2, Math.round(span / 2.35));
      const step = span / bays;
      // Tall 3-story gridded curtain-wall glazing spanning from plinth to roof canopy
      wall.quad(span + 0.08, 13.6, 0, 8.2, 0.10, P.mullionDark, 0);

      for (let j = 0; j < bays; j++) {
        const u = -span * 0.5 + (j + 0.5) * step;
        // Ground-floor glowing commons & cafe (warm amber dusk glow!)
        const warmG = isCommons || j % 2 === 0;
        wall.quad(step - 0.12, 3.65, u, 3.25, 0.15, warmG ? P.glassWarmB : P.glassCool, warmG ? 5 : 6);
        // 2nd floor CS labs & study loft
        const warm2 = (j + i) % 3 !== 0;
        wall.quad(step - 0.12, 3.75, u, 7.65, 0.15, warm2 ? P.glassWarmA : P.glassMid, warm2 ? 5 : 6);
        // 3rd floor faculty & atrium clerestory
        const warm3 = (j + i) % 3 === 1;
        wall.quad(step - 0.12, 3.65, u, 12.15, 0.15, warm3 ? P.glassWarmA : P.glassCool, warm3 ? 5 : 6);
      }
      // Vertical aluminum mullions
      for (let j = 0; j <= bays; j++) {
        wall.box(0.09, 13.7, 0.18, -span * 0.5 + j * step, 8.2, 0.16, P.mullionAlum, 0);
      }
      // Floor slab metal spandrels
      for (const y of [5.40, 9.85, 14.25]) {
        wall.box(span + 0.16, 0.42, 0.24, 0, y, 0.15, P.metalDark, 2);
      }
      // Crisp horizontal aluminum brise-soleil sunshade blades across the upper glass facade
      for (const y of [6.95, 9.45, 11.45, 13.85]) {
        wall.box(span + 0.22, 0.075, 0.72, 0, y, 0.44, P.bladeAlum, 0);
      }

      // Dramatic overhanging flat dark-metal roof canopy with bright soffit & recessed uplights
      const overhang = isCommons ? 2.15 : 1.35;
      wall.box(span + 0.48, 0.44, overhang + 0.55, 0, metalTop + 0.10, overhang * 0.5, P.metalDark, 2);
      wall.box(span + 0.52, 0.12, overhang + 0.62, 0, metalTop + 0.36, overhang * 0.5, P.metalSilver, 4);
      wall.box(span + 0.10, 0.07, overhang * 0.75, 0, metalTop - 0.14, overhang * 0.48, P.limestoneLight, 4);
      wall.box(span * 0.72, 0.05, 0.24, 0, metalTop - 0.17, overhang * 0.62, P.soffitGlow, 5);

      // Stepped cream-limestone curved fascia overhang along the bowed east University St bay (e6..e9)
      if (isBowedBay) {
        wall.box(span + 0.42, 0.34, 1.18, 0, 4.46, 0.58, creamStoneShade, 3);
        wall.box(span + 0.52, 0.46, 1.42, 0, 4.86, 0.70, creamStone, 3);
        wall.box(span + 0.56, 0.14, 1.48, 0, 5.16, 0.72, creamStoneHi, 3);
        wall.box(span * 0.78, 0.05, 0.24, 0, 4.27, 0.76, P.soffitGlow, 5);
        if (i === 7) {
          wall.box(4.6, 0.64, 0.12, 0, 4.86, 1.44, P.metalDark, 2);
          signPlacements.push(wall.signSpec(4.4, 0.58, 0, 4.86, 1.52));
        }
      }

      // Curb U-loop bike racks along Lawson's east N University St apron (e10, clear of east footway)
      if (i === 10) {
        const yBike = groundAt(b.x + wall.mx + 1.4, b.z + wall.mz);
        addULoopRacks(wall, -2.6, 1.15, 5, 1.42, yBike);
      }

      // Stepped cream-limestone curved/angled upper fascia overhang wrapping the SE corner entrance (e12, e13, e15)
      if (i === 12 || i === 13 || i === 15) {
        const proj = i === 12 ? 1.55 : 2.10;
        wall.box(span + 0.55, 0.34, proj * 0.84, 0, 4.38, proj * 0.42, creamStoneShade, 3);
        wall.box(span + 0.70, 0.52, proj, 0, 4.80, proj * 0.50, creamStone, 3);
        wall.box(span + 0.76, 0.16, proj + 0.10, 0, 5.14, proj * 0.52, creamStoneHi, 3);
        wall.box(span + 0.78, 0.08, proj + 0.12, 0, 5.26, proj * 0.52, P.metalDark, 2);
        wall.box(span * 0.80, 0.05, 0.26, 0, 4.19, proj * 0.58, P.soffitGlow, 5);
        if (i === 12) {
          const yBike = groundAt(b.x + wall.mx + 1.5, b.z + wall.mz);
          addULoopRacks(wall, -1.1, 0.92, 3, 1.45, yBike);
        }
        // Flanking low stepped concrete planter box on e13 (NE stair cheek) with sculptural ornamental tree
        if (i === 13) {
          const yPl = groundAt(-254.2, 124.8);
          wall.box(2.55, 0.82, 2.15, 0.1, yPl + 0.06, 1.18, '#c2bcb0', 4);
          wall.box(2.65, 0.10, 2.25, 0.1, yPl + 0.50, 1.18, '#dcd6ca', 4);
          wall.box(1.95, 0.36, 1.55, 0.1, yPl + 0.66, 0.92, '#ccc6ba', 4);
          wall.box(2.05, 0.09, 1.65, 0.1, yPl + 0.86, 0.92, '#e2dcd0', 4);
          wall.box(1.75, 0.10, 1.35, 0.1, yPl + 0.84, 0.92, '#3d2f24', 0);
          // Multi-stem ornamental tree rising gracefully out of the stepped concrete planter box
          const tx = 0.1, tz = 0.95, ty = yPl + 0.88;
          for (const [dx, dz, leanX, leanZ, h] of [
            [-0.14, -0.06, -0.18, -0.10, 2.15],
            [0.12, 0.08, 0.16, 0.12, 2.35],
            [0.0, -0.10, 0.04, -0.16, 1.95],
          ]) {
            const c = Math.cos(wall.angle), s = Math.sin(wall.angle);
            const lx = wall.mx + (tx + dx) * c + (tz + dz) * s;
            const lz = wall.mz - (tx + dx) * s + (tz + dz) * c;
            const trunk = new T.CylinderGeometry(0.042, 0.068, h, 7)
              .rotateZ(leanX)
              .rotateX(leanZ)
              .translate(lx, ty + h * 0.48, lz);
            m.add(trunk, '#4b3b2f', 0);
          }
          const canopyBlobs = [
            [-0.38, 2.25, -0.12, 0.82, 0.56, 0.78, '#557140'],
            [0.42, 2.48, 0.18, 0.88, 0.60, 0.82, '#7d8a48'],
            [0.02, 2.72, -0.08, 0.94, 0.58, 0.86, '#a96e3d'],
            [-0.18, 2.05, 0.36, 0.68, 0.46, 0.64, '#4c6739'],
          ];
          const c = Math.cos(wall.angle), s = Math.sin(wall.angle);
          for (const [bx, by, bz, rx, ry, rz, col] of canopyBlobs) {
            const lx = wall.mx + (tx + bx) * c + (tz + bz) * s;
            const lz = wall.mz - (tx + bx) * s + (tz + bz) * c;
            m.add(new T.DodecahedronGeometry(1, 0).scale(rx, ry, rz).translate(lx, ty + by, lz), col, 0);
          }
        }
        // Matching flanking low stepped concrete planter box on e15 (SW stair cheek) with evergreen groundcover
        if (i === 15) {
          const yPl = groundAt(-259.6, 131.6);
          wall.box(2.75, 0.80, 2.05, -0.1, yPl + 0.06, 1.12, '#c2bcb0', 4);
          wall.box(2.85, 0.10, 2.15, -0.1, yPl + 0.48, 1.12, '#dcd6ca', 4);
          wall.box(2.15, 0.34, 1.45, -0.1, yPl + 0.64, 0.88, '#ccc6ba', 4);
          wall.box(2.25, 0.09, 1.55, -0.1, yPl + 0.83, 0.88, '#e2dcd0', 4);
          wall.box(1.95, 0.09, 1.25, -0.1, yPl + 0.81, 0.88, '#3d2f24', 0);
          const c = Math.cos(wall.angle), s = Math.sin(wall.angle);
          for (const [su, col] of [[-0.55, '#3b5b36'], [0.05, '#4b6c3f'], [0.58, '#375432']]) {
            const lx = wall.mx + su * c + 0.90 * s;
            const lz = wall.mz - su * s + 0.90 * c;
            m.add(new T.DodecahedronGeometry(0.42, 0).scale(1.15, 0.65, 0.95).translate(lx, yPl + 1.04, lz), col, 0);
          }
        }
      }

      // Hero Lawson SE curved/angled main entrance corner (e14 facing Third & N University St!)
      // Stepped cream-limestone upper fascia overhang + bright recessed multi-pane double-door lobby +
      // wide 6-step concrete front staircase with white tubular steel handrails!
      if (i === 14) {
        const stairBaseY = groundAt(-255.2, 130.0);
        const landingY = stairBaseY + 0.96;

        // 3-tier stepped cream-limestone overhanging upper fascia canopy
        wall.box(span + 1.65, 0.36, 2.38, 0, 4.38, 1.18, creamStoneShade, 3);
        wall.box(span + 1.85, 0.66, 2.66, 0, 4.88, 1.32, creamStone, 3);
        wall.box(span + 1.94, 0.18, 2.76, 0, 5.28, 1.36, creamStoneHi, 3);
        wall.box(span + 1.96, 0.08, 2.78, 0, 5.40, 1.36, P.metalDark, 2);
        // Warm recessed canopy soffit glow lighting the glass lobby & 6-step staircase
        wall.box(span + 0.8, 0.06, 0.44, 0, 4.18, 1.62, '#f8de9d', 5);
        for (const cx of [-span * 0.46, span * 0.46]) {
          wall.column(0.14, 0.15, 4.25, cx, landingY + 1.68, 2.28, creamStoneHi, 3, 10);
          wall.box(0.40, 0.24, 0.40, cx, landingY + 0.12, 2.28, creamStoneShade, 3);
        }

        // Bright recessed multi-pane glass double-door lobby (twin pairs of vestibule doors + transoms)
        wall.box(4.92, 3.24, 0.22, 0, landingY + 1.62, 0.12, P.metalDark, 2);
        wall.quad(4.68, 3.04, 0, landingY + 1.60, 0.25, '#f6d58a', 5);
        for (const dx of [-2.32, -1.16, 0, 1.16, 2.32]) {
          wall.box(0.08, 3.12, 0.14, dx, landingY + 1.60, 0.28, P.mullionAlum, 2);
        }
        for (const hy of [0.16, 1.10, 2.26, 3.10]) {
          wall.box(4.74, 0.075, 0.13, 0, landingY + hy, 0.28, P.mullionAlum, 2);
        }
        // Horizontal stainless push bars on the twin double doors
        for (const dx of [-1.74, -0.58, 0.58, 1.74]) {
          wall.box(0.86, 0.045, 0.09, dx, landingY + 1.05, 0.34, '#e3e7ea', 2);
        }

        // Concrete lobby entry landing + wide 6-step concrete front staircase descending smoothly to sidewalk
        wall.box(6.15, 1.32, 1.62, 0, landingY - 0.66, 0.81, '#c4beb2', 4);
        wall.box(6.20, 0.05, 1.66, 0, landingY - 0.01, 0.82, '#dbd5c9', 4);
        const steps = 6;
        const stepRise = 0.16;
        const stepTread = 0.38;
        for (let s = 0; s < steps; s++) {
          const topY = landingY - (s + 1) * stepRise;
          const stepH = Math.max(0.24, (steps - s) * stepRise + 0.28);
          const dCenter = 1.62 + (s + 0.5) * stepTread;
          wall.box(6.10, stepH, stepTread + 0.04, 0, topY - stepH * 0.5, dCenter, '#c4beb2', 4);
          wall.box(6.14, 0.036, 0.08, 0, topY - 0.01, dCenter + stepTread * 0.44, '#e0dad0', 4);
        }

        // 3 white tubular steel handrails (left flank, center divider, right flank)
        const dTop = 1.48;
        const dBot = 1.62 + steps * stepTread;
        const yRailTop = landingY + 0.94;
        const yRailBot = stairBaseY + 0.94;
        const railSpan = Math.hypot(dBot - dTop, yRailTop - yRailBot);
        const railPitch = Math.atan2(yRailTop - yRailBot, dBot - dTop);
        const cA = Math.cos(wall.angle), sA = Math.sin(wall.angle);
        for (const ru of [-2.92, 0, 2.92]) {
          // Sloped white tubular top rail + mid guard rail
          for (const yOff of [0, -0.34]) {
            const dMid = (dTop + dBot) * 0.5;
            const yMid = (yRailTop + yRailBot) * 0.5 + yOff;
            const lx = wall.mx + ru * cA + dMid * sA;
            const lz = wall.mz - ru * sA + dMid * cA;
            const railGeo = new T.BoxGeometry(0.046, 0.046, railSpan)
              .rotateX(railPitch)
              .rotateY(wall.angle)
              .translate(lx, yMid, lz);
            m.add(railGeo, railWhite, 2);
          }
          // Top & bottom horizontal handrail returns + vertical stanchion posts
          wall.box(0.046, 0.046, 0.36, ru, yRailTop, dTop - 0.18, railWhite, 2);
          wall.box(0.046, 0.046, 0.34, ru, yRailBot, dBot + 0.16, railWhite, 2);
          for (const [pd, py] of [
            [dTop, landingY + 0.47],
            [(dTop + dBot) * 0.5, (landingY + stairBaseY) * 0.5 + 0.47],
            [dBot, stairBaseY + 0.47],
          ]) {
            wall.column(0.024, 0.024, 0.94, ru, py, pd, railWhite, 2, 6);
          }
        }

        // Crisp architectural "LAWSON COMPUTER SCIENCE / 2005" sign plate on the stepped cream-limestone fascia
        wall.box(6.35, 0.84, 0.14, 0, 4.88, 2.68, '#242b31', 2);
        signPlacements.push(wall.signSpec(6.15, 0.76, 0, 4.88, 2.77));
      } else if (i === 18) {
        // Secondary Third St architectural fascia sign merged into the exact same 1 sign mesh
        wall.box(8.8, 0.86, 0.18, 0, 5.42, 0.34, '#242b31', 2);
        signPlacements.push(wall.signSpec(8.5, 0.78, 0, 5.42, 0.46));
      }
      return;
    }

    // Contemporary Brick & Brushed-Metal Flank Wings (e5 east University St, e23 west, e21, e0 north)
    wall.box(span + 0.24, 0.34, 0.92, 0, metalTop + 0.08, 0.36, P.metalDark, 2);
    wall.box(span + 0.28, 0.10, 0.98, 0, metalTop + 0.28, 0.36, P.metalSilver, 4);

    if (span >= 7.5) {
      const usable = span - 2.6;
      const bays = Math.max(2, Math.min(12, Math.floor(usable / 4.4)));
      // Ground & 2nd floor brick ribbon windows + 3rd floor brushed-metal ribbon band
      ribbonBand(wall, -usable * 0.5, usable * 0.5, 3.2, 2.3, bays, i, {
        out: 0.07,
        mullionColor: P.mullionDark,
        sillColor: P.limestone,
        warmEvery: 3,
      });
      ribbonBand(wall, -usable * 0.5, usable * 0.5, 7.6, 2.5, bays, i + 1, {
        out: 0.07,
        mullionColor: P.mullionDark,
        sillColor: P.limestone,
        warmEvery: 4,
      });
      ribbonBand(wall, -usable * 0.5, usable * 0.5, 13.45, 2.35, bays, i + 2, {
        out: 0.08,
        mullionColor: P.mullionAlum,
        sillColor: null,
        warmEvery: 4,
        sunshade: i === 5,
      });
      // Vertical brick pilasters framing window bays
      const pilCount = Math.min(7, Math.max(2, Math.floor(span / 8.5)));
      for (let p = 0; p <= pilCount; p++) {
        const u = -span * 0.5 + 0.65 + (span - 1.3) * (p / pilCount);
        wall.box(0.62, brickTop - plinthH, 0.24, u, (brickTop + plinthH) * 0.5, 0.10, P.brick, 1);
      }
    }
  });

  const model = m.finish(b.name);
  if (lawsonGrassParts.length) {
    const grassGeo = mergeGeometries(lawsonGrassParts, false);
    for (let i = 0; i < lawsonGrassParts.length; i++) lawsonGrassParts[i].dispose();
    if (grassGeo) {
      const grassMat = new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.0,
      });
      const grassMesh = new T.Mesh(grassGeo, grassMat);
      grassMesh.name = 'Lawson Hall embankments';
      grassMesh.receiveShadow = true;
      grassMesh.castShadow = false;
      model.add(grassMesh);
    }
  }
  freezeGroup(model);
  createSignMesh(
    scene,
    b,
    'Lawson Computer Science Building sign',
    'LAWSON COMPUTER SCIENCE',
    signPlacements,
    {
      bg: '#242b31',
      border: '#ddd4c2',
      fg: '#faf6ec',
      subtitle: '2005',
      subColor: '#e5cfa0',
      font: '700 44px system-ui, sans-serif',
      canvasW: 1024,
      canvasH: 118,
    }
  );
  return model;
}

// ============================================================================
// 3. BEERING HALL OF LIBERAL ARTS & EDUCATION (117147176, BRNG) — h = 26.7m
// ============================================================================
function buildBeering(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.65; // Sinks below the -0.96m west University St grade so zero floating
  const arcadeTop = 4.35;
  const drumTop = 12.60;
  const towerTop = 24.15;

  // Grounded limestone plinth & lower 3-story full OSM footprint (includes the curved SE lecture hall drum e11..e18)
  m.footprint(arcadeTop - baseDrop, P.limestoneShade, 3, baseDrop);
  m.footprint(drumTop - arcadeTop, P.brick, 1, arcadeTop);
  m.footprint(0.24, P.slateRoof, 2, drumTop);

  // Rising 6-story main L-shaped brick & limestone tower (West bar + East Memorial Mall wing)
  // Exact OSM vertices v0..v10 closed cleanly along the west bar east edge (-199.5, 334.8)
  const r = b.ring;
  const towerPoly = [
    r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10],
    [-199.5, 334.8],
  ];
  addPrism(m, towerPoly, b.x, b.z, drumTop, towerTop, P.brick, 1);
  // Crisp stepped limestone roofline cornice crown on the 6-story tower
  addPrism(m, towerPoly, b.x, b.z, towerTop, towerTop + 0.55, P.limestoneLight, 3);
  addPrism(m, towerPoly, b.x, b.z, towerTop + 0.55, towerTop + 0.72, P.slateRoof, 2);

  // Upper stories (floors 4..6) on the stepped east face of the west bar overlooking the lower SE lecture drum
  const upperStepEdge = makeEdgeFrame(m, b.x, b.z, [-199.5, 334.8], r[0], ringWinding(b.ring));
  for (const sy of [15.85, 19.65, 23.65]) {
    upperStepEdge.box(upperStepEdge.span + 0.2, 0.28, 0.32, 0, sy, 0.14, P.limestone, 3);
  }
  for (const [fIdx, fy] of [[0, 13.95], [1, 17.75], [2, 21.55]]) {
    ribbonBand(upperStepEdge, -upperStepEdge.span * 0.44, upperStepEdge.span * 0.44, fy, 2.18, 6, fIdx + 3, {
      out: 0.05,
      mullionColor: P.mullionDark,
      sillColor: P.limestoneShade,
      warmEvery: 3,
    });
  }
  for (let p = 0; p <= 6; p++) {
    const u = -upperStepEdge.span * 0.44 + upperStepEdge.span * 0.88 * (p / 6);
    upperStepEdge.box(0.84, towerTop - drumTop, 0.44, u, (towerTop + drumTop) * 0.5, 0.20, P.brickDeep, 1);
  }

  // Stepped rooftop mechanical penthouse enclosure (reaches exact 26.7m height!)
  const phY = towerTop + 0.72;
  const phH = 26.7 - phY; // ~1.83m
  m.box(18.0, phH, 58.0, -214.5 - b.x, phY + phH * 0.5, 334.5 - b.z, P.metalDark, 2);
  m.box(18.5, 0.20, 58.5, -214.5 - b.x, 26.62, 334.5 - b.z, P.concrete, 4);
  m.box(39.0, phH * 0.86, 10.6, -183.5 - b.x, phY + phH * 0.43, 325.2 - b.z, P.metalDark, 2);
  m.box(39.5, 0.18, 11.0, -183.5 - b.x, phY + phH * 0.88, 325.2 - b.z, P.concrete, 4);

  const signPlacements = [];

  forEachEdge(m, b, (wall, span, i) => {
    const isCurvedDrum = i >= 10 && i <= 18;
    const isMainTower = i <= 9;

    // 1. Curved SE Lecture Hall Drum & Plaza Entry Wing (e10..e18, 3-story brick & limestone pavilion)
    if (isCurvedDrum) {
      wall.box(span + 0.16, 0.34, 0.28, 0, arcadeTop, 0.10, P.limestone, 3);
      wall.box(span + 0.16, 0.38, 0.32, 0, drumTop - 0.12, 0.12, P.limestoneLight, 3);
      if (i === 10) {
        // Ground-level main Beering Plaza glazed entrance vestibule beneath limestone canopy
        wall.quad(span - 1.6, 3.2, 0, 2.1, 0.09, P.glassWarmB, 5);
        for (const dx of [-2.4, 0, 2.4]) wall.quad(0.09, 3.25, dx, 2.1, 0.12, P.mullionDark, 0);
        wall.box(span - 0.4, 0.44, 1.45, 0, arcadeTop - 0.18, 0.72, P.limestoneLight, 3);
        wall.box(span - 1.4, 0.05, 0.24, 0, arcadeTop - 0.42, 0.85, P.soffitGlow, 5);
      }
      // Curved lecture-hall ribbon windows on floors 2 & 3
      const bays = Math.max(1, Math.round(span / 2.8));
      ribbonBand(wall, -span * 0.42, span * 0.42, 6.65, 2.05, bays, i, {
        out: 0.08,
        mullionColor: P.mullionDark,
        sillColor: P.limestone,
        warmEvery: 3,
      });
      ribbonBand(wall, -span * 0.42, span * 0.42, 10.25, 2.05, bays, i + 1, {
        out: 0.08,
        mullionColor: P.mullionDark,
        sillColor: P.limestone,
        warmEvery: 4,
      });
      return;
    }

    if (!isMainTower) return;

    // 2. Ground-Floor Recessed Indiana Limestone Arcade / Colonnade (y = 0..4.35m)
    const arcadeBays = Math.max(2, Math.min(12, Math.round(span / 5.2)));
    const bayStep = span / arcadeBays;
    // Continuous bold Indiana limestone arcade entablature beam projecting +0.72m over the colonnade
    wall.box(span + 0.55, 0.72, 0.92, 0, arcadeTop - 0.10, 0.40, P.limestoneLight, 3);
    wall.box(span + 0.48, 0.20, 0.80, 0, arcadeTop + 0.34, 0.34, P.limestone, 3);

    // Stout limestone arcade piers + deeply shaded glass lobby bays between piers
    for (let j = 0; j <= arcadeBays; j++) {
      const u = -span * 0.5 + j * bayStep;
      wall.box(0.86, arcadeTop - baseDrop - 0.2, 0.82, u, (arcadeTop + baseDrop) * 0.5, 0.40, P.limestone, 3);
      wall.box(1.02, 0.42, 0.96, u, 0.30, 0.40, P.limestoneShade, 3);
      if (j < arcadeBays) {
        const um = u + bayStep * 0.5;
        const isWarm = (j + i) % 2 === 0;
        wall.quad(bayStep - 0.92, 3.25, um, 2.15, 0.08, isWarm ? P.glassWarmA : P.glassDeep, isWarm ? 5 : 6);
        wall.quad(0.08, 3.25, um, 2.15, 0.10, P.mullionDark, 0);
        // Subtle recessed warm colonnade soffit light every other bay
        if (j % 2 === 0) {
          wall.box(1.25, 0.05, 0.22, um, arcadeTop - 0.48, 0.46, P.soffitGlow, 5);
        }
      }
    }

    // 3. Rising 6-Story Stepped Purdue Brick Tower (floors 2..6: y = 4.35m..24.15m)
    const floors = [6.35, 10.15, 13.95, 17.75, 21.55];
    const spandrels = [8.25, 12.05, 15.85, 19.65, 23.65];

    // Continuous limestone spandrel ledges separating every story
    for (const sy of spandrels) {
      wall.box(span + 0.22, 0.28, 0.34, 0, sy, 0.14, P.limestone, 3);
    }

    // Recessed ribbon window bands framed by bold projecting vertical brick piers
    const usable = span - 3.6;
    if (usable >= 3.2) {
      const winBays = Math.max(2, Math.min(12, Math.round(usable / 5.2)));
      for (let f = 0; f < floors.length; f++) {
        ribbonBand(wall, -usable * 0.5, usable * 0.5, floors[f], 2.18, winBays, f + i, {
          out: 0.05,
          mullionColor: P.mullionDark,
          sillColor: P.limestoneShade,
          warmEvery: 3,
        });
      }
      // Bold projecting vertical Purdue brick piers framing each structural bay
      const pierStep = usable / winBays;
      for (let p = 0; p <= winBays; p++) {
        const u = -usable * 0.5 + p * pierStep;
        wall.box(0.88, towerTop - arcadeTop, 0.48, u, (towerTop + arcadeTop) * 0.5, 0.22, P.brickDeep, 1);
      }
    }

    // 4. Vertical Glazed Corner Stairwell Towers on the key tower corners
    if (i === 0 || i === 2 || i === 5 || i === 7) {
      const stairU = i === 0 ? span * 0.5 - 1.65 : -span * 0.5 + 1.65;
      wall.box(2.7, towerTop - arcadeTop + 0.6, 0.42, stairU, (towerTop + arcadeTop) * 0.5, 0.24, P.limestone, 3);
      wall.box(1.75, towerTop - arcadeTop - 0.8, 0.10, stairU, (towerTop + arcadeTop) * 0.5, 0.48, P.glassWarmA, 5);
      wall.box(0.09, towerTop - arcadeTop - 0.6, 0.14, stairU, (towerTop + arcadeTop) * 0.5, 0.52, P.mullionDark, 0);
    }

    // 5. "BEERING HALL" Carved Limestone Entrance Frieze on East Memorial Mall Plaza (e9) & South 1st St (e0)
    if (i === 9) {
      wall.box(10.8, 1.08, 0.36, -2.5, arcadeTop + 0.12, 0.72, P.limestoneLight, 3);
      signPlacements.push(wall.signSpec(9.8, 0.92, -2.5, arcadeTop + 0.12, 0.93));
    } else if (i === 0) {
      wall.box(10.2, 1.04, 0.36, 0, arcadeTop + 0.12, 0.72, P.limestoneLight, 3);
      signPlacements.push(wall.signSpec(9.4, 0.88, 0, arcadeTop + 0.12, 0.93));
    }
  });

  const model = m.finish(b.name);
  freezeGroup(model);
  createSignMesh(
    scene,
    b,
    'Beering Hall limestone frieze',
    'BEERING HALL',
    signPlacements,
    {
      bg: null,
      fg: '#332b22',
      font: '700 72px Georgia, serif',
      canvasW: 1024,
      canvasH: 128,
    }
  );
  return model;
}

// ============================================================================
// 4. HAMPTON HALL OF CIVIL ENGINEERING (117146495, HAMP) — h = 19.0m
// ============================================================================
function buildHampton(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.25;
  const plinthH = 1.85;
  const wallTop = 16.35;

  // Grounded Indiana limestone plinth + classic 4-story Purdue red-brown brick courtyard wings
  m.footprint(plinthH - baseDrop, P.limestoneShade, 3, baseDrop);
  m.footprint(wallTop - plinthH, P.brick, 1, plinthH);
  m.footprint(0.24, P.slateRoof, 2, wallTop);

  // Pitched/coped rooftop mechanical monitor bays aligned strictly to Hampton's real rotated wings (reaches 19.0m!)
  const e1a = b.ring[1];
  const e1b = b.ring[2];
  const wingYaw = Math.atan2(-(e1b[1] - e1a[1]), e1b[0] - e1a[0]);
  addPitchedMonitor(m, -100.0 - b.x, -172.0 - b.z, 72.0, 9.2, wallTop, 19.0, wingYaw, P.concrete, P.slateRoof);
  addPitchedMonitor(m, -58.0 - b.x, -148.0 - b.z, 9.2, 35.0, wallTop, 18.85, wingYaw, P.concrete, P.slateRoof);
  addPitchedMonitor(m, -112.0 - b.x, -214.0 - b.z, 13.5, 17.5, wallTop, 18.75, wingYaw, P.concrete, P.slateRoof);

  const signPlacements = [];

  function entryPavilion(wall, u, includeSign) {
    // Tall projecting limestone-trimmed entry pavilion & stair tower rising cleanly to a classical pediment
    const pw = 9.4;
    wall.box(pw, wallTop - baseDrop + 0.6, 0.78, u, (wallTop + baseDrop) * 0.5 + 0.2, 0.34, P.brickDeep, 1);
    // Bold flanking Indiana limestone quoins / pilasters
    for (const side of [-1, 1]) {
      wall.box(1.12, wallTop - plinthH + 0.5, 0.96, u + side * (pw * 0.5 - 0.52), (wallTop + plinthH) * 0.5, 0.42, P.limestone, 3);
    }
    // Limestone pediment entablature & triangular classical tympanum
    wall.box(pw + 0.8, 0.95, 1.15, u, wallTop + 0.25, 0.50, P.limestoneLight, 3);
    wall.frontShape(
      [[-pw * 0.54, 0], [pw * 0.54, 0], [0, 1.85]],
      1.10,
      u,
      wallTop + 0.70,
      -0.05,
      P.limestone,
      3
    );
    // Ground-level recessed entrance surround & double doors
    wall.box(5.6, 3.85, 0.42, u, 2.35, 0.68, P.limestoneLight, 3);
    wall.box(4.2, 3.05, 0.12, u, 2.05, 0.90, P.glassWarmB, 5);
    for (const dx of [-1.4, 0, 1.4]) {
      wall.box(0.09, 3.12, 0.14, u + dx, 2.05, 0.94, P.mullionDark, 0);
    }
    // Wide Indiana limestone entry steps
    for (let s = 0; s < 4; s++) {
      wall.box(6.4 + s * 0.55, 0.22, 0.95 + s * 0.48, u, 0.72 - s * 0.22, 1.05 + s * 0.28, P.limestone, 3);
    }
    // Tall multi-story vertical glazed stair tower window above the entry
    wall.box(3.8, 9.6, 0.24, u, 10.35, 0.72, P.limestone, 3);
    wall.box(3.1, 8.9, 0.10, u, 10.35, 0.85, P.glassWarmA, 5);
    wall.box(0.10, 9.0, 0.14, u, 10.35, 0.89, P.mullionDark, 0);
    for (const ty of [7.4, 10.35, 13.3]) {
      wall.box(3.2, 0.14, 0.16, u, ty, 0.89, P.limestoneLight, 3);
    }
    // Limestone frieze bar above entrance doors
    wall.box(pw + 0.3, 0.86, 0.36, u, 4.68, 0.82, P.limestoneLight, 3);
    if (includeSign) {
      signPlacements.push(wall.signSpec(9.1, 0.76, u, 4.68, 1.03));
    }
  }

  forEachEdge(m, b, (wall, span, i) => {
    // Crisp continuous horizontal Indiana limestone belt courses & roofline cornice
    wall.box(span + 0.14, 0.24, 0.26, 0, plinthH, 0.08, P.limestoneLight, 3);
    wall.box(span + 0.14, 0.30, 0.26, 0, 4.55, 0.10, P.limestone, 3);
    wall.box(span + 0.14, 0.22, 0.22, 0, 11.45, 0.08, P.limestone, 3);
    wall.box(span + 0.22, 0.48, 0.44, 0, 15.88, 0.18, P.limestoneLight, 3);
    wall.box(span + 0.18, 0.36, 0.30, 0, 16.36, 0.12, P.limestone, 3);

    // Projecting limestone-trimmed entry pavilions & stair towers on Stadium Mall & Northwestern sides
    if (i === 3) {
      entryPavilion(wall, 0, true);
      return;
    }
    if (i === 11 || i === 25) {
      entryPavilion(wall, 0, i === 11);
      return;
    }

    // Rhythmic multi-pane laboratory & classroom windows across all main courtyard & perimeter wings
    if (span >= 9.0) {
      const usable = span - 3.0;
      const bays = Math.max(2, Math.min(11, Math.floor(usable / 4.6)));
      const floors = [
        [3.15, 1.85, 0],
        [6.55, 2.35, 1],
        [9.85, 2.35, 2],
        [13.45, 2.25, 0],
      ];
      for (const [yMid, h, off] of floors) {
        ribbonBand(wall, -usable * 0.5, usable * 0.5, yMid, h, bays, off + i, {
          out: 0.06,
          mullionColor: P.mullionDark,
          sillColor: P.limestone,
          lintelColor: P.limestoneLight,
          warmEvery: 4,
        });
      }
      // Subtle vertical brick pilasters framing lab bays along the longest facades
      if (span >= 22.0) {
        const pCount = Math.min(7, Math.floor(span / 8.5));
        for (let p = 0; p <= pCount; p++) {
          const u = -span * 0.5 + 0.8 + (span - 1.6) * (p / pCount);
          wall.box(0.68, 11.1, 0.22, u, 10.2, 0.10, P.brickDeep, 1);
        }
      }
    }
  });

  const model = m.finish(b.name);
  freezeGroup(model);
  createSignMesh(
    scene,
    b,
    'Hampton Hall of Civil Engineering sign',
    'HAMPTON HALL OF CIVIL ENGINEERING',
    signPlacements,
    {
      bg: null,
      fg: '#332a21',
      font: '700 46px Georgia, serif',
      canvasW: 1024,
      canvasH: 112,
    }
  );
  return model;
}

const builders = new Map([
  [117146481, buildArmstrong],
  [159752222, buildLawson],
  [117147176, buildBeering],
  [117146495, buildHampton],
]);

export function buildEngineeringIcons(scene, world, finishMaterial) {
  const built = [];
  for (const id of engineeringIconIds) {
    const b = world.buildings.find(item => item.id === id);
    if (!b) continue;
    const fn = builders.get(id);
    if (fn) built.push(fn(scene, b, finishMaterial, world));
  }
  return built;
}
