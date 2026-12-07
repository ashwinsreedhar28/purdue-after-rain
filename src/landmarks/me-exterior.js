import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// ============================================================================
// MECHANICAL ENGINEERING BUILDING & ROGER B. GATEWOOD WING (OSM 158307862)
// ============================================================================
// Standalone landmark replacing the generic procedural Mechanical Engineering
// box with real-world verified architecture:
//   1. Historic 1930s ME Building (Main NE / Central / Engineering Mall Wings):
//      - Variegated dark red-brown tapestry brick (#804235 / #6e362b),
//        dressed Indiana-limestone base plinth, water-table, continuous 1st-floor
//        belt course, crisp limestone window sills & lintels, subtle dark
//        wrought-iron grilles on ground-level windows, molded limestone cornice,
//        and smooth red clay / terracotta tile hipped roofs (zero dormers).
//      - Flush Engineering Mall round-arched Indiana limestone portal (e28) with
//        recessed stepped jambs, carved rosettes/medallions, wrought-iron
//        fanlight lunette, octagonal Indiana limestone emblem medallion centered
//        above the arch, carved frieze header with "MECHANICAL ENGINEERING"
//        sign, divided-light transom, double dark-bronze glass doors, and
//        concrete/granite entry steps flanked by limestone cheek walls topped
//        with round concrete planters.
//   2. Roger B. Gatewood Wing (2009 LEED Gold SW Wing: e3, e4, e5, e6..e10):
//      - Red clay / terracotta tile perimeter hipped roof wrapping the outer
//        3-story brick-and-limestone block around a central white flat-roofed
//        clerestory atrium monitor, joined to Historic ME via a crisp 3-story
//        vertical glass curtain-wall connector slot (e0..e2).
//      - NW Engineering Mall / Fountain entrance (e3): prominent rounded Indiana
//        limestone arched portal with keystone, recessed dark-framed glass
//        double doors & transom, brick piers, limestone cornice, and NW Gatewood
//        Plaza (herringbone red-brick pavers with concrete bands, curved Indiana
//        limestone seatwall punctuated by carved acorn/pinecone-topped piers,
//        clipped evergreen yew hedges, black Purdue post lanterns, and campus
//        trash/recycling bins).
//      - South WALC-facing facade & entrance (e5): emphasized projecting
//        horizontal louvered metal brise-soleil sunshades above the continuous
//        2nd- and 3rd-story window bands, plus the recessed WALC-facing south
//        entrance (cantilevered flat dark-metal canopy with light soffit,
//        "ROGER B. GATEWOOD WING" fascia sign, twin double glass doors, flared
//        red-brick entry plaza, steps, handrails, planters, and bollards).
//   3. South/East Loading Dock (e11, 500 3rd St, strictly d <= 5.15 m):
//      - Sunken/stepped concrete loading dock with retaining walls, angled
//        trapezoidal light-gray metal-fascia canopy on steel pipe columns,
//        blue safety handrails, compressed-gas cylinder rack tucked cleanly on
//        the dock platform, and yellow safety bollards.
//
// Draw-call & memory budget:
//   - 1 merged finishMaterial mesh + 1 merged emissive glow mesh + 2 compact
//     512x128 canvas signs (4 draw calls total, < 1.5 MB geometry memory).

export const ME_BUILDING_ID = 158307862;
export const meExteriorIds = [ME_BUILDING_ID];
export const meExteriorHeights = { [ME_BUILDING_ID]: 19.2 };

const P = {
  // Historic 1930s ME Building palette (dark tapestry brick + terracotta tile)
  brick: '#804235',
  brickDeep: '#6e362b',
  brickWarm: '#8f4d3d',
  terracotta: '#9b4b38',
  terracottaRidge: '#8a402f',
  limestone: '#cfc4ae',
  limestoneLight: '#dfd5c0',
  limestoneShade: '#b5aa94',
  plinth: '#bfb49f',
  flatDeck: '#8c8880',

  // Roger B. Gatewood Wing (2009 LEED Gold) palette
  roofMembrane: '#e7e4dd',
  roofWhite: '#f1efe8',
  canopySoffitLight: '#e2dfd8',
  bronzeDark: '#2f2b27',
  bronzeMid: '#58493c',
  steelSilver: '#c1c9d0',
  steelPewter: '#7b858e',
  steelDark: '#363c42',
  concrete: '#b4aea3',
  concreteDark: '#969086',
  granite: '#9d988f',

  // Glazing & warm evening glow
  glassCool: '#496678',
  glassDeep: '#354d5c',
  glassMid: '#577688',
  glassWarmA: '#e2b264',
  glassWarmB: '#ecc47b',
  glowWarm: '#ffd890',
  glowSoft: '#ffca72',

  // Plaza, landscape & streetscape accents
  iron: '#22262b',
  wood: '#8b5c3b',
  woodLight: '#a16f49',
  mulch: '#4a3a2d',
  paverBrickA: '#8b4638',
  paverBrickB: '#773a2e',
  yewDark: '#354e2f',
  yewMid: '#43603b',
  foliageA: '#4d6640',
  foliageB: '#5c7849',
  recycleBlue: '#1f4e87',

  // Loading dock accents (500 3rd St)
  dockFascia: '#cdd2d7',
  dockSoffit: '#e3e6e9',
  dockDeck: '#ada79e',
  shutterSilver: '#bcc3c9',
  shutterGroove: '#7a8289',
  safetyBlue: '#2460a7',
  safetyYellow: '#e4b628',
  cylGreen: '#2d6a46',
  cylMaroon: '#7c2b31',
  cylGray: '#7d8a96',
};

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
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

// Guaranteed outward-facing triangle & quad pushers for custom hipped roof geometry
function pushOutwardTri(arr, a, b, c, outDir) {
  const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
  const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
  const nx = e1y * e2z - e1z * e2y;
  const ny = e1z * e2x - e1x * e2z;
  const nz = e1x * e2y - e1y * e2x;
  const dot = nx * outDir[0] + ny * outDir[1] + nz * outDir[2];
  if (dot >= 0) {
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  } else {
    arr.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
  }
}

function pushOutwardQuad(arr, a, b, c, d, outDir) {
  pushOutwardTri(arr, a, b, c, outDir);
  pushOutwardTri(arr, a, c, d, outDir);
}

function geometryFromPositions(arr) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
  geo.computeVertexNormals();
  return geo;
}

// Add a lean rectangular strut/beam connecting 3D points p0 and p1
function addBeamBetween(m, p0, p1, width, height, color, finish = 0) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.02) return;
  const geo = new T.BoxGeometry(width, height, len);
  const dir = new T.Vector3(dx / len, dy / len, dz / len);
  const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
  geo.applyQuaternion(quat);
  geo.translate((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5);
  m.add(geo, color, finish);
}

function makeGlowBatch() {
  const parts = [];
  function push(source, hex) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const c = new T.Color(hex);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, hex = P.glowWarm, yaw = 0) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    push(new T.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z), hex);
  }
  function quad(w, h, x, y, z, hex = P.glowSoft, yaw = 0) {
    if (w <= 0.005 || h <= 0.005) return;
    push(new T.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z), hex);
  }
  function cylinder(rTop, rBot, h, x, y, z, hex = P.glowWarm, segs = 6) {
    push(new T.CylinderGeometry(rTop, rBot, h, segs).translate(x, y, z), hex);
  }
  function sphere(r, x, y, z, hex = P.glowWarm) {
    push(new T.IcosahedronGeometry(r, 0).translate(x, y, z), hex);
  }
  function build(name) {
    if (!parts.length) return { mesh: null, material: null };
    const geo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.0,
      emissive: new T.Color('#ffc96e'),
      emissiveIntensity: 0.55,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return { mesh, material: mat };
  }
  return { box, quad, cylinder, sphere, build };
}

function makeEdgeFrame(m, glow, originX, originZ, a, b, winding) {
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

  function toWorld(px, pz) {
    return [originX + mx + px * c + pz * s, originZ + mz - px * s + pz * c];
  }

  function box(w, h, d, px, y, pz, color, finish = 0, extraYaw = 0) {
    if (w <= 0.008 || h <= 0.008 || d <= 0.008) return;
    const [wx, wz] = toLocal(px, pz);
    m.box(w, h, d, wx, y, wz, color, finish, angle + extraYaw);
  }

  // Lean 2-triangle outward-facing facade quad (saves 6x vertices vs BoxGeometry)
  function quad(w, h, px, y, pz, color, finish = 0, extraYaw = 0) {
    if (w <= 0.008 || h <= 0.008) return;
    const [wx, wz] = toLocal(px, pz);
    m.add(new T.PlaneGeometry(w, h).rotateY(angle + extraYaw).translate(wx, y, wz), color, finish);
  }

  function glowBox(w, h, d, px, y, pz, color = P.glowWarm, extraYaw = 0) {
    const [wx, wz] = toLocal(px, pz);
    glow.box(w, h, d, wx, y, wz, color, angle + extraYaw);
  }

  function glowQuad(w, h, px, y, pz, color = P.glowSoft, extraYaw = 0) {
    const [wx, wz] = toLocal(px, pz);
    glow.quad(w, h, wx, y, wz, color, angle + extraYaw);
  }

  function glowCyl(rTop, rBot, h, px, y, pz, color = P.glowWarm, segs = 6) {
    const [wx, wz] = toLocal(px, pz);
    glow.cylinder(rTop, rBot, h, wx, y, wz, color, segs);
  }

  function glowSphere(r, px, y, pz, color = P.glowWarm) {
    const [wx, wz] = toLocal(px, pz);
    glow.sphere(r, wx, y, wz, color);
  }

  function column(rTop, rBot, h, px, y, pz, color, finish = 0, segs = 7) {
    const [wx, wz] = toLocal(px, pz);
    m.add(new T.CylinderGeometry(rTop, rBot, h, segs).translate(wx, y, wz), color, finish);
  }

  // Cylinder lying along the outward normal (e.g. rosettes, octagonal medallions)
  function medallion(rTop, rBot, depth, px, y, pz, color, finish = 3, segs = 8, rotZ = Math.PI / 8) {
    const [wx, wz] = toLocal(px, pz);
    const geo = new T.CylinderGeometry(rTop, rBot, depth, segs)
      .rotateX(Math.PI * 0.5)
      .rotateZ(rotZ)
      .rotateY(angle)
      .translate(wx, y, wz);
    m.add(geo, color, finish);
  }

  function frontShape(pointsXY, depth, px, y, pz, color, finish = 0) {
    const shape = new T.Shape(pointsXY.map(([u, v]) => new T.Vector2(u, v)));
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      .translate(px, y, pz)
      .rotateY(angle)
      .translate(mx, 0, mz);
    m.add(geo, color, finish);
  }

  function foliage(rx, ry, rz, px, y, pz, color, rot = 0) {
    const [wx, wz] = toLocal(px, pz);
    const geo = new T.IcosahedronGeometry(1, 0);
    geo.scale(rx, ry, rz);
    geo.rotateY(angle + rot);
    geo.translate(wx, y, wz);
    m.add(geo, color, 0);
  }

  function signTransform(px, y, pz) {
    const [wx, wz] = toLocal(px, pz);
    return { x: wx, y, z: wz, angle };
  }

  function addRaw(geo, color, finish = 0) {
    m.add(geo, color, finish);
  }

  return {
    span, angle, mx, mz,
    toLocal, toWorld, box, quad, glowBox, glowQuad, glowCyl, glowSphere,
    column, medallion, frontShape, foliage, signTransform, addRaw,
  };
}

