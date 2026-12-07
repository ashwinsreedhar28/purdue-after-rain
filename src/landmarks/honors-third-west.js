import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// HONORS COLLEGE & RESIDENCES (NORTH + SOUTH) & 3RD AND WEST
// ============================================================================
// Ground-truth Purdue landmarks (Google Maps 3D + Apr 2026 Street View +
// CSO/Hanbury & SCB/Purdue official photography) replacing 3 procedural blocks:
//  1. Honors College & Residences North (OSM 470285119, 1101 Third St.)
//     Stepped Collegiate Gothic massing: 5-story East Russell St spine & corner
//     gable wings (4 red-brick stories over 1-story Indiana limestone podium +
//     5th-floor dark-clad shed/hipped dormers inside steep dark charcoal slate
//     pitched roof, ridge ~21.2m, 4 tall red-brick chimneys, stepped brick &
//     limestone gable parapets) stepping down to 4 stories (~17.8m ridge) on
//     the West U-wings & 3rd St West wing. Features full-height 5-story
//     projecting limestone-and-glass curtain-wall bays at 3rd & Russell and
//     along N Russell St, a 1.5-2 story flat-roofed projecting Honors Hall /
//     Commons glass pavilion inside North's U-courtyard opening onto a
//     brick/tan stone café dining terrace & circular Indiana-limestone fire pit
//     with curved stone seat ledges, and a 1-story flat-roofed Indiana
//     limestone 3-bay entrance colonnade on North's south 2nd St gable (NO
//     skybridge, NO metal awning).
//  2. Honors College & Residences South (OSM 518434567, 1101 Third St.)
//     Matching 5-story Collegiate Gothic south wing along N Russell St with
//     full-height projecting limestone-and-glass curtain bays, dark-clad roof
//     dormers, stepped brick/limestone gables, tall red-brick chimneys, and an
//     open-air 2nd St corridor lined with limestone-capped retaining/planter
//     seat walls, classic black Purdue lantern poles, and west U-loop bike racks.
//  3. 3rd and West (OSM 1324500897, 5 stories, 18.2m, 1401 Third St., Aug 2025)
//     Contemporary SCB student residences with ZERO projecting balconies (every
//     upper-floor window sits flush). Ground floor in dark brown/charcoal-red
//     textured brick (#4a322b / #3e2923) with floor-to-ceiling black-mullioned
//     lobby/leasing/amenity glazing around 3rd St & McCutcheon and light gray/
//     tan striated precast bays on McCormick-facing elevations. Upper floors
//     (2-5) in warm off-white/cream-tan horizontal bands (#ded6c6 / #d5ccb8)
//     with paired flush dark-framed windows linked by dark charcoal infill
//     panels (#2a2e34) into horizontal ribbons, dark brown brick vertical
//     accent piers/bays (including the high 3rd St tower pier bearing the gold
//     square "3" badge + white "rd & West" text), dark charcoal wing ends with
//     5th-floor glazed corner study lounges, cantilevered charcoal roof
//     overhangs, flat cantilevered charcoal 1401 Third St canopy, North Public
//     Entry Courtyard (red brick pavers, river-rock stormwater swales with
//     concrete stepping slabs, perennial/grass mulch beds, low wood/concrete
//     bench blocks, long black bike-rack rows), and South Private Resident
//     Courtyard (red brick patio, bright yellow café sets, black-framed lounge
//     seating, sleek outdoor kitchen bar, open lawn & hammock grove; NO pergola
//     and NO fire pit; all exterior props strictly x >= -1366).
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
  [HONORS_NORTH_ID]: 21.2,
  [HONORS_SOUTH_ID]: 21.2,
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
  honorsBrick: '#8d4c3d',
  honorsBrickDeep: '#743d31',
  limestone: '#d5cbb7',
  limestoneLight: '#e2d9c7',
  limestoneShade: '#b8ae9b',
  slateDark: '#2c313a',
  slateMid: '#3c424d',
  bronzeDark: '#262524',
  bronzeWarm: '#4c4136',
  goldPurdue: '#cfb991',

  // 3rd and West 2025 SCB palette (ground-truth Apr 2026 Street View)
  twGroundBrick: '#4a322b',
  twGroundBrickDeep: '#3e2923',
  twCream: '#ded6c6',
  twCreamWarm: '#d5ccb8',
  twCreamShade: '#bfb6a3',
  twPrecastLight: '#cbc6bb',
  twPrecastGroove: '#aba59a',
  twCharcoal: '#2a2e34',
  twCharcoalDeep: '#21252a',
  twCharcoalMid: '#3d424a',
  twBlack: '#1b1e23',
  twRoof: '#575c63',
  twStainless: '#bfc4c9',
  twYellowCafe: '#e5b82e',
  twCushion: '#dad5ca',

  // Shared glazing & landscape materials
  glassWarmA: '#e4b260',
  glassWarmB: '#f1ca7e',
  glassCoolA: '#466173',
  glassCoolB: '#58788c',
  paverLight: '#c7beae',
  paverMid: '#aba192',
  paverBrick: '#8e4d3e',
  riverRock: '#9c968b',
  riverCobble: '#7f7a71',
  woodCedar: '#8a5937',
  woodDark: '#523420',
  steelBlack: '#22252a',
  soilDark: '#3d2f23',
  lawnGreen: '#4f7a3c',
  foliageA: '#3b5b35',
  foliageB: '#4d7042',
  foliageEvergreen: '#2f4d2d',
  grassTip: '#7a8a4f',
  hammockGold: '#cfb991',
  hammockGray: '#8a8f96',
  hammockCream: '#e6dfd0',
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

// Sutherland-Hodgman clip of a 2D [x, z] ring against half-plane x >= xCut
function clipRingXGe(ring, xCut) {
  if (!ring || ring.length < 3) return [];
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const inA = a[0] >= xCut;
    const inB = b[0] >= xCut;
    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const denom = b[0] - a[0];
      const t = Math.abs(denom) > 1e-6 ? (xCut - a[0]) / denom : 0;
      out.push([xCut, a[1] + t * (b[1] - a[1])]);
    } else if (!inA && inB) {
      const denom = b[0] - a[0];
      const t = Math.abs(denom) > 1e-6 ? (xCut - a[0]) / denom : 0;
      out.push([xCut, a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }
  // Remove near-duplicate consecutive vertices
  const clean = [];
  for (const pt of out) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.02) {
      clean.push(pt);
    }
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) <= 0.02) {
    clean.pop();
  }
  return clean;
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

  if (cfg.customDraw) {
    cfg.customDraw(ctx);
  } else {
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
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: new T.Color('#ffffff'),
    emissiveIntensity: 0.45,
    roughness: 0.48,
    metalness: 0.16,
  });

  const geos = [];
  for (const p of placements) {
    const g = new T.PlaneGeometry(p.w, p.h);
    if (p.uv) {
      const [u0, v0, u1, v1] = p.uv;
      const uvAttr = g.attributes.uv;
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setXY(i, uvAttr.getX(i) > 0.5 ? u1 : u0, uvAttr.getY(i) > 0.5 ? v1 : v0);
      }
      uvAttr.needsUpdate = true;
    }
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
  if (!ring || ring.length < 3) return;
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
  const maxSq = 5.4 * 5.4;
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
// SHARED ARCHITECTURAL ENTRY & LANDSCAPE HELPERS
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
    tieRods = false,
    signList = null,
    signW = Math.min(canopyW - 0.8, 7.6),
    signH = 0.52,
    signYOff = 0.0,
    signUv = null,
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
  const padW = openW + 2.4;
  const padD = canopyD + 0.12;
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

  // Portal surround + recessed double-door glazing
  face.box(0.34, openH + 0.28, 0.42, u - openW * 0.5 - 0.17, doorY + openH * 0.5, 0.20, postColor, postFinish);
  face.box(0.34, openH + 0.28, 0.42, u + openW * 0.5 + 0.17, doorY + openH * 0.5, 0.20, postColor, postFinish);
  face.box(openW + 0.84, 0.28, 0.46, u, doorY + openH + 0.14, 0.21, trimColor, trimFinish);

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
    const su = u + s * (openW * 0.5 + 0.18);
    face.box(0.14, 0.32, 0.16, su, doorY + 2.10, 0.42, P.bronzeDark, 0);
    face.quad(0.10, 0.20, su, doorY + 2.10, 0.505, P.lampWarm, 5);
  }

  // Projecting architectural entry canopy + soffit light strip
  const cy = canopyBot + canopyThick * 0.5;
  face.box(canopyW, canopyThick, canopyD, u, cy, canopyD * 0.5, canopyColor, 0);
  face.box(canopyW + 0.14, 0.09, canopyD + 0.10, u, canopyBot + canopyThick + 0.04, canopyD * 0.5, trimColor, trimFinish);
  face.box(canopyW + 0.08, 0.06, canopyD + 0.06, u, canopyBot + 0.02, canopyD * 0.5, trimColor, trimFinish);
  face.box(canopyW - 1.2, 0.04, 0.30, u, canopyBot - 0.015, canopyD * 0.55, P.lampWarm, 5);

  if (glow) {
    const [lx, lz] = face.worldPoint(u, canopyD * 0.55);
    glow.box(canopyW - 1.6, 0.04, 0.18, lx, bY + canopyBot - 0.025, lz, P.lampWarm, face.angle);
  }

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
  } else if (tieRods) {
    for (const s of [-1, 1]) {
      const tu = u + s * (canopyW * 0.36);
      face.box(0.07, 0.07, canopyD * 0.85, tu, canopyBot + canopyThick + 0.45, canopyD * 0.42, P.twBlack, 0);
    }
  }

  if (signList) {
    const [sx, sz] = face.worldPoint(u, canopyD + 0.075);
    signList.push({
      x: sx,
      y: bY + cy + signYOff,
      z: sz,
      w: signW,
      h: signH,
      yaw: face.angle,
      uv: signUv || null,
    });
  }
}

