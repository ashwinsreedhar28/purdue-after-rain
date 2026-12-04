import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Exact MSEE (id 158307858) local coordinate frame derived from data/world.json.gz:
// Center (95.73, -81.98), u-axis NW->SE along length (75.4m), v-axis SW->NE (Engineering Mall -> Northwestern Ave, 35.1m).
// Calibrated to Tippecanoe Spring 2025 4cm/px aerial (`mounds_grid_2025.jpg`) & IndianaMap 0.5m LiDAR DEM:
//  - MSEE SW wall sits at v = -17.57; upper promenade retaining edge at v = -19.8; lower mall road at v = -35.6.
//  - Center semicircular concrete patio (radius 6.8m) sits at u = -0.1, v = -24.4 with 6 umbrella cafe tables.
const CX = 95.73;
const CZ = -81.98;
const UX = 0.63596;
const UZ = 0.77172;
const VX = 0.77172;
const VZ = -0.63596;

const PATIO_U = -0.1;
const PATIO_V = -24.4;
const PATIO_R = 6.7;
const PATIO_LIFT = 0.62;

function fromUV(u, v) {
  return [CX + u * UX + v * VX, CZ + u * UZ + v * VZ];
}

function toUV(x, z) {
  const dx = x - CX, dz = z - CZ;
  return [dx * UX + dz * UZ, dx * VX + dz * VZ];
}

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Sloped architectural grass embankments flanking MSEE's SW semicircular umbrella patio & NE Northwestern Ave terrace.
const swBerms = [
  { u0: -34.8, u1: -4.4, vOuter: -32.2, vInner: -19.8, low: 0.18, peak: 1.24, side: -1 },
  { u0: 4.2, u1: 35.6, vOuter: -32.2, vInner: -19.8, low: 0.18, peak: 1.24, side: 1 },
];

const neBerms = [
  { u0: -3.2, u1: 3.4, vInner: 24.3, vOuter: 30.1, low: 0.28, peak: 1.55, taperSide: 0 },
  { u0: -36.0, u1: -24.1, vInner: 24.4, vOuter: 30.0, low: 0.22, peak: 1.65, taperSide: -1 },
  { u0: 24.4, u1: 36.2, vInner: 24.4, vOuter: 30.0, low: 0.22, peak: 1.65, taperSide: 1 },
  { u0: -20.2, u1: -13.6, vInner: 24.2, vOuter: 25.9, low: 0.85, peak: 1.38, taperSide: 0 },
  { u0: 13.8, u1: 20.1, vInner: 24.2, vOuter: 25.9, low: 0.85, peak: 1.38, taperSide: 0 },
  { u0: -20.5, u1: -6.9, vInner: 28.6, vOuter: 30.1, low: 0.26, peak: 0.82, taperSide: 0 },
  { u0: 7.0, u1: 20.7, vInner: 28.6, vOuter: 30.1, low: 0.26, peak: 0.82, taperSide: 0 },
];

function inPatioFootprint(u, v, pad = 0) {
  const r = Math.hypot(u - PATIO_U, v - PATIO_V);
  if (r < PATIO_R + pad && v <= -18.8) return true;
  if (Math.abs(u - PATIO_U) < 3.4 + pad * 0.4 && v >= -31.2 && v <= -18.0) return true;
  return false;
}

function evalSwBerm(b, u, v) {
  if (u < b.u0 || u > b.u1 || v < b.vOuter || v > b.vInner) return 0;
  if (inPatioFootprint(u, v, 0.25)) return 0;
  // Crisp upward slope from low concrete mall curb (vOuter) up to MSEE upper terrace wall (vInner)
  const sv = smoothstep(b.vOuter, b.vInner - 0.8, v);
  // Gentle rounded corner taper on outer ends, clean patio-wall hug on inner semicircular notch
  const outerEnd = b.side < 0
    ? smoothstep(b.u0, b.u0 + 3.2, u)
    : smoothstep(b.u1, b.u1 - 3.2, u);
  const patioDist = Math.hypot(u - PATIO_U, v - PATIO_V) - PATIO_R;
  const patioHug = smoothstep(0.1, 1.4, patioDist);
  const edgeSoft = smoothstep(b.vOuter, b.vOuter + 0.9, v);
  const crown = b.low + (b.peak - b.low) * (0.14 + 0.86 * sv) * (0.45 + 0.55 * outerEnd);
  return crown * (0.52 + 0.48 * edgeSoft) * (0.65 + 0.35 * patioHug);
}

