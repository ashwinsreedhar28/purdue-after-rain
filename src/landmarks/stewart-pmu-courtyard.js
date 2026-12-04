import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Palette calibrated to Purdue's 2025 Stewart Center & PMU Courtyard Improvements:
// Indiana limestone retaining/seat walls, brushed architectural concrete, warm red-clay
// bicycle-lane brick pavers with charcoal soldier-course borders, buff pedestrian paver
// accent bands, stainless steel handrails on Stewart's modern 2025 ADA ramp/stairs, and
// dark collegiate bronze handrails & Gothic portals on PMU's west entrances.
const limestone = '#bdb19f';
const limestoneLight = '#ccc1af';
const coping = '#d7cdb9';
const limestoneDark = '#8d8375';
const concrete = '#9a9e9b';
const concreteLight = '#a8aca8';
const brickBike = ['#9b5b49', '#a46350', '#8f5242', '#9e5f4d'];
const brickBorder = '#4d5156';
const paverBuff = ['#b7a994', '#c1b49f', '#ada08c'];
const stainless = '#8d969c';
const bronze = '#342f2a';
const darkSteel = '#282d30';
const cedar = '#8d5b37';
const glassWarm = '#d79e54';
const grassTop = '#526846';
const mulch = '#4b3b30';
const shrubGreens = ['#3a5b39', '#486b42', '#557748'];
const ledWarm = '#f3cc7a';

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

// Suppress flat 2D OSM footway / steps / cycleway ribbons inside the renovated courtyard
// (z = 342.0 .. 445.0) so our wide 2025 architectural concrete plaza, decorative brick
// paver bike lane, 3D entrance stairs, and ADA ramp render with zero Z-fighting.
export function isStewartPmuCourtyardSurface(type, mx, mz) {
  if (mx < 158.6 || mx > 176.2 || mz < 342.0 || mz > 445.0) return false;
  if (type === 'steps') return true;
  if (type === 'footway' || type === 'cycleway') {
    return mz <= 444.8;
  }
  return false;
}

// Exclusion helper for procedural benches/planters/grass tufts so random props never
// clip into our 3D steps, 2025 ADA ramp, limestone seat walls, or wide paved courtyard.
export function isStewartPmuCourtyardZone(x, z) {
  if (x >= 147.8 && x <= 179.2 && z >= 342.0 && z <= 447.0) {
    if (x >= 158.5) return true;
    if (z >= 353.0 && z <= 404.8 && x >= 149.5) return true;
    if (z >= 430.5 && z <= 446.8 && x >= 147.8) return true;
  }
  return false;
}

// Hardscape-only exclusion (keeps procedural trees & grass tufts off the wide concrete/brick
// courtyard while preserving mature campus trees on both raised NE & SE Stewart lawns).
export function isStewartPmuHardscape(x, z) {
  // South courtyard corridor between SE raised lawn (x=164.6) and PMU west wall (x=178.6)
  if (z >= 430.8 && z <= 449.2 && x >= 164.5 && x <= 178.8) return true;
  // Main central courtyard between Stewart east entrance/ramp and PMU west wall
  if (z >= 394.4 && z <= 431.2 && x >= 159.0 && x <= 179.2) {
    // Exclude the raised SE bench lawn pocket (x = 159.4..164.6, z = 421.1..431.2)
    if (x <= 164.7 && z >= 421.0) return false;
    return true;
  }
  // North paved pedestrian + brick-bike corridor between NE raised lawn (x=163.4) and PMU NW wall (x=177.2)
  if (z >= 341.0 && z <= 394.8 && x >= 163.3 && x <= 177.5) return true;
  return false;
}

