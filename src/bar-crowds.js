import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { studentProfile } from './majors.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

// Nighttime packed bar crowds for Harry's Chocolate Shop (329 W State St)
// and Brothers Bar & Grill (306 W State St).
// - Active 19:30 -> 03:30 (completely hidden during daytime = +0 tris / +0 draw calls).
// - Distance-culled to < 125m from Chauncey bar strip center (433, 513)
//   (Engineering Fountain ~590m, Bell Tower ~560m, WALC ~540m = +0 tris / +0 draw calls).
// - Single shared InstancedMesh set (8 draw calls max when visible, 0 textures, 0 per-frame allocs).

export const BAR_DISTRICT_CENTER = { x: 433, z: 513 };
export const isBarNightHour = hour => hour >= 19.5 || hour < 3.5;

const nightTops = [
  '#1f2228', '#c6a256', '#7d2630', '#2b3d52', '#e4dfd6',
  '#3e5446', '#9a3b42', '#332d3b', '#c4864b', '#4d6073',
  '#23272e', '#d6c7a9', '#6b2c3b', '#2d4745', '#b84c3c',
];
const nightPants = ['#232833', '#2e3645', '#1d1f24', '#3f3834', '#2c3d4f'];
const nightSkins = ['#714833', '#8c5c42', '#c89b7b', '#dfbaa0', '#a47256', '#e6c5ad', '#623d2d', '#b88567'];
const nightHair = ['#1e1918', '#3c2a1e', '#6f4e32', '#c49b57', '#262124', '#523424', '#8b5a34'];
const drinkColors = ['#c9352b', '#e2b24b', '#d9d4c7', '#4a7a42', '#d6782a'];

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

