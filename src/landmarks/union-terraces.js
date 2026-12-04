import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

const stone = '#b5a899';
const trim = '#c8baa7';
const coping = '#d0c4b2';
const darkStone = '#7f756a';
const steel = '#2c3033';
const bronze = '#3c3631';
const glassWarm = '#d89f52';
const seat = '#535a60';
const fabric = '#9da3a4';
const umbrellaCloth = '#8b939b';
const brick = ['#8e6454', '#976b59', '#855c4e', '#9b715e'];
const greens = ['#446642', '#557746', '#627c47'];
const flowers = ['#c8a642', '#8e4c70', '#d4bb72'];
const ember = '#e88b35';

// Authentic ~5.5 ft (1.70 m) sunken ground-floor / basement courtyard drop on both sides of PMU's south entrance.
export const UNION_TERRACE_DROP = -1.70;

// Exact 5 m terrain-grid bounds carved out cleanly underneath the West and East sunken patios:
// Terrain grid lines around PMU sit at X = ..., 172.2, 177.2, ..., 222.2, 227.2, 232.2, ..., 257.2
// and Z = 440.6, 445.6, 450.6, 455.6, 460.6.
export function isUnionTerracePit(cx, cz) {
  if (cz < 440.6 || cz > 460.6) return false;
  if (cx > 172.2 && cx < 222.2 && cz > 445.6) return true;
  if (cx > 232.2 && cx < 257.2) return true;
  return false;
}

// Suppress floating OSM footway/steps ribbons strictly inside the two sunken courtyards
// (preserving the upper State St promenade at z ~ 460.5, central PMU stairs at x ~ 228.3, and side walks).
export function isUnionTerraceSurface(x, z) {
  if (z < 440.0 || z > 459.4) return false;
  if (x >= 172.4 && x <= 221.4 && z >= 445.0) return true;
  if (x >= 235.5 && x <= 256.8) return true;
  return false;
}

function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }

// Walkable ground elevation offset integrated into world.ground(x, z) so players, NPCs,
// signs, and camera walk smoothly down all 4 limestone staircases and the West accessible ramp
// into both sunken lower-level dining patios.
export function unionTerraceOffset(x, z) {
  if (z < 440.0 || z > 459.4 || x < 172.0 || x > 256.6) return 0;

  // --- WEST SUNKEN TERRACE (x: 174.6 .. 221.2, z: 445.18 .. 458.6) ---
  if (x >= 172.0 && x <= 221.5 && z >= 445.15) {
    // Upper east entry deck holding the MEMORIAL UNION dining directory totem at [217, 454]
    if (x >= 216.2 && z >= 454.3) return 0;
    // East staircase descending NORTH from z=454.3 (0) down to z=450.2 (-1.70)
    if (x >= 216.2 && x <= 220.8 && z >= 450.1 && z < 454.3) {
      return UNION_TERRACE_DROP * clamp01((454.3 - z) / (454.3 - 450.2));
    }
    // West staircase descending EAST from x=172.2 (0) down to x=175.8 (-1.70)
    if (x >= 172.0 && x <= 175.9 && z >= 447.0 && z <= 450.4) {
      return UNION_TERRACE_DROP * clamp01((x - 172.2) / (175.8 - 172.2));
    }
    // Accessible SW sloped walkway descending EAST from x=174.8 (0) to x=188.0 (-1.70)
    if (x >= 174.5 && x <= 188.2 && z >= 456.3 && z <= 458.65) {
      return UNION_TERRACE_DROP * clamp01((x - 174.8) / (188.0 - 174.8));
    }
    // Main sunken West Terrace courtyard floor
    if (x >= 174.5 && x <= 221.25 && z <= 458.65) return UNION_TERRACE_DROP;
    return 0;
  }

  // --- EAST SUNKEN TERRACE (x: 235.6 .. 256.3, z: 440.08 .. 458.6) ---
  if (x >= 235.5 && x <= 256.4 && z >= 440.05) {
    // West two-flight staircase descending NORTH: upper 458.4->455.2, landing 455.2->453.4, lower 453.4->450.4
    if (x >= 235.7 && x <= 239.0 && z >= 450.3 && z <= 458.65) {
      if (z >= 455.2) return UNION_TERRACE_DROP * 0.5 * clamp01((458.4 - z) / (458.4 - 455.2));
      if (z >= 453.4) return UNION_TERRACE_DROP * 0.5;
      return UNION_TERRACE_DROP * (0.5 + 0.5 * clamp01((453.4 - z) / (453.4 - 450.4)));
    }
    // East staircase descending NORTH from z=458.4 (0) down to z=454.2 (-1.70)
    if (x >= 246.2 && x <= 249.6 && z >= 454.1 && z <= 458.65) {
      return UNION_TERRACE_DROP * clamp01((458.4 - z) / (458.4 - 454.2));
    }
    // Main sunken East Terrace courtyard floor
    if (z <= 458.65) return UNION_TERRACE_DROP;
  }
  return 0;
}

