import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue Discovery Park & Discovery Park District architectural & monument package:
// - VOSS Model ("Visiting Our Solar System"): 45-ft auburn/gold open steel-ribbed Sun sculpture,
//   6 terrain-hugging concentric concrete orbital arcs, inner planet pedestals, 5 outer planet plazas
//   (Jupiter, Saturn, Uranus, Neptune, Pluto/Kuiper Entry Plaza w/ Janice Voss dedication monument)
// - J. Timothy McGinley Plaza & Fountain: brick dining terrace w/ cafe tables, Fibonacci limestone
//   cascade basin, curved sandblasted etched-glass Purdue landmarks panels w/ dusk color-shifting LEDs,
//   and lower circular Fibonacci medallion courtyard
// - Discovery Park North & South Gateways (Mitch Daniels & Jischke monument sign; South Gateway plaza)
// - 7 signature Discovery Park flagship buildings: Birck Nanotechnology Center, Bindley Bioscience
//   Center, Burton D. Morgan Center, Mann Hall, Hall for Discovery & Learning Research (DLR),
//   Flex Lab, and Convergence Center for Innovation & Collaboration
// All clusters are geometry-merged by material and distance-culled (~500m) for +0 central-campus cost.

export const BIRCK_ID = 159752221;
export const BINDLEY_ID = 159752220;
export const MORGAN_ID = 159752229;
export const MANN_ID = 159752223;
export const DLR_ID = 283274992;
export const FLEX_ID = 693624339;
export const CONVERGENCE_ID = 803755067;

export const discoveryParkIds = [
  BIRCK_ID,
  BINDLEY_ID,
  MORGAN_ID,
  MANN_ID,
  DLR_ID,
  FLEX_ID,
  CONVERGENCE_ID,
];

export const discoveryParkHeights = {
  [BIRCK_ID]: 19.0,
  [BINDLEY_ID]: 17.7,
  [MORGAN_ID]: 14.8,
  [MANN_ID]: 15.9,
  [DLR_ID]: 16.4,
  [FLEX_ID]: 17.4,
  [CONVERGENCE_ID]: 17.9,
};

export const VOSS_CENTER = { x: -764.0, z: 761.5 };
export const MCGINLEY_CENTER = { x: -785.4, z: 572.4 };

// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const discoveryParkLandmarks = [
  [
    'VOSS Model (Solar System)',
    'VOSS Model (Solar System)',
    VOSS_CENTER.x,
    VOSS_CENTER.z,
    [-746.0, 756.0, 0.06],
    '217 S. Martin Jischke Dr. · Discovery Park',
    [-750.0, 758.0],
    [VOSS_CENTER.x, VOSS_CENTER.z],
  ],
  [
    'McGinley Plaza & Fountain',
    'McGinley Plaza & Fountain',
    MCGINLEY_CENTER.x,
    MCGINLEY_CENTER.z,
    [-785.5, 583.0, 0.04],
    'Behind Burton D. Morgan Center · Discovery Park',
    [-785.5, 580.5],
    [MCGINLEY_CENTER.x, MCGINLEY_CENTER.z],
  ],
  [
    'Birck Nanotechnology Center',
    'Birck Nanotechnology Center',
    -918.0,
    642.0,
    [-918.0, 595.0, 0.09],
    '1205 W. State St. · Discovery Park',
    [-918.0, 602.0],
    [-918.0, 632.0],
  ],
  [
    'Bindley Bioscience Center',
    'Bindley Bioscience Center',
    -814.1,
    636.1,
    [-789.0, 632.0, 0.08],
    '1203 W. State St. · Discovery Park',
    [-794.0, 634.0],
    [-814.1, 636.1],
  ],
  [
    'Burton D. Morgan Center',
    'Morgan Center for Entrepreneurship (MRGN)',
    -768.2,
    533.8,
    [-745.0, 558.0, 0.08],
    '1201 W. State St. · Discovery Park',
    [-752.0, 552.0],
    [-768.2, 542.0],
  ],
  [
    'Discovery Learning Research Center',
    'Hall for Discovery and Learning Research (DLR)',
    -735.4,
    808.0,
    [-735.4, 782.0, 0.08],
    '207 S. Martin Jischke Dr. · Discovery Park',
    [-735.4, 788.0],
    [-735.4, 808.0],
  ],
  [
    'Convergence Center',
    'Convergence Center for Innovation and Collaboration (CONV)',
    -1122.2,
    535.0,
    [-1095.0, 488.0, 0.09],
    '101 Foundry Dr. · Discovery Park District',
    [-1102.0, 496.0],
    [-1122.2, 525.0],
  ],
];

// Shared architectural palette for Discovery Park
const P = {
  brick: '#8b4d3e',
  brickDeep: '#743e32',
  brickWarm: '#9b5947',
  limestone: '#d2c9b6',
  limestoneDark: '#afa694',
  concrete: '#b7b3aa',
  concreteLight: '#cbc8c0',
  concreteDark: '#7a7974',
  slateDark: '#3f4348',
  slateMid: '#565c62',
  silver: '#b9c0c6',
  silverDark: '#879099',
  charcoal: '#2f343b',
  charcoalDeep: '#22262c',
  cedar: '#9b6b42',
  roofDark: '#353a40',
  roofLight: '#adb2b6',
  gold: '#cfb991',
  sunAuburn: '#c44b35',
  sunAuburnDark: '#9e3826',
  sunGold: '#eab93e',
  sunGlow: '#ffd56a',
  bronze: '#69533f',
  bronzeBright: '#a8875a',
  glassWarm: '#e3b264',
  glassCool: '#5b788b',
  glassDark: '#364a58',
  foliage: '#4f6d3c',
  foliageDark: '#3d572e',
};

function makeBatch() {
  const parts = [];
  function add(source, color, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function cyl(rt, rb, h, x, y, z, color, finish = 0, segs = 12) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function sphere(r, x, y, z, color, finish = 0, segs = 12) {
    const g = new T.SphereGeometry(r, segs, Math.max(6, Math.round(segs * 0.75)));
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function strut(a, b, r, color, finish = 0, segs = 6) {
    const va = new T.Vector3(...a);
    const vb = new T.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    if (len < 0.01) return;
    const g = new T.CylinderGeometry(r, r, len, segs)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, dir.normalize()))
      .translate((va.x + vb.x) * 0.5, (va.y + vb.y) * 0.5, (va.z + vb.z) * 0.5);
    add(g, color, finish);
  }
  function extrude(ring, base, height, color, finish = 0) {
    const shape = new T.Shape(ring.map(([px, pz]) => new T.Vector2(px, -pz)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, base, 0);
    add(g, color, finish);
  }
  function quad(a, b, c, d, color, finish = 0) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.computeVertexNormals();
    add(g, color, finish);
  }
  function curvedWall(cx, cz, yBase, radius, thickness, height, a0, a1, segs, color, finish = 4) {
    const da = (a1 - a0) / segs;
    const rMid = radius;
    const segLen = Math.max(0.15, Math.abs(rMid * da) * 1.06);
    for (let i = 0; i < segs; i++) {
      const a = a0 + (i + 0.5) * da;
      const wx = cx + Math.cos(a) * rMid;
      const wz = cz + Math.sin(a) * rMid;
      // Tangent yaw so box width runs along the arc and depth is radial thickness
      const yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
      box(segLen, height, thickness, wx, yBase + height * 0.5, wz, color, finish, yaw);
    }
  }
  function build(material, name, castShadow = true) {
    const geo = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { add, box, cyl, sphere, strut, extrude, quad, curvedWall, build };
}

function makeCanvasPanel(drawFn, cw, ch, w, h, opts = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, cw, ch);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = opts.emissive || opts.transparent
    ? new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: opts.emissive ? tex : null,
        emissive: new T.Color(opts.emissiveColor || '#ffffff'),
        emissiveIntensity: opts.emissiveIntensity ?? 0.25,
        roughness: opts.roughness ?? 0.35,
        metalness: opts.metalness ?? 0.08,
        transparent: !!opts.transparent,
        opacity: opts.opacity ?? 1,
        depthWrite: opts.depthWrite ?? !opts.transparent,
        side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
      })
    : new T.MeshLambertMaterial({
        map: tex,
        side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
      });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  mesh.name = opts.name || 'Discovery Park Panel';
  return { mesh, mat, tex };
}