// Compact 512x128 illuminated architectural signage mesh
function createArchitecturalSign(name, title, subtitle, width, height, transform, style) {
  if (typeof document === 'undefined') return null;
  const W = 512;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, style.bgTop);
  grad.addColorStop(1, style.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (style.border) {
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, W - 12, H - 12);
  }
  if (style.accentRule) {
    ctx.fillStyle = style.accentRule;
    ctx.fillRect(28, style.ruleY ?? 82, W - 56, 2.5);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = style.titleColor;
  ctx.font = style.titleFont;
  ctx.fillText(title, W * 0.5, style.titleY ?? 48, W - 36);

  if (subtitle) {
    ctx.fillStyle = style.subColor;
    ctx.font = style.subFont;
    ctx.fillText(subtitle, W * 0.5, style.subY ?? 99, W - 44);
  }

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;

  const geo = new T.PlaneGeometry(width, height);
  const mat = new T.MeshStandardMaterial({
    map: texture,
    roughness: 0.45,
    metalness: 0.08,
    emissiveMap: texture,
    emissive: new T.Color('#ffe4b4'),
    emissiveIntensity: 0.25,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(transform.x, transform.y, transform.z);
  mesh.rotation.y = transform.angle;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, texture, material: mat, geometry: geo };
}

// ============================================================================
// ROOF GEOMETRY BUILDERS (HISTORIC TERRACOTTA HIPPED + GATEWOOD PERIMETER HIP)
// ============================================================================

// Smooth red clay / terracotta tile hipped roof in ME's axis frame (zero dormers!)
function addAxisHippedRoof(
  m,
  axOriginX,
  axOriginZ,
  ux,
  uz,
  ix,
  iz,
  u0,
  u1,
  d0,
  d1,
  eaveY,
  ridgeY,
  alongRidge = true,
  inset0 = null,
  inset1 = null
) {
  const pt = (u, y, d) => [axOriginX + u * ux + d * ix, y, axOriginZ + u * uz + d * iz];
  const uSpan = u1 - u0;
  const dSpan = d1 - d0;
  const uMid = (u0 + u1) * 0.5;
  const dMid = (d0 + d1) * 0.5;
  const verts = [];

  if (alongRidge) {
    const defIn = Math.min(dSpan * 0.48, uSpan * 0.42);
    const in0 = inset0 !== null ? inset0 : defIn;
    const in1 = inset1 !== null ? inset1 : defIn;

    const c00 = pt(u0, eaveY, d0);
    const c10 = pt(u1, eaveY, d0);
    const c11 = pt(u1, eaveY, d1);
    const c01 = pt(u0, eaveY, d1);
    const r0 = pt(u0 + in0, ridgeY, dMid);
    const r1 = pt(u1 - in1, ridgeY, dMid);

    // Front (-i) & back (+i) roof slopes
    pushOutwardQuad(verts, c00, c10, r1, r0, [-ix, 1, -iz]);
    pushOutwardQuad(verts, c11, c01, r0, r1, [ix, 1, iz]);
    // End hips (or vertical T-junction closure when inset === 0)
    pushOutwardTri(verts, c01, c00, r0, [-ux, in0 > 0.05 ? 1 : 0, -uz]);
    pushOutwardTri(verts, c10, c11, r1, [ux, in1 > 0.05 ? 1 : 0, uz]);

    m.add(geometryFromPositions(verts), P.terracotta, 0);

    // Terracotta ridge cap & hip ridge tiles
    addBeamBetween(m, [r0[0], r0[1] + 0.06, r0[2]], [r1[0], r1[1] + 0.06, r1[2]], 0.30, 0.20, P.terracottaRidge, 0);
    if (in0 > 0.2) {
      addBeamBetween(m, c00, r0, 0.20, 0.14, P.terracottaRidge, 0);
      addBeamBetween(m, c01, r0, 0.20, 0.14, P.terracottaRidge, 0);
    }
    if (in1 > 0.2) {
      addBeamBetween(m, c10, r1, 0.20, 0.14, P.terracottaRidge, 0);
      addBeamBetween(m, c11, r1, 0.20, 0.14, P.terracottaRidge, 0);
    }
  } else {
    const defIn = Math.min(uSpan * 0.48, dSpan * 0.42);
    const in0 = inset0 !== null ? inset0 : defIn;
    const in1 = inset1 !== null ? inset1 : defIn;

    const c00 = pt(u0, eaveY, d0);
    const c10 = pt(u1, eaveY, d0);
    const c11 = pt(u1, eaveY, d1);
    const c01 = pt(u0, eaveY, d1);
    const r0 = pt(uMid, ridgeY, d0 + in0);
    const r1 = pt(uMid, ridgeY, d1 - in1);

    // Side (-u and +u) roof slopes
    pushOutwardQuad(verts, c01, c00, r0, r1, [-ux, 1, -uz]);
    pushOutwardQuad(verts, c10, c11, r1, r0, [ux, 1, uz]);
    // End hips (or T-junction closure when inset === 0)
    pushOutwardTri(verts, c00, c10, r0, [-ix, in0 > 0.05 ? 1 : 0, -iz]);
    pushOutwardTri(verts, c11, c01, r1, [ix, in1 > 0.05 ? 1 : 0, iz]);

    m.add(geometryFromPositions(verts), P.terracotta, 0);

    addBeamBetween(m, [r0[0], r0[1] + 0.06, r0[2]], [r1[0], r1[1] + 0.06, r1[2]], 0.30, 0.20, P.terracottaRidge, 0);
    if (in0 > 0.2) {
      addBeamBetween(m, c00, r0, 0.20, 0.14, P.terracottaRidge, 0);
      addBeamBetween(m, c10, r0, 0.20, 0.14, P.terracottaRidge, 0);
    }
    if (in1 > 0.2) {
      addBeamBetween(m, c11, r1, 0.20, 0.14, P.terracottaRidge, 0);
      addBeamBetween(m, c01, r1, 0.20, 0.14, P.terracottaRidge, 0);
    }
  }
}

// Offset a convex 2D polygon inward (dist > 0) or outward (dist < 0) in local (x, z) space
function offsetConvexPolygon(poly, dist) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sign = area > 0 ? 1 : -1;
  const lines = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const nx = (-dz / len) * sign;
    const nz = (dx / len) * sign;
    return { x: a[0] + nx * dist, z: a[1] + nz * dist, dx: dx / len, dz: dz / len };
  });
  return poly.map((_, i) => {
    const l1 = lines[(i - 1 + poly.length) % poly.length];
    const l2 = lines[i];
    const det = l1.dx * l2.dz - l1.dz * l2.dx;
    if (Math.abs(det) < 1e-6) return [l2.x, l2.z];
    const t = ((l2.x - l1.x) * l2.dz - (l2.z - l1.z) * l2.dx) / det;
    return [l1.x + t * l1.dx, l1.z + t * l1.dz];
  });
}

