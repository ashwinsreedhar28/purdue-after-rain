import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Authentic Purdue Memorial Union (PMU) Grand South Entrance Steps & North Entrance Steps
// Calibrated directly to:
//   - Tippecanoe Spring 2025 3cm/px true-ortho aerial (x=224..233, z=449.5..460.8; north x=187.8..192.8, z=338.4..341.2)
//   - Wikimedia Commons architectural photography of PMU's 1924 Pond & Pond Gothic South Portal:
//     * 3-flight, 12-riser Indiana limestone & granite grand staircase (+1.96 m walkable climb)
//     * Twin massive stepped Indiana limestone lantern pedestals flanking the lower landing
//     * Iconic twin 5-globe black cast-iron lampposts (1 large crown opal globe + 4 scrolled satellite globes)
//     * Stepped limestone cheek walls with ornate black wrought-iron picket balustrades & lower-pedestal handrails
//     * Deep recessed 4-door Gothic entrance (bronze-taupe paneled doors, brass handles & Gothic arched fanlight)
//     * Sculpted Indiana limestone Art-Deco/Gothic relief figures crowning the twin flanking portal piers
//     * Flanking evergreen arborvitae beds screening the sunken terrace walls + flush limestone forecourt apron
//   - PMU North Entrance (OSM 3062 steps, x=190.3, z=338.4..341.2): 5-riser limestone staircase, cheek walls, bronze handrails & portal.
//
// Performance: 2 merged draw calls (shell + detail), <= 2.4k tris total (~1.6k net after removing old mall.js stub steps/arch),
// 0 new textures, and distance-culled so Engineering Fountain adds +0 tris / +0 draw calls on all tiers.

const limestone = '#bdb2a0';
const limestoneLight = '#ccc2b0';
const coping = '#d8cebc';
const limestoneDark = '#8e8476';
const graniteTread = '#a7a9aa';
const graniteLight = '#b8babb';
const concrete = '#aeb0ac';
const iron = '#22262a';
const bronze = '#342e28';
const doorTaupe = '#7c6d5c';
const doorFrame = '#5d5246';
const brass = '#c6a45b';
const glassWarm = '#e6b15c';
const opalWhite = '#f5f2e9';
const mulch = '#46372c';
const greens = ['#2f4f32', '#395c38', '#264429', '#456a41'];

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

// Suppress flat 2D OSM `steps` ribbons on PMU's South Grand Entrance (road#2806)
// and North Entrance (road#3062) so our 3D Indiana limestone treads have zero Z-fighting.
export function isPmuEntranceSurface(type, mx, mz) {
  if (type === 'steps') {
    if (mx >= 224.0 && mx <= 233.0 && mz >= 448.0 && mz <= 457.0) return true;
    if (mx >= 187.0 && mx <= 193.6 && mz >= 338.0 && mz <= 341.5) return true;
  }
  if (type === 'footway') {
    // Suppress narrow 2.1m OSM connector (road#3061) inside our wide grand forecourt apron
    if (mx >= 226.5 && mx <= 230.2 && mz >= 455.2 && mz <= 460.4) return true;
  }
  return false;
}

