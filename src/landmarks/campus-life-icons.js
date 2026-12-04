import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

const UNION_CLUB_ID = 117146483;
const RAWLS_ID = 117396593;
const KRANNERT_ID = 117396623;
const CARY_SOUTH_ID = 75498144;
const WINDSOR_ID = 128488698;

export const campusLifeIds = [
  UNION_CLUB_ID,
  RAWLS_ID,
  KRANNERT_ID,
  CARY_SOUTH_ID,
  WINDSOR_ID,
];

export const campusLifeHeights = {
  [UNION_CLUB_ID]: 20.5,
  [RAWLS_ID]: 17.5,
  [KRANNERT_ID]: 16.8,
  [CARY_SOUTH_ID]: 22.0,
  [WINDSOR_ID]: 17.8,
};

// New map destinations not already listed in src/main.js `landmarks`
// (Cary Quadrangle and Windsor Halls are already present in src/main.js).
export const campusLifeLandmarks = [
  [
    'The Union Club Hotel',
    'Union Club Hotel',
    266.6,
    355.1,
    [294.5, 401.6, 0.10],
    '201 N. Grant St.',
    [290.5, 401.6],
    [274.4, 395.0],
  ],
  [
    'Rawls Hall',
    'Rawls Hall',
    339.6,
    542.8,
    [293.0, 518.5, 0.12],
    '100 S. Grant St.',
    [298.0, 525.0],
    [320.0, 533.0],
  ],
  [
    'Mitch Daniels School of Business (Krannert)',
    'Krannert School of Management',
    242.6,
    543.8,
    [291.8, 528.0, 0.11],
    '403 Mitch Daniels Blvd.',
    [286.5, 536.5],
    [266.0, 537.6],
  ],
];

// Shared architectural palettes harmonized with PMU (mall.js) and Grant St Skywalk (skybridges.js)
const P = {
  // Union Club Hotel (harmonized with PMU 1929 Collegiate Gothic palette)
  pmuBrick: '#7b574d',
  pmuBrickDeep: '#6c4b42',
  pmuStone: '#aba498',
  pmuBand: '#c5bcae',
  pmuSlate: '#393942',
  pmuSlateLight: '#494a54',
  bronzeDark: '#2c2b2b',
  bronzeMid: '#433d38',
  goldTrim: '#cfa85c',

  // Rawls & Krannert Business School complex
  rawlsBrick: '#8d5343',
  rawlsBrickDark: '#784638',
  stoneLight: '#cfc4af',
  stoneMid: '#b9ae99',
  stoneShade: '#9e9482',
  steelDark: '#2c3238',
  steelMid: '#424a51',
  krannertBrick: '#7b4c3f',
  krannertBrickDeep: '#694035',

  // Cary Quadrangle & Windsor Collegiate Residence Halls
  caryBrick: '#865244',
  caryBrickDeep: '#734438',
  windsorBrick: '#8f5547',
  windsorBrickAlt: '#824b3f',
  creamTrim: '#d8d0c1',
  slateDark: '#363842',
  slateMid: '#464954',

  // Glazing (finish = 5 warm dusk glow, finish = 6 cool sky-reflective)
  glassWarmA: '#dba456',
  glassWarmB: '#e6ba70',
  glassWarmSoft: '#cfa05e',
  glassCoolA: '#48606e',
  glassCoolB: '#587484',
  glassDeep: '#3a505d',
};

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

function distToRing(x, z, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

function freezeGroup(group) {
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  for (const child of group.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }
}

// Local wall coordinate frame:
// local +Z aligns strictly with verified outward normal (nx, nz),
// local +X runs left-to-right along the wall when viewed from outside.
function wallFrame(m, lx, lz, nx, nz) {
  const angle = Math.atan2(nx, nz);
  const ux = nz;
  const uz = -nx;

  function box(w, h, d, u, y, out, color, finish = 0) {
    m.box(w, h, d, lx + u * ux + out * nx, y, lz + u * uz + out * nz, color, finish, angle);
  }

  // Ultra-lean outward-facing quad (2 tris vs 12 tris for a box) for flush glass & sash muntins
  function quad(w, h, u, y, out, color, finish = 0) {
    const geo = new T.PlaneGeometry(w, h)
      .rotateY(angle)
      .translate(lx + u * ux + out * nx, y, lz + u * uz + out * nz);
    m.add(geo, color, finish);
  }

  function extrude(points, depth, u, y, out, color, finish = 0) {
    const shape = new T.Shape(points.map(([px, py]) => new T.Vector2(px, py)));
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      .translate(u, y, out)
      .rotateY(angle)
      .translate(lx, 0, lz);
    m.add(geo, color, finish);
  }

  function cyl(rt, rb, h, seg, u, y, out, color, finish = 3) {
    const geo = new T.CylinderGeometry(rt, rb, h, seg)
      .translate(lx + u * ux + out * nx, y, lz + u * uz + out * nz);
    m.add(geo, color, finish);
  }

  function tri(a, bPt, c, out, color, finish = 0) {
    const p = (u, y) => [lx + u * ux + out * nx, y, lz + u * uz + out * nz];
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([...p(a[0], a[1]), ...p(bPt[0], bPt[1]), ...p(c[0], c[1])], 3),
    );
    geo.computeVertexNormals();
    m.add(geo, color, finish);
  }

  function worldPoint(u, out) {
    return [lx + u * ux + out * nx, lz + u * uz + out * nz];
  }

  return { angle, nx, nz, ux, uz, box, quad, tri, extrude, cyl, worldPoint };
}

function visitEdges(m, b, minSpan, cb) {
  const ring = b.ring;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const span = Math.hypot(dx, dz);
    if (span < minSpan) continue;
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    let nx = dz / span;
    let nz = -dx / span;
    if (pointInRing(mx + nx * 0.18, mz + nz * 0.18, ring)) {
      nx = -nx;
      nz = -nz;
    }
    const wall = wallFrame(m, mx - b.x, mz - b.z, nx, nz);
    cb(wall, { i, ax, az, bx, bz, mx, mz, span, nx, nz });
  }
}

// Adaptive steep pitched hipped roof over any complex OSM ring (zero spikes, lean tris).
function addPitchedRoof(m, b, eaves, rise, slope, color, maxEdge = 5.5, maxDepth = 2) {
  const localRing = b.ring.map(([px, pz]) => [px - b.x, pz - b.z]);
  const shape = new T.Shape(localRing.map(([px, pz]) => new T.Vector2(px, -pz)));
  let base = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  if (base.index) {
    const tmp = base;
    base = tmp.toNonIndexed();
    tmp.dispose();
  }
  const pos = base.attributes.position;
  const coords = [];
  const maxSq = maxEdge * maxEdge;

  function roofY(lx, lz) {
    const d = distToRing(lx, lz, localRing);
    return eaves + Math.min(rise, d * slope);
  }

  function emit(a, bPt, c, depth) {
    const d0 = (a[0] - bPt[0]) ** 2 + (a[1] - bPt[1]) ** 2;
    const d1 = (bPt[0] - c[0]) ** 2 + (bPt[1] - c[1]) ** 2;
    const d2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
    if (depth < maxDepth && Math.max(d0, d1, d2) > maxSq) {
      const ab = [(a[0] + bPt[0]) * 0.5, (a[1] + bPt[1]) * 0.5];
      const bc = [(bPt[0] + c[0]) * 0.5, (bPt[1] + c[1]) * 0.5];
      const ca = [(c[0] + a[0]) * 0.5, (c[1] + a[1]) * 0.5];
      emit(a, ab, ca, depth + 1);
      emit(ab, bPt, bc, depth + 1);
      emit(ca, bc, c, depth + 1);
      emit(ab, bc, ca, depth + 1);
      return;
    }
    for (const [px, pz] of [a, bPt, c]) {
      coords.push(px, roofY(px, pz), pz);
    }
  }

  for (let i = 0; i < pos.count; i += 3) {
    emit(
      [pos.getX(i), pos.getZ(i)],
      [pos.getX(i + 1), pos.getZ(i + 1)],
      [pos.getX(i + 2), pos.getZ(i + 2)],
      0,
    );
  }
  base.dispose();

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.computeVertexNormals();
  m.add(geo, color, 2);
}