// 1-story flat-roofed Indiana limestone entrance colonnade/portal (Honors North 2nd St south gable)
// 3 recessed glazed bays + central double glass doors, NO projecting metal awning
function addLimestoneColonnadePortal(face, bY, world, glow) {
  const totalW = 9.4;
  const projD = 1.95;
  const colTop = 3.55;
  const roofTop = 4.32;

  const gAt = (uu, oo) => {
    const [wx, wz] = face.worldPoint(uu, oo);
    return (world ? world.ground(wx, wz) : bY) - bY;
  };
  const gWall = gAt(0, 0.25);
  const gOut = gAt(0, projD + 0.35);
  const gMin = Math.min(gWall, gOut);
  const floorY = Math.max(gWall, gOut) + 0.08;

  // Grounded Indiana limestone terrace plinth & adaptive entry steps
  const skirt = Math.max(0.8, floorY - (gMin - 0.85));
  face.box(totalW + 0.4, skirt, projD + 0.25, 0, floorY - skirt * 0.5, (projD + 0.25) * 0.5, P.limestoneShade, 3);
  const drop = floorY - gOut;
  if (drop > 0.18 && drop < 1.8) {
    const steps = Math.min(4, Math.max(1, Math.round(drop / 0.17)));
    for (let s = 0; s < steps; s++) {
      const sy = floorY - ((s + 1) / (steps + 1)) * drop;
      const sh = Math.max(0.35, sy - (gMin - 0.65));
      face.box(totalW - 0.4, sh, 0.40, 0, sy - sh * 0.5, projD + 0.30 + s * 0.38, P.limestoneLight, 3);
    }
  }

  // Flat-roofed Indiana limestone entablature & parapet coping (NO projecting metal awning!)
  face.box(totalW + 0.16, 0.62, projD + 0.16, 0, colTop + 0.31, projD * 0.5, P.limestone, 3);
  face.box(totalW + 0.38, 0.18, projD + 0.32, 0, roofTop - 0.05, projD * 0.5, P.limestoneLight, 3);
  face.box(totalW - 0.3, 0.08, projD - 0.25, 0, roofTop - 0.12, projD * 0.5, P.slateMid, 2);

  // 4 square Indiana-limestone columns forming 3 recessed glazed bays
  const colPositions = [-4.35, -1.55, 1.55, 4.35];
  for (const cu of colPositions) {
    const pG = gAt(cu, projD - 0.26);
    const pBot = Math.min(floorY, pG) - 0.65;
    const pH = Math.max(1.2, colTop - pBot);
    face.box(0.52, pH, 0.52, cu, pBot + pH * 0.5, projD - 0.26, P.limestone, 3);
    face.box(0.66, 0.36, 0.66, cu, floorY + 0.18, projD - 0.26, P.limestoneShade, 3);
    face.box(0.64, 0.20, 0.64, cu, colTop - 0.10, projD - 0.26, P.limestoneLight, 3);
  }
  // Solid limestone end return pilasters tying colonnade cleanly to gable wall
  for (const side of [-1, 1]) {
    face.box(0.46, colTop - floorY + 0.6, projD - 0.4, side * 4.45, (colTop + floorY - 0.6) * 0.5, projD * 0.48, P.limestone, 3);
  }

  // 3 recessed glazed bays behind the limestone colonnade (center bay = double glass doors)
  const baySpecs = [
    { u: -2.95, w: 2.35, isDoor: false },
    { u: 0.0, w: 2.65, isDoor: true },
    { u: 2.95, w: 2.35, isDoor: false },
  ];
  const bayH = Math.max(2.6, colTop - floorY - 0.10);
  for (const bay of baySpecs) {
    const [wx, wz] = face.worldPoint(bay.u, 0.25);
    const tag = windowFinish(true, wx, bY + floorY + 1.5, wz, 'lobby');
    face.box(bay.w + 0.16, bayH, 0.16, bay.u, floorY + bayH * 0.5, 0.26, P.bronzeDark, 0);
    face.quad(bay.w, bayH - 0.12, bay.u, floorY + bayH * 0.5, 0.36, bay.isDoor ? P.glassWarmB : P.glassWarmA, tag);
    face.quad(0.065, bayH, bay.u, floorY + bayH * 0.5, 0.38, P.bronzeDark, 0);
    face.quad(bay.w, 0.075, bay.u, floorY + 2.20, 0.38, P.bronzeDark, 0);
    if (bay.isDoor) {
      face.quad(bay.w, 0.24, bay.u, floorY + 0.12, 0.38, P.bronzeDark, 0);
      for (const s of [-1, 1]) {
        face.quad(0.76, 0.055, bay.u + s * 0.52, floorY + 1.06, 0.40, P.limestoneLight, 0);
      }
    } else {
      face.box(bay.w + 0.24, 0.48, 0.28, bay.u, floorY + 0.24, 0.34, P.limestone, 3);
    }
  }

  // Subtle recessed soffit lights under the limestone colonnade ceiling
  if (glow) {
    for (const lu of [-2.95, 0.0, 2.95]) {
      const [lx, lz] = face.worldPoint(lu, projD * 0.52);
      glow.box(0.55, 0.04, 0.22, lx, bY + colTop - 0.03, lz, P.lampWarm, face.angle);
    }
  }
}

// Full-height 5-story projecting Indiana-limestone & glass curtain-wall bay (Honors North & South)
function addLimestoneCurtainBay(face, u, bayW, projD, heightH, bY) {
  // Base limestone watertable plinth
  face.box(bayW + 0.16, 1.35, projD + 0.14, u, 0.25, projD * 0.5, P.limestoneShade, 3);
  // Backing structural enclosure (limestone side cheeks)
  for (const s of [-1, 1]) {
    face.box(0.56, heightH + 0.5, projD + 0.08, u + s * (bayW * 0.5 - 0.28), heightH * 0.5 + 0.1, projD * 0.5, P.limestone, 3);
  }
  // Top limestone cornice & parapet cap
  face.box(bayW + 0.34, 0.52, projD + 0.28, u, heightH + 0.18, projD * 0.5 + 0.04, P.limestoneLight, 3);
  face.box(bayW + 0.10, 0.16, projD + 0.08, u, heightH + 0.46, projD * 0.5, P.limestone, 3);

  // Dark-bronze glazed curtain wall across all 5 stories + horizontal limestone spandrel bands
  const glassW = bayW - 1.12;
  const spandrels = [4.15, 7.35, 10.55, 13.75];
  const bands = [
    [0.95, 3.92, 'lobby'],
    [4.42, 7.12, 'curtain'],
    [7.62, 10.32, 'curtain'],
    [10.82, 13.52, 'curtain'],
    [14.02, heightH - 0.12, 'curtain'],
  ];
  const [gwx, gwz] = face.worldPoint(u, projD);
  face.box(glassW + 0.10, heightH - 0.95, projD - 0.12, u, (heightH + 0.95) * 0.5, projD * 0.5 - 0.04, P.bronzeDark, 0);

  for (const [y0, y1, kind] of bands) {
    const bh = y1 - y0;
    const cy = (y0 + y1) * 0.5;
    const warm = kind === 'lobby' || hash01(gwx, cy, gwz) < 0.78;
    const col = warm ? (kind === 'lobby' ? P.glassWarmB : P.glassWarmA) : P.glassCoolB;
    face.quad(glassW, bh, u, cy, projD + 0.03, col, windowFinish(warm, gwx, bY + cy, gwz, kind));
    // Vertical multi-pane curtain-wall mullions
    const panes = Math.max(3, Math.round(glassW / 1.15));
    for (let pi = 1; pi < panes; pi++) {
      const mu = u - glassW * 0.5 + (pi / panes) * glassW;
      face.quad(0.06, bh, mu, cy, projD + 0.05, P.bronzeDark, 0);
    }
    face.quad(glassW, 0.055, u, cy + bh * 0.18, projD + 0.05, P.bronzeDark, 0);
  }
  for (const sy of spandrels) {
    face.box(bayW + 0.08, 0.44, projD + 0.14, u, sy, projD * 0.5 + 0.02, P.limestoneLight, 3);
  }
}

// Circular outdoor fire pit (Indiana limestone for Honors North U-courtyard)
function addFirePit(m, glow, wx, wz, baseWorldY, opts = {}) {
  const {
    radius = 1.45,
    wallH = 0.56,
    wallColor = P.limestone,
    wallFinish = 3,
    capColor = P.limestoneLight,
    capFinish = 3,
  } = opts;

  m.cyl(radius + 0.04, radius + 0.08, wallH + 0.45, 16, wx, baseWorldY + (wallH - 0.45) * 0.5, wz, wallColor, wallFinish);
  const segs = 12;
  const capR = radius - 0.12;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const cx = wx + Math.cos(a) * capR;
    const cz = wz + Math.sin(a) * capR;
    const segW = (2 * Math.PI * capR) / segs + 0.08;
    m.wbox(segW, 0.11, 0.42, cx, baseWorldY + wallH + 0.04, cz, capColor, capFinish, -a + Math.PI * 0.5);
  }
  const pitY = baseWorldY + wallH - 0.08;
  m.cyl(radius - 0.34, radius - 0.34, 0.16, 12, wx, pitY, wz, P.emberChar, 0);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + 0.25;
    m.wbox(0.86, 0.11, 0.12, wx + Math.cos(a) * 0.14, pitY + 0.11, wz + Math.sin(a) * 0.14, P.emberChar, 0, a, 0.18);
  }
  glow.cyl(radius - 0.46, radius - 0.40, 0.09, 10, wx, pitY + 0.08, wz, P.emberHot);
  glow.sphere(0.44, 8, 6, wx, pitY + 0.18, wz, P.emberBright, 0.65);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.4;
    glow.sphere(0.20, 6, 5, wx + Math.cos(a) * 0.32, pitY + 0.14, wz + Math.sin(a) * 0.32, P.emberHot, 0.55);
  }
}

// Wood-slat Adirondack lounge bench facing yaw
function addLoungeBench(m, wx, wz, baseWorldY, yaw, len = 1.60) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const pt = (u, d) => [wx + u * cos + d * sin, wz - u * sin + d * cos];
  for (const s of [-1, 1]) {
    const [lx, lz] = pt(s * (len * 0.42), 0);
    m.wbox(0.09, 0.44, 0.62, lx, baseWorldY + 0.22, lz, P.woodDark, 0, yaw);
    const [ax, az] = pt(s * (len * 0.45), 0.02);
    m.wbox(0.15, 0.055, 0.70, ax, baseWorldY + 0.59, az, P.woodCedar, 0, yaw);
    const [px, pz] = pt(s * (len * 0.45), 0.26);
    m.wbox(0.07, 0.22, 0.07, px, baseWorldY + 0.48, pz, P.woodDark, 0, yaw);
  }
  const [sx, sz] = pt(0, 0.04);
  m.wbox(len - 0.10, 0.06, 0.56, sx, baseWorldY + 0.42, sz, P.woodCedar, 0, yaw, -0.10);
  const [bx, bz] = pt(0, -0.26);
  m.wbox(len - 0.12, 0.60, 0.065, bx, baseWorldY + 0.73, bz, P.woodCedar, 0, yaw, -0.26);
}

// Curved Indiana-limestone built-in seating ledge
function addCurvedSeatWall(m, cx, cz, radius, aStart, aEnd, segs, baseWorldY, wallCol, capCol, finish = 3) {
  const step = (aEnd - aStart) / segs;
  for (let i = 0; i < segs; i++) {
    const a = aStart + (i + 0.5) * step;
    const x = cx + Math.cos(a) * radius;
    const z = cz + Math.sin(a) * radius;
    const chord = Math.abs(radius * step) + 0.08;
    const yaw = -a + Math.PI * 0.5;
    m.wbox(chord, 0.82, 0.54, x, baseWorldY + 0.08, z, wallCol, finish, yaw);
    m.wbox(chord + 0.05, 0.10, 0.64, x, baseWorldY + 0.52, z, capCol, finish, yaw);
  }
}

// Outdoor café dining table & 4 chairs (Honors terrace & 3rd and West yellow patio sets)
function addCafeTableSet(m, wx, wz, baseWorldY, opts = {}) {
  const {
    tableCol = P.bronzeWarm,
    chairCol = P.bronzeDark,
    legCol = P.steelBlack,
    chairs = 4,
    rot = 0.4,
  } = opts;
  // Pedestal round café table
  m.cyl(0.28, 0.32, 0.05, 10, wx, baseWorldY + 0.025, wz, legCol, 0);
  m.cyl(0.05, 0.055, 0.72, 8, wx, baseWorldY + 0.39, wz, legCol, 0);
  m.cyl(0.56, 0.56, 0.055, 12, wx, baseWorldY + 0.76, wz, tableCol, 0);

  for (let i = 0; i < chairs; i++) {
    const a = rot + (i / chairs) * Math.PI * 2;
    const r = 0.88;
    const cx = wx + Math.cos(a) * r;
    const cz = wz + Math.sin(a) * r;
    const yaw = Math.atan2(wx - cx, wz - cz);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    // Chair seat + legs + backrest
    m.wbox(0.44, 0.045, 0.44, cx, baseWorldY + 0.46, cz, chairCol, 0, yaw);
    for (const sx of [-0.18, 0.18]) {
      for (const sz of [-0.18, 0.18]) {
        const lx = cx + sx * cos + sz * sin;
        const lz = cz - sx * sin + sz * cos;
        m.wbox(0.035, 0.45, 0.035, lx, baseWorldY + 0.225, lz, legCol, 0, yaw);
      }
    }
    const bx = cx - 0.20 * sin;
    const bz = cz - 0.20 * cos;
    m.wbox(0.44, 0.42, 0.045, bx, baseWorldY + 0.68, bz, chairCol, 0, yaw, -0.10);
  }
}

