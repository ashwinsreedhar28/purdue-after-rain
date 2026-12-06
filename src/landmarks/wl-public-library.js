import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const WLPL_ID = 71497515;
export const WLPL_ENTRY_DROP = -2.45; // Full lower-level drop down exterior entrance stairs

// Exact south wall line of West Lafayette Public Library (OSM 71497515):
// SW corner (504.4, 404.3) -> SE corner (570.4, 406.0)
export function wlplSouthWallZ(x) {
  return 404.3 + ((x - 504.4) / 66.0) * 1.7;
}

// Exact 5m terrain-grid cutout bounds underneath WLPL's sunken Columbia St stairwell & lower entry court.
// 5m grid lines near WLPL: X = ..., 517.2, 522.2, 527.2, ..., 547.2, 552.2; Z = ..., 400.6, 405.6, 410.6.
export function isInWlplPit(cx, cz) {
  return cx > 522.2 && cx < 547.2 && cz > 400.6 && cz < 410.6;
}

// Suppress the flat 53.8m OSM footway ribbon along WLPL's Columbia St frontage (x: 501.8..555.6, z: 405.7..408.4)
// so it never floats across the sunken stairwell or z-fights with our custom seating terrace + upper sidewalk.
export function isWlplPitSurface(x, z) {
  return x >= 501.0 && x <= 556.0 && z >= 404.2 && z <= 409.5;
}

// Prune random procedural trees/bushes inside the WLPL seating plaza & sunken stairwell
export function isWlplTreeExclusion(x, z) {
  return x >= 497.5 && x <= 556.5 && z >= 371.0 && z <= 410.5;
}

// Walkable ground elevation offset integrated into world.ground(x, z):
// - 0 on surrounding Columbia St / Northwestern Ave sidewalks and SW corner seating terrace
// - Smooth linear descent down the West entrance stairs (x: 524.5 -> 531.5, 0 -> -2.45m)
// - Flat -2.45m lower-level entry plaza in front of the main glazed library doors (x: 531.5 -> 539.5)
// - Smooth linear ascent up the East return stairs (x: 539.5 -> 544.5, -2.45m -> 0)
export function wlplPitOffset(x, z) {
  if (x < 524.5 || x > 544.5) return 0;
  const zN = wlplSouthWallZ(x) - 0.25;
  if (z < zN || z > 408.55) return 0;
  if (x < 531.5) {
    const t = Math.max(0, Math.min(1, (x - 524.5) / 7.0));
    return WLPL_ENTRY_DROP * t;
  }
  if (x <= 539.5) {
    return WLPL_ENTRY_DROP;
  }
  const t = Math.max(0, Math.min(1, (544.5 - x) / 5.0));
  return WLPL_ENTRY_DROP * t;
}

// Palette matching WLPL (208 W Columbia St — warm brick, Indiana limestone, dark anodized bronze, warm cedar)
const brick = '#8b5e4f';
const brickDark = '#734c3f';
const limestone = '#c6bfb0';
const limestoneCap = '#d2cbbd';
const concrete = '#a8a49c';
const concreteDark = '#8d8981';
const paverWarm = '#b5ada0';
const paverAccent = '#9a9387';
const bronze = '#262422';
const steelDark = '#30343a';
const chrome = '#cdd3da';
const cedar = '#9d6b3e';
const cedarDark = '#7d522c';
const glassGlow = '#e5b874';
const glassDoor = '#3a4e5b';
const lobbyDark = '#23201e';
const sconceWarm = '#ffcf7a';
const bookBlue = '#265382';
const mulch = '#3c3027';
const foliage = ['#3e5c39', '#4a6b41', '#57784b'];
const bark = '#4a3a2f';
const bookColors = ['#8c322c', '#2d537a', '#3a6646', '#c69943', '#6b456d', '#b86238'];

