import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

export const ELLIOTT_ID = 74151922;
export const HOVDE_ID = 75498146;
export const UNIVERSITY_HALL_ID = 158307901;
export const ARMORY_ID = 117147171;
export const CL50_ID = 309492283;

export const centralCoreIds = [
  ELLIOTT_ID,
  HOVDE_ID,
  UNIVERSITY_HALL_ID,
  ARMORY_ID,
  CL50_ID,
];

export const centralCoreHeights = {
  [ELLIOTT_ID]: 25.0,
  [HOVDE_ID]: 19.2,
  [UNIVERSITY_HALL_ID]: 19.0,
  [ARMORY_ID]: 21.5,
  [CL50_ID]: 12.6,
};

// Ready entries for src/main.js `landmarks` array:
// [name, osmName, x, z, arrival([ax, az, pitch]), address, approach([px, pz]), lookAt([lx, lz])]
// All arrival, approach, and lookAt coordinates verified strictly outside every building polygon.
export const centralCoreLandmarks = [
  [
    'Elliott Hall of Music',
    'Elliott Hall of Music (ELLT)',
    -102.4,
    78.0,
    [-63.0, 118.0, 0.14],
    '712 Third St.',
    [-73.5, 106.5],
    [-80.2, 99.3],
  ],
  [
    'Hovde Hall of Administration',
    'Hovde Hall of Administration (HOVD)',
    -54.3,
    40.0,
    [-22.0, 14.0, 0.10],
    '610 Purdue Mall',
    [-34.5, 24.5],
    [-42.9, 31.6],
  ],
  [
    'University Hall',
    'University Hall (UNIV)',
    -118.1,
    368.3,
    [-87.0, 368.3, 0.11],
    '672 Oval Dr.',
    [-99.5, 368.3],
    [-107.0, 368.3],
  ],
  [
    'Purdue Armory',
    'Armory (AR)',
    -209.9,
    64.6,
    [-209.9, 134.0, 0.12],
    '812 Third St.',
    [-209.9, 118.5],
    [-209.9, 109.2],
  ],
  [
    'Class of 1950 Lecture Hall (CL50)',
    'Class of 1950 Lecture Hall (CL50)',
    -106.6,
    249.2,
    [-106.3, 276.5, 0.08],
    '480 Oval Dr.',
    [-106.3, 271.0],
    [-106.6, 260.0],
  ],
];

// Stylized PBR Purdue architectural palette
// Finishes: 0=metal/wood, 1=brick, 2=slate/roof, 3=limestone, 4=concrete,
//           5=daytime glass -> warm dusk glow, 6=cool sky-reflective glass, 7=backlit dial/plaque
const PAL = {
  brickElliott: '#864c3d',
  brickElliottDark: '#6e3d31',
  brickHovde: '#8b4b3b',
  brickHovdeDark: '#733c2f',
  brickUniv: '#773f33',
  brickUnivDark: '#603228',
  brickArmory: '#824638',
  brickArmoryDark: '#69372c',
  limestone: '#c8bda8',
  limestoneLight: '#d6ccb8',
  limestonePlinth: '#b4a892',
  limestoneShade: '#9e9380',
  granite: '#9a958b',
  slateDark: '#3b4048',
  slateMid: '#464c56',
  slateLight: '#525863',
  copper: '#536e66',
  bronze: '#36332e',
  mullion: '#2a2f34',
  darkBacking: '#1d2227',
  glassCoolA: '#465c69',
  glassCoolB: '#536a77',
  glassCoolC: '#3c505c',
  glassWarmA: '#dda65c',
  glassWarmB: '#e6ba74',
  terracotta: '#965643',
};

// ---------------------------------------------------------------------------
// Shared geometry & sign helpers
// ---------------------------------------------------------------------------

function normalizeRing(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    area += ax * bz - az * bx;
  }
  // Normalize to negative signed area so outward normal of edge A->B is (-dz/L, +dx/L)
  return area < 0 ? ring : [...ring].reverse();
}

function makeFrame(builder, yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);

  function toLocal(u, y, v) {
    return [u * c + v * s, y, -u * s + v * c];
  }

  function toUV(wx, wz, bx, bz) {
    const ox = wx - bx;
    const oz = wz - bz;
    return [ox * c - oz * s, ox * s + oz * c];
  }

  function addRaw(geo, color, finish = 0) {
    builder.add(geo, color, finish);
  }

  function box(w, h, d, u, y, v, color, finish = 0, extraYaw = 0) {
    const [lx, ly, lz] = toLocal(u, y, v);
    builder.box(w, h, d, lx, ly, lz, color, finish, yaw + extraYaw);
  }

  function plane(w, h, u, y, v, facingYaw, color, finish = 0) {
    const [lx, ly, lz] = toLocal(u, y, v);
    const geo = new T.PlaneGeometry(w, h).rotateY(yaw + facingYaw).translate(lx, ly, lz);
    builder.add(geo, color, finish);
  }

  function signPlane(w, h, u, y, v, facingYaw) {
    const [lx, ly, lz] = toLocal(u, y, v);
    return new T.PlaneGeometry(w, h).rotateY(yaw + facingYaw).translate(lx, ly, lz);
  }

  function cyl(rTop, rBot, h, segs, u, y, v, color, finish = 0, openEnded = false) {
    const [lx, ly, lz] = toLocal(u, y, v);
    const geo = new T.CylinderGeometry(rTop, rBot, h, segs, 1, openEnded).translate(lx, ly, lz);
    builder.add(geo, color, finish);
  }

  function quad(a, b, cPt, dPt, color, finish = 0) {
    const pA = toLocal(...a);
    const pB = toLocal(...b);
    const pC = toLocal(...cPt);
    const pD = toLocal(...dPt);
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([...pA, ...pB, ...pC, ...pA, ...pC, ...pD], 3),
    );
    geo.computeVertexNormals();
    builder.add(geo, color, finish);
  }

  function tri(a, b, cPt, color, finish = 0) {
    const pA = toLocal(...a);
    const pB = toLocal(...b);
    const pC = toLocal(...cPt);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute([...pA, ...pB, ...pC], 3));
    geo.computeVertexNormals();
    builder.add(geo, color, finish);
  }

  // Watertight 4-slope hipped roof (6 triangles total)
  function hipRoof(u0, u1, v0, v1, baseY, rise, color = PAL.slateDark, finish = 2) {
    const du = u1 - u0;
    const dv = v1 - v0;
    const topY = baseY + rise;
    if (du >= dv) {
      const hip = Math.min(dv * 0.48, du * 0.28);
      const vm = (v0 + v1) * 0.5;
      const r0 = [u0 + hip, topY, vm];
      const r1 = [u1 - hip, topY, vm];
      const c00 = [u0, baseY, v0];
      const c10 = [u1, baseY, v0];
      const c11 = [u1, baseY, v1];
      const c01 = [u0, baseY, v1];
      quad(c00, r0, r1, c10, color, finish); // -v slope
      quad(c11, r1, r0, c01, PAL.slateMid, finish); // +v slope
      tri(c10, r1, c11, color, finish); // +u hip
      tri(c01, r0, c00, PAL.slateMid, finish); // -u hip
      // Ridge cap bar
      box(Math.max(0.4, (u1 - hip) - (u0 + hip) + 0.16), 0.14, 0.22, (u0 + u1) * 0.5, topY + 0.04, vm, PAL.slateLight, 2);
    } else {
      const hip = Math.min(du * 0.48, dv * 0.28);
      const um = (u0 + u1) * 0.5;
      const r0 = [um, topY, v0 + hip];
      const r1 = [um, topY, v1 - hip];
      const c00 = [u0, baseY, v0];
      const c10 = [u1, baseY, v0];
      const c11 = [u1, baseY, v1];
      const c01 = [u0, baseY, v1];
      quad(c10, r0, r1, c11, color, finish); // +u slope
      quad(c01, r1, r0, c00, PAL.slateMid, finish); // -u slope
      tri(c00, r0, c10, color, finish); // -v hip
      tri(c11, r1, c01, PAL.slateMid, finish); // +v hip
      box(0.22, 0.14, Math.max(0.4, (v1 - hip) - (v0 + hip) + 0.16), um, topY + 0.04, (v0 + v1) * 0.5, PAL.slateLight, 2);
    }
  }

  // Crisp pitched gable roof with triangular end walls & raking verge trim
  function gableRoof(
    u0,
    u1,
    v0,
    v1,
    baseY,
    rise,
    {
      ridgeAlongU = false,
      roofColor = PAL.slateDark,
      roofAlt = PAL.slateMid,
      gableColor = PAL.brickUniv,
      gableFinish = 1,
      trimColor = PAL.limestone,
      overhang = 0.28,
      closeEnds = [true, true],
    } = {},
  ) {
    const topY = baseY + rise;
    if (ridgeAlongU) {
      const vm = (v0 + v1) * 0.5;
      const spanV = (v1 - v0) * 0.5;
      const slopeLen = Math.hypot(spanV + overhang, rise);
      const slopeAngle = Math.atan2(rise, spanV);
      const ou0 = u0 - overhang;
      const ou1 = u1 + overhang;
      const ov0 = v0 - overhang;
      const ov1 = v1 + overhang;
      const eaveY = baseY - overhang * (rise / spanV);
      // Two roof planes (upper faces)
      quad([ou0, eaveY, ov0], [ou0, topY, vm], [ou1, topY, vm], [ou1, eaveY, ov0], roofColor, 2);
      quad([ou1, eaveY, ov1], [ou1, topY, vm], [ou0, topY, vm], [ou0, eaveY, ov1], roofAlt, 2);
      // Underside eaves closure (subtle dark soffit)
      quad([ou1, eaveY - 0.06, ov0], [ou1, topY - 0.08, vm], [ou0, topY - 0.08, vm], [ou0, eaveY - 0.06, ov0], PAL.slateDark, 2);
      quad([ou0, eaveY - 0.06, ov1], [ou0, topY - 0.08, vm], [ou1, topY - 0.08, vm], [ou1, eaveY - 0.06, ov1], PAL.slateDark, 2);
      // Ridge crest
      box(ou1 - ou0 + 0.1, 0.18, 0.24, (u0 + u1) * 0.5, topY + 0.06, vm, trimColor, 3);
      // Gable end triangles + stone verge trim
      if (closeEnds[0]) {
        tri([u0, baseY, v1], [u0, topY, vm], [u0, baseY, v0], gableColor, gableFinish);
        const rLen = Math.hypot(spanV + 0.16, rise);
        for (const side of [-1, 1]) {
          const [lx, ly, lz] = toLocal(u0 - 0.08, baseY + rise * 0.5 + 0.06, vm + side * spanV * 0.5);
          addRaw(
            new T.BoxGeometry(0.24, 0.20, rLen)
              .rotateX(side * slopeAngle)
              .rotateY(yaw)
              .translate(lx, ly, lz),
            trimColor,
            3,
          );
        }
      }
      if (closeEnds[1]) {
        tri([u1, baseY, v0], [u1, topY, vm], [u1, baseY, v1], gableColor, gableFinish);
        const rLen = Math.hypot(spanV + 0.16, rise);
        for (const side of [-1, 1]) {
          const [lx, ly, lz] = toLocal(u1 + 0.08, baseY + rise * 0.5 + 0.06, vm + side * spanV * 0.5);
          addRaw(
            new T.BoxGeometry(0.24, 0.20, rLen)
              .rotateX(side * slopeAngle)
              .rotateY(yaw)
              .translate(lx, ly, lz),
            trimColor,
            3,
          );
        }
      }
      void slopeLen;
    } else {
      const um = (u0 + u1) * 0.5;
      const spanU = (u1 - u0) * 0.5;
      const slopeAngle = Math.atan2(rise, spanU);
      const ou0 = u0 - overhang;
      const ou1 = u1 + overhang;
      const ov0 = v0 - overhang;
      const ov1 = v1 + overhang;
      const eaveY = baseY - overhang * (rise / spanU);
      quad([ou1, eaveY, ov0], [um, topY, ov0], [um, topY, ov1], [ou1, eaveY, ov1], roofColor, 2);
      quad([ou0, eaveY, ov1], [um, topY, ov1], [um, topY, ov0], [ou0, eaveY, ov0], roofAlt, 2);
      quad([ou1, eaveY - 0.06, ov1], [um, topY - 0.08, ov1], [um, topY - 0.08, ov0], [ou1, eaveY - 0.06, ov0], PAL.slateDark, 2);
      quad([ou0, eaveY - 0.06, ov0], [um, topY - 0.08, ov0], [um, topY - 0.08, ov1], [ou0, eaveY - 0.06, ov1], PAL.slateDark, 2);
      box(0.24, 0.18, ov1 - ov0 + 0.1, um, topY + 0.06, (v0 + v1) * 0.5, trimColor, 3);
      const rLen = Math.hypot(spanU + 0.16, rise);
      if (closeEnds[0]) {
        tri([u0, baseY, v0], [um, topY, v0], [u1, baseY, v0], gableColor, gableFinish);
        for (const side of [-1, 1]) {
          const [lx, ly, lz] = toLocal(um + side * spanU * 0.5, baseY + rise * 0.5 + 0.06, v0 - 0.08);
          addRaw(
            new T.BoxGeometry(rLen, 0.20, 0.24)
              .rotateZ(-side * slopeAngle)
              .rotateY(yaw)
              .translate(lx, ly, lz),
            trimColor,
            3,
          );
        }
      }
      if (closeEnds[1]) {
        tri([u1, baseY, v1], [um, topY, v1], [u0, baseY, v1], gableColor, gableFinish);
        for (const side of [-1, 1]) {
          const [lx, ly, lz] = toLocal(um + side * spanU * 0.5, baseY + rise * 0.5 + 0.06, v1 + 0.08);
          addRaw(
            new T.BoxGeometry(rLen, 0.20, 0.24)
              .rotateZ(-side * slopeAngle)
              .rotateY(yaw)
              .translate(lx, ly, lz),
            trimColor,
            3,
          );
        }
      }
    }
  }

  // Classical triangular pediment facing along facingYaw (0=+v, PI=-v, PI/2=+u, -PI/2=-u)
  function pediment(w, h, depth, u, baseY, v, facingYaw, tympColor = PAL.limestone, trimColor = PAL.limestoneLight) {
    const hw = w * 0.5;
    const shape = new T.Shape([
      new T.Vector2(-hw, 0),
      new T.Vector2(hw, 0),
      new T.Vector2(0, h),
    ]);
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      .translate(0, 0, -depth * 0.5)
      .rotateY(yaw + facingYaw);
    const [lx, ly, lz] = toLocal(u, baseY, v);
    geo.translate(lx, ly, lz);
    builder.add(geo, tympColor, 3);

    // Recessed tympanum shadow panel + raking cornice ledges
    const rLen = Math.hypot(hw + 0.24, h);
    const rAngle = Math.atan2(h, hw);
    for (const side of [-1, 1]) {
      const rake = new T.BoxGeometry(rLen, 0.26, depth + 0.34)
        .rotateZ(-side * rAngle)
        .translate(side * hw * 0.5, h * 0.5 + 0.08, 0.06)
        .rotateY(yaw + facingYaw)
        .translate(lx, ly, lz);
      builder.add(rake, trimColor, 3);
    }
    // Horizontal cornice shelf
    const shelf = new T.BoxGeometry(w + 0.5, 0.24, depth + 0.36)
      .translate(0, -0.06, 0.06)
      .rotateY(yaw + facingYaw)
      .translate(lx, ly, lz);
    builder.add(shelf, trimColor, 3);
  }

  // Low-triangle framed window placed on any axis-aligned local wall
  function win(
    u,
    y,
    v,
    w,
    h,
    facingYaw,
    seed,
    {
      sill = true,
      lintel = true,
      keystone = false,
      arched = false,
      warmBias = 3,
      mullionCols = 1,
      mullionRows = 1,
      frameColor = PAL.mullion,
      trimColor = PAL.limestone,
    } = {},
  ) {
    const nx = Math.sin(facingYaw);
    const nz = Math.cos(facingYaw);
    const isWarm = Math.abs(seed) % warmBias === 0;
    const glassColor = isWarm
      ? (Math.abs(seed) % 2 === 0 ? PAL.glassWarmA : PAL.glassWarmB)
      : [PAL.glassCoolA, PAL.glassCoolB, PAL.glassCoolC][Math.abs(seed) % 3];
    const finish = isWarm ? 5 : 6;

    // Dark frame plane + glass plane (4 triangles total!)
    plane(w + 0.14, h + 0.14, u + nx * 0.025, y, v + nz * 0.025, facingYaw, frameColor, 0);
    plane(w, h, u + nx * 0.045, y, v + nz * 0.045, facingYaw, glassColor, finish);

    // Slim mullions as planes (2 tris each)
    const tx = Math.cos(facingYaw);
    const tz = -Math.sin(facingYaw);
    for (let cIdx = 1; cIdx <= mullionCols; cIdx++) {
      const off = w * (cIdx / (mullionCols + 1) - 0.5);
      plane(0.055, h, u + tx * off + nx * 0.058, y, v + tz * off + nz * 0.058, facingYaw, frameColor, 0);
    }
    for (let rIdx = 1; rIdx <= mullionRows; rIdx++) {
      const off = h * (rIdx / (mullionRows + 1) - 0.5);
      plane(w, 0.055, u + nx * 0.058, y + off, v + nz * 0.058, facingYaw, frameColor, 0);
    }

    if (sill) {
      box(w + 0.22, 0.14, 0.20, u + nx * 0.08, y - h * 0.5 - 0.09, v + nz * 0.08, trimColor, 3, facingYaw);
    }
    if (arched) {
      // Crisp 3D limestone arch lintel + raised keystone accent plane
      const topY = y + h * 0.5;
      box(w + 0.26, 0.22, 0.18, u + nx * 0.07, topY + 0.12, v + nz * 0.07, trimColor, 3, facingYaw);
      plane(w * 0.64, 0.22, u + nx * 0.165, topY + 0.24, v + nz * 0.165, facingYaw, PAL.limestoneLight, 3);
      plane(0.24, 0.36, u + nx * 0.175, topY + 0.24, v + nz * 0.175, facingYaw, PAL.limestoneLight, 3);
    } else if (lintel) {
      box(w + 0.24, 0.20, 0.17, u + nx * 0.06, y + h * 0.5 + 0.11, v + nz * 0.06, trimColor, 3, facingYaw);
      if (keystone) {
        plane(0.24, 0.32, u + nx * 0.155, y + h * 0.5 + 0.14, v + nz * 0.155, facingYaw, PAL.limestoneLight, 3);
      }
    }
  }

  return { toLocal, toUV, addRaw, box, plane, signPlane, cyl, quad, tri, hipRoof, gableRoof, pediment, win };
}

