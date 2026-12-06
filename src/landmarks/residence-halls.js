import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  FRIEDA_PARKER_ID,
  FRIEDA_PARKER_HEIGHT,
  belowFriedaParkerBridge,
  friedaParkerLandmark,
  buildFriedaParkerHall,
} from './frieda-parker.js';

export { belowFriedaParkerBridge };

// Purdue University Residence Halls — exact real-world dimensions (calibrated to Purdue GIS
// BuildingShapesZip4 official floor & roof elevations) and true multi-height stepped massing:
//
// Custom stepped-massing landmarks (11 buildings):
//  1. Earhart Hall + Earhart Dining Court (128488694): 8-story E/W towers (24.7m) + 2-story lobby + 1.5-story Dining Court
//  2. Harrison Hall (12652929): 8-story N/S towers (24.3m) + 1.5-story central commons & Harrison Grill (2 courtyards)
//  3. McCutcheon Hall (12652930): 8-story N/S towers (24.0m) + 1.5-story central commons (2 courtyards)
//  4. Hillenbrand Hall + Hillenbrand Dining Court (128487952): 8-story NW/SE L-wings (25.4m) + 2-story SW Dining Court + NE Lobby
//  5. Hawkins Hall (117396585): 13-story East Wing (42.7m) + 9-story West Wing (30.5m) + 1-story curved SW lobby (5.4m)
//  6. Wiley Hall (12647701): 4-story E/W wings (12.8m) + 1-story central main lounge/lobby (4.6m, 2 courtyards)
//  7. Tarkington Hall (12647702): 4-story E/W wings (12.8m) + 1-story central main lounge/lobby (4.6m, 2 courtyards)
//  8. Owen Hall (12647862): 4-story E/W wings (12.8m) + 1-story central main lounge/lobby (4.6m, 2 courtyards)
//  9. Meredith Hall (128488696): 4-story X-shaped wings (12.5m) + 1-story central lobby (4.8m)
// 10. Duhme Hall (936763597): 3-story + dormered slate roof (16.2m) matching Windsor Halls
// 11. Shealy Hall (128488695): 3-story + dormered slate roof (16.2m) matching Windsor Halls
//
// Plus exact height corrections for ALL procedural residence halls (exported in residenceHallHeights):
// - Meredith Hall South (859157050): 21.4m (6 stories, was 17.8m)
// - Honors College North & South (470285119, 518434567): 21.6m (6 stories, was 19.5m)
// - Frieda Parker & Winifred Parker (886353320, 327303065): 22.2m (6 stories, matching twins)
// - First Street Towers E/W/C (283274999, 283274997, 283274998): 16.2m / 15.6m / 14.5m
// - South Hall (1558636642): 25.6m (8 stories, official 84ft)
// - 3rd and West (1324500897): 18.2m (5 stories)
// - Cary Quad E/W/NE/NW (75498145/47/42/48): 15.4m (matching Cary South eaves + steep Tudor roof)
// - Hilltop Apartments (25 buildings): 7.8m (2-story Bldgs 1-27) & 11.7m (4-story Bldgs 28-32)

export const EARHART_ID = 128488694;
export const HARRISON_ID = 12652929;
export const MCCUTCHEON_ID = 12652930;
export const HILLENBRAND_ID = 128487952;
export const HAWKINS_ID = 117396585;
export const WILEY_HALL_ID = 12647701;
export const TARKINGTON_ID = 12647702;
export const OWEN_ID = 12647862;
export const MEREDITH_ID = 128488696;
export const DUHME_ID = 936763597;
export const SHEALY_ID = 128488695;

// ONLY the 12 custom-built residence halls are excluded from procedural extrusions in world.js
export const residenceHallIds = [
  EARHART_ID,
  HARRISON_ID,
  MCCUTCHEON_ID,
  HILLENBRAND_ID,
  HAWKINS_ID,
  WILEY_HALL_ID,
  TARKINGTON_ID,
  OWEN_ID,
  MEREDITH_ID,
  DUHME_ID,
  SHEALY_ID,
  FRIEDA_PARKER_ID,
];

// Hilltop Apartments IDs (for exact official heights & red-brick pitched roof style)
export const hilltopLowIds = [
  301841841, 301841842, 301841843, 301841844, 301841845, 301841846,
  301842049, 301842050, 301842051, 301842052, 301842060, 301842061,
  301842858, 301842859, 301842860, 301842861, 301842862, 301842863,
  301842864, 301842865, 301842866,
];
export const hilltopHighIds = [301841839, 301841840, 301842867, 301842868];

// Official Purdue CAD / GIS height overrides for ALL residence halls (custom + procedural)
export const residenceHallHeights = {
  // Custom-built multi-height dorms
  [EARHART_ID]: 24.7,
  [HARRISON_ID]: 24.3,
  [MCCUTCHEON_ID]: 24.0,
  [HILLENBRAND_ID]: 25.4,
  [HAWKINS_ID]: 42.7,
  [WILEY_HALL_ID]: 12.8,
  [TARKINGTON_ID]: 12.8,
  [OWEN_ID]: 12.8,
  [MEREDITH_ID]: 12.5,
  [DUHME_ID]: 16.2,
  [SHEALY_ID]: 16.2,
  // Procedural dorm height corrections (official story counts & Purdue GIS elevations)
  859157050: 21.4,   // Meredith Hall South (6 stories)
  470285119: 21.6,   // Honors College & Residences North (6 stories)
  518434567: 21.6,   // Honors College & Residences South (6 stories)
  886353320: FRIEDA_PARKER_HEIGHT, // Frieda Parker Hall (6 stories + 4th St skybridge & portal)
  327303065: 22.2,   // Winifred Parker Hall (6 stories, official 74ft)
  283274999: 16.2,   // First Street Towers East (official 52ft)
  283274997: 15.6,   // First Street Towers West (official 49ft)
  283274998: 14.5,   // First Street Towers Central Commons (official 46ft)
  1558636642: 25.6,  // South Hall 2026 (8 stories, official 84ft)
  1324500897: 18.2,  // 3rd and West 2026 (5 stories)
  75498145: 15.4,    // Cary Quadrangle East
  75498147: 15.4,    // Cary Quadrangle West
  75498142: 15.4,    // Cary Quadrangle Northeast
  75498148: 15.4,    // Cary Quadrangle Northwest
  301841838: 4.0,    // Hilltop Main Office (1 story)
  ...Object.fromEntries(hilltopLowIds.map((id) => [id, 7.8])),
  ...Object.fromEntries(hilltopHighIds.map((id) => [id, 11.7])),
};

// New map destinations (skipping Earhart, Shreve, Cary, Windsor, South Hall already in main.js)
export const residenceHallLandmarks = [
  ['Hawkins Hall', 'Hawkins Hall', 182.7, 640.0, [160.5, 661.5, 0.24], '430 W. Wood St.', [167.0, 654.0], [183.5, 642.0]],
  ['Hillenbrand Hall', 'Hillenbrand Hall', -1093.0, 210.7, [-1044.0, 174.0, 0.14], '1301 Third St.', [-1058.0, 184.0], [-1088.0, 206.0]],
  ['Harrison Hall', 'Harrison Hall', -1098.7, 391.9, [-1154.0, 392.0, 0.13], '400 N. MacArthur Dr.', [-1140.0, 392.0], [-1104.0, 392.0]],
  ['McCutcheon Hall', 'McCutcheon Hall', -1208.8, 392.6, [-1156.0, 392.0, 0.13], '400 N. McCutcheon Dr.', [-1168.0, 392.0], [-1204.0, 392.0]],
  ['Meredith Hall', 'Meredith Hall', -807.2, 253.3, [-846.0, 254.0, 0.08], '201 N. Martin Jischke Dr.', [-836.0, 254.0], [-807.2, 253.3]],
  ['Wiley Hall', 'Wiley (Harvey W.) Residence Hall (WILY)', -586.3, -99.9, [-646.0, -98.0, 0.09], '500 N. Martin Jischke Dr.', [-638.0, -98.0], [-592.0, -98.0]],
  ['Tarkington Hall', 'Tarkington (Newton Booth) Residence Hall (TARK)', -586.1, -218.8, [-646.0, -218.0, 0.09], '1165 Third St.', [-638.0, -218.0], [-592.0, -218.0]],
  ['Owen Hall', 'Owen (Richard) Residence Hall (OWEN)', -585.0, -404.1, [-646.0, -404.0, 0.09], '400 N. Martin Jischke Dr.', [-638.0, -404.0], [-592.0, -404.0]],
  ['First Street Towers', 'First Street Towers, Central (FSTC)', -912.0, 402.8, [-912.0, 360.0, 0.09], '1250 First St.', [-912.0, 374.0], [-912.0, 402.8]],
  ['Honors College & Residences', 'Honors College and Residences North', -503.6, 201.6, [-454.0, 202.0, 0.12], '1101 Third St.', [-466.0, 202.0], [-496.0, 202.0]],
  friedaParkerLandmark,
];

const P = {
  towerBrick: '#8b5e4d',
  towerBrickDeep: '#785042',
  hillBrick: '#986958',
  hillBrickDeep: '#84594a',
  hawkinsBrick: '#8f6554',
  hawkinsConcrete: '#b9b2a4',
  hQuadBrick: '#8e5444',
  hQuadBrickDeep: '#794537',
  meredithBrick: '#996f55',
  windsorBrick: '#8f5547',
  windsorBrickAlt: '#824b3f',
  stoneLight: '#d5ccb9',
  stoneMid: '#beb4a0',
  stoneShade: '#9e9482',
  creamTrim: '#d8d0c1',
  slateDark: '#363842',
  slateMid: '#464954',
  roofDark: '#52565c',
  bronzeDark: '#2c2f34',
  goldAccent: '#cfa85c',
  glassWarmA: '#e0a955',
  glassWarmB: '#ecbf70',
  glassCoolA: '#4d6574',
  glassCoolB: '#5c7787',
};

// Sutherland-Hodgman half-plane polygon clip: keeps points with a*x + b*z <= c
function clipHalfPlane(ring, a, b, c) {
  if (!ring || ring.length < 3) return [];
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % ring.length];
    const d1 = a * p1[0] + b * p1[1] - c;
    const d2 = a * p2[0] + b * p2[1] - c;
    const in1 = d1 <= 1e-6;
    const in2 = d2 <= 1e-6;
    if (in1) out.push(p1);
    if (in1 !== in2) {
      const t = d1 / (d1 - d2);
      out.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]);
    }
  }
  // Remove near-duplicate vertices
  const clean = [];
  for (let i = 0; i < out.length; i++) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(out[i][0] - prev[0], out[i][1] - prev[1]) > 0.05) {
      clean.push(out[i]);
    }
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.05) {
    clean.pop();
  }
  return clean.length >= 3 ? clean : [];
}

