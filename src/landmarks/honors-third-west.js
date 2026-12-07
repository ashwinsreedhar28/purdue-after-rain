import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// HONORS COLLEGE & RESIDENCES (NORTH + SOUTH) & 3RD AND WEST
// ============================================================================
// Bespoke Purdue landmarks replacing 3 procedural dormitory extrusions:
//  1. Honors College & Residences North (OSM 470285119, 6 stories, 21.6m)
//     2016 CSO/Hanbury LEED Gold Purdue Collegiate Gothic residence & academic
//     hall at 1101 Third St. & N. Russell St., with bright Indiana-limestone
//     1st-floor academic podium, double-height glazed Honors Commons storefronts,
//     vertical limestone pier bays, steep dark-slate pitched roof with dormers &
//     brick chimneys, bronze/limestone entry canopies, and inner U-courtyard
//     circular Indiana-limestone fire-pit patio + 2nd St courtyard terraces.
//  2. Honors College & Residences South (OSM 518434567, 6 stories, 21.6m)
//     Matching Collegiate Gothic south wing across 2nd St with matching brick
//     and Indiana-limestone academic podium, dormers, and landscaped terraces.
//  3. 3rd and West (OSM 1324500897, 5 stories, 18.2m, opened Aug 2025)
//     Contemporary Purdue Discovery Park District student apartments at 1401
//     Third St. & McCutcheon/McCormick with alternating warm Purdue brick,
//     matte-charcoal architectural panels, and bright cream precast bands,
//     projecting dark-steel balconies, double-height Third St leasing lobby &
//     24/7 fitness/study lounge, matte-black & Purdue Old Gold canopies, and
//     landscaped outdoor amenity courtyards (timber-and-steel pergola, fire-pit
//     lounge, picnic tables, bike racks, planters & bollards, all x >= -1370).
// ============================================================================

export const HONORS_NORTH_ID = 470285119;
export const HONORS_SOUTH_ID = 518434567;
export const THIRD_AND_WEST_ID = 1324500897;

export const honorsThirdWestIds = [
  HONORS_NORTH_ID,
  HONORS_SOUTH_ID,
  THIRD_AND_WEST_ID,
];

export const honorsThirdWestHeights = {
  [HONORS_NORTH_ID]: 21.6,
  [HONORS_SOUTH_ID]: 21.6,
  [THIRD_AND_WEST_ID]: 18.2,
};

export const honorsThirdWestLandmarks = [
  [
    'Honors College North',
    'John Martinson Honors College & Residences North',
    -503.6,
    201.6,
    [-454.0, 202.0, 0.12],
    '1101 Third St.',
    [-464.0, 202.0],
    [-494.0, 202.0],
  ],
  [
    'Honors College South',
    'Honors College & Residences South',
    -481.8,
    314.0,
    [-454.0, 314.0, 0.12],
    '1101 Third St. (South)',
    [-463.5, 314.0],
    [-481.8, 314.0],
  ],
  [
    '3rd and West',
    '3rd and West (Purdue Residences)',
    -1346.0,
    185.0,
    [-1284.0, 140.0, 0.14],
    '1401 Third St.',
    [-1294.0, 146.0],
    [-1335.0, 152.0],
  ],
];

const P = {
  // Honors Collegiate Gothic palette
  honorsBrick: '#8d4e3f',
  honorsBrickDeep: '#774034',
  limestone: '#d5cbb7',
  limestoneLight: '#e1d8c6',
  limestoneShade: '#b8ae9b',
  slateDark: '#333842',
  slateMid: '#434955',
  bronzeDark: '#2a2928',
  bronzeWarm: '#4f4338',
  goldPurdue: '#cfb991',
  // 3rd and West 2025 contemporary palette
  twBrick: '#945141',
  twBrickDeep: '#7e4336',
  twCharcoal: '#30343a',
  twCharcoalMid: '#434851',
  twPrecast: '#ded7c8',
  twPrecastShade: '#bfb7a7',
  twBlack: '#1e2126',
  twRoof: '#5c6168',
  // Shared glazing & courtyard materials
  glassWarmA: '#e4b260',
  glassWarmB: '#f1ca7e',
  glassCoolA: '#4a6678',
  glassCoolB: '#5c7c90',
  paverLight: '#c4baaa',
  paverMid: '#a99f90',
  paverBrick: '#8d5648',
  woodCedar: '#8f5d3a',
  woodDark: '#5e3c25',
  steelBlack: '#25282d',
  soilDark: '#3d3127',
  foliageA: '#3e5e38',
  foliageB: '#4f7244',
  grassTip: '#76864c',
  emberHot: '#ff7a22',
  emberBright: '#ffb84d',
  emberChar: '#322520',
  lampWarm: '#fff1cc',
};

// ============================================================================
// GEOMETRY & BATCH UTILITIES
// ============================================================================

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

function hash01(a, b, c = 0) {
  return Math.abs(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453) % 1;
}

// Dynamic living window finish tag matching landmark-builder.js shader bands
function windowFinish(warm, wx, wy, wz, kind = 'dorm') {
  const h = hash01(wx, wy, wz);
  if (kind === 'lobby') return 16 + Math.floor(h * 16);
  if (kind === 'curtain') return warm ? 96 + Math.floor(h * 16) : 6;
  return warm ? 32 + Math.floor(h * 32) : 64 + Math.floor(h * 32);
}

function makeFinishBatch(ox, oy, oz) {
  const parts = [];
  const rgb = new T.Color();

  function add(source, color, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    rgb.set(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(g);
  }

  function box(w, h, d, lx, ly, lz, color, finish = 0, yaw = 0, rx = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (yaw) g.rotateY(yaw);
    g.translate(lx, ly, lz);
    add(g, color, finish);
  }

  function wbox(w, h, d, wx, wy, wz, color, finish = 0, yaw = 0, rx = 0, rz = 0) {
    box(w, h, d, wx - ox, wy - oy, wz - oz, color, finish, yaw, rx, rz);
  }

  function quad(w, h, lx, ly, lz, color, finish = 0, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(lx, ly, lz);
    add(g, color, finish);
  }

  function cyl(rt, rb, h, seg, wx, wy, wz, color, finish = 0, rx = 0, yaw = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, seg);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (yaw) g.rotateY(yaw);
    g.translate(wx - ox, wy - oy, wz - oz);
    add(g, color, finish);
  }

  function cone(r, h, seg, wx, wy, wz, color, finish = 0) {
    const g = new T.ConeGeometry(r, h, seg);
    g.translate(wx - ox, wy - oy, wz - oz);
    add(g, color, finish);
  }

  function sphere(r, ws, hs, wx, wy, wz, color, finish = 0, sy = 1) {
    const g = new T.SphereGeometry(r, ws, hs);
    if (sy !== 1) g.scale(1, sy, 1);
    g.translate(wx - ox, wy - oy, wz - oz);
    add(g, color, finish);
  }

  function extrudeRing(ring, baseY, height, color, finish = 0, holes = []) {
    if (!ring || ring.length < 3 || height <= 0.02) return;
    const to2d = (pts) => pts.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz)));
    const shape = new T.Shape(to2d(ring));
    if (holes && holes.length) shape.holes = holes.map((h) => new T.Path(to2d(h)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, baseY - oy, 0);
    add(g, color, finish);
  }

  function wallFrame(wx, wyBase, wz, nx, nz) {
    const angle = Math.atan2(nx, nz);
    const ux = nz;
    const uz = -nx;
    const lx0 = wx - ox;
    const ly0 = wyBase - oy;
    const lz0 = wz - oz;
    return {
      angle,
      box(w, h, d, u, y, out, color, finish = 0) {
        box(w, h, d, lx0 + u * ux + out * nx, ly0 + y, lz0 + u * uz + out * nz, color, finish, angle);
      },
      quad(w, h, u, y, out, color, finish = 0) {
        quad(w, h, lx0 + u * ux + out * nx, ly0 + y, lz0 + u * uz + out * nz, color, finish, angle);
      },
      extrude(points, depth, u, y, out, color, finish = 0) {
        const shape = new T.Shape(points.map(([px, py]) => new T.Vector2(px, py)));
        const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
          .translate(u, y, out)
          .rotateY(angle)
          .translate(lx0, ly0, lz0);
        add(geo, color, finish);
      },
      worldPoint(u, out) {
        return [wx + u * ux + out * nx, wz + u * uz + out * nz];
      },
    };
  }

  function build(material, name) {
    if (!parts.length) return null;
    const geo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { add, box, wbox, quad, cyl, cone, sphere, extrudeRing, wallFrame, build, ox, oy, oz };
}

function makeGlowBatch() {
  const parts = [];
  const rgb = new T.Color();

  function add(source, color) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    rgb.set(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }

  return {
    sphere(r, ws, hs, wx, wy, wz, color, sy = 1) {
      const g = new T.SphereGeometry(r, ws, hs);
      if (sy !== 1) g.scale(1, sy, 1);
      g.translate(wx, wy, wz);
      add(g, color);
    },
    cyl(rt, rb, h, seg, wx, wy, wz, color) {
      const g = new T.CylinderGeometry(rt, rb, h, seg);
      g.translate(wx, wy, wz);
      add(g, color);
    },
    box(w, h, d, wx, wy, wz, color, yaw = 0) {
      const g = new T.BoxGeometry(w, h, d);
      if (yaw) g.rotateY(yaw);
      g.translate(wx, wy, wz);
      add(g, color);
    },
    build(name) {
      if (!parts.length) return null;
      const geo = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      parts.length = 0;
      const mat = new T.MeshStandardMaterial({
        vertexColors: true,
        emissive: new T.Color('#ffaa48'),
        emissiveIntensity: 0.9,
        roughness: 0.35,
        metalness: 0.05,
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.name = name;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      return { mesh, geo, mat };
    },
  };
}

function buildCanvasSign(name, cfg, placements) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, 512, 128);
  if (cfg.accentBar) {
    ctx.fillStyle = cfg.accentBar;
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 118, 512, 10);
  }
  if (cfg.border) {
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 14, 492, 100);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = cfg.fg;
  ctx.font = cfg.font;
  ctx.fillText(cfg.title, 256, cfg.sub ? 50 : 66, 468);
  if (cfg.sub) {
    ctx.fillStyle = cfg.subColor || cfg.fg;
    ctx.font = cfg.subFont || '600 18px system-ui, sans-serif';
    ctx.fillText(cfg.sub, 256, 92, 468);
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: new T.Color('#ffffff'),
    emissiveIntensity: 0.45,
    roughness: 0.48,
    metalness: 0.18,
  });

  const geos = [];
  for (const p of placements) {
    const g = new T.PlaneGeometry(p.w, p.h);
    if (p.yaw) g.rotateY(p.yaw);
    g.translate(p.x, p.y, p.z);
    geos.push(g);
  }
  const geo = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo, mat, map };
}

