import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// ============================================================================
// 1st-Floor Structured Parking Garages & Animated In/Out Resident Traffic
// for Chauncey & Wood Street High-Rises:
//   1. Campus Edge on Pierce (134 Pierce St — South W Wood St face)
//   2. RISE on Chauncey (100 S Chauncey Ave — SW Chauncey-Salisbury Alley)
//   3. Hub on Campus (111 S Salisbury St — East S Salisbury St face)
//   4. VERVE West Lafayette (150 S Chauncey Ave — SE S Salisbury St face)
//   5. EVER West Lafayette (147 W Wood St — East S Salisbury St face)
//
// Performance:
// - 1 merged static landmarkBuilder mesh (all 5 portals, clearance bars,
//   bollards, RFID kiosks, interior ramp lighting & concrete aprons)
// - 1 shared CanvasTexture sign atlas across all 5 garages
// - 1 GPU InstancedMesh for all 5 animated striped barrier gate arms
// - 3 GPU InstancedMeshes for all animated resident cars (body, glass, lamps)
// - Distance-culled outside 235m of Chauncey/Wood cluster (0 calls elsewhere)
// ============================================================================

const CLUSTER_CX = 545;
const CLUSTER_CZ = 745;

// Verified wall center, outward normal (nx, nz), street direction (stx, stz) pointing
// in the right-turn exit direction, distance to street center, and right-hand lane offset.
const GARAGES = [
  {
    id: 'cedge',
    label: 'CAMPUS EDGE',
    sub: 'RESIDENT GARAGE',
    clearance: "CLEARANCE 7'-0\"",
    accent: '#d9a441',
    // South concrete podium wall facing W Wood St
    wx: 423.48, wz: 709.06,
    nx: 0.0105, nz: 0.9999,
    apronLen: 6.2,
    streetDist: 10.12,
    // Right-hand turn exiting South -> Westbound along W Wood St (z ≈ 717.0)
    exitTx: -0.9996, exitTz: -0.028,
    laneOffset: 2.0, // offset from street centerline toward building (WB lane on north side)
    runDist: 26,
    phase: 0.0,
    portalW: 7.4,
    portalH: 3.35,
  },
  {
    id: 'rise',
    label: 'RISE ON CHAUNCEY',
    sub: 'PARKING GARAGE',
    clearance: "CLEARANCE 7'-2\"",
    accent: '#c85a38',
    // SW alley podium face directly off S Chauncey Ave
    wx: 582.44, wz: 669.66,
    nx: -0.6315, nz: 0.7754,
    apronLen: 2.2,
    streetDist: 3.65,
    // Exiting SW onto alley -> turning right (NW) toward S Chauncey Ave (556.1, 655.7)
    exitTx: -0.7754, exitTz: -0.6315,
    laneOffset: 0.4,
    runDist: 22,
    phase: 3.6,
    portalW: 7.0,
    portalH: 3.25,
  },
  {
    id: 'hub',
    label: 'HUB ON CAMPUS',
    sub: 'RESIDENT PARKING',
    clearance: "CLEARANCE 7'-6\"",
    accent: '#3d995c',
    // East S Salisbury St face south of 111 HUB lobby & under green "P" blade sign
    wx: 667.83, wz: 714.15,
    nx: 0.9173, nz: 0.3982,
    apronLen: 4.5,
    streetDist: 7.28,
    // Exiting ESE onto S Salisbury St -> turning right (SSW) along S Salisbury St
    exitTx: -0.3982, exitTz: 0.9173,
    laneOffset: 1.55,
    runDist: 24,
    phase: 7.2,
    portalW: 7.2,
    portalH: 3.35,
  },
  {
    id: 'verve',
    label: 'VERVE',
    sub: 'RESIDENT GARAGE',
    clearance: "CLEARANCE 7'-2\"",
    accent: '#d87b3a',
    // SE S Salisbury St podium face
    wx: 643.12, wz: 765.61,
    nx: 0.9061, nz: 0.4230,
    apronLen: 6.0,
    streetDist: 9.16,
    // Exiting ESE onto S Salisbury St -> turning right (SSW) along S Salisbury St
    exitTx: -0.4230, exitTz: 0.9061,
    laneOffset: 1.65,
    runDist: 24,
    phase: 10.8,
    portalW: 7.4,
    portalH: 3.35,
  },
  {
    id: 'ever',
    label: 'EVER',
    sub: 'RESIDENTS ONLY',
    clearance: "CLEARANCE 7'-0\"",
    accent: '#d9aa3c',
    // East S Salisbury St face matching ever.js garage bay at gu = 33.8m
    wx: 609.60, wz: 842.28,
    nx: 0.9018, nz: 0.4322,
    apronLen: 5.8,
    streetDist: 9.04,
    // Exiting ESE onto S Salisbury St -> turning right (SSW) along S Salisbury St
    exitTx: -0.4322, exitTz: 0.9018,
    laneOffset: 1.65,
    runDist: 22,
    phase: 14.4,
    portalW: 7.2,
    portalH: 3.15,
  },
];

