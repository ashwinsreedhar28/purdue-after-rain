import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const CLAPPING_CIRCLE = { x: 162.8, z: 310.7 };
export const HICKS_CENTER = { x: 96.8, z: 450.2 };
export const SLAYTER_CENTER = { x: -741.6, z: -359.3 };

export const clappingCircleLandmark = [
  'Clapping Circle',
  'Clapping Circle',
  CLAPPING_CIRCLE.x,
  CLAPPING_CIRCLE.z,
  [CLAPPING_CIRCLE.x, CLAPPING_CIRCLE.z + 12.5, 0.04],
  'Academy Park · Purdue Mall',
  [CLAPPING_CIRCLE.x, CLAPPING_CIRCLE.z + 7],
  [CLAPPING_CIRCLE.x, CLAPPING_CIRCLE.z],
];

const smooth = (a, b, x) => {
  const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function ringBounds(ring) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return [minX, minZ, maxX, maxZ];
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return Math.abs(a) * 0.5;
}

function distToRingEdge(x, z, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az;
    const lenSq = dx * dx + dz * dz || 1;
    const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / lenSq, 0, 1);
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

// Distance from (x, z) to the Hicks pavilion core box (x: 83.2..110.4, z: 442.4..457.4).
function distToHicksCore(x, z) {
  const dx = Math.max(83.2 - x, 0, x - 110.4);
  const dz = Math.max(442.4 - z, 0, z - 457.4);
  return Math.hypot(dx, dz);
}

// Distance from (x, z) to the closest Hicks entry corridor (West, East, or South doors).
function hicksEntryFade(x, z) {
  // West doors around x in [72..85], z in [448.3..452.2]
  const westDist = Math.hypot(Math.max(71 - x, 0, x - 85.2), Math.max(448.5 - z, 0, z - 452.0));
  // East doors around x in [108.5..122], z in [448.3..452.0]
  const eastDist = Math.hypot(Math.max(108.5 - x, 0, x - 122), Math.max(448.3 - z, 0, z - 451.8));
  // South doors around x in [91.5..102.2], z in [456.0..465]
  const southDist = Math.hypot(Math.max(91.5 - x, 0, x - 102.2), Math.max(456.0 - z, 0, z - 465.0));
  return smooth(0.35, 3.6, Math.min(westDist, eastDist, southDist));
}

