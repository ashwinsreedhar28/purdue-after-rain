import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Photo- & 2025 3cm/px Aerial-verified Northwestern Avenue Greek Chapter Houses:
// 1. Kappa Delta Sorority — Theta Nu Chapter (358 Northwestern Ave, OSM 860903232, built 2021)
//    - 3-story French-Eclectic / Georgian manor in pale cream-buff brick & Indiana limestone trim
//    - Left (NW) protruding 3-story tower pavilion w/ black wrought-iron Juliet balconies, ground-floor
//      brick arches, and curved dark-bronze standing-seam canopy over NW French doors
//    - Central recessed grand entry bay w/ "KAPPA DELTA" limestone lintel, 2-story atrium window,
//      and semi-circular eyebrow roof dormer
//    - Right (SE) gabled 3-story wing w/ ground-floor SE brick arcade, under-building garage bay,
//      and tiered limestone-block SE parking retaining wall
//    - NW 4-column white covered porch, curved concrete lawn walk, terraced front stairs/planters,
//      and stepped buff-brick "ΚΔ · KAPPA DELTA" NW corner monument sign
//    - Removes 3 demolished ghost OSM polygons (1497291146, 1497291147, 1497291148)
//
// 2. Delta Sigma Phi Fraternity — Delta Delta Chapter (341 Northwestern Ave, OSM 860826641)
//    - 2.5-story Tudor Revival warm honey-tan brick L-shaped house w/ steep dark-brown shingle roofs
//    - Twin steep front gables framing 3 signature limestone blind arches & 3 buff-brick gabled dormers
//    - Central projecting gabled brick entry vestibule (341), 2 open NW loggia arches, tall white flagpole,
//      two-flight front entry stairs, and full-width brick front retaining wall w/ 3D "Δ Σ Φ" letters
//    - Iconic 1-floor-down sunken NW front patio courtyard behind the curved warm-cedar privacy fence
//      painted with emerald-green "Delta Sig" script, descending steps, outdoor tables & dusk string lights
//    - Rear L-wing dormers and twin split concrete rear courtyard stairs overlooking the back parking lot

export const KD_ID = 860903232;
export const DSIG_ID = 860826641;
export const DEMOLISHED_NW_IDS = [1497291146, 1497291147, 1497291148];
export const NW_CHAPTER_IDS = [KD_ID, DSIG_ID, ...DEMOLISHED_NW_IDS];
export const NW_CHAPTER_HEIGHTS = {
  [KD_ID]: 15.0,
  [DSIG_ID]: 12.6,
};

export const nwChapterLandmarks = [
  ['Kappa Delta', 'Kappa Delta', 387.1, 145.0, [368.0, 166.5, 0.72], '358 Northwestern Ave.', [371.5, 162.5], [386.0, 146.5]],
  ['Delta Sigma Phi', 'Delta Sigma Phi', 375.2, 203.2, [385.5, 194.0, -2.38], '341 Northwestern Ave.', [381.0, 198.5], [374.0, 204.5]],
];

// Local frame helpers for Delta Sigma Phi's front sunken patio (anchored at front wall midpoint 375.2, 203.25)
const DS_CX = 375.2, DS_CZ = 203.25;
const DS_UX = 0.6324, DS_UZ = 0.7746; // NW -> SE along front wall
const DS_NX = 0.7746, DS_NZ = -0.6324; // NE outward toward Northwestern Ave
export const deltaSigmaPhiFront={name:'Delta Sigma Phi',x:DS_CX,z:DS_CZ,nx:DS_NX,nz:DS_NZ};

// Walkable ground depression for Delta Sigma Phi's 1-floor-down sunken front patio courtyard
// (smoothly recessed -1.35 m below sidewalk/yard level inside the curved cedar "Delta Sig" fence,
// with a walkable stair ramp along the SE patio entry u = -6.0 .. -4.6)
export function isInDsigPatio(x, z) {
  const dx = x - DS_CX, dz = z - DS_CZ;
  const u = dx * DS_UX + dz * DS_UZ;
  const v = dx * DS_NX + dz * DS_NZ;
  return u > -15.0 && u < -6.4 && v > 0.5 && v < 4.4;
}

export function dsigPatioOffset(x, z) {
  const dx = x - DS_CX, dz = z - DS_CZ;
  const u = dx * DS_UX + dz * DS_UZ;
  const v = dx * DS_NX + dz * DS_NZ;
  if (u < -16.8 || u > -4.6 || v < -0.2 || v > 6.6) return 0;
  // Curved cedar fence outer boundary tapers smoothly from v=6.3 at u=-13 to v=4.9 at u=-5.2
  const fenceV = u < -13.5 ? 5.6 + (u + 16.8) * 0.21 : 6.3 - Math.max(0, (u + 13.5)) * 0.17;
  if (v > fenceV + 0.35) return 0;
  // SE descending patio stairs (u = -4.6 -> -6.4 ramps smoothly from 0 -> -1.30m)
  if (u > -6.4) {
    const t = Math.max(0, Math.min(1, (-4.6 - u) / 1.8));
    return -1.30 * t;
  }
  // Smooth blend along outer fence rim so sidewalk outside stays untouched
  const edgeFade = v > fenceV - 0.55 ? Math.max(0, (fenceV + 0.25 - v) / 0.80) : 1.0;
  return -1.30 * edgeFade;
}

// Tree exclusion zone covering KD front lawn/walkway/courtyard & DSig front terrace/sunken patio
export function isNwChapterTreeExclusion(x, z) {
  // Kappa Delta (358 Northwestern Ave): front courtyard, NW curved walk, monument sign, SE apron
  {
    const dx = x - 387.12, dz = z - 145.02;
    const u = dx * 0.6357 + dz * 0.7720;
    const v = dx * (-0.7720) + dz * 0.6357;
    if (u > -26.5 && u < 24.0 && v > -13.5 && v < 19.5) return true;
  }
  // Delta Sigma Phi (341 Northwestern Ave): front lawn embankment, sunken patio, rear courtyard
  {
    const dx = x - DS_CX, dz = z - DS_CZ;
    const u = dx * DS_UX + dz * DS_UZ;
    const v = dx * DS_NX + dz * DS_NZ;
    if (u > -18.0 && u < 17.8 && v > -26.5 && v < 8.5) return true;
  }
  return false;
}

function makeCanvasMat(width, height, draw, alphaTest = 0.08) {
  if (typeof document === 'undefined') {
    return new T.MeshLambertMaterial({ color: '#d8cfc0' });
  }
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshLambertMaterial({ map: tex, transparent: alphaTest > 0, alphaTest, side: T.DoubleSide });
}

