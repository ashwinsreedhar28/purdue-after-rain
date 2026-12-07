import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// ============================================================================
// MECHANICAL ENGINEERING BUILDING & ROGER B. GATEWOOD WING (OSM 158307862)
// ============================================================================
// Standalone landmark replacing the generic procedural Mechanical Engineering
// box with:
//   1. Historic 1930s Collegiate Gothic ME Building (main NE/Central wings):
//      - Rich Purdue red brick (#8f4d3f / #783d32), dressed Indiana-limestone
//        base plinth & water table, rhythmic vertical limestone pilasters
//        framing tall recessed multi-story lab/classroom windows (finish 5/6
//        warm evening glow & sky reflection), molded limestone cornice & parapet
//        coping, pitched dark-slate roofs (to 19.2 m), Gothic limestone-trimmed
//        dormers, rooftop penthouses, and iconic Engineering Mall Tudor/Gothic
//        peaked entrance gable with carved limestone arched portal & steps.
//   2. Modern LEED Gold Roger B. Gatewood Wing (2009 SW addition: e3, e4, e5):
//      - Multi-story glazed curtain-wall atrium with warm glowing interior
//        floors visible at dusk, sleek horizontal metallic brise-soleil
//        sunshade louvers, crisp dark-bronze structural mullions, limestone &
//        warm brick wing framing, cantilevered steel-and-glass entry canopy &
//        modern concrete/limestone terrace steps.
//   3. ME Exterior Plazas, Streetscape & Loading Dock:
//      - Brushed-concrete & red-brick forecourts grounded flush on world.ground,
//        curved/stepped Indiana-limestone seat walls, outdoor study tables with
//        wood-slat benches, black steel U-loop bike racks, stylized sculptural
//        Purdue ME bronze/steel interlocking gear monument on limestone pedestal,
//        ornamental planter boxes, warm bollard & globe lamps, and the authentic
//        cantilevered concrete south/east loading dock (e11).
//
// Draw-call & memory budget:
//   - 1 merged finishMaterial mesh + 1 merged emissive glow mesh + 2 compact
//     512x128 canvas signs (4 draw calls total, < 1.5 MB geometry memory).

export const ME_BUILDING_ID = 158307862;
export const meExteriorIds = [ME_BUILDING_ID];
export const meExteriorHeights = { [ME_BUILDING_ID]: 19.2 };

const P = {
  // Historic 1930s Collegiate Gothic palette
  brick: '#8f4d3f',
  brickDeep: '#783d32',
  brickWarm: '#9c5948',
  limestone: '#cec3ad',
  limestoneLight: '#ddd3be',
  limestoneShade: '#b5aa94',
  plinth: '#bfb49f',
  slateRoof: '#444b53',
  slateDark: '#363c43',
  ridgeCap: '#c8beaa',

  // Modern LEED Gold Roger B. Gatewood Wing palette
  bronzeDark: '#2f2b27',
  bronzeMid: '#58493c',
  bronzeAccent: '#8e6d48',
  steelSilver: '#b5bec6',
  steelPewter: '#89939b',
  steelDark: '#363c42',
  concrete: '#b4aea3',
  concreteDark: '#969086',

  // Glazing & warm evening glow
  glassCool: '#496678',
  glassDeep: '#354d5c',
  glassMid: '#577688',
  glassWarmA: '#e2b264',
  glassWarmB: '#ecc47b',
  glowWarm: '#ffd890',
  glowSoft: '#ffca72',

  // Streetscape & landscape accents
  iron: '#24282d',
  wood: '#8b5c3b',
  woodLight: '#a16f49',
  mulch: '#4a3a2d',
  foliageA: '#4d6640',
  foliageB: '#5c7849',

  // Loading dock accents
  whiteFascia: '#eeeae2',
  soffitCol: '#d8d4cc',
  dockDeck: '#ada79e',
  shutterSilver: '#bcc3c9',
  shutterGroove: '#7a8289',
  safetyYellow: '#e4b628',
  dumpsterBlue: '#265489',
  dumpsterDark: '#1b3d66',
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
    column, frontShape, foliage, signTransform, addRaw,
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
// ARCHITECTURAL COMPONENT BUILDERS
// ============================================================================

// Pitched dark-slate roof with stone ridge cap in ME's rotated main-axis frame
function addAxisPitchedRoof(m, axOriginX, axOriginZ, ux, uz, ix, iz, yaw, u0, u1, d0, d1, eaveY, ridgeY, alongRidge = true) {
  const uMid = (u0 + u1) * 0.5;
  const dMid = (d0 + d1) * 0.5;
  const uSpan = u1 - u0;
  const dSpan = d1 - d0;
  const cx = axOriginX + uMid * ux + dMid * ix;
  const cz = axOriginZ + uMid * uz + dMid * iz;
  const peak = ridgeY - eaveY;

  if (alongRidge) {
    const hw = dSpan * 0.5;
    const gable = new T.Shape([
      new T.Vector2(-hw, 0),
      new T.Vector2(hw, 0),
      new T.Vector2(0, peak),
    ]);
    const geo = new T.ExtrudeGeometry(gable, { depth: uSpan, bevelEnabled: false })
      .translate(0, 0, -uSpan * 0.5)
      .rotateY(Math.PI / 2)
      .translate(0, eaveY, 0)
      .rotateY(yaw)
      .translate(cx, 0, cz);
    m.add(geo, P.slateRoof, 2);
    m.box(uSpan + 0.16, 0.24, 0.34, cx, ridgeY + 0.04, cz, P.ridgeCap, 3, yaw);
  } else {
    const hw = uSpan * 0.5;
    const gable = new T.Shape([
      new T.Vector2(-hw, 0),
      new T.Vector2(hw, 0),
      new T.Vector2(0, peak),
    ]);
    const geo = new T.ExtrudeGeometry(gable, { depth: dSpan, bevelEnabled: false })
      .translate(0, 0, -dSpan * 0.5)
      .translate(0, eaveY, 0)
      .rotateY(yaw)
      .translate(cx, 0, cz);
    m.add(geo, P.slateRoof, 2);
    m.box(0.34, 0.24, dSpan + 0.16, cx, ridgeY + 0.04, cz, P.ridgeCap, 3, yaw);
  }
}

// Gothic limestone-trimmed roof dormer perched cleanly on a pitched slate slope
function addGothicDormer(m, wx, wz, baseY, yaw, lit = true) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  m.box(1.95, 1.85, 2.35, wx, baseY + 0.92, wz, P.limestone, 3, yaw);
  const fx = wx + s * 1.19;
  const fz = wz + c * 1.19;
  m.add(new T.PlaneGeometry(1.32, 1.38).rotateY(yaw).translate(fx, baseY + 0.96, fz), lit ? P.glassWarmA : P.glassCool, lit ? 5 : 6);
  m.add(new T.PlaneGeometry(0.08, 1.40).rotateY(yaw).translate(wx + s * 1.21, baseY + 0.96, wz + c * 1.21), P.bronzeDark, 0);
  const roofShape = new T.Shape([
    new T.Vector2(-1.12, 0),
    new T.Vector2(1.12, 0),
    new T.Vector2(0, 0.95),
  ]);
  const roofGeo = new T.ExtrudeGeometry(roofShape, { depth: 2.55, bevelEnabled: false })
    .translate(0, 0, -1.275)
    .translate(0, baseY + 1.82, 0)
    .rotateY(yaw)
    .translate(wx, 0, wz);
  m.add(roofGeo, P.slateDark, 2);
  m.box(2.28, 0.14, 0.22, wx + s * 1.24, baseY + 1.86, wz + c * 1.24, P.limestoneLight, 3, yaw);
}