// One merged sign mesh per building (guarded for headless Node smoke tests)
function attachSignBatch(model, entries) {
  if (typeof document === 'undefined' || !entries.length) return null;
  const rowH = 96;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = entries.length * rowH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const geos = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const y0 = i * rowH;
    const cy = y0 + rowH * 0.5;
    if (e.bg) {
      ctx.fillStyle = e.bg;
      ctx.fillRect(0, y0, canvas.width, rowH);
    }
    if (e.border) {
      ctx.strokeStyle = e.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(10, y0 + 10, canvas.width - 20, rowH - 20);
    }
    ctx.font = e.font || '600 42px Georgia, "Times New Roman", serif';
    // Subtle carved-in-stone highlight + recessed letter shadow
    if (e.engrave) {
      ctx.fillStyle = 'rgba(255,250,238,0.45)';
      ctx.fillText(e.text, 512, cy + 2, 960);
    }
    ctx.fillStyle = e.color || '#574e40';
    ctx.fillText(e.text, 512, cy, 960);

    const g = e.geometry;
    const uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      uv.setY(j, 1 - (i + 1 - uv.getY(j)) / entries.length);
    }
    geos.push(g);
  }

  const merged = mergeGeometries(geos);
  for (const g of geos) g.dispose();
  if (!merged) return null;

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  const mat = new T.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 0.88,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new T.Mesh(merged, mat);
  mesh.name = `${model.name} Signs`;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  model.add(mesh);
  return mesh;
}

function freezeModel(model) {
  for (const child of model.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }
  model.matrixAutoUpdate = false;
  model.updateMatrix();
  return model;
}

// Helper to create a clean polygon-edge frame in building-local coords (bx, bz)
function forEachEdge(ring, bx, bz, visitor) {
  const norm = normalizeRing(ring);
  for (let i = 0; i < norm.length; i++) {
    const [ax, az] = norm[i];
    const [px, pz] = norm[(i + 1) % norm.length];
    const dx = px - ax;
    const dz = pz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const nx = -dz / len;
    const nz = dx / len;
    const mx = (ax + px) * 0.5 - bx;
    const mz = (az + pz) * 0.5 - bz;
    const facingYaw = Math.atan2(nx, nz);
    visitor({ i, ax: ax - bx, az: az - bz, px: px - bx, pz: pz - bz, mx, mz, len, nx, nz, facingYaw });
  }
}

// ===========================================================================
// 1. ELLIOTT HALL OF MUSIC (74151922) — 1940 Walter Scholer PWA Art Deco
// ===========================================================================
function buildElliott(scene, b, material) {
  const builder = landmarkBuilder(scene, b, material);
  // Principal axis aligned to edge 16->17 (56.16m SE Centennial Mall front)
  const yaw = 0.68197;
  const f = makeFrame(builder, yaw);
  const signs = [];

  const mainRoofH = 18.5;
  const lowWingH = 9.6; // Real-world 2-story NE connector/backstage wing receiving the Hovde skybridge
  const stageH = 25.0;

  function extrudeSubRing(subRing, height, color, finish, base) {
    const shape = new T.Shape(subRing.map(([px, pz]) => new T.Vector2(px - b.x, -(pz - b.z))));
    builder.add(
      new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, base, 0),
      color,
      finish,
    );
  }

  // 1. Exact OSM footprint split along E00..E17 (ellU ≈ +31.7):
  //    - Unified Bedford limestone plinth across full footprint (y = -0.8 .. 2.6)
  //    - Tall main auditorium hall E00..E17 (y = 2.6 .. 18.5)
  //    - Low 2-story NE backstage/bridge-landing wing E17..E28..E00 (y = 2.6 .. 9.6)
  builder.footprint(3.4, PAL.limestonePlinth, 3, -0.8); // y = -0.8 .. 2.6
  if (b.ring.length >= 29) {
    const mainHallRing = b.ring.slice(0, 18);
    const lowWingRing = [b.ring[17], ...b.ring.slice(18), b.ring[0]];
    extrudeSubRing(mainHallRing, mainRoofH - 2.6, PAL.brickElliott, 1, 2.6);
    extrudeSubRing(mainHallRing, 0.14, PAL.slateDark, 2, mainRoofH - 0.04);
    extrudeSubRing(lowWingRing, lowWingH - 2.6, PAL.brickElliott, 1, 2.6);
    extrudeSubRing(lowWingRing, 0.14, PAL.slateDark, 2, lowWingH - 0.04);
  } else {
    builder.footprint(mainRoofH - 2.6, PAL.brickElliott, 1, 2.6);
    builder.footprint(0.14, PAL.slateDark, 2, mainRoofH - 0.04);
  }

  // 2. Perimeter Art Deco horizontal speed-line stringcourses, stepped limestone parapet & curved apse pilasters
  forEachEdge(b.ring, b.x, b.z, (e) => {
    const [uA, vA] = f.toUV(e.ax + b.x, e.az + b.z, b.x, b.z);
    const [uB, vB] = f.toUV(e.px + b.x, e.pz + b.z, b.x, b.z);
    const uMid = (uA + uB) * 0.5;
    const vMid = (vA + vB) * 0.5;
    const isCurvedApse = uMid < -24.5;
    const isSEFront = vMid > 29.5 && e.len > 40;
    const isNWWall = vMid < -26.5 && e.len > 40;
    const isLowWing = b.ring.length >= 29 && uMid > 31.85;
    const edgeRoofH = isLowWing ? lowWingH : mainRoofH;

    // Continuous limestone water-table & stepped Art Deco crown parapet at the true wing height
    builder.box(e.len + 0.16, 0.30, 0.24, e.mx + e.nx * 0.08, 2.62, e.mz + e.nz * 0.08, PAL.limestoneLight, 3, e.facingYaw);
    if (isLowWing) {
      builder.box(e.len + 0.16, 0.22, 0.20, e.mx + e.nx * 0.07, 5.65, e.mz + e.nz * 0.07, PAL.limestone, 3, e.facingYaw);
      builder.box(e.len + 0.20, 0.62, 0.30, e.mx + e.nx * 0.10, edgeRoofH - 0.26, e.mz + e.nz * 0.10, PAL.limestone, 3, e.facingYaw);
      builder.box(e.len + 0.24, 0.28, 0.38, e.mx + e.nx * 0.12, edgeRoofH + 0.16, e.mz + e.nz * 0.12, PAL.limestoneLight, 3, e.facingYaw);
    } else {
      builder.box(e.len + 0.16, 0.26, 0.20, e.mx + e.nx * 0.07, 11.4, e.mz + e.nz * 0.07, PAL.limestone, 3, e.facingYaw);
      builder.box(e.len + 0.20, 0.92, 0.34, e.mx + e.nx * 0.10, edgeRoofH - 0.38, e.mz + e.nz * 0.10, PAL.limestone, 3, e.facingYaw);
      builder.box(e.len + 0.24, 0.36, 0.44, e.mx + e.nx * 0.12, edgeRoofH + 0.22, e.mz + e.nz * 0.12, PAL.limestoneLight, 3, e.facingYaw);
    }

    // Grand curved SW/West Art Deco auditorium apse: tall fluted limestone pilasters + multi-story lobby glazing
    if (isCurvedApse) {
      // Projecting fluted Indiana limestone pilaster at each curved facet vertex
      builder.box(0.84, 16.35, 0.62, e.ax + e.nx * 0.22, 10.72, e.az + e.nz * 0.22, PAL.limestoneLight, 3, e.facingYaw);
      builder.box(0.50, 16.65, 0.22, e.ax + e.nx * 0.52, 10.82, e.az + e.nz * 0.52, PAL.limestone, 3, e.facingYaw);
      // Tall stepped crown frieze band above the curved lobby
      builder.box(e.len + 0.24, 1.45, 0.36, e.mx + e.nx * 0.14, 17.75, e.mz + e.nz * 0.14, PAL.limestoneLight, 3, e.facingYaw);

      // Tall recessed multi-story bronze-mullioned lobby windows along each apse segment
      const bays = Math.max(1, Math.floor(e.len / 4.4));
      for (let k = 0; k < bays; k++) {
        const t = (k + 0.5) / bays;
        const wx = e.ax + (e.px - e.ax) * t;
        const wz = e.az + (e.pz - e.az) * t;
        const winW = Math.min(2.6, (e.len / bays) - 1.15);
        if (winW < 1.1) continue;
        const isWarm = (e.i + k) % 2 === 0;
        const glassCol = isWarm ? PAL.glassWarmA : PAL.glassCoolA;
        const fin = isWarm ? 5 : 6;
        // Continuous vertical window bay spanning 3 foyer tiers with bronze spandrel bars
        const pFrame = new T.PlaneGeometry(winW + 0.16, 11.4).rotateY(e.facingYaw).translate(wx + e.nx * 0.04, 9.8, wz + e.nz * 0.04);
        builder.add(pFrame, PAL.bronze, 0);
        const pGlass = new T.PlaneGeometry(winW, 11.1).rotateY(e.facingYaw).translate(wx + e.nx * 0.06, 9.8, wz + e.nz * 0.06);
        builder.add(pGlass, glassCol, fin);
        // Bronze horizontal floor spandrels + central vertical bronze mullion
        for (const sy of [6.2, 9.8, 13.4]) {
          builder.box(winW + 0.12, 0.42, 0.14, wx + e.nx * 0.08, sy, wz + e.nz * 0.08, PAL.bronze, 0, e.facingYaw);
        }
        const pMul = new T.PlaneGeometry(0.08, 11.1).rotateY(e.facingYaw).translate(wx + e.nx * 0.075, 9.8, wz + e.nz * 0.075);
        builder.add(pMul, PAL.bronze, 0);
      }

      // Secondary curved brow sign facing SW (edge near u = -55, v = 0)
      if (uMid < -52.5 && Math.abs(vMid) < 6.0 && e.len > 4.5) {
        const sg = new T.PlaneGeometry(Math.min(5.6, e.len * 0.9), 0.78)
          .rotateY(e.facingYaw)
          .translate(e.mx + e.nx * 0.34, 17.75, e.mz + e.nz * 0.34);
        signs.push({
          geometry: sg,
          text: 'ELLIOTT HALL OF MUSIC',
          font: '600 44px "Trebuchet MS", Georgia, serif',
          color: '#4e463a',
          engrave: true,
        });
      }
    } else if (isNWWall) {
      // Rhythmic Art Deco brick piers & recessed auditorium flanking windows along NW wall
      const bays = 9;
      for (let k = 0; k < bays; k++) {
        const t = (k + 0.5) / bays;
        const wx = e.ax + (e.px - e.ax) * t;
        const wz = e.az + (e.pz - e.az) * t;
        const isWarm = k % 3 === 1;
        const pFrame = new T.PlaneGeometry(2.5, 9.8).rotateY(e.facingYaw).translate(wx + e.nx * 0.04, 10.0, wz + e.nz * 0.04);
        builder.add(pFrame, PAL.bronze, 0);
        const pGlass = new T.PlaneGeometry(2.3, 9.5).rotateY(e.facingYaw).translate(wx + e.nx * 0.06, 10.0, wz + e.nz * 0.06);
        builder.add(pGlass, isWarm ? PAL.glassWarmA : PAL.glassCoolB, isWarm ? 5 : 6);
        for (const sy of [7.2, 10.4, 13.2]) {
          builder.box(2.4, 0.32, 0.12, wx + e.nx * 0.08, sy, wz + e.nz * 0.08, PAL.bronze, 0, e.facingYaw);
        }
        // Vertical projecting brick pier between bays
        if (k < bays - 1) {
          const tP = (k + 1) / bays;
          const px = e.ax + (e.px - e.ax) * tP;
          const pz = e.az + (e.pz - e.az) * tP;
          builder.box(0.85, 14.8, 0.48, px + e.nx * 0.18, 10.2, pz + e.nz * 0.18, PAL.brickElliottDark, 1, e.facingYaw);
          builder.box(0.95, 0.36, 0.56, px + e.nx * 0.20, 17.65, pz + e.nz * 0.20, PAL.limestoneLight, 3, e.facingYaw);
        }
      }
    } else if (isLowWing && e.len > 6.5) {
      // Low 2-story NE connector wing along the Hovde-Elliott breezeway: crisp 1st/2nd-floor windows
      // cleanly skipping the 2nd-floor skybridge junction at ellV = -3.4 .. +5.8
      const bays = Math.max(2, Math.floor(e.len / 5.2));
      for (let k = 0; k < bays; k++) {
        const t = (k + 0.5) / bays;
        const wx = e.ax + (e.px - e.ax) * t;
        const wz = e.az + (e.pz - e.az) * t;
        const [, wv] = f.toUV(wx + b.x, wz + b.z, b.x, b.z);
        const atBridge = wv > -3.4 && wv < 5.8 && uMid > 40.5;
        if (!atBridge) {
          const pFrame = new T.PlaneGeometry(1.75, 2.25).rotateY(e.facingYaw).translate(wx + e.nx * 0.04, 7.25, wz + e.nz * 0.04);
          builder.add(pFrame, PAL.bronze, 0);
          const pGlass = new T.PlaneGeometry(1.55, 2.05).rotateY(e.facingYaw).translate(wx + e.nx * 0.06, 7.25, wz + e.nz * 0.06);
          builder.add(pGlass, k % 2 ? PAL.glassWarmB : PAL.glassCoolC, k % 2 ? 5 : 6);
          builder.box(1.9, 0.14, 0.18, wx + e.nx * 0.07, 6.08, wz + e.nz * 0.07, PAL.limestone, 3, e.facingYaw);
        }
        // Ground-floor breezeway accent window
        const pFrameG = new T.PlaneGeometry(1.65, 1.85).rotateY(e.facingYaw).translate(wx + e.nx * 0.04, 4.15, wz + e.nz * 0.04);
        builder.add(pFrameG, PAL.bronze, 0);
        const pGlassG = new T.PlaneGeometry(1.45, 1.65).rotateY(e.facingYaw).translate(wx + e.nx * 0.06, 4.15, wz + e.nz * 0.06);
        builder.add(pGlassG, k % 2 ? PAL.glassCoolB : PAL.glassWarmA, k % 2 ? 6 : 5);
      }
    } else if (!isSEFront && e.len > 6.5) {
      // Side wings: recessed vertical brick pilasters & accent windows
      const bays = Math.max(2, Math.floor(e.len / 5.2));
      for (let k = 0; k < bays; k++) {
        const t = (k + 0.5) / bays;
        const wx = e.ax + (e.px - e.ax) * t;
        const wz = e.az + (e.pz - e.az) * t;
        const pFrame = new T.PlaneGeometry(1.9, 6.2).rotateY(e.facingYaw).translate(wx + e.nx * 0.04, 9.2, wz + e.nz * 0.04);
        builder.add(pFrame, PAL.bronze, 0);
        const pGlass = new T.PlaneGeometry(1.7, 5.9).rotateY(e.facingYaw).translate(wx + e.nx * 0.06, 9.2, wz + e.nz * 0.06);
        builder.add(pGlass, k % 2 ? PAL.glassWarmB : PAL.glassCoolC, k % 2 ? 5 : 6);
      }
    }
  });

  // Upper NE main-hall wall facing Hovde above the low 9.6m connector wing (along E00..E17, ellU ≈ +31.7)
  if (b.ring.length >= 29) {
    const neU = 31.72;
    const neLen = 58.2;
    const neCenterV = 1.33;
    f.box(0.24, 0.26, neLen, neU + 0.06, 11.4, neCenterV, PAL.limestone, 3);
    f.box(0.34, 0.92, neLen + 0.2, neU + 0.08, mainRoofH - 0.38, neCenterV, PAL.limestone, 3);
    f.box(0.44, 0.36, neLen + 0.24, neU + 0.10, mainRoofH + 0.22, neCenterV, PAL.limestoneLight, 3);
    for (let i = 0; i < 7; i++) {
      const pv = -22.5 + (i / 6) * 47.5;
      f.box(0.46, 8.2, 0.92, neU + 0.16, 13.8, pv, PAL.brickElliottDark, 1);
      f.box(0.54, 0.30, 1.02, neU + 0.18, 17.95, pv, PAL.limestoneLight, 3);
      if (i < 6) {
        const wv = pv + 47.5 / 12;
        f.win(neU + 0.02, 14.3, wv, 2.3, 4.2, Math.PI * 0.5, 40 + i, {
          mullionCols: 1,
          mullionRows: 2,
          frameColor: PAL.bronze,
          warmBias: 3,
        });
      }
    }
  }

  // 3. GRAND CENTENNIAL MALL / BELL TOWER SE ART DECO FRONT (edge 16->17: v = +30.57, u = -24.3..+31.86)
  const frontV = 30.57;
  const centerU = 3.5; // centered cleanly over the OSM entrances at (-80, 99) -> u ≈ +4.1

  // Projecting central Indiana limestone Art Deco pavilion (32m wide)
  f.box(32.4, 16.9, 0.72, centerU, 11.05, frontV + 0.26, PAL.limestone, 3);
  // Stepped Art Deco limestone crown frieze rising above main parapet to 19.8m
  f.box(33.2, 1.45, 0.92, centerU, 18.85, frontV + 0.34, PAL.limestoneLight, 3);
  f.box(24.8, 0.75, 1.02, centerU, 19.75, frontV + 0.38, PAL.limestone, 3);
  f.box(16.0, 0.34, 1.08, centerU, 20.22, frontV + 0.40, PAL.limestoneLight, 3);

  // 9 rhythmic tall projecting fluted Indiana limestone vertical pilasters across the grand front
  const pilCount = 9;
  const pilSpan = 30.0;
  for (let i = 0; i < pilCount; i++) {
    const pu = centerU - pilSpan * 0.5 + (i / (pilCount - 1)) * pilSpan;
    f.box(0.96, 16.4, 0.68, pu, 10.9, frontV + 0.76, PAL.limestoneLight, 3);
    // Fluted center rib + stepped Art Deco capital
    f.box(0.46, 16.1, 0.26, pu, 10.8, frontV + 1.12, PAL.limestone, 3);
    f.box(1.16, 0.55, 0.86, pu, 18.1, frontV + 0.82, PAL.limestoneLight, 3);
  }

  // 8 tall recessed multi-story bronze-mullioned foyer windows between the 9 limestone pilasters
  const bayW = pilSpan / (pilCount - 1);
  for (let i = 0; i < pilCount - 1; i++) {
    const bu = centerU - pilSpan * 0.5 + (i + 0.5) * bayW;
    const isWarm = i >= 1 && i <= 6 && (i % 2 === 0 || i === 3 || i === 4);
    const glassCol = isWarm ? (i % 2 ? PAL.glassWarmA : PAL.glassWarmB) : PAL.glassCoolA;
    const fin = isWarm ? 5 : 6;
    const ww = bayW - 1.12;
    // Recessed foyer glass (y = 5.4..16.8)
    f.plane(ww + 0.16, 11.4, bu, 11.1, frontV + 0.65, 0, PAL.bronze, 0);
    f.plane(ww, 11.1, bu, 11.1, frontV + 0.68, 0, glassCol, fin);
    // Horizontal bronze floor spandrels + slender vertical mullions
    for (const sy of [7.8, 11.1, 14.3]) {
      f.box(ww + 0.12, 0.44, 0.16, bu, sy, frontV + 0.72, PAL.bronze, 0);
    }
    for (const mOff of [-ww * 0.22, ww * 0.22]) {
      f.plane(0.065, 11.1, bu + mOff, 11.1, frontV + 0.70, 0, PAL.bronze, 0);
    }
  }

  // Flanking brick wing windows on the SE facade outside the limestone center pavilion
  for (const wu of [-20.0, -16.0, 23.0, 27.5]) {
    f.win(wu, 10.6, frontV, 2.2, 9.2, 0, Math.round(wu), {
      mullionCols: 2,
      mullionRows: 3,
      frameColor: PAL.bronze,
      warmBias: 2,
    });
  }

  // Wide granite entrance steps + cheek walls + bronze-and-glass double auditorium lobby doors
  const stepW = 24.4;
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const stepH = 0.22 * (4 - sIdx);
    const stepD = 0.72 + sIdx * 0.62;
    f.box(stepW, stepH + 0.45, stepD, centerU, stepH * 0.5 - 0.22, frontV + 0.6 + stepD * 0.5, PAL.granite, 4);
  }
  for (const side of [-1, 1]) {
    f.box(0.68, 1.35, 3.15, centerU + side * (stepW * 0.5 + 0.34), 0.65, frontV + 1.95, PAL.limestonePlinth, 3);
    f.box(0.82, 0.16, 3.30, centerU + side * (stepW * 0.5 + 0.34), 1.38, frontV + 1.95, PAL.limestoneLight, 3);
  }

  // 6 pairs of bronze-and-glass Art Deco auditorium doors glowing warmly at dusk
  for (let dIdx = 0; dIdx < 6; dIdx++) {
    const du = centerU - 9.5 + dIdx * 3.8;
    f.box(2.75, 2.95, 0.16, du, 2.35, frontV + 0.58, PAL.bronze, 0);
    f.plane(2.42, 2.65, du, 2.32, frontV + 0.69, 0, PAL.glassWarmA, 5);
    f.plane(0.08, 2.65, du, 2.32, frontV + 0.71, 0, PAL.bronze, 0);
    f.box(2.42, 0.08, 0.06, du, 2.15, frontV + 0.72, PAL.limestoneLight, 0);
  }

  // Cantilevered bronze-and-limestone Art Deco entrance marquee canopy
  f.box(25.2, 0.72, 2.95, centerU, 4.42, frontV + 2.02, PAL.bronze, 0);
  f.box(25.5, 0.22, 3.12, centerU, 4.82, frontV + 2.04, PAL.limestoneLight, 3);
  f.box(25.4, 0.14, 3.04, centerU, 4.02, frontV + 2.04, PAL.limestone, 3);
  // Warm backlit marquee soffit glow strips
  for (let mIdx = 0; mIdx < 5; mIdx++) {
    const mu = centerU - 9.2 + mIdx * 4.6;
    f.box(2.4, 0.06, 1.3, mu, 3.98, frontV + 2.0, PAL.glassWarmB, 5);
  }

  // Carved "ELLIOTT HALL OF MUSIC" limestone frieze sign on the grand SE Art Deco crown
  f.box(19.6, 1.42, 0.32, centerU, 18.88, frontV + 0.92, PAL.limestoneLight, 3);
  signs.push({
    geometry: f.signPlane(18.5, 1.15, centerU, 18.88, frontV + 1.12, 0),
    text: 'ELLIOTT HALL OF MUSIC',
    font: '600 48px "Trebuchet MS", Georgia, serif',
    color: '#4b4337',
    engrave: true,
  });

  // 4. TALL RECTANGULAR STAGEHOUSE / FLY-LOFT (h = 25.0m, strictly inside tall main hall ellU <= 31.7)
  const stU0 = 6.5;
  const stU1 = 30.8;
  const stV0 = -22.0;
  const stV1 = 22.0;
  const stW = stU1 - stU0; // 27.6m
  const stD = stV1 - stV0; // 44.8m
  const stUC = (stU0 + stU1) * 0.5;
  const stH = stageH - mainRoofH; // 6.5m above main roof
  const stMidY = mainRoofH + stH * 0.5 - 0.25;

  // Main brick stagehouse fly-tower box + recessed dark roof cap + stepped limestone coping
  f.box(stW, stH + 0.3, stD, stUC, stMidY, 0, PAL.brickElliott, 1);
  f.box(stW + 0.55, 0.52, stD + 0.55, stUC, stageH - 0.26, 0, PAL.limestoneLight, 3);
  f.box(stW + 0.30, 0.24, stD + 0.30, stUC, stageH - 0.88, 0, PAL.limestone, 3);
  f.box(stW - 0.6, 0.12, stD - 0.6, stUC, stageH - 0.04, 0, PAL.slateDark, 2);

  // Rhythmic recessed vertical brick pilasters along all 4 sides of the stagehouse
  for (let i = 0; i < 7; i++) {
    const pv = stV0 + 3.2 + (i / 6) * (stD - 6.4);
    for (const side of [-1, 1]) {
      const pu = side < 0 ? stU0 - 0.18 : stU1 + 0.18;
      f.box(0.42, stH - 0.35, 1.35, pu, stMidY, pv, PAL.brickElliottDark, 1);
      f.box(0.50, 0.24, 1.46, pu, stageH - 0.68, pv, PAL.limestone, 3);
    }
  }
  for (let i = 0; i < 5; i++) {
    const pu = stU0 + 2.8 + (i / 4) * (stW - 5.6);
    for (const side of [-1, 1]) {
      const pv = side < 0 ? stV0 - 0.18 : stV1 + 0.18;
      f.box(1.35, stH - 0.35, 0.42, pu, stMidY, pv, PAL.brickElliottDark, 1);
      f.box(1.46, 0.24, 0.50, pu, stageH - 0.68, pv, PAL.limestone, 3);
    }
  }

  const model = builder.finish('Elliott Hall of Music (ELLT)');
  attachSignBatch(model, signs);
  return freezeModel(model);
}

