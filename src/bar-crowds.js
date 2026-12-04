import * as T from 'three';
import { studentProfile } from './majors.js';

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

function buildSpecs(world) {
  const people = [];
  const harrys = world.buildings.find(b => b.id === 116427236);
  const target = world.buildings.find(b => b.id === -3001);
  const hy = harrys ? harrys.y : world.ground(401, 520);
  const by = target ? target.y : world.ground(466, 504);

  const addOut = (x, z, yaw, role, hasCup, idx) => {
    const gy = world.ground(x, z) + 0.30;
    people.push({
      x, y: gy, z, yaw, role, hasCup,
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
  for (const [x, z, yaw] of harrysLine) {
    addOut(x, z, yaw, 'queue', id % 4 === 0, id++);
  }

  // Spillover friends & corner cluster on Pierce St sidewalk (x ≈ 396.2..397.4, z ≈ 521.2..528.0)
  // Clear of Pierce St curb (x ≈ 392.5) and benches (x ≈ 394.7)
  const harrysPierceCluster = [
    [397.25, 521.45, 0.35], [396.55, 522.10, 0.85],
    [397.30, 522.85, -0.30], [396.60, 523.80, 0.55],
    [397.25, 524.75, -2.55], [396.50, 525.35, 1.15],
    [397.20, 526.80, -2.80], [396.45, 527.45, 0.90],
  ];
  for (const [x, z, yaw] of harrysPierceCluster) {
    addOut(x, z, yaw, 'chat', id % 2 === 0, id++);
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
  // 2. BROTHERS BAR & GRILL (306 W State St, x ≈ 463.2..470.5, z ≈ 503.5)
  //    Strictly east of Where Else Bar (x = 454.55..460.25) and north of
  //    State St brick cycle track (z = 508.7) & decorative curb railing!
  // =========================================================================
  // Bouncer stationed right outside Brothers' double glass entrance doors (left bay)
  addOut(464.55, 504.75, 0.18, 'bouncer', false, id++);

  // Packed nighttime sidewalk line & hanging-out crowd under Brothers' burgundy awning
  const brothersCrowd = [
    // Entry queue directly outside double doors
    [463.55, 505.25, 0.42], [464.25, 505.75, 0.12],
    [463.35, 506.20, 0.55], [464.90, 506.15, -0.38],
    [462.65, 505.60, 0.85], [462.45, 506.35, 0.72],
    // Bustling sidewalk groups right in front of Brothers' glowing 3-pane front window
    [465.85, 505.35, 1.35], [466.55, 505.20, -1.65],
    [466.20, 506.05, 0.15], [467.25, 505.85, -0.95],
    [467.85, 505.30, 1.85], [468.55, 505.65, -1.25],
    [467.95, 506.45, 0.25], [469.15, 505.45, -2.10],
    [469.75, 506.15, -0.65], [470.45, 505.75, -1.45],
    [465.25, 506.75, 0.48], [466.90, 506.75, -0.45],
    [468.65, 506.65, 0.90], [470.10, 506.75, -0.95],
  ];
  for (const [x, z, yaw] of brothersCrowd) {
    addOut(x, z, yaw, id % 3 === 0 ? 'queue' : 'chat', id % 2 === 1, id++);
  }

  // Packed interior patrons visible through Brothers' glowing 3-pane bar window, double doors & 2nd floor!
  // Target/Brothers south wall sits along z ≈ 503.4..503.8 (angled -.098 rad)
  const brothersFrontZ = x => 503.65 + (x - 468.0) * 0.098;
  // 1st-floor 3-pane window & double glass doors
  for (const [x, yawOff] of [
    [464.3, 0.25], [465.1, -0.35],
    [466.3, 0.40], [467.1, -0.30], [467.9, 0.20], [468.7, -0.45], [469.4, 0.35],
  ]) {
    addIn(x, by + 0.62, brothersFrontZ(x) + 0.16, yawOff, true, id++);
  }
  // 2nd-floor Brothers tall windows (x ≈ 464.0..469.2)
  for (const [x, yawOff] of [[464.2, 0.30], [465.3, -0.35], [467.6, 0.28], [468.7, -0.32]]) {
    addIn(x, by + 4.10, brothersFrontZ(x) + 0.16, yawOff, id % 2 === 0, id++);
  }

  return people;
}

export function createBarNightlife(scene, world) {
  const people = buildSpecs(world);
  const count = people.length;
  const outdoorIdx = [];
  for (let i = 0; i < count; i++) if (!people[i].indoor) outdoorIdx.push(i);
  const group = new T.Group();
  group.name = "Harry's and Brothers nightlife crowd";
  group.visible = false;
  scene.add(group);

  const dummy = new T.Object3D();
  const tint = new T.Color();
  const paint = new T.MeshLambertMaterial({ color: '#ffffff' });
  // Ultra-lean stylized silhouettes (~15k tris total across all 83 patrons when active!)
  const shapes = {
    body: new T.CylinderGeometry(0.16, 0.175, 0.54, 6),
    head: new T.IcosahedronGeometry(0.13, 1),
    hair: new T.IcosahedronGeometry(1, 0),
    leg: new T.CylinderGeometry(0.062, 0.054, 0.62, 5),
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
      const chatWave = isBouncer ? 0 : Math.sin(slow * 1.45 + i) * 0.18;

      const myOut = !p.indoor ? outCursor++ : -1;
      for (let j = 0; j < 2; j++) {
        const sgn = j === 0 ? -1 : 1;
        const lift = j === 1 ? sip : 0;
        const armFold = isBouncer ? 1 : 0;
        const hx = sway + T.MathUtils.lerp(
          armFold ? sgn * 0.14 : sgn * (0.24 + 0.05 * Math.sin(slow + j)),
          0.055,
          lift
        );
        const hy = T.MathUtils.lerp(
          armFold ? 1.07 : 1.04 + chatWave * (j === 0 ? 0.22 : 0.16),
          1.49,
          lift
        ) + bob;
        const hz = T.MathUtils.lerp(armFold ? 0.20 : 0.15 + Math.abs(chatWave) * 0.08, 0.17, lift);
        if (myOut >= 0) {
          put('leg', myOut * 2 + j, p, sway * 0.3 + 0.10 * sgn, 0.43, 0, yaw, 0, -tilt * 0.35);
          put('foot', myOut * 2 + j, p, sway * 0.2 + 0.10 * sgn, 0.068, 0.02, yaw);
        }
        put('sleeve', i * 2 + j, p, (sway + sgn * 0.22 + hx) * 0.5, hy - 0.075, hz - 0.06, yaw, -0.36 - lift * 0.45, sgn * (0.36 * (1 - lift * 0.7)));
        put('hand', i * 2 + j, p, hx, hy, hz, yaw);
        if (j === 1) {
          const cupS = p.hasCup ? 1 : 0.0001;
          put('cup', i, p, hx + 0.012, hy + 0.042, hz + 0.036, yaw, -lift * 0.42, 0, cupS, cupS, cupS);
        }
      }
    }
    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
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
  }

  return { group, people, update, nearby, dispose };
}
