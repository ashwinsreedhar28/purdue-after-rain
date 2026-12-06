import * as T from 'three';
import { drawGoldP } from './gold-p.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildRossAdeUpgrades, EAST_VOMITORIES, ROSS_ADE_CONCOURSE_RH } from './ross-ade-concourse.js';

// Purdue Athletics Corridor architectural landmarks:
// - Ross-Ade Stadium Complex: Horseshoe Bowl (8706157), West Pavilion / Shively Club (1193765873),
//   and 2023 South End Zone / Rail Yard / Monster HDR Scoreboard (1122575972)
// - Purdue Football Performance Complex & Mollenkopf Indoor Facility (128488700)
// - Ward L. Lambert Fieldhouse & Gymnasium (128488701)
// - Drew & Brittany Brees Student-Athletic Academic Center (128488702)

export const ROSS_ADE_BOWL_ID = 8706157;
export const ROSS_ADE_PAVILION_ID = 1193765873;
export const ROSS_ADE_SOUTH_ID = 1122575972;
export const TYLER_TRENT_GATE_ID = 1095763315;
export const TYLER_TRENT_CONCOURSE_Y = 12.95; // True elevated 2nd-floor Ross-Ade concourse deck (+5.3m / 17.4ft above John R. Wooden Dr at 7.65m)
const TT_OX = -289.2, TT_OZ = -586.6;
const TT_UX = 0.9956, TT_UZ = -0.0937;
const TT_VX = 0.0937, TT_VZ = 0.9956;
export const TYLER_TRENT_FLIGHTS = [
  { vStart: 26.6,  vEnd: 19.8,  yStart: 4.25, yEnd: 5.05, steps: 8,  goldAccent: false }, // Lower plaza flight 1
  { vStart: 17.4,  vEnd: 10.6,  yStart: 5.05, yEnd: 5.85, steps: 8,  goldAccent: false }, // Lower plaza flight 2
  { vStart: 8.2,   vEnd: 2.0,   yStart: 5.85, yEnd: 6.55, steps: 7,  goldAccent: false }, // Archway approach flight 3
  { vStart: -2.0,  vEnd: -10.0, yStart: 6.55, yEnd: 9.75, steps: 17, goldAccent: true },  // Grand 2nd-floor stair flight 1 (+3.20m)
  { vStart: -12.4, vEnd: -20.4, yStart: 9.75, yEnd: TYLER_TRENT_CONCOURSE_Y, steps: 17, goldAccent: true }, // Grand 2nd-floor stair flight 2 (+3.20m -> 2nd floor!)
];
export function tylerTrentProfileY(v) {
  if (v <= -20.4) return TYLER_TRENT_CONCOURSE_Y;
  if (v >= 26.6) return 4.25;
  for (const fl of TYLER_TRENT_FLIGHTS) {
    if (v <= fl.vStart && v >= fl.vEnd) {
      const t = (fl.vStart - v) / (fl.vStart - fl.vEnd);
      return fl.yStart + (fl.yEnd - fl.yStart) * t;
    }
  }
  if (v < 19.8 && v > 17.4) return 5.05;
  if (v < 10.6 && v > 8.2) return 5.85;
  if (v < 2.0 && v > -2.0) return 6.55;
  if (v < -10.0 && v > -12.4) return 9.75;
  return 4.25;
}
// Exact walkable surface elevation for the Tyler Trent Student Gate grand staircase climbing to the 2nd-floor concourse deck
export function tylerTrentGroundY(x, z, rawY) {
  const dx = x - TT_OX, dz = z - TT_OZ;
  const u = dx * TT_UX + dz * TT_UZ;
  const v = dx * TT_VX + dz * TT_VZ;
  // Elevated 2nd-floor stadium concourse deck at top of stairs (v = -28.8..-20.4, u = -9.4..+5.1)
  if (v >= -28.8 && v < -20.4 && u >= -9.4 && u <= 5.1) {
    return Math.max(rawY, TYLER_TRENT_CONCOURSE_Y);
  }
  // Open-air grand staircase corridor rising continuously from Mackey Plaza through the T2 archway to the 2nd floor
  if (Math.abs(u) <= 3.65 && v >= -20.4 && v <= 26.6) {
    return Math.max(rawY, tylerTrentProfileY(v));
  }
  // Smooth entry apron blending into John R. Wooden / Mackey Plaza ground
  if (Math.abs(u) <= 3.65 && v > 26.6 && v <= 27.8) {
    const t = (v - 26.6) / 1.2;
    return Math.max(rawY, 4.25 * (1 - t) + rawY * t);
  }
  return rawY;
}
// Suppress raw OSM flat step/pedestrian ribbons directly inside the 3D staircase & 2nd-floor concourse footprint
export function isTylerTrentStairWay(type, points) {
  if (!points || points.length < 2) return false;
  if (type !== 'steps' && type !== 'footway' && type !== 'path' && type !== 'pedestrian') return false;
  let inside = 0;
  for (const [x, z] of points) {
    const dx = x - TT_OX, dz = z - TT_OZ;
    const u = dx * TT_UX + dz * TT_UZ;
    const v = dx * TT_VX + dz * TT_VZ;
    if (u >= -10.8 && u <= 5.6 && v >= -28.6 && v <= 27.6) inside++;
  }
  return inside * 2 >= points.length;
}
export const ROSS_ADE_CONCOURSE_IDS = [
  1095763307, // NW concourse pavilion (west)
  1095763308, // NW concourse pavilion (north)
  1095763311, // NE concourse & ramp pavilion
  1095763312, // East north concourse pavilion (Gate B/C)
  1095763313, // East center gate pavilion
  1095763314, // East south concourse pavilion (Gate C/D)
  TYLER_TRENT_GATE_ID, // SE Tyler Trent Student Gate (formerly Gate E)
];
export const FOOTBALL_COMPLEX_ID = 128488700;
export const LAMBERT_ID = 128488701;
export const BREES_ID = 128488702;

export const athleticsIds = [
  ROSS_ADE_BOWL_ID,
  ROSS_ADE_PAVILION_ID,
  ROSS_ADE_SOUTH_ID,
  ...ROSS_ADE_CONCOURSE_IDS,
  FOOTBALL_COMPLEX_ID,
  LAMBERT_ID,
  BREES_ID,
];

export const athleticsHeights = {
  [ROSS_ADE_BOWL_ID]: 23.0,
  [ROSS_ADE_PAVILION_ID]: 33.8,
  [ROSS_ADE_SOUTH_ID]: 29.5,
  [1095763314]: 11.6,
  [FOOTBALL_COMPLEX_ID]: 21.5,
  [LAMBERT_ID]: 19.0,
  [BREES_ID]: 18.5,
};

// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const athleticsLandmarks = [
  [
    'Ross-Ade Stadium',
    'Ross-Ade Stadium',
    -391.0,
    -643.5,
    [-395.0, -664.0, 0.14],
    '850 Steven Beering Dr.',
    [-392.0, -650.0],
    [-372.0, -572.0],
  ],
  [
    'Tyler Trent Student Gate',
    'Tyler Trent Student Gate',
    -289.2,
    -586.6,
    [-286.5, -556.5, 0.10],
    'John R. Wooden Dr. (Ross-Ade Stadium SE)',
    [-286.8, -560.0],
    [-289.5, -590.0],
  ],
  [
    'Lambert Fieldhouse',
    'Lambert (Ward L.) Fieldhouse and Gymnasium',
    -181.1,
    -396.5,
    [-181.1, -322.0, 0.13],
    '800 W. Stadium Ave.',
    [-181.1, -340.0],
    [-181.1, -396.5],
  ],
  [
    'Purdue Football Complex',
    'Purdue Football Performance Complex',
    -253.5,
    -776.8,
    [-294.0, -692.0, 0.10],
    '1260 John R. Wooden Dr.',
    [-280.0, -708.0],
    [-248.0, -756.0],
  ],
  [
    'Brees Athletic Center',
    'Drew and Brittany Brees Student-Athletic Academic Center (BRES)',
    -234.8,
    -610.4,
    [-283.0, -612.0, 0.08],
    '1010 John R. Wooden Dr.',
    [-272.0, -612.0],
    [-234.8, -610.4],
  ],
];

// Shared Purdue Athletics material palette
const P = {
  brick: '#884a3d',
  brickDeep: '#723c31',
  brickWarm: '#965646',
  limestone: '#d4cbb8',
  stoneTrim: '#c2b8a3',
  concrete: '#b4afa4',
  concreteDark: '#7c7b77',
  steel: '#32373e',
  steelLight: '#59616a',
  roofSlate: '#586168',
  roofMetal: '#7a838a',
  gold: '#cfb991',
  goldBright: '#dfc68c',
  black: '#23262b',
  glassWarm: '#e6b15c',
  glassCool: '#5b778a',
  glassDark: '#364552',
  bronze: '#483b32',
};

function makeBatch() {
  const parts = [];
  function add(source, color, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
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
  function cyl(rt, rb, h, x, y, z, color, finish = 0, segs = 8) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function extrude(ring, base, height, color, finish = 0, ox = 0, oz = 0) {
    const shape = new T.Shape(ring.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz))));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, base, 0);
    add(g, color, finish);
  }
  function quad(a, b, c, d, color, finish = 0) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)
    );
    g.computeVertexNormals();
    add(g, color, finish);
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
  return { add, box, cyl, extrude, quad, build };
}

function makeBannerMesh(drawFn, cw, ch, w, h, opts = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, cw, ch);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = opts.emissive
    ? new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color('#ffffff'),
        emissiveIntensity: opts.emissiveIntensity ?? 0.35,
        roughness: 0.45,
        metalness: 0.05,
        side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
      })
    : new T.MeshLambertMaterial({
        map: tex,
        transparent: !!opts.transparent,
        alphaTest: opts.transparent ? 0.2 : 0,
        side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
      });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  mesh.name = opts.name || 'Athletic Sign';
  return { mesh, mat, tex };
}

function drawFriezeSign(text, bg, fg, accent = P.gold) {
  return (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, Math.max(4, h * 0.07));
    ctx.fillRect(0, h - Math.max(4, h * 0.07), w, Math.max(4, h * 0.07));
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.round(h * 0.54);
    ctx.font = `800 ${fontSize}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(text, w / 2, h / 2 + 2);
  };
}

// ============================================================================
// 1. ROSS-ADE STADIUM COMPLEX (8706157 + 1193765873 + 1122575972)
// ============================================================================
function rossAdeFxTexture() {
  if (typeof document === 'undefined') return null;
  // Single shared 128x128 atlas:
  // - Top half (v: 0.5..1.0): crisp radial LED starburst flare
  // - Bottom half (v: 0.0..0.5): seamless tapered volumetric downward beam (bright at fixture top, fading smoothly to 0 at bottom)
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  // Top half (y = 0..64 -> UV v = 0.5..1.0): radial LED optical flare
  const g = ctx.createRadialGradient(64, 32, 0, 64, 32, 31);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.18, 'rgba(244,249,255,0.88)');
  g.addColorStop(0.45, 'rgba(218,234,255,0.28)');
  g.addColorStop(0.76, 'rgba(195,220,255,0.06)');
  g.addColorStop(1.0, 'rgba(180,210,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 64);

  // Bottom half (y = 64..128 -> UV v = 0.0..0.5): tapered volumetric cone originating cleanly at y=66
  const img = ctx.getImageData(0, 64, 128, 64);
  const d = img.data;
  for (let row = 0; row < 64; row++) {
    const t = row / 63; // 0 = top at lamp head, 1 = bottom fading out
    const halfW = 0.14 + t * 0.36; // fans outward smoothly from fixture width
    const lenFade = Math.sin(Math.min(1, t * 7.5) * Math.PI * 0.5) * Math.pow(1 - t, 1.85);
    for (let col = 0; col < 128; col++) {
      const u = Math.abs(col / 127 - 0.5);
      const edge = u < halfW ? Math.pow(Math.cos((u / halfW) * Math.PI * 0.5), 1.6) : 0;
      const a = Math.max(0, Math.min(1, lenFade * edge));
      const idx = (row * 128 + col) * 4;
      d[idx] = 236;
      d[idx + 1] = 244;
      d[idx + 2] = 255;
      d[idx + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 64);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function rossAdeStadiumMaterial(material) {
  const stadMat = material.clone();
  const baseCompile = material.onBeforeCompile;
  stadMat.userData.evening = material.userData.evening;
  stadMat.customProgramCacheKey = () => 'ross-ade-stadium-lights-v1';
  stadMat.onBeforeCompile = (shader, renderer) => {
    baseCompile(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
        float raNight = smoothstep(.18, .72, landmarkEvening);
        if (raNight > .005 && isFixtureGlow < .5) {
          vec2 rd = landmarkPosition.xz - vec2(-391.05, -643.52);
          float re = rd.x * .9655 - rd.y * .2603;
          float rs = rd.x * .2603 + rd.y * .9655;
          float rh = landmarkPosition.y - 5.0;
          vec3 lNorm = normalize(landmarkNormal);
          vec2 localNxz = vec2(lNorm.x * .9655 - lNorm.z * .2603, lNorm.x * .2603 + lNorm.z * .9655);

          // Interior bowl mask (strictly inside outer exterior street walls so street facades stay authentic campus brick)
          float rNorth = length(vec2(re + .7, rs + 48.5));
          float inStraight = step(-48.5, rs) * step(rs, 57.5) * smoothstep(74.8, 72.2, abs(re + .7));
          float inNorth = (1. - step(-48.5, rs)) * smoothstep(74.8, 72.2, rNorth);
          float inSouth = step(55.5, rs) * smoothstep(76.2, 73.5, rs) * smoothstep(36.0, 32.5, abs(re + 1.5));
          float inPavFace = smoothstep(-76.8, -73.0, re) * smoothstep(-69.5, -72.8, re) * step(-56.0, rs) * step(rs, 51.0) * smoothstep(20.5, 22.8, rh);
          float inBowl = clamp(max(max(inStraight, inNorth), max(inSouth, inPavFace)), 0., 1.);

          if (inBowl > .005) {
            // Inward direction toward field center (e ~ -0.7, s clamped along field spine -46..+46)
            vec2 fieldRef = vec2(-.7, clamp(rs, -46.0, 46.0));
            vec2 toField = fieldRef - vec2(re, rs);
            float distField = length(toField);
            vec2 dirField = distField > .5 ? toField / distField : vec2(0., 0.);
            float faceInward = smoothstep(-.28, .42, dot(localNxz, dirField));
            float faceUp = smoothstep(-.08, .55, lNorm.y);
            float interiorCatch = clamp(max(faceUp * .95, faceInward * .88), 0., 1.);

            // Dual-sideline 5700K LED floodlight vectors from West Pavilion catwalk & East ribbon catwalk
            vec3 toWestCat = normalize(vec3(-73.0 - re, max(2.0, 35.6 - rh), 0.));
            vec3 toEastCat = normalize(vec3( 74.6 - re, max(2.0, 34.0 - rh), 0.));
            vec3 lN3 = vec3(localNxz.x, lNorm.y, localNxz.y);
            float ndlW = clamp(dot(lN3, toWestCat) * .58 + .42, 0., 1.);
            float ndlE = clamp(dot(lN3, toEastCat) * .58 + .42, 0., 1.);
            float floodDirect = max(ndlW, ndlE) * .72 + min(ndlW, ndlE) * .28;

            // Stronger crisp illumination near the lower field bowl, smoothly tapering up into the night sky
            float radialBright = mix(.92, .38, smoothstep(30.0, 72.0, distField));
            float heightGrad = mix(.92, .44, smoothstep(1.5, 23.5, rh));
            vec3 stadWhite = vec3(.93, .97, 1.00);
            float wash = inBowl * interiorCatch * floodDirect * radialBright * heightGrad * raNight;
            totalEmissiveRadiance += (diffuseColor.rgb * .74 + vec3(.014, .016, .020)) * stadWhite * wash * .56;

            // Subtle warm concourse vomitory light spill at mid-bowl portals (rh ~ 10..13m)
            float vomBand = exp(-pow((rh - 11.6) / 2.2, 2.)) * smoothstep(42.0, 52.0, distField) * (1. - smoothstep(55.0, 62.0, distField));
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, .78, .44) * vomBand * inBowl * raNight * .22;

            // Subtle warm golden jumbotron screen bounce on the South Rail Yard standing decks
            float railBounce = smoothstep(55.0, 61.0, rs) * (1. - smoothstep(73.0, 77.0, rs)) * smoothstep(34.0, 22.0, abs(re + 1.5)) * (1. - smoothstep(11.0, 16.0, rh));
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, .86, .62) * railBounce * faceUp * raNight * .32;
          }
        }
      `
    );
  };
  return stadMat;
}