function evalNeBerm(b, u, v) {
  if (u < b.u0 || u > b.u1 || v < b.vInner || v > b.vOuter) return 0;
  const sv = smoothstep(b.vOuter, b.vInner + 0.4, v);
  let endFade = 1;
  if (b.taperSide < 0) endFade = 0.35 + 0.65 * smoothstep(b.u0, b.u0 + 5.2, u);
  else if (b.taperSide > 0) endFade = 0.35 + 0.65 * smoothstep(b.u1, b.u1 - 5.2, u);
  return (b.low + (b.peak - b.low) * sv) * endFade;
}

// Walkable elevation lift integrated into world.ground(x, z) so players & NPCs climb the embankments, patio, & stairs.
export function mseeEmbankmentLift(x, z) {
  if (x < 34 || x > 158 || z < -144 || z > -24) return 0;
  const [u, v] = toUV(x, z);
  if (u < -38 || u > 38 || v < -34 || v > 32) return 0;

  // SW Engineering Mall semicircular umbrella patio, central steps, & flanking grass embankments
  if (v <= -17.4 && v >= -32.8) {
    // Central SW steps rising cleanly from Engineering Mall walk (-30.7) up to semicircular patio (-27.4)
    if (Math.abs(u - PATIO_U) <= 2.4 && v >= -30.8 && v <= -27.2) {
      return PATIO_LIFT * smoothstep(-30.7, -27.4, v);
    }
    // Semicircular MSEE patio deck & upper atrium entry walkway
    if (inPatioFootprint(u, v, 0.1) && v >= -29.2) {
      return PATIO_LIFT;
    }
    for (let i = 0; i < swBerms.length; i++) {
      const h = evalSwBerm(swBerms[i], u, v);
      if (h > 0) return h;
    }
    return 0;
  }

  // NE Northwestern Ave embankments & twin staircases
  if (v > 23.6 && v <= 30.8) {
    for (let i = 0; i < neBerms.length; i++) {
      const h = evalNeBerm(neBerms[i], u, v);
      if (h > 0) return h;
    }
    if (Math.abs(u + 4.9) <= 1.35 && v >= 22.8 && v <= 30.1) {
      return 0.72 * smoothstep(30.0, 23.4, v);
    }
    if (Math.abs(u - 5.1) <= 1.35 && v >= 24.0 && v <= 30.3) {
      return 0.72 * smoothstep(30.3, 24.3, v);
    }
  }
  return 0;
}

const stoneWall = '#ada495';
const stoneCap = '#ccc4b5';
const concreteDeck = '#bdb7aa';
const concreteStep = '#b3ada1';
const concreteTread = '#c8c2b6';
const bronzeRail = '#33383a';
const umbrellaGreen = '#2d4739';
const umbrellaRim = '#243a2e';
const tableTop = '#d2cbc0';