// Gothic / Georgian lean multi-pane window with crisp limestone surround, sill & muntins
function addGothicWindow(wall, u, y, w, h, warm, opts = {}) {
  const {
    stone = P.pmuBand,
    mullion = P.bronzeMid,
    lintel = true,
    sill3d = false,
    thirds = false,
  } = opts;
  // Limestone surround frame (2 tris)
  wall.quad(w + 0.24, h + 0.24, u, y, 0.04, stone, 3);
  // Glass pane (2 tris)
  const glassColor = warm ? P.glassWarmA : P.glassCoolA;
  wall.quad(w, h, u, y, 0.075, glassColor, warm ? 5 : 6);
  // Muntins (2-4 tris)
  if (thirds) {
    wall.quad(0.06, h, u - w * 0.17, y, 0.105, mullion, 0);
    wall.quad(0.06, h, u + w * 0.17, y, 0.105, mullion, 0);
  } else {
    wall.quad(0.065, h, u, y, 0.105, mullion, 0);
  }
  wall.quad(w, 0.065, u, y + h * 0.14, 0.105, mullion, 0);
  // 3D projecting limestone sill on hero facades; crisp lean stone sill bar elsewhere
  if (sill3d) {
    wall.box(w + 0.34, 0.14, 0.24, u, y - h * 0.5 - 0.08, 0.11, stone, 3);
  } else {
    wall.quad(w + 0.32, 0.14, u, y - h * 0.5 - 0.08, 0.085, stone, 3);
  }
  if (lintel) wall.quad(w + 0.32, 0.16, u, y + h * 0.5 + 0.10, 0.085, stone, 3);
}

// Pointed Gothic or Georgian slate-roofed dormer breaking the eave line
function addDormer(wall, u, eaveY, width, height, warm, stoneColor, slateColor, pointed = true) {
  const depth = 1.9;
  const centerY = eaveY + height * 0.52;
  const frontOut = 0.08;
  // Dormer body receding into roof slope
  wall.box(width, height, depth, u, centerY, frontOut - depth * 0.48, stoneColor, 3);
  // Pointed gable pediment & pitched slate roof hood
  const peak = pointed ? height * 0.62 : height * 0.42;
  wall.extrude(
    [[-width * 0.56, 0], [width * 0.56, 0], [0, peak]],
    depth + 0.26,
    u,
    eaveY + height + 0.01,
    frontOut - depth * 0.52,
    slateColor,
    2,
  );
  // Crisp stone front gable trim (1 tri!)
  wall.tri(
    [u - width * 0.52, eaveY + height + 0.02],
    [u + width * 0.52, eaveY + height + 0.02],
    [u, eaveY + height + peak - 0.04],
    frontOut + 0.25,
    stoneColor,
    3,
  );
  // Glazed dormer pane + center mullion
  const gw = width * 0.66;
  const gh = height * 0.68;
  wall.quad(gw, gh, u, centerY - 0.02, frontOut + 0.24, warm ? P.glassWarmB : P.glassCoolB, warm ? 5 : 6);
  wall.quad(0.06, gh, u, centerY - 0.02, frontOut + 0.27, P.bronzeDark, 0);
}

// Stepped masonry chimney with Indiana limestone cap
function addChimney(m, lx, lz, yBot, yTop, w, d, brickColor, stoneColor) {
  const capTop = yTop - 0.28;
  const h = capTop - yBot;
  m.box(w, h, d, lx, yBot + h * 0.5, lz, brickColor, 1);
  m.box(w + 0.24, 0.24, d + 0.24, lx, capTop - 0.10, lz, stoneColor, 3);
  // Twin flue pots peaking cleanly at yTop
  const off = w * 0.24;
  m.box(0.28, 0.26, 0.28, lx - off, capTop + 0.13, lz, '#5a3f36', 1);
  m.box(0.28, 0.26, 0.28, lx + off, capTop + 0.13, lz, '#5a3f36', 1);
}

// Create a single batched signage mesh with canvas texture (safe in headless Node)
function buildSignMesh(scene, b, name, cfg, placements) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = cfg.width || 1024;
  canvas.height = cfg.height || 144;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (cfg.border) {
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  }

  ctx.fillStyle = cfg.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = cfg.font;
  const mainY = cfg.sub ? canvas.height * 0.40 : canvas.height * 0.52;
  ctx.fillText(cfg.title, canvas.width * 0.5, mainY, canvas.width - 56);

  if (cfg.sub) {
    ctx.fillStyle = cfg.subColor || cfg.fg;
    ctx.font = cfg.subFont || '600 22px system-ui, sans-serif';
    ctx.fillText(cfg.sub, canvas.width * 0.5, canvas.height * 0.74, canvas.width - 64);
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: cfg.roughness ?? 0.68,
    metalness: cfg.metalness ?? 0.12,
  });

  const parts = [];
  for (const p of placements) {
    const plane = new T.PlaneGeometry(p.w, p.h)
      .rotateY(p.angle)
      .translate(p.x - b.x, p.y, p.z - b.z);
    parts.push(plane);
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();

  const mesh = new T.Mesh(merged, mat);
  mesh.name = name;
  mesh.position.set(b.x, b.y, b.z);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  return mesh;
}

