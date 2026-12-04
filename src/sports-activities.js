import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { studentProfile } from './majors.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

// Afternoon-through-late-night Purdue campus recreation & intramural sports:
// - Tommy Johnston Neighborhood Park full-court pickup basketball (4v4)
// - Behind CoRec / TREC outdoor basketball courts #40 & #41 (4v4 & 3v3)
// - CoRec outdoor sand volleyball courts #50, #191, #192, #193 (3v3 & 2v2 rallies)
// - CoRec outdoor tennis courts #51, #186-#189 (doubles & singles w/ rackets & bouncing rallies)
// - Purdue IM Fields intramural soccer pitches (7v7 South & 5v5 North w/ goals, chalk lines & floodlights)
//
// Performance & stability:
// - Strictly GPU-instanced per venue cluster (distance-culled when >135m from Johnston / >295m from CoRec+IM)
// - 0 draw calls / 0 triangles / 0 CPU outside venue range or outside active hours (12:00 - 23:45)
// - Zero per-frame heap allocations; full dispose() cleanup.

export const isSportsActivityHour = (hour) => hour >= 12.0 && hour <= 23.75;

const SKIN_TONES = ['#6d4531', '#8d5d43', '#5c372a', '#a36e54', '#c79678', '#b58062', '#7a523c', '#d8ae91'];
const HAIR_TONES = ['#221c1c', '#3a2a20', '#5a412d', '#1c191a', '#7c5d3a', '#2c221e'];
const TEAM_A_JERSEYS = ['#cfb991', '#d9bf78', '#c6a764', '#e0cb8f']; // Purdue Old Gold / Gold pinnies
const TEAM_B_JERSEYS = ['#23272e', '#2d3440', '#383e48', '#1e2228']; // Purdue Black / Charcoal
const CASUAL_TOPS = ['#c95542', '#4c7b96', '#d9c58e', '#4c7a5b', '#e2e4e6', '#8d5b7a', '#cf8447', '#384659'];
const SHORTS_TONES = ['#262a31', '#383e47', '#1f2329', '#4a505a', '#2c3645'];
const SHOE_TONES = ['#e8eae6', '#2a2d32', '#cf4f3a', '#4a6b8a', '#d8c48a'];