// ===========================================================================
// 2. HOVDE HALL OF ADMINISTRATION (75498146) — Neo-Georgian / Classical Flagship
// ===========================================================================
function buildHovde(scene, b, material) {
  const builder = landmarkBuilder(scene, b, material);
  // Principal axis: local +X along the 71m wing (SE), local -Z facing Engineering Fountain (NE)!
  const yaw = -0.8701;
  const f = makeFrame(builder, yaw);
  const signs = [];

  const baseTop = 3.4;
  const eaveY = 13.8;
  const roofRise = 3.2; // main hipped slate roof peaks at 17.0m; cupola reaches 19.2m

  // 1. Symmetrical Neo-Georgian 5-part massing matching exact OSM wings & end pavilions
  // Main central wing (u = -35.2..+35.5, v = -10.20..+9.95 — matching exact OSM central SW recess!)
  // Rusticated Bedford Indiana limestone ground floor (y = -0.8..3.4)
  f.box(70.7, baseTop + 0.8, 20.15, 0.15, (baseTop - 0.8) * 0.5, -0.125, PAL.limestonePlinth, 3);
  // Flanking slightly projecting end pavilions (matching OSM step-outs u = -35.2..-21.6 & +22.9..+35.6)
  f.box(13.6, baseTop + 0.8, 22.1, -28.4, (baseTop - 0.8) * 0.5, -0.35, PAL.limestonePlinth, 3);
  f.box(12.8, baseTop + 0.8, 21.6, 29.2, (baseTop - 0.8) * 0.5, 0.35, PAL.limestonePlinth, 3);

  // Upper 3 stories in rich Purdue red-brown brick (y = 3.4..13.8)
  const brickH = eaveY - baseTop;
  const brickMidY = (baseTop + eaveY) * 0.5;
  f.box(70.4, brickH, 19.9, 0.15, brickMidY, -0.125, PAL.brickHovde, 1);
  f.box(13.5, brickH, 21.8, -28.4, brickMidY, -0.35, PAL.brickHovde, 1);
  f.box(12.7, brickH, 21.3, 29.2, brickMidY, 0.35, PAL.brickHovde, 1);

  // Crisp continuous Indiana limestone water-table, belt courses & full classical entablature cornice
  for (const [bandY, bandH, pad, col] of [
    [0.55, 0.22, 0.22, PAL.limestone],
    [baseTop + 0.06, 0.32, 0.28, PAL.limestoneLight],
    [7.0, 0.20, 0.18, PAL.limestone],
    [10.35, 0.18, 0.16, PAL.limestone],
    [eaveY - 0.52, 0.62, 0.34, PAL.limestone],
    [eaveY - 0.04, 0.34, 0.56, PAL.limestoneLight],
  ]) {
    f.box(70.6 + pad, bandH, 20.05 + pad, 0.15, bandY, -0.125, col, 3);
    f.box(13.6 + pad, bandH, 22.0 + pad, -28.4, bandY, -0.35, col, 3);
    f.box(12.8 + pad, bandH, 21.5 + pad, 29.2, bandY, 0.35, col, 3);
  }

  // Classical limestone corner pilasters framing the 4 outer corners
  for (const qu of [-35.2, 35.6]) {
    for (const qv of [-10.9, 10.8]) {
      f.box(0.76, brickH + 0.1, 0.76, qu, brickMidY, qv, PAL.limestoneLight, 3);
    }
  }

  // 2. MONUMENTAL 6-COLUMN CLASSICAL INDIANA LIMESTONE PORTICO (NE Front facing Engineering Fountain, v = -10.2..-14.1)
  const portU = 0.5; // centered exactly on OSM portico vertices 15->0 (-7.0..+8.0)
  const portW = 15.2;
  const deckY = 1.65;

  // Raised limestone portico stylobate porch deck
  f.box(portW, deckY + 0.8, 4.15, portU, (deckY - 0.8) * 0.5, -12.05, PAL.limestonePlinth, 3);
  f.box(portW + 0.28, 0.18, 4.35, portU, deckY + 0.04, -12.05, PAL.limestoneLight, 3);

  // Grand stone entrance stairs descending toward Engineering Fountain (6 crisp risers)
  for (let sIdx = 0; sIdx < 6; sIdx++) {
    const stepTop = deckY - (sIdx + 1) * 0.24;
    const stepD = 0.52;
    const stepV = -14.15 - (sIdx + 0.5) * stepD;
    f.box(12.6, stepTop + 0.72, stepD + 0.06, portU, (stepTop - 0.72) * 0.5, stepV, PAL.limestone, 3);
  }
  // Flanking grand limestone cheek balustrades & terminal pedestals
  for (const side of [-1, 1]) {
    const cu = portU + side * 6.85;
    f.box(1.1, 1.55, 3.45, cu, 0.82, -15.65, PAL.limestone, 3);
    f.box(1.24, 0.20, 3.60, cu, 1.64, -15.65, PAL.limestoneLight, 3);
    // Terminal pedestal pier at stair foot
    f.box(1.26, 1.95, 1.26, cu, 0.96, -17.3, PAL.limestoneLight, 3);
    f.box(1.42, 0.20, 1.42, cu, 1.98, -17.3, PAL.limestone, 3);
  }

  // 6 tall tapered Indiana limestone columns (y = 1.72..11.45)
  const colY0 = deckY + 0.08;
  const colTop = 11.45;
  const colH = colTop - colY0;
  for (let i = 0; i < 6; i++) {
    const cu = portU - 6.25 + i * 2.5;
    // Square plinth & torus base
    f.box(1.12, 0.34, 1.12, cu, colY0 + 0.17, -13.55, PAL.limestoneShade, 3);
    f.cyl(0.46, 0.52, 0.26, 8, cu, colY0 + 0.45, -13.55, PAL.limestoneLight, 3);
    // Tapered column shaft (open-ended 8-sided cylinder = 16 tris)
    f.cyl(0.36, 0.44, colH - 0.95, 8, cu, colY0 + 0.55 + (colH - 0.95) * 0.5, -13.55, PAL.limestoneLight, 3, true);
    // Necking ring + classical capital + square abacus
    f.cyl(0.50, 0.38, 0.34, 8, cu, colTop - 0.28, -13.55, PAL.limestone, 3);
    f.box(1.06, 0.22, 1.06, cu, colTop - 0.05, -13.55, PAL.limestoneLight, 3);
  }
  // 2 matching flat limestone anta pilasters at portico rear corners
  for (const side of [-1, 1]) {
    f.box(0.95, colH, 0.44, portU + side * 6.55, colY0 + colH * 0.5, -10.15, PAL.limestoneLight, 3);
  }

  // Full Classical Limestone Entablature + Dentil Cornice + Triangular Pediment
  // Portico soffit & beam box
  f.box(portW + 0.2, 2.15, 4.35, portU, 12.55, -12.05, PAL.limestone, 3);
  // Projecting architrave & dentil cornice bands
  f.box(portW + 0.5, 0.24, 4.58, portU, 11.55, -12.08, PAL.limestoneLight, 3);
  f.box(portW + 0.85, 0.34, 4.82, portU, 13.68, -12.15, PAL.limestoneLight, 3);
  // Crisp dentil blocks along the portico cornice front
  for (let dIdx = 0; dIdx < 17; dIdx++) {
    const du = portU - 7.2 + dIdx * 0.90;
    f.box(0.34, 0.22, 0.28, du, 13.42, -14.32, PAL.limestoneShade, 3);
  }
  // Triangular classical pediment crowning the portico (y = 13.85..16.35)
  f.pediment(portW + 0.6, 2.55, 4.35, portU, 13.85, -12.05, Math.PI, PAL.limestone, PAL.limestoneLight);

  // Carved "HOVDE HALL OF ADMINISTRATION" stone frieze sign on the entablature
  signs.push({
    geometry: f.signPlane(13.6, 0.78, portU, 12.55, -14.27, Math.PI),
    text: 'HOVDE HALL OF ADMINISTRATION',
    font: '600 38px Georgia, "Times New Roman", serif',
    color: '#4c4438',
    engrave: true,
  });

  // Recessed ceremonial porch wall (v = -10.05): 3 bronze-and-glass ceremonial doors + upper tall windows
  for (const dOff of [-3.4, 0, 3.4]) {
    const du = portU + dOff;
    f.box(2.35, 3.25, 0.16, du, deckY + 1.62, -10.10, PAL.limestoneLight, 3);
    f.plane(2.05, 2.95, du, deckY + 1.60, -10.22, Math.PI, PAL.bronze, 0);
    f.plane(1.75, 2.65, du, deckY + 1.56, -10.24, Math.PI, PAL.glassWarmA, 5);
    f.plane(0.07, 2.65, du, deckY + 1.56, -10.26, Math.PI, PAL.bronze, 0);
    // Classical upper 2nd & 3rd floor windows behind the portico colonnade
    f.win(du, 6.2, -10.12, 1.55, 2.55, Math.PI, Math.round(du * 3), { keystone: true, mullionCols: 2, mullionRows: 2, warmBias: 2 });
    f.win(du, 9.6, -10.12, 1.55, 2.35, Math.PI, Math.round(du * 5 + 1), { keystone: true, mullionCols: 2, mullionRows: 2, warmBias: 2 });
  }

  // 3. Rhythmic Neo-Georgian Windows on All 4 Elevations (with limestone sills & lintel keystones)
  const frontWingUs = [-32.2, -28.4, -24.6, -18.4, -14.4, -10.4, 11.4, 15.4, 19.4, 25.6, 29.2, 32.8];
  const floorYs = [
    { y: 1.85, h: 1.65, key: false },
    { y: 5.25, h: 2.30, key: true },
    { y: 8.65, h: 2.25, key: true },
    { y: 11.75, h: 1.95, key: false },
  ];

  // NE front facade (facing Engineering Fountain, v = -10.05 main / -11.25 end pavilions)
  for (let wi = 0; wi < frontWingUs.length; wi++) {
    const wu = frontWingUs[wi];
    const wv = wu < -21.6 ? -11.30 : wu > 22.9 ? -10.35 : -10.12;
    for (let fi = 0; fi < floorYs.length; fi++) {
      const fl = floorYs[fi];
      f.win(wu, fl.y, wv, 1.52, fl.h, Math.PI, wi * 7 + fi * 13, {
        keystone: fl.key,
        mullionCols: 1,
        mullionRows: 2,
        warmBias: 3,
      });
    }
  }

  // SW rear facade (facing Elliott Hall, v = +9.95 central / +10.70 & +11.15 end pavilions)
  const backUs = [-31.6, -26.2, -17.6, -12.2, -6.2, -0.4, 5.4, 11.4, 17.4, 26.2, 31.6];
  for (let wi = 0; wi < backUs.length; wi++) {
    const wu = backUs[wi];
    const wv = wu < -21.6 ? 10.72 : wu > 22.9 ? 11.17 : 9.98;
    for (let fi = 0; fi < floorYs.length; fi++) {
      // Skip 2nd-story center window where the Hovde-Elliott skybridge attaches cleanly
      if (fi === 1 && Math.abs(wu) < 3.4) continue;
      const fl = floorYs[fi];
      f.win(wu, fl.y, wv, 1.52, fl.h, 0, wi * 11 + fi * 5 + 2, {
        keystone: fl.key,
        mullionCols: 1,
        mullionRows: 1,
        warmBias: 3,
      });
    }
  }

  // NW & SE end elevations (u = -35.25 and u = +35.65)
  const endVs = [-7.2, -2.4, 2.4, 7.2];
  for (const side of [-1, 1]) {
    const eu = side < 0 ? -35.22 : 35.62;
    const face = side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    for (let vi = 0; vi < endVs.length; vi++) {
      const ev = endVs[vi];
      for (let fi = 0; fi < floorYs.length; fi++) {
        const fl = floorYs[fi];
        f.win(eu, fl.y, ev, 1.55, fl.h, face, vi * 9 + fi * 7 + (side > 0 ? 4 : 0), {
          keystone: fl.key,
          mullionCols: 1,
          mullionRows: 2,
          warmBias: 3,
        });
      }
    }
  }

  // 4. Steep Hipped Dark-Slate Roof (y = 13.8..17.0) + Cross-Hipped End Wings + Central Cupola Lantern (19.2m)
  f.hipRoof(-35.6, 36.0, -10.8, 10.35, eaveY, roofRise, PAL.slateDark, 2);
  // Subtle cross-hip accents over the two slightly projecting end pavilions
  f.hipRoof(-35.6, -21.2, -11.7, 11.1, eaveY, roofRise - 0.15, PAL.slateMid, 2);
  f.hipRoof(22.5, 36.0, -10.8, 11.5, eaveY, roofRise - 0.15, PAL.slateMid, 2);

  // Classical Central Limestone & Copper-Roofed Cupola Lantern (hits 19.2m cleanly)
  const cupU = portU;
  const cupV = 0.0;
  // Square limestone pedestal drum (y = 16.2..17.25)
  f.box(4.2, 1.15, 4.2, cupU, 16.72, cupV, PAL.limestone, 3);
  f.box(4.55, 0.20, 4.55, cupU, 17.32, cupV, PAL.limestoneLight, 3);
  // Glowing lantern core (warm dusk interior glow, finish = 5) + 8 slender limestone pilasters
  f.cyl(1.28, 1.28, 1.02, 8, cupU, 17.90, cupV, PAL.glassWarmB, 5);
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
    f.box(0.24, 1.12, 0.24, cupU + Math.cos(ang) * 1.46, 17.92, cupV + Math.sin(ang) * 1.46, PAL.limestoneLight, 3);
  }
  // Cupola cornice + patinated copper / dark-slate octagonal dome + finial (peaks at 19.20m)
  f.cyl(1.75, 1.65, 0.20, 8, cupU, 18.50, cupV, PAL.limestoneLight, 3);
  f.cyl(0.22, 1.52, 0.52, 8, cupU, 18.84, cupV, PAL.copper, 2);
  f.cyl(0.05, 0.10, 0.22, 6, cupU, 19.09, cupV, PAL.limestoneLight, 3);

  const model = builder.finish('Hovde Hall of Administration (HOVD)');
  attachSignBatch(model, signs);
  return freezeModel(model);
}