function visitRingEdges(m, ring, wyBase, minSpan, cb) {
  if (!ring || ring.length < 3) return;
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
    if (pointInRing(mx + nx * 0.2, mz + nz * 0.2, ring)) {
      nx = -nx;
      nz = -nz;
    }
    const wall = m.wallFrame(mx, wyBase, mz, nx, nz);
    cb(wall, { i, ax, az, bx, bz, mx, mz, span, nx, nz });
  }
}

// Steep Collegiate Gothic pitched hip-and-gable roof fitted exactly to any OSM footprint ring
function addPitchedRoof(m, ring, eavesWorldY, rise, slope, color) {
  const localRing = ring.map(([px, pz]) => [px - m.ox, pz - m.oz]);
  const shape = new T.Shape(localRing.map(([px, pz]) => new T.Vector2(px, -pz)));
  let base = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  if (base.index) {
    const tmp = base;
    base = tmp.toNonIndexed();
    tmp.dispose();
  }
  const pos = base.attributes.position;
  const coords = [];
  const maxSq = 5.2 * 5.2;
  const eavesLocalY = eavesWorldY - m.oy;

  function roofY(lx, lz) {
    return eavesLocalY + Math.min(rise, distToRing(lx, lz, localRing) * slope);
  }

  function emit(a, bPt, c, depth) {
    const d0 = (a[0] - bPt[0]) ** 2 + (a[1] - bPt[1]) ** 2;
    const d1 = (bPt[0] - c[0]) ** 2 + (bPt[1] - c[1]) ** 2;
    const d2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
    if (depth < 2 && Math.max(d0, d1, d2) > maxSq) {
      const ab = [(a[0] + bPt[0]) * 0.5, (a[1] + bPt[1]) * 0.5];
      const bc = [(bPt[0] + c[0]) * 0.5, (bPt[1] + c[1]) * 0.5];
      const ca = [(c[0] + a[0]) * 0.5, (c[1] + a[1]) * 0.5];
      emit(a, ab, ca, depth + 1);
      emit(ab, bPt, bc, depth + 1);
      emit(ca, bc, c, depth + 1);
      emit(ab, bc, ca, depth + 1);
      return;
    }
    for (const [px, pz] of [a, bPt, c]) coords.push(px, roofY(px, pz), pz);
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

// ============================================================================
// SHARED COURTYARD FURNITURE & ARCHITECTURAL ENTRY HELPERS
// ============================================================================

function addGroundedVestibule(face, bY, world, opts) {
  const {
    u = 0,
    openW = 3.8,
    openH = 2.95,
    canopyW = 9.0,
    canopyD = 2.6,
    canopyBot = 3.75,
    canopyThick = 0.56,
    canopyColor = P.bronzeDark,
    trimColor = P.limestoneLight,
    trimFinish = 3,
    postColor = P.limestone,
    postFinish = 3,
    cantilever = false,
    signList = null,
    signW = Math.min(canopyW - 0.8, 7.6),
    signH = 0.52,
    signYOff = 0.0,
    glow = null,
  } = opts;

  const gAt = (uu, oo) => {
    const [wx, wz] = face.worldPoint(uu, oo);
    return (world ? world.ground(wx, wz) : bY) - bY;
  };
  const gWall = gAt(u, 0.25);
  const gOut = gAt(u, canopyD + 0.35);
  const gMin = Math.min(gWall, gOut);
  const doorY = Math.min(canopyBot - openH - 0.12, Math.max(gWall, gOut) + 0.08);

  // Grounded stone landing pad & threshold
  const padW = openW + 2.6;
  const padD = canopyD + 0.15;
  const skirt = Math.max(0.75, doorY - (gMin - 0.85));
  face.box(padW, skirt, padD, u, doorY - skirt * 0.5, padD * 0.5, P.limestoneShade, 3);
  face.box(openW + 0.4, 0.035, 0.9, u, doorY + 0.018, 0.52, P.steelBlack, 0);

  // Adaptive steps when terrain drops away from entry
  const drop = doorY - gOut;
  if (drop > 0.18 && drop < 1.8) {
    const steps = Math.min(4, Math.max(1, Math.round(drop / 0.17)));
    for (let s = 0; s < steps; s++) {
      const sy = doorY - ((s + 1) / (steps + 1)) * drop;
      const sh = Math.max(0.35, sy - (gMin - 0.65));
      face.box(padW - 0.25, sh, 0.42, u, sy - sh * 0.5, padD + 0.20 + s * 0.40, P.limestoneLight, 3);
    }
  }

  // Limestone / charcoal portal surround + recessed double-door glazing
  face.box(0.34, openH + 0.28, 0.42, u - openW * 0.5 - 0.17, doorY + openH * 0.5, 0.20, postColor, postFinish);
  face.box(0.34, openH + 0.28, 0.42, u + openW * 0.5 + 0.17, doorY + openH * 0.5, 0.20, postColor, postFinish);
  face.box(openW + 0.84, 0.30, 0.48, u, doorY + openH + 0.15, 0.22, trimColor, trimFinish);

  // Warm lobby vestibule glass + dark-bronze double doors & push bars
  const [gwx, gwz] = face.worldPoint(u, 0.18);
  const lobbyTag = windowFinish(true, gwx, bY + 1.5, gwz, 'lobby');
  face.box(openW, openH, 0.14, u, doorY + openH * 0.5, 0.11, P.bronzeDark, 0);
  face.quad(openW - 0.08, openH - 0.08, u, doorY + openH * 0.5, 0.20, P.glassWarmB, lobbyTag);
  face.quad(0.08, openH, u, doorY + openH * 0.5, 0.225, P.bronzeDark, 0);
  face.quad(openW, 0.09, u, doorY + 2.18, 0.225, P.bronzeDark, 0);
  face.quad(openW, 0.26, u, doorY + 0.13, 0.225, P.bronzeDark, 0);
  const doorPairW = Math.min(2.3, openW * 0.62);
  if (openW - doorPairW > 0.55) {
    for (const s of [-1, 1]) {
      face.quad(0.08, openH, u + s * (doorPairW * 0.5), doorY + openH * 0.5, 0.225, P.bronzeDark, 0);
    }
  }
  for (const s of [-1, 1]) {
    face.quad(doorPairW * 0.38, 0.055, u + s * (doorPairW * 0.25), doorY + 1.06, 0.245, P.limestoneLight, 0);
    // Flanking entry wall sconces
    const su = u + s * (openW * 0.5 + 0.18);
    face.box(0.14, 0.34, 0.16, su, doorY + 2.10, 0.42, P.bronzeDark, 0);
    face.quad(0.10, 0.22, su, doorY + 2.10, 0.505, P.lampWarm, 5);
  }

  // Projecting architectural entry canopy + soffit light strip
  const cy = canopyBot + canopyThick * 0.5;
  face.box(canopyW, canopyThick, canopyD, u, cy, canopyD * 0.5, canopyColor, 0);
  face.box(canopyW + 0.18, 0.12, canopyD + 0.14, u, canopyBot + canopyThick + 0.05, canopyD * 0.5, trimColor, trimFinish);
  face.box(canopyW + 0.10, 0.08, canopyD + 0.08, u, canopyBot + 0.02, canopyD * 0.5, trimColor, trimFinish);
  face.box(canopyW - 1.2, 0.04, 0.32, u, canopyBot - 0.015, canopyD * 0.55, P.lampWarm, 5);

  if (glow) {
    const [lx, lz] = face.worldPoint(u, canopyD * 0.55);
    glow.box(canopyW - 1.6, 0.04, 0.18, lx, bY + canopyBot - 0.025, lz, P.lampWarm, face.angle);
  }

  // Canopy support columns (or steel tie-rods for modern cantilevered canopy)
  if (!cantilever) {
    const postOff = canopyW * 0.5 - 0.55;
    const postOut = canopyD - 0.36;
    for (const s of [-1, 1]) {
      const pu = u + s * postOff;
      const pG = gAt(pu, postOut);
      const pBot = Math.min(doorY, pG) - 0.75;
      const pH = Math.max(1.0, canopyBot - pBot);
      face.box(0.36, pH, 0.36, pu, pBot + pH * 0.5, postOut, postColor, postFinish);
      face.box(0.50, 0.34, 0.50, pu, Math.max(doorY, pG) + 0.15, postOut, P.limestoneShade, 3);
    }
  } else {
    // Sleek steel diagonal tension tie-rods anchoring cantilevered canopy to wall
    for (const s of [-1, 1]) {
      const tu = u + s * (canopyW * 0.36);
      face.box(0.08, 0.08, canopyD * 0.9, tu, canopyBot + canopyThick + 0.55, canopyD * 0.45, P.twBlack, 0);
    }
  }

  if (signList) {
    const [sx, sz] = face.worldPoint(u, canopyD + 0.085);
    signList.push({
      x: sx,
      y: bY + cy + signYOff,
      z: sz,
      w: signW,
      h: signH,
      yaw: face.angle,
    });
  }
}

// Circular outdoor fire pit (Indiana limestone for Honors, charcoal-precast for 3rd & West)
function addFirePit(m, glow, wx, wz, baseWorldY, opts = {}) {
  const {
    radius = 1.45,
    wallH = 0.56,
    wallColor = P.limestone,
    wallFinish = 3,
    capColor = P.limestoneLight,
    capFinish = 3,
  } = opts;

  // Deep skirt so fire pit never floats
  m.cyl(radius + 0.04, radius + 0.08, wallH + 0.45, 16, wx, baseWorldY + (wallH - 0.45) * 0.5, wz, wallColor, wallFinish);
  // Overhanging coping rim (ring built from 12 stone cap segments so inner pit reads recessed)
  const segs = 12;
  const capR = radius - 0.12;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const cx = wx + Math.cos(a) * capR;
    const cz = wz + Math.sin(a) * capR;
    const segW = (2 * Math.PI * capR) / segs + 0.08;
    m.wbox(segW, 0.11, 0.42, cx, baseWorldY + wallH + 0.04, cz, capColor, capFinish, -a + Math.PI * 0.5);
  }
  // Recessed charred lava-rock pit floor & stacked timber logs
  const pitY = baseWorldY + wallH - 0.08;
  m.cyl(radius - 0.34, radius - 0.34, 0.16, 12, wx, pitY, wz, P.emberChar, 0);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + 0.25;
    m.wbox(0.88, 0.11, 0.12, wx + Math.cos(a) * 0.14, pitY + 0.11, wz + Math.sin(a) * 0.14, P.emberChar, 0, a, 0.18);
  }
  // Glowing ember core & inner flame mound in shared emissive mesh
  glow.cyl(radius - 0.46, radius - 0.40, 0.09, 12, wx, pitY + 0.08, wz, P.emberHot);
  glow.sphere(0.46, 8, 6, wx, pitY + 0.18, wz, P.emberBright, 0.65);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.4;
    glow.sphere(0.22, 6, 5, wx + Math.cos(a) * 0.34, pitY + 0.14, wz + Math.sin(a) * 0.34, P.emberHot, 0.55);
  }
}

