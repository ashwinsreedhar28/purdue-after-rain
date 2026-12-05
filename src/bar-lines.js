import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { studentProfile } from './majors.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

// Nighttime crowd-control railings & massive street queues for:
// 1. Harry's Chocolate Shop (329 W State St) — black steel railing + packed line
//    running SOUTH down Pierce St sidewalk past the Coca-Cola / "CHOCOLATE SHOP"
//    brick mural (z = 530..535), past 110–124 Pierce St, all the way until near
//    Red Wok (128 Pierce St, z ≈ 601).
// 2. Neon Cactus (360 Brown St / The Levee) — black steel railing + packed line
//    starting under the glowing marquee (x ≈ 1129) and stretching WEST along the
//    Levee storefront walkway past x = 1109 down to x ≈ 1075.
//
// Performance & stability guardrails:
// - Active ONLY at bar night hours (19:30 -> 03:30) -> +0 tris / +0 draw calls daytime.
// - Independently distance-culled per venue (< 150m from venue line midpoint)
//   -> +0 tris / +0 draw calls from central campus (Eng Fountain, Bell Tower, WALC).
// - 1 merged railing mesh + 9 InstancedMeshes per venue (10 draw calls max when standing
//   at one venue at night), 0 textures, 0 per-frame allocations, clean dispose().

export const HARRYS_LINE_CENTER = { x: 397, z: 560 };
export const CACTUS_LINE_CENTER = { x: 1103, z: 595 };
export const isBarLineHour = hour => hour >= 19.5 || hour < 3.5;

const CULL_RADIUS = 150;
const SIDEWALK_LIFT = 0.30;

const lineTops = [
  '#1e2229', '#c8a355', '#7f2832', '#2b3e54', '#e5dfd4',
  '#3c5345', '#9c3c43', '#332d3d', '#c5874a', '#4d6175',
  '#23272f', '#d8c9aa', '#6d2d3d', '#2d4846', '#ba4e3d',
  '#29292e', '#d9bf78', '#523447', '#35495e', '#b55c42',
];
const cactusTops = [
  '#1d1f28', '#d45a90', '#2b3e56', '#e6e1d8', '#68388a',
  '#2c5b4c', '#c9a04e', '#262933', '#b83c48', '#426b82',
  '#8c3c6b', '#dfd2b8', '#22262e', '#438462', '#c86c3b',
];
const linePants = ['#222732', '#2d3544', '#1c1e23', '#3f3834', '#2b3c4e', '#262a31'];
const lineSkins = ['#714833', '#8c5c42', '#c89b7b', '#dfbaa0', '#a47256', '#e6c5ad', '#623d2d', '#b88567'];
const lineHair = ['#1e1918', '#3c2a1e', '#6f4e32', '#c49b57', '#262124', '#523424', '#8b5a34'];
const harrysCups = ['#c9352b', '#e2b24b', '#d9d4c7', '#4a7a42', '#d6782a'];
const cactusCups = ['#60eb86', '#c06ef2', '#d63a32', '#e8be4a', '#59d6e8'];

// Existing Harry's Pierce St cluster in src/bar-crowds.js (avoid any overlap even if bar-crowds.js stays unchanged)
const EXISTING_HARRYS_PIERCE = [
  [397.25, 521.45], [396.55, 522.10], [397.30, 522.85], [396.60, 523.80],
  [397.25, 524.75], [396.50, 525.35], [397.20, 526.80], [396.45, 527.45],
];

// Deterministic hash in [0, 1) for organic staggered standing positions & chatter turns
function h01(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// Piece-wise linear interpolation along an ordered polyline [[x, z], ...]
function samplePolyline(pts, queryAxis, queryVal) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const va = a[queryAxis], vb = b[queryAxis];
    if ((queryVal >= va && queryVal <= vb) || (queryVal <= va && queryVal >= vb)) {
      const span = vb - va;
      const t = Math.abs(span) < 1e-6 ? 0 : (queryVal - va) / span;
      return a[1 - queryAxis] + (b[1 - queryAxis] - a[1 - queryAxis]) * t;
    }
  }
  const first = pts[0], last = pts[pts.length - 1];
  return Math.abs(queryVal - first[queryAxis]) < Math.abs(queryVal - last[queryAxis])
    ? first[1 - queryAxis]
    : last[1 - queryAxis];
}

// Paint a BufferGeometry with flat vertex colors (matching landmark-builder.js & fences.js)
function tintGeo(geo, hex) {
  const pos = geo.getAttribute('position');
  const col = new T.Color(hex);
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.toArray(arr, i * 3);
  geo.setAttribute('color', new T.BufferAttribute(arr, 3));
  return geo;
}