function drawFriezeSign(text, bg, fg, accent = P.gold) {
  return (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, Math.max(4, h * 0.075));
    ctx.fillRect(0, h - Math.max(4, h * 0.075), w, Math.max(4, h * 0.075));
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.round(h * 0.48);
    ctx.font = `700 ${fontSize}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(text, w / 2, h / 2 + 1, w - 36);
  };
}

function drawPlaque(title, subtitle, detail, bg = '#2b2d30', border = '#cfb991', fg = '#f2ead8') {
  return (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = border;
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText(title, w / 2, h * 0.28, w - 52);
    ctx.fillStyle = fg;
    ctx.font = '600 24px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.54, w - 52);
    ctx.fillStyle = '#c9c2b2';
    ctx.font = '500 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(detail, w / 2, h * 0.77, w - 52);
  };
}

// Sandblasted curved glass panel artwork for McGinley Fountain:
// iconic Purdue landmarks (Bell Tower, PMU, Ross-Ade, Hovde, Mackey, Armstrong) along a Fibonacci spiral.
function drawMcGinleyEtchedGlass(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  // Subtle translucent frosted blue-green laminated glass tint
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(182, 220, 232, 0.34)');
  grad.addColorStop(0.55, 'rgba(202, 234, 242, 0.46)');
  grad.addColorStop(1, 'rgba(154, 205, 222, 0.56)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle etched Fibonacci logarithmic spiral & golden-ratio ticks
  ctx.strokeStyle = 'rgba(246, 250, 255, 0.58)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    const ang = t * Math.PI * 3.1;
    const r = 18 * Math.exp(0.32 * ang);
    const px = w * 0.36 + Math.cos(ang) * r * 1.45;
    const py = h * 0.58 + Math.sin(ang) * r * 0.62;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Sandblasted white frosted silhouettes of iconic Purdue landmarks
  ctx.fillStyle = 'rgba(245, 250, 255, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;

  // 1. Mackey Arena dome (far left)
  ctx.beginPath();
  ctx.ellipse(125, h * 0.78, 86, 44, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(46, h * 0.78, 158, 22);

  // 2. Ross-Ade Stadium tiers
  ctx.beginPath();
  ctx.moveTo(232, h * 0.84);
  ctx.lineTo(256, h * 0.54);
  ctx.lineTo(352, h * 0.54);
  ctx.lineTo(376, h * 0.84);
  ctx.closePath();
  ctx.fill();

  // 3. Purdue Bell Tower (center-left hero spire)
  ctx.fillRect(442, h * 0.24, 34, h * 0.62);
  ctx.beginPath();
  ctx.moveTo(436, h * 0.24);
  ctx.lineTo(459, h * 0.08);
  ctx.lineTo(482, h * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.clearRect(450, h * 0.30, 18, 26);

  // 4. Purdue Memorial Union gabled facade
  ctx.fillRect(528, h * 0.48, 146, h * 0.38);
  for (const gx of [555, 601, 646]) {
    ctx.beginPath();
    ctx.moveTo(gx - 22, h * 0.48);
    ctx.lineTo(gx, h * 0.28);
    ctx.lineTo(gx + 22, h * 0.48);
    ctx.closePath();
    ctx.fill();
  }

  // 5. Hovde Hall central portico & tower
  ctx.fillRect(712, h * 0.50, 128, h * 0.36);
  ctx.fillRect(756, h * 0.34, 40, h * 0.16);

  // 6. Neil Armstrong Hall + rocket arc (far right)
  ctx.fillRect(872, h * 0.54, 114, h * 0.32);
  ctx.beginPath();
  ctx.arc(926, h * 0.54, 46, Math.PI, 0);
  ctx.stroke();

  // Soft horizontal water-cascade shimmer lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  for (let x = 28; x < w; x += 42) {
    ctx.fillRect(x, 0, 2, h);
  }
  // Etched bottom inscription
  ctx.fillStyle = 'rgba(252, 252, 255, 0.88)';
  ctx.textAlign = 'center';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('J. TIMOTHY McGINLEY PLAZA  ·  PURDUE UNIVERSITY DISCOVERY PARK', w / 2, h - 24);
}

// ============================================================================
// 1. VOSS MODEL ("VISITING OUR SOLAR SYSTEM") MONUMENT & FIBONACCI SPIRAL
// ============================================================================
function buildVossModel(scene, world, material, glowMaterials) {
  const group = new T.Group();
  group.name = 'VOSS Model (Visiting Our Solar System)';
  const m = makeBatch();
  const sx = VOSS_CENTER.x;
  const sz = VOSS_CENTER.z;
  const sunY = world.ground(sx, sz) + 0.295;

  // --- Dark charcoal circular Sun Plaza (r = 9.4m) w/ beveled limestone curb ---
  m.cyl(9.65, 9.8, 0.55, sx, sunY - 0.25, sz, P.limestone, 3, 32);
  m.cyl(9.18, 9.25, 0.56, sx, sunY - 0.24, sz, P.slateDark, 4, 32);
  // Subtle golden brass compass ring inlaid in the Sun Plaza
  m.cyl(7.15, 7.18, 0.57, sx, sunY - 0.238, sz, P.gold, 3, 28);
  m.cyl(6.92, 6.95, 0.575, sx, sunY - 0.236, sz, P.slateDark, 4, 28);

  // --- Iconic 45-ft (r = 6.85m, h = 9.4m) Auburn-Red & Gold Open Steel-Ribbed Sun Sculpture ---
  const sunR = 6.85;
  const sunH = 9.3;
  const ribs = 12;
  const levels = [0.04, 0.25, 0.52, 0.78, 0.96];
  const ringRadii = [sunR, sunR * 0.92, sunR * 0.74, sunR * 0.47, 1.55];
  const ringY = levels.map((t) => sunY + 0.12 + t * sunH);

  // 12 Auburn-red outer meridian arched steel ribs
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    // Concrete anchor pier at each rib foot
    m.box(0.55, 0.42, 0.55, sx + ca * sunR, sunY + 0.20, sz + sa * sunR, P.concrete, 4, -a);
    for (let k = 0; k < levels.length - 1; k++) {
      const p0 = [sx + ca * ringRadii[k], ringY[k], sz + sa * ringRadii[k]];
      const p1 = [sx + ca * ringRadii[k + 1], ringY[k + 1], sz + sa * ringRadii[k + 1]];
      m.strut(p0, p1, 0.145, P.sunAuburn, 0, 6);
    }
    // Diagonal solar-flare brace between alternating rings for rich architectural silhouette
    const aNext = ((i + 1) / ribs) * Math.PI * 2;
    m.strut(
      [sx + ca * ringRadii[1], ringY[1], sz + sa * ringRadii[1]],
      [sx + Math.cos(aNext) * ringRadii[2], ringY[2], sz + Math.sin(aNext) * ringRadii[2]],
      0.08,
      P.sunAuburnDark,
      0,
      5
    );
  }
  // 4 horizontal concentric auburn-red compression rings (base, lower, mid, crown oculus)
  for (let k = 1; k < levels.length; k++) {
    const r = ringRadii[k];
    const y = ringY[k];
    for (let i = 0; i < ribs; i++) {
      const a0 = (i / ribs) * Math.PI * 2;
      const a1 = ((i + 1) / ribs) * Math.PI * 2;
      m.strut(
        [sx + Math.cos(a0) * r, y, sz + Math.sin(a0) * r],
        [sx + Math.cos(a1) * r, y, sz + Math.sin(a1) * r],
        k === levels.length - 1 ? 0.13 : 0.11,
        k === levels.length - 1 ? P.sunGold : P.sunAuburn,
        0,
        6
      );
    }
  }
  // 12 radiant golden-yellow inner spoke arches converging on the central solar core
  const coreY = sunY + 4.85;
  for (let i = 0; i < ribs; i++) {
    const a = ((i + 0.5) / ribs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    // Lower golden spoke from inner base anchor to core
    m.strut([sx + ca * 5.2, sunY + 0.25, sz + sa * 5.2], [sx + ca * 3.2, sunY + 3.1, sz + sa * 3.2], 0.10, P.sunGold, 0, 5);
    m.strut([sx + ca * 3.2, sunY + 3.1, sz + sa * 3.2], [sx, coreY, sz], 0.095, P.sunGold, 0, 5);
    // Upper golden crown spoke from core up to oculus ring
    m.strut([sx, coreY, sz], [sx + ca * 1.55, ringY[4], sz + sa * 1.55], 0.085, P.sunGold, 0, 5);
  }
  // Central architectural bronze/steel column supporting the inner core
  m.cyl(0.28, 0.42, 4.65, sx, sunY + 2.35, sz, P.sunAuburnDark, 0, 10);
  m.cyl(1.25, 1.38, 0.22, sx, sunY + 0.14, sz, P.limestone, 3, 16);

  // Glowing golden solar core sphere (separate emissive mesh for dramatic dusk/night radiance)
  const coreMat = new T.MeshStandardMaterial({
    color: new T.Color('#f2bd41'),
    emissive: new T.Color('#ffaa2b'),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.45,
  });
  const coreMesh = new T.Mesh(new T.SphereGeometry(1.12, 16, 12), coreMat);
  coreMesh.position.set(sx, coreY, sz);
  coreMesh.name = 'VOSS Solar Core';
  coreMesh.matrixAutoUpdate = false;
  coreMesh.updateMatrix();
  group.add(coreMesh);
  glowMaterials.push({ mat: coreMat, day: 0.22, night: 1.45 });

  // --- 4 Inner Terrestrial Planet Pedestals around the Sun Plaza perimeter ---
  const innerPlanets = [
    { name: 'Mercury', ang: -0.92, dist: 7.9, r: 0.11, color: '#9c958c' },
    { name: 'Venus', ang: -0.25, dist: 8.2, r: 0.16, color: '#d8b97c' },
    { name: 'Earth', ang: 0.48, dist: 8.4, r: 0.17, color: '#3b7bb8' },
    { name: 'Mars', ang: 1.25, dist: 8.6, r: 0.13, color: '#c45b3e' },
  ];
  for (const ip of innerPlanets) {
    const px = sx + Math.cos(ip.ang) * ip.dist;
    const pz = sz + Math.sin(ip.ang) * ip.dist;
    const py = world.ground(px, pz) + 0.295;
    m.cyl(0.26, 0.34, 1.08, px, py + 0.54, pz, P.concreteDark, 4, 8);
    m.cyl(0.32, 0.32, 0.08, px, py + 1.11, pz, P.bronze, 0, 8);
    m.sphere(ip.r, px, py + 1.18 + ip.r, pz, ip.color, 0, 10);
  }

  // --- 6 Terrain-Hugging Concentric Concrete Orbital Arcs across the Discovery Park Lawn ---
  const orbitRadii = [11.4, 16.5, 23.8, 31.8, 45.2, 68.5];
  const halfW = 0.24;
  for (const rad of orbitRadii) {
    const segs = Math.max(24, Math.min(112, Math.round((2 * Math.PI * rad) / 2.4)));
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const mx = sx + Math.cos(am) * rad;
      const mz = sz + Math.sin(am) * rad;
      // Clip strictly to the VOSS green lawn bounds (clear of DLR, PUPD, Gates Rd, Jischke Dr)
      if (mx < -788.5 || mx > -691.0 || mz < 737.0 || mz > 795.5) continue;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const ax = sx + c0 * (rad - halfW), az = sz + s0 * (rad - halfW);
      const bx = sx + c0 * (rad + halfW), bz = sz + s0 * (rad + halfW);
      const cx = sx + c1 * (rad + halfW), cz = sz + s1 * (rad + halfW);
      const dx = sx + c1 * (rad - halfW), dz = sz + s1 * (rad - halfW);
      const ya = world.ground(ax, az) + 0.295;
      const yb = world.ground(bx, bz) + 0.295;
      const yc = world.ground(cx, cz) + 0.295;
      const yd = world.ground(dx, dz) + 0.295;
      m.quad([ax, ya, az], [dx, yd, dz], [cx, yc, cz], [bx, yb, bz], P.concreteLight, 4);
    }
  }

  // --- 4 Outer Giant Planet Plazas (exact coordinates from 2025 leaf-off aerial) ---
  const outerPlazas = [
    { name: 'Jupiter', x: -773.8, z: 756.2, padR: 2.65, planetR: 0.56, color: '#c98856', ring: false },
    { name: 'Saturn', x: -779.0, z: 770.2, padR: 2.65, planetR: 0.46, color: '#d7be7d', ring: true, tilt: 0.46 },
    { name: 'Uranus', x: -760.0, z: 785.8, padR: 2.50, planetR: 0.34, color: '#8ac9d1', ring: true, tilt: 1.38 },
    { name: 'Neptune', x: -728.5, z: 784.6, padR: 2.50, planetR: 0.34, color: '#4571bd', ring: false },
  ];
  for (const op of outerPlazas) {
    const py = world.ground(op.x, op.z) + 0.295;
    const angFromSun = Math.atan2(op.z - sz, op.x - sx);
    // Dark circular granite/slate planet pad + limestone trim
    m.cyl(op.padR + 0.22, op.padR + 0.30, 0.52, op.x, py - 0.23, op.z, P.limestone, 3, 20);
    m.cyl(op.padR, op.padR + 0.04, 0.54, op.x, py - 0.22, op.z, P.slateDark, 4, 20);
    // Curved 6-ft (1.85m) architectural concrete orbital wall wrapping the outer side of the pad
    m.curvedWall(op.x, op.z, py + 0.02, op.padR - 0.25, 0.34, 1.86, angFromSun - 0.92, angFromSun + 0.92, 6, P.concrete, 4);
    m.curvedWall(op.x, op.z, py + 1.88, op.padR - 0.25, 0.42, 0.12, angFromSun - 0.94, angFromSun + 0.94, 6, P.limestone, 3);
    // Sculpted marble/bronze planet sphere mounted on steel pedestal facing the Sun
    const pOffX = op.x + Math.cos(angFromSun) * (op.padR - 0.92);
    const pOffZ = op.z + Math.sin(angFromSun) * (op.padR - 0.92);
    m.cyl(0.16, 0.24, 1.15, pOffX, py + 0.58, pOffZ, P.bronze, 0, 8);
    m.sphere(op.planetR, pOffX, py + 1.18 + op.planetR * 0.72, pOffZ, op.color, 0, 12);
    if (op.ring) {
      const ringGeo = new T.TorusGeometry(op.planetR * 1.78, op.planetR * 0.16, 5, 18)
        .rotateX(Math.PI * 0.5 - op.tilt)
        .rotateY(angFromSun)
        .translate(pOffX, py + 1.18 + op.planetR * 0.72, pOffZ);
      m.add(ringGeo, P.gold, 0);
    }
  }

  // --- Kuiper Belt / Pluto & Janice Voss Entry Plaza off Martin Jischke Dr (-693.3, 763.8) ---
  const ex = -693.3, ez = 763.8;
  const ey = world.ground(ex, ez) + 0.295;
  m.cyl(4.85, 5.0, 0.56, ex, ey - 0.25, ez, P.limestone, 3, 24);
  m.cyl(4.52, 4.58, 0.57, ex, ey - 0.24, ez, P.concrete, 4, 24);
  m.cyl(2.15, 2.18, 0.58, ex, ey - 0.235, ez, P.slateDark, 4, 20);
  // Twin curved limestone seating walls framing the entry plaza
  m.curvedWall(ex, ez, ey + 0.02, 4.35, 0.52, 0.52, 0.38, 1.38, 5, P.limestone, 3);
  m.curvedWall(ex, ez, ey + 0.02, 4.35, 0.52, 0.52, -1.38, -0.38, 5, P.limestone, 3);
  // Architectural dedication monument plinth on the north-west edge of the entry plaza
  const mx = ex - 2.6, mz = ez - 2.3;
  const my = world.ground(mx, mz) + 0.295;
  m.box(2.35, 0.24, 0.72, mx, my + 0.12, mz, P.limestone, 3, 0.65);
  m.box(2.15, 1.48, 0.46, mx, my + 0.96, mz, P.charcoal, 0, 0.65);
  m.box(2.26, 0.12, 0.56, mx, my + 1.74, mz, P.gold, 3, 0.65);
  // 4 matte-black fluted dusk bollards around the entry plaza
  for (const ba of [0.22, 1.56, -0.22, -1.56]) {
    const bx = ex + Math.cos(ba) * 4.55;
    const bz = ez + Math.sin(ba) * 4.55;
    const by = world.ground(bx, bz) + 0.295;
    m.cyl(0.09, 0.11, 0.95, bx, by + 0.48, bz, P.charcoalDeep, 0, 7);
    m.cyl(0.085, 0.085, 0.14, bx, by + 0.88, bz, P.glassWarm, 5, 7);
  }

  group.add(m.build(material, 'VOSS Model Structure', true));

  // Crisp dedication plaque on the Kuiper Belt / Janice Voss Entry Monument
  const plaque = makeCanvasPanel(
    drawPlaque(
      'THE VOSS MODEL',
      'VISITING OUR SOLAR SYSTEM  ·  FIBONACCI SPIRAL',
      'Dedicated to Astronaut Dr. Janice Voss (AAE ’75)  ·  1 ft = 5.4M miles'
    ),
    640,
    240,
    1.95,
    0.76,
    { name: 'VOSS Dedication Plaque', emissive: true, emissiveIntensity: 0.12 }
  );
  if (plaque) {
    plaque.mesh.position.set(mx + Math.sin(0.65) * 0.25, my + 1.05, mz + Math.cos(0.65) * 0.25);
    plaque.mesh.rotation.y = 0.65;
    plaque.mesh.matrixAutoUpdate = false;
    plaque.mesh.updateMatrix();
    group.add(plaque.mesh);
    glowMaterials.push({ mat: plaque.mat, day: 0.08, night: 0.42 });
  }

  scene.add(group);
  return { group, x: -750.0, z: 765.0, radius: 520 };
}

// ============================================================================
// 2. J. TIMOTHY McGINLEY PLAZA & FOUNTAIN + NORTH/SOUTH DISCOVERY PARK GATEWAYS
// ============================================================================
function buildMcGinleyAndGateways(scene, world, material, glowMaterials, animated) {
  const group = new T.Group();
  group.name = 'McGinley Plaza & Discovery Park Gateways';
  const m = makeBatch();

  const fx = MCGINLEY_CENTER.x;
  const fz = MCGINLEY_CENTER.z;
  const fy = world.ground(fx, fz) + 0.295;
  const fYaw = 0.085; // matches aerial alignment SW of Burton D. Morgan

  // --- Upper Red-Brick Dining Terrace (-795..-779, z: 556..569.5) ---
  const terraceRing = [
    [-780.2, 556.8], [-779.0, 569.2], [-795.4, 569.6], [-795.2, 564.0],
    [-791.8, 559.4], [-786.2, 556.6],
  ];
  const ty = world.ground(-786.8, 563.5) + 0.29;
  m.extrude(terraceRing, ty - 0.55, 0.57, P.brickWarm, 1);
  // Curved Indiana-limestone retaining/seat wall along the NW fan edge of the dining terrace
  m.curvedWall(-784.5, 569.5, ty + 0.02, 12.6, 0.54, 0.58, Math.PI + 0.14, Math.PI + 1.48, 8, P.limestone, 3);
  // 5 outdoor cafe tables with chairs (exact 3+2 grid visible in 2025 aerial)
  const tables = [
    [-789.8, 562.2], [-786.2, 561.9], [-782.6, 562.4],
    [-788.6, 566.0], [-783.8, 566.2],
  ];
  for (const [tx, tz] of tables) {
    const tgy = world.ground(tx, tz) + 0.31;
    m.cyl(0.56, 0.56, 0.055, tx, tgy + 0.74, tz, P.silver, 0, 10);
    m.cyl(0.055, 0.075, 0.74, tx, tgy + 0.37, tz, P.charcoal, 0, 6);
    m.cyl(0.28, 0.30, 0.04, tx, tgy + 0.02, tz, P.charcoal, 0, 8);
    for (let ci = 0; ci < 3; ci++) {
      const ca = ci * ((Math.PI * 2) / 3) + 0.35;
      const cx = tx + Math.cos(ca) * 0.74;
      const cz = tz + Math.sin(ca) * 0.74;
      m.box(0.42, 0.05, 0.40, cx, tgy + 0.45, cz, P.charcoal, 0, -ca);
      m.box(0.05, 0.42, 0.38, cx + Math.cos(ca) * 0.19, tgy + 0.65, cz + Math.sin(ca) * 0.19, P.charcoal, 0, -ca);
      m.cyl(0.03, 0.03, 0.44, cx, tgy + 0.22, cz, P.charcoalDeep, 0, 5);
    }
  }

  // --- McGinley Fibonacci Fountain Basin & Stainless Armature (12.0m x 2.8m) ---
  m.box(12.3, 0.68, 3.05, fx, fy + 0.14, fz, P.limestone, 3, fYaw);
  m.box(11.6, 0.46, 2.38, fx, fy + 0.34, fz, P.slateDark, 4, fYaw);
  // Fibonacci-proportioned stepped granite weir blocks along the cascade base
  const fibSteps = [-4.4, -2.9, -1.6, -0.5, 0.6, 1.8, 3.2, 4.5];
  const cf = Math.cos(fYaw), sf = Math.sin(fYaw);
  for (let i = 0; i < fibSteps.length; i++) {
    const s = fibSteps[i];
    const sh = 0.56 + (i % 3) * 0.12;
    m.box(0.95, sh, 0.65, fx + s * cf, fy + 0.32 + sh * 0.5, fz - s * sf, P.limestoneDark, 3, fYaw);
  }
  // Brushed stainless steel structural posts & top tension bar holding the 5 curved etched glass panels
  for (let i = -2; i <= 3; i++) {
    const s = i * 2.05 - 0.95;
    m.cyl(0.065, 0.075, 2.75, fx + s * cf, fy + 1.65, fz - s * sf, P.silver, 0, 7);
  }
  m.box(10.6, 0.08, 0.12, fx, fy + 3.02, fz, P.silver, 0, fYaw);

  // --- Lower Circular Fibonacci Medallion Courtyard (-785.5, 581.5, r = 5.6m) ---
  const lx = -785.5, lz = 581.5;
  const ly = world.ground(lx, lz) + 0.292;
  m.cyl(5.65, 5.75, 0.54, lx, ly - 0.24, lz, P.limestone, 3, 28);
  m.cyl(5.32, 5.38, 0.55, lx, ly - 0.235, lz, P.concreteLight, 4, 28);
  m.cyl(2.65, 2.68, 0.56, lx, ly - 0.23, lz, P.slateDark, 4, 24);
  m.cyl(1.45, 1.48, 0.565, lx, ly - 0.228, lz, P.concreteLight, 4, 20);
  // Curved Indiana-limestone seat wall hugging the SE rim of the lower plaza
  m.curvedWall(lx, lz, ly + 0.02, 5.15, 0.55, 0.56, 0.22, 1.55, 6, P.limestone, 3);
  // 4 warm dusk bollards around McGinley Plaza
  for (const [bx, bz] of [[-791.2, 577.8], [-779.6, 577.8], [-789.8, 585.8], [-781.2, 585.8]]) {
    const by = world.ground(bx, bz) + 0.295;
    m.cyl(0.085, 0.10, 0.92, bx, by + 0.46, bz, P.charcoalDeep, 0, 7);
    m.cyl(0.08, 0.08, 0.14, bx, by + 0.85, bz, P.glassWarm, 5, 7);
  }

  // --- North Discovery Park Gateway Monument Sign (Mitch Daniels & Martin Jischke corner) ---
  const nx = -734.5, nz = 516.5;
  const ny = world.ground(nx, nz) + 0.29;
  const nYaw = 0.62;
  m.box(7.8, 0.45, 2.1, nx, ny + 0.20, nz, P.limestone, 3, nYaw);
  m.box(7.0, 1.85, 0.78, nx, ny + 1.32, nz, P.brick, 1, nYaw);
  m.box(7.3, 0.24, 0.96, nx, ny + 2.34, nz, P.limestone, 3, nYaw);
  // Flanking brick end piers
  for (const side of [-3.4, 3.4]) {
    m.box(0.95, 2.35, 1.05, nx + side * Math.cos(nYaw), ny + 1.38, nz - side * Math.sin(nYaw), P.brickDeep, 1, nYaw);
    m.box(1.10, 0.22, 1.18, nx + side * Math.cos(nYaw), ny + 2.62, nz - side * Math.sin(nYaw), P.limestone, 3, nYaw);
  }
  // Low ornamental boxwood plantings flanking the gateway monument
  for (let s = -2.8; s <= 2.8; s += 1.4) {
    const px = nx + s * Math.cos(nYaw) + Math.sin(nYaw) * 0.92;
    const pz = nz - s * Math.sin(nYaw) + Math.cos(nYaw) * 0.92;
    m.sphere(0.46, px, ny + 0.42, pz, P.foliage, 0, 8);
  }

  // --- South Discovery Park Gateway Circular Brick Plaza (south of DLR near Harrison Roundabout) ---
  const gx = -722.0, gz = 853.0;
  const gy = world.ground(gx, gz) + 0.292;
  m.cyl(6.2, 6.35, 0.56, gx, gy - 0.25, gz, P.limestone, 3, 24);
  m.cyl(5.8, 5.88, 0.57, gx, gy - 0.24, gz, P.brickWarm, 1, 24);
  m.cyl(2.4, 2.45, 0.58, gx, gy - 0.235, gz, P.limestone, 3, 18);
  m.curvedWall(gx, gz, gy + 0.02, 5.55, 0.56, 0.54, -2.5, -0.65, 6, P.limestone, 3);
  m.curvedWall(gx, gz, gy + 0.02, 5.55, 0.56, 0.54, 0.65, 2.5, 6, P.limestone, 3);
  // Sleek limestone & charcoal monolith at South Gateway
  m.box(3.8, 2.25, 0.58, gx, gy + 1.14, gz - 4.1, P.charcoal, 0, 0.12);
  m.box(4.0, 0.20, 0.72, gx, gy + 2.34, gz - 4.1, P.limestone, 3, 0.12);

  group.add(m.build(material, 'McGinley Plaza & Gateways Structure', true));

  // --- Animated McGinley Fountain Water Basin & Color-Shifting Etched Glass Wall ---
  const waterMat = new T.MeshStandardMaterial({
    color: new T.Color('#2c6b7e'),
    emissive: new T.Color('#2a5a7a'),
    emissiveIntensity: 0.14,
    roughness: 0.12,
    metalness: 0.35,
  });
  const waterPool = new T.Mesh(new T.PlaneGeometry(11.3, 2.22), waterMat);
  waterPool.rotation.order = 'YXZ';
  waterPool.rotation.y = fYaw;
  waterPool.rotation.x = -Math.PI * 0.5;
  waterPool.position.set(fx, fy + 0.62, fz);
  waterPool.name = 'McGinley Fountain Water';
  waterPool.matrixAutoUpdate = false;
  waterPool.updateMatrix();
  group.add(waterPool);

  const glassPanel = makeCanvasPanel(drawMcGinleyEtchedGlass, 1024, 384, 10.4, 2.32, {
    name: 'McGinley Etched Glass Wall',
    transparent: true,
    opacity: 0.88,
    emissive: true,
    emissiveColor: '#e9c87a',
    emissiveIntensity: 0.14,
    roughness: 0.12,
    metalness: 0.18,
    doubleSide: true,
  });
  if (glassPanel) {
    glassPanel.mesh.position.set(fx, fy + 1.84, fz);
    glassPanel.mesh.rotation.y = fYaw;
    glassPanel.mesh.matrixAutoUpdate = false;
    glassPanel.mesh.updateMatrix();
    group.add(glassPanel.mesh);
    animated.push({ glassMat: glassPanel.mat, waterMat });
  }

  // North & South Gateway Signage Panels
  const northSign = makeCanvasPanel(
    drawFriezeSign('PURDUE  ·  DISCOVERY PARK', '#23262c', '#f3ead6', P.gold),
    768,
    192,
    5.8,
    1.18,
    { name: 'Discovery Park North Sign', emissive: true, emissiveIntensity: 0.14 }
  );
  if (northSign) {
    northSign.mesh.position.set(nx + Math.sin(nYaw) * 0.42, ny + 1.35, nz + Math.cos(nYaw) * 0.42);
    northSign.mesh.rotation.y = nYaw;
    northSign.mesh.matrixAutoUpdate = false;
    northSign.mesh.updateMatrix();
    group.add(northSign.mesh);
    glowMaterials.push({ mat: northSign.mat, day: 0.08, night: 0.48 });
  }

  const southSign = makeCanvasPanel(
    drawFriezeSign('DISCOVERY PARK DISTRICT', '#23262c', '#f3ead6', P.gold),
    768,
    192,
    3.4,
    0.88,
    { name: 'Discovery Park South Sign', emissive: true, emissiveIntensity: 0.14 }
  );
  if (southSign) {
    southSign.mesh.position.set(gx + Math.sin(0.12) * 0.32, gy + 1.25, gz - 4.1 + Math.cos(0.12) * 0.32);
    southSign.mesh.rotation.y = 0.12;
    southSign.mesh.matrixAutoUpdate = false;
    southSign.mesh.updateMatrix();
    group.add(southSign.mesh);
    glowMaterials.push({ mat: southSign.mat, day: 0.08, night: 0.48 });
  }

  scene.add(group);
  return { group, x: -775.0, z: 620.0, radius: 520 };
}

// ============================================================================
// 3. BIRCK NANOTECHNOLOGY CENTER (159752221) & BINDLEY BIOSCIENCE CENTER (159752220)
// ============================================================================
function buildBirckAndBindley(scene, world, material, glowMaterials) {
  const birck = world.buildings.find((b) => b.id === BIRCK_ID);
  const bindley = world.buildings.find((b) => b.id === BINDLEY_ID);
  if (!birck && !bindley) return null;

  const group = new T.Group();
  group.name = 'Birck & Bindley Research Complex';
  const m = makeBatch();

  // --- BIRCK NANOTECHNOLOGY CENTER ---
  if (birck) {
    const y = birck.y;
    // Vertically stacked plinth -> silver/charcoal architectural metal envelope -> dark coping (zero Z-fighting)
    m.extrude(birck.ring, y - 1.5, 3.1, P.limestoneDark, 3);
    m.extrude(birck.ring, y + 1.6, 15.8, P.silver, 0);
    m.extrude(birck.ring, y + 17.4, 0.85, P.charcoal, 2);

    // Signature curved north glass atrium curtain wall + vertical silver fins
    for (let i = -4; i <= 4; i++) {
      const x = -918.0 + i * 5.2;
      const curveZ = 606.2 + (i * i) * 0.24;
      m.box(4.4, 13.8, 0.42, x, y + 9.2, curveZ, P.glassCool, 6);
      m.box(0.42, 15.6, 0.88, x + 2.5, y + 9.5, curveZ - 0.18, P.silverDark, 0);
    }
    // Horizontal aluminum sunshade blades across the curved north atrium
    for (const sy of [5.4, 9.6, 13.8]) {
      m.box(44.0, 0.24, 1.05, -918.0, y + sy, 607.0, P.silverDark, 0);
    }
    // Cantilevered north curved-metal entrance canopy
    m.box(22.0, 0.45, 5.2, -918.0, y + 4.5, 603.4, P.charcoal, 0);
    m.box(22.4, 0.16, 5.4, -918.0, y + 4.78, 603.4, P.silver, 0);
    for (const px of [-926.5, -909.5]) {
      m.cyl(0.20, 0.22, 4.4, px, y + 2.2, 601.4, P.silverDark, 0, 8);
    }

    // Twin symmetrical angled cantilevered north lab wings (dark roof + continuous glazing bands)
    for (const [wx, yaw] of [[-951.5, 0.12], [-884.5, -0.12]]) {
      m.box(30.5, 1.4, 19.5, wx, y + 18.6, 628.0, P.roofDark, 2, yaw);
      m.box(31.2, 0.35, 20.2, wx, y + 19.4, 628.0, P.silver, 0, yaw);
      m.box(28.0, 11.2, 0.45, wx, y + 9.8, 613.2, P.glassWarm, 5, yaw);
    }

    // Central arched barrel-vault glass skylight bridging north atrium to south Scifres Cleanroom
    const archGeo = new T.CylinderGeometry(5.4, 5.4, 28.0, 12, 1, false, 0, Math.PI)
      .rotateZ(Math.PI * 0.5)
      .scale(1, 0.58, 1)
      .translate(-918.0, y + 17.8, 658.0);
    m.add(archGeo, P.glassCool, 6);
    for (let ax = -931; ax <= -905; ax += 6.5) {
      m.box(0.32, 3.2, 10.9, ax, y + 19.3, 658.0, P.silverDark, 0);
    }

    // South Scifres Nanofabrication Cleanroom mechanical penthouses & stainless lab exhaust stacks
    m.box(74.0, 2.2, 30.0, -916.0, y + 18.9, 681.0, P.roofDark, 2);
    m.box(46.0, 2.6, 8.5, -916.0, y + 20.8, 682.0, P.silverDark, 0);
    for (const ex of [-935, -922, -909, -896]) {
      m.cyl(0.65, 0.72, 4.4, ex, y + 22.8, 682.0, P.silver, 0, 8);
    }
    // South & side ribbon glazing
    for (let gx = -952; gx <= -880; gx += 12) {
      m.box(8.8, 5.8, 0.38, gx, y + 11.2, 701.2, P.glassCool, 6);
    }

    const bSign = makeCanvasPanel(
      drawFriezeSign('BIRCK NANOTECHNOLOGY CENTER', '#23282e', '#f0f3f7', P.gold),
      896,
      112,
      24.0,
      1.65,
      { name: 'Birck Nanotechnology Sign', emissive: true, emissiveIntensity: 0.12 }
    );
    if (bSign) {
      bSign.mesh.position.set(-918.0, y + 16.5, 605.3);
      bSign.mesh.rotation.y = Math.PI;
      bSign.mesh.matrixAutoUpdate = false;
      bSign.mesh.updateMatrix();
      group.add(bSign.mesh);
      glowMaterials.push({ mat: bSign.mat, day: 0.08, night: 0.45 });
    }
  }

  // --- BINDLEY BIOSCIENCE CENTER ---
  if (bindley) {
    const y = bindley.y;
    m.extrude(bindley.ring, y - 1.5, 3.0, P.limestone, 3);
    m.extrude(bindley.ring, y + 1.5, 14.8, P.brick, 1);
    m.extrude(bindley.ring, y + 16.3, 0.85, P.silver, 0);

    // East curtain-wall lab bays facing Discovery Park central green (x ≈ -799.5)
    for (let gz = 606; gz <= 682; gz += 11.0) {
      m.box(0.42, 11.8, 7.6, -799.6, y + 9.2, gz, P.glassWarm, 5);
      m.box(0.85, 13.8, 0.65, -799.3, y + 9.4, gz - 5.4, P.limestone, 3);
    }
    // Signature NE circular rooftop glass skylight drum (-807, 606) visible in aerial
    m.cyl(4.2, 4.4, 2.3, -807.0, y + 17.9, 606.2, P.charcoal, 0, 14);
    m.cyl(3.8, 3.8, 0.45, -807.0, y + 19.2, 606.2, P.glassCool, 6, 14);
    // South light-roof Bioscience addition cladding & mechanical penthouse
    m.box(24.0, 2.8, 22.0, -819.5, y + 18.2, 675.0, P.roofLight, 0);
    m.box(16.0, 2.4, 14.0, -819.5, y + 19.9, 675.0, P.silverDark, 0);
    // North dark-roof mechanical screen
    m.box(22.0, 2.2, 26.0, -818.0, y + 18.0, 631.0, P.charcoal, 0);

    const biSign = makeCanvasPanel(
      drawFriezeSign('BINDLEY BIOSCIENCE CENTER', '#25292e', '#f2ead8', P.gold),
      896,
      112,
      21.0,
      1.55,
      { name: 'Bindley Bioscience Sign', emissive: true, emissiveIntensity: 0.12 }
    );
    if (biSign) {
      biSign.mesh.position.set(-799.1, y + 15.6, 628.0);
      biSign.mesh.rotation.y = Math.PI * 0.5;
      biSign.mesh.matrixAutoUpdate = false;
      biSign.mesh.updateMatrix();
      group.add(biSign.mesh);
      glowMaterials.push({ mat: biSign.mat, day: 0.08, night: 0.45 });
    }
  }

  group.add(m.build(material, 'Birck & Bindley Structure', true));
  scene.add(group);
  return { group, x: -885.0, z: 645.0, radius: 560 };
}

// ============================================================================
// 4. MORGAN CENTER (159752229), MANN HALL (159752223), DLR (283274992), FLEX LAB (693624339)
// ============================================================================
function buildDiscoveryCoreBuildings(scene, world, material, glowMaterials) {
  const morgan = world.buildings.find((b) => b.id === MORGAN_ID);
  const mann = world.buildings.find((b) => b.id === MANN_ID);
  const dlr = world.buildings.find((b) => b.id === DLR_ID);
  const flex = world.buildings.find((b) => b.id === FLEX_ID);
  if (!morgan && !mann && !dlr && !flex) return null;

  const group = new T.Group();
  group.name = 'Discovery Park Core Research Halls';
  const m = makeBatch();

  // --- BURTON D. MORGAN CENTER FOR ENTREPRENEURSHIP (159752229) ---
  if (morgan) {
    const y = morgan.y;
    m.extrude(morgan.ring, y - 1.5, 2.8, P.limestone, 3);
    m.extrude(morgan.ring, y + 1.3, 12.2, P.brick, 1);
    m.extrude(morgan.ring, y + 13.5, 0.85, P.silver, 0);
    // West silver-aluminum & glass facade facing McGinley Plaza
    for (let gz = 515; gz <= 558; gz += 9.5) {
      m.box(0.42, 9.6, 6.8, -778.6, y + 7.6, gz, P.glassWarm, 5);
      m.box(0.42, 9.6, 6.8, -756.2, y + 7.6, gz, P.glassCool, 6, -0.12);
    }
    // Signature glowing tall glass entrance lantern/monitor beacon on SW corner overlooking McGinley Plaza
    m.box(16.5, 3.6, 11.2, -768.2, y + 15.8, 557.5, P.glassWarm, 5, -0.12);
    m.box(17.4, 0.45, 12.2, -768.2, y + 17.8, 557.5, P.silver, 0, -0.12);
    for (const lx of [-775.5, -770.6, -765.8, -761.0]) {
      m.box(0.28, 3.8, 11.5, lx, y + 15.8, 557.5, P.silverDark, 0, -0.12);
    }
    // East entrance canopy
    m.box(4.8, 0.36, 10.5, -752.4, y + 4.1, 556.0, P.silver, 0, -0.12);

    const mSign = makeCanvasPanel(
      drawFriezeSign('BURTON D. MORGAN CENTER', '#25282e', '#f2ead8', P.gold),
      768,
      112,
      18.0,
      1.35,
      { name: 'Morgan Center Sign', emissive: true, emissiveIntensity: 0.12 }
    );
    if (mSign) {
      mSign.mesh.position.set(-767.0, y + 12.9, 565.3);
      mSign.mesh.rotation.y = 0.12;
      mSign.mesh.matrixAutoUpdate = false;
      mSign.mesh.updateMatrix();
      group.add(mSign.mesh);
      glowMaterials.push({ mat: mSign.mat, day: 0.08, night: 0.45 });
    }
  }

  // --- GERALD D. & EDNA E. MANN HALL (159752223) ---
  if (mann) {
    const y = mann.y;
    m.extrude(mann.ring, y - 1.5, 2.9, P.limestone, 3);
    m.extrude(mann.ring, y + 1.4, 13.2, P.brickWarm, 1);
    m.extrude(mann.ring, y + 14.6, 0.85, P.silver, 0);
    // Signature NW elliptical standing-seam silver rooftop drum rotunda (-756.5, 600.2) visible in aerial
    const ovalDrum = new T.CylinderGeometry(5.6, 5.6, 3.4, 18)
      .scale(1.36, 1, 0.96)
      .translate(-756.2, y + 16.9, 600.2);
    m.add(ovalDrum, P.silver, 0);
    const ovalCap = new T.CylinderGeometry(5.8, 5.8, 0.38, 18)
      .scale(1.36, 1, 0.96)
      .translate(-756.2, y + 18.7, 600.2);
    m.add(ovalCap, P.silverDark, 2);
    // West & East rhythmic ribbon windows + horizontal aluminum sunshades
    for (let gz = 598; gz <= 642; gz += 11.0) {
      m.box(0.40, 10.6, 8.2, -768.2 + (gz - 598) * 0.11, y + 8.4, gz, P.glassWarm, 5, 0.11);
      m.box(0.40, 10.6, 8.2, -737.0, y + 8.4, gz, P.glassCool, 6);
    }
    for (const sy of [5.4, 9.2, 12.8]) {
      m.box(1.15, 0.22, 52.0, -767.4, y + sy, 620.0, P.silver, 0, 0.11);
    }

    const mnSign = makeCanvasPanel(
      drawFriezeSign('MANN HALL', '#25282e', '#f2ead8', P.gold),
      512,
      112,
      12.0,
      1.35,
      { name: 'Mann Hall Sign', emissive: true, emissiveIntensity: 0.12 }
    );
    if (mnSign) {
      mnSign.mesh.position.set(-768.6, y + 13.8, 616.0);
      mnSign.mesh.rotation.y = -Math.PI * 0.5 + 0.11;
      mnSign.mesh.matrixAutoUpdate = false;
      mnSign.mesh.updateMatrix();
      group.add(mnSign.mesh);
      glowMaterials.push({ mat: mnSign.mat, day: 0.08, night: 0.45 });
    }
  }

  // --- HALL FOR DISCOVERY AND LEARNING RESEARCH / DLR (283274992) ---
  if (dlr) {
    const y = dlr.y;
    m.extrude(dlr.ring, y - 1.5, 3.0, P.limestone, 3);
    m.extrude(dlr.ring, y + 1.5, 13.6, P.silver, 0);
    m.extrude(dlr.ring, y + 15.1, 0.90, P.charcoal, 0);
    // Warm brick accent end-wings matching Purdue Discovery Park vernacular
    m.box(22.0, 13.4, 24.5, -756.0, y + 8.2, 811.5, P.brick, 1);
    m.box(22.0, 13.4, 18.5, -706.0, y + 8.2, 813.0, P.brick, 1);
    // Signature projecting circular cylindrical glass-and-metal drum rotunda facing north over VOSS Model!
    const rx = -735.4, rz = 804.6;
    m.cyl(5.95, 5.95, 15.6, rx, y + 9.2, rz, P.glassWarm, 5, 20);
    m.cyl(6.18, 6.18, 1.35, rx, y + 17.5, rz, P.silver, 0, 20);
    m.cyl(6.28, 6.28, 0.35, rx, y + 18.3, rz, P.charcoal, 2, 20);
    // Horizontal drum floor bands & vertical mullions
    for (const dy of [5.2, 9.6, 13.8]) {
      m.cyl(6.08, 6.08, 0.36, rx, y + dy, rz, P.silverDark, 0, 20);
    }
    // North & south curtain-wall glazing bands
    for (let gx = -764; gx <= -700; gx += 11.5) {
      if (Math.abs(gx - rx) < 7.2) continue;
      m.box(8.2, 10.6, 0.42, gx, y + 8.6, 799.2, P.glassWarm, 5);
      m.box(8.2, 10.6, 0.42, gx, y + 8.6, 825.8, P.glassCool, 6);
    }
    // Rooftop mechanical screen spine
    m.box(56.0, 2.4, 6.2, -733.0, y + 17.1, 818.5, P.silverDark, 0);

    const dSign = makeCanvasPanel(
      drawFriezeSign('DISCOVERY LEARNING RESEARCH CENTER', '#23272d', '#f2ead8', P.gold),
      1024,
      112,
      25.0,
      1.45,
      { name: 'DLR Sign', emissive: true, emissiveIntensity: 0.12 }
    );
    if (dSign) {
      dSign.mesh.position.set(-735.4, y + 17.5, 798.3);
      dSign.mesh.rotation.y = Math.PI;
      dSign.mesh.matrixAutoUpdate = false;
      dSign.mesh.updateMatrix();
      group.add(dSign.mesh);
      glowMaterials.push({ mat: dSign.mat, day: 0.08, night: 0.45 });
    }
  }

  // --- FLEX LAB (693624339 — Ennead Architects shifting brick & glass bays along Gates Rd) ---
  if (flex) {
    const y = flex.y;
    m.extrude(flex.ring, y - 1.5, 2.8, P.concrete, 4);
    m.extrude(flex.ring, y + 1.3, 14.9, P.silver, 0);
    m.extrude(flex.ring, y + 16.2, 0.85, P.charcoal, 0);
    // 4 signature cantilevered east glass-and-brick lab bays facing the VOSS Model along Gates Rd
    const bayZs = [742.7, 768.2, 793.7, 819.2];
    for (const bz of bayZs) {
      m.box(0.45, 13.2, 11.4, -819.7, y + 8.8, bz, P.glassWarm, 5);
      // Warm red-brick structural cheek walls framing each cantilevered bay
      m.box(6.2, 14.4, 0.95, -822.6, y + 8.9, bz - 6.0, P.brick, 1);
      m.box(6.2, 14.4, 0.95, -822.6, y + 8.9, bz + 6.0, P.brick, 1);
      // Horizontal aluminum sunshade fins
      for (const sy of [5.4, 9.6, 13.6]) {
        m.box(0.95, 0.22, 12.2, -819.5, y + sy, bz, P.silverDark, 0);
      }
    }
    // West facade long glazing & central rooftop lab exhaust spine
    for (let gz = 740; gz <= 822; gz += 13.5) {
      m.box(0.42, 11.6, 9.5, -848.8, y + 8.8, gz, P.glassCool, 6);
    }
    m.box(6.2, 2.5, 76.0, -836.5, y + 18.2, 781.0, P.silverDark, 0);

    const fSign = makeCanvasPanel(
      drawFriezeSign('FLEX LAB', '#23272d', '#f2ead8', P.gold),
      512,
      112,
      11.5,
      1.35,
      { name: 'Flex Lab Sign', emissive: true, emissiveIntensity: 0.12 }
    );
    if (fSign) {
      fSign.mesh.position.set(-819.3, y + 15.6, 768.2);
      fSign.mesh.rotation.y = Math.PI * 0.5;
      fSign.mesh.matrixAutoUpdate = false;
      fSign.mesh.updateMatrix();
      group.add(fSign.mesh);
      glowMaterials.push({ mat: fSign.mat, day: 0.08, night: 0.45 });
    }
  }

  group.add(m.build(material, 'Discovery Core Halls Structure', true));
  scene.add(group);
  return { group, x: -775.0, z: 700.0, radius: 560 };
}

// ============================================================================
// 5. CONVERGENCE CENTER FOR INNOVATION & COLLABORATION (803755067)
// ============================================================================
function buildConvergence(scene, world, material, glowMaterials) {
  const conv = world.buildings.find((b) => b.id === CONVERGENCE_ID);
  if (!conv) return null;

  const group = new T.Group();
  group.name = 'Convergence Center';
  const m = makeBatch();
  const y = conv.y;

  // Sleek 5-story charcoal-aluminum composite envelope + bright silver roofline trim
  m.extrude(conv.ring, y - 1.5, 3.2, P.charcoalDeep, 0);
  m.extrude(conv.ring, y + 1.7, 15.2, P.charcoal, 0);
  m.extrude(conv.ring, y + 16.9, 0.85, P.silver, 0);

  // Dramatic 5-story floor-to-ceiling reflective curtain walls on all 4 facades
  for (let gz = 502; gz <= 570; gz += 10.5) {
    m.box(0.45, 13.8, 8.6, -1104.2, y + 9.4, gz, P.glassWarm, 5);
    m.box(0.45, 13.8, 8.6, -1139.0, y + 9.4, gz, P.glassCool, 6);
    // Vertical silver aluminum accent fins
    m.box(0.85, 15.2, 0.35, -1104.0, y + 9.6, gz - 5.1, P.silver, 0);
    m.box(0.85, 15.2, 0.35, -1139.2, y + 9.6, gz - 5.1, P.silver, 0);
  }
  for (let gx = -1133; gx <= -1110; gx += 7.5) {
    m.box(6.0, 13.8, 0.45, gx, y + 9.4, 493.2, P.glassWarm, 5);
    m.box(6.0, 13.8, 0.45, gx, y + 9.4, 578.6, P.glassCool, 6);
  }
  // Signature warm cedar-wood soffit cantilevered entrance canopies facing Mitch Daniels Blvd & Foundry Dr
  m.box(24.0, 0.42, 4.6, -1121.5, y + 4.4, 491.0, P.charcoalDeep, 0);
  m.box(23.4, 0.14, 4.2, -1121.5, y + 4.15, 491.0, P.cedar, 0);
  m.box(4.4, 0.42, 18.0, -1102.2, y + 4.4, 524.0, P.charcoalDeep, 0);
  m.box(4.0, 0.14, 17.4, -1102.2, y + 4.15, 524.0, P.cedar, 0);
  // Rooftop mechanical screen penthouse
  m.box(18.0, 2.4, 48.0, -1121.8, y + 18.9, 535.0, P.roofDark, 2);

  group.add(m.build(material, 'Convergence Center Structure', true));

  // Crisp illuminated "CONVERGENCE" signage on north (Mitch Daniels Blvd) & east (Foundry Dr) crowns
  const nSign = makeCanvasPanel(
    drawFriezeSign('CONVERGENCE', '#1e2228', '#f6efe0', P.gold),
    768,
    128,
    18.0,
    2.0,
    { name: 'Convergence North Sign', emissive: true, emissiveIntensity: 0.18 }
  );
  if (nSign) {
    nSign.mesh.position.set(-1121.6, y + 16.2, 492.8);
    nSign.mesh.rotation.y = Math.PI;
    nSign.mesh.matrixAutoUpdate = false;
    nSign.mesh.updateMatrix();
    group.add(nSign.mesh);
    glowMaterials.push({ mat: nSign.mat, day: 0.14, night: 0.65 });
  }
  const eSign = makeCanvasPanel(
    drawFriezeSign('CONVERGENCE', '#1e2228', '#f6efe0', P.gold),
    768,
    128,
    18.0,
    2.0,
    { name: 'Convergence East Sign', emissive: true, emissiveIntensity: 0.18 }
  );
  if (eSign) {
    eSign.mesh.position.set(-1103.8, y + 16.2, 524.0);
    eSign.mesh.rotation.y = Math.PI * 0.5;
    eSign.mesh.matrixAutoUpdate = false;
    eSign.mesh.updateMatrix();
    group.add(eSign.mesh);
    glowMaterials.push({ mat: eSign.mat, day: 0.14, night: 0.65 });
  }

  scene.add(group);
  return { group, x: -1122.0, z: 535.0, radius: 560 };
}

// ============================================================================
// ENTRY POINT + DISTANCE CULLING & DUSK/FOUNTAIN LED ANIMATION
// ============================================================================
export function buildDiscoveryPark(scene, world, material) {
  const glowMaterials = [];
  const animated = [];
  const clusters = [
    buildVossModel(scene, world, material, glowMaterials),
    buildMcGinleyAndGateways(scene, world, material, glowMaterials, animated),
    buildBirckAndBindley(scene, world, material, glowMaterials),
    buildDiscoveryCoreBuildings(scene, world, material, glowMaterials),
    buildConvergence(scene, world, material, glowMaterials),
  ].filter(Boolean);

  let lastX = Infinity;
  let lastZ = Infinity;
  let lastTier = -1;
  let lastEvening = -1;
  let elapsed = 0;
  const ledColor = new T.Color();

  return function updateDiscoveryPark(dt, camera, tier = 1) {
    elapsed += dt || 0;
    const evening = world.evening?.value ?? 0;

    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.2, 0.72);
      for (const item of glowMaterials) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
    }

    // Smooth dusk/night full-spectrum LED glow on McGinley Fountain (zero per-frame allocs)
    if (animated.length && clusters[1]?.group.visible) {
      const dusk = T.MathUtils.smoothstep(evening, 0.18, 0.72);
      // Cycle softly through Purdue gold -> warm amber -> cobalt sapphire -> soft cyan -> violet
      const hue = (0.11 + elapsed * 0.035) % 1;
      ledColor.setHSL(hue, 0.55 + 0.25 * dusk, 0.56);
      for (const item of animated) {
        if (dusk > 0.02) {
          item.glassMat.emissive.copy(ledColor);
          item.waterMat.emissive.copy(ledColor);
        } else {
          item.glassMat.emissive.setHex(0xe9c87a);
          item.waterMat.emissive.setHex(0x2a5a7a);
        }
        item.glassMat.emissiveIntensity = 0.10 + 0.62 * dusk;
        item.waterMat.emissiveIntensity = 0.10 + 0.42 * dusk + 0.04 * Math.sin(elapsed * 2.4);
      }
    }

    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 14) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.25;
    for (const c of clusters) {
      const r = c.radius * scale;
      const dx = c.x - x;
      const dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