function clipRect(ring, minX, maxX, minZ, maxZ) {
  let r = ring;
  if (minX !== -Infinity) r = clipHalfPlane(r, -1, 0, -minX);
  if (maxX !== Infinity) r = clipHalfPlane(r, 1, 0, maxX);
  if (minZ !== -Infinity) r = clipHalfPlane(r, 0, -1, -minZ);
  if (maxZ !== Infinity) r = clipHalfPlane(r, 0, 1, maxZ);
  return r;
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

function distToRing(x, z, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

function makeBatch(ox, oz) {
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
  function quad(w, h, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function extrudeRing(ring, base, height, color, finish = 0, holes = []) {
    if (!ring || ring.length < 3 || height <= 0.02) return;
    const path = (pts) => pts.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz)));
    const shape = new T.Shape(path(ring));
    if (holes.length) shape.holes = holes.map((h) => new T.Path(path(h)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, base, 0);
    add(g, color, finish);
  }
  function wallFrame(lx, lz, nx, nz) {
    const angle = Math.atan2(nx, nz);
    const ux = nz;
    const uz = -nx;
    return {
      angle,
      box(w, h, d, u, y, out, color, finish = 0) {
        box(w, h, d, lx + u * ux + out * nx, y, lz + u * uz + out * nz, color, finish, angle);
      },
      quad(w, h, u, y, out, color, finish = 0) {
        quad(w, h, lx + u * ux + out * nx, y, lz + u * uz + out * nz, color, finish, angle);
      },
      extrude(points, depth, u, y, out, color, finish = 0) {
        const shape = new T.Shape(points.map(([px, py]) => new T.Vector2(px, py)));
        const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
          .translate(u, y, out)
          .rotateY(angle)
          .translate(lx, 0, lz);
        add(geo, color, finish);
      },
      worldPoint(u, out) {
        return [lx + u * ux + out * nx, lz + u * uz + out * nz];
      },
    };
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
  return { add, box, quad, extrudeRing, wallFrame, build };
}

function visitRingEdges(m, ring, ox, oz, minSpan, cb) {
  if (!ring || ring.length < 3) return;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const span = Math.hypot(dx, dz);
    if (span < minSpan) continue;
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    let nx = dz / span;
    let nz = -dx / span;
    if (pointInRing(mx + nx * 0.2, mz + nz * 0.2, ring)) {
      nx = -nx;
      nz = -nz;
    }
    const wall = m.wallFrame(mx - ox, mz - oz, nx, nz);
    cb(wall, { i, ax, az, bx, bz, mx, mz, span, nx, nz });
  }
}

// Grounded 3D residence-hall entrance vestibule: exact terrain-sampled landing + steps + handrails,
// recessed bronze-and-glass double doors with sidelights, push bars, wall sconces & slope-grounded columns.
function addGroundedDormVestibule(face, b, world, opts = {}) {
  const {
    u = 0,
    openW = 3.2,
    openH = 2.85,
    canopyBot = 3.6,
    postUs = [],
    postOut = 2.85,
    postSize = 0.34,
    padW = openW + 2.4,
    padD = 2.35,
    sidelights = openW >= 3.2,
    sconces = true,
    stoneSurround = false,
    outShift = 0,
  } = opts;
  const gAt = (uu, oo) => {
    const [lx, lz] = face.worldPoint(uu, oo);
    return world ? world.ground(b.x + lx, b.z + lz) - b.y : 0;
  };
  const gWall = gAt(u, 0.25);
  const gOut = gAt(u, padD + 0.30);
  const gMin = Math.min(gWall, gOut);
  const doorY = Math.min(canopyBot - openH - 0.10, Math.max(gWall, gOut) + 0.06);

  // Grounded concrete/limestone landing pad + darker threshold mat & deep foundation skirt (never floats)
  const padSkirt = Math.max(0.65, doorY - (gMin - 0.80));
  face.box(padW, padSkirt, padD, u, doorY - padSkirt * 0.5, padD * 0.5, P.stoneMid, 3);
  face.box(openW + 0.5, 0.035, 0.85, u, doorY + 0.015, 0.52, '#282b30', 0);
  const drop = doorY - gOut;
  if (drop > 0.20 && drop < 1.8) {
    const steps = Math.min(4, Math.max(1, Math.round(drop / 0.17)));
    for (let s = 0; s < steps; s++) {
      const sy = doorY - ((s + 1) / (steps + 1)) * drop;
      const sh = Math.max(0.32, sy - (gMin - 0.65));
      face.box(padW - 0.25, sh, 0.42, u, sy - sh * 0.5, padD + 0.21 + s * 0.40, P.stoneLight, 3);
    }
    // Crisp dark-bronze stair handrails flanking steps
    const railLen = steps * 0.40 + 0.35;
    const railU = (padW - 0.55) * 0.5;
    for (const side of [-1, 1]) {
      face.box(0.06, 0.90, 0.06, u + side * railU, doorY + 0.45, padD - 0.06, P.bronzeDark, 0);
      face.box(0.06, 0.90, 0.06, u + side * railU, gOut + 0.45, padD + railLen - 0.12, P.bronzeDark, 0);
      face.box(0.055, 0.055, railLen, u + side * railU, (doorY + gOut) * 0.5 + 0.88, padD + railLen * 0.5 - 0.08, P.bronzeDark, 0);
    }
  }

  // Architectural portal surround (limestone or dark-bronze piers + crisp lintel header)
  const jambCol = stoneSurround ? P.stoneLight : P.bronzeDark;
  const jambFinish = stoneSurround ? 3 : 0;
  const surDepth = 0.36 + outShift;
  face.box(0.32, openH + 0.28, surDepth, u - openW * 0.5 - 0.16, doorY + openH * 0.5, surDepth * 0.5 - 0.01, jambCol, jambFinish);
  face.box(0.32, openH + 0.28, surDepth, u + openW * 0.5 + 0.16, doorY + openH * 0.5, surDepth * 0.5 - 0.01, jambCol, jambFinish);
  face.box(openW + 0.76, 0.30, surDepth + 0.06, u, doorY + openH + 0.15, (surDepth + 0.06) * 0.5 - 0.02, P.stoneLight, 3);
  if (outShift > 0.02) {
    // Solid recessed backing behind glass so procedural facade trim pilasters never poke through doors
    face.box(openW + 0.06, openH + 0.04, outShift + 0.12, u, doorY + openH * 0.5, (outShift + 0.12) * 0.5 - 0.02, P.bronzeDark, 0);
  }

  // Recessed warm-glowing vestibule glazing (proud of masonry wall & any trim pilasters)
  const gOutZ = 0.16 + outShift;
  const mOutZ = 0.19 + outShift;
  face.quad(openW, openH, u, doorY + openH * 0.5, gOutZ, P.glassWarmB, 5);

  // Double-door storefront framing, optional sidelights, transom bar, kickplate & panic push hardware
  const doorPairW = sidelights ? Math.min(2.30, openW * 0.62) : openW;
  face.quad(0.085, openH, u, doorY + openH * 0.5, mOutZ, P.bronzeDark, 0);
  face.quad(openW, 0.095, u, doorY + 2.18, mOutZ, P.bronzeDark, 0);
  face.quad(openW, 0.28, u, doorY + 0.14, mOutZ, P.bronzeDark, 0);
  if (sidelights && openW - doorPairW > 0.55) {
    const sideW = (openW - doorPairW) * 0.5;
    for (const side of [-1, 1]) {
      face.quad(0.085, openH, u + side * (doorPairW * 0.5), doorY + openH * 0.5, mOutZ, P.bronzeDark, 0);
      face.quad(sideW, 0.54, u + side * (doorPairW * 0.5 + sideW * 0.5), doorY + 0.27, mOutZ, P.bronzeDark, 0);
      face.quad(sideW, 0.055, u + side * (doorPairW * 0.5 + sideW * 0.5), doorY + 1.38, mOutZ, P.bronzeDark, 0);
    }
  }
  for (const side of [-1, 1]) {
    // Horizontal brushed-aluminum crash bar + vertical pull handle on each door leaf
    face.quad(doorPairW * 0.40, 0.055, u + side * (doorPairW * 0.25), doorY + 1.06, mOutZ + 0.025, P.stoneLight, 0);
    face.quad(0.055, 0.52, u + side * 0.17, doorY + 1.10, mOutZ + 0.03, P.stoneLight, 0);
  }

  // Warm flanking architectural entrance wall sconces (glow invitingly at dusk & night)
  if (sconces) {
    for (const side of [-1, 1]) {
      const su = u + side * (openW * 0.5 + 0.18);
      face.box(0.14, 0.34, 0.14, su, doorY + 2.08, 0.38 + outShift, P.bronzeDark, 0);
      face.quad(0.10, 0.22, su, doorY + 2.08, 0.455 + outShift, '#ffe2a6', 5);
    }
  }

  // Slope-grounded canopy columns with stone base plinths (each column reaches world.ground(x, z) - 0.75m!)
  for (const pu of postUs) {
    const postGround = gAt(pu, postOut);
    const postBot = Math.min(doorY, postGround) - 0.75;
    const postH = Math.max(1.0, canopyBot - postBot);
    face.box(postSize, postH, postSize, pu, postBot + postH * 0.5, postOut, P.stoneLight, 3);
    face.box(postSize + 0.14, 0.28, postSize + 0.14, pu, Math.max(doorY, postGround) + 0.12, postOut, P.stoneMid, 3);
  }
}

function buildSignMesh(b, name, cfg, placements) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = cfg.width || 1024;
  canvas.height = cfg.height || 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (cfg.border) {
    ctx.strokeStyle = cfg.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  }
  ctx.fillStyle = cfg.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = cfg.font;
  const mainY = cfg.sub ? canvas.height * 0.40 : canvas.height * 0.52;
  ctx.fillText(cfg.title, canvas.width * 0.5, mainY, canvas.width - 48);
  if (cfg.sub) {
    ctx.fillStyle = cfg.subColor || cfg.fg;
    ctx.font = cfg.subFont || '600 18px system-ui, sans-serif';
    ctx.fillText(cfg.sub, canvas.width * 0.5, canvas.height * 0.76, canvas.width - 56);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: cfg.roughness ?? 0.55,
    metalness: cfg.metalness ?? 0.2,
  });
  const parts = [];
  for (const p of placements) {
    parts.push(new T.PlaneGeometry(p.w, p.h).rotateY(p.angle).translate(p.x - b.x, p.y, p.z - b.z));
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  const mesh = new T.Mesh(merged, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// Lean tower vertical window ribbons (2 tris per vertical limestone strip + 2 tris per window pane!)
function addTowerWindows(wall, span, yStart, floors, floorH, seed, opts = {}) {
  const { bayStep = 4.1, winW = 1.15, winH = 1.72, stoneColor = P.stoneLight, stripW = 1.48, skipFn = null } = opts;
  const bays = Math.floor((span - 1.6) / bayStep);
  if (bays < 1) return;
  const pitch = (span - 1.4) / bays;
  const totalH = floors * floorH;
  const midY = yStart + totalH * 0.5 - floorH * 0.5;
  for (let bi = 0; bi < bays; bi++) {
    const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
    if (skipFn && skipFn(u)) continue;
    // Continuous vertical limestone window-column ribbon (2 tris for all floors!)
    wall.quad(stripW, totalH - 0.35, u, midY, 0.055, stoneColor, 3);
    for (let f = 0; f < floors; f++) {
      const wy = yStart + f * floorH;
      const warm = (seed * 7 + bi * 5 + f * 3) % 7 < 3;
      wall.quad(winW, winH, u, wy, 0.095, warm ? P.glassWarmA : P.glassCoolA, warm ? 5 : 6);
    }
  }
}

// ============================================================================
// 1. EARHART HALL + EARHART DINING COURT (128488694)
//    Exact 1964 twin of Shreve Hall: 8-story E/W towers (24.7m) + 2-story lobby (7.8m)
//    + 1.5-story Earhart Dining Court pavilion (5.8m) facing First St & Earhart Statue
// ============================================================================
function buildEarhartHall(scene, b, world, material) {
  const group = new T.Group();
  group.name = 'Earhart Hall & Dining Court';
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthTop = 2.4;
  const towerTop = 24.7;
  const lobbyTop = 7.8;
  const diningTop = 5.8;

  const westX = -975.8;
  const eastX = -914.7;
  const westTower = clipRect(b.ring, -Infinity, westX, -Infinity, Infinity);
  const eastTower = clipRect(b.ring, eastX, Infinity, -Infinity, Infinity);
  const northLobby = clipRect(b.ring, westX, eastX, -Infinity, 306.0);
  const southDining = clipRect(b.ring, westX, eastX, 306.0, Infinity);

  // Limestone ground plinth across whole footprint
  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3);
  // 8-story West & East residential towers strictly above plinth
  m.extrudeRing(westTower, plinthTop, towerTop - plinthTop, P.towerBrick, 1);
  m.extrudeRing(eastTower, plinthTop, towerTop - plinthTop, P.towerBrickDeep, 1);
  // 2-story North Central Lobby & 1.5-story South Earhart Dining Court!
  m.extrudeRing(northLobby, plinthTop, lobbyTop - plinthTop, P.towerBrickDeep, 1);
  m.extrudeRing(southDining, plinthTop, diningTop - plinthTop, P.hQuadBrick, 1);

  // Tower coping cornices & rooftop mechanical penthouses (matching Shreve)
  for (const tx of [-982.3, -908.6]) {
    m.box(13.2, 0.42, 70.8, tx - b.x, towerTop + 0.16, 306.5 - b.z, P.stoneLight, 3);
    m.box(8.4, 1.9, 21.0, tx - b.x, towerTop + 1.30, 306.5 - b.z, P.roofDark, 2);
    // East & West faces of each 8-story tower (7 residential levels above plinth)
    for (const side of [-1, 1]) {
      const face = m.wallFrame(tx - b.x + side * 6.32, 306.5 - b.z, side, 0);
      addTowerWindows(face, 68.5, 4.1, 7, 2.85, tx < -940 ? 1 : 2, { bayStep: 4.15, winW: 1.05, winH: 1.85 });
    }
  }

  // Earhart Dining Court South Curtain Wall — cleanly split around the real projecting south entry bay
  // e[6] (x = -964.0..-956.8, z = 336.4) so nothing clips or gets swallowed by brick!
  // 1) Recessed dining curtainwall east of entry bay: e[8] (-956.0..-926.0, z = 331.25) & e[11] (-924.5..-914.5, z = 329.8)
  const diningEast = m.wallFrame(-941.0 - b.x, 331.25 - b.z, 0, 1);
  diningEast.box(30.2, 0.36, 0.48, 0, diningTop - 0.14, 0.16, P.stoneLight, 3);
  diningEast.box(30.6, 0.24, 0.92, 0, diningTop + 0.12, 0.40, P.bronzeDark, 0);
  for (let i = 0; i < 6; i++) {
    const u = -12.0 + i * 4.8;
    diningEast.box(0.50, diningTop - 0.5, 0.62, u - 2.4, diningTop * 0.5, 0.24, P.stoneLight, 3);
    diningEast.quad(4.1, 3.65, u, 2.95, 0.12, P.glassWarmA, 5);
    diningEast.quad(0.08, 3.65, u, 2.95, 0.15, P.bronzeDark, 0);
  }
  const diningFarEast = m.wallFrame(-919.5 - b.x, 329.8 - b.z, 0, 1);
  diningFarEast.box(10.0, 0.36, 0.48, 0, diningTop - 0.14, 0.16, P.stoneLight, 3);
  for (let i = 0; i < 2; i++) {
    const u = -2.4 + i * 4.8;
    diningFarEast.quad(4.0, 3.65, u, 2.95, 0.12, P.glassWarmA, 5);
  }
  // 2) Recessed dining curtainwall west of entry bay: e[3] (-976.0..-964.7, z = 330.2)
  const diningWest = m.wallFrame(-970.35 - b.x, 330.2 - b.z, 0, 1);
  diningWest.box(11.3, 0.36, 0.48, 0, diningTop - 0.14, 0.16, P.stoneLight, 3);
  diningWest.box(11.5, 0.24, 0.92, 0, diningTop + 0.12, 0.40, P.bronzeDark, 0);
  for (let i = 0; i < 2; i++) {
    const u = -2.5 + i * 5.0;
    diningWest.quad(4.2, 3.65, u, 2.95, 0.12, P.glassWarmA, 5);
    diningWest.quad(0.08, 3.65, u, 2.95, 0.15, P.bronzeDark, 0);
  }
  // 3) Main Projecting Earhart Dining Court Entrance Bay flush on e[6] (x = -960.4, z = 336.4, len = 7.2m)!
  const diningEntry = m.wallFrame(-960.4 - b.x, 336.4 - b.z, 0, 1);
  diningEntry.box(7.6, 0.36, 0.48, 0, diningTop - 0.14, 0.16, P.stoneLight, 3);
  diningEntry.box(8.0, 0.24, 0.92, 0, diningTop + 0.12, 0.40, P.bronzeDark, 0);
  diningEntry.box(8.6, 0.44, 3.2, 0, 4.28, 1.65, P.bronzeDark, 0);
  diningEntry.box(8.8, 0.09, 3.3, 0, 4.54, 1.68, P.goldAccent, 0);
  diningEntry.box(7.4, 0.06, 2.3, 0, 4.02, 1.60, P.glassWarmB, 5);
  addGroundedDormVestibule(diningEntry, b, world, {
    u: 0,
    openW: 4.2,
    openH: 2.95,
    canopyBot: 4.06,
    postUs: [-3.7, 3.7],
    postOut: 2.95,
    postSize: 0.36,
    padW: 7.8,
    padD: 2.75,
  });

  // North main residence hall lobby — flush on real projecting bays e[21] (-945.65, 274.85, len = 13.3m)
  // & e[25] (-960.05, 274.9, len = 10.9m) plus recessed flanking walls e[17] & e[27]!
  const northEntry = m.wallFrame(-945.65 - b.x, 274.85 - b.z, 0, -1);
  northEntry.box(13.6, 0.36, 0.46, 0, lobbyTop - 0.14, 0.16, P.stoneLight, 3);
  for (let i = 0; i < 3; i++) {
    const u = -4.2 + i * 4.2;
    northEntry.quad(3.5, 2.1, u, 5.95, 0.10, i === 1 ? P.glassWarmB : P.glassCoolB, i === 1 ? 5 : 6);
    if (i !== 1) northEntry.quad(3.5, 2.6, u, 2.9, 0.10, P.glassWarmA, 5);
  }
  northEntry.box(9.0, 0.42, 3.1, 0, 4.18, 1.60, P.bronzeDark, 0);
  northEntry.box(9.2, 0.09, 3.2, 0, 4.43, 1.63, P.goldAccent, 0);
  northEntry.box(7.8, 0.06, 2.2, 0, 3.94, 1.56, P.glassWarmB, 5);
  addGroundedDormVestibule(northEntry, b, world, {
    u: 0,
    openW: 3.8,
    openH: 2.90,
    canopyBot: 3.97,
    postUs: [-3.9, 3.9],
    postOut: 2.85,
    postSize: 0.34,
    padW: 8.2,
    padD: 2.65,
  });
  const northWestBay = m.wallFrame(-960.05 - b.x, 274.9 - b.z, 0, -1);
  northWestBay.box(11.1, 0.36, 0.45, 0, lobbyTop - 0.14, 0.16, P.stoneLight, 3);
  for (let i = 0; i < 2; i++) {
    const u = -2.5 + i * 5.0;
    northWestBay.quad(4.1, 2.3, u, 3.4, 0.10, P.glassWarmA, 5);
    northWestBay.quad(4.1, 2.0, u, 6.0, 0.10, P.glassCoolB, 6);
  }
  const northRecEast = m.wallFrame(-925.25 - b.x, 286.45 - b.z, 0, -1);
  northRecEast.box(20.9, 0.36, 0.45, 0, lobbyTop - 0.14, 0.16, P.stoneLight, 3);
  for (let i = 0; i < 4; i++) {
    const u = -7.5 + i * 5.0;
    northRecEast.box(0.42, 5.4, 0.50, u - 2.5, 4.8, 0.20, P.stoneLight, 3);
    northRecEast.quad(4.1, 2.3, u, 3.5, 0.10, i % 2 === 0 ? P.glassWarmA : P.glassCoolA, i % 2 === 0 ? 5 : 6);
    northRecEast.quad(4.1, 2.0, u, 6.1, 0.10, i % 2 === 1 ? P.glassWarmB : P.glassCoolB, i % 2 === 1 ? 5 : 6);
  }

  group.add(m.build(material, 'Earhart Hall Structure', true));

  const [dsx, dsz] = diningEntry.worldPoint(0, 3.30);
  const diningSign = buildSignMesh(
    b,
    'Earhart Dining Court signage',
    {
      width: 1024,
      height: 128,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 44px Georgia, serif',
      title: 'EARHART DINING COURT',
      sub: 'EARHART RESIDENCE HALL · PURDUE',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    [{ x: dsx + b.x, y: 4.30, z: dsz + b.z, w: 7.9, h: 0.52, angle: diningEntry.angle }],
  );
  if (diningSign) group.add(diningSign);

  const [nsx, nsz] = northEntry.worldPoint(0, 3.20);
  const northSign = buildSignMesh(
    b,
    'Earhart Hall North signage',
    {
      width: 1024,
      height: 128,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 48px Georgia, serif',
      title: 'EARHART HALL',
      sub: 'PURDUE UNIVERSITY RESIDENCES · EST. 1964',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    [{ x: nsx + b.x, y: 4.20, z: nsz + b.z, w: 8.2, h: 0.52, angle: northEntry.angle }],
  );
  if (northSign) group.add(northSign);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 460 };
}

// ============================================================================
// 2 & 3. HARRISON HALL (12652929) & MCCUTCHEON HALL (12652930)
//        Twin 1966 8-story N/S H-towers (24.3m / 24.0m) + 1.5-story central commons (6.2m)
//        preserving BOTH open-air interior courtyards (holes)!
// ============================================================================
function buildTwinNorthSouthTower(scene, b, world, material, cfg) {
  const group = new T.Group();
  group.name = cfg.name;
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthTop = 2.3;
  const commonsTop = 6.2;
  const towerTop = cfg.towerTop;

  const northTower = clipRect(b.ring, -Infinity, Infinity, -Infinity, cfg.northCutZ);
  const southTower = clipRect(b.ring, -Infinity, Infinity, cfg.southCutZ, Infinity);

  // Full footprint + real 2 courtyard holes up to 1.5-story central commons (6.2m)
  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3, b.holes);
  m.extrudeRing(b.ring, plinthTop, commonsTop - plinthTop, P.towerBrickDeep, 1, b.holes);
  // 8-story North & South twin towers strictly outside the courtyard holes!
  m.extrudeRing(northTower, commonsTop, towerTop - commonsTop, P.towerBrick, 1);
  m.extrudeRing(southTower, commonsTop, towerTop - commonsTop, P.towerBrick, 1);

  // Copings, mechanical penthouses & 7 upper residential window floors on both 8-story towers
  const tw = b.box[2] - b.box[0] - 2.0;
  for (const [tz, seed] of [[cfg.northCenterZ, cfg.seed], [cfg.southCenterZ, cfg.seed + 3]]) {
    m.box(tw + 0.8, 0.42, 13.0, 0, towerTop + 0.16, tz - b.z, P.stoneLight, 3);
    m.box(21.0, 1.85, 8.2, 0, towerTop + 1.26, tz - b.z, P.roofDark, 2);
    for (const side of [-1, 1]) {
      const face = m.wallFrame(0, tz - b.z + side * 6.32, 0, side);
      addTowerWindows(face, tw - 1.5, 4.0, 7, 2.80, seed + (side > 0 ? 1 : 0), { bayStep: 4.1, winW: 1.05, winH: 1.80 });
    }
  }

  // Central commons stepped street facade — anchored flush to ALL THREE exact OSM wall planes
  // (zero floating screens or air gaps behind doors!)
  const eDir = cfg.entryDir; // -1 = West (Harrison facing MacArthur), +1 = East (McCutcheon facing MacArthur)
  // 1) Central Main Entrance Bay (exact OSM mid-step wall)
  const entryFace = m.wallFrame(cfg.entryX - b.x, cfg.entryZ - b.z, eDir, 0);
  entryFace.box(cfg.entrySpan + 0.4, 0.34, 0.44, 0, commonsTop - 0.14, 0.16, P.stoneLight, 3);
  entryFace.quad(cfg.entrySpan - 1.2, 1.55, 0, 5.10, 0.10, P.glassWarmA, 5);
  entryFace.box(9.0, 0.42, 3.2, 0, 4.30, 1.65, P.bronzeDark, 0);
  entryFace.box(9.2, 0.09, 3.3, 0, 4.55, 1.68, P.goldAccent, 0);
  entryFace.box(7.8, 0.06, 2.3, 0, 4.06, 1.62, P.glassWarmB, 5);
  addGroundedDormVestibule(entryFace, b, world, {
    u: 0,
    openW: 4.0,
    openH: 2.95,
    canopyBot: 4.09,
    postUs: [-3.9, 3.9],
    postOut: 2.95,
    postSize: 0.36,
    padW: 8.2,
    padD: 2.75,
  });

  // 2) South projecting lobby / grill wing (flush on real projecting wall plane)
  const southWingFace = m.wallFrame(cfg.southBayX - b.x, cfg.southBayZ - b.z, eDir, 0);
  southWingFace.box(cfg.southBaySpan + 0.3, 0.34, 0.44, 0, commonsTop - 0.14, 0.16, P.stoneLight, 3);
  for (let i = 0; i < 3; i++) {
    const u = -3.8 + i * 3.8;
    southWingFace.quad(3.1, 3.0, u, 3.65, 0.11, i % 2 === 0 ? P.glassWarmB : P.glassWarmA, 5);
    southWingFace.box(0.40, 4.2, 0.44, u + 1.9, 3.65, 0.18, P.stoneLight, 3);
  }

  // 3) North recessed commons lounge wing (flush on real recessed wall plane)
  const northWingFace = m.wallFrame(cfg.northBayX - b.x, cfg.northBayZ - b.z, eDir, 0);
  northWingFace.box(cfg.northBaySpan + 0.3, 0.34, 0.44, 0, commonsTop - 0.14, 0.16, P.stoneLight, 3);
  for (let i = 0; i < 3; i++) {
    const u = -4.6 + i * 4.6;
    northWingFace.quad(3.7, 3.0, u, 3.65, 0.11, i % 2 === 0 ? P.glassWarmA : P.glassCoolA, i % 2 === 0 ? 5 : 6);
    northWingFace.box(0.42, 4.2, 0.44, u + 2.3, 3.65, 0.18, P.stoneLight, 3);
  }

  // 4) Opposite rear courtyard commons facade (flush on real 38.5m rear wall + grounded rear entrance!)
  const rearFace = m.wallFrame(cfg.rearX - b.x, cfg.rearZ - b.z, -eDir, 0);
  rearFace.box(38.0, 0.34, 0.44, 0, commonsTop - 0.14, 0.16, P.stoneLight, 3);
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    rearFace.quad(3.8, 3.0, i * 4.9, 3.7, 0.11, i % 2 === 0 ? P.glassWarmA : P.glassCoolA, i % 2 === 0 ? 5 : 6);
  }
  rearFace.box(5.8, 0.32, 1.8, 0, 3.92, 0.92, P.bronzeDark, 0);
  rearFace.box(5.9, 0.06, 1.86, 0, 4.10, 0.94, P.goldAccent, 0);
  addGroundedDormVestibule(rearFace, b, world, {
    u: 0,
    openW: 3.2,
    openH: 2.85,
    canopyBot: 3.76,
    postUs: [],
    padW: 5.2,
    padD: 1.85,
  });

  group.add(m.build(material, cfg.name + ' Structure', true));

  const [sx, sz] = entryFace.worldPoint(0, 3.32);
  const sign = buildSignMesh(
    b,
    cfg.name + ' signage',
    {
      width: 1024,
      height: 128,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 46px Georgia, serif',
      title: cfg.title,
      sub: cfg.sub,
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    [{ x: sx + b.x, y: 4.32, z: sz + b.z, w: 8.4, h: 0.54, angle: entryFace.angle }],
  );
  if (sign) group.add(sign);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 460 };
}