// Walkable elevation lift integrated into world.ground(x, z) so the player, NPCs, scooters,
// and trees stand/walk smoothly up Stewart's East steps & 2025 ADA ramp, up both PMU West
// staircases, and atop both raised Stewart NE & SE grass terraces.
export function stewartPmuCourtyardLift(x, z) {
  if (x < 147.5 || x > 177.5 || z < 353.2 || z > 446.8) return 0;

  // 1. Stewart Center East Entrance (door centered at x = 159.3, z = 417.7):
  //    Raised entry terrace (+0.96m), grand 6-riser stairs descending EAST (x: 163.0 -> 165.8),
  //    and the 2025 ADA sloped ramp descending NORTH along Stewart's east wall (z: 414.5 -> 397.4).
  if (x >= 159.0 && x <= 165.95 && z >= 414.4 && z <= 421.0) {
    if (x <= 163.05) return 0.96;
    if (z >= 415.0 && z <= 420.4) {
      return 0.96 * clamp01((165.85 - x) / (165.85 - 163.05));
    }
    return 0;
  }
  if (x >= 159.0 && x <= 162.75 && z >= 397.4 && z < 414.4) {
    // 2025 ADA sloped ramp descending north (+0.96m -> 0.00m) with a mid-run level rest landing
    if (z >= 406.8) return 0.50 + 0.46 * clamp01((z - 406.8) / (414.4 - 406.8));
    if (z >= 404.6) return 0.50;
    return 0.50 * clamp01((z - 397.4) / (404.6 - 397.4));
  }

  // 2. Purdue Memorial Union SW West Entrance (projecting vestibule x = 174.5, z = 425.5..430.7):
  //    Raised Gothic stoop (+0.84m) & 5-riser limestone steps descending WEST (x: 172.7 -> 170.7).
  if (x >= 170.6 && x <= 174.8 && z >= 425.4 && z <= 430.8) {
    if (x >= 172.7) return 0.84;
    if (z >= 425.8 && z <= 430.4) {
      return 0.84 * clamp01((x - 170.7) / (172.7 - 170.7));
    }
    return 0;
  }

  // 3. Purdue Memorial Union NW West Entrance (projecting vestibule x = 174.0, z = 380.9..387.2):
  //    Raised stoop (+0.72m) & 4-riser limestone steps descending WEST (x: 172.4 -> 170.8).
  if (x >= 170.7 && x <= 174.4 && z >= 380.9 && z <= 387.2) {
    if (x >= 172.4) return 0.72;
    if (z >= 381.4 && z <= 386.7) {
      return 0.72 * clamp01((x - 170.8) / (172.4 - 170.8));
    }
    return 0;
  }

  // 4. Back / NE Stewart Center Raised Grass Terrace (+0.54m plateau framed by limestone seat wall)
  if (z >= 353.6 && z <= 394.5 && x >= 149.8 && x <= 163.4) {
    return 0.54;
  }
  if (z > 394.5 && z <= 404.4 && x >= 150.7 && x <= 159.05) {
    return 0.54;
  }

  // 5. SE Stewart Center Raised Grass Terrace ("bench area" wrapping Stewart's SE corner)
  if (z >= 421.1 && z <= 431.2 && x >= 159.2 && x <= 164.65) {
    return 0.44;
  }
  if (z > 431.2 && z <= 446.2 && x >= 148.0 && x <= 164.65) {
    return 0.44;
  }

  return 0;
}