// ============================================================================
// 1. THE UNION CLUB HOTEL (117146483) — 1929 Collegiate Gothic Hotel
//    Attached seamlessly to Purdue Memorial Union along Grant Street.
// ============================================================================
function buildUnionClubHotel(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const wallTop = 15.1;
  const roofRise = 4.95; // ridge peaks ~20.05m; chimneys/finials up to 20.5m
  const base = -1.6;

  // Main brick body + Bedford limestone water-table plinth on exact OSM footprint
  m.footprint(wallTop - 1.92, P.pmuBrick, 1, 1.92);
  m.footprint(1.92 - base, P.pmuStone, 3, base);

  // Steep pitched dark-slate roof matching PMU's Collegiate Gothic silhouette
  addPitchedRoof(m, b, wallTop - 0.06, roofRise, 0.72, P.pmuSlate, 7.6, 2);

  const signPlacements = [];

  visitEdges(m, b, 3.0, (wall, e) => {
    const { span, mx, mz, nx, nz } = e;
    // South wall z = 407.5 abuts Purdue Memorial Union directly — keep flush without clutter
    const abutsPmu = mz > 406.8 && mx < 266.0 && nz > 0.7;
    if (abutsPmu) return;

    const isPorteCochereFront = mx > 284.0 && nx > 0.85 && mz > 397.0 && mz < 406.0;
    const isGrantFace = nx > 0.85 && span >= 9.0;
    const isMajorWing = span >= 14.0;

    // Limestone water-table cap, stringcourses, and Gothic cornice coping
    wall.box(span + 0.16, 0.22, 0.28, 0, 1.98, 0.08, P.pmuBand, 3);
    wall.box(span + 0.16, 0.20, 0.26, 0, 4.65, 0.08, P.pmuBand, 3);
    wall.box(span + 0.14, 0.18, 0.22, 0, 11.45, 0.07, P.pmuStone, 3);
    wall.box(span + 0.24, 0.34, 0.42, 0, wallTop - 0.12, 0.16, P.pmuBand, 3);
    wall.box(span + 0.30, 0.16, 0.48, 0, wallTop + 0.10, 0.18, P.pmuSlateLight, 2);

    // Corner limestone quoins at major exterior wall corners
    if (span >= 14.0) {
      for (const side of [-1, 1]) {
        const edgeU = side * (span * 0.5 - 0.24);
        for (let q = 0; q < 4; q++) {
          const qy = 2.8 + q * 3.05;
          const qw = q % 2 === 0 ? 0.56 : 0.38;
          wall.box(qw, 0.44, 0.18, edgeU - side * (qw * 0.35), qy, 0.06, P.pmuBand, 3);
        }
      }
    }

    // Grand Grant Street Porte-Cochere & Arched Hotel Entrance Pavilion (east face x = 285.0)
    if (isPorteCochereFront) {
      // Limestone entrance pavilion surround & flanking Gothic piers
      wall.box(6.4, 5.1, 0.34, 0, 2.55, 0.14, P.pmuStone, 3);
      for (const sx of [-2.85, 2.85]) {
        wall.box(0.86, 6.2, 0.62, sx, 3.1, 0.26, P.pmuBand, 3);
        wall.box(0.98, 0.24, 0.72, sx, 6.25, 0.28, P.pmuBand, 3);
      }
      // Pointed Gothic limestone arch & warm glowing hotel lobby portal
      wall.extrude(
        [[-2.25, 0], [2.25, 0], [2.25, 2.6], [1.5, 3.55], [0, 4.1], [-1.5, 3.55], [-2.25, 2.6]],
        0.16,
        0,
        0.38,
        0.24,
        P.pmuBand,
        3,
      );
      wall.quad(3.6, 3.1, 0, 2.0, 0.42, P.glassWarmB, 5);
      for (const dx of [-1.15, 0, 1.15]) {
        wall.quad(0.08, 3.1, dx, 2.0, 0.45, P.bronzeDark, 0);
      }
      wall.quad(3.6, 0.09, 0, 2.65, 0.45, P.bronzeDark, 0);

      // Grounded Indiana limestone entry steps & low curb cheeks
      for (let s = 0; s < 3; s++) {
        wall.box(5.6 + s * 0.4, 0.38, 1.2 + s * 0.65, 0, 0.22 - s * 0.24, 0.55 + s * 0.30, P.pmuBand, 3);
      }
      wall.box(6.8, 1.2, 3.1, 0, -0.55, 1.55, P.pmuStone, 3);

      // Cast-bronze & glass porte-cochere canopy projecting cleanly toward Grant St (3.1m)
      wall.box(6.1, 0.44, 3.15, 0, 4.58, 1.65, P.bronzeDark, 0);
      wall.box(6.22, 0.08, 3.24, 0, 4.78, 1.68, P.goldTrim, 0);
      wall.box(6.22, 0.08, 3.24, 0, 4.38, 1.68, P.goldTrim, 0);
      // Canopy skylight glass top & warm hospitality soffit glow underneath
      wall.box(5.3, 0.08, 2.35, 0, 4.82, 1.65, P.glassCoolB, 6);
      wall.box(4.8, 0.06, 2.1, 0, 4.34, 1.65, P.glassWarmB, 5);
      // Support bronze corner columns grounded cleanly on entry apron
      for (const sx of [-2.75, 2.75]) {
        wall.box(0.24, 4.35, 0.24, sx, 2.25, 2.95, P.bronzeDark, 0);
        wall.box(0.42, 0.55, 0.42, sx, 0.32, 2.95, P.pmuStone, 3);
      }

      // Upper Gothic guestroom windows & battlemented stone crest above the entrance pavilion
      addGothicWindow(wall, -1.65, 8.2, 1.45, 2.1, true, { stone: P.pmuBand, sill3d: true });
      addGothicWindow(wall, 1.65, 8.2, 1.45, 2.1, false, { stone: P.pmuBand, sill3d: true });
      addGothicWindow(wall, 0, 12.6, 2.2, 2.15, true, { stone: P.pmuBand, thirds: true, sill3d: true });
      for (const bx of [-2.4, -0.8, 0.8, 2.4]) {
        wall.box(0.92, 0.72, 0.36, bx, wallTop + 0.46, 0.14, P.pmuBrick, 1);
        wall.box(1.04, 0.16, 0.44, bx, wallTop + 0.88, 0.15, P.pmuBand, 3);
      }

      // Plaque on bronze porte-cochere fascia facing Grant Street
      const [sx, sz] = wall.worldPoint(0, 3.28);
      signPlacements.push({ x: sx + b.x, y: 4.58, z: sz + b.z, w: 5.5, h: 0.46, angle: wall.angle });
      return;
    }

    // Rhythmic Gothic hospitality & guestroom fenestration
    const bayStep = isGrantFace ? 4.4 : 5.2;
    const bays = Math.floor((span - 1.6) / bayStep);
    if (bays >= 1) {
      const pitch = (span - 1.4) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const hash = (e.i * 7 + bi * 5) % 11;
        // Ground hospitality level (tall warm windows)
        addGothicWindow(wall, u, 3.30, 1.55, 1.85, hash < 7, { stone: P.pmuBand, sill3d: isGrantFace });
        // 2nd, 3rd, 4th guestroom levels
        addGothicWindow(wall, u, 6.75, 1.38, 1.95, (hash + 2) % 11 < 6, { stone: P.pmuStone, sill3d: isGrantFace });
        addGothicWindow(wall, u, 9.75, 1.38, 1.85, (hash + 5) % 11 < 6, { stone: P.pmuStone, lintel: false });
        addGothicWindow(wall, u, 13.05, 1.32, 1.75, (hash + 8) % 11 < 5, { stone: P.pmuBand });
      }
    }

    // Pointed Gothic dormers & battlemented parapet accents on long hotel wings
    if (isMajorWing) {
      const dormerCount = Math.max(2, Math.min(4, Math.floor(span / 8.0)));
      const dStep = (span - 4.4) / dormerCount;
      for (let di = 0; di < dormerCount; di++) {
        const u = -((dormerCount - 1) * 0.5) * dStep + di * dStep;
        addDormer(wall, u, wallTop - 0.1, 2.05, 2.25, (di + e.i) % 2 === 0, P.pmuBand, P.pmuSlateLight, true);
      }
    }

    // Central Gothic stone-trimmed projecting gable crest on the main Grant Street elevation
    if (isGrantFace && span > 24) {
      wall.box(7.8, 2.2, 0.52, 0, wallTop + 0.9, 0.18, P.pmuBrickDeep, 1);
      wall.extrude([[-4.1, 0], [4.1, 0], [0, 3.3]], 3.6, 0, wallTop + 1.85, -3.2, P.pmuSlate, 2);
      wall.extrude([[-4.0, 0], [4.0, 0], [0, 3.15]], 0.24, 0, wallTop + 1.85, 0.22, P.pmuBand, 3);
      wall.quad(2.2, 1.6, 0, wallTop + 1.4, 0.48, P.glassWarmA, 5);
      // Secondary Grant St facade wall plaque
      const [px, pz] = wall.worldPoint(0, 0.28);
      signPlacements.push({ x: px + b.x, y: 4.65, z: pz + b.z, w: 6.4, h: 0.56, angle: wall.angle });
    }
  });

  // Decorative brick chimneys with Indiana limestone caps along wing spines (up to 20.5m)
  const chimneys = [
    [253.0, 305.0, 19.9],
    [267.5, 304.8, 20.45],
    [251.5, 326.0, 20.2],
    [266.2, 354.5, 20.5],
    [256.8, 386.0, 20.3],
    [266.0, 401.2, 20.1],
  ];
  for (const [cx, cz, topY] of chimneys) {
    addChimney(m, cx - b.x, cz - b.z, wallTop - 0.4, topY, 1.55, 1.15, P.pmuBrickDeep, P.pmuBand);
  }

  const model = m.finish('The Union Club Hotel');
  freezeGroup(model);

  buildSignMesh(
    scene,
    b,
    'The Union Club Hotel signage',
    {
      width: 1024,
      height: 128,
      bg: '#232426',
      border: '#cfa85c',
      fg: '#e8c97a',
      font: '700 46px Georgia, serif',
      title: 'THE UNION CLUB HOTEL',
      sub: 'AT PURDUE UNIVERSITY · EST. 1929',
      subColor: '#d7cdb8',
      subFont: '600 20px system-ui, sans-serif',
      roughness: 0.48,
      metalness: 0.35,
    },
    signPlacements,
  );
}