// ============================================================================
// 4. HILLENBRAND HALL + HILLENBRAND DINING COURT (128487952)
//    Official 8-story (25.4m) NW & SE diagonal L-wings + central tower core,
//    2-story (7.4m) SW glass-curtainwall Hillenbrand Dining Court pavilion,
//    and 2-story (8.2m) NE Data Mine Main Lobby atrium!
// ============================================================================
function buildHillenbrandHall(scene, b, world, material) {
  const group = new T.Group();
  group.name = 'Hillenbrand Hall & Dining Court';
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthTop = 2.0;
  const diningTop = 7.4;
  const lobbyTop = 8.2;
  const towerTop = 25.4;

  // Exact polygon slices verified against OSM ring of 128487952:
  // - NW 8-story L-wing: x <= -1104.5, z <= 199.0
  // - SE 8-story L-wing: x >= -1080.5, z >= 223.0
  // - Central 8-story diagonal core linking NW & SE wings:
  //   -1316 <= x - z <= -1291 AND -1113 <= x <= -1073 AND 191 <= z <= 231
  // - NE 2-story Main Lobby & Data Mine atrium: x - z >= -1291 (excluding SE wing)
  const nwTower = clipRect(b.ring, -Infinity, -1104.5, -Infinity, 199.0);
  const seTower = clipRect(b.ring, -1080.5, Infinity, 223.0, Infinity);
  let coreTower = clipRect(b.ring, -1113.5, -1073.0, 191.0, 231.0);
  coreTower = clipHalfPlane(coreTower, -1, 1, 1316.5);  // x - z >= -1316.5
  coreTower = clipHalfPlane(coreTower, 1, -1, -1290.5); // x - z <= -1290.5
  const neLobby = clipHalfPlane(clipRect(b.ring, -1094.0, Infinity, -Infinity, 212.5), -1, 1, 1289.0);

  // Full footprint up to 2-story Dining Court base (7.4m)
  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3);
  m.extrudeRing(b.ring, plinthTop, diningTop - plinthTop, P.hillBrickDeep, 1);
  // Subtle raised 2-story NE Data Mine Lobby crown (7.4..8.2m)
  m.extrudeRing(neLobby, diningTop, lobbyTop - diningTop, P.hillBrick, 1);
  // 8-story NW L-wing, Central Core, and SE L-wing rising cleanly to official 25.4m!
  m.extrudeRing(nwTower, diningTop, towerTop - diningTop, P.hillBrick, 1);
  m.extrudeRing(coreTower, diningTop, towerTop - diningTop + 0.4, P.hillBrickDeep, 1);
  m.extrudeRing(seTower, diningTop, towerTop - diningTop, P.hillBrick, 1);

  // Rooftop mechanical crown on central 8-story core (27.4m) + limestone parapet bands on L-wings
  m.box(16.0, 1.85, 16.0, -1093.0 - b.x, towerTop + 1.15, 210.7 - b.z, P.roofDark, 2, Math.PI * 0.25);

  // Window bands on the NW & SE 8-story L-wing exterior faces
  for (const [wingRing, seed] of [[nwTower, 1], [seTower, 2]]) {
    visitRingEdges(m, wingRing, b.x, b.z, 10.0, (wall, e) => {
      // Skip interior join edges
      if (Math.hypot(e.mx + 1093.0, e.mz - 210.7) < 22.0) return;
      wall.box(e.span + 0.2, 0.38, 0.34, 0, towerTop - 0.16, 0.12, P.stoneLight, 3);
      addTowerWindows(wall, e.span, 9.2, 5, 3.05, seed + e.i, { bayStep: 4.2, winW: 1.45, winH: 1.75, stripW: 1.78 });
    });
  }

  // Iconic 2-story SW Glass Curtainwall (HILLENBRAND DINING COURT) + NE Data Mine Lobby & Entrances!
  const signPlacements = [];
  const mainSignPlacements = [];
  visitRingEdges(m, b.ring, b.x, b.z, 6.0, (wall, e) => {
    const isSwDiningFace = e.mx < -1100.0 && e.mz > 218.0 && (e.nx < -0.3 || e.nz > 0.3);
    const isNeLobbyFace = e.mx > -1094.0 && e.mz < 211.0 && (e.nx > 0.3 || e.nz < -0.3);
    if (isSwDiningFace) {
      // Deep cantilevered bronze roof fascia & 2-story glowing glass dining curtainwall
      wall.box(e.span + 0.3, 0.32, 0.44, 0, diningTop - 0.14, 0.18, P.stoneLight, 3);
      wall.box(e.span + 0.75, 0.28, 1.05, 0, diningTop + 0.14, 0.46, P.bronzeDark, 0);
      wall.box(e.span + 0.45, 0.06, 0.70, 0, diningTop - 0.02, 0.46, P.glassWarmB, 5);
      const isMainDiningEntry = e.i === 12 || e.i === 15;
      const bays = Math.max(2, Math.floor((e.span - 1.0) / 4.2));
      const pitch = (e.span - 0.8) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        if (isMainDiningEntry && Math.abs(u) < 3.6) continue;
        wall.quad(pitch - 0.72, 4.9, u, 4.4, 0.12, P.glassWarmA, 5);
        wall.quad(0.09, 4.9, u, 4.4, 0.15, P.bronzeDark, 0);
        wall.box(0.42, 5.4, 0.36, u + pitch * 0.5, 4.4, 0.14, P.stoneLight, 3);
      }
      if (isMainDiningEntry) {
        // Grounded Hillenbrand Dining Court entrance canopy + double-door vestibule
        wall.box(8.8, 0.42, 3.1, 0, 4.25, 1.60, P.bronzeDark, 0);
        wall.box(9.0, 0.09, 3.2, 0, 4.50, 1.63, P.goldAccent, 0);
        wall.box(7.4, 0.06, 2.2, 0, 4.00, 1.56, P.glassWarmB, 5);
        addGroundedDormVestibule(wall, b, world, {
          u: 0,
          openW: 3.8,
          openH: 2.95,
          canopyBot: 4.03,
          postUs: [-3.8, 3.8],
          postOut: 2.85,
          postSize: 0.34,
          padW: 8.0,
          padD: 2.65,
        });
        const [px, pz] = wall.worldPoint(0, 3.20);
        signPlacements.push({ x: px + b.x, y: 4.26, z: pz + b.z, w: 8.2, h: 0.52, angle: wall.angle });
      }
      if (e.span >= 18.0) {
        const [px, pz] = wall.worldPoint(0, 0.96);
        signPlacements.push({ x: px + b.x, y: diningTop + 0.14, z: pz + b.z, w: 9.6, h: 0.54, angle: wall.angle });
      }
    } else if (isNeLobbyFace) {
      wall.box(e.span + 0.3, 0.32, 0.42, 0, lobbyTop - 0.14, 0.16, P.stoneLight, 3);
      // Real OSM NE Residence Hall / Data Mine main entrances on e[51] (north, -1074.75, 174.65)
      // and e[44] (east, -1056.95, 191.65)!
      if (e.i === 51 || e.i === 44) {
        wall.quad(e.span - 1.2, 2.2, 0, 6.2, 0.11, P.glassWarmB, 5);
        wall.box(8.4, 0.42, 3.0, 0, 4.22, 1.55, P.bronzeDark, 0);
        wall.box(8.6, 0.09, 3.1, 0, 4.46, 1.58, P.goldAccent, 0);
        wall.box(7.2, 0.06, 2.1, 0, 3.98, 1.50, P.glassWarmB, 5);
        addGroundedDormVestibule(wall, b, world, {
          u: 0,
          openW: 3.6,
          openH: 2.90,
          canopyBot: 4.01,
          postUs: [-3.6, 3.6],
          postOut: 2.75,
          postSize: 0.34,
          padW: 7.6,
          padD: 2.55,
        });
        const [px, pz] = wall.worldPoint(0, 3.10);
        mainSignPlacements.push({ x: px + b.x, y: 4.24, z: pz + b.z, w: 7.8, h: 0.50, angle: wall.angle });
      } else {
        const bays = Math.max(1, Math.floor((e.span - 0.8) / 3.8));
        const pitch = (e.span - 0.6) / bays;
        for (let bi = 0; bi < bays; bi++) {
          const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
          wall.quad(pitch - 0.7, 5.2, u, 4.7, 0.11, (bi + e.i) % 2 === 0 ? P.glassWarmB : P.glassCoolB, (bi + e.i) % 2 === 0 ? 5 : 6);
          wall.quad(0.08, 5.2, u, 4.7, 0.14, P.bronzeDark, 0);
        }
      }
    }
  });

  group.add(m.build(material, 'Hillenbrand Hall Structure', true));

  const signs = buildSignMesh(
    b,
    'Hillenbrand Dining Court signage',
    {
      width: 1024,
      height: 128,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 44px Georgia, serif',
      title: 'HILLENBRAND DINING COURT',
      sub: 'HILLENBRAND HALL · THE DATA MINE',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    signPlacements,
  );
  if (signs) group.add(signs);

  const mainSigns = buildSignMesh(
    b,
    'Hillenbrand Hall NE signage',
    {
      width: 1024,
      height: 128,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 46px Georgia, serif',
      title: 'HILLENBRAND HALL',
      sub: 'THE DATA MINE · PURDUE RESIDENCES',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    mainSignPlacements,
  );
  if (mainSigns) group.add(mainSigns);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 460 };
}