const CAR_COLORS = [
  '#354b62', '#8c3b36', '#c6c9be', '#2b3138', '#b89658',
  '#4f6458', '#d9d6ce', '#6b4855', '#44687d', '#9b6a48',
];

function prepGeo(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (hex !== null) {
    const c = new T.Color(hex);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
  }
  return g;
}

function mergeList(list) {
  const m = mergeGeometries(list, false);
  for (let i = 0; i < list.length; i++) list[i].dispose();
  return m;
}

// Compact stylized-PBR sedan/crossover geometry aligned along +Z (nose at +2.1m, tail at -2.1m)
function buildGarageCarGeometries() {
  const bodyParts = [];
  const glassParts = [];
  const lampParts = [];

  const addBody = (geo, hex) => bodyParts.push(prepGeo(geo, hex));
  const addGlass = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    glassParts.push(g);
  };
  const addLamp = (geo, hex) => lampParts.push(prepGeo(geo, hex));

  // Painted shell (white so instanceColor tints cleanly!)
  addBody(new T.BoxGeometry(1.78, 0.56, 4.18).translate(0, 0.62, 0), '#ffffff');
  addBody(new T.BoxGeometry(1.56, 0.48, 2.08).translate(0, 1.12, -0.14), '#ffffff');
  // Dark undercarriage, bumpers & grille
  addBody(new T.BoxGeometry(1.76, 0.14, 4.24).translate(0, 0.34, 0), '#20252a');
  addBody(new T.BoxGeometry(1.32, 0.20, 0.08).translate(0, 0.54, 2.09), '#1d2227');
  // 4 wheels with hubcaps
  for (const sx of [-0.88, 0.88]) {
    for (const sz of [-1.26, 1.28]) {
      addBody(new T.CylinderGeometry(0.31, 0.31, 0.22, 10).rotateZ(Math.PI / 2).translate(sx, 0.31, sz), '#1a1f23');
      addBody(new T.CylinderGeometry(0.17, 0.17, 0.24, 6).rotateZ(Math.PI / 2).translate(sx, 0.31, sz), '#b6bdc2');
    }
  }
  // Tinted windshield, rear glass & side windows
  addGlass(new T.BoxGeometry(1.46, 0.42, 0.08).rotateX(-0.46).translate(0, 1.09, 0.94));
  addGlass(new T.BoxGeometry(1.44, 0.40, 0.08).rotateX(0.42).translate(0, 1.09, -1.22));
  addGlass(new T.BoxGeometry(1.59, 0.36, 1.72).translate(0, 1.11, -0.14));
  // Bright warm-white headlights (+Z) & ruby taillights (-Z)
  for (const sx of [-0.62, 0.62]) {
    addLamp(new T.BoxGeometry(0.34, 0.14, 0.06).translate(sx, 0.66, 2.10), '#fff7dc');
    addLamp(new T.BoxGeometry(0.36, 0.14, 0.06).translate(sx, 0.68, -2.10), '#ff463c');
  }

  return {
    bodyGeo: mergeList(bodyParts),
    glassGeo: mergeList(glassParts),
    lampGeo: mergeList(lampParts),
  };
}

// Red-and-white striped parking barrier gate arm geometry (pivot at x = 0, extending along +X = 0..3.15m)
function buildGateArmGeometry() {
  const parts = [];
  const segs = 7;
  const totalLen = 3.15;
  const segLen = totalLen / segs;
  for (let i = 0; i < segs; i++) {
    const col = i % 2 === 0 ? '#d9382e' : '#f2efe8';
    parts.push(prepGeo(
      new T.BoxGeometry(segLen - 0.01, 0.085, 0.045).translate((i + 0.5) * segLen, 0, 0),
      col
    ));
  }
  // Small counter-weight hub at pivot
  parts.push(prepGeo(new T.BoxGeometry(0.28, 0.14, 0.10).translate(-0.10, 0, 0), '#282d33'));
  return mergeList(parts);
}