// ============================================================================
// 2. JERRY S. RAWLS HALL (117396593) — 2003 Modern Business School Flagship
//    East side of Grant St Skywalk (docking seamlessly at x ≈ 301.1, z = 540.2..544.5)
// ============================================================================
function buildRawlsHall(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const wallTop = 15.85;
  const base = -1.6;

  // Main warm Purdue brick mass + bold Indiana limestone ground plinth
  m.footprint(wallTop - 2.25, P.rawlsBrick, 1, 2.25);
  m.footprint(2.25 - base, P.stoneMid, 3, base);
  // Dark standing-seam roof deck & recessed architectural mechanical screen (top = 17.48m)
  m.footprint(0.32, P.steelDark, 2, wallTop);
  m.box(34.0, 1.25, 14.0, 0, wallTop + 0.93, -3.5, P.steelMid, 2);
  m.box(34.4, 0.12, 14.4, 0, wallTop + 1.56, -3.5, P.steelDark, 2);

  const signPlacements = [];

  visitEdges(m, b, 3.2, (wall, e) => {
    const { span, mx, mz, nx, nz } = e;
    const isStateNorth = nz < -0.85 && span > 40; // e11: long State St north facade
    const isNwStepWest = nx < -0.85 && mz < 528.5 && span > 5.5; // e12: NW atrium corner entrance
    const isNwStepNorth = nz < -0.85 && mx < 310.0 && span > 6.5; // e13: NW glass atrium north wing
    const isGrantWestMain = nx < -0.85 && mz > 530.0 && mz < 545.0 && span > 12; // e14: Grant St atrium + skywalk tie-in!
    const isGrantWestSouth = nx < -0.85 && mz > 547.0 && span > 14; // e17: south Grant St wing
    const isAngledSouth = nz > 0.8 && span > 30; // e05: angled south facade

    // Horizontal Indiana limestone belt courses & upper stone frieze
    wall.box(span + 0.14, 0.24, 0.30, 0, 2.28, 0.08, P.stoneLight, 3);
    if (!isGrantWestMain) {
      wall.box(span + 0.14, 0.22, 0.26, 0, 6.05, 0.07, P.stoneLight, 3);
      wall.box(span + 0.14, 0.22, 0.26, 0, 9.85, 0.07, P.stoneLight, 3);
    }
    wall.box(span + 0.16, 0.24, 0.28, 0, 13.65, 0.08, P.stoneLight, 3);
    wall.box(span + 0.18, 0.68, 0.26, 0, 15.48, 0.08, P.stoneLight, 3);

    // Signature deep cantilevered dark-metal roof cornice + architectural steel outrigger brackets!
    wall.box(span + 0.85, 0.32, 1.38, 0, wallTop + 0.38, 0.56, P.steelDark, 2);
    wall.box(span + 0.96, 0.12, 1.48, 0, wallTop + 0.58, 0.60, P.steelMid, 2);
    wall.box(span + 0.55, 0.14, 0.92, 0, wallTop + 0.14, 0.38, P.stoneShade, 3);
    const outriggerCount = Math.max(2, Math.floor(span / 5.4));
    const outStep = (span - 1.2) / outriggerCount;
    for (let oi = 0; oi <= outriggerCount; oi++) {
      const ou = -span * 0.5 + 0.6 + oi * outStep;
      wall.box(0.14, 0.26, 1.18, ou, wallTop + 0.04, 0.52, P.steelDark, 0);
    }

    // Helper for sweeping floor-to-ceiling sky-reflective & warm backlit curtain wall bays
    function addCurtainBay(uCenter, w, yBot, yTop, seed) {
      const h = yTop - yBot;
      const midY = (yBot + yTop) * 0.5;
      // Dark bronze perimeter frame
      wall.box(w + 0.18, h + 0.16, 0.16, uCenter, midY, 0.06, P.steelDark, 0);
      // Stacked atrium floor bands: cool sky glass + warm glowing interior slabs
      const floors = 4;
      const fh = h / floors;
      for (let f = 0; f < floors; f++) {
        const fy = yBot + (f + 0.5) * fh;
        const warm = (f + seed) % 2 === 0;
        wall.quad(w - 0.10, fh - 0.18, uCenter, fy, 0.16, warm ? P.glassWarmA : P.glassCoolB, warm ? 5 : 6);
        if (f > 0) {
          // Bronze horizontal floor spandrel transom
          wall.box(w + 0.06, 0.20, 0.16, uCenter, yBot + f * fh, 0.14, P.steelMid, 0);
        }
      }
      // Vertical bronze mullions
      const cols = Math.max(2, Math.round(w / 1.8));
      for (let c = 1; c < cols; c++) {
        const mu = uCenter - w * 0.5 + (c * w) / cols;
        wall.quad(0.08, h, mu, midY, 0.185, P.steelDark, 0);
      }
    }

    // Grant Street West Atrium + Seamless Skywalk Tie-In (e14: z = 528.7 .. 544.2)
    // For WEST-facing wall (nx = -1, nz = 0), local +u runs SOUTH (+Z):
    // u = -7.75 is z = 528.7 (State corner), u = +7.75 is z = 544.2 (skywalk south edge).
    // Skywalk occupies z = 540.2 .. 544.5 -> u = +3.75 .. +7.75!
    if (isGrantWestMain) {
      // North sweeping multi-story glass atrium bays (u = -7.2 .. +3.1)
      addCurtainBay(-4.7, 4.4, 0.6, 14.9, 0);
      addCurtainBay(0.4, 4.4, 0.6, 14.9, 1);
      // Bold projecting Indiana limestone structural piers framing the atrium
      for (const pu of [-7.3, -2.15, 3.05]) {
        wall.box(0.84, 15.3, 0.72, pu, 7.65, 0.30, P.stoneLight, 3);
      }
      // Ground-level cantilevered Grant St entrance canopy on the atrium side
      wall.box(8.8, 0.30, 2.55, -2.2, 4.05, 1.32, P.steelDark, 0);
      wall.box(7.8, 0.06, 1.85, -2.2, 3.88, 1.30, P.glassWarmB, 5);
      // Clean flush brick/limestone tie-in frame for Grant St Skywalk (u = +3.3 .. +7.6, y = 5.4..10.7)
      // Keep y = 5.3..10.8 flush so skywalk end-portal embeds cleanly with zero Z-fighting!
      wall.box(4.4, 0.24, 0.28, 5.45, 5.32, 0.08, P.stoneLight, 3);
      wall.box(4.4, 0.24, 0.28, 5.45, 10.78, 0.08, P.stoneLight, 3);
      wall.box(0.55, 15.2, 0.42, 7.48, 7.6, 0.16, P.stoneLight, 3);
      // Ground level limestone & upper 4th-floor window cleanly above the skywalk roof
      wall.quad(3.2, 2.2, 5.45, 12.6, 0.10, P.glassCoolA, 6);
      wall.quad(0.08, 2.2, 5.45, 12.6, 0.13, P.steelDark, 0);

      // Grant Street "RAWLS HALL" limestone fascia sign above the atrium
      const [sx, sz] = wall.worldPoint(-2.2, 0.28);
      signPlacements.push({ x: sx + b.x, y: 15.48, z: sz + b.z, w: 6.4, h: 0.64, angle: wall.angle });
      return;
    }

    // NW Corner Glass Atrium (e12 west entrance step & e13 north corner step)
    if (isNwStepWest || isNwStepNorth) {
      addCurtainBay(0, span - 1.3, 0.5, 14.9, isNwStepWest ? 2 : 3);
      for (const side of [-1, 1]) {
        wall.box(0.76, 15.3, 0.64, side * (span * 0.5 - 0.35), 7.65, 0.26, P.stoneLight, 3);
      }
      if (isNwStepWest) {
        // Grand corner entrance canopy facing Grant & State intersection
        wall.box(span - 0.8, 0.32, 2.6, 0, 4.05, 1.35, P.steelDark, 0);
        wall.box(span - 1.6, 0.06, 1.8, 0, 3.88, 1.32, P.glassWarmB, 5);
        wall.box(span - 0.4, 0.45, 2.1, 0, 0.12, 1.05, P.stoneMid, 3);
      }
      return;
    }

    // W. State Street flagship north elevation (e11, 55.3m)
    if (isStateNorth) {
      // West third (right-hand side when looking south at north wall -> +u is WEST!) is sweeping glass atrium
      // Let's check: for NORTH wall (nx = 0, nz = -1), ux = nz = -1, so +u is WEST (toward Grant St)!
      const bays = 9;
      const pitch = (span - 2.0) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const isAtriumEnd = bi >= 5; // western 4 bays facing Grant & State corner
        // Bold projecting limestone structural columns between bays
        wall.box(0.76, 15.3, 0.68, u - pitch * 0.5, 7.65, 0.28, P.stoneLight, 3);
        if (isAtriumEnd) {
          addCurtainBay(u, pitch - 0.92, 1.2, 14.7, bi);
        } else {
          // Warm brick & rhythmic ribbon windows on east classroom wing
          for (let f = 0; f < 4; f++) {
            const fy = 3.9 + f * 3.15;
            const warm = (bi + f) % 3 !== 0;
            wall.quad(pitch - 1.35, 1.95, u, fy, 0.09, warm ? P.glassWarmA : P.glassCoolA, warm ? 5 : 6);
            wall.quad(0.08, 1.95, u, fy, 0.12, P.steelDark, 0);
            wall.box(pitch - 1.15, 0.16, 0.24, u, fy - 1.04, 0.11, P.stoneLight, 3);
          }
        }
      }
      wall.box(0.80, 15.3, 0.68, span * 0.5 - 0.8, 7.65, 0.28, P.stoneLight, 3);

      // Prominent State Street "RAWLS HALL" limestone fascia sign over the atrium bays
      const [sx, sz] = wall.worldPoint(span * 0.22, 0.28);
      signPlacements.push({ x: sx + b.x, y: 15.48, z: sz + b.z, w: 7.4, h: 0.66, angle: wall.angle });
      return;
    }

    // Remaining Rawls facades (angled south wing, east Pierce St wing, south Grant St wing)
    const bayStep = isAngledSouth || isGrantWestSouth ? 5.6 : 5.2;
    const bays = Math.max(1, Math.floor((span - 1.6) / bayStep));
    const pitch = (span - 1.6) / bays;
    for (let bi = 0; bi < bays; bi++) {
      const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
      if (span >= 12) {
        wall.box(0.62, 15.2, 0.44, u - pitch * 0.5, 7.6, 0.18, P.stoneMid, 3);
      }
      for (let f = 0; f < 4; f++) {
        const fy = 3.9 + f * 3.15;
        const warm = (e.i + bi + f) % 3 === 1;
        const ww = Math.min(3.6, pitch - 1.15);
        wall.quad(ww, 1.85, u, fy, 0.09, warm ? P.glassWarmSoft : P.glassCoolB, warm ? 5 : 6);
        wall.quad(0.07, 1.85, u, fy, 0.12, P.steelDark, 0);
        wall.quad(ww + 0.18, 0.14, u, fy - 0.98, 0.085, P.stoneLight, 3);
      }
    }
    if (span >= 12) {
      wall.box(0.62, 15.2, 0.44, span * 0.5 - 0.8, 7.6, 0.18, P.stoneMid, 3);
    }
  });

  const model = m.finish('Jerry S. Rawls Hall');
  freezeGroup(model);

  buildSignMesh(
    scene,
    b,
    'Rawls Hall signage',
    {
      width: 1024,
      height: 128,
      bg: '#cfc4af',
      border: '#9e9482',
      fg: '#292e33',
      font: '700 58px Georgia, serif',
      title: 'RAWLS HALL',
      sub: 'JERRY S. RAWLS HALL · PURDUE UNIVERSITY',
      subColor: '#564d42',
      subFont: '600 20px system-ui, sans-serif',
      roughness: 0.78,
      metalness: 0.06,
    },
    signPlacements,
  );
}