// Gatewood Wing red terracotta perimeter hipped roof wrapping a central white flat-roofed clerestory atrium monitor
function addGatewoodPerimeterHippedRoof(m, glow, ring, bx, bz) {
  // Intersect e6 (v6 -> v7) with the Historic ME seam (v1 -> v11) to form Gatewood's clean 5-sided outer block
  const v1 = ring[1], v3 = ring[3], v4 = ring[4], v5 = ring[5], v6 = ring[6], v7 = ring[7], v11 = ring[11];
  const dx1 = v7[0] - v6[0], dz1 = v7[1] - v6[1];
  const dx2 = v11[0] - v1[0], dz2 = v11[1] - v1[1];
  const det = dx1 * dz2 - dz1 * dx2;
  const t = Math.abs(det) > 1e-6 ? ((v1[0] - v6[0]) * dz2 - (v1[1] - v6[1]) * dx2) / det : 4.5;
  const pSE = [v6[0] + t * dx1, v6[1] + t * dz1];

  const basePoly = [v3, v4, v5, v6, pSE].map(([px, pz]) => [px - bx, pz - bz]);
  const eavePoly = offsetConvexPolygon(basePoly, -0.32); // crisp +0.32 m roof eave overhang
  const crestPoly = offsetConvexPolygon(basePoly, 6.20); // 6.2 m perimeter terracotta roof skirt
  const monitorPoly = offsetConvexPolygon(basePoly, 8.15); // recessed white flat-roofed clerestory atrium monitor

  const eaveY = 16.22;
  const crestY = 18.62;
  const wellY = 18.44;
  const monTopY = 19.34;

  // Compute centroid for outward-normal test
  let cx = 0, cz = 0;
  for (const [px, pz] of basePoly) {
    cx += px;
    cz += pz;
  }
  cx /= basePoly.length;
  cz /= basePoly.length;

  // 1. Terracotta tile perimeter hipped skirt
  const skirtVerts = [];
  for (let i = 0; i < eavePoly.length; i++) {
    const j = (i + 1) % eavePoly.length;
    const o0 = [eavePoly[i][0], eaveY, eavePoly[i][1]];
    const o1 = [eavePoly[j][0], eaveY, eavePoly[j][1]];
    const c0 = [crestPoly[i][0], crestY, crestPoly[i][1]];
    const c1 = [crestPoly[j][0], crestY, crestPoly[j][1]];
    const midX = (o0[0] + o1[0]) * 0.5 - cx;
    const midZ = (o0[2] + o1[2]) * 0.5 - cz;
    const mLen = Math.hypot(midX, midZ) || 1;
    pushOutwardQuad(skirtVerts, o0, o1, c1, c0, [midX / mLen, 1.15, midZ / mLen]);

    // Terracotta hip ridge & crest cap beams
    addBeamBetween(m, o0, c0, 0.22, 0.14, P.terracottaRidge, 0);
    addBeamBetween(m, [c0[0], crestY + 0.05, c0[2]], [c1[0], crestY + 0.05, c1[2]], 0.28, 0.18, P.terracottaRidge, 0);
  }
  m.add(geometryFromPositions(skirtVerts), P.terracotta, 0);

  // 2. White flat roof well deck inside the terracotta perimeter crest
  const crestShape = new T.Shape(crestPoly.map(([px, pz]) => new T.Vector2(px, -pz)));
  const wellGeo = new T.ExtrudeGeometry(crestShape, { depth: 0.20, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, wellY - 0.14, 0);
  m.add(wellGeo, P.roofMembrane, 4);

  // 3. Central white flat-roofed clerestory atrium monitor
  const monShape = new T.Shape(monitorPoly.map(([px, pz]) => new T.Vector2(px, -pz)));
  const monBody = new T.ExtrudeGeometry(monShape, { depth: monTopY - wellY, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, wellY, 0);
  m.add(monBody, P.roofWhite, 4);

  // Clean white parapet coping rim atop the clerestory monitor
  const copingOuter = offsetConvexPolygon(monitorPoly, -0.14);
  const copingShape = new T.Shape(copingOuter.map(([px, pz]) => new T.Vector2(px, -pz)));
  const copingGeo = new T.ExtrudeGeometry(copingShape, { depth: 0.14, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, monTopY, 0);
  m.add(copingGeo, P.roofWhite, 4);

  // Continuous glazed clerestory ribbon windows with warm dusk atrium glow on all 5 sides of the monitor
  for (let i = 0; i < monitorPoly.length; i++) {
    const a = monitorPoly[i];
    const b = monitorPoly[(i + 1) % monitorPoly.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 2.0) continue;
    const midX = (a[0] + b[0]) * 0.5;
    const midZ = (a[1] + b[1]) * 0.5;
    // Outward normal pointing away from centroid
    let nx = -dz / len, nz = dx / len;
    if (nx * (midX - cx) + nz * (midZ - cz) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const yaw = Math.atan2(nx, nz);
    const gx = midX + nx * 0.05;
    const gz = midZ + nz * 0.05;
    m.add(new T.PlaneGeometry(len - 0.85, 0.54).rotateY(yaw).translate(gx, wellY + 0.46, gz), P.bronzeDark, 0);
    m.add(new T.PlaneGeometry(len - 1.05, 0.42).rotateY(yaw).translate(gx + nx * 0.02, wellY + 0.46, gz + nz * 0.02), P.glassWarmA, 5);
    glow.quad(len - 1.30, 0.14, gx + nx * 0.035, wellY + 0.48, gz + nz * 0.035, P.glowSoft, yaw);
  }
}

// ============================================================================
// HISTORIC 1930s ME FACADE & ROUND-ARCHED LIMESTONE PORTAL (e28)
// ============================================================================

// Historic 1930s dark tapestry brick facade: flat brick bays (no oversized Gothic pilasters!),
// limestone water-table, continuous 1st-floor belt course, crisp window sills & lintels,
// and subtle dark wrought-iron grilles on ground-level windows.
function dressHistoricFacade(wall, span, edgeIdx, skipRange = null, isHero = false) {
  // Continuous Indiana-limestone water-table, 1st-floor belt course, molded cornice & parapet coping
  wall.box(span + 0.16, 0.24, 0.28, 0, 1.48, 0.12, P.limestoneLight, 3);
  wall.box(span + 0.16, 0.28, 0.24, 0, 4.72, 0.11, P.limestone, 3);
  wall.box(span + 0.24, 0.52, 0.42, 0, 15.08, 0.19, P.limestoneLight, 3);
  wall.box(span + 0.18, 0.28, 0.28, 0, 15.46, 0.12, P.limestone, 3);

  // Restrained limestone corner quoins/trim at major facade ends on hero walls (flat brick between bays)
  if (isHero && span >= 14.0) {
    for (const side of [-1, 1]) {
      const cu = side * (span * 0.5 - 0.36);
      wall.box(0.56, 13.35, 0.16, cu, 8.20, 0.07, P.brickDeep, 1);
      for (const qy of [2.4, 3.8, 6.2, 8.6, 11.0, 13.4]) {
        wall.box(0.64, 0.36, 0.20, cu, qy, 0.09, P.limestone, 3);
      }
    }
  }

  if (span < 5.2) return;
  const isLightwell = edgeIdx === 21 || edgeIdx === 23;
  const usable = span - 2.6;
  const baySpacing = isHero ? 4.4 : isLightwell ? 7.8 : 6.0;
  const bays = Math.max(1, Math.round(usable / baySpacing));
  const step = usable / bays;
  const uStart = -usable * 0.5;

  // Rhythmic 4-story recessed windows on clean flat red-brown tapestry brick wall
  const floorSpecs = [
    [3.08, 1.98],
    [6.45, 2.22],
    [9.80, 2.18],
    [13.12, 2.00],
  ];
  const winW = clamp(step - 1.55, 1.38, 2.24);

  // Subtle horizontal darker tapestry brick spandrel bands along hero facades for brick variegation
  if (isHero) {
    for (const sy of [8.14, 11.46]) {
      wall.quad(usable + 1.2, 0.42, 0, sy, 0.025, P.brickDeep, 1);
    }
  }

  // Sweep crisp continuous limestone sill & lintel bands on non-e28 walls (individual sills/lintels on e28 hero front)
  const individualSills = edgeIdx === 28;
  if (!individualSills) {
    for (const [fy, fh] of floorSpecs) {
      wall.box(usable + 0.2, 0.12, 0.16, 0, fy - fh * 0.5 - 0.07, 0.08, P.limestoneLight, 3);
      wall.quad(usable + 0.2, 0.16, 0, fy + fh * 0.5 + 0.09, 0.055, P.limestone, 3);
    }
  }

  for (let b = 0; b < bays; b++) {
    const u = uStart + (b + 0.5) * step;
    if (skipRange && u > skipRange[0] - 0.9 && u < skipRange[1] + 0.9) continue;

    for (let f = 0; f < floorSpecs.length; f++) {
      const [fy, fh] = floorSpecs[f];
      const lit = ((b * 3 + f * 5 + edgeIdx * 7) % 5) < 2 || (f === 0 && (b + edgeIdx) % 2 === 0);

      // Individual crisp Indiana-limestone projecting sills (eye-level floors 1-2) & flush stone lintels on e28
      if (individualSills) {
        if (f <= 1) {
          wall.box(winW + 0.34, 0.14, 0.22, u, fy - fh * 0.5 - 0.08, 0.10, P.limestoneLight, 3);
        } else {
          wall.quad(winW + 0.34, 0.16, u, fy - fh * 0.5 - 0.08, 0.07, P.limestoneLight, 3);
        }
        wall.quad(winW + 0.30, 0.22, u, fy + fh * 0.5 + 0.12, 0.06, P.limestone, 3);
      }

      wall.quad(winW + 0.14, fh + 0.12, u, fy, 0.04, P.bronzeDark, 0);
      wall.quad(winW - 0.04, fh - 0.08, u, fy, 0.06, lit ? P.glassWarmA : P.glassCool, lit ? 5 : 6);

      if (isHero) {
        // Multi-pane sash muntin cross
        wall.quad(0.065, fh - 0.06, u, fy, 0.08, P.bronzeDark, 0);
        wall.quad(winW - 0.06, 0.065, u, fy + 0.10, 0.08, P.bronzeDark, 0);
      }

      // Subtle dark wrought-iron grilles on visible public ground-level historic windows
      if (f === 0 && (isHero || edgeIdx === 25)) {
        const grilleH = fh * 0.58;
        const grilleY = fy - fh * 0.18;
        wall.quad(winW - 0.04, 0.045, u, grilleY + grilleH * 0.5, 0.095, P.iron, 0);
        wall.quad(winW - 0.04, 0.045, u, grilleY - grilleH * 0.5, 0.095, P.iron, 0);
        const barCount = isHero ? 4 : 2;
        for (let k = 0; k < barCount; k++) {
          const bu = u + (((k + 0.5) / barCount) - 0.5) * (winW - 0.22);
          wall.quad(0.036, grilleH, bu, grilleY, 0.095, P.iron, 0);
        }
      }
    }
  }
}

// Helper: extruded semicircular limestone archivolt ring (outer radius rOut, inner radius rIn)
function addArchivoltRing(wall, uCenter, ySpring, pz, depth, rIn, rOut, color, finish = 3, segs = 9) {
  const pts = [];
  for (let k = 0; k <= segs; k++) {
    const a = (k / segs) * Math.PI;
    pts.push([Math.cos(a) * rOut, Math.sin(a) * rOut]);
  }
  for (let k = segs; k >= 0; k--) {
    const a = (k / segs) * Math.PI;
    pts.push([Math.cos(a) * rIn, Math.sin(a) * rIn]);
  }
  wall.frontShape(pts, depth, uCenter, ySpring, pz, color, finish);
}

// Helper: semicircular backlit glass fanlight disc
function addSemicircleGlass(wall, uCenter, ySpring, pz, radius, color, finish = 5, segs = 9) {
  const pts = [];
  for (let k = 0; k <= segs; k++) {
    const a = (k / segs) * Math.PI;
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  wall.frontShape(pts, 0.03, uCenter, ySpring, pz, color, finish);
}

// Real-world Engineering Mall Main Entrance (e28):
// Flush round-arched Indiana limestone portal (NO peaked Tudor/Gothic gable!),
// recessed stepped limestone jambs, carved rosettes/medallions, wrought-iron fanlight lunette,
// octagonal Indiana limestone emblem medallion centered above the arch, carved frieze header with
// "MECHANICAL ENGINEERING" sign, divided-light transom, double dark-bronze glass doors, and
// concrete/granite entry steps flanked by limestone cheek walls topped with round concrete planters.
function addHistoricRoundArchPortal(wall, localGround, signHolder) {
  const [wx0, wz0] = wall.toWorld(0, 1.2);
  const gy = localGround(wx0, wz0);
  const stepTopY = gy + 0.64;

  // Flush-to-subtly-stepped Indiana limestone surround bay (y = gy - 0.5 .. gy + 6.20, no gable!)
  // Backing stays at z <= 0.18 so recessed glass doors & semicircular fanlight (z = 0.22..0.28) are 100% clear!
  wall.box(6.60, 6.65, 0.18, 0, gy + 2.82, 0.09, P.limestone, 3);
  for (const side of [-1, 1]) {
    wall.box(1.50, 5.45, 0.16, side * 2.10, gy + 2.70, 0.22, P.limestoneLight, 3);
  }

  // Recessed stepped Indiana limestone jambs flanking the doorway opening (2 stepped reveals)
  for (const side of [-1, 1]) {
    wall.box(0.68, 3.80, 0.24, side * 1.92, stepTopY + 1.56, 0.32, P.limestone, 3);
    wall.box(0.34, 3.65, 0.16, side * 1.44, stepTopY + 1.52, 0.26, P.limestoneShade, 3);
    // Molded limestone impost block at arch springline
    wall.box(1.12, 0.22, 0.36, side * 1.88, stepTopY + 3.06, 0.34, P.limestoneLight, 3);
  }

  // Dark-bronze recessed doorway framing, double glass doors & divided-light transom
  const doorH = 2.38;
  const doorY = stepTopY + doorH * 0.5;
  const transomY = stepTopY + doorH + 0.34;
  const springY = stepTopY + 3.04; // gy + 3.68 m

  wall.box(2.74, 3.06, 0.16, 0, stepTopY + 1.53, 0.16, P.bronzeDark, 0);
  // Double dark-bronze glass doors
  for (const leaf of [-0.62, 0.62]) {
    wall.quad(1.06, doorH - 0.28, leaf, doorY + 0.06, 0.26, P.glassWarmB, 5);
    wall.quad(1.08, 0.24, leaf, stepTopY + 0.14, 0.27, P.bronzeDark, 0);
    wall.quad(1.06, 0.08, leaf, stepTopY + 1.12, 0.27, P.bronzeDark, 0);
    // Vertical bronze pull bar near center meeting stile
    wall.box(0.05, 0.44, 0.07, leaf * 0.24, stepTopY + 1.15, 0.30, P.bronzeMid, 2);
  }
  wall.quad(0.10, doorH, 0, doorY, 0.275, P.bronzeDark, 0);

  // Horizontal bronze & limestone transom bar + 5-pane divided-light transom
  wall.box(2.68, 0.14, 0.14, 0, stepTopY + doorH + 0.02, 0.26, P.bronzeDark, 0);
  wall.quad(2.50, 0.56, 0, transomY, 0.25, P.glassWarmA, 5);
  for (const mu of [-0.84, -0.42, 0, 0.42, 0.84]) {
    wall.quad(0.055, 0.60, mu, transomY, 0.275, P.bronzeDark, 0);
  }
  wall.box(2.74, 0.14, 0.18, 0, springY, 0.28, P.bronzeDark, 0);

  // Semicircular round arch with warm glass lunette + wrought-iron fanlight grille
  const archR = 1.26;
  addSemicircleGlass(wall, 0, springY, 0.20, archR, P.glassWarmB, 5, 8);
  // Concentric inner wrought-iron fanlight half-ring + 7 radial fan spokes
  addArchivoltRing(wall, 0, springY, 0.25, 0.04, 0.56, 0.63, P.iron, 2, 6);
  for (let k = 1; k <= 7; k++) {
    const a = (k / 8) * Math.PI;
    const midR = archR * 0.5;
    const [sx, sz] = wall.toLocal(Math.cos(a) * midR, 0.27);
    const spoke = new T.PlaneGeometry(archR - 0.04, 0.05)
      .rotateZ(a)
      .rotateY(wall.angle)
      .translate(sx, springY + Math.sin(a) * midR, sz);
    wall.addRaw(spoke, P.iron, 2);
  }

  // Stepped semicircular Indiana limestone archivolts + carved stone rosettes/medallions
  addArchivoltRing(wall, 0, springY, 0.24, 0.20, archR, archR + 0.34, P.limestone, 3, 8);
  addArchivoltRing(wall, 0, springY, 0.30, 0.22, archR + 0.34, archR + 0.66, P.limestoneLight, 3, 8);
  // 7 carved limestone rosettes embedded along the middle archivolt ring
  for (let k = 0; k < 7; k++) {
    const a = ((k + 0.5) / 7) * Math.PI;
    const rMed = archR + 0.50;
    const [rx, rz] = wall.toLocal(Math.cos(a) * rMed, 0.55);
    const rosette = new T.BoxGeometry(0.19, 0.19, 0.08)
      .rotateZ(Math.PI * 0.25)
      .rotateY(wall.angle)
      .translate(rx, springY + Math.sin(a) * rMed, rz);
    wall.addRaw(rosette, P.limestoneLight, 3);
  }
  // Paired carved spandrel medallions flanking the upper shoulders of the round arch
  for (const side of [-1, 1]) {
    wall.medallion(0.22, 0.24, 0.08, side * 1.96, springY + 1.38, 0.36, P.limestoneLight, 3, 6, Math.PI / 6);
  }

  // Paired classic dark-bronze wall lanterns flanking the stepped limestone jambs
  for (const side of [-1, 1]) {
    const lu = side * 2.66;
    wall.box(0.16, 0.14, 0.28, lu, gy + 2.95, 0.38, P.iron, 2);
    wall.box(0.26, 0.08, 0.26, lu, gy + 3.16, 0.46, P.iron, 2);
    wall.box(0.24, 0.08, 0.24, lu, gy + 2.66, 0.46, P.iron, 2);
    wall.glowBox(0.18, 0.40, 0.18, lu, gy + 2.91, 0.46, P.glowWarm);
  }

  // Carved Indiana limestone frieze header carrying the "MECHANICAL ENGINEERING" sign
  const friezeY = springY + archR + 0.92; // ~ gy + 5.86 m
  wall.box(6.75, 0.18, 0.36, 0, friezeY - 0.56, 0.28, P.limestoneLight, 3);
  wall.box(6.60, 1.02, 0.32, 0, friezeY, 0.26, P.limestone, 3);
  wall.box(6.95, 0.24, 0.48, 0, friezeY + 0.62, 0.34, P.limestoneLight, 3);
  signHolder.historic = wall.signTransform(0, friezeY, 0.44);

  // Prominent octagonal Indiana limestone emblem medallion centered above the round arch & frieze
  const medY = friezeY + 1.48; // ~ gy + 7.34 m (centered cleanly in 2nd-story bay)
  wall.box(2.15, 1.85, 0.14, 0, medY, 0.08, P.limestone, 3);
  wall.medallion(0.74, 0.78, 0.16, 0, medY, 0.18, P.limestoneLight, 3, 8, Math.PI / 8);
  wall.medallion(0.56, 0.58, 0.10, 0, medY, 0.24, P.limestoneShade, 3, 8, Math.PI / 8);
  wall.medallion(0.32, 0.36, 0.10, 0, medY, 0.29, P.limestoneLight, 3, 8, Math.PI / 8);
  wall.box(0.46, 0.09, 0.06, 0, medY, 0.34, P.limestoneShade, 3);
  wall.box(0.09, 0.46, 0.06, 0, medY, 0.34, P.limestoneShade, 3);

  // Clean symmetrical 3rd- and 4th-story brick-framed hall windows directly above the portal
  // (flush with the rest of the 1930s facade, beneath the continuous horizontal cornice & terracotta hipped roof)
  for (const [fy, fh] of [[9.80, 2.18], [13.12, 2.00]]) {
    for (const wu of [-1.42, 1.42]) {
      wall.quad(2.02, 0.16, wu, fy - fh * 0.5 - 0.08, 0.07, P.limestoneLight, 3);
      wall.quad(1.96, 0.22, wu, fy + fh * 0.5 + 0.12, 0.06, P.limestone, 3);
      wall.quad(1.78, fh + 0.10, wu, fy, 0.04, P.bronzeDark, 0);
      wall.quad(1.62, fh - 0.08, wu, fy, 0.06, P.glassWarmA, 5);
      wall.quad(0.06, fh - 0.06, wu, fy, 0.08, P.bronzeDark, 0);
      wall.quad(1.60, 0.06, wu, fy + 0.10, 0.08, P.bronzeDark, 0);
    }
  }

  // Concrete / granite entry steps flanked by Indiana-limestone cheek walls topped with round concrete planters
  // Top landing flush with doorway threshold
  wall.box(5.6, stepTopY - (gy - 0.35), 1.15, 0, (stepTopY + gy - 0.35) * 0.5, 0.72, P.granite, 4);
  for (let s = 0; s < 4; s++) {
    const sh = (4 - s) * 0.16;
    const sw = 5.6 + s * 0.18;
    wall.box(sw, sh + 0.40, 0.48, 0, gy + sh * 0.5 - 0.20, 1.32 + s * 0.44, s % 2 === 0 ? P.granite : P.concrete, 4);
  }
  for (const side of [-1, 1]) {
    const cu = side * 3.16;
    // Stepped Indiana-limestone cheek wall + coping cap
    wall.box(0.64, 1.18, 2.38, cu, gy + 0.32, 1.72, P.limestone, 3);
    wall.box(0.74, 0.12, 2.48, cu, gy + 0.96, 1.72, P.limestoneLight, 3);
    // Round concrete planter perched cleanly atop the front end of each cheek wall
    const pd = 2.42;
    const py = gy + 1.02;
    wall.column(0.42, 0.31, 0.50, cu, py + 0.25, pd, P.concrete, 4, 8);
    wall.column(0.46, 0.44, 0.09, cu, py + 0.52, pd, P.limestoneLight, 4, 8);
    wall.foliage(0.39, 0.36, 0.39, cu, py + 0.80, pd, P.yewMid, side * 0.6);
  }
}

// ============================================================================
// ROGER B. GATEWOOD WING (2009 LEED GOLD: e3, e4, e5, e6..e10, e0..e2)
// ============================================================================

// Glazed curtain-wall bay with warm interior floor glow strips, dark-bronze mullions & optional brise-soleil louvers
function addGatewoodCurtainBay(wall, u0, u1, yBot, yTop, includeLouvers = true, warmBias = 0) {
  const w = u1 - u0;
  const h = yTop - yBot;
  const uMid = (u0 + u1) * 0.5;
  const yMid = (yBot + yTop) * 0.5;

  wall.quad(w + 0.16, h + 0.16, uMid, yMid, 0.04, P.bronzeDark, 0);

  const cols = Math.max(2, Math.round(w / 2.65));
  const colW = w / cols;
  const floorLevels = yBot < 2.2
    ? [[yBot, 4.45], [4.75, 8.35], [8.65, 12.25], [12.55, yTop]]
    : yBot < 5.5
      ? [[yBot, 8.35], [8.65, 12.25], [12.55, yTop]]
      : [[yBot, 10.65], [10.95, yTop]];

  for (let r = 0; r < floorLevels.length; r++) {
    const [fy0, fy1] = floorLevels[r];
    if (fy1 - fy0 < 0.8) continue;
    const fyMid = (fy0 + fy1) * 0.5;
    const fh = fy1 - fy0 - 0.14;

    wall.glowQuad(w - 0.26, 0.18, uMid, fy1 - 0.22, 0.085, P.glowSoft);

    for (let c = 0; c < cols; c++) {
      const cu = u0 + (c + 0.5) * colW;
      const warm = ((c + r + warmBias) % 3 !== 0) || r === 0;
      wall.quad(colW - 0.14, fh, cu, fyMid, 0.07, warm ? P.glassWarmA : P.glassCool, warm ? 5 : 6);
    }

    if (r < floorLevels.length - 1) {
      wall.quad(w + 0.06, 0.30, uMid, fy1 + 0.14, 0.10, P.bronzeDark, 0);
    }
  }

  for (let c = 0; c <= cols; c++) {
    const mu = u0 + c * colW;
    if (c === 0 || c === cols) {
      wall.box(0.11, h + 0.06, 0.20, mu, yMid, 0.14, P.bronzeDark, 0);
    } else {
      wall.quad(0.11, h + 0.06, mu, yMid, 0.10, P.bronzeDark, 0);
    }
  }

  if (includeLouvers) {
    const louverYs = yBot < 2.2 ? [4.55, 8.48, 12.38] : yBot < 5.5 ? [8.48, 12.38] : [10.78];
    const bracketCount = Math.max(2, Math.round(w / 5.4) + 1);
    for (const ly of louverYs) {
      if (ly < yBot + 1.0 || ly > yTop - 0.4) continue;
      for (const lz of [0.36, 0.72]) {
        wall.box(w + 0.10, 0.06, 0.16, uMid, ly, lz, P.steelSilver, 2);
      }
      for (let b = 0; b < bracketCount; b++) {
        const bu = u0 + (w * b) / (bracketCount - 1);
        wall.box(0.08, 0.11, 0.72, bu, ly - 0.03, 0.44, P.bronzeDark, 0);
      }
    }
  }
}

// NW Roger B. Gatewood Wing Facade & Rounded Indiana-Limestone Arched Portal (e3, 25.66 m)
function dressGatewoodNW(wall, span, localGround) {
  const eu = 6.8; // Exact OSM entrance at (24.3, 49.4)
  const [wxE, wzE] = wall.toWorld(eu, 1.5);
  const gy = localGround(wxE, wzE);

  // Molded Indiana-limestone roof cornice meeting the terracotta perimeter hipped roof cleanly at y = 16.22 m
  wall.box(span + 0.24, 0.46, 0.42, 0, 15.96, 0.18, P.limestoneLight, 3);
  wall.box(span + 0.28, 0.16, 0.46, 0, 16.22, 0.20, P.bronzeDark, 2);

  // Warm brick & Indiana-limestone framing piers (outer corners + portal flanks)
  for (const [pu, pw] of [
    [-span * 0.5 + 1.05, 2.10],
    [eu - 3.92, 1.64],
    [eu + 3.92, 1.64],
  ]) {
    wall.box(pw, 15.72, 0.34, pu, 7.86, 0.15, P.brickWarm, 1);
    wall.box(pw + 0.12, 1.65, 0.40, pu, 0.82, 0.18, P.limestone, 3);
    wall.box(pw + 0.12, 0.26, 0.42, pu, 4.65, 0.19, P.limestoneLight, 3);
  }

  // Left studio wing (u = -10.4 .. +2.0): ground-floor limestone gallery + 2nd/3rd-story glazed curtain wall
  wall.box(12.6, 4.55, 0.24, -4.15, 2.32, 0.12, P.limestone, 3);
  wall.box(12.8, 0.26, 0.32, -4.15, 4.65, 0.16, P.limestoneLight, 3);
  for (let i = 0; i < 4; i++) {
    const gu = -8.7 + i * 3.0;
    wall.quad(2.32, 3.02, gu, 2.30, 0.26, P.bronzeDark, 0);
    wall.quad(2.12, 2.82, gu, 2.30, 0.28, i % 2 === 0 ? P.glassWarmB : P.glassMid, i % 2 === 0 ? 5 : 6);
    wall.box(2.44, 0.16, 0.22, gu, 0.74, 0.22, P.limestoneLight, 3);
  }
  addGatewoodCurtainBay(wall, -10.35, 2.05, 4.78, 15.68, true, 1);

  // Prominent Rounded Indiana-Limestone Arched Portal with Carved Keystone & Cornice (at eu = +6.8)
  const stepTopY = gy + 0.42;
  const springY = stepTopY + 3.08; // ~ gy + 3.50 m
  const archR = 1.62;

  // Dressed Indiana limestone portal surround framing the rounded arch
  // Backing stays at z <= 0.20 while flanking jamb piers & archivolts frame the recessed glass doors cleanly!
  wall.box(6.24, 5.75, 0.20, eu, gy + 2.88, 0.10, P.limestone, 3);
  for (const side of [-1, 1]) {
    wall.box(1.42, 3.60, 0.22, eu + side * 2.38, gy + 1.80, 0.28, P.limestoneLight, 3);
  }
  // Projecting molded Indiana limestone portal cornice crowning the arch
  wall.box(6.72, 0.34, 0.62, eu, gy + 5.88, 0.32, P.limestoneLight, 3);
  wall.box(6.50, 0.16, 0.48, eu, gy + 5.64, 0.26, P.limestone, 3);

  // Stepped semicircular Indiana limestone archivolts + prominent tapered keystone
  addArchivoltRing(wall, eu, springY, 0.28, 0.22, archR, archR + 0.36, P.limestoneLight, 3, 9);
  addArchivoltRing(wall, eu, springY, 0.34, 0.22, archR + 0.36, archR + 0.60, P.limestone, 3, 9);
  // Carved tapered Indiana limestone keystone centered at top of arch
  wall.frontShape(
    [[-0.24, 0], [0.24, 0], [0.34, 0.82], [-0.34, 0.82]],
    0.34,
    eu,
    springY + archR - 0.10,
    0.32,
    P.limestoneLight,
    3
  );

  // Recessed dark-framed glass double doors, sidelights, transom & semicircular glazed arch fanlight
  wall.box(3.38, 3.16, 0.16, eu, stepTopY + 1.58, 0.20, P.bronzeDark, 0);
  // Backlit semicircular glass fanlight inside the arch
  addSemicircleGlass(wall, eu, springY, 0.22, archR + 0.02, P.glassWarmB, 5, 9);
  // Crisp dark-bronze radial/vertical mullions across the semicircular fanlight
  wall.box(3.26, 0.14, 0.16, eu, springY, 0.30, P.bronzeDark, 0);
  wall.box(0.08, archR - 0.04, 0.08, eu, springY + archR * 0.5, 0.28, P.bronzeDark, 0);
  for (const side of [-1, 1]) {
    wall.box(0.08, archR * 0.84, 0.08, eu + side * 0.78, springY + archR * 0.42, 0.28, P.bronzeDark, 0);
  }

  // Divided-light rectangular glass transom above the doors
  wall.quad(3.16, 0.64, eu, stepTopY + 2.74, 0.29, P.glassWarmA, 5);
  wall.box(3.26, 0.12, 0.14, eu, stepTopY + 2.40, 0.30, P.bronzeDark, 0);
  for (const mu of [-1.06, 0, 1.06]) {
    wall.box(0.08, 3.06, 0.12, eu + mu, stepTopY + 1.54, 0.30, P.bronzeDark, 0);
  }
  // Twin recessed dark-framed glass double entry doors + narrow sidelights
  for (const leaf of [-0.52, 0.52]) {
    wall.quad(0.92, 2.12, eu + leaf, stepTopY + 1.24, 0.30, P.glassWarmB, 5);
    wall.box(0.94, 0.24, 0.07, eu + leaf, stepTopY + 0.14, 0.29, P.bronzeDark, 0);
    wall.box(0.05, 0.42, 0.07, eu + leaf * 0.22, stepTopY + 1.12, 0.34, P.steelSilver, 2);
  }
  for (const side of [-1, 1]) {
    wall.quad(0.44, 2.26, eu + side * 1.34, stepTopY + 1.22, 0.29, P.glassWarmA, 5);
    // Warm architectural bronze wall sconces on limestone portal piers
    const su = eu + side * 2.46;
    wall.box(0.18, 0.44, 0.18, su, gy + 2.78, 0.44, P.bronzeDark, 2);
    wall.glowBox(0.12, 0.28, 0.10, su, gy + 2.78, 0.50, P.glowWarm);
  }

  // Upper 2-story glazed atrium window bay cleanly above the NW limestone portal cornice
  addGatewoodCurtainBay(wall, eu - 3.06, eu + 3.06, 6.20, 15.68, true, 0);

  // Broad granite/limestone threshold steps meeting the NW herringbone brick plaza flush
  for (let s = 0; s < 3; s++) {
    const sh = (3 - s) * 0.14;
    wall.box(5.6 + s * 0.38, sh + 0.38, 0.62, eu, gy + sh * 0.5 - 0.19, 0.62 + s * 0.50, s === 0 ? P.limestoneLight : P.granite, s === 0 ? 3 : 4);
  }
}

// West Gatewood Wing Facade facing Bell Tower / Engineering Mall South (e4, 17.70 m)
function dressGatewoodWest(wall, span) {
  wall.box(span + 0.24, 0.46, 0.42, 0, 15.96, 0.18, P.limestoneLight, 3);
  wall.box(span + 0.28, 0.16, 0.46, 0, 16.22, 0.20, P.bronzeDark, 2);

  for (const side of [-1, 1]) {
    const pu = side * (span * 0.5 - 1.15);
    wall.box(2.30, 15.72, 0.34, pu, 7.86, 0.15, P.brickWarm, 1);
    wall.box(2.40, 2.2, 0.40, pu, 1.1, 0.18, P.limestone, 3);
  }

  addGatewoodCurtainBay(wall, -6.5, 6.5, 1.25, 15.68, true, 2);
  wall.box(13.4, 1.55, 0.32, 0, 0.55, 0.14, P.limestone, 3);
}

// South Gatewood Wing Facade & Grand WALC-Facing Entrance (e5, 46.79 m)
function dressGatewoodSouth(wall, span, localGround, signHolder) {
  // Molded Indiana-limestone cornice meeting the terracotta perimeter hipped roof cleanly at y = 16.22 m
  wall.box(span + 0.24, 0.46, 0.42, 0, 15.96, 0.18, P.limestoneLight, 3);
  wall.box(span + 0.28, 0.16, 0.46, 0, 16.22, 0.20, P.bronzeDark, 2);
  wall.box(span + 0.18, 0.30, 0.30, 0, 4.65, 0.14, P.limestoneLight, 3);

  const bays = 7;
  const usable = span - 3.0;
  const step = usable / bays;
  const u0 = -usable * 0.5;
  const portalU = u0 + 3 * step; // -3.13 m: centered cleanly between OSM trees at u = -9.9 & u = +3.2

  // Emphasized projecting horizontal louvered metal brise-soleil sunshades running above
  // the continuous 2nd-story (y = 8.48 m) and 3rd-story (y = 12.36 m) window bands + sleek upper trim (y = 15.58 m)
  for (const ly of [8.48, 12.36]) {
    wall.box(usable + 0.6, 0.32, 0.20, 0, ly - 0.04, 0.14, P.bronzeDark, 0);
    // 4 projecting metallic louver blades (0.28 .. 1.18 m outward) + crisp front fascia rail
    for (const lz of [0.30, 0.56, 0.82, 1.08]) {
      wall.box(usable + 0.6, 0.065, 0.18, 0, ly, lz, P.steelSilver, 2);
    }
    wall.box(usable + 0.64, 0.11, 0.08, 0, ly, 1.20, P.steelPewter, 2);
  }
  wall.box(usable + 0.6, 0.28, 0.20, 0, 15.54, 0.14, P.bronzeDark, 0);
  wall.box(usable + 0.6, 0.07, 0.42, 0, 15.58, 0.42, P.steelSilver, 2);

  for (let p = 0; p <= bays; p++) {
    const pu = u0 + p * step;
    if (p === 3) {
      // Pier above the grand South Gatewood entrance starts cleanly above the 1st-floor portal lintel
      wall.box(1.15, 11.10, 0.32, pu, 10.22, 0.14, P.brickWarm, 1);
    } else {
      wall.box(1.15, 15.72, 0.32, pu, 7.86, 0.14, p % 2 === 0 ? P.limestone : P.brickWarm, p % 2 === 0 ? 3 : 1);
      wall.box(1.24, 4.6, 0.36, pu, 2.3, 0.16, P.limestone, 3);
    }
    // Sturdy dark-bronze cantilever outrigger brackets anchoring the projecting 2nd- & 3rd-story sunshades at every pier
    for (const ly of [8.46, 12.34]) {
      wall.box(0.11, 0.14, 1.16, pu, ly - 0.03, 0.64, P.bronzeDark, 2);
    }
  }

  for (let b = 0; b < bays; b++) {
    const bu0 = u0 + b * step + 0.62;
    const bu1 = u0 + (b + 1) * step - 0.62;
    const bMid = (bu0 + bu1) * 0.5;
    const bw = bu1 - bu0;
    // Upper 3-story curtain bay (2nd & 3rd story continuous bands + clerestory top band)
    wall.quad(bw + 0.12, 10.90, bMid, 10.22, 0.04, P.bronzeDark, 0);
    wall.quad(0.11, 10.90, bMid, 10.22, 0.10, P.bronzeDark, 0);
    // Mid-bay sunshade outrigger brackets supporting 2nd- & 3rd-story projecting brise-soleil
    for (const ly of [8.46, 12.34]) {
      wall.box(0.08, 0.11, 1.12, bMid, ly - 0.03, 0.62, P.bronzeDark, 2);
    }
    const rowSpecs = [
      [6.56, 3.42],
      [10.42, 3.42],
      [13.98, 2.86],
    ];
    for (let r = 0; r < rowSpecs.length; r++) {
      const [ry, rh] = rowSpecs[r];
      wall.glowQuad(bw - 0.20, 0.18, bMid, ry + rh * 0.42, 0.085, P.glowSoft);
      for (const side of [-1, 1]) {
        const warm = ((b + r + (side > 0 ? 1 : 0)) % 3 !== 0) || r === 0;
        wall.quad(bw * 0.48 - 0.08, rh, bMid + side * bw * 0.25, ry, 0.07, warm ? P.glassWarmA : P.glassCool, warm ? 5 : 6);
      }
    }

    // Ground-floor modern studio storefront windows on bays flanking the grand south entrance (skip b=2,3 owned by portal)
    if (b !== 2 && b !== 3) {
      wall.quad(bw + 0.12, 3.25, bMid, 2.72, 0.06, P.bronzeDark, 0);
      wall.quad(bw - 0.18, 3.02, bMid, 2.72, 0.08, b % 2 === 0 ? P.glassWarmA : P.glassMid, b % 2 === 0 ? 5 : 6);
      wall.quad(0.08, 3.10, bMid, 2.72, 0.10, P.bronzeDark, 0);
      wall.quad(bw, 0.09, bMid, 3.35, 0.10, P.bronzeDark, 0);
      wall.glowQuad(bw - 0.30, 0.16, bMid, 3.96, 0.09, P.glowSoft);
      wall.box(bw + 0.26, 0.22, 0.28, bMid, 1.02, 0.14, P.limestoneLight, 3);
    }
  }

  // Grand WALC-Facing South Gatewood Wing Entrance Portal (centered at portalU = -3.13 m)
  {
    const [wxS, wzS] = wall.toWorld(portalU, 1.5);
    const gy = localGround(wxS, wzS);
    const eu = portalU;

    // Limestone-framed recessed portal piers + carved header band spanning u = -7.85 .. +1.59
    wall.box(9.6, 0.42, 0.48, eu, gy + 4.44, 0.24, P.limestoneLight, 3);
    for (const side of [-1, 1]) {
      const pu = eu + side * 4.35;
      wall.box(0.92, 4.65, 0.50, pu, gy + 2.32, 0.25, P.limestone, 3);
      wall.box(1.04, 0.62, 0.56, pu, gy + 0.31, 0.28, P.limestoneShade, 3);
      wall.box(1.02, 0.22, 0.56, pu, gy + 4.32, 0.28, P.limestoneLight, 3);
      // Warm architectural cylinder wall sconce on each limestone portal pier
      wall.box(0.18, 0.42, 0.18, pu, gy + 2.68, 0.54, P.bronzeDark, 2);
      wall.glowBox(0.12, 0.28, 0.10, pu, gy + 2.68, 0.60, P.glowWarm);
    }

    // Flanking narrow ground-floor glass sidelight panels outside the portal piers
    for (const side of [-1, 1]) {
      const su = eu + side * 5.26;
      wall.quad(0.96, 3.25, su, 2.72, 0.06, P.bronzeDark, 0);
      wall.quad(0.76, 3.02, su, 2.72, 0.08, P.glassWarmA, 5);
      wall.box(1.04, 0.22, 0.28, su, 1.02, 0.14, P.limestoneLight, 3);
    }

    // Full-height illuminated glazed lobby vestibule backdrop + transom mullions
    wall.box(7.82, 4.36, 0.28, eu, gy + 2.18, 0.14, P.bronzeDark, 0);
    wall.quad(7.52, 4.10, eu, gy + 2.12, 0.29, P.glassWarmB, 5);
    wall.glowQuad(7.10, 0.26, eu, gy + 3.68, 0.305, P.glowSoft);
    wall.quad(7.60, 0.13, eu, gy + 2.54, 0.32, P.bronzeDark, 0);
    for (const du of [-3.76, -2.55, -0.45, 0.45, 2.55, 3.76]) {
      wall.quad(0.11, 4.16, eu + du, gy + 2.12, 0.32, P.bronzeDark, 0);
    }

    // Twin pairs of brushed-aluminum & glass double entry doors with horizontal push bars & kickplates
    for (const dCenter of [eu - 1.50, eu + 1.50]) {
      wall.box(2.04, 2.46, 0.12, dCenter, gy + 1.24, 0.33, P.steelPewter, 2);
      for (const leaf of [-0.50, 0.50]) {
        const lu = dCenter + leaf;
        wall.quad(0.86, 2.14, lu, gy + 1.28, 0.40, P.glassWarmA, 5);
        wall.box(0.88, 0.26, 0.08, lu, gy + 0.15, 0.38, P.steelSilver, 2);
        wall.box(0.72, 0.055, 0.09, lu, gy + 1.06, 0.43, P.steelSilver, 2);
      }
      wall.box(0.06, 2.40, 0.12, dCenter, gy + 1.24, 0.37, P.bronzeDark, 0);
    }

    // Center bronze directory mullion pier + ADA push-button post
    wall.box(0.78, 2.48, 0.24, eu, gy + 1.24, 0.36, P.bronzeDark, 2);
    wall.glowBox(0.46, 0.72, 0.04, eu, gy + 1.58, 0.49, P.glowSoft);
    wall.box(0.12, 1.02, 0.12, eu - 3.35, gy + 0.51, 1.25, P.bronzeDark, 2);
    wall.box(0.11, 0.11, 0.04, eu - 3.35, gy + 0.88, 1.32, P.steelSilver, 2);

    // Cantilevered flat dark-metal entrance canopy with light architectural soffit projecting 3.35 m toward WALC
    const cy = gy + 4.24;
    wall.box(9.2, 0.44, 3.38, eu, cy, 1.70, P.bronzeDark, 2);
    wall.box(9.28, 0.08, 3.44, eu, cy + 0.24, 1.70, P.steelSilver, 2);
    wall.box(8.6, 0.07, 2.82, eu, cy + 0.26, 1.70, P.glassCool, 6);
    // Clean light architectural soffit underside + recessed linear LED light bars
    wall.box(8.7, 0.08, 2.98, eu, cy - 0.20, 1.66, P.canopySoffitLight, 4);
    for (const lu of [-3.0, -1.0, 1.0, 3.0]) {
      wall.glowBox(1.35, 0.05, 0.22, eu + lu, cy - 0.25, 1.66, P.glowWarm);
    }
    wall.glowBox(7.8, 0.05, 0.18, eu, cy - 0.25, 2.86, P.glowWarm);

    // Twin cylindrical brushed-steel canopy columns on Indiana-limestone plinth bases + stainless tension tie-rods
    for (const side of [-1, 1]) {
      const cu = eu + side * 4.10;
      wall.column(0.11, 0.11, cy - gy - 0.55, cu, gy + 0.55 + (cy - gy - 0.55) * 0.5, 2.92, P.steelSilver, 2, 8);
      wall.box(0.46, 0.58, 0.46, cu, gy + 0.29, 2.92, P.limestone, 3);
      wall.box(0.52, 0.08, 0.52, cu, gy + 0.59, 2.92, P.limestoneLight, 3);
      const [rx, rz] = wall.toLocal(cu, 1.60);
      const rod = new T.CylinderGeometry(0.032, 0.032, 3.52, 6)
        .rotateX(-0.969)
        .rotateY(wall.angle)
        .translate(rx, cy + 1.155, rz);
      wall.addRaw(rod, P.steelSilver, 2);
      wall.box(0.18, 0.24, 0.24, cu, cy + 2.15, 0.20, P.bronzeDark, 2);
    }

    // Illuminated "ROGER B. GATEWOOD WING" fascia sign facing WALC (Sign 2)
    wall.box(7.6, 1.02, 0.18, eu, cy + 0.14, 3.40, P.bronzeDark, 2);
    signHolder.gatewoodSouth = wall.signTransform(eu, cy + 0.14, 3.52);

    // Wide brushed-concrete & Indiana-limestone entry terrace steps + 3 brushed-steel handrails (incl. center rail)
    for (let s = 0; s < 3; s++) {
      const sh = (3 - s) * 0.14;
      wall.box(8.8 + s * 0.36, sh + 0.40, 0.62, eu, gy + sh * 0.5 - 0.20, 0.72 + s * 0.54, s === 0 ? P.limestoneLight : P.concrete, s === 0 ? 3 : 4);
    }
    for (const hu of [eu - 4.15, eu, eu + 4.15]) {
      const [hx, hz] = wall.toLocal(hu, 1.42);
      const rail = new T.BoxGeometry(0.05, 0.05, 1.85)
        .rotateX(0.23)
        .rotateY(wall.angle)
        .translate(hx, gy + 0.98, hz);
      wall.addRaw(rail, P.steelSilver, 2);
      wall.box(0.05, 0.92, 0.05, hu, gy + 0.72, 0.68, P.steelSilver, 2);
      wall.box(0.05, 0.92, 0.05, hu, gy + 0.46, 2.18, P.steelSilver, 2);
    }
  }
}

// Stepped Gatewood SE transition edges (e6..e10)
function dressGatewoodTransition(wall, span, edgeIdx, localGround) {
  wall.box(span + 0.18, 0.42, 0.32, 0, 15.96, 0.14, P.limestoneLight, 3);
  wall.box(span + 0.22, 0.16, 0.38, 0, 16.22, 0.16, P.bronzeDark, 2);
  wall.box(span + 0.14, 0.26, 0.24, 0, 4.65, 0.10, P.limestone, 3);
  if (edgeIdx === 9 && span >= 7.0) {
    // Upper 3-story curtain-wall glazing above the SE inside-corner entrance
    addGatewoodCurtainBay(wall, -span * 0.38, span * 0.38, 4.85, 15.65, true, edgeIdx);

    // Real-world Gatewood Wing SE inside-corner entrance (e9, facing WALC / next to RAIL)
    // Recessed ground-floor dark-bronze & glass double doors + sidelights + projecting flat dark-metal canopy w/ light soffit
    const [wx0, wz0] = wall.toWorld(0, 1.4);
    const gy = localGround ? localGround(wx0, wz0) : 0;
    const stepTopY = gy + 0.14;
    const doorH = 2.42;

    // Grounded concrete threshold landing flush with the incoming sidewalk (strictly inside e8/RAIL pocket)
    wall.box(5.8, 0.44, 2.55, -0.35, gy - 0.14, 1.32, P.granite, 4);
    wall.box(5.85, 0.06, 0.18, -0.35, stepTopY - 0.02, 2.58, P.limestoneLight, 3);

    // Limestone jamb piers framing the ground-floor glazed vestibule (leaving center u = -2.3..+1.6 completely open)
    for (const pu of [-2.85, 2.15]) {
      wall.box(0.82, 4.55, 0.34, pu, gy + 2.28, 0.17, P.limestone, 3);
      wall.box(0.90, 0.22, 0.40, pu, gy + 4.52, 0.20, P.limestoneLight, 3);
    }

    // Dark-bronze recessed storefront surround + twin brushed-aluminum glass double doors + tall sidelights & transom
    const eu = -0.35;
    wall.box(4.24, 4.28, 0.16, eu, stepTopY + 2.14, 0.10, P.bronzeDark, 0);
    // Upper transom glass band + warm lobby interior header glow
    wall.quad(4.06, 1.48, eu, stepTopY + 3.44, 0.22, P.glassWarmA, 5);
    wall.glowQuad(3.90, 0.16, eu, stepTopY + 3.96, 0.23, P.glowSoft);
    wall.box(4.22, 0.14, 0.16, eu, stepTopY + 2.66, 0.24, P.bronzeDark, 0);
    // Vertical aluminum mullions separating double doors from flanking sidelights
    for (const mu of [-1.24, 0, 1.24]) {
      wall.box(0.08, 4.18, 0.14, eu + mu, stepTopY + 2.10, 0.24, P.steelSilver, 2);
    }
    // Flanking full-height sidelights
    for (const side of [-1, 1]) {
      wall.quad(0.74, 2.52, eu + side * 1.65, stepTopY + 1.32, 0.22, P.glassWarmA, 5);
      wall.box(0.76, 0.20, 0.08, eu + side * 1.65, stepTopY + 0.10, 0.23, P.bronzeDark, 0);
    }
    // Twin brushed-aluminum glass double doors with push bars & kickplates
    for (const leaf of [-0.58, 0.58]) {
      wall.quad(1.06, doorH - 0.26, eu + leaf, stepTopY + 1.28, 0.23, P.glassWarmB, 5);
      wall.box(1.10, 0.24, 0.08, eu + leaf, stepTopY + 0.12, 0.24, P.steelPewter, 2);
      wall.box(0.92, 0.055, 0.08, eu + leaf, stepTopY + 1.04, 0.27, P.steelSilver, 2);
      wall.box(0.05, 0.42, 0.07, eu + leaf * 0.22, stepTopY + 1.18, 0.28, P.steelSilver, 2);
    }

    // Projecting cantilevered flat dark-metal entrance canopy with light architectural soffit & recessed downlights
    // Width = 5.45m centered at eu = -0.35 (u = -3.08..+2.38, cleanly clear of e8 at u=-4.56 & RAIL past u=+4.56)
    const canY = stepTopY + 3.92;
    wall.box(5.48, 0.34, 2.38, eu, canY + 0.16, 1.24, P.bronzeDark, 2);
    wall.box(5.32, 0.06, 2.24, eu, canY - 0.02, 1.22, '#e2dfd8', 4);
    wall.box(5.54, 0.08, 2.44, eu, canY + 0.35, 1.24, P.limestoneLight, 3);
    // Twin brushed-steel outer canopy support columns on Indiana limestone plinths + pier wall sconces
    for (const side of [-1, 1]) {
      const cu = eu + side * 2.48;
      wall.box(0.42, 0.44, 0.42, cu, stepTopY + 0.16, 2.08, P.limestone, 3);
      wall.column(0.08, 0.08, canY - stepTopY - 0.34, cu, stepTopY + 0.38 + (canY - stepTopY - 0.34) * 0.5, 2.08, P.steelSilver, 2, 8);
      // Warm architectural wall sconces on flanking limestone piers
      wall.box(0.16, 0.40, 0.16, eu + side * 2.50, stepTopY + 2.48, 0.38, P.bronzeDark, 2);
      wall.glowBox(0.10, 0.24, 0.09, eu + side * 2.50, stepTopY + 2.48, 0.44, P.glowWarm);
    }
    // 3 warm recessed canopy downlights
    for (const lu of [-1.45, 0, 1.45]) {
      wall.glowBox(0.42, 0.04, 0.24, eu + lu, canY - 0.055, 1.24, P.glowWarm);
    }
  } else if (span >= 7.0) {
    addGatewoodCurtainBay(wall, -span * 0.38, span * 0.38, 4.85, 15.65, true, edgeIdx);
  } else if (span >= 3.8) {
    for (const fy of [6.8, 10.4, 13.8]) {
      wall.quad(span * 0.56, 2.2, 0, fy, 0.08, (edgeIdx + Math.round(fy)) % 2 ? P.glassWarmA : P.glassCool, (edgeIdx + Math.round(fy)) % 2 ? 5 : 6);
    }
  }
}

// Crisp 3-story vertical glass curtain-wall connector slot joining Gatewood Wing to Historic ME (e0..e2)
function dressGatewoodConnectorSlot(wall, span, edgeIdx) {
  wall.box(span + 0.14, 0.30, 0.26, 0, 15.48, 0.12, P.limestoneLight, 3);
  wall.box(span + 0.18, 0.16, 0.30, 0, 15.72, 0.14, P.bronzeDark, 2);
  wall.box(span + 0.12, 0.22, 0.22, 0, 1.48, 0.10, P.limestone, 3);
  if (span < 2.0) return;

  const w = span - 0.32;
  wall.quad(w + 0.12, 13.9, 0, 8.45, 0.04, P.bronzeDark, 0);
  const cols = span >= 4.2 ? 3 : 2;
  const colW = w / cols;
  const floors = [
    [1.65, 4.45],
    [4.75, 8.35],
    [8.65, 12.25],
    [12.55, 15.25],
  ];
  for (let r = 0; r < floors.length; r++) {
    const [y0, y1] = floors[r];
    const ym = (y0 + y1) * 0.5;
    const fh = y1 - y0 - 0.10;
    wall.glowQuad(w - 0.18, 0.16, 0, y1 - 0.18, 0.085, P.glowSoft);
    for (let c = 0; c < cols; c++) {
      const cu = -w * 0.5 + (c + 0.5) * colW;
      const warm = (r + c + edgeIdx) % 2 === 0 || r === 0;
      wall.quad(colW - 0.10, fh, cu, ym, 0.07, warm ? P.glassWarmA : P.glassMid, warm ? 5 : 6);
    }
    if (r < floors.length - 1) {
      wall.quad(w + 0.06, 0.28, 0, y1 + 0.14, 0.10, P.bronzeDark, 0);
    }
  }
  for (let c = 0; c <= cols; c++) {
    const mu = -w * 0.5 + c * colW;
    wall.quad(0.09, 13.9, mu, 8.45, 0.11, P.bronzeDark, 0);
  }
}

// ============================================================================
// AUTHENTIC ME SOUTH/EAST LOADING DOCK (e11, 500 3rd St, strictly d <= 5.15 m)
// ============================================================================
function addMELoadingDock(wall, localGround) {
  const dy = localGround(90.0, 68.5);

  // Sunken / stepped concrete loading apron (strictly d <= 5.10 m — zero overlap with RAIL/POTR!)
  wall.box(12.1, 0.42, 5.05, 0, dy - 0.22, 2.52, '#9a958c', 4);
  wall.box(12.2, 0.10, 0.18, 0, dy + 0.03, 4.96, P.safetyYellow, 4);

  // Flanking stepped concrete retaining walls framing the sunken dock bay (strictly d <= 4.95 m)
  for (const [side, ru] of [[-1, -5.98], [1, 5.92]]) {
    // Upper retaining wall section near building
    wall.box(0.36, 1.38, 2.55, ru, dy + 0.52, 1.30, P.concrete, 4);
    wall.box(0.42, 0.09, 2.62, ru, dy + 1.24, 1.30, P.limestoneLight, 4);
    // Stepped lower retaining wall section tapering toward the alley
    wall.box(0.34, 0.88, 2.35, ru, dy + 0.26, 3.72, P.concreteDark, 4);
    wall.box(0.40, 0.08, 2.40, ru, dy + 0.72, 3.72, P.concrete, 4);
    // Blue safety guardrail atop the retaining wall edge
    wall.box(0.055, 0.055, 2.30, ru - side * 0.04, dy + 1.98, 1.30, P.safetyBlue, 2);
    wall.box(0.055, 0.74, 0.055, ru - side * 0.04, dy + 1.62, 0.35, P.safetyBlue, 2);
    wall.box(0.055, 0.74, 0.055, ru - side * 0.04, dy + 1.62, 2.25, P.safetyBlue, 2);
  }

  // Dark brick backing panel at dock bay
  wall.box(11.9, 4.45, 0.22, 0, dy + 2.22, 0.11, P.brickDeep, 1);

  // Angled trapezoidal light-gray metal-fascia canopy supported on steel pipe columns (d <= 4.35 m)
  {
    // Trapezoidal canopy deck in plan (wider along building u = -5.95..+5.90, tapered to angled outer fascia u = -5.45..+5.35 at d = 4.25 m)
    const cPts = [
      [-5.95, 0.10],
      [5.90, 0.10],
      [5.35, 4.25],
      [-5.45, 4.25],
    ];
    const roofShape = new T.Shape(cPts.map(([u, d]) => new T.Vector2(u, -d)));
    // Slight outward roof pitch via custom wedge fascia + main slab
    const soffitGeo = new T.ExtrudeGeometry(roofShape, { depth: 0.14, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, dy + 4.18, 0)
      .rotateY(wall.angle)
      .translate(wall.mx, 0, wall.mz);
    wall.addRaw(soffitGeo, P.dockSoffit, 4);

    // Tapered / angled metal-fascia upper body (slightly taller at wall, sleek pitched profile outward)
    const fasciaGeo = new T.ExtrudeGeometry(roofShape, { depth: 0.56, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, dy + 4.32, 0)
      .rotateY(wall.angle)
      .translate(wall.mx, 0, wall.mz);
    wall.addRaw(fasciaGeo, P.dockFascia, 2);

    // Angled metal cap flashing & front fascia trim lip
    wall.box(10.88, 0.10, 0.18, -0.05, dy + 4.88, 4.22, P.steelSilver, 2);
    wall.box(10.86, 0.08, 0.12, -0.05, dy + 4.22, 4.24, P.steelPewter, 2);

    // Warm under-canopy utility fixtures
    for (const lu of [-3.6, -1.2, 1.2, 3.6]) {
      wall.glowBox(0.72, 0.05, 0.34, lu, dy + 4.14, 2.25, P.glowWarm);
    }

    // 3 cylindrical steel pipe columns supporting the angled trapezoidal canopy (strictly d = 3.92 m)
    for (const cu of [-5.15, 0.0, 5.05]) {
      wall.column(0.085, 0.085, 4.22, cu, dy + 2.09, 3.92, P.steelPewter, 2, 6);
      wall.box(0.26, 0.10, 0.26, cu, dy + 0.05, 3.92, P.steelDark, 2);
    }
  }

  // Raised concrete dock platform (d = 0..2.38 m, y = dy + 1.08 m) with rubber dock bumpers
  wall.box(9.6, 1.28, 2.38, -0.95, dy + 0.44, 1.19, P.dockDeck, 4);
  wall.box(9.7, 0.08, 2.44, -0.95, dy + 1.08, 1.19, '#c6c0b6', 4);
  for (const bu of [-4.4, -2.3, -0.2, 1.9]) {
    wall.box(0.26, 0.44, 0.16, bu, dy + 0.80, 2.44, '#212428', 2);
  }

  // Concrete access stairs on the right + authentic BLUE safety handrails
  for (let s = 0; s < 4; s++) {
    const sx = 4.15 + s * 0.36;
    const sh = (4 - s) * 0.26;
    wall.box(0.40, sh, 1.48, sx, dy + sh * 0.5, 0.96, P.dockDeck, 4);
  }
  // Blue safety handrail along stairs & dock platform edge
  const [rhx, rhz] = wall.toLocal(4.78, 1.66);
  const stairRail = new T.BoxGeometry(1.72, 0.055, 0.055)
    .rotateZ(-0.56)
    .rotateY(wall.angle)
    .translate(rhx, dy + 1.56, rhz);
  wall.addRaw(stairRail, P.safetyBlue, 2);
  wall.box(0.055, 0.98, 0.055, 4.02, dy + 1.54, 1.66, P.safetyBlue, 2);
  wall.box(0.055, 0.98, 0.055, 5.50, dy + 0.78, 1.66, P.safetyBlue, 2);
  // Blue platform safety rail along front edge of stair landing (u = 2.4..4.02)
  wall.box(1.70, 0.055, 0.055, 3.18, dy + 2.04, 2.32, P.safetyBlue, 2);
  wall.box(1.70, 0.045, 0.045, 3.18, dy + 1.58, 2.32, P.safetyBlue, 2);
  wall.box(0.055, 0.98, 0.055, 2.35, dy + 1.56, 2.32, P.safetyBlue, 2);
  wall.box(0.055, 0.98, 0.055, 4.02, dy + 1.56, 2.32, P.safetyBlue, 2);

  // Compressed-gas cylinder rack tucked cleanly on the left side of the raised dock platform
  {
    const rackU = -4.25;
    const rackD = 1.02;
    const rackY = dy + 1.12;
    // Steel pallet base & safety rack cage uprights + retaining bar
    wall.box(1.56, 0.08, 0.88, rackU, rackY + 0.04, rackD, P.steelDark, 2);
    wall.box(1.56, 0.05, 0.05, rackU, rackY + 0.92, rackD + 0.40, P.safetyYellow, 2);
    wall.box(1.56, 0.05, 0.05, rackU, rackY + 0.92, rackD - 0.40, P.steelDark, 2);
    for (const [cu, cd] of [[-0.74, -0.40], [0.74, -0.40], [-0.74, 0.40], [0.74, 0.40]]) {
      wall.box(0.05, 1.12, 0.05, rackU + cu, rackY + 0.56, rackD + cd, P.steelDark, 2);
    }
    // 6 industrial compressed-gas cylinders (2 rows x 3) with tapered shoulder/valve cap
    const cylColors = [P.cylGreen, P.cylGreen, P.cylGray, P.cylMaroon, P.cylGray, P.safetyYellow];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const cu = rackU + (c - 1) * 0.42;
        const cd = rackD + (r === 0 ? -0.18 : 0.18);
        const col = cylColors[r * 3 + c];
        wall.column(0.11, 0.11, 1.26, cu, rackY + 0.71, cd, col, 2, 5);
        wall.column(0.035, 0.11, 0.22, cu, rackY + 1.44, cd, P.steelSilver, 2, 5);
      }
    }
  }

  // Silver corrugated roll-up shutter door + steel service man-door & warm sconce
  const su = -1.35;
  wall.box(3.68, 3.18, 0.14, su, dy + 2.60, 0.24, P.steelDark, 2);
  wall.quad(3.40, 2.98, su, dy + 2.56, 0.32, P.shutterSilver, 2);
  for (let k = 0; k < 5; k++) {
    wall.quad(3.38, 0.05, su, dy + 1.40 + k * 0.54, 0.335, P.shutterGroove, 2);
  }
  wall.box(3.72, 0.38, 0.34, su, dy + 4.04, 0.30, '#8d949a', 2);
  wall.box(1.12, 2.24, 0.12, 2.55, dy + 2.18, 0.24, '#4b5359', 2);
  wall.quad(0.96, 2.10, 2.55, dy + 2.16, 0.31, '#858d93', 2);
  wall.glowBox(0.20, 0.24, 0.16, 1.62, dy + 3.04, 0.28, P.glowWarm);

  // Safety-yellow steel bollards protecting pipe columns, retaining walls & dock corners (strictly d <= 4.75 m)
  for (const [bu, bd] of [
    [-5.55, 2.85],
    [-5.55, 4.65],
    [0.0, 4.65],
    [3.65, 2.85],
    [5.48, 4.65],
  ]) {
    wall.column(0.082, 0.082, 1.04, bu, dy + 0.52, bd, P.safetyYellow, 2, 5);
  }
}

// ============================================================================
// EXTERIOR PLAZAS & REAL-WORLD PURDUE STREETSCAPE PROPS
// ============================================================================

function addBollardLamp(wall, u, d, gy) {
  wall.box(0.20, 0.72, 0.20, u, gy + 0.36, d, P.bronzeDark, 2);
  wall.glowBox(0.17, 0.18, 0.17, u, gy + 0.79, d, P.glowWarm);
  wall.box(0.22, 0.06, 0.22, u, gy + 0.91, d, P.bronzeDark, 2);
}

// Classic black Purdue campus post lantern (fluted black iron post, pedestal base, lantern cage & warm glow)
function addPurduePostLantern(wall, u, d, gy) {
  wall.column(0.14, 0.20, 0.52, u, gy + 0.26, d, P.iron, 2, 6);
  wall.column(0.06, 0.085, 2.85, u, gy + 1.92, d, P.iron, 2, 6);
  wall.glowCyl(0.17, 0.13, 0.34, u, gy + 3.55, d, P.glowWarm, 6);
  // Black tiered lantern hood & finial
  wall.column(0.04, 0.24, 0.22, u, gy + 3.84, d, P.iron, 2, 6);
}

// Carved Indiana-limestone pier topped with a sculpted acorn / pinecone finial
function addAcornLimestonePier(wall, u, d, gy) {
  wall.box(0.68, 1.08, 0.68, u, gy + 0.34, d, P.limestone, 3);
  wall.box(0.78, 0.12, 0.78, u, gy + 0.94, d, P.limestoneLight, 3);
  // Turned collar + carved limestone acorn / pinecone finial
  wall.column(0.22, 0.19, 0.24, u, gy + 1.12, d, P.limestoneLight, 3, 6);
  wall.column(0.05, 0.22, 0.34, u, gy + 1.40, d, P.limestone, 3, 6);
}

// Paired Purdue campus black-slat trash & blue recycling bins
function addTrashRecyclePair(wall, u, d, gy, alongU = true) {
  const step = 0.72;
  for (let i = 0; i < 2; i++) {
    const bu = alongU ? u + (i === 0 ? -step * 0.5 : step * 0.5) : u;
    const bd = alongU ? d : d + (i === 0 ? -step * 0.5 : step * 0.5);
    const bodyCol = i === 0 ? P.iron : P.recycleBlue;
    wall.column(0.27, 0.25, 0.86, bu, gy + 0.43, bd, bodyCol, 2, 6);
    wall.column(0.14, 0.28, 0.14, bu, gy + 0.93, bd, P.steelDark, 2, 6);
  }
}

// Clipped evergreen yew hedge band with subtle organic top variation
function addYewHedge(wall, u, d, len, depth, gy, extraYaw = 0) {
  wall.box(len, 0.68, depth, u, gy + 0.34, d, P.yewDark, 0, extraYaw);
  wall.box(len - 0.14, 0.16, depth - 0.12, u, gy + 0.72, d, P.yewMid, 0, extraYaw);
}

function addPlanterBox(wall, u, d, w, depth, gy) {
  wall.box(w, 0.76, depth, u, gy + 0.16, d, P.limestone, 3);
  wall.box(w + 0.14, 0.10, depth + 0.14, u, gy + 0.58, d, P.limestoneLight, 3);
  wall.box(w - 0.24, 0.06, depth - 0.24, u, gy + 0.56, d, P.mulch, 0);
  const n = w >= 2.2 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const su = u + (n === 1 ? 0 : ((i / (n - 1)) - 0.5) * (w - 0.85));
    wall.foliage(0.42, 0.38 + (i % 2) * 0.08, 0.40, su, gy + 0.86, d, i % 2 ? P.foliageA : P.foliageB, i * 0.9);
  }
}

function addStudyTable(wall, u, d, gy, rot = 0) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  wall.box(1.86, 0.08, 0.88, u, gy + 0.75, d, P.woodLight, 0, rot);
  for (const sx of [-0.72, 0.72]) {
    wall.box(0.08, 0.74, 0.74, u + sx * c, gy + 0.37, d - sx * s, P.iron, 2, rot);
  }
  for (const side of [-1, 1]) {
    const bd = side * 0.78;
    const bu = u + bd * s;
    const bz = d + bd * c;
    wall.box(1.78, 0.07, 0.36, bu, gy + 0.45, bz, P.wood, 0, rot);
    for (const lx of [-0.66, 0.66]) {
      wall.box(0.07, 0.44, 0.32, bu + lx * c, gy + 0.22, bz - lx * s, P.iron, 2, rot);
    }
  }
}

function addBikeRackRow(wall, uCenter, dCenter, count, spacing, gy, alongDepth = false) {
  const yaw = alongDepth ? Math.PI * 0.5 : 0;
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) * 0.5) * spacing;
    const u = alongDepth ? uCenter : uCenter + off;
    const d = alongDepth ? dCenter + off : dCenter;
    wall.box(0.06, 0.80, 0.06, u - (alongDepth ? 0 : 0.34), gy + 0.40, d - (alongDepth ? 0.34 : 0), P.iron, 2, yaw);
    wall.box(0.06, 0.80, 0.06, u + (alongDepth ? 0 : 0.34), gy + 0.40, d + (alongDepth ? 0.34 : 0), P.iron, 2, yaw);
    wall.box(0.74, 0.06, 0.06, u, gy + 0.79, d, P.iron, 2, yaw);
  }
  if (alongDepth) {
    wall.box(0.84, 0.04, count * spacing + 0.3, uCenter, gy + 0.02, dCenter, P.steelDark, 2);
  } else {
    wall.box(count * spacing + 0.3, 0.04, 0.84, uCenter, gy + 0.02, dCenter, P.steelDark, 2);
  }
}