// Build a single merged black tubular steel crowd-control barricade mesh from polylines
function buildCrowdRailing(polylines, world, accentHex, material, name) {
  const parts = [];
  const up = new T.Vector3(0, 1, 0);
  const dir = new T.Vector3();
  const quat = new T.Quaternion();

  const addBox = (w, h, d, cx, cy, cz, yaw, hex) => {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(cx, cy, cz);
    parts.push(tintGeo(g, hex));
  };

  const addBeam = (ax, ay, az, bx, by, bz, thick, hex) => {
    dir.set(bx - ax, by - ay, bz - az);
    const len = dir.length();
    if (len < 1e-4) return;
    dir.multiplyScalar(1 / len);
    const g = new T.BoxGeometry(thick, len, thick);
    quat.setFromUnitVectors(up, dir);
    g.applyQuaternion(quat);
    g.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    parts.push(tintGeo(g, hex));
  };

  const railDark = '#1f2329';
  const picketDark = '#292e36';
  const footDark = '#171a1f';
  const couplerSteel = '#7f8792';

  for (let pIdx = 0; pIdx < polylines.length; pIdx++) {
    const line = polylines[pIdx];
    for (let s = 0; s < line.length - 1; s++) {
      const [x0, z0] = line[s];
      const [x1, z1] = line[s + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      if (segLen < 0.25) continue;
      const panelCount = Math.max(1, Math.round(segLen / 2.25));
      const yaw = Math.atan2(x1 - x0, z1 - z0);

      for (let k = 0; k < panelCount; k++) {
        const f0 = k / panelCount;
        const f1 = (k + 1) / panelCount;
        const ax = x0 + (x1 - x0) * f0;
        const az = z0 + (z1 - z0) * f0;
        const bx = x0 + (x1 - x0) * f1;
        const bz = z0 + (z1 - z0) * f1;
        const ya = world.ground(ax, az) + SIDEWALK_LIFT;
        const yb = world.ground(bx, bz) + SIDEWALK_LIFT;
        const pLen = segLen / panelCount;

        // Top & bottom horizontal tubular rails following street slope exactly
        addBeam(ax, ya + 1.02, az, bx, yb + 1.02, bz, 0.048, railDark);
        addBeam(ax, ya + 0.20, az, bx, yb + 0.20, bz, 0.036, railDark);

        // Panel end stanchion frames
        const postFracA = 0.025;
        const postFracB = 0.975;
        const pax = ax + (bx - ax) * postFracA;
        const paz = az + (bz - az) * postFracA;
        const pay = ya + (yb - ya) * postFracA;
        const pbx = ax + (bx - ax) * postFracB;
        const pbz = az + (bz - az) * postFracB;
        const pby = ya + (yb - ya) * postFracB;
        addBox(0.046, 1.04, 0.046, pax, pay + 0.52, paz, yaw, railDark);
        addBox(0.046, 1.04, 0.046, pbx, pby + 0.52, pbz, yaw, railDark);

        // Interlocking silver hook couplers between adjacent barricade panels
        if (k < panelCount - 1) {
          addBox(0.034, 0.042, 0.08, bx, yb + 0.86, bz, yaw, couplerSteel);
          addBox(0.034, 0.042, 0.08, bx, yb + 0.34, bz, yaw, couplerSteel);
        }

        // Reflective safety cuff on start/end/corner posts so barriers read crisply at night
        const isStartCap = s === 0 && k === 0;
        const isEndCap = s === line.length - 2 && k === panelCount - 1;
        if (isStartCap) addBox(0.056, 0.11, 0.056, pax, pay + 0.90, paz, yaw, accentHex);
        if (isEndCap) addBox(0.056, 0.11, 0.056, pbx, pby + 0.90, pbz, yaw, accentHex);

        // Vertical steel balusters/pickets
        const pickets = Math.max(3, Math.min(6, Math.round(pLen * 2.2)));
        for (let b = 1; b <= pickets; b++) {
          const bf = b / (pickets + 1);
          const px = ax + (bx - ax) * bf;
          const pz = az + (bz - az) * bf;
          const py = ya + (yb - ya) * bf;
          addBox(0.022, 0.82, 0.022, px, py + 0.61, pz, yaw, picketDark);
        }

        // Perpendicular flat steel bridge feet grounded on the sidewalk
        for (const ff of [0.16, 0.84]) {
          const fx = ax + (bx - ax) * ff;
          const fz = az + (bz - az) * ff;
          const fy = ya + (yb - ya) * ff;
          addBox(0.52, 0.038, 0.056, fx, fy + 0.019, fz, yaw, footDark);
        }
      }
    }
  }

  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  const mesh = new T.Mesh(merged, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// =========================================================================
// 1. HARRY'S CHOCOLATE SHOP — PIERCE ST RAILING & MASSIVE NIGHT LINE
//    Runs south from NW corner (z = 521) past the Coca-Cola / "CHOCOLATE SHOP"
//    brick mural (z = 530..535), past 110–124 Pierce St, to near Red Wok (z ≈ 598)
// =========================================================================
const HARRYS_RAIL_SECTION_A = [
  [395.65, 521.05],
  [395.85, 538.30],
  [396.15, 545.20],
];
const HARRYS_RAIL_CHUTE = [
  [395.65, 521.05],
  [397.10, 520.90],
];
const HARRYS_RAIL_SECTION_B = [
  [396.20, 550.50],
  [396.32, 565.00],
  [396.45, 578.50],
  [396.82, 597.80],
];

function makeCigaretteGeometry() {
  const part = (rTop, rBot, len, hex, zOff) => {
    const raw = new T.CylinderGeometry(rTop, rBot, len, 6);
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (g !== raw) raw.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, zOff);
    const c = new T.Color(hex);
    const arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    return g;
  };
  const parts = [
    part(0.009, 0.009, 0.030, '#d2a062', 0.015),   // tan filter
    part(0.0086, 0.0086, 0.076, '#f4f1e8', 0.068), // crisp white paper
    part(0.0088, 0.0082, 0.014, '#50555a', 0.112), // charcoal ash band
  ];
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged;
}

function buildHarrysLinePeople(world) {
  const people = [];
  let idx = 0;

  const pushPerson = (x, z, yaw, role, hasCup, hasPhone, hasCig = false) => {
    // Guard against overlapping any existing bar-crowds.js Pierce St patron
    for (let k = 0; k < EXISTING_HARRYS_PIERCE.length; k++) {
      const [ex, ez] = EXISTING_HARRYS_PIERCE[k];
      if (Math.hypot(x - ex, z - ez) < 0.70) return false;
    }
    const gy = world.ground(x, z) + SIDEWALK_LIFT;
    const isBouncer = role === 'bouncer';
    const smokes = !isBouncer && hasCig;
    people.push({
      x, y: gy, z, yaw, role,
      hasCup: isBouncer || smokes ? false : hasCup,
      hasPhone: isBouncer || smokes ? false : (!hasCup && hasPhone),
      hasCig: smokes,
      smokePeriod: 7.5 + ((idx * 11) % 7) * 0.48,
      smokeOffset: ((idx * 2.19) % 7.3),
      h: isBouncer ? 1.04 : 0.87 + ((idx * 7) % 9) * 0.017,
      phase: idx * 1.618,
      profile: studentProfile(420 + idx),
      top: isBouncer ? '#16181d' : lineTops[(idx * 5) % lineTops.length],
      pants: isBouncer ? '#14161a' : linePants[(idx * 3) % linePants.length],
      skin: lineSkins[(idx * 5 + Math.floor(idx / 4)) % lineSkins.length],
      hair: lineHair[(idx * 3 + 1) % lineHair.length],
      cup: harrysCups[idx % harrysCups.length],
    });
    idx++;
    return true;
  };

  // Second ID-checker / door staff right inside the Pierce St entry chute
  pushPerson(397.82, 521.35, 0.24, 'bouncer', false, false);

  // Fill packed double-wide rows along Harry's west wall & past the mural (z = 522.0..544.6)
  // Rail is at x = 395.65..396.15; Harry's west wall is at x = 398.25 -> safe lane x = 396.25..397.80
  // Carve out z = 529.0..537.6 under the Coca-Cola mural for the 15 named West Wood friends!
  for (let z = 522.1; z <= 544.5; z += 0.90) {
    if (z >= 529.0 && z <= 537.6) continue;
    const railX = samplePolyline(HARRYS_RAIL_SECTION_A, 1, z);
    const minX = railX + 0.50;
    const maxX = 397.78;
    const rowIdx = Math.round((z - 522.1) / 0.90);
    // 2 patrons per row, with an occasional 3rd friend tucked in by the mural!
    const cols = (rowIdx % 5 === 2 && z >= 528.5 && z <= 542.5) ? [0.10, 0.52, 0.92] : [0.18, 0.80];
    for (let c = 0; c < cols.length; c++) {
      const seed = rowIdx * 17 + c * 31 + 11;
      const jitterX = (h01(seed) - 0.5) * 0.14;
      const jitterZ = (h01(seed + 3) - 0.5) * 0.26;
      const px = Math.min(maxX, Math.max(minX, minX + (maxX - minX) * cols[c] + jitterX));
      const pz = Math.min(544.65, Math.max(521.85, z + jitterZ));
      // Mostly facing NORTH (PI) toward Harry's entrance; ~30% turned toward a friend in line
      const chatTurn = h01(seed + 7) < 0.32
        ? (c === 0 ? -0.95 - h01(seed + 9) * 0.55 : 0.95 + h01(seed + 9) * 0.55)
        : (h01(seed + 13) - 0.5) * 0.42;
      const yaw = Math.PI + chatTurn;
      const hasCig = h01(seed + 43) < 0.18;
      const hasCup = !hasCig && h01(seed + 19) < 0.26;
      const hasPhone = !hasCig && h01(seed + 23) < 0.18;
      pushPerson(px, pz, yaw, 'queue', hasCup, hasPhone, hasCig);
    }
  }

  // Continuation line south of rear alley (z = 550.9..598.4), past 110 / 114 / 120 / 124 Pierce St
  // all the way until right near Red Wok (128 Pierce St at z = 601.1)!
  // Safe east limit clears 114 Pierce stoop/wall (398.90), 120 Pierce steps (398.67), 124 Pierce piers (399.32)
  let z = 550.95;
  let rowIdx = 0;
  while (z <= 598.4) {
    const railX = samplePolyline(HARRYS_RAIL_SECTION_B, 1, Math.min(z, 597.8));
    const minX = railX + 0.50;
    const eastWall = (z >= 570.5 && z <= 580.0) ? 398.25 : 398.42;
    const maxX = Math.max(minX + 0.72, eastWall);
    // Tail loosens slightly over the final 4m near Red Wok
    const nearTail = z > 594.5;
    const cols = nearTail ? [0.28 + (rowIdx % 2) * 0.36] : [0.16, 0.82];
    for (let c = 0; c < cols.length; c++) {
      const seed = rowIdx * 23 + c * 41 + 211;
      const jitterX = (h01(seed) - 0.5) * 0.14;
      const jitterZ = (h01(seed + 5) - 0.5) * 0.28;
      const px = Math.min(maxX, Math.max(minX, minX + (maxX - minX) * cols[c] + jitterX));
      const pz = Math.min(598.65, Math.max(550.85, z + jitterZ));
      const chatTurn = h01(seed + 11) < 0.34
        ? (c === 0 ? -0.90 - h01(seed + 13) * 0.65 : 0.90 + h01(seed + 13) * 0.65)
        : (h01(seed + 17) - 0.5) * 0.45;
      const yaw = Math.PI + chatTurn;
      const hasCig = h01(seed + 47) < 0.16;
      const hasCup = !hasCig && h01(seed + 29) < 0.22;
      const hasPhone = !hasCig && h01(seed + 37) < 0.20;
      pushPerson(px, pz, yaw, 'queue', hasCup, hasPhone, hasCig);
    }
    z += nearTail ? 1.18 : 1.08;
    rowIdx++;
  }

  return people;
}

// =========================================================================
// 1b. HARRY'S NIGHTTIME EJECTION VIGNETTE:
//     A Harry's bouncer (black shirt w/ yellow/gold "HARRY'S" lettering)
//     escorting a girl named Hubauer out Harry's NW corner door while the
//     nighttime line watches. Attached directly to Harry's line group so it
//     costs 0 draw calls during daytime and 0 draw calls away from Harry's.
// =========================================================================
function makeHarrysShirtTexture(subLabel) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#13151a';
  ctx.fillRect(0, 0, 256, 256);
  // High-contrast Purdue yellow/gold "HARRY'S" lettering on black bouncer shirt
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe14d';
  ctx.font = '900 56px Georgia, "Times New Roman", serif';
  ctx.fillText("HARRY'S", 128, subLabel ? 98 : 122);
  ctx.fillStyle = '#f2be2e';
  ctx.fillRect(36, subLabel ? 136 : 158, 184, 7);
  if (subLabel) {
    ctx.fillStyle = '#ffea7a';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(subLabel, 128, 178);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeNameplateSprite(label, accent = '#f3cc70') {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 76;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 320, 76);
  ctx.fillStyle = 'rgba(16, 20, 27, 0.86)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  const r = 18;
  ctx.beginPath();
  ctx.moveTo(14 + r, 10);
  ctx.lineTo(306 - r, 10);
  ctx.quadraticCurveTo(306, 10, 306, 10 + r);
  ctx.lineTo(306, 66 - r);
  ctx.quadraticCurveTo(306, 66, 306 - r, 66);
  ctx.lineTo(14 + r, 66);
  ctx.quadraticCurveTo(14, 66, 14, 66 - r);
  ctx.lineTo(14, 10 + r);
  ctx.quadraticCurveTo(14, 10, 14 + r, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  const fontSize = label.length > 10 ? 28 : 34;
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 160, 39);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false });
  const sprite = new T.Sprite(mat);
  sprite.scale.set(1.06, 0.25, 1);
  // Prevent multiplayer spray-paint raycaster from throwing on null camera
  sprite.raycast = () => {};
  return { sprite, tex, mat };
}