// Wood-slat Adirondack / contemporary lounge bench facing yaw
function addLoungeBench(m, wx, wz, baseWorldY, yaw, len = 1.65, modern = false) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const pt = (u, d) => [wx + u * cos + d * sin, wz - u * sin + d * cos];
  const frameCol = modern ? P.steelBlack : P.woodDark;
  const slatCol = P.woodCedar;

  // Support legs
  for (const s of [-1, 1]) {
    const [lx, lz] = pt(s * (len * 0.42), 0);
    m.wbox(0.09, 0.44, 0.64, lx, baseWorldY + 0.22, lz, frameCol, 0, yaw);
    // Wide Adirondack paddle armrest
    const [ax, az] = pt(s * (len * 0.45), 0.02);
    m.wbox(0.16, 0.055, 0.72, ax, baseWorldY + 0.60, az, slatCol, 0, yaw);
    const [px, pz] = pt(s * (len * 0.45), 0.28);
    m.wbox(0.07, 0.22, 0.07, px, baseWorldY + 0.49, pz, frameCol, 0, yaw);
  }
  // Reclined seat slats (tilted slightly back)
  const [sx, sz] = pt(0, 0.04);
  m.wbox(len - 0.10, 0.06, 0.58, sx, baseWorldY + 0.42, sz, slatCol, 0, yaw, -0.10);
  // Reclined slatted backrest
  const [bx, bz] = pt(0, -0.28);
  m.wbox(len - 0.12, 0.62, 0.065, bx, baseWorldY + 0.74, bz, slatCol, 0, yaw, -0.26);
}

// Curved limestone / precast seat wall built from smooth chord segments
function addCurvedSeatWall(m, cx, cz, radius, aStart, aEnd, segs, baseWorldY, wallCol, capCol, finish = 3) {
  const step = (aEnd - aStart) / segs;
  for (let i = 0; i < segs; i++) {
    const a = aStart + (i + 0.5) * step;
    const x = cx + Math.cos(a) * radius;
    const z = cz + Math.sin(a) * radius;
    const chord = Math.abs(radius * step) + 0.08;
    const yaw = -a + Math.PI * 0.5;
    m.wbox(chord, 0.85, 0.52, x, baseWorldY + 0.08, z, wallCol, finish, yaw);
    m.wbox(chord + 0.05, 0.10, 0.62, x, baseWorldY + 0.53, z, capCol, finish, yaw);
  }
}

// Study picnic table with integrated benches
function addPicnicTable(m, wx, wz, baseWorldY, yaw = 0, modern = false) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const pt = (u, d) => [wx + u * cos + d * sin, wz - u * sin + d * cos];
  const frameCol = P.steelBlack;
  const woodCol = modern ? P.woodCedar : P.woodDark;

  // Tabletop
  m.wbox(1.95, 0.075, 0.86, wx, baseWorldY + 0.76, wz, woodCol, 0, yaw);
  // Two integrated benches
  for (const side of [-1, 1]) {
    const [bx, bz] = pt(0, side * 0.74);
    m.wbox(1.95, 0.065, 0.34, bx, baseWorldY + 0.45, bz, woodCol, 0, yaw);
  }
  // Steel frame crossbars & legs
  for (const end of [-0.68, 0.68]) {
    const [fx, fz] = pt(end, 0);
    m.wbox(0.07, 0.07, 1.56, fx, baseWorldY + 0.39, fz, frameCol, 0, yaw);
    for (const side of [-0.36, 0.36]) {
      const [lx, lz] = pt(end, side);
      m.wbox(0.07, 0.75, 0.07, lx, baseWorldY + 0.375, lz, frameCol, 0, yaw);
    }
    for (const side of [-0.74, 0.74]) {
      const [lx, lz] = pt(end, side);
      m.wbox(0.06, 0.44, 0.06, lx, baseWorldY + 0.22, lz, frameCol, 0, yaw);
    }
  }
}

// Raised masonry planter bed with layered native shrubs & ornamental grasses
function addPlanterBed(m, wx, wz, baseWorldY, w, d, yaw = 0, modern = false) {
  const wallCol = modern ? P.twCharcoalMid : P.limestone;
  const capCol = modern ? P.twPrecast : P.limestoneLight;
  const wallFin = modern ? 4 : 3;
  m.wbox(w, 0.82, d, wx, baseWorldY + 0.06, wz, wallCol, wallFin, yaw);
  m.wbox(w + 0.12, 0.09, d + 0.12, wx, baseWorldY + 0.50, wz, capCol, 3, yaw);
  m.wbox(w - 0.22, 0.08, d - 0.22, wx, baseWorldY + 0.47, wz, P.soilDark, 0, yaw);

  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const count = Math.max(2, Math.round(w / 1.15));
  for (let i = 0; i < count; i++) {
    const u = -((count - 1) * 0.5) * (w - 0.7) / Math.max(1, count - 1) + i * ((w - 0.7) / Math.max(1, count - 1));
    const v = ((i % 2) * 2 - 1) * Math.min(0.22, d * 0.18);
    const sx = wx + u * cos + v * sin;
    const sz = wz - u * sin + v * cos;
    const r = 0.42 + (i % 3) * 0.07;
    m.sphere(r, 7, 5, sx, baseWorldY + 0.68, sz, i % 2 === 0 ? P.foliageA : P.foliageB, 0, 0.72);
    if (i % 2 === 1) {
      m.cone(0.28, 0.68, 6, sx, baseWorldY + 0.82, sz, P.grassTip, 0);
    }
  }
}

// Black steel inverted-U bike rack row on grounded pad
function addBikeRack(m, wx, wz, baseWorldY, yaw = 0, hoops = 5) {
  const len = hoops * 0.72 + 0.5;
  m.wbox(len, 0.14, 1.05, wx, baseWorldY + 0.02, wz, P.paverMid, 4, yaw);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  for (let i = 0; i < hoops; i++) {
    const u = -((hoops - 1) * 0.5) * 0.72 + i * 0.72;
    const cx = wx + u * cos;
    const cz = wz - u * sin;
    // Two vertical legs + top crossbar forming crisp inverted-U hoop
    for (const s of [-0.30, 0.30]) {
      const lx = cx + s * sin;
      const lz = cz + s * cos;
      m.wbox(0.05, 0.78, 0.05, lx, baseWorldY + 0.45, lz, P.steelBlack, 0, yaw);
    }
    m.wbox(0.05, 0.055, 0.65, cx, baseWorldY + 0.84, cz, P.steelBlack, 0, yaw);
  }
}

// Classic Purdue courtyard globe lamp post (Honors)
function addGlobeLamp(m, glow, wx, wz, baseWorldY) {
  m.cyl(0.16, 0.22, 0.55, 8, wx, baseWorldY + 0.18, wz, P.steelBlack, 0);
  m.cyl(0.065, 0.09, 3.15, 8, wx, baseWorldY + 1.85, wz, P.steelBlack, 0);
  m.cyl(0.16, 0.10, 0.16, 8, wx, baseWorldY + 3.45, wz, P.bronzeWarm, 0);
  glow.sphere(0.24, 9, 7, wx, baseWorldY + 3.70, wz, P.lampWarm);
  m.cone(0.26, 0.14, 8, wx, baseWorldY + 3.94, wz, P.steelBlack, 0);
}

// Sleek modern bollard light (3rd and West)
function addModernBollard(m, glow, wx, wz, baseWorldY) {
  m.cyl(0.095, 0.105, 0.74, 8, wx, baseWorldY + 0.34, wz, P.twBlack, 0);
  glow.cyl(0.088, 0.088, 0.18, 8, wx, baseWorldY + 0.79, wz, P.lampWarm);
  m.cyl(0.10, 0.10, 0.07, 8, wx, baseWorldY + 0.91, wz, P.twBlack, 0);
}

