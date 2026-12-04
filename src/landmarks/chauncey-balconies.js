import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VERVE_ID, VERVE_HEIGHT } from './verve.js';

// Verified real-world 3D private balconies across Chauncey Village / Chauncey Hill apartment buildings.
// Audited against high-res aerial orthophotos & property architectural specs:
//   - Hi ViNE (860826644) has its balconies built directly into src/landmarks/hivine.js.
//   - Campus Edge on Pierce (886359911) already models end-wall balconies in src/landmarks/edge.js.
//   - EVER West Lafayette (-3150) already models courtyard patio balconies & Salisbury stoops in src/landmarks/ever.js.
//   - Historic/retail blocks (Von's/Harry's, Greyhouse, Brothers, Target/308 on State, Chauncey Hill Mall,
//     Chase, City Hall, Library) genuinely have NO projecting balconies and are intentionally excluded.
// All verified balconies below are batched into ONE single merged mesh (1 draw call total, distance-culled).

const PALETTES = {
  // Contemporary light concrete deck + matte-black steel & tinted glass rail (Chauncey Square, Hub, VERVE, RISE)
  modernGlass: {
    slab: '#c9c4ba',
    fascia: '#2b3036',
    rail: '#1c2025',
    infill: '#4c6370',
    infillFin: 6,
    frame: '#1a1e23',
    glassCool: '#465c68',
    glassWarm: '#dfa657',
  },
  // Warm tan/limestone slab + dark bronze/charcoal picket rail (Granite/N by NW, University Terrace, Crossing, State St Towers)
  warmBrick: {
    slab: '#cfc6b6',
    fascia: '#3a342e',
    rail: '#222428',
    infill: '#2e3338',
    infillFin: 0,
    frame: '#23262b',
    glassCool: '#4b606b',
    glassWarm: '#e3ae60',
  },
  // High-rise dark bronze/gunmetal steel + sleek blue-gray architectural glass (RISE on Chauncey)
  highRise: {
    slab: '#8d9298',
    fascia: '#22262c',
    rail: '#181c21',
    infill: '#5a7484',
    infillFin: 6,
    frame: '#181b20',
    glassCool: '#496373',
    glassWarm: '#e6b262',
  },
};

function createBalconyBatcher() {
  const parts = [];

  function add(source, color, finish = 0) {
    const geo = source.index ? source.toNonIndexed() : source;
    if (geo !== source) source.dispose();
    geo.deleteAttribute('uv');
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(geo);
  }

  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function plane(w, h, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  // Place one ultra-lean, crisp 3D balcony anchored on wall point (wx, yFloor, wz) facing outward normal (nx, nz).
  // 5 boxes + 2 planes (~64 tris) per balcony so all Chauncey balconies stay ultra-light (~22k tris total, 1 draw call).
  function addBalcony(wx, yFloor, wz, nx, nz, w, depth, pal, seed, opts = {}) {
    const yaw = Math.atan2(nx, nz);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const pt = (u, y, d) => [wx + rx * u + nx * d, y, wz + rz * u + nz * d];
    const out0 = opts.outBase ?? 0.04;
    const railH = opts.railH ?? 1.02;
    const dFront = out0 + depth - 0.05;

    // 1) Cantilevered concrete slab
    box(w, 0.19, depth, ...pt(0, yFloor - 0.095, out0 + depth * 0.5), pal.slab, 4, yaw);

    // 2) Dark steel top handrail + 2 side return balustrade panels (combining rail & side frame cleanly)
    box(w + 0.04, 0.06, 0.06, ...pt(0, yFloor + railH, dFront), pal.rail, 0, yaw);
    for (const side of [-1, 1]) {
      const su = side * (w * 0.5 - 0.035);
      box(0.055, railH, depth, ...pt(su, yFloor + railH * 0.5, out0 + depth * 0.5), pal.infillFin === 6 ? pal.infill : pal.rail, pal.infillFin, yaw);
    }

    // 3) Front balustrade: sleek tinted glass panel or dark architectural rail screen
    box(w - 0.10, railH - 0.12, 0.045, ...pt(0, yFloor + railH * 0.50, dFront - 0.01), pal.infill, pal.infillFin, yaw);

    // 4) Optional sliding glass patio door against the host building wall (2 lean planes = 4 tris!)
    if (!opts.skipDoor) {
      const doorW = Math.min(w - 0.36, 2.05);
      const doorH = opts.doorH ?? 2.12;
      const lit = ((seed * 17 + 5) % 5 + 5) % 5 < 2;
      const gCol = lit ? pal.glassWarm : pal.glassCool;
      const gFin = lit ? 5 : 6;
      plane(doorW + 0.14, doorH + 0.10, ...pt(0, yFloor + doorH * 0.5 + 0.02, out0 + 0.03), pal.frame, 0, yaw);
      plane(doorW, doorH, ...pt(0, yFloor + doorH * 0.5 + 0.02, out0 + 0.046), gCol, gFin, yaw);
    }

    // 5) Optional covered overhang soffit on top floor (e.g. University Terrace covered balconies)
    if (opts.coveredRoof) {
      box(w + 0.06, 0.15, depth + 0.06, ...pt(0, yFloor + 2.55, out0 + depth * 0.52), pal.slab, 4, yaw);
    }
  }

  function finish(scene, finishMaterial) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    const mesh = new T.Mesh(merged, finishMaterial);
    mesh.name = 'Chauncey Verified 3D Balconies';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    return mesh;
  }

  return { addBalcony, finish };
}