// ===========================================================================
// 3. UNIVERSITY HALL (158307901) — 1877 Victorian Italianate / Romanesque Flagship
// ===========================================================================
function buildUniversityHall(scene, b, material, world = null) {
  const builder = landmarkBuilder(scene, b, material);
  // Almost dead N-S (+X = East toward John Purdue's Grave & Memorial Mall, +Z = South)
  const yaw = 0.00556;
  const f = makeFrame(builder, yaw);
  const signs = [];

  const groundAt = (u, v) => {
    if (!world?.ground) return 0;
    const [lx, , lz] = f.toLocal(u, 0, v);
    return world.ground(b.x + lx, b.z + lz) - b.y;
  };

  const plinthTop = 2.4;
  const eaveY = 13.6;
  const roofRise = 5.2; // main steep slate roof peaks at 18.8m; gable finials & chimneys reach 19.0m

  // 1. Exact OSM footprint extrusions: heavy rusticated stone basement plinth + 1877 dark red-brown brick body
  builder.footprint(plinthTop + 0.8, PAL.limestonePlinth, 3, -0.8); // y = -0.8 .. 2.4
  builder.footprint(eaveY - plinthTop, PAL.brickUniv, 1, plinthTop); // y = 2.4 .. 13.6

  // Continuous horizontal limestone water-table, belt courses & Victorian bracketed cornice along every OSM edge
  forEachEdge(b.ring, b.x, b.z, (e) => {
    builder.box(e.len + 0.16, 0.24, 0.24, e.mx + e.nx * 0.09, plinthTop + 0.04, e.mz + e.nz * 0.09, PAL.limestoneLight, 3, e.facingYaw);
    builder.box(e.len + 0.14, 0.22, 0.18, e.mx + e.nx * 0.06, 6.25, e.mz + e.nz * 0.06, PAL.limestone, 3, e.facingYaw);
    builder.box(e.len + 0.14, 0.20, 0.18, e.mx + e.nx * 0.06, 9.95, e.mz + e.nz * 0.06, PAL.limestone, 3, e.facingYaw);
    // Deep Victorian cornice frieze + overhang shelf
    builder.box(e.len + 0.22, 0.50, 0.34, e.mx + e.nx * 0.12, eaveY - 0.30, e.mz + e.nz * 0.12, PAL.limestone, 3, e.facingYaw);
    builder.box(e.len + 0.28, 0.24, 0.50, e.mx + e.nx * 0.18, eaveY + 0.04, e.mz + e.nz * 0.18, PAL.limestoneLight, 3, e.facingYaw);

    // Victorian corbel brackets along long edges
    if (e.len > 6.5) {
      const nBr = Math.max(3, Math.floor(e.len / 3.2));
      for (let k = 0; k < nBr; k++) {
        const t = (k + 0.5) / nBr;
        const bxPos = e.ax + (e.px - e.ax) * t;
        const bzPos = e.az + (e.pz - e.az) * t;
        builder.box(0.20, 0.42, 0.30, bxPos + e.nx * 0.16, eaveY - 0.32, bzPos + e.nz * 0.16, PAL.limestoneShade, 3, e.facingYaw);
      }
    }
  });

  // 2. SIGNATURE EAST MEMORIAL MALL ENTRANCE FORECOURT:
  //    - Sunken rough-cut Indiana limestone lower courtyard (v = -5.5..+5.2, u = 9.80..14.65)
  //      with 4 warm-lit basement/ground windows framed in pale ashlar stone
  //    - Low limestone curb wall & black wrought-iron picket perimeter fence fronting the sidewalk
  //      (u = 14.70, clear of Memorial Mall sidewalk west edge at u = 16.25) with 2 holiday wreaths
  //    - Symmetrical twin grand exterior stone staircases ascending on the north (v = -9.05) and
  //      south (v = +8.65) projecting entrance bays straight into two tall glowing arched doorways
  //      flanked by warm wall-mounted black bronze lantern sconces!
  const centerWallU = 9.80;
  const courtG = groundAt(12.4, 0);
  const courtFloorY = courtG - 0.16;

  // Recessed rough-cut Indiana limestone courtyard floor slab & battered ashlar base cladding
  f.box(4.85, 0.36, 11.7, 12.22, courtFloorY - 0.14, -0.15, PAL.limestoneShade, 3);
  f.box(0.22, 2.85, 10.72, centerWallU + 0.08, 1.02, -0.15, PAL.limestonePlinth, 3);
  // Layered rusticated rough-cut pale Indiana ashlar stone courses along the sunken courtyard wall
  for (const [cy, ch, col] of [
    [0.24, 0.22, PAL.limestone],
    [0.72, 0.18, PAL.limestoneLight],
    [1.68, 0.18, PAL.limestone],
    [2.16, 0.20, PAL.limestoneLight],
  ]) {
    f.box(0.28, ch, 10.68, centerWallU + 0.10, cy, -0.15, col, 3);
  }
  // Low flanking rough-cut stone retaining cheek walls bounding north & south ends of sunken courtyard
  for (const cv of [-6.05, 5.75]) {
    f.box(4.75, 0.72, 0.34, 12.25, courtG + 0.12, cv, PAL.limestonePlinth, 3);
    f.box(4.82, 0.10, 0.42, 12.25, courtG + 0.50, cv, PAL.limestoneLight, 3);
  }

  // 4 glowing warm-lit basement/ground windows framed in pale ashlar Indiana limestone
  const courtWinVs = [-3.65, -1.30, 1.05, 3.40];
  for (let wi = 0; wi < courtWinVs.length; wi++) {
    const wv = courtWinVs[wi];
    const wy = 1.12;
    const ww = 1.18;
    const wh = 1.24;
    // Pale ashlar stone surround (deep sill, rusticated jambs, flat-arched lintel + keystone)
    f.box(0.32, 0.18, ww + 0.34, centerWallU + 0.22, wy - wh * 0.5 - 0.10, wv, PAL.limestoneLight, 3);
    f.box(0.26, wh + 0.08, 0.20, centerWallU + 0.18, wy, wv - ww * 0.5 - 0.10, PAL.limestoneLight, 3);
    f.box(0.26, wh + 0.08, 0.20, centerWallU + 0.18, wy, wv + ww * 0.5 + 0.10, PAL.limestoneLight, 3);
    f.box(0.30, 0.24, ww + 0.38, centerWallU + 0.20, wy + wh * 0.5 + 0.12, wv, PAL.limestoneLight, 3);
    f.box(0.34, 0.32, 0.26, centerWallU + 0.22, wy + wh * 0.5 + 0.15, wv, PAL.limestone, 3);
    // Recessed dark bronze sash + warm glowing glass (finish 5 -> all 4 warmly lit at dusk!)
    f.plane(ww + 0.10, wh + 0.10, centerWallU + 0.24, wy, wv, Math.PI * 0.5, PAL.mullion, 0);
    f.plane(ww - 0.04, wh - 0.04, centerWallU + 0.26, wy, wv, Math.PI * 0.5, wi % 2 === 0 ? PAL.glassWarmA : PAL.glassWarmB, 5);
    f.plane(0.05, wh - 0.04, centerWallU + 0.275, wy, wv, Math.PI * 0.5, PAL.mullion, 0);
    f.plane(ww - 0.04, 0.05, centerWallU + 0.275, wy, wv, Math.PI * 0.5, PAL.mullion, 0);

    // Vertically aligned tall arched Victorian windows on floors 1, 2, 3 of the central East bay
    f.win(centerWallU + 0.02, 4.35, wv, 1.24, 2.50, Math.PI * 0.5, 200 + wi * 7, { arched: true, mullionCols: 1, mullionRows: 2, warmBias: 2 });
    f.win(centerWallU + 0.02, 8.20, wv, 1.24, 2.60, Math.PI * 0.5, 210 + wi * 11, { arched: true, mullionCols: 1, mullionRows: 2, warmBias: 2 });
    f.win(centerWallU + 0.02, 11.68, wv, 1.24, 2.30, Math.PI * 0.5, 220 + wi * 13, { arched: true, mullionCols: 1, mullionRows: 2, warmBias: 2 });
  }

  // Carved "UNIVERSITY HALL · 1877" limestone entrance plaque centered on the central East bay
  f.box(0.18, 0.72, 4.45, centerWallU + 0.08, 6.25, -0.15, PAL.limestoneLight, 3);
  signs.push({
    geometry: f.signPlane(4.25, 0.62, centerWallU + 0.20, 6.25, -0.15, Math.PI * 0.5),
    text: 'UNIVERSITY HALL · 1877',
    font: '600 38px Georgia, "Times New Roman", serif',
    color: '#4c4338',
    engrave: true,
  });

  // Circular limestone oculus window in the central East cross-gable pediment
  {
    const [lx, ly, lz] = f.toLocal(centerWallU + 0.04, 15.25, 0);
    builder.add(new T.CylinderGeometry(0.88, 0.88, 0.24, 12).rotateZ(Math.PI * 0.5).rotateY(yaw).translate(lx, ly, lz), PAL.limestoneLight, 3);
    builder.add(new T.CylinderGeometry(0.64, 0.64, 0.28, 12).rotateZ(Math.PI * 0.5).rotateY(yaw).translate(lx, ly, lz), PAL.glassWarmB, 5);
  }

  // Low Indiana limestone curb wall + black wrought-iron picket perimeter fence fronting the sidewalk
  const fenceU = 14.70;
  const fenceV0 = -6.75;
  const fenceV1 = 6.45;
  const fenceLen = fenceV1 - fenceV0;
  const fenceVM = (fenceV0 + fenceV1) * 0.5;
  const curbG = groundAt(fenceU, fenceVM);
  const curbTopY = curbG + 0.58;
  const ironCol = '#1c2026';

  // Grounded low rough-cut limestone curb wall + beveled coping cap
  f.box(0.36, 0.98, fenceLen + 0.24, fenceU, curbG + 0.09, fenceVM, PAL.limestonePlinth, 3);
  f.box(0.44, 0.11, fenceLen + 0.34, fenceU, curbTopY + 0.02, fenceVM, PAL.limestoneLight, 3);

  // Wrought-iron horizontal rails (bottom, secondary upper, top)
  const railBaseY = curbTopY + 0.08;
  f.box(0.055, 0.045, fenceLen, fenceU, railBaseY + 0.10, fenceVM, ironCol, 0);
  f.box(0.055, 0.040, fenceLen, fenceU, railBaseY + 0.78, fenceVM, ironCol, 0);
  f.box(0.062, 0.048, fenceLen, fenceU, railBaseY + 0.92, fenceVM, ironCol, 0);

  // 5 stout square iron fence posts with stepped finial caps
  const postCount = 5;
  for (let pi = 0; pi < postCount; pi++) {
    const pv = fenceV0 + 0.16 + (pi / (postCount - 1)) * (fenceLen - 0.32);
    f.box(0.095, 1.06, 0.095, fenceU, railBaseY + 0.50, pv, ironCol, 0);
    f.box(0.135, 0.045, 0.135, fenceU, railBaseY + 1.05, pv, ironCol, 0);
    f.box(0.065, 0.075, 0.065, fenceU, railBaseY + 1.11, pv, ironCol, 0);
  }
  // Rhythmic black wrought-iron vertical pickets with subtle spear tips
  const picketCount = 46;
  for (let pk = 0; pk < picketCount; pk++) {
    const pv = fenceV0 + 0.32 + (pk / (picketCount - 1)) * (fenceLen - 0.64);
    f.box(0.026, 0.96, 0.026, fenceU, railBaseY + 0.50, pv, ironCol, 0);
    f.box(0.034, 0.085, 0.034, fenceU, railBaseY + 1.01, pv, ironCol, 0);
  }

  // 2 subtle dark-green holiday wreaths with gold ribbons mounted on the wrought-iron fence!
  for (const wv of [-1.75, 1.45]) {
    const wy = railBaseY + 0.52;
    const wu = fenceU + 0.075;
    const wreathR = 0.25;
    const segs = 10;
    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const a = (sIdx / segs) * Math.PI * 2;
      const dy = Math.sin(a) * wreathR;
      const dv = Math.cos(a) * wreathR;
      const pineCol = sIdx % 2 === 0 ? '#1e4228' : '#285434';
      f.box(0.085, 0.125, 0.125, wu, wy + dy, wv + dv, pineCol, 0);
    }
    // Gold ribbon bow knot + two angled hanging ribbon tails at the bottom of each wreath
    const bowY = wy - wreathR + 0.02;
    f.box(0.065, 0.085, 0.085, wu + 0.045, bowY, wv, '#d6a93c', 0);
    f.box(0.055, 0.095, 0.14, wu + 0.042, bowY + 0.02, wv - 0.09, '#e2b952', 0);
    f.box(0.055, 0.095, 0.14, wu + 0.042, bowY + 0.02, wv + 0.09, '#e2b952', 0);
    f.box(0.045, 0.22, 0.065, wu + 0.040, bowY - 0.13, wv - 0.055, '#d6a93c', 0);
    f.box(0.045, 0.22, 0.065, wu + 0.040, bowY - 0.13, wv + 0.055, '#d6a93c', 0);
  }

  // Symmetrical Twin Grand Exterior Stone Staircases + Two Tall Glowing Arched Doorways + Bronze Lantern Sconces
  const twinEntrances = [
    { uWall: 10.82, vCenter: -9.05, label: 'north' },
    { uWall: 10.90, vCenter: 8.65, label: 'south' },
  ];
  for (const ent of twinEntrances) {
    const { uWall, vCenter } = ent;
    const stairG = groundAt(uWall + 3.6, vCenter);
    const landY = 2.02;
    const landD = 1.48;
    const stairW = 3.56;

    // Raised Indiana limestone entrance landing platform directly outside the arched doorway
    f.box(landD, landY - (stairG - 0.48), stairW + 0.62, uWall + landD * 0.5, (landY + stairG - 0.48) * 0.5, vCenter, PAL.limestonePlinth, 3);
    f.box(landD + 0.12, 0.14, stairW + 0.78, uWall + landD * 0.5 + 0.04, landY + 0.04, vCenter, PAL.limestoneLight, 3);

    // 8 crisp wide granite/limestone staircase risers ascending West into the arched doorway
    const riserCount = 8;
    const treadD = 0.35;
    const stairRunStartU = uWall + landD;
    for (let rIdx = 0; rIdx < riserCount; rIdx++) {
      const topY = landY - ((rIdx + 1) / riserCount) * (landY - stairG);
      const stepU = stairRunStartU + (rIdx + 0.5) * treadD;
      const hStep = Math.max(0.28, topY - (stairG - 0.48));
      f.box(treadD + 0.06, hStep, stairW, stepU, (topY + stairG - 0.48) * 0.5, vCenter, PAL.granite, 3);
    }

    // Stepped Indiana limestone cheek walls + black wrought-iron side railings on BOTH sides of each staircase
    const footU = stairRunStartU + riserCount * treadD + 0.12;
    const cheekLen = footU - uWall;
    const cheekMidU = (uWall + footU) * 0.5;
    const slopeRun = footU - (uWall + landD);
    const slopeRise = landY - stairG;
    const slopeLen = Math.hypot(slopeRun, slopeRise);
    const slopeAngle = Math.atan2(slopeRise, slopeRun);

    for (const side of [-1, 1]) {
      const cv = vCenter + side * (stairW * 0.5 + 0.28);
      // Two-tier stepped stone cheek wall (upper landing section + lower stair flank + foot newel pedestal)
      f.box(landD + 0.30, landY + 0.42 - (stairG - 0.45), 0.46, uWall + (landD + 0.30) * 0.5, (landY + 0.42 + stairG - 0.45) * 0.5, cv, PAL.limestonePlinth, 3);
      f.box(landD + 0.38, 0.12, 0.56, uWall + (landD + 0.30) * 0.5, landY + 0.48, cv, PAL.limestoneLight, 3);

      f.box(slopeRun + 0.15, (landY * 0.62) - (stairG - 0.45), 0.44, uWall + landD + slopeRun * 0.5, (landY * 0.62 + stairG - 0.45) * 0.5, cv, PAL.limestonePlinth, 3);
      f.box(slopeRun + 0.22, 0.11, 0.54, uWall + landD + slopeRun * 0.5, landY * 0.62 + 0.04, cv, PAL.limestoneLight, 3);

      // Sturdy foot limestone newel pier
      f.box(0.58, 1.12 - (stairG - 0.45), 0.58, footU + 0.10, (1.12 + stairG - 0.45) * 0.5, cv, PAL.limestone, 3);
      f.box(0.70, 0.14, 0.70, footU + 0.10, 1.19, cv, PAL.limestoneLight, 3);

      // Black wrought-iron side railings (sloped top & bottom rails + vertical balusters + newel posts)
      const railMidU = uWall + landD + slopeRun * 0.5;
      const railMidY = (landY + stairG) * 0.5 + 0.92;
      const [rlx, rly, rlz] = f.toLocal(railMidU, railMidY, cv);
      f.addRaw(
        new T.BoxGeometry(slopeLen + 0.16, 0.055, 0.055)
          .rotateZ(-slopeAngle)
          .rotateY(yaw)
          .translate(rlx, rly, rlz),
        ironCol,
        0,
      );
      const [rlx2, rly2, rlz2] = f.toLocal(railMidU, railMidY - 0.44, cv);
      f.addRaw(
        new T.BoxGeometry(slopeLen + 0.10, 0.036, 0.036)
          .rotateZ(-slopeAngle)
          .rotateY(yaw)
          .translate(rlx2, rly2, rlz2),
        ironCol,
        0,
      );
      // Level upper landing side iron rail tying into building wall
      f.box(landD + 0.12, 0.055, 0.055, uWall + landD * 0.5, landY + 0.94, cv, ironCol, 0);
      f.box(landD + 0.10, 0.036, 0.036, uWall + landD * 0.5, landY + 0.52, cv, ironCol, 0);
      // Vertical iron balusters & newel posts along staircase + landing
      for (let bi = 0; bi <= 6; bi++) {
        const bt = bi / 6;
        const bu = uWall + landD + bt * slopeRun;
        const byTop = landY + 0.92 - bt * slopeRise;
        const byBot = byTop - 0.86;
        const isPost = bi === 0 || bi === 6;
        const pw = isPost ? 0.072 : 0.030;
        f.box(pw, byTop - byBot, pw, bu, (byTop + byBot) * 0.5, cv, ironCol, 0);
      }
      f.box(0.068, 0.52, 0.068, uWall + 0.25, landY + 0.72, cv, ironCol, 0);
      void cheekLen;
      void cheekMidU;
    }

    // Tall Glowing Arched Romanesque/Victorian Limestone Portal & Double Doorway (y = 2.02..6.15)
    f.box(0.62, 4.10, 3.45, uWall + 0.18, 4.08, vCenter, PAL.limestone, 3);
    f.box(0.76, 0.30, 3.82, uWall + 0.22, 6.18, vCenter, PAL.limestoneLight, 3);
    // Stepped curved voussoir arch hood + prominent limestone keystone over arched doorway
    f.box(0.72, 0.36, 2.75, uWall + 0.24, 5.58, vCenter, PAL.limestoneLight, 3);
    f.box(0.76, 0.34, 1.85, uWall + 0.26, 5.80, vCenter, PAL.limestoneLight, 3);
    f.box(0.84, 0.56, 0.44, uWall + 0.30, 5.82, vCenter, PAL.limestoneLight, 3);
    // Tall recessed dark oak/bronze frame + warm glowing double glass doors + arched transom fanlight
    f.plane(2.46, 3.48, uWall + 0.50, 3.82, vCenter, Math.PI * 0.5, PAL.bronze, 0);
    f.plane(2.14, 2.18, uWall + 0.52, 3.22, vCenter, Math.PI * 0.5, PAL.glassWarmA, 5);
    // Sculpted arched transom fanlight (stepped warm glowing glass crown)
    f.plane(2.04, 0.62, uWall + 0.52, 4.78, vCenter, Math.PI * 0.5, PAL.glassWarmB, 5);
    f.plane(1.52, 0.34, uWall + 0.52, 5.18, vCenter, Math.PI * 0.5, PAL.glassWarmB, 5);
    f.plane(0.88, 0.20, uWall + 0.52, 5.40, vCenter, Math.PI * 0.5, PAL.glassWarmB, 5);
    // Center bronze door mullion, transom bar & twin brass pull handles
    f.plane(0.08, 3.35, uWall + 0.54, 3.80, vCenter, Math.PI * 0.5, PAL.bronze, 0);
    f.box(0.14, 0.14, 2.38, uWall + 0.51, 4.40, vCenter, PAL.bronze, 0);
    f.box(0.08, 0.34, 0.04, uWall + 0.55, 3.15, vCenter - 0.14, '#c9a34c', 0);
    f.box(0.08, 0.34, 0.04, uWall + 0.55, 3.15, vCenter + 0.14, '#c9a34c', 0);

    // Pair of warm wall-mounted black bronze lantern sconces flanking each tall arched doorway!
    for (const side of [-1, 1]) {
      const sv = vCenter + side * 1.92;
      const sy = 3.92;
      // Backplate + scrolled horizontal bronze mounting arm
      f.box(0.08, 0.42, 0.18, uWall + 0.06, sy, sv, PAL.bronze, 0);
      f.box(0.32, 0.055, 0.055, uWall + 0.22, sy + 0.08, sv, PAL.bronze, 0);
      // Tapered hexagonal black bronze lantern hood, cage ribs, base finial & warm glowing amber core (finish 5)
      f.cyl(0.04, 0.16, 0.14, 6, uWall + 0.36, sy + 0.16, sv, PAL.bronze, 0);
      f.cyl(0.11, 0.085, 0.28, 6, uWall + 0.36, sy - 0.04, sv, PAL.glassWarmB, 5);
      f.cyl(0.095, 0.03, 0.10, 6, uWall + 0.36, sy - 0.22, sv, PAL.bronze, 0);
      f.box(0.025, 0.30, 0.22, uWall + 0.36, sy - 0.04, sv, PAL.bronze, 0);
    }
  }

  // 3. Rhythmic Tall Narrow Victorian Windows on All 4 Elevations (with arched limestone hood-molds & sills)
  const univFloors = [
    { y: 1.30, h: 1.05, arched: false },
    { y: 4.35, h: 2.50, arched: true },
    { y: 8.15, h: 2.55, arched: true },
    { y: 11.65, h: 2.25, arched: true },
  ];

  // East & West long facades (honoring every OSM bay projection!)
  const ewVs = [-18.6, -15.4, -10.5, -7.1, 7.1, 10.5, 15.4, 18.6];
  for (const side of [-1, 1]) {
    const face = side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    for (let vi = 0; vi < ewVs.length; vi++) {
      const wv = ewVs[vi];
      const isProjBay = Math.abs(wv) > 5.0 && Math.abs(wv) < 12.6;
      const wu = side * (isProjBay ? 10.85 : 9.28);
      for (let fi = 0; fi < univFloors.length; fi++) {
        const fl = univFloors[fi];
        // Keep ground & 1st-floor twin arched entrance portals & sconces clear on East projecting bays
        if (side > 0 && isProjBay && (fi === 0 || fi === 1)) continue;
        if (side < 0 && fi === 0 && isProjBay && Math.abs(Math.abs(wv) - 8.8) < 2.2) continue;
        f.win(wu, fl.y, wv, 1.24, fl.h, face, vi * 7 + fi * 11 + (side > 0 ? 1 : 0), {
          arched: fl.arched,
          mullionCols: 1,
          mullionRows: 2,
          warmBias: 3,
        });
      }
    }
    // West central bay windows & secondary stone portal facing University St
    if (side < 0) {
      for (const wv of [-2.4, 0, 2.4]) {
        for (let fi = 1; fi < univFloors.length; fi++) {
          const fl = univFloors[fi];
          f.win(-9.78, fl.y, wv, 1.28, fl.h, face, Math.round(wv * 5) + fi * 7, { arched: true, mullionCols: 1, mullionRows: 2, warmBias: 3 });
        }
      }
      // Secondary arched stone entrance portal on West side
      f.box(0.55, 3.9, 3.2, -9.95, 2.45, 0, PAL.limestone, 3);
      f.plane(1.9, 2.8, -10.25, 2.25, 0, -Math.PI * 0.5, PAL.glassWarmA, 5);
    }
  }

  // North & South end elevations (v = -21.52 and v = +21.52)
  const nsUs = [-6.2, -2.2, 2.2, 6.2];
  for (const side of [-1, 1]) {
    const wv = side * 21.52;
    const face = side < 0 ? Math.PI : 0;
    for (let ui = 0; ui < nsUs.length; ui++) {
      const wu = nsUs[ui];
      for (let fi = 0; fi < univFloors.length; fi++) {
        const fl = univFloors[fi];
        f.win(wu, fl.y, wv, 1.26, fl.h, face, ui * 13 + fi * 5 + (side > 0 ? 2 : 0), {
          arched: fl.arched,
          mullionCols: 1,
          mullionRows: 2,
          warmBias: 3,
        });
      }
    }
  }

  // 4. ICONIC HIGH-PITCHED MULTI-TONED DARK SLATE ROOF (+5.2m -> 18.8m) + CROSS-GABLES + DORMERS + CHIMNEYS
  // Steep main N-S pitched roof spanning full 43m length
  f.gableRoof(-9.5, 9.5, -21.5, 21.5, eaveY, roofRise, {
    ridgeAlongU: false,
    roofColor: PAL.slateDark,
    roofAlt: PAL.slateMid,
    gableColor: PAL.brickUniv,
    gableFinish: 1,
    trimColor: PAL.limestoneLight,
    overhang: 0.35,
  });

  // Prominent East & West Central Cross-Gable intersecting the main roof (aligned flush with OSM East wall u = 9.80)
  f.gableRoof(-10.1, 9.80, -4.8, 4.8, eaveY, 4.75, {
    ridgeAlongU: true,
    roofColor: PAL.slateMid,
    roofAlt: PAL.slateDark,
    gableColor: PAL.brickUniv,
    gableFinish: 1,
    trimColor: PAL.limestoneLight,
    overhang: 0.30,
  });

  // Flanking Cross-Gables over the twin projecting OSM side bays (v = -12.6..-5.0 and v = +5.0..+12.5)
  for (const side of [-1, 1]) {
    const vMid = side * 8.8;
    f.gableRoof(-10.85, 10.85, vMid - 3.65, vMid + 3.65, eaveY, 3.85, {
      ridgeAlongU: true,
      roofColor: PAL.slateDark,
      roofAlt: PAL.slateLight,
      gableColor: PAL.brickUnivDark,
      gableFinish: 1,
      trimColor: PAL.limestone,
      overhang: 0.25,
    });
  }

  // Carved stone gable finials at the roof peaks (cleanly reaching 19.0m)
  for (const [fu, fy, fv] of [
    [0, 18.96, -21.55],
    [0, 18.96, 21.55],
    [9.85, 18.55, 0],
    [-10.15, 18.55, 0],
  ]) {
    f.cyl(0.08, 0.22, 0.64, 6, fu, fy - 0.32, fv, PAL.limestoneLight, 3);
  }

  // Classic Victorian Rooftop Dormer Windows (4 on East slope, 4 on West slope)
  for (const side of [-1, 1]) {
    const du = side * 6.0;
    const face = side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    for (const dv of [-17.5, -14.0, 14.0, 17.5]) {
      f.box(2.1, 1.85, 1.55, du, eaveY + 1.65, dv, PAL.limestone, 3);
      f.gableRoof(du - 1.15, du + 1.15, dv - 0.88, dv + 0.88, eaveY + 2.55, 0.95, {
        ridgeAlongU: true,
        roofColor: PAL.slateLight,
        roofAlt: PAL.slateDark,
        gableColor: PAL.limestoneLight,
        gableFinish: 3,
        trimColor: PAL.limestoneLight,
        overhang: 0.14,
      });
      const isWarm = Math.abs(Math.round(dv)) % 2 === 0;
      f.plane(0.95, 1.32, du + side * 1.07, eaveY + 1.68, dv, face, isWarm ? PAL.glassWarmA : PAL.glassCoolB, isWarm ? 5 : 6);
    }
  }

  // 4 Tall Corbeled Victorian Brick Chimneys with stepped caps & terracotta flues
  for (const cu of [-4.6, 4.6]) {
    for (const cv of [-14.8, 14.8]) {
      f.box(1.35, 3.5, 1.15, cu, 16.85, cv, PAL.brickUnivDark, 1);
      f.box(1.58, 0.26, 1.38, cu, 18.56, cv, PAL.limestone, 3);
      f.cyl(0.16, 0.19, 0.32, 6, cu - 0.28, 18.82, cv, PAL.terracotta, 1);
      f.cyl(0.16, 0.19, 0.32, 6, cu + 0.28, 18.82, cv, PAL.terracotta, 1);
    }
  }

  const model = builder.finish('University Hall (UNIV)');
  attachSignBatch(model, signs);
  return freezeModel(model);
}