function mergeTintedParts(specs) {
  const geos = [];
  for (const [raw, hex, px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of specs) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (g !== raw) raw.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(px, py, pz);
    geos.push(tintGeo(g, hex));
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged;
}

function createHarrysEjectionVignette(parentGroup, world, shared) {
  const root = new T.Group();
  root.name = "Harry's nighttime ejection vignette (Hubauer & Bouncer)";
  parentGroup.add(root);

  const vtxMat = shared.railMat; // vertexColors MeshLambertMaterial
  const disposables = [];
  const trackGeo = g => { disposables.push(g); return g; };

  const shirtBackTex = makeHarrysShirtTexture('SECURITY');
  const shirtFrontTex = makeHarrysShirtTexture('');
  const shirtBackMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({
    map: shirtBackTex,
    emissiveMap: shirtBackTex,
    emissive: new T.Color('#ffd85a'),
    emissiveIntensity: 0.55,
  }));
  const shirtFrontMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({
    map: shirtFrontTex,
    emissiveMap: shirtFrontTex,
    emissive: new T.Color('#ffd85a'),
    emissiveIntensity: 0.55,
  }));
  disposables.push(shirtBackTex, shirtFrontTex, shirtBackMat, shirtFrontMat);

  // ---- Build Harry's Bouncer (broad black shirt w/ yellow/gold "HARRY'S" front & back) ----
  const bouncer = new T.Group();
  const bouncerSkin = '#d8a986';
  const bouncerShirt = '#14161b';
  const bouncerPants = '#171a20';
  const bouncerBoot = '#111215';
  const bouncerHair = '#1e1b18';

  const bouncerTorsoGeo = trackGeo(mergeTintedParts([
    // Broad athletic black tee torso
    [new T.BoxGeometry(0.46, 0.54, 0.25), bouncerShirt, 0, 1.15, 0],
    [new T.CylinderGeometry(0.11, 0.13, 0.10, 7), bouncerSkin, 0, 1.44, 0],
    // Pelvis / belt
    [new T.BoxGeometry(0.40, 0.14, 0.22), bouncerPants, 0, 0.84, 0],
    [new T.BoxGeometry(0.41, 0.04, 0.23), '#2c2924', 0, 0.89, 0],
    // Left & right short black tee sleeves on shoulders
    [new T.CylinderGeometry(0.082, 0.075, 0.18, 6), bouncerShirt, -0.26, 1.32, 0, 0, 0, 0.22],
    [new T.CylinderGeometry(0.082, 0.075, 0.18, 6), bouncerShirt, 0.26, 1.32, 0, 0, 0, -0.22],
  ]));
  bouncer.add(new T.Mesh(bouncerTorsoGeo, vtxMat));

  // Crisp yellow/gold "HARRY'S" lettering decals on BOTH back AND front of his black shirt
  const backDecalGeo = trackGeo(new T.PlaneGeometry(0.45, 0.38));
  const backDecal = new T.Mesh(backDecalGeo, shirtBackMat);
  backDecal.position.set(0, 1.18, -0.128);
  backDecal.rotation.y = Math.PI;
  bouncer.add(backDecal);

  const frontDecalGeo = trackGeo(new T.PlaneGeometry(0.42, 0.30));
  const frontDecal = new T.Mesh(frontDecalGeo, shirtFrontMat);
  frontDecal.position.set(0, 1.20, 0.128);
  bouncer.add(frontDecal);

  const bouncerHead = new T.Group();
  bouncerHead.position.set(0, 1.54, 0);
  const bouncerHeadGeo = trackGeo(mergeTintedParts([
    [new T.IcosahedronGeometry(0.135, 1), bouncerSkin, 0, 0.06, 0.01],
    [new T.IcosahedronGeometry(0.138, 1), bouncerHair, 0, 0.12, -0.015, 0, 0, 0, 1.0, 0.65, 1.02],
    // Stern brow / subtle sunglasses
    [new T.BoxGeometry(0.19, 0.042, 0.04), '#17191f', 0, 0.08, 0.125],
    // Security earpiece wire
    [new T.BoxGeometry(0.025, 0.06, 0.025), '#e4c36a', 0.13, 0.04, 0.02],
  ]));
  bouncerHead.add(new T.Mesh(bouncerHeadGeo, vtxMat));
  bouncer.add(bouncerHead);

  const makeArm = (sleeveHex, skinHex, len = 0.46, thick = 0.056) => {
    const g = new T.Group();
    const geo = trackGeo(mergeTintedParts([
      [new T.CylinderGeometry(thick * 1.12, thick, len * 0.42, 6), sleeveHex, 0, -len * 0.20, 0],
      [new T.CylinderGeometry(thick * 0.94, thick * 0.80, len * 0.56, 6), skinHex, 0, -len * 0.66, 0],
      [new T.IcosahedronGeometry(thick * 0.95, 0), skinHex, 0, -len * 0.96, 0],
    ]));
    g.add(new T.Mesh(geo, vtxMat));
    return g;
  };
  const makeLeg = (pantsHex, shoeHex, len = 0.82, thick = 0.072) => {
    const g = new T.Group();
    const geo = trackGeo(mergeTintedParts([
      [new T.CylinderGeometry(thick, thick * 0.82, len * 0.90, 6), pantsHex, 0, -len * 0.46, 0],
      [new T.BoxGeometry(thick * 1.9, 0.085, 0.22), shoeHex, 0, -len * 0.95, 0.035],
    ]));
    g.add(new T.Mesh(geo, vtxMat));
    return g;
  };

  const bArmL = makeArm(bouncerShirt, bouncerSkin, 0.52, 0.062);
  bArmL.position.set(-0.29, 1.36, 0);
  const bArmR = makeArm(bouncerShirt, bouncerSkin, 0.52, 0.062);
  bArmR.position.set(0.29, 1.36, 0);
  const bLegL = makeLeg(bouncerPants, bouncerBoot, 0.84, 0.078);
  bLegL.position.set(-0.11, 0.83, 0);
  const bLegR = makeLeg(bouncerPants, bouncerBoot, 0.84, 0.078);
  bLegR.position.set(0.11, 0.83, 0);
  bouncer.add(bArmL, bArmR, bLegL, bLegR);
  bouncer.scale.setScalar(1.06);
  root.add(bouncer);

  // ---- Build Hubauer (college girl in night-out top, long chestnut/blonde hair, crossbody bag) ----
  const hubauer = new T.Group();
  const hSkin = '#e7c3a8';
  const hTop = '#8e2842';     // stylish deep berry/burgundy night-out top
  const hSkirt = '#20242e';   // dark mini-skirt / high-waisted denim
  const hShoe = '#f0ede6';    // crisp white sneakers
  const hHair = '#8a5d34';    // long flowing golden-chestnut hair
  const hHairHi = '#a87544';

  const hubauerTorsoGeo = trackGeo(mergeTintedParts([
    // Sculpted feminine torso + flared dark skirt/hips
    [new T.CylinderGeometry(0.155, 0.125, 0.44, 8), hTop, 0, 1.15, 0, 0, 0, 0, 1.0, 1.0, 0.72],
    [new T.CylinderGeometry(0.135, 0.195, 0.28, 8), hSkirt, 0, 0.82, 0, 0, 0, 0, 1.0, 1.0, 0.78],
    [new T.CylinderGeometry(0.065, 0.080, 0.11, 6), hSkin, 0, 1.41, 0],
    // Small black crossbody purse w/ gold strap
    [new T.BoxGeometry(0.15, 0.11, 0.055), '#17191f', -0.17, 0.88, 0.06, 0, 0.22, 0.1],
    [new T.BoxGeometry(0.02, 0.56, 0.015), '#e2be64', 0.0, 1.13, 0.115, 0, 0, 0.48],
  ]));
  hubauer.add(new T.Mesh(hubauerTorsoGeo, vtxMat));

  const hubauerHead = new T.Group();
  hubauerHead.position.set(0, 1.48, 0);
  const hubauerHeadGeo = trackGeo(mergeTintedParts([
    [new T.IcosahedronGeometry(0.122, 1), hSkin, 0, 0.06, 0.01],
    // Hair crown + bangs
    [new T.IcosahedronGeometry(0.132, 1), hHair, 0, 0.10, -0.018, 0, 0, 0, 1.02, 0.84, 1.04],
    // Long flowing back hair cascading past shoulders
    [new T.BoxGeometry(0.24, 0.36, 0.11), hHair, 0, -0.05, -0.095, 0.10, 0, 0],
    [new T.BoxGeometry(0.20, 0.18, 0.09), hHairHi, 0, -0.22, -0.115, 0.14, 0, 0],
    // Side framing locks
    [new T.BoxGeometry(0.065, 0.30, 0.085), hHairHi, -0.115, -0.02, -0.01, 0, 0, 0.08],
    [new T.BoxGeometry(0.065, 0.30, 0.085), hHairHi, 0.115, -0.02, -0.01, 0, 0, -0.08],
  ]));
  hubauerHead.add(new T.Mesh(hubauerHeadGeo, vtxMat));
  hubauer.add(hubauerHead);

  const hArmL = makeArm(hTop, hSkin, 0.45, 0.044);
  hArmL.position.set(-0.185, 1.32, 0);
  const hArmR = makeArm(hTop, hSkin, 0.45, 0.044);
  hArmR.position.set(0.185, 1.32, 0);
  const hLegL = makeLeg(hSkin, hShoe, 0.72, 0.056);
  hLegL.position.set(-0.085, 0.72, 0);
  const hLegR = makeLeg(hSkin, hShoe, 0.72, 0.056);
  hLegR.position.set(0.085, 0.72, 0);
  hubauer.add(hArmL, hArmR, hLegL, hLegR);
  hubauer.scale.setScalar(0.92);
  root.add(hubauer);

  const hBadge = makeNameplateSprite('Hubauer', '#f3cc70');
  const bBadge = makeNameplateSprite("Harry's Bouncer", '#ffd24c');
  disposables.push(hBadge.tex, hBadge.mat, bBadge.tex, bBadge.mat);
  root.add(hBadge.sprite, bBadge.sprite);

  // Waypoints right outside Harry's NW corner door -> open corner sidewalk cleanly south of the (396.72, 518.05) traffic signal pole and north of the Pierce St chute rail (z = 521.0)
  const H_DOOR = { x: 398.55, z: 520.00 };
  const H_STAND = { x: 396.45, z: 519.62 };
  const H_LEAVE = { x: 395.25, z: 519.55 };
  const B_DOOR = { x: 399.05, z: 520.42 };
  const B_STAND = { x: 397.80, z: 519.62 };
  const OUT_YAW = Math.atan2(H_STAND.x - H_DOOR.x, H_STAND.z - H_DOOR.z); // W out the door clear of signal pole (~-1.75 rad)
  const IN_YAW = OUT_YAW + Math.PI;

  const hubauerPos = new T.Vector3(H_STAND.x, world.ground(H_STAND.x, H_STAND.z) + SIDEWALK_LIFT, H_STAND.z);
  const bouncerPos = new T.Vector3(B_STAND.x, world.ground(B_STAND.x, B_STAND.z) + SIDEWALK_LIFT, B_STAND.z);

  const hubauerProfile = {
    name: 'Hubauer',
    major: { name: "Harry's Nightlife · Cut Off" },
    complaint: "Wait—tell him I'm literally fine! I just leaned over for free popcorn and bumped ONE barstool!",
    reply: "Fine, whatever, I'm going to Brothers anyway. Tell the line I didn't even get my Baltimore Zoo!",
  };
  const bouncerProfile = {
    name: "Harry's Bouncer",
    major: { name: "Harry's Chocolate Shop · Security" },
    complaint: "Sorry Hubauer, you're done for the night. Keep it moving down State Street—got a line halfway to Red Wok.",
    reply: "Go grab some water and a Von's pretzel. Come back tomorrow once you've got your sea legs back.",
  };

  function lerpAngle(a, b, k) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * k;
  }

  function update(t, camera) {
    // Tight 85m culling so this detailed vignette costs 0 draw calls from 210 W Wood St or central campus
    const nearVignette = Math.hypot(camera.x - B_STAND.x, camera.z - B_STAND.z) < 85;
    root.visible = nearVignette;
    if (!nearVignette) return;
    const cycle = t % 12.0;
    let hx, hz, hYaw, hWalk = 0, hProtest = 0, hSway = 0, hVisScale = 1;
    let bx, bz, bYaw, bWalk = 0, bEscort = 0, bPoint = 0, bVisScale = 1;

    if (cycle < 3.6) {
      // Phase 1: Bouncer actively escorts Hubauer straight out Harry's corner door onto the sidewalk
      const u = cycle / 3.6;
      const ease = u * u * (3 - 2 * u);
      hx = T.MathUtils.lerp(H_DOOR.x, H_STAND.x, ease) + Math.sin(u * Math.PI * 3) * 0.08;
      hz = T.MathUtils.lerp(H_DOOR.z, H_STAND.z, ease);
      hYaw = OUT_YAW + Math.sin(u * Math.PI * 4) * 0.22;
      hWalk = 1;
      hProtest = 0.65;
      hSway = Math.sin(t * 5.2) * 0.09;
      hVisScale = T.MathUtils.smoothstep(cycle, 0.0, 0.35);

      bx = T.MathUtils.lerp(B_DOOR.x, B_STAND.x, ease);
      bz = T.MathUtils.lerp(B_DOOR.z, B_STAND.z, ease);
      bYaw = OUT_YAW;
      bWalk = 1;
      bEscort = 1;
      bPoint = T.MathUtils.smoothstep(u, 0.45, 0.9);
      bVisScale = T.MathUtils.smoothstep(cycle, 0.0, 0.35);
    } else if (cycle < 7.6) {
      // Phase 2: Standoff on the corner sidewalk — Hubauer pleads, bouncer shakes head & points her away
      const u = (cycle - 3.6) / 4.0;
      hx = H_STAND.x + Math.sin(t * 2.4) * 0.05;
      hz = H_STAND.z + Math.cos(t * 2.0) * 0.04;
      const faceBouncer = Math.atan2(B_STAND.x - hx, B_STAND.z - hz);
      hYaw = lerpAngle(OUT_YAW, faceBouncer, T.MathUtils.smoothstep(u, 0.0, 0.20));
      hProtest = 1.0;
      hSway = Math.sin(t * 3.8) * 0.06;

      bx = B_STAND.x;
      bz = B_STAND.z;
      bYaw = Math.atan2(hx - bx, hz - bz);
      bPoint = 1.0;
    } else if (cycle < 10.6) {
      // Phase 3: Hubauer huffs off toward the corner; bouncer turns back to Harry's door (showing big gold "HARRY'S" back print!)
      const u = (cycle - 7.6) / 3.0;
      const ease = u * u * (3 - 2 * u);
      hx = T.MathUtils.lerp(H_STAND.x, H_LEAVE.x, ease);
      hz = T.MathUtils.lerp(H_STAND.z, H_LEAVE.z, ease);
      const leaveYaw = Math.atan2(H_LEAVE.x - H_STAND.x, H_LEAVE.z - H_STAND.z);
      const faceBouncer = Math.atan2(B_STAND.x - H_STAND.x, B_STAND.z - H_STAND.z);
      hYaw = lerpAngle(faceBouncer, leaveYaw, T.MathUtils.smoothstep(u, 0.0, 0.25));
      hWalk = 1;
      hProtest = 0.45 * (1 - u);
      hSway = Math.sin(t * 4.5) * 0.05;
      hVisScale = 1 - T.MathUtils.smoothstep(u, 0.78, 1.0);

      bx = T.MathUtils.lerp(B_STAND.x, B_DOOR.x, ease);
      bz = T.MathUtils.lerp(B_STAND.z, B_DOOR.z, ease);
      bYaw = lerpAngle(OUT_YAW, IN_YAW, T.MathUtils.smoothstep(u, 0.0, 0.28));
      bWalk = 1;
      bVisScale = 1 - T.MathUtils.smoothstep(u, 0.80, 1.0);
    } else {
      // Phase 4: Brief reset inside recessed doorway before next escort
      hx = H_DOOR.x; hz = H_DOOR.z; hYaw = OUT_YAW; hVisScale = 0.001;
      bx = B_DOOR.x; bz = B_DOOR.z; bYaw = OUT_YAW; bVisScale = 0.001;
    }

    const hy = world.ground(hx, hz) + SIDEWALK_LIFT;
    const by = world.ground(bx, bz) + SIDEWALK_LIFT;
    hubauerPos.set(hx, hy, hz);
    bouncerPos.set(bx, by, bz);

    // Position & animate Hubauer
    const hStep = Math.sin(t * 7.8) * 0.52 * hWalk;
    hubauer.position.set(hx, hy + Math.abs(Math.sin(t * 7.8)) * 0.03 * hWalk, hz);
    hubauer.rotation.set(0, hYaw, hSway);
    hubauer.scale.setScalar(0.92 * Math.max(0.001, hVisScale));
    hLegL.rotation.x = hStep;
    hLegR.rotation.x = -hStep;
    const wave = Math.sin(t * 6.5);
    hArmL.rotation.set(-0.25 - hProtest * (1.05 + 0.32 * wave), 0, -0.18 - hProtest * 0.42);
    hArmR.rotation.set(-0.25 - hProtest * (1.05 - 0.32 * wave), 0, 0.18 + hProtest * 0.42);
    hubauerHead.rotation.set(0.06 * Math.sin(t * 5.0), hWalk && cycle < 3.6 ? 0.65 : Math.sin(t * 4.2) * 0.22, 0);

    // Position & animate Harry's Bouncer
    const bStep = Math.sin(t * 6.8) * 0.44 * bWalk;
    bouncer.position.set(bx, by + Math.abs(Math.sin(t * 6.8)) * 0.025 * bWalk, bz);
    bouncer.rotation.set(0, bYaw, 0);
    bouncer.scale.setScalar(1.06 * Math.max(0.001, bVisScale));
    bLegL.rotation.x = bStep;
    bLegR.rotation.x = -bStep;
    // Left arm steers Hubauer by the shoulder while escorting; right arm emphatically points out to the street!
    const pointJab = Math.sin(t * 5.4) * 0.14;
    bArmL.rotation.set(bEscort ? -1.15 : (bPoint ? -0.45 : bStep * 0.5), 0, bEscort ? 0.18 : -0.14);
    bArmR.rotation.set(bPoint ? (-1.45 + pointJab) : (bEscort ? -0.85 : -bStep * 0.5), 0, bPoint ? 0.32 : 0.14);
    bouncerHead.rotation.set(0, bPoint && !bWalk ? Math.sin(t * 7.2) * 0.26 : 0, 0);

    // Nameplates visible only up close (< 28m) and while characters are outside the door
    const camDist = Math.hypot(camera.x - bx, camera.z - bz);
    const showBadges = camDist < 28 && hVisScale > 0.35;
    hBadge.sprite.visible = showBadges;
    bBadge.sprite.visible = showBadges;
    if (showBadges) {
      hBadge.sprite.position.set(hx, hy + 1.88, hz);
      bBadge.sprite.position.set(bx, by + 2.15, bz);
    }
  }

  function nearby(player, range) {
    if (!parentGroup.visible || hubauer.scale.x < 0.2) return null;
    let closest = null, best = range;
    const dH = player.distanceToSquared(hubauerPos);
    if (dH < best) { best = dH; closest = { profile: hubauerProfile, position: hubauerPos }; }
    const dB = player.distanceToSquared(bouncerPos);
    if (dB < best) { best = dB; closest = { profile: bouncerProfile, position: bouncerPos }; }
    return closest;
  }

  function dispose() {
    for (const d of disposables) d.dispose();
  }

  return { root, update, nearby, dispose, hubauerPos, bouncerPos };
}