// ============================================================================
// 5. GEORGE A. HAWKINS HALL (117396585 — 430 W. Wood St., Walter Scholer 1968)
//    Iconic split-height mid-century high-rise: 13-story East Wing (42.7m),
//    9-story West Wing (30.5m), taller central elevator tower (36.2m),
//    recessed floor-to-ceiling glass lobby, and open-air curved cantilevered
//    concrete porte-cochere canopy on sculptural flared piers wrapping Hawkins Circle Drive!
// ============================================================================
export function belowHawkinsCanopy(building, x, y, z) {
  if (building.id !== HAWKINS_ID || y >= building.y + 3.92) return false;
  // Exempt the open-air curved SW crescent canopy (pt[2]..pt[15]) while keeping the solid
  // East Wing (x >= 191.1), West Wing (z <= 638.6), and Central Lobby Core (z <= 639.7) solid.
  if (x >= 191.0 && z >= 623.5) return false;
  if (z <= 639.7) return false;
  return true;
}

// Mid-century Hawkins Hall brick-pilaster window grid + top-floor square limestone relief plaques
function addHawkinsWindowGrid(wf, span, firstY, floors, floorH, seed, opts = {}) {
  const {
    bayStep = 4.05,
    winW = 2.05,
    winH = 1.68,
    pilasterW = 0.42,
    plaqueY = null,
    groundWindows = false,
  } = opts;
  const cols = Math.max(2, Math.floor((span - 1.4) / bayStep));
  const used = (cols - 1) * bayStep;
  const x0 = -used * 0.5;
  const topY = firstY + (floors - 1) * floorH + winH * 0.5 + 1.0;

  // Crisp vertical projecting brick pilasters framing every window column (matches hawkins_hero.jpg)
  for (let c = 0; c <= cols; c++) {
    const ux = x0 - bayStep * 0.5 + c * bayStep;
    if (Math.abs(ux) > span * 0.5 - 0.15) continue;
    wf.box(pilasterW, topY - 4.65, 0.20, ux, (topY + 4.65) * 0.5, 0.10, '#8d5342', 1);
  }

  for (let c = 0; c < cols; c++) {
    const ux = x0 + c * bayStep;
    for (let fl = 0; fl < floors; fl++) {
      const wy = firstY + fl * floorH;
      const hash = ((c * 13 + fl * 7 + seed * 11) & 15);
      const warm = hash % 4 === 0;
      const col = warm
        ? (hash % 2 === 0 ? P.glassWarmA : P.glassWarmB)
        : (hash % 2 === 0 ? P.glassCoolA : P.glassCoolB);
      // Dark bronze/aluminum casement surround + twin panes + center mullion + crisp limestone sill
      wf.quad(winW + 0.14, winH + 0.12, ux, wy, 0.05, P.bronzeDark, 0);
      wf.quad(winW, winH, ux, wy, 0.09, col, warm ? 5 : 6);
      wf.quad(0.08, winH, ux, wy, 0.11, '#8c949a', 4);
      wf.box(winW + 0.24, 0.14, 0.20, ux, wy - winH * 0.5 - 0.08, 0.10, P.stoneLight, 3);
    }
    // Signature top-floor recessed square limestone/concrete relief plaques (clearly visible in hawkins_hero.jpg!)
    if (plaqueY !== null) {
      wf.box(1.55, 1.38, 0.16, ux, plaqueY, 0.08, P.stoneMid, 3);
      wf.box(1.18, 1.02, 0.18, ux, plaqueY, 0.12, P.stoneLight, 3);
    }
    // Ground-floor lounge/office dark-framed windows tucked beneath the y = 4.55m limestone belt
    if (groundWindows && c % 2 === 0) {
      wf.quad(winW + 0.22, 2.05, ux, 2.35, 0.05, P.bronzeDark, 0);
      wf.quad(winW + 0.06, 1.92, ux, 2.35, 0.09, c % 4 === 0 ? P.glassWarmB : P.glassCoolA, c % 4 === 0 ? 5 : 6);
      wf.box(winW + 0.30, 0.16, 0.22, ux, 1.30, 0.10, P.stoneLight, 3);
    }
  }
}

