import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Exact MSEE (id 158307858) local coordinate frame derived from data/world.json.gz:
// Center (95.7, -82.0), u-axis NW->SE along length (75.3m), v-axis SW->NE (Engineering Mall -> Northwestern Ave, 35.1m).
const CX = 95.73;
const CZ = -81.98;
const UX = 0.63596;
const UZ = 0.77172;
const VX = 0.77172;
const VZ = -0.63596;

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

// Sloped earth-berm embankment zones around MSEE (strictly clear of all OSM walkways, ramps, stairs, and building walls).
// SW (Engineering Mall side): sweeping iconic grass embankments flanking the central atrium walkway & steps (u = -0.1).
// NE (Northwestern Ave side): tiered architectural grass embankments between the upper MSEE promenade (v = 22.7)
// and Northwestern Ave sidewalk (v = 31.5), framed by twin staircases (u = -4.9, +5.1) and outer curved ramps.
const swBerms = [
  { u0: -35.8, u1: -2.8, vOuter: -32.6, vInner: -18.0, low: 0.14, peak: 2.05 },
  { u0: 2.8, u1: 35.8, vOuter: -32.6, vInner: -18.0, low: 0.14, peak: 2.05 },
];

const neBerms = [
  // Center raised planter embankment directly between the twin Northwestern Ave staircases
  { u0: -3.2, u1: 3.4, vInner: 24.3, vOuter: 30.1, low: 0.28, peak: 1.55, taperSide: 0 },
  // Outer north wing grass embankment along the NW curved ramp & Northwestern Ave
  { u0: -36.0, u1: -24.1, vInner: 24.4, vOuter: 30.0, low: 0.22, peak: 1.65, taperSide: -1 },
  // Outer south wing grass embankment along the SE curved ramp & Northwestern Ave
  { u0: 24.4, u1: 36.2, vInner: 24.4, vOuter: 30.0, low: 0.22, peak: 1.65, taperSide: 1 },
  // Inner upper & lower terraced planter berms framing the switchback ramps
  { u0: -20.2, u1: -13.6, vInner: 24.2, vOuter: 25.9, low: 0.85, peak: 1.38, taperSide: 0 },
  { u0: 13.8, u1: 20.1, vInner: 24.2, vOuter: 25.9, low: 0.85, peak: 1.38, taperSide: 0 },
  { u0: -20.5, u1: -6.9, vInner: 28.6, vOuter: 30.1, low: 0.26, peak: 0.82, taperSide: 0 },
  { u0: 7.0, u1: 20.7, vInner: 28.6, vOuter: 30.1, low: 0.26, peak: 0.82, taperSide: 0 },
];

function evalSwBerm(b, u, v) {
  if (u < b.u0 || u > b.u1 || v < b.vOuter || v > b.vInner) return 0;
  // Slope rises cleanly from Engineering Mall walk (vOuter) toward MSEE wall (vInner)
  const sv = smoothstep(b.vOuter, b.vInner - 1.2, v);
  // Gentle tapered end on the outer building corner, crisp retained cheek wall on the atrium side
  const outerEnd = b.u0 < 0
    ? smoothstep(b.u0, b.u0 + 4.4, u)
    : smoothstep(b.u1, b.u1 - 4.4, u);
  const edgeSoft = smoothstep(b.vOuter, b.vOuter + 1.1, v);
  const crown = b.low + (b.peak - b.low) * (0.12 + 0.88 * sv) * (0.28 + 0.72 * outerEnd);
  return crown * (0.35 + 0.65 * edgeSoft);
}

function evalNeBerm(b, u, v) {
  if (u < b.u0 || u > b.u1 || v < b.vInner || v > b.vOuter) return 0;
  // High toward MSEE upper promenade (vInner), sloping smoothly down toward Northwestern Ave (vOuter)
  const sv = smoothstep(b.vOuter, b.vInner + 0.4, v);
  let endFade = 1;
  if (b.taperSide < 0) endFade = 0.35 + 0.65 * smoothstep(b.u0, b.u0 + 5.2, u);
  else if (b.taperSide > 0) endFade = 0.35 + 0.65 * smoothstep(b.u1, b.u1 - 5.2, u);
  return (b.low + (b.peak - b.low) * sv) * endFade;
}

