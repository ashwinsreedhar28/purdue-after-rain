import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

const UNION_CLUB_ID = 117146483;
const RAWLS_ID = 117396593;
const KRANNERT_ID = 117396623;
const CARY_SOUTH_ID = 75498144;
const WINDSOR_ID = 128488698;

// Real Indiana LiDAR terrain (`baseGround`) already slopes smoothly from W Stadium Ave up to
// Cary Quadrangle South and the inner quad. Keep this offset at 0 so `world.ground()` stays
// flush with rendered sidewalks, grass polygons, lawn curbs, and grass tufts (preventing
// tall extruded curb walls and floating props/players).
export function caryQuadLift() {
  return 0;
}

export const campusLifeIds = [
  UNION_CLUB_ID,
  RAWLS_ID,
  KRANNERT_ID,
  CARY_SOUTH_ID,
  WINDSOR_ID,
];

export const campusLifeHeights = {
  [UNION_CLUB_ID]: 20.5,
  [RAWLS_ID]: 20.5,
  [KRANNERT_ID]: 24.3,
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
    [296.5, 412.0, 0.10],
    '201 N. Grant St.',
    [292.5, 408.0],
    [279.5, 401.5],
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

  // Rawls Hall (pale cream/buff Indiana limestone + dark warm stone plinth + sage-green anodized aluminum)
  rawlsLimestone: '#ddd6c6',
  rawlsLimestoneAlt: '#cfc7b5',
  rawlsPlinth: '#6f6860',
  rawlsReveal: '#5c7872',
  rawlsRevealDeep: '#49615c',
  rawlsSage: '#5f8078',
  rawlsSageDark: '#4d6b64',
  rawlsVaultRoof: '#525b60',
  rawlsVaultSoffit: '#a5adaf',

  // Krannert Building (Mid-Century Modern pale Indiana limestone slab + reddish-brown granite plinth)
  krannertStone: '#d9d2c2',
  krannertStoneAlt: '#cbc3b2',
  krannertPlinth: '#6e4d46',
  krannertPlinthDeep: '#5e403a',
  krannertSlotDark: '#2a333c',
  krannertBronze: '#383635',

  // Shared masonry & steel accents
  stoneLight: '#cfc4af',
  stoneMid: '#b9ae99',
  stoneShade: '#9e9482',
  steelDark: '#2c3238',
  steelMid: '#424a51',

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

  if (cfg.draw) {
    cfg.draw(ctx, canvas.width, canvas.height);
  } else {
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
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const matOpts = {
    map,
    roughness: cfg.roughness ?? 0.68,
    metalness: cfg.metalness ?? 0.12,
  };
  if (cfg.emissive) {
    matOpts.emissiveMap = map;
    matOpts.emissive = new T.Color(cfg.emissive);
    matOpts.emissiveIntensity = cfg.emissiveIntensity ?? 0.42;
  }
  const mat = new T.MeshStandardMaterial(matOpts);

  const parts = [];
  for (const p of placements) {
    const plane = new T.PlaneGeometry(p.w, p.h);
    if (p.uv) {
      const [u0, v0, u1, v1] = p.uv;
      const uvAttr = plane.attributes.uv;
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setXY(
          i,
          u0 + uvAttr.getX(i) * (u1 - u0),
          v0 + uvAttr.getY(i) * (v1 - v0),
        );
      }
      uvAttr.needsUpdate = true;
    }
    plane.rotateY(p.angle).translate(p.x - b.x, p.y, p.z - b.z);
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
function buildUnionClubHotel(scene, b, material, world) {
  // Exclude the 2 OSM porte-cochere roof overhang vertices (x>280, z in [397.5..405.5])
  // so the 5-story brick tower stops cleanly at x=273.9 while pmu-east-portecochere.js builds
  // the authentic drive-through canopy over the raised drop-off pad.
  const hotelRing = b.ring.filter(([px, pz]) => !(px > 280.0 && pz >= 397.5 && pz <= 405.5));
  const hb = { ...b, ring: hotelRing };
  const m = landmarkBuilder(scene, hb, material);
  const wallTop = 15.1;
  const roofRise = 4.95; // ridge peaks ~20.05m; chimneys/finials up to 20.5m
  const base = -1.6;
  const stringWarm = '#ffe7a6';
  const stringGold = '#ffd884';

  // Helper: slim warm white/gold arched-window string-light accent framing Gothic hospitality bays
  // (keeps strip dims < 0.65m horiz or < 0.75m vert so landmark-builder tags it as dusk/night fixture glow!)
  function addWindowStringLights(wall, u, y, w, h) {
    const hw = w * 0.5 + 0.12;
    const hh = h * 0.5 + 0.12;
    const out = 0.14;
    // Left & right slim vertical warm string-light strips
    wall.box(0.065, h + 0.16, 0.06, u - hw, y, out, stringWarm, 5);
    wall.box(0.065, h + 0.16, 0.06, u + hw, y, out, stringWarm, 5);
    // Pointed Gothic arch crown string-light arms above window head
    const archRise = 0.36;
    const armLen = Math.hypot(hw, archRise);
    const armAng = Math.atan2(archRise, hw);
    for (const s of [-1, 1]) {
      const g = new T.BoxGeometry(armLen + 0.04, 0.065, 0.06)
        .rotateZ(-s * armAng)
        .rotateY(wall.angle);
      const [wx, wz] = wall.worldPoint(u + s * hw * 0.5, out);
      g.translate(wx, y + hh + archRise * 0.5, wz);
      m.add(g, stringGold, 5);
    }
  }

  // Main brick body + Bedford limestone water-table plinth on exact tower footprint
  m.footprint(wallTop - 1.92, P.pmuBrick, 1, 1.92);
  m.footprint(1.92 - base, P.pmuStone, 3, base);

  // Steep pitched dark-slate roof matching PMU's Collegiate Gothic silhouette
  addPitchedRoof(m, hb, wallTop - 0.06, roofRise, 0.72, P.pmuSlate, 7.6, 2);

  // Align warm-lit porte-cochere fascia sign precisely to pmu-east-portecochere.js entablature
  const pcGroundY = world ? world.ground(279.3, 401.55) : b.y;
  const pcPadLocal = pcGroundY - b.y + 0.78 + 0.305;
  const pcEaveLocal = pcPadLocal + 4.35;
  const pcFasciaY = pcEaveLocal + 0.22;

  const signPlacements = [
    { x: 284.50, y: pcFasciaY, z: 401.55, w: 5.46, h: 0.48, angle: Math.PI / 2, uv: [0.01, 0.51, 0.99, 0.99] },
  ];

  // Warm backlit halo strips + festive Grant St porte-cochere roofline & gable string lights
  {
    const pcRoofBase = pcEaveLocal + 0.42;
    const pcRidge = pcRoofBase + 2.55;
    // Warm backlit cove strips framing the UNION CLUB HOTEL porte-cochere fascia sign
    m.box(0.06, 0.045, 5.56, 284.47 - b.x, pcFasciaY + 0.26, 401.55 - b.z, stringWarm, 5);
    m.box(0.06, 0.045, 5.56, 284.47 - b.x, pcFasciaY - 0.26, 401.55 - b.z, stringWarm, 5);
    // East eave & north/south return roofline warm string-light strips on the porte-cochere
    m.box(0.07, 0.07, 7.45, 284.66 - b.x, pcRoofBase + 0.02, 401.55 - b.z, stringWarm, 5);
    for (const s of [-1, 1]) {
      const slopeLen = Math.hypot(3.84, 2.60);
      const slopeAng = Math.atan2(2.60, 3.84);
      const rake = new T.BoxGeometry(0.07, 0.075, slopeLen)
        .rotateX(s * slopeAng)
        .translate(284.74 - b.x, pcRoofBase + 1.32, 401.55 - b.z + s * 1.90);
      m.add(rake, stringGold, 5);
    }
  }

  // Dark sloped canopy awning ("Purdue Memorial Union") crowning the SE Grant St brick entrance bay
  // Seated cleanly around pmu-east-portecochere.js's secondary entrance at (x=274.2..276.95, z=427.1)
  {
    const awZ = 427.1;
    const cy = (world ? world.ground(275.0, awZ) + 0.34 - b.y : 0.45);
    const awW = 4.46; // Z span along Grant St brick bay
    const awD = 2.74; // X projection east from brick wall (274.20 -> 276.94)
    const awBaseY = cy + 3.44;
    const awRise = 0.88;
    const awWall = wallFrame(m, 274.20 - b.x, awZ - b.z, 1, 0);
    // Tapered dark charcoal-black architectural canopy slope + side cheeks
    const awningProfile = new T.Shape([
      new T.Vector2(0, 0),
      new T.Vector2(awD, 0),
      new T.Vector2(0, awRise),
    ]);
    const awningGeo = new T.ExtrudeGeometry(awningProfile, { depth: awW, bevelEnabled: false })
      .translate(0, 0, -awW * 0.5)
      .translate(274.20 - b.x, awBaseY, awZ - b.z);
    m.add(awningGeo, '#1b1f25', 0);
    // Crisp dark front valence skirt & side return flaps framing the "Purdue Memorial Union" lettering
    awWall.box(awW + 0.04, 0.44, 0.08, 0, awBaseY - 0.18, awD - 0.02, '#16191f', 0);
    awWall.box(awW + 0.08, 0.045, 0.10, 0, awBaseY + 0.03, awD - 0.01, P.goldTrim, 0);
    awWall.box(awW + 0.08, 0.045, 0.10, 0, awBaseY - 0.40, awD - 0.01, P.goldTrim, 0);
    // Warm recessed under-canopy accent light bar glowing at dusk/night
    awWall.box(awW - 0.65, 0.05, 0.08, 0, awBaseY - 0.34, awD - 0.18, stringWarm, 5);
    // Canvas valence lettering ("Purdue Memorial Union") mapped to bottom band of Union Club sign atlas (+0 draw calls)
    signPlacements.push({
      x: 276.99,
      y: awBaseY - 0.18,
      z: awZ,
      w: awW - 0.18,
      h: 0.38,
      angle: Math.PI / 2,
      uv: [0.01, 0.02, 0.99, 0.48],
    });
  }

  // Explicit Union Club Hotel East Entrance portal seated cleanly on the +0.78m drop-off pad
  {
    const entryWall = wallFrame(m, 273.92 - hb.x, 401.55 - hb.z, 1, 0);
    const padY = 0.78;
    entryWall.box(6.2, 4.9, 0.32, 0, padY + 2.45, 0.14, P.pmuStone, 3);
    for (const sx of [-2.85, 2.85]) {
      entryWall.box(0.82, 5.8, 0.56, sx, padY + 2.9, 0.24, P.pmuBand, 3);
      entryWall.box(0.94, 0.24, 0.66, sx, padY + 5.85, 0.26, P.pmuBand, 3);
    }
    entryWall.extrude(
      [[-2.25, 0], [2.25, 0], [2.25, 2.55], [1.5, 3.45], [0, 3.95], [-1.5, 3.45], [-2.25, 2.55]],
      0.16,
      0,
      padY + 0.18,
      0.22,
      P.pmuBand,
      3,
    );
    entryWall.quad(3.6, 3.05, 0, padY + 1.85, 0.40, P.glassWarmB, 5);
    for (const dx of [-1.15, 0, 1.15]) {
      entryWall.quad(0.08, 3.05, dx, padY + 1.85, 0.43, P.bronzeDark, 0);
    }
    entryWall.quad(3.6, 0.09, 0, padY + 2.50, 0.43, P.bronzeDark, 0);
  }

  visitEdges(m, hb, 3.0, (wall, e) => {
    const { span, mx, mz, nx, nz } = e;
    // South wall z = 407.5 abuts Purdue Memorial Union directly — keep flush without clutter
    const abutsPmu = mz > 406.8 && mx < 266.0 && nz > 0.7;
    if (abutsPmu) return;

    const isPorteCochereFront = mx > 273.0 && mx < 275.0 && nx > 0.85 && mz > 397.5 && mz < 405.5;
    const isGrantEast = nx > 0.85 && mx > 264.0 && mz >= 298.0 && mz <= 407.6;
    const isGrantFace = nx > 0.85 && span >= 9.0;
    const isMajorWing = span >= 14.0;

    // Limestone water-table cap, stringcourses, and Gothic cornice coping
    wall.box(span + 0.16, 0.22, 0.28, 0, 1.98, 0.08, P.pmuBand, 3);
    wall.box(span + 0.16, 0.20, 0.26, 0, 4.65, 0.08, P.pmuBand, 3);
    wall.box(span + 0.14, 0.18, 0.22, 0, 11.45, 0.07, P.pmuStone, 3);
    wall.box(span + 0.24, 0.34, 0.42, 0, wallTop - 0.12, 0.16, P.pmuBand, 3);
    wall.box(span + 0.30, 0.16, 0.48, 0, wallTop + 0.10, 0.18, P.pmuSlateLight, 2);

    // Warm white/gold Grant Street roofline string-light accent strip along east facade eaves
    if (isGrantEast) {
      wall.box(span + 0.16, 0.085, 0.08, 0, wallTop - 0.02, 0.42, stringWarm, 5);
      const bulbCount = Math.max(2, Math.floor(span / 1.45));
      for (let bi = 0; bi <= bulbCount; bi++) {
        const bu = -span * 0.48 + (bi / bulbCount) * (span * 0.96);
        wall.box(0.10, 0.10, 0.10, bu, wallTop - 0.11, 0.43, bi % 2 === 0 ? stringGold : stringWarm, 5);
      }
    }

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

    // Upper Gothic guestroom windows & battlemented stone crest above the East Entrance pavilion
    if (isPorteCochereFront) {
      addGothicWindow(wall, -1.65, 8.2, 1.45, 2.1, true, { stone: P.pmuBand, sill3d: true });
      addGothicWindow(wall, 1.65, 8.2, 1.45, 2.1, false, { stone: P.pmuBand, sill3d: true });
      addGothicWindow(wall, 0, 12.6, 2.2, 2.15, true, { stone: P.pmuBand, thirds: true, sill3d: true });
      addWindowStringLights(wall, -1.65, 8.2, 1.45, 2.1);
      addWindowStringLights(wall, 1.65, 8.2, 1.45, 2.1);
      addWindowStringLights(wall, 0, 12.6, 2.2, 2.15);
      for (const bx of [-2.4, -0.8, 0.8, 2.4]) {
        wall.box(0.92, 0.72, 0.36, bx, wallTop + 0.46, 0.14, P.pmuBrick, 1);
        wall.box(1.04, 0.16, 0.44, bx, wallTop + 0.88, 0.15, P.pmuBand, 3);
      }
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
        // Warm white/gold arched-window string-light outlines on the Grant St east facade
        if (isGrantEast) {
          addWindowStringLights(wall, u, 3.30, 1.55, 1.85);
          if (bi % 2 === 0) addWindowStringLights(wall, u, 6.75, 1.38, 1.95);
        }
      }
    }

    // Pointed Gothic dormers & battlemented parapet accents on long hotel wings
    if (isMajorWing) {
      const dormerCount = Math.max(2, Math.min(4, Math.floor(span / 8.0)));
      const dStep = (span - 4.4) / dormerCount;
      for (let di = 0; di < dormerCount; di++) {
        const u = -((dormerCount - 1) * 0.5) * dStep + di * dStep;
        addDormer(wall, u, wallTop - 0.1, 2.05, 2.25, (di + e.i) % 2 === 0, P.pmuBand, P.pmuSlateLight, true);
        // Trace Grant Street dormer gable rakes with warm roofline string lights
        if (isGrantEast) {
          const peak = 2.25 * 0.62;
          const rLen = Math.hypot(1.06, peak);
          const rAng = Math.atan2(peak, 1.06);
          for (const s of [-1, 1]) {
            const g = new T.BoxGeometry(rLen, 0.065, 0.065)
              .rotateZ(-s * rAng)
              .rotateY(wall.angle);
            const [wx, wz] = wall.worldPoint(u + s * 0.53, 0.36);
            g.translate(wx, wallTop + 2.15 + peak * 0.5, wz);
            m.add(g, stringWarm, 5);
          }
        }
      }
    }

    // Central Gothic stone-trimmed projecting gable crest on the main Grant Street elevation
    if (isGrantFace && span > 24) {
      wall.box(7.8, 2.2, 0.52, 0, wallTop + 0.9, 0.18, P.pmuBrickDeep, 1);
      wall.extrude([[-4.1, 0], [4.1, 0], [0, 3.3]], 3.6, 0, wallTop + 1.85, -3.2, P.pmuSlate, 2);
      wall.extrude([[-4.0, 0], [4.0, 0], [0, 3.15]], 0.24, 0, wallTop + 1.85, 0.22, P.pmuBand, 3);
      wall.quad(2.2, 1.6, 0, wallTop + 1.4, 0.48, P.glassWarmA, 5);
      // Warm white/gold roofline string lights tracing the central Grant St projecting gable crest
      const gLen = Math.hypot(4.05, 3.18);
      const gAng = Math.atan2(3.18, 4.05);
      for (const s of [-1, 1]) {
        const g = new T.BoxGeometry(gLen, 0.08, 0.08)
          .rotateZ(-s * gAng)
          .rotateY(wall.angle);
        const [wx, wz] = wall.worldPoint(s * 2.02, 0.48);
        g.translate(wx, wallTop + 1.85 + 1.59, wz);
        m.add(g, stringGold, 5);
      }
      // Secondary Grant St facade wall plaque
      const [px, pz] = wall.worldPoint(0, 0.28);
      signPlacements.push({ x: px + b.x, y: 4.65, z: pz + b.z, w: 6.4, h: 0.56, angle: wall.angle, uv: [0.01, 0.51, 0.99, 0.99] });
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
      height: 256,
      emissive: '#ffdca0',
      emissiveIntensity: 0.48,
      roughness: 0.46,
      metalness: 0.30,
      draw(ctx, w, h) {
        const half = h * 0.5;
        // Top band (v 0.5..1.0): Warm-lit "UNION CLUB HOTEL" porte-cochere fascia sign
        ctx.fillStyle = '#1b1c1f';
        ctx.fillRect(0, 0, w, half);
        ctx.strokeStyle = '#e6c16e';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, w - 16, half - 16);
        ctx.fillStyle = '#ffe59c';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 54px Georgia, serif';
        ctx.fillText('UNION CLUB HOTEL', w * 0.5, half * 0.43, w - 60);
        ctx.fillStyle = '#e0d2b0';
        ctx.font = '600 20px system-ui, sans-serif';
        ctx.fillText('AT PURDUE UNIVERSITY · EST. 1929', w * 0.5, half * 0.78, w - 64);

        // Bottom band (v 0.0..0.5): Dark canopy awning valence "Purdue Memorial Union"
        ctx.fillStyle = '#15181d';
        ctx.fillRect(0, half, w, half);
        ctx.fillStyle = '#d4b36a';
        ctx.fillRect(0, half + 6, w, 4);
        ctx.fillRect(0, h - 10, w, 4);
        ctx.fillStyle = '#f8f0dc';
        ctx.font = '600 54px Georgia, "Times New Roman", serif';
        ctx.fillText('Purdue Memorial Union', w * 0.5, half + half * 0.52, w - 72);
      },
    },
    signPlacements,
  );
}

// ============================================================================
// 2. JERRY S. RAWLS HALL (117396593) — 2003 Modern Business School Flagship
//    Pale cream Indiana limestone, dark 5-course stone plinth, sage-green anodized
//    aluminum bays & spandrels, curved barrel-vault 5-story glass atrium tower,
//    recessed NE corner covered breezeway/loggia, & seamless Grant St skywalk dock.
// ============================================================================
function buildRawlsHall(scene, b, material, world) {
  const m = landmarkBuilder(scene, b, material);
  const lx = (wx) => wx - b.x;
  const lz = (wz) => wz - b.z;
  const gLocal = (wx, wz) => (world ? world.ground(wx, wz) - b.y : 0);

  const wallTop = 15.85;
  const loggiaCeiling = 4.15;
  const plinthTop = 0.95;
  const base = -2.4;

  // Helper: extrude an arbitrary world-space ring into the merged landmark mesh
  function addRingVolume(ringPts, yBot, height, color, finish = 3) {
    const shape = new T.Shape(ringPts.map(([px, pz]) => new T.Vector2(px - b.x, -(pz - b.z))));
    const geo = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, yBot, 0);
    m.add(geo, color, finish);
  }

  // Carve a genuine 3D recessed NE corner breezeway/loggia (5.0m x 5.1m) out of the ground-floor
  // footprint (v09 = (378.2, 522.7)) so the upper 3 floors cantilever cleanly over a freestanding
  // thick rectangular pale limestone corner pier at State & Pierce!
  const groundRing = [];
  for (const [px, pz] of b.ring) {
    if (px > 377.5 && pz < 523.5) {
      groundRing.push([378.2, 527.8], [373.2, 527.8], [373.2, 522.7]);
    } else {
      groundRing.push([px, pz]);
    }
  }

  // 1. Ground floor: 5-course dark warm brownish-gray stone plinth + pale cream limestone ground mass
  addRingVolume(groundRing, base, plinthTop - base, P.rawlsPlinth, 3);
  addRingVolume(groundRing, plinthTop, loggiaCeiling - plinthTop, P.rawlsLimestone, 3);

  // 2. Upper 3 stories (Floors 2-4, y = 4.15..15.85m): full footprint in pale cream Indiana limestone
  m.footprint(wallTop - loggiaCeiling, P.rawlsLimestone, 3, loggiaCeiling);
  // Crisp pale limestone roof parapet band & thin dark metal coping
  m.footprint(0.32, P.rawlsLimestoneAlt, 3, wallTop);
  m.footprint(0.10, P.rawlsVaultRoof, 2, wallTop + 0.32);
  // Recessed rooftop mechanical screen set well back from State St parapet
  m.box(22.0, 1.10, 9.5, lx(345.0), wallTop + 0.88, lz(536.5), P.rawlsLimestoneAlt, 3);
  m.box(22.3, 0.10, 9.8, lx(345.0), wallTop + 1.46, lz(536.5), P.rawlsVaultRoof, 2);

  // 3. Recessed NE Corner Covered Breezeway / Loggia at State St & Pierce St (x=373.2..378.2, z=522.7..527.8)
  {
    const gNE = Math.min(gLocal(377.4, 523.4), gLocal(378.2, 527.5), gLocal(373.4, 522.7));
    const pierBot = Math.min(base, gNE - 0.6);
    const pierH = loggiaCeiling + 0.05 - pierBot;
    // Thick rectangular pale limestone corner pier supporting the overhanging upper floors
    m.box(1.48, pierH, 1.48, lx(377.46), pierBot + pierH * 0.5, lz(523.44), P.rawlsLimestone, 3);
    // Dark warm stone 5-course plinth wrapping the corner pier base
    const pierPlinthH = Math.max(0.95, (gNE + 0.85) - pierBot);
    m.box(1.56, pierPlinthH, 1.56, lx(377.46), pierBot + pierPlinthH * 0.5, lz(523.44), P.rawlsPlinth, 3);
    // Crisp recessed soffit ceiling & warm downlight strip inside the covered breezeway
    m.box(4.85, 0.08, 4.95, lx(375.7), loggiaCeiling - 0.04, lz(525.25), P.rawlsLimestoneAlt, 3);
    m.box(3.1, 0.04, 0.24, lx(375.5), loggiaCeiling - 0.10, lz(525.3), P.glassWarmB, 5);
    // Warm glazed vestibule doors & sage-green transom recessed cleanly inside the loggia
    const doorBase = gLocal(375.0, 526.0);
    const doorH = Math.max(2.6, loggiaCeiling - 0.30 - doorBase);
    const doorMid = doorBase + doorH * 0.5;
    // East-facing recessed glass vestibule wall at x = 373.2
    const eastRecess = wallFrame(m, lx(373.22), lz(525.25), 1, 0);
    eastRecess.quad(4.3, doorH, 0, doorMid, 0.04, P.glassWarmB, 5);
    eastRecess.quad(4.4, 0.42, 0, loggiaCeiling - 0.26, 0.06, P.rawlsSage, 0);
    for (const mu of [-1.45, 0, 1.45]) eastRecess.quad(0.08, doorH, mu, doorMid, 0.07, P.rawlsSageDark, 0);
    // North-facing recessed glass vestibule wall at z = 527.8
    const northRecess = wallFrame(m, lx(375.7), lz(527.78), 0, -1);
    northRecess.quad(4.1, doorH, 0, doorMid, 0.04, P.glassWarmA, 5);
    northRecess.quad(4.2, 0.42, 0, loggiaCeiling - 0.26, 0.06, P.rawlsSage, 0);
    for (const mu of [-1.2, 0, 1.2]) northRecess.quad(0.08, doorH, mu, doorMid, 0.07, P.rawlsSageDark, 0);
  }

  // 4. ICONIC 5-STORY CURVED BARREL-VAULT GLASS ATRIUM TOWER & CLERESTORY CROWN
  //    Sweeps smoothly upward from the 4-story limestone wing (x=311.0, y=16.2m) to its
  //    highest crest right above the outer NW glass corner (x=301.2, y=20.5m), then curves
  //    gracefully downward into the cantilevered metal barrel-vault eave (x=299.0, y=18.5m),
  //    spanning North-South along Grant St (z = 527.9 .. 544.6)!
  {
    const xCrest = 301.2;
    const xEastRoot = 311.0;
    const xWestLip = 299.0;
    const vaultY = (wx) => {
      if (wx >= xCrest) {
        const t = Math.max(0, Math.min(1, (xEastRoot - wx) / (xEastRoot - xCrest)));
        return 16.20 + 4.30 * Math.sin(t * Math.PI * 0.5);
      }
      const s = (xCrest - wx) / (xCrest - xWestLip);
      return 20.50 - 2.05 * s * s;
    };

    // 4a. 5th-floor curved clerestory volume (z = 528.55..534.55 glowing wraparound glass crown,
    //     z = 534.55..544.15 solid horizontally-scored pale limestone upper atrium pier!)
    const segs = 10;
    const xGlassL = 301.20;
    const xGlassR = 309.55;
    const glassPts = [new T.Vector2(lx(xGlassL), wallTop - 0.08), new T.Vector2(lx(xGlassR), wallTop - 0.08)];
    for (let i = segs; i >= 0; i--) {
      const wx = xGlassL + (i / segs) * (xGlassR - xGlassL);
      glassPts.push(new T.Vector2(lx(wx), vaultY(wx) - 0.14));
    }
    const clerestoryShape = new T.Shape(glassPts);

    // North glowing 5th-floor clerestory glass crown (z = 528.55..534.60 -> length 6.05m)
    const glassCrownGeo = new T.ExtrudeGeometry(clerestoryShape, { depth: 6.05, bevelEnabled: false })
      .translate(0, 0, lz(528.55));
    m.add(glassCrownGeo, P.glassWarmB, 5);

    // South solid pale limestone 5th-floor atrium pier continuing cleanly up into the arch (z = 534.60..544.15)
    const pierCrownGeo = new T.ExtrudeGeometry(clerestoryShape, { depth: 9.55, bevelEnabled: false })
      .translate(0, 0, lz(534.60));
    m.add(pierCrownGeo, P.rawlsLimestone, 3);

    // Signature horizontal sage-green aluminum louver/mullion stripes wrapping the curved 5th-floor glass crown!
    const northCrownZ = lz(528.50);
    const westCrownX = lx(301.16);
    for (let li = 0; li < 5; li++) {
      const ly = wallTop + 0.72 + li * 0.80;
      // West Grant St curved glass louvers (z = 528.55..534.60)
      if (ly < vaultY(301.2) - 0.25) {
        m.box(0.14, 0.14, 6.12, westCrownX, ly, lz(531.58), P.rawlsSage, 0);
      }
      // North clerestory horizontal mullion bars stopping cleanly inside the curved arch slope
      let maxWx = xGlassL;
      for (let wx = xGlassL; wx <= xGlassR; wx += 0.25) {
        if (vaultY(wx) - 0.25 >= ly) maxWx = wx;
      }
      if (maxWx > xGlassL + 0.6) {
        const spanX = maxWx - xGlassL;
        m.box(spanX, 0.12, 0.14, lx(xGlassL + spanX * 0.5), ly, northCrownZ, P.rawlsSage, 0);
      }
    }
    // Vertical clerestory mullions across north glass arch
    for (const mx of [303.2, 305.4, 307.6]) {
      const topY = vaultY(mx) - 0.16;
      const h = topY - wallTop;
      if (h > 0.3) m.box(0.10, h, 0.12, lx(mx), wallTop + h * 0.5, northCrownZ, P.rawlsSageDark, 0);
    }
    // Horizontal reveal score lines on the south solid 5th-floor limestone pier (facing Grant St)
    for (let sy = wallTop + 0.9; sy < vaultY(301.2) - 0.4; sy += 1.15) {
      m.box(0.06, 0.06, 9.45, westCrownX, sy, lz(539.38), P.rawlsReveal, 0);
    }

    // 4b. Sweeping Curved Barrel-Vault Metal Canopy Shell (x = 299.0 .. 311.0, z = 527.9 .. 544.7)
    const xShellW = xWestLip;
    const xShellE = xEastRoot;
    const archSegs = 14;
    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= archSegs; i++) {
      const wx = xShellW + (i / archSegs) * (xShellE - xShellW);
      const y = vaultY(wx);
      topPts.push(new T.Vector2(lx(wx), y + 0.16));
      botPts.push(new T.Vector2(lx(wx), y - 0.12));
    }
    // Outer dark standing-seam metal roof curve
    const roofShellPts = [...topPts, ...botPts.slice().reverse().map((p) => new T.Vector2(p.x, p.y + 0.10))];
    const roofShellGeo = new T.ExtrudeGeometry(new T.Shape(roofShellPts), { depth: 16.85, bevelEnabled: false })
      .translate(0, 0, lz(527.90));
    m.add(roofShellGeo, P.rawlsVaultRoof, 2);
    // Sleek light silver-grey architectural metal barrel-vault underside soffit
    const soffitPts = [
      ...botPts.map((p) => new T.Vector2(p.x, p.y + 0.10)),
      ...botPts.slice().reverse(),
    ];
    const soffitGeo = new T.ExtrudeGeometry(new T.Shape(soffitPts), { depth: 16.75, bevelEnabled: false })
      .translate(0, 0, lz(527.95));
    m.add(soffitGeo, P.rawlsVaultSoffit, 0);

    // 5 crisp dark-steel transverse ribs hugging the exact curved barrel-vault underside
    for (let ri = 0; ri < 5; ri++) {
      const rz = 528.35 + ri * 3.98;
      const rTop = [];
      const rBot = [];
      for (let k = 0; k <= 4; k++) {
        const wx = (xWestLip + 0.08) + (k / 4) * (301.2 - (xWestLip + 0.08));
        const vy = vaultY(wx);
        rTop.push(new T.Vector2(lx(wx), vy - 0.08));
        rBot.push(new T.Vector2(lx(wx), vy - 0.24));
      }
      const ribGeo = new T.ExtrudeGeometry(new T.Shape([...rTop, ...rBot.reverse()]), { depth: 0.14, bevelEnabled: false })
        .translate(0, 0, lz(rz));
      m.add(ribGeo, P.steelDark, 0);
    }
  }

  const signPlacements = [];

  // Lean helpers for Rawls Hall's unmistakable architectural vocabulary
  // Paired narrow vertical recessed windows in pale limestone panels (Floors 2-4)
  function addPairedWindow(wall, uCenter, y, seed, pair = true) {
    const w = 0.96;
    const h = 2.08;
    const offsets = pair ? [-0.72, 0.72] : [0];
    for (let k = 0; k < offsets.length; k++) {
      const wu = uCenter + offsets[k];
      const warm = (seed + k) % 3 !== 0;
      // Dark sage-charcoal recessed frame + glass pane (4 tris total!)
      wall.quad(w + 0.16, h + 0.16, wu, y, 0.04, P.rawlsRevealDeep, 0);
      wall.quad(w, h, wu, y, 0.075, warm ? P.glassWarmSoft : P.glassCoolA, warm ? 5 : 6);
      // Crisp horizontal transom bar & limestone sill reveal
      wall.quad(w, 0.06, wu, y + h * 0.18, 0.095, P.rawlsSageDark, 0);
      wall.quad(w + 0.22, 0.11, wu, y - h * 0.5 - 0.09, 0.06, P.rawlsLimestoneAlt, 3);
    }
  }

  // Ground-floor tall glazed bay with signature sage-green aluminum top spandrel header
  function addGroundBay(wall, u, w, yBot, yTop, warm = true) {
    const spandrelH = 0.48;
    const glassH = Math.max(1.2, (yTop - spandrelH) - yBot);
    const glassMid = yBot + glassH * 0.5;
    // Sage-green top header spandrel
    wall.quad(w + 0.08, spandrelH, u, yTop - spandrelH * 0.5, 0.065, P.rawlsSage, 0);
    // Dark frame & luminous ground-floor classroom/lobby glass
    wall.quad(w + 0.08, glassH, u, glassMid, 0.04, P.rawlsRevealDeep, 0);
    wall.quad(w - 0.12, glassH - 0.12, u, glassMid, 0.075, warm ? P.glassWarmA : P.glassWarmSoft, 5);
    // Slim center vertical mullion
    if (w > 2.2) wall.quad(0.07, glassH, u, glassMid, 0.095, P.rawlsSageDark, 0);
  }

  // Horizontal reveal lines across pale limestone walls (crisp muted sage/charcoal banding)
  function addRevealBands(wall, uCenter, spanW, ys, col = P.rawlsReveal) {
    for (const ry of ys) {
      wall.quad(spanW, 0.09, uCenter, ry, 0.035, col, 0);
    }
  }

  // Atrium multi-story glowing wraparound glass curtain bay with sage-green floor spandrels
  function addAtriumCurtain(wall, uCenter, w, yBot, yTop) {
    const floors = 3; // Floors 2, 3, 4 (y = 3.95 .. 15.80)
    const fh = (yTop - yBot) / floors;
    const cols = Math.max(2, Math.round(w / 1.55));
    // Backing dark curtain frame
    wall.quad(w, yTop - yBot, uCenter, (yBot + yTop) * 0.5, 0.04, P.rawlsRevealDeep, 0);
    for (let f = 0; f < floors; f++) {
      const fy0 = yBot + f * fh;
      const fyMid = fy0 + fh * 0.5 + 0.06;
      const paneH = fh - 0.48;
      // Glowing warm atrium interior glass (lower floors brighter warm glow like twilight photo!)
      wall.quad(w - 0.10, paneH, uCenter, fyMid, 0.08, f < 2 ? P.glassWarmB : P.glassWarmA, 5);
      // Signature sage-green anodized aluminum horizontal floor spandrel band
      wall.box(w + 0.12, 0.46, 0.18, uCenter, fy0 + 0.22, 0.10, P.rawlsSage, 0);
      // Subtle intermediate horizontal glass transom
      wall.quad(w - 0.08, 0.07, uCenter, fyMid + paneH * 0.18, 0.105, P.rawlsSageDark, 0);
    }
    // Top spandrel band below 5th-floor clerestory
    wall.box(w + 0.12, 0.36, 0.18, uCenter, yTop - 0.14, 0.10, P.rawlsSage, 0);
    // Crisp vertical sage-green aluminum mullions
    for (let c = 0; c <= cols; c++) {
      const mu = uCenter - w * 0.5 + (c * w) / cols;
      wall.quad(0.085, yTop - yBot, mu, (yBot + yTop) * 0.5, 0.11, P.rawlsSageDark, 0);
    }
  }

  visitEdges(m, b, 2.8, (wall, e) => {
    const { span, mx, mz, nx, nz } = e;
    const isStateNorthMain = nz < -0.85 && span > 40; // e11: long State St north facade (55.3m)
    const isStateNorthNE = nz < -0.85 && mx > 364.0 && span > 10; // e09: NE State St wing (13.4m)
    const isNwCornerEntry = nx < -0.85 && mz < 528.5 && span > 5.5; // e12: NW flanking glass bay & entrance
    const isAtriumNorth = nz < -0.85 && mx < 310.0 && span > 6.5; // e13: atrium tower north face
    const isAtriumWest = nx < -0.85 && mz > 530.0 && mz < 545.0 && span > 12; // e14: Grant St atrium + skywalk tie-in
    const isPierceEast = nx > 0.85 && mx > 375.0 && span > 12; // e08: Pierce St east facade

    // -----------------------------------------------------------------------
    // A. GRANT STREET ATRIUM TOWER WEST FACE + SEAMLESS SKYWALK TIE-IN (e14)
    //    u = -7.75 (north corner z=528.7) .. +7.75 (south edge z=544.2)
    //    Skywalk occupies z = 540.2..544.2 -> u = +3.75..+7.75!
    // -----------------------------------------------------------------------
    if (isAtriumWest) {
      // Wraparound 3-story glowing glass corner curtain wall (u = -7.75 .. -2.35)
      addAtriumCurtain(wall, -5.05, 5.40, 3.95, 15.80);
      // Ground-floor horizontally-scored limestone base & architectural louver vent grille
      addRevealBands(wall, -5.05, 5.30, [1.55, 2.35, 3.15, 3.85]);
      wall.box(1.95, 1.85, 0.14, -5.65, 2.25, 0.08, P.steelMid, 0);
      for (let li = 0; li < 6; li++) {
        wall.quad(1.82, 0.08, -5.65, 1.48 + li * 0.28, 0.16, P.steelDark, 0);
      }
      // Broad horizontally-scored pale limestone pier (u = -2.35 .. +3.55)
      addRevealBands(wall, 0.60, 5.85, [1.55, 2.70, 3.95, 5.20, 6.45, 7.70, 8.95, 10.20, 11.45, 12.70, 13.95, 15.20]);
      // Skybridge tie-in bay (u = +3.55 .. +7.75): keep y = 5.3..10.8 COMPLETELY FLUSH!
      wall.box(4.25, 0.22, 0.20, 5.65, 5.30, 0.06, P.rawlsLimestoneAlt, 3);
      wall.box(4.25, 0.22, 0.20, 5.65, 10.80, 0.06, P.rawlsLimestoneAlt, 3);
      addRevealBands(wall, 5.65, 4.15, [1.55, 2.75, 3.95, 12.0, 14.2]);
      addPairedWindow(wall, 5.65, 13.35, 2, true);
      // Grant Street architectural "RAWLS HALL" limestone plaque on the broad pier
      const [sx, sz] = wall.worldPoint(0.6, 0.16);
      signPlacements.push({ x: sx + b.x, y: 15.35, z: sz + b.z, w: 5.2, h: 0.54, angle: wall.angle });
      return;
    }

    // -----------------------------------------------------------------------
    // B. ATRIUM TOWER NORTH FACE (e13: x = 309.4 -> 301.3, +u runs WEST)
    // -----------------------------------------------------------------------
    if (isAtriumNorth) {
      // East horizontally-scored pale limestone pier (u = -4.06 .. -2.06)
      addRevealBands(wall, -3.06, 1.95, [1.55, 2.70, 3.95, 5.20, 6.45, 7.70, 8.95, 10.20, 11.45, 12.70, 13.95, 15.20]);
      // Ground-floor horizontally-scored limestone base under glass corner
      addRevealBands(wall, 1.00, 6.10, [1.55, 2.35, 3.15, 3.85]);
      // Tall multi-story glowing wraparound glass curtain wall (u = -2.06 .. +4.06)
      addAtriumCurtain(wall, 1.00, 6.12, 3.95, 15.80);
      return;
    }

    // -----------------------------------------------------------------------
    // C. NW CORNER ENTRANCE & FLANKING FULL-HEIGHT SAGE-GREEN GLASS BAY (e12)
    //    u = -3.25 (NW corner) .. +3.25 (atrium junction)
    // -----------------------------------------------------------------------
    if (isNwCornerEntry) {
      // Flanking full-height 3-story sage-green-framed glass bay (u = -1.45 .. +2.75, width 4.2m)
      const bayU = 0.65;
      const bayW = 4.15;
      for (let f = 0; f < 3; f++) {
        const fy = 5.95 + f * 3.70;
        // Bold sage-green aluminum spandrel panel below & around each stacked window
        wall.box(bayW + 0.16, 0.72, 0.22, bayU, fy - 1.56, 0.08, P.rawlsSage, 0);
        wall.quad(bayW, 2.52, bayU, fy + 0.08, 0.075, f === 0 ? P.glassWarmB : P.glassWarmA, 5);
        wall.quad(0.09, 2.52, bayU, fy + 0.08, 0.10, P.rawlsSageDark, 0);
        wall.quad(bayW, 0.08, bayU, fy + 0.56, 0.10, P.rawlsSageDark, 0);
      }
      wall.box(bayW + 0.16, 0.34, 0.22, bayU, 15.05, 0.08, P.rawlsSage, 0);

      // Ground-floor State & Grant corner entrance vestibule & flat cantilevered sage-green canopy
      const gEntry = gLocal(309.4, 525.5);
      const vH = Math.max(2.8, 3.65 - gEntry);
      wall.quad(3.9, vH, bayU, gEntry + vH * 0.5, 0.07, P.glassWarmB, 5);
      for (const mu of [-1.2, 0, 1.2]) {
        wall.quad(0.08, vH, bayU + mu, gEntry + vH * 0.5, 0.095, P.rawlsSageDark, 0);
      }
      // Flat cantilevered sage-green anodized aluminum entrance canopy (exact photo match!)
      wall.box(4.95, 0.38, 2.15, bayU + 0.20, 3.82, 1.08, P.rawlsSage, 0);
      wall.box(5.05, 0.08, 2.22, bayU + 0.20, 4.02, 1.10, P.rawlsSageDark, 0);
      wall.box(3.85, 0.05, 1.45, bayU + 0.20, 3.62, 1.04, P.glassWarmB, 5);
      return;
    }

    // -----------------------------------------------------------------------
    // D. LONG W. STATE ST NORTH LIMESTONE FACADE (e11, 55.3m, +u runs WEST)
    // -----------------------------------------------------------------------
    if (isStateNorthMain) {
      // Continuous subtle sage/charcoal horizontal reveal lines & limestone parapet cap
      addRevealBands(wall, -2.5, span - 5.2, [4.15, 7.85, 11.55, 15.25]);
      wall.box(span + 0.14, 0.20, 0.22, 0, wallTop + 0.26, 0.08, P.rawlsLimestoneAlt, 3);

      // Signature 3-STORY PROJECTING SAGE-GREEN-FRAMED GLASS CORNER BAY STACK (u = +20.95 .. +25.15)
      const projU = 23.05;
      const projW = 4.20;
      const projD = 0.56;
      // Ground-floor twin tall narrow dark-framed windows with sage headers underneath the projecting bay
      addGroundBay(wall, projU - 1.05, 1.45, 0.95, 3.95, true);
      addGroundBay(wall, projU + 1.05, 1.45, 0.95, 3.95, true);
      // 3 stacked projecting bay windows (Floors 2, 3, 4) with bold sage-green aluminum spandrel boxes!
      for (let f = 0; f < 3; f++) {
        const fy = 5.95 + f * 3.70;
        // Projecting sage-green aluminum floor spandrel fascia box
        wall.box(projW + 0.16, 0.82, projD + 0.08, projU, fy - 1.48, projD * 0.5, P.rawlsSage, 0);
        // Projecting wraparound bay dark glass box
        wall.box(projW, 2.74, projD, projU, fy + 0.16, projD * 0.5 - 0.02, f === 0 ? P.glassWarmA : P.glassCoolB, f === 0 ? 5 : 6);
        // Crisp sage-green vertical corner & center mullions on the projecting bay face
        for (const mu of [-projW * 0.5, -0.72, 0.72, projW * 0.5]) {
          wall.quad(0.09, 2.78, projU + mu, fy + 0.16, projD + 0.01, P.rawlsSageDark, 0);
        }
        wall.quad(projW, 0.08, projU, fy + 0.65, projD + 0.01, P.rawlsSageDark, 0);
      }
      wall.box(projW + 0.18, 0.34, projD + 0.10, projU, 15.16, projD * 0.5, P.rawlsSage, 0);

      // Single narrow vertical window column immediately east of the projecting corner bay (u = +19.1)
      addGroundBay(wall, 19.1, 1.25, 0.95, 3.95, true);
      for (let f = 0; f < 3; f++) {
        addPairedWindow(wall, 19.1, 5.95 + f * 3.70, f + 4, false);
      }

      // 8 rhythmic bays of ground-floor glowing bays + paired narrow vertical windows on Floors 2-4
      const bays = 8;
      const uStart = -24.5;
      const uEnd = 15.4;
      const pitch = (uEnd - uStart) / (bays - 1);
      for (let bi = 0; bi < bays; bi++) {
        const u = uStart + bi * pitch;
        addGroundBay(wall, u, 3.85, 0.95, 3.95, true);
        for (let f = 0; f < 3; f++) {
          addPairedWindow(wall, u, 5.95 + f * 3.70, bi * 3 + f, true);
        }
      }

      // Clean architectural "RAWLS HALL" limestone frieze plaque on State St parapet
      const [sx, sz] = wall.worldPoint(10.0, 0.16);
      signPlacements.push({ x: sx + b.x, y: 15.42, z: sz + b.z, w: 6.4, h: 0.56, angle: wall.angle });
      return;
    }

    // -----------------------------------------------------------------------
    // E. NE STATE ST RECESSED WING OVER CORNER LOGGIA (e09, 13.4m, +u runs WEST)
    //    East 5.0m (u = -6.7 .. -1.7) cantilevers cleanly over the NE corner breezeway!
    // -----------------------------------------------------------------------
    if (isStateNorthNE) {
      addRevealBands(wall, 0, span - 0.3, [4.15, 7.85, 11.55, 15.25]);
      // Ground-floor bays ONLY on west solid section (u = -1.2 .. +6.4), seated cleanly above plinthTop!
      const neBayBot = Math.max(plinthTop + 0.04, gLocal(369.0, 522.7) + 0.85);
      addGroundBay(wall, 0.6, 3.2, neBayBot, 3.95, true);
      addGroundBay(wall, 4.5, 3.2, neBayBot, 3.95, true);
      // Floors 2-4: sage-green-framed larger classroom windows (visible on far left of Rawls photo!)
      for (const wu of [-4.2, 0.4, 4.6]) {
        for (let f = 0; f < 3; f++) {
          const fy = 5.95 + f * 3.70;
          const warm = (f + (wu > 0 ? 1 : 0)) % 2 === 0;
          wall.quad(3.25, 2.35, wu, fy, 0.04, P.rawlsSage, 0);
          wall.quad(3.02, 2.12, wu, fy, 0.075, warm ? P.glassWarmSoft : P.glassCoolB, warm ? 5 : 6);
          wall.quad(0.07, 2.12, wu, fy, 0.095, P.rawlsSageDark, 0);
        }
      }
      return;
    }

    // -----------------------------------------------------------------------
    // F. EAST PIERCE ST FACADE (e08, 15.0m, +u runs NORTH toward State & Pierce!)
    //    North end (u = +2.4 .. +7.5, z = 522.7..527.8) opens cleanly into the
    //    recessed NE corner covered breezeway/loggia; Pierce St sidewalk stays 100% open!
    // -----------------------------------------------------------------------
    if (isPierceEast) {
      const gPierce = gLocal(378.2, 533.0);
      const pierceBayBot = Math.max(plinthTop + 0.04, gPierce + 0.85);
      addRevealBands(wall, 0, span - 0.3, [4.15, 7.85, 11.55, 15.25]);
      // Ground floor on south solid portion (u = -7.2 .. +2.1, z = 528.1..537.4), cleanly above stone plinth!
      addGroundBay(wall, -4.8, 3.4, pierceBayBot, 3.95, true);
      addGroundBay(wall, -0.4, 3.4, pierceBayBot, 3.95, true);
      // Floors 2-4 across full Pierce St facade: pale limestone panels & paired narrow windows
      for (const wu of [-4.8, -0.2, 4.4]) {
        for (let f = 0; f < 3; f++) {
          addPairedWindow(wall, wu, 5.95 + f * 3.70, f + Math.round(wu), true);
        }
      }
      // Subtle flush "RAWLS HALL" limestone frieze plaque facing Pierce St / Harry's
      const [sx, sz] = wall.worldPoint(0, 0.16);
      signPlacements.push({ x: sx + b.x, y: 15.42, z: sz + b.z, w: 5.8, h: 0.54, angle: wall.angle });
      return;
    }

    // -----------------------------------------------------------------------
    // G. REMAINING RAWLS FACADES (South wing, SW Grant St wing, SE bays)
    //    Consistent pale cream limestone, sage reveal bands, & paired windows!
    // -----------------------------------------------------------------------
    addRevealBands(wall, 0, span - 0.3, [4.15, 7.85, 11.55, 15.25]);
    const bays = Math.max(1, Math.floor((span - 1.6) / 6.0));
    const pitch = (span - 1.6) / bays;
    for (let bi = 0; bi < bays; bi++) {
      const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
      if (pitch > 3.0) addGroundBay(wall, u, Math.min(3.5, pitch - 1.4), 0.95, 3.95, (e.i + bi) % 2 === 0);
      for (let f = 0; f < 3; f++) {
        addPairedWindow(wall, u, 5.95 + f * 3.70, e.i * 5 + bi * 3 + f, pitch >= 3.6);
      }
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
      bg: '#ddd6c6',
      border: '#a9a08f',
      fg: '#2c3533',
      font: '700 58px Georgia, serif',
      title: 'RAWLS HALL',
      sub: 'JERRY S. RAWLS HALL · PURDUE UNIVERSITY',
      subColor: '#4d6b64',
      subFont: '600 20px system-ui, sans-serif',
      roughness: 0.78,
      metalness: 0.06,
    },
    signPlacements,
  );
}