function buildHawkinsHall(scene, b, material) {
  const group = new T.Group();
  group.name = 'Hawkins Hall';
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthH = 0.95;
  const canopyBot = 3.98;
  const canopyTop = 4.55;
  const westTop = 30.5;
  const bridgeTop = 36.2; // Taller central elevator core visible between West & East towers in hawkins_hero.jpg!
  const eastTop = 42.7;
  const brickColor = '#9b5c49';

  // Split OSM footprint cleanly into enclosed brick towers vs open-air curved SW canopy arcade
  const eastWing = clipRect(b.ring, 191.1, Infinity, -Infinity, Infinity);
  const westWing = clipRect(b.ring, -Infinity, 175.85, -Infinity, 638.6);
  const centerCore = clipRect(b.ring, 175.75, 191.2, -Infinity, 639.7);
  // Exact OSM curved crescent canopy + connecting neck to the front lobby (pt[2]..pt[15]!)
  const canopyRing = b.ring.length >= 16 ? b.ring.slice(2, 16) : [];

  // 1. Enclosed Towers & Central Lobby Core — brick goes cleanly down to a crisp limestone plinth (NO solid concrete bunker!)
  for (const [ring, topY] of [
    [eastWing, eastTop],
    [westWing, westTop],
    [centerCore, westTop],
  ]) {
    m.extrudeRing(ring, base, plinthH - base, P.stoneMid, 3);
    m.extrudeRing(ring, plinthH, topY - plinthH, brickColor, 1);
    // Continuous limestone water-table sill & canopy-height belt course tying the towers to the curved canopy
    m.extrudeRing(ring, plinthH - 0.12, 0.20, P.stoneLight, 3);
    m.extrudeRing(ring, canopyTop - 0.16, 0.26, P.stoneLight, 3);
  }

  // Central Elevator Penthouse Tower rising between the 9-story West Wing & 13-story East Wing (y = 30.5..36.2m)
  const cx = 183.5 - b.x;
  const cz = 630.5 - b.z;
  m.box(15.0, bridgeTop - westTop, 16.5, cx, (bridgeTop + westTop) * 0.5, cz, brickColor, 1);
  m.box(15.5, 0.45, 17.0, cx, bridgeTop + 0.18, cz, P.stoneLight, 3);
  m.box(8.8, 2.0, 9.6, cx, bridgeTop + 1.35, cz, P.roofDark, 2);

  // Rooftop mechanical crown & limestone parapet coping on East Wing (13 stories) & West Wing (9 stories)
  const ex = 198.9 - b.x;
  const ez = 655.6 - b.z;
  m.box(16.1, 0.55, 64.4, ex, eastTop + 0.20, ez, P.stoneLight, 3);
  m.box(10.6, 3.2, 34.0, ex, eastTop + 2.05, ez, P.roofDark, 2);

  const wx = 167.3 - b.x;
  const wz = 615.3 - b.z;
  m.box(17.8, 0.50, 46.8, wx, westTop + 0.18, wz, P.stoneLight, 3);
  m.box(10.0, 2.2, 18.0, wx, westTop + 1.48, wz, P.roofDark, 2);

  // 2. ICONIC OPEN-AIR CURVED MID-CENTURY CONCRETE CANOPY ARCADE (pt[2]..pt[15], y = 3.98..4.55m)
  //    Completely open underneath (y = 0..3.98m) along Hawkins Circle Drive's curved sidewalk!
  if (canopyRing.length >= 6) {
    m.extrudeRing(canopyRing, canopyBot, canopyTop - canopyBot, P.stoneLight, 3);
    m.extrudeRing(canopyRing, canopyTop, 0.10, P.bronzeDark, 2);
  }
  // Sculptural mid-century flared T-capital concrete piers supporting the curved canopy (matches hawkins_hero.jpg!)
  const canopyPiers = [
    [167.4, 643.5, 0.08],
    [173.4, 643.9, 0.26],
    [179.1, 646.4, 0.62],
    [183.5, 650.4, 0.98],
    [185.8, 655.8, 1.36],
    [186.1, 661.4, 1.54],
  ];
  for (const [px, pz, yaw] of canopyPiers) {
    const lx = px - b.x;
    const lz = pz - b.z;
    // Grounded limestone plinth pad
    m.box(0.86, 0.42, 0.86, lx, 0.12, lz, P.stoneMid, 3, yaw);
    // Slender fluted mid-century concrete column shaft
    m.box(0.46, 3.15, 0.52, lx, 1.85, lz, P.hawkinsConcrete, 4, yaw);
    // Iconic flared T-capital haunch spreading cleanly into the underside of the cantilevered canopy slab
    m.box(0.54, 0.44, 1.35, lx, 3.55, lz, P.stoneLight, 3, yaw);
    m.box(0.62, 0.28, 2.35, lx, 3.85, lz, P.stoneLight, 3, yaw);
  }
  // Two sleek entry bridge columns flanking the connecting canopy neck into the glass lobby
  for (const px of [180.7, 186.4]) {
    const lx = px - b.x;
    const lz = 643.2 - b.z;
    m.box(0.42, 3.95, 0.42, lx, 1.98, lz, P.hawkinsConcrete, 4);
    m.box(0.68, 0.28, 0.68, lx, 3.86, lz, P.stoneLight, 3);
  }
  // Warm recessed architectural soffit downlights glowing softly along the curved canopy underside!
  const soffitLights = [
    [167.4, 643.5], [170.5, 643.7], [173.4, 643.9], [176.4, 644.9],
    [179.1, 646.4], [181.5, 648.2], [183.5, 650.4], [185.0, 653.0],
    [185.8, 655.8], [186.0, 658.6], [186.1, 661.4],
    [183.5, 644.4], [183.5, 641.8],
  ];
  for (const [lxW, lzW] of soffitLights) {
    m.box(0.55, 0.05, 0.55, lxW - b.x, canopyBot - 0.02, lzW - b.z, P.glassWarmB, 5);
  }

  // 3. RECESSED FLOOR-TO-CEILING MID-CENTURY GLASS LOBBY & MAIN ENTRANCE DOORS (z = 639.6)
  const lobbyWf = m.wallFrame(183.5 - b.x, 639.65 - b.z, 0, 1);
  // Dark architectural mullion backdrop & warm inviting interior lobby glow
  lobbyWf.quad(14.4, 3.85, 0, 2.02, 0.06, P.bronzeDark, 0);
  const lobbyBays = 6;
  const bayW = 14.2 / lobbyBays;
  for (let i = 0; i < lobbyBays; i++) {
    const u = -7.1 + (i + 0.5) * bayW;
    const isDoor = i === 2 || i === 3;
    lobbyWf.quad(bayW - 0.14, isDoor ? 2.55 : 3.45, u, isDoor ? 1.38 : 2.02, 0.12, isDoor ? P.glassWarmB : P.glassWarmA, 5);
    if (isDoor) {
      // Transom glass above entry doors + brushed aluminum door push bars
      lobbyWf.quad(bayW - 0.14, 0.92, u, 3.30, 0.12, P.glassWarmA, 5);
      lobbyWf.box(bayW - 0.10, 0.12, 0.14, u, 2.74, 0.14, '#c2c7cc', 4);
      lobbyWf.box(0.85, 0.06, 0.08, u, 1.15, 0.18, '#d4d8dc', 4);
    }
  }
  for (let i = 0; i <= lobbyBays; i++) {
    lobbyWf.box(0.11, 3.88, 0.22, -7.1 + i * bayW, 2.02, 0.16, '#c0c5ca', 4);
  }
  // Low concrete entry threshold apron & warm lobby planters flanking the doors
  lobbyWf.box(14.8, 0.20, 1.85, 0, 0.08, 0.85, P.stoneLight, 3);
  for (const side of [-1, 1]) {
    lobbyWf.box(3.4, 0.68, 0.95, side * 5.2, 0.42, 0.65, P.stoneMid, 3);
    lobbyWf.box(3.1, 0.52, 0.72, side * 5.2, 0.96, 0.65, '#3b5832', 0);
  }
  // Brick & limestone landscaping beds softening the ground-floor bases of both wings facing Circle Drive
  m.box(13.8, 0.62, 1.45, 167.2 - b.x, 0.35, 639.2 - b.z, P.stoneMid, 3);
  m.box(13.2, 0.55, 1.05, 167.2 - b.x, 0.86, 639.2 - b.z, '#3e5c34', 0);
  m.box(1.45, 0.62, 16.5, 190.4 - b.x, 0.35, 673.5 - b.z, P.stoneMid, 3);
  m.box(1.05, 0.55, 15.8, 190.4 - b.x, 0.86, 673.5 - b.z, '#3e5c34', 0);

  // 4. AUTHENTIC MID-CENTURY BRICK TOWER FACADES ON ALL SIDES (no blank brick cliffs!)
  // East Wing West (facing Circle Drive) & East (facing Grant St Garage): 12 residential stories + 13th-floor plaques
  for (const side of [-1, 1]) {
    const eFace = m.wallFrame(ex + side * 7.75, ez, side, 0);
    addHawkinsWindowGrid(eFace, 62.0, 6.4, 11, 3.08, side > 0 ? 3 : 4, {
      bayStep: 3.95,
      winW: 2.02,
      winH: 1.66,
      plaqueY: 41.2,
      groundWindows: true,
    });
  }
  // East Wing South (facing W Wood St) & North end walls: 3 window columns + top plaques
  for (const side of [-1, 1]) {
    const eEnd = m.wallFrame(ex, ez + side * 31.95, 0, side);
    addHawkinsWindowGrid(eEnd, 14.2, 6.4, 11, 3.08, side > 0 ? 7 : 8, {
      bayStep: 4.1,
      winW: 2.0,
      winH: 1.66,
      plaqueY: 41.2,
      groundWindows: side > 0,
    });
  }
  // West Wing West (facing Sheetz St) & East walls: 8 residential stories + 9th-floor plaques
  for (const side of [-1, 1]) {
    const wFace = m.wallFrame(wx + side * 8.65, wz, side, 0);
    addHawkinsWindowGrid(wFace, 44.5, 6.4, 7, 3.10, side > 0 ? 5 : 6, {
      bayStep: 4.0,
      winW: 2.02,
      winH: 1.66,
      plaqueY: 28.9,
      groundWindows: side < 0,
    });
  }
  // West Wing SOUTH END WALL (facing Hawkins Circle Drive — fixes the blank brick cliff on the left of user's screenshot!)
  // & North end wall: 4 full vertical window columns + top plaques matching hawkins_hero.jpg!
  for (const side of [-1, 1]) {
    const wEnd = m.wallFrame(wx, wz + side * 23.15, 0, side);
    addHawkinsWindowGrid(wEnd, 16.4, 6.4, 7, 3.10, side > 0 ? 9 : 10, {
      bayStep: 3.85,
      winW: 1.98,
      winH: 1.64,
      plaqueY: 28.9,
      groundWindows: side > 0,
    });
  }
  // Central Elevator Bridge South Wall (above the glass lobby, facing Circle Drive): 3 columns up to the elevator penthouse!
  const bridgeSouth = m.wallFrame(cx, 639.62 - b.z, 0, 1);
  addHawkinsWindowGrid(bridgeSouth, 13.8, 6.4, 9, 3.10, 11, {
    bayStep: 4.0,
    winW: 1.96,
    winH: 1.64,
    plaqueY: null,
    groundWindows: false,
  });

  // 5. PURDUE UNIVERSITY RESIDENCES MONUMENT SIGN BESIDE HAWKINS CIRCLE DRIVE ENTRY
  const monX = 162.8 - b.x;
  const monZ = 647.2 - b.z;
  const monYaw = -0.52;
  m.box(3.45, 0.34, 0.82, monX, 0.14, monZ, P.stoneMid, 3, monYaw);
  m.box(3.15, 1.38, 0.56, monX, 0.96, monZ, brickColor, 1, monYaw);
  m.box(3.35, 0.16, 0.68, monX, 1.72, monZ, P.stoneLight, 3, monYaw);

  group.add(m.build(material, 'Hawkins Hall Structure', true));

  // Crisp backlit-legible "HAWKINS HALL" signage flush on the curved canopy chord pt[10](174.0,646.4)->pt[9](179.6,650.0) + monument sign
  const canopySignAngle = Math.atan2(-0.541, 0.841); // Exact outward SW normal of front canopy chord
  const sign = buildSignMesh(
    b,
    'Hawkins Hall signage',
    {
      width: 768,
      height: 112,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 44px Georgia, serif',
      title: 'HAWKINS HALL',
      sub: 'PURDUE UNIVERSITY RESIDENCES',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    [
      // Mounted flush on the outer curved canopy fascia facing Hawkins Circle Drive
      { x: 176.55, y: 4.26, z: 648.58, w: 4.6, h: 0.46, angle: canopySignAngle },
      // Mounted on the front face of the brick monument sign by the circle drive entrance
      { x: 162.66, y: 1.02, z: 647.46, w: 2.65, h: 0.56, angle: monYaw },
    ],
  );
  if (sign) group.add(sign);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 420 };
}