// Real-world NW Gatewood Plaza (e3, clear of Engineering Mall path at d >= 9.7 m):
// Herringbone red-brick pavers with concrete bands, curved Indiana limestone seatwall punctuated
// by carved acorn/pinecone-topped limestone piers, clipped evergreen yew hedges, black Purdue
// post lanterns, and campus trash/recycling bins (NO exterior gear sculpture monument!).
function addGatewoodNWPlaza(wall, localGround) {
  const groundAt = (u, d) => {
    const [wx, wz] = wall.toWorld(u, d);
    return localGround(wx, wz);
  };
  const gyBase = groundAt(-2.0, 4.5);

  // Flush concrete sub-plaza + herringbone red-brick paver fields + crisp architectural concrete bands
  wall.box(23.6, 0.48, 8.6, 0.0, gyBase - 0.23, 4.35, P.concrete, 4);
  // Main herringbone red-brick paver field (alternating warm/deep brick paver strips)
  wall.box(22.4, 0.055, 7.6, 0.0, gyBase + 0.015, 4.35, P.paverBrickA, 1);
  for (let i = 0; i < 6; i++) {
    const pu = -9.6 + i * 3.8;
    wall.box(1.75, 0.06, 7.2, pu, gyBase + 0.018, 4.35, P.paverBrickB, 1);
  }
  // Crisp brushed-concrete architectural bands dividing the herringbone brick plaza & framing the NW entry walk
  wall.box(23.6, 0.065, 0.62, 0.0, gyBase + 0.020, 8.34, P.concrete, 4);
  wall.box(23.4, 0.065, 0.56, 0.0, gyBase + 0.020, 3.85, P.concrete, 4);
  wall.box(0.60, 0.065, 8.4, 2.3, gyBase + 0.022, 4.35, P.concrete, 4);
  wall.box(0.60, 0.065, 8.4, 11.2, gyBase + 0.022, 4.35, P.concrete, 4);
  wall.box(0.55, 0.065, 8.4, -4.6, gyBase + 0.022, 4.35, P.concrete, 4);

  // Curved 6-segment Indiana-limestone seatwall wrapping NW Gatewood Plaza
  const seatPts = [
    [-10.8, 6.75],
    [-8.9, 7.65],
    [-6.6, 8.15],
    [-4.1, 8.22],
    [-1.6, 7.82],
    [0.6, 7.08],
    [2.1, 6.30],
  ];
  for (let i = 0; i < seatPts.length - 1; i++) {
    const [u0, d0] = seatPts[i];
    const [u1, d1] = seatPts[i + 1];
    const mu = (u0 + u1) * 0.5;
    const md = (d0 + d1) * 0.5;
    const segLen = Math.hypot(u1 - u0, d1 - d0) + 0.10;
    const segYaw = -Math.atan2(d1 - d0, u1 - u0);
    const sgy = groundAt(mu, md);
    wall.box(segLen, 0.84, 0.54, mu, sgy + 0.08, md, P.limestone, 3, segYaw);
    wall.box(segLen + 0.06, 0.10, 0.64, mu, sgy + 0.53, md, P.limestoneLight, 3, segYaw);
    wall.glowBox(segLen - 0.30, 0.04, 0.05, mu, sgy + 0.45, md - 0.28, P.glowSoft, segYaw);
  }

  // Punctuate the curved seatwall with 4 carved acorn/pinecone-topped Indiana-limestone piers
  for (const idx of [0, 2, 4, 6]) {
    const [pu, pd] = seatPts[idx];
    addAcornLimestonePier(wall, pu, pd, groundAt(pu, pd));
  }

  // Clipped evergreen yew hedges along the left building foundation & tucked behind the curved seatwall
  addYewHedge(wall, -7.8, 1.05, 5.2, 1.15, groundAt(-7.8, 1.05), 0);
  addYewHedge(wall, -1.6, 1.05, 5.2, 1.15, groundAt(-1.6, 1.05), 0);
  addYewHedge(wall, -8.0, 6.80, 3.2, 0.85, groundAt(-8.0, 6.80), -0.34);
  addYewHedge(wall, -4.1, 7.30, 3.6, 0.85, groundAt(-4.1, 7.30), 0.04);
  addYewHedge(wall, -0.5, 6.65, 2.8, 0.85, groundAt(-0.5, 6.65), 0.36);

  // Black Purdue campus post lanterns along NW plaza & framing the arched portal walk
  for (const [lu, ld] of [[-10.4, 5.5], [-4.1, 6.6], [2.4, 5.4], [10.4, 4.6]]) {
    addPurduePostLantern(wall, lu, ld, groundAt(lu, ld));
  }

  // Paired campus trash & recycling bins near the NW entry walk edge
  addTrashRecyclePair(wall, 3.25, 3.45, groundAt(3.25, 3.45), true);

  // Clean bike rack row tucked at the far SW corner of the plaza
  addBikeRackRow(wall, 10.6, 6.2, 4, 0.78, groundAt(10.6, 6.2), true);
}