// Low Indiana-limestone-capped planter/retaining seat wall with evergreen shrubs
function addLimestonePlanterSeatWall(m, wx, wz, baseWorldY, w, d, yaw = 0) {
  m.wbox(w, 0.86, d, wx, baseWorldY + 0.08, wz, P.limestone, 3, yaw);
  m.wbox(w + 0.14, 0.11, d + 0.16, wx, baseWorldY + 0.54, wz, P.limestoneLight, 3, yaw);
  m.wbox(w - 0.26, 0.08, d - 0.28, wx, baseWorldY + 0.51, wz, P.soilDark, 0, yaw);

  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const count = Math.max(3, Math.round(w / 1.10));
  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
    const u = frac * (w - 0.85);
    const v = ((i % 2) * 2 - 1) * Math.min(0.20, d * 0.18);
    const sx = wx + u * cos + v * sin;
    const sz = wz - u * sin + v * cos;
    const r = 0.44 + (i % 3) * 0.06;
    const col = i % 3 === 0 ? P.foliageEvergreen : i % 3 === 1 ? P.foliageA : P.foliageB;
    m.sphere(r, 7, 5, sx, baseWorldY + 0.72, sz, col, 0, 0.74);
  }
}

// Low dark-wood / architectural concrete contemporary bench block (3rd & West North Plaza)
function addModernBenchBlock(m, wx, wz, baseWorldY, len = 2.4, yaw = 0) {
  m.wbox(len, 0.54, 0.66, wx, baseWorldY + 0.14, wz, P.twPrecastLight, 4, yaw);
  m.wbox(len - 0.14, 0.09, 0.58, wx, baseWorldY + 0.45, wz, P.woodDark, 0, yaw);
}

// Black-framed modern outdoor lounge sofa / seating set with cushions (3rd & West South Patio)
function addModernLoungeSofa(m, wx, wz, baseWorldY, yaw = 0, len = 2.15) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const pt = (u, d) => [wx + u * cos + d * sin, wz - u * sin + d * cos];
  // Black steel perimeter base & armrests
  m.wbox(len, 0.07, 0.78, wx, baseWorldY + 0.30, wz, P.steelBlack, 0, yaw);
  for (const sx of [-len * 0.46, len * 0.46]) {
    for (const sz of [-0.34, 0.34]) {
      const [lx, lz] = pt(sx, sz);
      m.wbox(0.055, 0.32, 0.055, lx, baseWorldY + 0.16, lz, P.steelBlack, 0, yaw);
    }
    const [ax, az] = pt(sx, 0);
    m.wbox(0.06, 0.30, 0.78, ax, baseWorldY + 0.46, az, P.steelBlack, 0, yaw);
  }
  const [bkx, bkz] = pt(0, -0.35);
  m.wbox(len, 0.44, 0.06, bkx, baseWorldY + 0.54, bkz, P.steelBlack, 0, yaw);
  // Warm gray/cream cushions
  m.wbox(len - 0.16, 0.16, 0.68, wx, baseWorldY + 0.41, wz, P.twCushion, 0, yaw);
  const [cx, cz] = pt(0, -0.24);
  m.wbox(len - 0.18, 0.34, 0.16, cx, baseWorldY + 0.64, cz, P.twCushion, 0, yaw, -0.14);
}

// Sleek outdoor counter / kitchen bar with grill hood & barstools (3rd & West South Patio)
function addOutdoorKitchenBar(m, wx, wz, baseWorldY, yaw = 0) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const pt = (u, d) => [wx + u * cos + d * sin, wz - u * sin + d * cos];
  // Concrete & dark-charcoal architectural counter base
  m.wbox(4.8, 0.96, 0.92, wx, baseWorldY + 0.44, wz, P.twCharcoalMid, 4, yaw);
  // Light precast stone countertop overhang (facing front +d for barstools)
  const [tx, tz] = pt(0, 0.12);
  m.wbox(5.05, 0.09, 1.24, tx, baseWorldY + 0.96, tz, P.twPrecastLight, 4, yaw);
  // Built-in stainless steel grill hood & side access doors
  const [gx, gz] = pt(-1.05, -0.05);
  m.wbox(1.12, 0.34, 0.64, gx, baseWorldY + 1.16, gz, P.twStainless, 0, yaw);
  const [fx, fz] = pt(1.15, -0.04);
  m.wbox(0.82, 0.06, 0.54, fx, baseWorldY + 1.02, fz, P.twStainless, 0, yaw);
  // 4 sleek black barstools along the front bar overhang
  for (const su of [-1.65, -0.55, 0.55, 1.65]) {
    const [sx, sz] = pt(su, 0.88);
    m.cyl(0.18, 0.20, 0.04, 8, sx, baseWorldY + 0.02, sz, P.steelBlack, 0);
    m.cyl(0.035, 0.04, 0.66, 6, sx, baseWorldY + 0.35, sz, P.steelBlack, 0);
    m.cyl(0.20, 0.19, 0.06, 8, sx, baseWorldY + 0.70, sz, P.woodCedar, 0);
  }
}

// Hammock grove cluster: timber/steel posts + catenary-slung Purdue gold / gray / cream hammocks
function addHammockGrove(m, cx, cz, baseWorldY, radius = 3.2, count = 3, rot = 0.2) {
  // Subtle circular mulch/gravel grove pad set into the lawn
  m.cyl(radius + 0.95, radius + 1.0, 0.10, 16, cx, baseWorldY - 0.02, cz, P.soilDark, 0);
  const posts = [];
  for (let i = 0; i < count; i++) {
    const a = rot + (i / count) * Math.PI * 2;
    const px = cx + Math.cos(a) * radius;
    const pz = cz + Math.sin(a) * radius;
    posts.push([px, pz]);
    // Sturdy dark-stained timber/steel hammock post with steel cap collar
    m.wbox(0.22, 2.35, 0.22, px, baseWorldY + 1.05, pz, P.woodDark, 0, a);
    m.wbox(0.26, 0.12, 0.26, px, baseWorldY + 2.24, pz, P.steelBlack, 0, a);
  }
  const palette = [P.hammockGold, P.hammockGray, P.hammockCream];
  for (let i = 0; i < count; i++) {
    const [ax, az] = posts[i];
    const [bx, bz] = posts[(i + 1) % count];
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    const col = palette[i % palette.length];
    // 5-segment catenary sling hanging cleanly between posts (y = 1.65 at ends dipping to 0.72 at center)
    const segs = 5;
    for (let s = 0; s < segs; s++) {
      const t0 = 0.08 + (s / segs) * 0.84;
      const t1 = 0.08 + ((s + 1) / segs) * 0.84;
      const tm = (t0 + t1) * 0.5;
      const yAt = (t) => baseWorldY + 0.74 + 3.4 * (t - 0.5) * (t - 0.5);
      const y0 = yAt(t0);
      const y1 = yAt(t1);
      const ym = (y0 + y1) * 0.5;
      const segLen = Math.hypot((t1 - t0) * dist, y1 - y0) + 0.04;
      const tilt = Math.atan2(y1 - y0, (t1 - t0) * dist);
      const mx = ax + dx * tm;
      const mz = az + dz * tm;
      // Fabric width tapers near post suspension ropes and widens in the middle
      const width = 0.24 + (1 - Math.abs(tm - 0.5) * 1.7) * 0.78;
      m.wbox(segLen, 0.055, width, mx, ym, mz, s === 0 || s === segs - 1 ? P.steelBlack : col, 0, yaw, 0, tilt);
    }
  }
}

// River-rock stormwater swale with smooth cobbles & flat concrete stepping-slab crossings (3rd & West)
function addRiverRockSwale(m, wx, wz, baseWorldY, len, width, yaw = 0, crossings = []) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  // Recessed gray-tan river-rock gravel bed framed by thin precast curbs
  m.wbox(len, 0.26, width, wx, baseWorldY - 0.09, wz, P.riverRock, 4, yaw);
  for (const s of [-1, 1]) {
    const cx = wx + s * (width * 0.5 + 0.08) * sin;
    const cz = wz + s * (width * 0.5 + 0.08) * cos;
    m.wbox(len + 0.16, 0.14, 0.16, cx, baseWorldY + 0.01, cz, P.twPrecastLight, 4, yaw);
  }
  // Scattered smooth river cobbles & low native sedge tufts along swale
  const cobbles = Math.max(5, Math.round(len / 2.2));
  for (let i = 0; i < cobbles; i++) {
    const u = ((i + 0.5) / cobbles - 0.5) * (len - 1.2);
    const v = ((i % 3) - 1) * (width * 0.26);
    const rx = wx + u * cos + v * sin;
    const rz = wz - u * sin + v * cos;
    m.sphere(0.24 + (i % 2) * 0.08, 6, 4, rx, baseWorldY + 0.06, rz, P.riverCobble, 4, 0.45);
    if (i % 3 === 0) {
      m.cone(0.26, 0.52, 5, rx + 0.22 * sin, baseWorldY + 0.26, rz + 0.22 * cos, P.grassTip, 0);
    }
  }
  // Flat concrete stepping slabs bridging cleanly across the stormwater swale
  for (const cu of crossings) {
    const sx = wx + cu * cos;
    const sz = wz - cu * sin;
    m.wbox(1.55, 0.14, width + 0.36, sx, baseWorldY + 0.05, sz, P.twPrecastLight, 4, yaw);
  }
}

// Perennial / ornamental grass / mulch planting bed (3rd & West courtyards)
function addPerennialMulchBed(m, wx, wz, baseWorldY, len, width, yaw = 0) {
  m.wbox(len, 0.22, width, wx, baseWorldY - 0.04, wz, P.soilDark, 0, yaw);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const count = Math.max(3, Math.round(len / 1.45));
  for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count - 0.5) * (len - 0.8);
    const v = ((i % 2) * 2 - 1) * Math.min(0.32, width * 0.24);
    const px = wx + u * cos + v * sin;
    const pz = wz - u * sin + v * cos;
    if (i % 2 === 0) {
      m.sphere(0.38 + (i % 3) * 0.06, 6, 4, px, baseWorldY + 0.24, pz, i % 4 === 0 ? P.foliageA : P.foliageB, 0, 0.65);
    } else {
      m.cone(0.30, 0.66, 5, px, baseWorldY + 0.36, pz, P.grassTip, 0);
    }
  }
}

// Black steel inverted-U loop bike rack row on grounded pad
function addBikeRack(m, wx, wz, baseWorldY, yaw = 0, hoops = 6) {
  const len = hoops * 0.72 + 0.48;
  m.wbox(len, 0.14, 0.92, wx, baseWorldY + 0.02, wz, P.paverMid, 4, yaw);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  for (let i = 0; i < hoops; i++) {
    const u = -((hoops - 1) * 0.5) * 0.72 + i * 0.72;
    const cx = wx + u * cos;
    const cz = wz - u * sin;
    for (const s of [-0.30, 0.30]) {
      const lx = cx + s * sin;
      const lz = cz + s * cos;
      m.wbox(0.05, 0.78, 0.05, lx, baseWorldY + 0.45, lz, P.steelBlack, 0, yaw);
    }
    m.wbox(0.05, 0.055, 0.65, cx, baseWorldY + 0.84, cz, P.steelBlack, 0, yaw);
  }
}