// ============================================================================
// 1. HONORS COLLEGE & RESIDENCES (NORTH + SOUTH + COURTYARDS)
// ============================================================================

function buildHonorsCampus(scene, bNorth, bSouth, world, material, glow, signEntries) {
  const anchor = bNorth || bSouth;
  const ox = anchor.x;
  const oy = anchor.y;
  const oz = anchor.z;

  const group = new T.Group();
  group.name = 'Honors College & Residences';
  group.position.set(ox, oy, oz);
  const m = makeFinishBatch(ox, oy, oz);

  const groundY = (x, z) => (world ? world.ground(x, z) : oy);

  // Build one Honors Collegiate Gothic building (North or South)
  function buildHonorsWing(b, opts) {
    const { isNorth, signList, portals, chimneys, commonsCheck } = opts;
    const baseY = b.y - 1.7;
    const plinthTop = b.y + 0.95;
    const podiumTop = b.y + 4.55;
    const eavesY = b.y + 17.60;
    const roofRise = 4.00; // eaves 17.60 + rise 4.00 = 21.60m exact!

    // 1. Grounded Indiana-limestone 1st-floor academic podium + warm Purdue red brick upper floors
    m.extrudeRing(b.ring, baseY, plinthTop - baseY, P.limestoneShade, 3, b.holes);
    m.extrudeRing(b.ring, plinthTop, podiumTop - plinthTop, P.limestone, 3, b.holes);
    m.extrudeRing(b.ring, podiumTop, eavesY - podiumTop, P.honorsBrick, 1, b.holes);

    // 2. Steep dark-slate Collegiate Gothic pitched roof (ridge at 21.6m)
    addPitchedRoof(m, b.ring, eavesY - 0.06, roofRise, 0.48, P.slateDark);

    // 3. Rhythmic Collegiate Gothic facades: stringcourses, limestone vertical pier bays,
    //    double-height Honors Commons storefronts, dorm windows & roof dormers
    visitRingEdges(m, b.ring, b.y, 3.8, (wall, e) => {
      const { span, mx, mz } = e;

      // Continuous Indiana-limestone watertable, podium cornice, upper sill band & eaves cornice
      wall.box(span + 0.16, 0.22, 0.24, 0, 0.96, 0.08, P.limestoneLight, 3);
      wall.box(span + 0.22, 0.34, 0.34, 0, 4.56, 0.13, P.limestoneLight, 3);
      wall.box(span + 0.16, 0.16, 0.22, 0, 14.32, 0.07, P.limestone, 3);
      wall.box(span + 0.28, 0.38, 0.44, 0, 17.46, 0.18, P.limestoneLight, 3);

      // Check whether this edge carries double-height Honors Commons storefronts
      const isCommons = commonsCheck(e);

      // Rhythmic vertical limestone pier bays + dorm windows (Floors 2-5)
      const bayPitch = 3.25;
      const bays = Math.floor((span - 1.2) / bayPitch);
      if (bays >= 1) {
        const step = (span - 1.1) / bays;
        const startU = -((bays - 1) * 0.5) * step;

        for (let bi = 0; bi < bays; bi++) {
          const u = startU + bi * step;
          const [wx, wz] = wall.worldPoint(u, 0.1);

          // Skip ground-floor window right behind an entrance portal
          let nearPortal = false;
          for (const p of portals) {
            if (Math.hypot(wx - p.x, wz - p.z) < p.openW * 0.55 + 1.4) {
              nearPortal = true;
              break;
            }
          }

          // Vertical limestone pier dividing every 2-3 bays for authentic Collegiate Gothic rhythm
          if (bi > 0 && bi % 3 === 0) {
            wall.box(0.46, 16.55, 0.26, u - step * 0.5, 9.22, 0.10, P.limestone, 3);
            wall.box(0.58, 0.24, 0.34, u - step * 0.5, 17.48, 0.14, P.limestoneLight, 3);
          }

          // Ground floor (Floor 1) glazing: double-height Commons storefront OR tall limestone-framed academic window
          if (!nearPortal) {
            if (isCommons) {
              // Double-height glazed Honors Hall / Academic Commons bay spanning Floor 1 & Floor 2!
              const cw = Math.min(2.35, step - 0.55);
              wall.box(cw + 0.18, 6.85, 0.12, u, 4.10, 0.06, P.bronzeDark, 0);
              const f1Tag = windowFinish(true, wx, b.y + 2.2, wz, 'lobby');
              const f2Tag = windowFinish(true, wx, b.y + 6.0, wz, 'curtain');
              wall.quad(cw, 3.30, u, 2.35, 0.14, P.glassWarmB, f1Tag);
              wall.quad(cw, 2.55, u, 6.10, 0.14, P.glassWarmA, f2Tag);
              // Bronze spandrel transom & slim central mullion
              wall.box(cw + 0.22, 0.44, 0.22, u, 4.46, 0.12, P.limestoneLight, 3);
              wall.quad(0.07, 6.75, u, 4.10, 0.16, P.bronzeDark, 0);
              wall.box(cw + 0.30, 0.22, 0.26, u, 7.62, 0.12, P.limestoneLight, 3);
            } else {
              // Standard tall 1st-floor limestone academic window
              const w1 = Math.min(1.65, step - 0.85);
              const warm1 = hash01(wx, 1, wz) < 0.65;
              wall.box(w1 + 0.22, 0.14, 0.22, u, 1.38, 0.08, P.limestoneLight, 3);
              wall.box(w1 + 0.24, 0.18, 0.22, u, 3.66, 0.08, P.limestoneLight, 3);
              wall.quad(w1 + 0.10, 2.16, u, 2.52, 0.06, P.bronzeDark, 0);
              wall.quad(w1, 2.04, u, 2.52, 0.095, warm1 ? P.glassWarmA : P.glassCoolA, windowFinish(warm1, wx, b.y + 2.5, wz, 'lobby'));
              wall.quad(0.055, 2.04, u, 2.52, 0.115, P.bronzeDark, 0);
            }
          }

          // Upper residential dorm windows (Floors 2-5; skip Floor 2 if double-height Commons already fills it)
          const floors = isCommons && !nearPortal ? [9.35, 12.55, 15.70] : [6.15, 9.35, 12.55, 15.70];
          const winW = Math.min(1.42, step - 0.95);
          for (const wy of floors) {
            const h = hash01(wx, wy, wz);
            const warm = h < 0.64;
            const gCol = warm ? (h < 0.32 ? P.glassWarmA : P.glassWarmB) : (h < 0.82 ? P.glassCoolA : P.glassCoolB);
            const fTag = windowFinish(warm, wx, b.y + wy, wz, 'dorm');
            // Limestone sill + lintel with Collegiate Gothic keystone
            wall.box(winW + 0.24, 0.12, 0.18, u, wy - 0.94, 0.07, P.limestoneLight, 3);
            wall.box(winW + 0.26, 0.18, 0.18, u, wy + 0.96, 0.07, P.limestoneLight, 3);
            wall.box(0.22, 0.26, 0.20, u, wy + 0.99, 0.09, P.limestone, 3);
            // Recessed bronze frame + living glass + Gothic cross mullion
            wall.quad(winW + 0.10, 1.80, u, wy, 0.045, P.bronzeDark, 0);
            wall.quad(winW, 1.70, u, wy, 0.08, gCol, fTag);
            wall.quad(0.05, 1.70, u, wy, 0.10, P.bronzeDark, 0);
            wall.quad(winW, 0.05, u, wy + 0.18, 0.10, P.bronzeDark, 0);
          }
        }
      }

      // Projecting Collegiate Gothic limestone-coped gable accent on signature pavilions
      const isGablePavilion =
        (span >= 6.8 && span <= 11.2 && (Math.abs(mz - 158.4) < 1.5 || Math.abs(mz - 244.6) < 1.5 || Math.abs(mz - 265.4) < 1.5)) ||
        (span >= 20.0 && Math.abs(mz - 358.3) < 1.5);
      if (isGablePavilion) {
        const gw = Math.min(span * 0.44, 4.4);
        wall.extrude([[-gw, 0], [gw, 0], [0, 3.35]], 1.45, 0, 17.48, -1.35, P.honorsBrick, 1);
        wall.extrude([[-gw - 0.22, -0.05], [gw + 0.22, -0.05], [0, 3.60]], 0.34, 0, 17.52, -0.06, P.limestoneLight, 3);
        wall.quad(1.45, 1.65, 0, 18.65, 0.30, P.glassWarmB, windowFinish(true, mx, b.y + 18.7, mz, 'dorm'));
        wall.quad(0.06, 1.65, 0, 18.65, 0.32, P.bronzeDark, 0);
      }

      // Limestone-trimmed Collegiate Gothic roof dormers along major wings
      if (span >= 12.5) {
        const dCount = Math.max(2, Math.min(6, Math.floor(span / 8.8)));
        const dStep = (span - 4.4) / dCount;
        for (let di = 0; di < dCount; di++) {
          const du = -((dCount - 1) * 0.5) * dStep + di * dStep;
          const [dwx, dwz] = wall.worldPoint(du, -0.8);
          const dWarm = hash01(dwx, 19.0, dwz) < 0.58;
          wall.box(1.92, 2.05, 2.15, du, 18.55, -0.92, P.limestone, 3);
          wall.extrude([[-1.12, 0], [1.12, 0], [0, 0.96]], 2.35, du, 19.56, -2.02, P.slateMid, 2);
          wall.box(2.12, 0.14, 0.28, du, 19.56, 0.18, P.limestoneLight, 3);
          wall.quad(1.22, 1.38, du, 18.52, 0.19, dWarm ? P.glassWarmA : P.glassCoolB, windowFinish(dWarm, dwx, b.y + 18.5, dwz, 'dorm'));
          wall.quad(0.05, 1.38, du, 18.52, 0.21, P.bronzeDark, 0);
        }
      }
    });

    // 4. Brick Collegiate Gothic chimney accents with stepped Indiana-limestone caps
    for (const [cx, cz] of chimneys) {
      m.wbox(1.45, 5.2, 1.15, cx, b.y + 19.8, cz, P.honorsBrickDeep, 1);
      m.wbox(1.68, 0.26, 1.38, cx, b.y + 22.35, cz, P.limestoneLight, 3);
      m.wbox(1.26, 0.28, 0.96, cx, b.y + 22.62, cz, P.limestone, 3);
    }

    // 5. Projecting bronze & Indiana-limestone entry canopies + grounded vestibules
    for (const p of portals) {
      const pf = m.wallFrame(p.x, b.y, p.z, p.nx, p.nz);
      addGroundedVestibule(pf, b.y, world, {
        openW: p.openW,
        openH: 2.95,
        canopyW: p.canopyW,
        canopyD: p.canopyD || 2.55,
        canopyBot: p.canopyBot || 3.85,
        canopyThick: 0.56,
        canopyColor: P.bronzeDark,
        trimColor: P.limestoneLight,
        trimFinish: 3,
        postColor: P.limestone,
        postFinish: 3,
        signList: p.signed ? signList : null,
        signW: Math.min(p.canopyW - 0.8, 7.6),
        signH: 0.52,
        glow: p.signed ? glow : null,
      });
    }

    // North-only inner U-courtyard glazed patio portal
    if (isNorth) {
      const cf = m.wallFrame(-495.8, b.y, 200.3, -1.0, 0.01);
      addGroundedVestibule(cf, b.y, world, {
        openW: 3.4,
        openH: 2.90,
        canopyW: 6.4,
        canopyD: 2.1,
        canopyBot: 3.75,
        canopyThick: 0.46,
        canopyColor: P.bronzeDark,
        trimColor: P.limestoneLight,
        trimFinish: 3,
        postColor: P.limestone,
        postFinish: 3,
      });
    }
  }

  const northSignPlacements = [];
  const southSignPlacements = [];

  if (bNorth) {
    buildHonorsWing(bNorth, {
      isNorth: true,
      signList: northSignPlacements,
      commonsCheck: (e) =>
        (e.nx > 0.85 && e.span > 15) || // Russell St grand east academic commons
        (e.nz < -0.85 && e.span > 6.5 && e.mz < 166) || // Third St academic commons
        (e.nx < -0.85 && e.span > 14 && e.mx > -498 && e.mz > 182 && e.mz < 218), // Inner U-courtyard lounge
      portals: [
        { x: -472.75, z: 202.90, nx: 1.0, nz: -0.02, openW: 4.2, canopyW: 9.6, canopyD: 2.75, signed: true },
        { x: -512.70, z: 164.72, nx: -0.01, nz: -1.0, openW: 3.6, canopyW: 8.0, canopyD: 2.45, signed: true },
      ],
      chimneys: [
        [-483.8, 176.5],
        [-483.8, 203.0],
        [-483.8, 228.5],
        [-512.0, 171.8],
        [-512.0, 228.0],
      ],
    });
  }

  if (bSouth) {
    buildHonorsWing(bSouth, {
      isNorth: false,
      signList: southSignPlacements,
      commonsCheck: (e) =>
        (e.nx > 0.85 && e.span > 14 && e.mz < 330), // Russell St east Honors Commons
      portals: [
        { x: -468.10, z: 314.10, nx: 1.0, nz: -0.01, openW: 4.0, canopyW: 8.8, canopyD: 2.65, signed: true },
        // North entrance facing 2nd St promenade
        { x: -483.60, z: 265.35, nx: 0.0, nz: -1.0, openW: 3.2, canopyW: 6.4, canopyD: 1.85, canopyBot: 3.55, signed: true },
      ],
      chimneys: [
        [-483.2, 285.0],
        [-480.0, 318.0],
        [-480.0, 345.0],
      ],
    });
  }

  // --------------------------------------------------------------------------
  // HONORS COURTYARD & FIRE-PIT PATIO + 2ND ST TERRACES + WEST LAWN NOOK
  // --------------------------------------------------------------------------

  // A) Honors North Inner U-Courtyard Fire-Pit Oasis centered at (-508.5, 200.0)
  //    Fits cleanly inside curved OSM courtyard loop (x = -521..-497, z = 183..217)
  {
    const fx = -508.5;
    const fz = 200.0;
    const fy = groundY(fx, fz) + 0.28;

    // Circular Indiana-limestone patio deck with contrasting Purdue red-brick perimeter band
    m.cyl(7.55, 7.65, 0.72, 24, fx, fy - 0.34, fz, P.limestoneShade, 3);
    m.cyl(7.42, 7.42, 0.05, 24, fx, fy + 0.01, fz, P.paverBrick, 1);
    m.cyl(6.75, 6.75, 0.06, 24, fx, fy + 0.025, fz, P.paverLight, 3);

    // Circular Indiana-limestone outdoor fire pit + warm glowing ember core
    addFirePit(m, glow, fx, fz, fy + 0.05, {
      radius: 1.48,
      wallH: 0.58,
      wallColor: P.limestone,
      capColor: P.limestoneLight,
    });

    // 6 wood-slat Adirondack lounge benches facing inward around the fire pit
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      const bx = fx + Math.cos(a) * 3.35;
      const bz = fz + Math.sin(a) * 3.35;
      const yaw = Math.atan2(fx - bx, fz - bz);
      addLoungeBench(m, bx, bz, fy + 0.04, yaw, 1.65, false);
    }

    // 2 sweeping curved Indiana-limestone seat walls framing North & South patio arcs
    addCurvedSeatWall(m, fx, fz, 5.75, -Math.PI * 0.78, -Math.PI * 0.22, 7, fy + 0.04, P.limestone, P.limestoneLight, 3);
    addCurvedSeatWall(m, fx, fz, 5.75, Math.PI * 0.22, Math.PI * 0.78, 7, fy + 0.04, P.limestone, P.limestoneLight, 3);

    // Native planter beds tucked behind the curved seat walls
    addPlanterBed(m, fx, fz - 6.65, groundY(fx, fz - 6.65) + 0.24, 5.2, 1.35, 0, false);
    addPlanterBed(m, fx, fz + 6.65, groundY(fx, fz + 6.65) + 0.24, 5.2, 1.35, 0, false);

    // 4 courtyard globe lamps illuminating the fire-pit terrace
    for (const [dx, dz] of [[-5.2, -4.6], [-5.2, 4.6], [5.2, -4.6], [5.2, 4.6]]) {
      addGlobeLamp(m, glow, fx + dx, fz + dz, groundY(fx + dx, fz + dz) + 0.25);
    }

    // 4 study picnic tables on paved U-courtyard side bays (clear of walkways & walls)
    for (const [px, pz, pyaw] of [
      [-502.8, 187.4, 0.05],
      [-502.8, 212.4, -0.05],
      [-515.8, 190.8, 0.55],
      [-515.8, 209.2, -0.55],
    ]) {
      const py = groundY(px, pz) + 0.25;
      m.wbox(3.0, 0.55, 2.8, px, py - 0.25, pz, P.paverLight, 3, pyaw);
      addPicnicTable(m, px, pz, py + 0.02, pyaw, false);
    }

    // Black steel bike racks along North & South courtyard edges near entrances
    addBikeRack(m, -501.2, 181.2, groundY(-501.2, 181.2) + 0.24, 0, 5);
    addBikeRack(m, -501.2, 218.6, groundY(-501.2, 218.6) + 0.24, 0, 5);
  }

  // B) North-South 2nd Street Courtyard Terraces (strictly clear of 2nd St z=254.5..260.0 & sidewalks)
  {
    // East-North Terrace Pocket (x=-475.5..-467.2, z=242.0..250.2)
    const tx1 = -471.4;
    const tz1 = 246.2;
    const ty1 = groundY(tx1, tz1) + 0.26;
    m.wbox(7.8, 0.65, 7.2, tx1, ty1 - 0.30, tz1, P.paverLight, 3);
    addPicnicTable(m, -472.6, 244.4, ty1 + 0.02, 0, false);
    addPicnicTable(m, -472.6, 248.0, ty1 + 0.02, 0, false);
    addPlanterBed(m, -468.2, 246.2, ty1 + 0.02, 5.2, 1.25, Math.PI * 0.5, false);
    addBikeRack(m, -474.2, 240.6, groundY(-474.2, 240.6) + 0.24, 0, 4);
    addGlobeLamp(m, glow, -468.2, 242.6, ty1 + 0.02);
    addGlobeLamp(m, glow, -468.2, 249.6, ty1 + 0.02);

    // West-North Terrace Pocket (x=-507.2..-499.6, z=244.5..251.5, south of existing trees)
    const tx2 = -503.4;
    const tz2 = 248.2;
    const ty2 = groundY(tx2, tz2) + 0.26;
    m.wbox(7.2, 0.65, 6.2, tx2, ty2 - 0.30, tz2, P.paverLight, 3);
    addPicnicTable(m, -503.4, 248.2, ty2 + 0.02, 0, false);
    addPlanterBed(m, -503.4, 250.6, ty2 + 0.02, 5.0, 1.15, 0, false);
    addGlobeLamp(m, glow, -500.2, 245.5, ty2 + 0.02);

    // East-South Terrace Pocket (x=-475.5..-467.2, z=262.0..269.6)
    const tx3 = -471.4;
    const tz3 = 265.8;
    const ty3 = groundY(tx3, tz3) + 0.26;
    m.wbox(7.8, 0.65, 6.8, tx3, ty3 - 0.30, tz3, P.paverLight, 3);
    addPicnicTable(m, -472.6, 265.8, ty3 + 0.02, 0, false);
    addPlanterBed(m, -468.2, 265.8, ty3 + 0.02, 4.8, 1.25, Math.PI * 0.5, false);
    addBikeRack(m, -473.6, 269.2, groundY(-473.6, 269.2) + 0.24, 0, 4);
    addGlobeLamp(m, glow, -468.2, 262.6, ty3 + 0.02);

    // West-South Terrace Pocket (x=-503.2..-492.0, z=262.4..269.6)
    const tx4 = -497.6;
    const tz4 = 266.0;
    const ty4 = groundY(tx4, tz4) + 0.26;
    m.wbox(9.6, 0.65, 6.4, tx4, ty4 - 0.30, tz4, P.paverLight, 3);
    addPicnicTable(m, -499.6, 266.0, ty4 + 0.02, 0, false);
    addPicnicTable(m, -495.2, 266.0, ty4 + 0.02, 0, false);
    addPlanterBed(m, -497.6, 263.2, ty4 + 0.02, 5.6, 1.15, 0, false);
    addGlobeLamp(m, glow, -493.2, 268.6, ty4 + 0.02);
  }

  // C) Honors West Lawn Reading Nook (clear of West cycleway x=-496 and footway x=-537)
  {
    const wx = -518.5;
    const wz = 308.0;
    const wy = groundY(wx, wz) + 0.16;
    m.cyl(5.2, 5.3, 0.55, 18, wx, wy - 0.25, wz, P.paverLight, 3);
    addPicnicTable(m, wx, wz - 1.6, wy + 0.02, 0.15, false);
    addPicnicTable(m, wx, wz + 1.6, wy + 0.02, -0.15, false);
    addLoungeBench(m, wx - 3.4, wz, wy + 0.02, Math.PI * 0.5, 1.8, false);
    addLoungeBench(m, wx + 3.4, wz, wy + 0.02, -Math.PI * 0.5, 1.8, false);
    addGlobeLamp(m, glow, wx - 3.6, wz - 3.2, wy + 0.02);
    addGlobeLamp(m, glow, wx + 3.6, wz + 3.2, wy + 0.02);
  }

  const structMesh = m.build(material, 'Honors College & Residences Structure');
  if (structMesh) group.add(structMesh);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);

  // Compact 512x128 CanvasTexture signage for Honors North & Honors South
  const northSign = buildCanvasSign(
    'Honors North Signage',
    {
      bg: '#23201e',
      accentBar: P.goldPurdue,
      border: '#9c865e',
      fg: '#f6efe2',
      font: '700 26px Georgia, serif',
      title: 'JOHN MARTINSON HONORS COLLEGE · NORTH',
      sub: '1101 THIRD ST. · PURDUE UNIVERSITY RESIDENCES',
      subColor: '#d9c59d',
      subFont: '600 15px system-ui, sans-serif',
    },
    northSignPlacements,
  );
  if (northSign) {
    scene.add(northSign.mesh);
    signEntries.push(northSign);
  }

  const southSign = buildCanvasSign(
    'Honors South Signage',
    {
      bg: '#23201e',
      accentBar: P.goldPurdue,
      border: '#9c865e',
      fg: '#f6efe2',
      font: '700 26px Georgia, serif',
      title: 'HONORS COLLEGE & RESIDENCES · SOUTH',
      sub: 'JOHN MARTINSON HONORS COLLEGE · PURDUE',
      subColor: '#d9c59d',
      subFont: '600 15px system-ui, sans-serif',
    },
    southSignPlacements,
  );
  if (southSign) {
    scene.add(southSign.mesh);
    signEntries.push(southSign);
  }

  return { group, structMesh };
}