// Historic 1930s ME Engineering Mall Forecourt (e28, u = -10.5..+10.5, d = 0..6.5 m)
function addHistoricMallForecourt(wall, localGround) {
  const groundAt = (u, d) => {
    const [wx, wz] = wall.toWorld(u, d);
    return localGround(wx, wz);
  };
  const gyBase = groundAt(0, 3.8);

  wall.box(21.2, 0.46, 6.5, 0, gyBase - 0.22, 3.30, P.concrete, 4);
  wall.box(21.4, 0.06, 0.56, 0, gyBase + 0.015, 6.26, P.paverBrickB, 1);
  wall.box(5.8, 0.06, 6.2, 0, gyBase + 0.018, 3.30, P.paverBrickA, 1);

  for (const side of [-1, 1]) {
    const su = side * 7.4;
    const sgy = groundAt(su, 5.3);
    wall.box(4.6, 0.84, 0.58, su, sgy + 0.08, 5.30, P.limestone, 3);
    wall.box(4.7, 0.10, 0.68, su, sgy + 0.53, 5.30, P.limestoneLight, 3);
    wall.box(3.8, 0.06, 0.42, su, sgy + 0.60, 5.30, P.wood, 0);
    addYewHedge(wall, side * 6.8, 1.35, 4.4, 1.15, groundAt(side * 6.8, 1.35));
    addBollardLamp(wall, side * 3.8, 4.1, groundAt(side * 3.8, 4.1));
    addBollardLamp(wall, side * 3.8, 6.0, groundAt(side * 3.8, 6.0));
    addPurduePostLantern(wall, side * 10.0, 5.4, groundAt(side * 10.0, 5.4));
  }
}