function buildSpecs(world) {
  const people = [];
  const harrys = world.buildings.find(b => b.id === 116427236);
  const barsBlock = world.buildings.find(b => b.id === 116427249);
  const hy = harrys ? harrys.y : world.ground(401, 520);
  const by = barsBlock ? barsBlock.y : world.ground(452.75, 502.1);

  const addOut = (x, z, yaw, role, hasCup, idx, hasCig = false) => {
    const gy = world.ground(x, z) + 0.30;
    const smokes = role !== 'bouncer' && hasCig;
    people.push({
      x, y: gy, z, yaw, role,
      hasCup: smokes ? false : hasCup,
      hasCig: smokes,
      smokePeriod: 7.4 + ((idx * 13) % 7) * 0.45,
      smokeOffset: ((idx * 2.37) % 7.1),
      indoor: false,
      h: role === 'bouncer' ? 1.04 : 0.87 + ((idx * 7) % 9) * 0.017,
      phase: idx * 1.618,
      profile: studentProfile(240 + idx),
      top: role === 'bouncer' ? '#17191d' : nightTops[(idx * 5) % nightTops.length],
      pants: role === 'bouncer' ? '#15171b' : nightPants[(idx * 3) % nightPants.length],
      skin: nightSkins[(idx * 5 + Math.floor(idx / 4)) % nightSkins.length],
      hair: nightHair[(idx * 3 + 1) % nightHair.length],
      cup: drinkColors[idx % drinkColors.length],
    });
  };

  // Indoor window-bay patrons: positioned snugly in the recessed warm-lit window
  // glow alcove (d=0.14) behind the outer mullions (d=0.23) with compressed depth
  // so they read as lively packed bar silhouettes inside glowing windows without clipping!
  const addIn = (x, y, z, yaw, hasCup, idx) => {
    people.push({
      x, y, z, yaw, role: 'indoor', hasCup,
      indoor: true,
      h: 0.90 + ((idx * 5) % 7) * 0.018,
      phase: idx * 2.13,
      profile: studentProfile(320 + idx),
      // Warm-shadowed silhouette tones that read crisply against amber tavern glass
      top: ['#231a18', '#33221c', '#2a2220', '#442b20', '#1d1818'][idx % 5],
      pants: '#1a1514',
      skin: ['#5a3d2e', '#6f4c38', '#4d3326', '#7d5640'][idx % 4],
      hair: '#181413',
      cup: '#f2c15a',
    });
  };

  let id = 0;

  // =========================================================================
  // 1. HARRY'S CHOCOLATE SHOP (329 W State St, NW Corner (398.3, 520.4))
  // =========================================================================
  // Bouncer checking IDs right inside/outside the recessed NW corner door
  addOut(399.05, 520.95, -Math.PI * 0.72, 'bouncer', false, id++);

  // Iconic "Harry's Line" — paired queue snaking east from NW corner along State St sidewalk
  // (Sidewalk runs z ≈ 517.8..520.1, clear of State St curb z ≈ 516.6 and trees at 414.3, 517.8)
  const harrysLine = [
    [399.65, 519.65, -1.75], [400.35, 519.15, -1.52],
    [400.85, 519.75, -1.68], [401.55, 519.22, -1.48],
    [402.25, 519.82, -1.62], [402.95, 519.25, -1.55],
    [403.70, 519.85, -1.42], [404.45, 519.30, -1.72],
    [405.35, 519.90, -1.58], [406.15, 519.32, -1.48],
    [407.10, 519.92, -1.66], [407.95, 519.38, -1.50],
    [409.10, 519.85, -1.60], [410.05, 519.35, -1.45],
  ];
  const harrysLineSmokerSlots = new Set([1, 4, 7, 10, 12]);
  for (let li = 0; li < harrysLine.length; li++) {
    const [x, z, yaw] = harrysLine[li];
    const smokes = harrysLineSmokerSlots.has(li);
    addOut(x, z, yaw, 'queue', !smokes && id % 4 === 0, id++, smokes);
  }

  // Late-night cigarette smokers hanging out directly in front of Harry's facing W State St
  // (Sidewalk apron z = 518.1..519.8, clear of State St curb rail z ≈ 516.6 and tree at 414.3, 517.8)
  const harrysStateSmokers = [
    [402.55, 518.22, 0.28], [403.48, 518.18, -0.52],
    [407.35, 518.28, 0.34], [408.32, 518.22, -0.46],
    [411.15, 519.45, 2.72], [412.05, 518.82, -2.48],
  ];
  for (const [x, z, yaw] of harrysStateSmokers) {
    addOut(x, z, yaw, 'chat', false, id++, true);
  }

  // Spillover friends & corner cluster on Pierce St sidewalk (x ≈ 396.2..397.4, z ≈ 521.2..528.0)
  // Clear of Pierce St curb (x ≈ 392.5) and benches (x ≈ 394.7)
  const harrysPierceCluster = [
    [397.25, 521.45, 0.35], [396.55, 522.10, 0.85],
    [397.30, 522.85, -0.30], [396.60, 523.80, 0.55],
    [397.25, 524.75, -2.55], [396.50, 525.35, 1.15],
    [397.20, 526.80, -2.80], [396.45, 527.45, 0.90],
  ];
  const pierceSmokerSlots = new Set([1, 4, 6]);
  for (let pi = 0; pi < harrysPierceCluster.length; pi++) {
    const [x, z, yaw] = harrysPierceCluster[pi];
    const smokes = pierceSmokerSlots.has(pi);
    addOut(x, z, yaw, 'chat', !smokes && id % 2 === 0, id++, smokes);
  }

  // Harry's packed 1st-floor interior patrons visible right behind State St & Pierce St glowing windows
  // State St wall: front = (420, y, 521.15, PI - 0.0345) -> point(u,v,d) = [420 - u + .0345*d, y+v, 521.15 - .0345*u - d]
  const harrysFrontPt = (u, v, d) => [420 - u + 0.0345 * d, hy + v, 521.15 - 0.0345 * u - d];
  for (const [u, yawOff] of [[17.6, 0.25], [16.5, -0.45], [14.7, 0.40], [13.5, -0.35], [11.6, 0.15], [10.4, -0.50], [8.5, 0.30], [7.4, -0.25]]) {
    const [ix, iy, iz] = harrysFrontPt(u, 0.58, 0.14);
    addIn(ix, iy, iz, Math.PI + yawOff, true, id++);
  }
  // Pierce St 1st-floor 3-pane corner display window (side: x = 398.25 - d, z = 530.4 + u)
  for (const [u, yawOff] of [[-6.2, 0.30], [-5.2, -0.40], [-4.5, 0.20]]) {
    addIn(398.25 - 0.14, hy + 0.55, 530.4 + u, -Math.PI / 2 + yawOff, true, id++);
  }
  // Harry's iconic 2nd-floor bar windows facing Rawls Hall (Pierce St 7 windows!) + State St 2nd floor!
  for (const u of [-8.1, -5.8, -3.1, -1.2, 0.7, 2.6, 8.1]) {
    addIn(398.25 - 0.14, hy + 4.35, 530.4 + u - 0.22, -Math.PI / 2 + 0.38, true, id++);
    if (u !== 8.1) {
      addIn(398.25 - 0.14, hy + 4.35, 530.4 + u + 0.24, -Math.PI / 2 - 0.42, id % 2 === 0, id++);
    }
  }
  for (const u of [18, 15, 12, 9]) {
    const [ix, iy, iz] = harrysFrontPt(u, 4.55, 0.14);
    addIn(ix, iy, iz, Math.PI + ((id % 2) ? 0.32 : -0.32), true, id++);
  }

  // =========================================================================
  // 2. BROTHERS BAR & GRILL (306 W State St, 116427249 east half x ≈ 453.0..461.5)
  //    & WHERE ELSE? BAR (308 W State St, 116427249 west half x ≈ 444.0..452.5)
  //    Clear of the alleyway (x < 443.7), sidewalk tree (451.6, 506.0), and curb railing (z ≈ 506.8)!
  // =========================================================================
  const barPt = (u, v, d) => {
    const c = Math.cos(-0.0221), s = Math.sin(-0.0221);
    return [452.75 + c * u + s * d, by + v, 502.10 - s * u + c * d];
  };

  // --- Brothers Bar & Grill (east half of 116427249, double doors at u = +2.18 -> x ≈ 454.9) ---
  addOut(454.95, 503.65, 0.14, 'bouncer', false, id++);
  const brothersCrowd = [
    // Entry queue directly outside Brothers' double glass doors
    [454.15, 504.35, 0.42], [454.95, 504.75, 0.12],
    [453.85, 505.20, 0.52], [455.55, 505.05, -0.35],
    [454.55, 505.65, 0.28],
    // Bustling sidewalk groups outside Brothers' glowing 4-pane tavern window
    [456.45, 504.45, 1.35], [457.20, 504.30, -1.65],
    [456.85, 505.25, 0.15], [458.15, 504.95, -0.95],
    [458.85, 504.40, 1.85], [459.55, 504.85, -1.25],
    [458.95, 505.65, 0.25], [460.35, 504.55, -2.05],
    [460.95, 505.35, -0.65], [457.65, 505.75, -0.45],
  ];
  for (const [x, z, yaw] of brothersCrowd) {
    addOut(x, z, yaw, id % 3 === 0 ? 'queue' : 'chat', id % 2 === 1, id++);
  }
  // Brothers 1st-floor & 2nd-floor glowing window silhouettes (116427249 east half)
  for (const [u, yawOff] of [
    [1.80, 0.25], [2.55, -0.35],
    [4.45, 0.40], [5.35, -0.30], [6.25, 0.22], [7.15, -0.42],
  ]) {
    const [ix, iy, iz] = barPt(u, 0.62, 0.16);
    addIn(ix, iy, iz, yawOff, true, id++);
  }
  for (const [u, yawOff] of [[1.90, 0.28], [4.48, -0.32], [7.05, 0.26]]) {
    const [ix, iy, iz] = barPt(u, 4.45, 0.16);
    addIn(ix, iy, iz, yawOff, id % 2 === 0, id++);
  }

  // --- Where Else? Bar (west half of 116427249, central double doors at u = -4.48 -> x ≈ 448.3) ---
  addOut(448.30, 503.55, 0.08, 'bouncer', false, id++);
  const whereCrowd = [
    // Club queue & lively sidewalk groups clear of alleyway (x > 444.2) and tree (451.6, 506.0)
    [447.35, 504.25, 0.45], [448.20, 504.65, 0.08],
    [449.10, 504.35, -0.42], [447.70, 505.25, 0.35],
    [448.85, 505.35, -0.30], [446.25, 504.55, 0.95],
    [445.45, 504.95, 1.30], [446.55, 505.55, -0.65],
    [449.95, 504.45, -1.15],
  ];
  for (const [x, z, yaw] of whereCrowd) {
    addOut(x, z, yaw, id % 3 === 0 ? 'queue' : 'chat', id % 2 === 0, id++);
  }
  // Where Else 1st-floor & 2nd-floor club window silhouettes (116427249 west half)
  for (const [u, yawOff] of [
    [-7.35, 0.32], [-6.45, -0.35], [-4.85, 0.24], [-4.10, -0.28], [-2.15, 0.38],
  ]) {
    const [ix, iy, iz] = barPt(u, 0.62, 0.16);
    addIn(ix, iy, iz, yawOff, true, id++);
  }
  // Flanking 2nd-floor Where Else club silhouettes (center window u = -4.48 belongs to DJ HAY:EL)
  for (const [u, yawOff] of [[-7.20, 0.25], [-1.76, 0.28]]) {
    const [ix, iy, iz] = barPt(u, 4.35, 0.16);
    addIn(ix, iy, iz, yawOff, id % 2 === 0, id++);
  }

  return people;
}