// =========================================================================
// 2. NEON CACTUS — WESTWARD RAILING & MASSIVE NIGHT LINE (THE LEVEE)
//    Starts under Neon Cactus's glowing purple/green marquee (x = 1129, z = 593.5)
//    and stretches WEST along the Levee walkway past x = 1109 down to x ≈ 1075.
// =========================================================================
const CACTUS_RAIL_CHUTE = [
  [1131.50, 594.15],
  [1131.50, 596.35],
];
const CACTUS_RAIL_MAIN = [
  [1131.50, 596.35],
  [1116.20, 596.35],
  [1108.50, 595.70],
  [1074.50, 595.55],
];

function buildCactusLinePeople(world) {
  const people = [];
  let idx = 0;

  const pushPerson = (x, z, yaw, role, hasCup, hasPhone) => {
    // Keep strictly clear of Neon Cactus's west canopy column at (1117.0, 594.68)
    if (Math.hypot(x - 1117.0, z - 594.68) < 0.72) return false;
    const gy = world.ground(x, z) + SIDEWALK_LIFT;
    const isBouncer = role === 'bouncer';
    people.push({
      x, y: gy, z, yaw, role,
      hasCup: isBouncer ? false : hasCup,
      hasPhone: isBouncer ? false : (!hasCup && hasPhone),
      h: isBouncer ? 1.05 : 0.87 + ((idx * 7) % 9) * 0.017,
      phase: idx * 1.713,
      profile: studentProfile(560 + idx),
      top: isBouncer ? '#16181e' : cactusTops[(idx * 5) % cactusTops.length],
      pants: isBouncer ? '#13151a' : linePants[(idx * 3 + 1) % linePants.length],
      skin: lineSkins[(idx * 5 + Math.floor(idx / 3)) % lineSkins.length],
      hair: lineHair[(idx * 3 + 2) % lineHair.length],
      cup: cactusCups[idx % cactusCups.length],
    });
    idx++;
    return true;
  };

  // Two Neon Cactus door bouncers checking IDs under the glowing purple/green marquee
  pushPerson(1129.95, 594.30, -Math.PI * 0.44, 'bouncer', false, false);
  pushPerson(1128.35, 594.25, -Math.PI * 0.14, 'bouncer', false, false);

  // Packed double/triple-wide line stretching WEST from Neon Cactus doors (x = 1127.6)
  // past the west canopy pillar (x = 1117.0) and all along adjacent strip 283273598 to x = 1075.0
  let x = 1127.65;
  let rowIdx = 0;
  while (x >= 1075.2) {
    const railZ = samplePolyline(CACTUS_RAIL_MAIN, 0, x);
    const maxZ = railZ - 0.50;
    // Under canopy (x > 1117.8): storefront wall at 593.48; by pillar (1115.8..1117.8): hug south lane
    // West of canopy (x < 1115.8): building south wall at 592.0 -> wide 2.5m lane z = 593.15..maxZ
    let minZ;
    if (x > 1118.0) minZ = 594.15;
    else if (x >= 1115.8) minZ = 595.30;
    else minZ = 593.15;

    const nearTail = x < 1079.0;
    const byPillar = x <= 1118.0 && x >= 1115.8;
    const cols = byPillar
      ? [0.45]
      : nearTail
        ? [0.30 + (rowIdx % 2) * 0.38]
        : (rowIdx % 4 === 1 && x < 1115.0 && x > 1082.0)
          ? [0.12, 0.52, 0.90]
          : [0.20, 0.80];

    for (let c = 0; c < cols.length; c++) {
      const seed = rowIdx * 29 + c * 37 + 503;
      const jitterX = (h01(seed) - 0.5) * 0.24;
      const jitterZ = (h01(seed + 5) - 0.5) * 0.16;
      const px = Math.min(1127.85, Math.max(1075.0, x + jitterX));
      const pz = Math.min(maxZ, Math.max(minZ, minZ + (maxZ - minZ) * cols[c] + jitterZ));
      // Base heading EAST (+PI/2) looking up the queue toward Neon Cactus doors
      const chatTurn = h01(seed + 11) < 0.34
        ? (c === 0 ? -0.92 - h01(seed + 13) * 0.60 : 0.92 + h01(seed + 13) * 0.60)
        : (h01(seed + 17) - 0.5) * 0.44;
      const yaw = Math.PI * 0.5 + chatTurn;
      const hasCup = h01(seed + 19) < 0.28;
      const hasPhone = h01(seed + 23) < 0.18;
      pushPerson(px, pz, yaw, 'queue', hasCup, hasPhone);
    }
    x -= byPillar ? 0.85 : nearTail ? 1.18 : 1.06;
    rowIdx++;
  }

  return people;
}