// West Gatewood Terrace Strip (e4, d = 0..3.5 m, strictly clear of r#2945 at d >= 5.4 m)
function addGatewoodWestTerrace(wall, localGround) {
  const groundAt = (u, d) => {
    const [wx, wz] = wall.toWorld(u, d);
    return localGround(wx, wz);
  };
  const gyBase = groundAt(0, 2.0);
  wall.box(16.4, 0.44, 3.3, 0, gyBase - 0.21, 1.65, P.concrete, 4);
  wall.box(16.5, 0.06, 0.40, 0, gyBase + 0.015, 3.12, P.paverBrickB, 1);

  wall.box(9.6, 0.80, 0.50, 0, gyBase + 0.08, 2.85, P.limestone, 3);
  wall.box(9.7, 0.09, 0.58, 0, gyBase + 0.50, 2.85, P.limestoneLight, 3);
  for (const bu of [-6.4, 0.0, 6.4]) {
    addBollardLamp(wall, bu, 3.35, groundAt(bu, 3.35));
  }
}

// South WALC-Facing Walkway Edge & Flared Gatewood South Entry Plaza (e5, d = 0..5.8 m)
function addGatewoodSouthWalkway(wall, localGround) {
  const groundAt = (u, d) => {
    const [wx, wz] = wall.toWorld(u, d);
    return localGround(wx, wz);
  };
  const gyBase = groundAt(0, 2.2);
  const eu = -3.13;
  const gyEntry = groundAt(eu, 3.6);

  wall.box(43.2, 0.46, 3.5, 0, gyBase - 0.22, 1.75, P.concrete, 4);
  wall.box(43.4, 0.06, 0.42, 0, gyBase + 0.015, 3.32, P.paverBrickB, 1);

  // Flared Purdue red-brick & Indiana-limestone entry landing connecting south portal to WALC pedestrian walk
  wall.box(9.8, 0.46, 3.6, eu, gyEntry - 0.22, 4.10, P.concrete, 4);
  wall.box(8.2, 0.06, 3.55, eu, gyEntry + 0.02, 4.10, P.paverBrickA, 1);
  for (const side of [-1, 1]) {
    wall.box(0.45, 0.065, 3.62, eu + side * 4.35, gyEntry + 0.022, 4.10, P.limestoneLight, 3);
  }
  wall.box(9.9, 0.065, 0.36, eu, gyEntry + 0.022, 5.78, P.paverBrickB, 1);

  // Flanking Indiana-limestone planter boxes tucked neatly between portal piers and adjacent OSM trees
  addPlanterBox(wall, eu - 4.75, 1.55, 1.35, 1.15, groundAt(eu - 4.75, 1.55));
  addPlanterBox(wall, eu + 4.50, 1.55, 1.35, 1.15, groundAt(eu + 4.50, 1.55));

  // Low limestone tree-well curbs neatly framing the 3 existing OSM trees along e5 (u = -9.9, +3.2, +14.3)
  for (const tu of [-9.9, 3.2, 14.3]) {
    const tgy = groundAt(tu, 2.9);
    for (const [ox, oz, w, d] of [
      [0, -1.05, 2.3, 0.24],
      [0, 1.05, 2.3, 0.24],
      [-1.05, 0, 0.24, 2.0],
      [1.05, 0, 0.24, 2.0],
    ]) {
      wall.box(w, 0.44, d, tu + ox, tgy + 0.04, 2.9 + oz, P.limestone, 3);
    }
  }

  addStudyTable(wall, -14.8, 2.4, groundAt(-14.8, 2.4), 0);
  addStudyTable(wall, 8.8, 2.4, groundAt(8.8, 2.4), 0);
  addBikeRackRow(wall, -19.0, 2.3, 4, 0.78, groundAt(-19.0, 2.3), false);

  const sgy = groundAt(18.6, 3.5);
  wall.box(4.8, 0.80, 0.50, 18.6, sgy + 0.08, 3.5, P.limestone, 3);
  wall.box(4.9, 0.09, 0.58, 18.6, sgy + 0.50, 3.5, P.limestoneLight, 3);

  // Warm modern architectural bollards framing the south entry carpet & walkway
  for (const [bu, bd] of [
    [eu - 4.55, 3.95],
    [eu - 4.55, 5.45],
    [eu + 4.55, 3.95],
    [eu + 4.55, 5.45],
    [11.8, 3.85],
    [17.0, 3.85],
  ]) {
    addBollardLamp(wall, bu, bd, groundAt(bu, bd));
  }
}