function classifyArea(type, ring, box, area, engineeringTerraces) {
  if (engineeringTerraces?.has(ring)) return null;
  const [minX, minZ, maxX, maxZ] = box;
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  // 1. Hicks Undergraduate Library upper terrace lawn beds (gentle crowned beds framing buttresses above the sunken State St pit)
  if (type === 'grass' && minX > 70 && maxX < 124 && minZ > 437 && maxZ < 466 && area > 65) {
    return { kind: 'hicks-berm', maxLift: 0.42, maxEdge: 2.6 };
  }
  // 1b. Hicks West landscaped mound (immediately west of Hicks courtyard)
  if (type === 'grass' && minX > 43 && maxX < 72 && minZ > 439 && maxZ < 463 && area > 90) {
    return { kind: 'hicks-knoll', maxLift: 0.65, maxEdge: 3.2 };
  }

  // 2. Clapping Circle 6 radial amphitheater embankments (Academy Park)
  if (type === 'grass' && Math.hypot(cx - CLAPPING_CIRCLE.x, cz - CLAPPING_CIRCLE.z) < 25 && area > 55) {
    return { kind: 'clapping-petal', maxLift: 1.72, maxEdge: 2.6 };
  }

  // 2b. Outer Academy Park landscaped berms (surrounding Clapping Circle between Stewart, PMU & Brown)
  if (type === 'grass' && minX > 95 && maxX < 236 && minZ > 246 && maxZ < 350 && area > 75) {
    return { kind: 'academy-berm', maxLift: 1.25, maxEdge: 3.4 };
  }

  // 3. Slayter Hill main amphitheater lawn bowl (buffed steep Purdue sledding & concert amphitheater)
  if (type === 'grass' && minX < -720 && maxX > -845 && minZ < -350 && maxZ > -460 && area > 2500) {
    return { kind: 'slayter-bowl', maxLift: 6.8, maxEdge: 7.5 };
  }

  // 4. Campus-wide natural rolling hills & lawn crowns (mapped turf/wood/meadow islands between paths only;
  //    deliberately skips sprawling `park` meta-polygons that underlie paved walkways & plazas like Academy Park).
  if (['grass', 'meadow', 'wood', 'forest', 'grassland'].includes(type) && area > 350) {
    // Skip narrow flat landscaped medians (e.g. Stadium Mall 6m planted strips) so they never mound over bordering sidewalks.
    let perim = 0;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
      perim += Math.hypot(bx - ax, bz - az);
    }
    if ((2 * area) / (perim || 1) < 7.5) return null;
    // Keep Fountain, Bell Tower immediate apron, Clapping Circle, VOSS Solar System Model lawn,
    // and areas with active roads/walkways or dedicated hillside earthworks (#838, #1105, #318 McCormick Woods) undisturbed.
    const nearBell = Math.hypot(cx + 22.7, cz - 146) < 26;
    const nearFountain = Math.hypot(cx - 0.8, cz + 4.7) < 28;
    const nearClapping = Math.hypot(cx - CLAPPING_CIRCLE.x, cz - CLAPPING_CIRCLE.z) < 28;
    const nearVoss = cx > -795 && cx < -685 && cz > 730 && cz < 805;
    const skipStewartPmuArea = type === 'grass' && cx > 140 && cx < 218 && cz > 460 && cz < 495; // area #838 (overlaps stewartPmuHillLift & walkways)
    const skipNorthQuadArea = type === 'grass' && cx > -120 && cx < -70 && cz > -405 && cz < -315; // area #1105 (traversed by active walkways/roads)
    const skipKrachLawn = type === 'grass' && minX >= -662 && maxX <= -558 && minZ >= 37 && maxZ <= 92 && (maxX - minX) > 70 && (maxZ - minZ) > 38; // area #432 (Krach Lawn sunken bowl in krach-lawn.js)
    const skipMcCormickWoods = type === 'wood' && cx < -1240 && cz < -710 && area > 50000; // area #318 (McCormick Woods roads/trails)
    if (nearBell || nearFountain || nearClapping || nearVoss || skipStewartPmuArea || skipNorthQuadArea || skipKrachLawn || skipMcCormickWoods) return null;
    // Stronger hills near Horticulture / Slayter / Chauncey / Wabash bluffs, gentler crowns on central malls.
    const centralCampus = cx > -220 && cx < 260 && cz > -140 && cz < 440;
    const bluffOrNorth = cx > 420 || cz < -260 || cz > 640 || cx < -520;
    const maxLift = centralCampus ? 0.65 : bluffOrNorth ? 1.85 : 1.15;
    return { kind: 'campus-hill', maxLift, maxEdge: area > 6000 ? 18 : 11 };
  }

  return null;
}