function seeded(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Create enhanced character material with automatic rec-court floodlight illumination at night
function createAthleteMaterial(nightUniform) {
  const mat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: '#ffffff' }));
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'sports-athlete-floodlit-v1';
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uSportsFlood = nightUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSportNorm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSportNorm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSportsFlood;\nvarying vec3 vSportNorm;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uSportsFlood > 0.01) {
          float upCatch = 0.52 + 0.48 * clamp(vSportNorm.y * 0.5 + 0.5, 0.0, 1.0);
          totalEmissiveRadiance += (diffuseColor.rgb * 0.85 + vec3(0.03)) * vec3(0.96, 0.97, 1.0) * upCatch * uSportsFlood * 0.72;
        }
      `);
  };
  return mat;
}

// Low-poly static mesh batcher for IM soccer goals, chalk lines & rec floodlight poles
function makeStaticBatch() {
  const parts = [];
  function add(source, color) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    const cols = new Float32Array(n * 3);
    const c = new T.Color(color);
    for (let i = 0; i < n; i++) c.toArray(cols, i * 3);
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, yaw = 0, rx = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color);
  }
  function cyl(rt, rb, h, x, y, z, color, segs = 6, rx = 0, yaw = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color);
  }
  function finish(name, mat) {
    if (!parts.length) return null;
    const geo = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { add, box, cyl, finish };
}

function addTerrainStrip(batch, world, a, b, width, lift, color) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const segs = Math.max(1, Math.ceil(len / 5));
  const sx = (-dz / len) * width * 0.5;
  const sz = (dx / len) * width * 0.5;
  const verts = [];
  for (let i = 0; i < segs; i++) {
    const at = (k, s) => {
      const t = k / segs;
      const x = a[0] + dx * t + sx * s;
      const z = a[1] + dz * t + sz * s;
      return [x, world.ground(x, z) + lift, z];
    };
    const p00 = at(i, -1), p01 = at(i, 1), p11 = at(i + 1, 1), p10 = at(i + 1, -1);
    verts.push(...p00, ...p01, ...p11, ...p00, ...p11, ...p10);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  batch.add(geo, color);
}

// Add a 3D white intramural soccer goal frame + sloped net support + translucent net plane
function addSoccerGoal(batch, netParts, world, gx, gz, faceYaw, width = 6.8, height = 2.38, depth = 1.85) {
  const gy = world.ground(gx, gz) + 0.24;
  const c = Math.cos(faceYaw), s = Math.sin(faceYaw);
  const pt = (lx, ly, lz) => [gx + lx * c + lz * s, gy + ly, gz - lx * s + lz * c];
  const hw = width * 0.5;
  // Front posts & crossbar
  for (const side of [-hw, hw]) {
    const [px, py, pz] = pt(side, height * 0.5, 0);
    batch.cyl(0.065, 0.065, height, px, py, pz, '#f2f4f6', 6);
    // Back ground base rail & rear sloped stanchion
    const [bx, by, bz] = pt(side, 0.06, -depth * 0.5);
    batch.box(0.08, 0.08, depth, bx, by, bz, '#dfe4e8', faceYaw);
    const [rx, ry, rz] = pt(side, height * 0.5, -depth * 0.5);
    batch.box(0.06, 0.06, Math.hypot(height, depth), rx, ry, rz, '#dfe4e8', faceYaw, Math.atan2(height, depth));
  }
  const [cx, cy, cz] = pt(0, height, 0);
  batch.box(width + 0.14, 0.12, 0.12, cx, cy, cz, '#f2f4f6', faceYaw);
  const [bcx, bcy, bcz] = pt(0, 0.06, -depth);
  batch.box(width + 0.10, 0.08, 0.08, bcx, bcy, bcz, '#dfe4e8', faceYaw);
  // Translucent back & side net planes
  const backGeo = new T.PlaneGeometry(width, Math.hypot(height, depth))
    .rotateX(-Math.atan2(depth, height))
    .rotateY(faceYaw)
    .translate(...pt(0, height * 0.5, -depth * 0.5))
    .toNonIndexed();
  netParts.push(backGeo);
}

// Add a tall athletic floodlight tower + emissive LED lamp bar + soft ground glow pool
function addFloodlightPole(batch, lampParts, poolParts, world, x, z, aimX, aimZ, poleH = 12.5, poolRadius = 17.5, bankW = 2.1) {
  const y = world.ground(x, z) + 0.24;
  const yaw = Math.atan2(aimX - x, aimZ - z);
  batch.cyl(0.11, 0.18, poleH, x, y + poleH * 0.5, z, '#4c545c', 6);
  batch.box(bankW + 0.35, 0.20, 0.30, x, y + poleH + 0.06, z, '#3b4248', yaw);
  // Emissive LED bank angled slightly downward toward the court/field
  const fx = x + Math.sin(yaw) * 0.24;
  const fz = z + Math.cos(yaw) * 0.24;
  const lamp = new T.BoxGeometry(bankW, 0.44, 0.16)
    .rotateX(0.32)
    .rotateY(yaw)
    .translate(fx, y + poleH + 0.12, fz)
    .toNonIndexed();
  lampParts.push(lamp);

  // Soft additive ground illumination pool centered slightly out onto the playing surface
  const px = x + Math.sin(yaw) * Math.min(12.0, Math.hypot(aimX - x, aimZ - z) * 0.45);
  const pz = z + Math.cos(yaw) * Math.min(12.0, Math.hypot(aimX - x, aimZ - z) * 0.45);
  const py = world.ground(px, pz) + 0.345;
  const disc = new T.PlaneGeometry(poolRadius * 2, poolRadius * 2)
    .rotateX(-Math.PI * 0.5)
    .translate(px, py, pz);
  poolParts.push(disc);
}

function createFloodPoolTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(240, 245, 255, 0.42)');
  g.addColorStop(0.45, 'rgba(232, 240, 255, 0.22)');
  g.addColorStop(0.8, 'rgba(220, 232, 255, 0.06)');
  g.addColorStop(1.0, 'rgba(220, 232, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function createNetTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(242, 245, 248, 0.78)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 64; i += 8) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

// Build a self-contained GPU-instanced venue cluster (athletes + balls + optional rackets + static floodlights/goals)
function createVenueCluster(scene, world, config, athleteMat, ballMat, racketMat) {
  const group = new T.Group();
  group.name = config.name;
  scene.add(group);

  const athletes = config.athletes;
  const balls = config.balls;
  const racketHolders = athletes.filter((a) => a.hasRacket);
  const count = athletes.length;

  const shapes = {
    body: new T.CapsuleGeometry(0.185, 0.28, 3, 8),
    head: new T.SphereGeometry(0.132, 10, 8),
    hair: new T.IcosahedronGeometry(1, 1),
    leg: new T.CapsuleGeometry(0.068, 0.72, 2, 6),
    foot: new T.BoxGeometry(0.125, 0.081, 0.22),
    sleeve: new T.CapsuleGeometry(0.057, 0.25, 2, 6),
    hand: new T.SphereGeometry(0.057, 7, 5),
  };
  const paired = new Set(['leg', 'foot', 'sleeve', 'hand']);
  const boundSphere = new T.Sphere(
    new T.Vector3(config.cx, world.ground(config.cx, config.cz) + 3.0, config.cz),
    config.cullRadius ?? (config.radius * 0.72)
  );
  const meshes = Object.fromEntries(
    Object.entries(shapes).map(([key, geo]) => {
      const mesh = new T.InstancedMesh(geo, athleteMat, count * (paired.has(key) ? 2 : 1));
      mesh.boundingSphere = boundSphere.clone();
      mesh.frustumCulled = true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);
      return [key, mesh];
    })
  );

  // Colorize every athlete deterministically
  const tint = new T.Color();
  for (let i = 0; i < count; i++) {
    const a = athletes[i];
    const seed = a.seed;
    const skin = SKIN_TONES[seed % SKIN_TONES.length];
    const hair = HAIR_TONES[(seed * 3) % HAIR_TONES.length];
    const top = a.team === 0
      ? TEAM_A_JERSEYS[seed % TEAM_A_JERSEYS.length]
      : a.team === 1
        ? TEAM_B_JERSEYS[seed % TEAM_B_JERSEYS.length]
        : CASUAL_TOPS[seed % CASUAL_TOPS.length];
    const legCol = a.sport === 'volleyball'
      ? (seed % 2 === 0 ? skin : SHORTS_TONES[seed % SHORTS_TONES.length])
      : SHORTS_TONES[seed % SHORTS_TONES.length];
    const shoe = a.sport === 'volleyball' ? skin : SHOE_TONES[seed % SHOE_TONES.length];
    for (const [key, mesh] of Object.entries(meshes)) {
      const col = key === 'head' || key === 'hand'
        ? skin
        : key === 'hair'
          ? hair
          : key === 'leg'
            ? legCol
            : key === 'foot'
              ? shoe
              : key === 'sleeve'
                ? (a.sport === 'basketball' || a.sport === 'volleyball' ? skin : top)
                : top;
      const mult = paired.has(key) ? 2 : 1;
      for (let j = 0; j < mult; j++) mesh.setColorAt(i * mult + j, tint.set(col));
    }
  }
  for (const mesh of Object.values(meshes)) {
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // Animated sports balls (InstancedMesh)
  const ballGeo = new T.SphereGeometry(1, 10, 8);
  const ballMesh = new T.InstancedMesh(ballGeo, ballMat, Math.max(1, balls.length));
  ballMesh.boundingSphere = boundSphere.clone();
  ballMesh.frustumCulled = true;
  ballMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < balls.length; i++) {
    ballMesh.setColorAt(i, tint.set(balls[i].color));
  }
  if (ballMesh.instanceColor) ballMesh.instanceColor.needsUpdate = true;
  group.add(ballMesh);

  // Stylized tennis rackets (single merged handle + oval hoop geometry)
  let racketMesh = null;
  let racketGeo = null;
  if (racketHolders.length) {
    const handle = new T.CylinderGeometry(0.018, 0.022, 0.28, 6).translate(0, 0.14, 0).toNonIndexed();
    const hoop = new T.TorusGeometry(0.145, 0.016, 6, 14).scale(0.82, 1.16, 1).translate(0, 0.44, 0).toNonIndexed();
    racketGeo = mergeGeometries([handle, hoop]);
    handle.dispose();
    hoop.dispose();
    racketMesh = new T.InstancedMesh(racketGeo, racketMat, racketHolders.length);
    racketMesh.boundingSphere = boundSphere.clone();
    racketMesh.frustumCulled = true;
    racketMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(racketMesh);
  }

  // Shared reusable scratch transforms (zero per-frame allocations)
  const dummy = new T.Object3D();
  const pose = { x: 0, y: 0, z: 0, yaw: 0, jump: 0, runPhase: 0, stride: 0, armL: 0, armR: 0, raiseL: 0, raiseR: 0, swingR: 0, lean: 0 };

  function putPart(key, idx, px, py, pz, h, lx, ly, lz, yaw, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const cy = Math.cos(yaw), sn = Math.sin(yaw);
    dummy.position.set(px + h * (lx * cy + lz * sn), py + h * ly, pz + h * (-lx * sn + lz * cy));
    dummy.rotation.set(rx, yaw, rz);
    dummy.scale.set(h * sx, h * sy, h * sz);
    dummy.updateMatrix();
    meshes[key].setMatrixAt(idx, dummy.matrix);
  }

  function update(t) {
    // 1. Update each sport's choreography & ball trajectories
    for (let i = 0; i < config.games.length; i++) {
      config.games[i].update(t, world);
    }

    // 2. Write every athlete's pose into the instanced body-part meshes
    let rIdx = 0;
    for (let i = 0; i < count; i++) {
      const a = athletes[i];
      a.evalPose(t, pose, world);
      const px = pose.x, py = pose.y + pose.jump, pz = pose.z;
      const yaw = pose.yaw, h = a.h;
      a.livePos.set(px, py, pz);

      const stride = pose.stride;
      const rp = pose.runPhase;
      const bob = Math.abs(Math.sin(rp)) * 0.055 * stride;

      putPart('body', i, px, py, pz, h, 0, 1.13 + bob, 0, yaw, pose.lean, 0);
      putPart('head', i, px, py, pz, h, 0, 1.57 + bob, 0.018, yaw, pose.lean * 0.5, 0);
      putPart('hair', i, px, py, pz, h, 0, 1.65 + bob, -0.02, yaw, 0, 0, 0.125, 0.078 + (a.seed % 3) * 0.016, 0.122);

      for (let j = 0; j < 2; j++) {
        const sgn = j === 0 ? -1 : 1;
        const lp = rp + j * Math.PI;
        const step = Math.sin(lp) * 0.28 * stride;
        const lift = Math.max(0, Math.cos(lp)) * 0.16 * stride + (pose.jump > 0.06 ? 0.06 : 0);
        putPart('leg', i * 2 + j, px, py, pz, h, 0.105 * sgn, 0.49 + lift * 0.45, step * 0.55, yaw, -step * 1.15, 0);
        putPart('foot', i * 2 + j, px, py, pz, h, 0.105 * sgn, 0.071 + lift, step * 1.12, yaw, -step * 0.45, 0);

        const armRaise = j === 0 ? pose.raiseL : pose.raiseR;
        const armSwing = (j === 0 ? pose.armL : pose.armR) - step * 1.05;
        const rSwing = j === 1 ? pose.swingR : 0;
        const sx0 = sgn * 0.22;
        const sy0 = 1.26 + bob;
        const hx = sx0 + sgn * (0.04 - armRaise * 0.05) + rSwing * 0.14;
        const hy = 0.94 + bob + armRaise * 0.62 + Math.abs(armSwing) * 0.06;
        const hz = 0.08 + armSwing * 0.18 + armRaise * 0.18 + Math.abs(rSwing) * 0.16;
        const dxA = hx - sx0, dyA = hy - sy0, dzA = hz;
        const pitchA = Math.atan2(dzA, -dyA);
        const rollA = Math.atan2(dxA, Math.hypot(dyA, dzA));
        putPart('sleeve', i * 2 + j, px, py, pz, h, (sx0 + hx) * 0.5, (sy0 + hy) * 0.5, hz * 0.5, yaw, pitchA, rollA);
        putPart('hand', i * 2 + j, px, py, pz, h, hx, hy, hz, yaw);

        if (j === 1 && a.hasRacket && racketMesh) {
          const cy = Math.cos(yaw), sn = Math.sin(yaw);
          dummy.position.set(px + h * (hx * cy + hz * sn), py + h * hy, pz + h * (-hx * sn + hz * cy));
          dummy.rotation.set(0.55 - armRaise * 0.7 + rSwing * 0.85, yaw + rSwing * 1.25, -0.25 + rSwing * 0.45);
          dummy.scale.setScalar(h);
          dummy.updateMatrix();
          racketMesh.setMatrixAt(rIdx++, dummy.matrix);
        }
      }
    }

    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
    if (racketMesh) racketMesh.instanceMatrix.needsUpdate = true;

    // 3. Write every animated ball position
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(t * 4.5 + i, t * 3.1, 0);
      dummy.scale.setScalar(b.radius);
      dummy.updateMatrix();
      ballMesh.setMatrixAt(i, dummy.matrix);
    }
    ballMesh.instanceMatrix.needsUpdate = true;
  }

  function nearby(player, range) {
    if (!group.visible) return null;
    let closest = null;
    for (let i = 0; i < athletes.length; i++) {
      const a = athletes[i];
      const d2 = player.distanceToSquared(a.livePos);
      if (d2 >= range) continue;
      range = d2;
      closest = { profile: a.profile, position: a.livePos };
    }
    return closest;
  }

  function dispose() {
    for (const geo of Object.values(shapes)) geo.dispose();
    ballGeo.dispose();
    if (racketGeo) racketGeo.dispose();
  }

  return { group, cx: config.cx, cz: config.cz, radius: config.radius, count, update, nearby, dispose };
}

// ============================================================================
// GAME CHOREOGRAPHY BUILDERS (BASKETBALL, VOLLEYBALL, TENNIS, IM SOCCER)
// ============================================================================

function addBasketballGame(bucket, cfg) {
  const { cx, cz, halfLen, halfWid, rimOffset, rimHeight, playersPerTeam, seedBase } = cfg;
  const ball = { x: cx, y: 1, z: cz, radius: 0.135, color: '#e06420' };
  bucket.balls.push(ball);

  // Shared live state updated once per frame before athlete poses evaluate
  const state = {
    dir: 1,            // +1 attacking East hoop, -1 attacking West hoop
    cycle: 0,          // 0..1 within a 6.4s possession
    handlerTeam: 0,
    shootX: cx,
    shootZ: cz,
    shooting: false,
    reboundY: 0,
  };

  const game = {
    update(t, world) {
      const dur = 6.4;
      const raw = (t + seedBase * 1.37) / dur;
      const poss = Math.floor(raw);
      const u = raw - poss;
      const dir = poss % 2 === 0 ? 1 : -1;
      state.dir = dir;
      state.cycle = u;
      state.handlerTeam = poss % 2;

      const hoopX = cx + dir * rimOffset;
      const hoopZ = cz;
      const hoopGround = world.ground(hoopX, hoopZ) + 0.30;
      const rimY = hoopGround + rimHeight;

      // Dribble & drive across court (u: 0.0 -> 0.56), pull-up jump shot (0.56 -> 0.80), swish & rebound (0.80 -> 1.0)
      const driveStart = cx - dir * (halfLen * 0.52);
      const shootX = cx + dir * (halfLen * 0.42);
      const shootZ = cz + Math.sin(poss * 2.1 + seedBase) * (halfWid * 0.34);
      state.shootX = shootX;
      state.shootZ = shootZ;
      state.shooting = u >= 0.52 && u <= 0.64;

      if (u < 0.56) {
        const f = u / 0.56;
        const bx = T.MathUtils.lerp(driveStart, shootX, f) + dir * 0.42;
        const bz = T.MathUtils.lerp(cz + Math.cos(poss * 1.7) * 2.2, shootZ, f) + 0.25;
        const gy = world.ground(bx, bz) + 0.30;
        const bounce = Math.abs(Math.sin(t * 7.8 + seedBase));
        ball.x = bx;
        ball.z = bz;
        ball.y = gy + 0.14 + bounce * 0.96;
      } else if (u < 0.82) {
        // High parabolic arc cleanly into the basketball rim!
        const f = (u - 0.56) / 0.26;
        const startY = world.ground(shootX, shootZ) + 0.30 + 2.25;
        ball.x = T.MathUtils.lerp(shootX, hoopX, f);
        ball.z = T.MathUtils.lerp(shootZ, hoopZ, f);
        const arcPeak = Math.max(startY, rimY) + 1.55;
        const linY = T.MathUtils.lerp(startY, rimY + 0.12, f);
        ball.y = linY + 4 * f * (1 - f) * (arcPeak - (startY + rimY) * 0.5);
      } else {
        // Drops through the net & bounces once to the rebounder
        const f = (u - 0.82) / 0.18;
        const dropX = hoopX - dir * (0.4 + f * 2.2);
        const dropZ = hoopZ + Math.sin(poss * 1.3) * 1.1 * f;
        const gy = world.ground(dropX, dropZ) + 0.30;
        ball.x = dropX;
        ball.z = dropZ;
        ball.y = f < 0.45
          ? T.MathUtils.lerp(rimY, gy + 0.14, f / 0.45)
          : gy + 0.14 + Math.sin(((f - 0.45) / 0.55) * Math.PI) * 1.15;
      }
    },
  };
  bucket.games.push(game);

  const total = playersPerTeam * 2;
  for (let p = 0; p < total; p++) {
    const team = p < playersPerTeam ? 0 : 1;
    const slot = p % playersPerTeam;
    const seed = seedBase * 19 + p * 7 + 3;
    const laneSign = slot === 0 ? 0 : (slot % 2 === 1 ? -1 : 1);
    const depthSlot = Math.floor((slot + 1) / 2);

    bucket.athletes.push({
      sport: 'basketball',
      team,
      seed,
      hasRacket: false,
      h: 0.90 + (seed % 5) * 0.032,
      profile: studentProfile(410 + seed),
      livePos: new T.Vector3(cx, 0, cz),
      evalPose(t, pose, world) {
        const dir = state.dir;
        const u = state.cycle;
        const isOffense = team === state.handlerTeam;
        const isHandler = isOffense && slot === 0;
        const isPrimaryDef = !isOffense && slot === 0;
        let px, pz, yaw, jump = 0, stride = 0.8, raiseL = 0, raiseR = 0;

        if (isHandler) {
          const f = Math.min(1, u / 0.56);
          const driveStart = cx - dir * (halfLen * 0.52);
          px = T.MathUtils.lerp(driveStart, state.shootX, f);
          pz = T.MathUtils.lerp(cz + Math.cos(Math.floor((t + seedBase * 1.37) / 6.4) * 1.7) * 2.2, state.shootZ, f);
          yaw = Math.atan2(cx + dir * rimOffset - px, cz - pz);
          stride = u < 0.55 ? 0.92 : 0.12;
          if (state.shooting) {
            const sf = (u - 0.52) / 0.12;
            jump = Math.sin(sf * Math.PI) * 0.58;
            raiseL = 0.85;
            raiseR = 0.98;
          } else if (u < 0.55) {
            raiseR = 0.25 + 0.18 * Math.sin(t * 7.8 + seedBase);
          }
        } else if (isPrimaryDef) {
          const f = Math.min(1, u / 0.56);
          const driveStart = cx - dir * (halfLen * 0.36);
          px = T.MathUtils.lerp(driveStart, state.shootX + dir * 1.55, f);
          pz = T.MathUtils.lerp(cz, state.shootZ + 0.3, f);
          yaw = Math.atan2(state.shootX - px, state.shootZ - pz);
          stride = u < 0.55 ? 0.72 : 0.15;
          if (u >= 0.54 && u <= 0.68) {
            jump = Math.sin(((u - 0.54) / 0.14) * Math.PI) * 0.45;
            raiseL = 0.95;
            raiseR = 0.95;
          } else {
            raiseL = 0.40;
            raiseR = 0.40;
          }
        } else {
          // Off-ball cutters, wing shooters & rebounders flowing smoothly up and down court
          const f = T.MathUtils.smoothstep(u, 0.0, 0.72);
          const startX = cx - dir * (halfLen * 0.35 - depthSlot * 2.4);
          const targetX = cx + dir * (halfLen * (isOffense ? 0.58 : 0.68) - depthSlot * 2.3);
          px = T.MathUtils.lerp(startX, targetX, f) + Math.sin(t * 1.5 + seed) * 1.25;
          pz = cz + laneSign * (halfWid * 0.52) + Math.cos(t * 1.3 + seed * 0.7) * 1.65;
          pz = T.MathUtils.clamp(pz, cz - halfWid + 1.1, cz + halfWid - 1.1);
          px = T.MathUtils.clamp(px, cx - halfLen + 1.5, cx + halfLen - 1.5);
          yaw = Math.atan2(ball.x - px, ball.z - pz);
          stride = u < 0.75 ? 0.78 : 0.22;
          if (u > 0.78 && depthSlot === 1) {
            // Rebound jump under the rim
            jump = Math.max(0, Math.sin(((u - 0.78) / 0.22) * Math.PI)) * 0.48;
            raiseL = 0.9;
            raiseR = 0.9;
          } else if (!isOffense) {
            raiseL = 0.32;
            raiseR = 0.32;
          }
        }

        pose.x = px;
        pose.z = pz;
        pose.y = world.ground(px, pz) + 0.30;
        pose.yaw = yaw;
        pose.jump = jump;
        pose.runPhase = t * 8.2 + seed;
        pose.stride = stride;
        pose.armL = Math.sin(t * 4.5 + seed) * 0.25;
        pose.armR = Math.cos(t * 4.5 + seed) * 0.25;
        pose.raiseL = raiseL;
        pose.raiseR = raiseR;
        pose.swingR = 0;
        pose.lean = stride * 0.11;
      },
    });
  }
}

function addVolleyballGame(bucket, cfg) {
  const { cx, cz, halfW, halfL, playersPerTeam, seedBase } = cfg;
  const ball = { x: cx, y: 2.0, z: cz, radius: 0.115, color: '#f4efe0' };
  bucket.balls.push(ball);

  const state = {
    side: 1, // +1 South side (z > cz), -1 North side (z < cz)
    phase: 0,
    spikerSlot: 0,
    spikeTime: false,
    digTime: false,
    setTime: false,
  };

  // Precomputed rally anchor slots on North (-1) and South (+1) halves
  const sideSlots = playersPerTeam === 3
    ? [[-2.0, 5.2], [2.1, 5.0], [0.0, 2.0]]
    : [[-1.8, 4.6], [1.9, 2.4]];

  const game = {
    update(t, world) {
      const rallyDur = 2.9;
      const raw = (t + seedBase * 0.91) / rallyDur;
      const turn = Math.floor(raw);
      const u = raw - turn;
      const side = turn % 2 === 0 ? 1 : -1; // side currently crossing the ball over the net
      const recv = -side;
      state.side = side;
      state.phase = u;
      state.spikerSlot = turn % playersPerTeam;
      state.digTime = u < 0.28;
      state.setTime = u >= 0.28 && u < 0.56;
      state.spikeTime = u >= 0.56 && u < 0.72;

      const digPt = sideSlots[0];
      const setPt = sideSlots[playersPerTeam - 1];
      const spkPt = sideSlots[state.spikerSlot];
      const dstPt = sideSlots[(turn + 1) % playersPerTeam];

      const pDigX = cx + digPt[0] * side, pDigZ = cz + digPt[1] * side;
      const pSetX = cx + setPt[0] * side, pSetZ = cz + setPt[1] * side;
      const pSpkX = cx + spkPt[0] * side, pSpkZ = cz + Math.min(2.1, spkPt[1]) * side;
      const pDstX = cx + dstPt[0] * recv, pDstZ = cz + dstPt[1] * recv;

      let bx, bz, bh;
      if (u < 0.30) {
        // Bump / dig up to setter
        const f = u / 0.30;
        bx = T.MathUtils.lerp(pDigX, pSetX, f);
        bz = T.MathUtils.lerp(pDigZ, pSetZ, f);
        bh = 1.15 + 4 * f * (1 - f) * 2.55;
      } else if (u < 0.60) {
        // High set toward net spiker
        const f = (u - 0.30) / 0.30;
        bx = T.MathUtils.lerp(pSetX, pSpkX, f);
        bz = T.MathUtils.lerp(pSetZ, pSpkZ, f);
        bh = T.MathUtils.lerp(2.1, 2.85, f) + 4 * f * (1 - f) * 1.45;
      } else {
        // Spike cleanly OVER the 2.42m volleyball net to the opposing court!
        const f = (u - 0.60) / 0.40;
        bx = T.MathUtils.lerp(pSpkX, pDstX, f);
        bz = T.MathUtils.lerp(pSpkZ, pDstZ, f);
        bh = T.MathUtils.lerp(2.85, 1.15, f) + 4 * f * (1 - f) * 1.55;
      }
      ball.x = bx;
      ball.z = bz;
      ball.y = world.ground(bx, bz) + 0.30 + bh;
    },
  };
  bucket.games.push(game);

  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const mySide = sideIdx === 0 ? 1 : -1;
    for (let slot = 0; slot < playersPerTeam; slot++) {
      const seed = seedBase * 23 + sideIdx * 11 + slot * 5 + 1;
      const base = sideSlots[slot];
      bucket.athletes.push({
        sport: 'volleyball',
        team: 2, // casual beach/rec athletic wear
        seed,
        hasRacket: false,
        h: 0.86 + (seed % 5) * 0.032,
        profile: studentProfile(540 + seed),
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          const active = state.side === mySide;
          const isSpiker = active && slot === state.spikerSlot;
          const isBlocker = !active && slot === playersPerTeam - 1;
          const swayX = Math.sin(t * 2.2 + seed) * 0.85;
          const swayZ = Math.cos(t * 1.9 + seed) * 0.55;
          let px = cx + base[0] * mySide + swayX;
          let pz = cz + base[1] * mySide + swayZ;
          px = T.MathUtils.clamp(px, cx - halfW + 0.8, cx + halfW - 0.8);
          pz = mySide > 0
            ? T.MathUtils.clamp(pz, cz + 1.1, cz + halfL - 0.9)
            : T.MathUtils.clamp(pz, cz - halfL + 0.9, cz - 1.1);

          let jump = 0, raiseL = 0.20, raiseR = 0.20, stride = 0.35;
          if (isSpiker && state.phase >= 0.48 && state.phase <= 0.72) {
            const f = (state.phase - 0.48) / 0.24;
            pz = T.MathUtils.lerp(pz, cz + mySide * 1.45, Math.sin(f * Math.PI));
            jump = Math.sin(f * Math.PI) * 0.68;
            raiseL = 0.65;
            raiseR = 1.0;
            stride = 0.65;
          } else if (isBlocker && state.phase >= 0.54 && state.phase <= 0.74) {
            const f = (state.phase - 0.54) / 0.20;
            pz = cz + mySide * 1.15;
            jump = Math.sin(f * Math.PI) * 0.58;
            raiseL = 1.0;
            raiseR = 1.0;
          } else if (active && state.setTime && slot === playersPerTeam - 1) {
            raiseL = 0.92;
            raiseR = 0.92;
          } else if (active && state.digTime && slot === 0) {
            raiseL = 0.35;
            raiseR = 0.35;
          }

          pose.x = px;
          pose.z = pz;
          pose.y = world.ground(px, pz) + 0.30;
          pose.yaw = Math.atan2(ball.x - px, ball.z - pz);
          pose.jump = jump;
          pose.runPhase = t * 7.0 + seed;
          pose.stride = stride;
          pose.armL = 0.15;
          pose.armR = 0.15;
          pose.raiseL = raiseL;
          pose.raiseR = raiseR;
          pose.swingR = 0;
          pose.lean = 0.12;
        },
      });
    }
  }
}

function addTennisGame(bucket, cfg) {
  const { cx, cz, doubles, seedBase } = cfg;
  const ball = { x: cx, y: 1.0, z: cz, radius: 0.072, color: '#d8f232' };
  bucket.balls.push(ball);

  const state = {
    side: 1,     // +1 South striking toward North, -1 North striking toward South
    u: 0,
    srcX: cx,
    dstX: cx,
    srcZ: cz + 9.4,
    dstZ: cz - 9.4,
    hitterSlot: 0,
    recvSlot: 0,
  };

  const game = {
    update(t, world) {
      const shotDur = 1.65;
      const raw = (t + seedBase * 1.13) / shotDur;
      const shot = Math.floor(raw);
      const u = raw - shot;
      const side = shot % 2 === 0 ? 1 : -1;
      state.side = side;
      state.u = u;

      const xFrom = cx + Math.sin(shot * 2.3 + seedBase) * 3.1;
      const xTo = cx + Math.sin((shot + 1) * 2.3 + seedBase) * 3.1;
      const zFrom = cz + side * 9.3;
      const zTo = cz - side * 9.3;
      state.srcX = xFrom;
      state.dstX = xTo;
      state.srcZ = zFrom;
      state.dstZ = zTo;
      state.hitterSlot = doubles ? (xFrom < cx ? 0 : 1) : 0;
      state.recvSlot = doubles ? (xTo < cx ? 0 : 1) : 0;

      // Two-segment realistic tennis trajectory: clears 1.0m net -> bounces on court at f=0.72 -> rises to strike zone!
      const bx = T.MathUtils.lerp(xFrom, xTo, u);
      const bz = T.MathUtils.lerp(zFrom, zTo, u);
      let bh;
      if (u < 0.72) {
        const f = u / 0.72;
        bh = T.MathUtils.lerp(1.05, 0.08, f) + 4 * f * (1 - f) * 1.38;
      } else {
        const f = (u - 0.72) / 0.28;
        bh = 0.08 + Math.sin(f * Math.PI * 0.62) * 1.08;
      }
      ball.x = bx;
      ball.z = bz;
      ball.y = world.ground(bx, bz) + 0.30 + bh;
    },
  };
  bucket.games.push(game);

  const perSide = doubles ? 2 : 1;
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const mySide = sideIdx === 0 ? 1 : -1;
    for (let slot = 0; slot < perSide; slot++) {
      const seed = seedBase * 29 + sideIdx * 13 + slot * 7 + 2;
      const isNetPartner = doubles && slot === 1;
      bucket.athletes.push({
        sport: 'tennis',
        team: 2,
        seed,
        hasRacket: true,
        h: 0.87 + (seed % 5) * 0.03,
        profile: studentProfile(680 + seed),
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          const isHitter = state.side === mySide && (!doubles || slot === 0);
          const isReceiver = state.side === -mySide && (!doubles || slot === 0);
          let px, pz, swingR = 0, stride = 0.25, raiseR = 0.25;

          if (isNetPartner) {
            px = cx + (mySide > 0 ? 2.1 : -2.1) + Math.sin(t * 2.4 + seed) * 0.75;
            pz = cz + mySide * 4.2 + Math.cos(t * 1.8 + seed) * 0.45;
            stride = 0.20;
          } else if (isHitter) {
            px = T.MathUtils.lerp(state.srcX, cx, T.MathUtils.smoothstep(state.u, 0.20, 0.90));
            pz = cz + mySide * 9.5;
            swingR = state.u < 0.28 ? Math.sin((state.u / 0.28) * Math.PI) * 1.35 : 0;
            raiseR = 0.32 + Math.abs(swingR) * 0.25;
            stride = state.u > 0.22 && state.u < 0.85 ? 0.55 : 0.15;
          } else if (isReceiver) {
            px = T.MathUtils.lerp(cx, state.dstX, T.MathUtils.smoothstep(state.u, 0.10, 0.92));
            pz = cz + mySide * 9.5;
            swingR = state.u > 0.82 ? -((state.u - 0.82) / 0.18) * 0.9 : 0;
            raiseR = 0.30;
            stride = state.u > 0.12 && state.u < 0.88 ? 0.72 : 0.18;
          } else {
            px = cx + Math.sin(t * 1.8 + seed) * 1.8;
            pz = cz + mySide * 9.4;
          }

          pose.x = px;
          pose.z = pz;
          pose.y = world.ground(px, pz) + 0.30;
          pose.yaw = mySide > 0 ? Math.PI : 0; // face across the tennis net
          pose.jump = 0;
          pose.runPhase = t * 8.4 + seed;
          pose.stride = stride;
          pose.armL = 0.12;
          pose.armR = 0.28;
          pose.raiseL = 0.18;
          pose.raiseR = raiseR;
          pose.swingR = swingR;
          pose.lean = 0.14;
        },
      });
    }
  }
}

function addSoccerGame(bucket, cfg) {
  const { cx, cz, halfLen, halfWid, alongX, playersPerTeam, seedBase } = cfg;
  const ball = { x: cx, y: 0.4, z: cz, radius: 0.13, color: '#f3f5f6' };
  bucket.balls.push(ball);

  // Axis U = goal-to-goal length, Axis V = sideline width
  const ux = alongX ? 1 : 0, uz = alongX ? 0 : 1;
  const vx = alongX ? 0 : 1, vz = alongX ? 1 : 0;

  // Dynamic ball coordinates in local (u, v) pitch space
  const state = { bu: 0, bv: 0, dir: 1, shotFlash: 0 };

  const game = {
    update(t, world) {
      const passDur = 2.6;
      const raw = (t + seedBase * 1.51) / passDur;
      const idx = Math.floor(raw);
      const f = raw - idx;
      // Smoothly cycle ball up & down the pitch with periodic shots toward each goal!
      const uAt = (k) => {
        const phase = k % 6;
        if (phase === 0) return -halfLen * 0.55;
        if (phase === 1) return -halfLen * 0.12;
        if (phase === 2) return halfLen * 0.45;
        if (phase === 3) return halfLen * 0.88; // shot on goal!
        if (phase === 4) return halfLen * 0.18;
        return -halfLen * 0.84;                 // counter-attack shot!
      };
      const vAt = (k) => Math.sin(k * 2.17 + seedBase) * (halfWid * 0.58);
      const u0 = uAt(idx), u1 = uAt(idx + 1);
      const v0 = vAt(idx), v1 = vAt(idx + 1);
      const ease = f < 0.82 ? f / 0.82 : 1;
      const bu = T.MathUtils.lerp(u0, u1, ease);
      const bv = T.MathUtils.lerp(v0, v1, ease);
      state.bu = bu;
      state.bv = bv;
      state.dir = u1 >= u0 ? 1 : -1;
      state.shotFlash = (idx % 6 === 2 || idx % 6 === 4) && f < 0.65 ? 1 : 0;

      const wx = cx + bu * ux + bv * vx;
      const wz = cz + bu * uz + bv * vz;
      const arcH = Math.hypot(u1 - u0, v1 - v0) > 18 ? 2.4 : 0.55;
      const bh = 0.13 + (ease < 1 ? 4 * ease * (1 - ease) * arcH : 0);
      ball.x = wx;
      ball.z = wz;
      ball.y = world.ground(wx, wz) + 0.30 + bh;
    },
  };
  bucket.games.push(game);

  for (let team = 0; team < 2; team++) {
    const teamSign = team === 0 ? -1 : 1; // Team 0 defends -U, attacks +U
    for (let slot = 0; slot < playersPerTeam; slot++) {
      const seed = seedBase * 31 + team * 17 + slot * 9 + 4;
      const isKeeper = slot === 0;
      // Formation anchors in normalized (uFrac, vFrac)
      const uBase = isKeeper
        ? teamSign * (halfLen - 2.4)
        : teamSign * (halfLen * (0.55 - (slot / playersPerTeam) * 0.88));
      const vBase = isKeeper
        ? 0
        : (((slot % 3) - 1) * halfWid * 0.48) + Math.sin(seed) * 2.2;

      bucket.athletes.push({
        sport: 'soccer',
        team,
        seed,
        hasRacket: false,
        h: 0.88 + (seed % 5) * 0.032,
        profile: studentProfile(820 + seed),
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          let lu, lv, stride, jump = 0, raiseL = 0, raiseR = 0;
          if (isKeeper) {
            lu = uBase;
            lv = T.MathUtils.clamp(state.bv * 0.32, -2.5, 2.5);
            stride = 0.25;
            if (Math.abs(state.bu - lu) < 11) {
              raiseL = 0.78;
              raiseR = 0.78;
              jump = Math.max(0, Math.sin(t * 5.0 + seed)) * 0.22;
            }
          } else {
            // Outfield players shift cohesively with the ball & sprint along lanes
            const pull = slot === playersPerTeam - 1 ? 0.58 : 0.34;
            lu = T.MathUtils.clamp(uBase + (state.bu - uBase) * pull + Math.sin(t * 1.15 + seed) * 4.5, -halfLen + 2.5, halfLen - 2.5);
            lv = T.MathUtils.clamp(vBase + (state.bv - vBase) * 0.28 + Math.cos(t * 1.05 + seed * 1.3) * 3.8, -halfWid + 2.2, halfWid - 2.2);
            stride = 0.72 + 0.28 * Math.sin(t * 1.7 + seed);
          }

          const wx = cx + lu * ux + lv * vx;
          const wz = cz + lu * uz + lv * vz;
          pose.x = wx;
          pose.z = wz;
          pose.y = world.ground(wx, wz) + 0.30;
          pose.yaw = Math.atan2(ball.x - wx, ball.z - wz);
          pose.jump = jump;
          pose.runPhase = t * 9.2 + seed;
          pose.stride = stride;
          pose.armL = 0.15;
          pose.armR = 0.15;
          pose.raiseL = raiseL;
          pose.raiseR = raiseR;
          pose.swingR = 0;
          pose.lean = stride * 0.15;
        },
      });
    }
  }
}

// ============================================================================
// MAIN ENTRYPOINT
// ============================================================================

export function createSportsActivities(scene, world) {
  const floodUniform = { value: 0 };
  const athleteMat = createAthleteMaterial(floodUniform);
  const ballMat = new T.MeshStandardMaterial({
    color: '#ffffff',
    emissive: new T.Color('#ffffff'),
    emissiveIntensity: 0,
    roughness: 0.42,
    metalness: 0.05,
  });
  const racketMat = new T.MeshStandardMaterial({ color: '#2b333d', roughness: 0.5, metalness: 0.35 });

  // ---- 1. STATIC IM SOCCER PITCHES (GOALS + CHALK LINES) & REC COURT FLOODLIGHT TOWERS ----
  const staticBatch = makeStaticBatch();
  const netParts = [];
  const lampParts = [];
  const poolParts = [];

  // IM Field South Soccer Pitch (cx=-1098, cz=-6, 68m N-S x 42m E-W)
  const drawSoccerPitch = (cx, cz, halfL, halfW, alongX) => {
    const ux = alongX ? 1 : 0, uz = alongX ? 0 : 1;
    const vx = alongX ? 0 : 1, vz = alongX ? 1 : 0;
    const pt = (u, v) => [cx + u * ux + v * vx, cz + u * uz + v * vz];
    const line = (a, b) => addTerrainStrip(staticBatch, world, a, b, 0.18, 0.275, '#ebeef0');
    // Touchlines, goal lines & halfway line
    line(pt(-halfL, -halfW), pt(halfL, -halfW));
    line(pt(-halfL, halfW), pt(halfL, halfW));
    line(pt(-halfL, -halfW), pt(-halfL, halfW));
    line(pt(halfL, -halfW), pt(halfL, halfW));
    line(pt(0, -halfW), pt(0, halfW));
    // Center circle (16 segments)
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
      line(pt(Math.cos(a0) * 7.2, Math.sin(a0) * 7.2), pt(Math.cos(a1) * 7.2, Math.sin(a1) * 7.2));
    }
    // Penalty boxes & 3D goals at both ends
    for (const s of [-1, 1]) {
      const gU = s * halfL, pU = s * (halfL - 11.5);
      line(pt(gU, -12.5), pt(pU, -12.5));
      line(pt(gU, 12.5), pt(pU, 12.5));
      line(pt(pU, -12.5), pt(pU, 12.5));
      const [gx, gz] = pt(gU, 0);
      const faceYaw = Math.atan2(-s * ux, -s * uz);
      addSoccerGoal(staticBatch, netParts, world, gx, gz, faceYaw);
    }
  };
  drawSoccerPitch(-1098, -6, 34, 21, false);
  drawSoccerPitch(-1112, -90, 32, 20, true);

  // Floodlight towers: Tommy Johnston Park basketball court
  addFloodlightPole(staticBatch, lampParts, poolParts, world, 476.5, 751.4, 485.2, 761.2, 9.5, 14.5, 1.4);
  addFloodlightPole(staticBatch, lampParts, poolParts, world, 493.8, 751.4, 485.2, 761.2, 9.5, 14.5, 1.4);

  // Floodlight towers: Behind CoRec Outdoor Basketball, Sand Volleyball, Tennis & IM Soccer Fields
  const corecLights = [
    [-874.2, -53.8, -890.1, -53.8, 11.5, 16.5, 1.8],  // CoRec BBall South
    [-874.2, -76.3, -890.1, -76.3, 11.5, 16.5, 1.8],  // CoRec BBall North
    [-839.2, 27.0, -845.0, 27.0, 10.5, 15.5, 1.6],    // CoRec East Sand Volleyball
    [-1002.2, 24.8, -996.2, 24.8, 10.5, 15.5, 1.6],   // CoRec West Sand Volleyball
    [-936.0, 10.5, -936.0, -7.9, 11.5, 17.5, 2.0],    // CoRec Tennis North bank
    [-952.5, 11.5, -952.5, 29.0, 11.5, 20.0, 2.2],    // CoRec Tennis South bank
    [-1073.5, -24.0, -1098.0, -6.0, 16.0, 26.0, 3.0], // IM Field South NE tower
    [-1122.5, 12.0, -1098.0, -6.0, 16.0, 26.0, 3.0],  // IM Field South SW tower
    [-1092.0, -113.5, -1112.0, -90.0, 16.0, 26.0, 3.0], // IM Field North NE tower
    [-1132.0, -66.5, -1112.0, -90.0, 16.0, 26.0, 3.0],  // IM Field North SW tower
  ];
  for (const [x, z, ax, az, h, pr, bw] of corecLights) {
    addFloodlightPole(staticBatch, lampParts, poolParts, world, x, z, ax, az, h, pr, bw);
  }

  const staticGroup = new T.Group();
  staticGroup.name = 'Campus Rec Floodlights and IM Soccer Fields';
  scene.add(staticGroup);

  const staticMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12 });
  const staticMesh = staticBatch.finish('IM Soccer Pitches and Rec Floodlight Poles', staticMat);
  if (staticMesh) staticGroup.add(staticMesh);

  let goalNetMesh = null, goalNetMat = null, goalNetTex = null;
  if (netParts.length) {
    const ng = mergeGeometries(netParts);
    for (const p of netParts) p.dispose();
    goalNetTex = createNetTexture();
    goalNetMat = new T.MeshLambertMaterial({
      map: goalNetTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.72,
      side: T.DoubleSide,
      depthWrite: false,
    });
    goalNetMesh = new T.Mesh(ng, goalNetMat);
    goalNetMesh.name = 'IM Soccer Goal Nets';
    goalNetMesh.matrixAutoUpdate = false;
    goalNetMesh.updateMatrix();
    staticGroup.add(goalNetMesh);
  }

  let lampMesh = null, lampMat = null;
  if (lampParts.length) {
    const lg = mergeGeometries(lampParts);
    for (const p of lampParts) p.dispose();
    lampMat = new T.MeshStandardMaterial({
      color: '#dce4ee',
      emissive: new T.Color('#f7fbff'),
      emissiveIntensity: 0.08,
      roughness: 0.3,
    });
    lampMesh = new T.Mesh(lg, lampMat);
    lampMesh.name = 'Rec Court and IM Field Floodlight Fixtures';
    lampMesh.matrixAutoUpdate = false;
    lampMesh.updateMatrix();
    staticGroup.add(lampMesh);
  }

  let poolMesh = null, poolMat = null, poolTex = null;
  if (poolParts.length) {
    const pg = mergeGeometries(poolParts);
    for (const p of poolParts) p.dispose();
    poolTex = createFloodPoolTexture();
    poolMat = new T.MeshBasicMaterial({
      map: poolTex,
      color: '#f2f7ff',
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    poolMesh = new T.Mesh(pg, poolMat);
    poolMesh.name = 'Rec Court and IM Field Night Light Pools';
    poolMesh.visible = false;
    poolMesh.matrixAutoUpdate = false;
    poolMesh.updateMatrix();
    staticGroup.add(poolMesh);
  }

  // ---- 2. BUILD THE 2 ANIMATED ATHLETE CLUSTERS ----
  // Cluster 1: Tommy Johnston Neighborhood Park Pickup Basketball (4v4)
  const johnstonCfg = {
    name: 'Tommy Johnston Park Basketball Activity',
    cx: 485.2,
    cz: 761.2,
    radius: 135,
    athletes: [],
    balls: [],
    games: [],
  };
  addBasketballGame(johnstonCfg, {
    cx: 485.2,
    cz: 761.2,
    halfLen: 12.6,
    halfWid: 7.4,
    rimOffset: 12.65,
    rimHeight: 3.05,
    playersPerTeam: 4,
    seedBase: 1,
  });

  // Cluster 2: Behind CoRec Outdoor Courts (Basketball, Sand Volleyball, Tennis) + IM Fields Soccer
  const corecImCfg = {
    name: 'CoRec Outdoor Courts and IM Fields Activities',
    cx: -992,
    cz: -22,
    radius: 310,
    athletes: [],
    balls: [],
    games: [],
  };
  // CoRec Basketball Courts #41 (South, 4v4) & #40 (North, 3v3)
  addBasketballGame(corecImCfg, {
    cx: -890.1, cz: -53.8, halfLen: 12.2, halfWid: 7.0, rimOffset: 11.3, rimHeight: 2.98, playersPerTeam: 4, seedBase: 2,
  });
  addBasketballGame(corecImCfg, {
    cx: -890.1, cz: -76.3, halfLen: 12.3, halfWid: 6.9, rimOffset: 11.3, rimHeight: 2.98, playersPerTeam: 3, seedBase: 3,
  });
  // CoRec Sand Volleyball Courts #192 (3v3), #193 (2v2), #50 (3v3), #191 (2v2)
  addVolleyballGame(corecImCfg, { cx: -845.0, cz: 15.1, halfW: 3.8, halfL: 7.4, playersPerTeam: 3, seedBase: 4 });
  addVolleyballGame(corecImCfg, { cx: -844.8, cz: 39.3, halfW: 3.8, halfL: 7.4, playersPerTeam: 2, seedBase: 5 });
  addVolleyballGame(corecImCfg, { cx: -996.0, cz: 13.4, halfW: 3.8, halfL: 7.4, playersPerTeam: 3, seedBase: 6 });
  addVolleyballGame(corecImCfg, { cx: -996.4, cz: 36.2, halfW: 3.8, halfL: 7.4, playersPerTeam: 2, seedBase: 7 });
  // CoRec Tennis Courts #51 (Doubles), #186 (Singles), #187 (Singles), #188 (Doubles), #189 (Singles)
  addTennisGame(corecImCfg, { cx: -943.3, cz: -7.9, doubles: true, seedBase: 8 });
  addTennisGame(corecImCfg, { cx: -928.6, cz: -7.9, doubles: false, seedBase: 9 });
  addTennisGame(corecImCfg, { cx: -928.5, cz: 29.0, doubles: false, seedBase: 10 });
  addTennisGame(corecImCfg, { cx: -943.2, cz: 28.8, doubles: true, seedBase: 11 });
  addTennisGame(corecImCfg, { cx: -961.9, cz: 28.9, doubles: false, seedBase: 12 });
  // Purdue IM Fields Intramural Soccer — South 7v7 (-1098, -6) & North 5v5 (-1112, -90)
  addSoccerGame(corecImCfg, { cx: -1098, cz: -6, halfLen: 33, halfWid: 20, alongX: false, playersPerTeam: 7, seedBase: 13 });
  addSoccerGame(corecImCfg, { cx: -1112, cz: -90, halfLen: 31, halfWid: 19, alongX: true, playersPerTeam: 5, seedBase: 14 });

  const clusters = [
    createVenueCluster(scene, world, johnstonCfg, athleteMat, ballMat, racketMat),
    createVenueCluster(scene, world, corecImCfg, athleteMat, ballMat, racketMat),
  ];

  let activeCount = 0;

  function update(hour, t, camera) {
    const activeHour = isSportsActivityHour(hour);
    const evening = world.evening?.value ?? 0;
    const nightLights = activeHour ? T.MathUtils.smoothstep(evening, 0.22, 0.72) : 0;
    floodUniform.value = nightLights;

    if (lampMat) lampMat.emissiveIntensity = 0.08 + nightLights * 2.45;
    ballMat.emissiveIntensity = nightLights * 0.42;
    if (poolMesh && poolMat) {
      poolMesh.visible = nightLights > 0.02;
      poolMat.opacity = nightLights * 0.58;
    }

    // Distance-cull each venue cluster cleanly (0 draw calls & 0 CPU when far away!)
    let totalVisible = 0;
    const nearJohnston = Math.hypot(camera.x - 485.2, camera.z - 761.2) < 155;
    const nearCorecIm = Math.hypot(camera.x + 992, camera.z + 22) < 330;
    staticGroup.visible = nearJohnston || nearCorecIm;

    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      const dx = camera.x - c.cx, dz = camera.z - c.cz;
      const show = activeHour && (dx * dx + dz * dz < c.radius * c.radius);
      c.group.visible = show;
      if (show) {
        c.update(t);
        totalVisible += c.count;
      }
    }
    activeCount = totalVisible;
    return activeCount;
  }

  function nearby(player, range) {
    let closest = null, best = range;
    for (let i = 0; i < clusters.length; i++) {
      const cand = clusters[i].nearby(player, best);
      if (!cand) continue;
      const d2 = player.distanceToSquared(cand.position);
      if (d2 < best) { best = d2; closest = cand; }
    }
    return closest;
  }

  function dispose() {
    for (const c of clusters) c.dispose();
    athleteMat.dispose();
    ballMat.dispose();
    racketMat.dispose();
    staticMat.dispose();
    if (staticMesh) staticMesh.geometry.dispose();
    if (goalNetMesh) goalNetMesh.geometry.dispose();
    if (goalNetMat) goalNetMat.dispose();
    if (goalNetTex) goalNetTex.dispose();
    if (lampMesh) lampMesh.geometry.dispose();
    if (lampMat) lampMat.dispose();
    if (poolMesh) poolMesh.geometry.dispose();
    if (poolMat) poolMat.dispose();
    if (poolTex) poolTex.dispose();
  }

  return { update, nearby, dispose, count: () => activeCount };
}