// ============================================================================
// MAIN BUILDER
// ============================================================================
export function buildMeExterior(scene, world, material) {
  const b = world.buildings.find((item) => item.id === ME_BUILDING_ID);
  if (!b || !b.ring || b.ring.length < 29) {
    return { update() {}, dispose() {} };
  }

  const { x: bx, y: by, z: bz, ring } = b;
  const minGround = Math.min(by, ...ring.map(([px, pz]) => world.ground(px, pz)));
  const baseY = minGround - by - 1.25;
  const localGround = (wx, wz) => world.ground(wx, wz) + 0.28 - by;

  const m = landmarkBuilder(scene, b, material);
  const glow = makeGlowBatch();

  // 1. Unified 29-vertex base footprint massing:
  //    - Dressed Indiana-limestone plinth & water-table (baseY .. 1.48 m)
  //    - Dark red-brown tapestry brick walls (1.48 .. 15.45 m)
  //    - Neutral flat membrane roof well cap (15.45 .. 15.61 m)
  m.footprint(1.48 - baseY, P.plinth, 3, baseY);
  m.footprint(13.97, P.brick, 1, 1.48);
  m.footprint(0.16, P.flatDeck, 4, 15.45);

  // 2. Roger B. Gatewood Wing upper 3-story brick-and-limestone volume (v1..v11, y = 15.45 .. 16.22 m)
  //    + Red clay / terracotta tile perimeter hipped roof around central white flat-roofed clerestory atrium monitor
  {
    const gwPts = [];
    for (let i = 1; i <= 11; i++) gwPts.push(ring[i]);
    const shape = new T.Shape(gwPts.map(([px, pz]) => new T.Vector2(px - bx, -(pz - bz))));
    const gwGeo = new T.ExtrudeGeometry(shape, { depth: 0.77, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, 15.45, 0);
    m.add(gwGeo, P.brickWarm, 1);
    const gwRoof = new T.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, 16.16, 0);
    m.add(gwRoof, P.roofMembrane, 4);
  }
  addGatewoodPerimeterHippedRoof(m, glow, ring, bx, bz);

  // 3. Historic 1930s ME Smooth Red Clay / Terracotta Tile Hipped Roofs (ZERO dormers!)
  //    Basis vectors along e28 (ring[28] -> ring[0]):
  //      u = (-0.774, +0.633) SW along e28
  //      i = (+0.633, +0.774) SE inward into ME (i = (+uz, -ux))
  const a28 = ring[28];
  const b28 = ring[0];
  const dx28 = b28[0] - a28[0];
  const dz28 = b28[1] - a28[1];
  const len28 = Math.hypot(dx28, dz28);
  const ux = dx28 / len28;
  const uz = dz28 / len28;
  const ix = uz;
  const iz = -ux;
  const mainYaw = Math.atan2(-uz, ux);
  const axOriginX = a28[0] - bx;
  const axOriginZ = a28[1] - bz;
  const axisPt = (u, d) => [axOriginX + u * ux + d * ix, axOriginZ + u * uz + d * iz];

  // Main front Engineering Mall historic bar hipped terracotta roof (eave 15.45 m -> ridge 19.20 m)
  addAxisHippedRoof(m, axOriginX, axOriginZ, ux, uz, ix, iz, -0.25, 71.0, -0.30, 20.35, 15.45, 19.20, true, 9.6, 9.6);
  // NE historic parallel wing hipped terracotta roof (clean T-join into front bar, hipped SE end)
  addAxisHippedRoof(m, axOriginX, axOriginZ, ux, uz, ix, iz, 1.45, 16.50, 10.2, 67.50, 15.45, 18.85, false, 0.0, 7.4);
  // Middle historic lab wing hipped terracotta roof (clean T-join into front bar, hipped SE end)
  addAxisHippedRoof(m, axOriginX, axOriginZ, ux, uz, ix, iz, 22.30, 43.40, 10.2, 67.75, 15.45, 18.95, false, 0.0, 9.5);

  // Historic rooftop brick & limestone mechanical penthouse on central flat lab deck
  {
    const [px, pz] = axisPt(52.8, 35.8);
    m.box(13.2, 2.20, 14.8, px, 16.60, pz, P.brickDeep, 1, mainYaw);
    m.box(13.6, 0.28, 15.2, px, 17.82, pz, P.limestone, 3, mainYaw);
  }

  // 4. Dress all 29 OSM perimeter facades + entrance forecourts + streetscape + loading dock
  const winding = ringWinding(ring);
  const signHolder = { historic: null, gatewoodSouth: null };

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const next = ring[(i + 1) % ring.length];
    const span = Math.hypot(next[0] - a[0], next[1] - a[1]);
    if (span < 1.1) continue;
    const wall = makeEdgeFrame(m, glow, bx, bz, a, next, winding);

    if (i === 28) {
      // Historic 1930s ME Engineering Mall Facade (70.8 m) + flush round-arched limestone portal
      dressHistoricFacade(wall, span, i, [-4.1, 4.1], true);
      addHistoricRoundArchPortal(wall, localGround, signHolder);
      addHistoricMallForecourt(wall, localGround);
    } else if (i === 3) {
      // Roger B. Gatewood Wing NW Facade (25.7 m) + rounded arched limestone portal & NW Plaza
      dressGatewoodNW(wall, span, localGround);
      addGatewoodNWPlaza(wall, localGround);
    } else if (i === 4) {
      // Roger B. Gatewood Wing West Facade (17.7 m)
      dressGatewoodWest(wall, span);
      addGatewoodWestTerrace(wall, localGround);
    } else if (i === 5) {
      // Roger B. Gatewood Wing South WALC-Facing Facade (46.8 m) + sunshades & upgraded south entrance
      dressGatewoodSouth(wall, span, localGround, signHolder);
      addGatewoodSouthWalkway(wall, localGround);
    } else if (i >= 6 && i <= 10) {
      dressGatewoodTransition(wall, span, i, localGround);
    } else if (i === 11) {
      // Historic ME South/East Loading Dock (500 3rd St, facing RAIL/POTR)
      dressHistoricFacade(wall, span, i, [-6.2, 6.2], false);
      addMELoadingDock(wall, localGround);
    } else if (i >= 0 && i <= 2) {
      // Crisp 3-story vertical glass curtain-wall connector slot joining Gatewood Wing to Historic ME
      dressGatewoodConnectorSlot(wall, span, i);
    } else {
      // Remaining Historic 1930s ME facades (NE e25/e27, East e24, Lightwell e21/e23, SE e14..e20)
      dressHistoricFacade(wall, span, i, null, i === 27 || i === 24);
    }
  }

  // 5. Finalize the single merged finishMaterial mesh (Draw call 1)
  const model = m.finish('Mechanical Engineering Building');
  const mainMesh = model.children[0] || null;
  if (mainMesh) {
    mainMesh.matrixAutoUpdate = false;
    mainMesh.updateMatrix();
  }

  // 6. Add the single merged emissive glow mesh (Draw call 2)
  const glowBuilt = glow.build('Mechanical Engineering exterior glow');
  if (glowBuilt.mesh) model.add(glowBuilt.mesh);

  // 7. Add the 2 compact 512x128 illuminated architectural signs (Draw calls 3 & 4 -> 4 total!)
  const signs = [];
  if (signHolder.historic) {
    const s1 = createArchitecturalSign(
      'ME Historic Engineering Mall sign',
      'MECHANICAL ENGINEERING',
      'PURDUE UNIVERSITY · EST. 1882',
      5.65,
      0.88,
      signHolder.historic,
      {
        bgTop: '#d7cdb8',
        bgBot: '#c6bba4',
        border: '#9c917d',
        accentRule: '#8d816d',
        ruleY: 82,
        titleColor: '#2c2620',
        titleFont: '700 36px Georgia, serif',
        titleY: 46,
        subColor: '#4a4136',
        subFont: '600 19px system-ui, Arial, sans-serif',
        subY: 102,
      }
    );
    if (s1) {
      model.add(s1.mesh);
      signs.push(s1);
    }
  }
  if (signHolder.gatewoodSouth) {
    const s2 = createArchitecturalSign(
      'Roger B. Gatewood Wing South sign',
      'ROGER B. GATEWOOD WING',
      'PURDUE MECHANICAL ENGINEERING',
      7.25,
      0.92,
      signHolder.gatewoodSouth,
      {
        bgTop: '#24292e',
        bgBot: '#191d21',
        border: null,
        accentRule: '#cfb991',
        ruleY: 79,
        titleColor: '#f7f4ec',
        titleFont: '800 34px system-ui, Arial, sans-serif',
        titleY: 46,
        subColor: '#d8be89',
        subFont: '600 19px system-ui, Arial, sans-serif',
        subY: 101,
      }
    );
    if (s2) {
      model.add(s2.mesh);
      signs.push(s2);
    }
  }

  model.matrixAutoUpdate = false;
  model.updateMatrix();

  function update(evening) {
    const ev = clamp(typeof evening === 'number' ? evening : (world?.evening?.value ?? 0.5), 0, 1);
    const dusk = smoothstep(0.18, 0.74, ev);
    if (glowBuilt.material) {
      glowBuilt.material.emissiveIntensity = 0.08 + dusk * 1.42;
    }
    for (const s of signs) {
      s.material.emissiveIntensity = 0.05 + dusk * 0.78;
    }
  }

  update(world?.evening?.value ?? 0.5);

  function dispose() {
    if (mainMesh) {
      mainMesh.geometry.dispose();
    }
    if (glowBuilt.mesh) {
      glowBuilt.mesh.geometry.dispose();
      glowBuilt.material.dispose();
    }
    for (const s of signs) {
      s.geometry.dispose();
      s.texture.dispose();
      s.material.dispose();
    }
    scene.remove(model);
  }

  return { update, dispose };
}