function evaluateLift(x, z, entry) {
  const { kind, ring, box, maxLift } = entry;
  const dEdge = distToRingEdge(x, z, ring);

  if (kind === 'hicks-berm') {
    // Rises steeply & smoothly from outer curved path (0m) up to ~2.5m flush against Hicks buttresses,
    // dropping cleanly to 0m along the West, East, and South door approaches.
    const dWall = distToHicksCore(x, z);
    const wallSlope = 1 - smooth(0.2, 8.6, dWall);
    const outerFade = smooth(0.0, 1.8, dEdge);
    const entryClear = hicksEntryFade(x, z);
    // Allow high crest right against the building edge (where dEdge is small because the polygon borders the wall)
    const wallHug = (1 - smooth(0.0, 3.2, dWall)) * entryClear;
    const edgeEnvelope = Math.max(outerFade, wallHug);
    const raw = (0.30 + 0.70 * wallSlope) * edgeEnvelope * entryClear;
    return maxLift * T.MathUtils.clamp(raw, 0, 1);
  }

  if (kind === 'hicks-knoll') {
    const u = smooth(0.15, 4.4, dEdge);
    const ripple = 0.90 + 0.10 * Math.sin(x * 0.18 + z * 0.14);
    return maxLift * u * ripple;
  }

  if (kind === 'clapping-petal') {
    // Amphitheater mound: rises promptly behind the inner limestone seat wall (~10m radius)
    // to a lush crest around 15-17m radius, rolling gracefully down toward outer walkways (~24m).
    const r = Math.hypot(x - CLAPPING_CIRCLE.x, z - CLAPPING_CIRCLE.z);
    const radialRise = smooth(9.2, 13.8, r) * (1 - smooth(18.5, 24.8, r));
    const innerStep = smooth(0.05, 1.35, dEdge);
    // Keep a gentle raised terrace behind the inner curved retaining wall.
    const seatWallShelf = (1 - smooth(9.4, 13.0, r)) * smooth(0.0, 0.75, dEdge) * 0.42;
    const mound = Math.max(seatWallShelf, radialRise * smooth(0.15, 2.6, dEdge)) * (0.45 + 0.55 * innerStep);
    return maxLift * T.MathUtils.clamp(mound, 0, 1);
  }

  if (kind === 'academy-berm') {
    const u = smooth(0.2, 5.8, dEdge);
    const shape = 0.85 + 0.15 * Math.sin(x * 0.11 - z * 0.09);
    return maxLift * u * shape;
  }

  if (kind === 'slayter-bowl') {
    // Sweeping Purdue Slayter Hill amphitheater bowl aligned to the true NW-SE stage axis
    // from stage front (-750.15, -372.70) rising steeply NW toward the crest (f ~ 80m).
    const dx = x + 750.15, dz = z + 372.70;
    const f = dx * (-0.5471) + dz * (-0.8371);
    const u = dx * 0.8371 + dz * (-0.5471);
    const hillRise = smooth(13.0, 74.0, f) * (1 - smooth(86.0, 102.0, f) * 0.22);
    // Gentle concave amphitheater cradle (slightly higher wings cupping the stage sightlines)
    const uNorm = T.MathUtils.clamp(Math.abs(u) / 42.0, 0, 1);
    const bowlCradle = 0.86 + 0.14 * (uNorm * uNorm);
    const edgeFade = smooth(0.4, 11.0, dEdge);
    return maxLift * hillRise * bowlCradle * edgeFade;
  }

  if (kind === 'campus-hill') {
    // Suppress campus-hill lift inside stewartPmuHillLift zone so hills never double-stack.
    if (x >= 120 && x <= 176 && z >= 448 && z <= 492) return 0;
    const edgeSpan = Math.min(18, Math.max(5.5, Math.min(box[2] - box[0], box[3] - box[1]) * 0.28));
    const envelope = smooth(0.35, edgeSpan, dEdge);
    // Keep historic brick monument plazas (John Purdue Fountain/Gravesite, Loeb Fountain, Memorial Mall East) flush and unclipped.
    const plazaClear =
      smooth(6.2, 11.5, Math.hypot(x + 76.3, z - 367.5)) *
      smooth(5.5, 10.5, Math.hypot(x + 65.3, z - 367.5)) *
      smooth(11.5, 16.5, Math.hypot(x + 173.0, z - 397.1)) *
      smooth(12.5, 17.5, Math.hypot(x + 4.8, z - 395.5));
    // Smooth organic multi-octave Indiana glacial-moraine undulation.
    const wave =
      0.52 +
      0.28 * Math.sin(x * 0.029 + z * 0.023 + 0.7) +
      0.20 * Math.cos(x * 0.053 - z * 0.047 + 1.9);
    return maxLift * envelope * plazaClear * T.MathUtils.clamp(wave, 0.15, 1);
  }

  return 0;
}

function addColoredPart(parts, source, colorHex) {
  const geo = source.index ? source.toNonIndexed() : source;
  if (geo !== source) source.dispose();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const c = new T.Color(colorHex);
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  parts.push(geo);
}