function buildSwBermPatch(b, segU, segV, baseGround) {
  const cols = segU + 1, rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const baseGrass = new T.Color('#475c3e');
  const midGrass = new T.Color('#5a7149');
  const sunGrass = new T.Color('#6b8254');
  const c = new T.Color();

  for (let r = 0; r < rows; r++) {
    const tv = r / segV;
    const v = b.vOuter + (b.vInner - b.vOuter) * tv;
    // Clip the patio-facing u edge cleanly along the semicircular retaining wall arc
    let uStart = b.u0, uEnd = b.u1;
    const dv = v - PATIO_V;
    if (Math.abs(dv) < PATIO_R + 0.35) {
      const arcHalf = Math.sqrt(Math.max(0, (PATIO_R + 0.35) ** 2 - dv * dv));
      if (b.side < 0) uEnd = Math.min(uEnd, PATIO_U - arcHalf);
      else uStart = Math.max(uStart, PATIO_U + arcHalf);
    }
    for (let k = 0; k < cols; k++) {
      const tu = k / segU;
      const u = uStart + (uEnd - uStart) * tu;
      const [wx, wz] = fromUV(u, v);
      const lift = evalSwBerm(b, u, v);
      const by = baseGround(wx, wz);
      const onRim = r === 0 || r === segV || k === 0 || k === segU;
      const y = by + 0.28 + (onRim ? Math.max(-0.14, lift - 0.10) : lift);
      const idx = (r * cols + k) * 3;
      positions[idx] = wx;
      positions[idx + 1] = y;
      positions[idx + 2] = wz;

      const lush = clamp(lift / 1.25, 0, 1);
      const wave = 0.06 * Math.sin(wx * 0.24 + wz * 0.19);
      c.copy(baseGrass).lerp(midGrass, clamp(lush * 1.15 + wave, 0, 1)).lerp(sunGrass, clamp((lush - 0.45) * 1.1, 0, 0.7));
      if (onRim) c.multiplyScalar(0.88);
      c.toArray(colors, idx);
    }
  }

  const indices = [];
  for (let r = 0; r < segV; r++) {
    for (let k = 0; k < segU; k++) {
      const a = r * cols + k, b1 = a + 1, d = (r + 1) * cols + k, e = d + 1;
      indices.push(a, b1, e, a, e, d);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  return nonIdx;
}

function buildGrassPatch(u0, u1, v0, v1, segU, segV, heightFn, baseGround) {
  const cols = segU + 1, rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const baseGrass = new T.Color('#475c3e');
  const midGrass = new T.Color('#5a7149');
  const sunGrass = new T.Color('#6b8254');
  const c = new T.Color();

  for (let r = 0; r < rows; r++) {
    const tv = r / segV;
    const v = v0 + (v1 - v0) * tv;
    for (let k = 0; k < cols; k++) {
      const tu = k / segU;
      const u = u0 + (u1 - u0) * tu;
      const [wx, wz] = fromUV(u, v);
      const lift = heightFn(u, v);
      const by = baseGround(wx, wz);
      const onRim = r === 0 || r === segV || k === 0 || k === segU;
      const y = by + 0.28 + (onRim ? Math.max(-0.18, lift - 0.14) : lift);
      const idx = (r * cols + k) * 3;
      positions[idx] = wx;
      positions[idx + 1] = y;
      positions[idx + 2] = wz;

      const lush = clamp(lift / 2.0, 0, 1);
      const wave = 0.06 * Math.sin(wx * 0.24 + wz * 0.19);
      c.copy(baseGrass).lerp(midGrass, clamp(lush * 1.15 + wave, 0, 1)).lerp(sunGrass, clamp((lush - 0.45) * 1.1, 0, 0.7));
      if (onRim) c.multiplyScalar(0.88);
      c.toArray(colors, idx);
    }
  }

  const indices = [];
  for (let r = 0; r < segV; r++) {
    for (let k = 0; k < segU; k++) {
      const a = r * cols + k, b = a + 1, d = (r + 1) * cols + k, e = d + 1;
      indices.push(a, b, e, a, e, d);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  return nonIdx;
}

export function buildMseeEmbankments(scene, world, finishMaterial) {
  const baseGround = (x, z) => world.ground(x, z) - mseeEmbankmentLift(x, z);
  const yaw = Math.atan2(-UZ, UX);
  const originY = baseGround(CX, CZ);

  // 1. Batched sloped grass embankments mesh (1 draw call)
  const grassParts = [];
  for (const b of swBerms) {
    grassParts.push(buildSwBermPatch(b, 14, 8, baseGround));
  }
  for (const b of neBerms) {
    const segU = Math.max(6, Math.round((b.u1 - b.u0) / 1.8));
    const segV = Math.max(4, Math.round((b.vOuter - b.vInner) / 1.4));
    grassParts.push(buildGrassPatch(b.u0, b.u1, b.vInner, b.vOuter, segU, segV, (u, v) => evalNeBerm(b, u, v), baseGround));
  }

  const grassGeo = mergeGeometries(grassParts);
  for (const g of grassParts) g.dispose();
  const grassMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
  });
  const grassMesh = new T.Mesh(grassGeo, grassMat);
  grassMesh.name = 'MSEE grass embankments';
  grassMesh.receiveShadow = true;
  grassMesh.castShadow = true;
  grassMesh.matrixAutoUpdate = false;
  grassMesh.updateMatrix();
  scene.add(grassMesh);

  // 2. Batched architectural concrete & Indiana limestone retaining walls, semicircular patio, umbrellas, and stairs (1 draw call)
  const builder = landmarkBuilder(scene, { x: CX, y: originY, z: CZ }, finishMaterial);

  function uvBox(u, v, yBottom, yTop, lenU, thickV, color, finish = 3) {
    const h = yTop - yBottom;
    if (h <= 0.02) return;
    const [wx, wz] = fromUV(u, v);
    builder.box(lenU, h, thickV, wx - CX, (yBottom + yTop) * 0.5 - originY, wz - CZ, color, finish, yaw);
  }

  function wallRun(u0, v0, u1, v1, thick, h0, h1, segments = 4, cap = true) {
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments, t1 = (i + 1) / segments, tm = (t0 + t1) * 0.5;
      const ua = u0 + (u1 - u0) * t0, va = v0 + (v1 - v0) * t0;
      const ub = u0 + (u1 - u0) * t1, vb = v0 + (v1 - v0) * t1;
      const um = (ua + ub) * 0.5, vm = (va + vb) * 0.5;
      const [wx, wz] = fromUV(um, vm);
      const gy = baseGround(wx, wz);
      const topH = h0 + (h1 - h0) * tm;
      const segLen = Math.hypot(ub - ua, vb - va) + 0.08;
      const segYaw = Math.atan2(-(vb - va) * VZ - (ub - ua) * UZ, (vb - va) * VX + (ub - ua) * UX);
      const yBot = gy - 0.12;
      const yTop = gy + 0.29 + topH;
      const height = Math.max(0.32, yTop - yBot);
      builder.box(segLen, height, thick, wx - CX, yBot + height * 0.5 - originY, wz - CZ, stoneWall, 3, segYaw);
      if (cap) {
        builder.box(segLen + 0.06, 0.11, thick + 0.12, wx - CX, yTop + 0.04 - originY, wz - CZ, stoneCap, 3, segYaw);
      }
    }
  }

  // SW Engineering Mall embankments: concrete front curbs, outer end walls, & upper MSEE promenade backing walls
  for (const b of swBerms) {
    const outerU = b.side < 0 ? b.u0 : b.u1;
    const innerEdgeU = b.side < 0 ? PATIO_U - 4.3 : PATIO_U + 4.3;
    // Low crisp architectural concrete curb framing the Engineering Mall promenade edge (v = -32.2)
    wallRun(outerU, b.vOuter, innerEdgeU, b.vOuter, 0.34, 0.36, 0.42, 4, true);
    // Outer rounded-corner return curb connecting the lower walk up to MSEE upper terrace wall
    wallRun(outerU, b.vOuter, outerU, b.vInner, 0.34, 0.38, b.peak * 0.72, 3, true);
    // Upper architectural concrete retaining wall along MSEE SW promenade (v = -19.8)
    const upperInnerU = b.side < 0 ? PATIO_U - 6.8 : PATIO_U + 6.8;
    wallRun(outerU, b.vInner, upperInnerU, b.vInner, 0.38, b.peak + 0.08, b.peak + 0.12, 4, true);
  }

  // Semicircular MSEE SW patio deck + sweeping curved concrete retaining walls + 6 umbrella café tables
  {
    const [pcx, pcz] = fromUV(PATIO_U, PATIO_V);
    const pgy = baseGround(pcx, pcz);
    const deckTop = pgy + 0.29 + PATIO_LIFT;
    // Circular concrete patio floor pad (blends seamlessly into atrium entry landing)
    const patioDisk = new T.CylinderGeometry(PATIO_R + 0.15, PATIO_R + 0.35, PATIO_LIFT + 0.36, 12)
      .translate(pcx - CX, deckTop - (PATIO_LIFT + 0.36) * 0.5 - originY, pcz - CZ);
    builder.add(patioDisk, concreteDeck, 4);
    // Entry deck bridging patio to MSEE atrium doors
    uvBox(PATIO_U, -20.2, pgy - 0.08, deckTop, 10.6, 5.2, concreteDeck, 4);

    // Twin sweeping curved C-shaped concrete retaining walls wrapping NW & SE sides of the semicircular patio
    const arcSegs = 5;
    for (const side of [-1, 1]) {
      const a0 = side < 0 ? Math.PI * 0.62 : Math.PI * 0.38;
      const a1 = side < 0 ? Math.PI * 1.24 : -Math.PI * 0.24;
      for (let i = 0; i < arcSegs; i++) {
        const t0 = i / arcSegs, t1 = (i + 1) / arcSegs;
        const th0 = a0 + (a1 - a0) * t0, th1 = a0 + (a1 - a0) * t1;
        const u0 = PATIO_U + Math.cos(th0) * (PATIO_R + 0.22);
        const v0 = PATIO_V - Math.sin(th0) * (PATIO_R + 0.22);
        const u1 = PATIO_U + Math.cos(th1) * (PATIO_R + 0.22);
        const v1 = PATIO_V - Math.sin(th1) * (PATIO_R + 0.22);
        const h0 = 0.56 + 0.64 * t0;
        const h1 = 0.56 + 0.64 * t1;
        wallRun(u0, v0, u1, v1, 0.40, h0, h1, 1, true);
      }
      // Short cheek return walls flanking the central staircase opening (u = ±2.55)
      wallRun(PATIO_U + side * 2.55, -30.7, PATIO_U + side * 2.55, -27.2, 0.38, 0.44, 0.78, 2, true);
    }

    // 6 stylized outdoor café tables + dark charcoal-green patio umbrellas (matching mounds_4cm_2025.jpg!)
    const tables = [
      [-4.2, -23.0], [-4.5, -25.6], [-2.5, -21.2],
      [4.0, -23.0], [4.3, -25.6], [2.4, -21.2],
    ];
    for (const [tu, tv] of tables) {
      const [tx, tz] = fromUV(tu, tv);
      const ty = baseGround(tx, tz) + 0.29 + PATIO_LIFT;
      const lx = tx - CX, ly = ty - originY, lz = tz - CZ;
      builder.add(new T.CylinderGeometry(0.038, 0.045, 2.38, 4).translate(lx, ly + 1.19, lz), bronzeRail, 0);
      builder.add(new T.CylinderGeometry(0.56, 0.56, 0.06, 6).translate(lx, ly + 0.76, lz), tableTop, 4);
      builder.add(new T.ConeGeometry(1.42, 0.54, 6).translate(lx, ly + 2.32, lz), umbrellaGreen, 0);
    }
  }

  // NE Northwestern Ave retaining walls along the upper MSEE promenade & lower sidewalk seat curbs (preserved intact)
  for (const b of neBerms) {
    const segs = Math.max(2, Math.round((b.u1 - b.u0) / 5.5));
    const hInner0 = b.taperSide < 0 ? b.peak * 0.48 : b.peak;
    const hInner1 = b.taperSide > 0 ? b.peak * 0.48 : b.peak;
    wallRun(b.u0, b.vInner, b.u1, b.vInner, 0.38, hInner0 + 0.08, hInner1 + 0.08, segs, true);
    wallRun(b.u0, b.vOuter, b.u1, b.vOuter, 0.30, b.low + 0.16, b.low + 0.16, segs, true);
    if (b.taperSide === 0) {
      wallRun(b.u0, b.vInner, b.u0, b.vOuter, 0.34, b.peak + 0.08, b.low + 0.16, 2, true);
      wallRun(b.u1, b.vInner, b.u1, b.vOuter, 0.34, b.peak + 0.08, b.low + 0.16, 2, true);
    } else {
      const cheekU = b.taperSide < 0 ? b.u1 : b.u0;
      wallRun(cheekU, b.vInner, cheekU, b.vOuter, 0.36, b.peak + 0.08, b.low + 0.16, 3, true);
    }
  }

  // Build crisp 3D staircases with dark-bronze handrails matching real OSM steps
  function addStaircase(uCenter, vStart, vEnd, widthU, stepsCount, startLift, endLift) {
    const dv = (vEnd - vStart) / stepsCount;
    const run = Math.abs(dv) + 0.04;
    for (let i = 0; i < stepsCount; i++) {
      const vm = vStart + dv * (i + 0.5);
      const [wx, wz] = fromUV(uCenter, vm);
      const gy = baseGround(wx, wz);
      const topLift = startLift + (endLift - startLift) * ((i + 1) / stepsCount);
      uvBox(uCenter, vm, gy - 0.05, gy + 0.29 + topLift, widthU, run, i % 2 ? concreteStep : concreteTread, 4);
    }
    const span = Math.abs(vEnd - vStart);
    const [sx, sz] = fromUV(uCenter, vStart);
    const [ex, ez] = fromUV(uCenter, vEnd);
    const y0 = baseGround(sx, sz) + 0.29 + startLift + 0.92;
    const y1 = baseGround(ex, ez) + 0.29 + endLift + 0.92;
    for (const side of [-1, 1]) {
      const uRail = uCenter + side * (widthU * 0.5 - 0.12);
      for (const t of [0.06, 0.5, 0.94]) {
        const vt = vStart + (vEnd - vStart) * t;
        const [px, pz] = fromUV(uRail, vt);
        const py = baseGround(px, pz) + 0.29 + startLift + (endLift - startLift) * t;
        uvBox(uRail, vt, py - 0.04, py + 0.92, 0.05, 0.05, bronzeRail, 0);
      }
      const [mx, mz] = fromUV(uRail, (vStart + vEnd) * 0.5);
      const slope = Math.atan2(y1 - y0, span) * (vEnd > vStart ? 1 : -1);
      const railGeo = new T.BoxGeometry(0.055, 0.055, Math.hypot(span, y1 - y0))
        .rotateX(slope)
        .rotateY(yaw)
        .translate(mx - CX, (y0 + y1) * 0.5 - originY, mz - CZ);
      builder.add(railGeo, bronzeRail, 0);
    }
  }

  // SW Engineering Mall central atrium steps up to semicircular patio
  addStaircase(PATIO_U, -30.7, -27.4, 4.4, 6, 0.0, PATIO_LIFT);

  // NE Northwestern Ave twin staircases flanking the center embankment
  addStaircase(-4.9, 30.0, 23.4, 2.35, 8, 0.0, 0.72);
  addStaircase(5.1, 30.3, 24.3, 2.35, 8, 0.0, 0.72);

  const wallModel = builder.finish('MSEE embankments & retaining walls');
  wallModel.matrixAutoUpdate = false;
  wallModel.updateMatrix();
  for (const child of wallModel.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }

  return { grassMesh, wallModel };
}