// ============================================================================
// 2. 3RD AND WEST (OSM 1324500897, 5 STORIES, 18.2m, OPENED AUG 2025)
// ============================================================================

function buildThirdAndWest(scene, b, world, material, glow, signEntries) {
  const ox = b.x;
  const oy = b.y;
  const oz = b.z;

  const group = new T.Group();
  group.name = '3rd and West';
  group.position.set(ox, oy, oz);
  const m = makeFinishBatch(ox, oy, oz);

  const groundY = (x, z) => (world ? world.ground(x, z) : oy);

  const baseY = b.y - 1.7;
  const podiumTop = b.y + 4.55;
  const wallTop = b.y + 17.55;
  const parapetTop = b.y + 18.20; // exact 18.2m 5-story height

  // 1. Clean 5-story architectural massing extruded on full OSM ring
  m.extrudeRing(b.ring, baseY, 0.85 - (-1.7), P.twCharcoal, 0, b.holes);
  m.extrudeRing(b.ring, b.y + 0.85, podiumTop - (b.y + 0.85), P.twPrecast, 3, b.holes);
  m.extrudeRing(b.ring, podiumTop, wallTop - podiumTop, P.twBrick, 1, b.holes);
  m.extrudeRing(b.ring, wallTop, 0.14, P.twRoof, 4, b.holes);

  const portals = [
    { x: -1357.70, z: 146.10, nx: -0.01, nz: -1.0, openW: 4.4, canopyW: 10.6, canopyD: 2.85, signed: true },
    { x: -1299.30, z: 209.10, nx: 1.0, nz: -0.01, openW: 3.8, canopyW: 8.4, canopyD: 2.55, signed: true },
  ];
  const signPlacements = [];

  // 2. Contemporary 2025 Purdue Discovery Park District facades:
  //    Alternating vertical brick, matte-charcoal architectural panel & cream precast bays,
  //    tall black-mullion windows, projecting dark-steel balconies & cantilevered parapet overhang
  visitRingEdges(m, b.ring, b.y, 6.0, (wall, e) => {
    const { span, nx, nz, mx, mz } = e;

    // Continuous cream precast floor-slab bands & crisp cantilevered charcoal roof parapet overhang
    wall.box(span + 0.24, 0.28, 0.30, 0, 4.55, 0.12, P.twPrecast, 3);
    for (const fy of [7.80, 11.05, 14.30]) {
      wall.box(span + 0.16, 0.20, 0.22, 0, fy, 0.08, P.twPrecast, 3);
    }
    // Crisp cantilevered dark-charcoal parapet cornice (17.55..18.20) with precast underside soffit
    wall.box(span + 0.50, 0.14, 0.62, 0, 17.58, 0.26, P.twPrecastShade, 4);
    wall.box(span + 0.56, 0.56, 0.66, 0, 17.92, 0.28, P.twCharcoal, 0);
    wall.box(span + 0.60, 0.08, 0.70, 0, 18.20, 0.28, P.twBlack, 0);

    // Major bay divisions (~8.6m alternating warm brick / sleek charcoal panel / precast pier accents)
    const isThirdSt = nz < -0.85 && mz < 152;
    const isEastFace = nx > 0.85 && mx > -1312;
    const isCourtyardFace =
      (nz > 0.85 && Math.abs(mz - 162.3) < 3.0) ||
      (nz < -0.85 && mz > 180 && mz < 190);
    const hasBalconies = isThirdSt || isEastFace || isCourtyardFace;

    const moduleW = 8.4;
    const mods = Math.max(1, Math.floor((span - 1.2) / moduleW));
    const modStep = (span - 0.8) / mods;

    for (let mi = 0; mi < mods; mi++) {
      const uMod = -((mods - 1) * 0.5) * modStep + mi * modStep;
      const [mwx, mwz] = wall.worldPoint(uMod, 0.1);
      const isCharcoalBay = (mi + e.i) % 3 === 1;
      const isPrecastAccent = (mi + e.i) % 3 === 2 && modStep > 7.0;

      // Proud vertical architectural cladding panels for alternating contemporary material rhythm
      if (isCharcoalBay) {
        wall.box(modStep - 0.36, 13.02, 0.18, uMod, 11.06, 0.07, P.twCharcoal, 0);
        // Subtle horizontal charcoal panel reveal trim
        for (const ry of [6.18, 9.42, 12.68, 15.92]) {
          wall.box(modStep - 0.30, 0.06, 0.21, uMod, ry, 0.09, P.twCharcoalMid, 0);
        }
      } else if (isPrecastAccent) {
        // Flanking bright cream precast vertical accent pilasters framing brick bay
        for (const s of [-1, 1]) {
          wall.box(0.56, 13.02, 0.22, uMod + s * (modStep * 0.5 - 0.30), 11.06, 0.09, P.twPrecast, 3);
        }
      }

      // Ground-floor glazing: Double-height Leasing Lobby & 24/7 Fitness/Study Lounge on Third St & East Corner
      const isLeasingZone =
        (isThirdSt && mwx > -1369 && mwx < -1309) ||
        (isEastFace && ((mwz > 146 && mwz < 161) || (mwz > 195 && mwz < 224)));

      let nearPortal = false;
      for (const p of portals) {
        if (Math.hypot(mwx - p.x, mwz - p.z) < p.openW * 0.5 + 3.0) {
          nearPortal = true;
          break;
        }
      }

      if (isLeasingZone && !nearPortal) {
        // Double-height glazed Leasing Lobby / 24/7 Fitness & Study Lounge storefront (y = 0.25..7.55)
        const gw = modStep - 0.85;
        wall.box(gw + 0.16, 7.25, 0.12, uMod, 3.90, 0.06, P.twBlack, 0);
        const f1Tag = windowFinish(true, mwx, b.y + 2.2, mwz, 'lobby');
        const f2Tag = windowFinish(true, mwx, b.y + 6.0, mwz, 'curtain');
        wall.quad(gw, 3.85, uMod, 2.25, 0.14, P.glassWarmB, f1Tag);
        wall.quad(gw, 2.68, uMod, 6.12, 0.14, P.glassWarmA, f2Tag);
        // Sleek black aluminum curtain-wall mullions & horizontal spandrel bar
        wall.box(gw + 0.20, 0.42, 0.22, uMod, 4.46, 0.12, P.twBlack, 0);
        wall.box(gw + 0.22, 0.10, 0.24, uMod, 4.46, 0.14, P.twGold, 0);
        for (const sub of [-0.25, 0.25]) {
          wall.quad(0.08, 7.15, uMod + sub * gw, 3.90, 0.16, P.twBlack, 0);
        }
      } else if (!nearPortal) {
        // Crisp 1st-floor modern apartment / amenity windows
        for (const sub of [-0.24, 0.24]) {
          const su = uMod + sub * modStep;
          const [wx, wz] = wall.worldPoint(su, 0.1);
          const warm = hash01(wx, 2.3, wz) < 0.60;
          wall.quad(1.95, 2.35, su, 2.40, 0.07, P.twBlack, 0);
          wall.quad(1.80, 2.20, su, 2.40, 0.10, warm ? P.glassWarmA : P.glassCoolA, windowFinish(warm, wx, b.y + 2.4, wz, 'lobby'));
          wall.quad(0.06, 2.20, su, 2.40, 0.12, P.twBlack, 0);
        }
      }

      // Upper 4 stories (Floors 2-5): Tall black-mullion modern apartment windows + private balconies!
      const floorSpecs = isLeasingZone && !nearPortal
        ? [[9.42, 7.80], [12.68, 11.05], [15.92, 14.30]]
        : [[6.18, 4.55], [9.42, 7.80], [12.68, 11.05], [15.92, 14.30]];

      const balcHere = hasBalconies && (mi % 2 === 0) && mwx > -1370.5;

      for (const [wy, slabY] of floorSpecs) {
        if (balcHere) {
          // Projecting contemporary apartment balcony with dark-steel railings & tall sliding glass doors
          const bw = Math.min(3.8, modStep - 1.6);
          const bd = 1.22;
          const [wx, wz] = wall.worldPoint(uMod, 0.2);
          const warm = hash01(wx, wy, wz) < 0.62;
          const fTag = windowFinish(warm, wx, b.y + wy, wz, 'dorm');

          // Sliding glass balcony door pair behind railing
          wall.quad(bw - 0.55, 2.30, uMod, slabY + 1.24, 0.16, P.twBlack, 0);
          wall.quad(bw - 0.72, 2.16, uMod, slabY + 1.24, 0.185, warm ? P.glassWarmA : P.glassCoolB, fTag);
          wall.quad(0.065, 2.16, uMod, slabY + 1.24, 0.205, P.twBlack, 0);

          // Cantilevered precast balcony deck slab
          wall.box(bw, 0.22, bd, uMod, slabY + 0.06, bd * 0.5 + 0.04, P.twPrecastShade, 4);
          wall.box(bw + 0.04, 0.08, bd + 0.04, uMod, slabY + 0.17, bd * 0.5 + 0.04, P.twBlack, 0);

          // Dark-steel perimeter handrail, corner posts & vertical pickets
          const rY = slabY + 1.12;
          const rOut = bd + 0.02;
          wall.box(bw, 0.065, 0.065, uMod, rY, rOut, P.twBlack, 0);
          wall.box(bw, 0.045, 0.045, uMod, slabY + 0.30, rOut, P.twBlack, 0);
          for (const s of [-1, 1]) {
            const su = uMod + s * (bw * 0.5 - 0.03);
            wall.box(0.065, 0.065, bd, su, rY, bd * 0.5 + 0.04, P.twBlack, 0);
            wall.box(0.065, 0.96, 0.065, su, slabY + 0.64, rOut, P.twBlack, 0);
          }
          // Vertical steel railing pickets
          const pickets = 5;
          for (let pk = 1; pk < pickets; pk++) {
            const pu = uMod - bw * 0.5 + (pk / pickets) * bw;
            wall.box(0.035, 0.84, 0.035, pu, slabY + 0.70, rOut, P.twBlack, 0);
          }

          // Flanking slim bedroom window if module is wide enough
          if (modStep > 7.4) {
            for (const s of [-1, 1]) {
              const fu = uMod + s * (modStep * 0.36);
              const [fwx, fwz] = wall.worldPoint(fu, 0.1);
              const fWarm = hash01(fwx, wy + 1, fwz) < 0.54;
              wall.quad(1.16, 2.02, fu, wy, 0.16, P.twBlack, 0);
              wall.quad(1.04, 1.90, fu, wy, 0.185, fWarm ? P.glassWarmB : P.glassCoolA, windowFinish(fWarm, fwx, b.y + wy, fwz, 'dorm'));
            }
          }
        } else {
          // Crisp twin tall black-mullion contemporary apartment windows
          for (const sub of [-0.24, 0.24]) {
            const su = uMod + sub * modStep;
            const [wx, wz] = wall.worldPoint(su, 0.1);
            const h = hash01(wx, wy, wz);
            const warm = h < 0.60;
            const gCol = warm ? (h < 0.30 ? P.glassWarmA : P.glassWarmB) : (h < 0.80 ? P.glassCoolA : P.glassCoolB);
            const fTag = windowFinish(warm, wx, b.y + wy, wz, 'dorm');
            const winW = Math.min(2.15, modStep * 0.36);
            wall.quad(winW + 0.14, 2.08, su, wy, 0.16, P.twBlack, 0);
            wall.quad(winW, 1.94, su, wy, 0.185, gCol, fTag);
            wall.quad(0.055, 1.94, su, wy, 0.205, P.twBlack, 0);
            wall.quad(winW, 0.05, su, wy + 0.42, 0.205, P.twBlack, 0);
          }
        }
      }
    }
  });

  // 3. Rooftop mechanical screen enclosures (strictly inside x >= -1368)
  for (const [rx, rz, rw, rd] of [
    [-1348.0, 154.0, 14.5, 5.2],
    [-1307.2, 208.0, 5.4, 14.0],
    [-1348.0, 229.0, 13.5, 5.0],
  ]) {
    m.wbox(rw, 1.95, rd, rx, wallTop + 1.02, rz, P.twCharcoalMid, 0);
    m.wbox(rw + 0.18, 0.12, rd + 0.18, rx, wallTop + 2.02, rz, P.twBlack, 0);
  }

  // 4. Sleek matte-black & Purdue Old Gold cantilevered entrance canopies + lobby vestibules
  for (const p of portals) {
    const pf = m.wallFrame(p.x, b.y, p.z, p.nx, p.nz);
    addGroundedVestibule(pf, b.y, world, {
      openW: p.openW,
      openH: 3.15,
      canopyW: p.canopyW,
      canopyD: p.canopyD,
      canopyBot: 4.05,
      canopyThick: 0.58,
      canopyColor: P.twBlack,
      trimColor: P.goldPurdue,
      trimFinish: 0,
      postColor: P.twPrecast,
      postFinish: 3,
      cantilever: true,
      signList: p.signed ? signPlacements : null,
      signW: Math.min(p.canopyW - 0.8, 7.2),
      signH: 0.52,
      glow,
    });
  }

  // 5. NE Corner Monument Sign at Third St & McCutcheon Dr (-1302.5, 143.6)
  //    Strictly clear of 3rd St sidewalk (z=140.3) and McCutcheon sidewalk (x=-1294.5)
  {
    const mx = -1302.5;
    const mz = 143.6;
    const my = groundY(mx, mz) + 0.24;
    const yaw = 0.42; // angled gracefully toward Third St & McCutcheon intersection
    m.wbox(4.6, 0.85, 0.95, mx, my + 0.10, mz, P.twPrecast, 3, yaw);
    m.wbox(4.2, 1.38, 0.48, mx, my + 1.18, mz, P.twBlack, 0, yaw);
    m.wbox(4.32, 0.10, 0.54, mx, my + 1.90, mz, P.goldPurdue, 0, yaw);
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    signPlacements.push({
      x: mx - nx * 0.26,
      y: my + 1.18,
      z: mz - nz * 0.26,
      w: 3.85,
      h: 0.96,
      yaw: yaw + Math.PI,
    });
    signPlacements.push({
      x: mx + nx * 0.26,
      y: my + 1.18,
      z: mz + nz * 0.26,
      w: 3.85,
      h: 0.96,
      yaw,
    });
    // Flanking ornamental grasses at monument base
    m.sphere(0.45, 7, 5, mx - 2.35, my + 0.42, mz + 0.6, P.foliageA, 0, 0.72);
    m.sphere(0.45, 7, 5, mx + 2.35, my + 0.42, mz - 0.6, P.foliageB, 0, 0.72);
  }

  // --------------------------------------------------------------------------
  // 3RD AND WEST LANDSCAPED OUTDOOR AMENITY COURTYARDS (STRICTLY x >= -1370!)
  // --------------------------------------------------------------------------

  // A) Primary NE Outdoor Amenity Courtyard (x = -1366..-1303, z = 164.5..180.0)
  //    Bounded by North wing (z=162.3) & Central Peninsula (z=182.3..188.6), open East!
  {
    const cx = -1334.0;
    const cz = 172.2;
    const cy = groundY(cx, cz) + 0.26;

    // Paved architectural concrete & warm limestone amenity courtyard plaza
    m.wbox(62.0, 0.68, 15.2, cx, cy - 0.32, cz, P.paverLight, 3);
    // Sleek charcoal paver accent bands running across plaza
    for (const bx of [-1355.0, -1335.0, -1312.0]) {
      m.wbox(0.55, 0.04, 14.8, bx, cy + 0.025, cz, P.twCharcoalMid, 4);
    }

    // Modern Timber-and-Steel Shade Pergola (x = -1324..-1310, z = 168.0..176.0)
    const px = -1317.0;
    const pz = 172.0;
    const py = groundY(px, pz) + 0.28;
    const pW = 14.0;
    const pD = 7.6;
    const pH = 3.25;
    // 8 matte-black steel H-columns
    for (const dx of [-6.8, -2.25, 2.25, 6.8]) {
      for (const dz of [-3.6, 3.6]) {
        m.wbox(0.22, pH + 0.4, 0.22, px + dx, py + (pH - 0.4) * 0.5, pz + dz, P.twBlack, 0);
      }
    }
    // Perimeter black steel roof beams
    for (const dz of [-3.6, 3.6]) {
      m.wbox(pW + 0.4, 0.26, 0.22, px, py + pH, pz + dz, P.twBlack, 0);
    }
    for (const dx of [-6.8, 6.8]) {
      m.wbox(0.22, 0.26, pD + 0.3, px + dx, py + pH, pz, P.twBlack, 0);
    }
    // 18 warm cedar timber shade rafters across pergola roof
    const slats = 18;
    for (let i = 0; i < slats; i++) {
      const sx = px - pW * 0.48 + (i / (slats - 1)) * (pW * 0.96);
      m.wbox(0.11, 0.18, pD + 0.55, sx, py + pH + 0.16, pz, P.woodCedar, 0);
    }
    // Warm suspended pergola accent glow bars
    for (const dz of [-1.8, 1.8]) {
      glow.box(pW - 2.4, 0.05, 0.08, px, py + pH - 0.10, pz + dz, P.lampWarm);
    }
    // 4 modern picnic/study tables shaded underneath pergola
    for (const [tx, tz] of [
      [-1321.0, 170.2],
      [-1321.0, 173.8],
      [-1313.0, 170.2],
      [-1313.0, 173.8],
    ]) {
      addPicnicTable(m, tx, tz, py + 0.02, 0, true);
    }

    // Contemporary Circular Outdoor Fire-Pit Lounge centered at (-1345.0, 172.4)
    const fx = -1345.0;
    const fz = 172.4;
    const fy = groundY(fx, fz) + 0.28;
    addFirePit(m, glow, fx, fz, fy + 0.02, {
      radius: 1.42,
      wallH: 0.52,
      wallColor: P.twCharcoalMid,
      wallFinish: 4,
      capColor: P.twPrecast,
      capFinish: 3,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.20;
      const bx = fx + Math.cos(a) * 3.25;
      const bz = fz + Math.sin(a) * 3.25;
      const yaw = Math.atan2(fx - bx, fz - bz);
      addLoungeBench(m, bx, bz, fy + 0.02, yaw, 1.60, true);
    }
    // Curved cream precast lounge seat wall framing the west side of the fire pit (x >= -1351)
    addCurvedSeatWall(m, fx, fz, 5.45, Math.PI * 0.65, Math.PI * 1.35, 6, fy + 0.02, P.twCharcoalMid, P.twPrecast, 3);

    // Ornamental raised planter beds along courtyard perimeter (all x >= -1364)
    for (const [plx, plz, plw] of [
      [-1358.0, 165.8, 6.0],
      [-1334.0, 165.8, 6.4],
      [-1358.0, 179.0, 6.0],
      [-1334.0, 179.0, 6.4],
      [-1305.2, 165.8, 4.4],
      [-1305.2, 178.8, 4.4],
    ]) {
      addPlanterBed(m, plx, plz, groundY(plx, plz) + 0.28, plw, 1.35, 0, true);
    }

    // Black steel bike racks along east courtyard entry & Third St frontage (x >= -1344)
    addBikeRack(m, -1304.8, 172.0, groundY(-1304.8, 172.0) + 0.26, Math.PI * 0.5, 6);
    addBikeRack(m, -1336.0, 143.6, groundY(-1336.0, 143.6) + 0.24, 0, 6);
    addBikeRack(m, -1296.6, 224.0, groundY(-1296.6, 224.0) + 0.24, Math.PI * 0.5, 5);

    // Warm modern bollard lights lining the NE Amenity Courtyard & McCutcheon edge
    for (const [bx, bz] of [
      [-1363.5, 168.0],
      [-1363.5, 176.5],
      [-1345.0, 166.2],
      [-1345.0, 178.6],
      [-1328.0, 166.2],
      [-1328.0, 178.6],
      [-1308.5, 168.0],
      [-1308.5, 176.5],
      [-1297.0, 186.0],
      [-1297.0, 198.0],
      [-1297.0, 218.0],
      [-1297.0, 231.0],
    ]) {
      addModernBollard(m, glow, bx, bz, groundY(bx, bz) + 0.26);
    }
  }

  // B) Secondary SE Quiet Garden Courtyard (x = -1366..-1319, z = 204.8..218.5, strictly x >= -1366!)
  {
    const gx = -1342.0;
    const gz = 211.6;
    const gy = groundY(gx, gz) + 0.26;
    m.wbox(44.0, 0.65, 11.4, gx, gy - 0.30, gz, P.paverLight, 3);
    for (const tx of [-1355.0, -1342.0, -1329.0]) {
      addPicnicTable(m, tx, gz, gy + 0.02, 0, true);
    }
    for (const [plx, plz] of [
      [-1356.0, 206.8],
      [-1328.0, 206.8],
      [-1356.0, 216.4],
      [-1328.0, 216.4],
    ]) {
      addPlanterBed(m, plx, plz, groundY(plx, plz) + 0.26, 5.4, 1.25, 0, true);
    }
    for (const [bx, bz] of [
      [-1361.5, 211.6],
      [-1348.5, 206.8],
      [-1335.5, 216.4],
      [-1322.5, 211.6],
    ]) {
      addModernBollard(m, glow, bx, bz, groundY(bx, bz) + 0.26);
    }
  }

  const structMesh = m.build(material, '3rd and West Structure');
  if (structMesh) group.add(structMesh);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);

  // Compact 512x128 CanvasTexture signage for 3rd and West (canopies + NE monument sign)
  const twSign = buildCanvasSign(
    '3rd and West Signage',
    {
      bg: '#1b1e23',
      accentBar: P.goldPurdue,
      border: '#5e5546',
      fg: '#f7f3ea',
      font: '800 44px system-ui, sans-serif',
      title: '3RD & WEST',
      sub: '1401 THIRD ST. · PURDUE RESIDENCES',
      subColor: '#d9c088',
      subFont: '700 18px system-ui, sans-serif',
    },
    signPlacements,
  );
  if (twSign) {
    scene.add(twSign.mesh);
    signEntries.push(twSign);
  }

  return { group, structMesh };
}