// Historic 1930s Collegiate Gothic rhythmic facade with vertical Indiana-limestone pilasters & 4-story windows
function dressHistoricFacade(wall, span, edgeIdx, skipRange = null, isHero = false) {
  // Continuous water-table, floor belt/sill courses, molded limestone cornice & parapet coping
  wall.box(span + 0.16, 0.24, 0.28, 0, 1.48, 0.12, P.limestoneLight, 3);
  wall.box(span + 0.14, 0.24, 0.22, 0, 4.72, 0.10, P.limestone, 3);
  wall.box(span + 0.14, 0.20, 0.20, 0, 8.15, 0.09, P.limestone, 3);
  wall.box(span + 0.14, 0.20, 0.20, 0, 11.45, 0.09, P.limestone, 3);
  wall.box(span + 0.24, 0.52, 0.42, 0, 15.08, 0.19, P.limestoneLight, 3);
  wall.box(span + 0.18, 0.30, 0.30, 0, 15.48, 0.13, P.limestone, 3);

  if (span < 5.5) return;
  const usable = span - 2.4;
  const baySpacing = isHero ? 4.4 : 5.8;
  const bays = Math.max(1, Math.round(usable / baySpacing));
  const step = usable / bays;
  const uStart = -usable * 0.5;

  // Vertical Indiana-limestone pilasters dividing bays
  for (let p = 0; p <= bays; p++) {
    const pu = uStart + p * step;
    if (skipRange && pu > skipRange[0] - 0.6 && pu < skipRange[1] + 0.6) continue;
    wall.box(0.48, 13.35, 0.26, pu, 8.20, 0.11, P.limestone, 3);
    if (isHero) {
      wall.box(0.62, 0.34, 0.34, pu, 14.72, 0.15, P.limestoneLight, 3);
    }
  }

  // Rhythmic 4-story recessed lab/classroom windows using lean outward quads
  const floorSpecs = [
    [3.08, 1.98],
    [6.45, 2.24],
    [9.80, 2.20],
    [13.12, 2.02],
  ];
  const winW = clamp(step - 1.35, 1.45, 2.45);
  if (isHero) {
    // Crisp continuous limestone sill & lintel accent lines along hero facade
    for (const [fy, fh] of floorSpecs) {
      wall.box(usable + 0.4, 0.13, 0.18, 0, fy - fh * 0.5 - 0.07, 0.09, P.limestoneLight, 3);
      wall.box(usable + 0.4, 0.14, 0.16, 0, fy + fh * 0.5 + 0.08, 0.08, P.limestone, 3);
    }
  }
  for (let b = 0; b < bays; b++) {
    const u = uStart + (b + 0.5) * step;
    if (skipRange && u > skipRange[0] - 1.1 && u < skipRange[1] + 1.1) continue;
    for (let f = 0; f < floorSpecs.length; f++) {
      const [fy, fh] = floorSpecs[f];
      const lit = ((b * 3 + f * 5 + edgeIdx * 7) % 5) < 2 || (f === 0 && (b + edgeIdx) % 2 === 0);
      wall.quad(winW + 0.16, fh + 0.14, u, fy, 0.04, P.bronzeDark, 0);
      wall.quad(winW - 0.04, fh - 0.08, u, fy, 0.06, lit ? P.glassWarmA : P.glassCool, lit ? 5 : 6);
      if (isHero) {
        wall.quad(0.07, fh - 0.04, u, fy, 0.08, P.bronzeDark, 0);
      }
    }
  }
}

// Iconic 1930s Collegiate Gothic Central Entrance Gable & Carved Limestone Tudor Portal (on e28)
function addHistoricGothicPortal(wall, localGround, signHolder) {
  const pw = 11.4;
  const [wx0, wz0] = wall.toWorld(0, 1.2);
  const gy = localGround(wx0, wz0);

  // Projecting deep red-brick central pavilion body + limestone plinth wrap
  wall.box(pw, 15.8 - (gy - 0.9), 1.10, 0, (15.8 + gy - 0.9) * 0.5, 0.50, P.brickDeep, 1);
  wall.box(pw + 0.26, 1.65 - (gy - 0.9), 1.24, 0, (1.65 + gy - 0.9) * 0.5, 0.55, P.plinth, 3);

  // Stepped Indiana-limestone Gothic corner buttresses rising into stone finials
  for (const side of [-1, 1]) {
    const bu = side * (pw * 0.5 - 0.42);
    wall.box(1.18, 16.0 - (gy - 0.6), 1.38, bu, (16.0 + gy - 0.6) * 0.5, 0.62, P.limestone, 3);
    wall.box(1.34, 0.28, 1.54, bu, 4.95, 0.68, P.limestoneLight, 3);
    wall.box(1.28, 0.26, 1.48, bu, 11.55, 0.66, P.limestoneLight, 3);
    wall.box(1.12, 0.95, 1.26, bu, 16.35, 0.60, P.limestoneLight, 3);
    wall.box(0.64, 0.72, 0.74, bu, 17.12, 0.60, P.limestone, 3);
    wall.box(0.30, 0.44, 0.34, bu, 17.65, 0.60, P.limestoneLight, 3);
  }

  // Steep Collegiate Gothic peaked gable (y = 15.4 .. 19.65 m) with limestone coping rakes
  wall.frontShape(
    [[-pw * 0.50, 0], [pw * 0.50, 0], [0, 4.15]],
    1.15,
    0,
    15.42,
    -0.05,
    P.brickDeep,
    1
  );
  wall.frontShape(
    [[-pw * 0.53, -0.06], [0, 4.48], [0, 3.92], [-pw * 0.46, -0.06]],
    0.42,
    0,
    15.46,
    0.82,
    P.limestoneLight,
    3
  );
  wall.frontShape(
    [[pw * 0.53, -0.06], [pw * 0.46, -0.06], [0, 3.92], [0, 4.48]],
    0.42,
    0,
    15.46,
    0.82,
    P.limestoneLight,
    3
  );
  wall.box(0.54, 0.76, 0.54, 0, 20.12, 0.92, P.limestoneLight, 3);
  wall.box(1.60, 1.60, 0.24, 0, 17.10, 1.12, P.limestoneLight, 3);
  wall.box(1.06, 1.06, 0.12, 0, 17.10, 1.24, P.limestoneShade, 3);
  // Pitched dark-slate gable roof returning into the main front roof
  wall.frontShape(
    [[-pw * 0.48, 0], [pw * 0.48, 0], [0, 3.95]],
    8.5,
    0,
    15.42,
    -8.45,
    P.slateRoof,
    2
  );

  // Carved Indiana-limestone Tudor/Gothic arched entrance portal (ground level)
  wall.box(7.2, 4.95, 0.48, 0, gy + 2.48, 1.12, P.limestone, 3);
  wall.box(4.4, 3.55, 0.24, 0, gy + 1.88, 1.24, P.bronzeDark, 0);
  wall.quad(3.85, 3.15, 0, gy + 1.76, 1.38, P.glassWarmB, 5);
  for (const dx of [-1.28, 0, 1.28]) {
    wall.box(0.09, 3.22, 0.12, dx, gy + 1.76, 1.40, P.bronzeDark, 0);
  }
  wall.box(3.92, 0.12, 0.12, 0, gy + 2.55, 1.40, P.bronzeDark, 0);

  // Pointed Tudor/Gothic stone arch hood mold framing the doorway
  const archPts = [];
  const archSegs = 8;
  for (let k = 0; k <= archSegs; k++) {
    const t = k / archSegs;
    archPts.push([-2.45 + t * 4.90, 1.25 * (1 - Math.abs(2 * t - 1) ** 1.35)]);
  }
  for (let k = archSegs; k >= 0; k--) {
    const t = k / archSegs;
    archPts.push([-2.10 + t * 4.20, 0.88 * (1 - Math.abs(2 * t - 1) ** 1.35)]);
  }
  wall.frontShape(archPts, 0.34, 0, gy + 3.25, 1.16, P.limestoneLight, 3);

  // Paired bronze Collegiate Gothic wall lanterns flanking the portal
  for (const side of [-1, 1]) {
    const lu = side * 2.88;
    wall.box(0.18, 0.14, 0.34, lu, gy + 3.05, 1.44, P.iron, 0);
    wall.box(0.30, 0.09, 0.30, lu, gy + 3.24, 1.54, P.iron, 0);
    wall.box(0.28, 0.08, 0.28, lu, gy + 2.72, 1.54, P.iron, 0);
    wall.glowBox(0.20, 0.42, 0.20, lu, gy + 2.98, 1.54, P.glowWarm);
  }

  // Carved Indiana-limestone sign tablet directly above the arched portal
  const signY = gy + 5.28;
  wall.box(7.5, 1.42, 0.42, 0, signY, 1.18, P.limestoneLight, 3);
  wall.box(7.7, 0.18, 0.54, 0, signY + 0.78, 1.22, P.limestone, 3);
  signHolder.historic = wall.signTransform(0, signY, 1.41);

  // Tall 2-story Gothic limestone-mullioned hall window above the sign frieze
  wall.box(5.6, 7.65, 0.32, 0, 10.55, 1.10, P.limestone, 3);
  wall.quad(4.8, 7.05, 0, 10.55, 1.28, P.glassWarmA, 5);
  for (const mu of [-1.6, 0, 1.6]) {
    wall.box(0.24, 7.20, 0.20, mu, 10.55, 1.26, P.limestoneLight, 3);
  }
  for (const ty of [8.65, 11.45, 13.85]) {
    wall.box(5.0, 0.22, 0.20, 0, ty, 1.26, P.limestoneLight, 3);
  }

  // Broad Indiana-limestone entrance steps & flanking cheek walls grounded flush to terrain
  for (let s = 0; s < 4; s++) {
    const sh = (4 - s) * 0.16;
    const sw = 6.4 + s * 0.42;
    wall.box(sw, sh + 0.45, 0.62, 0, gy + sh * 0.5 - 0.225, 1.65 + s * 0.46, s % 2 ? P.limestone : P.limestoneLight, 3);
  }
  for (const side of [-1, 1]) {
    wall.box(0.54, 1.05, 2.25, side * 3.85, gy + 0.32, 2.38, P.limestone, 3);
    wall.box(0.62, 0.12, 2.35, side * 3.85, gy + 0.88, 2.38, P.limestoneLight, 3);
  }
}