// =========================================================================
// Shared Venue Crowd + Railing Rig (zero per-frame allocations)
// =========================================================================
function createVenueLine(scene, world, config, shared) {
  const { name, center, people, polylines, accentHex, bassPulse } = config;
  const count = people.length;
  const group = new T.Group();
  group.name = name;
  group.visible = false;
  scene.add(group);

  const railing = buildCrowdRailing(polylines, world, accentHex, shared.railMat, `${name} railing`);
  group.add(railing);

  const smokerIdx = [];
  for (let i = 0; i < count; i++) if (people[i].hasCig) smokerIdx.push(i);
  const smokerSlot = new Int32Array(count).fill(-1);
  for (let s = 0; s < smokerIdx.length; s++) smokerSlot[smokerIdx[s]] = s;

  const paired = new Set(['leg', 'foot', 'sleeve', 'hand']);
  const meshes = Object.fromEntries(
    Object.entries(shared.shapes).map(([key, geometry]) => {
      const mat = key === 'phone' ? shared.phoneMat : shared.paintMat;
      const mesh = new T.InstancedMesh(geometry, mat, count * (paired.has(key) ? 2 : 1));
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);
      return [key, mesh];
    })
  );

  // Nighttime cigarette + glowing ember + rising smoke wisps (ONLY created for venues w/ smokers — Harry's!)
  const puffsPerSmoker = 5;
  let cigMesh = null, emberMesh = null, smokeMesh = null;
  if (smokerIdx.length > 0) {
    cigMesh = new T.InstancedMesh(shared.cigGeo, shared.cigMat, smokerIdx.length);
    cigMesh.frustumCulled = false;
    cigMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(cigMesh);

    emberMesh = new T.InstancedMesh(shared.emberGeo, shared.emberMat, smokerIdx.length);
    emberMesh.frustumCulled = false;
    emberMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let s = 0; s < smokerIdx.length; s++) emberMesh.setColorAt(s, shared.emberIdle);
    if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
    group.add(emberMesh);

    smokeMesh = new T.InstancedMesh(shared.smokeGeo, shared.smokeMat, smokerIdx.length * puffsPerSmoker);
    smokeMesh.frustumCulled = false;
    smokeMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(smokeMesh);
  }

  const tint = shared.tint;
  for (let i = 0; i < count; i++) {
    const p = people[i];
    for (const [key, mesh] of Object.entries(meshes)) {
      const col =
        key === 'cup' ? p.cup :
        key === 'phone' ? '#d8ecff' :
        key === 'head' || key === 'hand' ? p.skin :
        key === 'hair' ? p.hair :
        key === 'leg' ? p.pants :
        key === 'foot' ? '#2c2725' :
        p.top;
      const mult = paired.has(key) ? 2 : 1;
      for (let j = 0; j < mult; j++) mesh.setColorAt(i * mult + j, tint.set(col));
    }
  }
  for (const mesh of Object.values(meshes)) {
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  const dummy = shared.dummy;
  function put(key, index, p, x, y, z, yaw, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const cy = Math.cos(yaw), sn = Math.sin(yaw), h = p.h;
    dummy.position.set(p.x + h * (x * cy + z * sn), p.y + h * y, p.z + h * (-x * sn + z * cy));
    dummy.rotation.set(rx, yaw, rz);
    dummy.scale.set(h * sx, h * sy, h * sz);
    dummy.updateMatrix();
    meshes[key].setMatrixAt(index, dummy.matrix);
  }

  function animate(t) {
    for (let i = 0; i < count; i++) {
      const p = people[i];
      const slow = t * 1.75 + p.phase;
      const fast = t * (bassPulse ? 4.2 : 3.5) + p.phase * 0.55;
      const isBouncer = p.role === 'bouncer';
      const sway = isBouncer ? Math.sin(slow * 0.55) * 0.022 : Math.sin(slow) * 0.044;
      const bob = isBouncer ? 0 : (0.5 + 0.5 * Math.sin(fast)) * (bassPulse ? 0.022 : 0.015);
      const yaw = p.yaw + Math.sin(slow * 0.52) * (isBouncer ? 0.16 : 0.21);
      const tilt = Math.sin(slow) * (isBouncer ? 0.025 : 0.055);
      const headPitch = p.hasPhone ? 0.24 : 0.05 * Math.sin(fast);

      put('body', i, p, sway, 1.13 + bob, 0, yaw, 0, tilt);
      put('head', i, p, sway * 0.85, 1.57 + bob, 0.018, yaw + Math.sin(slow * 0.85) * 0.15, headPitch, tilt * 0.5);
      put('hair', i, p, sway * 0.85, 1.65 + bob, -0.02, yaw + Math.sin(slow * 0.85) * 0.15, headPitch * 0.4, tilt, 0.128, 0.074 + (i % 4) * 0.016, 0.125);

      const gTime = (t + p.phase * 1.35) % 7.8;
      const sip = p.hasCup ? T.MathUtils.smoothstep(gTime, 2.3, 2.9) * (1 - T.MathUtils.smoothstep(gTime, 3.7, 4.4)) : 0;
      const sSlot = smokerSlot[i];
      let cigLift = 0, cigDrag = 0, smokeCycle = 0;
      if (sSlot >= 0) {
        smokeCycle = (t + p.smokeOffset) % p.smokePeriod;
        cigLift = T.MathUtils.smoothstep(smokeCycle, 0.7, 1.35) * (1 - T.MathUtils.smoothstep(smokeCycle, 2.25, 2.95));
        cigDrag = T.MathUtils.smoothstep(smokeCycle, 1.25, 1.60) * (1 - T.MathUtils.smoothstep(smokeCycle, 2.00, 2.40));
      }
      const chatWave = (isBouncer || p.hasPhone) ? 0 : Math.sin(slow * 1.35 + i) * 0.16;

      for (let j = 0; j < 2; j++) {
        const sgn = j === 0 ? -1 : 1;
        const lift = j === 1 ? (sSlot >= 0 ? cigLift : sip) : 0;
        const armFold = isBouncer ? 1 : 0;
        let hx, hy, hz;
        if (p.hasPhone && j === 1) {
          hx = sway + 0.06;
          hy = 1.24 + bob;
          hz = 0.24;
        } else if (sSlot >= 0 && j === 1) {
          hx = sway + T.MathUtils.lerp(0.22 + 0.03 * Math.sin(slow + 1), 0.045, lift);
          hy = T.MathUtils.lerp(1.16 + 0.025 * Math.sin(slow * 0.9), 1.50, lift) + bob;
          hz = T.MathUtils.lerp(0.23, 0.19, lift);
        } else {
          hx = sway + T.MathUtils.lerp(
            armFold ? sgn * 0.14 : sgn * (0.24 + 0.045 * Math.sin(slow + j)),
            0.055,
            lift
          );
          hy = T.MathUtils.lerp(
            armFold ? 1.07 : 1.04 + chatWave * (j === 0 ? 0.20 : 0.15),
            1.49,
            lift
          ) + bob;
          hz = T.MathUtils.lerp(armFold ? 0.20 : 0.15 + Math.abs(chatWave) * 0.07, 0.17, lift);
        }

        put('leg', i * 2 + j, p, sway * 0.28 + 0.10 * sgn, 0.49, 0, yaw, 0, -tilt * 0.32);
        put('foot', i * 2 + j, p, sway * 0.18 + 0.10 * sgn, 0.042, 0.02, yaw);
        put('sleeve', i * 2 + j, p, (sway + sgn * 0.22 + hx) * 0.5, hy - 0.075, hz - 0.06, yaw, -0.36 - lift * 0.45, sgn * (0.36 * (1 - lift * 0.7)));
        put('hand', i * 2 + j, p, hx, hy, hz, yaw);

        if (j === 1) {
          const cupS = p.hasCup ? 1 : 0.0001;
          put('cup', i, p, hx + 0.012, hy + 0.042, hz + 0.036, yaw, -lift * 0.42, 0, cupS, cupS, cupS);
          const phoneS = p.hasPhone ? 1 : 0.0001;
          put('phone', i, p, hx - 0.01, hy + 0.048, hz + 0.026, yaw, -0.45, 0, phoneS, phoneS, phoneS);
          if (sSlot >= 0 && cigMesh) {
            const cy = Math.cos(yaw), sn = Math.sin(yaw), h = p.h;
            const cLx = hx + 0.012, cLy = hy + 0.018, cLz = hz + 0.025;
            const cigYaw = yaw + T.MathUtils.lerp(0.24, -0.08, lift);
            const cigPitch = T.MathUtils.lerp(-0.18, 0.06, lift);
            const wx = p.x + h * (cLx * cy + cLz * sn);
            const wy = p.y + h * cLy;
            const wz = p.z + h * (-cLx * sn + cLz * cy);
            dummy.position.set(wx, wy, wz);
            dummy.rotation.set(cigPitch, cigYaw, 0);
            dummy.scale.set(h, h, h);
            dummy.updateMatrix();
            cigMesh.setMatrixAt(sSlot, dummy.matrix);

            const tipLen = 0.120 * h;
            const cp = Math.cos(cigPitch), sp = Math.sin(cigPitch);
            const ex = wx + Math.sin(cigYaw) * cp * tipLen;
            const ey = wy - sp * tipLen;
            const ez = wz + Math.cos(cigYaw) * cp * tipLen;
            const eScale = h * (0.95 + cigDrag * 0.50);
            dummy.position.set(ex, ey, ez);
            dummy.rotation.set(0, cigYaw, 0);
            dummy.scale.set(eScale, eScale, eScale);
            dummy.updateMatrix();
            emberMesh.setMatrixAt(sSlot, dummy.matrix);
            tint.lerpColors(shared.emberIdle, shared.emberGlow, cigDrag);
            emberMesh.setColorAt(sSlot, tint);

            const basePuff = sSlot * puffsPerSmoker;
            // 3 curling wisps off lit cigarette tip
            for (let wp = 0; wp < 3; wp++) {
              const age = (t * 0.38 + wp * 0.333 + sSlot * 0.21) % 1;
              const fade = Math.sin(age * Math.PI);
              const r = (0.022 + age * 0.082) * (0.45 + 0.55 * fade);
              const dx = Math.sin(t * 1.25 + wp * 2.1 + sSlot) * (0.03 + age * 0.11) + age * 0.20;
              const dz = Math.cos(t * 1.05 + wp * 1.6 + sSlot) * (0.03 + age * 0.09) + age * 0.11;
              dummy.position.set(ex + dx, ey + 0.03 + age * 0.85, ez + dz);
              dummy.rotation.set(age * 1.2, t * 0.4 + wp, 0);
              dummy.scale.set(r, r * 1.15, r);
              dummy.updateMatrix();
              smokeMesh.setMatrixAt(basePuff + wp, dummy.matrix);
            }
            // 2 exhaled smoke plumes drifting forward & upward from mouth after each drag
            const mouthX = p.x + h * (sway * 0.85 * cy + 0.16 * sn);
            const mouthY = p.y + h * (1.52 + bob);
            const mouthZ = p.z + h * (-sway * 0.85 * sn + 0.16 * cy);
            for (let ep = 0; ep < 2; ep++) {
              const dtEx = smokeCycle - (2.45 + ep * 0.34);
              if (dtEx > 0 && dtEx < 2.2) {
                const a = dtEx / 2.2;
                const env = Math.sin(a * Math.PI);
                const r = (0.042 + a * 0.145) * (0.35 + 0.65 * env);
                const fwd = 0.14 + a * 0.54;
                const drift = Math.sin(t * 1.35 + ep * 1.9 + sSlot) * 0.08 * a;
                dummy.position.set(
                  mouthX + sn * fwd + drift + a * 0.16,
                  mouthY + 0.05 + a * 0.84,
                  mouthZ + cy * fwd + a * 0.10
                );
                dummy.rotation.set(a * 1.1, yaw + ep, 0);
                dummy.scale.set(r * 1.12, r * 0.96, r * 1.12);
              } else {
                dummy.position.set(mouthX, mouthY, mouthZ);
                dummy.scale.set(0.0001, 0.0001, 0.0001);
              }
              dummy.updateMatrix();
              smokeMesh.setMatrixAt(basePuff + 3 + ep, dummy.matrix);
            }
          }
        }
      }
    }
    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
    if (cigMesh) {
      cigMesh.instanceMatrix.needsUpdate = true;
      emberMesh.instanceMatrix.needsUpdate = true;
      if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
      smokeMesh.instanceMatrix.needsUpdate = true;
    }
  }

  function update(nightActive, t, camera) {
    const near = nightActive && Math.hypot(camera.x - center.x, camera.z - center.z) < CULL_RADIUS;
    group.visible = near;
    if (near) animate(t);
    return near ? count : 0;
  }

  function nearby(player, range) {
    if (!group.visible) return null;
    let closest = null;
    for (let i = 0; i < count; i++) {
      const p = people[i];
      const d = player.distanceToSquared(p);
      if (d >= range) continue;
      closest = { profile: p.profile, position: p };
      range = d;
    }
    return closest;
  }

  function dispose() {
    railing.geometry.dispose();
  }

  return { group, railing, people, count, update, nearby, dispose };
}