// Walkable elevation lift integrated into world.ground(x, z) so players and NPCs smoothly
// climb all 12 steps of PMU's South Grand Entrance (+1.96 m) and PMU's North Entrance (+0.80 m).
export function pmuEntranceLift(x, z) {
  // 1. PMU South Grand Main Entrance (x: 224.2..232.7, z: 448.4..456.5)
  if (x >= 224.2 && x <= 232.7 && z >= 448.4 && z <= 456.5) {
    // Threshold porch landing (+1.96 m)
    if (z <= 450.55) return 1.96;
    // Upper Flight: 4 honed granite/limestone steps (z: 451.75 -> 450.55, +1.36 -> +1.96 m)
    if (z <= 451.75) return 1.36 + 0.60 * clamp01((451.75 - z) / (451.75 - 450.55));
    // Mid-Landing (+1.36 m)
    if (z <= 452.55) return 1.36;
    // Middle Flight: 5 Indiana limestone steps (z: 454.25 -> 452.55, +0.51 -> +1.36 m)
    if (z <= 454.25) return 0.51 + 0.85 * clamp01((454.25 - z) / (454.25 - 452.55));
    // Twin-Lamppost Landing (+0.51 m)
    if (z <= 455.35) return 0.51;
    // Lower Flight: 3 wide Indiana limestone steps (z: 456.45 -> 455.35, 0.00 -> +0.51 m)
    return 0.51 * clamp01((456.45 - z) / (456.45 - 455.35));
  }

  // 2. PMU North Entrance (x: 187.8..192.8, z: 338.4..341.2)
  if (x >= 187.8 && x <= 192.8 && z >= 338.4 && z <= 341.2) {
    if (z >= 340.15) return 0.80;
    return 0.80 * clamp01((z - 338.45) / (340.15 - 338.45));
  }

  return 0;
}