// Compute verified outward normal for edge i of a building ring (auto-corrects CW vs CCW winding!).
function edgeInfo(world, building, edgeIdx) {
  const ring = building.ring;
  const a = ring[edgeIdx];
  const b = ring[(edgeIdx + 1) % ring.length];
  if (!a || !b) return null;
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 3.0) return null;
  const tx = dx / len, tz = dz / len;
  // Signed area check in XZ: clockwise has area < 0 or > 0 depending on axis; probe world.buildingAt directly to be 100% certain!
  let nx = tz, nz = -tx;
  const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
  const hitPos = world.buildingAt(mx + nx * 1.0, mz + nz * 1.0);
  const hitNeg = world.buildingAt(mx - nx * 1.0, mz - nz * 1.0);
  if (hitPos && hitPos.id === building.id && (!hitNeg || hitNeg.id !== building.id)) {
    nx = -nx;
    nz = -nz;
  }
  return { a, b, len, tx, tz, nx, nz };
}

// Populate stacked balconies along a single building edge, skipping any slot obstructed by an adjacent building.
function populateEdge(batch, world, building, edgeIdx, cfg) {
  const e = edgeInfo(world, building, edgeIdx);
  if (!e) return;
  const { a, len, tx, tz, nx, nz } = e;
  const marginStart = cfg.marginStart ?? 2.6;
  const marginEnd = cfg.marginEnd ?? 2.6;
  const usable = len - marginStart - marginEnd;
  if (usable < 2.4) return;

  const pal = PALETTES[cfg.palette || 'modernGlass'];
  const w = cfg.width ?? 3.35;
  const depth = cfg.depth ?? 1.28;
  const step = cfg.step ?? 8.2;
  const count = cfg.slots ? cfg.slots.length : Math.max(1, Math.floor(usable / step) + 1);
  const actualStep = count > 1 ? usable / (count - 1) : 0;

  for (let i = 0; i < count; i++) {
    const s = cfg.slots
      ? cfg.slots[i]
      : count === 1
        ? marginStart + usable * 0.5
        : marginStart + i * actualStep;
    if (s < 1.4 || s > len - 1.4) continue;
    // Check explicit exclusion ranges (e.g., RISE gold vertical sign or corner signage)
    if (cfg.exclude && cfg.exclude.some(([s0, s1]) => s >= s0 && s <= s1)) continue;

    const wx = a[0] + tx * s;
    const wz = a[1] + tz * s;
    // Safety probe: skip if outward space is blocked by another building
    const neighbor = world.buildingAt(wx + nx * (depth + 0.55), wz + nz * (depth + 0.55));
    if (neighbor && neighbor.id !== building.id) continue;

    const gy = cfg.useBuildingY ? building.y : world.ground(wx + nx * 0.6, wz + nz * 0.6);
    const yStart = cfg.yStartAbs ?? (gy + (cfg.firstFloorOffset ?? 4.25));
    const maxTop = building.top - (cfg.topClearance ?? 2.35);
    const floorH = cfg.floorH ?? 2.85;
    const maxFloors = cfg.maxFloors ?? 8;

    for (let f = 0; f < maxFloors; f++) {
      const yF = yStart + f * floorH;
      if (yF > maxTop) break;
      const isTop = (f === maxFloors - 1) || (yF + floorH > maxTop);
      batch.addBalcony(wx, yF, wz, nx, nz, w, depth, pal, building.id + edgeIdx * 31 + i * 17 + f * 7, {
        outBase: cfg.outBase ?? 0.04,
        skipDoor: cfg.skipDoor ?? false,
        coveredRoof: (cfg.coveredTop ?? false) && isTop,
      });
    }
  }
}

