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
    [-22.0, -214.0, 0.14],
    '701 W. Stadium Ave.',
    [-32.0, -226.0],
    [-38.7, -240.9],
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
// 1. NEIL ARMSTRONG HALL OF ENGINEERING (117146481, ARMS) — h = 18.5m
// ============================================================================
function buildArmstrong(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.25;
  const plinthH = 1.45;
  const brickTop = 14.55;
  const crownTop = 16.25;

  // Grounded Indiana limestone base plinth & rich Purdue red-brown brick main body
  m.footprint(plinthH - baseDrop, P.limestoneShade, 3, baseDrop);
  m.footprint(brickTop - plinthH, P.brick, 1, plinthH);
  // Recessed metallic upper clerestory / aerospace crown fascia + roof membrane
  m.footprint(crownTop - brickTop, P.metalPewter, 4, brickTop);
  m.footprint(0.18, P.slateRoof, 2, crownTop);

  // Rooftop mechanical penthouses strictly inside the north & wing footprints
  const ph = [
    [-105.0 - b.x, -269.5 - b.z, 90.0, 2.25, 16.0],
    [-45.0 - b.x, -262.0 - b.z, 20.0, 1.85, 18.0],
    [-158.0 - b.x, -265.5 - b.z, 18.0, 1.85, 17.0],
  ];
  for (const [px, pz, w, h, d] of ph) {
    m.box(w, h, d, px, crownTop + h * 0.5, pz, P.metalDark, 2);
    m.box(w + 0.4, 0.18, d + 0.4, px, crownTop + h + 0.08, pz, P.metalSilver, 4);
  }

  let signPlacements = [];

  forEachEdge(m, b, (wall, span, i) => {
    // Continuous limestone water-table & upper cornice on all facades
    wall.box(span + 0.14, 0.22, 0.24, 0, plinthH, 0.08, P.limestoneLight, 3);
    wall.box(span + 0.14, 0.28, 0.26, 0, brickTop, 0.10, P.limestone, 3);
    wall.box(span + 0.18, 0.22, 0.34, 0, crownTop, 0.14, P.metalDark, 2);

    // Signature SE Plaza Atrium (e13: directly behind the Neil Armstrong Statue!)
    if (i === 13) {
      const glassW = span - 3.6;
      const bays = 10;
      const step = glassW / bays;

      // Bold Indiana limestone framing piers anchoring both ends of the glass atrium
      for (const side of [-1, 1]) {
        wall.box(1.9, brickTop - baseDrop, 0.55, side * (span * 0.5 - 0.9), (brickTop + baseDrop) * 0.5, 0.22, P.limestone, 3);
      }

      // 3-story floor-to-ceiling gleaming glass atrium curtain wall
      wall.quad(glassW + 0.2, 13.0, 0, 7.6, 0.12, P.mullionDark, 0);
      for (let j = 0; j < bays; j++) {
        const u = -glassW * 0.5 + (j + 0.5) * step;
        // Ground-floor glowing vestibule & atrium lobby
        const warmGround = j >= 2 && j <= 7;
        wall.quad(step - 0.14, 3.6, u, 2.9, 0.17, warmGround ? P.glassWarmB : P.glassCool, warmGround ? 5 : 6);
        // Second-floor atrium gallery
        const warmMid = j % 3 !== 0;
        wall.quad(step - 0.14, 3.85, u, 7.25, 0.17, warmMid ? P.glassWarmA : P.glassMid, warmMid ? 5 : 6);
        // Third-floor aerospace display atrium
        const warmTop = j >= 3 && j <= 6;
        wall.quad(step - 0.14, 3.85, u, 11.7, 0.17, warmTop ? P.glassWarmA : P.glassCool, warmTop ? 5 : 6);
      }
      // Crisp silver aluminum vertical mullions & horizontal floor transoms + sunshade fins
      for (let j = 0; j <= bays; j++) {
        wall.box(0.11, 13.1, 0.22, -glassW * 0.5 + j * step, 7.6, 0.20, P.mullionAlum, 0);
      }
      for (const y of [4.95, 9.45, 13.85]) {
        wall.box(glassW + 0.3, 0.42, 0.32, 0, y, 0.20, P.metalPewter, 4);
        wall.box(glassW + 0.3, 0.09, 0.85, 0, y + 0.24, 0.52, P.bladeAlum, 0);
      }

      // SIGNATURE SWEEPING METALLIC AIRFOIL / AIRPLANE-WING ROOF OVERHANG
      // Cambered aerospace wing cross-section in (zOut, y) soaring 4.9m over the SE statue plaza
      const wingProfile = [
        [-2.8, 15.10],
        [-0.2, 16.35],
        [2.2, 17.35],
        [4.95, 18.05],
        [5.05, 17.85],
        [2.8, 16.75],
        [0.4, 15.55],
        [-2.8, 14.55],
      ];
      wall.sweepProfile(wingProfile, -span * 0.5 - 2.4, span * 0.5 + 3.2, P.metalSilver, 4);
      // Crisp upturned dark-pewter airfoil leading-edge trim & structural ribs
      wall.box(span + 5.8, 0.20, 0.32, 0.4, 17.92, 4.92, P.metalDark, 2);
      // Recessed warm soffit uplight strip along the sweeping wing underside
      wall.box(glassW + 2.0, 0.08, 0.38, 0, 16.58, 2.55, P.soffitGlow, 5);
      wall.box(glassW - 2.0, 0.08, 0.30, 0, 15.72, 1.05, P.soffitGlow, 5);

      // Sleek slender architectural steel columns supporting the cantilevered wing & entry marquee
      const colPositions = [-11.8, -5.9, 0.0, 5.9, 11.8];
      for (const cx of colPositions) {
        wall.column(0.20, 0.26, 16.05, cx, 8.75, 3.35, P.metalSilver, 4, 8);
        wall.box(0.85, 0.95, 0.85, cx, 0.48, 3.35, P.limestone, 3);
      }

      // Sleek lower plaza entrance canopy with glowing soffit & limestone steps
      wall.box(16.5, 0.34, 3.35, 0, 4.75, 1.72, P.metalDark, 2);
      wall.box(16.7, 0.14, 3.45, 0, 4.96, 1.72, P.metalSilver, 4);
      wall.box(14.8, 0.06, 0.45, 0, 4.55, 2.25, P.soffitGlow, 5);
      // Wide limestone entry terrace & steps
      for (let s = 0; s < 3; s++) {
        wall.box(17.5 + s * 0.8, 0.24, 1.1 + s * 0.55, 0, 0.65 - s * 0.24, 0.75 + s * 0.32, P.limestone, 3);
      }

      // Architectural fascia sign plate right above the entry canopy facing the Neil Armstrong Statue
      wall.box(15.6, 1.02, 0.26, 0, 5.18, 3.42, P.metalDark, 2);
      signPlacements.push(wall.signSpec(15.1, 0.92, 0, 5.18, 3.58));
      return;
    }

    // Secondary SE prow wing (e14) & long South Atrium Courtyard (e15)
    if (i === 14 || i === 15) {
      const inset = i === 15 ? 7.0 : 2.2;
      const cw = span - inset * 2;
      const bays = i === 15 ? 16 : 7;
      // Tall multi-story curtain wall across the south courtyard atrium
      for (const [yMid, h, off] of [[3.35, 2.85, 0], [7.55, 3.1, 1], [11.85, 3.1, 2]]) {
        ribbonBand(wall, -cw * 0.5, cw * 0.5, yMid, h, bays, off + i, {
          out: 0.10,
          mullionColor: P.mullionAlum,
          sillColor: P.limestone,
          warmEvery: 3,
          sunshade: yMid > 6,
        });
      }
      // Cantilevered airfoil brow wrapping around the prow & south courtyard
      const browProfile = [
        [-1.8, 15.20],
        [0.4, 16.35],
        [2.95, 17.05],
        [3.05, 16.86],
        [0.8, 15.70],
        [-1.8, 14.70],
      ];
      wall.sweepProfile(browProfile, -cw * 0.5 - 1.5, cw * 0.5 + 1.5, P.metalSilver, 4);
      wall.box(cw + 2.4, 0.06, 0.32, 0, 16.05, 1.65, P.soffitGlow, 5);
      // Brick & limestone flank bays on e15 ends
      if (i === 15) {
        for (const side of [-1, 1]) {
          const px = side * (span * 0.5 - inset * 0.5);
          wall.box(1.1, brickTop - plinthH, 0.36, px, (brickTop + plinthH) * 0.5, 0.16, P.limestone, 3);
        }
      }
      return;
    }

    // Brick & limestone flank wings (Stadium Ave north e9/e10, Northwestern e11, west e4/e8/e1)
    if (span >= 8.0) {
      const bays = Math.max(2, Math.min(14, Math.floor((span - 3.0) / 5.4)));
      const usable = span - 3.2;
      // Continuous horizontal limestone spandrel bands + rhythmic ribbon windows
      for (const [yMid, h, off] of [[3.5, 2.35, 0], [7.6, 2.55, 2], [11.75, 2.55, 1]]) {
        ribbonBand(wall, -usable * 0.5, usable * 0.5, yMid, h, bays, off + i, {
          out: 0.07,
          mullionColor: P.mullionDark,
          sillColor: P.limestone,
          lintelColor: P.limestoneShade,
          warmEvery: 4,
        });
      }
      // Vertical brick pilasters for crisp Purdue architectural rhythm
      const pCount = Math.min(8, Math.max(2, Math.floor(span / 11.5)));
      for (let p = 0; p <= pCount; p++) {
        const u = -span * 0.5 + 0.8 + (span - 1.6) * (p / pCount);
        wall.box(0.75, brickTop - plinthH, 0.28, u, (brickTop + plinthH) * 0.5, 0.12, P.brickDeep, 1);
      }
    }
  });

  const model = m.finish(b.name);
  freezeGroup(model);
  createSignMesh(
    scene,
    b,
    'Neil Armstrong Hall of Engineering sign',
    'NEIL ARMSTRONG HALL OF ENGINEERING',
    signPlacements,
    {
      bg: '#2c333a',
      border: '#b8c2ca',
      fg: '#f2ece0',
      font: '700 44px system-ui, sans-serif',
      canvasW: 1024,
      canvasH: 96,
    }
  );
  return model;
}