// Shared CanvasTexture atlas for all 5 garage fascia signs (1 draw call total!)
function buildGarageSignAtlas(scene, signPlacements) {
  if (typeof document === 'undefined' || !signPlacements.length) return null;
  const rowH = 104;
  const canvasW = 768;
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = rowH * signPlacements.length;
  const ctx = canvas.getContext('2d');

  const planes = signPlacements.map((item, i) => {
    const y0 = i * rowH;
    // Dark architectural sign plate with true-square colored left "P" badge
    ctx.fillStyle = '#1b2026';
    ctx.fillRect(0, y0, canvasW, rowH);
    ctx.fillStyle = item.accent;
    ctx.fillRect(0, y0, rowH, rowH);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, y0 + 4, canvasW - 8, rowH - 8);

    // Bold "P" symbol in square left badge
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px system-ui, -apple-system, sans-serif';
    ctx.fillText('P', rowH * 0.5, y0 + rowH * 0.52);

    // Building name + "RESIDENT GARAGE" subtitle
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f6f2e8';
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.label, rowH + 24, y0 + 38, canvasW - rowH - 40);
    ctx.fillStyle = '#d7cfa8';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.sub + '  ·  ' + item.clearance, rowH + 24, y0 + 74, canvasW - rowH - 40);

    const plane = new T.PlaneGeometry(item.w, item.h)
      .rotateY(item.yaw)
      .translate(item.x, item.y, item.z);
    const uv = plane.attributes.uv;
    for (let v = 0; v < uv.count; v++) {
      uv.setY(v, 1 - (i + (1 - uv.getY(v))) / signPlacements.length);
    }
    return plane;
  });

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.45,
    metalness: 0.08,
    emissive: new T.Color('#ffffff'),
    emissiveMap: map,
    emissiveIntensity: 0.42,
  });
  const geo = mergeGeometries(planes, false);
  for (const p of planes) p.dispose();

  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Chauncey apartment parking garage signs';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  return { mesh, mat, map, geo };
}

// Evaluate cubic Bezier point & tangent in XZ
function bezierXZ(p0, p1, p2, p3, t, outPos, outTan) {
  const u = 1 - t;
  const u2 = u * u, t2 = t * t;
  const u3 = u2 * u, t3 = t2 * t;
  outPos[0] = u3 * p0[0] + 3 * u2 * t * p1[0] + 3 * u * t2 * p2[0] + t3 * p3[0];
  outPos[1] = u3 * p0[1] + 3 * u2 * t * p1[1] + 3 * u * t2 * p2[1] + t3 * p3[1];
  outTan[0] = 3 * u2 * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t2 * (p3[0] - p2[0]);
  outTan[1] = 3 * u2 * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t2 * (p3[1] - p2[1]);
}

function smoothstep01(x) {
  const c = x < 0 ? 0 : x > 1 ? 1 : x;
  return c * c * (3 - 2 * c);
}