// Walkable elevation lift integrated into world.ground(x, z) so players & NPCs can climb the embankments & stairs.
export function mseeEmbankmentLift(x, z) {
  if (x < 34 || x > 158 || z < -144 || z > -24) return 0;
  const [u, v] = toUV(x, z);
  if (u < -38 || u > 38 || v < -34 || v > 32) return 0;

  // SW Engineering Mall embankments
  if (v < -17.5 && v >= -33) {
    for (let i = 0; i < swBerms.length; i++) {
      const h = evalSwBerm(swBerms[i], u, v);
      if (h > 0) return h;
    }
    // Central SW atrium walkway & steps (gentle climb from Engineering Mall up to atrium landing)
    if (Math.abs(u + 0.1) <= 2.4 && v >= -30.8 && v <= -17.6) {
      return 0.58 * smoothstep(-30.7, -27.4, v);
    }
    return 0;
  }

  // NE Northwestern Ave embankments
  if (v > 23.6 && v <= 30.8) {
    for (let i = 0; i < neBerms.length; i++) {
      const h = evalNeBerm(neBerms[i], u, v);
      if (h > 0) return h;
    }
    // Twin NE staircases rising smoothly from lower sidewalk to upper MSEE terrace
    if (Math.abs(u + 4.9) <= 1.35 && v >= 22.8 && v <= 30.1) {
      return 0.72 * smoothstep(30.0, 23.4, v);
    }
    if (Math.abs(u - 5.1) <= 1.35 && v >= 24.0 && v <= 30.3) {
      return 0.72 * smoothstep(30.3, 24.3, v);
    }
  }
  return 0;
}

const stoneWall = '#a89f90';
const stoneCap = '#c8bfb0';
const concreteStep = '#b3ada1';
const concreteTread = '#c6c0b4';
const bronzeRail = '#33383a';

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
      // Skirt outer boundary vertices slightly down into the terrain so no gap ever shows on hills.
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
      const a = r * cols + k;
      const b = a + 1;
      const d = (r + 1) * cols + k;
      const e = d + 1;
      // Ensure +Y upward normals in MSEE (u, v) right-handed orientation:
      // cross(du, dv) has y = ux*vz - uz*vx = -1, so (a, b, e) / (a, e, d) points +Y.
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
  const yaw = Math.atan2(-UZ, UX); // Aligns local +X with u-axis, local +Z with -v-axis
  const originY = baseGround(CX, CZ);

  // 1. Batched sloped grass embankments mesh (1 draw call)
  const grassParts = [];
  for (const b of swBerms) {
    grassParts.push(buildGrassPatch(b.u0, b.u1, b.vOuter, b.vInner, 18, 10, (u, v) => evalSwBerm(b, u, v), baseGround));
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

  // 2. Batched architectural concrete & Indiana limestone retaining walls, seat caps, and staircases (1 draw call)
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

  // SW Engineering Mall stepped wing retaining walls flanking the central atrium approach (u = ±2.75)
  // plus low limestone curb seat walls along the Engineering Mall edge (v = -32.6)
  for (const b of swBerms) {
    const innerU = b.u0 < 0 ? b.u1 : b.u0;
    // Stepped cheek retaining wall rising from Engineering Mall toward MSEE atrium
    wallRun(innerU, b.vOuter, innerU, b.vInner, 0.42, 0.48, b.peak + 0.16, 6, true);
    // Low architectural seat-wall curb framing the base of the grass embankment along Engineering Mall
    wallRun(b.u0 + 0.4, b.vOuter, b.u1 - 0.4, b.vOuter, 0.34, 0.34, 0.34, 5, true);
  }

  // NE Northwestern Ave retaining walls along the upper MSEE promenade & lower sidewalk seat curbs
  for (const b of neBerms) {
    const segs = Math.max(2, Math.round((b.u1 - b.u0) / 5.5));
    const hInner0 = b.taperSide < 0 ? b.peak * 0.48 : b.peak;
    const hInner1 = b.taperSide > 0 ? b.peak * 0.48 : b.peak;
    // Upper retaining wall backing the MSEE promenade edge
    wallRun(b.u0, b.vInner, b.u1, b.vInner, 0.38, hInner0 + 0.08, hInner1 + 0.08, segs, true);
    // Lower curb wall along Northwestern Ave sidewalk
    wallRun(b.u0, b.vOuter, b.u1, b.vOuter, 0.30, b.low + 0.16, b.low + 0.16, segs, true);
    // Crisp side cheek walls on the center & terraced planter embankments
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
    // Twin dark-bronze handrail stanchions & sloping rail bars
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

  // SW Engineering Mall central atrium steps + raised atrium entry landing pad
  addStaircase(-0.1, -30.7, -27.4, 4.1, 6, 0.0, 0.58);
  {
    const [wx, wz] = fromUV(-0.1, -22.5);
    const gy = baseGround(wx, wz);
    uvBox(-0.1, -22.5, gy - 0.08, gy + 0.29 + 0.56, 4.8, 9.7, concreteStep, 4);
  }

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