// ============================================================================
// 3. KRANNERT BUILDING / MITCH DANIELS SCHOOL OF BUSINESS (117396623)
//    + NEW ROLAND G. PARRISH HALL (UNDER CONSTRUCTION) IN WEST BLOCK
//    Merged into Krannert's single mesh & sign atlas (+0 extra draw calls!)
// ============================================================================
function addParrishHallConstruction(m, b, world, signPlacements) {
  // Verified clear bounds against data/world.json.gz roads, sidewalks & trees:
  //   Sheetz St east sidewalk edge = 141.65 -> fence x=144.8 (>=3.15m clear), bldg x=147.2
  //   Mitch Daniels Blvd south sidewalk edge = 517.95 -> barriers z=521.0 (>=3.05m clear), fence z=521.9, bldg z=524.5
  //   Krannert diagonal footway west edge = 196.2..205.7 -> fence x=193.0 (>=3.2m clear), bldg x=190.5
  //   South footway = 587.5 -> bldg z=564.5, fence z=567.5 (>=20m clear)
  const lx = (wx) => wx - b.x;
  const lz = (wz) => wz - b.z;
  const gLocal = (wx, wz) => (world ? world.ground(wx, wz) - b.y : 0);

  const bx0 = 147.2, bx1 = 190.5; // North main bar (43.3m wide along Mitch Daniels Blvd)
  const bz0 = 524.5, bz1 = 543.5; // North main bar depth (19.0m)
  const wx1 = 166.2, wz1 = 564.5; // West L-wing (19.0m wide x 21.0m south along Sheetz St)
  const siteY = gLocal(168.8, 540.0);
  const floors = 5;
  const floorH = 4.5; // Total building frame height = 22.5m
  const roofY = siteY + floors * floorH;

  const steelDark = '#232930';
  const steelFrame = '#2e353e';
  const slabConc = '#939591';
  const siteGravel = '#6e6a62';
  const coolLight = '#dcedff'; // Bright cool-white construction LED glow (finish=7 -> pure cool-white dusk glow!)
  const warmLight = '#ffefc6'; // Bright warm-white interior work-lamp glow (finish=7 -> warm-white dusk glow!)
  const terracotta = '#464a50';
  const fenceMetal = '#9ea6ae';
  const fenceScreen = '#264632';
  const barrierRed = '#c92d26';
  const barrierWhite = '#eceae2';

  // Helper: oriented steel beam/brace in XY plane (north/south facades & switchback stairs)
  function addBeamXY(xA, yA, xB, yB, wz, thick, depth, col, finish = 0) {
    const dx = xB - xA;
    const dy = yB - yA;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) return;
    const ang = Math.atan2(dy, dx);
    const geo = new T.BoxGeometry(len, thick, depth)
      .rotateZ(ang)
      .translate(lx((xA + xB) * 0.5), (yA + yB) * 0.5, lz(wz));
    m.add(geo, col, finish);
  }

  // Helper: oriented steel beam/brace in YZ plane (east/west facades)
  function addBeamYZ(wx, yA, zA, yB, zB, thick, width, col, finish = 0) {
    const dz = zB - zA;
    const dy = yB - yA;
    const len = Math.hypot(dz, dy);
    if (len < 0.05) return;
    const ang = Math.atan2(dy, dz);
    const geo = new T.BoxGeometry(width, thick, len)
      .rotateX(-ang)
      .translate(lx(wx), (yA + yB) * 0.5, lz((zA + zB) * 0.5));
    m.add(geo, col, finish);
  }

  // 1. Grounded Construction Site Work Pad (gravel/concrete grade)
  const padY = siteY - 0.12;
  m.box(47.2, 0.55, 45.1, lx(169.3), padY - 0.15, lz(544.85), siteGravel, 4);

  // 2. Five Concrete Floor Slabs + Roof Slab + Dark Structural Steel Perimeter Spandrels (L-Shaped)
  for (let f = 0; f <= floors; f++) {
    const fy = siteY + (f === 0 ? 0.22 : f * floorH);
    const slabT = f === 0 ? 1.85 : 0.34;
    const slabCenterY = f === 0 ? fy - slabT * 0.5 : fy;
    // North Main Bar concrete floor slab
    m.box(bx1 - bx0, slabT, bz1 - bz0, lx((bx0 + bx1) * 0.5), slabCenterY, lz((bz0 + bz1) * 0.5), slabConc, 4);
    // West Return Wing concrete floor slab
    m.box(wx1 - bx0, slabT, wz1 - bz1, lx((bx0 + wx1) * 0.5), slabCenterY, lz((bz1 + wz1) * 0.5), slabConc, 4);
    if (f > 0) {
      // Exposed dark structural steel perimeter edge I-beams around the L-shape
      m.box(bx1 - bx0 + 0.18, 0.42, 0.28, lx((bx0 + bx1) * 0.5), fy, lz(bz0), steelDark, 0);
      m.box(bx1 - bx0 + 0.18, 0.42, 0.28, lx((bx0 + bx1) * 0.5), fy, lz(bz1), steelDark, 0);
      m.box(0.28, 0.42, wz1 - bz0 + 0.18, lx(bx0), fy, lz((bz0 + wz1) * 0.5), steelDark, 0);
      m.box(0.28, 0.42, bz1 - bz0 + 0.18, lx(bx1), fy, lz((bz0 + bz1) * 0.5), steelDark, 0);
      m.box(0.28, 0.42, wz1 - bz1 + 0.18, lx(wx1), fy, lz((bz1 + wz1) * 0.5), steelDark, 0);
      m.box(wx1 - bx0 + 0.18, 0.42, 0.28, lx((bx0 + wx1) * 0.5), fy, lz(wz1), steelDark, 0);
    }
  }

  // 3. Dark Structural Steel Perimeter Columns (5-story H=22.5m)
  const totalH = floors * floorH;
  const midY = siteY + totalH * 0.5;
  const colXs = [147.2, 153.8, 160.4, 166.2, 172.2, 178.4, 184.4, 190.5];
  for (const cx of colXs) {
    m.box(0.46, totalH, 0.46, lx(cx), midY, lz(bz0), steelDark, 0);
    m.box(0.46, totalH, 0.46, lx(cx), midY, lz(bz1), steelDark, 0);
  }
  for (const cz of [530.8, 537.2]) {
    m.box(0.46, totalH, 0.46, lx(bx0), midY, lz(cz), steelDark, 0);
    m.box(0.46, totalH, 0.46, lx(bx1), midY, lz(cz), steelDark, 0);
  }
  for (const cz of [550.2, 557.4, 564.5]) {
    m.box(0.46, totalH, 0.46, lx(bx0), midY, lz(cz), steelDark, 0);
    m.box(0.46, totalH, 0.46, lx(wx1), midY, lz(cz), steelDark, 0);
  }
  m.box(0.46, totalH, 0.46, lx(153.8), midY, lz(wz1), steelDark, 0);
  m.box(0.46, totalH, 0.46, lx(160.4), midY, lz(wz1), steelDark, 0);

  // 4. CENTRAL ATRIUM GLASS CURTAIN WALL + VISIBLE DIAGONAL SWITCHBACK STAIRCASES
  //    Spans x = 160.4..178.4 along the Mitch Daniels Blvd north facade (all 5 stories!)
  {
    const atX0 = 160.5, atX1 = 178.3;
    const atMidX = (atX0 + atX1) * 0.5;
    const atW = atX1 - atX0;
    const backZ = bz0 + 2.45; // Recessed glowing interior backdrop behind switchback stairs
    const stairZ = bz0 + 1.15;

    // Brightly lit cool-white & warm-white interior atrium backdrop per floor (true 3D parallax!)
    for (let f = 0; f < floors; f++) {
      const fy0 = siteY + f * floorH + 0.22;
      const fyMid = fy0 + (floorH - 0.36) * 0.5;
      const bayH = floorH - 0.38;
      // Alternate cool-white LED & warm-white construction illumination across atrium halves
      const leftCol = f % 2 === 0 ? coolLight : warmLight;
      const rightCol = f % 2 === 0 ? warmLight : coolLight;
      m.box(atW * 0.5 - 0.15, bayH, 0.18, lx(atX0 + atW * 0.25), fyMid, lz(backZ), leftCol, 7);
      m.box(atW * 0.5 - 0.15, bayH, 0.18, lx(atX0 + atW * 0.75), fyMid, lz(backZ), rightCol, 7);
      // Exposed bright linear LED work-light tubes mounted to the underside of each atrium floor slab
      m.box(atW - 1.4, 0.14, 0.26, lx(atMidX), siteY + (f + 1) * floorH - 0.26, lz(bz0 + 1.3), f % 2 === 0 ? coolLight : warmLight, 7);
    }

    // Visible Diagonal Interior Switchback Staircases zig-zagging all 4 vertical rises behind the glass!
    for (let f = 0; f < floors - 1; f++) {
      const yBot = siteY + f * floorH + 0.25;
      const yMid = yBot + floorH * 0.5;
      const yTop = siteY + (f + 1) * floorH + 0.20;
      const dir = f % 2 === 0 ? 1 : -1;
      const xLeft = 163.2;
      const xRight = 175.6;
      const xStart = dir > 0 ? xLeft : xRight;
      const xTurn = dir > 0 ? xRight : xLeft;
      // Lower diagonal flight (floor -> mid-landing)
      addBeamXY(xStart, yBot, xTurn, yMid, stairZ, 0.34, 1.35, steelDark, 0);
      addBeamXY(xStart, yBot + 1.02, xTurn, yMid + 1.02, stairZ - 0.58, 0.08, 0.08, steelFrame, 0);
      // Mid-landing steel deck
      m.box(2.8, 0.28, 1.65, lx(xTurn), yMid, lz(stairZ + 0.15), steelDark, 0);
      // Upper diagonal return flight (mid-landing -> next floor)
      addBeamXY(xTurn, yMid, xStart, yTop, stairZ + 0.45, 0.34, 1.25, steelFrame, 0);
      addBeamXY(xTurn, yMid + 1.02, xStart, yTop + 1.02, stairZ - 0.12, 0.08, 0.08, steelDark, 0);
    }

    // Crisp exterior curtain-wall dark aluminum vertical mullions across the central atrium (open view inside!)
    for (let mx = atX0 + 2.2; mx < atX1 - 0.5; mx += 2.2) {
      m.box(0.11, totalH - 0.4, 0.14, lx(mx), midY, lz(bz0 + 0.04), steelFrame, 0);
    }
    // Horizontal mid-story curtain-wall transoms
    for (let f = 0; f < floors; f++) {
      m.box(atW, 0.09, 0.12, lx(atMidX), siteY + f * floorH + 2.35, lz(bz0 + 0.04), steelFrame, 0);
    }
  }

  // 5. EXPOSED UPPER-CORNER STEEL TRUSSES & COLUMNS (NE Corner Floors 4-5 + Rooftop Skeleton)
  //    Iconic glowing open-steel construction corner visible from Mitch Daniels Blvd & Grant St!
  {
    const openX0 = 178.4, openX1 = 190.5;
    const openZ0 = bz0, openZ1 = 537.2;
    for (let f = 3; f < floors; f++) {
      const fy0 = siteY + f * floorH;
      const fy1 = fy0 + floorH;
      const fyMid = (fy0 + fy1) * 0.5;
      // Bright interior ceiling & core glow illuminating the exposed structural steel corner from behind
      m.box(10.2, floorH - 0.42, 0.22, lx(183.6), fyMid, lz(openZ0 + 5.8), f === 4 ? coolLight : warmLight, 7);
      m.box(0.22, floorH - 0.42, 10.6, lx(openX0 + 0.6), fyMid, lz(530.8), f === 4 ? warmLight : coolLight, 7);
      // Ceiling fluorescent work-light banks directly under the exposed steel roof/floor trusses
      m.box(10.6, 0.14, 0.30, lx(184.4), fy1 - 0.28, lz(openZ0 + 2.4), coolLight, 7);
      m.box(0.30, 0.14, 10.6, lx(openX1 - 2.2), fy1 - 0.28, lz(530.8), warmLight, 7);
      // Exposed diagonal steel X-bracing & Pratt truss members on north & east faces
      addBeamXY(openX0, fy0 + 0.2, 184.4, fy1 - 0.2, openZ0 + 0.05, 0.22, 0.22, steelDark, 0);
      addBeamXY(184.4, fy0 + 0.2, openX1, fy1 - 0.2, openZ0 + 0.05, 0.22, 0.22, steelDark, 0);
      addBeamXY(184.4, fy1 - 0.2, openX1, fy0 + 0.2, openZ0 + 0.05, 0.18, 0.18, steelFrame, 0);
      addBeamYZ(openX1 - 0.05, fy0 + 0.2, openZ0, fy1 - 0.2, 530.8, 0.22, 0.22, steelDark, 0);
      addBeamYZ(openX1 - 0.05, fy1 - 0.2, openZ0, fy0 + 0.2, 530.8, 0.18, 0.18, steelFrame, 0);
      addBeamYZ(openX1 - 0.05, fy0 + 0.2, 530.8, fy1 - 0.2, openZ1, 0.22, 0.22, steelDark, 0);
    }
    // Exposed rooftop steel penthouse skeleton & truss frame (y = 22.5..25.1m)
    const pentH = 2.55;
    for (const px of [153.8, 166.2, 178.4, 184.4]) {
      for (const pz of [528.5, 538.5]) {
        m.box(0.34, pentH, 0.34, lx(px), roofY + pentH * 0.5, lz(pz), steelDark, 0);
      }
    }
    m.box(31.0, 0.32, 0.32, lx(169.1), roofY + pentH, lz(528.5), steelDark, 0);
    m.box(31.0, 0.32, 0.32, lx(169.1), roofY + pentH, lz(538.5), steelDark, 0);
    addBeamXY(153.8, roofY + 0.15, 166.2, roofY + pentH - 0.1, 528.5, 0.18, 0.18, steelFrame, 0);
    addBeamXY(166.2, roofY + pentH - 0.1, 178.4, roofY + 0.15, 528.5, 0.18, 0.18, steelFrame, 0);
  }

  // 6. GLAZED CURTAIN-WALL & PARTIAL CLADDING BAYS ON REMAINING FACADES
  // North-West bays (x = 147.2..160.4, floors 0..4) + North-East lower bays (x = 178.4..190.5, floors 0..2)
  const northBays = [
    [147.5, 153.5, 5],
    [154.1, 160.1, 5],
    [178.7, 184.1, 3],
    [184.7, 190.2, 3],
  ];
  for (let bi = 0; bi < northBays.length; bi++) {
    const [xA, xB, bayFloors] = northBays[bi];
    const bw = xB - xA;
    const bmx = (xA + xB) * 0.5;
    for (let f = 0; f < bayFloors; f++) {
      const fy = siteY + f * floorH + floorH * 0.5;
      const isLit = (bi + f) % 3 !== 2;
      const isCool = (bi * 2 + f) % 2 === 0;
      const col = isLit ? (isCool ? coolLight : warmLight) : P.glassCoolA;
      m.box(bw - 0.12, floorH - 0.46, 0.18, lx(bmx), fy, lz(bz0 + 0.25), col, isLit ? 7 : 6);
      // Mullions across each glazed bay
      m.box(0.09, floorH - 0.42, 0.14, lx(bmx - bw * 0.18), fy, lz(bz0 + 0.08), steelFrame, 0);
      m.box(0.09, floorH - 0.42, 0.14, lx(bmx + bw * 0.18), fy, lz(bz0 + 0.08), steelFrame, 0);
    }
  }

  // West Sheetz St facade & East Krannert-facing facade glowing interior glass + partial architectural cladding
  const westZSpans = [[524.8, 530.5], [531.1, 536.9], [537.5, 543.2], [543.8, 549.9], [550.5, 557.1], [557.7, 564.2]];
  for (let wi = 0; wi < westZSpans.length; wi++) {
    const [zA, zB] = westZSpans[wi];
    const bd = zB - zA;
    const bmz = (zA + zB) * 0.5;
    for (let f = 0; f < floors; f++) {
      const fy = siteY + f * floorH + floorH * 0.5;
      const isClad = f < 2 && wi >= 4;
      const isLit = !isClad && (wi + f) % 2 === 0;
      const col = isClad ? terracotta : isLit ? ((wi + f * 3) % 4 === 0 ? warmLight : coolLight) : P.glassDeep;
      m.box(0.20, floorH - 0.46, bd - 0.14, lx(bx0 + 0.25), fy, lz(bmz), col, isClad ? 0 : isLit ? 7 : 6);
      m.box(0.14, floorH - 0.42, 0.09, lx(bx0 + 0.08), fy, lz(bmz), steelFrame, 0);
    }
  }
  // East face (facing Krannert, floors 0..2 glazed, floors 3..4 open steel frame above!) + inner L-courtyard faces
  for (let ei = 0; ei < 3; ei++) {
    const zA = bz0 + 0.3 + ei * 6.2;
    const zB = Math.min(bz1 - 0.3, zA + 5.8);
    const bmz = (zA + zB) * 0.5;
    for (let f = 0; f < 3; f++) {
      const fy = siteY + f * floorH + floorH * 0.5;
      const lit = (ei + f) % 2 === 0;
      m.box(0.20, floorH - 0.46, zB - zA, lx(bx1 - 0.25), fy, lz(bmz), lit ? warmLight : P.glassCoolA, lit ? 7 : 6);
    }
  }
  // South courtyard walls closing the interior cleanly
  m.box(bx1 - wx1 - 0.5, totalH - 0.5, 0.28, lx((wx1 + bx1) * 0.5), midY, lz(bz1 - 0.25), P.glassDeep, 6);
  m.box(0.28, totalH - 0.5, wz1 - bz1 - 0.5, lx(wx1 - 0.25), midY, lz((bz1 + wz1) * 0.5), P.glassCoolA, 6);
  m.box(wx1 - bx0 - 0.5, totalH - 0.5, 0.28, lx((bx0 + wx1) * 0.5), midY, lz(wz1 - 0.25), terracotta, 0);

  // Compact vertical orange/yellow construction material hoist mast tucked inside the L-courtyard
  {
    const hx = 167.8, hz = 546.2;
    m.box(1.15, totalH + 1.8, 1.15, lx(hx), midY + 0.9, lz(hz), '#c77c1e', 0);
    m.box(2.1, 2.4, 1.7, lx(hx + 1.25), siteY + 9.2, lz(hz), '#d89b28', 0);
  }

  // 7. PERIMETER SILVER CHAIN-LINK CONSTRUCTION FENCE (x = 145.6..193.0, z = 522.2..567.5)
  {
    const fx0 = 145.6, fx1 = 193.0, fz0 = 522.2, fz1 = 567.5;
    const fH = 2.35;
    function addFenceRun(xA, zA, xB, zB, withGreenScreen = false) {
      const dx = xB - xA, dz = zB - zA;
      const len = Math.hypot(dx, dz);
      const steps = Math.max(2, Math.round(len / 4.2));
      const yaw = Math.atan2(dx, dz);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = xA + dx * t, pz = zA + dz * t;
        const py = gLocal(px, pz);
        m.box(0.08, fH + 0.2, 0.08, lx(px), py + fH * 0.5 - 0.05, lz(pz), fenceMetal, 0);
        if (i < steps) {
          const tMid = (i + 0.5) / steps;
          const mx = xA + dx * tMid, mz = zA + dz * tMid;
          const my = gLocal(mx, mz);
          const segLen = len / steps;
          // Top, mid & bottom galvanized chain-link rails
          m.box(0.055, 0.055, segLen, lx(mx), my + fH - 0.06, lz(mz), fenceMetal, 0, yaw);
          m.box(0.045, 0.045, segLen, lx(mx), my + fH * 0.52, lz(mz), fenceMetal, 0, yaw);
          m.box(0.045, 0.045, segLen, lx(mx), my + 0.16, lz(mz), fenceMetal, 0, yaw);
          // Slim vertical wire ribs giving crisp open chain-link readability
          for (const fOff of [-0.30, 0, 0.30]) {
            const vx = mx + (dx / len) * (fOff * segLen);
            const vz = mz + (dz / len) * (fOff * segLen);
            m.box(0.025, fH - 0.20, 0.025, lx(vx), my + fH * 0.5, lz(vz), '#b6bec6', 0);
          }
          // Occasional dark-green privacy construction mesh screen panels along the fence
          if (withGreenScreen && i % 3 === 1) {
            m.box(0.03, fH - 0.32, segLen - 0.16, lx(mx), my + fH * 0.5, lz(mz), fenceScreen, 0, yaw);
          }
        }
      }
    }
    addFenceRun(fx0, fz0, fx1, fz0, true);  // North Mitch Daniels Blvd fence
    addFenceRun(fx1, fz0, fx1, fz1, false); // East Krannert-side fence
    addFenceRun(fx1, fz1, fx0, fz1, false); // South fence
    addFenceRun(fx0, fz1, fx0, fz0, true);  // West Sheetz St fence

    // Green "Pepper Construction" site banner boards mounted cleanly on the north & west fences
    const nBanY = gLocal(171.5, fz0) + 1.32;
    m.box(6.55, 1.74, 0.08, lx(171.5), nBanY, lz(fz0 - 0.07), '#0a6c37', 0);
    signPlacements.push({
      x: 171.5,
      y: nBanY,
      z: fz0 - 0.13,
      w: 6.40,
      h: 1.62,
      angle: Math.PI, // Facing North (-Z) toward Mitch Daniels Blvd
      uv: [0.008, 0.012, 0.992, 0.488],
    });
    const wBanY = gLocal(fx0, 532.0) + 1.32;
    m.box(0.08, 1.64, 5.55, lx(fx0 - 0.07), wBanY, lz(532.0), '#0a6c37', 0);
    signPlacements.push({
      x: fx0 - 0.13,
      y: wBanY,
      z: 532.0,
      w: 5.40,
      h: 1.52,
      angle: -Math.PI / 2, // Facing West (-X) toward Sheetz St
      uv: [0.008, 0.012, 0.992, 0.488],
    });
  }

  // 8. ALTERNATING RED & WHITE JERSEY BARRIERS LINING MITCH DANIELS BLVD CURB
  {
    // Tapered precast Jersey barrier helper
    function addJerseyBarrier(wx, wz, yaw, isRed) {
      const gy = gLocal(wx, wz);
      const col = isRed ? barrierRed : barrierWhite;
      // Lower wide flared base
      m.box(2.24, 0.34, 0.58, lx(wx), gy + 0.14, lz(wz), col, 0, yaw);
      // Tapered upper wall stem
      m.box(2.22, 0.54, 0.28, lx(wx), gy + 0.56, lz(wz), col, 0, yaw);
      // Small reflective safety cap marker on top center
      m.box(0.24, 0.06, 0.12, lx(wx), gy + 0.86, lz(wz), isRed ? barrierWhite : '#f0b829', 0, yaw);
    }

    // 19 alternating red & white Jersey barriers lining Mitch Daniels Blvd (z=521.3, >=3.05m south of sidewalk!)
    const barZ = 521.3;
    const barCount = 19;
    for (let i = 0; i < barCount; i++) {
      const bx = 146.2 + i * 2.52;
      addJerseyBarrier(bx, barZ, 0, i % 2 === 0);
    }
    // 5 barriers wrapping the NW Sheetz St corner (x=144.95, >=3.0m east of sidewalk edge!)
    for (let i = 0; i < 5; i++) {
      const bz = 522.8 + i * 2.55;
      addJerseyBarrier(144.95, bz, Math.PI / 2, i % 2 === 1);
    }
  }
}