// Classic black Purdue lantern pedestrian light pole (Honors courtyard & 2nd St corridor)
function addPurdueLanternPole(m, glow, wx, wz, baseWorldY) {
  m.cyl(0.16, 0.23, 0.62, 8, wx, baseWorldY + 0.22, wz, P.steelBlack, 0);
  m.cyl(0.065, 0.095, 3.10, 8, wx, baseWorldY + 1.95, wz, P.steelBlack, 0);
  m.cyl(0.18, 0.10, 0.14, 6, wx, baseWorldY + 3.52, wz, P.steelBlack, 0);
  // 4-sided lantern glass housing + dark pagoda lantern roof + finial
  glow.box(0.30, 0.44, 0.30, wx, baseWorldY + 3.80, wz, P.lampWarm);
  for (const [dx, dz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
    m.wbox(0.035, 0.46, 0.035, wx + dx, baseWorldY + 3.80, wz + dz, P.steelBlack, 0);
  }
  m.cone(0.30, 0.22, 4, wx, baseWorldY + 4.13, wz, P.steelBlack, 0);
  m.cyl(0.025, 0.04, 0.16, 6, wx, baseWorldY + 4.28, wz, P.steelBlack, 0);
}

// Sleek modern bollard light (3rd and West)
function addModernBollard(m, glow, wx, wz, baseWorldY) {
  m.cyl(0.09, 0.10, 0.72, 8, wx, baseWorldY + 0.33, wz, P.twBlack, 0);
  glow.cyl(0.085, 0.085, 0.17, 8, wx, baseWorldY + 0.77, wz, P.lampWarm);
  m.cyl(0.095, 0.095, 0.065, 8, wx, baseWorldY + 0.89, wz, P.twBlack, 0);
}

// ============================================================================
// 1. HONORS COLLEGE & RESIDENCES (NORTH + SOUTH + COURTYARDS + 2ND ST)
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

  // Build one Honors Collegiate Gothic building (North stepped 5/4 stories, South 5 stories)
  function buildHonorsWing(b, opts) {
    const { isNorth, signList, portals, chimneys, commonsCheck, curtainBays = [] } = opts;
    const baseY = b.y - 1.7;
    const plinthTop = b.y + 0.90;
    const podiumTop = b.y + 4.15;
    const eaves4H = 14.00; // 4-story West U-wings & 3rd St West wing (~17.8m ridge)
    const eaves5H = 17.20; // 5-story East Russell St spine & corner gable wings (~21.2m ridge)

    // 1. Stepped real-world massing:
    //    1-story Indiana-limestone water-table podium + red brick stories + steep dark charcoal slate roof
    m.extrudeRing(b.ring, baseY, plinthTop - baseY, P.limestoneShade, 3, b.holes);
    m.extrudeRing(b.ring, plinthTop, podiumTop - plinthTop, P.limestone, 3, b.holes);

    if (isNorth) {
      // Full footprint rises to 4-story eaves (14.0m) with pitched slate roof (ridge 17.8m)
      m.extrudeRing(b.ring, podiumTop, (b.y + eaves4H) - podiumTop, P.honorsBrick, 1, b.holes);
      addPitchedRoof(m, b.ring, b.y + eaves4H - 0.06, 3.80, 0.46, P.slateDark);

      // East Russell St Spine & corner gable wings (x >= -496.0) step up to 5 stories (eaves 17.2m, ridge 21.2m)
      const eastSpine = clipRingXGe(b.ring, -496.0);
      if (eastSpine.length >= 3) {
        m.extrudeRing(eastSpine, b.y + eaves4H, eaves5H - eaves4H, P.honorsBrick, 1);
        addPitchedRoof(m, eastSpine, b.y + eaves5H - 0.06, 4.00, 0.48, P.slateDark);
        // Clean limestone eaves trim along the two west-facing step-down walls above the 4-story U-wings
        for (const [z0, z1] of [[166.5, 178.7], [220.7, 232.4]]) {
          const zMid = (z0 + z1) * 0.5;
          const zLen = z1 - z0;
          m.wbox(0.32, 0.34, zLen + 0.2, -496.02, b.y + eaves5H - 0.14, zMid, P.limestoneLight, 3);
        }
      }
    } else {
      // Honors South along N Russell St is full 5 stories (eaves 17.2m, ridge 21.2m)
      m.extrudeRing(b.ring, podiumTop, (b.y + eaves5H) - podiumTop, P.honorsBrick, 1, b.holes);
      addPitchedRoof(m, b.ring, b.y + eaves5H - 0.06, 4.00, 0.48, P.slateDark);
    }

    // 2. Collegiate Gothic facades: stringcourses, limestone piers, double-height Commons,
    //    stepped brick/limestone gable parapets, and dark-clad shed/hipped dormers
    visitRingEdges(m, b.ring, b.y, 3.8, (wall, e) => {
      const { span, mx, mz, nx, nz } = e;
      const isFiveStory = !isNorth || mx >= -496.2;
      const eavesH = isFiveStory ? eaves5H : eaves4H;

      // Continuous Indiana-limestone watertable, podium cornice, upper sill band & eaves cornice
      wall.box(span + 0.16, 0.22, 0.24, 0, 0.90, 0.08, P.limestoneLight, 3);
      wall.box(span + 0.22, 0.32, 0.32, 0, 4.16, 0.12, P.limestoneLight, 3);
      if (isFiveStory) {
        wall.box(span + 0.16, 0.16, 0.22, 0, 13.95, 0.07, P.limestone, 3);
      }
      wall.box(span + 0.28, 0.36, 0.42, 0, eavesH - 0.14, 0.17, P.limestoneLight, 3);

      // Check if this edge hosts any full-height 5-story projecting limestone-and-glass curtain bay
      const edgeCurtains = curtainBays.filter((cb) => cb.edge === e.i);
      for (const cb of edgeCurtains) {
        addLimestoneCurtainBay(wall, cb.u, cb.w, cb.projD || 0.92, eavesH, b.y);
      }

      const isCommons = commonsCheck(e);
      const isSouthGableColonnade = isNorth && e.i === 29; // North south gable facing 2nd St
      const isBehindPavilion = (wx, wz) => isNorth && nx < -0.85 && wz >= 191.0 && wz <= 209.6;

      // Rhythmic vertical limestone pier bays + residential windows
      const bayPitch = 3.25;
      const bays = Math.floor((span - 1.2) / bayPitch);
      if (bays >= 1) {
        const step = (span - 1.1) / bays;
        const startU = -((bays - 1) * 0.5) * step;

        for (let bi = 0; bi < bays; bi++) {
          const u = startU + bi * step;
          const [wx, wz] = wall.worldPoint(u, 0.1);

          // Skip bays occluded by projecting full-height curtain bays
          let inCurtainBay = false;
          for (const cb of edgeCurtains) {
            if (Math.abs(u - cb.u) < cb.w * 0.5 + 0.45) {
              inCurtainBay = true;
              break;
            }
          }
          if (inCurtainBay) continue;

          // Skip ground-floor windows behind portals, limestone colonnade, or projecting Honors Hall pavilion
          let nearPortal = isSouthGableColonnade;
          if (!nearPortal) {
            for (const p of portals) {
              if (Math.hypot(wx - p.x, wz - p.z) < p.openW * 0.55 + 1.4) {
                nearPortal = true;
                break;
              }
            }
          }
          const behindPav = isBehindPavilion(wx, wz);

          // Vertical limestone pier every 3 bays
          if (bi > 0 && bi % 3 === 0) {
            wall.box(0.44, eavesH - 0.95, 0.24, u - step * 0.5, (eavesH + 0.95) * 0.5, 0.09, P.limestone, 3);
            wall.box(0.56, 0.24, 0.32, u - step * 0.5, eavesH - 0.12, 0.13, P.limestoneLight, 3);
          }

          // Floor 1 glazing
          if (!nearPortal && !behindPav) {
            if (isCommons) {
              const cw = Math.min(2.30, step - 0.55);
              wall.box(cw + 0.18, 6.45, 0.12, u, 3.85, 0.06, P.bronzeDark, 0);
              wall.quad(cw, 3.05, u, 2.25, 0.14, P.glassWarmB, windowFinish(true, wx, b.y + 2.2, wz, 'lobby'));
              wall.quad(cw, 2.40, u, 5.75, 0.14, P.glassWarmA, windowFinish(true, wx, b.y + 5.8, wz, 'curtain'));
              wall.box(cw + 0.22, 0.40, 0.20, u, 4.18, 0.11, P.limestoneLight, 3);
              wall.quad(0.07, 6.35, u, 3.85, 0.16, P.bronzeDark, 0);
              wall.box(cw + 0.28, 0.20, 0.24, u, 7.16, 0.11, P.limestoneLight, 3);
            } else {
              const w1 = Math.min(1.62, step - 0.85);
              const warm1 = hash01(wx, 1, wz) < 0.65;
              wall.box(w1 + 0.22, 0.14, 0.20, u, 1.32, 0.07, P.limestoneLight, 3);
              wall.box(w1 + 0.24, 0.18, 0.20, u, 3.48, 0.07, P.limestoneLight, 3);
              wall.quad(w1 + 0.10, 2.02, u, 2.40, 0.055, P.bronzeDark, 0);
              wall.quad(w1, 1.90, u, 2.40, 0.09, warm1 ? P.glassWarmA : P.glassCoolA, windowFinish(warm1, wx, b.y + 2.4, wz, 'lobby'));
              wall.quad(0.055, 1.90, u, 2.40, 0.11, P.bronzeDark, 0);
            }
          }

          // Upper residential dorm windows (4-story wings: Floors 2-4; 5-story spine: Floors 2-5)
          const skipFloor2 = (isCommons && !nearPortal) || behindPav;
          const allUpper = isFiveStory ? [5.75, 8.95, 12.15, 15.35] : [5.75, 8.95, 12.15];
          const floors = skipFloor2 ? allUpper.slice(1) : allUpper;
          const winW = Math.min(1.40, step - 0.95);
          for (const wy of floors) {
            const h = hash01(wx, wy, wz);
            const warm = h < 0.64;
            const gCol = warm ? (h < 0.32 ? P.glassWarmA : P.glassWarmB) : (h < 0.82 ? P.glassCoolA : P.glassCoolB);
            const fTag = windowFinish(warm, wx, b.y + wy, wz, 'dorm');
            wall.box(winW + 0.22, 0.12, 0.16, u, wy - 0.90, 0.06, P.limestoneLight, 3);
            wall.box(winW + 0.24, 0.17, 0.16, u, wy + 0.92, 0.06, P.limestoneLight, 3);
            wall.box(0.20, 0.24, 0.18, u, wy + 0.95, 0.08, P.limestone, 3);
            wall.quad(winW + 0.10, 1.72, u, wy, 0.045, P.bronzeDark, 0);
            wall.quad(winW, 1.62, u, wy, 0.08, gCol, fTag);
            wall.quad(0.05, 1.62, u, wy, 0.10, P.bronzeDark, 0);
            wall.quad(winW, 0.05, u, wy + 0.16, 0.10, P.bronzeDark, 0);
          }
        }
      }

      // Stepped brick & Indiana-limestone Collegiate Gothic gable parapet walls on signature wings
      const isSteppedGable =
        (isNorth && (e.i === 42 || e.i === 29 || e.i === 49 || e.i === 20)) ||
        (!isNorth && (e.i === 4 || e.i === 22));
      if (isSteppedGable) {
        const gw = Math.min(span * 0.44, 4.6);
        const gh = isFiveStory ? 3.55 : 3.25;
        wall.extrude([[-gw, 0], [gw, 0], [0, gh]], 1.45, 0, eavesH - 0.08, -1.36, P.honorsBrick, 1);
        // Stepped crow-stepped brick & limestone parapet blocks rising up both gable rakes
        const steps = 4;
        for (let st = 0; st < steps; st++) {
          const frac = (st + 0.5) / steps;
          const sw = (gw / steps) + 0.22;
          const sy = eavesH + frac * gh;
          const su = (1 - frac) * gw;
          for (const side of [-1, 1]) {
            wall.box(sw, 0.52, 0.36, side * su, sy - 0.12, -0.02, P.honorsBrickDeep, 1);
            wall.box(sw + 0.14, 0.16, 0.44, side * su, sy + 0.18, 0.00, P.limestoneLight, 3);
          }
        }
        // Central limestone apex finial cap
        wall.box(0.84, 0.58, 0.46, 0, eavesH + gh + 0.12, 0.00, P.limestoneLight, 3);
        // Gothic paired attic lancet window inside the gable tympanum
        wall.box(1.78, 0.14, 0.22, 0, eavesH + 0.56, 0.10, P.limestoneLight, 3);
        wall.quad(1.52, 1.56, 0, eavesH + 1.42, 0.13, P.glassWarmB, windowFinish(true, mx, b.y + eavesH + 1.4, mz, 'dorm'));
        wall.quad(0.08, 1.56, 0, eavesH + 1.42, 0.15, P.bronzeDark, 0);
      }

      // 5th-floor dark-clad shed/hipped dormers tucked cleanly inside the steep dark charcoal slate roof
      if (span >= 12.0 && !isSteppedGable) {
        const dCount = Math.max(2, Math.min(6, Math.floor(span / 8.8)));
        const dStep = (span - 4.4) / dCount;
        for (let di = 0; di < dCount; di++) {
          const du = -((dCount - 1) * 0.5) * dStep + di * dStep;
          const [dwx, dwz] = wall.worldPoint(du, -0.9);
          const dWarm = hash01(dwx, eavesH + 1.2, dwz) < 0.58;
          // Dark charcoal slate-clad shed/hipped dormer body tucked into steep roof slope
          wall.box(2.15, 1.88, 2.25, du, eavesH + 0.92, -1.08, P.slateMid, 2);
          // Shallow sloped hipped/shed dark-charcoal roof hood
          wall.box(2.42, 0.16, 2.48, du, eavesH + 1.90, -1.06, P.slateDark, 2);
          wall.extrude([[-1.18, 0], [1.18, 0], [0.72, 0.46], [-0.72, 0.46]], 2.32, du, eavesH + 1.96, -2.26, P.slateDark, 2);
          // Recessed dark-bronze paired dormer window
          wall.quad(1.52, 1.24, du, eavesH + 0.94, 0.06, P.bronzeDark, 0);
          wall.quad(1.38, 1.12, du, eavesH + 0.94, 0.085, dWarm ? P.glassWarmA : P.glassCoolB, windowFinish(dWarm, dwx, b.y + eavesH + 1.0, dwz, 'dorm'));
          wall.quad(0.06, 1.12, du, eavesH + 0.94, 0.105, P.bronzeDark, 0);
        }
      }
    });

    // 3. Tall red-brick Collegiate Gothic chimneys with stepped Indiana-limestone caps
    for (const [cx, cz] of chimneys) {
      m.wbox(1.56, 5.8, 1.26, cx, b.y + 20.1, cz, P.honorsBrickDeep, 1);
      m.wbox(1.74, 0.24, 1.44, cx, b.y + 22.65, cz, P.limestone, 3);
      m.wbox(1.92, 0.28, 1.62, cx, b.y + 23.02, cz, P.limestoneLight, 3);
      m.wbox(1.36, 0.26, 1.06, cx, b.y + 23.28, cz, P.limestone, 3);
      // Paired dark clay chimney pots
      m.cyl(0.18, 0.22, 0.44, 6, cx, b.y + 23.58, cz - 0.28, P.bronzeDark, 0);
      m.cyl(0.18, 0.22, 0.44, 6, cx, b.y + 23.58, cz + 0.28, P.bronzeDark, 0);
    }

    // 4. Grounded architectural entry portals
    for (const p of portals) {
      const pf = m.wallFrame(p.x, b.y, p.z, p.nx, p.nz);
      addGroundedVestibule(pf, b.y, world, {
        openW: p.openW,
        openH: 2.95,
        canopyW: p.canopyW,
        canopyD: p.canopyD || 2.50,
        canopyBot: p.canopyBot || 3.70,
        canopyThick: 0.54,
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

    // 5. Honors North unique projecting architectural features:
    if (isNorth) {
      // A) 1-story flat-roofed Indiana limestone entrance colonnade/portal on South Gable facing 2nd St (e29)
      //    3 recessed glazed bays + central double glass doors, NO projecting metal awning!
      const sf = m.wallFrame(-483.45, b.y, 244.65, 0.01, 1.0);
      addLimestoneColonnadePortal(sf, b.y, world, glow);

      // B) 3rd St & N Russell St NE Corner Pier wrapping the two 5-story curtain-wall bays at (-473.3, 161.1)
      m.wbox(1.15, eaves5H + 0.55, 1.15, -472.95, b.y + (eaves5H + 0.55) * 0.5 - 0.2, 160.75, P.limestone, 3);
      m.wbox(1.36, 0.52, 1.36, -472.95, b.y + eaves5H + 0.18, 160.75, P.limestoneLight, 3);

      // C) 1.5-2 story flat-roofed projecting Honors Hall / Commons glass pavilion centered inside North's U-courtyard
      //    Projects west from east courtyard wall (x = -495.8) to x = -499.4, z = 191.5..209.1
      const pavW = 17.6;
      const pavD = 3.7;
      const pavH = 7.45;
      const pavX = -495.75 - pavD * 0.5; // -497.60 (west face at -499.45)
      const pavZ = 200.3;
      const pavG = groundY(-499.5, pavZ);
      const pavBot = pavG - 0.9;

      // Grounded Indiana limestone base watertable + flat dark roof slab
      m.wbox(pavD + 0.2, (b.y + 0.95) - pavBot, pavW + 0.2, pavX, (b.y + 0.95 + pavBot) * 0.5, pavZ, P.limestoneShade, 3);
      // Backing enclosure shell (brick parapet upper band y=6.25..7.35 + overhanging limestone coping y=7.35..7.60)
      m.wbox(pavD, 1.12, pavW, pavX, b.y + 6.80, pavZ, P.honorsBrick, 1);
      m.wbox(pavD + 0.28, 0.26, pavW + 0.28, pavX, b.y + 7.46, pavZ, P.limestoneLight, 3);
      m.wbox(pavD - 0.35, 0.10, pavW - 0.35, pavX, b.y + 7.12, pavZ, P.slateMid, 2);

      // Large multi-pane floor-to-ceiling Honors Hall curtain-wall glazing on West, North & South pavilion faces
      const wf = m.wallFrame(-499.45, b.y, pavZ, -1.0, 0.0);
      // 6 slim Indiana-limestone structural piers dividing the west curtain wall into 5 dramatic glazed bays
      for (let pi = 0; pi <= 5; pi++) {
        const pu = -pavW * 0.5 + (pi / 5) * pavW;
        wf.box(0.46, 5.55, 0.52, pu, 3.60, -0.10, P.limestone, 3);
      }
      // Continuous bronze curtain wall & floor-to-ceiling multi-pane glass across all 5 bays
      for (let bi = 0; bi < 5; bi++) {
        const bu = -pavW * 0.5 + ((bi + 0.5) / 5) * pavW;
        const bw = pavW / 5 - 0.46;
        const [gwx, gwz] = wf.worldPoint(bu, 0.05);
        const isCenterDoor = bi === 2;
        wf.box(bw + 0.08, 5.40, 0.20, bu, 3.60, -0.06, P.bronzeDark, 0);
        wf.quad(bw, 2.75, bu, 2.30, 0.06, P.glassWarmB, windowFinish(true, gwx, b.y + 2.3, gwz, 'lobby'));
        wf.quad(bw, 2.25, bu, 5.10, 0.06, P.glassWarmA, windowFinish(true, gwx, b.y + 5.1, gwz, 'curtain'));
        // Multi-pane dark bronze mullions + mid-height transom
        wf.quad(bw, 0.14, bu, 3.82, 0.08, P.bronzeDark, 0);
        wf.quad(0.06, 5.30, bu - bw * 0.25, 3.60, 0.08, P.bronzeDark, 0);
        wf.quad(0.06, 5.30, bu + bw * 0.25, 3.60, 0.08, P.bronzeDark, 0);
        if (isCenterDoor) {
          wf.quad(0.08, 2.65, bu, 2.22, 0.085, P.bronzeDark, 0);
          wf.quad(bw, 0.22, bu, 1.02, 0.085, P.bronzeDark, 0);
          for (const s of [-1, 1]) {
            wf.quad(0.65, 0.05, bu + s * 0.48, 1.98, 0.10, P.limestoneLight, 0);
          }
        }
      }
      // Glazed North & South return walls of the Honors Hall pavilion
      for (const [rz, rnz] of [[pavZ - pavW * 0.5, -1.0], [pavZ + pavW * 0.5, 1.0]]) {
        const rf = m.wallFrame(pavX, b.y, rz, 0.0, rnz);
        rf.box(pavD - 0.5, 5.40, 0.18, 0, 3.60, -0.04, P.bronzeDark, 0);
        rf.quad(pavD - 0.65, 5.15, 0, 3.60, 0.06, P.glassWarmA, windowFinish(true, pavX, b.y + 3.6, rz, 'curtain'));
        rf.quad(0.06, 5.15, 0, 3.60, 0.08, P.bronzeDark, 0);
        rf.quad(pavD - 0.65, 0.12, 0, 3.82, 0.08, P.bronzeDark, 0);
      }
    }
  }

  const northSignPlacements = [];
  const southSignPlacements = [];

  if (bNorth) {
    buildHonorsWing(bNorth, {
      isNorth: true,
      signList: northSignPlacements,
      commonsCheck: (e) =>
        (e.nx > 0.85 && e.span > 15) ||
        (e.nz < -0.85 && e.span > 6.5 && e.mz < 166),
      curtainBays: [
        // 3rd St & N Russell St NE corner 5-story projecting limestone-and-glass curtain-wall bays
        { edge: 39, u: 0.4, w: 6.2, projD: 0.90 },
        { edge: 40, u: -0.2, w: 5.8, projD: 0.90 },
        // Projecting 5-story bays along N Russell St East facade (e37 & e35 flanking entrance)
        { edge: 37, u: 0.0, w: 5.4, projD: 0.72 },
        { edge: 35, u: -16.8, w: 6.4, projD: 0.92 },
        { edge: 35, u: 16.8, w: 6.4, projD: 0.92 },
      ],
      portals: [
        { x: -472.75, z: 202.90, nx: 1.0, nz: -0.02, openW: 4.2, canopyW: 9.6, canopyD: 2.70, signed: true },
        { x: -512.70, z: 164.72, nx: -0.01, nz: -1.0, openW: 3.6, canopyW: 8.0, canopyD: 2.40, signed: true },
      ],
      // 4 tall red-brick chimneys along North's main East Spine ridge
      chimneys: [
        [-483.8, 171.0],
        [-483.8, 192.5],
        [-483.8, 213.5],
        [-483.8, 232.5],
      ],
    });
  }

  if (bSouth) {
    buildHonorsWing(bSouth, {
      isNorth: false,
      signList: southSignPlacements,
      commonsCheck: (e) => e.nx > 0.85 && e.span > 14 && e.mz < 330,
      curtainBays: [
        // Full-height 5-story projecting limestone-and-glass curtain-wall bays along South N Russell St facade
        { edge: 9, u: 0.0, w: 6.2, projD: 0.88 },
        { edge: 19, u: 0.0, w: 6.6, projD: 0.88 },
      ],
      portals: [
        { x: -468.10, z: 314.10, nx: 1.0, nz: -0.01, openW: 4.0, canopyW: 8.8, canopyD: 2.60, signed: true },
        { x: -483.60, z: 265.35, nx: 0.0, nz: -1.0, openW: 3.2, canopyW: 6.4, canopyD: 1.85, canopyBot: 3.55, signed: true },
      ],
      chimneys: [
        [-483.0, 281.0],
        [-479.8, 314.0],
        [-479.8, 344.0],
      ],
    });
  }

  // --------------------------------------------------------------------------
  // HONORS INNER NORTH U-COURTYARD & OPEN-AIR 2ND ST CORRIDOR
  // --------------------------------------------------------------------------

  // A) Honors North Inner U-Courtyard:
  //    1) Brick/tan stone-paved outdoor café dining terrace right outside Honors Hall glass pavilion
  //    2) Circular Indiana-limestone outdoor fire pit + curved built-in stone seating ledges
  {
    // 1. Brick & tan-stone outdoor terrace directly west of the projecting Honors Hall pavilion (-499.45)
    const tx = -502.3;
    const tz = 200.3;
    const ty = groundY(tx, tz) + 0.26;
    m.wbox(5.6, 0.70, 18.8, tx, ty - 0.33, tz, P.limestoneShade, 3);
    m.wbox(5.2, 0.05, 18.4, tx, ty + 0.015, tz, P.paverBrick, 1);
    m.wbox(4.2, 0.06, 17.2, tx, ty + 0.025, tz, P.paverLight, 3);
    // Central brick-paver path connecting pavilion doors straight to the circular fire-pit ring
    m.wbox(3.4, 0.065, 2.8, -504.8, ty + 0.028, 200.3, P.paverBrick, 1);

    // 4 outdoor café dining tables & chairs on the brick/tan stone terrace flanking the central walkway
    for (const [cx, cz, r] of [
      [-502.1, 193.5, 0.35],
      [-502.1, 197.2, 0.75],
      [-502.1, 203.4, 0.20],
      [-502.1, 207.1, 0.60],
    ]) {
      addCafeTableSet(m, cx, cz, ty + 0.05, {
        tableCol: P.limestoneLight,
        chairCol: P.bronzeWarm,
        legCol: P.steelBlack,
        chairs: 4,
        rot: r,
      });
    }

    // 2. Circular Indiana-limestone outdoor fire pit & curved built-in stone seating ledges at (-511.2, 200.0)
    const fx = -511.2;
    const fz = 200.0;
    const fy = groundY(fx, fz) + 0.26;

    m.cyl(6.25, 6.35, 0.70, 22, fx, fy - 0.33, fz, P.limestoneShade, 3);
    m.cyl(6.12, 6.12, 0.05, 22, fx, fy + 0.01, fz, P.paverBrick, 1);
    m.cyl(5.50, 5.50, 0.06, 22, fx, fy + 0.025, fz, P.paverLight, 3);

    addFirePit(m, glow, fx, fz, fy + 0.05, {
      radius: 1.45,
      wallH: 0.56,
      wallColor: P.limestone,
      capColor: P.limestoneLight,
    });

    // 3 sweeping curved built-in Indiana-limestone seating ledges encircling the fire pit (with open walkways)
    addCurvedSeatWall(m, fx, fz, 4.55, -Math.PI * 0.80, -Math.PI * 0.24, 6, fy + 0.04, P.limestone, P.limestoneLight, 3);
    addCurvedSeatWall(m, fx, fz, 4.55, Math.PI * 0.24, Math.PI * 0.80, 6, fy + 0.04, P.limestone, P.limestoneLight, 3);
    addCurvedSeatWall(m, fx, fz, 4.55, Math.PI * 0.88, Math.PI * 1.12, 3, fy + 0.04, P.limestone, P.limestoneLight, 3);

    // 4 wood-slat Adirondack chairs facing the fire pit
    for (const a of [-Math.PI * 0.50, Math.PI * 0.50, -Math.PI * 0.16, Math.PI * 0.16]) {
      const bx = fx + Math.cos(a) * 3.10;
      const bz = fz + Math.sin(a) * 3.10;
      addLoungeBench(m, bx, bz, fy + 0.04, Math.atan2(fx - bx, fz - bz), 1.45);
    }

    // Native limestone-capped planter beds tucked cleanly behind the north & south curved seat walls
    addLimestonePlanterSeatWall(m, fx, fz - 7.35, groundY(fx, fz - 7.35) + 0.22, 5.2, 1.35, 0);
    addLimestonePlanterSeatWall(m, fx, fz + 7.35, groundY(fx, fz + 7.35) + 0.22, 5.2, 1.35, 0);

    // 4 classic black Purdue lantern poles illuminating the Honors courtyard terrace & fire pit
    for (const [lx, lz] of [[-505.4, 192.6], [-505.4, 207.8], [-516.0, 195.2], [-516.0, 204.8]]) {
      addPurdueLanternPole(m, glow, lx, lz, groundY(lx, lz) + 0.22);
    }
  }

  // B) Open-Air 2nd Street Corridor (100% open sky, NO skybridge! Strictly clear of 2nd St z=254.5..260.0)
  //    Low Indiana-limestone-capped planter/retaining seat walls with evergreen shrubs,
  //    classic black Purdue lantern pedestrian light poles, and rows of black U-loop bike racks further west
  {
    // Low limestone-capped planter/retaining seat walls along North & South edges of 2nd St promenade
    for (const [px, pz, pw, pd, pyaw] of [
      // North side of 2nd St, east & west of central walk (x = -485.5..-481.5)
      [-473.0, 251.4, 8.2, 1.35, 0],
      [-468.2, 246.2, 5.4, 1.25, Math.PI * 0.5],
      [-490.2, 251.4, 5.2, 1.35, 0],
      // South side of 2nd St, east & west of central walk
      [-473.0, 262.6, 8.2, 1.35, 0],
      [-468.2, 267.4, 4.8, 1.25, Math.PI * 0.5],
      [-490.2, 262.6, 5.2, 1.35, 0],
    ]) {
      addLimestonePlanterSeatWall(m, px, pz, groundY(px, pz) + 0.22, pw, pd, pyaw);
    }

    // Classic black Purdue lantern pedestrian light poles lining both sides of the 2nd St corridor
    for (const [lx, lz] of [
      [-468.0, 252.6],
      [-479.4, 252.6],
      [-492.4, 252.6],
      [-503.8, 252.6],
      [-468.0, 261.8],
      [-479.4, 261.8],
      [-492.4, 261.8],
      [-503.8, 261.8],
    ]) {
      addPurdueLanternPole(m, glow, lx, lz, groundY(lx, lz) + 0.22);
    }

    // Rows of black U-loop bike racks further west along the 2nd St corridor (clear of roads, cycleway & trees)
    addBikeRack(m, -505.4, 250.2, groundY(-505.4, 250.2) + 0.22, 0, 7);
    addBikeRack(m, -512.8, 250.2, groundY(-512.8, 250.2) + 0.22, 0, 7);
    addBikeRack(m, -510.2, 262.8, groundY(-510.2, 262.8) + 0.22, 0, 6);
    addBikeRack(m, -517.2, 262.8, groundY(-517.2, 262.8) + 0.22, 0, 6);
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
// 2. 3RD AND WEST (OSM 1324500897, 5 STORIES, 18.2m, 1401 THIRD ST., AUG 2025)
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
  const plinthTop = b.y + 0.72;
  const podiumTop = b.y + 4.45; // 1st story height
  const wallTop = b.y + 17.55;  // top of 5th story
  // Parapet crown at 18.20m exact

  // 1. Real 5-story architectural massing:
  //    Ground floor = dark brown / charcoal-red textured brick (#4a322b / #3e2923)
  //    Upper floors (2-5) = warm off-white / cream-tan panels (#ded6c6)
  m.extrudeRing(b.ring, baseY, plinthTop - baseY, P.twGroundBrickDeep, 1, b.holes);
  m.extrudeRing(b.ring, plinthTop, podiumTop - plinthTop, P.twGroundBrick, 1, b.holes);
  m.extrudeRing(b.ring, podiumTop, wallTop - podiumTop, P.twCream, 4, b.holes);
  m.extrudeRing(b.ring, wallTop, 0.14, P.twRoof, 4, b.holes);

  // Authentic 1401 Third St entrance (e13) & secondary East McCutcheon entrance (e2)
  const portals = [
    { x: -1332.0, z: 145.79, nx: -0.01, nz: -1.0, openW: 4.2, canopyW: 9.2, canopyD: 2.65, isMain1401: true },
    { x: -1299.3, z: 209.10, nx: 1.0, nz: -0.01, openW: 3.6, canopyW: 7.4, canopyD: 2.35, isMain1401: false },
  ];
  const signPlacements = [];

  // UV sub-rects on our single 512x128 3rd & West CanvasTexture:
  //   Top band (v = 0.47..0.98): gold square "3" badge + white dimensional "rd & West"
  //   Bottom band (v = 0.02..0.41): dark charcoal fascia with centered white "1401"
  const UV_TOWER_LOGO = [0.01, 0.47, 0.99, 0.98];
  const UV_CANOPY_1401 = [0.01, 0.02, 0.99, 0.41];

  // 2. Real-World 3rd and West Facade Articulation (ZERO projecting balconies! All upper windows flush!)
  visitRingEdges(m, b.ring, b.y, 6.0, (wall, e) => {
    const { span, nx, nz, mx, mz } = e;
    const isThirdSt = e.i === 13;
    const isMcCutcheon = e.i === 2;
    const isNEWingEnd = e.i === 12;
    const isMcCormick = e.i === 0;
    const isCentralTip = e.i === 5;
    const isSECornerWing = e.i === 7 || e.i === 8;

    // Crisp horizontal panel band joints separating warm cream-tan floors 2-5
    wall.box(span + 0.14, 0.16, 0.14, 0, 4.45, 0.05, P.twCharcoal, 0);
    for (const fy of [7.72, 11.00, 14.28]) {
      wall.box(span + 0.10, 0.10, 0.08, 0, fy, 0.03, P.twCreamShade, 4);
    }

    // Standard flush dark-charcoal roof parapet coping (17.55..18.14)
    wall.box(span + 0.18, 0.56, 0.24, 0, 17.83, 0.08, P.twCharcoal, 0);
    wall.box(span + 0.22, 0.08, 0.28, 0, 18.14, 0.08, P.twBlack, 0);

    // Bay modulation (~8.6m modules)
    const moduleW = 8.6;
    const mods = Math.max(1, Math.floor((span - 1.0) / moduleW));
    const modStep = (span - 0.6) / mods;

    for (let mi = 0; mi < mods; mi++) {
      const uMod = -((mods - 1) * 0.5) * modStep + mi * modStep;
      const [mwx, mwz] = wall.worldPoint(uMod, 0.1);

      // Identify authentic facade material accent bays:
      // 1) Prominent 5-story dark brown brick tower pier facing 3rd St (just east of 1401 entrance)
      const isThirdStTowerPier = isThirdSt && mwx > -1326.5 && mwx < -1317.5;
      // 2) East McCutcheon brick tower pier near NE corner of central peninsula
      const isEastTowerPier = isMcCutcheon && mwz > 184.0 && mwz < 193.5;
      // 3) Dark charcoal cladding + 5th-floor glazed corner study lounges on courtyard-facing wing ends
      const isStudyLoungeBay =
        isNEWingEnd ||
        isCentralTip ||
        (isSECornerWing && mi === 0) ||
        (isThirdSt && mwx > -1316.0) ||
        (e.i === 3 && mwx > -1309.0);
      // 4) Vertical dark brown brick accent piers/bays on other elevations
      const isBrickAccentPier =
        isThirdStTowerPier ||
        isEastTowerPier ||
        (!isStudyLoungeBay && (mi + e.i) % 4 === 1 && span > 24);
      // 5) Select McCormick-facing ground-floor bays clad in light gray/tan striated precast panels
      const isStriatedPrecastGround =
        (isMcCormick && mi % 2 === 0) ||
        (isThirdSt && mwx < -1382.0 && mi % 2 === 1);

      // Cantilevered/projecting dark charcoal flat roof overhangs accenting key corners & end bays
      const hasRoofOverhang =
        isStudyLoungeBay ||
        isThirdStTowerPier ||
        isEastTowerPier ||
        (isMcCutcheon && mi === 0);
      if (hasRoofOverhang) {
        const ovW = modStep + 0.35;
        wall.box(ovW, 0.14, 1.15, uMod, 17.62, 0.56, P.twCreamWarm, 4);
        wall.box(ovW + 0.08, 0.44, 1.22, uMod, 17.90, 0.58, P.twCharcoalDeep, 0);
        wall.box(ovW + 0.12, 0.08, 1.26, uMod, 18.16, 0.58, P.twBlack, 0);
      }

      // Upper-story (Floors 2-5) bay cladding overlay
      if (isStudyLoungeBay) {
        // Dark charcoal architectural metal cladding spanning Floors 2-5
        wall.box(modStep - 0.16, 13.10, 0.14, uMod, 11.00, 0.05, P.twCharcoal, 0);
      } else if (isBrickAccentPier) {
        // Dark brown textured brick vertical accent pier rising all 5 stories
        wall.box(modStep - 0.18, 13.12, 0.16, uMod, 11.00, 0.06, P.twGroundBrick, 1);
      } else if (mi % 2 === 1) {
        // Subtle warm cream-tan tone variation between adjacent horizontal bands
        wall.box(modStep - 0.14, 13.06, 0.06, uMod, 11.00, 0.02, P.twCreamWarm, 4);
      }

      // Ground Floor (1st story) cladding & glazing
      let nearPortal = false;
      for (const p of portals) {
        if (Math.hypot(mwx - p.x, mwz - p.z) < p.openW * 0.5 + 2.8) {
          nearPortal = true;
          break;
        }
      }

      const isLobbyGlazingZone =
        (isThirdSt && mwx > -1362.0) ||
        isNEWingEnd ||
        (isMcCutcheon && mwz < 218.0) ||
        (e.i === 3 && mwx > -1322.0) ||
        (e.i === 11 && mwx > -1338.0);

      if (isStriatedPrecastGround && !nearPortal) {
        // Light gray/tan striated precast panels on select McCormick-facing ground bays
        wall.box(modStep - 0.16, 3.75, 0.14, uMod, 2.55, 0.06, P.twPrecastLight, 4);
        for (const gy of [1.45, 2.25, 3.05, 3.85]) {
          wall.box(modStep - 0.14, 0.06, 0.17, uMod, gy, 0.07, P.twPrecastGroove, 4);
        }
      }

      if (isLobbyGlazingZone && !nearPortal) {
        // Floor-to-ceiling black-mullioned lobby / leasing / amenity glazing on Ground Floor
        const gw = modStep - 0.65;
        wall.box(gw + 0.16, 3.92, 0.10, uMod, 2.26, 0.06, P.twBlack, 0);
        wall.quad(gw, 3.74, uMod, 2.26, 0.125, P.glassWarmB, windowFinish(true, mwx, b.y + 2.2, mwz, 'lobby'));
        // Crisp black vertical & transom aluminum mullions
        const panes = Math.max(3, Math.round(gw / 1.55));
        for (let pi = 1; pi < panes; pi++) {
          const mu = uMod - gw * 0.5 + (pi / panes) * gw;
          wall.quad(0.065, 3.74, mu, 2.26, 0.145, P.twBlack, 0);
        }
        wall.quad(gw, 0.075, uMod, 3.32, 0.145, P.twBlack, 0);
      } else if (!nearPortal) {
        // Flush 1st-floor paired dark-framed residential/amenity windows with charcoal infill
        const ribW = Math.min(modStep - 1.25, 6.2);
        const winW = ribW * 0.36;
        const [wx, wz] = wall.worldPoint(uMod, 0.12);
        wall.quad(ribW, 2.15, uMod, 2.35, 0.13, P.twCharcoal, 0);
        for (const s of [-1, 1]) {
          const su = uMod + s * (ribW * 0.5 - winW * 0.5 - 0.08);
          const warm = hash01(wx + s * 2, 2.3, wz) < 0.58;
          wall.quad(winW + 0.10, 2.12, su, 2.35, 0.145, P.twBlack, 0);
          wall.quad(winW, 1.98, su, 2.35, 0.16, warm ? P.glassWarmA : P.glassCoolA, windowFinish(warm, wx + s, b.y + 2.35, wz, 'lobby'));
          wall.quad(0.05, 1.98, su, 2.35, 0.175, P.twBlack, 0);
        }
      }

      // Upper Floors (2-5): ZERO balconies! Every window sits completely FLUSH!
      // Floors 2, 3, 4, 5 center heights: 6.10, 9.38, 12.66, 15.94
      const upperFloors = [6.10, 9.38, 12.66, 15.94];
      for (let fi = 0; fi < upperFloors.length; fi++) {
        const wy = upperFloors[fi];
        const isFifthFloor = fi === 3;

        // High 5th-floor dark brown brick tower pier sign placement (leave top pier face clean for logo!)
        if (isFifthFloor && (isThirdStTowerPier || isEastTowerPier)) {
          const [sx, sz] = wall.worldPoint(uMod, 0.20);
          signPlacements.push({
            x: sx,
            y: b.y + 15.95,
            z: sz,
            w: Math.min(modStep - 1.2, 6.4),
            h: 1.48,
            yaw: wall.angle,
            uv: UV_TOWER_LOGO,
          });
          continue;
        }

        // 5th-floor floor-to-ceiling glazed corner study lounges on courtyard-facing dark charcoal wing ends!
        if (isFifthFloor && isStudyLoungeBay) {
          const lw = modStep - 0.55;
          wall.box(lw + 0.14, 2.95, 0.08, uMod, 15.88, 0.10, P.twBlack, 0);
          wall.quad(lw, 2.80, uMod, 15.88, 0.155, P.glassWarmB, windowFinish(true, mwx, b.y + 15.9, mwz, 'curtain'));
          const lPanes = Math.max(3, Math.round(lw / 1.45));
          for (let pi = 1; pi < lPanes; pi++) {
            const mu = uMod - lw * 0.5 + (pi / lPanes) * lw;
            wall.quad(0.06, 2.80, mu, 15.88, 0.175, P.twBlack, 0);
          }
          wall.quad(lw, 0.06, uMod, 16.58, 0.175, P.twBlack, 0);
          continue;
        }

        // Standard Floors 2-5: Paired FLUSH dark-framed windows linked by dark charcoal infill panel (#2a2e34)
        // forming crisp horizontal window ribbons across the warm off-white/cream-tan facade bands!
        const ribW = Math.min(modStep - 0.95, 6.8);
        const winH = 1.92;
        const winW = ribW * 0.34;
        const zBase = isBrickAccentPier || isStudyLoungeBay ? 0.145 : 0.075;

        // Dark charcoal infill panel linking the paired flush windows into a horizontal ribbon
        wall.quad(ribW, winH + 0.08, uMod, wy, zBase, P.twCharcoal, 0);
        // Subtle crisp dark horizontal frame top/bottom edges of ribbon
        wall.quad(ribW + 0.06, 0.06, uMod, wy + winH * 0.5 + 0.04, zBase + 0.015, P.twBlack, 0);
        wall.quad(ribW + 0.06, 0.06, uMod, wy - winH * 0.5 - 0.04, zBase + 0.015, P.twBlack, 0);

        for (const s of [-1, 1]) {
          const su = uMod + s * (ribW * 0.5 - winW * 0.5 - 0.06);
          const [wx, wz] = wall.worldPoint(su, 0.12);
          const h = hash01(wx, wy, wz);
          const warm = h < 0.60;
          const gCol = warm ? (h < 0.30 ? P.glassWarmA : P.glassWarmB) : (h < 0.80 ? P.glassCoolA : P.glassCoolB);
          const fTag = windowFinish(warm, wx, b.y + wy, wz, 'dorm');
          // Flush dark-framed window unit
          wall.quad(winW + 0.10, winH + 0.06, su, wy, zBase + 0.01, P.twBlack, 0);
          wall.quad(winW, winH - 0.06, su, wy, zBase + 0.025, gCol, fTag);
          wall.quad(0.05, winH - 0.06, su, wy, zBase + 0.04, P.twBlack, 0);
          wall.quad(winW, 0.045, su, wy + 0.38, zBase + 0.04, P.twBlack, 0);
        }
      }
    }
  });

  // 3. Rooftop mechanical screen enclosures (strictly inside x >= -1366)
  for (const [rx, rz, rw, rd] of [
    [-1348.0, 154.0, 14.0, 5.0],
    [-1307.2, 208.0, 5.2, 13.5],
    [-1348.0, 229.0, 13.0, 4.8],
  ]) {
    m.wbox(rw, 1.85, rd, rx, wallTop + 0.96, rz, P.twCharcoalMid, 0);
    m.wbox(rw + 0.16, 0.10, rd + 0.16, rx, wallTop + 1.92, rz, P.twBlack, 0);
  }

  // 4. Flat cantilevered dark charcoal entrance canopies (1401 Third St canopy with centered white "1401")
  for (const p of portals) {
    const pf = m.wallFrame(p.x, b.y, p.z, p.nx, p.nz);
    addGroundedVestibule(pf, b.y, world, {
      openW: p.openW,
      openH: 3.12,
      canopyW: p.canopyW,
      canopyD: p.canopyD,
      canopyBot: 3.92,
      canopyThick: 0.56,
      canopyColor: P.twCharcoalDeep,
      trimColor: P.twBlack,
      trimFinish: 0,
      postColor: P.twGroundBrick,
      postFinish: 1,
      cantilever: true,
      tieRods: false,
      signList: p.isMain1401 ? signPlacements : null,
      signW: 3.6,
      signH: 0.48,
      signUv: UV_CANOPY_1401,
      glow,
    });
  }

  // --------------------------------------------------------------------------
  // 3RD AND WEST REAL DUAL OUTDOOR COURTYARDS
  // NO pergola! NO fire pit! Strictly x >= -1366 & >= 1.8m clear of all walls!
  // --------------------------------------------------------------------------

  // A) North Public Entry Courtyard (3rd St / NE):
  //    Red brick-paver plaza walkways, river-rock stormwater swales with flat concrete
  //    stepping slabs, perennial/grass/mulch beds, low dark-wood/concrete bench blocks,
  //    and long rows of black loop bike racks along 3rd St & East McCutcheon edge
  {
    const cx = -1333.0;
    const cz = 172.3;
    const cy = groundY(cx, cz) + 0.24;

    // Grounded courtyard base slab (strictly x = -1364.5..-1301.5, z = 164.6..180.0 -> >=2.1m clear of walls!)
    m.wbox(63.0, 0.64, 15.4, cx, cy - 0.31, cz, P.paverMid, 4);

    // Broad red brick-paver main plaza walkway running E-W through the North Courtyard
    m.wbox(62.4, 0.055, 6.2, cx, cy + 0.025, 172.3, P.paverBrick, 1);
    // Crisp concrete walkway curb strips bordering the brick plaza
    m.wbox(62.4, 0.06, 0.26, cx, cy + 0.03, 169.1, P.twPrecastLight, 4);
    m.wbox(62.4, 0.06, 0.26, cx, cy + 0.03, 175.5, P.twPrecastLight, 4);
    // Cross red brick-paver spur walkways linking North Wing, Central Peninsula & NE Entry
    for (const bx of [-1352.0, -1333.0, -1314.0]) {
      m.wbox(2.6, 0.058, 14.8, bx, cy + 0.028, 172.3, P.paverBrick, 1);
    }
    // NE corner red brick-paver entry forecourt apron (x = -1305.2..-1297.2, z = 148.0..178.0)
    const ney = groundY(-1301.2, 162.0) + 0.24;
    m.wbox(7.8, 0.62, 28.0, -1301.2, ney - 0.30, 163.0, P.paverBrick, 1);

    // River-rock stormwater swales with flat concrete stepping-slab crossings!
    // North swale along z = 166.7 (x = -1362..-1306)
    addRiverRockSwale(m, -1342.5, 166.7, cy + 0.04, 15.6, 2.3, 0, [-4.0, 4.0]);
    addRiverRockSwale(m, -1323.5, 166.7, cy + 0.04, 15.6, 2.3, 0, [-4.0, 4.0]);
    // South swale along z = 177.9 (x = -1360..-1306)
    addRiverRockSwale(m, -1342.5, 177.9, cy + 0.04, 15.6, 2.2, 0, [-4.0, 4.0]);
    addRiverRockSwale(m, -1323.5, 177.9, cy + 0.04, 15.6, 2.2, 0, [-4.0, 4.0]);
    // NE McCutcheon entry stormwater swale with east-west stepping slabs (x = -1303.4, z = 148.5..159.5)
    addRiverRockSwale(m, -1303.4, 154.0, groundY(-1303.4, 154.0) + 0.24, 10.6, 2.1, Math.PI * 0.5, [-2.8, 2.8]);

    // Perennial / ornamental grass / mulch planting beds flanking the swales & courtyard edges
    for (const [bx, bz, bl, bw, byaw] of [
      [-1359.0, 166.7, 9.6, 2.1, 0],
      [-1359.0, 177.9, 9.6, 2.1, 0],
      [-1307.6, 166.7, 8.2, 2.1, 0],
      [-1307.6, 177.9, 8.2, 2.1, 0],
      [-1300.0, 147.8, 5.4, 1.8, 0],
    ]) {
      addPerennialMulchBed(m, bx, bz, groundY(bx, bz) + 0.25, bl, bw, byaw);
    }

    // Low dark-wood / concrete contemporary bench blocks lining the brick-paver plaza
    for (const [bx, bz, byaw] of [
      [-1346.5, 169.8, 0],
      [-1338.5, 169.8, 0],
      [-1327.5, 169.8, 0],
      [-1319.5, 169.8, 0],
      [-1346.5, 174.8, 0],
      [-1327.5, 174.8, 0],
      [-1309.0, 172.3, Math.PI * 0.5],
      [-1300.2, 166.5, Math.PI * 0.5],
    ]) {
      addModernBenchBlock(m, bx, bz, cy + 0.04, 2.35, byaw);
    }

    // Long rows of black loop bike racks along 3rd St frontage (>=2.0m clear of wall & sidewalk)
    // and East McCutcheon edge (x=-1296.75, >=1.95m clear of wall & McCutcheon sidewalk)
    addBikeRack(m, -1359.5, 143.25, groundY(-1359.5, 143.25) + 0.24, 0, 8);
    addBikeRack(m, -1351.0, 143.25, groundY(-1351.0, 143.25) + 0.24, 0, 8);
    addBikeRack(m, -1342.5, 143.25, groundY(-1342.5, 143.25) + 0.24, 0, 7);
    addBikeRack(m, -1303.2, 144.20, groundY(-1303.2, 144.20) + 0.24, 0, 7);
    // Long East McCutcheon bike-rack rows
    addBikeRack(m, -1296.75, 187.5, groundY(-1296.75, 187.5) + 0.24, Math.PI * 0.5, 7);
    addBikeRack(m, -1296.75, 196.0, groundY(-1296.75, 196.0) + 0.24, Math.PI * 0.5, 7);
    addBikeRack(m, -1296.75, 222.0, groundY(-1296.75, 222.0) + 0.24, Math.PI * 0.5, 7);
    addBikeRack(m, -1296.75, 230.0, groundY(-1296.75, 230.0) + 0.24, Math.PI * 0.5, 6);

    // Modern black bollard lights illuminating the North Public Entry Courtyard & McCutcheon edge
    for (const [bx, bz] of [
      [-1362.5, 169.3],
      [-1362.5, 175.3],
      [-1342.5, 169.3],
      [-1342.5, 175.3],
      [-1323.5, 169.3],
      [-1323.5, 175.3],
      [-1305.0, 169.3],
      [-1305.0, 175.3],
      [-1301.2, 152.0],
      [-1301.2, 161.0],
    ]) {
      addModernBollard(m, glow, bx, bz, groundY(bx, bz) + 0.25);
    }
  }

  // B) South Private Resident Courtyard (SE):
  //    Strictly x = -1365.5..-1318.2, z = 203.8..219.6 (all x >= -1366 & >= 2.2m clear of all walls!)
  //    Open sky (NO pergola!): red brick-paver patio, bright yellow café tables & chairs (#e5b82e),
  //    black-framed lounge seating, sleek outdoor counter/kitchen bar, open green lawn & hammock grove!
  {
    const sy = groundY(-1341.0, 211.6) + 0.24;

    // 1. Open green lawn occupying the west/central garden zone (x = -1364.8..-1336.4, z = 204.2..219.2)
    m.wbox(28.4, 0.58, 15.0, -1350.6, sy - 0.29, 211.7, P.lawnGreen, 0);
    // Crisp concrete lawn curbing framing the open green lawn
    m.wbox(28.8, 0.14, 0.24, -1350.6, sy + 0.01, 204.1, P.twPrecastLight, 4);
    m.wbox(28.8, 0.14, 0.24, -1350.6, sy + 0.01, 219.3, P.twPrecastLight, 4);

    // 2. Red brick-paver resident patio occupying the east amenity half (x = -1336.2..-1318.4, z = 204.2..219.2)
    m.wbox(17.8, 0.62, 15.0, -1327.3, sy - 0.30, 211.7, P.twPrecastLight, 4);
    m.wbox(17.2, 0.055, 14.4, -1327.3, sy + 0.02, 211.7, P.paverBrick, 1);

    // 3. Sleek outdoor counter / kitchen bar with grill hood & 4 barstools along north patio edge
    addOutdoorKitchenBar(m, -1327.5, 205.5, sy + 0.05, 0);

    // 4. Bright yellow café tables & chairs (#e5b82e) on the red brick-paver patio
    for (const [cx, cz, r] of [
      [-1332.2, 209.6, 0.35],
      [-1332.2, 214.2, 0.80],
      [-1326.8, 210.8, 0.20],
      [-1326.8, 215.6, 0.65],
    ]) {
      addCafeTableSet(m, cx, cz, sy + 0.05, {
        tableCol: P.twYellowCafe,
        chairCol: P.twYellowCafe,
        legCol: P.steelBlack,
        chairs: 4,
        rot: r,
      });
    }

    // 5. Black-framed lounge seating cluster with low coffee table on east patio edge
    addModernLoungeSofa(m, -1320.6, 211.6, sy + 0.05, -Math.PI * 0.5, 2.4);
    addModernLoungeSofa(m, -1322.8, 208.8, sy + 0.05, 0, 1.85);
    addModernLoungeSofa(m, -1322.8, 214.4, sy + 0.05, Math.PI, 1.85);
    m.wbox(1.15, 0.38, 0.72, -1322.8, sy + 0.24, 211.6, P.twBlack, 0);
    m.wbox(1.08, 0.05, 0.66, -1322.8, sy + 0.44, 211.6, P.woodCedar, 0);

    // 6. Hammock grove on the open green lawn (2 inviting 3-post triangular clusters = 6 slung hammocks
    //    in Purdue gold, warm gray & cream, strictly inside x = -1362..-1340, z = 206..218!)
    addHammockGrove(m, -1356.5, 211.7, sy + 0.02, 3.15, 3, 0.35);
    addHammockGrove(m, -1344.2, 211.7, sy + 0.02, 3.15, 3, 1.40);

    // 7. Perennial/mulch edge accents & modern bollards lining the South Resident Courtyard
    addPerennialMulchBed(m, -1350.5, 204.8, sy + 0.04, 14.0, 1.25, 0);
    addPerennialMulchBed(m, -1350.5, 218.6, sy + 0.04, 14.0, 1.25, 0);
    for (const [bx, bz] of [
      [-1363.2, 206.2],
      [-1363.2, 217.2],
      [-1336.5, 205.5],
      [-1336.5, 217.8],
      [-1319.4, 205.5],
      [-1319.4, 217.8],
    ]) {
      addModernBollard(m, glow, bx, bz, sy + 0.04);
    }
  }

  const structMesh = m.build(material, '3rd and West Structure');
  if (structMesh) group.add(structMesh);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);

  // Single compact 512x128 CanvasTexture packing BOTH authentic 3rd and West signs:
  //   Top band (y = 0..72):  Gold square badge with cutout/dark "3" + white dimensional "rd & West"
  //   Bottom band (y = 72..128): Dark charcoal canopy fascia with centered white dimensional "1401"
  const twSign = buildCanvasSign(
    '3rd and West Signage',
    {
      customDraw(ctx) {
        // Top band: dark brown brick-matching mount behind gold square "3" badge + white "rd & West"
        ctx.fillStyle = '#3d2822';
        ctx.fillRect(0, 0, 512, 72);
        // Gold square badge with crisp cutout/dark "3"
        ctx.fillStyle = '#cfb991';
        ctx.fillRect(26, 9, 56, 54);
        ctx.fillStyle = '#2a1d19';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 44px system-ui, sans-serif';
        ctx.fillText('3', 54, 38);
        // Paired white dimensional text "rd & West"
        ctx.fillStyle = '#f8f5ee';
        ctx.textAlign = 'left';
        ctx.font = '700 42px system-ui, sans-serif';
        ctx.fillText('rd & West', 96, 38, 396);

        // Bottom band: flat cantilevered dark charcoal canopy fascia with centered white "1401"
        ctx.fillStyle = '#21252a';
        ctx.fillRect(0, 72, 512, 56);
        ctx.fillStyle = '#f8f6f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 40px system-ui, sans-serif';
        ctx.fillText('1401', 256, 102);
      },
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