// ============================================================================
// 3. KRANNERT BUILDING / MITCH DANIELS SCHOOL OF BUSINESS (117396623)
//    West side of Grant St Skywalk (docking seamlessly at x ≈ 279.35, z = 540.0..545.6)
// ============================================================================
function buildKrannert(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const wallTop = 16.25;
  const base = -0.8;

  // Deep Purdue brick recessed core + Indiana limestone exoskeleton crown & ground plinth
  m.footprint(wallTop - 0.75, P.krannertBrick, 1, 0.75);
  m.footprint(0.75 - base, P.stoneShade, 3, base);
  // Roof slab & stepped penthouse (top = 16.8m)
  m.footprint(0.18, P.steelDark, 2, wallTop);
  m.box(26.0, 0.48, 11.5, 4.0, wallTop + 0.24, -5.0, P.stoneShade, 3);
  m.box(26.4, 0.10, 11.9, 4.0, wallTop + 0.48, -5.0, P.steelDark, 2);

  const signPlacements = [];

  visitEdges(m, b, 2.4, (wall, e) => {
    const { span, mx, mz, nx, nz } = e;
    // Exact skywalk dock: e13 at x ≈ 279.35, z = 540.0..545.6, facing EAST
    const isSkywalkDock = nx > 0.85 && mx > 278.5 && mx < 280.0 && mz > 539.5 && mz < 546.0;
    // Exact Grant St entrance vestibule: e15 at x ≈ 280.8, z = 534.3..540.0, facing EAST
    const isGrantEntry = nx > 0.85 && mx > 280.2 && mz > 534.0 && mz < 540.5;
    // Beveled north State St auditorium bay (e24, e25)
    const isNorthAuditorium = nz < -0.85 && mz < 522.0;

    // Continuous cantilevered 2nd-floor limestone transfer beam (above recessed ground arcade)
    wall.box(span + 0.26, 0.78, 0.62, 0, 3.92, 0.24, P.stoneLight, 3);
    // Bold Indiana limestone upper cornice frieze (y = 15.1..16.25)
    wall.box(span + 0.30, 1.18, 0.64, 0, 15.66, 0.24, P.stoneLight, 3);
    wall.box(span + 0.36, 0.18, 0.72, 0, 16.26, 0.28, P.steelDark, 2);

    // 1. Clean flush Skywalk Tie-In Face (e13, x = 279.35, z = 540.0..545.6)
    if (isSkywalkDock) {
      // Recessed ground arcade piers below y = 3.6m
      for (const pu of [-span * 0.44, 0, span * 0.44]) {
        wall.box(0.54, 3.65, 0.56, pu, 1.8, 0.24, P.stoneMid, 3);
      }
      // Clean flush brick/limestone collar framing the skywalk entry (y = 5.3..10.8 stays flush!)
      wall.box(span + 0.10, 0.26, 0.30, 0, 5.38, 0.08, P.stoneLight, 3);
      wall.box(span + 0.10, 0.26, 0.30, 0, 10.76, 0.08, P.stoneLight, 3);
      for (const side of [-1, 1]) {
        wall.box(0.46, 11.4, 0.44, side * (span * 0.5 - 0.22), 9.6, 0.18, P.stoneLight, 3);
      }
      // Upper 5th-floor ribbon glazing cleanly above the skywalk roof
      wall.quad(span - 1.1, 2.75, 0, 13.0, 0.10, P.glassWarmA, 5);
      wall.quad(0.08, 2.75, 0, 13.0, 0.13, P.bronzeDark, 0);
      return;
    }

    // 2. Grant Street Projecting Entrance Vestibule & Cantilevered Bronze Canopy (e15, x = 280.8)
    if (isGrantEntry) {
      // Floor-to-ceiling warm bronze-framed lobby glass
      wall.quad(span - 0.7, 3.45, 0, 1.85, 0.10, P.glassWarmB, 5);
      for (const mu of [-1.6, 0, 1.6]) {
        wall.quad(0.09, 3.45, mu, 1.85, 0.14, P.bronzeDark, 0);
      }
      for (const side of [-1, 1]) {
        wall.box(0.62, 15.4, 0.62, side * (span * 0.5 - 0.26), 7.7, 0.24, P.stoneLight, 3);
      }
      // Cantilevered dark-bronze Grant St entrance canopy (2.5m deep, clear of roadway)
      wall.box(span + 0.4, 0.36, 2.55, 0, 3.82, 1.30, P.bronzeDark, 0);
      wall.box(span + 0.48, 0.07, 2.62, 0, 4.02, 1.32, P.bronzeMid, 0);
      wall.box(span - 0.5, 0.06, 1.85, 0, 3.63, 1.28, P.glassWarmB, 5);
      // Ground limestone entry apron
      wall.box(span + 0.6, 0.34, 2.3, 0, 0.05, 1.15, P.stoneMid, 3);
      // Vertical fins & recessed ribbon glass above canopy
      for (let fi = 0; fi < 3; fi++) {
        const fu = -1.6 + fi * 1.6;
        wall.box(0.28, 10.9, 0.54, fu, 9.7, 0.24, P.stoneLight, 3);
      }
      wall.quad(span - 1.1, 10.5, 0, 9.7, 0.08, P.glassCoolA, 6);
      // Horizontal floor spandrel bars
      for (const sy of [6.9, 9.8, 12.6]) {
        wall.box(span - 0.9, 0.42, 0.14, 0, sy, 0.09, P.bronzeDark, 0);
      }
      // Grant Street frieze plaque
      const [sx, sz] = wall.worldPoint(0, 0.58);
      signPlacements.push({ x: sx + b.x, y: 15.66, z: sz + b.z, w: 5.5, h: 0.72, angle: wall.angle });
      return;
    }

    // 3. Recessed Ground-Floor Limestone Arcade / Plaza Base (y = 0 .. 3.55)
    const pierStep = 4.6;
    const pierCount = Math.max(1, Math.round(span / pierStep));
    const pPitch = span / pierCount;
    for (let pi = 0; pi <= pierCount; pi++) {
      const pu = -span * 0.5 + pi * pPitch;
      wall.box(0.56, 3.65, 0.60, pu, 1.82, 0.24, P.stoneMid, 3);
    }
    // Recessed ground-floor storefront glass strips inside the arcade
    if (span >= 5.0) {
      wall.quad(span - 0.8, 2.55, 0, 1.95, 0.04, (e.i % 2 === 0) ? P.glassWarmSoft : P.glassDeep, (e.i % 2 === 0) ? 5 : 6);
    }

    // 4. Signature Projecting Vertical Limestone Fins & Recessed Vertical Ribbon Windows (y = 4.3 .. 15.1)
    if (isNorthAuditorium) {
      // Iconic faceted north auditorium wing: bold vertical limestone ribs over deep Purdue brick
      const ribCount = Math.max(3, Math.round(span / 1.8));
      for (let ri = 0; ri <= ribCount; ri++) {
        const ru = -span * 0.5 + (ri * span) / ribCount;
        wall.box(0.30, 10.95, 0.52, ru, 9.75, 0.24, P.stoneLight, 3);
      }
      return;
    }

    const finStep = (nz < -0.85 || nx > 0.85) ? 2.85 : 3.25;
    const bays = Math.max(1, Math.floor((span - 0.6) / finStep));
    const fPitch = (span - 0.5) / bays;
    for (let bi = 0; bi <= bays; bi++) {
      const fu = -((span - 0.5) * 0.5) + bi * fPitch;
      // Projecting vertical Indiana limestone structural fin!
      wall.box(0.28, 10.95, 0.56, fu, 9.75, 0.25, P.stoneLight, 3);
      if (bi < bays) {
        const midU = fu + fPitch * 0.5;
        const pw = fPitch - 0.34;
        // 3 stacked vertical recessed ribbon window floors between fins
        for (let f = 0; f < 3; f++) {
          const fy = 5.85 + f * 3.55;
          const warm = (e.i * 5 + bi * 3 + f * 7) % 10 < 5;
          wall.quad(pw, 2.25, midU, fy, 0.08, warm ? P.glassWarmA : P.glassCoolA, warm ? 5 : 6);
        }
      }
    }
    // Dark bronze recessed floor spandrel bands running behind the limestone fins
    for (const sy of [7.62, 11.18, 14.68]) {
      wall.box(span - 0.3, 0.56, 0.14, 0, sy, 0.08, P.bronzeDark, 0);
    }

    // North State St / Mitch Daniels Blvd main stone frieze signs (e20 & e29)
    if (nz < -0.9 && span > 24) {
      const [sx, sz] = wall.worldPoint(0, 0.58);
      signPlacements.push({ x: sx + b.x, y: 15.66, z: sz + b.z, w: 12.6, h: 0.82, angle: wall.angle });
    }
  });

  const model = m.finish('Krannert Building (Mitch Daniels School of Business)');
  freezeGroup(model);

  buildSignMesh(
    scene,
    b,
    'Krannert Mitch Daniels School of Business signage',
    {
      width: 1024,
      height: 112,
      bg: '#cfc4af',
      border: '#9e9482',
      fg: '#27292c',
      font: '700 32px Georgia, serif',
      title: 'MITCH DANIELS SCHOOL OF BUSINESS · KRANNERT',
      roughness: 0.78,
      metalness: 0.06,
    },
    signPlacements,
  );
}