// ===========================================================================
// 4. PURDUE ARMORY (117147171) — 1918 Brick Fortress & Barrel-Vault Drill Hall
// ===========================================================================
function buildArmory(scene, b, material, world = null) {
  const builder = landmarkBuilder(scene, b, material);
  // Almost dead N-S (+Z = South front facing Freedom Square, -X = West facing N University St)
  const yaw = 0.00784;
  const f = makeFrame(builder, yaw);
  const signs = [];

  const groundAt = (u, v) => {
    if (!world?.ground) return 0;
    const [lx, , lz] = f.toLocal(u, 0, v);
    return world.ground(b.x + lx, b.z + lz) - b.y;
  };

  const halfW = 25.5; // total E-W 51.0m
  const halfD = 44.3; // total N-S 88.6m
  const plinthBot = -1.25; // accounts for -0.91m NW corner slope -> zero floating
  const plinthTop = 2.4;
  const wallEave = 13.4;
  const headH = 16.0;
  const vaultPeak = 19.6;
  const monitorPeak = 21.5; // matches centralCoreHeights[117147171] = 21.5

  // 1. Heavy Bedford Indiana Limestone Plinth & Massive Red-Brick Drill Hall Walls
  f.box(halfW * 2, plinthTop - plinthBot, halfD * 2, 0, (plinthTop + plinthBot) * 0.5, 0, PAL.limestonePlinth, 3);
  f.box(halfW * 2 + 0.34, 0.26, halfD * 2 + 0.34, 0, plinthTop + 0.06, 0, PAL.limestoneLight, 3);

  // Main Drill Hall Brick Volume (v = -44.2 .. +35.6, y = 2.4 .. 13.4)
  const drillV0 = -44.2;
  const drillV1 = 35.6;
  const drillLen = drillV1 - drillV0;
  const drillVC = (drillV0 + drillV1) * 0.5;
  f.box(halfW * 2, wallEave - plinthTop, drillLen, 0, (wallEave + plinthTop) * 0.5, drillVC, PAL.brickArmory, 1);
  // Limestone frieze & parapet coping along drill hall eaves
  f.box(halfW * 2 + 0.38, 0.42, drillLen + 0.2, 0, wallEave + 0.10, drillVC, PAL.limestone, 3);
  f.box(halfW * 2 + 0.12, 0.65, drillLen, 0, wallEave + 0.58, drillVC, PAL.brickArmoryDark, 1);
  f.box(halfW * 2 + 0.28, 0.22, drillLen + 0.16, 0, wallEave + 0.96, drillVC, PAL.limestoneLight, 3);

  // 2. Rhythmic Projecting Brick Buttress Piers & Tall Arched Industrial Steel-Sash Drill-Hall Windows (E & W sides)
  const bayCount = 9;
  const bayStartV = -35.8;
  const bayEndV = 33.4;
  const baySpan = (bayEndV - bayStartV) / bayCount; // ~7.69m per bay

  for (const side of [-1, 1]) {
    const face = side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    const wallU = side * halfW;

    // 10 projecting brick buttress piers with sloped limestone weatherings
    for (let pIdx = 0; pIdx <= bayCount; pIdx++) {
      const pv = bayStartV + pIdx * baySpan;
      // Heavy lower pier + stepped upper pier
      f.box(1.15, 7.6, 1.55, wallU + side * 0.45, 5.6, pv, PAL.brickArmoryDark, 1);
      f.box(1.30, 0.24, 1.70, wallU + side * 0.48, 9.48, pv, PAL.limestoneLight, 3);
      f.box(0.78, 4.7, 1.25, wallU + side * 0.30, 11.85, pv, PAL.brickArmoryDark, 1);
      f.box(0.95, 0.28, 1.44, wallU + side * 0.34, 14.32, pv, PAL.limestoneLight, 3);
    }

    // 9 massive tall arched multi-pane industrial steel-sash drill-hall windows between piers
    for (let bIdx = 0; bIdx < bayCount; bIdx++) {
      const wv = bayStartV + (bIdx + 0.5) * baySpan;
      const isWarm = (bIdx + (side > 0 ? 1 : 0)) % 2 === 0;
      const winW = 4.55;
      const winH = 8.15;
      const winY = 7.55;
      f.win(wallU, winY, wv, winW, winH, face, bIdx * 5 + (side > 0 ? 1 : 0), {
        arched: true,
        mullionCols: 3,
        mullionRows: 4,
        warmBias: 2,
        frameColor: PAL.mullion,
        trimColor: PAL.limestone,
      });
      // Extra wide limestone sill apron below each industrial window
      f.box(0.28, 0.26, winW + 0.48, wallU + side * 0.10, winY - winH * 0.5 - 0.16, wv, PAL.limestoneLight, 3);
      // Secondary framed side doorways on East facade matching OSM entrances (-184.5, 57.7 & 41.3 -> v = -6.9 & -23.3)
      if (side > 0 && (bIdx === 1 || bIdx === 3)) {
        f.box(0.36, 2.75, 2.45, wallU + 0.14, 1.35, wv, PAL.limestone, 3);
        f.plane(1.95, 2.35, wallU + 0.34, 1.28, wv, face, PAL.glassWarmA, 5);
      }
      void isWarm;
    }
  }

  // 3. GRAND SOUTH FORTRESS HEADHOUSE (v = +35.4 .. +44.3) & 4 CRENELLATED CORNER TURRET PAVILIONS
  f.box(halfW * 2 - 12.0, headH - plinthTop, 8.9, 0, (headH + plinthTop) * 0.5, 39.85, PAL.brickArmory, 1);
  // Limestone headhouse belt courses & cornice
  f.box(halfW * 2 - 11.6, 0.28, 9.2, 0, 8.6, 39.85, PAL.limestone, 3);
  f.box(halfW * 2 - 11.4, 0.46, 9.4, 0, headH - 0.25, 39.85, PAL.limestoneLight, 3);

  // Stepped central fortress battlement parapet over the south entrance (y = 16.0..17.65)
  f.box(14.6, 1.45, 1.45, 0, headH + 0.65, halfD - 0.68, PAL.brickArmory, 1);
  f.box(15.0, 0.24, 1.62, 0, headH + 1.45, halfD - 0.68, PAL.limestoneLight, 3);
  // Crenellated merlons along the south headhouse parapet
  for (let mU = -18.0; mU <= 18.0; mU += 2.4) {
    if (Math.abs(mU) < 7.2) continue;
    f.box(1.25, 0.92, 0.72, mU, headH + 0.45, halfD - 0.36, PAL.brickArmoryDark, 1);
    f.box(1.38, 0.16, 0.84, mU, headH + 0.96, halfD - 0.36, PAL.limestoneLight, 3);
  }

  // 4 Crenellated Brick-and-Limestone Corner Turret Pavilions (SW, SE, NW, NE)
  const turrets = [
    { u: -22.2, v: 40.6, w: 7.4, d: 8.0, h: 18.2 },
    { u: 22.2, v: 40.6, w: 7.4, d: 8.0, h: 18.2 },
    { u: -22.4, v: -40.8, w: 6.8, d: 7.4, h: 17.4 },
    { u: 22.4, v: -40.8, w: 6.8, d: 7.4, h: 17.4 },
  ];
  for (let tIdx = 0; tIdx < turrets.length; tIdx++) {
    const t = turrets[tIdx];
    const sU = Math.sign(t.u);
    const sV = Math.sign(t.v);
    // Turret base plinth & brick shaft
    f.box(t.w + 0.3, plinthTop - plinthBot, t.d + 0.3, t.u, (plinthTop + plinthBot) * 0.5, t.v, PAL.limestonePlinth, 3);
    f.box(t.w, t.h - plinthTop, t.d, t.u, (t.h + plinthTop) * 0.5, t.v, PAL.brickArmoryDark, 1);
    // Limestone machicolation cornice band
    f.box(t.w + 0.48, 0.42, t.d + 0.48, t.u, t.h - 0.85, t.v, PAL.limestoneLight, 3);
    // Alternating Indiana limestone corner quoins on the outer turret corner
    const outerU = t.u + sU * (t.w * 0.5 - 0.1);
    const outerV = t.v + sV * (t.d * 0.5 - 0.1);
    for (let qy = 3.6; qy < t.h - 1.4; qy += 2.1) {
      const alt = Math.round(qy) % 2 === 0;
      f.box(alt ? 0.95 : 0.60, 0.72, alt ? 0.60 : 0.95, outerU, qy, outerV, PAL.limestoneLight, 3);
    }
    // Stepped crenellated battlements (merlons on the outer exposed parapet faces of each turret)
    const merY = t.h + 0.48;
    for (const mOff of [-t.w * 0.34, 0, t.w * 0.34]) {
      f.box(1.38, 0.96, 0.64, t.u + mOff, merY, t.v + sV * (t.d * 0.5 - 0.30), PAL.brickArmoryDark, 1);
      f.box(1.50, 0.16, 0.76, t.u + mOff, merY + 0.54, t.v + sV * (t.d * 0.5 - 0.30), PAL.limestoneLight, 3);
    }
    for (const mOff of [-t.d * 0.34, 0, t.d * 0.34]) {
      f.box(0.64, 0.96, 1.38, t.u + sU * (t.w * 0.5 - 0.30), merY, t.v + mOff, PAL.brickArmoryDark, 1);
      f.box(0.76, 0.16, 1.50, t.u + sU * (t.w * 0.5 - 0.30), merY + 0.54, t.v + mOff, PAL.limestoneLight, 3);
    }
    // Dark recessed turret roof deck
    f.box(t.w - 0.8, 0.12, t.d - 0.8, t.u, t.h - 0.1, t.v, PAL.slateDark, 2);
    // Tall narrow fortress lancet windows on the outer faces of each turret
    const fV = sV > 0 ? 0 : Math.PI;
    const fU = sU > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    for (const wy of [5.4, 9.6, 13.6]) {
      f.win(t.u, wy, t.v + sV * (t.d * 0.5), 1.35, 2.35, fV, tIdx * 7 + Math.round(wy), { arched: wy > 11, mullionCols: 1, mullionRows: 2, warmBias: 3 });
      f.win(t.u + sU * (t.w * 0.5), wy, t.v, 1.35, 2.35, fU, tIdx * 11 + Math.round(wy), { arched: wy > 11, mullionCols: 1, mullionRows: 2, warmBias: 3 });
    }
  }

  // Grand Arched Ceremonial Limestone Portal on South Front (u = 0, v = +44.3, facing Freedom Square)
  f.box(9.2, 8.6, 1.15, 0, 4.35, halfD + 0.32, PAL.limestone, 3);
  f.box(9.7, 0.42, 1.38, 0, 8.85, halfD + 0.36, PAL.limestoneLight, 3);
  // Stepped arch surround + heavy keystone
  f.box(6.4, 0.52, 1.25, 0, 6.75, halfD + 0.42, PAL.limestoneLight, 3);
  f.box(0.75, 0.88, 1.36, 0, 6.95, halfD + 0.48, PAL.limestoneLight, 3);
  // Recessed bronze-and-glass ceremonial doors + arched fanlight
  f.plane(4.8, 5.2, 0, 3.65, halfD + 0.92, 0, PAL.bronze, 0);
  f.plane(4.2, 3.35, 0, 2.95, halfD + 0.95, 0, PAL.glassWarmA, 5);
  f.plane(4.0, 1.25, 0, 5.45, halfD + 0.95, 0, PAL.glassWarmB, 5);
  for (const dm of [-1.05, 0, 1.05]) {
    f.plane(0.09, 5.0, dm, 3.65, halfD + 0.97, 0, PAL.bronze, 0);
  }
  f.box(4.6, 0.18, 0.16, 0, 4.72, halfD + 0.92, PAL.bronze, 0);

  // Wide granite entrance steps descending South onto Freedom Square walkway
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const sTop = 1.0 - sIdx * 0.24;
    f.box(8.8, sTop + 0.65, 0.62, 0, (sTop - 0.65) * 0.5, halfD + 0.95 + sIdx * 0.55, PAL.granite, 4);
  }
  for (const side of [-1, 1]) {
    f.box(0.88, 1.45, 2.65, side * 4.75, 0.68, halfD + 1.85, PAL.limestonePlinth, 3);
    f.box(1.02, 0.18, 2.80, side * 4.75, 1.46, halfD + 1.85, PAL.limestoneLight, 3);
  }

  // Carved "PURDUE ARMORY" limestone lintel sign above the grand south portal
  signs.push({
    geometry: f.signPlane(8.2, 0.92, 0, 7.92, halfD + 0.94, 0),
    text: 'PURDUE ARMORY',
    font: '700 50px Georgia, "Times New Roman", serif',
    color: '#4a4236',
    engrave: true,
  });

  // South headhouse upper & flanking fortress windows
  for (const wu of [-13.6, -9.2, 9.2, 13.6]) {
    f.win(wu, 5.2, halfD, 2.1, 2.9, 0, Math.round(wu), { mullionCols: 2, mullionRows: 2, warmBias: 3 });
    f.win(wu, 10.6, halfD, 2.1, 3.1, 0, Math.round(wu + 3), { arched: true, mullionCols: 2, mullionRows: 2, warmBias: 2 });
  }
  for (const wu of [-3.2, 0, 3.2]) {
    f.win(wu, 12.2, halfD, 2.15, 3.6, 0, Math.round(wu * 5 + 2), { arched: true, mullionCols: 2, mullionRows: 3, warmBias: 2 });
  }

  // 4. UNMISTAKABLE CURVED DARK-SLATE BARREL-VAULT DRILL-HALL ROOF (y = 13.3..19.6m) + MONITOR SKYLIGHT (21.5m)
  const vaultV0 = -43.2;
  const vaultV1 = 35.8;
  const vaultU = 24.9;
  const vaultBaseY = 13.3;
  const vaultRise = vaultPeak - vaultBaseY; // 6.3m arch rise
  const segs = 12;

  // Build smooth 12-segment barrel-vault shell + front/back arched brick/slate spandrel walls
  const archPts = [];
  for (let i = 0; i <= segs; i++) {
    const theta = (i / segs) * Math.PI; // 0 (east +u) to PI (west -u)
    const u = Math.cos(theta) * vaultU;
    const y = vaultBaseY + Math.sin(theta) * vaultRise;
    archPts.push([u, y]);
  }

  for (let i = 0; i < segs; i++) {
    const [uA, yA] = archPts[i];
    const [uB, yB] = archPts[i + 1];
    const shade = i % 2 === 0 ? PAL.slateDark : PAL.slateMid;
    // Outward-facing curved barrel-vault strip (2 tris per segment)
    f.quad([uA, yA, vaultV0], [uB, yB, vaultV0], [uB, yB, vaultV1], [uA, yA, vaultV1], shade, 2);
    // Close North & South arched gable spandrels in rich Purdue brick!
    f.tri([0, vaultBaseY, vaultV0], [uB, yB, vaultV0], [uA, yA, vaultV0], PAL.brickArmory, 1);
    f.tri([0, vaultBaseY, vaultV1], [uA, yA, vaultV1], [uB, yB, vaultV1], PAL.brickArmory, 1);
  }

  // Standing-seam curved arch ribs spanning across the barrel vault (8 crisp low-tri ridge ribs)
  for (let rIdx = 0; rIdx < 8; rIdx++) {
    const rv = vaultV0 + 4.0 + (rIdx / 7) * (vaultV1 - vaultV0 - 8.0);
    for (let i = 0; i < segs; i++) {
      const [uA, yA] = archPts[i];
      const [uB, yB] = archPts[i + 1];
      // Two angled ridge faces (4 tris per segment, zero hidden bottom faces!)
      f.quad([uA, yA + 0.02, rv - 0.14], [uB, yB + 0.02, rv - 0.14], [uB, yB + 0.18, rv], [uA, yA + 0.18, rv], PAL.slateLight, 2);
      f.quad([uA, yA + 0.18, rv], [uB, yB + 0.18, rv], [uB, yB + 0.02, rv + 0.14], [uA, yA + 0.02, rv + 0.14], PAL.slateDark, 2);
    }
  }

  // North arched end wall limestone arch trim & massive triple industrial drill-hall window bay
  f.box(22.0, 0.34, 0.30, 0, 13.45, -halfD - 0.06, PAL.limestoneLight, 3);
  for (const wu of [-7.5, 0, 7.5]) {
    f.win(wu, 8.2, -halfD, 5.4, 8.2, Math.PI, Math.round(wu + 4), {
      arched: true,
      mullionCols: 3,
      mullionRows: 4,
      warmBias: 2,
    });
  }

  // Long Raised Rooftop Monitor Skylight Ridge (u = -4.0..+4.0, v = -38.0..+31.0, y = 19.2..21.5m)
  const monV0 = -38.0;
  const monV1 = 31.0;
  const monLen = monV1 - monV0;
  const monVC = (monV0 + monV1) * 0.5;
  const monBaseY = 19.25;
  const monEaveY = 20.65;
  // Monitor core & clerestory side glazing
  f.box(7.8, monEaveY - monBaseY, monLen, 0, (monEaveY + monBaseY) * 0.5, monVC, PAL.mullion, 0);
  for (const side of [-1, 1]) {
    const face = side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    for (let k = 0; k < 10; k++) {
      const kv = monV0 + 3.4 + (k / 9) * (monLen - 6.8);
      const isWarm = k % 2 === 0;
      f.plane(5.8, 1.05, side * 3.94, 19.95, kv, face, isWarm ? PAL.glassWarmB : PAL.glassCoolB, isWarm ? 5 : 6);
    }
  }
  // Pitched dark-slate monitor skylight cap peaking cleanly at 21.5m
  f.gableRoof(-4.0, 4.0, monV0, monV1, monEaveY, monitorPeak - monEaveY - 0.15, {
    ridgeAlongU: false,
    roofColor: PAL.slateDark,
    roofAlt: PAL.slateLight,
    gableColor: PAL.mullion,
    gableFinish: 0,
    trimColor: PAL.slateLight,
    overhang: 0.22,
  });

  // 5. PURDUE MILITARY / "FREEDOM SQUARE" MEMORIAL GATEWAY (SW diagonal walkway from
  //    3rd St & N University St intersection by Lawson Hall into OSM "Freedom Square" plaza
  //    centered at (-224.20, 126.05), facing SW at -45 deg toward the intersection).
  //    Merged strictly into Armory's existing finish & sign batches (+0 extra draw calls!)
  {
    // SW threshold of OSM Freedom Square (-227.23, 129.03) in Armory local (u, v)
    const gwU = -17.83;
    const gwV = 64.29;
    const gwAng = -Math.PI * 0.25 - yaw; // facing SW (-0.707, +0.707) straight toward 3rd & University / Lawson
    const tu = Math.cos(gwAng);
    const tv = -Math.sin(gwAng);
    const nu = Math.sin(gwAng);
    const nv = Math.cos(gwAng);
    const gwUV = (sRight, sOut) => [gwU + sRight * tu + sOut * nu, gwV + sRight * tv + sOut * nv];
    const pipeCol = '#1e2228';
    const plazaY = 0.28; // matches OSM Freedom Square pedestrian paver slab (+0.281)

    // Subtle limestone/granite memorial curb ring centered on the Freedom Square plaza around the flagpole
    const [fpU, fpV] = gwUV(0, -4.20);
    const fpG = groundAt(fpU, fpV);
    f.box(2.70, 0.05, 2.70, fpU, fpG + plazaY + 0.015, fpV, PAL.limestonePlinth, 3, gwAng);
    f.box(2.42, 0.04, 2.42, fpU, fpG + plazaY + 0.032, fpV, PAL.granite, 3, gwAng);

    // Twin square red-brick & Indiana-limestone gate piers straddling the diagonal walkway (4.16m clear opening)
    for (const side of [-1, 1]) {
      const sPier = side * 2.80;
      const [pu, pv] = gwUV(sPier, 0);
      const pg = groundAt(pu, pv) + plazaY;

      // Stepped chamfered Indiana limestone base plinth (extends -0.78m below plaza top -> zero floating)
      f.box(1.44, 0.74, 1.44, pu, pg - 0.13, pv, PAL.limestonePlinth, 3, gwAng);
      f.box(1.28, 0.14, 1.28, pu, pg + 0.31, pv, PAL.limestoneLight, 3, gwAng);

      // Square red-brick pier shaft (exact 1.15m x 2.05m x 1.15m) + recessed limestone band
      const shaftBot = pg + 0.38;
      const shaftH = 2.05;
      const shaftTop = shaftBot + shaftH;
      f.box(1.15, shaftH, 1.15, pu, shaftBot + shaftH * 0.5, pv, PAL.brickArmory, 1, gwAng);
      f.box(1.20, 0.09, 1.20, pu, shaftBot + 1.38, pv, PAL.limestone, 3, gwAng);

      // Flat stepped Indiana limestone capstone
      f.box(1.36, 0.14, 1.36, pu, shaftTop + 0.07, pv, PAL.limestoneLight, 3, gwAng);
      f.box(1.18, 0.07, 1.18, pu, shaftTop + 0.175, pv, PAL.limestone, 3, gwAng);

      // Carved limestone "FREEDOM" (left/NW) and "SQUARE" (right/SE) inset nameplates facing SW toward Lawson/3rd St
      const [npU, npV] = gwUV(sPier, 0.57);
      const npY = shaftBot + 1.72;
      f.box(0.98, 0.32, 0.09, npU, npY, npV, PAL.limestoneLight, 3, gwAng);
      const [npSignU, npSignV] = gwUV(sPier, 0.625);
      signs.push({
        geometry: f.signPlane(0.92, 0.24, npSignU, npY, npSignV, gwAng),
        text: side < 0 ? 'F R E E D O M' : 'S Q U A R E',
        font: '700 62px Georgia, "Times New Roman", serif',
        color: '#463e32',
        engrave: true,
      });

      // Warm bronze dedication plaque below the nameplate (3D bronze frame + burnished plate + header strip)
      const [plU, plV] = gwUV(sPier, 0.575);
      const plY = shaftBot + 0.88;
      f.box(0.62, 0.46, 0.06, plU, plY, plV, PAL.bronze, 0, gwAng);
      const [plFaceU, plFaceV] = gwUV(sPier, 0.598);
      f.box(0.54, 0.38, 0.03, plFaceU, plY, plFaceV, '#6f5232', 0, gwAng);
      const [plSignU, plSignV] = gwUV(sPier, 0.62);
      signs.push({
        geometry: f.signPlane(0.50, 0.11, plSignU, plY + 0.06, plSignV, gwAng),
        text: side < 0 ? 'PURDUE  ROTC' : 'HONOR · DUTY',
        font: '700 54px Georgia, "Times New Roman", serif',
        color: '#ebcf86',
      });
      signs.push({
        geometry: f.signPlane(0.48, 0.09, plSignU, plY - 0.08, plSignV, gwAng),
        text: 'DEDICATED  TO  SERVICE',
        font: '600 44px Georgia, "Times New Roman", serif',
        color: '#d8ba72',
      });

      // Flanking black 3-rail pipe fence section tying cleanly into each brick pier (3.16m wing, clear of 3rd & Univ sidewalks)
      const fInner = side * 3.34;
      const fOuter = side * 6.50;
      const fLen = Math.abs(fOuter - fInner);
      const fMid = (fInner + fOuter) * 0.5;
      const [fmU, fmV] = gwUV(fMid, 0);
      const [foU, foV] = gwUV(fOuter, 0);
      const fgIn = groundAt(pu, pv) + 0.16;
      const fgOut = groundAt(foU, foV) + 0.16;
      const fgMid = (fgIn + fgOut) * 0.5;
      const railSlope = Math.atan2(fgOut - fgIn, fLen) * side;

      // 3 crisp horizontal black tubular steel pipe rails tying directly into the brick pier
      for (const ryOff of [0.26, 0.62, 0.98]) {
        const [rlx, rly, rlz] = f.toLocal(fmU, fgMid + ryOff, fmV);
        f.addRaw(
          new T.CylinderGeometry(0.024, 0.024, fLen + 0.14, 8)
            .rotateZ(Math.PI * 0.5 + railSlope)
            .rotateY(yaw + gwAng)
            .translate(rlx, rly, rlz),
          pipeCol,
          0,
        );
      }
      // Intermediate & terminal vertical black steel pipe posts with domed caps
      for (const sPost of [side * 4.92, fOuter]) {
        const [spU, spV] = gwUV(sPost, 0);
        const spG = groundAt(spU, spV) + 0.16;
        f.cyl(0.034, 0.034, 1.38, 8, spU, spG + 0.39, spV, pipeCol, 0);
        f.cyl(0.022, 0.038, 0.04, 8, spU, spG + 1.09, spV, '#2b313a', 0);
      }
    }

    // Tall tapered white/silver illuminated American flagpole on stepped limestone plinth at center of Freedom Square
    const fpBase = fpG + plazaY;
    // Stepped Indiana limestone plinth (extends -0.50m below plaza top -> zero floating)
    f.box(1.90, 0.74, 1.90, fpU, fpBase - 0.13, fpV, PAL.limestonePlinth, 3, gwAng);
    f.box(1.38, 0.22, 1.38, fpU, fpBase + 0.35, fpV, PAL.limestone, 3, gwAng);
    f.box(0.92, 0.22, 0.92, fpU, fpBase + 0.57, fpV, PAL.limestoneLight, 3, gwAng);
    const plinthCapY = fpBase + 0.68;

    // Brushed aluminum/silver base collar + tall tapered white/silver flagpole shaft (12.6m)
    const poleH = 12.6;
    const poleTopY = plinthCapY + poleH;
    f.cyl(0.13, 0.22, 0.18, 10, fpU, plinthCapY + 0.09, fpV, '#9aa2ab', 0);
    f.cyl(0.044, 0.095, poleH, 10, fpU, plinthCapY + poleH * 0.5, fpV, '#e4e8ed', 0);
    // Gold-brass truck ball finial crowning the flagpole
    {
      const [bxL, byL, bzL] = f.toLocal(fpU, poleTopY + 0.10, fpV);
      f.addRaw(new T.SphereGeometry(0.125, 10, 8).translate(bxL, byL, bzL), '#d8b244', 0);
    }

    // Subtle waving U.S. flag flying gently toward the NE-East (5 sinusoidal double-sided segments)
    const flagLen = 2.35;
    const flagH = 1.26;
    const flagTopY = poleTopY - 0.16;
    const flagBotY = flagTopY - flagH;
    const fSegs = 5;
    const fDirU = tu; // flies neatly along gateway axis (+right/NE-E)
    const fDirV = tv;
    const fNormU = nu;
    const fNormV = nv;
    const stripeCount = 7; // crisp alternating red & white horizontal stripes
    const cantonW = 0.42;
    const cantonRows = 4; // top 4 of 7 bands (~57% height)

    const waveOff = (t) => Math.sin(t * Math.PI * 2.15) * 0.13 * t;
    const addDoubleQuad = (p0, p1, p2, p3, col) => {
      f.quad(p0, p1, p2, p3, col, 0);
      f.quad(p3, p2, p1, p0, col, 0);
    };
    const flagPt = (t, y) => {
      const dist = 0.08 + t * flagLen;
      const w = waveOff(t);
      return [fpU + dist * fDirU + w * fNormU, y, fpV + dist * fDirV + w * fNormV];
    };

    for (let sIdx = 0; sIdx < fSegs; sIdx++) {
      const t0 = sIdx / fSegs;
      const t1 = (sIdx + 1) / fSegs;
      const inCantonX = t0 < cantonW - 0.01;
      for (let rIdx = 0; rIdx < stripeCount; rIdx++) {
        const y0 = flagBotY + (rIdx / stripeCount) * flagH;
        const y1 = flagBotY + ((rIdx + 1) / stripeCount) * flagH;
        const isCanton = inCantonX && rIdx >= stripeCount - cantonRows;
        const col = isCanton ? '#1c3260' : (rIdx % 2 === 0 ? '#9f262c' : '#eeeae2');
        addDoubleQuad(flagPt(t0, y0), flagPt(t1, y0), flagPt(t1, y1), flagPt(t0, y1), col);
      }
      // Subtle white star-field accents on both sides of the deep navy canton
      if (inCantonX) {
        const tm = (t0 + t1) * 0.5;
        const starY = flagTopY - flagH * 0.28;
        const dist = 0.08 + tm * flagLen;
        const w = waveOff(tm);
        for (const dy of [-0.14, 0, 0.14]) {
          f.box(0.06, 0.05, 0.04, fpU + dist * fDirU + w * fNormU, starY + dy, fpV + dist * fDirV + w * fNormV, '#f4f2ec', 0, gwAng);
        }
      }
    }

    // Warm ground uplight fixtures & glowing dusk uplight pool around the flagpole plinth (+0 extra lights!)
    for (let li = 0; li < 3; li++) {
      const la = gwAng + (li / 3) * Math.PI * 2;
      const lu = fpU + Math.cos(la) * 1.12;
      const lv = fpV + Math.sin(la) * 1.12;
      const lg = groundAt(lu, lv) + plazaY;
      f.cyl(0.085, 0.105, 0.24, 8, lu, lg + 0.10, lv, PAL.bronze, 0);
      f.cyl(0.072, 0.072, 0.04, 8, lu, lg + 0.23, lv, PAL.glassWarmB, 5);
    }
    // Warm ground uplight glow ring hugging the upper plinth base & lower pole
    f.cyl(0.30, 0.34, 0.045, 10, fpU, plinthCapY + 0.025, fpV, PAL.glassWarmA, 5);
  }

  const model = builder.finish('Purdue Armory (AR)');
  attachSignBatch(model, signs);
  return freezeModel(model);
}