function makeFrame(builder, ox, oz, ux, uz, nx, nz, baseY, originX, originZ) {
  const angle = Math.atan2(nx, nz);
  function toWorld(u, v) {
    return [ox + u * ux + v * nx - originX, oz + u * uz + v * nz - originZ];
  }
  function box(w, h, d, u, y, v, color, finish = 0, extraYaw = 0) {
    const [wx, wz] = toWorld(u, v);
    builder.box(w, h, d, wx, baseY + y, wz, color, finish, angle + extraYaw);
  }
  function cyl(rt, rb, h, u, y, v, color, finish = 0, segs = 8) {
    const [wx, wz] = toWorld(u, v);
    const g = new T.CylinderGeometry(rt, rb, h, segs).translate(wx, baseY + y, wz);
    builder.add(g, color, finish);
  }
  function gable(spanU, depthV, rise, u, yBottom, vCenter, wallColor, roofColor, wallFinish = 1, roofFinish = 2, rotated = false) {
    const [wx, wz] = toWorld(u, vCenter);
    const half = spanU * 0.5;
    const yaw = angle + (rotated ? Math.PI * 0.5 : 0);
    // Triangular brick/stucco gable end wall
    const shape = new T.Shape([new T.Vector2(-half, 0), new T.Vector2(half, 0), new T.Vector2(0, rise)]);
    const endGeo = new T.ExtrudeGeometry(shape, { depth: depthV, bevelEnabled: false })
      .translate(0, 0, -depthV * 0.5)
      .rotateY(yaw)
      .translate(wx, baseY + yBottom, wz);
    builder.add(endGeo, wallColor, wallFinish);
    // Two sloped shingle roof planes with crisp overhang
    const slope = Math.hypot(half, rise) + 0.34;
    const tilt = Math.atan2(rise, half);
    for (const side of [-1, 1]) {
      const plane = new T.BoxGeometry(slope, 0.16, depthV + 0.42)
        .rotateZ(-side * tilt)
        .translate(side * half * 0.5, rise * 0.5 + 0.10, 0)
        .rotateY(yaw)
        .translate(wx, baseY + yBottom, wz);
      builder.add(plane, roofColor, roofFinish);
    }
    // Crisp ridge cap
    const ridge = new T.BoxGeometry(0.18, 0.14, depthV + 0.44)
      .rotateY(yaw)
      .translate(wx, baseY + yBottom + rise + 0.12, wz);
    builder.add(ridge, roofColor, roofFinish);
  }
  function hipRoof(spanU, depthV, rise, u, yBottom, vCenter, roofColor, flatTopRatio = 0.45) {
    const [wx, wz] = toWorld(u, vCenter);
    const hu = spanU * 0.5 + 0.28, hv = depthV * 0.5 + 0.28;
    const tu = hu * flatTopRatio, tv = hv * flatTopRatio;
    const verts = [
      // 4 sloped faces (CCW outward)
      -hu, 0,  hv,   hu, 0,  hv,   tu, rise,  tv,   -hu, 0,  hv,   tu, rise,  tv,  -tu, rise,  tv,
       hu, 0,  hv,   hu, 0, -hv,   tu, rise, -tv,    hu, 0,  hv,   tu, rise, -tv,   tu, rise,  tv,
       hu, 0, -hv,  -hu, 0, -hv,  -tu, rise, -tv,    hu, 0, -hv,  -tu, rise, -tv,   tu, rise, -tv,
      -hu, 0, -hv,  -hu, 0,  hv,  -tu, rise,  tv,   -hu, 0, -hv,  -tu, rise,  tv,  -tu, rise, -tv,
      // Flat gravel/membrane center roof deck
      -tu, rise,  tv,  tu, rise,  tv,  tu, rise, -tv,  -tu, rise,  tv,  tu, rise, -tv,  -tu, rise, -tv,
    ];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    g.rotateY(angle);
    g.translate(wx, baseY + yBottom, wz);
    builder.add(g, roofColor, 2);
  }
  function windowBay(u, y, v, w, h, frameColor, sillColor, lit = false, juliet = false, outDir = 1) {
    const s = outDir;
    // Recessed dark frame & glazing (warm amber glow at night on lit bays via finish 5)
    box(w + 0.14, h + 0.14, 0.12, u, y, v + s * 0.03, frameColor, 0);
    box(w, h, 0.06, u, y, v + s * 0.075, lit ? '#e2b66b' : '#3d4c55', lit ? 5 : 6);
    // Clean mullions (1 vertical + 1 horizontal)
    box(0.045, h, 0.04, u, y, v + s * 0.10, frameColor, 0);
    box(w, 0.045, 0.04, u, y + h * 0.05, v + s * 0.10, frameColor, 0);
    // Limestone lintel & sill
    box(w + 0.24, 0.15, 0.18, u, y + h * 0.5 + 0.10, v + s * 0.08, sillColor, 3);
    box(w + 0.26, 0.13, 0.22, u, y - h * 0.5 - 0.08, v + s * 0.09, sillColor, 3);
    // Optional signature black wrought-iron Juliet balcony (KD 3rd floor)
    if (juliet) {
      const jy = y - h * 0.5 + 0.36;
      const jv = v + s * 0.28;
      box(w + 0.28, 0.055, 0.06, u, jy + 0.38, jv, '#23262a', 0);
      box(w + 0.28, 0.045, 0.06, u, jy - 0.34, jv, '#23262a', 0);
      for (const side of [-1, 1]) {
        box(0.05, 0.74, 0.24, u + side * (w * 0.5 + 0.12), jy, v + s * 0.16, '#23262a', 0);
      }
      for (let k = -2; k <= 2; k++) {
        box(0.025, 0.70, 0.025, u + k * (w * 0.21), jy, jv, '#23262a', 0);
      }
    }
  }
  function addSignMesh(parent, w, h, u, y, v, mat, extraYaw = 0) {
    const [wx, wz] = toWorld(u, v);
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    mesh.position.set(wx, baseY + y, wz);
    mesh.rotation.y = angle + extraYaw;
    parent.add(mesh);
    return mesh;
  }
  return { box, cyl, gable, hipRoof, windowBay, toWorld, addSignMesh, angle };
}