function makeWallRibbon(pA, pB, yBaseA, yBaseB, hA, hB, thickness) {
  const dx = pB[0] - pA[0], dz = pB[1] - pA[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.08) return null;
  const nx = (dz / len) * (thickness * 0.5);
  const nz = -(dx / len) * (thickness * 0.5);
  const a0 = [pA[0] - nx, yBaseA, pA[1] - nz], a1 = [pA[0] + nx, yBaseA, pA[1] + nz];
  const a2 = [pA[0] + nx, yBaseA + hA, pA[1] + nz], a3 = [pA[0] - nx, yBaseA + hA, pA[1] - nz];
  const b0 = [pB[0] - nx, yBaseB, pB[1] - nz], b1 = [pB[0] + nx, yBaseB, pB[1] + nz];
  const b2 = [pB[0] + nx, yBaseB + hB, pB[1] + nz], b3 = [pB[0] - nx, yBaseB + hB, pB[1] - nz];
  const quad = (u, v, w, q) => [...u, ...v, ...w, ...u, ...w, ...q];
  const pos = [
    ...quad(a0, b0, b3, a3), // side -n
    ...quad(b1, a1, a2, b2), // side +n
    ...quad(a3, b3, b2, a2), // top
    ...quad(a1, a0, a3, a2), // start cap
    ...quad(b0, b1, b2, b3), // end cap
  ];
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createEarthworks(areas, baseGround, inRing, engineeringTerraces = null) {
  const entries = [];
  const byRing = new Map();
  const grid = new Map();
  const CELL = 32;

  for (const [type, ring] of areas) {
    if (!ring || ring.length < 3) continue;
    const box = ringBounds(ring);
    const area = ringArea(ring);
    const spec = classifyArea(type, ring, box, area, engineeringTerraces);
    if (!spec) continue;
    const entry = { ...spec, type, ring, box, area };
    entries.push(entry);
    byRing.set(ring, entry);
    for (let gx = Math.floor(box[0] / CELL); gx <= Math.floor(box[2] / CELL); gx++) {
      for (let gz = Math.floor(box[1] / CELL); gz <= Math.floor(box[3] / CELL); gz++) {
        const key = gx + ',' + gz;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(entry);
      }
    }
  }

  function isSculptedRing(ring) {
    return byRing.has(ring);
  }

  function ringSpec(ring) {
    return byRing.get(ring) || null;
  }

  function liftForRing(x, z, ring) {
    const entry = byRing.get(ring);
    return entry ? evaluateLift(x, z, entry) : 0;
  }

  function groundLift(x, z) {
    const bucket = grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL));
    if (!bucket) return 0;
    let best = 0;
    for (let i = 0; i < bucket.length; i++) {
      const e = bucket[i];
      if (x < e.box[0] || x > e.box[2] || z < e.box[1] || z > e.box[3]) continue;
      if (!inRing(x, z, e.ring)) continue;
      const l = evaluateLift(x, z, e);
      if (l > best) best = l;
    }
    return best;
  }

  const lowGrass = new T.Color('#47573f');
  const midGrass = new T.Color('#5a6b4a');
  const crestGrass = new T.Color('#6f7e56');
  const tmpColor = new T.Color();

  function shadeGrass(x, z, lift, maxLift, outArray) {
    const t = maxLift > 0.01 ? T.MathUtils.clamp(lift / maxLift, 0, 1) : 0;
    const micro = 0.04 * Math.sin(x * 0.21 + z * 0.17);
    const u = T.MathUtils.clamp(t + micro, 0, 1);
    if (u < 0.5) tmpColor.copy(lowGrass).lerp(midGrass, u * 2);
    else tmpColor.copy(midGrass).lerp(crestGrass, (u - 0.5) * 2);
    outArray.push(tmpColor.r, tmpColor.g, tmpColor.b);
  }

  // Builds architectural earthwork structures:
  // 1. Clapping Circle concentric limestone & brick acoustic plaza + medallion
  // 2. Curved Indiana limestone retaining/seat walls along the 6 Clapping Circle embankments
  // 3. Brick/limestone sloped retaining cheek walls flanking Hicks's West, East, and South entrances
  function buildStructures(scene) {
    const stoneParts = [];
    const plazaParts = [];
    const createdMeshes = [];

    // --- A. Clapping Circle Concentric Acoustic Plaza (162.8, 310.7) ---
    const cx = CLAPPING_CIRCLE.x, cz = CLAPPING_CIRCLE.z;
    const cy = baseGround(cx, cz) + 0.312;
    const rings = [
      [0.0, 0.88, '#c8a767'], // Brushed Old Gold / bronze center clap medallion
      [0.88, 1.32, '#c8beac'], // Inner Indiana limestone ring
      [1.32, 2.55, '#89594a'], // Purdue red-clay brick band
      [2.55, 3.05, '#c2b7a3'], // Limestone acoustic groove ring
      [3.05, 4.75, '#7e5245'], // Brick band
      [4.75, 5.30, '#c6bca8'], // Limestone acoustic ring
      [5.30, 7.15, '#885849'], // Brick band
      [7.15, 7.75, '#c2b7a3'], // Limestone ring
      [7.75, 9.25, '#8a5c4c'], // Outer brick apron meeting the seat walls
    ];
    const segs = 40;
    for (const [rIn, rOut, color] of rings) {
      const geo = rIn === 0
        ? new T.CircleGeometry(rOut, segs).rotateX(-Math.PI / 2)
        : new T.RingGeometry(rIn, rOut, segs, 1).rotateX(-Math.PI / 2);
      geo.translate(cx, cy, cz);
      addColoredPart(plazaParts, geo, color);
    }

    // --- B. Curved Limestone Retaining / Seat Walls on Clapping Circle Inner Petal Edges ---
    for (const e of entries) {
      if (e.kind !== 'clapping-petal') continue;
      const ring = e.ring;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const da = Math.hypot(a[0] - cx, a[1] - cz);
        const db = Math.hypot(b[0] - cx, b[1] - cz);
        // Only curb edges facing the Clapping Circle plaza or flanking the immediate radial entries
        if (da > 18.5 && db > 18.5) continue;
        const innerFace = da < 13.5 && db < 13.5;
        const hA = innerFace ? 0.68 : T.MathUtils.clamp(0.72 - Math.max(0, da - 11.5) * 0.08, 0.24, 0.70);
        const hB = innerFace ? 0.68 : T.MathUtils.clamp(0.72 - Math.max(0, db - 11.5) * 0.08, 0.24, 0.70);
        const yA = baseGround(a[0], a[1]) + 0.14;
        const yB = baseGround(b[0], b[1]) + 0.14;
        const wall = makeWallRibbon(a, b, yA, yB, hA, hB, innerFace ? 0.52 : 0.36);
        if (wall) addColoredPart(stoneParts, wall, '#bdb4a2');
        // Crisp limestone seat-wall capstone overhang
        const cap = makeWallRibbon(a, b, yA + hA - 0.02, yB + hB - 0.02, 0.11, 0.11, innerFace ? 0.62 : 0.44);
        if (cap) addColoredPart(stoneParts, cap, '#d4cab7');
      }
    }

    // (Hicks retaining walls and sunken State St light-well are built in src/landmarks/hicks-pit.js)

    const stoneMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 });
    const plazaMat = new T.MeshStandardMaterial({
      vertexColors: true, roughness: 0.78, metalness: 0.04,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });

    if (stoneParts.length) {
      const geo = mergeGeometries(stoneParts);
      stoneParts.forEach(g => g.dispose());
      if (geo) {
        const mesh = new T.Mesh(geo, stoneMat);
        mesh.name = 'Campus Earthwork Retaining Walls';
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        scene.add(mesh);
        createdMeshes.push(mesh);
      }
    }

    if (plazaParts.length) {
      const geo = mergeGeometries(plazaParts);
      plazaParts.forEach(g => g.dispose());
      if (geo) {
        const mesh = new T.Mesh(geo, plazaMat);
        mesh.name = 'Purdue Clapping Circle Plaza';
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        scene.add(mesh);
        createdMeshes.push(mesh);
      }
    }

    return () => {
      for (const m of createdMeshes) {
        scene.remove(m);
        m.geometry.dispose();
      }
      stoneMat.dispose();
      plazaMat.dispose();
    };
  }

  return {
    entries,
    isSculptedRing,
    ringSpec,
    liftForRing,
    groundLift,
    shadeGrass,
    buildStructures,
  };
}