// ============================================================================
// 4. CARY QUADRANGLE SOUTH (CQS) (75498144) — 1928 Collegiate Tudor Gothic
//    Iconic crenellated central gatehouse tower, steep slate roofs, oriel bays
// ============================================================================
function buildCarySouth(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const wallTop = 12.6;
  const roofRise = 4.65; // main slate roof ridges ~17.25m; central tower peaks at 22.0m!
  const base = -1.8;

  // Main Tudor red-brown brick wings + heavy Bedford Indiana limestone base plinth
  m.footprint(wallTop - 1.95, P.caryBrick, 1, 1.95);
  m.footprint(1.95 - base, P.stoneMid, 3, base);

  // Steep pitched dark-slate roof across all wings of the 170m-wide courtyard
  addPitchedRoof(m, b, wallTop - 0.06, roofRise, 0.74, P.slateDark, 7.8, 2);

  // Iconic Central Crenellated Limestone-Trimmed Gatehouse Tower Pavilion
  // Aligned precisely with the OSM central spine bumps (x = -352.65, z = -382.0) & Waldron St!
  const tx = -352.65 - b.x;
  const tz = -382.0 - b.z;
  const tw = 13.8;
  const td = 15.8;
  const towerTop = 20.65;
  // Main brick tower shaft rising cleanly through the pitched roof
  m.box(tw, towerTop - base, td, tx, (towerTop + base) * 0.5, tz, P.caryBrickDeep, 1);
  // Heavy limestone base & horizontal Tudor stringcourses wrapping tower
  m.box(tw + 0.34, 2.15 - base, td + 0.34, tx, (2.15 + base) * 0.5, tz, P.stoneMid, 3);
  for (const sy of [5.4, 12.6, 17.8, towerTop - 0.25]) {
    m.box(tw + 0.42, 0.30, td + 0.42, tx, sy, tz, P.stoneLight, 3);
  }
  // Crenellated limestone-trimmed battlements along all 4 top edges of the gatehouse tower
  for (const sz of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      m.box(1.55, 0.92, 0.56, tx + i * 2.55, towerTop + 0.42, tz + sz * (td * 0.5 - 0.20), P.caryBrick, 1);
      m.box(1.70, 0.18, 0.68, tx + i * 2.55, towerTop + 0.94, tz + sz * (td * 0.5 - 0.20), P.stoneLight, 3);
    }
  }
  for (const sx of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      m.box(0.56, 0.92, 1.75, tx + sx * (tw * 0.5 - 0.20), towerTop + 0.42, tz + i * 2.95, P.caryBrick, 1);
      m.box(0.68, 0.18, 1.90, tx + sx * (tw * 0.5 - 0.20), towerTop + 0.94, tz + i * 2.95, P.stoneLight, 3);
    }
  }
  // Four corner crenellated turret piers rising proudly to 22.0m!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = tx + sx * (tw * 0.5 - 0.65);
      const cz = tz + sz * (td * 0.5 - 0.65);
      m.box(2.15, 21.65 - base, 2.15, cx, (21.65 + base) * 0.5, cz, P.caryBrick, 1);
      m.box(2.38, 0.34, 2.38, cx, 21.65, cz, P.stoneLight, 3);
      m.box(1.55, 0.42, 1.55, cx, 21.79, cz, P.stoneLight, 3); // top exactly 22.00m
    }
  }
  // Tower flat roof recessed behind battlements
  m.box(tw - 0.8, 0.20, td - 0.8, tx, towerTop - 0.15, tz, P.slateMid, 2);

  // South (main Waldron St courtyard) & North (quad) Tudor Gatehouse Archways & Oriel Bay Windows
  for (const dir of [1, -1]) {
    const face = wallFrame(m, tx, tz + dir * (td * 0.5), 0, dir);
    // Pointed/flattened Tudor limestone archway surround
    face.box(7.8, 5.2, 0.55, 0, 2.6, 0.22, P.stoneLight, 3);
    face.extrude(
      [[-2.55, 0], [2.55, 0], [2.55, 2.55], [1.65, 3.6], [0, 4.1], [-1.65, 3.6], [-2.55, 2.55]],
      0.24,
      0,
      0.0,
      0.38,
      P.bronzeDark,
      0,
    );
    // Recessed arched oak/warm vestibule glass inside the Tudor portal
    face.quad(3.6, 2.9, 0, 1.65, 0.64, P.glassWarmA, 5);
    face.quad(0.10, 2.9, 0, 1.65, 0.67, P.bronzeDark, 0);
    // Projecting 2-story limestone-mullioned Tudor oriel window rising directly over the main archway!
    face.box(4.6, 6.4, 0.92, 0, 9.5, 0.46, P.stoneLight, 3);
    face.box(4.85, 0.26, 1.06, 0, 6.2, 0.50, P.stoneMid, 3);
    face.box(4.85, 0.28, 1.06, 0, 12.78, 0.50, P.stoneLight, 3);
    face.quad(3.8, 2.25, 0, 7.95, 0.96, P.glassWarmB, 5);
    face.quad(3.8, 2.25, 0, 11.05, 0.96, P.glassCoolB, 6);
    for (const mu of [-1.25, 0, 1.25]) {
      face.quad(0.12, 5.5, mu, 9.5, 0.99, P.stoneLight, 3);
    }
    // Upper tower belfry/dorm windows below battlements
    addGothicWindow(face, -2.2, 15.6, 1.4, 2.0, dir === 1, { stone: P.stoneLight });
    addGothicWindow(face, 2.2, 15.6, 1.4, 2.0, true, { stone: P.stoneLight });
  }

  // Facade fenestration, projecting limestone-mullioned oriel bay columns, Tudor portals & dormers
  visitEdges(m, b, 4.0, (wall, e) => {
    const { span, mx, mz } = e;
    // Skip tiny overlap directly inside the central gatehouse footprint
    if (mx > -359.5 && mx < -345.8 && mz > -390.5 && mz < -373.5) return;

    // Bedford limestone water table, mid stringcourse & cornice
    wall.box(span + 0.14, 0.22, 0.28, 0, 2.0, 0.08, P.stoneLight, 3);
    wall.box(span + 0.14, 0.18, 0.24, 0, 5.45, 0.07, P.stoneMid, 3);
    wall.box(span + 0.22, 0.30, 0.40, 0, wallTop - 0.12, 0.15, P.stoneLight, 3);
    wall.box(span + 0.28, 0.16, 0.48, 0, wallTop + 0.08, 0.18, P.slateMid, 2);

    const bayStep = 5.1;
    const bays = Math.floor((span - 1.8) / bayStep);
    if (bays >= 1) {
      const pitch = (span - 1.6) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const hash = (e.i * 11 + bi * 7) % 13;

        // Signature projecting limestone-mullioned oriel/bay window column on every long wing center
        const isOrielBay = span >= 20 && (bi === Math.floor(bays / 2) || (span >= 34 && (bi === 2 || bi === bays - 3)));
        if (isOrielBay) {
          wall.box(2.55, 7.6, 0.68, u, 8.6, 0.32, P.stoneLight, 3);
          wall.box(2.75, 0.22, 0.78, u, 4.72, 0.36, P.stoneMid, 3);
          wall.box(2.75, 0.24, 0.78, u, 12.48, 0.36, P.stoneLight, 3);
          wall.quad(1.95, 2.05, u, 7.0, 0.70, hash < 7 ? P.glassWarmA : P.glassCoolA, hash < 7 ? 5 : 6);
          wall.quad(1.95, 2.05, u, 10.35, 0.70, (hash + 3) % 13 < 7 ? P.glassWarmB : P.glassCoolB, (hash + 3) % 13 < 7 ? 5 : 6);
          wall.quad(0.10, 5.6, u - 0.55, 8.65, 0.73, P.stoneLight, 3);
          wall.quad(0.10, 5.6, u + 0.55, 8.65, 0.73, P.stoneLight, 3);
          // Ground window beneath oriel
          addGothicWindow(wall, u, 3.2, 1.45, 1.75, hash % 2 === 0, { stone: P.stoneLight, lintel: false });
          continue;
        }

        // Standard 3-story Tudor dorm casement windows
        addGothicWindow(wall, u, 3.3, 1.32, 1.75, hash < 7, { stone: P.stoneLight, lintel: false });
        addGothicWindow(wall, u, 7.0, 1.32, 1.80, (hash + 4) % 13 < 7, { stone: P.stoneMid, lintel: true });
        addGothicWindow(wall, u, 10.3, 1.28, 1.70, (hash + 8) % 13 < 6, { stone: P.stoneLight, lintel: false });
      }
    }

    // Rhythmic pointed Tudor gable dormers along long roofs
    if (span >= 15.0) {
      const dormerCount = Math.max(2, Math.min(4, Math.floor(span / 9.2)));
      const dStep = (span - 4.8) / dormerCount;
      for (let di = 0; di < dormerCount; di++) {
        const u = -((dormerCount - 1) * 0.5) * dStep + di * dStep;
        addDormer(wall, u, wallTop - 0.08, 1.95, 2.1, (di + e.i) % 2 === 0, P.stoneLight, P.slateMid, true);
      }
    }
  });

  // Wing-end Tudor pointed stone entry archways on west & east courtyard fronts
  for (const [ex, ez] of [[-390.4, -346.0], [-317.4, -344.1]]) {
    const portal = wallFrame(m, ex - b.x, ez - b.z, 0, 1);
    portal.box(4.8, 4.3, 0.50, 0, 2.15, 0.24, P.stoneLight, 3);
    portal.quad(2.4, 2.6, 0, 1.5, 0.52, P.glassWarmA, 5);
    portal.quad(0.09, 2.6, 0, 1.5, 0.55, P.bronzeDark, 0);
    portal.box(5.2, 0.24, 0.66, 0, 4.38, 0.30, P.stoneLight, 3);
    portal.box(5.0, 0.45, 1.3, 0, 0.05, 0.65, P.stoneMid, 3);
  }

  // Tall Tudor brick chimneys with stepped limestone caps across the courtyard wings
  const chimneys = [
    [-416.0, -354.5, 18.4],
    [-389.5, -374.0, 18.8],
    [-374.0, -382.2, 18.6],
    [-331.0, -381.8, 18.6],
    [-317.0, -364.0, 18.8],
    [-290.0, -351.2, 18.4],
  ];
  for (const [cx, cz, topY] of chimneys) {
    addChimney(m, cx - b.x, cz - b.z, wallTop - 0.4, topY, 1.48, 1.12, P.caryBrickDeep, P.stoneLight);
  }

  const model = m.finish('Cary Quadrangle South (CQS)');
  freezeGroup(model);
}