export function buildPmuEntrance(scene, world, material) {
  const pmu = world.buildings.find(b => b.id === 117146490);
  if (!pmu) return () => {};

  const shell = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, material);
  const detail = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, material);

  const baseWalkY = (x, z) => world.ground(x, z) - pmuEntranceLift(x, z) + 0.285;
  const cx = 228.45;
  const gradeY = baseWalkY(cx, 456.2); // Sidewalk level (~ -1.715)

  const cyl6 = new T.CylinderGeometry(1, 1, 1, 6);
  const ico0 = new T.IcosahedronGeometry(1, 0);

  function slab(builder, x0, x1, z0, z1, topY, thickness, color, finish = 3) {
    const w = x1 - x0, d = z1 - z0;
    if (w <= 0.01 || d <= 0.01) return;
    builder.box(w, thickness, d, (x0 + x1) * 0.5, topY - thickness * 0.5, (z0 + z1) * 0.5, color, finish);
  }

  function addFlightZ(x0, x1, zBot, zTop, yBot, yTop, risers, bodyCol, topCol) {
    const w = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const dz = (zTop - zBot) / risers;
    const dy = (yTop - yBot) / risers;
    const treadDepth = Math.abs(dz);
    for (let i = 0; i < risers; i++) {
      const top = yBot + dy * (i + 1);
      const zCenter = zBot + dz * (i + 0.5);
      const h = Math.max(0.22, top - gradeY + 0.35);
      shell.box(w, h, treadDepth + 0.04, midX, top - h * 0.5 - 0.02, zCenter, i % 2 ? bodyCol : limestoneDark, 3);
      shell.box(w + 0.03, 0.055, treadDepth + 0.07, midX, top - 0.015, zCenter + 0.02, topCol, 3);
    }
  }

  // =========================================================================
  // 1. GRAND FORECOURT APRON & FLANKING EVERGREEN ARBORVITAE BEDS
  // =========================================================================
  slab(shell, 223.85, 233.05, 456.30, 460.85, gradeY + 0.012, 0.36, concrete, 4);
  slab(shell, 223.85, 224.30, 456.30, 460.85, gradeY + 0.018, 0.06, coping, 3);
  slab(shell, 232.60, 233.05, 456.30, 460.85, gradeY + 0.018, 0.06, coping, 3);

  for (const [bx0, bx1, side] of [[221.65, 224.15, -1], [232.75, 235.25, 1]]) {
    slab(shell, bx0, bx1, 446.2, 456.7, gradeY + 0.08, 0.34, mulch, 4);
    shell.box(bx1 - bx0 + 0.08, 0.22, 0.16, (bx0 + bx1) * 0.5, gradeY + 0.11, 456.72, limestone, 3);
    const midX = (bx0 + bx1) * 0.5;
    const zPos = [447.5, 449.5, 451.5, 453.6];
    for (let i = 0; i < zPos.length; i++) {
      const sz = zPos[i];
      const h = 2.65 + (i % 2) * 0.30 - (i === zPos.length - 1 ? 0.50 : 0);
      const r = 0.85 + (i % 2) * 0.10;
      detail.add(ico0.clone().scale(r, h * 0.56, r * 1.15).translate(midX + side * 0.06, gradeY + h * 0.45, sz), greens[i % greens.length], 0);
    }
    detail.add(ico0.clone().scale(0.62, 0.48, 0.62).translate(midX - 0.12 * side, gradeY + 0.32, 455.85), greens[1], 0);
  }

  // =========================================================================
  // 2. GRAND 3-FLIGHT, 12-RISER INDIANA LIMESTONE STAIRCASE (+1.96 m RISE)
  // =========================================================================
  const yL1 = gradeY + 0.51;
  const yL2 = gradeY + 1.36;
  const yTop = gradeY + 1.96;

  // Flight 1 — Lower 3 wide Indiana limestone risers (slightly wider across pedestal fronts)
  addFlightZ(224.22, 232.68, 456.45, 455.35, gradeY, yL1, 3, limestone, coping);
  // Landing 1 — Broad Twin-Lamppost Landing (+0.51 m)
  slab(shell, 224.90, 232.00, 454.20, 455.40, yL1, yL1 - gradeY + 0.35, limestoneLight, 3);
  // Flight 2 — Middle 5 Indiana limestone risers (+0.51 -> +1.36 m)
  addFlightZ(224.95, 231.95, 454.25, 452.55, yL1, yL2, 5, limestone, coping);
  // Landing 2 — Mid-Landing (+1.36 m)
  slab(shell, 224.90, 232.00, 451.70, 452.60, yL2, yL2 - gradeY + 0.35, graniteLight, 3);
  // Flight 3 — Upper 4 honed gray granite/limestone risers (+1.36 -> +1.96 m)
  addFlightZ(224.95, 231.95, 451.75, 450.55, yL2, yTop, 4, graniteTread, graniteLight);
  // Threshold Porch Landing (+1.96 m) flush with the recessed Gothic doorway
  slab(shell, 224.25, 232.65, 449.45, 450.60, yTop, yTop - gradeY + 0.35, graniteLight, 3);

  // =========================================================================
  // 3. STEPPED LIMESTONE CHEEK WALLS, LANTERN PEDESTALS & 5-GLOBE LAMPPOSTS
  // =========================================================================
  for (const side of [-1, 1]) {
    const px = cx + side * 4.10;
    const pz = 454.95;

    // Massive Stepped Indiana Limestone Lantern Pedestal
    shell.box(1.50, 0.42, 1.58, px, gradeY + 0.14, pz, limestoneDark, 3);
    shell.box(1.36, 1.44, 1.44, px, gradeY + 1.04, pz, limestone, 3);
    shell.box(1.48, 0.14, 1.56, px, gradeY + 1.80, pz, coping, 3);

    // Stepped Indiana Limestone Cheek Walls alongside middle & upper flights
    const wallX = cx + side * 3.85;
    shell.box(0.68, 1.80, 2.25, wallX, gradeY + 0.90, 453.20, limestone, 3);
    shell.box(0.76, 0.11, 2.32, wallX, gradeY + 1.83, 453.20, coping, 3);
    shell.box(0.72, 2.48, 2.35, wallX, gradeY + 1.24, 451.05, limestone, 3);
    shell.box(0.80, 0.12, 2.42, wallX, gradeY + 2.52, 451.05, coping, 3);

    // Iconic PMU 5-Globe Black Cast-Iron Lamppost atop each pedestal (crisp milky-white opal globes!)
    const lampBaseY = gradeY + 1.87;
    detail.add(cyl6.clone().scale(0.28, 0.36, 0.28).translate(px, lampBaseY + 0.18, pz), iron, 0);
    detail.add(cyl6.clone().scale(0.115, 2.08, 0.115).translate(px, lampBaseY + 1.38, pz), iron, 0);
    const armY = lampBaseY + 2.42;
    detail.box(0.96, 0.06, 0.07, px, armY, pz, iron, 0);
    detail.box(0.07, 0.06, 0.96, px, armY, pz, iron, 0);
    for (const [dx, dz] of [[-0.44, 0], [0.44, 0], [0, -0.44], [0, 0.44]]) {
      detail.add(ico0.clone().scale(0.135, 0.135, 0.135).translate(px + dx, armY + 0.18, pz + dz), opalWhite, 0);
    }
    detail.add(ico0.clone().scale(0.245, 0.245, 0.245).translate(px, armY + 0.44, pz), opalWhite, 0);

    // Ornate Black Wrought-Iron Picket Balustrades stepping up both sides of middle & upper flights
    const railX = cx + side * 3.62;
    const segs = [
      [454.30, 452.50, yL1 + 0.06, yL2 + 0.06, 4],
      [452.50, 451.70, yL2 + 0.06, yL2 + 0.06, 2],
      [451.70, 450.25, yL2 + 0.06, yTop + 0.06, 3],
    ];
    const railH = 0.96;
    for (const [z0, z1, y0, y1, pickets] of segs) {
      const dz = z1 - z0, dy = y1 - y0;
      const len = Math.hypot(dz, dy);
      const pitch = Math.atan2(dy, Math.abs(dz));
      const mz = (z0 + z1) * 0.5, my = (y0 + y1) * 0.5;
      detail.add(new T.BoxGeometry(0.055, 0.055, len + 0.04).rotateX(pitch).translate(railX, my + railH, mz), iron, 0);
      detail.add(new T.BoxGeometry(0.042, 0.042, len + 0.04).rotateX(pitch).translate(railX, my + 0.14, mz), iron, 0);
      detail.box(0.06, railH + 0.08, 0.06, railX, y0 + railH * 0.5, z0, iron, 0);
      for (let p = 1; p < pickets; p++) {
        const f = p / pickets;
        detail.box(0.026, railH - 0.14, 0.026, railX, y0 + dy * f + 0.14 + (railH - 0.14) * 0.5, z0 + dz * f, iron, 0);
      }
    }
    detail.box(0.06, railH + 0.08, 0.06, railX, yTop + 0.06 + railH * 0.5, 450.25, iron, 0);

    // Lower-Pedestal Handrails for the bottom 3 steps (inner + outer decorative side rail)
    const lrX = cx + side * 3.36;
    const lrLen = Math.hypot(456.40 - 455.20, 0.51);
    const lrPitch = Math.atan2(0.51, 1.20);
    detail.add(new T.BoxGeometry(0.046, 0.046, lrLen + 0.10).rotateX(lrPitch).translate(lrX, (gradeY + yL1) * 0.5 + 0.88, 455.80), iron, 0);
    detail.box(0.048, 0.90, 0.048, lrX, gradeY + 0.45, 456.38, iron, 0);
    detail.box(0.048, 0.90, 0.048, lrX, yL1 + 0.45, 455.22, iron, 0);
    detail.add(new T.BoxGeometry(0.045, 0.045, 1.28).rotateX(lrPitch).translate(px + side * 0.72, gradeY + 0.92, 455.18), iron, 0);
  }

  // =========================================================================
  // 4. RECESSED GOTHIC 4-DOOR GREAT HALL PORTAL, WEB-TRACERY FANLIGHT & RELIEF PYLONS
  // =========================================================================
  {
    const zPortal = 450.28;
    const zRecess = 449.62;
    const doorH = 2.68;
    const openW = 6.90;
    const archRx = openW * 0.5 + 0.16;
    const archRy = 2.15;
    const springY = yTop + doorH;

    // Deep stone portal jamb reveals & spandrel infill
    shell.box(0.68, 5.20, 0.78, cx - openW * 0.5 - 0.34, yTop + 2.60, zRecess + 0.32, limestoneLight, 3);
    shell.box(0.68, 5.20, 0.78, cx + openW * 0.5 + 0.34, yTop + 2.60, zRecess + 0.32, limestoneLight, 3);
    shell.box(openW + 1.44, 0.95, 0.42, cx, yTop + doorH + 2.38, zRecess + 0.18, limestone, 3);

    // Stepped Gothic limestone archivolt arching cleanly over the deep recess (10 segments)
    const archSteps = 10;
    for (let i = 0; i < archSteps; i++) {
      const a0 = (i / archSteps) * Math.PI;
      const a1 = ((i + 1) / archSteps) * Math.PI;
      const x0 = cx - Math.cos(a0) * archRx, y0 = springY + Math.sin(a0) * archRy;
      const x1 = cx - Math.cos(a1) * archRx, y1 = springY + Math.sin(a1) * archRy;
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const ang = Math.atan2(y1 - y0, x1 - x0);
      shell.add(
        new T.BoxGeometry(segLen + 0.08, 0.44, 0.84).rotateZ(ang).translate((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.16, zRecess + 0.34),
        coping, 3
      );
    }

    // Warm interior Great Hall glow backing the arched fanlight & glazed door lights
    shell.box(openW - 0.08, doorH + archRy - 0.18, 0.06, cx, yTop + (doorH + archRy) * 0.5 - 0.06, zRecess - 0.02, glassWarm, 5);

    // 4 Authentic Bronze-Taupe Paneled Gothic Doors + transom + mullions
    const doorW = (openW - 0.36) / 4;
    shell.box(openW, 0.18, 0.24, cx, springY, zRecess + 0.08, doorFrame, 0);
    for (let i = 0; i <= 4; i++) {
      const mx = cx - openW * 0.5 + 0.09 + i * ((openW - 0.18) / 4);
      shell.box(i === 0 || i === 4 ? 0.18 : 0.12, doorH, 0.22, mx, yTop + doorH * 0.5, zRecess + 0.08, doorFrame, 0);
    }
    for (let d = 0; d < 4; d++) {
      const dx = cx - openW * 0.5 + 0.09 + (d + 0.5) * ((openW - 0.18) / 4);
      detail.box(doorW - 0.06, 1.32, 0.12, dx, yTop + 0.66, zRecess + 0.06, doorTaupe, 0);
      detail.box(doorW - 0.06, 0.16, 0.12, dx, yTop + 2.56, zRecess + 0.06, doorTaupe, 0);
      detail.box(0.04, 1.16, 0.06, dx, yTop + 1.94, zRecess + 0.09, doorFrame, 0);
      detail.box(doorW - 0.20, 0.04, 0.06, dx, yTop + 1.96, zRecess + 0.09, doorFrame, 0);
      const hSide = d === 1 ? 0.48 : d === 2 ? -0.48 : (d === 0 ? 0.44 : -0.44);
      detail.box(0.04, 0.34, 0.09, dx + hSide, yTop + 1.12, zRecess + 0.14, brass, 0);
    }

    // Intricate Gothic Web-Tracery Arched Fanlight above the transom
    for (let i = -3; i <= 3; i++) {
      const mx = cx + i * 0.90;
      const frac = Math.min(0.96, Math.abs(i * 0.90) / (openW * 0.5));
      const h = Math.max(0.25, Math.sqrt(Math.max(0, 1 - frac * frac)) * (archRy - 0.12));
      detail.box(0.075, h, 0.10, mx, springY + h * 0.5, zRecess + 0.08, doorFrame, 0);
    }
    for (const fy of [0.64, 1.28]) {
      const span = openW * Math.sqrt(Math.max(0.08, 1 - (fy / archRy) ** 2)) - 0.24;
      detail.box(span, 0.065, 0.09, cx, springY + fy, zRecess + 0.08, doorFrame, 0);
    }

    // Carved Vertical Gothic Limestone Relief Fluting Band above arch + Sculpted Pier Relief Figures
    for (let i = -3; i <= 3; i++) {
      detail.box(0.24, 2.00, 0.14, cx + i * 1.15, yTop + 5.75, zPortal - 0.40, coping, 3);
    }
    for (const side of [-1, 1]) {
      const sx = cx + side * 5.75;
      const sy = gradeY + 10.6;
      const sz = 449.98;
      detail.box(1.38, 2.85, 0.28, sx, sy + 1.42, sz, coping, 3);
      for (const fx of [-0.28, 0.28]) {
        detail.box(0.38, 1.95, 0.24, sx + fx, sy + 1.12, sz + 0.14, limestoneLight, 3);
        detail.add(ico0.clone().scale(0.18, 0.22, 0.16).translate(sx + fx, sy + 2.34, sz + 0.14), coping, 3);
      }
      detail.box(1.56, 0.24, 0.42, sx, sy + 2.94, sz + 0.04, coping, 3);
    }
  }

  // =========================================================================
  // 5. PMU NORTH ENTRANCE STEPS (OSM 3062 steps: x=190.3, z=338.4..341.2)
  // =========================================================================
  {
    const nx = 190.35;
    const nGrade = baseWalkY(nx, 338.2);
    const nTop = nGrade + 0.80;
    slab(shell, 187.85, 192.85, 340.15, 341.30, nTop, 1.10, limestoneLight, 3);
    const nRisers = 5;
    const ndz = (338.45 - 340.15) / nRisers;
    const ndy = (nGrade - nTop) / nRisers;
    for (let i = 0; i < nRisers; i++) {
      const top = nTop + ndy * (i + 0.5);
      const mz = 340.15 + ndz * (i + 0.5);
      const h = Math.max(0.20, top - nGrade + 0.30);
      shell.box(4.20, h, Math.abs(ndz) + 0.04, nx, top - h * 0.5, mz, i % 2 ? limestone : coping, 3);
    }
    const spanZ = 338.45 - 340.15, spanY = nGrade - nTop;
    const rLen = Math.hypot(spanZ, spanY), rPitch = Math.atan2(spanY, Math.abs(spanZ));
    for (const side of [-1, 1]) {
      const sx = nx + side * 2.26;
      shell.box(0.36, 1.05, 1.85, sx, nGrade + 0.42, 339.32, limestone, 3);
      const rx = nx + side * 2.02;
      detail.add(new T.BoxGeometry(0.046, 0.046, rLen).rotateX(-rPitch).translate(rx, (nTop + nGrade) * 0.5 + 0.88, 339.30), bronze, 0);
      detail.box(0.044, 0.90, 0.044, rx, nGrade + 0.45, 338.55, bronze, 0);
      detail.box(0.044, 0.90, 0.044, rx, nTop + 0.45, 340.05, bronze, 0);
    }
    shell.box(3.40, 3.10, 0.28, nx, nTop + 1.55, 341.12, limestoneLight, 3);
    shell.box(2.55, 2.55, 0.14, nx, nTop + 1.28, 341.04, glassWarm, 5);
  }

  cyl6.dispose();
  ico0.dispose();

  const shellModel = shell.finish('Purdue Memorial Union Grand Entrance Steps shell');
  const detailModel = detail.finish('Purdue Memorial Union Grand Entrance Steps detail');

  const anchorX = 228.45, anchorZ = 452.5;
  const northX = 190.35, northZ = 339.8;
  return function updatePmuEntrance(camPos, tier = 1) {
    const pos = camPos?.position || camPos;
    if (!pos) return;
    const dSouth2 = (pos.x - anchorX) ** 2 + (pos.z - anchorZ) ** 2;
    const dNorth2 = (pos.x - northX) ** 2 + (pos.z - northZ) ** 2;
    const d2 = Math.min(dSouth2, dNorth2);
    const shellMax = tier === 0 ? 220 : tier === 1 ? 305 : 380;
    const detailMax = tier === 0 ? 145 : tier === 1 ? 205 : 285;
    if (shellModel) shellModel.visible = d2 < shellMax * shellMax;
    if (detailModel) detailModel.visible = d2 < detailMax * detailMax;
  };
}