// Bespoke VERVE West Lafayette (1424680532) cantilevered dark-steel & glass balconies aligned to verve.js floor grid!
function addVerveBalconies(batch, world) {
  const b = world.buildings.find(entry => entry.id === VERVE_ID);
  if (!b || b.ring.length !== 4) return;
  const [north, east, south, corner] = b.ring;
  const point = (u, v) => [
    (corner[0] * (1 - u) + south[0] * u) * (1 - v) + (north[0] * (1 - u) + east[0] * u) * v,
    (corner[1] * (1 - u) + south[1] * u) * (1 - v) + (north[1] * (1 - u) + east[1] * u) * v,
  ];
  const podium = b.y + 6.15;
  const roof = b.y + VERVE_HEIGHT;
  const floorH = (roof - podium - 0.7) / 5;
  const pal = PALETTES.modernGlass;

  // Helper matching verve.js outer(a, b) outward normal & coordinates
  function addAlong(pA, pB, fractions, seedBase) {
    const a = point(...pA), c = point(...pB);
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len, tz = dz / len;
    // Match verve.js outer() normal = (-(pb.z - pa.z)/len, (pb.x - pa.x)/len)
    let nx = -tz, nz = tx;
    const midX = (a[0] + c[0]) * 0.5, midZ = (a[1] + c[1]) * 0.5;
    const center = point(0.5, 0.5);
    // Ensure normal points outward away from building center for exterior walls
    if ((midX - center[0]) * nx + (midZ - center[1]) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    for (let idx = 0; idx < fractions.length; idx++) {
      const s = fractions[idx] * len;
      const wx = a[0] + tx * s;
      const wz = a[1] + tz * s;
      for (let f = 0; f < 5; f++) {
        const yF = podium + f * floorH + 0.10;
        batch.addBalcony(wx, yF, wz, nx, nz, 3.3, 1.22, pal, seedBase + idx * 19 + f * 7, {
          outBase: 0.44, // clears verve.js 0.40..0.53 window plane cleanly!
          skipDoor: true,
        });
      }
    }
  }

  // S Chauncey Ave front facade (corner -> north): skip vertical "verve" sign at u=0.06..0.16!
  addAlong([0, 0], [0, 1], [0.28, 0.50, 0.72, 0.89], 7100);
  // W Wood St south-west wing (corner -> [0.55, 0])
  addAlong([0, 0], [0.55, 0], [0.22, 0.54, 0.82], 7200);
  // W Wood St south-east wing ([0.80, 0] -> [1, 0])
  addAlong([0.80, 0], [1, 0], [0.50], 7300);
  // East wing ([1, 0] -> [1, 1])
  addAlong([1, 0], [1, 1], [0.18, 0.46, 0.76], 7400);
  // North wing east & west segments
  addAlong([1, 1], [0.55, 1], [0.30, 0.70], 7500);
  addAlong([0.35, 1], [0, 1], [0.35, 0.75], 7600);
}

export function buildChaunceyBalconies(scene, world, finishMaterial) {
  const byId = new Map(world.buildings.map(b => [b.id, b]));
  const batch = createBalconyBatcher();

  // 1. CHAUNCEY SQUARE WEST (102 N Chauncey Ave, ID 302408404) — Noodles & Co above-retail balconies
  const csWest = byId.get(302408404);
  if (csWest) {
    // e[0]: West Chauncey Ave (72.1m) — 7 stacked private balcony columns
    populateEdge(batch, world, csWest, 0, {
      palette: 'modernGlass', width: 3.4, depth: 1.28, step: 9.6,
      marginStart: 4.5, marginEnd: 5.0, firstFloorOffset: 4.35, floorH: 2.75, maxFloors: 4,
    });
    // e[12]: North Columbia St (21.3m) — 2 stacked balcony columns
    populateEdge(batch, world, csWest, 12, {
      palette: 'modernGlass', width: 3.4, depth: 1.25, step: 9.0,
      marginStart: 4.0, marginEnd: 4.5, firstFloorOffset: 4.35, floorH: 2.75, maxFloors: 4,
    });
  }

  // 2. CHAUNCEY SQUARE EAST (118 N Chauncey / E State St, ID 860916350) — prominent white-slab balconies on aerial!
  const csEast = byId.get(860916350);
  if (csEast) {
    // e[2]: South E State St frontage (67.6m) — 7 stacked private balcony columns
    populateEdge(batch, world, csEast, 2, {
      palette: 'modernGlass', width: 3.6, depth: 1.32, step: 9.2,
      marginStart: 4.2, marginEnd: 4.2, firstFloorOffset: 4.35, floorH: 2.88, maxFloors: 4,
    });
    // e[5]: East S Salisbury St frontage (25.7m) — 3 stacked columns
    populateEdge(batch, world, csEast, 5, {
      palette: 'modernGlass', width: 3.4, depth: 1.25, step: 8.2,
      marginStart: 4.0, marginEnd: 4.0, firstFloorOffset: 4.35, floorH: 2.88, maxFloors: 4,
    });
    // e[8]: North facade (69.7m) — 6 stacked columns
    populateEdge(batch, world, csEast, 8, {
      palette: 'modernGlass', width: 3.4, depth: 1.25, step: 10.5,
      marginStart: 5.0, marginEnd: 5.0, firstFloorOffset: 4.35, floorH: 2.88, maxFloors: 4,
    });
  }

  // 3. GRANITE STUDENT LIVING / NORTH BY NORTHWEST (202-225 Northwestern Ave, ID 301838019)
  const granite = byId.get(301838019);
  if (granite) {
    // e[2]: East Northwestern Ave frontage (45.7m) — keep clear of SE corner lobby (s < 5.5m)
    populateEdge(batch, world, granite, 2, {
      palette: 'warmBrick', width: 3.45, depth: 1.28, step: 9.2,
      marginStart: 6.2, marginEnd: 4.2, firstFloorOffset: 4.35, floorH: 3.00, maxFloors: 4,
    });
    // e[0]: West frontage (46.1m)
    populateEdge(batch, world, granite, 0, {
      palette: 'warmBrick', width: 3.45, depth: 1.25, step: 9.5,
      marginStart: 4.5, marginEnd: 4.5, firstFloorOffset: 4.35, floorH: 3.00, maxFloors: 4,
    });
  }

  // 4. RISE ON CHAUNCEY (100 S Chauncey Ave, ID 604071163) — sleek high-rise upper corner & stepped balcony stacks!
  const rise = byId.get(604071163);
  if (rise) {
    // Upper tower residential floors start well above the Chauncey/State retail podium & sky deck
    const riseBase = rise.y + 16.5;
    // e[0]: West Chauncey Ave tower face (18.4m) — skip vertical gold RISE sign at s=3.0..8.2m!
    populateEdge(batch, world, rise, 0, {
      palette: 'highRise', width: 3.6, depth: 1.22, slots: [13.2],
      exclude: [[2.5, 8.6]], yStartAbs: riseBase, floorH: 3.45, maxFloors: 10, topClearance: 4.5,
    });
    // e[7] & e[17] & e[19]: North W State St stepped tower bays
    populateEdge(batch, world, rise, 7, {
      palette: 'highRise', width: 3.4, depth: 1.18, slots: [4.1],
      yStartAbs: riseBase, floorH: 3.45, maxFloors: 10, topClearance: 4.5,
    });
    populateEdge(batch, world, rise, 17, {
      palette: 'highRise', width: 3.4, depth: 1.18, slots: [4.2],
      yStartAbs: riseBase, floorH: 3.45, maxFloors: 10, topClearance: 4.5,
    });
    // e[23]: South W Wood St long tower elevation (52.9m) — 4 dramatic vertical glass balcony stacks!
    populateEdge(batch, world, rise, 23, {
      palette: 'highRise', width: 3.8, depth: 1.24, step: 13.5,
      marginStart: 6.0, marginEnd: 6.0, yStartAbs: riseBase, floorH: 3.45, maxFloors: 10, topClearance: 4.5,
    });
  }

  // 5. HUB ON CAMPUS (111 S Salisbury St / W State St, ID 843163261) — VIP & private balcony stacks above colonnade!
  const hub = byId.get(843163261);
  if (hub) {
    // Must stay cleanly above the 5.2m dark colonnade soffit & shrubs in chauncey-podiums.js!
    for (const [edgeIdx, step, mStart, mEnd] of [
      [0, 7.5, 3.8, 3.8],   // W State St NW bay (16.7m)
      [2, 8.0, 4.2, 4.2],   // W State St upper colonnade (19.1m)
      [4, 7.8, 4.0, 4.0],   // W State St lower colonnade (17.1m)
      [5, 10.8, 5.5, 5.5],  // S Salisbury St long east facade (63.1m)
      [8, 9.2, 4.2, 4.2],   // South Wood St bay (21.9m)
      [10, 8.5, 4.0, 4.0],  // South Wood St west bay (18.4m)
      [15, 12.0, 6.0, 6.0], // West inner alley bay (55.7m)
    ]) {
      populateEdge(batch, world, hub, edgeIdx, {
        palette: 'modernGlass', width: 3.55, depth: 1.30, step,
        marginStart: mStart, marginEnd: mEnd,
        firstFloorOffset: 5.95, floorH: 3.10, maxFloors: 4, topClearance: 2.2,
      });
    }
  }

  // 6. VERVE WEST LAFAYETTE (150 S Chauncey Ave, ID 1424680532)
  addVerveBalconies(batch, world);

  // 7. UNIVERSITY TERRACE (105 E State St, ID 301931864) — covered private balconies!
  const univTerr = byId.get(301931864);
  if (univTerr) {
    for (const [edgeIdx, step, mStart, mEnd] of [
      [0, 8.2, 4.0, 4.0],  // West S Salisbury St (25.8m)
      [1, 8.0, 4.0, 4.0],  // South facade (24.2m)
      [6, 8.0, 3.6, 3.6],  // East facade (18.3m)
      [13, 7.0, 3.2, 3.2], // North E State St east bay (13.7m)
      [17, 7.0, 3.2, 3.2], // North E State St west bay (13.3m)
    ]) {
      populateEdge(batch, world, univTerr, edgeIdx, {
        palette: 'warmBrick', width: 3.3, depth: 1.24, step,
        marginStart: mStart, marginEnd: mEnd,
        firstFloorOffset: 3.75, floorH: 2.95, maxFloors: 3, coveredTop: true,
      });
    }
  }

  // 8. CROSSING AT CHAUNCEY HILL (202 S Chauncey Ave, ID 886359912)
  const crossing = byId.get(886359912);
  if (crossing) {
    // e[8]: West S Chauncey Ave long facade (54.3m)
    populateEdge(batch, world, crossing, 8, {
      palette: 'warmBrick', width: 3.4, depth: 1.26, step: 9.8,
      marginStart: 4.5, marginEnd: 4.5, firstFloorOffset: 3.85, floorH: 2.95, maxFloors: 3,
    });
    // e[4]: East facade facing EVER (42.6m)
    populateEdge(batch, world, crossing, 4, {
      palette: 'warmBrick', width: 3.4, depth: 1.24, step: 10.2,
      marginStart: 4.5, marginEnd: 4.5, firstFloorOffset: 3.85, floorH: 2.95, maxFloors: 3,
    });
  }

  // 9. STATE STREET TOWERS (111 S River Rd / E State St, ID 116427251)
  const sst = byId.get(116427251);
  if (sst) {
    // e[1]: West facade (71.2m) — 6 stacked balcony columns
    populateEdge(batch, world, sst, 1, {
      palette: 'warmBrick', width: 3.5, depth: 1.28, step: 11.2,
      marginStart: 5.5, marginEnd: 5.5, firstFloorOffset: 4.15, floorH: 2.85, maxFloors: 4,
    });
    // Stepped east bays (e[3], e[5], e[7], e[9], e[11])
    for (const edgeIdx of [3, 5, 7, 9, 11]) {
      populateEdge(batch, world, sst, edgeIdx, {
        palette: 'warmBrick', width: 3.4, depth: 1.26, step: 8.5,
        marginStart: 3.2, marginEnd: 3.2, firstFloorOffset: 4.15, floorH: 2.85, maxFloors: 4,
      });
    }
  }

  const mesh = batch.finish(scene, finishMaterial);
  if (!mesh) return () => {};

  // Single Chauncey cluster distance-cull (1 draw call inside Chauncey, 0 elsewhere on campus!)
  const cx = 605, cz = 590;
  return (x, z, active, tier = 1) => {
    const maxDist = tier === 0 ? 185 : tier === 1 ? 255 : 520;
    mesh.visible = active && Math.hypot(cx - x, cz - z) < maxDist;
  };
}