// ============================================================================
// 5. WINDSOR HALLS (128488698) — Collegiate Georgian / Tudor Residence Complex
//    Historic angled brick & slate courtyard wings along 3rd St Mall & Russell St
// ============================================================================
function buildWindsorHalls(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const wallTop = 12.2;
  const roofRise = 5.0; // steep pitched slate roofs up to 17.2m; chimneys/cupola to 17.8m
  const base = -1.8;

  // Main multi-wing Purdue red brick body + Bedford Indiana limestone plinth
  m.footprint(wallTop - 1.68, P.windsorBrick, 1, 1.68);
  m.footprint(1.68 - base, P.stoneMid, 3, base);

  // Steep pitched dark-slate hipped/gabled roofs following every historic courtyard wing
  // (maxEdge = 8.5, maxDepth = 1 keeps the 112-vertex ring super crisp & lean!)
  addPitchedRoof(m, b, wallTop - 0.06, roofRise, 0.70, P.slateDark, 8.5, 1);

  // Classical arched brick-and-limestone courtyard entry portico helper
  function addGeorgianPortico(wall, u) {
    // Flanking limestone pilasters + classical triangular pediment
    wall.box(4.8, 4.4, 0.56, u, 2.2, 0.26, P.stoneLight, 3);
    for (const sx of [-1.85, 1.85]) {
      wall.box(0.56, 4.4, 0.78, u + sx, 2.2, 0.38, P.creamTrim, 3);
    }
    wall.box(5.3, 0.34, 0.96, u, 4.52, 0.44, P.stoneLight, 3);
    wall.extrude([[-2.65, 0], [2.65, 0], [0, 1.38]], 0.88, u, 4.68, -0.02, P.stoneLight, 3);
    // Arched Georgian fanlight doorway & warm interior foyer glow
    wall.quad(2.3, 2.9, u, 1.65, 0.58, P.glassWarmB, 5);
    wall.quad(0.08, 2.9, u, 1.65, 0.61, P.creamTrim, 3);
    wall.quad(2.3, 0.08, u, 2.45, 0.61, P.creamTrim, 3);
    // Grounded stone entry steps
    wall.box(4.9, 0.42, 1.45, u, 0.05, 0.72, P.stoneMid, 3);
  }

  visitEdges(m, b, 5.5, (wall, e) => {
    const { span } = e;

    // Bedford limestone plinth cap, Georgian belt course & dentiled cornice
    wall.box(span + 0.14, 0.20, 0.26, 0, 1.72, 0.08, P.stoneLight, 3);
    wall.box(span + 0.14, 0.16, 0.22, 0, 5.08, 0.06, P.stoneMid, 3);
    wall.box(span + 0.22, 0.30, 0.40, 0, wallTop - 0.10, 0.15, P.creamTrim, 3);
    wall.box(span + 0.28, 0.14, 0.46, 0, wallTop + 0.10, 0.18, P.slateMid, 2);

    // Classical Georgian arched entry porticos on key courtyard & perimeter wings
    const hasPortico = span >= 19.0 && (e.i === 2 || e.i === 40 || e.i === 58 || e.i === 79 || e.i === 98);
    if (hasPortico) {
      addGeorgianPortico(wall, 0);
    }

    // Rhythmic multi-pane Georgian dorm windows across 3 stories
    const bayStep = span >= 18 ? 5.2 : 4.8;
    const bays = Math.floor((span - 1.8) / bayStep);
    if (bays >= 1) {
      const pitch = (span - 1.6) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const hash = (e.i * 9 + bi * 5) % 11;
        const skipGround = hasPortico && Math.abs(u) < 3.0;
        if (!skipGround) {
          addGothicWindow(wall, u, 3.25, 1.26, 1.72, hash < 6, {
            stone: P.creamTrim,
            mullion: P.creamTrim,
            lintel: false,
          });
        }
        addGothicWindow(wall, u, 6.75, 1.26, 1.75, (hash + 3) % 11 < 6, {
          stone: P.stoneLight,
          mullion: P.creamTrim,
          lintel: true,
        });
        addGothicWindow(wall, u, 10.0, 1.22, 1.65, (hash + 7) % 11 < 5, {
          stone: P.creamTrim,
          mullion: P.creamTrim,
          lintel: false,
        });
      }
    }

    // Crisp dormered attic rhythm along every long courtyard wing
    if (span >= 14.5) {
      const dormerCount = Math.max(2, Math.min(3, Math.floor(span / 8.8)));
      const dStep = (span - 4.4) / dormerCount;
      for (let di = 0; di < dormerCount; di++) {
        const u = -((dormerCount - 1) * 0.5) * dStep + di * dStep;
        addDormer(wall, u, wallTop - 0.08, 1.82, 1.98, (di + e.i) % 2 === 1, P.creamTrim, P.slateMid, false);
      }
    }
  });

  // Historic Windsor brick chimneys with Bedford limestone caps along the courtyard wings
  const chimneys = [
    [-584.0, 165.0, 17.5],
    [-608.0, 179.0, 17.6],
    [-616.0, 200.0, 17.5],
    [-656.5, 252.5, 17.6],
    [-642.0, 286.0, 17.4],
    [-584.0, 236.0, 17.5],
  ];
  for (const [cx, cz, topY] of chimneys) {
    addChimney(m, cx - b.x, cz - b.z, wallTop - 0.4, topY, 1.38, 1.05, P.windsorBrickAlt, P.stoneLight);
  }

  // Refined Collegiate Georgian octagonal cupola lantern crowning the central Windsor pavilion (top = 17.8m)
  const cupX = -614.5 - b.x;
  const cupZ = 196.5 - b.z;
  m.box(3.1, 1.5, 3.1, cupX, 14.2, cupZ, P.creamTrim, 3);
  m.add(new T.CylinderGeometry(1.18, 1.24, 1.55, 8).translate(cupX, 15.65, cupZ), P.creamTrim, 3);
  m.add(new T.CylinderGeometry(0.92, 0.92, 1.10, 8).translate(cupX, 15.65, cupZ), P.glassWarmB, 5);
  m.add(new T.ConeGeometry(1.38, 1.28, 8).translate(cupX, 17.12, cupZ), P.slateDark, 2);

  const model = m.finish('Windsor Halls');
  freezeGroup(model);
}

export function buildCampusLifeIcons(scene, world, finishMaterial) {
  if (!scene || !world || !Array.isArray(world.buildings)) return;
  const builders = [
    [UNION_CLUB_ID, buildUnionClubHotel],
    [RAWLS_ID, buildRawlsHall],
    [KRANNERT_ID, buildKrannert],
    [CARY_SOUTH_ID, buildCarySouth],
    [WINDSOR_ID, buildWindsorHalls],
  ];
  for (const [id, build] of builders) {
    const b = world.buildings.find((item) => item.id === id);
    if (!b || !Array.isArray(b.ring) || b.ring.length < 3) continue;
    build(scene, b, finishMaterial);
  }
}