export function buildUnionTerraces(scene, world, material) {
  if (!world.buildings.some(building => building.id === 117146490)) return null;

  // Shell mesh (always visible so the carved sunken courtyards never expose terrain seams at any distance)
  const shell = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, material);
  // Detail mesh (furniture, pergola, umbrellas, planters — distance-culled at far views to save triangles)
  const detail = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, material);

  // Reference upper street-grade elevation (baseGround without our sunken terrace drop)
  const baseAt = (x, z) => world.ground(x, z) - unionTerraceOffset(x, z);
  const upperY = (x, z) => baseAt(x, z) + 0.285;
  const floorY = (x, z) => baseAt(x, z) + 0.285 + UNION_TERRACE_DROP;

  const post6 = new T.CylinderGeometry(1, 1, 1, 6);
  const leaf = new T.IcosahedronGeometry(1, 0);

  function slab(builder, x0, x1, z0, z1, topY, thickness, color, finish = 3) {
    const w = x1 - x0, d = z1 - z0;
    if (w <= 0.01 || d <= 0.01) return;
    builder.box(w, thickness, d, (x0 + x1) * 0.5, topY - thickness * 0.5, (z0 + z1) * 0.5, color, finish);
  }

  function brickFloor(x0, x1, z0, z1, yLevel) {
    // Warm multi-tone brick courtyard bays with subtle tonal variation & crisp limestone perimeter band
    const nx = Math.max(2, Math.round((x1 - x0) / 5.5));
    const nz = Math.max(2, Math.round((z1 - z0) / 4.2));
    const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const px0 = x0 + i * dx, px1 = px0 + dx;
        const pz0 = z0 + j * dz, pz1 = pz0 + dz;
        slab(shell, px0, px1, pz0, pz1, yLevel, 0.14, brick[(i * 7 + j * 13) % brick.length], 1);
      }
    }
    // Crisp Indiana limestone perimeter drain/accent strips
    slab(shell, x0, x1, z0, z0 + 0.65, yLevel + 0.008, 0.04, trim, 3);
    slab(shell, x0, x1, z1 - 0.55, z1, yLevel + 0.008, 0.04, trim, 3);
  }

  function retainingWallX(x0, x1, zFace, topY, botY, dirZ, addRail = true) {
    // Retaining wall running East-West at zFace; dirZ = -1 faces north into pit, +1 faces south
    const h = topY - botY;
    const thick = 0.42;
    const cz = zFace - dirZ * (thick * 0.5);
    shell.box(x1 - x0, h + 0.12, thick, (x0 + x1) * 0.5, (topY + botY) * 0.5 - 0.06, cz, stone, 3);
    // Overhanging bullnose limestone coping cap
    shell.box(x1 - x0 + 0.06, 0.11, thick + 0.10, (x0 + x1) * 0.5, topY + 0.04, cz, coping, 3);
    // Mid-height architectural limestone reveals & pilaster piers every ~5.5 m
    shell.box(x1 - x0, 0.09, thick + 0.05, (x0 + x1) * 0.5, botY + h * 0.48, cz, trim, 3);
    const piers = Math.max(2, Math.round((x1 - x0) / 6.0) + 1);
    for (let i = 0; i < piers; i++) {
      const px = x0 + (x1 - x0) * (i / (piers - 1));
      shell.box(0.54, h + 0.10, thick + 0.12, px, (topY + botY) * 0.5, cz, stone, 3);
      shell.box(0.62, 0.12, thick + 0.20, px, topY + 0.06, cz, coping, 3);
    }
    if (addRail && (x1 - x0) > 0.9) {
      // Sleek dark bronze architectural guardrail along upper rim overlooking sunken patio
      const rz = zFace - dirZ * 0.12;
      shell.box(x1 - x0, 0.05, 0.055, (x0 + x1) * 0.5, topY + 0.96, rz, bronze, 0);
      shell.box(x1 - x0, 0.032, 0.035, (x0 + x1) * 0.5, topY + 0.52, rz, bronze, 0);
      const posts = Math.max(2, Math.round((x1 - x0) / 2.2) + 1);
      for (let i = 0; i < posts; i++) {
        const px = x0 + (x1 - x0) * (i / (posts - 1));
        shell.box(0.048, 0.96, 0.048, px, topY + 0.48, rz, bronze, 0);
      }
    }
  }

  function retainingWallZ(xFace, z0, z1, topY, botY, dirX, addRail = true) {
    // Retaining wall running North-South at xFace; dirX = +1 faces east into pit, -1 faces west
    const h = topY - botY;
    const thick = 0.42;
    const cx = xFace - dirX * (thick * 0.5);
    shell.box(thick, h + 0.12, z1 - z0, cx, (topY + botY) * 0.5 - 0.06, (z0 + z1) * 0.5, stone, 3);
    shell.box(thick + 0.10, 0.11, z1 - z0 + 0.06, cx, topY + 0.04, (z0 + z1) * 0.5, coping, 3);
    shell.box(thick + 0.05, 0.09, z1 - z0, cx, botY + h * 0.48, (z0 + z1) * 0.5, trim, 3);
    if (addRail && (z1 - z0) > 0.9) {
      const rx = xFace - dirX * 0.12;
      shell.box(0.055, 0.05, z1 - z0, rx, topY + 0.96, (z0 + z1) * 0.5, bronze, 0);
      shell.box(0.035, 0.032, z1 - z0, rx, topY + 0.52, (z0 + z1) * 0.5, bronze, 0);
      const posts = Math.max(2, Math.round((z1 - z0) / 2.2) + 1);
      for (let i = 0; i < posts; i++) {
        const pz = z0 + (z1 - z0) * (i / (posts - 1));
        shell.box(0.048, 0.96, 0.048, rx, topY + 0.48, pz, bronze, 0);
      }
    }
  }

  // Descending limestone staircase aligned along Z (top at zTop, bottom at zBot)
  function stairsZ(x0, x1, zTop, zBot, yTop, yBot, steps = 9) {
    const w = x1 - x0, cx = (x0 + x1) * 0.5;
    const dz = (zBot - zTop) / steps;
    const dy = (yBot - yTop) / steps;
    for (let i = 0; i < steps; i++) {
      const stTop = yTop + dy * (i + 0.5);
      const stZ = zTop + dz * (i + 0.5);
      const stepH = Math.max(0.18, stTop - yBot + 0.14);
      shell.box(w, stepH, Math.abs(dz) + 0.04, cx, stTop - stepH * 0.5, stZ, i % 2 ? stone : trim, 3);
      // Crisp overhanging tread nosing
      shell.box(w + 0.02, 0.045, Math.abs(dz) + 0.06, cx, stTop + 0.01, stZ, coping, 3);
    }
    // Limestone cheek curbs + sloped dark bronze handrails on both sides
    const spanZ = zBot - zTop, spanY = yBot - yTop;
    const railLen = Math.hypot(spanZ, spanY);
    const pitch = Math.atan2(spanY, Math.abs(spanZ)) * (spanZ < 0 ? 1 : -1);
    for (const sx of [x0 + 0.10, x1 - 0.10]) {
      const railGeo = new T.BoxGeometry(0.048, 0.048, railLen)
        .rotateX(pitch)
        .translate(sx, (yTop + yBot) * 0.5 + 0.88, (zTop + zBot) * 0.5);
      shell.add(railGeo, bronze, 0);
      for (const f of [0.06, 0.5, 0.94]) {
        const py = yTop + spanY * f;
        const pz = zTop + spanZ * f;
        shell.box(0.044, 0.90, 0.044, sx, py + 0.45, pz, bronze, 0);
      }
    }
  }

  // Descending limestone staircase aligned along X (top at xTop, bottom at xBot)
  function stairsX(xTop, xBot, z0, z1, yTop, yBot, steps = 9) {
    const d = z1 - z0, cz = (z0 + z1) * 0.5;
    const dx = (xBot - xTop) / steps;
    const dy = (yBot - yTop) / steps;
    for (let i = 0; i < steps; i++) {
      const stTop = yTop + dy * (i + 0.5);
      const stX = xTop + dx * (i + 0.5);
      const stepH = Math.max(0.18, stTop - yBot + 0.14);
      shell.box(Math.abs(dx) + 0.04, stepH, d, stX, stTop - stepH * 0.5, cz, i % 2 ? stone : trim, 3);
      shell.box(Math.abs(dx) + 0.06, 0.045, d + 0.02, stX, stTop + 0.01, cz, coping, 3);
    }
    const spanX = xBot - xTop, spanY = yBot - yTop;
    const railLen = Math.hypot(spanX, spanY);
    const slopeZ = Math.atan2(spanY, spanX);
    for (const sz of [z0 + 0.10, z1 - 0.10]) {
      const railGeo = new T.BoxGeometry(railLen, 0.048, 0.048)
        .rotateZ(slopeZ)
        .translate((xTop + xBot) * 0.5, (yTop + yBot) * 0.5 + 0.88, sz);
      shell.add(railGeo, bronze, 0);
      for (const f of [0.06, 0.5, 0.94]) {
        const px = xTop + spanX * f;
        const py = yTop + spanY * f;
        shell.box(0.044, 0.90, 0.044, px, py + 0.45, sz, bronze, 0);
      }
    }
  }

  // Accessible sloped limestone ramp descending EAST from xTop to xBot along south retaining wall
  function rampX(xTop, xBot, z0, z1, yTop, yBot) {
    const segs = 10;
    const dx = (xBot - xTop) / segs;
    const dy = (yBot - yTop) / segs;
    const d = z1 - z0, cz = (z0 + z1) * 0.5;
    for (let i = 0; i < segs; i++) {
      const sy = yTop + dy * (i + 0.5);
      const sx = xTop + dx * (i + 0.5);
      const h = Math.max(0.18, sy - yBot + 0.12);
      shell.box(Math.abs(dx) + 0.06, h, d, sx, sy - h * 0.5, cz, trim, 3);
    }
    // Inner guard curb & bronze handrail separating the ramp from the sunken patio floor
    const spanX = xBot - xTop, spanY = yBot - yTop;
    const railLen = Math.hypot(spanX, spanY);
    const slopeZ = Math.atan2(spanY, spanX);
    const railGeo = new T.BoxGeometry(railLen, 0.046, 0.046)
      .rotateZ(slopeZ)
      .translate((xTop + xBot) * 0.5, (yTop + yBot) * 0.5 + 0.90, z0 + 0.08);
    shell.add(railGeo, bronze, 0);
    for (let i = 0; i <= 5; i++) {
      const f = i / 5;
      shell.box(0.042, 0.92, 0.042, xTop + spanX * f, yTop + spanY * f + 0.46, z0 + 0.08, bronze, 0);
    }
  }

  // Renovated PMU Basement / Ground-Floor Atlas Family Marketplace storefront bay & double glass doors
  function marketplaceDoorBay(x, z, w, yFloor) {
    const h = 2.58;
    // Heavy Indiana limestone surround & overhead lintel tying cleanly into PMU's 1924 masonry above
    shell.box(w + 0.72, h + 0.34, 0.24, x, yFloor + (h + 0.34) * 0.5, z + 0.06, stone, 3);
    shell.box(w + 0.86, 0.16, 0.36, x, yFloor + h + 0.28, z + 0.12, coping, 3);
    // Dark bronze recessed storefront frame & subtle restaurant transom header band
    shell.box(w + 0.16, h + 0.08, 0.22, x, yFloor + h * 0.5 + 0.04, z + 0.14, bronze, 0);
    // Warm glowing glass door & floor-to-ceiling sidelights (finish 5: sky-reflective day -> golden restaurant glow dusk/night)
    shell.box(w - 0.06, h - 0.08, 0.08, x, yFloor + h * 0.5, z + 0.22, glassWarm, 5);
    // Architectural bronze vertical mullions & horizontal transom bar (6-panel double door + flanking sidelights)
    for (let i = 0; i <= 4; i++) {
      const mx = x + (i / 4 - 0.5) * (w - 0.06);
      shell.box(i === 0 || i === 4 ? 0.09 : 0.065, h - 0.04, 0.10, mx, yFloor + h * 0.5, z + 0.24, bronze, 0);
    }
    // Transom bar & lower kickplate
    shell.box(w, 0.08, 0.10, x, yFloor + 2.04, z + 0.24, bronze, 0);
    shell.box(w, 0.20, 0.11, x, yFloor + 0.10, z + 0.24, bronze, 0);
    // Center meeting stile & stainless steel pull handles
    shell.box(0.055, 2.04, 0.10, x, yFloor + 1.02, z + 0.25, bronze, 0);
    for (const dx of [-0.14, 0.14]) {
      shell.box(0.032, 0.34, 0.06, x + dx, yFloor + 1.04, z + 0.30, '#c7ccd0', 0);
    }
    // Subtle dark-bronze canopy/drip brow over each lower-level restaurant entrance
    shell.box(w + 0.30, 0.09, 0.56, x, yFloor + h + 0.06, z + 0.34, steel, 0);
  }

  function wallLantern(x, z, yFloor) {
    shell.box(0.10, 0.08, 0.34, x, yFloor + 2.38, z + 0.18, bronze, 0);
    shell.box(0.20, 0.30, 0.20, x, yFloor + 2.18, z + 0.32, '#f0d49a', 5);
    shell.box(0.26, 0.06, 0.26, x, yFloor + 2.36, z + 0.32, bronze, 0);
    shell.box(0.24, 0.05, 0.24, x, yFloor + 2.01, z + 0.32, bronze, 0);
  }

  function seatWall(x, z, w, d, height, yFloor) {
    shell.box(w, height, d, x, yFloor + height * 0.5, z, stone, 3);
    shell.box(w + 0.05, 0.08, d + 0.07, x, yFloor + height + 0.02, z, coping, 3);
  }

  function stoneBench(x, z, width, yBase, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const offset of [-width * 0.32, width * 0.32]) {
      detail.box(0.26, 0.44, 0.48, x + c * offset, yBase + 0.22, z - s * offset, stone, 3, yaw);
    }
    detail.box(width, 0.14, 0.66, x, yBase + 0.48, z, trim, 3, yaw);
  }

  function upright(builder, x, z, y, radius, height, color) {
    builder.add(post6.clone().scale(radius, height, radius).translate(x, y, z), color, 0);
  }

  function chair(x, z, yFloor, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const piece = (w, h, d, u, v, t, color) => detail.box(w, h, d, x + u * c + t * s, yFloor + v, z - u * s + t * c, color, 0, yaw);
    piece(0.44, 0.06, 0.44, 0, 0.45, 0, seat);
    // Lean 2-frame sled legs + slatted back (6 boxes instead of 12 — half the triangles!)
    for (const u of [-0.18, 0.18]) {
      piece(0.036, 0.44, 0.38, u, 0.22, 0, steel);
      piece(0.036, 0.44, 0.036, u, 0.65, -0.19, steel);
    }
    piece(0.42, 0.28, 0.045, 0, 0.72, -0.20, seat);
  }

  function diningSet(x, z, yFloor) {
    upright(detail, x, z, yFloor + 0.76, 0.56, 0.06, seat);
    upright(detail, x, z, yFloor + 0.38, 0.045, 0.75, steel);
    upright(detail, x, z, yFloor + 0.04, 0.24, 0.07, steel);
    for (const [dx, dz, angle] of [[0, -0.78, 0], [0.78, 0, -Math.PI / 2], [0, 0.78, Math.PI], [-0.78, 0, Math.PI / 2]]) {
      chair(x + dx, z + dz, yFloor, angle);
    }
  }

  function umbrella(x, z, yFloor, width) {
    upright(detail, x, z, yFloor + 0.04, 0.24, 0.08, steel);
    upright(detail, x, z, yFloor + 1.46, 0.05, 2.90, steel);
    const top = new T.CylinderGeometry(0.08, width * 0.5, 0.36, 8).translate(x, yFloor + 2.82, z);
    detail.add(top, umbrellaCloth, 0);
    upright(detail, x, z, yFloor + 3.03, 0.07, 0.07, steel);
  }

  function sofa(x, z, yFloor, width, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const piece = (w, h, d, u, v, t, color) => detail.box(w, h, d, x + u * c + t * s, yFloor + v, z - u * s + t * c, color, 0, yaw);
    piece(width, 0.16, 0.82, 0, 0.24, 0, steel);
    piece(width - 0.16, 0.16, 0.68, 0, 0.42, 0.03, seat);
    piece(width - 0.10, 0.42, 0.16, 0, 0.66, -0.34, fabric);
    for (const end of [-1, 1]) {
      piece(0.11, 0.44, 0.80, end * (width * 0.5 - 0.07), 0.42, 0, steel);
    }
  }

  function fireTable(x, z, yFloor, width) {
    detail.box(width, 0.48, 0.88, x, yFloor + 0.24, z, stone, 3);
    detail.box(width + 0.06, 0.07, 0.94, x, yFloor + 0.48, z, coping, 3);
    detail.box(width - 0.28, 0.05, 0.52, x, yFloor + 0.50, z, '#2c2c2c', 0);
    // Glowing amber lava-glass fire trough (finish 5 glows warmly at dusk/night, subtle dark amber midday)
    detail.box(width - 0.42, 0.07, 0.26, x, yFloor + 0.54, z, ember, 5);
    for (let i = 0; i < 10; i++) {
      const dx = ((i / 9) - 0.5) * (width - 0.52);
      const dz = ((i % 3) - 1) * 0.11;
      detail.add(leaf.clone().scale(0.08, 0.045, 0.08).translate(x + dx, yFloor + 0.55, z + dz), i % 2 ? '#68625b' : '#89847c', 0);
    }
  }

  function planter(x, z, w, d, yBase, accent = 0, height = 0.58) {
    detail.box(w, height, d, x, yBase + height * 0.5, z, darkStone, 3);
    detail.box(w + 0.09, 0.08, d + 0.09, x, yBase + height - 0.02, z, coping, 3);
    detail.box(w - 0.14, 0.05, d - 0.14, x, yBase + height, z, '#453d36', 0);
    const blobs = Math.min(10, Math.max(4, Math.round(w * 2.4)));
    for (let i = 0; i < blobs; i++) {
      const rx = (((i * 317 + 3) % 83) / 83 - 0.5) * (w - 0.24);
      const rz = (((i * 227 + 13) % 67) / 67 - 0.5) * (d - 0.18);
      const high = 0.20 + ((i * 19) % 15) * 0.014;
      detail.add(leaf.clone().scale(0.32, high, 0.30).translate(x + rx, yBase + height + high * 0.65, z + rz), greens[i % 3], 0);
      if (i % 2 === 0) {
        detail.add(leaf.clone().scale(0.10, 0.08, 0.10).translate(x + rx, yBase + height + high * 1.45, z + rz), flowers[accent % 3], 0);
      }
    }
  }

  function pergola(yFloor) {
    const left = 183.0, right = 204.2, north = 449.2, south = 453.6;
    for (const x of [left, 190.1, 197.1, right]) {
      for (const z of [north, south]) {
        detail.box(0.20, 3.05, 0.20, x, yFloor + 1.525, z, steel, 0);
        detail.box(0.30, 0.14, 0.30, x, yFloor + 0.07, z, stone, 3);
      }
    }
    for (const z of [north, south]) {
      detail.box(right - left + 0.65, 0.23, 0.24, (left + right) * 0.5, yFloor + 3.14, z, steel, 0);
    }
    for (let x = left - 0.20; x <= right + 0.22; x += 0.85) {
      detail.box(0.11, 0.13, south - north + 0.68, x, yFloor + 3.26, (north + south) * 0.5, steel, 0);
    }
    // Overhead linear architectural warm-glow light bars (finish 5)
    for (const z of [north, south]) {
      for (const x of [186.5, 193.6, 200.6]) {
        detail.box(1.10, 0.055, 0.12, x, yFloor + 3.00, z, '#f2dfa8', 5);
      }
    }
    // Lush climbing vines on corner pergola posts
    for (const [x, z] of [[left, south], [197.1, south], [right, north]]) {
      for (let i = 0; i < 6; i++) {
        detail.add(leaf.clone().scale(0.26, 0.38, 0.26).translate(x + Math.sin(i * 1.9) * 0.15, yFloor + 0.55 + i * 0.44, z + 0.10), greens[i % 3], 0);
      }
    }
  }

  // =========================================================================
  // 1. WATERTIGHT UPPER COLLARS & SUNKEN COURTYARD SHELLS (ALWAYS VISIBLE)
  // =========================================================================
  const wUp = upperY(198, 459.5), wFl = floorY(198, 451.0);
  const eUp = upperY(246, 459.5), eFl = floorY(246, 449.0);

  // --- WEST PIT WATERTIGHT COLLAR (seals terrain cutout x: 172.2..222.2, z: 445.6..460.6) ---
  // South upper promenade collar (z: 458.55 .. 460.85)
  slab(shell, 172.0, 222.4, 458.55, 460.85, wUp, 0.42, '#b9b4aa', 4);
  // West upper collar (x: 172.0 .. 174.65), leaving open cutout for West Staircase (z: 447.2..450.2)
  slab(shell, 172.0, 174.65, 445.15, 447.25, wUp, 0.42, '#b9b4aa', 4);
  slab(shell, 172.0, 174.65, 450.15, 458.60, wUp, 0.42, '#b9b4aa', 4);
  // East upper entry deck (x: 216.2 .. 222.4, z: 454.3 .. 458.65 — hosts MEMORIAL UNION totem at [217, 454])
  slab(shell, 216.2, 222.4, 454.30, 458.65, wUp, 0.42, trim, 3);
  // East retaining garden strip alongside central PMU grand stairs (x: 221.15 .. 222.45, z: 445.15 .. 454.35)
  slab(shell, 221.15, 222.45, 445.15, 454.35, wUp, 0.42, '#536847', 0);

  // Sunken West Terrace brick floor (1.70 m below upper promenade)
  brickFloor(174.55, 221.25, 445.15, 458.65, wFl);

  // West Terrace vertical Indiana limestone retaining walls + bronze guardrails
  retainingWallX(174.6, 216.2, 458.60, wUp, wFl, -1, true);          // South wall facing State St promenade
  retainingWallZ(174.6, 445.18, 447.22, wUp, wFl, 1, true);          // West wall north of west stairs
  retainingWallZ(174.6, 450.20, 456.40, wUp, wFl, 1, true);          // West wall between west stairs & ADA ramp
  retainingWallZ(216.2, 454.30, 458.60, wUp, wFl, -1, true);         // West edge of upper East entry deck
  retainingWallZ(221.2, 445.18, 454.35, wUp, wFl, -1, true);         // East retaining wall beside central stairs
  // Solid masonry bulkhead supporting the East upper entry deck behind the top stair riser
  shell.box(5.0, (wUp - wFl), 0.36, 218.7, (wUp + wFl) * 0.5 - 0.02, 454.48, stone, 3);

  // West Terrace descending Indiana limestone staircases & accessible SW sloped ramp
  stairsX(172.2, 175.8, 447.22, 450.18, wUp, wFl, 9);                // West stairs descending EAST
  stairsZ(216.5, 220.4, 454.30, 450.20, wUp, wFl, 10);               // East stairs descending NORTH from totem deck
  rampX(174.8, 188.0, 456.45, 458.42, wUp, wFl);                     // Accessible SW sloped limestone ramp

  // PMU West Wing basement / ground-floor masonry plinth & glowing Atlas Family Marketplace doors
  shell.box(46.8, 3.05, 0.36, 198.0, wFl + 1.48, 445.12, stone, 3);
  shell.box(46.8, 0.18, 0.46, 198.0, wFl + 2.86, 445.22, coping, 3);
  for (const x of [181.5, 187.5, 194.8, 203.2, 211.6]) {
    marketplaceDoorBay(x, 445.20, 3.75, wFl);
  }
  for (const x of [178.4, 184.5, 191.1, 199.0, 207.4, 215.0]) {
    wallLantern(x, 445.24, wFl);
  }

  // --- EAST PIT WATERTIGHT COLLAR (seals terrain cutout x: 232.2..257.2, z: 440.6..460.6) ---
  // South upper promenade collar (z: 458.55 .. 460.85)
  slab(shell, 232.0, 257.4, 458.55, 460.85, eUp, 0.42, '#b9b4aa', 4);
  // West upper garden/balustrade apron alongside central PMU grand portico (x: 232.0 .. 235.65)
  slab(shell, 232.0, 235.65, 440.05, 458.60, eUp, 0.42, '#536847', 0);
  slab(shell, 232.0, 235.65, 455.60, 458.60, eUp + 0.01, 0.38, trim, 3);
  // East upper walkway collar alongside east path (x: 256.25 .. 257.45)
  slab(shell, 256.25, 257.45, 440.05, 458.60, eUp, 0.42, '#b9b4aa', 4);

  // Sunken East Terrace brick floor (1.70 m below upper promenade)
  brickFloor(235.55, 256.35, 440.05, 458.65, eFl);

  // East Terrace vertical Indiana limestone retaining walls + bronze guardrails (split around both staircases!)
  retainingWallX(239.0, 246.3, 458.60, eUp, eFl, -1, true);          // South wall between the two East staircases
  retainingWallX(249.5, 256.3, 458.60, eUp, eFl, -1, true);          // South wall east of East staircase
  retainingWallZ(235.6, 440.10, 458.60, eUp, eFl, 1, true);          // West retaining wall beside central portico
  retainingWallZ(256.3, 444.70, 458.60, eUp, eFl, -1, true);         // East retaining wall beside east walkway

  // East Terrace TWO real OSM descending Indiana limestone staircases
  const eMid = (eUp + eFl) * 0.5;
  stairsZ(235.9, 238.9, 458.45, 455.20, eUp, eMid, 5);               // West staircase upper flight
  slab(shell, 235.85, 238.95, 453.40, 455.25, eMid, eMid - eFl + 0.14, trim, 3); // Intermediate landing
  stairsZ(235.9, 238.9, 453.40, 450.40, eMid, eFl, 5);               // West staircase lower flight
  stairsZ(246.4, 249.4, 458.45, 454.20, eUp, eFl, 10);               // East single-flight staircase

  // PMU East Wing basement / ground-floor masonry plinth & glowing Atlas Family Marketplace doors
  shell.box(16.6, 3.05, 0.36, 243.8, eFl + 1.48, 440.02, stone, 3);
  shell.box(16.6, 0.18, 0.46, 243.8, eFl + 2.86, 440.12, coping, 3);
  for (const x of [238.2, 243.4, 248.6]) {
    marketplaceDoorBay(x, 440.10, 3.65, eFl);
  }
  for (const x of [236.0, 240.8, 246.0, 250.8]) {
    wallLantern(x, 440.14, eFl);
  }
  // Walk-up dining service window bay on PMU's protruding NE wing face (z = 444.70)
  shell.box(5.4, 3.05, 0.32, 253.8, eFl + 1.48, 444.64, stone, 3);
  marketplaceDoorBay(253.8, 444.70, 3.20, eFl);

  // Built-in limestone outdoor performance stage on East Terrace (tucked south of NE bay)
  const stX = 253.6, stZ = 447.9;
  shell.box(4.4, 0.36, 3.0, stX, eFl + 0.18, stZ, stone, 3);
  shell.box(4.46, 0.06, 3.06, stX, eFl + 0.37, stZ, '#7c7b77', 4);
  shell.box(4.1, 0.18, 0.34, stX, eFl + 0.09, stZ + 1.66, trim, 3);

  // Integrated lower 18-inch limestone seat walls inside the sunken West Terrace south edge
  for (const [cx, w] of [[193.2, 7.6], [202.8, 8.2], [211.8, 6.4]]) {
    seatWall(cx, 457.75, w, 0.62, 0.46, wFl);
  }

  // =========================================================================
  // 2. SUNKEN PATIO DINING, PERGOLA, FIRE-PIT LOUNGES & PLANTERS (CULLED FAR)
  // =========================================================================
  // --- WEST TERRACE FURNISHINGS (all grounded cleanly on sunken brick floor wFl) ---
  pergola(wFl);
  for (const x of [185.6, 189.6, 193.6, 197.6, 201.6]) {
    diningSet(x, 451.4, wFl);
  }
  // Sunny west dining cluster with market umbrella
  diningSet(179.0, 452.6, wFl);
  umbrella(179.0, 452.6, wFl, 3.15);

  // West Fire-Pit Lounge Zone (plush outdoor sofas + glowing linear fire table + twin umbrellas)
  umbrella(207.8, 449.2, wFl, 3.25);
  umbrella(213.8, 449.2, wFl, 3.25);
  sofa(210.4, 449.8, wFl, 3.90, 0);
  sofa(210.4, 453.1, wFl, 3.45, Math.PI);
  fireTable(210.4, 451.45, wFl, 3.55);

  // West Terrace terraced planters & upper promenade stone benches
  planter(177.8, 455.2, 1.85, 0.95, wFl, 0);
  planter(190.2, 456.6, 1.80, 0.80, wFl, 2);
  planter(200.4, 456.6, 1.90, 0.80, wFl, 0);
  planter(214.6, 455.8, 1.65, 0.90, wFl, 1);
  planter(206.4, 447.6, 1.05, 0.80, wFl, 1);
  // Upper promenade benches overlooking the sunken West Terrace
  stoneBench(193.6, 461.4, 2.20, upperY(193.6, 461.4));
  stoneBench(207.2, 461.4, 2.20, upperY(207.2, 461.4));

  // --- EAST TERRACE FURNISHINGS (all grounded cleanly on sunken brick floor eFl) ---
  diningSet(241.8, 445.6, eFl);
  diningSet(247.6, 445.6, eFl);
  diningSet(242.2, 451.4, eFl);
  diningSet(252.6, 453.0, eFl);
  umbrella(241.8, 445.6, eFl, 3.05);
  umbrella(247.6, 445.6, eFl, 3.05);
  umbrella(252.6, 453.0, eFl, 2.95);

  // East Fire-Pit Lounge Zone tucked cleanly between the two descending staircases
  sofa(242.6, 454.1, eFl, 2.65, 0);
  sofa(242.6, 457.0, eFl, 2.50, Math.PI);
  fireTable(242.6, 455.55, eFl, 2.25);

  // East Terrace planters & upper promenade stone bench
  planter(237.2, 443.4, 1.15, 0.90, eFl, 1);
  planter(250.8, 443.2, 1.15, 0.90, eFl, 2);
  planter(254.9, 456.8, 1.05, 1.85, eFl, 0);
  stoneBench(251.2, 461.3, 2.30, upperY(251.2, 461.3));

  post6.dispose();
  leaf.dispose();

  const shellModel = shell.finish('Purdue Memorial Union sunken terraces shell');
  const detailModel = detail.finish('Purdue Memorial Union sunken terraces furnishings');

  // Distance-cull furniture/landscaping detail mesh when far away so Engineering Fountain views save ~6k tris
  const cx = 218, cz = 452;
  return function updateUnionTerraces(camPos, tier = 1) {
    if (!detailModel) return;
    const dx = camPos.x - cx, dz = camPos.z - cz;
    const maxDist = tier === 0 ? 210 : tier === 1 ? 260 : 400;
    detailModel.visible = (dx * dx + dz * dz) < maxDist * maxDist;
  };
}