export function buildApartmentGarages(scene, world, finishMaterial) {
  const baseY = world.ground(CLUSTER_CX, CLUSTER_CZ);
  const anchor = { x: CLUSTER_CX, y: baseY, z: CLUSTER_CZ, ring: [] };
  const m = landmarkBuilder(scene, anchor, finishMaterial);

  const signPlacements = [];
  const gateRigs = [];
  const simCars = [];

  for (let gi = 0; gi < GARAGES.length; gi++) {
    const g = GARAGES[gi];
    // Portal local frame:
    // +Z_local = outward normal (nx, nz) toward street
    // +X_local = right when facing OUTWARD from garage = (-nz, nx)
    const rx = -g.nz, rz = g.nx;
    const portalYaw = Math.atan2(g.nx, g.nz); // rotates local +Z to (nx, nz)
    const gy = world.ground(g.wx + g.nx * 1.2, g.wz + g.nz * 1.2);
    const ly = gy - baseY + 0.28;

    const toLocal = (u, yOff, out) => [
      g.wx + rx * u + g.nx * out - CLUSTER_CX,
      ly + yOff,
      g.wz + rz * u + g.nz * out - CLUSTER_CZ,
    ];
    const pBox = (w, h, d, u, yOff, out, col, fin = 0) => {
      const [px, py, pz] = toLocal(u, yOff, out);
      m.box(w, h, d, px, py, pz, col, fin, portalYaw);
    };

    const pw = g.portalW;
    const ph = g.portalH;
    const halfW = pw * 0.5;

    // 1. Projecting architectural concrete/charcoal garage portal surround (0.88m proud of building wall)
    pBox(0.68, ph + 0.85, 0.92, -halfW - 0.34, (ph + 0.85) * 0.5 - 0.1, 0.44, '#363b42', 4);
    pBox(0.68, ph + 0.85, 0.92, halfW + 0.34, (ph + 0.85) * 0.5 - 0.1, 0.44, '#363b42', 4);
    // Overhead fascia lintel beam & rolled-up coiling security grille drum
    pBox(pw + 1.36, 0.92, 0.96, 0, ph + 0.42, 0.46, '#2b3036', 2);
    pBox(pw + 0.10, 0.42, 0.36, 0, ph - 0.18, 0.34, '#4b5259', 2);

    // 2. Deep shadowed garage interior backdrop + warm fluorescent ceiling lights + interior ramp stripes
    pBox(pw, ph - 0.15, 0.14, 0, ph * 0.5, 0.12, '#0c0f13', 0);
    // Warm recessed fluorescent garage ceiling tube strips visible right inside the opening
    pBox(pw - 1.2, 0.10, 0.28, 0, ph - 0.36, 0.56, '#f6dfa4', 5);
    pBox(pw - 1.8, 0.08, 0.22, 0, ph - 0.44, 0.26, '#e8c47a', 5);
    // Subtle dark-asphalt floor threshold & double yellow entry/exit lane divider inside the portal mouth
    pBox(pw, 0.06, 0.85, 0, 0.03, 0.48, '#2d3136', 4);
    pBox(0.10, 0.02, 0.80, 0, 0.068, 0.48, '#d9a73a', 0);

    // 3. Hanging yellow-and-black striped CLEARANCE bar suspended in front of portal
    pBox(pw - 0.8, 0.18, 0.14, 0, ph - 0.55, 0.96, '#e5b82e', 0);
    for (let s = -2; s <= 2; s++) {
      pBox(0.28, 0.19, 0.15, s * 1.05, ph - 0.55, 0.96, '#1f2327', 0);
    }
    for (const cu of [-halfW + 0.75, halfW - 0.75]) {
      pBox(0.04, 0.55, 0.04, cu, ph - 0.22, 0.96, '#8b9299', 4);
    }

    // 4. Safety yellow steel bollards flanking both portal piers + RFID resident keycard pedestal
    for (const bu of [-halfW - 0.38, halfW + 0.38]) {
      const [bx, by, bz] = toLocal(bu, 0.52, 1.18);
      m.add(new T.CylinderGeometry(0.085, 0.09, 1.04, 8).translate(bx, by, bz), '#e0b028', 4);
      m.add(new T.CylinderGeometry(0.092, 0.092, 0.14, 8).translate(bx, by + 0.30, bz), '#22262b', 0);
    }
    // RFID Keycard reader kiosk & gate operator cabinet on the entry (right-hand incoming = -u) side
    pBox(0.32, 1.18, 0.36, -halfW - 0.08, 0.59, 1.92, '#2a3037', 2);
    pBox(0.20, 0.22, 0.08, -halfW - 0.08, 0.92, 2.11, '#58c97a', 5); // glowing green keycard scanner
    // Gate barrier operator box on right-hand side of entry/exit lane (u = +halfW - 0.15, out = 1.48)
    pBox(0.36, 1.02, 0.38, halfW - 0.18, 0.51, 1.48, '#d49a2a', 4);
    pBox(0.38, 0.10, 0.40, halfW - 0.18, 1.05, 1.48, '#23282e', 2);

    // 5. Terrain-conformed sloped concrete driveway curb-cut apron (hugs sloped hills with zero stair-stepping!)
    const apronSteps = Math.max(3, Math.ceil(g.apronLen / 1.4));
    const stepLen = g.apronLen / apronSteps;
    const apronHalfW = halfW + 0.35;
    const aPos = [];
    const sampleApron = (u, out, dy = 0.024) => {
      const wx = g.wx + rx * u + g.nx * out;
      const wz = g.wz + rz * u + g.nz * out;
      // Blend smoothly from building floor threshold at out = 0.85 to exact street terrain height
      const tOut = Math.min(1, Math.max(0, (out - 0.85) / Math.max(1.2, g.apronLen)));
      const groundY = world.ground(wx, wz) + 0.30;
      const startY = gy + 0.30;
      const y = startY * (1 - tOut) + groundY * tOut + dy - baseY;
      return [wx - CLUSTER_CX, y, wz - CLUSTER_CZ];
    };
    const pushQuad = (a, b, c, d) => {
      aPos.push(...a, ...b, ...c, ...a, ...c, ...d);
    };
    for (let s = 0; s < apronSteps; s++) {
      const o0 = 0.85 + s * stepLen;
      const o1 = 0.85 + (s + 1) * stepLen;
      // Top surface (ensure upward-facing CCW winding regardless of rx/n handedness)
      const p00 = sampleApron(-apronHalfW, o0, 0.028);
      const p10 = sampleApron(apronHalfW, o0, 0.028);
      const p11 = sampleApron(apronHalfW, o1, 0.028);
      const p01 = sampleApron(-apronHalfW, o1, 0.028);
      pushQuad(p00, p10, p11, p01);
      // Slight ground-hugging skirt on both edges so concrete never appears paper-thin on cross-slopes
      const b00 = sampleApron(-apronHalfW, o0, -0.14);
      const b01 = sampleApron(-apronHalfW, o1, -0.14);
      const b10 = sampleApron(apronHalfW, o0, -0.14);
      const b11 = sampleApron(apronHalfW, o1, -0.14);
      pushQuad(p00, p01, b01, b00);
      pushQuad(p11, p10, b10, b11);
    }
    const apronGeo = new T.BufferGeometry();
    apronGeo.setAttribute('position', new T.Float32BufferAttribute(aPos, 3));
    apronGeo.computeVertexNormals();
    m.add(apronGeo, '#a6a39a', 4);

    // 6. Backlit fascia sign placement ("P · BUILDING · RESIDENT GARAGE · CLEARANCE") — matched 7.38:1 aspect!
    const [sx, sy, sz] = toLocal(0, ph + 0.44, 0.97);
    signPlacements.push({
      x: sx + CLUSTER_CX,
      y: sy + baseY,
      z: sz + CLUSTER_CZ,
      w: Math.min(pw - 0.1, 6.2),
      h: Math.min(pw - 0.1, 6.2) * (104 / 768),
      yaw: portalYaw,
      label: g.label,
      sub: g.sub,
      accent: g.accent,
      clearance: g.clearance,
    });

    // 7. Animated gate arm pivot rig (sits on operator box at u = +halfW - 0.18, swings across portal toward -u!)
    // Local +X of gate arm geometry extends 0..3.15m. Rotating by portalYaw maps local +X -> (nz, -nx) = (-rx, -rz),
    // which points directly ACROSS the doorway toward the opposite pier, and +Rz lifts the arm UPWARD!
    const [gpx, gpy, gpz] = toLocal(halfW - 0.18, 0.88, 1.48);
    gateRigs.push({
      x: gpx + CLUSTER_CX,
      y: gpy + baseY,
      z: gpz + CLUSTER_CZ,
      yaw: portalYaw,
      openAngle: 0, // 0 = closed horizontal, ~1.40 rad = raised upward!
    });

    // 8. Build smooth EXIT & ENTRY trajectories for 2 staggered resident cars at this garage
    // Street lane point directly out from portal:
    const stLaneDist = Math.max(2.6, g.streetDist - g.laneOffset);
    const laneMidX = g.wx + g.nx * stLaneDist;
    const laneMidZ = g.wz + g.nz * stLaneDist;

    // Right-hand EXIT lane (u = +1.65m inside portal, right side looking outward):
    const exitU = 1.65;
    const exitInside = [g.wx + rx * exitU + g.nx * -0.8, g.wz + rz * exitU + g.nz * -0.8];
    const exitGate   = [g.wx + rx * exitU + g.nx * 2.2,  g.wz + rz * exitU + g.nz * 2.2];
    const exitCurve1 = [g.wx + rx * exitU + g.nx * (stLaneDist * 0.82), g.wz + rz * exitU + g.nz * (stLaneDist * 0.82)];
    const exitMerge  = [laneMidX + g.exitTx * 7.5, laneMidZ + g.exitTz * 7.5];
    const exitCurve2 = [laneMidX + g.exitTx * 2.2, laneMidZ + g.exitTz * 2.2];
    const exitFar    = [laneMidX + g.exitTx * g.runDist, laneMidZ + g.exitTz * g.runDist];

    // Right-hand ENTRY lane (approaching along same curb-side lane from -exitT, turning right into u = -1.65m!):
    const entryU = -1.65;
    const entryFar    = [laneMidX - g.exitTx * g.runDist, laneMidZ - g.exitTz * g.runDist];
    const entryStart  = [laneMidX - g.exitTx * 8.0, laneMidZ - g.exitTz * 8.0];
    const entryCurve1 = [laneMidX - g.exitTx * 2.0, laneMidZ - g.exitTz * 2.0];
    const entryCurve2 = [g.wx + rx * entryU + g.nx * (stLaneDist * 0.82), g.wz + rz * entryU + g.nz * (stLaneDist * 0.82)];
    const entryGate   = [g.wx + rx * entryU + g.nx * 2.4, g.wz + rz * entryU + g.nz * 2.4];
    const entryInside = [g.wx + rx * entryU + g.nx * -0.8, g.wz + rz * entryU + g.nz * -0.8];

    // 2 resident cars per garage: Car 0 = EXITING cycle, Car 1 = ENTERING cycle (offset by half cycle)
    simCars.push({
      garageIdx: gi,
      kind: 'exit',
      cycle: 22.0,
      phase: g.phase,
      colorIdx: (gi * 2) % CAR_COLORS.length,
      pInside: exitInside,
      pGate: exitGate,
      c1: exitCurve1,
      c2: exitCurve2,
      pMerge: exitMerge,
      pFar: exitFar,
      nx: g.nx,
      nz: g.nz,
      wx: g.wx,
      wz: g.wz,
    });
    simCars.push({
      garageIdx: gi,
      kind: 'enter',
      cycle: 22.0,
      phase: g.phase + 11.0,
      colorIdx: (gi * 2 + 1) % CAR_COLORS.length,
      pFar: entryFar,
      pStart: entryStart,
      c1: entryCurve1,
      c2: entryCurve2,
      pGate: entryGate,
      pInside: entryInside,
      nx: g.nx,
      nz: g.nz,
      wx: g.wx,
      wz: g.wz,
    });
  }

  // Finalize static merged portals mesh (1 draw call!)
  const staticModel = m.finish('Chauncey apartment parking garage portals');
  staticModel.matrixAutoUpdate = false;
  staticModel.updateMatrix();
  for (const ch of staticModel.children) {
    ch.matrixAutoUpdate = false;
    ch.updateMatrix();
  }

  // Shared fascia sign atlas (1 draw call!)
  const signAtlas = buildGarageSignAtlas(scene, signPlacements);

  // GPU-instanced animated barrier gate arms (1 draw call for all 5 garages!)
  const gateGeo = buildGateArmGeometry();
  const gateMat = new T.MeshLambertMaterial({ vertexColors: true });
  const gateInst = new T.InstancedMesh(gateGeo, gateMat, gateRigs.length);
  gateInst.name = 'Apartment parking garage gate arms';
  gateInst.boundingSphere = new T.Sphere(new T.Vector3(CLUSTER_CX, baseY + 2, CLUSTER_CZ), 165);
  gateInst.frustumCulled = true;
  gateInst.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(gateInst);

  // GPU-instanced animated garage cars (3 draw calls total across all 10 cars!)
  const { bodyGeo, glassGeo, lampGeo } = buildGarageCarGeometries();
  const bodyMat = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  const glassMat = new T.MeshLambertMaterial({ color: '#5c7a86', transparent: true, opacity: 0.62, depthWrite: false });
  const lampMat = new T.MeshBasicMaterial({ vertexColors: true });

  const carBodyInst = new T.InstancedMesh(bodyGeo, bodyMat, simCars.length);
  const carGlassInst = new T.InstancedMesh(glassGeo, glassMat, simCars.length);
  const carLampInst = new T.InstancedMesh(lampGeo, lampMat, simCars.length);
  const tmpCol = new T.Color();
  for (let i = 0; i < simCars.length; i++) {
    carBodyInst.setColorAt(i, tmpCol.set(CAR_COLORS[simCars[i].colorIdx]));
  }
  carBodyInst.instanceColor.needsUpdate = true;

  const carBound = new T.Sphere(new T.Vector3(CLUSTER_CX, baseY + 2, CLUSTER_CZ), 185);
  for (const inst of [carBodyInst, carGlassInst, carLampInst]) {
    inst.name = 'Apartment garage traffic';
    inst.boundingSphere = carBound.clone();
    inst.frustumCulled = true;
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(inst);
  }

  // Zero-allocation update scratch buffers
  const _dummy = new T.Object3D();
  const _pos = [0, 0];
  const _tan = [0, 1];
  const _gateDesired = new Float32Array(gateRigs.length);

  function evaluateCar(c, cycleT) {
    // Returns { active, x, z, yaw, scale, gateNeed }
    if (c.kind === 'exit') {
      // 0..1.5s: idle inside garage (hidden)
      // 1.5..4.2s: emerge smoothly from inside garage to gate arm (triggering gate open!)
      // 4.2..5.5s: brief pause/creep at sidewalk edge checking for pedestrians & traffic
      // 5.5..8.8s: smooth Bezier right-hand turn out onto adjacent street lane
      // 8.8..12.8s: accelerate cleanly down the street & smoothly retire
      if (cycleT < 1.5 || cycleT > 12.8) return { active: false, gateNeed: 0 };
      let scale = 1.0;
      let gateNeed = 0;
      if (cycleT < 4.2) {
        const u = smoothstep01((cycleT - 1.5) / 2.7);
        _pos[0] = c.pInside[0] + (c.pGate[0] - c.pInside[0]) * u;
        _pos[1] = c.pInside[1] + (c.pGate[1] - c.pInside[1]) * u;
        _tan[0] = c.pGate[0] - c.pInside[0];
        _tan[1] = c.pGate[1] - c.pInside[1];
        gateNeed = 1;
      } else if (cycleT < 5.5) {
        const u = (cycleT - 4.2) / 1.3;
        _pos[0] = c.pGate[0] + c.nx * (u * 0.45);
        _pos[1] = c.pGate[1] + c.nz * (u * 0.45);
        _tan[0] = c.nx;
        _tan[1] = c.nz;
        gateNeed = 1 - u * 0.5;
      } else if (cycleT < 8.8) {
        const u = smoothstep01((cycleT - 5.5) / 3.3);
        const startPt = [c.pGate[0] + c.nx * 0.45, c.pGate[1] + c.nz * 0.45];
        bezierXZ(startPt, c.c1, c.c2, c.pMerge, u, _pos, _tan);
        gateNeed = cycleT < 6.4 ? 0.5 : 0;
      } else {
        const u = (cycleT - 8.8) / 4.0;
        const ease = u * (0.45 + 0.55 * u);
        _pos[0] = c.pMerge[0] + (c.pFar[0] - c.pMerge[0]) * ease;
        _pos[1] = c.pMerge[1] + (c.pFar[1] - c.pMerge[1]) * ease;
        _tan[0] = c.pFar[0] - c.pMerge[0];
        _tan[1] = c.pFar[1] - c.pMerge[1];
        if (u > 0.78) scale = Math.max(0.001, 1 - (u - 0.78) / 0.22);
      }
      // Smooth emergence from portal threshold plane (out = 0.2..2.2m) so car never pokes back through wall
      const outDist = (_pos[0] - c.wx) * c.nx + (_pos[1] - c.wz) * c.nz;
      const portalVis = smoothstep01((outDist + 0.4) / 2.1);
      return {
        active: portalVis > 0.02 && scale > 0.02,
        x: _pos[0],
        z: _pos[1],
        yaw: Math.atan2(_tan[0], _tan[1]),
        scale: scale * (0.35 + 0.65 * portalVis),
        scaleZ: scale * portalVis,
        gateNeed,
      };
    } else {
      // ENTERING car:
      // 0..4.0s: approach down the street in right-hand lane
      // 4.0..7.2s: smooth Bezier turn across apron to RFID keycard reader
      // 7.2..8.7s: brief keycard scan pause while barrier gate arm swings UP
      // 8.7..11.4s: pull smoothly inside the lit garage doorway as arm closes behind
      if (cycleT < 0.0 || cycleT > 11.4) return { active: false, gateNeed: 0 };
      let scale = 1.0;
      let gateNeed = 0;
      if (cycleT < 4.0) {
        const u = cycleT / 4.0;
        const ease = 1 - (1 - u) * (1 - u) * 0.45 - (1 - u) * 0.55;
        _pos[0] = c.pFar[0] + (c.pStart[0] - c.pFar[0]) * ease;
        _pos[1] = c.pFar[1] + (c.pStart[1] - c.pFar[1]) * ease;
        _tan[0] = c.pStart[0] - c.pFar[0];
        _tan[1] = c.pStart[1] - c.pFar[1];
        if (u < 0.22) scale = Math.max(0.001, u / 0.22);
      } else if (cycleT < 7.2) {
        const u = smoothstep01((cycleT - 4.0) / 3.2);
        bezierXZ(c.pStart, c.c1, c.c2, c.pGate, u, _pos, _tan);
        if (u > 0.72) gateNeed = 1;
      } else if (cycleT < 8.7) {
        _pos[0] = c.pGate[0];
        _pos[1] = c.pGate[1];
        _tan[0] = -c.nx;
        _tan[1] = -c.nz;
        gateNeed = 1;
      } else {
        const u = smoothstep01((cycleT - 8.7) / 2.7);
        _pos[0] = c.pGate[0] + (c.pInside[0] - c.pGate[0]) * u;
        _pos[1] = c.pGate[1] + (c.pInside[1] - c.pGate[1]) * u;
        _tan[0] = -c.nx;
        _tan[1] = -c.nz;
        gateNeed = u < 0.65 ? 1 : 0;
      }
      const outDist = (_pos[0] - c.wx) * c.nx + (_pos[1] - c.wz) * c.nz;
      const portalVis = smoothstep01((outDist + 0.4) / 2.1);
      return {
        active: portalVis > 0.02 && scale > 0.02,
        x: _pos[0],
        z: _pos[1],
        yaw: Math.atan2(_tan[0], _tan[1]),
        scale: scale * (0.35 + 0.65 * portalVis),
        scaleZ: scale * portalVis,
        gateNeed,
      };
    }
  }

  let lastTime = 0;

  function update(t, camera) {
    const dist = Math.hypot(camera.x - CLUSTER_CX, camera.z - CLUSTER_CZ);
    const vis = dist < 245;
    staticModel.visible = vis;
    if (signAtlas) signAtlas.mesh.visible = vis;
    gateInst.visible = vis;
    carBodyInst.visible = vis;
    carGlassInst.visible = vis;
    carLampInst.visible = vis;
    if (!vis) {
      lastTime = t;
      return 0;
    }

    const dt = lastTime > 0 ? Math.min(0.1, Math.max(0, t - lastTime)) : 0.016;
    lastTime = t;

    _gateDesired.fill(0);
    let activeCount = 0;

    for (let i = 0; i < simCars.length; i++) {
      const c = simCars[i];
      const cycleT = ((t + c.phase) % c.cycle + c.cycle) % c.cycle;
      const st = evaluateCar(c, cycleT);
      if (st.gateNeed > _gateDesired[c.garageIdx]) {
        _gateDesired[c.garageIdx] = st.gateNeed;
      }
      if (!st.active) {
        _dummy.position.set(CLUSTER_CX, -100, CLUSTER_CZ);
        _dummy.scale.set(0.0001, 0.0001, 0.0001);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
      } else {
        activeCount++;
        const gy = world.ground(st.x, st.z) + 0.30;
        const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
        const yFront = world.ground(st.x + fx * 1.4, st.z + fz * 1.4);
        const yRear = world.ground(st.x - fx * 1.4, st.z - fz * 1.4);
        const pitch = -Math.atan2(yFront - yRear, 2.8);
        _dummy.position.set(st.x, gy, st.z);
        _dummy.rotation.order = 'YXZ';
        _dummy.rotation.set(pitch, st.yaw, 0);
        _dummy.scale.set(st.scale, st.scale, st.scaleZ);
        _dummy.updateMatrix();
      }
      carBodyInst.setMatrixAt(i, _dummy.matrix);
      carGlassInst.setMatrixAt(i, _dummy.matrix);
      carLampInst.setMatrixAt(i, _dummy.matrix);
    }
    carBodyInst.instanceMatrix.needsUpdate = true;
    carGlassInst.instanceMatrix.needsUpdate = true;
    carLampInst.instanceMatrix.needsUpdate = true;

    // Smoothly animate each garage's striped barrier gate arm up/down
    for (let gi = 0; gi < gateRigs.length; gi++) {
      const rig = gateRigs[gi];
      const targetAngle = _gateDesired[gi] > 0.2 ? 1.40 : 0.0;
      rig.openAngle += (targetAngle - rig.openAngle) * Math.min(1, dt * 4.5);
      _dummy.position.set(rig.x, rig.y, rig.z);
      _dummy.rotation.order = 'YXZ';
      _dummy.rotation.set(0, rig.yaw, rig.openAngle);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      gateInst.setMatrixAt(gi, _dummy.matrix);
    }
    gateInst.instanceMatrix.needsUpdate = true;

    return activeCount;
  }

  function dispose() {
    gateGeo.dispose();
    gateMat.dispose();
    bodyGeo.dispose();
    glassGeo.dispose();
    lampGeo.dispose();
    bodyMat.dispose();
    glassMat.dispose();
    lampMat.dispose();
    if (signAtlas) {
      signAtlas.geo.dispose();
      signAtlas.map.dispose();
      signAtlas.mat.dispose();
      scene.remove(signAtlas.mesh);
    }
    scene.remove(staticModel);
    scene.remove(gateInst);
    scene.remove(carBodyInst);
    scene.remove(carGlassInst);
    scene.remove(carLampInst);
  }

  // Initialize first frame
  update(0, { x: CLUSTER_CX, z: CLUSTER_CZ });
  return { update, dispose };
}