function buildKappaDelta(scene, world, material, group, extraSigns) {
  const cx = 387.12, cz = 145.02;
  const ux = 0.6357, uz = 0.7720; // NW -> SE
  const nx = -0.7720, nz = 0.6357; // SW outward toward Northwestern Ave
  const y0 = world.ground(cx, cz);

  const b = landmarkBuilder(scene, { x: cx, y: y0, z: cz }, material);
  const f = makeFrame(b, cx, cz, ux, uz, nx, nz, 0, cx, cz);

  const buffBrick = '#d1c7b4';
  const buffLight = '#dfd7c6';
  const limestone = '#e6dfd1';
  const stoneWall = '#c8beaa';
  const whiteTrim = '#eeeae1';
  const darkFrame = '#2c2f33';
  const bronzeCanopy = '#363331';
  const roofCharcoal = '#4d4844';
  const concrete = '#c3beb4';

  // --- 1. MAIN 3-STORY BUFF-BRICK MANOR MASSING ---
  // Core 3-story body (set slightly back in center to form recessed grand entrance bay)
  f.box(33.4, 11.4, 21.4, 0, 5.4, -0.4, buffBrick, 1);
  // Left (NW) protruding 3-story French-Eclectic pavilion (u = -17.0 .. -5.8, projects +0.9m SW)
  f.box(11.2, 11.6, 8.2, -11.4, 5.5, 7.6, buffBrick, 1);
  // Right (SE) protruding 3-story gabled wing (u = +5.6 .. +17.0, projects +0.9m SW)
  f.box(11.4, 11.5, 8.2, 11.3, 5.45, 7.6, buffBrick, 1);
  // NW rear gable wing (behind the white-columned porch, visible on left of pano_kd_front_right.jpg)
  f.box(7.2, 11.2, 9.4, -13.6, 5.3, -5.8, buffBrick, 1);

  // Continuous Indiana limestone plinth, 1st/2nd floor belt course & broad white cornice
  f.box(34.2, 1.35, 22.0, 0, 0.15, -0.2, stoneWall, 3);
  f.box(11.5, 1.35, 8.5, -11.4, 0.15, 7.6, stoneWall, 3);
  f.box(11.7, 1.35, 8.5, 11.3, 0.15, 7.6, stoneWall, 3);
  // 1st-to-2nd floor limestone water-table belt course
  f.box(34.0, 0.28, 22.1, 0, 4.18, -0.2, limestone, 3);
  f.box(11.6, 0.30, 8.6, -11.4, 4.18, 7.6, limestone, 3);
  f.box(11.8, 0.30, 8.6, 11.3, 4.18, 7.6, limestone, 3);
  // Overhanging white crown cornice
  f.box(34.6, 0.36, 22.6, 0, 11.22, -0.2, whiteTrim, 3);
  f.box(11.9, 0.42, 8.9, -11.4, 11.35, 7.6, whiteTrim, 3);
  f.box(12.0, 0.38, 8.8, 11.3, 11.26, 7.6, whiteTrim, 3);

  // --- 2. STEEP CHARCOAL HIPPED & GABLED ROOFS + EYEBROW DORMER ---
  f.hipRoof(33.4, 21.4, 3.25, 0, 11.35, -0.4, roofCharcoal, 0.56);
  // Left (NW) tower hip roof + twin dormers
  f.hipRoof(11.2, 8.4, 3.15, -11.4, 11.50, 7.6, roofCharcoal, 0.28);
  f.box(1.5, 1.5, 1.3, -13.3, 12.6, 10.6, whiteTrim, 3);
  f.box(1.0, 1.0, 0.1, -13.3, 12.6, 11.28, '#46545d', 6);
  f.box(1.5, 1.5, 1.3, -9.5, 12.6, 10.6, whiteTrim, 3);
  f.box(1.0, 1.0, 0.1, -9.5, 12.6, 11.28, '#e2b66b', 5);
  // Right (SE) prominent front brick gable facing Northwestern Ave
  f.gable(11.4, 9.2, 3.65, 11.3, 11.35, 7.4, buffBrick, roofCharcoal, 1, 2, false);
  f.windowBay(11.3, 12.7, 12.02, 1.15, 1.35, darkFrame, limestone, false, false, 1);
  // NW side gable (facing Fowler / NW)
  f.gable(9.2, 8.6, 3.35, -13.0, 11.20, -5.8, buffBrick, roofCharcoal, 1, 2, true);
  // Central signature semi-circular arched eyebrow dormer above "KAPPA DELTA" entrance
  {
    const [ex, ez] = f.toWorld(0, 10.10);
    const makeArch = (r, d) => {
      const sh = new T.Shape();
      sh.absellipse(0, 0, r, r * 0.72, 0, Math.PI, false, 0);
      sh.closePath();
      return new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false })
        .translate(0, 0, -d * 0.5)
        .rotateY(f.angle);
    };
    b.add(makeArch(2.05, 1.85).translate(ex, 11.42, ez), roofCharcoal, 2);
    b.add(makeArch(1.72, 0.22).translate(ex + nx * 0.90, 11.44, ez + nz * 0.90), whiteTrim, 3);
    b.add(makeArch(1.42, 0.14).translate(ex + nx * 0.98, 11.44, ez + nz * 0.98), '#e2b66b', 5);
  }

  // --- 3. FRONT (SW, NORTHWESTERN AVE) WINDOWS, ARCHES & GRAND ENTRANCE ---
  // Left (NW) tower SW face (v = +11.7): 3 ground-floor tall arched openings, 3x 2nd floor, 3x 3rd floor w/ Juliet balconies
  for (let i = 0; i < 3; i++) {
    const u = -14.8 + i * 3.4;
    // Tall arched ground-floor opening
    f.box(2.05, 3.05, 0.22, u, 1.85, 11.72, buffLight, 3);
    f.box(1.70, 2.75, 0.08, u, 1.75, 11.82, i === 1 ? '#e2b66b' : '#3a4850', i === 1 ? 5 : 6);
    f.box(0.05, 2.75, 0.05, u, 1.75, 11.87, darkFrame, 0);
    f.box(1.70, 0.05, 0.05, u, 2.25, 11.87, darkFrame, 0);
    // 2nd floor tall window
    f.windowBay(u, 6.25, 11.70, 1.28, 2.25, darkFrame, limestone, i !== 0, false, 1);
    // 3rd floor tall window + signature black wrought-iron Juliet balcony
    f.windowBay(u, 9.35, 11.70, 1.28, 2.15, darkFrame, limestone, i === 0, true, 1);
  }
  // Left (NW) tower NW face (u = -17.0, facing NW): 3x 3rd floor w/ Juliet balconies, 3x 2nd floor,
  // and ground-floor French doors under curved dark-bronze awning on white brackets!
  for (let i = 0; i < 3; i++) {
    const v = 5.0 + i * 2.6;
    const [wx, wz] = f.toWorld(-17.05, v);
    const nwYaw = f.angle - Math.PI * 0.5;
    // 2nd floor window
    b.box(1.22, 2.15, 0.10, wx, 6.25, wz, darkFrame, 0, nwYaw);
    b.box(1.08, 2.00, 0.06, wx - ux * 0.05, 6.25, wz - uz * 0.05, i === 1 ? '#e2b66b' : '#3d4c55', i === 1 ? 5 : 6, nwYaw);
    // 3rd floor window + black Juliet railing
    b.box(1.22, 2.05, 0.10, wx, 9.35, wz, darkFrame, 0, nwYaw);
    b.box(1.08, 1.90, 0.06, wx - ux * 0.05, 9.35, wz - uz * 0.05, i === 2 ? '#e2b66b' : '#3d4c55', i === 2 ? 5 : 6, nwYaw);
    b.box(1.42, 0.68, 0.14, wx - ux * 0.16, 8.70, wz - uz * 0.16, '#23262a', 0, nwYaw);
  }
  // Ground-floor NW French doors + curved dark-bronze standing-seam canopy & white corbel brackets
  {
    const [dx, dz] = f.toWorld(-17.12, 7.6);
    const nwYaw = f.angle - Math.PI * 0.5;
    b.box(3.4, 3.1, 0.16, dx, 1.75, dz, darkFrame, 0, nwYaw);
    b.box(3.0, 2.75, 0.08, dx - ux * 0.07, 1.75, dz - uz * 0.07, '#e2b66b', 5, nwYaw);
    // Curved dark metal awning + white brackets
    b.box(4.8, 0.24, 1.65, dx - ux * 0.85, 3.65, dz - uz * 0.85, bronzeCanopy, 0, nwYaw);
    b.box(4.4, 0.48, 1.15, dx - ux * 0.62, 3.96, dz - uz * 0.62, bronzeCanopy, 0, nwYaw);
    for (const off of [-1.9, 1.9]) {
      const [bx, bz] = f.toWorld(-17.45, 7.6 + off);
      b.box(0.20, 0.72, 0.95, bx, 3.22, bz, whiteTrim, 3, nwYaw);
      // Warm carriage wall lantern beside French doors
      b.box(0.24, 0.44, 0.24, bx + ux * 0.22, 2.55, bz + uz * 0.22, '#f4d38a', 5, nwYaw);
    }
  }

  // Central Recessed Grand Entry Bay (u = -5.6 .. +5.6, v = +10.35):
  // Double glass entrance doors, white limestone architrave ("KAPPA DELTA"), & 2-story atrium window
  f.box(5.6, 4.1, 0.34, 0, 2.05, 10.42, limestone, 3);
  f.box(3.8, 3.15, 0.16, 0, 1.62, 10.56, darkFrame, 0);
  f.box(3.4, 2.85, 0.08, 0, 1.62, 10.63, '#e8be72', 5);
  f.box(0.08, 2.85, 0.08, 0, 1.62, 10.67, darkFrame, 0);
  // Raised white limestone frieze above front doors for "KAPPA DELTA" inscription (proud of belt course at v=10.85)
  f.box(6.2, 0.82, 0.52, 0, 4.30, 10.66, whiteTrim, 3);
  // Warm flanking carriage lanterns
  for (const lu of [-2.45, 2.45]) {
    f.box(0.24, 0.48, 0.24, lu, 2.45, 10.68, '#f6d68e', 5);
  }
  // Tall 2-story divided-light atrium window above "KAPPA DELTA"
  f.box(4.8, 5.45, 0.24, 0, 7.75, 10.45, limestone, 3);
  f.box(4.3, 5.05, 0.10, 0, 7.75, 10.56, '#e5bb6e', 5);
  for (const mu of [-1.05, 0, 1.05]) f.box(0.06, 5.05, 0.06, mu, 7.75, 10.62, darkFrame, 0);
  for (const my of [6.4, 7.75, 9.1]) f.box(4.3, 0.06, 0.06, 0, my, 10.62, darkFrame, 0);

  // Right (SE) Gabled Wing SW face (u = +5.6 .. +17.0, v = +11.7): 3 bays wide x 3 floors
  for (let i = 0; i < 3; i++) {
    const u = 7.9 + i * 3.4;
    if (i === 1) {
      // Wide triple ground-floor parlor window
      f.windowBay(u, 2.05, 11.70, 2.55, 2.35, darkFrame, limestone, true, false, 1);
    } else {
      f.windowBay(u, 2.05, 11.70, 1.32, 2.35, darkFrame, limestone, false, false, 1);
    }
    f.windowBay(u, 6.25, 11.70, 1.28, 2.20, darkFrame, limestone, i === 0, false, 1);
    f.windowBay(u, 9.35, 11.70, 1.28, 2.10, darkFrame, limestone, i === 2, false, 1);
  }

  // Right (SE) Facade (u = +17.0, v = -10.0 .. +11.0): Ground-floor 4-arch covered arcade + 2nd/3rd floor windows (pano_kd_across.jpg)
  {
    const seYaw = f.angle + Math.PI * 0.5;
    for (let i = 0; i < 6; i++) {
      const v = -8.2 + i * 3.6;
      const [wx, wz] = f.toWorld(17.02, v);
      if (i >= 2) {
        // Arched ground-floor arcade bay
        b.box(2.3, 3.0, 0.35, wx, 1.75, wz, '#47433e', 0, seYaw);
        b.box(2.5, 0.25, 0.38, wx, 3.35, wz, limestone, 3, seYaw);
      } else if (i === 0) {
        // Under-building 1st-floor parking bay entrance (Wells & Wells spec + pano_kd_across.jpg)
        b.box(4.8, 2.85, 0.45, wx, 1.55, wz + 0.8, '#26292d', 0, seYaw);
      }
      // 2nd & 3rd floor windows
      b.box(1.30, 2.05, 0.12, wx + ux * 0.04, 6.25, wz + uz * 0.04, darkFrame, 0, seYaw);
      b.box(1.16, 1.92, 0.06, wx + ux * 0.08, 6.25, wz + uz * 0.08, i % 3 === 0 ? '#e2b66b' : '#3d4c55', i % 3 === 0 ? 5 : 6, seYaw);
      b.box(1.30, 1.95, 0.12, wx + ux * 0.04, 9.35, wz + uz * 0.04, darkFrame, 0, seYaw);
      b.box(1.16, 1.82, 0.06, wx + ux * 0.08, 9.35, wz + uz * 0.08, i % 3 === 1 ? '#e2b66b' : '#3d4c55', i % 3 === 1 ? 5 : 6, seYaw);
    }
  }

  // Rear (NE) Facade windows (v = -11.15)
  for (let i = 0; i < 8; i++) {
    const u = -14.0 + i * 4.0;
    f.windowBay(u, 6.25, -11.12, 1.32, 2.10, darkFrame, limestone, i % 4 === 1, false, -1);
    f.windowBay(u, 9.35, -11.12, 1.32, 2.00, darkFrame, limestone, i % 4 === 2, false, -1);
  }

  // --- 4. NW 4-COLUMN WHITE COVERED PORCH (visible on left of pano_kd_front_right.jpg) ---
  {
    const pu = -19.2, pv = -5.6;
    f.box(4.4, 0.72, 7.6, pu, 0.20, pv, stoneWall, 3);
    f.box(4.5, 0.14, 7.7, pu, 0.62, pv, limestone, 3);
    f.box(4.6, 0.52, 7.8, pu, 4.15, pv, whiteTrim, 3);
    for (const offV of [-3.3, -1.1, 1.1, 3.3]) {
      f.box(0.42, 3.35, 0.42, pu - 1.95, 2.30, pv + offV, whiteTrim, 3);
    }
  }

  // --- 5. FRONT TERRACED ENTRANCE STAIRS, PLANTERS, CURVED WALKWAY, SE RETAINING WALL & MONUMENT SIGN ---
  // Terraced buff-brick & limestone entrance walls + broad concrete stairs in front of central entrance
  f.box(11.6, 1.05, 3.6, 0, 0.15, 12.6, concrete, 4);
  for (const side of [-1, 1]) {
    f.box(4.1, 1.15, 0.48, side * 3.85, 0.35, 14.3, buffLight, 3);
    f.box(4.2, 0.14, 0.58, side * 3.85, 0.98, 14.3, limestone, 3);
    f.box(0.55, 1.25, 2.4, side * 1.95, 0.30, 15.2, buffLight, 3);
    f.box(0.65, 0.14, 2.5, side * 1.95, 0.96, 15.2, limestone, 3);
  }
  for (let s = 0; s < 5; s++) {
    const sh = 0.88 * (1 - s / 5);
    f.box(3.35, sh, 0.40, 0, sh * 0.5 - 0.18, 14.4 + s * 0.38, concrete, 4);
  }
  // Curved NW concrete walkway across front lawn
  for (const [wu, wv, wl, wyaw] of [
    [-19.5, 8.2, 6.2, 0.15],
    [-19.2, 12.4, 5.2, -0.55],
    [-15.6, 15.6, 6.5, -1.10],
    [-22.2, 14.8, 6.4, 0.65],
  ]) {
    f.box(1.65, 0.14, wl, wu, -0.32, wv, concrete, 4, wyaw);
  }
  // SE raised split-face limestone retaining wall & concrete parking apron (pano_kd_across.jpg)
  f.box(7.4, 1.25, 19.5, 20.6, -0.05, 4.5, concrete, 4);
  f.box(7.6, 1.35, 0.55, 20.6, -0.05, 14.3, stoneWall, 3);
  f.box(0.55, 1.35, 19.8, 24.2, -0.05, 4.5, stoneWall, 3);

  // Stepped Buff-Brick & Limestone NW Corner Monument Sign ("ΚΔ · KAPPA DELTA · 358 NORTHWESTERN")
  {
    const su = -23.2, sv = 11.4;
    const [sx, sz] = f.toWorld(su, sv);
    const sy = world.ground(cx + sx, cz + sz) - y0;
    // Mulch bed & concrete curb
    f.box(5.4, 0.14, 2.4, su, sy + 0.05, sv, '#3d3026', 0, -0.35);
    // Stepped buff-brick monument wall + limestone cap
    f.box(3.6, 1.48, 0.56, su, sy + 0.78, sv, buffBrick, 1, -0.35);
    f.box(3.8, 0.16, 0.66, su, sy + 1.56, sv, limestone, 3, -0.35);
    f.box(1.5, 0.42, 0.60, su, sy + 1.80, sv, whiteTrim, 3, -0.35);

    const monMat = makeCanvasMat(512, 220, (ctx, w, h) => {
      ctx.fillStyle = '#ece6d8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#9f9480';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#2d4a36';
      ctx.textAlign = 'center';
      ctx.font = 'bold 74px Georgia, serif';
      ctx.fillText('Κ Δ', w / 2, 82);
      ctx.fillStyle = '#2b2824';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('KAPPA DELTA', w / 2, 142);
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillStyle = '#5c5549';
      ctx.fillText('358 NORTHWESTERN AVE', w / 2, 184);
    }, 0);
    const signMesh = new T.Mesh(new T.PlaneGeometry(2.85, 1.18), monMat);
    const ang = f.angle - 0.35;
    signMesh.position.set(cx + sx + Math.sin(ang) * 0.31, y0 + sy + 0.90, cz + sz + Math.cos(ang) * 0.31);
    signMesh.rotation.y = ang;
    group.add(signMesh);
    extraSigns.push(signMesh);
  }

  // Central Limestone Entrance Fascia Sign ("KAPPA DELTA")
  const lintelMat = makeCanvasMat(512, 88, (ctx, w, h) => {
    ctx.fillStyle = '#eeeae1';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3a352e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText('KAPPA DELTA', w / 2, h / 2 + 2);
  }, 0);
  const [lx, lz] = f.toWorld(0, 10.95);
  const lintelMesh = new T.Mesh(new T.PlaneGeometry(4.9, 0.64), lintelMat);
  lintelMesh.position.set(cx + lx, y0 + 4.30, cz + lz);
  lintelMesh.rotation.y = f.angle;
  group.add(lintelMesh);
  extraSigns.push(lintelMesh);

  const model = b.finish('Kappa Delta (358 Northwestern Ave)');
  if (model) group.add(model);
}