function buildRossAde(scene, world, material, glowMaterials) {
  const bowl = world.buildings.find((b) => b.id === ROSS_ADE_BOWL_ID);
  if (!bowl) return null;

  const group = new T.Group();
  group.name = 'Ross-Ade Stadium';

  // Exact Rohrman Field local coordinate frame (from OSM pitch #713)
  const cx = -391.05;
  const cz = -643.52;
  const fieldY = 5.0;
  // South axis S (North->South along field) and East axis E (West->East across field)
  const Sx = 0.2603, Sz = 0.9655;
  const Ex = 0.9655, Ez = -0.2603;
  const fieldYaw = Math.atan2(Sx, Sz); // ~+0.2634 rad (+15.09 deg)

  const pt = (e, s, y) => [cx + e * Ex + s * Sx, fieldY + y, cz + e * Ez + s * Sz];
  const worldXZ = (e, s) => [cx + e * Ex + s * Sx, cz + e * Ez + s * Sz];

  const m = makeBatch();
  const glowParts = [];

  function addGlowBox(w, h, d, e, s, y, yaw = fieldYaw) {
    const [wx, wy, wz] = pt(e, s, y);
    const g = new T.BoxGeometry(w, h, d);
    g.rotateY(yaw);
    g.translate(wx, wy, wz);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    glowParts.push(nonIdx);
  }

  function lbox(w, h, d, e, s, y, color, finish = 0, extraYaw = 0) {
    const [wx, wy, wz] = pt(e, s, y);
    m.box(w, h, d, wx, wy, wz, color, finish, fieldYaw + extraYaw);
  }

  // --- A. STEPPED HORSESHOE BOWL SEATING (WEST, EAST, & NORTH CURVE) ---
  const tiers = 11;
  const sSouth = 56.0;
  const sCurve = -48.5;
  const sideLen = sSouth - sCurve; // 104.5m straight sidelines
  const sideMid = (sSouth + sCurve) * 0.5;

  // Inner field retaining walls (West, East, and North curve)
  lbox(1.1, 2.3, sideLen, -33.2, sideMid, 0.95, P.brickDeep, 1);
  lbox(1.3, 0.32, sideLen + 0.6, -33.2, sideMid, 2.15, P.gold, 3);
  lbox(1.1, 2.3, sideLen, 31.8, sideMid, 0.95, P.brickDeep, 1);
  lbox(1.3, 0.32, sideLen + 0.6, 31.8, sideMid, 2.15, P.gold, 3);

  // West & East stepped risers with REAL 3-row-per-tier aluminum bleacher benches & West Home chairbacks!
  const benchSilver = '#cdd3da';
  const addBleacherTier = (eCenter, sStart, sEnd, yTop, sideSign, t) => {
    const sLen = sEnd - sStart;
    const sMid = (sStart + sEnd) * 0.5;
    const stepW = 3.85;
    const riserH = t === tiers - 1 ? 3.2 : 2.35;
    const yMid = yTop - riserH * 0.5;
    // Solid stepped concrete riser deck
    lbox(stepW + 0.25, riserH, sLen, eCenter, sMid, yMid, P.concrete, 4);
    // Mid-bowl walkway tier (t=4) stays open concrete promenade with gold front fascia lip
    if (t === 4) {
      lbox(0.24, 0.22, sLen - 0.3, eCenter - sideSign * (stepW * 0.46), sMid, yTop + 0.10, P.gold, 3);
      return;
    }
    // 3 real stepped bleacher bench rows per 3.85m tier (30+ visible rows up each sideline!)
    const isWestHomeChairback = sideSign < 0 && t <= 6 && sLen > 40;
    for (let sub = 0; sub < 3; sub++) {
      // Inner-to-outer offset across the 3.85m concrete tread
      const offsetOut = (sub - 1) * 1.18;
      const eRow = eCenter + sideSign * offsetOut;
      const rowFloor = yTop + (sub - 1) * 0.46;
      // Stepped concrete sub-riser beneath rows 1 & 2
      if (sub > 0) {
        lbox(1.16, 0.46 * sub, sLen - 0.2, eRow, sMid, yTop + 0.23 * sub - 0.46, P.concreteDark, 4);
      }
      // Raised aluminum or Purdue Gold/Black bleacher seat plank (floating +0.38m above footwell!)
      const plankCol = isWestHomeChairback
        ? P.black
        : (t % 3 === 0 && sub === 1) ? P.gold : benchSilver;
      const plankFin = isWestHomeChairback ? 0 : (plankCol === P.gold ? 3 : 0);
      lbox(0.40, 0.08, sLen - 0.5, eRow, sMid, rowFloor + 0.42, plankCol, plankFin);
      // Contoured backrest rail on West Home chairback sections (s = -32..+32)
      if (isWestHomeChairback) {
        lbox(0.10, 0.38, Math.min(64.0, sLen - 1.2), eRow + sideSign * 0.20, sMid, rowFloor + 0.66, P.black, 0);
        lbox(0.12, 0.07, Math.min(64.0, sLen - 1.2), eRow + sideSign * 0.20, sMid, rowFloor + 0.87, P.gold, 3);
      }
    }
  };

  for (let t = 0; t < tiers; t++) {
    const stepW = 3.85;
    const stepH = 1.82;
    const yTop = 2.2 + (t + 1) * stepH;
    const eWest = -34.2 - (t + 0.5) * stepW;
    const eEast = 32.6 + (t + 0.5) * stepW;

    // West sideline tier
    addBleacherTier(eWest, sCurve, sSouth, yTop, -1, t);

    // East sideline tier (carve clean walk-through openings at t=5..6 for the 5 real Student Section vomitories!)
    if (t === 5 || t === 6) {
      const eastSegs = [
        [sCurve, -34.8],
        [-29.2, -15.8],
        [-10.2, 3.2],
        [8.8, 22.2],
        [27.8, 41.2],
        [46.8, sSouth],
      ];
      for (const [sA, sB] of eastSegs) {
        addBleacherTier(eEast, sA, sB, yTop, 1, t);
      }
    } else {
      addBleacherTier(eEast, sCurve, sSouth, yTop, 1, t);
    }
  }

  // Mid-bowl concourse vomitory portals + vertical aisle stair bands & steel center handrails along West & East
  for (let s = -40; s <= 48; s += 14.5) {
    // West vomitory dark portals at mid-tier (t=4) — East side now uses the 5 real open walk-through vomitories!
    lbox(1.6, 2.5, 4.4, -50.6, s, 11.4, P.black, 0);
    lbox(1.9, 0.45, 5.2, -50.4, s, 12.8, P.limestone, 3);
    // Crisp concrete stair aisles running up the stands + steel center handrail on every aisle!
    for (const side of [-1, 1]) {
      const eMid = side < 0 ? -55.0 : 53.5;
      const g = new T.BoxGeometry(43.0, 0.34, 1.45);
      g.rotateZ(side < 0 ? -0.44 : 0.44);
      g.rotateY(fieldYaw);
      const [wx, wy, wz] = pt(eMid, s + 7.2, 12.65);
      g.translate(wx, wy, wz);
      m.add(g, P.limestone, 4);
      // Black steel center handrail climbing the entire aisle
      const gRail = new T.BoxGeometry(42.5, 0.08, 0.08);
      gRail.rotateZ(side < 0 ? -0.44 : 0.44);
      gRail.rotateY(fieldYaw);
      const [rx, ry, rz] = pt(eMid, s + 7.2, 13.68);
      gRail.translate(rx, ry, rz);
      m.add(gRail, P.steel, 0);
      // Vertical handrail stanchions along the aisle
      for (let ti = 0; ti <= 10; ti += 2) {
        const eP = side < 0 ? -34.2 - (ti + 0.5) * 3.85 : 32.6 + (ti + 0.5) * 3.85;
        const yP = 2.2 + (ti + 1) * 1.82;
        lbox(0.08, 1.02, 0.08, eP, s + 7.2, yP + 0.58, P.steel, 0);
      }
    }
  }

  // North Horseshoe Curved Bowl (12 radial segments sweeping from West to East, each with 2 real aluminum bleacher rows per tier!)
  const curveSegs = 12;
  const northCenterE = -0.7;
  const rInner = 32.5;
  const rOuter = 74.5;
  const dr = (rOuter - rInner) / tiers;
  for (let seg = 0; seg < curveSegs; seg++) {
    const a0 = Math.PI + (seg / curveSegs) * Math.PI;
    const a1 = Math.PI + ((seg + 1) / curveSegs) * Math.PI;
    const am = (a0 + a1) * 0.5;
    const segYaw = -(am - Math.PI * 1.5);
    // Inner field wall segment
    const chordIn = 2 * rInner * Math.sin(Math.PI / (2 * curveSegs)) + 0.5;
    const weIn = northCenterE + Math.cos(am) * rInner;
    const wsIn = sCurve + Math.sin(am) * rInner;
    lbox(chordIn, 2.3, 1.1, weIn, wsIn, 0.95, P.brickDeep, 1, segYaw);
    lbox(chordIn + 0.2, 0.32, 1.3, weIn, wsIn, 2.15, P.gold, 3, segYaw);

    // 11 stepped tiers around the north horseshoe curve with raised aluminum & gold bleacher bench planks!
    for (let t = 0; t < tiers; t++) {
      const rMid = rInner + (t + 0.5) * dr;
      const chord = 2 * rMid * Math.sin(Math.PI / (2 * curveSegs)) + 0.55;
      const yTop = 2.2 + (t + 1) * 1.82;
      const riserH = t === tiers - 1 ? 3.2 : 2.35;
      const ce = northCenterE + Math.cos(am) * rMid;
      const cs = sCurve + Math.sin(am) * rMid;
      lbox(chord, riserH, dr + 0.35, ce, cs, yTop - riserH * 0.5, P.concrete, 4, segYaw);
      if (t !== 4) {
        for (const sub of [-0.95, 0.85]) {
          const rBench = rMid + sub;
          const bChord = 2 * rBench * Math.sin(Math.PI / (2 * curveSegs)) - 0.15;
          const be = northCenterE + Math.cos(am) * rBench;
          const bs = sCurve + Math.sin(am) * rBench;
          const bY = yTop + (sub > 0 ? 0.42 : 0.0) + 0.38;
          const bCol = (t % 3 === 0 && sub > 0) ? P.gold : benchSilver;
          lbox(bChord, 0.08, 0.42, be, bs, bY, bCol, bCol === P.gold ? 3 : 0, segYaw);
        }
      }
    }

    // Outer exterior horseshoe brick facade wall dropping cleanly into sloped hillside
    const rWall = rOuter + 1.1;
    const chordOut = 2 * rWall * Math.sin(Math.PI / (2 * curveSegs)) + 1.0;
    const oe = northCenterE + Math.cos(am) * rWall;
    const os = sCurve + Math.sin(am) * rWall;
    const [gwx, gwz] = worldXZ(oe, os);
    const localG = world.ground(gwx, gwz) - fieldY;
    const wallBot = Math.min(0, localG - 2.2);
    const wallTop = 22.8;
    const wallH = wallTop - wallBot;
    lbox(chordOut, wallH, 2.6, oe, os, wallBot + wallH * 0.5, P.brick, 1, segYaw);
    // Exterior limestone cornice + belt course + brick pilaster + arched concourse bay
    lbox(chordOut + 0.3, 0.75, 3.1, oe, os, wallTop + 0.35, P.limestone, 3, segYaw);
    lbox(chordOut + 0.2, 0.55, 2.9, oe, os, 14.5, P.stoneTrim, 3, segYaw);
    if (seg % 2 === 0) {
      lbox(chordOut * 0.58, 3.2, 0.3, northCenterE + Math.cos(am) * (rWall + 1.32), sCurve + Math.sin(am) * (rWall + 1.32), 17.6, P.glassWarm, 5, segYaw);
    }
    // Structural brick buttress pier at segment join
    const pe = northCenterE + Math.cos(a0) * (rWall + 0.9);
    const ps = sCurve + Math.sin(a0) * (rWall + 0.9);
    lbox(1.9, wallH + 0.6, 2.1, pe, ps, wallBot + wallH * 0.5 + 0.2, P.brickDeep, 1, -(a0 - Math.PI * 1.5));
  }

  // Exterior straight West & East concourse facades + south return walls
  for (const side of [-1, 1]) {
    const eWall = side < 0 ? -77.6 : 76.2;
    const [gwx, gwz] = worldXZ(eWall, sideMid);
    const wallBot = Math.min(-0.5, world.ground(gwx, gwz) - fieldY - 2.0);
    const wallTop = 22.8;
    const wallH = wallTop - wallBot;

    if (side < 0) {
      // West side: solid collegiate brick facade behind the West Pavilion & Shively Club
      lbox(2.8, wallH, sideLen + 4.0, eWall, sideMid, wallBot + wallH * 0.5, P.brick, 1);
      lbox(3.3, 0.78, sideLen + 4.8, eWall, sideMid, wallTop + 0.35, P.limestone, 3);
      lbox(3.1, 0.55, sideLen + 4.4, eWall, sideMid, 12.2, P.stoneTrim, 3);
      lbox(0.55, 1.15, sideLen + 2.0, eWall - side * 1.1, sideMid, wallTop + 1.25, P.steel, 0);
      for (let s = -46; s <= 54; s += 10) {
        lbox(1.5, wallH + 0.4, 1.8, eWall + side * 1.3, s, wallBot + wallH * 0.5, P.brickDeep, 1);
        if (s < 50) {
          lbox(0.28, 3.6, 6.2, eWall + side * 1.48, s + 5, 16.5, s % 20 === 0 ? P.glassWarm : P.glassCool, s % 20 === 0 ? 5 : 6);
          lbox(0.35, 3.2, 6.2, eWall + side * 1.48, s + 5, 6.8, P.glassDark, 6);
        }
      }
    } else {
      // East side (John R. Wooden Dr): authentic lower brick/limestone concourse arcade
      // topped by open exposed precast-concrete structural columns, raker beams & upper deck!
      const arcadeTop = 11.4;
      const arcadeH = arcadeTop - wallBot;
      // Lower brick concourse base wall (solid below L2 concourse deck, and pier-segmented above L2 so the 5 East Vomitories stay wide open!)
      const lowerH = Math.max(1.0, ROSS_ADE_CONCOURSE_RH - wallBot);
      lbox(2.4, lowerH, sideLen + 4.0, eWall - 0.3, sideMid, wallBot + lowerH * 0.5, P.brick, 1);
      const upperBandH = arcadeTop - ROSS_ADE_CONCOURSE_RH;
      if (upperBandH > 0.2) {
        const eastWallSegs = [
          [sCurve - 2.0, -34.8],
          [-29.2, -15.8],
          [-10.2, 3.2],
          [8.8, 22.2],
          [27.8, 41.2],
          [46.8, sSouth + 2.0],
        ];
        for (const [sA, sB] of eastWallSegs) {
          lbox(2.4, upperBandH, sB - sA, eWall - 0.3, (sA + sB) * 0.5, ROSS_ADE_CONCOURSE_RH + upperBandH * 0.5, P.brick, 1);
        }
      }
      lbox(3.1, 0.72, sideLen + 4.8, eWall - 0.1, sideMid, arcadeTop + 0.25, P.limestone, 3);
      // Recessed dark steel-framed upper-deck shadow backing (set inward behind exposed concrete bents)
      lbox(1.2, wallTop - arcadeTop, sideLen + 2.0, eWall - 1.9, sideMid, (wallTop + arcadeTop) * 0.5, P.concreteDark, 4);
      // Exposed precast architectural concrete horizontal concourse spandrels & top rim
      lbox(2.6, 1.05, sideLen + 4.2, eWall + 0.1, sideMid, 16.2, P.concrete, 4);
      lbox(2.9, 1.15, sideLen + 4.6, eWall + 0.2, sideMid, wallTop - 0.15, P.concrete, 4);
      lbox(3.2, 0.48, sideLen + 4.8, eWall + 0.2, sideMid, wallTop + 0.55, P.limestone, 3);
      // Purdue Old Gold & charcoal upper east stadium fascia band + safety rail
      lbox(0.38, 0.72, sideLen + 3.0, eWall + 1.55, sideMid, wallTop - 0.15, P.black, 0);
      lbox(0.42, 0.22, sideLen + 3.0, eWall + 1.58, sideMid, wallTop + 0.28, P.gold, 3);
      lbox(0.48, 1.15, sideLen + 2.6, eWall - 0.7, sideMid, wallTop + 1.30, P.steel, 0);
      // Rhythmic exposed precast concrete structural bents, brick lower piers & arched concourse portals
      for (let s = -46; s <= 54; s += 9.8) {
        // Lower brick pier supporting the 2nd-floor concourse (tucked below cRh so the East Concourse L2 stays a wide open promenade!)
        const subPierH = Math.max(1.2, ROSS_ADE_CONCOURSE_RH - wallBot);
        lbox(1.55, subPierH, 1.85, eWall + 0.85, s, wallBot + subPierH * 0.5, P.brickDeep, 1);
        // Slim wall pilaster flush with east facade above L2 concourse (never encroaches into promenade!)
        const upperPierH = arcadeTop - ROSS_ADE_CONCOURSE_RH;
        if (upperPierH > 0.2 && !EAST_VOMITORIES.some((v) => Math.abs(v.s - s) < 3.4)) {
          lbox(0.55, upperPierH + 0.2, 1.35, eWall + 0.85, s, ROSS_ADE_CONCOURSE_RH + upperPierH * 0.5, P.brickDeep, 1);
        }
        lbox(1.65, 0.42, 2.05, eWall + 0.6, s, arcadeTop + 0.18, P.limestone, 3);
        // Upper exposed precast concrete structural column rising from concourse belt course to top rim
        lbox(1.65, wallTop - arcadeTop + 0.5, 1.35, eWall + 0.55, s, (wallTop + arcadeTop) * 0.5, P.concrete, 4);
        // Sloped diagonal concrete raker strut tying column into upper stands
        const gRake = new T.BoxGeometry(5.2, 0.92, 0.85);
        gRake.rotateZ(0.44);
        gRake.rotateY(fieldYaw);
        const [rwx, rwy, rwz] = pt(eWall - 1.4, s, 18.2);
        gRake.translate(rwx, rwy, rwz);
        m.add(gRake, P.concrete, 4);
        if (s < 48) {
          const bayS = s + 4.9;
          // Recessed dark-framed concourse entry bay where no real walk-through vomitory sits
          if (!EAST_VOMITORIES.some((v) => Math.abs(v.s - bayS) < 4.5)) {
            lbox(0.45, 4.4, 5.8, eWall + 1.12, bayS, arcadeTop - 3.0, P.black, 0);
            lbox(0.58, 0.36, 6.2, eWall + 1.18, bayS, arcadeTop - 0.65, P.limestone, 3);
          }
          // Open upper concourse warm-lit gallery band between structural bents
          lbox(0.32, 2.2, 7.6, eWall - 1.15, bayS, 13.4, P.glassWarm, 5);
          lbox(0.32, 2.4, 7.6, eWall - 1.15, bayS, 18.8, P.glassCool, 6);
        }
      }
    }

    // South bowl end-cap brick wall connecting inner edge to outer facade (closes hollow side profile)
    const capCenter = side < 0 ? -55.4 : 54.0;
    lbox(43.0, 12.2, 2.2, capCenter, sSouth + 1.2, 5.4, P.brick, 1);
    lbox(43.6, 0.72, 2.75, capCenter, sSouth + 1.2, 11.75, P.limestone, 3);
    lbox(43.4, 0.42, 2.55, capCenter, sSouth + 1.2, 6.2, P.stoneTrim, 3);
    lbox(43.2, 0.36, 2.48, capCenter, sSouth + 1.2, 11.15, P.black, 0);
    lbox(43.2, 0.16, 2.52, capCenter, sSouth + 1.2, 11.38, P.gold, 3);
    // Rhythmic architectural brick pilasters & limestone piers breaking up the south end-cap masonry wall
    for (let pe = -18.0; pe <= 18.0; pe += 9.0) {
      lbox(1.35, 12.4, 2.65, capCenter + pe, sSouth + 1.25, 5.5, P.brickDeep, 1);
      lbox(1.65, 0.48, 2.95, capCenter + pe, sSouth + 1.25, 11.95, P.limestone, 3);
    }
    // Crisp concrete fascia cap seated cleanly atop the sloped bowl underside edge (above the brick wall)
    const gCap = new T.BoxGeometry(24.0, 0.85, 2.2);
    gCap.rotateZ(side < 0 ? -0.44 : 0.44);
    gCap.rotateY(fieldYaw);
    const [cwx, cwy, cwz] = pt(capCenter + (side < 0 ? -8.5 : 8.5), sSouth + 1.0, 16.5);
    gCap.translate(cwx, cwy, cwz);
    m.add(gCap, P.concrete, 4);
  }

  // --- A2. EAST & NW PERIMETER STADIUM CONCOURSE PAVILIONS (1095763307..1095763314) ---
  // Replaces 6 generic procedural office boxes with authentic 1-to-2-story Purdue red-brick,
  // Indiana-limestone, white-TPO-roof concession/restroom/gate pavilions (1095763315 is built
  // below as the dedicated open-air walk-through Tyler Trent Student Gate).
  for (const pavId of ROSS_ADE_CONCOURSE_IDS) {
    if (pavId === TYLER_TRENT_GATE_ID) continue;
    const pb = world.buildings.find((item) => item.id === pavId);
    if (!pb || !Array.isArray(pb.ring) || pb.ring.length < 3) continue;
    const baseY = pb.y - 1.6;
    const isCenterGate = pavId === 1095763313;
    const isSouthConcoursePav = pavId === 1095763314;
    const pavH = isCenterGate ? 5.8 : isSouthConcoursePav ? 11.6 : 7.4;
    const topY = pb.y + pavH;
    // Main red-brick concourse pavilion body + limestone plinth + parapet coping + white TPO roof
    m.extrude(pb.ring, baseY, (pb.y + 1.25) - baseY, P.limestone, 3);
    m.extrude(pb.ring, pb.y + 1.25, pavH - 1.65, P.brick, 1);
    m.extrude(pb.ring, topY - 0.40, 0.48, P.limestone, 3);
    m.extrude(pb.ring, topY + 0.06, 0.12, '#d8d8d4', 2); // crisp flat white TPO roof
    // Edge architectural detailing: brick pilasters, dark recessed concourse/concession windows & gold trim
    const ring = pb.ring;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i];
      const [bx, bz] = ring[(i + 1) % ring.length];
      const dx = bx - ax, dz = bz - az;
      const span = Math.hypot(dx, dz);
      if (span < 5.0) continue;
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      let nx = dz / span, nz = -dx / span;
      // Ensure outward normal points away from pavilion centroid
      if ((mx - pb.x) * nx + (mz - pb.z) * nz < 0) { nx = -nx; nz = -nz; }
      const ang = Math.atan2(nx, nz);
      const ux = nz, uz = -nx;
      const bays = Math.max(1, Math.floor((span - 2.0) / 5.4));
      const pitch = (span - 1.6) / bays;
      // Continuous Old Gold & charcoal concourse frieze band
      m.box(span - 0.3, 0.42, 0.24, mx + nx * 0.14, topY - 0.72, mz + nz * 0.14, P.black, 0, ang);
      m.box(span - 0.3, 0.14, 0.28, mx + nx * 0.16, topY - 0.46, mz + nz * 0.16, P.gold, 3, ang);
      for (let bi = 0; bi <= bays; bi++) {
        const u = -((bays) * 0.5) * pitch + bi * pitch;
        const px = mx + ux * u + nx * 0.18, pz = mz + uz * u + nz * 0.18;
        m.box(0.58, pavH - 0.3, 0.36, px, pb.y + pavH * 0.5, pz, P.brickDeep, 1, ang);
        if (bi < bays) {
          const bu = u + pitch * 0.5;
          const bx2 = mx + ux * bu + nx * 0.12, bz2 = mz + uz * bu + nz * 0.12;
          // Recessed ticket/concession bay window or steel concourse gate grille
          m.box(pitch * 0.56, 2.45, 0.22, bx2, pb.y + 2.85, bz2, isCenterGate ? P.black : P.glassDark, isCenterGate ? 0 : 6, ang);
          m.box(pitch * 0.62, 0.24, 0.30, bx2, pb.y + 4.18, bz2, P.limestone, 3, ang);
        }
      }
    }
    // Compact rooftop mechanical penthouse unit
    m.box(4.2, 1.15, 2.8, pb.x, topY + 0.65, pb.z, P.steelLight, 2, fieldYaw);
  }

  // East-side wrought-iron stadium perimeter security gates spanning the breezeways between pavilions
  // (skip sGate = 56.5 so the north exit of the walk-through Tyler Trent Student Gate opens cleanly to the concourse!)
  for (const sGate of [-62.0, -16.5, 10.5]) {
    const [gx, gz] = worldXZ(87.2, sGate);
    const gy = world.ground(gx, gz);
    m.box(0.32, 3.4, 9.6, gx, gy + 1.7, gz, P.black, 0, fieldYaw);
    m.box(0.46, 0.22, 9.8, gx, gy + 3.45, gz, P.gold, 3, fieldYaw);
    for (const ds of [-4.6, 0, 4.6]) {
      const [px, pz] = worldXZ(87.2, sGate + ds);
      const py = world.ground(px, pz);
      m.box(0.95, 4.1, 0.95, px, py + 2.05, pz, P.brickDeep, 1, fieldYaw);
      m.box(1.12, 0.26, 1.12, px, py + 4.22, pz, P.limestone, 3, fieldYaw);
    }
  }

  // --- A2b. TYLER TRENT STUDENT GATE (FORMER GATE E) & 2ND-FLOOR CONCOURSE GRAND STAIRCASE (1095763315) ---
  // Authentic monumental open-air brick, steel, Indiana-limestone & Old Gold student entrance
  // at the SE corner of Ross-Ade Stadium along John R. Wooden Dr, dedicated Sept. 7, 2019 in
  // honor of Purdue superfan Tyler Trent ("T2"). Students climb the lower plaza steps through the
  // iconic T2 archway and then ascend a steep 2-story concrete & Old Gold grand staircase (+5.3m)
  // directly onto the elevated 2nd-floor Ross-Ade Stadium concourse deck (y = 22.95m).
  const gateOx = TT_OX, gateOz = TT_OZ;
  const gUx = TT_UX, gUz = TT_UZ;
  const gVx = TT_VX, gVz = TT_VZ;
  const gateYaw = Math.atan2(gVx, gVz); // ~+0.0938 rad (front face points SSE directly toward Mackey Plaza)
  const gXZ = (u, v) => [gateOx + u * gUx + v * gVx, gateOz + u * gUz + v * gVz];
  // True natural earth elevation beneath the elevated staircase & 2nd-floor concourse deck
  // (exact match to DEM baseGround: 4.14m at v=+28 -> 6.02m at v=0 -> 7.36m at v=-20 -> 7.84m at v=-28)
  const gEarth = (u, v) => {
    const t = Math.max(0, Math.min(1, (28 - v) / 56));
    return 4.14 + t * 3.70;
  };
  const gBox = (w, h, d, u, y, v, color, finish = 0, extraYaw = 0) => {
    const [wx, wz] = gXZ(u, v);
    m.box(w, h, d, wx, y, wz, color, finish, gateYaw + extraYaw);
  };
  const gGlow = (w, h, d, u, y, v, extraYaw = 0) => {
    const [wx, wz] = gXZ(u, v);
    const g = new T.BoxGeometry(w, h, d);
    g.rotateY(gateYaw + extraYaw);
    g.translate(wx, y, wz);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    glowParts.push(nonIdx);
  };

  // 1) Grand Open-Air Student Staircase climbing continuously from Mackey Plaza (14.55m) through
  //    the Tyler Trent Gate archway (17.65m) all the way up to the 2nd-Floor Concourse Deck (22.95m)!
  for (const fl of TYLER_TRENT_FLIGHTS) {
    const stepLen = (fl.vStart - fl.vEnd) / fl.steps;
    const stepRise = (fl.yEnd - fl.yStart) / fl.steps;
    for (let s = 0; s < fl.steps; s++) {
      const vc = fl.vStart - (s + 0.5) * stepLen;
      const treadTop = fl.yStart + (s + 1) * stepRise;
      // Solid monolithic concrete step block extending cleanly down to earth/structural soffit (zero gaps!)
      const earthY = Math.min(gEarth(-3.4, vc), gEarth(0, vc), gEarth(3.4, vc)) - 0.85;
      const treadBot = fl.goldAccent ? Math.max(earthY, treadTop - 1.35) : earthY;
      const th = Math.max(0.45, treadTop - treadBot);
      gBox(6.95, th, stepLen + 0.08, 0, treadBot + th * 0.5, vc, P.concrete, 4);
      // Crisp vertical riser contrast face + anti-slip nosing along front edge of every step
      if (fl.goldAccent) {
        // Bold Purdue Old Gold & charcoal riser accents proud on the vertical face of the steep 2nd-floor climb
        gBox(6.90, stepRise * 0.62, 0.05, 0, treadTop - stepRise * 0.50, vc + stepLen * 0.515, s % 2 === 0 ? P.gold : P.black, s % 2 === 0 ? 3 : 0);
        gBox(6.92, 0.04, 0.07, 0, treadTop + 0.008, vc + stepLen * 0.48, P.steel, 0);
      } else {
        gBox(6.90, 0.04, 0.07, 0, treadTop + 0.008, vc + stepLen * 0.47, P.steel, 0);
      }
    }
    // Solid brick-and-concrete structural undercroft wall beneath the steep upper 2nd-floor flights
    if (fl.goldAccent) {
      const stepsU = 6;
      const segV = (fl.vStart - fl.vEnd) / stepsU;
      for (let ui = 0; ui < stepsU; ui++) {
        const vMid = fl.vStart - (ui + 0.5) * segV;
        const deckY = tylerTrentProfileY(vMid);
        const soffitY = deckY - 0.85;
        const botY = gEarth(0, vMid) - 0.90;
        if (soffitY > botY + 0.2) {
          // Solid structural undercroft core + flanking brick blind-arcade walls down to street earth
          gBox(6.65, soffitY - botY, segV + 0.12, 0, (soffitY + botY) * 0.5, vMid, P.brickDeep, 1);
          // Indiana-limestone base plinth wrapping the exposed outer stair-tower flanks
          const plTop = botY + 1.95;
          if (plTop < soffitY) {
            gBox(7.25, plTop - botY, segV + 0.14, 0, (plTop + botY) * 0.5, vMid, P.limestone, 3);
          }
        }
      }
    }
  }

  // Wide brushed-limestone intermediate landings, archway threshold plaza, and elevated mid-story landing
  const stairLandings = [
    { v0: 19.85, v1: 17.35, w: 7.05, y: 5.05, elevated: false },
    { v0: 10.65, v1: 8.15,  w: 7.05, y: 5.85, elevated: false },
    { v0: 2.05,  v1: -2.05, w: 8.60, y: 6.55, elevated: false }, // Archway threshold plaza
    { v0: -9.95, v1: -12.45, w: 7.15, y: 9.75, elevated: true }, // Elevated mid-story overlook landing (+3.0m above street)
  ];
  for (const ld of stairLandings) {
    const vc = (ld.v0 + ld.v1) * 0.5;
    const len = ld.v0 - ld.v1;
    const bot = Math.min(gEarth(-3.4, vc), gEarth(3.4, vc)) - 0.90;
    if (ld.elevated) {
      // Concrete deck slab + deep red-brick & limestone supporting undercroft pier block
      gBox(ld.w, 0.52, len + 0.18, 0, ld.y - 0.26, vc, P.limestone, 4);
      gBox(ld.w - 0.25, ld.y - 0.52 - bot, len + 0.12, 0, (ld.y - 0.52 + bot) * 0.5, vc, P.brick, 1);
      gBox(ld.w + 0.12, 1.35, len + 0.18, 0, bot + 0.68, vc, P.limestone, 3);
    } else {
      gBox(ld.w, ld.y - bot, len + 0.18, 0, (ld.y + bot) * 0.5, vc, P.limestone, 4);
    }
  }

  // Flanking Indiana-limestone & red-brick cheek/parapet walls rising steeply with the 2nd-floor staircase
  for (const side of [-1, 1]) {
    const uWall = side * 3.78;
    // Lower approach stepped limestone cheek walls (v = 26.6 -> 1.4)
    for (let si = 0; si < 8; si++) {
      const vA = 26.6 - (si / 8) * 25.2;
      const vB = 26.6 - ((si + 1) / 8) * 25.2;
      const vc = (vA + vB) * 0.5;
      const segL = Math.abs(vA - vB) + 0.12;
      const sy = tylerTrentProfileY(vc);
      const wTop = sy + 1.05;
      const wBot = gEarth(uWall, vc) - 0.85;
      gBox(0.64, wTop - wBot, segL, uWall, (wTop + wBot) * 0.5, vc, P.limestone, 3);
      gBox(0.76, 0.14, segL + 0.08, uWall, wTop + 0.07, vc, P.stoneTrim, 3);
    }
    // Upper 2nd-floor grand-stair tower red-brick & limestone parapet walls (v = -1.6 -> -20.4)
    for (let si = 0; si < 10; si++) {
      const vA = -1.6 - (si / 10) * 18.8;
      const vB = -1.6 - ((si + 1) / 10) * 18.8;
      const vc = (vA + vB) * 0.5;
      const segL = Math.abs(vA - vB) + 0.14;
      const sy = tylerTrentProfileY(vc);
      const wTop = sy + 1.18;
      const wBot = gEarth(uWall, vc) - 0.85;
      // Full-height brick stair-tower side wall + limestone coping cap + gold accent band
      gBox(0.68, wTop - wBot, segL, uWall, (wTop + wBot) * 0.5, vc, P.brick, 1);
      gBox(0.80, 0.18, segL + 0.08, uWall, wTop + 0.09, vc, P.limestone, 3);
      gBox(0.74, 0.12, segL + 0.04, uWall, sy - 0.18, vc, P.gold, 3);
    }
    // Illuminated brick-and-limestone lantern piers at plaza foot, mid-landings, elevated landing & 2nd-floor stairhead
    for (const vp of [26.4, 18.6, 9.4, -11.2, -20.4]) {
      const sy = tylerTrentProfileY(vp);
      const pTop = sy + 1.72;
      const pBot = gEarth(uWall, vp) - 0.85;
      gBox(0.96, pTop - pBot, 0.96, uWall, (pTop + pBot) * 0.5, vp, P.brickDeep, 1);
      gBox(1.12, 0.18, 1.12, uWall, pTop + 0.09, vp, P.limestone, 3);
      gBox(0.32, 0.30, 0.32, uWall, pTop + 0.33, vp, P.steel, 0);
      gGlow(0.24, 0.22, 0.24, uWall, pTop + 0.33, vp);
      gBox(0.40, 0.08, 0.40, uWall, pTop + 0.50, vp, P.bronze, 0);
    }
  }

  // Brushed-steel triple handrails following the EXACT true rise-over-run pitch of all 5 flights!
  for (const fl of TYLER_TRENT_FLIGHTS) {
    const y0 = fl.yStart + 0.98;
    const y1 = fl.yEnd + 0.98;
    const run = fl.vStart - fl.vEnd;
    const rise = y1 - y0;
    const len = Math.hypot(run, rise);
    const pitch = Math.atan2(rise, run);
    const vm = (fl.vStart + fl.vEnd) * 0.5;
    const ym = (y0 + y1) * 0.5;
    for (const uRail of [-3.22, 0, 3.22]) {
      const [rx, rz] = gXZ(uRail, vm);
      const rg = new T.BoxGeometry(0.08, 0.08, len);
      rg.rotateX(pitch);
      rg.rotateY(gateYaw);
      rg.translate(rx, ym, rz);
      m.add(rg, P.steel, 0);
      // Lower mid-bar rail on steep upper 2nd-floor flights
      if (fl.goldAccent) {
        const rg2 = new T.BoxGeometry(0.05, 0.05, len);
        rg2.rotateX(pitch);
        rg2.rotateY(gateYaw);
        rg2.translate(rx, ym - 0.34, rz);
        m.add(rg2, P.steel, 0);
      }
      const postCount = fl.goldAccent ? 4 : 3;
      for (let pi = 0; pi < postCount; pi++) {
        const frac = postCount === 1 ? 0.5 : pi / (postCount - 1);
        const vp = fl.vStart - 0.25 - frac * (run - 0.50);
        const py = tylerTrentProfileY(vp);
        gBox(0.07, 1.02, 0.07, uRail, py + 0.49, vp, P.steel, 0);
      }
    }
  }

  // 1b) ELEVATED 2ND-FLOOR ROSS-ADE STADIUM CONCOURSE DECK (v = -20.4 -> -28.8, u = -9.6..+5.4, y = 22.95m!)
  const deckY = TYLER_TRENT_CONCOURSE_Y;
  const deckV0 = -20.4, deckV1 = -28.8;
  const deckVc = (deckV0 + deckV1) * 0.5; // -24.6
  const deckLen = deckV0 - deckV1;        // 8.4m
  const deckU0 = -9.6, deckU1 = 5.4;
  const deckUc = (deckU0 + deckU1) * 0.5; // -2.1
  const deckW = deckU1 - deckU0;          // 15.0m
  const deckEarth = gEarth(deckUc, deckVc) - 0.85;
  // Thick brushed-concrete 2nd-floor concourse deck slab + structural fascia girder + Old Gold frieze band
  gBox(deckW, 0.62, deckLen + 0.2, deckUc, deckY - 0.31, deckVc, P.concrete, 4);
  gBox(deckW + 0.24, 0.34, deckLen + 0.34, deckUc, deckY - 0.14, deckVc, P.limestone, 3);
  gBox(deckW + 0.28, 0.16, deckLen + 0.38, deckUc, deckY - 0.44, deckVc, P.gold, 3);
  // 2-story monumental red-brick & Indiana-limestone supporting arcade columns & cross-beams down to ground
  for (const uc of [-8.8, -4.4, 0.2, 4.75]) {
    for (const vc of [-20.9, -24.6, -28.2]) {
      const cBot = gEarth(uc, vc) - 0.85;
      const cTop = deckY - 0.58;
      gBox(1.18, cTop - cBot, 1.18, uc, (cTop + cBot) * 0.5, vc, P.brickDeep, 1);
      gBox(1.36, 1.45, 1.36, uc, cBot + 0.72, vc, P.limestone, 3);
      gBox(1.34, 0.28, 1.34, uc, cTop - 0.14, vc, P.limestone, 3);
    }
  }
  // Structural longitudinal concrete beams tying the arcade columns under the 2nd-floor deck
  for (const uc of [-4.4, 0.2, 4.75]) {
    gBox(0.68, 0.72, deckLen, uc, deckY - 0.96, deckVc, P.concrete, 4);
  }
  // Recessed dark masonry concourse service core beneath the inner half of the deck (ground floor undercroft)
  gBox(9.2, deckY - 0.62 - deckEarth, deckLen - 0.8, -4.4, (deckY - 0.62 + deckEarth) * 0.5, deckVc, P.brick, 1);
  // Warm under-deck soffit downlights illuminating the street-level arcade
  for (const vc of [-22.6, -26.4]) {
    gGlow(0.45, 0.08, 0.45, 2.5, deckY - 0.64, vc);
  }

  // Perimeter 2nd-floor concourse balcony guardrails (1.18m tall) overlooking John R. Wooden Dr & stairhead
  // East balcony railing (u = +5.22, v = -20.4..-28.6)
  gBox(0.28, 0.26, deckLen, 5.22, deckY + 0.13, deckVc, P.limestone, 3);
  gBox(0.10, 0.08, deckLen, 5.22, deckY + 1.16, deckVc, P.steel, 0);
  gBox(0.06, 0.05, deckLen, 5.22, deckY + 0.72, deckVc, P.steel, 0);
  for (let vi = 0; vi <= 7; vi++) {
    const vp = deckV0 - (vi / 7) * deckLen;
    gBox(0.07, 1.16, 0.07, 5.22, deckY + 0.58, vp, P.steel, 0);
  }
  // South balcony railings flanking the stairhead (u = -9.4..-3.85 and u = +3.85..+5.25 at v = -20.45)
  for (const [ua, ub] of [[-9.4, -3.85], [3.85, 5.25]]) {
    const uw = ub - ua, uMid = (ua + ub) * 0.5;
    gBox(uw, 0.26, 0.28, uMid, deckY + 0.13, -20.45, P.limestone, 3);
    gBox(uw, 0.08, 0.10, uMid, deckY + 1.16, -20.45, P.steel, 0);
    gBox(uw, 0.05, 0.06, uMid, deckY + 0.72, -20.45, P.steel, 0);
    const posts = Math.max(2, Math.round(uw / 1.3));
    for (let pi = 0; pi <= posts; pi++) {
      gBox(0.07, 1.16, 0.07, ua + (pi / posts) * uw, deckY + 0.58, -20.45, P.steel, 0);
    }
  }
  // Tall 2nd-floor stadium concourse lamp posts lighting the upper deck at dusk/night
  for (const [lu, lv] of [[4.85, -21.0], [4.85, -27.8], [-4.2, -20.9]]) {
    gBox(0.16, 4.1, 0.16, lu, deckY + 2.05, lv, P.black, 0);
    gBox(0.44, 0.14, 0.44, lu, deckY + 4.15, lv, P.bronze, 0);
    gGlow(0.36, 0.26, 0.36, lu, deckY + 3.96, lv);
  }

  // West 2nd-floor Ross-Ade Stadium Concourse Entry Portal (u = -8.65, OPEN walk-through framed by twin brick piers + overhead header!)
  for (const pv of [-21.15, -28.05]) {
    gBox(1.25, 4.95, 1.35, -8.95, deckY + 2.48, pv, P.brickDeep, 1);
    gBox(1.42, 0.34, 1.52, -8.95, deckY + 5.02, pv, P.limestone, 3);
  }
  gBox(1.25, 1.15, 8.2, -8.95, deckY + 4.38, deckVc, P.brickDeep, 1);
  gBox(1.42, 0.38, 8.4, -8.95, deckY + 5.10, deckVc, P.limestone, 3);
  gBox(0.32, 0.92, 6.2, -8.32, deckY + 4.25, deckVc, P.black, 0);
  gBox(0.36, 0.12, 6.4, -8.30, deckY + 4.76, deckVc, P.gold, 3);
  const concoursePortalBanner = makeBannerMesh(
    (ctx, w, h) => {
      ctx.fillStyle = '#15181d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cfb991';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 10, w, 10);
      ctx.fillStyle = '#e5cc96';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 44px Georgia, serif';
      ctx.fillText('2ND FLOOR CONCOURSE · STUDENT SECTIONS', w / 2, h * 0.52, w - 40);
    },
    768,
    128,
    5.8,
    0.82,
    { emissive: true, emissiveIntensity: 0.32, name: 'Ross-Ade 2nd Floor Concourse Portal Sign' }
  );
  if (concoursePortalBanner) {
    const [bx, bz] = gXZ(-8.12, deckVc);
    concoursePortalBanner.mesh.position.set(bx, deckY + 4.25, bz);
    concoursePortalBanner.mesh.rotation.y = gateYaw + Math.PI * 0.5;
    group.add(concoursePortalBanner.mesh);
    glowMaterials.push({ mat: concoursePortalBanner.mat, day: 0.16, night: 0.85 });
  }
  // 2nd-floor concession awning & glazed storefront angled (-0.154 rad) flush against Pavilion 1095763314 south brick wall
  gBox(6.4, 0.26, 1.30, -3.4, deckY + 3.45, -28.55, P.black, 0, -0.154);
  gBox(6.5, 0.10, 1.38, -3.4, deckY + 3.60, -28.55, P.gold, 3, -0.154);
  gBox(5.2, 2.85, 0.28, -3.4, deckY + 1.45, -29.08, P.glassDark, 6, -0.154);
  gGlow(4.6, 0.12, 0.32, -3.4, deckY + 3.28, -28.62, -0.154);

  // 2) Monumental Walk-Through TYLER TRENT STUDENT GATE Brick & Steel Archway (v = 0.0, seated on archway plaza y = 6.55m)
  const gTop = 6.55;
  const pierU = 4.45;
  const pierH = 8.95;
  const archClearY = gTop + 5.85; // 5.85m tall unobstructed portal framing the steep 2nd-floor staircase rising to y = 12.95m behind it!
  for (const side of [-1, 1]) {
    const uP = side * pierU;
    const py = gEarth(uP, 0);
    // Heavy dressed Indiana-limestone plinth grounded 1.3m deep into slope
    const plTop = gTop + 1.55;
    const plBot = py - 1.3;
    gBox(2.32, plTop - plBot, 2.32, uP, (plTop + plBot) * 0.5, 0, P.limestone, 3);
    gBox(2.44, 0.22, 2.44, uP, plTop + 0.11, 0, P.stoneTrim, 3);
    // Tall Purdue red-brick gate pier shaft + corner pilasters + Old Gold inlay bands
    const shaftTop = gTop + pierH;
    gBox(1.96, shaftTop - plTop, 1.96, uP, (shaftTop + plTop) * 0.5, 0, P.brick, 1);
    for (const cu of [-0.92, 0.92]) {
      for (const cv of [-0.92, 0.92]) {
        gBox(0.28, shaftTop - plTop - 0.2, 0.28, uP + cu, (shaftTop + plTop) * 0.5, cv, P.brickDeep, 1);
      }
    }
    gBox(2.08, 0.24, 2.08, uP, archClearY, 0, P.gold, 3);
    // Stepped Indiana-limestone pier cornice & pyramid monument cap
    gBox(2.40, 0.48, 2.40, uP, shaftTop + 0.24, 0, P.limestone, 3);
    gBox(2.00, 0.34, 2.00, uP, shaftTop + 0.65, 0, P.stoneTrim, 3);
    gBox(1.25, 0.22, 1.25, uP, shaftTop + 0.92, 0, P.bronze, 0);
    // Bronze architectural sconce uplights on south & inner pier faces
    gBox(0.26, 0.48, 0.22, uP, gTop + 3.75, 1.06, P.bronze, 0);
    gGlow(0.18, 0.32, 0.14, uP, gTop + 3.75, 1.12);
    // Cast-bronze memorial plaque backing frame on south front face of each gate pier
    gBox(1.28, 1.56, 0.12, uP, gTop + 2.45, 1.03, P.bronze, 0);
  }

  // Overhead structural black-steel & brick archway header + sculpted circular arch ribs
  gBox(pierU * 2 + 1.8, 1.85, 1.85, 0, archClearY + 1.02, 0, P.black, 0);
  gBox(pierU * 2 + 2.2, 0.34, 2.15, 0, archClearY + 2.04, 0, P.limestone, 3);
  gBox(pierU * 2 + 2.0, 0.20, 2.02, 0, archClearY + 0.08, 0, P.gold, 3);
  // Sculpted segmented steel & Old Gold arch curving gracefully above the 6.9m clear student portal
  const archSpan = 3.55;
  const archSegs = 10;
  for (let ai = 0; ai < archSegs; ai++) {
    const a0 = (ai / archSegs) * Math.PI;
    const a1 = ((ai + 1) / archSegs) * Math.PI;
    const am = (a0 + a1) * 0.5;
    const uA = Math.cos(am) * archSpan;
    const yA = archClearY + 1.95 + Math.sin(am) * 1.40;
    const segW = Math.hypot((Math.cos(a1) - Math.cos(a0)) * archSpan, (Math.sin(a1) - Math.sin(a0)) * 1.40) + 0.14;
    const tilt = Math.atan2((Math.sin(a1) - Math.sin(a0)) * 1.40, (Math.cos(a1) - Math.cos(a0)) * archSpan);
    const [ax, az] = gXZ(uA, 0);
    const ag = new T.BoxGeometry(segW, 0.34, 0.56);
    ag.rotateZ(tilt);
    ag.rotateY(gateYaw);
    ag.translate(ax, yA, az);
    m.add(ag, P.steel, 0);
    // Inner Purdue Old Gold arch trim bar
    const gg = new T.BoxGeometry(segW, 0.14, 0.64);
    gg.rotateZ(tilt);
    gg.rotateY(gateYaw);
    gg.translate(ax, yA - 0.18, az);
    m.add(gg, P.gold, 3);
  }
  // Central crowning charcoal-and-gold T2 medallion plinth seated proudly ABOVE & in front of the arch peak!
  const medY = archClearY + 3.65;
  gBox(1.88, 1.88, 0.72, 0, medY, 0.08, P.black, 0);
  gBox(2.02, 0.14, 0.78, 0, medY + 0.98, 0.08, P.gold, 3);
  gBox(2.02, 0.14, 0.78, 0, medY - 0.98, 0.08, P.gold, 3);
  // Warm archway soffit downlights illuminating the student walk-through threshold
  for (const lu of [-2.4, 0, 2.4]) {
    gGlow(0.45, 0.08, 0.45, lu, archClearY - 0.06, 0);
  }

  // Crisp illuminated "TYLER TRENT STUDENT GATE" archway signage sized cleanly (6.72m) inside the 6.94m clear pier span!
  const drawTrentArchSign = (ctx, w, h) => {
    ctx.fillStyle = '#15181d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#cfb991';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.strokeStyle = '#9b8358';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 20, w - 28, h - 40);
    ctx.fillStyle = '#e5cc96';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 58px Georgia, "Times New Roman", serif';
    ctx.fillText('TYLER TRENT STUDENT GATE', w / 2, h * 0.43, w - 64);
    ctx.fillStyle = '#f2eadb';
    ctx.font = '700 28px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('ROSS-ADE STADIUM   ·   FOREVER OUR CAPTAIN   ·   T2', w / 2, h * 0.76, w - 64);
  };
  const trentGateFront = makeBannerMesh(drawTrentArchSign, 1024, 224, 6.72, 1.56, {
    emissive: true,
    emissiveIntensity: 0.34,
    name: 'Tyler Trent Student Gate Sign (South)',
  });
  if (trentGateFront) {
    const [sx, sz] = gXZ(0, 0.98);
    trentGateFront.mesh.position.set(sx, archClearY + 1.02, sz);
    trentGateFront.mesh.rotation.y = gateYaw;
    group.add(trentGateFront.mesh);
    glowMaterials.push({ mat: trentGateFront.mat, day: 0.16, night: 0.85 });
  }
  const trentGateBack = makeBannerMesh(drawTrentArchSign, 1024, 224, 6.72, 1.56, {
    emissive: true,
    emissiveIntensity: 0.25,
    name: 'Tyler Trent Student Gate Sign (North)',
  });
  if (trentGateBack) {
    const [sx, sz] = gXZ(0, -0.98);
    trentGateBack.mesh.position.set(sx, archClearY + 1.02, sz);
    trentGateBack.mesh.rotation.y = gateYaw + Math.PI;
    group.add(trentGateBack.mesh);
    glowMaterials.push({ mat: trentGateBack.mat, day: 0.12, night: 0.75 });
  }
  // Signature "T2" Gold Medallion Badge crowning the archway peak (front & back faces proud of arch rib!)
  const drawT2Crest = (ctx, w, h) => {
    ctx.fillStyle = '#15181d';
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2);
    ctx.fillStyle = '#1c2026';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#dfc68c';
    ctx.stroke();
    ctx.fillStyle = '#dfc68c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 124px Georgia, "Times New Roman", serif';
    ctx.fillText('T2', w / 2, h * 0.52);
  };
  const t2CrestFront = makeBannerMesh(drawT2Crest, 256, 256, 1.70, 1.70, {
    emissive: true,
    emissiveIntensity: 0.36,
    name: 'Tyler Trent T2 Crest (South)',
  });
  if (t2CrestFront) {
    const [mx, mz] = gXZ(0, 0.48);
    t2CrestFront.mesh.position.set(mx, medY, mz);
    t2CrestFront.mesh.rotation.y = gateYaw;
    group.add(t2CrestFront.mesh);
    glowMaterials.push({ mat: t2CrestFront.mat, day: 0.18, night: 0.90 });
  }
  const t2CrestBack = makeBannerMesh(drawT2Crest, 256, 256, 1.70, 1.70, {
    emissive: true,
    emissiveIntensity: 0.28,
    name: 'Tyler Trent T2 Crest (North)',
  });
  if (t2CrestBack) {
    const [mx, mz] = gXZ(0, -0.32);
    t2CrestBack.mesh.position.set(mx, medY, mz);
    t2CrestBack.mesh.rotation.y = gateYaw + Math.PI;
    group.add(t2CrestBack.mesh);
    glowMaterials.push({ mat: t2CrestBack.mat, day: 0.14, night: 0.80 });
  }
  // Commemorative bronze memorial plaques on both flanking brick piers (with crisp margin padding)
  const plaqueTexts = [
    [-pierU, ['TYLER TRENT', '1998 – 2019', 'FOREVER OUR', 'CAPTAIN', 'T2']],
    [pierU, ['TYLER TRENT', 'STUDENT GATE', 'DEDICATED', 'SEPT. 7, 2019', 'BOILER UP!']],
  ];
  for (const [uP, lines] of plaqueTexts) {
    const pl = makeBannerMesh(
      (ctx, w, h) => {
        ctx.fillStyle = '#231e18';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#cfb991';
        ctx.lineWidth = 10;
        ctx.strokeRect(12, 12, w - 24, h - 24);
        ctx.fillStyle = '#e6ce97';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        lines.forEach((line, idx) => {
          ctx.font = idx === 0 || idx === 4 ? '900 26px Georgia, serif' : '700 22px "Helvetica Neue", Arial, sans-serif';
          ctx.fillText(line, w / 2, 56 + idx * 52, w - 44);
        });
      },
      256,
      320,
      1.16,
      1.42,
      { emissive: true, emissiveIntensity: 0.16, name: 'Tyler Trent Memorial Plaque' }
    );
    if (pl) {
      const [px, pz] = gXZ(uP, 1.11);
      pl.mesh.position.set(px, gTop + 2.45, pz);
      pl.mesh.rotation.y = gateYaw;
      group.add(pl.mesh);
      glowMaterials.push({ mat: pl.mat, day: 0.08, night: 0.55 });
    }
  }

  // 3) Open-Air Threshold Ticket-Scanner Stanchions at v = -1.4 (seated flush on the archway threshold plaza at y = 6.55m)
  for (const uStan of [-3.05, -1.85, 1.85, 3.05]) {
    const sy = 6.55;
    gBox(0.24, 1.38, 0.52, uStan, sy + 0.69, -1.4, P.black, 0);
    gBox(0.28, 0.10, 0.56, uStan, sy + 1.40, -1.4, P.gold, 3);
    gGlow(0.16, 0.06, 0.16, uStan, sy + 1.46, -1.4);
  }

  // --- A3. MASSIVE 160-FOOT AMERICA250 FLAGPOLE AT SE CORNER OF ROSS-ADE STADIUM ---
  // Dedicated April 29, 2026: 152-ft (46.3m) tapered aluminum pole atop an 8-ft (2.44m)
  // elevated landscaped rise (total 160 ft / 48.8m, matching the Purdue Bell Tower!) flying
  // a giant 30x50-ft (9.14m x 15.24m) American flag overlooking John R. Wooden Dr & the bowl.
  const [fpX, fpZ] = worldXZ(53.0, 72.5);
  const fpG = world.ground(fpX, fpZ);
  // 8-ft (2.44m) terraced circular landscaped grass & Indiana limestone mound
  m.cyl(6.2, 6.5, 0.95, fpX, fpG + 0.22, fpZ, P.limestone, 3, 20);
  m.cyl(3.25, 5.95, 2.15, fpX, fpG + 1.38, fpZ, '#4a6b3e', 4, 20); // manicured grassy rise
  m.cyl(3.35, 3.45, 0.34, fpX, fpG + 2.42, fpZ, P.limestone, 3, 18); // circular stone monument cap
  // Octagonal Indiana limestone & bronze dedication plinth + 3 ground uplight fixtures
  m.cyl(1.42, 1.62, 1.05, fpX, fpG + 3.05, fpZ, P.limestone, 3, 8);
  m.cyl(1.52, 1.52, 0.18, fpX, fpG + 3.62, fpZ, P.bronze, 0, 8);
  for (let li = 0; li < 3; li++) {
    const la = (li / 3) * Math.PI * 2 + 0.4;
    const ux = fpX + Math.cos(la) * 2.45, uz = fpZ + Math.sin(la) * 2.45;
    m.cyl(0.20, 0.24, 0.42, ux, fpG + 2.75, uz, P.steel, 0, 6);
    addGlowBox(0.24, 0.08, 0.24, 53.0 + Math.cos(la) * 2.45, 72.5 + Math.sin(la) * 2.45, (fpG - fieldY) + 2.98);
  }
  // 152-ft (46.3m) tapered satin-aluminum mast rising from +2.44m rise to +48.8m (160 ft total!)
  const poleBaseY = fpG + 2.44;
  const poleH = 46.36;
  const poleTopY = poleBaseY + poleH;
  m.cyl(0.20, 0.56, poleH, fpX, poleBaseY + poleH * 0.5, fpZ, '#cfd5dc', 0, 12);
  // Gold anodized sphere finial & halyard truck crowning the 160-ft mast
  m.cyl(0.32, 0.24, 0.38, fpX, poleTopY + 0.12, fpZ, P.goldBright, 3, 10);
  const finialGeo = new T.SphereGeometry(0.58, 12, 10);
  finialGeo.translate(fpX, poleTopY + 0.78, fpZ);
  m.add(finialGeo, P.goldBright, 3);

  // Giant 30x50-ft (9.14m x 15.24m) American Flag with crisp 13-stripe + 50-star canvas & 3D breeze ripple
  if (typeof document !== 'undefined') {
    const flagCanvas = document.createElement('canvas');
    flagCanvas.width = 512;
    flagCanvas.height = 307;
    const fctx = flagCanvas.getContext('2d');
    const stripeH = flagCanvas.height / 13;
    for (let i = 0; i < 13; i++) {
      fctx.fillStyle = i % 2 === 0 ? '#b22234' : '#f4f4f0';
      fctx.fillRect(0, i * stripeH, flagCanvas.width, stripeH + 0.8);
    }
    const cantonW = flagCanvas.width * 0.40;
    const cantonH = stripeH * 7;
    fctx.fillStyle = '#1b3160';
    fctx.fillRect(0, 0, cantonW, cantonH);
    fctx.fillStyle = '#f6f6f2';
    for (let row = 0; row < 9; row++) {
      const cols = row % 2 === 0 ? 6 : 5;
      const yStar = ((row + 0.75) / 9.5) * cantonH;
      for (let col = 0; col < cols; col++) {
        const xStar = ((col + (row % 2 === 0 ? 0.5 : 1.0)) / 6) * cantonW;
        fctx.beginPath();
        fctx.arc(xStar, yStar, 3.2, 0, Math.PI * 2);
        fctx.fill();
      }
    }
    const flagTex = new T.CanvasTexture(flagCanvas);
    flagTex.colorSpace = T.SRGBColorSpace;
    flagTex.anisotropy = 4;
    const flagMat = new T.MeshStandardMaterial({
      map: flagTex,
      emissiveMap: flagTex,
      emissive: new T.Color('#fff4e0'),
      emissiveIntensity: 0.06,
      roughness: 0.72,
      metalness: 0.02,
      side: T.DoubleSide,
    });
    const flagLen = 15.24; // 50 ft fly
    const flagH = 9.14;    // 30 ft hoist
    const flagGeo = new T.PlaneGeometry(flagLen, flagH, 16, 6);
    // Anchor hoist edge cleanly at x = 0 and sculpt an authentic billowing 3D wind wave
    const pos = flagGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + flagLen * 0.5;
      const y = pos.getY(i);
      const t = x / flagLen; // 0 at pole hoist -> 1 at trailing fly edge
      const waveZ = Math.sin(t * Math.PI * 2.6 - y * 0.22) * (0.12 + 0.95 * t * t);
      const droopY = y - 0.55 * t * t;
      pos.setXYZ(i, x, droopY, waveZ);
    }
    flagGeo.computeVertexNormals();
    const flagMesh = new T.Mesh(flagGeo, flagMat);
    flagMesh.name = 'Ross-Ade 160ft America250 Flag';
    // Fly proudly ESE across John R. Wooden Dr & visible across campus
    flagMesh.position.set(fpX, poleTopY - flagH * 0.5 - 0.65, fpZ);
    flagMesh.rotation.y = fieldYaw - 0.35;
    flagMesh.castShadow = false;
    flagMesh.receiveShadow = false;
    flagMesh.matrixAutoUpdate = false;
    flagMesh.updateMatrix();
    group.add(flagMesh);
    glowMaterials.push({ mat: flagMat, day: 0.04, night: 0.42 });
  }

  // --- B. WEST PAVILION / SHIVELY CLUB & PRESS BOX TOWER (1193765873) ---
  // Spans E: -102..-77, S: -58..+52, rises proudly above West stands to y = 33.8m
  const pavE = -89.5;
  const pavS = -3.0;
  const pavLen = 108.0;
  const pavW = 22.5;
  lbox(pavW, 29.0, pavLen, pavE, pavS, 14.0, P.brick, 1);
  // Limestone plinth & intermediate belt courses
  lbox(pavW + 1.0, 2.6, pavLen + 1.0, pavE, pavS, 1.0, P.limestone, 3);
  for (const by of [14.5, 21.8, 28.4]) {
    lbox(pavW + 1.2, 0.72, pavLen + 1.2, pavE, pavS, by, P.limestone, 3);
  }
  // Upper Press Box / Shively Club cantilevered glass crown (E: -97..-74, y: 22.4..33.4)
  lbox(20.5, 10.6, 94.0, -84.2, pavS, 28.1, P.steel, 0);
  // 3 stacked panoramic luxury-suite & broadcast glass tiers facing the field (+E) & street (-E)
  for (const [gy, gh, fin] of [
    [24.4, 2.5, 5],
    [27.8, 2.6, 5],
    [31.1, 2.2, 6],
  ]) {
    lbox(0.28, gh, 90.0, -73.85, pavS, gy, fin === 5 ? P.glassWarm : P.glassCool, fin);
    lbox(0.28, gh, 84.0, -100.85, pavS, gy - 6.8, fin === 5 ? P.glassWarm : P.glassCool, fin);
    // Horizontal limestone spandrel bands
    lbox(21.4, 0.52, 95.0, -84.2, pavS, gy - gh * 0.5 - 0.26, P.limestone, 3);
  }
  // Vertical mullions & twin brick corner elevator/stair towers framing the Pavilion
  for (let s = -45; s <= 39; s += 9.5) {
    lbox(0.45, 10.8, 0.55, -73.7, s, 28.1, P.bronze, 0);
  }
  for (const ts of [-53.0, 47.0]) {
    lbox(23.8, 34.0, 12.5, pavE, ts, 16.5, P.brickDeep, 1);
    lbox(24.6, 0.9, 13.3, pavE, ts, 33.8, P.limestone, 3);
    lbox(0.35, 14.0, 4.6, pavE + 11.95, ts, 22.0, P.glassWarm, 5);
  }
  // Cantilevered Pavilion roof canopy + rooftop broadcast deck
  lbox(26.5, 1.15, 99.0, -83.2, pavS, 33.8, P.roofSlate, 2);
  lbox(27.2, 0.42, 99.8, -83.2, pavS, 34.45, P.gold, 3);
  lbox(8.0, 2.8, 28.0, -84.0, pavS, 35.8, P.steelLight, 2);

  // --- C. 2023 SOUTH END ZONE COMPLEX: 9-TIER STUDENT SECTION, TILLER TUNNEL & MONSTER HDR SCOREBOARD (1122575972) ---
  // Main South Concourse brick podium positioned cleanly BEHIND the 9-tier student bowl (E: -38..+35, S: +75.1..+91.7)
  const seE = -1.5;
  const seW = 73.0;
  lbox(seW, 13.5, 16.6, seE, 83.4, 6.2, P.brick, 1);
  lbox(seW + 1.0, 0.78, 17.5, seE, 83.4, 13.2, P.limestone, 3);
  // Under-bowl structural concrete/brick back support enclosure beneath Tiers 0-8 (s = 61..75, sloped undercroft!)
  lbox(53.4, 2.5, 5.2, -6.65, 63.2, 1.15, P.brickDeep, 1);
  lbox(63.8, 5.8, 9.6, seE, 70.2, 2.9, P.brickDeep, 1);
  // Tyler Trent Student Entrance south-facing glazed archway & limestone pediment
  lbox(22.0, 11.5, 3.2, seE, 92.2, 5.8, P.limestone, 3);
  lbox(16.0, 7.6, 1.2, seE, 93.4, 3.8, P.glassWarm, 5);
  lbox(24.0, 1.1, 4.6, seE, 92.6, 11.9, P.steel, 0);
  // Full-Height 9-Tier Steep South End Zone Safe-Standing Student Section (s = 61.4..74.2, rh = 2.40..12.80m!)
  // Tiers 0-2 notch cleanly west of Tiller Tunnel (e = -33.5..+20.2); Tiers 3-8 sweep continuously over Tiller Tunnel (e = -33.5..+30.5)!
  for (let r = 0; r < 9; r++) {
    const ry = 2.40 + r * 1.30;
    const rs = 61.40 + r * 1.60;
    const overTunnel = r >= 3;
    const tierW = overTunnel ? 64.0 : 53.7;
    const tierE = overTunnel ? seE : -6.65;
    lbox(tierW, 1.55, 1.72, tierE, rs, ry - 0.775, P.concrete, 4);
    lbox(tierW - 0.3, 0.24, 0.14, tierE, rs - 0.80, ry - 0.12, r % 2 === 0 ? P.gold : P.black, r % 2 === 0 ? 3 : 0);
    // Safe-standing steel barrier rail + slim Old Gold drink ledge along every single student tier!
    lbox(tierW - 0.4, 0.10, 0.10, tierE, rs - 0.74, ry + 0.96, P.steel, 0);
    lbox(tierW - 0.4, 0.06, 0.20, tierE, rs - 0.72, ry + 1.00, P.gold, 3);
    const eMin = tierE - tierW * 0.5 + 1.0;
    const eMax = tierE + tierW * 0.5 - 1.0;
    for (let pe = eMin; pe <= eMax; pe += 5.2) {
      lbox(0.07, 0.98, 0.07, pe, rs - 0.74, ry + 0.49, P.steel, 0);
    }
  }
  // 3 Crisp Concrete & Old Gold Vertical Stair Aisles climbing the full 9-tier South Student Section
  for (const eAisle of [-20.5, -1.5, 17.5]) {
    const aSteps = 27;
    const sA0 = 60.6, sA1 = 75.0;
    const dStep = (sA1 - sA0) / aSteps;
    for (let si = 0; si < aSteps; si++) {
      const f = (si + 0.5) / aSteps;
      const sc = sA0 + (si + 0.5) * dStep;
      const yTop = 2.40 + f * (13.25 - 2.40);
      lbox(2.15, 0.65, dStep + 0.10, eAisle, sc, yTop - 0.32, P.concrete, 4);
      lbox(2.10, 0.04, 0.07, eAisle, sc - dStep * 0.46, yTop + 0.01, P.gold, 3);
    }
    const rLen = Math.hypot(sA1 - sA0, 13.25 - 2.40);
    const rPitch = Math.atan2(13.25 - 2.40, sA1 - sA0);
    const gRail = new T.BoxGeometry(0.08, 0.08, rLen);
    gRail.rotateX(-rPitch);
    gRail.rotateY(fieldYaw);
    const [rx, ry, rz] = pt(eAisle, (sA0 + sA1) * 0.5, (2.40 + 13.25) * 0.5 + 0.98);
    gRail.translate(rx, ry, rz);
    m.add(gRail, P.steel, 0);
  }
  // Tiller Tunnel (walkable open-arch brick & Old Gold team entry portal at SE field corner -> Rohrman Field!)
  lbox(2.35, 5.6, 5.8, 21.45, 60.8, 2.8, P.brickDeep, 1);
  lbox(2.35, 5.6, 5.8, 29.55, 60.8, 2.8, P.brickDeep, 1);
  lbox(10.5, 1.35, 5.8, 25.5, 60.8, 5.15, P.brickDeep, 1);
  lbox(11.1, 0.65, 6.2, 25.5, 60.8, 5.95, P.gold, 3);

  // MONSTER 150ft x 56ft HDR VIDEO SCOREBOARD (48m wide x 17.6m tall housing at S=78.4, y: 15.1..33.0)
  const sbW = 48.0;
  const sbH = 17.6;
  const sbY = 24.4;
  const sbS = 78.4;
  // Twin sturdy architectural brick & limestone flanking support pylons framing the scoreboard
  for (const px of [-27.8, 24.8]) {
    lbox(5.2, 22.4, 5.4, px, sbS, 21.0, P.brickDeep, 1);
    lbox(5.8, 0.85, 6.0, px, sbS, 32.2, P.limestone, 3);
    lbox(4.2, 13.0, 0.3, px, sbS - 2.75, 23.4, P.gold, 3);
  }
  // Architectural charcoal climate-controlled scoreboard cabinet + gold Purdue header crown
  lbox(sbW, sbH, 4.4, seE, sbS, sbY, P.black, 0);
  lbox(sbW + 2.2, 2.4, 4.8, seE, sbS, sbY + sbH * 0.5 + 1.15, P.gold, 3);
  lbox(sbW + 1.4, 0.55, 4.7, seE, sbS, sbY - sbH * 0.5 - 0.28, P.limestone, 3);

  // Live HDR Video Scoreboard Display Canvas (North-facing into the stadium bowl)
  const jumbotron = makeBannerMesh(
    (ctx, w, h) => {
      // Deep charcoal HDR screen frame
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#13161b');
      grad.addColorStop(0.5, '#1d222a');
      grad.addColorStop(1, '#101216');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Gold perimeter trim & top header bar
      ctx.fillStyle = '#cfb991';
      ctx.fillRect(0, 0, w, 58);
      ctx.fillStyle = '#181a1f';
      ctx.font = '900 32px "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ROSS-ADE STADIUM   ·   HOME OF THE BOILERMAKERS', w / 2, 30);

      // Subtle golden stadium spotlight flare behind gold P
      const rad = ctx.createRadialGradient(w * 0.5, h * 0.56, 12, w * 0.5, h * 0.56, 210);
      rad.addColorStop(0, 'rgba(207, 185, 145, 0.42)');
      rad.addColorStop(1, 'rgba(207, 185, 145, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 58, w, h - 58);

      // Center gold P
      drawGoldP(ctx, w * 0.5, h * 0.54, 155);

      // Left score panel: PURDUE
      ctx.fillStyle = 'rgba(207, 185, 145, 0.14)';
      ctx.fillRect(36, 92, 290, 210);
      ctx.strokeStyle = '#cfb991';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 92, 290, 210);
      ctx.fillStyle = '#cfb991';
      ctx.font = '800 38px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('PURDUE', 181, 138);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 108px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('28', 181, 236);

      // Right score panel: VISITOR
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.fillRect(w - 326, 92, 290, 210);
      ctx.strokeStyle = '#7c8590';
      ctx.lineWidth = 3;
      ctx.strokeRect(w - 326, 92, 290, 210);
      ctx.fillStyle = '#c8d0d8';
      ctx.font = '800 36px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('GUEST', w - 181, 138);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 108px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('14', w - 181, 236);

      // Bottom game clock & down-and-distance strip
      ctx.fillStyle = '#090b0e';
      ctx.fillRect(24, h - 64, w - 48, 48);
      ctx.fillStyle = '#f2c96d';
      ctx.font = '800 28px monospace';
      ctx.fillText('Q4   02:14      ·      1ST & 10      ·      BOILER UP!', w / 2, h - 39);
    },
    1024,
    384,
    sbW - 2.4,
    sbH - 1.6,
    { emissive: true, emissiveIntensity: 0.45, name: 'Ross-Ade HDR Scoreboard' }
  );
  if (jumbotron) {
    const [jx, jy, jz] = pt(seE, sbS - 2.35, sbY);
    jumbotron.mesh.position.set(jx, jy, jz);
    jumbotron.mesh.rotation.y = fieldYaw + Math.PI;
    group.add(jumbotron.mesh);
    glowMaterials.push({ mat: jumbotron.mat, day: 0.36, night: 1.05 });
  }

  // South-facing rear architectural signage ("PURDUE" + gold P facing Cary Quad / campus)
  const rearSign = makeBannerMesh(
    (ctx, w, h) => {
      ctx.fillStyle = '#1b1e23';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cfb991';
      ctx.fillRect(0, 0, w, 18);
      ctx.fillRect(0, h - 18, w, 18);
      drawGoldP(ctx, 185, h * 0.52, 175);
      ctx.fillStyle = '#f2eadb';
      ctx.font = '900 112px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('ROSS-ADE', 310, h * 0.40, w - 335);
      ctx.fillStyle = '#cfb991';
      ctx.font = '800 54px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('STADIUM  ·  PURDUE FOOTBALL', 314, h * 0.72, w - 340);
    },
    1024,
    320,
    sbW - 4.0,
    sbH - 2.8,
    { emissive: true, emissiveIntensity: 0.25, name: 'Ross-Ade South Facade Sign' }
  );
  if (rearSign) {
    const [rx, ry, rz] = pt(seE, sbS + 2.35, sbY);
    rearSign.mesh.position.set(rx, ry, rz);
    rearSign.mesh.rotation.y = fieldYaw;
    group.add(rearSign.mesh);
    glowMaterials.push({ mat: rearSign.mat, day: 0.14, night: 0.75 });
  }

  // Pavilion & Tyler Trent Entrance crisp frieze signs
  const pavSign = makeBannerMesh(
    drawFriezeSign('ROSS-ADE PAVILION', '#21252b', '#f2ead8', '#cfb991'),
    768,
    128,
    34.0,
    2.4,
    { emissive: true, emissiveIntensity: 0.18, name: 'Ross-Ade Pavilion Sign' }
  );
  if (pavSign) {
    const [px, py, pz] = pt(-73.5, pavS, 33.9);
    pavSign.mesh.position.set(px, py, pz);
    pavSign.mesh.rotation.y = fieldYaw + Math.PI * 0.5;
    group.add(pavSign.mesh);
    glowMaterials.push({ mat: pavSign.mat, day: 0.1, night: 0.65 });
  }

  const southEntSign = makeBannerMesh(
    drawFriezeSign('ROSS-ADE STADIUM  ·  SOUTH ENTRANCE', '#23262b', '#cfb991', '#d4cbb8'),
    768,
    112,
    20.0,
    1.6,
    { emissive: true, emissiveIntensity: 0.18, name: 'Ross-Ade South Entrance Sign' }
  );
  if (southEntSign) {
    const [tx, ty, tz] = pt(seE, 94.6, 11.9);
    southEntSign.mesh.position.set(tx, ty, tz);
    southEntSign.mesh.rotation.y = fieldYaw;
    group.add(southEntSign.mesh);
    glowMaterials.push({ mat: southEntSign.mat, day: 0.08, night: 0.62 });
  }

  // --- D. AUTHENTIC ROSS-ADE STADIUM LED SPORTS LIGHTING SYSTEM ---
  // Calibrated to Purdue's $5.6M Huston Electric LED upgrade + Spring 2025 aerial:
  // 1) East Sideline: 11 slender galvanized-steel poles + continuous 360-ft ribbon catwalk truss (22 LED banks)
  // 2) West Pavilion: 360-ft rooftop LED lighting catwalk along field-facing Pavilion roof edge (22 LED banks)
  // 3) 4 Tall Corner Stadium LED Towers (NW, NE, SW, SE) flanking the north horseshoe & south end zone
  // 4) Sleek Purdue Old Gold mid-bowl & Rail Yard LED ribbon fascia trim
  const flarePositions = [];
  const beamSpecs = [];

  function addAngledLedBank(e, s, y, w, h, d, yawOffset, pitchRad) {
    const g = new T.BoxGeometry(w, h, d);
    g.rotateX(pitchRad);
    g.rotateY(fieldYaw + yawOffset);
    const [wx, wy, wz] = pt(e, s, y);
    g.translate(wx, wy, wz);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    glowParts.push(nonIdx);
  }

  // 1. East Sideline 11-Pole Continuous Ribbon Light Catwalk (E = 74.6, S = -44..+52)
  const eastPoleCount = 11;
  const eastS0 = -44.0, eastS1 = 52.0;
  for (let i = 0; i < eastPoleCount; i++) {
    const ls = eastS0 + (i / (eastPoleCount - 1)) * (eastS1 - eastS0);
    const [px, py, pz] = pt(74.8, ls, 28.6);
    m.cyl(0.24, 0.38, 12.2, px, py, pz, P.steelLight, 0, 6);
    // Horizontal cross-strut brace to upper rim
    lbox(1.8, 0.24, 0.24, 75.5, ls, 26.8, P.steel, 0);
  }
  // Continuous 98m galvanized steel ribbon catwalk truss & handrail atop the 11 East poles
  lbox(1.55, 0.36, 98.5, 74.4, 4.0, 33.8, P.steelLight, 0);
  lbox(0.22, 1.05, 98.5, 75.2, 4.0, 34.45, P.steel, 0);
  lbox(0.32, 0.32, 98.5, 73.7, 4.0, 34.85, P.steel, 0);
  // 22 crisp LED luminaire banks along the East ribbon catwalk pitched down toward the 50-yard line
  for (let i = 0; i < 22; i++) {
    const ls = eastS0 + 1.5 + (i / 21) * (eastS1 - eastS0 - 3.0);
    lbox(0.45, 0.95, 2.35, 73.85, ls, 34.55, P.steel, 0);
    addAngledLedBank(73.45, ls, 34.50, 2.15, 0.72, 0.22, -Math.PI * 0.5, 0.42);
    if (i % 2 === 0) flarePositions.push({ pos: pt(73.1, ls, 34.45), size: 3.8, strength: 0.75 });
  }
  for (const bs of [-30, 4, 38]) {
    beamSpecs.push({ from: pt(73.1, bs, 34.4), to: pt(8.0, bs, 3.0), width: 15.0, alpha: 0.14 });
  }

  // 2. West Pavilion 360-ft Rooftop LED Lighting Catwalk (E = -72.8, S = -50..+46, y = 35.8m)
  const westS0 = -50.0, westS1 = 46.0;
  for (let i = 0; i < 11; i++) {
    const ls = westS0 + (i / 10) * (westS1 - westS0);
    const [px, py, pz] = pt(-72.8, ls, 35.1);
    m.cyl(0.18, 0.22, 2.6, px, py, pz, P.steelLight, 0, 5);
  }
  lbox(1.55, 0.34, 98.0, -72.6, -2.0, 35.8, P.steelLight, 0);
  lbox(0.22, 0.95, 98.0, -73.4, -2.0, 36.35, P.steel, 0);
  lbox(0.32, 0.32, 98.0, -71.9, -2.0, 36.65, P.steel, 0);
  for (let i = 0; i < 22; i++) {
    const ls = westS0 + 1.5 + (i / 21) * (westS1 - westS0 - 3.0);
    lbox(0.45, 0.95, 2.35, -72.05, ls, 36.35, P.steel, 0);
    addAngledLedBank(-71.65, ls, 36.30, 2.15, 0.72, 0.22, Math.PI * 0.5, 0.44);
    if (i % 2 === 0) flarePositions.push({ pos: pt(-71.3, ls, 36.25), size: 3.8, strength: 0.75 });
  }
  for (const bs of [-34, -2, 32]) {
    beamSpecs.push({ from: pt(-71.3, bs, 36.2), to: pt(-8.0, bs, 3.0), width: 15.0, alpha: 0.14 });
  }

  // 3. Four Tall Corner Stadium LED Towers (NW, NE, SW, SE — verified from 2025 aerial shadows)
  const cornerTowers = [
    [-72.0, -56.5, 43.2, -10.0, -28.0],
    [ 70.5, -56.5, 43.2,  10.0, -28.0],
    [-73.0,  56.5, 43.2, -10.0,  28.0],
    [ 71.5,  56.5, 43.2,  10.0,  28.0],
  ];
  for (const [le, ls, topY, aimE, aimS] of cornerTowers) {
    const mastH = topY - 22.0;
    const [wx, wy, wz] = pt(le, ls, 22.0 + mastH * 0.5);
    m.cyl(0.38, 0.78, mastH, wx, wy, wz, P.steelLight, 0, 6);
    const aimOffset = Math.atan2(aimE - le, aimS - ls);
    const rackYaw = fieldYaw + aimOffset;
    const [rx, ry, rz] = pt(le, ls, topY);
    // Stepped 2-tier galvanized steel luminaire cross-arm rack
    m.box(8.8, 3.4, 0.72, rx, ry, rz, P.steel, 0, rackYaw);
    m.box(9.2, 0.28, 0.95, rx, ry + 1.75, rz, P.steelLight, 0, rackYaw);
    m.box(9.2, 0.28, 0.95, rx, ry - 1.75, rz, P.steelLight, 0, rackYaw);
    // Bright crisp multi-bank LED diode face pitched cleanly toward the playing field
    addAngledLedBank(
      le + Math.sin(aimOffset) * 0.48,
      ls + Math.cos(aimOffset) * 0.48,
      topY,
      8.1,
      2.85,
      0.28,
      aimOffset,
      0.34
    );
    flarePositions.push({ pos: pt(le + Math.sin(aimOffset) * 0.85, ls + Math.cos(aimOffset) * 0.85, topY), size: 8.6, strength: 1.0 });
    beamSpecs.push({
      from: pt(le + Math.sin(aimOffset) * 0.65, ls + Math.cos(aimOffset) * 0.65, topY),
      to: pt(aimE, aimS, 3.0),
      width: 18.0,
      alpha: 0.22,
    });
  }

  // 4. Inner Bowl Purdue Old Gold LED Ribbon Fascia Trim (mid-bowl concourse lip & South Rail Yard)
  lbox(0.24, 0.58, sideLen - 2.0, -49.85, sideMid, 11.45, '#f0c46c', 5);
  lbox(0.24, 0.58, sideLen - 2.0,  48.25, sideMid, 11.45, '#f0c46c', 5);
  lbox(63.2, 0.42, 0.22, seE, 60.72, 2.55, '#f0c46c', 5);

  // 5. Walkable Ross-Ade 2nd-Floor Concourses, Concessions, Open Student Section Vomitories, Rail Yard & Tiller Tunnel
  buildRossAdeUpgrades(group, world, material, glowMaterials, { pt, worldXZ, lbox, m, addGlowBox });

  const stadiumMat = rossAdeStadiumMaterial(material);
  group.add(m.build(stadiumMat, 'Ross-Ade Stadium Structure', true));

  // Emissive 5700K stadium LED diode banks
  if (glowParts.length) {
    const glowGeo = mergeGeometries(glowParts);
    for (const g of glowParts) g.dispose();
    const lampMat = new T.MeshStandardMaterial({
      color: '#e8f0f8',
      emissive: new T.Color('#f4f9ff'),
      emissiveIntensity: 0.10,
      roughness: 0.25,
    });
    const lamps = new T.Mesh(glowGeo, lampMat);
    lamps.name = 'Ross-Ade Floodlights';
    lamps.matrixAutoUpdate = false;
    lamps.updateMatrix();
    group.add(lamps);
    glowMaterials.push({ mat: lampMat, day: 0.10, night: 2.8 });
  }

  // Merged optical LED starburst flares + seamless tapered downward light cones (1 draw call, hidden in daytime!)
  const flareTex = rossAdeFxTexture();
  if (flareTex && flarePositions.length) {
    const fxParts = [];
    const pushFx = (geo, r, g, b, vMin, vMax) => {
      const ni = geo.index ? geo.toNonIndexed() : geo;
      if (ni !== geo) geo.dispose();
      const uv = ni.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, vMin + uv.getY(i) * (vMax - vMin));
      }
      const count = ni.attributes.position.count;
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        arr[i * 3] = r;
        arr[i * 3 + 1] = g;
        arr[i * 3 + 2] = b;
      }
      ni.setAttribute('color', new T.BufferAttribute(arr, 3));
      fxParts.push(ni);
    };
    // Crossed radial LED flares locked strictly onto the luminaire fixture heads (atlas top half v: 0.52..0.98)
    for (const f of flarePositions) {
      const [fx, fy, fz] = f.pos;
      const c = f.strength;
      for (const rotY of [fieldYaw, fieldYaw + Math.PI * 0.5]) {
        const p = new T.PlaneGeometry(f.size, f.size);
        p.rotateY(rotY);
        p.translate(fx, fy, fz);
        pushFx(p, 0.92 * c, 0.96 * c, 1.0 * c, 0.52, 0.98);
      }
    }
    // Seamless tapered downward volumetric cones originating flush at the LED heads (atlas bottom half v: 0.02..0.48)
    // Note: PlaneGeometry top has uv.y=1 -> mapped to vMax=0.48 (bright cone apex at fixture); bottom uv.y=0 -> vMin=0.02 (soft fade-out)
    const downVec = new T.Vector3(0, -1, 0);
    const vFrom = new T.Vector3();
    const vTo = new T.Vector3();
    const vDir = new T.Vector3();
    const vMid = new T.Vector3();
    const qAlign = new T.Quaternion();
    for (const b of beamSpecs) {
      vFrom.set(...b.from);
      vTo.set(...b.to);
      vDir.subVectors(vTo, vFrom);
      const beamLen = vDir.length() * 0.44;
      vDir.normalize();
      vMid.copy(vFrom).addScaledVector(vDir, beamLen * 0.5);
      qAlign.setFromUnitVectors(downVec, vDir);
      for (const twist of [0, Math.PI * 0.5]) {
        const plane = new T.PlaneGeometry(b.width, beamLen);
        plane.rotateY(twist);
        plane.applyQuaternion(qAlign);
        plane.translate(vMid.x, vMid.y, vMid.z);
        pushFx(plane, 0.90 * b.alpha, 0.95 * b.alpha, 1.0 * b.alpha, 0.02, 0.48);
      }
    }
    const fxGeo = mergeGeometries(fxParts);
    for (const p of fxParts) p.dispose();
    const fxMat = new T.MeshBasicMaterial({
      map: flareTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const fxMesh = new T.Mesh(fxGeo, fxMat);
    fxMesh.name = 'Ross-Ade LED Flares & Cones';
    fxMesh.visible = false;
    fxMesh.matrixAutoUpdate = false;
    fxMesh.updateMatrix();
    group.add(fxMesh);
    glowMaterials.push({ mat: fxMat, mesh: fxMesh, day: 0, night: 0.44, isOpacity: true });
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 740 };
}