// ============================================================================
// PUBLIC BUILDER ENTRYPOINT
// ============================================================================

export function buildHonorsThirdWest(scene, world, material) {
  if (!scene || !world || !Array.isArray(world.buildings)) {
    return { update() {}, dispose() {} };
  }

  const lookup = new Map(world.buildings.map((item) => [item.id, item]));
  const bNorth = lookup.get(HONORS_NORTH_ID);
  const bSouth = lookup.get(HONORS_SOUTH_ID);
  const bTW = lookup.get(THIRD_AND_WEST_ID);

  const glow = makeGlowBatch();
  const signEntries = [];
  const groups = [];
  const structMeshes = [];

  const clusters = [];
  if (bNorth || bSouth) {
    const built = buildHonorsCampus(scene, bNorth, bSouth, world, material, glow, signEntries);
    groups.push(built.group);
    clusters.push({ group: built.group, x: -495, z: 255, radius: 440 });
    if (built.structMesh) structMeshes.push(built.structMesh);
  }

  if (bTW) {
    const built = buildThirdAndWest(scene, bTW, world, material, glow, signEntries);
    groups.push(built.group);
    clusters.push({ group: built.group, x: -1340, z: 190, radius: 440 });
    if (built.structMesh) structMeshes.push(built.structMesh);
  }

  const glowBuilt = glow.build('Honors & 3rd and West Emissive Lighting');
  if (glowBuilt) {
    scene.add(glowBuilt.mesh);
  }

  let lastEvening = -1;

  function update(cameraOrEvening, tier = 1, evening) {
    if (cameraOrEvening && typeof cameraOrEvening === 'object' && cameraOrEvening.position) {
      const { x, z } = cameraOrEvening.position;
      const scale = tier === 0 ? 0.56 : tier === 1 ? 0.72 : 1.12;
      let anyVisible = false;
      for (let i = 0; i < clusters.length; i++) {
        const c = clusters[i];
        const r = c.radius * scale;
        const dx = c.x - x;
        const dz = c.z - z;
        const vis = dx * dx + dz * dz < r * r;
        c.group.visible = vis;
        if (vis) anyVisible = true;
      }
      if (glowBuilt) glowBuilt.mesh.visible = anyVisible;
      for (let i = 0; i < signEntries.length; i++) {
        signEntries[i].mesh.visible = anyVisible;
      }
    }
    const ev =
      typeof evening === 'number'
        ? evening
        : typeof cameraOrEvening === 'number'
          ? cameraOrEvening
          : (world.evening?.value ?? 0.5);
    if (Math.abs(ev - lastEvening) < 0.01) return;
    lastEvening = ev;
    const dusk = T.MathUtils.clamp((ev - 0.16) / 0.56, 0, 1);
    if (glowBuilt) {
      glowBuilt.mat.emissiveIntensity = 0.55 + dusk * 1.15;
    }
    for (let i = 0; i < signEntries.length; i++) {
      signEntries[i].mat.emissiveIntensity = 0.22 + dusk * 0.72;
    }
  }

  // Initialize glow intensities immediately to current world evening
  update(world.evening?.value ?? 0.5);

  function dispose() {
    for (const mesh of structMeshes) {
      mesh.geometry?.dispose();
    }
    for (const g of groups) {
      scene.remove(g);
    }
    if (glowBuilt) {
      scene.remove(glowBuilt.mesh);
      glowBuilt.geo.dispose();
      glowBuilt.mat.dispose();
    }
    for (const s of signEntries) {
      scene.remove(s.mesh);
      s.geo.dispose();
      s.mat.dispose();
      s.map.dispose();
    }
    structMeshes.length = 0;
    groups.length = 0;
    signEntries.length = 0;
  }

  return { update, dispose };
}