function buildDeltaSigmaPhi(scene, world, material, group, extraSigns) {
  const cx = DS_CX, cz = DS_CZ;
  const ux = DS_UX, uz = DS_UZ; // NW -> SE
  const nx = DS_NX, nz = DS_NZ; // NE outward toward Northwestern Ave
  const y0 = world.ground(cx, cz) + 0.55; // Raised Tudor first floor sitting above embankment & sunken patio

  const b = landmarkBuilder(scene, { x: cx, y: y0, z: cz }, material);
  const f = makeFrame(b, cx, cz, ux, uz, nx, nz, 0, cx, cz);

  const tudorBrick = '#9b7757';
  const darkBrick = '#7f5e44';
  const buffApron = '#cabba0';
  const limestone = '#d2c8b4';
  const slateRoof = '#4b4038';
  const darkSash = '#2a2623';
  const woodDoor = '#4b3122';
  const cedar = '#ba8753';
  const cedarDark = '#98693c';
  const concrete = '#bcb7ad';

  // --- 1. MAIN 2.5-STORY TUDOR REVIVAL L-SHAPED HOUSE ---
  // Main front wing along Northwestern Ave (u = -15.8 .. +15.8, v = -10.2 .. 0.0, eaves y = 7.2)
  f.box(31.6, 9.2, 10.2, 0, 2.6, -5.1, tudorBrick, 1);
  // Left (SE) protruding gable wing (u = +8.8 .. +15.8, projects +0.7m NE)
  f.box(7.0, 9.4, 10.8, 12.3, 2.7, -4.8, tudorBrick, 1);
  // Right-of-center protruding tall gable wing (u = -10.2 .. -3.6, projects +0.55m NE)
  f.box(6.6, 9.4, 10.6, -6.9, 2.7, -4.9, tudorBrick, 1);
  // Rear SW L-wing (u = -15.8 .. -3.2, v = -25.4 .. -10.0)
  f.box(12.6, 9.0, 15.4, -9.5, 2.5, -17.7, tudorBrick, 1);

  // Steep dark-brown shingle roofs (matching kd_zoom_grid.jpg & pano_dsig_front.jpg)
  f.gable(10.6, 32.0, 4.7, 0, 7.2, -5.1, tudorBrick, slateRoof, 1, 2, true);
  // SE steep front gable
  f.gable(7.2, 11.2, 5.1, 12.3, 7.3, -4.8, tudorBrick, slateRoof, 1, 2, false);
  // Right-of-center tall steep main front gable
  f.gable(6.8, 11.0, 5.2, -6.9, 7.3, -4.9, tudorBrick, slateRoof, 1, 2, false);
  // Rear SW L-wing steep pitched roof + twin rear brick chimneys
  f.gable(12.8, 15.8, 4.5, -9.5, 7.1, -17.7, tudorBrick, slateRoof, 1, 2, false);
  f.box(1.1, 2.4, 1.1, -12.8, 10.8, -5.4, darkBrick, 1);
  f.box(1.25, 0.18, 1.25, -12.8, 12.05, -5.4, limestone, 3);
  f.box(1.0, 2.1, 1.0, 12.5, 10.4, -8.5, darkBrick, 1);

  // --- 2. CENTRAL 3 SIGNATURE LIMESTONE BLIND ARCHES & 3 BUFF-BRICK GABLED DORMERS ---
  for (let i = 0; i < 3; i++) {
    const u = 0.7 + i * 3.1;
    // Broad cream-limestone rounded arch surround framing narrow vertical window on 1st floor
    f.box(2.75, 0.34, 0.24, u, 3.65, 0.08, limestone, 3);
    f.box(0.40, 3.45, 0.22, u - 1.25, 1.95, 0.08, limestone, 3);
    f.box(0.40, 3.45, 0.22, u + 1.25, 1.95, 0.08, limestone, 3);
    // Narrow leaded Tudor window centered inside arch
    f.windowBay(u, 1.95, 0.04, 0.72, 1.72, darkSash, limestone, i === 1, false, 1);
    // 2nd-floor paired dark Tudor casement window
    f.windowBay(u, 5.55, 0.04, 1.38, 1.38, darkSash, limestone, i !== 0, false, 1);
    // Signature gabled roof dormer w/ pale cream-buff brick apron below dark triangular attic window!
    f.box(2.35, 1.35, 2.3, u, 7.95, -0.65, buffApron, 1);
    f.gable(2.50, 2.4, 1.45, u, 8.60, -0.65, darkSash, slateRoof, 0, 2, false);
    f.box(1.15, 0.78, 0.08, u, 9.10, 0.56, i === 1 ? '#e2b66b' : '#323f48', i === 1 ? 5 : 6);
  }

  // --- 3. PROJECTING BRICK GABLED CENTRAL ENTRY VESTIBULE ("341") ---
  f.box(3.5, 3.6, 1.85, -2.0, 1.8, 0.90, tudorBrick, 1);
  f.gable(3.7, 2.1, 2.35, -2.0, 3.6, 0.92, tudorBrick, slateRoof, 1, 2, false);
  // Dark mahogany paneled entry door + stone surround + warm entry light
  f.box(1.72, 2.65, 0.22, -2.0, 1.45, 1.82, limestone, 3);
  f.box(1.38, 2.42, 0.14, -2.0, 1.38, 1.88, woodDoor, 0);
  f.box(0.24, 0.28, 0.18, -2.0, 2.95, 1.90, '#f7d892', 5);

  // --- 4. LEFT (SE) GABLE WING WINDOWS + RIGHT-OF-CENTER GABLE + NW OPEN ARCHED LOGGIA ---
  // SE wing 2-story limestone-framed Tudor window stack w/ carved crest panel & attic window
  f.box(3.55, 5.95, 0.22, 12.3, 3.65, 0.62, limestone, 3);
  f.windowBay(12.3, 1.85, 0.68, 2.65, 1.95, darkSash, limestone, true, false, 1);
  f.box(2.8, 0.92, 0.14, 12.3, 3.65, 0.72, buffApron, 3); // Carved limestone spandrel crest
  f.windowBay(12.3, 5.45, 0.68, 2.65, 1.90, darkSash, limestone, true, false, 1);
  f.windowBay(12.3, 9.20, 0.62, 1.45, 1.22, darkSash, limestone, false, false, 1);
  // Right-of-center tall steep gable windows
  f.windowBay(-6.9, 2.05, 0.42, 2.45, 2.15, darkSash, limestone, true, false, 1);
  f.windowBay(-6.9, 5.45, 0.42, 2.35, 1.85, darkSash, limestone, false, false, 1);
  f.windowBay(-6.9, 8.95, 0.42, 1.25, 1.20, darkSash, limestone, false, false, 1);
  // Right (NW) Wing: 2 open limestone-arched ground-floor loggia bays + 2nd floor windows + dormer
  for (let i = 0; i < 2; i++) {
    const u = -11.5 - i * 2.75;
    // Deep recessed open loggia bay framed by limestone piers & arch header
    f.box(2.1, 2.75, 1.15, u, 1.45, -0.25, '#2b2420', 0);
    f.box(2.55, 0.34, 0.24, u, 3.05, 0.08, limestone, 3);
    f.box(0.36, 3.05, 0.24, u - 1.18, 1.55, 0.08, limestone, 3);
    f.box(0.36, 3.05, 0.24, u + 1.18, 1.55, 0.08, limestone, 3);
    f.windowBay(u, 5.55, 0.04, 1.15, 1.32, darkSash, limestone, i === 0, false, 1);
  }
  // Single dormer on NW loggia wing
  f.box(2.0, 1.15, 2.0, -12.9, 7.95, -0.65, buffApron, 1);
  f.gable(2.15, 2.1, 1.30, -12.9, 8.50, -0.65, darkSash, slateRoof, 0, 2, false);

  // Rear L-wing dormers & windows + stepped concrete rear courtyard & twin split stairs (kd_zoom_grid.jpg)
  for (let i = 0; i < 3; i++) {
    const rv = -13.0 - i * 4.0;
    const [rx, rz] = f.toWorld(-3.2, rv);
    const seYaw = f.angle + Math.PI * 0.5;
    b.box(1.35, 1.55, 0.12, rx, 2.15, rz, darkSash, 0, seYaw);
    b.box(1.20, 1.40, 0.06, rx + ux * 0.05, 2.15, rz + uz * 0.05, i === 1 ? '#e2b66b' : '#38464f', i === 1 ? 5 : 6, seYaw);
    b.box(1.35, 1.45, 0.12, rx, 5.35, rz, darkSash, 0, seYaw);
    b.box(1.20, 1.30, 0.06, rx + ux * 0.05, 5.35, rz + uz * 0.05, i === 0 ? '#e2b66b' : '#38464f', i === 0 ? 5 : 6, seYaw);
  }
  // Stepped concrete courtyard terrace inside the L-angle + twin split stairs down to parking lot
  f.box(12.5, 0.75, 3.6, 4.5, -0.45, -11.9, concrete, 4);
  for (let s = 0; s < 5; s++) {
    f.box(2.8, 0.18, 0.36, 1.2, -0.15 - s * 0.17, -13.9 - s * 0.34, concrete, 4);
    f.box(2.8, 0.18, 0.36, 7.6, -0.15 - s * 0.17, -13.9 - s * 0.34, concrete, 4);
  }

  // --- 5. FRONT TERRACE BRICK RETAINING WALL, ENTRY STAIRS, FLAGPOLE & "Δ Σ Φ" LETTERS ---
  // Full-width brick retaining wall w/ limestone coping from SE corner to entry stairs, and short stub north of stairs
  f.box(19.0, 1.28, 0.44, 7.1, 0.24, 2.85, tudorBrick, 1);
  f.box(19.2, 0.12, 0.54, 7.1, 0.92, 2.85, limestone, 3);
  f.box(2.8, 1.28, 0.44, -4.6, 0.24, 2.85, tudorBrick, 1);
  f.box(2.9, 0.12, 0.54, -4.6, 0.92, 2.85, limestone, 3);
  // Concrete front terrace deck between house and brick retaining wall
  f.box(22.5, 0.30, 2.8, 5.6, -0.02, 1.45, concrete, 4);

  // Two-flight concrete entry stairs climbing from Northwestern Ave sidewalk up the grassy slope (u = -2.0)
  for (let s = 0; s < 4; s++) {
    f.box(2.15, 0.18 + s * 0.15, 0.38, -2.0, -0.68 + s * 0.08, 6.75 - s * 0.36, concrete, 4);
  }
  f.box(2.15, 0.24, 1.15, -2.0, -0.32, 4.95, concrete, 4);
  for (let s = 0; s < 4; s++) {
    f.box(2.15, 0.22 + s * 0.14, 0.38, -2.0, -0.22 + s * 0.08, 4.15 - s * 0.36, concrete, 4);
  }

  // Tall white flagpole flying the American flag just north of front stairs (pano_dsig_front.jpg)
  f.cyl(0.055, 0.085, 9.6, -4.55, 4.25, 4.15, '#e8e5dd', 0, 8);
  f.cyl(0.11, 0.11, 0.16, -4.55, 9.10, 4.15, '#d5b059', 0, 8);
  f.box(1.45, 0.85, 0.04, -3.82, 8.45, 4.15, '#b63434', 0);
  f.box(0.62, 0.46, 0.05, -4.22, 8.64, 4.15, '#253f6e', 0);

  // 3D "Δ Σ Φ" stone/silver Greek letters mounted on SE brick retaining wall (pano_dsig_front.jpg)
  const wallLettersMat = makeCanvasMat(512, 144, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#c8c2b5';
    ctx.strokeStyle = '#5a4e42';
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 104px Georgia, serif';
    ctx.strokeText('Δ  Σ  Φ', w / 2, h / 2 + 4);
    ctx.fillText('Δ  Σ  Φ', w / 2, h / 2 + 4);
  }, 0.15);
  const wlMesh = f.addSignMesh(group, 4.4, 1.15, 12.2, 0.26, 3.12, wallLettersMat, 0);
  wlMesh.position.set(cx + f.toWorld(12.2, 3.12)[0], y0 + 0.26, cz + f.toWorld(12.2, 3.12)[1]);
  extraSigns.push(wlMesh);

  // --- 6. ICONIC 1-FLOOR-DOWN SUNKEN FRONT PATIO & CURVED CEDAR "Delta Sig" FENCE (u = -16.5 .. -5.2) ---
  // Sunken basement-level patio floor (-1.85m below main 1st floor = ~1.30m below sidewalk grade!)
  const patY = -1.82;
  f.box(12.2, 0.28, 6.6, -11.0, patY, 3.15, concrete, 4);
  // Concrete perimeter curb apron closing the NW outer skirt cleanly to grade
  f.box(0.45, 2.1, 6.4, -16.85, -0.82, 3.10, darkBrick, 1);
  // Retaining wall separating main terrace from sunken patio + descending brick/concrete steps (u = -5.6)
  f.box(0.42, 1.95, 5.4, -5.25, -0.82, 2.75, darkBrick, 1);
  f.box(0.52, 0.12, 5.5, -5.25, 0.18, 2.75, limestone, 3);
  for (let s = 0; s < 6; s++) {
    f.box(1.35, 0.22, 0.38, -5.95, -0.25 - s * 0.24, 1.15 + s * 0.34, concrete, 4);
  }
  // Black wrought-iron guard railing overlooking the sunken patio from the upper front walk
  f.box(0.05, 0.88, 3.6, -5.25, 0.62, 1.9, '#24282c', 0);
  // Lower-level basement patio doorway & windows glowing warmly out onto the sunken patio at night!
  f.box(1.55, 2.15, 0.16, -9.2, patY + 1.15, 0.08, darkSash, 0);
  f.box(1.32, 1.95, 0.08, -9.2, patY + 1.15, 0.14, '#e5b86c', 5);
  f.box(1.85, 1.25, 0.12, -13.2, patY + 1.40, 0.08, darkSash, 0);
  f.box(1.68, 1.08, 0.06, -13.2, patY + 1.40, 0.13, '#e5b86c', 5);

  // Outdoor sunken patio furniture (2 wooden picnic tables + bench seating inside the sunken courtyard)
  for (const [tu, tv] of [[-8.6, 3.1], [-12.6, 3.3]]) {
    f.box(1.95, 0.09, 0.82, tu, patY + 0.84, tv, '#7e5a3d', 0);
    f.box(1.95, 0.07, 0.28, tu, patY + 0.48, tv - 0.62, '#7e5a3d', 0);
    f.box(1.95, 0.07, 0.28, tu, patY + 0.48, tv + 0.62, '#7e5a3d', 0);
    for (const s of [-0.75, 0.75]) {
      f.box(0.10, 0.72, 1.35, tu + s, patY + 0.42, tv, '#303438', 0);
    }
  }
  // Curved warm-cedar privacy fence wrapping the NW front sunken patio (matching pano_dsig_patio.jpg)
  const fencePts = [
    [-5.4, 2.85], [-5.5, 4.95], [-7.4, 5.55], [-10.0, 5.95],
    [-12.8, 6.18], [-15.2, 5.90], [-16.6, 5.20], [-16.7, 0.20],
  ];
  for (let i = 0; i < fencePts.length - 1; i++) {
    const [u0, v0] = fencePts[i], [u1, v1] = fencePts[i + 1];
    const du = u1 - u0, dv = v1 - v0;
    const len = Math.hypot(du, dv);
    const mu = (u0 + u1) * 0.5, mv = (v0 + v1) * 0.5;
    const fyaw = Math.atan2(-dv, du);
    // Vertical cedar boards + top cap + darker wood posts
    f.box(len + 0.06, 2.25, 0.14, mu, patY + 1.65, mv, cedar, 0, fyaw);
    f.box(len + 0.08, 0.09, 0.18, mu, patY + 2.78, mv, cedarDark, 0, fyaw);
    f.box(0.16, 2.38, 0.16, u0, patY + 1.68, v0, cedarDark, 0, fyaw);
  }

  // Signature emerald-green "Delta Sig" painted script flush & proud on the front curved cedar panel (no post clipping!)
  const fenceSignMat = makeCanvasMat(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#1f7a46';
    ctx.strokeStyle = '#0f3f23';
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic bold 96px Georgia, serif';
    ctx.strokeText('Delta Sig', w / 2, h / 2 + 4);
    ctx.fillText('Delta Sig', w / 2, h / 2 + 4);
  }, 0.15);
  const [fsx, fsz] = f.toWorld(-11.40, 6.24);
  const fsMesh = new T.Mesh(new T.PlaneGeometry(3.45, 1.12), fenceSignMat);
  fsMesh.position.set(cx + fsx, y0 + patY + 1.88, cz + fsz);
  fsMesh.rotation.y = f.angle + 0.082;
  group.add(fsMesh);
  extraSigns.push(fsMesh);

  const model = b.finish('Delta Sigma Phi (341 Northwestern Ave)');
  if (model) group.add(model);

  // Warm dusk festoon string lights strung over DSig's sunken front patio (1 tiny merged bulb mesh)
  const bulbParts = [];
  const spans = [
    [[-14.2, 0.4, 1.4], [-13.8, 5.9, 1.2]],
    [[-11.2, 0.4, 1.4], [-10.2, 5.8, 1.2]],
    [[-7.8,  0.4, 1.4], [-6.4,  5.1, 1.2]],
  ];
  for (const [a, cPt] of spans) {
    for (let k = 1; k <= 5; k++) {
      const t = k / 6;
      const u = a[0] + (cPt[0] - a[0]) * t;
      const v = a[1] + (cPt[1] - a[1]) * t;
      const h = a[2] + (cPt[2] - a[2]) * t - Math.sin(t * Math.PI) * 0.32;
      const [bx, bz] = f.toWorld(u, v);
      const g = new T.OctahedronGeometry(0.065, 0).translate(cx + bx, y0 + h, cz + bz);
      bulbParts.push(g);
    }
  }
  const bulbGeo = mergeGeometries(bulbParts);
  for (const p of bulbParts) p.dispose();
  const bulbMat = new T.MeshBasicMaterial({ color: '#ffd98e' });
  const bulbMesh = new T.Mesh(bulbGeo, bulbMat);
  bulbMesh.visible = false;
  group.add(bulbMesh);
  return { bulbMesh, bulbMat };
}