export function createBarLines(scene, world) {
  const shared = {
    dummy: new T.Object3D(),
    tint: new T.Color(),
    emberIdle: new T.Color('#d14317'),
    emberGlow: new T.Color('#ffbe4f'),
    paintMat: enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: '#ffffff' })),
    phoneMat: new T.MeshBasicMaterial({ color: '#ffffff' }),
    railMat: enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true })),
    cigGeo: makeCigaretteGeometry(),
    cigMat: new T.MeshLambertMaterial({ vertexColors: true }),
    emberGeo: new T.IcosahedronGeometry(0.0125, 0),
    emberMat: new T.MeshBasicMaterial({ color: '#ffffff' }),
    smokeGeo: new T.IcosahedronGeometry(1, 0),
    smokeMat: new T.MeshBasicMaterial({
      color: '#dce3e8',
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
    shapes: {
      body: new T.CylinderGeometry(0.16, 0.175, 0.54, 6),
      head: new T.IcosahedronGeometry(0.13, 1),
      hair: new T.IcosahedronGeometry(1, 0),
      leg: new T.CylinderGeometry(0.072, 0.056, 0.86, 5),
      foot: new T.BoxGeometry(0.12, 0.078, 0.20),
      sleeve: new T.CylinderGeometry(0.054, 0.048, 0.34, 5),
      hand: new T.IcosahedronGeometry(0.052, 0),
      cup: new T.CylinderGeometry(0.044, 0.032, 0.095, 5),
      phone: new T.BoxGeometry(0.058, 0.105, 0.012),
    },
  };

  const harrys = createVenueLine(scene, world, {
    name: "Harry's Pierce St nighttime queue & railing",
    center: HARRYS_LINE_CENTER,
    people: buildHarrysLinePeople(world),
    polylines: [HARRYS_RAIL_CHUTE, HARRYS_RAIL_SECTION_A, HARRYS_RAIL_SECTION_B],
    accentHex: '#d99b34',
    bassPulse: false,
  }, shared);

  const harrysEjection = createHarrysEjectionVignette(harrys.group, world, shared);

  const cactus = createVenueLine(scene, world, {
    name: 'Neon Cactus westward nighttime queue & railing',
    center: CACTUS_LINE_CENTER,
    people: buildCactusLinePeople(world),
    polylines: [CACTUS_RAIL_CHUTE, CACTUS_RAIL_MAIN],
    accentHex: '#b86bff',
    bassPulse: true,
  }, shared);

  const venues = [harrys, cactus];

  function update(hour, t, camera) {
    const night = isBarLineHour(hour);
    let total = 0;
    for (let i = 0; i < venues.length; i++) total += venues[i].update(night, t, camera);
    if (harrys.group.visible) harrysEjection.update(t, camera);
    return total;
  }

  function nearby(player, range) {
    let closest = null, best = range;
    const eject = harrysEjection.nearby(player, best);
    if (eject) {
      const d = player.distanceToSquared(eject.position);
      if (d < best) { best = d; closest = eject; }
    }
    for (let i = 0; i < venues.length; i++) {
      const candidate = venues[i].nearby(player, best);
      if (!candidate) continue;
      const d = player.distanceToSquared(candidate.position);
      if (d < best) { best = d; closest = candidate; }
    }
    return closest;
  }

  function dispose() {
    harrysEjection.dispose();
    for (const v of venues) v.dispose();
    for (const geo of Object.values(shared.shapes)) geo.dispose();
    shared.paintMat.dispose();
    shared.phoneMat.dispose();
    shared.railMat.dispose();
    shared.cigGeo.dispose();
    shared.cigMat.dispose();
    shared.emberGeo.dispose();
    shared.emberMat.dispose();
    shared.smokeGeo.dispose();
    shared.smokeMat.dispose();
  }

  return { harrys, cactus, update, nearby, dispose };
}