export function createBarNightlife(scene, world) {
  const people = buildSpecs(world);
  const count = people.length;
  const outdoorIdx = [];
  const smokerIdx = [];
  for (let i = 0; i < count; i++) {
    if (!people[i].indoor) outdoorIdx.push(i);
    if (people[i].hasCig) smokerIdx.push(i);
  }
  const smokerSlot = new Int32Array(count).fill(-1);
  for (let s = 0; s < smokerIdx.length; s++) smokerSlot[smokerIdx[s]] = s;
  const group = new T.Group();
  group.name = "Harry's and Brothers nightlife crowd";
  group.visible = false;
  scene.add(group);

  const dummy = new T.Object3D();
  const tint = new T.Color();
  const emberIdle = new T.Color('#d14317');
  const emberGlow = new T.Color('#ffbe4f');
  const paint = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: '#ffffff' }));
  // Ultra-lean stylized silhouettes (~16k tris total across all patrons when active!)
  const shapes = {
    body: new T.CylinderGeometry(0.16, 0.175, 0.54, 6),
    head: new T.IcosahedronGeometry(0.13, 1),
    hair: new T.IcosahedronGeometry(1, 0),
    leg: new T.CylinderGeometry(0.072, 0.056, 0.86, 5),
    foot: new T.BoxGeometry(0.12, 0.078, 0.20),
    sleeve: new T.CylinderGeometry(0.054, 0.048, 0.34, 5),
    hand: new T.IcosahedronGeometry(0.052, 0),
    cup: new T.CylinderGeometry(0.044, 0.032, 0.095, 5),
  };
  const outdoorOnly = new Set(['leg', 'foot']);
  const paired = new Set(['leg', 'foot', 'sleeve', 'hand']);
  const meshes = Object.fromEntries(
    Object.entries(shapes).map(([key, geometry]) => {
      const baseCount = outdoorOnly.has(key) ? outdoorIdx.length : count;
      const mesh = new T.InstancedMesh(geometry, paint, baseCount * (paired.has(key) ? 2 : 1));
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);
      return [key, mesh];
    })
  );

  // Nighttime cigarette + glowing ember + rising smoke wisps (3 lean instanced draw calls, night-only < 125m)
  const puffsPerSmoker = 6;
  const cigGeo = makeCigaretteGeometry();
  const cigMat = new T.MeshLambertMaterial({ vertexColors: true });
  const cigMesh = new T.InstancedMesh(cigGeo, cigMat, smokerIdx.length);
  cigMesh.frustumCulled = false;
  cigMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(cigMesh);

  const emberGeo = new T.IcosahedronGeometry(0.0125, 0);
  const emberMat = new T.MeshBasicMaterial({ color: '#ffffff' });
  const emberMesh = new T.InstancedMesh(emberGeo, emberMat, smokerIdx.length);
  emberMesh.frustumCulled = false;
  emberMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (let s = 0; s < smokerIdx.length; s++) emberMesh.setColorAt(s, emberIdle);
  if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
  group.add(emberMesh);

  const smokeGeo = new T.IcosahedronGeometry(1, 0);
  const smokeMat = new T.MeshBasicMaterial({
    color: '#dce3e8',
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const smokeMesh = new T.InstancedMesh(smokeGeo, smokeMat, smokerIdx.length * puffsPerSmoker);
  smokeMesh.frustumCulled = false;
  smokeMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(smokeMesh);

  for (let i = 0; i < count; i++) {
    const p = people[i];
    for (const [key, mesh] of Object.entries(meshes)) {
      if (outdoorOnly.has(key)) continue;
      const col =
        key === 'cup' ? p.cup :
        key === 'head' || key === 'hand' ? p.skin :
        key === 'hair' ? p.hair :
        p.top;
      const mult = paired.has(key) ? 2 : 1;
      for (let j = 0; j < mult; j++) mesh.setColorAt(i * mult + j, tint.set(col));
    }
  }
  for (let k = 0; k < outdoorIdx.length; k++) {
    const p = people[outdoorIdx[k]];
    for (let j = 0; j < 2; j++) {
      meshes.leg.setColorAt(k * 2 + j, tint.set(p.pants));
      meshes.foot.setColorAt(k * 2 + j, tint.set('#2c2725'));
    }
  }
  for (const mesh of Object.values(meshes)) {
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function put(key, index, p, x, y, z, yaw, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const cy = Math.cos(yaw), sn = Math.sin(yaw), h = p.h;
    const zScale = p.indoor ? 0.52 : 1;
    dummy.position.set(p.x + h * (x * cy + z * zScale * sn), p.y + h * y, p.z + h * (-x * sn + z * zScale * cy));
    dummy.rotation.set(rx, yaw, rz);
    dummy.scale.set(h * sx, h * sy, h * sz * zScale);
    dummy.updateMatrix();
    meshes[key].setMatrixAt(index, dummy.matrix);
  }

  function animate(t) {
    let outCursor = 0;
    for (let i = 0; i < count; i++) {
      const p = people[i];
      const slow = t * 1.85 + p.phase;
      const fast = t * 3.7 + p.phase * 0.6;
      const isBouncer = p.role === 'bouncer';
      const sway = isBouncer ? Math.sin(slow * 0.6) * 0.025 : Math.sin(slow) * (p.indoor ? 0.055 : 0.048);
      const bob = isBouncer ? 0 : (0.5 + 0.5 * Math.sin(fast)) * (p.indoor ? 0.025 : 0.018);
      const yaw = p.yaw + Math.sin(slow * 0.55) * (isBouncer ? 0.16 : 0.22);
      const tilt = Math.sin(slow) * (isBouncer ? 0.03 : 0.06);

      put('body', i, p, sway, 1.13 + bob, 0, yaw, 0, tilt);
      put('head', i, p, sway * 0.85, 1.57 + bob, 0.018, yaw + Math.sin(slow * 0.9) * 0.16, 0.05 * Math.sin(fast), tilt * 0.5);
      put('hair', i, p, sway * 0.85, 1.65 + bob, -0.02, yaw + Math.sin(slow * 0.9) * 0.16, 0, tilt, 0.128, 0.074 + (i % 4) * 0.016, 0.125);

      const gTime = (t + p.phase * 1.3) % 7.4;
      const sip = p.hasCup ? T.MathUtils.smoothstep(gTime, 2.2, 2.8) * (1 - T.MathUtils.smoothstep(gTime, 3.6, 4.3)) : 0;
      const sSlot = smokerSlot[i];
      let cigLift = 0, cigDrag = 0, smokeCycle = 0;
      if (sSlot >= 0) {
        smokeCycle = (t + p.smokeOffset) % p.smokePeriod;
        cigLift = T.MathUtils.smoothstep(smokeCycle, 0.7, 1.35) * (1 - T.MathUtils.smoothstep(smokeCycle, 2.25, 2.95));
        cigDrag = T.MathUtils.smoothstep(smokeCycle, 1.25, 1.60) * (1 - T.MathUtils.smoothstep(smokeCycle, 2.00, 2.40));
      }
      const chatWave = isBouncer ? 0 : Math.sin(slow * 1.45 + i) * 0.18;

      const myOut = !p.indoor ? outCursor++ : -1;
      for (let j = 0; j < 2; j++) {
        const sgn = j === 0 ? -1 : 1;
        const lift = j === 1 ? (sSlot >= 0 ? cigLift : sip) : 0;
        const armFold = isBouncer ? 1 : 0;
        let hx, hy, hz;
        if (sSlot >= 0 && j === 1) {
          hx = sway + T.MathUtils.lerp(0.22 + 0.03 * Math.sin(slow + 1), 0.045, lift);
          hy = T.MathUtils.lerp(1.16 + 0.025 * Math.sin(slow * 0.9), 1.50, lift) + bob;
          hz = T.MathUtils.lerp(0.23, 0.19, lift);
        } else {
          hx = sway + T.MathUtils.lerp(
            armFold ? sgn * 0.14 : sgn * (0.24 + 0.05 * Math.sin(slow + j)),
            0.055,
            lift
          );
          hy = T.MathUtils.lerp(
            armFold ? 1.07 : 1.04 + chatWave * (j === 0 ? 0.22 : 0.16),
            1.49,
            lift
          ) + bob;
          hz = T.MathUtils.lerp(armFold ? 0.20 : 0.15 + Math.abs(chatWave) * 0.08, 0.17, lift);
        }
        if (myOut >= 0) {
          put('leg', myOut * 2 + j, p, sway * 0.3 + 0.10 * sgn, 0.49, 0, yaw, 0, -tilt * 0.35);
          put('foot', myOut * 2 + j, p, sway * 0.2 + 0.10 * sgn, 0.042, 0.02, yaw);
        }
        put('sleeve', i * 2 + j, p, (sway + sgn * 0.22 + hx) * 0.5, hy - 0.075, hz - 0.06, yaw, -0.36 - lift * 0.45, sgn * (0.36 * (1 - lift * 0.7)));
        put('hand', i * 2 + j, p, hx, hy, hz, yaw);
        if (j === 1) {
          const cupS = p.hasCup ? 1 : 0.0001;
          put('cup', i, p, hx + 0.012, hy + 0.042, hz + 0.036, yaw, -lift * 0.42, 0, cupS, cupS, cupS);
          if (sSlot >= 0) {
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

            // Glowing ember tip at local +0.120 along cigarette axis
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
            tint.lerpColors(emberIdle, emberGlow, cigDrag);
            emberMesh.setColorAt(sSlot, tint);

            // 3 continuous curling wisps off the glowing cigarette tip
            const basePuff = sSlot * puffsPerSmoker;
            for (let wp = 0; wp < 3; wp++) {
              const age = (t * 0.38 + wp * 0.333 + sSlot * 0.19) % 1;
              const fade = Math.sin(age * Math.PI);
              const r = (0.022 + age * 0.085) * (0.45 + 0.55 * fade);
              const dx = Math.sin(t * 1.3 + wp * 2.2 + sSlot) * (0.03 + age * 0.12) + age * 0.22;
              const dz = Math.cos(t * 1.1 + wp * 1.7 + sSlot) * (0.03 + age * 0.10) + age * 0.12;
              dummy.position.set(ex + dx, ey + 0.03 + age * 0.88, ez + dz);
              dummy.rotation.set(age * 1.3, t * 0.4 + wp, 0);
              dummy.scale.set(r, r * 1.18, r);
              dummy.updateMatrix();
              smokeMesh.setMatrixAt(basePuff + wp, dummy.matrix);
            }
            // 3 exhaled smoke plumes drifting forward & upward from mouth right after each drag
            const mouthX = p.x + h * (sway * 0.85 * cy + 0.16 * sn);
            const mouthY = p.y + h * (1.52 + bob);
            const mouthZ = p.z + h * (-sway * 0.85 * sn + 0.16 * cy);
            for (let ep = 0; ep < 3; ep++) {
              const dtEx = smokeCycle - (2.45 + ep * 0.26);
              if (dtEx > 0 && dtEx < 2.25) {
                const a = dtEx / 2.25;
                const env = Math.sin(a * Math.PI);
                const r = (0.040 + a * 0.145) * (0.35 + 0.65 * env);
                const fwd = 0.14 + a * 0.56;
                const drift = Math.sin(t * 1.4 + ep * 1.8 + sSlot) * 0.08 * a;
                dummy.position.set(
                  mouthX + sn * fwd + drift + a * 0.18,
                  mouthY + 0.05 + a * 0.86,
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
    cigMesh.instanceMatrix.needsUpdate = true;
    emberMesh.instanceMatrix.needsUpdate = true;
    if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
    smokeMesh.instanceMatrix.needsUpdate = true;
  }

  function update(hour, t, camera) {
    const nearBars = Math.hypot(camera.x - BAR_DISTRICT_CENTER.x, camera.z - BAR_DISTRICT_CENTER.z) < 125;
    const active = nearBars && isBarNightHour(hour);
    group.visible = active;
    if (active) animate(t);
    return active ? count : 0;
  }

  function nearby(player, range) {
    if (!group.visible) return null;
    let closest = null;
    for (const p of people) {
      if (p.indoor) continue;
      const d = player.distanceToSquared(p);
      if (d >= range) continue;
      closest = { profile: p.profile, position: p };
      range = d;
    }
    return closest;
  }

  function dispose() {
    for (const geo of Object.values(shapes)) geo.dispose();
    paint.dispose();
    cigGeo.dispose();
    cigMat.dispose();
    emberGeo.dispose();
    emberMat.dispose();
    smokeGeo.dispose();
    smokeMat.dispose();
  }

  return { group, people, update, nearby, dispose };
}