// ============================================================================
// 2. LAWSON COMPUTER SCIENCE BUILDING (159752222, LWSN) — h = 17.6m
// ============================================================================
function buildLawson(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const baseDrop = -1.15;
  const plinthH = 1.35;
  const brickTop = 11.95;
  const metalTop = 15.45;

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

      // Prominent SE corner main entrance vestibule & cantilevered entry marquee (e14 + e15 facing Third & University!)
      if (i === 14) {
        wall.box(span + 1.6, 0.30, 2.75, 0, 4.45, 1.38, P.metalDark, 2);
        wall.box(span + 1.7, 0.10, 2.82, 0, 4.64, 1.38, P.metalSilver, 4);
        wall.box(span + 0.6, 0.06, 0.34, 0, 4.28, 1.75, P.soffitGlow, 5);
        for (const cx of [-span * 0.44, span * 0.44]) {
          wall.column(0.13, 0.14, 4.35, cx, 2.20, 2.35, P.metalSilver, 4, 8);
        }
        // Architectural sign plate mounted cleanly on the SE entry marquee fascia
        wall.box(6.6, 0.76, 0.16, 0, 4.68, 2.82, P.metalDark, 2);
        signPlacements.push(wall.signSpec(6.4, 0.68, 0, 4.68, 2.93));
      } else if (i === 18) {
        // Secondary Third St architectural fascia sign merged into the exact same 1 sign mesh
        wall.box(8.8, 0.82, 0.18, 0, 5.42, 0.34, P.metalDark, 2);
        signPlacements.push(wall.signSpec(8.5, 0.74, 0, 5.42, 0.46));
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
  freezeGroup(model);
  createSignMesh(
    scene,
    b,
    'Lawson Computer Science Building sign',
    'LAWSON COMPUTER SCIENCE BUILDING',
    signPlacements,
    {
      bg: '#242b31',
      border: '#b8c2ca',
      fg: '#f0ebe0',
      font: '700 42px system-ui, sans-serif',
      canvasW: 1024,
      canvasH: 96,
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
    if (fn) built.push(fn(scene, b, finishMaterial));
  }
  return built;
}