// ============================================================================
// 6, 7, 8. WILEY HALL (12647701), TARKINGTON HALL (12647702), OWEN HALL (12647862)
//          Classic 1958 4-story H-Quad dorms: 4-story E/W residential wings (12.8m)
//          connected by a 1-story central main lounge/lobby (4.6m) w/ 2 real courtyards!
// ============================================================================
function buildHQuadDorm(scene, b, world, material, cfg) {
  const group = new T.Group();
  group.name = cfg.name;
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthTop = 1.35;
  const lobbyTop = 4.65;
  const wingTop = 12.80;

  // Exact polygon clips strictly outside the 2 courtyard holes!
  const westWing = clipRect(b.ring, -Infinity, cfg.westCutX, -Infinity, Infinity);
  const eastWing = clipRect(b.ring, cfg.eastCutX, Infinity, -Infinity, Infinity);

  // Full footprint + real 2 courtyard holes extruded to 1-story central main lounge (4.65m)
  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3, b.holes);
  m.extrudeRing(b.ring, plinthTop, lobbyTop - plinthTop, P.hQuadBrickDeep, 1, b.holes);
  // 4-story West & East residential wings stacked cleanly above 4.65m up to 12.80m!
  m.extrudeRing(westWing, lobbyTop, wingTop - lobbyTop, P.hQuadBrick, 1);
  m.extrudeRing(eastWing, lobbyTop, wingTop - lobbyTop, P.hQuadBrick, 1);

  const wingLen = b.box[3] - b.box[1] - 1.5;
  const westCX = (b.box[0] + cfg.westCutX) * 0.5;
  const eastCX = (cfg.eastCutX + b.box[2]) * 0.5;
  const wingW = Math.abs(cfg.westCutX - b.box[0]);

  for (const [wx, seed] of [[westCX, cfg.seed], [eastCX, cfg.seed + 5]]) {
    // Limestone roof coping & subtle central stair bulkhead
    m.box(wingW + 0.5, 0.34, wingLen + 1.0, wx - b.x, wingTop + 0.14, 0, P.stoneLight, 3);
    m.box(6.4, 1.45, 14.0, wx - b.x, wingTop + 0.96, 0, P.roofDark, 2);
    // Horizontal limestone belt courses & 4 rhythmic floors of mid-century dorm casement windows
    for (const side of [-1, 1]) {
      const face = m.wallFrame(wx - b.x + side * (wingW * 0.5 + 0.04), 0, side, 0);
      face.box(wingLen, 0.18, 0.22, 0, 4.65, 0.06, P.stoneLight, 3);
      face.box(wingLen, 0.18, 0.22, 0, 8.75, 0.06, P.stoneMid, 3);
      const bays = Math.floor((wingLen - 4.0) / 4.4);
      const pitch = (wingLen - 3.6) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        for (let f = 0; f < 4; f++) {
          const wy = 2.6 + f * 2.68;
          const warm = (seed * 11 + bi * 5 + f * 3) % 8 < 3;
          face.quad(1.65, 1.48, u, wy, 0.08, warm ? P.glassWarmA : P.glassCoolA, warm ? 5 : 6);
        }
      }
    }
  }

  // Central 1-story Main Lounge picture windows + projecting entrance canopy anchored FLUSH to real OSM wall Z!
  const signPlacements = [];
  // 1) Primary front entrance on the exact 37m main central link wall (Wiley south -70.6, Tarkington north -247.8, Owen south -380.4)
  {
    const face = m.wallFrame(cfg.mainX - b.x, cfg.mainZ - b.z, 0, cfg.entryDir);
    face.box(36.8, 0.30, 0.38, 0, lobbyTop - 0.12, 0.15, P.stoneLight, 3);
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue; // open center bay for full vestibule & sidelights!
      face.quad(4.1, 2.55, i * 4.8, 2.75, 0.10, i % 2 === 0 ? P.glassWarmB : P.glassWarmA, 5);
      face.box(0.38, 3.3, 0.32, i * 4.8 + (i > 0 ? 2.25 : -2.25), 2.75, 0.14, P.stoneLight, 3);
    }
    face.box(9.6, 0.40, 3.2, 0, 3.82, 1.65, P.bronzeDark, 0);
    face.box(9.8, 0.08, 3.3, 0, 4.05, 1.68, P.goldAccent, 0);
    face.box(8.2, 0.06, 2.3, 0, 3.60, 1.60, P.glassWarmB, 5);
    addGroundedDormVestibule(face, b, world, {
      u: 0,
      openW: 4.0,
      openH: 2.82,
      canopyBot: 3.63,
      postUs: [-4.2, 4.2],
      postOut: 2.95,
      postSize: 0.34,
      padW: 8.6,
      padD: 2.75,
    });
    const [px, pz] = face.worldPoint(0, 3.28);
    signPlacements.push({ x: px + b.x, y: 3.84, z: pz + b.z, w: 8.6, h: 0.50, angle: face.angle });
  }
  // 2) Secondary rear courtyard/link entrance anchored flush to real opposite projecting bay
  {
    const rearDir = -cfg.entryDir;
    const face = m.wallFrame(cfg.rearX - b.x, cfg.rearZ - b.z, 0, rearDir);
    face.box(cfg.rearSpan, 0.28, 0.36, 0, lobbyTop - 0.12, 0.14, P.stoneLight, 3);
    face.box(5.4, 0.30, 1.7, 0, 3.74, 0.88, P.bronzeDark, 0);
    face.box(5.5, 0.06, 1.76, 0, 3.91, 0.90, P.goldAccent, 0);
    addGroundedDormVestibule(face, b, world, {
      u: 0,
      openW: 2.8,
      openH: 2.76,
      canopyBot: 3.59,
      postUs: [],
      padW: 4.8,
      padD: 1.75,
    });
  }
  // 3) Grounded East & West central wing stair/street entries (exact OSM entrances!)
  for (const [ex, ez, dir] of [[cfg.westDoorX, cfg.sideDoorZ, -1], [cfg.eastDoorX, cfg.sideDoorZ, 1]]) {
    const sideFace = m.wallFrame(ex - b.x, ez - b.z, dir, 0);
    sideFace.box(4.2, 0.24, 1.25, 0, 3.66, 0.65, P.bronzeDark, 0);
    addGroundedDormVestibule(sideFace, b, world, {
      u: 0,
      openW: 2.2,
      openH: 2.72,
      canopyBot: 3.54,
      postUs: [],
      padW: 3.8,
      padD: 1.45,
      sidelights: false,
    });
  }

  group.add(m.build(material, cfg.name + ' Structure', true));

  const signs = buildSignMesh(
    b,
    cfg.name + ' signage',
    {
      width: 1024,
      height: 128,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 48px Georgia, serif',
      title: cfg.title,
      sub: cfg.sub || 'PURDUE UNIVERSITY RESIDENCES · EST. 1958',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    signPlacements,
  );
  if (signs) group.add(signs);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 460 };
}