export function buildNwChapters(scene, world, material) {
  const group = new T.Group();
  group.name = 'Northwestern Ave Greek Chapters (Kappa Delta & Delta Sigma Phi)';
  const extraSigns = [];

  buildKappaDelta(scene, world, material, group, extraSigns);
  const { bulbMesh, bulbMat } = buildDeltaSigmaPhi(scene, world, material, group, extraSigns);

  scene.add(group);

  // Midpoint between Kappa Delta (387, 145) & Delta Sigma Phi (375, 203)
  // Culling: 185m Low / 245m Med / 295m High -> +0 tris / +0 calls at Engineering Fountain (418m),
  // Bell Tower (404m), and Purdue Memorial Union (335m) on ALL tiers!
  const anchorX = 381.0, anchorZ = 174.0;
  return function updateNwChapters(camera, tier = 1, hour = 13) {
    const pos = camera?.position || camera;
    if (!pos) return;
    const dx = pos.x - anchorX;
    const dz = pos.z - anchorZ;
    const maxDist = tier === 0 ? 185 : tier === 1 ? 245 : 295;
    const inRange = dx * dx + dz * dz < maxDist * maxDist;
    group.visible = inRange;
    if (!inRange) return;
    const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
    const dusk = h >= 17.5 || h < 6.5;
    bulbMesh.visible = dusk;
    if (dusk) {
      const k = h >= 19.0 || h < 5.5 ? 1.0 : 0.78;
      bulbMat.color.setRGB(1.0 * k, 0.85 * k, 0.56 * k);
    }
  };
}