function buildKrannert(scene, b, material, world) {
  const m = landmarkBuilder(scene, b, material);
  const lx = (wx) => wx - b.x;
  const lz = (wz) => wz - b.z;
  const gLocal = (wx, wz) => (world ? world.ground(wx, wz) - b.y : 0);

  // Iconic 7-story Mid-Century Modern pale Indiana limestone monolithic slab:
  //   Floor 1: recessed reddish-brown granite plinth (y = base .. 3.75m)
  //   Floors 2-7: 6 uninterrupted upper stories of pale limestone piers separating
  //               tall continuous recessed vertical dark charcoal/bronze window slots (y = 4.25 .. 22.75m)
  //   Parapet: solid pale limestone roof parapet band (y = 22.75 .. 24.15m) + thin coping (24.30m)
  const base = -1.6;
  const plinthTop = 3.75;
  const slotsBot = 4.25;
  const slotsTop = 22.75;
  const parapetTop = 24.15;

  // Main 7-story slab bounds (matching exact OSM main rectangle x=215.3..275.6, z=526.25..548.15)
  const x0 = 215.3, x1 = 275.6;
  const z0 = 526.25, z1 = 548.15;
  const slabW = x1 - x0; // 60.3m
  const slabD = z1 - z0; // 21.9m
  const slabCx = (x0 + x1) * 0.5;
  const slabCz = (z0 + z1) * 0.5;

  // 1. Main 7-Story Monolithic Slab: recessed reddish-brown granite plinth + overhanging limestone slab
  const plinthH = plinthTop - base;
  const upperH = parapetTop - plinthTop;
  // Recessed 1st-floor reddish-brown granite plinth (set 0.30m inside the upper limestone slab!)
  m.box(slabW - 0.60, plinthH, slabD - 0.60, lx(slabCx), base + plinthH * 0.5, lz(slabCz), P.krannertPlinth, 0);
  // Crisp thin overhanging limestone soffit lip + 6-story monolithic pale limestone upper body
  m.box(slabW, 0.34, slabD, lx(slabCx), plinthTop + 0.17, lz(slabCz), P.krannertStoneAlt, 3);
  m.box(slabW, upperH - 0.34, slabD, lx(slabCx), plinthTop + 0.34 + (upperH - 0.34) * 0.5, lz(slabCz), P.krannertStone, 3);
  // Dark roof deck coping & set-back rooftop mechanical penthouse
  m.box(slabW + 0.16, 0.16, slabD + 0.16, lx(slabCx), parapetTop + 0.08, lz(slabCz), P.steelDark, 2);
  m.box(26.0, 1.15, 9.8, lx(246.0), parapetTop + 0.62, lz(537.5), P.krannertStoneAlt, 3);
  m.box(26.3, 0.12, 10.1, lx(246.0), parapetTop + 1.24, lz(537.5), P.steelDark, 2);

  // 2. Grant St (East) Solid Pale Limestone End Core (x = 275.4..279.35, z = 528.6..545.65)
  //    Receives the existing Rawls-Krannert skywalk cleanly at e13 (x=279.35, z=540.0..545.6, y=5.45..10.60m)!
  {
    const ex0 = 275.35, ex1 = 279.35;
    const ez0 = 528.6, ez1 = 545.65;
    const ew = ex1 - ex0, ed = ez1 - ez0;
    const ecx = (ex0 + ex1) * 0.5, ecz = (ez0 + ez1) * 0.5;
    // Recessed reddish-brown granite ground plinth on east core
    m.box(ew - 0.20, plinthH, ed - 0.40, lx(ecx - 0.10), base + plinthH * 0.5, lz(ecz), P.krannertPlinth, 0);
    // Solid monumental 7-story pale limestone end wall facing Rawls Hall & Grant St
    m.box(ew, upperH, ed, lx(ecx), plinthTop + upperH * 0.5, lz(ecz), P.krannertStone, 3);
    m.box(ew + 0.14, 0.16, ed + 0.14, lx(ecx), parapetTop + 0.08, lz(ecz), P.steelDark, 2);
    // Clean subtle horizontal limestone reveals framing the skywalk entry (y = 5.32 & 10.78; middle stays 100% flush!)
    const dockWall = wallFrame(m, lx(279.35), lz(542.8), 1, 0);
    dockWall.box(5.6, 0.20, 0.16, 0, 5.32, 0.06, P.krannertStoneAlt, 3);
    dockWall.box(5.6, 0.20, 0.16, 0, 10.78, 0.06, P.krannertStoneAlt, 3);
    // Secondary Grant St entrance vestibule projection (e15: x = 279.25..280.80, z = 534.3..540.0)
    const gEntry = gLocal(281.2, 537.15);
    const entCx = 280.02, entCz = 537.15;
    m.box(1.56, plinthH, 5.70, lx(entCx), base + plinthH * 0.5, lz(entCz), P.krannertPlinth, 0);
    m.box(1.56, upperH, 5.70, lx(entCx), plinthTop + upperH * 0.5, lz(entCz), P.krannertStone, 3);
    m.box(1.68, 0.16, 5.82, lx(entCx), parapetTop + 0.08, lz(entCz), P.steelDark, 2);
    // Grant St recessed glass vestibule doors, cantilevered flat canopy & entry steps (x = 280.8..282.5)
    const grantDoor = wallFrame(m, lx(280.80), lz(entCz), 1, 0);
    const doorTop = gEntry + 3.45;
    const doorH = Math.max(2.6, doorTop - (gEntry + 0.30));
    grantDoor.quad(4.74, doorH + 0.16, 0, gEntry + 0.30 + doorH * 0.5, 0.035, P.krannertStoneAlt, 0);
    grantDoor.quad(4.5, doorH, 0, gEntry + 0.30 + doorH * 0.5, 0.06, P.glassWarmB, 5);
    grantDoor.quad(4.5, 0.09, 0, gEntry + 0.30 + doorH * 0.72, 0.085, P.krannertBronze, 0);
    for (const mu of [-2.22, -1.1, 0, 1.1, 2.22]) {
      grantDoor.quad(0.08, doorH, mu, gEntry + 0.30 + doorH * 0.5, 0.085, P.krannertBronze, 0);
    }
    // Flat cantilevered reddish-brown granite / dark-bronze Grant St canopy
    grantDoor.box(6.1, 0.38, 2.25, 0, doorTop + 0.24, 1.12, P.krannertPlinth, 0);
    grantDoor.box(6.2, 0.08, 2.32, 0, doorTop + 0.46, 1.14, P.krannertPlinthDeep, 0);
    grantDoor.box(4.8, 0.05, 1.55, 0, doorTop + 0.03, 1.10, P.glassWarmB, 5);
    // Grounded limestone landing & 3 crisp Grant St steps aligning with OSM steps (x=280.8..282.5)
    const landH = Math.max(0.65, (gEntry + 0.34) - base);
    grantDoor.box(5.4, landH, 1.05, 0, gEntry + 0.34 - landH * 0.5, 0.52, P.krannertStoneAlt, 3);
    for (let s = 0; s < 3; s++) {
      const sy = gEntry + 0.24 - s * 0.11;
      const sh = Math.max(0.35, sy - (gEntry - 0.5));
      grantDoor.box(4.8, sh, 0.34, 0, sy - sh * 0.5, 1.22 + s * 0.34, P.krannertStone, 3);
    }
  }

  // 3. South Krannert Auditorium Wing (x = 204.5..246.3, z = 548.0..568.2)
  //    Authentic 3-story Mid-Century Modern wing stepping cleanly behind the 7-story slab!
  {
    const audTop = 12.80;
    const audUpperH = audTop - plinthTop;
    // Main south auditorium block (x = 215.6..246.3, z = 548.0..566.8)
    m.box(30.3, plinthH, 18.4, lx(230.95), base + plinthH * 0.5, lz(557.4), P.krannertPlinth, 0);
    m.box(30.7, audUpperH, 18.8, lx(230.95), plinthTop + audUpperH * 0.5, lz(557.4), P.krannertStone, 3);
    m.box(30.9, 0.16, 19.0, lx(230.95), audTop + 0.08, lz(557.4), P.steelDark, 2);
    // SW return wing (x = 204.5..215.9, z = 551.9..564.3)
    m.box(11.1, plinthH, 12.1, lx(210.2), base + plinthH * 0.5, lz(558.1), P.krannertPlinth, 0);
    m.box(11.4, audUpperH, 12.4, lx(210.2), plinthTop + audUpperH * 0.5, lz(558.1), P.krannertStone, 3);
    m.box(11.6, 0.16, 12.6, lx(210.2), audTop + 0.08, lz(558.1), P.steelDark, 2);
  }

  // Helper: Krannert's unmistakable Mid-Century Modern vertical limestone piers & continuous
  //         6-story recessed dark charcoal/bronze window slots!
  function addVerticalSlotWall(wall, spanW, slotCount, yBot, yTop, seed, opts = {}) {
    const {
      cornerPad = 2.45,
      floors = 6,
      withParapet = true,
      withSill = true,
    } = opts;
    const innerSpan = spanW - cornerPad * 2;
    const pitch = innerSpan / slotCount;
    const slotW = Math.min(1.56, pitch * 0.40);
    const pierW = Math.max(0.95, pitch - slotW);
    const fullH = yTop - yBot;
    const midY = (yBot + yTop) * 0.5;
    const floorH = fullH / floors;

    // Projecting vertical pale Indiana limestone piers framing the recessed slots with true 3D shadow depth!
    for (let pi = 0; pi <= slotCount; pi++) {
      const pu = -innerSpan * 0.5 + pi * pitch;
      const pw = (pi === 0 || pi === slotCount) ? cornerPad : pierW;
      const pCenter = (pi === 0) ? (-spanW * 0.5 + cornerPad * 0.5)
        : (pi === slotCount) ? (spanW * 0.5 - cornerPad * 0.5)
        : pu;
      wall.box(pw, fullH + 0.12, 0.34, pCenter, midY, 0.16, P.krannertStone, 3);
    }
    // Projecting upper limestone parapet band & lower sill beam flush with the pier faces
    if (withParapet) {
      wall.box(spanW, parapetTop - yTop + 0.04, 0.34, 0, yTop + (parapetTop - yTop) * 0.5, 0.16, P.krannertStone, 3);
    }
    if (withSill) {
      wall.box(spanW, yBot - plinthTop, 0.34, 0, plinthTop + (yBot - plinthTop) * 0.5, 0.16, P.krannertStone, 3);
    }

    // Tall continuous recessed vertical dark charcoal/bronze window slots
    for (let si = 0; si < slotCount; si++) {
      const su = -innerSpan * 0.5 + (si + 0.5) * pitch;
      // Continuous recessed dark bronze/charcoal vertical slot backing (2 tris!)
      wall.quad(slotW + 0.10, fullH, su, midY, 0.04, P.krannertSlotDark, 6);
      // Stacked story window panes with crisp dark bronze floor spandrel bands (organic dusk glow!)
      for (let f = 0; f < floors; f++) {
        const fy = yBot + (f + 0.5) * floorH;
        const warm = (seed * 7 + si * 5 + f * 3) % 10 < 4;
        if (warm) {
          wall.quad(slotW - 0.10, floorH * 0.64, su, fy + 0.08, 0.065, P.glassWarmSoft, 5);
        }
        // Subtle horizontal dark bronze floor spandrel divider
        if (f > 0) {
          wall.quad(slotW + 0.04, 0.56, su, yBot + f * floorH, 0.08, P.krannertBronze, 0);
        }
      }
    }
  }

  // Helper: Ground-floor wide dark-framed window bands set into the recessed reddish-brown granite plinth
  function addPlinthWindowBand(wall, uStart, uEnd, count, plinthOffset = -0.28) {
    const span = uEnd - uStart;
    const pitch = span / count;
    const winW = pitch - 0.36;
    for (let i = 0; i < count; i++) {
      const u = uStart + (i + 0.5) * pitch;
      const warm = i % 3 === 1;
      // Crisp pale aluminum outer frame + recessed dark/warm window pane
      wall.quad(winW + 0.14, 2.18, u, 2.02, plinthOffset + 0.03, P.krannertStoneAlt, 0);
      wall.quad(winW, 2.04, u, 2.02, plinthOffset + 0.055, warm ? P.glassWarmSoft : P.krannertSlotDark, warm ? 5 : 6);
    }
  }

  // 4. NORTH STATE ST FLAGSHIP FACADE (z = 526.25, x = 215.3..275.6, full 60.3m span!)
  //    +u runs WEST (from x=275.6 at u=-30.15 to x=215.3 at u=+30.15)
  {
    const northWall = wallFrame(m, lx(slabCx), lz(z0), 0, -1);
    // Iconic 14 tall continuous recessed vertical dark charcoal/bronze window slots!
    addVerticalSlotWall(northWall, slabW, 14, slotsBot, slotsTop, 1, { cornerPad: 2.65, floors: 6 });
    // Ground-floor wide dark-framed window bands flanking the central portico entrance:
    addPlinthWindowBand(northWall, -28.5, -9.2, 7, -0.28);
    addPlinthWindowBand(northWall, 8.8, 28.6, 8, -0.28);
  }

  // 5. STATE ST (NORTH) CANTILEVERED REDDISH-BROWN GRANITE PORTICO CANOPY (x = 237.2..254.2, z = 520.3..526.35)
  {
    const px0 = 237.2, px1 = 254.2;
    const pz0 = 520.3, pz1 = 526.35;
    const pw = px1 - px0; // 17.0m
    const pd = pz1 - pz0; // 6.05m
    const pcx = (px0 + px1) * 0.5; // 245.7
    const pcz = (pz0 + pz1) * 0.5; // 523.32
    const gPortico = gLocal(pcx, pz0);
    // Grounded pale limestone/concrete entry apron flush with State St sidewalk
    const apronH = Math.max(0.45, (gPortico + 0.16) - base);
    m.box(pw + 0.4, apronH, pd + 0.2, lx(pcx), gPortico + 0.16 - apronH * 0.5, lz(pcz), P.krannertStoneAlt, 4);
    // Flat cantilevered reddish-brown granite portico canopy slab (y = 3.25..3.80m)
    m.box(pw, 0.54, pd, lx(pcx), 3.54, lz(pcz), P.krannertPlinth, 0);
    m.box(pw + 0.12, 0.08, pd + 0.12, lx(pcx), 3.84, lz(pcz), P.krannertPlinthDeep, 0);
    // Recessed warm soffit downlight panels glowing under the portico canopy at dusk
    m.box(pw - 2.6, 0.04, 1.8, lx(pcx), 3.25, lz(pcz), P.glassWarmB, 5);
    // 4 crisp square reddish-brown granite support piers along the front edge (exact photo match!)
    const pierH = 3.32 - (gPortico + 0.14);
    for (const pierX of [238.2, 243.1, 248.3, 253.2]) {
      m.box(0.56, pierH, 0.56, lx(pierX), gPortico + 0.14 + pierH * 0.5, lz(pz0 + 0.52), P.krannertPlinth, 0);
    }
    // Recessed glazed entrance vestibule doors flanked by light-gray fluted lobby walls (z = 526.0)
    const entryFace = wallFrame(m, lx(pcx), lz(526.05), 0, -1);
    entryFace.quad(4.6, 3.05, 0, gPortico + 1.68, 0.06, P.glassWarmB, 5);
    for (const mu of [-2.25, -1.1, 0, 1.1, 2.25]) {
      entryFace.quad(0.08, 3.05, mu, gPortico + 1.68, 0.09, P.krannertBronze, 0);
    }
    // Flanking light-gray fluted wall panels inside the portico (visible in Krannert photo!)
    for (const side of [-1, 1]) {
      entryFace.quad(4.4, 3.05, side * 4.85, gPortico + 1.68, 0.04, '#a6a197', 3);
      for (let ri = -2; ri <= 2; ri++) {
        entryFace.quad(0.08, 3.0, side * 4.85 + ri * 0.78, gPortico + 1.68, 0.07, '#757068', 0);
      }
    }
  }

  // 6. WEST FACADE (x = 215.3, z = 526.25..548.15, 21.9m) & SOUTH SLAB FACADE (z = 548.15)
  {
    const westWall = wallFrame(m, lx(x0), lz(slabCz), -1, 0);
    addVerticalSlotWall(westWall, slabD, 5, slotsBot, slotsTop, 3, { cornerPad: 2.35, floors: 6 });
    addPlinthWindowBand(westWall, -9.2, 9.2, 6, -0.28);

    const southWall = wallFrame(m, lx(slabCx), lz(z1), 0, 1);
    addVerticalSlotWall(southWall, slabW, 13, 13.0, slotsTop, 5, { cornerPad: 2.65, floors: 3, withParapet: true, withSill: false });
    // Lower stories (y = 4.25..13.0) on exposed east half of south facade (x = 246.3..275.6)
    const southEastWall = wallFrame(m, lx(260.95), lz(z1), 0, 1);
    addVerticalSlotWall(southEastWall, 29.3, 6, slotsBot, 13.0, 7, { cornerPad: 2.05, floors: 3, withParapet: false, withSill: true });
    addPlinthWindowBand(southEastWall, -12.5, 12.5, 6, -0.28);
  }

  // 7. South Auditorium Wing subtle vertical limestone piers & recessed windows
  {
    const audSouth = wallFrame(m, lx(230.95), lz(566.8), 0, 1);
    for (let i = 0; i < 6; i++) {
      const u = -12.5 + i * 5.0;
      audSouth.quad(1.6, 6.8, u, 8.2, 0.06, i % 2 === 0 ? P.krannertSlotDark : P.glassWarmSoft, i % 2 === 0 ? 6 : 5);
    }
    const audWest = wallFrame(m, lx(204.5), lz(558.1), -1, 0);
    for (let i = 0; i < 3; i++) {
      const u = -3.8 + i * 3.8;
      audWest.quad(1.4, 6.8, u, 8.2, 0.06, P.krannertSlotDark, 6);
    }
  }

  const signPlacements = [
    // State St (North) solid pale limestone parapet frieze sign
    { x: slabCx, y: 23.48, z: z0 - 0.38, w: 12.8, h: 0.78, angle: Math.PI, uv: [0.005, 0.505, 0.995, 0.995] },
    // Grant St (East) solid limestone frieze sign & eye-level sign above secondary Grant St entrance canopy
    { x: 280.86, y: 23.48, z: 537.15, w: 5.2, h: 0.68, angle: Math.PI / 2, uv: [0.005, 0.505, 0.995, 0.995] },
    { x: 280.86, y: 5.05, z: 537.15, w: 5.1, h: 0.52, angle: Math.PI / 2, uv: [0.005, 0.505, 0.995, 0.995] },
  ];

  // Preserve under-construction Roland G. Parrish Hall (New Mitch Daniels School of Business)
  // directly merged into Krannert's single mesh & signage atlas (+0 new draw calls everywhere!)
  addParrishHallConstruction(m, b, world, signPlacements);

  const model = m.finish('Krannert Building (Mitch Daniels School of Business)');
  freezeGroup(model);

  buildSignMesh(
    scene,
    b,
    'Krannert Mitch Daniels School of Business signage',
    {
      width: 1024,
      height: 256,
      roughness: 0.74,
      metalness: 0.06,
      draw(ctx, w, h) {
        const half = h * 0.5;
        // Top band (v 0.5..1.0): Krannert pale Indiana limestone frieze signage
        ctx.fillStyle = '#d9d2c2';
        ctx.fillRect(0, 0, w, half);
        ctx.strokeStyle = '#a89f8e';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, w - 16, half - 16);
        ctx.fillStyle = '#2a2826';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 34px Georgia, serif';
        ctx.fillText('KRANNERT SCHOOL OF MANAGEMENT', w * 0.5, half * 0.42, w - 56);
        ctx.fillStyle = '#5e403a';
        ctx.font = '600 20px system-ui, sans-serif';
        ctx.fillText('MITCH DANIELS SCHOOL OF BUSINESS · PURDUE UNIVERSITY', w * 0.5, half * 0.76, w - 56);

        // Bottom band (v 0.0..0.5): Green "Pepper Construction" site banner sign
        ctx.fillStyle = '#0b6d38';
        ctx.fillRect(0, half, w, half);
        ctx.strokeStyle = '#eef5ef';
        ctx.lineWidth = 7;
        ctx.strokeRect(10, half + 10, w - 20, half - 20);
        // Subtle crisp Pepper emblem stripe on left
        ctx.fillStyle = '#158a4a';
        ctx.fillRect(14, half + 14, 108, half - 28);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 54px system-ui, -apple-system, sans-serif';
        ctx.fillText('P', 68, half + half * 0.52);
        // Main Pepper Construction wordmark
        ctx.font = '900 52px system-ui, -apple-system, sans-serif';
        ctx.fillText('PEPPER CONSTRUCTION', w * 0.54, half + half * 0.39, w - 180);
        ctx.fillStyle = '#d7f2df';
        ctx.font = '700 22px system-ui, -apple-system, sans-serif';
        ctx.fillText('NEW MITCH DANIELS SCHOOL OF BUSINESS · ROLAND G. PARRISH HALL', w * 0.54, half + half * 0.76, w - 180);
      },
    },
    signPlacements,
  );
}