// ============================================================================
// 9. MEREDITH HALL (128488696)
//    1952 4-story X-shaped residence hall (12.5m official) + 1-story central lobby (4.8m)!
// ============================================================================
function buildMeredithHall(scene, b, world, material) {
  const group = new T.Group();
  group.name = 'Meredith Hall';
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthTop = 1.3;
  const lobbyTop = 4.8;
  const wingTop = 12.5;

  // Clip the 4 diagonal X-wings cleanly outside the central 1-story lobby core!
  const cx = -807.2;
  const cz = 253.3;
  const nwWing = clipHalfPlane(clipRect(b.ring, -Infinity, cx - 8.0, -Infinity, cz - 8.0), 1, 1, cx + cz - 26.0);
  const neWing = clipHalfPlane(clipRect(b.ring, cx + 8.0, Infinity, -Infinity, cz - 8.0), -1, 1, -(cx - cz) - 26.0);
  const swWing = clipHalfPlane(clipRect(b.ring, -Infinity, cx - 8.0, cz + 8.0, Infinity), 1, -1, (cx - cz) - 26.0);
  const seWing = clipHalfPlane(clipRect(b.ring, cx + 8.0, Infinity, cz + 8.0, Infinity), -1, -1, -(cx + cz) - 26.0);

  // Full X-footprint up to 1-story central lobby (4.8m)
  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3);
  m.extrudeRing(b.ring, plinthTop, lobbyTop - plinthTop, P.meredithBrick, 1);
  // 4 diagonal X-wings rising cleanly to official 12.5m (4 stories!)
  for (const wing of [nwWing, neWing, swWing, seWing]) {
    m.extrudeRing(wing, lobbyTop, wingTop - lobbyTop, P.meredithBrick, 1);
    visitRingEdges(m, wing, b.x, b.z, 14.0, (wall, e) => {
      wall.box(e.span + 0.2, 0.30, 0.34, 0, wingTop - 0.14, 0.12, P.stoneLight, 3);
      const bays = Math.max(2, Math.floor((e.span - 2.0) / 4.2));
      const pitch = (e.span - 1.8) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        for (let f = 0; f < 4; f++) {
          const wy = 2.5 + f * 2.62;
          const warm = (e.i * 5 + bi * 3 + f * 7) % 8 < 3;
          wall.quad(1.55, 1.42, u, wy, 0.08, warm ? P.glassWarmA : P.glassCoolA, warm ? 5 : 6);
        }
      }
    });
  }

  // Central lobby glazed west entrance anchored FLUSH to exact 10.2m wall e[4] (-828.55, 252.2) — zero floating cornice overhang!
  const westLobby = m.wallFrame(-828.55 - b.x, 252.2 - b.z, -1, 0);
  westLobby.box(10.2, 0.30, 0.40, 0, lobbyTop - 0.12, 0.15, P.stoneLight, 3);
  westLobby.quad(9.2, 2.55, 0, 2.75, 0.10, P.glassWarmB, 5);
  westLobby.box(7.8, 0.38, 2.95, 0, 3.86, 1.52, P.bronzeDark, 0);
  westLobby.box(8.0, 0.08, 3.05, 0, 4.08, 1.55, P.goldAccent, 0);
  westLobby.box(6.6, 0.06, 2.05, 0, 3.64, 1.48, P.glassWarmB, 5);
  addGroundedDormVestibule(westLobby, b, world, {
    u: 0,
    openW: 3.6,
    openH: 2.85,
    canopyBot: 3.67,
    postUs: [-3.35, 3.35],
    postOut: 2.68,
    postSize: 0.32,
    padW: 7.0,
    padD: 2.50,
  });

  // Grounded courtyard entrances on North (e[24], z=231.5), South (e[11], z=275.9) & East (e[17], x=-782.55) lobby walls!
  for (const [ex, ez, nx, nz, span] of [
    [-807.3, 231.5, 0, -1, 24.5],
    [-806.9, 275.9, 0, 1, 25.0],
    [-782.55, 252.1, 1, 0, 23.4],
  ]) {
    const cf = m.wallFrame(ex - b.x, ez - b.z, nx, nz);
    cf.box(span, 0.28, 0.36, 0, lobbyTop - 0.12, 0.14, P.stoneLight, 3);
    for (const u of [-7.2, 7.2]) {
      cf.quad(4.6, 2.4, u, 2.8, 0.10, P.glassWarmA, 5);
    }
    cf.box(5.6, 0.30, 1.65, 0, 3.80, 0.85, P.bronzeDark, 0);
    cf.box(5.7, 0.06, 1.70, 0, 3.97, 0.87, P.goldAccent, 0);
    addGroundedDormVestibule(cf, b, world, {
      u: 0,
      openW: 3.2,
      openH: 2.80,
      canopyBot: 3.65,
      postUs: [],
      padW: 5.0,
      padD: 1.75,
    });
  }

  group.add(m.build(material, 'Meredith Hall Structure', true));

  const [sx, sz] = westLobby.worldPoint(0, 3.04);
  const sign = buildSignMesh(
    b,
    'Meredith Hall signage',
    {
      width: 768,
      height: 112,
      bg: '#23262b',
      border: '#cfa85c',
      fg: '#f2e8d4',
      font: '700 46px Georgia, serif',
      title: 'MEREDITH HALL',
      sub: 'VIRGINIA C. MEREDITH · EST. 1952',
      subColor: '#d7c496',
      subFont: '600 18px system-ui, sans-serif',
    },
    [{ x: sx + b.x, y: 3.88, z: sz + b.z, w: 7.2, h: 0.48, angle: westLobby.angle }],
  );
  if (sign) group.add(sign);

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 460 };
}

// ============================================================================
// 10 & 11. DUHME HALL (936763597) & SHEALY HALL (128488695) — WINDSOR HALLS
//          Tudor/Georgian 3-story brick & steep dark-slate roof (12.0m eaves, 16.2m ridge)
//          matching Windsor Halls (128488698) in campus-life-icons.js!
// ============================================================================
function addPitchedRoof(m, b, eaves, rise, slope, color) {
  const localRing = b.ring.map(([px, pz]) => [px - b.x, pz - b.z]);
  const shape = new T.Shape(localRing.map(([px, pz]) => new T.Vector2(px, -pz)));
  let base = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  if (base.index) {
    const tmp = base;
    base = tmp.toNonIndexed();
    tmp.dispose();
  }
  const pos = base.attributes.position;
  const coords = [];
  const maxSq = 8.2 * 8.2;
  function roofY(lx, lz) {
    return eaves + Math.min(rise, distToRing(lx, lz, localRing) * slope);
  }
  function emit(a, bPt, c, depth) {
    const d0 = (a[0] - bPt[0]) ** 2 + (a[1] - bPt[1]) ** 2;
    const d1 = (bPt[0] - c[0]) ** 2 + (bPt[1] - c[1]) ** 2;
    const d2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
    if (depth < 1 && Math.max(d0, d1, d2) > maxSq) {
      const ab = [(a[0] + bPt[0]) * 0.5, (a[1] + bPt[1]) * 0.5];
      const bc = [(bPt[0] + c[0]) * 0.5, (bPt[1] + c[1]) * 0.5];
      const ca = [(c[0] + a[0]) * 0.5, (c[1] + a[1]) * 0.5];
      emit(a, ab, ca, depth + 1);
      emit(ab, bPt, bc, depth + 1);
      emit(ca, bc, c, depth + 1);
      emit(ab, bc, ca, depth + 1);
      return;
    }
    for (const [px, pz] of [a, bPt, c]) coords.push(px, roofY(px, pz), pz);
  }
  for (let i = 0; i < pos.count; i += 3) {
    emit([pos.getX(i), pos.getZ(i)], [pos.getX(i + 1), pos.getZ(i + 1)], [pos.getX(i + 2), pos.getZ(i + 2)], 0);
  }
  base.dispose();
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.computeVertexNormals();
  m.add(geo, color, 2);
}

function buildWindsorWingHall(scene, b, world, material, name, portals) {
  const group = new T.Group();
  group.name = name;
  group.position.set(b.x, b.y, b.z);
  const m = makeBatch(b.x, b.z);
  const base = -1.6;
  const plinthTop = 1.65;
  const wallTop = 12.0;
  const roofRise = 4.2; // official R = 53 ft = 16.15m!

  m.extrudeRing(b.ring, base, plinthTop - base, P.stoneMid, 3);
  m.extrudeRing(b.ring, plinthTop, wallTop - plinthTop, P.windsorBrick, 1);
  addPitchedRoof(m, b, wallTop - 0.06, roofRise, 0.70, P.slateDark);

  visitRingEdges(m, b.ring, b.x, b.z, 5.5, (wall, e) => {
    const { span } = e;
    wall.box(span + 0.14, 0.20, 0.26, 0, plinthTop + 0.04, 0.08, P.stoneLight, 3);
    wall.box(span + 0.14, 0.16, 0.22, 0, 5.0, 0.06, P.stoneMid, 3);
    wall.box(span + 0.22, 0.28, 0.38, 0, wallTop - 0.10, 0.14, P.creamTrim, 3);

    const bays = Math.floor((span - 1.6) / 4.8);
    if (bays >= 1) {
      const pitch = (span - 1.4) / bays;
      for (let bi = 0; bi < bays; bi++) {
        const u = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const hash = (e.i * 7 + bi * 5) % 11;
        for (const [wy, off] of [[3.2, 0], [6.65, 3], [9.85, 7]]) {
          const warm = (hash + off) % 11 < 6;
          wall.quad(1.42, 1.88, u, wy, 0.05, P.creamTrim, 3);
          wall.quad(1.22, 1.68, u, wy, 0.085, warm ? P.glassWarmA : P.glassCoolA, warm ? 5 : 6);
        }
      }
    }
    // Georgian roof dormers along major wings
    if (span >= 14.0) {
      const dCount = Math.max(2, Math.min(3, Math.floor(span / 8.5)));
      const dStep = (span - 4.0) / dCount;
      for (let di = 0; di < dCount; di++) {
        const u = -((dCount - 1) * 0.5) * dStep + di * dStep;
        wall.box(1.75, 1.85, 1.8, u, wallTop + 0.92, -0.78, P.creamTrim, 3);
        wall.extrude([[-0.96, 0], [0.96, 0], [0, 0.78]], 2.0, u, wallTop + 1.84, -1.72, P.slateMid, 2);
        wall.quad(1.15, 1.25, u, wallTop + 0.90, 0.16, (di + e.i) % 2 === 0 ? P.glassWarmB : P.glassCoolB, (di + e.i) % 2 === 0 ? 5 : 6);
      }
    }
  });

  // Classical Collegiate Georgian limestone pedimented entrance porticos at TRUE street & courtyard OSM entrances!
  const signPlacements = [];
  for (const p of portals || []) {
    const pf = m.wallFrame(p.x - b.x, p.z - b.z, p.nx, p.nz);
    // Classical limestone backing surround + cornice + triangular pediment + soffit downlight
    pf.box(4.8, 0.36, 1.85, 0, 3.74, 0.92, P.stoneLight, 3);
    pf.extrude([[-2.5, 0], [2.5, 0], [0, 0.96]], 1.90, 0, 3.92, 0.02, P.stoneLight, 3);
    pf.box(3.4, 0.06, 1.10, 0, 3.54, 0.95, P.glassWarmB, 5);
    addGroundedDormVestibule(pf, b, world, {
      u: 0,
      openW: 2.5,
      openH: 2.75,
      canopyBot: 3.56,
      postUs: [-1.95, 1.95],
      postOut: 1.56,
      postSize: 0.30,
      padW: 4.8,
      padD: 1.85,
      sidelights: false,
      stoneSurround: true,
      outShift: p.sign ? 0.22 : 0,
    });
    if (p.sign) {
      const [sx, sz] = pf.worldPoint(0, 1.90);
      signPlacements.push({ x: sx + b.x, y: 3.74, z: sz + b.z, w: 3.8, h: 0.34, angle: pf.angle });
    }
  }

  // Historic Windsor brick chimneys
  for (const dx of [-14.0, 0, 14.0]) {
    m.box(1.35, 4.6, 1.05, dx, wallTop + 1.9, 0, P.windsorBrickAlt, 1);
    m.box(1.55, 0.22, 1.25, dx, wallTop + 4.25, 0, P.stoneLight, 3);
  }

  group.add(m.build(material, name + ' Structure', true));

  if (signPlacements.length) {
    const shortTitle = name.replace(/ Residence/i, '').toUpperCase();
    const sign = buildSignMesh(
      b,
      name + ' signage',
      {
        width: 768,
        height: 96,
        bg: '#23262b',
        border: '#cfa85c',
        fg: '#f2e8d4',
        font: '700 42px Georgia, serif',
        title: shortTitle,
        sub: 'WINDSOR HALLS · PURDUE',
        subColor: '#d7c496',
        subFont: '600 16px system-ui, sans-serif',
      },
      signPlacements,
    );
    if (sign) group.add(sign);
  }

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);
  return { group, x: b.x, z: b.z, radius: 440 };
}