// ============================================================================
// MODERN LEED GOLD ROGER B. GATEWOOD WING (e3, e4, e5, e6..e10)
// ============================================================================

// Glazed curtain-wall bay with warm interior floor glow strips, dark-bronze mullions & optional brise-soleil louvers
function addGatewoodCurtainBay(wall, u0, u1, yBot, yTop, includeLouvers = true, warmBias = 0) {
  const w = u1 - u0;
  const h = yTop - yBot;
  const uMid = (u0 + u1) * 0.5;
  const yMid = (yBot + yTop) * 0.5;

  // Dark-bronze shadow-box backing quad
  wall.quad(w + 0.16, h + 0.16, uMid, yMid, 0.04, P.bronzeDark, 0);

  const cols = Math.max(2, Math.round(w / 2.65));
  const colW = w / cols;
  const floorLevels = yBot < 2.2
    ? [[yBot, 4.45], [4.75, 8.45], [8.75, 12.45], [12.75, yTop]]
    : [[yBot, 8.45], [8.75, 12.45], [12.75, yTop]];

  for (let r = 0; r < floorLevels.length; r++) {
    const [fy0, fy1] = floorLevels[r];
    if (fy1 - fy0 < 0.8) continue;
    const fyMid = (fy0 + fy1) * 0.5;
    const fh = fy1 - fy0 - 0.14;

    // Warm glowing interior ceiling soffit band visible behind glass at dusk
    wall.glowQuad(w - 0.26, 0.20, uMid, fy1 - 0.24, 0.085, P.glowSoft);

    for (let c = 0; c < cols; c++) {
      const cu = u0 + (c + 0.5) * colW;
      const warm = ((c + r + warmBias) % 3 !== 0) || r === 0;
      wall.quad(colW - 0.14, fh, cu, fyMid, 0.07, warm ? P.glassWarmA : P.glassCool, warm ? 5 : 6);
    }

    if (r < floorLevels.length - 1) {
      wall.box(w + 0.06, 0.34, 0.20, uMid, fy1 + 0.15, 0.14, P.bronzeDark, 0);
    }
  }

  // Crisp dark-bronze vertical structural mullions
  for (let c = 0; c <= cols; c++) {
    const mu = u0 + c * colW;
    wall.box(0.11, h + 0.06, 0.22, mu, yMid, 0.16, P.bronzeDark, 0);
  }

  // Sleek horizontal metallic brise-soleil sunshade louvers
  if (includeLouvers) {
    const louverYs = yBot < 2.2 ? [4.62, 8.62, 12.62, yTop - 0.12] : [8.62, 12.62, yTop - 0.12];
    const bracketCount = Math.max(2, Math.round(w / 4.8) + 1);
    for (const ly of louverYs) {
      if (ly < yBot + 1.0 || ly > yTop + 0.2) continue;
      for (const lz of [0.34, 0.62, 0.88]) {
        wall.box(w + 0.12, 0.065, 0.16, uMid, ly, lz, P.steelSilver, 2);
      }
      for (let b = 0; b < bracketCount; b++) {
        const bu = u0 + (w * b) / (bracketCount - 1);
        wall.box(0.08, 0.12, 0.80, bu, ly - 0.03, 0.50, P.bronzeDark, 0);
      }
    }
  }
}

// NW Roger B. Gatewood Wing Primary Atrium & Cantilevered Entry Canopy (e3, 25.7 m)
function dressGatewoodNW(wall, span, localGround, signHolder) {
  const [wxE, wzE] = wall.toWorld(6.8, 1.5);
  const gy = localGround(wxE, wzE);

  // Modern parapet crown & dark-bronze cornice cap (y = 16.45 .. 17.08 m)
  wall.box(span + 0.24, 0.48, 0.42, 0, 16.58, 0.18, P.limestoneLight, 3);
  wall.box(span + 0.28, 0.24, 0.48, 0, 16.96, 0.20, P.bronzeDark, 2);

  // Framing warm brick & Indiana-limestone corner wing piers
  for (const side of [-1, 1]) {
    const pu = side * (span * 0.5 - 1.15);
    wall.box(2.30, 16.4, 0.36, pu, 8.2, 0.16, P.brickWarm, 1);
    wall.box(2.42, 2.2, 0.42, pu, 1.1, 0.18, P.limestone, 3);
    wall.box(2.40, 0.30, 0.44, pu, 4.65, 0.20, P.limestoneLight, 3);
  }

  // Dramatic 3-story glazed glass curtain-wall atrium spanning center
  addGatewoodCurtainBay(wall, -10.4, 10.4, 4.65, 16.25, true, 1);

  // Ground-floor left limestone & glazed studio gallery
  wall.box(12.2, 4.55, 0.26, -4.4, 2.35, 0.12, P.limestone, 3);
  for (let i = 0; i < 4; i++) {
    const gu = -8.9 + i * 2.95;
    wall.quad(2.35, 3.05, gu, 2.30, 0.26, P.bronzeDark, 0);
    wall.quad(2.15, 2.85, gu, 2.30, 0.28, i % 2 === 0 ? P.glassWarmB : P.glassMid, i % 2 === 0 ? 5 : 6);
  }

  // Ground-floor glowing double-height glass lobby vestibule at exact OSM entrance (u = +6.8, (24.3, 49.4))
  const eu = 6.8;
  wall.box(8.8, 4.45, 0.26, eu, gy + 2.22, 0.13, P.bronzeDark, 0);
  wall.quad(8.3, 4.05, eu, gy + 2.08, 0.28, P.glassWarmB, 5);
  for (const du of [-3.2, -1.6, 0, 1.6, 3.2]) {
    wall.box(0.10, 4.15, 0.14, eu + du, gy + 2.08, 0.30, P.bronzeDark, 0);
  }
  wall.box(8.4, 0.12, 0.14, eu, gy + 2.65, 0.30, P.bronzeDark, 0);

  // Cantilevered steel-and-glass main entry canopy projecting 3.5 m outward (y = 4.35 m)
  const cy = gy + 4.25;
  wall.box(9.6, 0.42, 3.55, eu, cy, 1.78, P.bronzeDark, 2);
  wall.box(9.1, 0.08, 3.05, eu, cy + 0.20, 1.78, P.glassCool, 6);
  wall.box(9.4, 0.12, 3.35, eu, cy - 0.16, 1.75, P.steelSilver, 2);
  wall.glowBox(8.4, 0.06, 0.34, eu, cy - 0.23, 1.35, P.glowWarm);
  wall.glowBox(8.4, 0.06, 0.28, eu, cy - 0.23, 2.65, P.glowWarm);
  for (const side of [-1, 1]) {
    const cu = eu + side * 4.25;
    wall.column(0.11, 0.11, cy - gy, cu, (cy + gy) * 0.5, 3.15, P.steelPewter, 2, 7);
    wall.box(0.34, 0.14, 0.34, cu, gy + 0.07, 3.15, P.bronzeDark, 0);
  }

  // Illuminated "ROGER B. GATEWOOD WING" canopy fascia sign (Sign 2)
  wall.box(7.6, 1.04, 0.18, eu, cy + 0.16, 3.54, P.bronzeDark, 2);
  signHolder.gatewood = wall.signTransform(eu, cy + 0.16, 3.66);

  // Modern brushed-concrete & Indiana-limestone entrance terrace steps grounded flush on terrain
  for (let s = 0; s < 3; s++) {
    const sh = (3 - s) * 0.14;
    wall.box(8.8 + s * 0.45, sh + 0.40, 0.72, eu, gy + sh * 0.5 - 0.20, 0.65 + s * 0.54, s === 0 ? P.limestoneLight : P.concrete, s === 0 ? 3 : 4);
  }
}