// ===========================================================================
// 5. CLASS OF 1950 LECTURE HALL (CL50) — id 309492283
//    1990 Scholer Corp postmodern Purdue brick-and-limestone lecture hall:
//    - Sweeping curved south bow facing Oval Drive & Memorial Mall
//    - Open-air ground-floor colonnade supported by 9 massive brick columns
//      with stepped Indiana limestone plinths, collar bands, and capitals
//      (plus 3 matching arcade columns returning along both East & West wings
//       and the historic Class of 1950 Time Capsule plaque on the SW column)
//    - Deeply recessed shaded walkway with coffered concrete soffit ceiling,
//      warm recessed downlights, and bronze-framed glass lobby doors
//    - Continuous Indiana limestone belt course / frieze with architectural
//      CLASS OF 1950 LECTURE HALL lettering over the south arc
//    - Expansive sweeping second-floor multi-pane window wall overlooking
//      Memorial Mall, upper brick parapet, deep corbeled limestone cornice,
//      and stepped acoustic auditorium roof & mechanical penthouse
// ===========================================================================
function buildCl50(scene, bldg, finishMaterial, world) {
  const cx = -106.6;
  const cz = 249.15;
  const baseY = world ? world.ground(cx, cz) : bldg.y;

  const builder = landmarkBuilder(scene, { x: cx, y: baseY, z: cz, ring: bldg.ring }, finishMaterial);
  const f = makeFrame(builder, 0);
  const signs = [];

  const brick = PAL.brickHovde;
  const brickDark = PAL.brickHovdeDark;
  const brickWarm = PAL.brickElliott;
  const concreteWalk = '#98948a';
  const soffitLight = '#b7b0a2';

  // Exact curved south bow matching OSM ring (u in [-21.4, +21.6], apex v=+18.85 at u=0)
  const uMin = -21.4;
  const uMax = 21.6;
  const uHalf = (uMax - uMin) * 0.5;
  const uMid = (uMin + uMax) * 0.5;
  const vNorth = -18.85;
  const vArcSide = 13.45;
  const vArcApex = 18.85;
  const arcDepth = vArcApex - vArcSide; // 5.40m bow projection

  function arcV(u, inset = 0) {
    const t = Math.max(-1, Math.min(1, (u - uMid) / uHalf));
    return vArcApex - arcDepth * t * t - inset;
  }

  function arcSlope(u) {
    const t = (u - uMid) / uHalf;
    return (-2 * arcDepth * t) / uHalf; // dv/du
  }

  // Build an extruded closed polygon prism in local (u, v) from yBot to yBot + h
  function addPrism(pts, yBot, h, color, finish = 1) {
    const shape = new T.Shape(pts.map(([u, v]) => new T.Vector2(u, -v)));
    const geo = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, yBot, 0);
    builder.add(geo, color, finish);
  }

  function buildArcRing(u0, u1, vBack, insetOuter, segs = 12) {
    const pts = [
      [u0, vBack],
      [u1, vBack],
    ];
    for (let i = segs; i >= 0; i--) {
      const u = u0 + ((u1 - u0) * i) / segs;
      pts.push([u, arcV(u, insetOuter)]);
    }
    return pts;
  }

  // Reusable heavy Purdue structural brick column with limestone plinth, collar & capital
  function addBrickColumn(u, v, colYaw, colH = 4.38, width = 1.18, isTimeCapsule = false) {
    // Stepped Indiana limestone plinth base
    f.box(width + 0.30, 0.56, width + 0.30, u, 0.24, v, PAL.limestonePlinth, 3, colYaw);
    f.box(width + 0.18, 0.16, width + 0.18, u, 0.60, v, PAL.limestoneLight, 3, colYaw);
    // Heavy Purdue red-brick structural shaft
    const shaftBot = 0.68;
    const shaftTop = colH - 0.52;
    const shaftH = shaftTop - shaftBot;
    f.box(width, shaftH, width, u, shaftBot + shaftH * 0.5, v, brick, 1, colYaw);
    // Subtle recessed vertical brick corner reveals / pilasters on front & back faces
    f.box(width * 0.54, shaftH - 0.14, width + 0.08, u, shaftBot + shaftH * 0.5, v, brickWarm, 1, colYaw);
    f.box(width + 0.08, shaftH - 0.14, width * 0.54, u, shaftBot + shaftH * 0.5, v, brickWarm, 1, colYaw);
    // Mid-upper limestone astragal / collar band
    f.box(width + 0.14, 0.16, width + 0.14, u, shaftTop - 0.24, v, PAL.limestone, 3, colYaw);
    // Flared limestone capital & abacus supporting cantilevered 2nd floor
    f.box(width + 0.22, 0.22, width + 0.22, u, colH - 0.36, v, PAL.limestone, 3, colYaw);
    f.box(width + 0.34, 0.24, width + 0.34, u, colH - 0.13, v, PAL.limestoneLight, 3, colYaw);

    // Historic Class of 1950 Time Capsule bronze plaque embedded on the SW corner column
    if (isTimeCapsule) {
      const pYaw = colYaw - 0.38;
      const nx = Math.sin(pYaw);
      const nz = Math.cos(pYaw);
      const rOff = width * 0.5 + 0.08;
      f.box(0.68, 0.50, 0.08, u + nx * rOff, 1.65, v + nz * rOff, PAL.limestoneLight, 3, pYaw);
      f.box(0.56, 0.38, 0.09, u + nx * (rOff + 0.02), 1.65, v + nz * (rOff + 0.02), PAL.bronze, 0, pYaw);
      f.plane(0.46, 0.28, u + nx * (rOff + 0.075), 1.65, v + nz * (rOff + 0.075), pYaw, '#c9a65b', 0);
    }
  }

  // -------------------------------------------------------------------------
  // 1. Grounded Arcade Concrete Floor Slab & North Auditorium Drum Base
  // -------------------------------------------------------------------------
  const outerRing12 = buildArcRing(uMin, uMax, vNorth, 0, 12);
  addPrism(outerRing12, -0.45, 0.62, concreteWalk, 4);

  // Recessed ground-floor core (set back 3.7m behind the curved south colonnade &
  // 2.6m behind the east/west southern arcade returns) — creates genuine deep open colonnade!
  const vArcadeReturnNorth = 0.8; // solid auditorium drum runs from v=-18.85 to v=+0.8
  // 1A) North solid auditorium block (ground floor through full height)
  const northDrumPts = [
    [-21.2, vNorth],
    [20.6, vNorth],
    [20.6, -9.4],
    [21.6, -9.4],
    [21.6, vArcadeReturnNorth],
    [-21.4, vArcadeReturnNorth],
    [-21.4, -8.5],
    [-21.2, -8.5],
  ];
  addPrism(northDrumPts, -0.35, 1.05, PAL.limestonePlinth, 3);
  addPrism(northDrumPts, 0.70, 3.72, brick, 1);

  // 1B) Recessed ground-floor curved lobby & lecture hall entry wall (y = 0.15 .. 4.42)
  const innerLobbyRing = buildArcRing(uMin + 2.75, uMax - 2.75, vArcadeReturnNorth - 0.5, 3.75, 12);
  addPrism(innerLobbyRing, 0.15, 0.60, PAL.limestonePlinth, 3);
  addPrism(innerLobbyRing, 0.75, 3.67, brickDark, 1);

  // -------------------------------------------------------------------------
  // 2. Massive Structural Brick Columns (South Curved Arcade + E/W Returns)
  // -------------------------------------------------------------------------
  const colCount = 9; // 8 generous arched/beam bays across the 43m sweeping south facade
  const colPts = [];
  for (let i = 0; i < colCount; i++) {
    const frac = i / (colCount - 1);
    const u = uMin + 0.55 + (uMax - uMin - 1.10) * frac;
    const v = arcV(u, 0.58);
    const slope = arcSlope(u);
    const colYaw = Math.atan2(-slope, 1); // outward normal facing south-ish along curve
    colPts.push({ u, v, yaw: colYaw });
    addBrickColumn(u, v, colYaw, 4.40, 1.22, i === 0);
  }

  // East & West colonnade return columns (3 bays returning north on both flanks)
  for (const side of [-1, 1]) {
    const cu = side < 0 ? uMin + 0.62 : uMax - 0.62;
    for (const cv of [9.6, 5.6, 1.8]) {
      addBrickColumn(cu, cv, side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5, 4.40, 1.16, false);
    }
  }

  // -------------------------------------------------------------------------
  // 3. Recessed Curved Lobby Entrances, Glazing & Coffered Soffit Ceiling
  // -------------------------------------------------------------------------
  for (let i = 0; i < colCount - 1; i++) {
    const a = colPts[i];
    const b = colPts[i + 1];
    const mu = (a.u + b.u) * 0.5;
    const mvOuter = (a.v + b.v) * 0.5;
    const du = b.u - a.u;
    const dv = b.v - a.v;
    const segLen = Math.hypot(du, dv);
    const segYaw = Math.atan2(-dv, du); // outward facing yaw along south curve
    const nx = Math.sin(segYaw);
    const nz = Math.cos(segYaw);

    // Coffered arcade ceiling beam & warm recessed soffit downlight between columns
    f.box(segLen + 0.35, 0.24, 0.88, mu, 4.34, mvOuter, PAL.limestone, 3, segYaw);
    // Radial ceiling beam tying each column back to the recessed lobby wall
    f.box(0.54, 0.22, 3.65, a.u - Math.sin(a.yaw) * 1.8, 4.30, a.v - Math.cos(a.yaw) * 1.8, soffitLight, 4, a.yaw);
    // Warm recessed soffit downlight centered under every colonnade bay
    const lu = mu - nx * 1.75;
    const lv = mvOuter - nz * 1.75;
    f.box(0.68, 0.08, 0.68, lu, 4.34, lv, PAL.mullion, 0, segYaw);
    const dlGeo = new T.PlaneGeometry(0.52, 0.52).rotateX(Math.PI * 0.5).translate(lu, 4.29, lv);
    builder.add(dlGeo, PAL.glassWarmB, 5);

    // Recessed ground-floor lobby wall glazing & bronze double-door vestibules
    // Anchor directly to exact inner curved lobby wall surface (arcV(mu, 3.75)) so zero brick ever clips glass!
    const vInnerExact = arcV(mu, 3.75);
    const wu = mu + nx * 0.14;
    const wv = vInnerExact + nz * 0.14;
    const isDoorBay = i === 1 || i === 3 || i === 4 || i === 6;
    const bayW = Math.max(2.6, segLen - 1.15);
    if (isDoorBay) {
      // Recessed dark bronze entry vestibule with twin glass doors + push bars + illuminated transom
      f.box(bayW + 0.20, 3.72, 0.28, wu, 2.02, wv, PAL.bronze, 0, segYaw);
      f.plane(bayW - 0.12, 3.50, wu + nx * 0.155, 2.00, wv + nz * 0.155, segYaw, PAL.glassWarmA, 5);
      // Center vertical mullion + horizontal transom bar + brushed aluminum door push bars
      f.plane(0.10, 3.50, wu + nx * 0.175, 2.00, wv + nz * 0.175, segYaw, PAL.mullion, 0);
      f.plane(bayW, 0.14, wu + nx * 0.175, 2.55, wv + nz * 0.175, segYaw, PAL.mullion, 0);
      for (const side of [-1, 1]) {
        const tx = Math.cos(segYaw);
        const tz = -Math.sin(segYaw);
        const off = side * (bayW * 0.24);
        f.box(bayW * 0.36, 0.07, 0.08, wu + tx * off + nx * 0.19, 1.18, wv + tz * off + nz * 0.19, '#d4d0c8', 0, segYaw);
      }
    } else {
      // Wide ground-floor lobby curtain window overlooking the shaded colonnade
      f.win(wu + nx * 0.06, 2.38, wv + nz * 0.06, bayW, 2.60, segYaw, 500 + i * 7, {
        warmBias: 2,
        mullionCols: 2,
        mullionRows: 1,
        sill: true,
        lintel: true,
      });
    }
  }
  // Radial beam on final SE column
  const lastCol = colPts[colPts.length - 1];
  f.box(0.54, 0.22, 3.65, lastCol.u - Math.sin(lastCol.yaw) * 1.8, 4.30, lastCol.v - Math.cos(lastCol.yaw) * 1.8, soffitLight, 4, lastCol.yaw);

  // Solid underside arcade soffit slab sealing the cantilevered 2nd floor overhang
  addPrism(outerRing12, 4.32, 0.22, soffitLight, 4);

  // -------------------------------------------------------------------------
  // 4. Continuous Indiana Limestone Belt Course / Frieze (y = 4.42 .. 5.22)
  // -------------------------------------------------------------------------
  const beltRing = buildArcRing(uMin - 0.16, uMax + 0.16, vNorth - 0.10, -0.18, 12);
  addPrism(beltRing, 4.44, 0.78, PAL.limestone, 3);
  const beltCapRing = buildArcRing(uMin - 0.24, uMax + 0.24, vNorth - 0.14, -0.26, 12);
  addPrism(beltCapRing, 5.14, 0.14, PAL.limestoneLight, 3);

  // Iconic architectural lettering mounted on a flush carved limestone frieze tablet over center bays
  f.box(8.15, 0.70, 0.24, 0.2, 4.82, vArcApex + 0.14, PAL.limestoneLight, 3);
  const signGeo = f.signPlane(7.85, 0.56, 0.2, 4.82, vArcApex + 0.28, 0);
  signs.push({
    geometry: signGeo,
    text: 'CLASS OF 1950 LECTURE HALL',
    bg: '#cfc5b1',
    color: '#2c2721',
    engrave: true,
    font: '700 44px Georgia, "Times New Roman", serif',
  });

  // -------------------------------------------------------------------------
  // 5. Second-Floor Cantilevered Core & Signature Expansive Window Wall (5.28 .. 9.55)
  // -------------------------------------------------------------------------
  // Main 2nd-floor brick core (inset 0.22m along the curved bow so expansive curtain-wall
  // window bays & proud brick piers create crisp 3D architectural relief!)
  const upperCoreRing = buildArcRing(uMin, uMax, vNorth, 0.22, 12);
  addPrism(upperCoreRing, 5.28, 4.25, brick, 1);

  // Sweeping curved 2nd-floor window wall across all 8 south bays + proud brick piers above columns
  for (let i = 0; i < colCount; i++) {
    const c = colPts[i];
    const pierV = arcV(c.u, 0.18);
    // Tall 2nd-floor brick pier aligned cleanly over each ground-floor brick column
    f.box(1.12, 4.35, 0.72, c.u, 7.42, pierV, brickWarm, 1, c.yaw);
    // Limestone base block & upper capital band on each 2nd-floor pier
    f.box(1.24, 0.20, 0.82, c.u, 5.40, pierV + 0.02, PAL.limestoneLight, 3, c.yaw);
    f.box(1.24, 0.20, 0.82, c.u, 9.48, pierV + 0.02, PAL.limestoneLight, 3, c.yaw);
  }

  for (let i = 0; i < colCount - 1; i++) {
    const a = colPts[i];
    const b = colPts[i + 1];
    const mu = (a.u + b.u) * 0.5;
    const du = b.u - a.u;
    const dv = b.v - a.v;
    const segLen = Math.hypot(du, dv);
    const segYaw = Math.atan2(-dv, du);
    const nx = Math.sin(segYaw);
    const nz = Math.cos(segYaw);
    const winW = Math.max(2.9, segLen - 1.18);
    // Anchor directly onto the exact outer 2nd-floor brick curve (arcV(mu, 0.22)) + proud offset
    const vOuterExact = arcV(mu, 0.22);
    const wu = mu + nx * 0.16;
    const wv = vOuterExact + nz * 0.16;
    const isCenterLounge = i >= 2 && i <= 5;
    f.win(wu, 7.42, wv, winW, 3.62, segYaw, 700 + i * 11, {
      warmBias: isCenterLounge ? 2 : 3,
      mullionCols: 3,
      mullionRows: 1,
      sill: true,
      lintel: true,
      frameColor: PAL.bronze,
      trimColor: PAL.limestoneLight,
    });
    // Crisp dark bronze horizontal transom spandrel bar accentuating CL50's signature 2-tier window rhythm
    f.box(winW + 0.14, 0.14, 0.16, wu + nx * 0.06, 7.82, wv + nz * 0.06, PAL.bronze, 0, segYaw);
  }

  // East & West 2nd-floor wrap-around window walls + North auditorium brick pilasters & exits
  for (const side of [-1, 1]) {
    const wallU = side < 0 ? uMin : uMax;
    const faceYaw = side < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    const out = side;

    // 3 large 2nd-floor wrap-around window bays above the E/W arcade returns
    for (let j = 0; j < 3; j++) {
      const wv = 11.4 - j * 3.9;
      f.win(wallU + out * 0.05, 7.42, wv, 2.85, 3.55, faceYaw, 820 + side * 17 + j * 9, {
        warmBias: 3,
        mullionCols: 2,
        mullionRows: 1,
        frameColor: PAL.bronze,
      });
      // Vertical brick pier separating each wrap-around window bay
      f.box(0.42, 4.30, 0.96, wallU + out * 0.12, 7.42, wv - 1.95, brickWarm, 1);
    }

    // Recessed ground-floor side arcade entry door & window behind E/W return columns
    const innerSideU = wallU - out * 2.75;
    f.box(0.24, 3.45, 2.8, innerSideU, 1.90, 7.6, PAL.bronze, 0);
    f.plane(2.45, 3.20, innerSideU + out * 0.14, 1.90, 7.6, faceYaw, PAL.glassWarmA, 5);
    f.win(innerSideU + out * 0.04, 2.35, 3.7, 2.6, 2.45, faceYaw, 860 + side * 5, {
      warmBias: 2,
      mullionCols: 2,
      mullionRows: 1,
    });

    // North auditorium drum brick buttress pilasters & upper corridor clerestory windows
    for (let pv = -1.5; pv >= -16.5; pv -= 4.8) {
      f.box(0.46, 10.1, 0.92, wallU + out * 0.14, 5.55, pv, brickWarm, 1);
      if (pv > -15.5) {
        f.win(wallU + out * 0.05, 7.65, pv - 2.4, 2.6, 2.25, faceYaw, 910 + Math.round(pv * 3) + side * 7, {
          warmBias: 4,
          mullionCols: 2,
          mullionRows: 1,
          frameColor: PAL.bronze,
        });
      }
    }
    // Modest dark-bronze & glass auditorium side exit vestibule canopy at v = -6.3
    f.box(0.26, 2.95, 2.65, wallU + out * 0.04, 1.62, -6.3, PAL.bronze, 0);
    f.plane(2.35, 2.70, wallU + out * 0.19, 1.62, -6.3, faceYaw, PAL.glassCoolA, 6);
    f.box(1.55, 0.18, 3.35, wallU + out * 0.78, 3.22, -6.3, PAL.bronze, 0);
  }

  // -------------------------------------------------------------------------
  // 6. Upper Brick Parapet, Deep Corbeled Limestone Cornice & Stepped Auditorium Roof
  // -------------------------------------------------------------------------
  // Upper brick attic band (y = 9.53 .. 10.62)
  const atticRing = buildArcRing(uMin - 0.04, uMax + 0.04, vNorth, -0.04, 12);
  addPrism(atticRing, 9.53, 1.09, brick, 1);

  // Corbeled Indiana limestone cornice overhang & dark bronze coping (y = 10.62 .. 11.18)
  const corniceRingA = buildArcRing(uMin - 0.22, uMax + 0.22, vNorth - 0.12, -0.24, 12);
  addPrism(corniceRingA, 10.62, 0.24, PAL.limestone, 3);
  const corniceRingB = buildArcRing(uMin - 0.36, uMax + 0.36, vNorth - 0.18, -0.38, 12);
  addPrism(corniceRingB, 10.86, 0.22, PAL.limestoneLight, 3);
  const copingRing = buildArcRing(uMin - 0.38, uMax + 0.38, vNorth - 0.20, -0.40, 12);
  addPrism(copingRing, 11.08, 0.12, PAL.bronze, 2);

  // Dark membrane flat roof deck recessed cleanly behind parapet
  const roofDeckRing = buildArcRing(uMin + 0.55, uMax - 0.55, vNorth + 0.55, 0.55, 12);
  addPrism(roofDeckRing, 10.85, 0.18, PAL.slateDark, 2);

  // Stepped acoustic auditorium upper volume & mechanical penthouse (real CL50 massing!)
  const auditRoofRing = buildArcRing(uMin + 4.4, uMax - 4.4, vNorth + 2.2, 4.8, 10);
  addPrism(auditRoofRing, 11.00, 1.48, brickDark, 1);
  const auditCapRing = buildArcRing(uMin + 4.2, uMax - 4.2, vNorth + 2.0, 4.6, 10);
  addPrism(auditCapRing, 12.48, 0.18, PAL.limestone, 3);
  // Recessed dark-bronze louvered HVAC screen centered on the auditorium roof
  f.box(16.0, 0.95, 9.5, 0, 13.05, -2.2, PAL.slateMid, 2);
  f.box(16.3, 0.12, 9.8, 0, 13.56, -2.2, PAL.bronze, 0);

  // -------------------------------------------------------------------------
  // 7. Grounded South Plaza Limestone Planters & Purdue Monument Sign
  // -------------------------------------------------------------------------
  // Low Purdue brick-and-limestone accent planters flanking SW & SE arcade corners (clear of walkways!)
  for (const side of [-1, 1]) {
    const pu = side < 0 ? -19.2 : 19.4;
    const pv = 16.0;
    const pyaw = side < 0 ? -0.36 : 0.36;
    f.box(3.4, 0.52, 1.45, pu, 0.26, pv, brick, 1, pyaw);
    f.box(3.6, 0.12, 1.65, pu, 0.56, pv, PAL.limestoneLight, 3, pyaw);
    f.box(3.1, 0.18, 1.15, pu, 0.62, pv, '#46583c', 0, pyaw);
  }

  // Grounded dark-bronze & limestone Purdue monument sign on SE forecourt facing Oval Drive
  const smU = 13.4;
  const smV = 18.55;
  const smYaw = 0.26;
  f.box(2.75, 0.34, 0.62, smU, 0.17, smV, PAL.limestonePlinth, 3, smYaw);
  f.box(2.45, 1.25, 0.36, smU, 0.96, smV, PAL.bronze, 0, smYaw);
  f.box(2.60, 0.12, 0.48, smU, 1.64, smV, PAL.limestoneLight, 3, smYaw);
  const monFront = f.signPlane(2.26, 0.88, smU + Math.sin(smYaw) * 0.20, 1.00, smV + Math.cos(smYaw) * 0.20, smYaw);
  const monBack = f.signPlane(2.26, 0.88, smU - Math.sin(smYaw) * 0.20, 1.00, smV - Math.cos(smYaw) * 0.20, smYaw + Math.PI);
  signs.push({
    geometry: monFront,
    text: 'CLASS OF 1950 LECTURE HALL · CL50',
    bg: '#1c1b19',
    border: '#cfb991',
    color: '#f2e4c4',
    font: '700 38px Georgia, "Times New Roman", serif',
  });
  signs.push({
    geometry: monBack,
    text: 'CLASS OF 1950 LECTURE HALL · CL50',
    bg: '#1c1b19',
    border: '#cfb991',
    color: '#f2e4c4',
    font: '700 38px Georgia, "Times New Roman", serif',
  });

  const model = builder.finish('Class of 1950 Lecture Hall (CL50)');
  attachSignBatch(model, signs);
  return freezeModel(model);
}

// ===========================================================================
// Public Entrypoint
// ===========================================================================
export function buildCentralCore(scene, world, finishMaterial) {
  const byId = new Map();
  for (const b of world.buildings) {
    if (centralCoreIds.includes(b.id)) byId.set(b.id, b);
  }

  const built = [];
  const elliott = byId.get(ELLIOTT_ID);
  if (elliott) built.push(buildElliott(scene, elliott, finishMaterial));

  const hovde = byId.get(HOVDE_ID);
  if (hovde) built.push(buildHovde(scene, hovde, finishMaterial));

  const univ = byId.get(UNIVERSITY_HALL_ID);
  if (univ) built.push(buildUniversityHall(scene, univ, finishMaterial, world));

  const armory = byId.get(ARMORY_ID);
  if (armory) built.push(buildArmory(scene, armory, finishMaterial, world));

  const cl50 = byId.get(CL50_ID);
  if (cl50) built.push(buildCl50(scene, cl50, finishMaterial, world));

  return built;
}