// ============================================================================
// 4. CARY QUADRANGLE SOUTH (CQS) (75498144) — 1928 Collegiate Tudor Gothic
//    Iconic crenellated central gatehouse tower, steep slate roofs, oriel bays
// ============================================================================
function buildCarySouth(scene, b, material, world) {
  const m = landmarkBuilder(scene, b, material);
  const wallTop = 12.6;
  const roofRise = 4.65; // main slate roof ridges ~17.25m; central tower peaks at 22.0m!
  const base = -1.8;
  const gLocal = (wx, wz) => (world ? world.ground(wx, wz) - b.y : 0);

  // Reusable Collegiate Tudor elevated limestone entrance stair + optional ADA ramp builder
  // Batched straight into Cary South's single mesh (+0 extra draw calls) across all 5 Cary halls.
  function addCaryEntrance(wx, wz, nx, nz, opts = {}) {
    const {
      width = 3.2,
      rise = 0.96,
      steps = 5,
      padD = 1.65,
      portal = true,
      rampSide = 0, // -1 = left (-u), +1 = right (+u), 0 = none
      rampLen = 7.4,
      stepRun = 0.36,
    } = opts;
    const face = wallFrame(m, wx - b.x, wz - b.z, nx, nz);
    const ux = nz, uz = -nx;
    const gAt = (u, out) => gLocal(wx + u * ux + out * nx, wz + u * uz + out * nz);
    const gOut = gAt(0, padD + steps * stepRun + 0.35);
    const gWall = gAt(0, 0.25);
    const gMin = Math.min(gOut, gWall);
    const topY = Math.max(gOut, gWall) + rise;

    // Raised Tudor limestone stoop / landing pad with deep grounded foundation skirt
    const padW = width + 0.9;
    const padSkirt = Math.max(0.95, topY - (gMin - 0.85));
    face.box(padW, padSkirt, padD, 0, topY - padSkirt * 0.5, padD * 0.5, P.stoneMid, 3);
    face.box(padW + 0.14, 0.14, padD + 0.12, 0, topY - 0.05, padD * 0.5, P.stoneLight, 3);

    // Optional Collegiate Tudor pointed limestone doorway surround + warm oak/glass double doors
    if (portal) {
      const pW = Math.min(width + 1.0, 4.4);
      const dW = Math.min(width - 0.55, 2.35);
      const dH = 2.45;
      face.box(pW, dH + 1.15, 0.44, 0, topY + (dH + 1.15) * 0.5, 0.20, P.stoneLight, 3);
      face.box(pW + 0.36, 0.22, 0.58, 0, topY + dH + 1.22, 0.26, P.stoneLight, 3);
      face.quad(dW, dH, 0, topY + dH * 0.5 + 0.04, 0.44, P.glassWarmA, 5);
      face.quad(0.09, dH, 0, topY + dH * 0.5 + 0.04, 0.46, P.bronzeDark, 0);
      face.quad(dW, 0.09, 0, topY + 1.98, 0.46, P.bronzeDark, 0);
      face.quad(dW, 0.24, 0, topY + 0.14, 0.46, P.bronzeDark, 0);
    }

    // 5-to-6 wide Indiana-limestone stair treads descending cleanly to exterior grade
    const totalDrop = Math.max(0.32, topY - gOut);
    for (let s = 0; s < steps; s++) {
      const frac = (s + 1) / (steps + 1);
      const sy = topY - frac * totalDrop;
      const out = padD + (s + 0.5) * stepRun;
      const sh = Math.max(0.36, sy - (gMin - 0.72));
      face.box(width, sh, stepRun + 0.04, 0, sy - sh * 0.5, out, P.stoneLight, 3);
    }

    // Stepped Indiana-limestone cheek walls + dark wrought-iron pipe handrails flanking the stairs
    const stairRun = steps * stepRun;
    const cheekOut = padD + stairRun * 0.5;
    const cheekBot = gMin - 0.65;
    const cheekTop = topY + 0.42;
    const cheekH = Math.max(0.7, cheekTop - cheekBot);
    for (const side of [-1, 1]) {
      const cu = side * (width * 0.5 + 0.24);
      // Lower stepped limestone cheek wall
      face.box(0.38, cheekH * 0.55, stairRun + 0.32, cu, cheekBot + cheekH * 0.275, cheekOut, P.stoneMid, 3);
      // Upper landing cheek pier
      face.box(0.44, cheekH * 0.82, 0.52, cu, cheekBot + cheekH * 0.41, padD - 0.12, P.stoneLight, 3);
      // Dark bronze wrought-iron handrail posts + sloped rail bar
      const railU = side * (width * 0.5 - 0.06);
      face.box(0.06, 0.92, 0.06, railU, topY + 0.46, padD - 0.08, P.bronzeDark, 0);
      face.box(0.06, 0.92, 0.06, railU, gOut + 0.46, padD + stairRun - 0.10, P.bronzeDark, 0);
      const railLen = Math.hypot(stairRun, totalDrop);
      const railPitch = Math.atan2(totalDrop, stairRun);
      const rg = new T.BoxGeometry(0.065, 0.055, railLen);
      rg.rotateX(railPitch);
      rg.rotateY(face.angle);
      const rMidOut = padD + stairRun * 0.5 - 0.08;
      const rMidY = (topY + gOut) * 0.5 + 0.90;
      rg.translate(
        (wx - b.x) + railU * ux + rMidOut * nx,
        rMidY,
        (wz - b.z) + railU * uz + rMidOut * nz
      );
      m.add(rg, P.bronzeDark, 0);
    }

    // Optional ADA accessible concrete/limestone ramp running parallel along building facade
    if (rampSide !== 0) {
      const rampW = 1.48;
      const rampOut = padD * 0.52;
      const uStart = rampSide * (padW * 0.5);
      const uEnd = uStart + rampSide * rampLen;
      const gRampEnd = gAt(uEnd, rampOut);
      const rampDrop = Math.max(0.35, topY - gRampEnd);
      const segs = 6;
      const segLen = rampLen / segs;
      for (let i = 0; i < segs; i++) {
        const t = (i + 0.5) / segs;
        const uSeg = uStart + rampSide * (t * rampLen);
        const ySeg = topY - t * rampDrop;
        const hSeg = Math.max(0.38, ySeg - (gMin - 0.72));
        face.box(segLen + 0.08, hSeg, rampW, uSeg, ySeg - hSeg * 0.5, rampOut, P.stoneMid, 3);
        face.box(segLen + 0.08, 0.10, rampW + 0.06, uSeg, ySeg - 0.03, rampOut, P.stoneLight, 3);
      }
      // Outer continuous dark-bronze ADA handrail along the ramp edge
      const railOut = rampOut + rampW * 0.5 - 0.06;
      for (let pi = 0; pi <= 3; pi++) {
        const pf = pi / 3;
        const pu = uStart + rampSide * (pf * rampLen);
        const py = topY - pf * rampDrop;
        face.box(0.055, 0.92, 0.055, pu, py + 0.46, railOut, P.bronzeDark, 0);
      }
      const rDiag = Math.hypot(rampLen, rampDrop);
      const rSlope = Math.atan2(rampDrop, rampLen) * -rampSide;
      for (const railH of [0.88, 0.50]) {
        const rg = new T.BoxGeometry(rDiag, 0.055, 0.055);
        rg.rotateZ(rSlope);
        rg.rotateY(face.angle);
        const uMid = (uStart + uEnd) * 0.5;
        const yMid = (topY + gRampEnd) * 0.5 + railH;
        rg.translate(
          (wx - b.x) + uMid * ux + railOut * nx,
          yMid,
          (wz - b.z) + uMid * uz + railOut * nz
        );
        m.add(rg, P.bronzeDark, 0);
      }
    }
  }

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

  // --- CARY QUADRANGLE TUDOR LIMESTONE ENTRANCE STOOPS, STAIRS & ADA RAMPS ---
  // Only placed flush against real OSM building walls (dist <= 0.05m); freestanding courtyard
  // steps ways are intentionally excluded so no detached portals or walls block walkways.
  // 1) Cary South (75498144) — central gatehouse stoops & wall-mounted wing portals
  addCaryEntrance(-352.65, -374.1, 0, 1, { width: 5.0, rise: 0.42, steps: 3, padD: 1.55, portal: false });
  addCaryEntrance(-352.65, -389.9, 0, -1, { width: 5.0, rise: 0.42, steps: 3, padD: 1.55, portal: false });
  // West & East South Wing main W Stadium Ave portals (exact OSM entrances!) with stairs + ADA ramps
  addCaryEntrance(-398.0, -347.5, -0.02, 1.0, { width: 3.4, rise: 0.62, steps: 4, padD: 1.65, portal: true, rampSide: -1, rampLen: 7.4 });
  addCaryEntrance(-309.5, -345.1, -0.03, 1.0, { width: 3.4, rise: 0.62, steps: 4, padD: 1.65, portal: true, rampSide: 1, rampLen: 7.4 });
  // Cary South East/West end & inner-courtyard wall entrances
  addCaryEntrance(-438.5, -354.9, -1.0, -0.02, { width: 2.8, rise: 0.58, steps: 4, padD: 1.45, portal: true });
  addCaryEntrance(-430.3, -361.3, 0.02, -1.0, { width: 2.8, rise: 0.58, steps: 4, padD: 1.45, portal: true, rampSide: 1, rampLen: 6.8 });
  addCaryEntrance(-268.9, -351.2, 1.0, 0.02, { width: 2.8, rise: 0.58, steps: 4, padD: 1.45, portal: true });

  // 2) Cary East (75498145), West (75498147), Northeast (75498142) & Northwest (75498148)
  //    Tudor limestone portals, staircases, cheek walls, handrails & ADA ramps at every OSM entrance!
  // Cary East (75498145)
  addCaryEntrance(-268.8, -376.8, 0, 1, { width: 2.8, rise: 0.56, steps: 4, padD: 1.40, portal: true });
  addCaryEntrance(-275.9, -407.4, -1, 0, { width: 3.2, rise: 0.60, steps: 4, padD: 1.55, portal: true, rampSide: 1, rampLen: 7.0 });
  addCaryEntrance(-262.6, -417.5, 1, 0, { width: 3.4, rise: 0.62, steps: 4, padD: 1.60, portal: true });
  addCaryEntrance(-269.5, -458.6, 0, -1, { width: 2.8, rise: 0.56, steps: 4, padD: 1.40, portal: true });
  // Cary West (75498147)
  addCaryEntrance(-431.4, -430.2, 1, 0, { width: 3.2, rise: 0.60, steps: 4, padD: 1.55, portal: true, rampSide: -1, rampLen: 7.0 });
  addCaryEntrance(-444.9, -421.5, -1, 0, { width: 3.4, rise: 0.62, steps: 4, padD: 1.60, portal: true });
  addCaryEntrance(-438.4, -463.5, 0, -1, { width: 2.8, rise: 0.56, steps: 4, padD: 1.40, portal: true });
  // Cary Northeast (75498142)
  addCaryEntrance(-327.9, -448.6, -0.03, 1.0, { width: 3.2, rise: 0.60, steps: 4, padD: 1.55, portal: true, rampSide: -1, rampLen: 6.6 });
  addCaryEntrance(-288.2, -447.6, -0.03, 1.0, { width: 2.8, rise: 0.56, steps: 4, padD: 1.40, portal: true });
  addCaryEntrance(-317.0, -461.6, 0.03, -1.0, { width: 3.4, rise: 0.62, steps: 4, padD: 1.60, portal: true });
  addCaryEntrance(-348.6, -455.8, -1.0, -0.03, { width: 2.8, rise: 0.56, steps: 4, padD: 1.35, portal: true });
  // Cary Northwest (75498148)
  addCaryEntrance(-380.0, -449.9, -0.02, 1.0, { width: 3.2, rise: 0.60, steps: 4, padD: 1.55, portal: true, rampSide: -1, rampLen: 7.0 });
  addCaryEntrance(-422.1, -450.9, -0.02, 1.0, { width: 2.8, rise: 0.56, steps: 4, padD: 1.40, portal: true });
  addCaryEntrance(-390.9, -463.6, 0.02, -1.0, { width: 3.4, rise: 0.62, steps: 4, padD: 1.60, portal: true });
  addCaryEntrance(-358.4, -456.0, 1.0, 0.02, { width: 2.8, rise: 0.56, steps: 4, padD: 1.35, portal: true });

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
function buildWindsorHalls(scene, b, material, world) {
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

  // Classical Collegiate Georgian limestone pedimented entry portico with exact terrain-grounded steps,
  // dark-bronze double doors, fanlight transom, brushed hardware & warm flanking brass lanterns.
  function addGeorgianPortico(wall, u, wx, wz, nx, nz) {
    const gWall = world ? world.ground(wx + nx * 0.25, wz + nz * 0.25) - b.y : 0;
    const gOut = world ? world.ground(wx + nx * 1.95, wz + nz * 1.95) - b.y : 0;
    const gMin = Math.min(gWall, gOut);
    const doorY = Math.max(gWall, gOut) + 0.06;
    const topY = doorY + 4.35;

    // Grounded stone threshold landing + foundation skirt & adaptive front steps
    const skirt = Math.max(0.65, doorY - (gMin - 0.75));
    wall.box(5.0, skirt, 1.85, u, doorY - skirt * 0.5, 0.92, P.stoneMid, 3);
    wall.box(2.8, 0.035, 0.80, u, doorY + 0.015, 0.92, '#25282c', 0);
    const drop = doorY - gOut;
    if (drop > 0.18 && drop < 1.5) {
      const steps = Math.min(3, Math.max(1, Math.round(drop / 0.17)));
      for (let s = 0; s < steps; s++) {
        const sy = doorY - ((s + 1) / (steps + 1)) * drop;
        const sh = Math.max(0.30, sy - (gMin - 0.65));
        wall.box(4.6, sh, 0.42, u, sy - sh * 0.5, 1.85 + 0.21 + s * 0.40, P.stoneLight, 3);
      }
    }

    // Flanking limestone pilasters, projecting canopy cornice & classical triangular pediment
    wall.box(4.9, 4.25, 0.52, u, doorY + 2.12, 0.24, P.stoneLight, 3);
    for (const sx of [-1.92, 1.92]) {
      wall.box(0.54, 4.25, 0.82, u + sx, doorY + 2.12, 0.40, P.creamTrim, 3);
      // Warm flanking colonial brass entrance lanterns
      wall.box(0.16, 0.36, 0.18, u + sx, doorY + 2.30, 0.86, '#282b30', 0);
      wall.quad(0.11, 0.22, u + sx, doorY + 2.30, 0.96, '#ffe2a6', 5);
    }
    wall.box(5.4, 0.36, 1.48, u, topY - 0.12, 0.72, P.stoneLight, 3);
    wall.extrude([[-2.7, 0], [2.7, 0], [0, 1.25]], 1.42, u, topY + 0.06, 0.02, P.stoneLight, 3);
    wall.box(3.4, 0.05, 0.85, u, topY - 0.32, 0.92, P.glassWarmB, 5);

    // Recessed Georgian double glass doors, transom bar, kickplate & twin brushed pull handles
    wall.quad(2.55, 2.95, u, doorY + 1.50, 0.54, P.glassWarmB, 5);
    wall.quad(0.085, 2.95, u, doorY + 1.50, 0.57, '#282b30', 0);
    wall.quad(2.55, 0.09, u, doorY + 2.26, 0.57, '#282b30', 0);
    wall.quad(2.55, 0.28, u, doorY + 0.14, 0.57, '#282b30', 0);
    for (const s of [-1, 1]) {
      wall.quad(0.05, 0.50, u + s * 0.16, doorY + 1.12, 0.59, P.creamTrim, 3);
    }
  }

  // Exact real-world Windsor Halls primary OSM entrances (3rd St North, Courtyards, West Wood Hall & Russell St)
  const windsorPortals = [
    { x: -586.70, z: 157.55, nx: 0.0, nz: -1.0, sign: true },   // 3rd St Mall main north portal!
    { x: -586.80, z: 171.15, nx: 0.0, nz: 1.0 },                // North inner courtyard
    { x: -586.55, z: 229.50, nx: 0.0, nz: -1.0 },               // South inner courtyard
    { x: -586.60, z: 242.65, nx: 0.0, nz: 1.0 },                // South lawn facing Shealy
    { x: -663.85, z: 252.90, nx: -1.0, nz: 0.0 },               // West Wood Hall street portal
    { x: -557.10, z: 188.75, nx: 0.72, nz: 0.69 },              // NE Russell St / Warren wing
    { x: -556.70, z: 211.50, nx: 0.71, nz: -0.71 },             // SE Russell St / Vawter wing
  ];

  visitEdges(m, b, 5.5, (wall, e) => {
    const { span } = e;

    // Bedford limestone plinth cap, Georgian belt course & dentiled cornice
    wall.box(span + 0.14, 0.20, 0.26, 0, 1.72, 0.08, P.stoneLight, 3);
    wall.box(span + 0.14, 0.16, 0.22, 0, 5.08, 0.06, P.stoneMid, 3);
    wall.box(span + 0.22, 0.30, 0.40, 0, wallTop - 0.10, 0.15, P.creamTrim, 3);
    wall.box(span + 0.28, 0.14, 0.46, 0, wallTop + 0.10, 0.18, P.slateMid, 2);

    // Check if any real portal sits near this edge so ground windows clear it cleanly
    const hasPortico = windsorPortals.some((p) => Math.hypot(p.x - e.mx, p.z - e.mz) < 4.5);

    // Rhythmic multi-pane Georgian dorm windows across 3 stories
    const bayStep = span >= 18 ? 5.2 : 4.8;
    const bays = Math.floor((span - 1.8) / bayStep);
    if (bays >= 1) {
      const pitch = (span - 1.6) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const hash = (e.i * 9 + bi * 5) % 11;
        const skipGround = hasPortico && Math.abs(u) < 3.2;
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

  // Place all 7 grounded Collegiate Georgian entrance porticos at true Windsor OSM doorway locations!
  for (const p of windsorPortals) {
    const len = Math.hypot(p.nx, p.nz) || 1;
    const wf = wallFrame(m, p.x - b.x, p.z - b.z, p.nx / len, p.nz / len);
    addGeorgianPortico(wf, 0, p.x, p.z, p.nx / len, p.nz / len);
  }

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
    build(scene, b, finishMaterial, world);
  }
}