// West Gatewood Wing Facade facing Bell Tower / Engineering Mall South (e4, 17.7 m)
function dressGatewoodWest(wall, span) {
  wall.box(span + 0.24, 0.48, 0.42, 0, 16.58, 0.18, P.limestoneLight, 3);
  wall.box(span + 0.28, 0.24, 0.48, 0, 16.96, 0.20, P.bronzeDark, 2);

  for (const side of [-1, 1]) {
    const pu = side * (span * 0.5 - 1.15);
    wall.box(2.30, 16.4, 0.34, pu, 8.2, 0.15, P.brickWarm, 1);
    wall.box(2.40, 2.2, 0.40, pu, 1.1, 0.18, P.limestone, 3);
  }

  addGatewoodCurtainBay(wall, -6.5, 6.5, 1.25, 16.25, true, 2);
  wall.box(13.4, 1.55, 0.32, 0, 0.55, 0.14, P.limestone, 3);
}

// South Gatewood Wing Facade & Grand WALC-Facing Entrance (e5, 46.8 m)
function dressGatewoodSouth(wall, span, localGround, signHolder) {
  wall.box(span + 0.24, 0.48, 0.42, 0, 16.58, 0.18, P.limestoneLight, 3);
  wall.box(span + 0.28, 0.24, 0.48, 0, 16.96, 0.20, P.bronzeDark, 2);
  wall.box(span + 0.18, 0.30, 0.30, 0, 4.65, 0.14, P.limestoneLight, 3);

  const bays = 7;
  const usable = span - 3.0;
  const step = usable / bays;
  const u0 = -usable * 0.5;
  const portalU = u0 + 3 * step; // -3.13 m: centered cleanly between OSM trees at u = -9.9 & u = +3.2

  // Continuous horizontal dark-bronze spandrels & brushed-aluminum brise-soleil louvers across the south elevation
  for (const ly of [8.62, 12.62, 16.08]) {
    wall.box(usable + 0.4, 0.32, 0.20, 0, ly - 0.02, 0.14, P.bronzeDark, 0);
    for (const lz of [0.38, 0.68]) {
      wall.box(usable + 0.4, 0.065, 0.18, 0, ly, lz, P.steelSilver, 2);
    }
  }

  for (let p = 0; p <= bays; p++) {
    const pu = u0 + p * step;
    if (p === 3) {
      // Pier above the grand South Gatewood entrance starts cleanly above the 1st-floor portal lintel
      wall.box(1.15, 11.65, 0.32, pu, 10.48, 0.14, P.brickWarm, 1);
    } else {
      wall.box(1.15, 16.3, 0.32, pu, 8.15, 0.14, p % 2 === 0 ? P.limestone : P.brickWarm, p % 2 === 0 ? 3 : 1);
      wall.box(1.24, 4.6, 0.36, pu, 2.3, 0.16, P.limestone, 3);
    }
    for (const ly of [8.60, 12.60, 16.06]) {
      wall.box(0.10, 0.12, 0.76, pu, ly - 0.02, 0.44, P.bronzeDark, 0);
    }
  }

  for (let b = 0; b < bays; b++) {
    const bu0 = u0 + b * step + 0.62;
    const bu1 = u0 + (b + 1) * step - 0.62;
    const bMid = (bu0 + bu1) * 0.5;
    const bw = bu1 - bu0;
    // Upper 3-story curtain bay (lean quad glazing + center mullion; continuous spandrels & louvers swept above)
    wall.quad(bw + 0.12, 11.45, bMid, 10.52, 0.04, P.bronzeDark, 0);
    wall.box(0.10, 11.45, 0.20, bMid, 10.52, 0.15, P.bronzeDark, 0);
    for (let r = 0; r < 3; r++) {
      const ry = 6.65 + r * 3.92;
      wall.glowQuad(bw - 0.20, 0.18, bMid, ry + 1.52, 0.085, P.glowSoft);
      for (const side of [-1, 1]) {
        const warm = ((b + r + (side > 0 ? 1 : 0)) % 3 !== 0) || r === 0;
        wall.quad(bw * 0.48 - 0.08, 3.50, bMid + side * bw * 0.25, ry, 0.07, warm ? P.glassWarmA : P.glassCool, warm ? 5 : 6);
      }
    }

    // Ground-floor modern studio storefront windows on bays flanking the grand south entrance (skip b=2,3 owned by portal)
    if (b !== 2 && b !== 3) {
      wall.quad(bw + 0.12, 3.25, bMid, 2.72, 0.06, P.bronzeDark, 0);
      wall.quad(bw - 0.18, 3.02, bMid, 2.72, 0.08, b % 2 === 0 ? P.glassWarmA : P.glassMid, b % 2 === 0 ? 5 : 6);
      wall.box(0.08, 3.10, 0.12, bMid, 2.72, 0.10, P.bronzeDark, 0);
      wall.box(bw, 0.09, 0.12, bMid, 3.35, 0.10, P.bronzeDark, 0);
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

    // Flanking narrow ground-floor glass sidelight panels outside the portal piers (joining cleanly to p=2 and p=4)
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
    wall.box(7.60, 0.13, 0.18, eu, gy + 2.54, 0.32, P.bronzeDark, 0);
    for (const du of [-3.76, -2.55, -0.45, 0.45, 2.55, 3.76]) {
      wall.box(0.11, 4.16, 0.18, eu + du, gy + 2.12, 0.32, P.bronzeDark, 0);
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

    // Center limestone-and-bronze directory mullion pier + ADA push-button post
    wall.box(0.78, 2.48, 0.24, eu, gy + 1.24, 0.36, P.bronzeDark, 2);
    wall.glowBox(0.46, 0.72, 0.04, eu, gy + 1.58, 0.49, P.glowSoft);
    wall.box(0.12, 1.02, 0.12, eu - 3.35, gy + 0.51, 1.25, P.bronzeDark, 2);
    wall.box(0.11, 0.11, 0.04, eu - 3.35, gy + 0.88, 1.32, P.steelSilver, 2);

    // Signature cantilevered steel, cedar-soffit & glass entry canopy projecting 3.35 m toward WALC
    const cy = gy + 4.24;
    wall.box(9.2, 0.44, 3.38, eu, cy, 1.70, P.bronzeDark, 2);
    wall.box(9.28, 0.08, 3.44, eu, cy + 0.24, 1.70, P.steelSilver, 2);
    wall.box(8.6, 0.07, 2.82, eu, cy + 0.26, 1.70, P.glassCool, 6);
    // Warm architectural cedar-slat soffit underside + recessed linear LED light bars
    wall.box(8.7, 0.08, 2.98, eu, cy - 0.20, 1.66, '#8b5e3c', 0);
    for (const lu of [-3.0, -1.0, 1.0, 3.0]) {
      wall.glowBox(1.35, 0.05, 0.22, eu + lu, cy - 0.25, 1.66, P.glowWarm);
    }
    wall.glowBox(7.8, 0.05, 0.18, eu, cy - 0.25, 2.86, P.glowWarm);

    // Twin cylindrical brushed-steel canopy columns on Indiana-limestone plinth bases + diagonal steel tension tie-rods
    for (const side of [-1, 1]) {
      const cu = eu + side * 4.10;
      wall.column(0.11, 0.11, cy - gy - 0.55, cu, gy + 0.55 + (cy - gy - 0.55) * 0.5, 2.92, P.steelSilver, 2, 8);
      wall.box(0.46, 0.58, 0.46, cu, gy + 0.29, 2.92, P.limestone, 3);
      wall.box(0.52, 0.08, 0.52, cu, gy + 0.59, 2.92, P.limestoneLight, 3);
      // Angled stainless tie-rod anchoring outer canopy edge (d=3.05, y=cy+0.16) back into 2nd-floor spandrel (d=0.15, y=cy+2.15)
      const [rx, rz] = wall.toLocal(cu, 1.60);
      const rod = new T.CylinderGeometry(0.032, 0.032, 3.52, 6)
        .rotateX(-0.969)
        .rotateY(wall.angle)
        .translate(rx, cy + 1.155, rz);
      wall.addRaw(rod, P.steelSilver, 2);
      wall.box(0.18, 0.24, 0.24, cu, cy + 2.15, 0.20, P.bronzeDark, 2);
    }

    // Illuminated "ROGER B. GATEWOOD WING · PURDUE MECHANICAL ENGINEERING" fascia sign facing WALC
    wall.box(7.6, 1.02, 0.18, eu, cy + 0.14, 3.40, P.bronzeDark, 2);
    signHolder.gatewoodSouth = wall.signTransform(eu, cy + 0.14, 3.52);

    // Wide brushed-concrete & Indiana-limestone entry terrace steps + 3 brushed-steel handrails
    for (let s = 0; s < 3; s++) {
      const sh = (3 - s) * 0.14;
      wall.box(8.8 + s * 0.36, sh + 0.40, 0.62, eu, gy + sh * 0.5 - 0.20, 0.72 + s * 0.54, s === 0 ? P.limestoneLight : P.concrete, s === 0 ? 3 : 4);
    }
    for (const hu of [eu - 4.15, eu, eu + 4.15]) {
      const [hx, hz] = wall.toLocal(hu, 1.42);
      const rail = new T.CylinderGeometry(0.028, 0.028, 1.85, 6)
        .rotateX(Math.PI * 0.5 + 0.23)
        .rotateY(wall.angle)
        .translate(hx, gy + 0.98, hz);
      wall.addRaw(rail, P.steelSilver, 2);
      wall.column(0.028, 0.028, 0.92, hu, gy + 0.72, 0.68, P.steelSilver, 2, 6);
      wall.column(0.028, 0.028, 0.92, hu, gy + 0.46, 2.18, P.steelSilver, 2, 6);
    }
  }
}

// Stepped Gatewood SE transition edges (e6..e10)
function dressGatewoodTransition(wall, span, edgeIdx) {
  wall.box(span + 0.18, 0.42, 0.32, 0, 16.56, 0.14, P.limestoneLight, 3);
  wall.box(span + 0.22, 0.22, 0.38, 0, 16.92, 0.16, P.bronzeDark, 2);
  wall.box(span + 0.14, 0.26, 0.24, 0, 4.65, 0.10, P.limestone, 3);
  if (span >= 7.0) {
    addGatewoodCurtainBay(wall, -span * 0.38, span * 0.38, 4.85, 16.15, true, edgeIdx);
  } else if (span >= 3.8) {
    for (const fy of [6.8, 10.6, 14.2]) {
      wall.quad(span * 0.56, 2.2, 0, fy, 0.08, (edgeIdx + Math.round(fy)) % 2 ? P.glassWarmA : P.glassCool, (edgeIdx + Math.round(fy)) % 2 ? 5 : 6);
    }
  }
}

// ============================================================================
// AUTHENTIC ME SOUTH/EAST LOADING DOCK (e11, strictly clear of RAIL 932253994)
// ============================================================================
function addMELoadingDock(wall, localGround) {
  const dy = localGround(90.0, 68.5);

  // Flush concrete apron trimmed cleanly to d <= 5.15 m (keeps full clearance from RAIL)
  wall.box(12.2, 0.42, 5.1, 0, dy - 0.20, 2.55, '#9a958c', 4);
  wall.box(12.4, 0.13, 0.22, 0, dy + 0.065, 5.02, P.safetyYellow, 4);
  wall.box(0.22, 0.13, 5.1, -6.08, dy + 0.065, 2.55, P.safetyYellow, 4);

  wall.box(12.0, 4.25, 0.24, 0, dy + 2.12, 0.12, '#955745', 1);

  wall.box(12.2, 0.24, 4.45, 0, dy + 4.22, 2.24, P.soffitCol, 4);
  wall.box(12.3, 0.64, 0.26, 0, dy + 4.46, 4.38, P.whiteFascia, 4);
  wall.box(0.26, 0.64, 4.52, -6.04, dy + 4.46, 2.24, P.whiteFascia, 4);
  wall.box(0.26, 0.64, 4.52, 6.04, dy + 4.46, 2.24, P.whiteFascia, 4);
  wall.box(12.34, 0.08, 4.56, 0, dy + 4.80, 2.24, '#c9c4ba', 4);
  for (const lu of [-4.2, -1.4, 1.4, 4.2]) {
    wall.glowBox(0.74, 0.05, 0.38, lu, dy + 4.09, 2.35, P.glowWarm);
  }

  wall.box(9.6, 1.28, 2.45, -0.9, dy + 0.42, 1.23, P.dockDeck, 4);
  wall.box(9.7, 0.08, 2.52, -0.9, dy + 1.06, 1.23, '#c6c0b6', 4);
  for (const bu of [-4.6, -2.4, -0.2, 2.0]) wall.box(0.26, 0.44, 0.16, bu, dy + 0.80, 2.52, '#212428', 2);
  for (let s = 0; s < 4; s++) {
    const sx = 4.25 + s * 0.36;
    const sh = (4 - s) * 0.255;
    wall.box(0.42, sh, 1.55, sx, dy + sh * 0.5, 0.96, P.dockDeck, 4);
  }
  wall.box(1.55, 0.055, 0.055, 4.82, dy + 1.45, 1.68, P.safetyYellow, 2);
  for (const [rx, rh] of [[4.05, 1.02], [5.52, 0.98]]) {
    wall.column(0.028, 0.028, rh, rx, dy + (rx < 4.5 ? 1.02 : 0.45) + rh * 0.45, 1.68, P.safetyYellow, 2, 6);
  }

  // Silver corrugated roll-up shutter door + steel service man-door & warm sconce
  const su = -1.7;
  wall.box(3.68, 3.18, 0.14, su, dy + 2.58, 0.24, P.steelDark, 2);
  wall.quad(3.40, 2.98, su, dy + 2.54, 0.32, P.shutterSilver, 2);
  for (let k = 0; k < 6; k++) {
    wall.quad(3.38, 0.05, su, dy + 1.32 + k * 0.46, 0.335, P.shutterGroove, 2);
  }
  wall.box(3.72, 0.38, 0.34, su, dy + 4.02, 0.30, '#8d949a', 2);
  wall.box(1.12, 2.24, 0.12, 2.65, dy + 2.16, 0.24, '#4b5359', 2);
  wall.quad(0.96, 2.10, 2.65, dy + 2.14, 0.31, '#858d93', 2);
  wall.glowBox(0.20, 0.24, 0.16, 1.72, dy + 3.02, 0.28, P.glowWarm);

  // Blue commercial front-load dumpster tucked cleanly on apron (clear of RAIL)
  const du = -4.15;
  const dd = 3.85;
  wall.box(2.12, 1.26, 1.36, du, dy + 0.65, dd, P.dumpsterBlue, 2);
  wall.box(2.24, 0.22, 0.22, du, dy + 0.78, dd + 0.70, P.dumpsterDark, 2);
  wall.box(2.24, 0.22, 0.22, du, dy + 0.78, dd - 0.70, P.dumpsterDark, 2);
  wall.box(2.18, 0.14, 1.44, du, dy + 1.34, dd, '#1e2328', 2);

  for (const [bu, bd] of [[-5.65, 2.95], [-5.65, 4.70], [-2.55, 4.70], [0.85, 2.95], [3.55, 2.95], [5.60, 2.95]]) {
    wall.column(0.082, 0.082, 1.04, bu, dy + 0.52, bd, P.safetyYellow, 2, 6);
  }
}

// ============================================================================
// EXTERIOR PLAZA, SCULPTURAL GEAR MONUMENT & STREETSCAPE PROPS
// ============================================================================

function addBollardLamp(wall, u, d, gy) {
  wall.column(0.11, 0.12, 0.72, u, gy + 0.36, d, P.bronzeDark, 2, 6);
  wall.glowCyl(0.095, 0.095, 0.18, u, gy + 0.79, d, P.glowWarm, 6);
  wall.column(0.125, 0.125, 0.06, u, gy + 0.91, d, P.bronzeDark, 2, 6);
}

function addGlobeLamp(wall, u, d, gy) {
  wall.column(0.14, 0.20, 0.55, u, gy + 0.275, d, P.iron, 2, 6);
  wall.column(0.055, 0.075, 2.85, u, gy + 1.92, d, P.iron, 2, 6);
  wall.column(0.16, 0.08, 0.14, u, gy + 3.38, d, P.iron, 2, 6);
  wall.glowSphere(0.24, u, gy + 3.65, d, P.glowWarm);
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

// Low-poly extruded spur gear geometry for Purdue ME Bronze/Steel Gear Monument
function createSpurGearGeometry(teeth, rRoot, rTip, rHole, thickness) {
  const shape = new T.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.20;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.64;
    const a4 = a0 + step * 0.76;
    const pts = [
      [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
      [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
      [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
      [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
      [Math.cos(a4) * rRoot, Math.sin(a4) * rRoot],
    ];
    for (let k = 0; k < pts.length; k++) {
      if (i === 0 && k === 0) shape.moveTo(pts[k][0], pts[k][1]);
      else shape.lineTo(pts[k][0], pts[k][1]);
    }
  }
  shape.closePath();

  const hole = new T.Path();
  const hSegs = 8;
  for (let i = 0; i < hSegs; i++) {
    const a = (i / hSegs) * Math.PI * 2;
    const x = Math.cos(a) * rHole;
    const y = Math.sin(a) * rHole;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);

  return new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
    .translate(0, 0, -thickness * 0.5);
}

// Stylized sculptural Purdue ME bronze & steel interlocking gear monument on Indiana-limestone pedestal
function addGearMonument(m, wall, u, d, gy) {
  const [lx, lz] = wall.toLocal(u, d);
  const yaw = wall.angle;

  // Stepped octagonal Indiana-limestone pedestal (grounded deeply below terrain)
  wall.column(1.75, 1.82, 0.58, u, gy + 0.04, d, P.limestoneShade, 3, 8);
  wall.column(1.22, 1.32, 0.92, u, gy + 0.72, d, P.limestone, 3, 8);
  wall.column(1.36, 1.34, 0.14, u, gy + 1.24, d, P.limestoneLight, 3, 8);
  wall.glowCyl(1.25, 1.25, 0.06, u, gy + 1.15, d, P.glowWarm, 8);

  // Dark bronze mounting cradle struts
  wall.box(1.55, 0.14, 0.42, u, gy + 1.36, d, P.bronzeDark, 2);
  wall.box(0.18, 0.78, 0.24, u - 0.42, gy + 1.72, d, P.bronzeDark, 2);
  wall.box(0.18, 0.78, 0.24, u + 0.42, gy + 1.72, d, P.bronzeDark, 2);

  // Hero tilted Purdue Boilermaker Bronze spur gear (12 teeth, r = 1.18 m)
  const heroCenterY = gy + 2.52;
  const heroGeo = createSpurGearGeometry(12, 0.96, 1.18, 0.56, 0.24)
    .rotateZ(0.22)
    .rotateY(yaw)
    .translate(lx, heroCenterY, lz);
  m.add(heroGeo, P.bronzeAccent, 2);
  for (const ang of [0, Math.PI * 0.5]) {
    const spoke = new T.BoxGeometry(1.16, 0.14, 0.14)
      .rotateZ(ang + 0.22)
      .rotateY(yaw)
      .translate(lx, heroCenterY, lz);
    m.add(spoke, P.bronzeMid, 2);
  }
  const hub = new T.CylinderGeometry(0.24, 0.24, 0.34, 7)
    .rotateX(Math.PI * 0.5)
    .rotateY(yaw)
    .translate(lx, heroCenterY, lz);
  m.add(hub, P.bronzeDark, 2);

  // Meshed secondary brushed-steel pinion gear perched upper-right (8 teeth, r = 0.68 m)
  const [px, pz] = wall.toLocal(u + 1.34, d + 0.04);
  const pinGeo = createSpurGearGeometry(8, 0.50, 0.68, 0.22, 0.20)
    .rotateZ(0.12)
    .rotateY(yaw)
    .translate(px, heroCenterY + 0.96, pz);
  m.add(pinGeo, P.steelSilver, 2);
  const pinHub = new T.CylinderGeometry(0.15, 0.15, 0.28, 7)
    .rotateX(Math.PI * 0.5)
    .rotateY(yaw)
    .translate(px, heroCenterY + 0.96, pz);
  m.add(pinHub, P.bronzeDark, 2);
  const [sx, sz] = wall.toLocal(u + 0.88, d + 0.04);
  const strut = new T.BoxGeometry(0.14, 2.30, 0.14)
    .rotateZ(-0.36)
    .rotateY(yaw)
    .translate(sx, gy + 2.38, sz);
  m.add(strut, P.bronzeDark, 2);
}

// West Gatewood Entrance Forecourt & Gear Monument Plaza (e3, clear of r#2786 at d>=9.7m & r#3318 walk at u=+7.0m)
function addGatewoodWestPlaza(m, wall, localGround) {
  const groundAt = (u, d) => {
    const [wx, wz] = wall.toWorld(u, d);
    return localGround(wx, wz);
  };
  const gyBase = groundAt(-2.0, 4.5);

  // Flush brushed-concrete forecourt slab + Purdue red-brick paved accent bands
  wall.box(23.2, 0.48, 8.6, 0.0, gyBase - 0.23, 4.35, P.concrete, 4);
  wall.box(23.4, 0.06, 0.72, 0.0, gyBase + 0.015, 8.32, P.brickDeep, 1);
  wall.box(3.4, 0.06, 8.4, 6.8, gyBase + 0.018, 4.35, P.brick, 1);
  wall.box(0.55, 0.06, 8.4, 1.5, gyBase + 0.015, 4.35, P.limestone, 3);

  // Stylized Purdue ME Bronze/Steel Gear Monument in open showcase plaza (u = -5.0, d = 5.1)
  addGearMonument(m, wall, -5.0, 5.1, groundAt(-5.0, 5.1));

  // Curved / faceted 5-segment Indiana-limestone seat wall wrapping NW edge of gear plaza
  const seatPts = [
    [-10.6, 7.2],
    [-8.6, 8.1],
    [-5.8, 8.45],
    [-3.0, 8.2],
    [-0.8, 7.45],
  ];
  for (let i = 0; i < seatPts.length - 1; i++) {
    const [u0, d0] = seatPts[i];
    const [u1, d1] = seatPts[i + 1];
    const mu = (u0 + u1) * 0.5;
    const md = (d0 + d1) * 0.5;
    const segLen = Math.hypot(u1 - u0, d1 - d0) + 0.14;
    const segYaw = -Math.atan2(d1 - d0, u1 - u0);
    const sgy = groundAt(mu, md);
    wall.box(segLen, 0.86, 0.56, mu, sgy + 0.08, md, P.limestone, 3, segYaw);
    wall.box(segLen + 0.08, 0.10, 0.66, mu, sgy + 0.54, md, P.limestoneLight, 3, segYaw);
    wall.glowBox(segLen - 0.35, 0.04, 0.06, mu, sgy + 0.46, md - 0.30, P.glowSoft, segYaw);
  }

  addStudyTable(wall, -9.2, 3.2, groundAt(-9.2, 3.2), 0);
  addStudyTable(wall, -0.5, 4.4, groundAt(-0.5, 4.4), 0.18);

  addPlanterBox(wall, 2.2, 2.75, 2.2, 1.35, groundAt(2.2, 2.75));
  addPlanterBox(wall, 11.1, 2.75, 1.9, 1.35, groundAt(11.1, 2.75));

  addBikeRackRow(wall, 10.5, 5.9, 5, 0.72, groundAt(10.5, 5.9), true);

  for (const [bu, bd] of [[4.5, 4.7], [4.5, 7.6], [9.1, 4.7], [9.1, 7.6]]) {
    addBollardLamp(wall, bu, bd, groundAt(bu, bd));
  }
  addGlobeLamp(wall, -10.3, 6.6, groundAt(-10.3, 6.6));
  addGlobeLamp(wall, -0.6, 7.1, groundAt(-0.6, 7.1));
}

// Historic 1930s Collegiate Gothic Entrance Forecourt (e28, u = -10.5..+10.5, d = 0..6.6 m, clear of r#2786 at d>=7.4m)
function addHistoricMallForecourt(wall, localGround) {
  const groundAt = (u, d) => {
    const [wx, wz] = wall.toWorld(u, d);
    return localGround(wx, wz);
  };
  const gyBase = groundAt(0, 3.8);

  wall.box(21.2, 0.46, 6.5, 0, gyBase - 0.22, 3.30, P.concrete, 4);
  wall.box(21.4, 0.06, 0.56, 0, gyBase + 0.015, 6.26, P.brickDeep, 1);
  wall.box(5.8, 0.06, 6.2, 0, gyBase + 0.018, 3.30, P.brick, 1);

  for (const side of [-1, 1]) {
    const su = side * 7.4;
    const sgy = groundAt(su, 5.3);
    wall.box(4.6, 0.84, 0.58, su, sgy + 0.08, 5.30, P.limestone, 3);
    wall.box(4.7, 0.10, 0.68, su, sgy + 0.53, 5.30, P.limestoneLight, 3);
    wall.box(3.8, 0.06, 0.42, su, sgy + 0.60, 5.30, P.wood, 0);
    addPlanterBox(wall, side * 6.8, 2.35, 2.4, 1.35, groundAt(side * 6.8, 2.35));
    addBollardLamp(wall, side * 3.9, 4.1, groundAt(side * 3.9, 4.1));
    addBollardLamp(wall, side * 3.9, 6.1, groundAt(side * 3.9, 6.1));
    addGlobeLamp(wall, side * 10.0, 5.4, groundAt(side * 10.0, 5.4));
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
  wall.box(16.5, 0.06, 0.40, 0, gyBase + 0.015, 3.12, P.brickDeep, 1);

  wall.box(9.6, 0.80, 0.50, 0, gyBase + 0.08, 2.85, P.limestone, 3);
  wall.box(9.7, 0.09, 0.58, 0, gyBase + 0.50, 2.85, P.limestoneLight, 3);
  for (const bu of [-6.4, 0.0, 6.4]) {
    addBollardLamp(wall, bu, 3.35, groundAt(bu, 3.35));
  }
}

// South WALC-Facing Walkway Edge & Flared Gatewood South Entry Plaza (e5, d = 0..5.8 m, meeting footway at d ~ 6.4 m)
function addGatewoodSouthWalkway(wall, localGround) {
  const groundAt = (u, d) => {
    const [wx, wz] = wall.toWorld(u, d);
    return localGround(wx, wz);
  };
  const gyBase = groundAt(0, 2.2);
  const eu = -3.13;
  const gyEntry = groundAt(eu, 3.6);

  wall.box(43.2, 0.46, 3.5, 0, gyBase - 0.22, 1.75, P.concrete, 4);
  wall.box(43.4, 0.06, 0.42, 0, gyBase + 0.015, 3.32, P.brickDeep, 1);

  // Flared Purdue red-brick & Indiana-limestone entry landing connecting south portal to WALC pedestrian walk
  wall.box(9.8, 0.46, 3.6, eu, gyEntry - 0.22, 4.10, P.concrete, 4);
  wall.box(8.2, 0.06, 3.55, eu, gyEntry + 0.02, 4.10, P.brick, 1);
  for (const side of [-1, 1]) {
    wall.box(0.45, 0.065, 3.62, eu + side * 4.35, gyEntry + 0.022, 4.10, P.limestoneLight, 3);
  }
  wall.box(9.9, 0.065, 0.36, eu, gyEntry + 0.022, 5.78, P.brickDeep, 1);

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
  addBikeRackRow(wall, -19.0, 2.3, 5, 0.72, groundAt(-19.0, 2.3), false);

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
  //    - Dressed Indiana-limestone plinth & water table (baseY .. 1.48 m)
  //    - Rich Purdue red brick walls (1.48 .. 15.45 m)
  //    - Dark slate/membrane flat roof base cap (15.45 .. 15.61 m)
  m.footprint(1.48 - baseY, P.plinth, 3, baseY);
  m.footprint(13.97, P.brick, 1, 1.48);
  m.footprint(0.16, P.slateDark, 2, 15.45);

  // 2. Modern LEED Gold Roger B. Gatewood Wing upper parapet volume (SW sub-polygon v1..v11, y = 15.45 .. 16.95 m)
  {
    const gwPts = [];
    for (let i = 1; i <= 11; i++) gwPts.push(ring[i]);
    const shape = new T.Shape(gwPts.map(([px, pz]) => new T.Vector2(px - bx, -(pz - bz))));
    const gwGeo = new T.ExtrudeGeometry(shape, { depth: 1.50, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, 15.45, 0);
    m.add(gwGeo, P.brickWarm, 1);
    const gwRoof = new T.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, 16.95, 0);
    m.add(gwRoof, P.concreteDark, 4);
  }

  // 3. Historic 1930s Collegiate Gothic Pitched Dark-Slate Roofs, Gothic Dormers & Rooftop Penthouses
  //    Basis vectors along e28 (ring[28] -> ring[0]):
  //      u = (-0.774, +0.633) SW along e28
  //      i = (+0.633, +0.774) SE inward into ME (Note: i = (+uz, -ux)!)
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

  // Main front Engineering Mall historic bar pitched roof (eave 15.45 m -> ridge 19.20 m)
  addAxisPitchedRoof(m, axOriginX, axOriginZ, ux, uz, ix, iz, mainYaw, 0.3, 70.4, 0.3, 19.9, 15.45, 19.20, true);
  // NE historic parallel wing pitched roof (strictly clear of lightwell slot)
  addAxisPitchedRoof(m, axOriginX, axOriginZ, ux, uz, ix, iz, mainYaw, 2.0, 15.9, 10.5, 66.8, 15.45, 18.85, false);
  // Middle historic lab wing pitched roof (strictly clear of lightwell slot)
  addAxisPitchedRoof(m, axOriginX, axOriginZ, ux, uz, ix, iz, mainYaw, 22.8, 42.8, 10.5, 66.8, 15.45, 18.95, false);

  // Gothic limestone-trimmed roof dormers along NW Engineering Mall slope (6 symmetrical dormers)
  for (const du of [10.0, 17.5, 25.0, 45.8, 53.3, 60.8]) {
    const [wx, wz] = axisPt(du, 2.75);
    addGothicDormer(m, wx, wz, 15.85, mainYaw, du < 35 ? (Math.round(du) % 2 === 0) : (Math.round(du) % 2 === 1));
  }
  // Gothic dormers along NE slope facing BHEE (4 dormers)
  for (const dd of [26.0, 36.5, 47.0, 57.5]) {
    const [wx, wz] = axisPt(3.9, dd);
    addGothicDormer(m, wx, wz, 15.80, mainYaw - Math.PI * 0.5, dd < 45);
  }
  // Historic rooftop brick & limestone mechanical penthouse on central flat lab deck
  {
    const [px, pz] = axisPt(53.0, 36.0);
    m.box(13.5, 2.35, 15.2, px, 16.65, pz, P.brickDeep, 1, mainYaw);
    m.box(13.9, 0.28, 15.6, px, 17.92, pz, P.limestone, 3, mainYaw);
  }
  // Modern LEED Gold Gatewood Wing recessed rooftop daylight clerestory & louvered penthouse
  {
    const [gx, gz] = axisPt(84.5, 22.5);
    m.box(15.6, 1.80, 14.5, gx, 17.85, gz, P.steelPewter, 2, mainYaw);
    m.box(16.0, 0.22, 14.9, gx, 18.84, gz, P.bronzeDark, 2, mainYaw);
    const cx = gx - ix * 7.32;
    const cz = gz - iz * 7.32;
    m.add(new T.PlaneGeometry(13.8, 0.72).rotateY(mainYaw).translate(cx, 18.22, cz), P.glassWarmA, 5);
    glow.quad(13.2, 0.16, cx - ix * 0.04, 18.08, cz - iz * 0.04, P.glowSoft, mainYaw);
  }

  // 4. Dress all 29 OSM perimeter facades + entrance forecourts + streetscape + loading dock
  const winding = ringWinding(ring);
  const signHolder = { historic: null, gatewood: null, gatewoodSouth: null };

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const next = ring[(i + 1) % ring.length];
    const span = Math.hypot(next[0] - a[0], next[1] - a[1]);
    if (span < 1.1) continue;
    const wall = makeEdgeFrame(m, glow, bx, bz, a, next, winding);

    if (i === 28) {
      // Iconic 1930s Collegiate Gothic West Engineering Mall Facade (70.8 m)
      dressHistoricFacade(wall, span, i, [-6.4, 6.4], true);
      addHistoricGothicPortal(wall, localGround, signHolder);
      addHistoricMallForecourt(wall, localGround);
    } else if (i === 3) {
      // Modern LEED Gold Roger B. Gatewood Wing Primary NW Atrium Facade (25.7 m)
      dressGatewoodNW(wall, span, localGround, signHolder);
      addGatewoodWestPlaza(m, wall, localGround);
    } else if (i === 4) {
      // Modern Gatewood Wing West Facade (17.7 m)
      dressGatewoodWest(wall, span);
      addGatewoodWestTerrace(wall, localGround);
    } else if (i === 5) {
      // Modern Gatewood Wing South WALC-Facing Facade (46.8 m)
      dressGatewoodSouth(wall, span, localGround, signHolder);
      addGatewoodSouthWalkway(wall, localGround);
    } else if (i >= 6 && i <= 10) {
      dressGatewoodTransition(wall, span, i);
    } else if (i === 11) {
      // Historic ME South/East Loading Dock facing American Railway Building
      dressHistoricFacade(wall, span, i, [-6.2, 6.2], false);
      addMELoadingDock(wall, localGround);
    } else if (i >= 0 && i <= 2) {
      // Architectural glass-and-limestone reveal notch joining Historic ME & Gatewood Wing
      wall.box(span + 0.14, 0.28, 0.24, 0, 15.40, 0.10, P.limestoneLight, 3);
      if (span >= 2.5) {
        wall.quad(span - 0.55, 13.4, 0, 8.2, 0.08, P.glassDeep, 6);
        wall.box(0.09, 13.6, 0.14, 0, 8.2, 0.12, P.bronzeDark, 0);
      }
    } else {
      // Remaining Historic 1930s Collegiate Gothic facades (NE e25/e27, East e24, Lightwell e21/e23, SE e14..e20)
      dressHistoricFacade(wall, span, i, null, i === 27 || i === 24);
    }
  }

  // 5. Finalize the single merged finishMaterial mesh
  const model = m.finish('Mechanical Engineering Building');
  const mainMesh = model.children[0] || null;
  if (mainMesh) {
    mainMesh.matrixAutoUpdate = false;
    mainMesh.updateMatrix();
  }

  // 6. Add the single merged emissive glow mesh
  const glowBuilt = glow.build('Mechanical Engineering exterior glow');
  if (glowBuilt.mesh) model.add(glowBuilt.mesh);

  // 7. Add the <= 2 compact 512x128 illuminated canvas signs
  const signs = [];
  if (signHolder.historic) {
    const s1 = createArchitecturalSign(
      'ME Historic Collegiate Gothic sign',
      'MECHANICAL ENGINEERING',
      'PURDUE UNIVERSITY · EST. 1882',
      6.45,
      1.16,
      signHolder.historic,
      {
        bgTop: '#29241f',
        bgBot: '#1d1916',
        border: '#cfb991',
        accentRule: '#cfb991',
        ruleY: 79,
        titleColor: '#f6efe0',
        titleFont: '700 35px Georgia, serif',
        titleY: 46,
        subColor: '#dbc18c',
        subFont: '600 20px system-ui, Arial, sans-serif',
        subY: 101,
      }
    );
    if (s1) {
      model.add(s1.mesh);
      signs.push(s1);
    }
  }
  if (signHolder.gatewood) {
    const s2 = createArchitecturalSign(
      'Roger B. Gatewood Wing sign',
      'ROGER B. GATEWOOD WING',
      'PURDUE MECHANICAL ENGINEERING',
      7.25,
      0.92,
      signHolder.gatewood,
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
      // Reuse s2's CanvasTexture & material on the WALC-facing south canopy (+0 extra texture RAM!)
      if (signHolder.gatewoodSouth) {
        const s2SouthGeo = new T.PlaneGeometry(7.25, 0.92);
        const s2SouthMesh = new T.Mesh(s2SouthGeo, s2.material);
        s2SouthMesh.name = 'Roger B. Gatewood Wing South sign';
        s2SouthMesh.position.set(signHolder.gatewoodSouth.x, signHolder.gatewoodSouth.y, signHolder.gatewoodSouth.z);
        s2SouthMesh.rotation.y = signHolder.gatewoodSouth.angle;
        s2SouthMesh.matrixAutoUpdate = false;
        s2SouthMesh.updateMatrix();
        model.add(s2SouthMesh);
        signs.push({
          mesh: s2SouthMesh,
          geometry: s2SouthGeo,
          texture: { dispose() {} },
          material: { dispose() {}, set emissiveIntensity(_) {} },
        });
      }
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