// ============================================================================
// 12. PROCEDURAL MODERN RESIDENCE HALL ARCHITECTURAL ENTRANCE PORTALS
//     Upgrades Honors College North & South, Meredith Hall South, First Street
//     Towers Central, South Hall, and 3rd and West with grounded architectural
//     canopies, double-door vestibules + sidelights, sconces & Purdue signage!
// ============================================================================
export const PROCEDURAL_DORM_PORTALS = [
  // Honors College & Residences North (470285119): Russell St East grand entry + 3rd St North entry
  { id: 470285119, x: -472.75, z: 202.90, nx: 1.0, nz: 0.02, openW: 4.0, canopyW: 9.2, title: 'HONORS COLLEGE & RESIDENCES', sub: 'NORTH BUILDING · 1101 THIRD ST.' },
  { id: 470285119, x: -512.70, z: 164.72, nx: 0.0, nz: -1.0, openW: 3.4, canopyW: 7.8, title: 'HONORS COLLEGE NORTH', sub: 'PURDUE UNIVERSITY RESIDENCES' },
  // Honors College & Residences South (518434567): Russell St East entry + North link entry
  { id: 518434567, x: -468.10, z: 314.10, nx: 1.0, nz: 0.01, openW: 3.8, canopyW: 8.6, title: 'HONORS COLLEGE & RESIDENCES', sub: 'SOUTH BUILDING · PURDUE' },
  { id: 518434567, x: -483.60, z: 265.35, nx: 0.0, nz: -1.0, openW: 3.2, canopyW: 7.2, title: 'HONORS COLLEGE SOUTH', sub: 'PURDUE UNIVERSITY RESIDENCES' },
  // Meredith Hall South (859157050): First St North main entrance + South entry
  { id: 859157050, x: -794.00, z: 318.20, nx: 0.0, nz: -1.0, openW: 4.2, canopyW: 9.4, title: 'MEREDITH HALL SOUTH', sub: '1225 FIRST ST. · PURDUE RESIDENCES' },
  { id: 859157050, x: -793.60, z: 338.90, nx: 0.0, nz: 1.0, openW: 3.4, canopyW: 7.6, title: 'MEREDITH HALL SOUTH', sub: 'PURDUE UNIVERSITY RESIDENCES' },
  // First Street Towers Central (283274998): Main North plaza entrance canopy & signage
  { id: 283274998, x: -912.10, z: 396.65, nx: 0.0, nz: -1.0, openW: 4.0, canopyW: 9.2, title: 'FIRST STREET TOWERS', sub: '1250 FIRST ST. · CENTRAL COMMONS' },
  // South Hall (1558636642): North courtyard main entrance + South MacArthur approach
  { id: 1558636642, x: -1077.50, z: 284.85, nx: 0.0, nz: -1.0, openW: 4.0, canopyW: 9.0, title: 'SOUTH HALL', sub: '201 N. MacARTHUR DR. · PURDUE' },
  { id: 1558636642, x: -1056.60, z: 311.20, nx: 0.0, nz: 1.0, openW: 3.4, canopyW: 7.8, title: 'SOUTH HALL', sub: 'PURDUE UNIVERSITY RESIDENCES' },
  // 3rd and West (1324500897): North 3rd St main entrance + East courtyard entry
  { id: 1324500897, x: -1357.70, z: 146.10, nx: 0.0, nz: -1.0, openW: 4.0, canopyW: 9.2, title: '3RD AND WEST', sub: 'PURDUE UNIVERSITY RESIDENCES' },
  { id: 1324500897, x: -1299.30, z: 209.10, nx: 1.0, nz: 0.0, openW: 3.4, canopyW: 7.6, title: '3RD AND WEST', sub: 'PURDUE UNIVERSITY RESIDENCES' },
];

function buildProceduralDormPortals(scene, lookup, world, material) {
  const clusters = [];
  // Group portals by building so culling & draw calls stay ultra-lean
  const byId = new Map();
  for (const p of PROCEDURAL_DORM_PORTALS) {
    if (!byId.has(p.id)) byId.set(p.id, []);
    byId.get(p.id).push(p);
  }
  for (const [id, list] of byId) {
    const b = lookup.get(id);
    if (!b) continue;
    const group = new T.Group();
    group.name = (b.name || 'South Hall') + ' Portals';
    group.position.set(b.x, b.y, b.z);
    const m = makeBatch(b.x, b.z);
    for (const p of list) {
      const len = Math.hypot(p.nx, p.nz) || 1;
      const face = m.wallFrame(p.x - b.x, p.z - b.z, p.nx / len, p.nz / len);
      const cW = p.canopyW || 8.6;
      const gLocal = world ? world.ground(p.x + (p.nx / len) * 1.5, p.z + (p.nz / len) * 1.5) - b.y : 0;
      const canopyY = gLocal + 4.18;
      // Sleek modern Purdue residence hall bronze-and-gold projecting canopy + soffit glow
      face.box(cW, 0.42, 3.05, 0, canopyY, 1.55, P.bronzeDark, 0);
      face.box(cW + 0.22, 0.09, 3.16, 0, canopyY + 0.24, 1.58, P.goldAccent, 0);
      face.box(cW - 1.3, 0.06, 2.15, 0, canopyY - 0.23, 1.50, P.glassWarmB, 5);
      addGroundedDormVestibule(face, b, world, {
        u: 0,
        openW: p.openW || 3.8,
        openH: 2.95,
        canopyBot: canopyY - 0.21,
        postUs: [-(cW * 0.5 - 0.55), cW * 0.5 - 0.55],
        postOut: 2.80,
        postSize: 0.34,
        padW: cW - 0.6,
        padD: 2.65,
        outShift: 0.28,
      });
      const [sx, sz] = face.worldPoint(0, 3.12);
      const sign = buildSignMesh(
        b,
        p.title + ' signage',
        {
          width: 1024,
          height: 128,
          bg: '#23262b',
          border: '#cfa85c',
          fg: '#f2e8d4',
          font: '700 42px Georgia, serif',
          title: p.title,
          sub: p.sub,
          subColor: '#d7c496',
          subFont: '600 18px system-ui, sans-serif',
        },
        [{ x: sx + b.x, y: canopyY + 0.01, z: sz + b.z, w: Math.min(cW - 0.7, 8.4), h: 0.50, angle: face.angle }],
      );
      if (sign) group.add(sign);
    }
    group.add(m.build(material, (b.name || 'South Hall') + ' Entrance Portals', true));
    group.matrixAutoUpdate = false;
    group.updateMatrix();
    scene.add(group);
    clusters.push({ group, x: b.x, z: b.z, radius: 420 });
  }
  return clusters;
}

export function buildResidenceHalls(scene, world, material) {
  if (!scene || !world || !Array.isArray(world.buildings)) return () => {};
  const lookup = new Map(world.buildings.map((item) => [item.id, item]));
  const clusters = [];

  const addIf = (id, fn) => {
    const b = lookup.get(id);
    if (b && Array.isArray(b.ring) && b.ring.length >= 3) {
      const c = fn(b);
      if (c) clusters.push(c);
    }
  };

  addIf(EARHART_ID, (b) => buildEarhartHall(scene, b, world, material));
  addIf(HARRISON_ID, (b) =>
    buildTwinNorthSouthTower(scene, b, world, material, {
      name: 'Harrison Hall',
      title: 'HARRISON HALL',
      sub: 'HARRISON GRILL · PURDUE RESIDENCES',
      towerTop: 24.3,
      northCutZ: 361.4,
      southCutZ: 422.5,
      northCenterZ: 355.1,
      southCenterZ: 428.7,
      entryDir: -1,
      entryX: -1130.55,
      entryZ: 393.45,
      entrySpan: 9.5,
      southBayX: -1133.15,
      southBayZ: 404.8,
      southBaySpan: 13.2,
      northBayX: -1125.85,
      northBayZ: 380.7,
      northBaySpan: 16.0,
      rearX: -1071.75,
      rearZ: 391.8,
      seed: 1,
    }),
  );
  addIf(MCCUTCHEON_ID, (b) =>
    buildTwinNorthSouthTower(scene, b, world, material, {
      name: 'McCutcheon Hall',
      title: 'McCUTCHEON HALL',
      sub: 'PURDUE UNIVERSITY RESIDENCES',
      towerTop: 24.0,
      northCutZ: 362.0,
      southCutZ: 423.1,
      northCenterZ: 355.9,
      southCenterZ: 429.3,
      entryDir: 1,
      entryX: -1177.05,
      entryZ: 393.7,
      entrySpan: 9.4,
      southBayX: -1174.45,
      southBayZ: 405.0,
      southBaySpan: 13.3,
      northBayX: -1181.95,
      northBayZ: 381.2,
      northBaySpan: 15.6,
      rearX: -1235.9,
      rearZ: 392.8,
      seed: 4,
    }),
  );
  addIf(HILLENBRAND_ID, (b) => buildHillenbrandHall(scene, b, world, material));
  addIf(HAWKINS_ID, (b) => buildHawkinsHall(scene, b, material));
  addIf(WILEY_HALL_ID, (b) =>
    buildHQuadDorm(scene, b, world, material, {
      name: 'Wiley Hall',
      title: 'WILEY HALL',
      sub: 'PURDUE UNIVERSITY RESIDENCES · EST. 1958',
      westCutX: -616.8,
      eastCutX: -555.4,
      entryDir: 1,
      mainX: -585.8,
      mainZ: -70.6,
      rearX: -578.5,
      rearZ: -123.0,
      rearSpan: 6.2,
      westDoorX: -629.9,
      eastDoorX: -542.3,
      sideDoorZ: -94.4,
      seed: 1,
    }),
  );
  addIf(TARKINGTON_ID, (b) =>
    buildHQuadDorm(scene, b, world, material, {
      name: 'Tarkington Hall',
      title: 'TARKINGTON HALL',
      sub: 'PURDUE UNIVERSITY RESIDENCES · EST. 1958',
      westCutX: -616.3,
      eastCutX: -554.8,
      entryDir: -1,
      mainX: -585.4,
      mainZ: -247.8,
      rearX: -578.1,
      rearZ: -195.4,
      rearSpan: 6.2,
      westDoorX: -629.3,
      eastDoorX: -541.8,
      sideDoorZ: -224.2,
      seed: 3,
    }),
  );
  addIf(OWEN_ID, (b) =>
    buildHQuadDorm(scene, b, world, material, {
      name: 'Owen Hall',
      title: 'OWEN HALL',
      sub: 'PURDUE UNIVERSITY RESIDENCES · EST. 1957',
      westCutX: -615.6,
      eastCutX: -554.3,
      entryDir: 1,
      mainX: -585.4,
      mainZ: -380.4,
      rearX: -585.1,
      rearZ: -431.05,
      rearSpan: 9.4,
      westDoorX: -627.9,
      eastDoorX: -542.3,
      sideDoorZ: -404.1,
      seed: 5,
    }),
  );
  addIf(MEREDITH_ID, (b) => buildMeredithHall(scene, b, world, material));
  addIf(DUHME_ID, (b) =>
    buildWindsorWingHall(scene, b, world, material, 'Duhme Residence Hall', [
      { x: -585.75, z: 351.35, nx: 0, nz: 1, sign: true },
      { x: -586.0, z: 337.4, nx: 0, nz: -1, sign: false },
    ]),
  );
  addIf(SHEALY_ID, (b) =>
    buildWindsorWingHall(scene, b, world, material, 'Shealy Residence Hall', [
      { x: -586.35, z: 265.45, nx: 0, nz: -1, sign: true },
      { x: -586.3, z: 279.4, nx: 0, nz: 1, sign: false },
    ]),
  );
  let friedaBuilt = null;
  addIf(FRIEDA_PARKER_ID, (b) => {
    friedaBuilt = buildFriedaParkerHall(scene, b, world, material);
    const group = friedaBuilt?.group || friedaBuilt;
    return group ? { group, x: b.x, z: b.z, radius: 460 } : null;
  });
  for (const c of buildProceduralDormPortals(scene, lookup, world, material)) {
    clusters.push(c);
  }

  let lastX = Infinity;
  let lastZ = Infinity;
  let lastTier = -1;

  return function updateResidenceHalls(camera, tier = 1) {
    if (!camera) return;
    friedaBuilt?.update?.(camera, tier);
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 14) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.56 : tier === 1 ? 0.72 : 1.30;
    for (const c of clusters) {
      const r = c.radius * scale;
      const dx = c.x - x;
      const dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