// ============================================================================
// 2. WARD L. LAMBERT FIELDHOUSE & GYMNASIUM (128488701)
// ============================================================================
function buildLambertFieldhouse(scene, world, material) {
  const b = world.buildings.find((r) => r.id === LAMBERT_ID);
  if (!b) return null;

  const group = new T.Group();
  group.name = 'Lambert Fieldhouse';
  const m = makeBatch();
  const y = b.y;
  const cx = -181.1, cz = -396.5;

  // Limestone water table / plinth, brick wall stacked strictly above plinth, and upper parapet coping (zero coplanar Z-fighting)
  m.extrude(b.ring, y - 1.5, 3.2, P.limestone, 3);
  m.extrude(b.ring, y + 1.7, 10.05, P.brick, 1);
  m.extrude(b.ring, y + 11.75, 0.52, P.limestone, 3);

  // Signature 1937 PWA Monumental Barrel-Vault Arched Steel Roof over main north fieldhouse hall
  // Main hall spans x: -226.5..-135.2 (width 91.3m), z: -442.5..-391.2 (depth 51.3m)
  const hallCx = -180.9, hallCz = -416.8;
  const hallW = 90.0, hallD = 50.0;
  const eaveY = y + 12.1;
  const archRise = 6.9; // crown at y + 19.0m
  const archSegs = 8;

  // Curved barrel-vault arch segments (spanning N-S arch, running full E-W 90m length)
  for (let i = 0; i < archSegs; i++) {
    const t0 = -1 + (2 * i) / archSegs;
    const t1 = -1 + (2 * (i + 1)) / archSegs;
    const z0 = hallCz + t0 * (hallD * 0.5);
    const z1 = hallCz + t1 * (hallD * 0.5);
    const y0 = eaveY + Math.cos(t0 * Math.PI * 0.5) * archRise;
    const y1 = eaveY + Math.cos(t1 * Math.PI * 0.5) * archRise;
    const slopeLen = Math.hypot(z1 - z0, y1 - y0) + 0.18;
    const slopeAng = Math.atan2(y1 - y0, z1 - z0);
    const g = new T.BoxGeometry(hallW, 0.45, slopeLen);
    g.rotateX(-slopeAng);
    g.translate(hallCx, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    m.add(g, i === 3 || i === 4 ? P.roofMetal : P.roofSlate, 2);
  }
  // Curved structural roof ribs & end-wall brick/glass semicircular lunette gables (East & West ends)
  for (const gx of [hallCx - hallW * 0.5 + 0.5, hallCx + hallW * 0.5 - 0.5]) {
    const gableShape = new T.Shape();
    gableShape.moveTo(-hallD * 0.5, 0);
    for (let i = 0; i <= archSegs; i++) {
      const t = -1 + (2 * i) / archSegs;
      gableShape.lineTo(t * hallD * 0.5, Math.cos(t * Math.PI * 0.5) * archRise);
    }
    gableShape.closePath();
    const gEnd = new T.ExtrudeGeometry(gableShape, { depth: 1.2, bevelEnabled: false })
      .rotateY(Math.PI * 0.5)
      .translate(gx - 0.6, eaveY, hallCz);
    m.add(gEnd, P.brickDeep, 1);
    // Clerestory glass lunette band across arched end gable
    m.box(0.45, 3.2, 30.0, gx + (gx < hallCx ? -0.75 : 0.75), eaveY + 2.3, hallCz, P.glassWarm, 5);
  }
  // Subtle roof ridge clerestory monitor skylight
  m.box(64.0, 1.2, 6.2, hallCx, eaveY + archRise + 0.35, hallCz, P.steel, 0);
  m.box(62.0, 0.75, 6.45, hallCx, eaveY + archRise + 0.42, hallCz, P.glassCool, 6);

  // Rhythmic Art-Deco vertical brick pilasters & tall recessed gym windows along North, East, West
  for (let x = -221; x <= -141; x += 8.0) {
    // North facade (z = -443.1)
    m.box(1.25, 11.4, 0.9, x, y + 6.4, -443.1, P.brickDeep, 1);
    if (x < -144) {
      m.box(4.8, 7.2, 0.25, x + 4.0, y + 6.6, -443.15, P.glassCool, 6);
      m.box(5.2, 0.35, 0.45, x + 4.0, y + 2.9, -443.2, P.limestone, 3);
      m.box(5.2, 0.38, 0.45, x + 4.0, y + 10.35, -443.2, P.limestone, 3);
    }
  }
  // South Stadium Ave facade (z = -356.7) + monumental Art-Deco limestone entrance pavilion (z = -350)
  for (let x = -210; x <= -152; x += 7.2) {
    if (Math.abs(x - -181.5) < 9.5) continue;
    m.box(1.1, 11.4, 0.85, x, y + 6.4, -356.8, P.brickDeep, 1);
    m.box(4.2, 6.6, 0.25, x + 3.4, y + 6.5, -356.7, P.glassWarm, 5);
  }
  // Monumental central limestone Art-Deco entry portal facing Stadium Ave
  m.box(17.5, 14.2, 7.6, -181.5, y + 7.1, -353.2, P.limestone, 3);
  m.box(18.2, 0.85, 8.2, -181.5, y + 14.3, -353.2, P.stoneTrim, 3);
  m.box(9.6, 4.4, 0.45, -181.5, y + 2.6, -349.3, P.glassWarm, 5);
  m.box(9.6, 4.0, 0.45, -181.5, y + 8.6, -349.3, P.glassCool, 6);
  // 4 fluted limestone entry piers terminating cleanly beneath the incised frieze band
  for (const dx of [-6.8, -3.4, 3.4, 6.8]) {
    m.box(0.85, 10.6, 0.7, -181.5 + dx, y + 5.7, -349.25, P.limestone, 3);
  }
  // Projecting limestone entablature frieze band
  m.box(17.9, 2.2, 0.55, -181.5, y + 12.45, -349.22, P.limestone, 3);

  group.add(m.build(material, 'Lambert Fieldhouse Structure', true));

  const frieze = makeBannerMesh(
    drawFriezeSign('LAMBERT FIELDHOUSE', '#d2c9b6', '#2a2622', '#884a3d'),
    768,
    112,
    16.2,
    1.62,
    { name: 'Lambert Fieldhouse Sign' }
  );
  if (frieze) {
    frieze.mesh.position.set(-181.5, y + 12.48, -348.92);
    group.add(frieze.mesh);
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 560 };
}

// ============================================================================
// 3. PURDUE FOOTBALL PERFORMANCE COMPLEX & MOLLENKOPF FACILITY (128488700)
// ============================================================================
function buildFootballComplex(scene, world, material) {
  const b = world.buildings.find((r) => r.id === FOOTBALL_COMPLEX_ID);
  if (!b) return null;

  const group = new T.Group();
  group.name = 'Purdue Football Performance Complex';
  const m = makeBatch();
  const y = b.y;
  const cx = -253.5, cz = -776.8;

  // Grounded limestone plinth, brick wall stacked strictly above plinth, and upper coping (zero coplanar Z-fighting)
  m.extrude(b.ring, y - 2.0, 3.4, P.limestone, 3);
  m.extrude(b.ring, y + 1.4, 10.8, P.brick, 1);
  m.extrude(b.ring, y + 12.2, 0.55, P.limestone, 3);

  // North Wing: Mollenkopf Indoor Football Practice Fieldhouse (approx E-W box: x -340..-166, z -874..-820)
  const molCx = -253.5, molCz = -846.5;
  const molW = 171.0, molD = 51.0;
  const molYaw = 0.045; // matches slight tilt of OSM north wing
  const archSegs = 6;
  const eaveY = y + 12.5;
  const archRise = 8.6;

  // Sweeping curved standing-seam metal barrel roof over full-length indoor practice field
  for (let i = 0; i < archSegs; i++) {
    const t0 = -1 + (2 * i) / archSegs;
    const t1 = -1 + (2 * (i + 1)) / archSegs;
    const dz0 = t0 * (molD * 0.5);
    const dz1 = t1 * (molD * 0.5);
    const y0 = eaveY + Math.cos(t0 * Math.PI * 0.5) * archRise;
    const y1 = eaveY + Math.cos(t1 * Math.PI * 0.5) * archRise;
    const slopeLen = Math.hypot(dz1 - dz0, y1 - y0) + 0.25;
    const slopeAng = Math.atan2(y1 - y0, dz1 - dz0);
    const g = new T.BoxGeometry(molW, 0.5, slopeLen);
    g.rotateX(-slopeAng);
    g.translate(0, (y0 + y1) * 0.5, (dz0 + dz1) * 0.5);
    g.rotateY(molYaw);
    g.translate(molCx, 0, molCz);
    m.add(g, i === 2 || i === 3 ? P.roofMetal : P.roofSlate, 2);
  }
  // Translucent clerestory daylight ribbon along Mollenkopf north & south walls
  for (const side of [-1, 1]) {
    const g = new T.BoxGeometry(molW - 8, 2.8, 0.35);
    g.translate(0, y + 10.6, side * (molD * 0.5 + 1.2));
    g.rotateY(molYaw);
    g.translate(molCx, 0, molCz);
    m.add(g, P.glassCool, 6);
  }

  // South Wing: Kozuch Football Performance Complex (x -282..-214, z -818..-680)
  // Modern 3-story brick, limestone & dramatic West-facing glass atrium facing Ross-Ade & John R. Wooden Dr.
  m.box(64.0, 5.2, 128.0, -248.5, y + 14.8, -748.0, P.brickDeep, 1, 0.045);
  m.box(65.2, 0.72, 129.2, -248.5, y + 17.6, -748.0, P.limestone, 3, 0.045);
  // West-facing sweeping glass curtain wall & vertical Purdue Old Gold architectural fins
  m.box(0.45, 13.5, 92.0, -281.5, y + 9.2, -752.0, P.glassWarm, 5, 0.045);
  for (let z = -796; z <= -708; z += 9.5) {
    m.box(1.1, 14.2, 0.55, -282.0, y + 9.4, z, P.gold, 3, 0.045);
  }
  // Cantilevered dark-metal entry canopy at SW corner facing Ross-Ade
  m.box(14.0, 0.75, 22.0, -284.0, y + 5.6, -722.0, P.steel, 0, 0.045);
  m.box(14.4, 0.28, 22.4, -284.0, y + 6.08, -722.0, P.gold, 3, 0.045);

  group.add(m.build(material, 'Football Performance Complex Structure', true));

  const sign = makeBannerMesh(
    drawFriezeSign('PURDUE FOOTBALL PERFORMANCE COMPLEX', '#1f2329', '#cfb991', '#d4cbb8'),
    1024,
    128,
    36.0,
    2.4,
    { name: 'Football Performance Complex Sign' }
  );
  if (sign) {
    sign.mesh.position.set(-283.2, y + 16.5, -748.0);
    sign.mesh.rotation.y = -Math.PI * 0.5 + 0.045;
    group.add(sign.mesh);
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 640 };
}

// ============================================================================
// 4. DREW & BRITTANY BREES STUDENT-ATHLETIC ACADEMIC CENTER (128488702)
// ============================================================================
function buildBreesCenter(scene, world, material) {
  const b = world.buildings.find((r) => r.id === BREES_ID);
  if (!b) return null;

  const group = new T.Group();
  group.name = 'Brees Athletic Center';
  const m = makeBatch();
  const y = b.y;
  const cx = -234.8, cz = -610.4;

  // Limestone plinth, brick wall stacked strictly above plinth, and upper cornice (zero coplanar Z-fighting)
  m.extrude(b.ring, y - 1.5, 3.1, P.limestone, 3);
  m.extrude(b.ring, y + 1.6, 14.5, P.brick, 1);
  m.extrude(b.ring, y + 16.1, 0.72, P.limestone, 3);
  // Overhanging cantilevered dark-metal architectural roofline fascia
  m.box(68.0, 0.9, 64.0, cx, y + 17.4, cz, P.steel, 0, 0.05);
  m.box(68.6, 0.3, 64.6, cx, y + 17.95, cz, P.gold, 3, 0.05);

  // West-facing (John R. Wooden Dr. / Boilermaker Statue side) 3-story glazed study atrium
  m.box(0.42, 12.6, 46.0, -269.6, y + 8.8, -610.5, P.glassWarm, 5, 0.05);
  // Horizontal dark-bronze sun-shading louvers & vertical limestone piers
  for (const ly of [5.4, 9.2, 13.0]) {
    m.box(1.1, 0.25, 48.0, -270.0, y + ly, -610.5, P.bronze, 0, 0.05);
  }
  for (let z = -632; z <= -588; z += 7.4) {
    m.box(0.85, 13.8, 0.8, -269.8, y + 8.8, z, P.limestone, 3, 0.05);
  }
  // North & South rhythmic brick-and-glass academic windows
  for (let x = -260; x <= -206; x += 8.5) {
    m.box(5.2, 10.5, 0.35, x, y + 8.8, -644.6, P.glassCool, 6, 0.05);
    m.box(5.2, 10.5, 0.35, x, y + 8.8, -576.6, P.glassWarm, 5, 0.05);
  }
  // Entry canopy facing West toward Boilermaker Statue
  m.box(5.5, 0.55, 14.0, -272.2, y + 4.4, -611.0, P.steel, 0, 0.05);

  group.add(m.build(material, 'Brees Athletic Center Structure', true));

  const sign = makeBannerMesh(
    drawFriezeSign('BREES ACADEMIC CENTER', '#22262c', '#f0e7d5', '#cfb991'),
    768,
    112,
    22.0,
    1.7,
    { name: 'Brees Academic Center Sign' }
  );
  if (sign) {
    sign.mesh.position.set(-270.6, y + 15.8, -610.5);
    sign.mesh.rotation.y = -Math.PI * 0.5 + 0.05;
    group.add(sign.mesh);
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 560 };
}

// ============================================================================
// ENTRY POINT + DISTANCE CULLING & EVENING FLOODLIGHT ANIMATION
// ============================================================================
export function buildAthletics(scene, world, material) {
  const glowMaterials = [];
  const clusters = [
    buildRossAde(scene, world, material, glowMaterials),
    buildLambertFieldhouse(scene, world, material),
    buildFootballComplex(scene, world, material),
    buildBreesCenter(scene, world, material),
  ].filter(Boolean);

  let lastX = Infinity, lastZ = Infinity, lastTier = -1, lastEvening = -1;

  return function updateAthletics(camera, tier = 1) {
    const evening = world.evening?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.2, 0.72);
      for (const item of glowMaterials) {
        const v = item.day + (item.night - item.day) * dusk;
        if (item.isOpacity) {
          item.mat.opacity = v;
          if (item.mesh) item.mesh.visible = v > 0.01;
        } else {
          item.mat.emissiveIntensity = v;
        }
      }
    }
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 14) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.28;
    for (const c of clusters) {
      const r = c.radius * scale;
      const dx = c.x - x, dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