export function buildStewartPmuCourtyard(scene, world, material) {
  if (!world.buildings.some(b => b.id === 117146484) || !world.buildings.some(b => b.id === 117146490)) {
    return null;
  }

  const shell = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, material);
  const detail = landmarkBuilder(scene, { x: 0, y: 0, z: 0 }, material);

  const baseAt = (x, z) => world.ground(x, z) - stewartPmuCourtyardLift(x, z);
  const plazaY = (x, z) => baseAt(x, z) + 0.285;

  const cylGeo = new T.CylinderGeometry(1, 1, 1, 6);
  const shrubGeo = new T.IcosahedronGeometry(1, 0);

  function slab(builder, x0, x1, z0, z1, topY, thick, color, finish = 3) {
    const w = x1 - x0, d = z1 - z0;
    if (w <= 0.01 || d <= 0.01) return;
    builder.box(w, thick, d, (x0 + x1) * 0.5, topY - thick * 0.5, (z0 + z1) * 0.5, color, finish);
  }

  // Smooth terrain-conforming draped quad strip (for 2025 decorative brick-paver bands)
  function drapedStrip(builder, pts, halfW, yLift, color, finish = 1) {
    const coords = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      const nx = (bz - az) / len * halfW;
      const nz = -(bx - ax) / len * halfW;
      const segs = Math.max(1, Math.ceil(len / 3.0));
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs, t1 = (s + 1) / segs;
        const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
        const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
        const a0x = x0 - nx, a0z = z0 - nz, a1x = x0 + nx, a1z = z0 + nz;
        const b0x = x1 - nx, b0z = z1 - nz, b1x = x1 + nx, b1z = z1 + nz;
        const ya0 = plazaY(a0x, a0z) + yLift, ya1 = plazaY(a1x, a1z) + yLift;
        const yb0 = plazaY(b0x, b0z) + yLift, yb1 = plazaY(b1x, b1z) + yLift;
        coords.push(
          a0x, ya0, a0z, b0x, yb0, b0z, a1x, ya1, a1z,
          a1x, ya1, a1z, b0x, yb0, b0z, b1x, yb1, b1z
        );
      }
    }
    if (!coords.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    g.computeVertexNormals();
    builder.add(g, color, finish);
  }

  // Smooth seamless raised lawn mesh hugging underlying terrain cleanly inside limestone walls
  function drapedLawnCap(x0, x1, z0, z1, lift) {
    const nx = Math.max(2, Math.round((x1 - x0) / 3.5));
    const nz = Math.max(2, Math.round((z1 - z0) / 3.5));
    const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    const coords = [];
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const ax = x0 + i * dx, bx = ax + dx;
        const az = z0 + j * dz, bz = az + dz;
        const y00 = plazaY(ax, az) + lift;
        const y10 = plazaY(bx, az) + lift;
        const y01 = plazaY(ax, bz) + lift;
        const y11 = plazaY(bx, bz) + lift;
        coords.push(
          ax, y00, az, ax, y01, bz, bx, y10, az,
          bx, y10, az, ax, y01, bz, bx, y11, bz
        );
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    g.computeVertexNormals();
    shell.add(g, grassTop, 4);
  }

  // Raised grass terrace with continuous Indiana limestone retaining/seat walls + bullnose coping
  function buildRaisedLawn(x0, x1, z0, z1, lift, walls = {}) {
    drapedLawnCap(x0, x1, z0, z1, lift);

    const wallThick = 0.44;
    const capOverhang = 0.055;
    const capH = 0.085;
    const wallRise = 0.14; // Seat-wall coping sits ~14cm proud of lawn soil as a crisp bench curb

    function retainingRunX(rx0, rx1, rz, segLen = 4.0) {
      const n = Math.max(1, Math.round((rx1 - rx0) / segLen));
      const step = (rx1 - rx0) / n;
      for (let i = 0; i < n; i++) {
        const sx0 = rx0 + i * step, sx1 = sx0 + step;
        const smx = (sx0 + sx1) * 0.5;
        const base = plazaY(smx, rz);
        const top = base + lift + wallRise;
        const wallH = lift + wallRise + 0.55;
        shell.box(step + 0.03, wallH, wallThick, smx, top - capH - wallH * 0.5, rz, i % 2 ? limestone : limestoneLight, 3);
        shell.box(step + 0.05, capH, wallThick + capOverhang * 2, smx, top - capH * 0.5, rz, coping, 3);
      }
    }

    function retainingRunZ(rx, rz0, rz1, segLen = 4.0) {
      const n = Math.max(1, Math.round((rz1 - rz0) / segLen));
      const step = (rz1 - rz0) / n;
      for (let i = 0; i < n; i++) {
        const sz0 = rz0 + i * step, sz1 = sz0 + step;
        const smz = (sz0 + sz1) * 0.5;
        const base = plazaY(rx, smz);
        const top = base + lift + wallRise;
        const wallH = lift + wallRise + 0.55;
        shell.box(wallThick, wallH, step + 0.03, rx, top - capH - wallH * 0.5, smz, i % 2 ? limestone : limestoneLight, 3);
        shell.box(wallThick + capOverhang * 2, capH, step + 0.05, rx, top - capH * 0.5, smz, coping, 3);
      }
    }

    if (walls.east) retainingRunZ(x1 - wallThick * 0.45, z0, z1);
    if (walls.west) retainingRunZ(x0 + wallThick * 0.45, z0, z1);
    if (walls.south) retainingRunX(x0, x1, z1 - wallThick * 0.45);
    if (walls.north) retainingRunX(x0, x1, z0 + wallThick * 0.45);

    const piers = [];
    if (walls.east && walls.south) piers.push([x1 - wallThick * 0.45, z1 - wallThick * 0.45]);
    if (walls.east && walls.north) piers.push([x1 - wallThick * 0.45, z0 + wallThick * 0.45]);
    if (walls.west && walls.south) piers.push([x0 + wallThick * 0.45, z1 - wallThick * 0.45]);
    for (const [px, pz] of piers) {
      const top = plazaY(px, pz) + lift + wallRise + 0.04;
      const h = lift + wallRise + 0.58;
      shell.box(0.58, h, 0.58, px, top - 0.09 - h * 0.5, pz, limestoneDark, 3);
      shell.box(0.68, 0.09, 0.68, px, top - 0.045, pz, coping, 3);
    }

    // Subtle warm under-cap architectural LED accent bars on exposed east seat walls
    if (walls.east) {
      const span = z1 - z0;
      const count = Math.max(1, Math.floor(span / 8.5));
      for (let i = 0; i < count; i++) {
        const lz = z0 + span * (i + 0.5) / count;
        const ly = plazaY(x1, lz) + lift + wallRise - capH - 0.025;
        detail.box(0.03, 0.028, 1.8, x1 + 0.015, ly, lz, ledWarm, 6);
      }
    }
  }

  // Grounded Purdue campus slatted cedar & dark-steel bench facing +X or -X
  function campusBench(x, z, faceEast = true) {
    const y = plazaY(x, z);
    const dir = faceEast ? 1 : -1;
    for (const dz of [-0.76, 0.76]) {
      detail.box(0.46, 0.05, 0.06, x, y + 0.025, z + dz, darkSteel, 0);
      detail.box(0.05, 0.42, 0.05, x - 0.17 * dir, y + 0.21, z + dz, darkSteel, 0);
      detail.box(0.05, 0.42, 0.05, x + 0.17 * dir, y + 0.21, z + dz, darkSteel, 0);
      detail.box(0.05, 0.40, 0.05, x - 0.21 * dir, y + 0.60, z + dz, darkSteel, 0);
    }
    for (const off of [-0.14, 0, 0.14]) {
      detail.box(0.11, 0.036, 1.82, x + off * dir, y + 0.435, z, cedar, 2);
    }
    for (const bh of [0.60, 0.74]) {
      detail.box(0.036, 0.105, 1.82, x - 0.20 * dir, y + bh, z, cedar, 2);
    }
  }

  // Ornamental low evergreen shrub cluster tucked into raised terrace beds
  function shrubCluster(x, z, lift, count = 3, spread = 0.65) {
    const y = plazaY(x, z) + lift;
    for (let i = 0; i < count; i++) {
      const a = i * 2.25 + (x * 0.7 + z * 0.3);
      const r = i === 0 ? 0 : spread * (0.65 + (i % 2) * 0.35);
      const sx = x + Math.cos(a) * r;
      const sz = z + Math.sin(a) * r;
      const rad = 0.42 + (i % 2) * 0.14;
      const g = shrubGeo.clone().scale(rad * 1.15, rad * 0.78, rad * 1.15).translate(sx, y + rad * 0.42, sz);
      detail.add(g, shrubGreens[i % shrubGreens.length], 4);
    }
  }

  // 3D Staircase running along X (xTop = upper landing edge, xBot = bottom plaza edge)
  function stairsX(xTop, xBot, z0, z1, yTop, yBot, steps, railColor, addCenterRail = false) {
    const d = z1 - z0, cz = (z0 + z1) * 0.5;
    const dx = (xBot - xTop) / steps;
    const dy = (yBot - yTop) / steps;
    for (let i = 0; i < steps; i++) {
      const stTop = yTop + dy * (i + 0.5);
      const stX = xTop + dx * (i + 0.5);
      const stepH = Math.max(0.22, stTop - yBot + 0.22);
      shell.box(Math.abs(dx) + 0.04, stepH, d, stX, stTop - stepH * 0.5, cz, i % 2 ? limestone : limestoneLight, 3);
      shell.box(Math.abs(dx) + 0.06, 0.045, d + 0.02, stX, stTop + 0.008, cz, coping, 3);
    }
    const spanX = xBot - xTop;
    const absSpanX = Math.abs(spanX);
    const midX = (xTop + xBot) * 0.5;
    for (const czWall of [z0 - 0.18, z1 + 0.18]) {
      const cheekH = (yTop - yBot) + 0.36;
      shell.box(absSpanX + 0.24, cheekH * 0.62, 0.34, midX, yBot + cheekH * 0.31 - 0.10, czWall, limestone, 3);
      shell.box(absSpanX + 0.28, 0.075, 0.40, midX, yBot + cheekH * 0.62 - 0.08, czWall, coping, 3);
    }
    const spanY = yBot - yTop;
    const railLen = Math.hypot(spanX, spanY) + 0.18;
    const slopeZ = Math.atan2(spanY, spanX);
    const railZs = addCenterRail ? [z0 + 0.12, cz, z1 - 0.12] : [z0 + 0.12, z1 - 0.12];
    for (const rz of railZs) {
      const rail = new T.BoxGeometry(railLen, 0.046, 0.046)
        .rotateZ(slopeZ)
        .translate(midX, (yTop + yBot) * 0.5 + 0.88, rz);
      detail.add(rail, railColor, 0);
      for (const f of [0.06, 0.5, 0.94]) {
        const px = xTop + spanX * f;
        const py = yTop + spanY * f;
        detail.box(0.042, 0.90, 0.042, px, py + 0.45, rz, railColor, 0);
      }
    }
  }

  // Collegiate Gothic Indiana limestone doorway portal + dark-bronze double doors for PMU West entrances
  function pmuGothicPortal(wallX, cz, landingY, width = 3.2, height = 3.45) {
    shell.box(0.28, 0.12, width + 0.55, wallX - 0.10, landingY + 0.06, cz, coping, 3);
    shell.box(0.24, height + 0.38, 0.34, wallX - 0.08, landingY + (height + 0.38) * 0.5, cz - width * 0.5 - 0.14, limestoneLight, 3);
    shell.box(0.24, height + 0.38, 0.34, wallX - 0.08, landingY + (height + 0.38) * 0.5, cz + width * 0.5 + 0.14, limestoneLight, 3);
    shell.box(0.28, 0.42, width + 0.82, wallX - 0.10, landingY + height + 0.21, cz, coping, 3);
    shell.box(0.32, 0.14, width + 0.96, wallX - 0.12, landingY + height + 0.46, cz, limestone, 3);
    shell.box(0.10, height, width, wallX - 0.02, landingY + height * 0.5, cz, bronze, 0);
    for (const off of [-0.62, 0.62]) {
      shell.box(0.06, 1.95, 1.02, wallX - 0.065, landingY + 1.38, cz + off, glassWarm, 5);
      detail.box(0.07, 0.34, 1.04, wallX - 0.075, landingY + 0.22, cz + off, bronze, 0);
      detail.box(0.08, 0.045, 0.86, wallX - 0.10, landingY + 1.02, cz + off, stainless, 0);
    }
    shell.box(0.06, 0.72, width - 0.26, wallX - 0.065, landingY + 2.94, cz, glassWarm, 5);
    for (const mz of [-0.75, 0, 0.75]) {
      detail.box(0.08, 0.76, 0.06, wallX - 0.08, landingY + 2.94, cz + mz, bronze, 0);
    }
    for (const lz of [cz - width * 0.5 - 0.38, cz + width * 0.5 + 0.38]) {
      detail.box(0.22, 0.06, 0.06, wallX - 0.12, landingY + 2.38, lz, bronze, 0);
      detail.box(0.16, 0.30, 0.16, wallX - 0.20, landingY + 2.22, lz, glassWarm, 6);
      detail.box(0.22, 0.07, 0.22, wallX - 0.20, landingY + 2.40, lz, bronze, 0);
      detail.box(0.14, 0.07, 0.14, wallX - 0.20, landingY + 2.04, lz, bronze, 0);
    }
  }

  // =========================================================================
  // 1. 2025 RENOVATION DECORATIVE BRICK-PAVER BIKE LANE & PEDESTRIAN BANDS
  //    Distinct colored decorative brick pavers clearly delineate the bicycle
  //    corridor from the wide architectural concrete pedestrian courtyard.
  // =========================================================================
  const bikeCenterline = [
    [165.4, 341.2],
    [165.4, 384.5],
    [166.1, 389.5],
    [167.1, 395.0],
    [167.8, 401.0],
    [168.0, 414.0],
    [168.1, 429.0],
    [168.1, 448.6],
  ];
  const bikeXAt = z => {
    if (z <= 384.5) return 165.4;
    if (z <= 389.5) return 165.4 + 0.7 * ((z - 384.5) / 5.0);
    if (z <= 395.0) return 166.1 + 1.0 * ((z - 389.5) / 5.5);
    if (z <= 401.0) return 167.1 + 0.7 * ((z - 395.0) / 6.0);
    if (z <= 414.0) return 167.8 + 0.2 * ((z - 401.0) / 13.0);
    return 168.0 + 0.1 * clamp01((z - 414.0) / 15.0);
  };
  // Charcoal slate soldier-course borders flanking the red-clay bicycle track
  drapedStrip(shell, bikeCenterline, 1.18, 0.014, brickBorder, 1);
  // Warm Purdue terracotta red-clay brick bicycle pathway surface
  drapedStrip(shell, bikeCenterline, 0.96, 0.022, brickBike[0], 1);
  // Subtle alternating tonal brick panels down the bike lane for stylized realism
  for (let z = 344; z < 446; z += 5.5) {
    const z2 = Math.min(448, z + 2.6);
    drapedStrip(shell, [[bikeXAt(z), z], [bikeXAt(z2), z2]], 0.94, 0.025, brickBike[Math.floor(z) % brickBike.length], 1);
  }
  // Crisp dashed center divider on the 2-way bicycle pathway
  for (let z = 345; z < 445; z += 4.2) {
    const z2 = z + 1.5;
    drapedStrip(detail, [[bikeXAt(z), z], [bikeXAt(z2), z2]], 0.052, 0.030, '#d8d5cc', 2);
  }

  // Buff/sandstone decorative brick pedestrian accent bands framing entrances
  for (const [zA, zB, xA, xB] of [
    [415.1, 420.3, 165.7, 178.4], // Stewart East Entrance crosswalk band
    [425.7, 430.5, 165.0, 171.2], // PMU SW Entrance apron band
    [381.4, 386.6, 163.8, 171.2], // PMU NW Entrance apron band
    [396.2, 399.0, 162.8, 178.4], // Stewart ADA ramp north arrival band
  ]) {
    const midZ = (zA + zB) * 0.5;
    drapedStrip(shell, [[xA, midZ], [xB, midZ]], (zB - zA) * 0.5, 0.011, paverBuff[Math.floor(midZ) % paverBuff.length], 1);
  }

  // Sleek dark-bronze modern Purdue courtyard bollards separating the bike lane from entry zones
  for (const [bx, bz] of [
    [169.55, 412.2], [169.55, 422.4], [169.60, 433.0], [169.60, 442.0],
    [169.00, 394.5], [167.00, 377.5], [167.00, 362.0], [167.00, 348.0],
  ]) {
    const by = plazaY(bx, bz);
    const post = cylGeo.clone().scale(0.068, 0.88, 0.068).translate(bx, by + 0.44, bz);
    detail.add(post, bronze, 0);
    const ring = cylGeo.clone().scale(0.072, 0.05, 0.072).translate(bx, by + 0.78, bz);
    detail.add(ring, ledWarm, 6);
  }

  // =========================================================================
  // 2. STEWART CENTER EAST ENTRANCE — 2025 RENOVATED STEPS, TERRACE,
  //    ADA SLOPED RAMP & INTEGRATED FIXED INDIANA LIMESTONE SEATING
  // =========================================================================
  const stewBaseY = plazaY(161.2, 417.7);
  const stewTopY = stewBaseY + 0.96;
  const stewFootY = plazaY(165.9, 417.7);

  // Raised East Entrance architectural concrete & limestone terrace landing
  slab(shell, 159.05, 163.10, 414.45, 420.95, stewTopY, 1.35, concreteLight, 3);
  slab(shell, 162.75, 163.16, 414.40, 421.00, stewTopY + 0.015, 0.09, coping, 3);
  slab(shell, 159.05, 163.16, 420.62, 421.02, stewTopY + 0.015, 0.09, coping, 3);
  // Wide 6-riser grand concrete/limestone entrance steps descending EAST onto the courtyard
  stairsX(163.05, 165.85, 415.1, 420.3, stewTopY, stewFootY, 6, stainless, true);

  // Modern architectural steel & glass entry canopy projecting cleanly over Stewart's East Door
  const doorY = stewTopY;
  shell.box(1.95, 0.16, 4.35, 160.20, doorY + 3.58, 417.7, darkSteel, 0);
  shell.box(1.85, 0.04, 4.15, 160.20, doorY + 3.50, 417.7, concreteLight, 3);
  for (const cz of [415.9, 419.5]) {
    const rod = new T.BoxGeometry(1.75, 0.032, 0.032).rotateZ(-0.46).translate(160.05, doorY + 4.02, cz);
    detail.add(rod, stainless, 0);
  }
  detail.box(0.18, 0.03, 3.2, 160.15, doorY + 3.47, 417.7, ledWarm, 6);

  // 2025 Renovated Stewart East ADA Sloped Ramp running NORTH along Stewart's east facade
  // from the raised East Landing (z = 414.45, +0.96m) down to the courtyard (z = 397.45, 0.00m)
  const rampX0 = 159.05, rampX1 = 162.45;
  const rampSegs = 12;
  const rampZStart = 414.45, rampZEnd = 397.45;
  const rampDz = (rampZEnd - rampZStart) / rampSegs;
  for (let i = 0; i < rampSegs; i++) {
    const zA = rampZStart + rampDz * i;
    const zB = rampZStart + rampDz * (i + 1);
    const zm = (zA + zB) * 0.5;
    const lift = stewartPmuCourtyardLift(161.0, zm);
    const top = plazaY(161.0, zm) + lift;
    const h = Math.max(0.24, lift + 0.52);
    shell.box(rampX1 - rampX0, h, Math.abs(rampDz) + 0.06, (rampX0 + rampX1) * 0.5, top - h * 0.5, zm, concrete, 3);
    shell.box(0.22, h + 0.14, Math.abs(rampDz) + 0.06, rampX1 + 0.08, top + 0.14 - (h + 0.14) * 0.5, zm, limestone, 3);
    shell.box(0.26, 0.065, Math.abs(rampDz) + 0.08, rampX1 + 0.08, top + 0.14, zm, coping, 3);
  }
  const rampYTop = plazaY(161.0, rampZStart) + 0.96;
  const rampYMid = plazaY(161.0, 405.7) + 0.50;
  const rampYBot = plazaY(161.0, rampZEnd);
  for (const [z0, y0, z1, y1] of [
    [rampZStart, rampYTop, 406.8, rampYMid],
    [406.8, rampYMid, 404.6, rampYMid],
    [404.6, rampYMid, rampZEnd, rampYBot],
  ]) {
    const spanZ = z1 - z0, spanY = y1 - y0;
    const rLen = Math.hypot(spanZ, spanY);
    const pitch = Math.atan2(spanY, Math.abs(spanZ)) * (spanZ < 0 ? 1 : -1);
    for (const rx of [rampX0 + 0.16, rampX1 - 0.06]) {
      const rail = new T.BoxGeometry(0.044, 0.044, rLen)
        .rotateX(pitch)
        .translate(rx, (y0 + y1) * 0.5 + 0.88, (z0 + z1) * 0.5);
      detail.add(rail, stainless, 0);
      for (const f of [0.08, 0.5, 0.92]) {
        detail.box(0.038, 0.88, 0.038, rx, y0 + spanY * f + 0.44, z0 + spanZ * f, stainless, 0);
      }
    }
  }

  // Signature 2025 Renovation feature: FIXED INDIANA LIMESTONE SEATING integrated along
  // the courtyard-facing (east) flank of the Stewart East ADA ramp!
  for (const [sz0, sz1, benchH] of [
    [407.6, 413.4, 0.50],
    [400.2, 406.4, 0.48],
  ]) {
    const smz = (sz0 + sz1) * 0.5;
    const sw = sz1 - sz0;
    const base = plazaY(162.95, smz);
    shell.box(0.72, benchH + 0.25, sw, 162.88, base + benchH - (benchH + 0.25) * 0.5, smz, limestoneLight, 3);
    shell.box(0.78, 0.08, sw + 0.06, 162.90, base + benchH + 0.01, smz, coping, 3);
    for (const offX of [-0.14, 0.0, 0.14]) {
      detail.box(0.11, 0.035, sw - 0.55, 162.92 + offX, base + benchH + 0.062, smz, cedar, 2);
    }
    detail.box(0.03, 0.028, sw - 0.8, 163.26, base + 0.12, smz, ledWarm, 6);
  }

  // =========================================================================
  // 3. PURDUE MEMORIAL UNION (PMU) WEST ENTRANCES — 3D LIMESTONE STEPS,
  //    RAISED ENTRY STOOPS & COLLEGIATE GOTHIC PORTALS
  // =========================================================================
  // A. PMU SW West Entrance (foreground right of user's view: vestibule x = 174.5, z = 425.5..430.7)
  const pmuSwFootY = plazaY(170.6, 428.1);
  const pmuSwTopY = plazaY(173.6, 428.1) + 0.84;
  slab(shell, 172.65, 174.58, 425.45, 430.75, pmuSwTopY, 1.25, limestoneLight, 3);
  slab(shell, 172.60, 174.58, 425.40, 430.80, pmuSwTopY + 0.015, 0.08, coping, 3);
  stairsX(172.70, 170.70, 425.85, 430.35, pmuSwTopY, pmuSwFootY, 5, bronze, true);
  pmuGothicPortal(174.50, 428.1, pmuSwTopY, 3.1, 3.45);

  // B. PMU NW West Entrance (vestibule x = 174.0, z = 380.9..387.2)
  const pmuNwFootY = plazaY(170.7, 384.05);
  const pmuNwTopY = plazaY(173.2, 384.05) + 0.72;
  slab(shell, 172.35, 174.08, 381.0, 387.1, pmuNwTopY, 1.12, limestoneLight, 3);
  slab(shell, 172.30, 174.08, 380.95, 387.15, pmuNwTopY + 0.015, 0.08, coping, 3);
  stairsX(172.40, 170.80, 381.55, 386.55, pmuNwTopY, pmuNwFootY, 4, bronze, true);
  pmuGothicPortal(174.00, 384.05, pmuNwTopY, 3.2, 3.40);

  // C. Crisp Indiana limestone foundation planting curb along PMU's mid-west wall (between entrances)
  {
    const base = plazaY(178.0, 414.0);
    slab(shell, 177.25, 178.95, 403.6, 425.1, base + 0.34, 0.56, mulch, 4);
    shell.box(0.28, 0.58, 21.6, 177.25, base + 0.38 - 0.29, 414.35, limestone, 3);
    shell.box(0.34, 0.075, 21.7, 177.25, base + 0.41, 414.35, coping, 3);
    for (const sz of [406.5, 411.5, 416.8, 422.0]) {
      shrubCluster(178.05, sz, 0.34, 3, 0.55);
    }
  }

  // =========================================================================
  // 4. RAISED STEWART CENTER GRASS TERRACES (BACK / NE LAWN + SE BENCH LAWN)
  // =========================================================================
  // A. Back / NE Stewart Center Raised Grass Terrace (+0.54m above the bike/pedestrian corridor)
  buildRaisedLawn(150.2, 163.4, 353.8, 394.4, 0.54, { east: true, south: true, north: true });
  // Alcove pocket tucked north of Stewart's SE wing (west of ADA ramp), sealed with limestone east curb
  buildRaisedLawn(150.8, 159.05, 394.4, 404.3, 0.54, { east: true, south: false, north: false });
  for (const [sx, sz] of [
    [161.6, 392.4], [156.5, 392.4], [161.6, 376.0], [161.6, 356.2], [153.5, 399.5],
  ]) {
    shrubCluster(sx, sz, 0.54, 3, 0.72);
  }

  // B. SE Stewart Center Raised Grass Terrace ("bench area" wrapping Stewart's SE corner)
  //    Leaves a generous 2.2m clear concrete promenade between the limestone seat wall (x=164.6)
  //    and the brick bike lane west border (x=166.9), with grounded campus benches tucked cleanly
  //    along the limestone retaining/seat wall facing the courtyard!
  buildRaisedLawn(159.4, 164.60, 421.1, 431.2, 0.44, { east: true, north: true });
  buildRaisedLawn(148.2, 164.60, 431.2, 446.2, 0.44, { east: true, south: true, west: true });
  campusBench(165.06, 424.3, true);
  campusBench(165.06, 428.8, true);
  campusBench(165.06, 436.2, true);
  campusBench(165.06, 441.4, true);
  for (const [sx, sz] of [
    [161.0, 422.7], [163.0, 422.8], [161.2, 429.4], [162.8, 444.2], [154.0, 444.2], [150.2, 434.5],
  ]) {
    shrubCluster(sx, sz, 0.44, 3, 0.65);
  }

  cylGeo.dispose();
  shrubGeo.dispose();

  const shellModel = shell.finish('Stewart-PMU Courtyard 2025 architectural shell');
  const detailModel = detail.finish('Stewart-PMU Courtyard 2025 furnishings');

  const cx = 166.5, cz = 408.0;
  return function updateStewartPmuCourtyard(camPos, tier = 1) {
    const dx = camPos.x - cx, dz = camPos.z - cz;
    const d2 = dx * dx + dz * dz;
    const shellMax = tier === 0 ? 230 : tier === 1 ? 305 : 410;
    const detailMax = tier === 0 ? 155 : tier === 1 ? 215 : 300;
    if (shellModel) shellModel.visible = d2 < shellMax * shellMax;
    if (detailModel) detailModel.visible = d2 < detailMax * detailMax;
  };
}