function makeSignTexture(title, subtitle, width = 1024, height = 160) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#201e1c';
  ctx.fillRect(0, 0, width, height);
  // Subtle Old Gold / warm brass accent rule
  ctx.fillStyle = '#cfb991';
  ctx.fillRect(18, 12, width - 36, 4);
  ctx.fillRect(18, height - 16, width - 36, 4);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5efe2';
  ctx.font = subtitle ? '700 42px "Georgia", "Times New Roman", serif' : '700 44px "Georgia", "Times New Roman", serif';
  ctx.fillText(title, width / 2, subtitle ? height * 0.40 : height * 0.52);
  if (subtitle) {
    ctx.fillStyle = '#d4c39e';
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, width / 2, height * 0.74);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildWlPublicLibrary(scene, world, finishMaterial) {
  if (!world?.buildings?.some(b => b.id === WLPL_ID)) return () => {};

  const b = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, finishMaterial);
  const group = new T.Group();
  const disposables = [];

  // Reference upper terrain elevation (excluding our own sunken stairwell offset)
  const baseAt = (x, z) => world.ground(x, z) - wlplPitOffset(x, z);
  const upperY = (x, z) => baseAt(x, z) + 0.20;
  const pitY = (x, z) => baseAt(x, z) + 0.20 + WLPL_ENTRY_DROP;

  // Shared helper geometries (disposed before finish)
  const cylGeo = new T.CylinderGeometry(1, 1, 1, 8);
  const leafGeo = new T.OctahedronGeometry(1, 0);

  // Wrapper matching (x, y, z, w, h, d, color, finish, yaw) -> landmarkBuilder.box(w, h, d, x, y, z, color, finish, yaw)
  function bx(x, y, z, w, h, d, color, finish = 0, yaw = 0) {
    b.box(w, h, d, x, y, z, color, finish, yaw);
  }

  function quad(a, c1, c2, d, color, finish = 0) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute([
      a[0], a[1], a[2],
      c1[0], c1[1], c1[2],
      c2[0], c2[1], c2[2],
      a[0], a[1], a[2],
      c2[0], c2[1], c2[2],
      d[0], d[1], d[2],
    ], 3));
    geo.computeVertexNormals();
    b.add(geo, color, finish);
  }

  function slopedSurface(x0, x1, z0, z1, yFn, color, finish = 4) {
    quad(
      [x0, yFn(x0, z0), z0],
      [x0, yFn(x0, z1), z1],
      [x1, yFn(x1, z1), z1],
      [x1, yFn(x1, z0), z0],
      color, finish
    );
  }

  // Watertight sloped collar with selective outer vertical skirts (bitmask: 1=N, 2=S, 4=W, 8=E)
  function terrainCollar(x0, x1, z0, z1, yOff, color, finish = 4, skirtMask = 15, skirtDepth = 0.80) {
    const topFn = (x, z) => baseAt(x, z) + yOff;
    slopedSurface(x0, x1, z0, z1, topFn, color, finish);
    const y00 = topFn(x0, z0), y10 = topFn(x1, z0), y11 = topFn(x1, z1), y01 = topFn(x0, z1);
    const d00 = y00 - skirtDepth, d10 = y10 - skirtDepth, d11 = y11 - skirtDepth, d01 = y01 - skirtDepth;
    if (skirtMask & 1) quad([x0, y00, z0], [x1, y10, z0], [x1, d10, z0], [x0, d00, z0], color, finish);
    if (skirtMask & 2) quad([x1, y11, z1], [x0, y01, z1], [x0, d01, z1], [x1, d11, z1], color, finish);
    if (skirtMask & 4) quad([x0, y01, z1], [x0, y00, z0], [x0, d00, z0], [x0, d01, z1], color, finish);
    if (skirtMask & 8) quad([x1, y10, z0], [x1, y11, z1], [x1, d11, z1], [x1, d10, z0], color, finish);
  }

  function barX(x0, x1, y0, y1, z, halfH, halfD, color) {
    const p00 = [x0, y0 - halfH, z - halfD], p01 = [x0, y0 + halfH, z - halfD];
    const p02 = [x0, y0 + halfH, z + halfD], p03 = [x0, y0 - halfH, z + halfD];
    const p10 = [x1, y1 - halfH, z - halfD], p11 = [x1, y1 + halfH, z - halfD];
    const p12 = [x1, y1 + halfH, z + halfD], p13 = [x1, y1 - halfH, z + halfD];
    quad(p01, p02, p12, p11, color, 0);
    quad(p02, p03, p13, p12, color, 0);
    quad(p00, p01, p11, p10, color, 0);
  }

  function post(x, yBot, yTop, z, half = 0.025, color = bronze) {
    const a0 = [x - half, yBot, z - half], a1 = [x + half, yBot, z - half];
    const a2 = [x + half, yBot, z + half], a3 = [x - half, yBot, z + half];
    const b0 = [x - half, yTop, z - half], b1 = [x + half, yTop, z - half];
    const b2 = [x + half, yTop, z + half], b3 = [x - half, yTop, z + half];
    quad(a3, a2, b2, b3, color, 0);
    quad(a1, a0, b0, b1, color, 0);
    quad(a2, a1, b1, b2, color, 0);
    quad(a0, a3, b3, b0, color, 0);
  }

  function railX(x0, x1, z, yBase0, yBase1, numRails = 3, postStep = 2.4) {
    const spanX = x1 - x0;
    const spanY = yBase1 - yBase0;
    const heights = numRails === 2 ? [0.48, 0.94] : [0.34, 0.66, 0.98];
    for (let r = 0; r < heights.length; r++) {
      const h = heights[r];
      const half = r === heights.length - 1 ? 0.026 : 0.015;
      barX(x0, x1, yBase0 + h, yBase1 + h, z, half, half, bronze);
    }
    const segs = Math.max(1, Math.round(spanX / postStep));
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      post(x0 + spanX * t, yBase0 + spanY * t, yBase0 + spanY * t + 1.00, z, 0.024);
    }
  }

  function addSignMesh(title, subtitle, x, y, z, w, h, rotY = 0) {
    const tex = makeSignTexture(title, subtitle);
    if (!tex) return;
    disposables.push(tex);
    const mat = new T.MeshLambertMaterial({ map: tex, emissive: new T.Color('#fff1d6'), emissiveMap: tex, emissiveIntensity: 0.42 });
    const geo = new T.PlaneGeometry(w, h);
    disposables.push(mat, geo);
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  }

  // =========================================================================
  // 1. WATERTIGHT TERRAIN CUTOUT COLLARS & CONTINUOUS UPPER COLUMBIA ST SIDEWALK
  // Cutout is [522.2..547.2] x [400.6..410.6]; stairwell opening is [524.5..544.5] x [zWall..408.65]
  // =========================================================================
  // North seal hidden beneath the library building footprint
  terrainCollar(522.0, 547.4, 400.4, 405.5, 0.16, concreteDark, 4, 1 | 4 | 8, 0.85);
  // South continuous upper Columbia St concrete sidewalk (z: 408.65..410.80) flush with street curb
  terrainCollar(522.0, 547.4, 408.65, 410.80, 0.18, concrete, 4, 2 | 4 | 8, 0.85);
  // West cap between cutout edge (522.2) and west stair top (524.5)
  terrainCollar(522.0, 524.6, 404.6, 408.75, 0.20, paverWarm, 4, 4, 0.85);
  // East cap between east stair top (544.5) and cutout edge (547.2) + connector to OSM footway at 556.0
  terrainCollar(544.4, 556.2, 405.2, 410.2, 0.18, concrete, 4, 2 | 8, 0.70);

  // =========================================================================
  // 2. SUNKEN LOWER-LEVEL ENTRANCE COURT & DESCENDING STAIRS (x: 524.5..544.5)
  // =========================================================================
  const pitFloorY = pitY(535.5, 406.8);
  const upperRefY = upperY(535.5, 406.8);

  // Lower-level flat stone entry court (x: 531.3..539.7, z: zWall..408.70)
  bx(535.5, pitFloorY - 0.12, 406.75, 8.6, 0.24, 3.9, paverWarm, 4);
  // Subtle recessed dark-steel linear trench drain strip in front of lower doors
  bx(535.5, pitFloorY + 0.008, 405.85, 6.2, 0.02, 0.18, steelDark, 0);

  // West Descending Staircase (x: 524.5 -> 531.5, 14 steps down from upperY to pitFloorY!)
  const wSteps = 14;
  const wStart = 524.5, wEnd = 531.5;
  const wRun = (wEnd - wStart) / wSteps; // 0.50m
  const yTopW = upperY(wStart, 406.6);
  const yBotW = pitFloorY;
  for (let i = 0; i < wSteps; i++) {
    const sx0 = wStart + i * wRun;
    const sxC = sx0 + wRun * 0.5;
    const syTop = yTopW + ((yBotW - yTopW) * (i + 1)) / wSteps;
    const stepH = Math.max(0.24, syTop - (yBotW - 0.35));
    const zN = wlplSouthWallZ(sxC) - 0.08;
    const zS = 408.62;
    const zC = (zN + zS) * 0.5;
    const zW = zS - zN;
    bx(sxC, syTop - stepH * 0.5, zC, wRun + 0.03, stepH, zW, concrete, 4);
    // Dark anti-slip nosing along outer descending edge (+X edge of each tread)
    bx(sx0 + wRun - 0.03, syTop + 0.008, zC, 0.06, 0.018, zW - 0.04, steelDark, 0);
  }
  // Sloped handrails on both sides of the West descending stairs
  railX(wStart + 0.05, wEnd - 0.05, 408.35, yTopW, yBotW, 2, 2.3);
  railX(wStart + 0.15, wEnd - 0.15, wlplSouthWallZ(528.0) + 0.24, yTopW, yBotW, 2, 2.3);

  // East Ascending Staircase (x: 539.5 -> 544.5, 10 steps up from pitFloorY back to Columbia St grade!)
  const eSteps = 10;
  const eStart = 539.5, eEnd = 544.5;
  const eRun = (eEnd - eStart) / eSteps; // 0.50m
  const yBotE = pitFloorY;
  const yTopE = upperY(eEnd, 406.8);
  for (let i = 0; i < eSteps; i++) {
    const sx0 = eStart + i * eRun;
    const sxC = sx0 + eRun * 0.5;
    const syTop = yBotE + ((yTopE - yBotE) * (i + 1)) / eSteps;
    const stepH = Math.max(0.24, syTop - (yBotE - 0.35));
    const zN = wlplSouthWallZ(sxC) - 0.08;
    const zS = 408.62;
    const zC = (zN + zS) * 0.5;
    const zW = zS - zN;
    bx(sxC, syTop - stepH * 0.5, zC, eRun + 0.03, stepH, zW, concrete, 4);
    // Dark anti-slip nosing along inner descending edge (-X edge of each east tread)
    bx(sx0 + 0.03, syTop + 0.008, zC, 0.06, 0.018, zW - 0.04, steelDark, 0);
  }
  railX(eStart + 0.05, eEnd - 0.05, 408.35, yBotE, yTopE, 2, 2.4);
  railX(eStart + 0.15, eEnd - 0.15, wlplSouthWallZ(542.0) + 0.24, yBotE, yTopE, 2, 2.4);

  // South Retaining Parapet Wall & Overlook Guardrail (z = 408.65, x: 524.3..544.7)
  const retBot = pitFloorY - 0.35;
  const retTop = upperRefY + 0.32;
  const retH = retTop - retBot;
  bx(534.5, retBot + retH * 0.5, 408.65, 20.5, retH, 0.38, brickDark, 1);
  // Indiana limestone coping cap along the full 20.5m retaining wall
  bx(534.5, retTop + 0.05, 408.65, 20.66, 0.10, 0.46, limestoneCap, 3);
  // Sleek 3-rail dark bronze safety guardrail along the south overlook parapet
  railX(524.4, 544.6, 408.65, retTop + 0.08, retTop + 0.08, 3, 2.5);
  // End cheek masonry pilasters flanking the top of both stair entrances
  for (const px of [524.45, 544.55]) {
    bx(px, retBot + (retTop + 0.55 - retBot) * 0.5, 408.65, 0.52, retTop + 0.55 - retBot, 0.52, brick, 1);
    bx(px, retTop + 0.60, 408.65, 0.60, 0.10, 0.60, limestoneCap, 3);
  }
  // Warm low stair-overlook lights mounted along the inner retaining wall face
  for (const lx of [526.8, 529.8, 533.5, 537.5, 541.8]) {
    const ly = lx < 531.5 ? yTopW + ((yBotW - yTopW) * (lx - wStart)) / 7.0 + 0.65
      : lx > 539.5 ? yBotE + ((yTopE - yBotE) * (lx - eStart)) / 5.0 + 0.65
      : pitFloorY + 0.72;
    bx(lx, ly, 408.43, 0.24, 0.10, 0.06, bronze, 0);
    bx(lx, ly - 0.02, 408.41, 0.18, 0.05, 0.04, sconceWarm, 5);
  }

  // =========================================================================
  // 3. LOWER-LEVEL MAIN GLAZED LIBRARY ENTRANCE VESTIBULE (x: 531.5..539.5)
  // =========================================================================
  const doorCenterX = 535.5;
  const doorWallZ = wlplSouthWallZ(doorCenterX); // ~405.10
  // Solid brick & limestone lower foundation apron spanning the entire sunken wall (zero gap below procedural facade)
  const foundBot = pitFloorY - 0.35;
  const foundTop = upperRefY + 0.30;
  const foundH = foundTop - foundBot;
  bx(534.5, foundBot + foundH * 0.5, doorWallZ - 0.02, 20.6, foundH, 0.34, brick, 1);
  // Crisp Indiana limestone water-table trim band at street level across the sunken wall
  bx(534.5, upperRefY + 0.16, doorWallZ + 0.12, 20.6, 0.22, 0.24, limestone, 3);

  // Recessed warm-lit lower library entrance surround (x: 531.8..539.2, y: pitFloorY..pitFloorY+3.05)
  const vestW = 7.2, vestH = 3.05;
  bx(doorCenterX, pitFloorY + vestH * 0.5, doorWallZ + 0.14, vestW, vestH, 0.22, bronze, 0);
  // Warm illuminated interior library lobby backdrop
  bx(doorCenterX, pitFloorY + 1.48, doorWallZ + 0.22, vestW - 0.32, 2.74, 0.08, glassGlow, 5);
  // Interior wooden library bookshelves + colorful books visible through the warm lower lobby glass!
  for (let s = 0; s < 3; s++) {
    const sx = doorCenterX - 2.3 + s * 2.3;
    bx(sx, pitFloorY + 1.15, doorWallZ + 0.24, 1.35, 1.85, 0.04, cedarDark, 0);
    for (let row = 0; row < 4; row++) {
      const ry = pitFloorY + 0.50 + row * 0.42;
      bx(sx, ry - 0.06, doorWallZ + 0.26, 1.28, 0.04, 0.05, cedar, 0);
      for (let k = 0; k < 5; k++) {
        bx(sx - 0.48 + k * 0.24, ry + 0.07, doorWallZ + 0.26, 0.16, 0.22, 0.04, bookColors[(s * 5 + row * 3 + k) % bookColors.length], 0);
      }
    }
  }
  // Commercial bronze aluminum glazing mullions & automatic double sliding entry doors
  const mullXs = [doorCenterX - 3.44, doorCenterX - 2.25, doorCenterX - 1.15, doorCenterX, doorCenterX + 1.15, doorCenterX + 2.25, doorCenterX + 3.44];
  for (const mx of mullXs) {
    bx(mx, pitFloorY + 1.48, doorWallZ + 0.28, 0.08, 2.78, 0.10, bronze, 0);
  }
  // Transom crossbar + bottom kickplate
  bx(doorCenterX, pitFloorY + 2.28, doorWallZ + 0.28, vestW - 0.16, 0.08, 0.10, bronze, 0);
  bx(doorCenterX, pitFloorY + 0.12, doorWallZ + 0.28, vestW - 0.16, 0.22, 0.10, bronze, 0);
  // Brushed stainless vertical pull bars on center double glass doors
  bx(doorCenterX - 0.12, pitFloorY + 1.12, doorWallZ + 0.34, 0.04, 0.58, 0.04, chrome, 0);
  bx(doorCenterX + 0.12, pitFloorY + 1.12, doorWallZ + 0.34, 0.04, 0.58, 0.04, chrome, 0);
  // Dark walk-off entry mat flush on lower paver floor
  bx(doorCenterX, pitFloorY + 0.015, doorWallZ + 0.78, 2.8, 0.025, 1.05, lobbyDark, 0);

  // Cantilevered Dark-Steel Lower Entrance Canopy (just above lower transom, with warm soffit downlights!)
  const canopyY = pitFloorY + 2.96;
  bx(doorCenterX, canopyY, doorWallZ + 1.05, 7.6, 0.22, 1.95, bronze, 0);
  bx(doorCenterX, canopyY - 0.09, doorWallZ + 1.02, 7.3, 0.05, 1.75, '#46413b', 0);
  for (const dx of [-2.4, -0.8, 0.8, 2.4]) {
    bx(doorCenterX + dx, canopyY - 0.12, doorWallZ + 1.05, 0.32, 0.03, 0.22, sconceWarm, 5);
  }
  // Illuminated library sign flush on the lower canopy fascia
  addSignMesh('WEST LAFAYETTE PUBLIC LIBRARY', 'MAIN ENTRANCE · LOWER LEVEL', doorCenterX, canopyY + 0.02, doorWallZ + 2.04, 4.8, 0.48, 0);

  // Upper Street-Level Facade Sign right above the sunken stairwell (highly visible from Northwestern & Columbia!)
  bx(doorCenterX, upperRefY + 4.35, doorWallZ + 0.22, 9.2, 1.18, 0.16, bronze, 0);
  addSignMesh('WEST LAFAYETTE PUBLIC LIBRARY', '208 W COLUMBIA ST', doorCenterX, upperRefY + 4.35, doorWallZ + 0.32, 8.9, 1.06, 0);

  // Blue Steel Library Book-Return Drop Box right beside the top of the West stairs
  const dropX = 523.35, dropZ = 405.55;
  const dropY = upperY(dropX, dropZ);
  bx(dropX, dropY + 0.62, dropZ, 0.72, 1.24, 0.68, bookBlue, 0);
  bx(dropX, dropY + 1.28, dropZ, 0.78, 0.08, 0.74, '#1b3e63', 0);
  bx(dropX, dropY + 0.96, dropZ + 0.36, 0.44, 0.14, 0.06, chrome, 0);
  bx(dropX, dropY + 0.58, dropZ + 0.35, 0.48, 0.24, 0.02, '#eef3f8', 0);

  // =========================================================================
  // 4. SW CORNER & NORTHWESTERN / COLUMBIA OUTDOOR SEATING PLAZA
  // Covers the exact SW corner terrace shown in the screenshot (x: 498.6..524.5, z: 374..409.5)
  // =========================================================================
  // South / Columbia St corner outdoor seating paver apron (x: 499.0..524.5, z: 404.3..409.5)
  terrainCollar(499.0, 524.5, 404.3, 409.5, 0.20, paverWarm, 4, 2 | 4, 0.55);
  // Subtle darker architectural border inlay strip along the Columbia St seating edge
  slopedSurface(499.2, 524.3, 408.85, 409.35, (x, z) => baseAt(x, z) + 0.212, paverAccent, 4);
  // West / Northwestern Ave outdoor seating paver apron (x: 498.5..504.5, z: 374.0..404.4)
  terrainCollar(498.5, 504.5, 374.0, 404.4, 0.20, paverWarm, 4, 1 | 4, 0.55);
  slopedSurface(498.7, 499.2, 374.2, 404.3, (x, z) => baseAt(x, z) + 0.212, paverAccent, 4);

  // SW Corner Identity Plaque facing the Northwestern Ave & Columbia St intersection!
  const cSignY = upperY(508.8, 404.4) + 3.75;
  bx(508.8, cSignY, wlplSouthWallZ(508.8) + 0.16, 6.4, 0.88, 0.14, bronze, 0);
  addSignMesh('WEST LAFAYETTE PUBLIC LIBRARY', null, 508.8, cSignY, wlplSouthWallZ(508.8) + 0.25, 6.15, 0.76, 0);

  // Helper: Contemporary outdoor café/reading table + matching slatted wood & steel chairs + study props
  function addPatioTable(cx, cz, chairCount = 3, propKind = 0) {
    const gy = upperY(cx, cz);
    // Weighted dark-steel base + pedestal post
    b.add(cylGeo.clone().scale(0.30, 0.04, 0.30).translate(cx, gy + 0.02, cz), steelDark, 0);
    b.add(cylGeo.clone().scale(0.045, 0.72, 0.045).translate(cx, gy + 0.38, cz), steelDark, 0);
    // Round warm cedar tabletop with dark-steel rim
    b.add(cylGeo.clone().scale(0.56, 0.045, 0.56).translate(cx, gy + 0.75, cz), steelDark, 0);
    b.add(cylGeo.clone().scale(0.52, 0.052, 0.52).translate(cx, gy + 0.76, cz), cedar, 0);

    // Matching outdoor chairs spaced cleanly around the table
    for (let k = 0; k < chairCount; k++) {
      const ang = (k / chairCount) * Math.PI * 2 + 0.45;
      const dist = 0.82;
      const chX = cx + Math.cos(ang) * dist;
      const chZ = cz + Math.sin(ang) * dist;
      const facing = Math.atan2(cx - chX, cz - chZ);
      const cosF = Math.cos(facing), sinF = Math.sin(facing);
      // 4 slim dark-steel legs
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
        const wx = chX + lx * cosF + lz * sinF;
        const wz = chZ - lx * sinF + lz * cosF;
        bx(wx, gy + 0.23, wz, 0.032, 0.46, 0.032, steelDark, 0);
      }
      // Seat pan (warm wood slats)
      bx(chX, gy + 0.46, chZ, 0.42, 0.045, 0.42, cedar, 0, facing);
      // Backrest (tilted slightly behind seat)
      const bxPos = chX - sinF * 0.20;
      const bzPos = chZ - cosF * 0.20;
      bx(bxPos, gy + 0.72, bzPos, 0.42, 0.34, 0.045, cedarDark, 0, facing);
      // Side backrest uprights
      for (const lx of [-0.18, 0.18]) {
        const ux = chX + lx * cosF - sinF * 0.20;
        const uz = chZ - lx * sinF - cosF * 0.20;
        bx(ux, gy + 0.66, uz, 0.032, 0.44, 0.032, steelDark, 0);
      }
    }

    // Subtle lived-in library study props on tabletop (books, coffee cup, laptop)
    const ty = gy + 0.79;
    if (propKind === 0) {
      // Open book + ceramic coffee cup
      bx(cx - 0.12, ty + 0.02, cz + 0.05, 0.28, 0.035, 0.20, '#eee9dc', 0, 0.3);
      b.add(cylGeo.clone().scale(0.042, 0.10, 0.042).translate(cx + 0.18, ty + 0.05, cz - 0.10), '#d9d3c7', 0);
    } else if (propKind === 1) {
      // Open silver laptop + coffee tumbler
      bx(cx - 0.08, ty + 0.012, cz + 0.02, 0.32, 0.02, 0.22, chrome, 0, -0.4);
      bx(cx - 0.14, ty + 0.11, cz - 0.06, 0.32, 0.20, 0.02, '#4a5562', 0, -0.4);
      b.add(cylGeo.clone().scale(0.04, 0.13, 0.04).translate(cx + 0.20, ty + 0.065, cz + 0.12), '#b84237', 0);
    } else {
      // Stack of 2 colorful library books
      bx(cx + 0.04, ty + 0.022, cz - 0.04, 0.24, 0.042, 0.18, bookBlue, 0, 0.2);
      bx(cx + 0.02, ty + 0.062, cz - 0.03, 0.22, 0.036, 0.16, '#9c3a2d', 0, 0.55);
    }
  }

  // Helper: Contemporary timber-slat & dark-steel plaza bench
  function addBench(cx, cz, rotY = 0) {
    const gy = upperY(cx, cz);
    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    // Seat slats
    bx(cx, gy + 0.44, cz, 1.85, 0.07, 0.52, cedar, 0, rotY);
    // Backrest
    bx(cx - sinR * 0.23, gy + 0.74, cz - cosR * 0.23, 1.85, 0.34, 0.06, cedarDark, 0, rotY);
    // Dark-steel frame legs & armrests
    for (const lx of [-0.78, 0, 0.78]) {
      const wx = cx + lx * cosR;
      const wz = cz - lx * sinR;
      bx(wx, gy + 0.22, wz, 0.06, 0.44, 0.48, steelDark, 0, rotY);
    }
    for (const lx of [-0.88, 0.88]) {
      const wx = cx + lx * cosR;
      const wz = cz - lx * sinR;
      bx(wx, gy + 0.58, wz, 0.05, 0.22, 0.46, steelDark, 0, rotY);
    }
  }

  // Helper: Raised Indiana-limestone & brick plaza planter with shrubs + optional small ornamental tree
  function addPlanter(cx, cz, w, d, withTree = false) {
    const gy = upperY(cx, cz);
    bx(cx, gy + 0.28, cz, w, 0.56, d, brick, 1);
    bx(cx, gy + 0.59, cz, w + 0.12, 0.08, d + 0.12, limestoneCap, 3);
    bx(cx, gy + 0.54, cz, w - 0.22, 0.08, d - 0.22, mulch, 0);
    // Layered evergreen ornamental shrubs
    const count = Math.max(2, Math.round(Math.max(w, d) / 0.85));
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const sx = cx + (w >= d ? t * (w - 0.75) : 0);
      const sz = cz + (d > w ? t * (d - 0.75) : 0);
      b.add(leafGeo.clone().scale(0.46, 0.34, 0.46).rotateY(i * 0.9).translate(sx, gy + 0.76, sz), foliage[i % foliage.length], 0);
    }
    if (withTree) {
      // Compact multi-stem ornamental serviceberry / redbud tree
      b.add(cylGeo.clone().scale(0.08, 1.6, 0.08).translate(cx, gy + 1.32, cz), bark, 0);
      b.add(leafGeo.clone().scale(1.15, 0.85, 1.15).translate(cx, gy + 2.45, cz), foliage[1], 0);
      b.add(leafGeo.clone().scale(0.85, 0.65, 0.85).rotateY(0.7).translate(cx + 0.35, gy + 2.95, cz - 0.20), foliage[2], 0);
    }
  }

  // Helper: Warm architectural plaza bollard light
  function addBollard(cx, cz) {
    const gy = upperY(cx, cz);
    b.add(cylGeo.clone().scale(0.085, 0.88, 0.085).translate(cx, gy + 0.44, cz), bronze, 0);
    b.add(cylGeo.clone().scale(0.090, 0.16, 0.090).translate(cx, gy + 0.74, cz), sconceWarm, 5);
    b.add(cylGeo.clone().scale(0.098, 0.06, 0.098).translate(cx, gy + 0.86, cz), bronze, 0);
  }

  // Place 5 modern outdoor patio tables + chairs (SW corner hero + Columbia St + Northwestern Ave!)
  addPatioTable(502.1, 405.8, 3, 0); // Hero SW corner right in Ashwin's screenshot!
  addPatioTable(509.8, 406.9, 4, 1); // South / Columbia St terrace (west)
  addPatioTable(517.2, 406.9, 3, 2); // South / Columbia St terrace (near library stairs)
  addPatioTable(501.4, 396.2, 3, 2); // West / Northwestern Ave terrace (south)
  addPatioTable(501.4, 386.4, 3, 0); // West / Northwestern Ave terrace (north)

  // Place 4 contemporary timber-slat & steel benches tucked cleanly against the library walls
  addBench(506.2, 405.05, 0);            // Facing Columbia St (+Z)
  addBench(513.6, 405.20, 0);            // Facing Columbia St (+Z)
  addBench(503.65, 401.0, -Math.PI / 2); // Facing Northwestern Ave (-X)
  addBench(503.65, 391.2, -Math.PI / 2); // Facing Northwestern Ave (-X)

  // Raised limestone & brick planters framing the outdoor seating plaza
  addPlanter(501.3, 401.9, 1.55, 1.55, false); // SW corner transition planter
  addPlanter(521.4, 405.45, 2.2, 1.15, false); // Framing top of the descending library stairs
  addPlanter(501.6, 378.2, 1.75, 2.6, true);   // NW terrace anchor planter with ornamental tree

  // Dark-bronze inverted-U bike rack hoops along Northwestern Ave north of the tables
  for (let i = 0; i < 4; i++) {
    const rz = 381.4 + i * 0.72;
    const rx = 503.4;
    const ry = upperY(rx, rz);
    bx(rx - 0.24, ry + 0.42, rz, 0.04, 0.84, 0.04, bronze, 0);
    bx(rx + 0.24, ry + 0.42, rz, 0.04, 0.84, 0.04, bronze, 0);
    bx(rx, ry + 0.82, rz, 0.52, 0.04, 0.04, bronze, 0);
  }

  // Warm glowing plaza bollards lighting both the corner outdoor seating & stairwell top
  addBollard(500.2, 408.5);
  addBollard(506.2, 408.7);
  addBollard(513.6, 408.7);
  addBollard(521.6, 408.7);
  addBollard(499.4, 401.8);
  addBollard(499.4, 391.2);
  addBollard(499.4, 381.4);

  cylGeo.dispose();
  leafGeo.dispose();

  const model = b.finish('West Lafayette Public Library');
  scene.add(group);

  return () => {
    scene.remove(model);
    model.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    scene.remove(group);
    for (const d of disposables) d.dispose();
  };
}
