import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { studentProfile } from './majors.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

// Campus-wide recreation & Purdue IM Fields sports (ambient NPC matches + full joinable/playable games):
// - Tommy Johnston Neighborhood Park full-court pickup basketball (4v4) — playable
// - Behind CoRec / TREC outdoor basketball courts #40 (3v3) & #41 (4v4) — playable
// - CoRec outdoor sand volleyball courts #50, #191, #192, #193 (3v3 & 2v2) — playable
// - Pickett Memorial Park lighted sand volleyball courts (West 2v2 & East 3v3) — playable
// - ALL 6 CoRec outdoor tennis courts #51, #186-#190 (doubles & singles w/ rackets) — playable
// - Purdue IM Fields intramural soccer pitches (South 7v7 & North 5v5) — playable
// - Purdue IM Fields intramural flag football field (-1178, -8, 5v5 w/ chalk lines, pylons & oval football) — playable
//
// Performance & stability:
// - Strictly GPU-instanced per venue cluster (distance-culled when outside cluster range)
// - 0 draw calls / 0 triangles / 0 CPU outside venue range or outside active hours (unless player joined)
// - Zero per-frame heap allocations; procedural AudioBuffer SFX (zero createOscillator); full dispose().

export const isSportsActivityHour = (hour) => hour >= 7.0 && hour <= 23.95;

const SKIN_TONES = ['#6d4531', '#8d5d43', '#5c372a', '#a36e54', '#c79678', '#b58062', '#7a523c', '#d8ae91'];
const HAIR_TONES = ['#221c1c', '#3a2a20', '#5a412d', '#1c191a', '#7c5d3a', '#2c221e'];
const TEAM_A_JERSEYS = ['#cfb991', '#d9bf78', '#c6a764', '#e0cb8f']; // Purdue Old Gold / Gold pinnies
const TEAM_B_JERSEYS = ['#23272e', '#2d3440', '#383e48', '#1e2228']; // Purdue Black / Charcoal
const CASUAL_TOPS = ['#c95542', '#4c7b96', '#d9c58e', '#4c7a5b', '#e2e4e6', '#8d5b7a', '#cf8447', '#384659'];
const SHORTS_TONES = ['#262a31', '#383e47', '#1f2329', '#4a505a', '#2c3645'];
const SHOE_TONES = ['#e8eae6', '#2a2d32', '#cf4f3a', '#4a6b8a', '#d8c48a'];

const TENNIS_POINTS = ['0', '15', '30', '40'];

// ---- Procedural AudioBuffer sports SFX (zero OscillatorNode / createOscillator) ----
function createSportsAudio() {
  let ctx = null;
  let bufs = null;

  function makeToneBuf(c, dur, fn) {
    const sr = c.sampleRate || 44100;
    const len = Math.max(64, Math.floor(sr * dur));
    const buf = c.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.max(-0.9, Math.min(0.9, fn(i / sr, dur)));
    }
    return buf;
  }

  function ensure() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!bufs) {
      bufs = {
        tennis: makeToneBuf(ctx, 0.14, (t) => {
          const env = Math.exp(-t * 36);
          return (Math.sin(2 * Math.PI * (340 - t * 900) * t) * 0.5 + (Math.random() * 2 - 1) * 0.25 * Math.exp(-t * 60)) * env;
        }),
        volleyball: makeToneBuf(ctx, 0.16, (t) => {
          const env = Math.exp(-t * 28);
          return (Math.sin(2 * Math.PI * (190 - t * 420) * t) * 0.6 + (Math.random() * 2 - 1) * 0.2 * Math.exp(-t * 48)) * env;
        }),
        kick: makeToneBuf(ctx, 0.18, (t) => {
          const env = Math.exp(-t * 24);
          return (Math.sin(2 * Math.PI * (135 - t * 380) * t) * 0.72 + (Math.random() * 2 - 1) * 0.18 * Math.exp(-t * 50)) * env;
        }),
        throw: makeToneBuf(ctx, 0.14, (t) => {
          const env = Math.sin(Math.min(1, t / 0.14) * Math.PI) * 0.32;
          return ((Math.random() * 2 - 1) * 0.55 + Math.sin(2 * Math.PI * (240 + t * 500) * t) * 0.25) * env;
        }),
        swish: makeToneBuf(ctx, 0.28, (t) => {
          const env = Math.sin(Math.min(1, t / 0.28) * Math.PI) * Math.exp(-t * 4.5);
          return ((Math.random() * 2 - 1) * 0.42 + Math.sin(2 * Math.PI * 520 * t) * 0.12) * env;
        }),
        score: makeToneBuf(ctx, 0.55, (t) => {
          const notes = [523.25, 659.25, 783.99];
          let s = 0;
          for (let k = 0; k < notes.length; k++) {
            const nt = t - k * 0.085;
            if (nt > 0) s += Math.sin(2 * Math.PI * notes[k] * nt) * Math.exp(-nt * 7.5) * Math.min(1, nt * 65) * 0.18;
          }
          return s;
        }),
        miss: makeToneBuf(ctx, 0.28, (t) => {
          const env = Math.exp(-t * 10);
          return Math.sin(2 * Math.PI * (220 - t * 240) * t) * 0.28 * env;
        }),
      };
    }
    return ctx;
  }

  return {
    unlock() {
      try { ensure(); } catch {}
    },
    play(kind, vol = 0.55) {
      try {
        const c = ensure();
        if (!c || !bufs || !bufs[kind]) return;
        const src = c.createBufferSource();
        src.buffer = bufs[kind];
        const g = c.createGain();
        g.gain.value = vol;
        src.connect(g);
        g.connect(c.destination);
        src.start();
      } catch {}
    },
  };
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

// Low-poly static mesh batcher for IM soccer goals, football field chalk/pylons & rec floodlight poles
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
  for (const side of [-hw, hw]) {
    const [px, py, pz] = pt(side, height * 0.5, 0);
    batch.cyl(0.065, 0.065, height, px, py, pz, '#f2f4f6', 6);
    const [bx, by, bz] = pt(side, 0.06, -depth * 0.5);
    batch.box(0.08, 0.08, depth, bx, by, bz, '#dfe4e8', faceYaw);
    const [rx, ry, rz] = pt(side, height * 0.5, -depth * 0.5);
    batch.box(0.06, 0.06, Math.hypot(height, depth), rx, ry, rz, '#dfe4e8', faceYaw, Math.atan2(height, depth));
  }
  const [cx, cy, cz] = pt(0, height, 0);
  batch.box(width + 0.14, 0.12, 0.12, cx, cy, cz, '#f2f4f6', faceYaw);
  const [bcx, bcy, bcz] = pt(0, 0.06, -depth);
  batch.box(width + 0.10, 0.08, 0.08, bcx, bcy, bcz, '#dfe4e8', faceYaw);
  const backGeo = new T.PlaneGeometry(width, Math.hypot(height, depth))
    .rotateX(-Math.atan2(depth, height))
    .rotateY(faceYaw)
    .translate(...pt(0, height * 0.5, -depth * 0.5))
    .toNonIndexed();
  netParts.push(backGeo);
  // Add left & right sloped triangular side net walls so goals read cleanly from every angle
  for (const sgn of [-1, 1]) {
    const pTop = pt(sgn * hw, height, 0);
    const pBotF = pt(sgn * hw, 0, 0);
    const pBotB = pt(sgn * hw, 0, -depth);
    const sideGeo = new T.BufferGeometry();
    sideGeo.setAttribute('position', new T.Float32BufferAttribute([...pBotF, ...pTop, ...pBotB], 3));
    sideGeo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 0.35, 0], 2));
    sideGeo.computeVertexNormals();
    netParts.push(sideGeo);
  }
}

// Add a tall athletic floodlight tower + emissive LED lamp bar + soft ground glow pool
function addFloodlightPole(batch, lampParts, poolParts, world, x, z, aimX, aimZ, poleH = 12.5, poolRadius = 17.5, bankW = 2.1) {
  const y = world.ground(x, z) + 0.24;
  const yaw = Math.atan2(aimX - x, aimZ - z);
  batch.cyl(0.11, 0.18, poleH, x, y + poleH * 0.5, z, '#4c545c', 6);
  batch.box(bankW + 0.35, 0.20, 0.30, x, y + poleH + 0.06, z, '#3b4248', yaw);
  const fx = x + Math.sin(yaw) * 0.24;
  const fz = z + Math.cos(yaw) * 0.24;
  const lamp = new T.BoxGeometry(bankW, 0.44, 0.16)
    .rotateX(0.32)
    .rotateY(yaw)
    .translate(fx, y + poleH + 0.12, fz)
    .toNonIndexed();
  lampParts.push(lamp);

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

function makeRacketGeometry() {
  const handle = new T.CylinderGeometry(0.018, 0.022, 0.28, 6).translate(0, 0.14, 0).toNonIndexed();
  const hoop = new T.TorusGeometry(0.145, 0.016, 6, 14).scale(0.82, 1.16, 1).translate(0, 0.44, 0).toNonIndexed();
  const geo = mergeGeometries([handle, hoop]);
  handle.dispose();
  hoop.dispose();
  return geo;
}

// Build a self-contained GPU-instanced venue cluster (athletes + balls + optional rackets)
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
    config.cullRadius ?? (config.radius * 0.76)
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

  // Animated sports balls (InstancedMesh; supports spherical & prolate oval footballs!)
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

  let racketMesh = null;
  let racketGeo = null;
  if (racketHolders.length) {
    racketGeo = makeRacketGeometry();
    racketMesh = new T.InstancedMesh(racketGeo, racketMat, racketHolders.length);
    racketMesh.boundingSphere = boundSphere.clone();
    racketMesh.frustumCulled = true;
    racketMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(racketMesh);
  }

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
    for (let i = 0; i < config.games.length; i++) {
      const g = config.games[i];
      if (!g.interactive) g.update(t, world);
    }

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

    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      dummy.position.set(b.x, b.y, b.z);
      if (b.oval) {
        dummy.rotation.set(b.pitch || 0, b.yaw || 0, t * 14.0);
        dummy.scale.set(b.radius * 0.72, b.radius * 0.72, b.radius * 1.38);
      } else {
        dummy.rotation.set(t * 4.5 + i, t * 3.1, 0);
        dummy.scale.setScalar(b.radius);
      }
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
// GAME CHOREOGRAPHY BUILDERS (BASKETBALL, VOLLEYBALL, TENNIS, IM SOCCER, IM FLAG FOOTBALL)
// Each builder registers a joinable/playable Venue handle so the player can hop right in!
// ============================================================================

function addBasketballGame(bucket, venues, clusterIndex, cfg) {
  const { id, label, cx, cz, halfLen, halfWid, rimOffset, rimHeight, playersPerTeam, seedBase } = cfg;
  const ball = { x: cx, y: 1, z: cz, radius: 0.135, color: '#e06420', oval: false };
  bucket.balls.push(ball);

  const state = {
    dir: 1,
    cycle: 0,
    handlerTeam: 0,
    shootX: cx,
    shootZ: cz,
    shooting: false,
    reboundY: 0,
    interactive: false,
    // Interactive live hooks
    iBallX: cx, iBallZ: cz, iPlayerX: cx, iPlayerZ: cz,
  };

  const game = {
    interactive: false,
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
        ball.x = bx; ball.z = bz; ball.y = gy + 0.14 + bounce * 0.96;
      } else if (u < 0.82) {
        const f = (u - 0.56) / 0.26;
        const startY = world.ground(shootX, shootZ) + 0.30 + 2.25;
        ball.x = T.MathUtils.lerp(shootX, hoopX, f);
        ball.z = T.MathUtils.lerp(shootZ, hoopZ, f);
        const arcPeak = Math.max(startY, rimY) + 1.55;
        const linY = T.MathUtils.lerp(startY, rimY + 0.12, f);
        ball.y = linY + 4 * f * (1 - f) * (arcPeak - (startY + rimY) * 0.5);
      } else {
        const f = (u - 0.82) / 0.18;
        const dropX = hoopX - dir * (0.4 + f * 2.2);
        const dropZ = hoopZ + Math.sin(poss * 1.3) * 1.1 * f;
        const gy = world.ground(dropX, dropZ) + 0.30;
        ball.x = dropX; ball.z = dropZ;
        ball.y = f < 0.45
          ? T.MathUtils.lerp(rimY, gy + 0.14, f / 0.45)
          : gy + 0.14 + Math.sin(((f - 0.45) / 0.55) * Math.PI) * 1.15;
      }
    },
  };
  bucket.games.push(game);

  const venueAthletes = [];
  const total = playersPerTeam * 2;
  for (let p = 0; p < total; p++) {
    const team = p < playersPerTeam ? 0 : 1;
    const slot = p % playersPerTeam;
    const seed = seedBase * 19 + p * 7 + 3;
    const laneSign = slot === 0 ? 0 : (slot % 2 === 1 ? -1 : 1);
    const depthSlot = Math.floor((slot + 1) / 2);

    const athlete = {
      sport: 'basketball',
      team,
      slot,
      seed,
      hasRacket: false,
      h: 0.90 + (seed % 5) * 0.032,
      profile: studentProfile(410 + seed),
      livePos: new T.Vector3(cx, 0, cz),
      evalPose(t, pose, world) {
        if (game.interactive) {
          // Player takes Team 0 slot 0; replaced NPC watches from sideline cheering!
          if (team === 0 && slot === 0) {
            const sx = cx - 1.5, sz = cz + halfWid + 1.65;
            pose.x = sx; pose.z = sz; pose.y = world.ground(sx, sz) + 0.30;
            pose.yaw = Math.atan2(ball.x - sx, ball.z - sz);
            pose.jump = 0; pose.runPhase = t * 2; pose.stride = 0;
            pose.armL = 0.1; pose.armR = 0.1; pose.raiseL = 0.15; pose.raiseR = 0.15; pose.swingR = 0; pose.lean = 0;
            return;
          }
          // Teammates space the floor; defenders guard player & protect the paint!
          let px, pz, raise = 0.18, stride = 0.55;
          if (team === 0) {
            px = cx + (depthSlot * 3.8) + Math.sin(t * 1.4 + seed) * 1.6;
            pz = cz + laneSign * (halfWid * 0.62) + Math.cos(t * 1.2 + seed) * 1.2;
          } else if (slot === 0) {
            // Primary defender shadows the player between player and East hoop!
            const hoopX = cx + rimOffset;
            px = T.MathUtils.lerp(state.iPlayerX, hoopX, 0.30) + Math.sin(t * 2.6) * 0.65;
            pz = T.MathUtils.lerp(state.iPlayerZ, cz, 0.30) + Math.cos(t * 2.2) * 0.65;
            raise = 0.55; stride = 0.72;
          } else {
            px = cx + halfLen * 0.55 - depthSlot * 2.1 + Math.sin(t * 1.6 + seed) * 1.5;
            pz = cz + laneSign * (halfWid * 0.42) + Math.cos(t * 1.5 + seed) * 1.4;
            raise = 0.38;
          }
          px = T.MathUtils.clamp(px, cx - halfLen + 1.4, cx + halfLen - 1.4);
          pz = T.MathUtils.clamp(pz, cz - halfWid + 1.0, cz + halfWid - 1.0);
          pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
          pose.yaw = Math.atan2(ball.x - px, ball.z - pz);
          pose.jump = 0; pose.runPhase = t * 7.5 + seed; pose.stride = stride;
          pose.armL = 0.15; pose.armR = 0.15; pose.raiseL = raise; pose.raiseR = raise; pose.swingR = 0; pose.lean = 0.09;
          return;
        }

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
            raiseL = 0.85; raiseR = 0.98;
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
            raiseL = 0.95; raiseR = 0.95;
          } else {
            raiseL = 0.40; raiseR = 0.40;
          }
        } else {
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
            jump = Math.max(0, Math.sin(((u - 0.78) / 0.22) * Math.PI)) * 0.48;
            raiseL = 0.9; raiseR = 0.9;
          } else if (!isOffense) {
            raiseL = 0.32; raiseR = 0.32;
          }
        }

        pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
        pose.yaw = yaw; pose.jump = jump; pose.runPhase = t * 8.2 + seed; pose.stride = stride;
        pose.armL = Math.sin(t * 4.5 + seed) * 0.25; pose.armR = Math.cos(t * 4.5 + seed) * 0.25;
        pose.raiseL = raiseL; pose.raiseR = raiseR; pose.swingR = 0; pose.lean = stride * 0.11;
      },
    };
    bucket.athletes.push(athlete);
    venueAthletes.push(athlete);
  }

  venues.push({
    id,
    sport: 'basketball',
    icon: '🏀',
    label,
    cx, cz,
    halfX: halfLen,
    halfZ: halfWid,
    rimOffset,
    rimHeight,
    spawnX: cx - 3.5,
    spawnZ: cz,
    spawnYaw: Math.PI * 0.5, // Facing East hoop
    clusterIndex,
    game,
    ball,
    state,
    athletes: venueAthletes,
  });
}

function addVolleyballGame(bucket, venues, clusterIndex, cfg) {
  const { id, label, cx, cz, halfW, halfL, playersPerTeam, seedBase } = cfg;
  const ball = { x: cx, y: 2.0, z: cz, radius: 0.115, color: '#f4efe0', oval: false };
  bucket.balls.push(ball);

  const state = {
    side: 1,
    phase: 0,
    spikerSlot: 0,
    spikeTime: false,
    digTime: false,
    setTime: false,
    // Interactive live targets for partner & opponents
    iOppTargetX: cx,
    iOppTargetZ: cz - 4.2,
    iSetterX: cx + 1.4,
    iSetterZ: cz + 1.8,
    iPartnerJump: 0,
    iOppJump: 0,
  };

  const sideSlots = playersPerTeam === 3
    ? [[-2.0, 5.2], [2.1, 5.0], [0.0, 2.0]]
    : [[-1.8, 4.6], [1.9, 2.4]];

  const game = {
    interactive: false,
    update(t, world) {
      const rallyDur = 2.9;
      const raw = (t + seedBase * 0.91) / rallyDur;
      const turn = Math.floor(raw);
      const u = raw - turn;
      const side = turn % 2 === 0 ? 1 : -1;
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
        const f = u / 0.30;
        bx = T.MathUtils.lerp(pDigX, pSetX, f);
        bz = T.MathUtils.lerp(pDigZ, pSetZ, f);
        bh = 1.15 + 4 * f * (1 - f) * 2.55;
      } else if (u < 0.60) {
        const f = (u - 0.30) / 0.30;
        bx = T.MathUtils.lerp(pSetX, pSpkX, f);
        bz = T.MathUtils.lerp(pSetZ, pSpkZ, f);
        bh = T.MathUtils.lerp(2.1, 2.85, f) + 4 * f * (1 - f) * 1.45;
      } else {
        const f = (u - 0.60) / 0.40;
        bx = T.MathUtils.lerp(pSpkX, pDstX, f);
        bz = T.MathUtils.lerp(pSpkZ, pDstZ, f);
        bh = T.MathUtils.lerp(2.85, 1.15, f) + 4 * f * (1 - f) * 1.55;
      }
      ball.x = bx; ball.z = bz; ball.y = world.ground(bx, bz) + 0.30 + bh;
    },
  };
  bucket.games.push(game);

  const venueAthletes = [];
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const mySide = sideIdx === 0 ? 1 : -1;
    for (let slot = 0; slot < playersPerTeam; slot++) {
      const seed = seedBase * 23 + sideIdx * 11 + slot * 5 + 1;
      const base = sideSlots[slot];
      const athlete = {
        sport: 'volleyball',
        team: sideIdx,
        slot,
        mySide,
        seed,
        hasRacket: false,
        h: 0.86 + (seed % 5) * 0.032,
        profile: studentProfile(540 + seed),
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          if (game.interactive) {
            // Player replaces South side slot 0; replaced NPC cheers from sideline
            if (mySide === 1 && slot === 0) {
              const sx = cx - halfW - 1.55, sz = cz + 2.2;
              pose.x = sx; pose.z = sz; pose.y = world.ground(sx, sz) + 0.30;
              pose.yaw = Math.atan2(ball.x - sx, ball.z - sz);
              pose.jump = 0; pose.runPhase = t * 2; pose.stride = 0;
              pose.armL = 0.1; pose.armR = 0.1; pose.raiseL = 0.2; pose.raiseR = 0.2; pose.swingR = 0; pose.lean = 0;
              return;
            }
            let px, pz, jump = 0, raise = 0.28, stride = 0.38;
            if (mySide === 1) {
              // Your sand setter partner hovers near the net ready to set!
              px = slot === playersPerTeam - 1 ? state.iSetterX : cx + base[0] + Math.sin(t * 1.8 + seed) * 0.6;
              pz = slot === playersPerTeam - 1 ? state.iSetterZ : cz + base[1] + Math.cos(t * 1.5 + seed) * 0.5;
              if (slot === playersPerTeam - 1) {
                jump = state.iPartnerJump * 0.45;
                raise = 0.28 + state.iPartnerJump * 0.72;
              }
            } else {
              // Opponents on North side track incoming ball!
              if (slot === 0) {
                px = T.MathUtils.clamp(state.iOppTargetX, cx - halfW + 0.8, cx + halfW - 0.8);
                pz = T.MathUtils.clamp(state.iOppTargetZ, cz - halfL + 1.0, cz - 1.2);
                jump = state.iOppJump * 0.55;
                raise = 0.35 + state.iOppJump * 0.65;
                stride = 0.62;
              } else {
                px = cx + base[0] * mySide + Math.sin(t * 2.1 + seed) * 0.85;
                pz = cz + base[1] * mySide + Math.cos(t * 1.7 + seed) * 0.55;
              }
            }
            px = T.MathUtils.clamp(px, cx - halfW + 0.75, cx + halfW - 0.75);
            pz = mySide > 0
              ? T.MathUtils.clamp(pz, cz + 1.1, cz + halfL - 0.8)
              : T.MathUtils.clamp(pz, cz - halfL + 0.8, cz - 1.1);
            pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
            pose.yaw = Math.atan2(ball.x - px, ball.z - pz);
            pose.jump = jump; pose.runPhase = t * 7.0 + seed; pose.stride = stride;
            pose.armL = 0.15; pose.armR = 0.15; pose.raiseL = raise; pose.raiseR = raise; pose.swingR = 0; pose.lean = 0.12;
            return;
          }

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
            raiseL = 0.65; raiseR = 1.0; stride = 0.65;
          } else if (isBlocker && state.phase >= 0.54 && state.phase <= 0.74) {
            const f = (state.phase - 0.54) / 0.20;
            pz = cz + mySide * 1.15;
            jump = Math.sin(f * Math.PI) * 0.58;
            raiseL = 1.0; raiseR = 1.0;
          } else if (active && state.setTime && slot === playersPerTeam - 1) {
            raiseL = 0.92; raiseR = 0.92;
          } else if (active && state.digTime && slot === 0) {
            raiseL = 0.35; raiseR = 0.35;
          }

          pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
          pose.yaw = Math.atan2(ball.x - px, ball.z - pz);
          pose.jump = jump; pose.runPhase = t * 7.0 + seed; pose.stride = stride;
          pose.armL = 0.15; pose.armR = 0.15; pose.raiseL = raiseL; pose.raiseR = raiseR; pose.swingR = 0; pose.lean = 0.12;
        },
      };
      bucket.athletes.push(athlete);
      venueAthletes.push(athlete);
    }
  }

  venues.push({
    id,
    sport: 'volleyball',
    icon: '🏐',
    label,
    cx, cz,
    halfX: halfW,
    halfZ: halfL,
    spawnX: cx,
    spawnZ: cz + 4.8,
    spawnYaw: 0, // Facing North (-Z) across the volleyball net
    clusterIndex,
    game,
    ball,
    state,
    athletes: venueAthletes,
  });
}

function addTennisGame(bucket, venues, clusterIndex, cfg) {
  const { id, label, cx, cz, doubles, seedBase } = cfg;
  const ball = { x: cx, y: 1.0, z: cz, radius: 0.078, color: '#d8f232', oval: false };
  bucket.balls.push(ball);

  const state = {
    side: 1,
    u: 0,
    srcX: cx, dstX: cx, srcZ: cz + 9.4, dstZ: cz - 9.4,
    hitterSlot: 0, recvSlot: 0,
    // Interactive live opponent tracking
    iOppX: cx,
    iOppZ: cz - 9.3,
    iOppSwing: 0,
  };

  const game = {
    interactive: false,
    update(t, world) {
      const shotDur = 1.65;
      const raw = (t + seedBase * 1.13) / shotDur;
      const shot = Math.floor(raw);
      const u = raw - shot;
      const side = shot % 2 === 0 ? 1 : -1;
      state.side = side; state.u = u;

      const xFrom = cx + Math.sin(shot * 2.3 + seedBase) * 3.1;
      const xTo = cx + Math.sin((shot + 1) * 2.3 + seedBase) * 3.1;
      const zFrom = cz + side * 9.3;
      const zTo = cz - side * 9.3;
      state.srcX = xFrom; state.dstX = xTo; state.srcZ = zFrom; state.dstZ = zTo;
      state.hitterSlot = doubles ? (xFrom < cx ? 0 : 1) : 0;
      state.recvSlot = doubles ? (xTo < cx ? 0 : 1) : 0;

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
      ball.x = bx; ball.z = bz; ball.y = world.ground(bx, bz) + 0.30 + bh;
    },
  };
  bucket.games.push(game);

  const venueAthletes = [];
  const perSide = doubles ? 2 : 1;
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const mySide = sideIdx === 0 ? 1 : -1;
    for (let slot = 0; slot < perSide; slot++) {
      const seed = seedBase * 29 + sideIdx * 13 + slot * 7 + 2;
      const isNetPartner = doubles && slot === 1;
      const athlete = {
        sport: 'tennis',
        team: sideIdx,
        slot,
        mySide,
        seed,
        hasRacket: true,
        h: 0.87 + (seed % 5) * 0.03,
        profile: studentProfile(680 + seed),
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          if (game.interactive) {
            if (mySide === 1 && slot === 0) {
              // Replaced South baseline player watches from court bench/sideline
              const sx = cx - 5.8, sz = cz + 3.5;
              pose.x = sx; pose.z = sz; pose.y = world.ground(sx, sz) + 0.30;
              pose.yaw = Math.atan2(ball.x - sx, ball.z - sz);
              pose.jump = 0; pose.runPhase = t * 2; pose.stride = 0;
              pose.armL = 0.1; pose.armR = 0.15; pose.raiseL = 0.12; pose.raiseR = 0.2; pose.swingR = 0; pose.lean = 0;
              return;
            }
            if (mySide === -1 && slot === 0) {
              // Active North opponent chases player's shots & swings back!
              const px = state.iOppX, pz = state.iOppZ;
              pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
              pose.yaw = 0; // face South toward player
              pose.jump = 0; pose.runPhase = t * 8.4 + seed;
              pose.stride = Math.abs(state.iOppSwing) > 0.05 ? 0.55 : 0.45;
              pose.armL = 0.12; pose.armR = 0.28; pose.raiseL = 0.18;
              pose.raiseR = 0.32 + Math.abs(state.iOppSwing) * 0.28;
              pose.swingR = state.iOppSwing; pose.lean = 0.14;
              return;
            }
            // Doubles net partners hold active ready stance
            const px = cx + (mySide > 0 ? 2.4 : -2.4) + Math.sin(t * 2.2 + seed) * 0.65;
            const pz = cz + mySide * 4.3 + Math.cos(t * 1.7 + seed) * 0.35;
            pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
            pose.yaw = mySide > 0 ? Math.PI : 0;
            pose.jump = 0; pose.runPhase = t * 6.5 + seed; pose.stride = 0.18;
            pose.armL = 0.12; pose.armR = 0.25; pose.raiseL = 0.18; pose.raiseR = 0.28; pose.swingR = 0; pose.lean = 0.12;
            return;
          }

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

          pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
          pose.yaw = mySide > 0 ? Math.PI : 0;
          pose.jump = 0; pose.runPhase = t * 8.4 + seed; pose.stride = stride;
          pose.armL = 0.12; pose.armR = 0.28; pose.raiseL = 0.18; pose.raiseR = raiseR; pose.swingR = swingR; pose.lean = 0.14;
        },
      };
      bucket.athletes.push(athlete);
      venueAthletes.push(athlete);
    }
  }

  venues.push({
    id,
    sport: 'tennis',
    icon: '🎾',
    label,
    cx, cz,
    halfX: 5.5,
    halfZ: 11.8,
    doubles,
    spawnX: cx,
    spawnZ: cz + 9.2,
    spawnYaw: 0, // Facing North (-Z) across the tennis net
    clusterIndex,
    game,
    ball,
    state,
    athletes: venueAthletes,
  });
}

function addSoccerGame(bucket, venues, clusterIndex, cfg) {
  const { id, label, cx, cz, halfLen, halfWid, alongX, playersPerTeam, seedBase } = cfg;
  const ball = { x: cx, y: 0.4, z: cz, radius: 0.22, color: '#ffffff', oval: false };
  bucket.balls.push(ball);

  const ux = alongX ? 1 : 0, uz = alongX ? 0 : 1;
  const vx = alongX ? 0 : 1, vz = alongX ? 1 : 0;

  const state = {
    bu: 0, bv: 0, dir: 1, shotFlash: 0,
    iBu: 0, iBv: 0,
    iOppKeeperV: 0,
    iOppKeeperDive: 0,
    iMyKeeperV: 0,
    iCelebrate: 0,
  };

  const game = {
    interactive: false,
    update(t, world) {
      const passDur = 2.6;
      const raw = (t + seedBase * 1.51) / passDur;
      const idx = Math.floor(raw);
      const f = raw - idx;
      const uAt = (k) => {
        const phase = k % 6;
        if (phase === 0) return -halfLen * 0.55;
        if (phase === 1) return -halfLen * 0.12;
        if (phase === 2) return halfLen * 0.45;
        if (phase === 3) return halfLen * 0.88;
        if (phase === 4) return halfLen * 0.18;
        return -halfLen * 0.84;
      };
      const vAt = (k) => Math.sin(k * 2.17 + seedBase) * (halfWid * 0.58);
      const u0 = uAt(idx), u1 = uAt(idx + 1);
      const v0 = vAt(idx), v1 = vAt(idx + 1);
      const ease = f < 0.82 ? f / 0.82 : 1;
      const bu = T.MathUtils.lerp(u0, u1, ease);
      const bv = T.MathUtils.lerp(v0, v1, ease);
      state.bu = bu; state.bv = bv;
      state.dir = u1 >= u0 ? 1 : -1;
      state.shotFlash = (idx % 6 === 2 || idx % 6 === 4) && f < 0.65 ? 1 : 0;

      const wx = cx + bu * ux + bv * vx;
      const wz = cz + bu * uz + bv * vz;
      const arcH = Math.hypot(u1 - u0, v1 - v0) > 18 ? 2.4 : 0.55;
      const bh = 0.14 + (ease < 1 ? 4 * ease * (1 - ease) * arcH : 0);
      ball.x = wx; ball.z = wz; ball.y = world.ground(wx, wz) + 0.30 + bh;
    },
  };
  bucket.games.push(game);

  const venueAthletes = [];
  for (let team = 0; team < 2; team++) {
    const teamSign = team === 0 ? -1 : 1; // Team 0 (Gold) defends -U, attacks +U
    for (let slot = 0; slot < playersPerTeam; slot++) {
      const seed = seedBase * 31 + team * 17 + slot * 9 + 4;
      const isKeeper = slot === 0;
      const uBase = isKeeper
        ? teamSign * (halfLen - 2.4)
        : teamSign * (halfLen * (0.55 - (slot / playersPerTeam) * 0.88));
      const vBase = isKeeper
        ? 0
        : (((slot % 3) - 1) * halfWid * 0.48) + Math.sin(seed) * 2.2;

      const athlete = {
        sport: 'soccer',
        team,
        slot,
        isKeeper,
        seed,
        hasRacket: false,
        h: 0.88 + (seed % 5) * 0.032,
        profile: studentProfile(820 + seed),
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          const curBu = game.interactive ? state.iBu : state.bu;
          const curBv = game.interactive ? state.iBv : state.bv;
          if (game.interactive && team === 0 && slot === playersPerTeam - 1) {
            // Player takes striker slot; replaced striker cheers on sideline
            const sx = cx + (halfWid + 2.4) * vx, sz = cz + (halfWid + 2.4) * vz;
            pose.x = sx; pose.z = sz; pose.y = world.ground(sx, sz) + 0.30;
            pose.yaw = Math.atan2(ball.x - sx, ball.z - sz);
            pose.jump = 0; pose.runPhase = t * 2; pose.stride = 0;
            pose.armL = 0.1; pose.armR = 0.1; pose.raiseL = 0.15; pose.raiseR = 0.15; pose.swingR = 0; pose.lean = 0;
            return;
          }

          let lu, lv, stride, jump = 0, raiseL = 0, raiseR = 0, lean = 0;
          if (isKeeper) {
            lu = uBase;
            lv = game.interactive
              ? (team === 1 ? state.iOppKeeperV : state.iMyKeeperV)
              : T.MathUtils.clamp(curBv * 0.32, -2.5, 2.5);
            stride = 0.25;
            if (game.interactive && team === 1 && Math.abs(state.iOppKeeperDive) > 0.05) {
              // Dramatic lateral goalkeeper dive stretch!
              raiseL = 0.72; raiseR = 0.72;
              jump = Math.abs(state.iOppKeeperDive) * 0.65;
              lean = 0.55;
            } else if (Math.abs(curBu - lu) < 15) {
              raiseL = 0.68; raiseR = 0.68;
              jump = Math.max(0, Math.sin(t * 5.8 + seed)) * 0.26;
            }
          } else {
            const pull = game.interactive
              ? (team === 1 ? (slot <= 2 ? 0.52 : 0.36) : 0.62)
              : (slot === playersPerTeam - 1 ? 0.58 : 0.34);
            lu = T.MathUtils.clamp(uBase + (curBu - uBase) * pull + Math.sin(t * 1.45 + seed) * 4.2, -halfLen + 2.5, halfLen - 2.5);
            lv = T.MathUtils.clamp(vBase + (curBv - vBase) * (team === 1 ? 0.44 : 0.30) + Math.cos(t * 1.25 + seed * 1.3) * 3.4, -halfWid + 2.2, halfWid - 2.2);
            stride = 0.82 + 0.24 * Math.sin(t * 2.1 + seed);
            lean = stride * 0.18;
            if (game.interactive && team === 0 && state.iCelebrate > 0) {
              raiseL = 0.70; raiseR = 0.70;
              jump = Math.abs(Math.sin(t * 11.0 + seed)) * 0.48;
              stride = 0.2;
            }
          }

          const wx = cx + lu * ux + lv * vx;
          const wz = cz + lu * uz + lv * vz;
          pose.x = wx; pose.z = wz; pose.y = world.ground(wx, wz) + 0.30;
          pose.yaw = Math.atan2(ball.x - wx, ball.z - wz);
          pose.jump = jump; pose.runPhase = t * 10.2 + seed; pose.stride = stride;
          pose.armL = 0.18; pose.armR = 0.18; pose.raiseL = raiseL; pose.raiseR = raiseR; pose.swingR = 0; pose.lean = lean;
        },
      };
      bucket.athletes.push(athlete);
      venueAthletes.push(athlete);
    }
  }

  venues.push({
    id,
    sport: 'soccer',
    icon: '⚽',
    label,
    cx, cz,
    halfX: alongX ? halfLen : halfWid,
    halfZ: alongX ? halfWid : halfLen,
    halfLen,
    halfWid,
    alongX,
    ux, uz, vx, vz,
    spawnX: cx + 8.5 * ux,
    spawnZ: cz + 8.5 * uz,
    spawnYaw: Math.atan2(ux, -uz), // Facing toward +U opponent goal in attacking third!
    clusterIndex,
    game,
    ball,
    state,
    athletes: venueAthletes,
  });
}

// ---- NEW: PURDUE IM FIELDS 5v5 FLAG FOOTBALL ----
function addFlagFootballGame(bucket, venues, clusterIndex, cfg) {
  const { id, label, cx, cz, halfLen, halfWid, seedBase } = cfg;
  // Crisp readable prolate leather football!
  const ball = { x: cx, y: 1.4, z: cz, radius: 0.21, color: '#a25527', oval: true, yaw: 0, pitch: 0 };
  bucket.balls.push(ball);

  // Field runs N-S: Gold offense drives North (-Z, toward z = cz - 25 goal line),
  // Black defense covers downfield & rushes QB.
  const state = {
    playPhase: 0,
    playIdx: 0,
    qbX: cx,
    qbZ: cz + 14,
    recvIdx: 1,
    catchX: cx,
    catchZ: cz - 8,
    // Interactive play state shared with athletes
    iScrimZ: cz + 5,
    iPlayClock: 0,
    iPhase: 'qb_hold', // 'qb_hold' | 'pass_air' | 'run_after_catch' | 'player_carry' | 'td_pause'
    iTargetSlot: 1,
    iCatchSlot: -1,
    iPlayerX: cx,
    iPlayerZ: cz + 8.5,
    iCelebrate: 0,
  };

  // Route endpoints for Gold receivers (slots 1..4) relative to scrimmage line
  const routes = [
    null, // slot 0 = QB
    { startX: -11.5, dx: 4.5, depth: -18.5, name: 'Left Slant' },
    { startX: 11.5, dx: -5.5, depth: -22.0, name: 'Right Post' },
    { startX: -5.5, dx: -3.5, depth: -28.0, name: 'Deep Left Go' },
    { startX: 5.5, dx: 4.2, depth: -14.5, name: 'Slot Out' },
  ];

  const game = {
    interactive: false,
    update(t, world) {
      const playDur = 5.4;
      const raw = (t + seedBase * 1.19) / playDur;
      const playIdx = Math.floor(raw);
      const u = raw - playIdx;
      state.playIdx = playIdx;
      state.playPhase = u;
      state.recvIdx = 1 + (playIdx % 4);

      const dir = playIdx % 2 === 0 ? -1 : 1; // alternate drives North & South!
      const scrimZ = cz - dir * 11;
      const qbX = cx + Math.sin(playIdx * 1.7) * 2.5;
      const qbZ = scrimZ - dir * 4.5;
      state.qbX = qbX;
      state.qbZ = qbZ;

      const rt = routes[state.recvIdx];
      const rx0 = cx + rt.startX;
      const rx1 = T.MathUtils.clamp(rx0 + rt.dx, cx - halfWid + 2.2, cx + halfWid - 2.2);
      const rz1 = T.MathUtils.clamp(scrimZ + dir * Math.abs(rt.depth), cz - halfLen + 4, cz + halfLen - 4);
      state.catchX = rx1;
      state.catchZ = rz1;

      if (u < 0.34) {
        // QB drops back holding football
        const f = u / 0.34;
        ball.x = qbX + 0.25;
        ball.z = T.MathUtils.lerp(scrimZ, qbZ, f);
        ball.y = world.ground(ball.x, ball.z) + 1.55;
        ball.yaw = dir < 0 ? Math.PI : 0;
        ball.pitch = 0.12;
      } else if (u < 0.68) {
        // High spinning spiral pass arcing downfield!
        const f = (u - 0.34) / 0.34;
        const bx = T.MathUtils.lerp(qbX, rx1, f);
        const bz = T.MathUtils.lerp(qbZ, rz1, f);
        const arc = 4 * f * (1 - f) * 5.2;
        ball.x = bx; ball.z = bz;
        ball.y = world.ground(bx, bz) + 1.65 + arc;
        ball.yaw = Math.atan2(rx1 - qbX, rz1 - qbZ);
        ball.pitch = (0.5 - f) * 0.95;
      } else {
        // Receiver runs after the catch toward the endzone!
        const f = (u - 0.68) / 0.32;
        const runZ = T.MathUtils.clamp(rz1 + dir * f * 12.5, cz - halfLen + 3, cz + halfLen - 3);
        ball.x = rx1 + Math.sin(f * Math.PI) * 1.2;
        ball.z = runZ;
        ball.y = world.ground(ball.x, ball.z) + 1.38 + Math.abs(Math.sin(t * 10)) * 0.08;
        ball.yaw = dir < 0 ? Math.PI : 0;
        ball.pitch = 0;
      }
    },
  };
  bucket.games.push(game);

  const venueAthletes = [];
  for (let team = 0; team < 2; team++) {
    for (let slot = 0; slot < 5; slot++) {
      const seed = seedBase * 37 + team * 19 + slot * 11 + 5;
      const athlete = {
        sport: 'football',
        team,
        slot,
        seed,
        hasRacket: false,
        h: 0.90 + (seed % 5) * 0.032,
        profile: studentProfile(940 + seed),
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          if (game.interactive) {
            // Player takes Gold QB (team 0, slot 0); replaced QB watches from sideline!
            if (team === 0 && slot === 0) {
              const sx = cx + halfWid + 2.2, sz = state.iScrimZ;
              pose.x = sx; pose.z = sz; pose.y = world.ground(sx, sz) + 0.30;
              pose.yaw = Math.atan2(ball.x - sx, ball.z - sz);
              pose.jump = 0; pose.runPhase = t * 2; pose.stride = 0;
              pose.armL = 0.1; pose.armR = 0.1; pose.raiseL = 0.15; pose.raiseR = 0.15; pose.swingR = 0; pose.lean = 0;
              return;
            }
            const scrimZ = state.iScrimZ;
            const pc = state.iPlayClock;
            if (team === 0) {
              // Gold receivers run real routes north (-Z) from line of scrimmage!
              const rt = routes[slot];
              const prog = Math.min(1.0, pc / 3.2);
              const cut = T.MathUtils.smoothstep(prog, 0.32, 0.95);
              let rx = cx + rt.startX + rt.dx * cut;
              let rz = scrimZ + rt.depth * prog;
              if (state.iPhase === 'run_after_catch' && state.iCatchSlot === slot) {
                rx = ball.x;
                rz = ball.z;
              } else if (prog >= 1.0) {
                // Keep drifting open across the endzone/backfield
                rx += Math.sin(t * 2.4 + seed) * 2.8;
              }
              rx = T.MathUtils.clamp(rx, cx - halfWid + 1.8, cx + halfWid - 1.8);
              rz = T.MathUtils.clamp(rz, cz - halfLen + 2.2, cz + halfLen - 2.2);
              pose.x = rx; pose.z = rz; pose.y = world.ground(rx, rz) + 0.30;
              pose.yaw = state.iPhase === 'run_after_catch' && state.iCatchSlot === slot
                ? Math.PI // sprint straight into North endzone!
                : Math.atan2(ball.x - rx, ball.z - rz);
              const celebrating = state.iCelebrate > 0;
              pose.jump = celebrating
                ? Math.abs(Math.sin(t * 11.5 + seed)) * 0.52
                : (state.iPhase === 'pass_air' && state.iTargetSlot === slot) ? 0.45 : 0;
              pose.runPhase = t * 11.2 + seed;
              pose.stride = celebrating ? 0.2 : 0.96;
              pose.armL = 0.22; pose.armR = 0.22;
              pose.raiseL = celebrating || state.iTargetSlot === slot ? 0.70 : 0.25;
              pose.raiseR = celebrating || state.iTargetSlot === slot ? 0.70 : 0.25;
              pose.swingR = 0; pose.lean = celebrating ? 0 : 0.22;
              return;
            }
            // Team 1 (Black) defense: slot 0 rushes QB/carrier, slots 1..4 cover Gold receivers!
            let dx, dz, stride = 0.82;
            if (slot === 0) {
              // Flag rusher chases player/ball carrier
              const rushStartZ = scrimZ - 6.5;
              const chaseF = Math.min(1, pc / 2.8);
              dx = T.MathUtils.lerp(cx, state.iPlayerX, chaseF * 0.72);
              dz = T.MathUtils.lerp(rushStartZ, state.iPlayerZ - 1.2, chaseF * 0.72);
              if (state.iPhase === 'player_carry') {
                dx = T.MathUtils.lerp(dx, state.iPlayerX, 0.35);
                dz = T.MathUtils.lerp(dz, state.iPlayerZ, 0.35);
              }
            } else {
              const rt = routes[slot];
              const prog = Math.min(1.0, pc / 3.4);
              const cut = T.MathUtils.smoothstep(prog, 0.40, 1.0);
              // Defenders trail slightly behind the receiver cut so clean throws are open!
              dx = cx + rt.startX * 0.92 + rt.dx * cut * 0.82 + Math.sin(t * 2.0 + seed) * 1.1;
              dz = scrimZ - 5.5 + rt.depth * prog * 0.86;
              if (state.iPhase === 'run_after_catch') {
                dx = T.MathUtils.lerp(dx, ball.x, 0.25);
                dz = T.MathUtils.lerp(dz, ball.z, 0.25);
              }
            }
            dx = T.MathUtils.clamp(dx, cx - halfWid + 1.8, cx + halfWid - 1.8);
            dz = T.MathUtils.clamp(dz, cz - halfLen + 2.2, cz + halfLen - 2.2);
            pose.x = dx; pose.z = dz; pose.y = world.ground(dx, dz) + 0.30;
            pose.yaw = Math.atan2(ball.x - dx, ball.z - dz);
            pose.jump = 0; pose.runPhase = t * 9.4 + seed; pose.stride = stride;
            pose.armL = 0.2; pose.armR = 0.2; pose.raiseL = 0.35; pose.raiseR = 0.35; pose.swingR = 0; pose.lean = 0.14;
            return;
          }

          // Ambient 5v5 IM Flag Football animation
          const dir = state.playIdx % 2 === 0 ? -1 : 1;
          const u = state.playPhase;
          const scrimZ = cz - dir * 11;
          let px, pz, jump = 0, raiseL = 0.2, raiseR = 0.2, stride = 0.82;
          if (team === 0 && slot === 0) {
            px = state.qbX;
            pz = u < 0.34 ? T.MathUtils.lerp(scrimZ, state.qbZ, u / 0.34) : state.qbZ;
            stride = u < 0.34 ? 0.65 : 0.12;
            if (u >= 0.28 && u <= 0.42) { raiseR = 0.95; raiseL = 0.45; }
          } else if (team === 0) {
            const rt = routes[slot];
            const prog = Math.min(1, u / 0.68);
            const cut = T.MathUtils.smoothstep(prog, 0.30, 0.95);
            px = cx + rt.startX + rt.dx * cut;
            pz = scrimZ + dir * Math.abs(rt.depth) * prog;
            if (slot === state.recvIdx && u >= 0.62) {
              if (u < 0.74) { jump = Math.sin(((u - 0.62) / 0.12) * Math.PI) * 0.55; raiseL = 0.95; raiseR = 0.95; }
              else {
                const rf = (u - 0.68) / 0.32;
                pz = T.MathUtils.clamp(state.catchZ + dir * rf * 12.5, cz - halfLen + 3, cz + halfLen - 3);
              }
            }
          } else if (slot === 0) {
            // Pass rusher
            const rushF = Math.min(1, u / 0.45);
            px = T.MathUtils.lerp(cx + 1.2, state.qbX, rushF * 0.8);
            pz = T.MathUtils.lerp(scrimZ + dir * 5.5, state.qbZ + dir * 1.8, rushF);
            raiseL = 0.6; raiseR = 0.6;
          } else {
            const rt = routes[slot];
            const prog = Math.min(1, u / 0.72);
            const cut = T.MathUtils.smoothstep(prog, 0.38, 1.0);
            px = cx + rt.startX * 0.94 + rt.dx * cut * 0.88;
            pz = scrimZ + dir * (5.2 + Math.abs(rt.depth) * prog * 0.86);
            if (slot === state.recvIdx && u > 0.68) {
              const rf = (u - 0.68) / 0.32;
              pz = T.MathUtils.lerp(pz, state.catchZ + dir * rf * 11.5, 0.5);
            }
          }
          px = T.MathUtils.clamp(px, cx - halfWid + 1.8, cx + halfWid - 1.8);
          pz = T.MathUtils.clamp(pz, cz - halfLen + 2.2, cz + halfLen - 2.2);
          pose.x = px; pose.z = pz; pose.y = world.ground(px, pz) + 0.30;
          pose.yaw = Math.atan2(ball.x - px, ball.z - pz);
          pose.jump = jump; pose.runPhase = t * 9.4 + seed; pose.stride = stride;
          pose.armL = 0.18; pose.armR = 0.18; pose.raiseL = raiseL; pose.raiseR = raiseR; pose.swingR = 0; pose.lean = 0.15;
        },
      };
      bucket.athletes.push(athlete);
      venueAthletes.push(athlete);
    }
  }

  venues.push({
    id,
    sport: 'football',
    icon: '🏈',
    label,
    cx, cz,
    halfX: halfWid,
    halfZ: halfLen,
    halfLen,
    halfWid,
    routes,
    spawnX: cx,
    spawnZ: cz + 8.5,
    spawnYaw: 0, // Facing North (-Z) downfield toward receivers & painted Black/Gold endzone!
    clusterIndex,
    game,
    ball,
    state,
    athletes: venueAthletes,
  });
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
  const audio = createSportsAudio();

  // ---- 1. STATIC IM SOCCER PITCHES, IM FLAG FOOTBALL FIELD & REC COURT FLOODLIGHT TOWERS ----
  const staticBatch = makeStaticBatch();
  const netParts = [];
  const lampParts = [];
  const poolParts = [];

  const drawSoccerPitch = (cx, cz, halfL, halfW, alongX) => {
    const ux = alongX ? 1 : 0, uz = alongX ? 0 : 1;
    const vx = alongX ? 0 : 1, vz = alongX ? 1 : 0;
    const pt = (u, v) => [cx + u * ux + v * vx, cz + u * uz + v * vz];
    // Lush alternating mowed stadium-green turf stripes (merged into staticBatch -> 0 extra draw calls!)
    const stripes = 12;
    const stripeLen = (halfL * 2) / stripes;
    for (let si = 0; si < stripes; si++) {
      const uMid = -halfL + (si + 0.5) * stripeLen;
      const col = si % 2 === 0 ? '#3b7b37' : '#4a8e42';
      addTerrainStrip(staticBatch, world, pt(uMid, -halfW - 0.6), pt(uMid, halfW + 0.6), stripeLen + 0.08, 0.252, col);
    }
    const line = (a, b, w = 0.19) => addTerrainStrip(staticBatch, world, a, b, w, 0.278, '#f5f8fa');
    line(pt(-halfL, -halfW), pt(halfL, -halfW), 0.22);
    line(pt(-halfL, halfW), pt(halfL, halfW), 0.22);
    line(pt(-halfL, -halfW), pt(-halfL, halfW), 0.22);
    line(pt(halfL, -halfW), pt(halfL, halfW), 0.22);
    line(pt(0, -halfW), pt(0, halfW), 0.20);
    // Center circle & center kickoff spot
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
      line(pt(Math.cos(a0) * 7.2, Math.sin(a0) * 7.2), pt(Math.cos(a1) * 7.2, Math.sin(a1) * 7.2));
    }
    line(pt(-0.35, 0), pt(0.35, 0), 0.70);
    for (const s of [-1, 1]) {
      const gU = s * halfL, pU = s * (halfL - 11.5), box6U = s * (halfL - 4.8);
      // 18-yard penalty box & 6-yard goal box + penalty spot
      line(pt(gU, -12.5), pt(pU, -12.5));
      line(pt(gU, 12.5), pt(pU, 12.5));
      line(pt(pU, -12.5), pt(pU, 12.5));
      line(pt(gU, -6.2), pt(box6U, -6.2));
      line(pt(gU, 6.2), pt(box6U, 6.2));
      line(pt(box6U, -6.2), pt(box6U, 6.2));
      line(pt(s * (halfL - 8.2) - 0.26, 0), pt(s * (halfL - 8.2) + 0.26, 0), 0.52);
      const [gx, gz] = pt(gU, 0);
      const faceYaw = Math.atan2(-s * ux, -s * uz);
      addSoccerGoal(staticBatch, netParts, world, gx, gz, faceYaw);
      // Corner flags with Purdue Old Gold pennants
      for (const cv of [-halfW, halfW]) {
        const [fx, fz] = pt(gU, cv);
        const fy = world.ground(fx, fz) + 0.26;
        staticBatch.cyl(0.03, 0.03, 1.38, fx, fy + 0.69, fz, '#f0f2f4', 5);
        staticBatch.box(0.42, 0.28, 0.04, fx + 0.21 * ux, fy + 1.24, fz + 0.21 * uz, '#d9be7a', faceYaw);
      }
    }
  };
  drawSoccerPitch(-1098, -6, 34, 21, false);
  drawSoccerPitch(-1112, -90, 32, 20, true);

  // Purdue IM Flag Football Field (-1208, -8, 70m N-S x 36m E-W with mowed turf stripes, painted Purdue endzones, yard lines & 8 pylons!)
  const drawFlagFootballField = (cx, cz, halfL, halfW) => {
    const pt = (u, v) => [cx + v, cz + u];
    // Alternating mowed 10-yard green turf bands across the field of play (-25..+25)
    for (let u = -25; u < 25; u += 5) {
      const idx = Math.round((u + 25) / 5);
      const col = idx % 2 === 0 ? '#3a7936' : '#498c41';
      addTerrainStrip(staticBatch, world, pt(u + 2.5, -halfW - 0.5), pt(u + 2.5, halfW + 0.5), 5.08, 0.252, col);
    }
    // Bold painted Purdue End Zones (North = Matte Black with Gold border, South = Old Gold with Black border!)
    addTerrainStrip(staticBatch, world, pt(-30.0, -halfW), pt(-30.0, halfW), 10.0, 0.256, '#1c2028');
    addTerrainStrip(staticBatch, world, pt(30.0, -halfW), pt(30.0, halfW), 10.0, 0.256, '#b89c62');
    // Midfield Old Gold Purdue accent diamond/stripe
    addTerrainStrip(staticBatch, world, pt(0, -3.2), pt(0, 3.2), 2.4, 0.262, '#cfb991');
    const line = (a, b, w = 0.20, col = '#f6f8f4') => addTerrainStrip(staticBatch, world, a, b, w, 0.278, col);
    // Sidelines & endlines
    line(pt(-halfL, -halfW), pt(halfL, -halfW), 0.24);
    line(pt(-halfL, halfW), pt(halfL, halfW), 0.24);
    line(pt(-halfL, -halfW), pt(-halfL, halfW), 0.24);
    line(pt(halfL, -halfW), pt(halfL, halfW), 0.24);
    // Goal lines (bold Gold/White) and 10-yard stripes (-20..+20)
    line(pt(-25, -halfW), pt(-25, halfW), 0.34, '#e6cb86');
    line(pt(25, -halfW), pt(25, halfW), 0.34, '#1b1f26');
    for (const u of [-20, -15, -10, -5, 0, 5, 10, 15, 20]) {
      line(pt(u, -halfW), pt(u, halfW), u === 0 ? 0.26 : 0.16);
    }
    // Crisp hash ticks every 5 yards
    for (let u = -22.5; u <= 22.5; u += 2.5) {
      for (const hSide of [-5.2, 5.2]) {
        line(pt(u, hSide - 0.55), pt(u, hSide + 0.55), 0.14);
      }
    }
    // 8 bright orange corner endzone pylons
    for (const u of [-halfL, -25, 25, halfL]) {
      for (const v of [-halfW, halfW]) {
        const px = cx + v, pz = cz + u;
        const py = world.ground(px, pz) + 0.26;
        staticBatch.box(0.16, 0.62, 0.16, px, py + 0.31, pz, '#ff6218');
      }
    }
  };
  drawFlagFootballField(-1208, -8, 35, 18);

  // Floodlight towers: Tommy Johnston Park basketball court
  addFloodlightPole(staticBatch, lampParts, poolParts, world, 476.5, 751.4, 485.2, 761.2, 9.5, 14.5, 1.4);
  addFloodlightPole(staticBatch, lampParts, poolParts, world, 493.8, 751.4, 485.2, 761.2, 9.5, 14.5, 1.4);

  // Floodlight towers: CoRec Courts, IM Soccer Fields & IM Flag Football Field
  const corecLights = [
    [-874.2, -53.8, -890.1, -53.8, 11.5, 16.5, 1.8],    // CoRec BBall South
    [-874.2, -76.3, -890.1, -76.3, 11.5, 16.5, 1.8],    // CoRec BBall North
    [-839.2, 27.0, -845.0, 27.0, 10.5, 15.5, 1.6],      // CoRec East Sand Volleyball
    [-1002.2, 24.8, -996.2, 24.8, 10.5, 15.5, 1.6],     // CoRec West Sand Volleyball
    [-936.0, 10.5, -936.0, -7.9, 11.5, 17.5, 2.0],      // CoRec Tennis North bank
    [-952.5, 11.5, -952.5, 29.0, 11.5, 22.0, 2.4],      // CoRec Tennis South bank (covers #187-#190)
    [-1073.5, -24.0, -1098.0, -6.0, 16.0, 26.0, 3.0],   // IM Field South NE tower
    [-1122.5, 12.0, -1098.0, -6.0, 16.0, 26.0, 3.0],    // IM Field South SW tower
    [-1092.0, -113.5, -1112.0, -90.0, 16.0, 26.0, 3.0], // IM Field North NE tower
    [-1132.0, -66.5, -1112.0, -90.0, 16.0, 26.0, 3.0],  // IM Field North SW tower
    [-1186.0, -28.0, -1208.0, -8.0, 16.0, 26.0, 3.0],   // IM Flag Football NE tower
    [-1230.0, 12.0, -1208.0, -8.0, 16.0, 26.0, 3.0],    // IM Flag Football SW tower
  ];
  for (const [x, z, ax, az, h, pr, bw] of corecLights) {
    addFloodlightPole(staticBatch, lampParts, poolParts, world, x, z, ax, az, h, pr, bw);
  }

  const staticGroup = new T.Group();
  staticGroup.name = 'Campus Rec Floodlights and IM Fields';
  scene.add(staticGroup);

  const staticMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12 });
  const staticMesh = staticBatch.finish('IM Fields and Rec Floodlight Poles', staticMat);
  if (staticMesh) staticGroup.add(staticMesh);

  let goalNetMesh = null, goalNetMat = null, goalNetTex = null;
  if (netParts.length) {
    const ng = mergeGeometries(netParts);
    for (const p of netParts) p.dispose();
    goalNetTex = createNetTexture();
    goalNetMat = new T.MeshLambertMaterial({
      map: goalNetTex, color: '#ffffff', transparent: true, opacity: 0.72, side: T.DoubleSide, depthWrite: false,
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
      color: '#dce4ee', emissive: new T.Color('#f7fbff'), emissiveIntensity: 0.08, roughness: 0.3,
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
      map: poolTex, color: '#f2f7ff', transparent: true, opacity: 0, blending: T.AdditiveBlending,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    });
    poolMesh = new T.Mesh(pg, poolMat);
    poolMesh.name = 'Rec Court and IM Field Night Light Pools';
    poolMesh.visible = false;
    poolMesh.matrixAutoUpdate = false;
    poolMesh.updateMatrix();
    staticGroup.add(poolMesh);
  }

  // ---- 2. BUILD THE 3 ANIMATED ATHLETE CLUSTERS & REGISTER ALL 18 PLAYABLE VENUES ----
  const venues = [];

  // Cluster 0: Tommy Johnston Neighborhood Park Pickup Basketball (4v4)
  const johnstonCfg = {
    name: 'Tommy Johnston Park Basketball Activity',
    cx: 485.2, cz: 761.2, radius: 135,
    athletes: [], balls: [], games: [],
  };
  addBasketballGame(johnstonCfg, venues, 0, {
    id: 'bball-johnston', label: 'Johnston Park Basketball (4v4)',
    cx: 485.2, cz: 761.2, halfLen: 12.6, halfWid: 7.4, rimOffset: 12.65, rimHeight: 3.05, playersPerTeam: 4, seedBase: 1,
  });

  // Cluster 1: CoRec Outdoor Courts (2 BBall, 4 Sand VBall, ALL 6 Tennis) + IM Fields (2 Soccer + 1 Flag Football)
  const corecImCfg = {
    name: 'CoRec Outdoor Courts and IM Fields Activities',
    cx: -1035, cz: -18, radius: 365,
    athletes: [], balls: [], games: [],
  };
  // CoRec Outdoor Basketball (#41 South 4v4 & #40 North 3v3)
  addBasketballGame(corecImCfg, venues, 1, {
    id: 'bball-41', label: 'CoRec Basketball South (4v4)',
    cx: -890.1, cz: -53.8, halfLen: 12.2, halfWid: 7.0, rimOffset: 11.3, rimHeight: 2.98, playersPerTeam: 4, seedBase: 2,
  });
  addBasketballGame(corecImCfg, venues, 1, {
    id: 'bball-40', label: 'CoRec Basketball North (3v3)',
    cx: -890.1, cz: -76.3, halfLen: 12.3, halfWid: 6.9, rimOffset: 11.3, rimHeight: 2.98, playersPerTeam: 3, seedBase: 3,
  });
  // CoRec Sand Volleyball (#192, #193 East; #50, #191 West)
  addVolleyballGame(corecImCfg, venues, 1, {
    id: 'vball-192', label: 'CoRec Sand Volleyball E1 (3v3)',
    cx: -845.0, cz: 15.1, halfW: 3.8, halfL: 7.4, playersPerTeam: 3, seedBase: 4,
  });
  addVolleyballGame(corecImCfg, venues, 1, {
    id: 'vball-193', label: 'CoRec Sand Volleyball E2 (2v2)',
    cx: -844.8, cz: 39.3, halfW: 3.8, halfL: 7.4, playersPerTeam: 2, seedBase: 5,
  });
  addVolleyballGame(corecImCfg, venues, 1, {
    id: 'vball-50', label: 'CoRec Sand Volleyball W1 (3v3)',
    cx: -996.0, cz: 13.4, halfW: 3.8, halfL: 7.4, playersPerTeam: 3, seedBase: 6,
  });
  addVolleyballGame(corecImCfg, venues, 1, {
    id: 'vball-191', label: 'CoRec Sand Volleyball W2 (2v2)',
    cx: -996.4, cz: 36.2, halfW: 3.8, halfL: 7.4, playersPerTeam: 2, seedBase: 7,
  });
  // ALL 6 CoRec Tennis Courts (#51, #186, #187, #188, #189, AND #190!)
  addTennisGame(corecImCfg, venues, 1, {
    id: 'tennis-51', label: 'CoRec Tennis Court 1 (Doubles)',
    cx: -943.3, cz: -7.9, doubles: true, seedBase: 8,
  });
  addTennisGame(corecImCfg, venues, 1, {
    id: 'tennis-186', label: 'CoRec Tennis Court 2 (Singles)',
    cx: -928.6, cz: -7.9, doubles: false, seedBase: 9,
  });
  addTennisGame(corecImCfg, venues, 1, {
    id: 'tennis-187', label: 'CoRec Tennis Court 3 (Singles)',
    cx: -928.5, cz: 29.0, doubles: false, seedBase: 10,
  });
  addTennisGame(corecImCfg, venues, 1, {
    id: 'tennis-188', label: 'CoRec Tennis Court 4 (Doubles)',
    cx: -943.2, cz: 28.8, doubles: true, seedBase: 11,
  });
  addTennisGame(corecImCfg, venues, 1, {
    id: 'tennis-189', label: 'CoRec Tennis Court 5 (Singles)',
    cx: -961.9, cz: 28.9, doubles: false, seedBase: 12,
  });
  addTennisGame(corecImCfg, venues, 1, {
    id: 'tennis-190', label: 'CoRec Tennis Court 6 (Doubles)',
    cx: -976.5, cz: 28.8, doubles: true, seedBase: 15,
  });
  // Purdue IM Fields Soccer — South 7v7 (-1098, -6) & North 5v5 (-1112, -90)
  // Match halfLen/halfWid exactly to drawSoccerPitch (34x21 South, 32x20 North) so goal lines align with 3D goal posts
  addSoccerGame(corecImCfg, venues, 1, {
    id: 'soccer-south', label: 'IM Fields Soccer South (7v7)',
    cx: -1098, cz: -6, halfLen: 34, halfWid: 21, alongX: false, playersPerTeam: 7, seedBase: 13,
  });
  addSoccerGame(corecImCfg, venues, 1, {
    id: 'soccer-north', label: 'IM Fields Soccer North (5v5)',
    cx: -1112, cz: -90, halfLen: 32, halfWid: 20, alongX: true, playersPerTeam: 5, seedBase: 14,
  });
  // NEW: Purdue IM Fields Flag Football — 5v5 (-1208, -8, west of IM track on pure open turf!)
  addFlagFootballGame(corecImCfg, venues, 1, {
    id: 'im-football', label: 'IM Fields Flag Football (5v5)',
    cx: -1208, cz: -8, halfLen: 35, halfWid: 18, seedBase: 16,
  });

  // Cluster 2: Pickett Memorial Park Sand Volleyball (2 side-by-side lighted beach courts right by IM Fields!)
  const pickettCfg = {
    name: 'Pickett Park Sand Volleyball Activities',
    cx: -1320.7, cz: -231.6, radius: 145,
    athletes: [], balls: [], games: [],
  };
  addVolleyballGame(pickettCfg, venues, 2, {
    id: 'vball-pickett-w', label: 'Pickett Sand Volleyball W (2v2)',
    cx: -1327.6, cz: -231.6, halfW: 4.2, halfL: 8.4, playersPerTeam: 2, seedBase: 17,
  });
  addVolleyballGame(pickettCfg, venues, 2, {
    id: 'vball-pickett-e', label: 'Pickett Sand Volleyball E (3v3)',
    cx: -1313.8, cz: -231.6, halfW: 4.2, halfL: 8.4, playersPerTeam: 3, seedBase: 18,
  });

  const clusters = [
    createVenueCluster(scene, world, johnstonCfg, athleteMat, ballMat, racketMat),
    createVenueCluster(scene, world, corecImCfg, athleteMat, ballMat, racketMat),
    createVenueCluster(scene, world, pickettCfg, athleteMat, ballMat, racketMat),
  ];

  // ---- 3. INTERACTIVE VISUAL AIDS (0 draw calls when not playing a sport!) ----
  const ringGeo = new T.RingGeometry(0.68, 0.96, 24).rotateX(-Math.PI * 0.5);
  const ringMat = new T.MeshBasicMaterial({
    color: '#f2cf78', transparent: true, opacity: 0.84, side: T.DoubleSide, depthWrite: false,
  });
  const targetRing = new T.Mesh(ringGeo, ringMat);
  targetRing.visible = false;
  targetRing.name = 'IM Sports Target Ring';
  scene.add(targetRing);

  const playerRacketGeo = makeRacketGeometry();
  const playerRacketMat = new T.MeshStandardMaterial({ color: '#d4b770', roughness: 0.4, metalness: 0.45 });
  const playerRacket = new T.Mesh(playerRacketGeo, playerRacketMat);
  playerRacket.visible = false;
  playerRacket.name = 'Player Tennis Racket';
  scene.add(playerRacket);

  // Dynamic 18-point kinetic comet trail behind soccer strikes, football spirals & jumpers (0 draw calls when idle!)
  const TRAIL_N = 18;
  const trailGeo = new T.SphereGeometry(0.085, 8, 6);
  const trailMat = new T.MeshBasicMaterial({ color: '#f7dc8e', transparent: true, opacity: 0.78, depthWrite: false });
  const trailInst = new T.InstancedMesh(trailGeo, trailMat, TRAIL_N);
  trailInst.visible = false;
  trailInst.frustumCulled = false;
  trailInst.name = 'IM Sports Kinetic Ball Trail';
  scene.add(trailInst);
  const trailPts = Array.from({ length: TRAIL_N }, () => ({ x: 0, y: -999, z: 0, life: 0 }));
  let trailHead = 0;
  let trailSampleAcc = 0;

  // Dynamic 28-piece Gold & White celebration confetti burst on Goals & Touchdowns (0 draw calls when idle!)
  const BURST_N = 28;
  const burstGeo = new T.BoxGeometry(0.20, 0.13, 0.04);
  const burstMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false });
  const burstInst = new T.InstancedMesh(burstGeo, burstMat, BURST_N);
  burstInst.visible = false;
  burstInst.frustumCulled = false;
  burstInst.name = 'IM Sports Goal & Touchdown Confetti Burst';
  {
    const bCol = new T.Color();
    const palette = ['#f5d57a', '#cfb991', '#ffffff', '#ffcf5c', '#20242c'];
    for (let i = 0; i < BURST_N; i++) burstInst.setColorAt(i, bCol.set(palette[i % palette.length]));
    if (burstInst.instanceColor) burstInst.instanceColor.needsUpdate = true;
  }
  scene.add(burstInst);
  const burstParticles = Array.from({ length: BURST_N }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0 }));
  let burstAge = -1;
  const fxDummy = new T.Object3D();

  function triggerScoreBurst(bx, by, bz) {
    burstAge = 0;
    for (let i = 0; i < BURST_N; i++) {
      const ang = (i / BURST_N) * Math.PI * 2 + (i % 3) * 0.21;
      const spd = 2.4 + (i % 5) * 1.15;
      const p = burstParticles[i];
      p.x = bx; p.y = by + 0.5; p.z = bz;
      p.vx = Math.cos(ang) * spd;
      p.vy = 4.8 + (i % 4) * 1.45;
      p.vz = Math.sin(ang) * spd;
      p.rx = i * 0.7; p.ry = i * 1.1;
    }
    burstInst.visible = true;
  }

  function resetTrail() {
    for (let i = 0; i < TRAIL_N; i++) trailPts[i].life = 0;
    trailInst.visible = false;
    trailSampleAcc = 0;
  }

  // ---- 4. INTERACTIVE PLAYABLE MATCH CONTROLLER (ALL 18 VENUES!) ----
  let activeVenue = null;
  let match = null;
  let swingAnim = 0;

  function makeFreshMatch(v) {
    const base = {
      youScore: 0,
      oppScore: 0,
      youGames: 0,
      oppGames: 0,
      streak: 0,
      phase: 'ready',
      phaseT: 0,
      dur: 1.2,
      callout: '',
      actionLabel: 'Play',
      canAct: true,
      // Ball flight endpoints
      sx: v.cx, sy: 1, sz: v.cz,
      ex: v.cx, ey: 1, ez: v.cz,
      arcH: 1.6,
      // Free-roam ball velocity (soccer / basketball / football)
      vx: 0, vy: 0, vz: 0,
      holder: 'player', // 'player' | 'free' | 'opp' | 'teammate'
      holderSlot: 0,
      down: 1,
      yardsToGo: 10,
      scrimZ: v.cz + 12,
      shotWillScore: false,
      shotPts: 2,
      oppCanReturn: true,
      targetX: v.cx, targetZ: v.cz,
      showRing: false,
    };

    if (v.sport === 'tennis') {
      base.phase = 'serve_ready';
      base.callout = 'Your serve! Move behind the baseline & press X or Space to serve.';
      base.actionLabel = 'Serve';
    } else if (v.sport === 'volleyball') {
      base.phase = 'serve_ready';
      base.callout = 'Your serve! Press X or Space to launch it over the net.';
      base.actionLabel = 'Serve';
    } else if (v.sport === 'soccer') {
      base.phase = 'live';
      base.holder = 'player';
      base.goalSide = 1;
      base.callout = 'Dribble with WASD toward the gold-ring goal & press X to shoot (or walk it in)!';
      base.actionLabel = 'Shoot / Pass';
      v.ball.x = v.spawnX + v.ux * 0.9;
      v.ball.z = v.spawnZ + v.uz * 0.9;
      v.ball.y = world.ground(v.ball.x, v.ball.z) + 0.44;
    } else if (v.sport === 'football') {
      base.phase = 'qb_hold';
      base.scrimZ = v.cz + 5;
      base.down = 1;
      base.jukeT = 0;
      v.state.iScrimZ = base.scrimZ;
      v.state.iPlayClock = 0;
      v.state.iPhase = 'qb_hold';
      v.state.iCelebrate = 0;
      base.callout = '1st Down! Aim at an open Gold receiver (ring) & press X to throw, or sprint for 6!';
      base.actionLabel = 'Throw Pass';
    } else if (v.sport === 'basketball') {
      base.phase = 'live';
      base.holder = 'player';
      base.callout = 'Dribble toward the East hoop & press X to shoot (outside 6.2m = 3PT)!';
      base.actionLabel = 'Shoot';
    }
    return base;
  }

  function distToVenueRect(v, px, pz) {
    const dx = Math.max(0, Math.abs(px - v.cx) - v.halfX);
    const dz = Math.max(0, Math.abs(pz - v.cz) - v.halfZ);
    return Math.hypot(dx, dz);
  }

  function findNearestVenue(playerPos, maxMargin = 7.5) {
    if (!playerPos) return null;
    let best = null, bestDist = maxMargin;
    for (let i = 0; i < venues.length; i++) {
      const v = venues[i];
      const d = distToVenueRect(v, playerPos.x, playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  function joinVenue(v, notify) {
    if (!v) return null;
    if (activeVenue && activeVenue !== v) leaveGame(null, true);
    activeVenue = v;
    v.game.interactive = true;
    match = makeFreshMatch(v);
    swingAnim = 0;
    resetTrail();
    burstAge = -1;
    burstInst.visible = false;
    if (v.state) { v.state.iCelebrate = 0; if ('iOppKeeperDive' in v.state) v.state.iOppKeeperDive = 0; }
    audio.unlock();
    if (notify) notify(`${v.icon} Joined ${v.label}!`);
    return {
      ok: true,
      venue: v,
      spawnX: v.spawnX,
      spawnZ: v.spawnZ,
      spawnYaw: v.spawnYaw,
    };
  }

  function leaveGame(notify, silent = false) {
    if (!activeVenue) return false;
    const prev = activeVenue;
    prev.game.interactive = false;
    activeVenue = null;
    match = null;
    targetRing.visible = false;
    playerRacket.visible = false;
    resetTrail();
    burstAge = -1;
    burstInst.visible = false;
    if (prev.state) { prev.state.iCelebrate = 0; if ('iOppKeeperDive' in prev.state) prev.state.iOppKeeperDive = 0; }
    if (!silent && notify) notify(`Left ${prev.label}.`);
    return true;
  }

  function toggleJoin(playerPos, notify) {
    if (activeVenue) {
      leaveGame(notify, false);
      return { ok: true, joined: false };
    }
    const near = findNearestVenue(playerPos);
    if (!near) return { ok: false, joined: false };
    const res = joinVenue(near, notify);
    return { ...res, joined: true };
  }

  function scoreTennisPoint(playerWon, msg, notify) {
    if (playerWon) {
      match.youScore++;
      match.streak++;
      audio.play('score', 0.55);
      if (match.youScore >= 4 && match.youScore - match.oppScore >= 2) {
        match.youGames++;
        match.youScore = 0;
        match.oppScore = 0;
        match.callout = `GAME PURDUE! ${msg} (Games ${match.youGames}-${match.oppGames})`;
        if (notify) notify(`🎾 Game won! (${match.youGames}-${match.oppGames})`);
      } else {
        match.callout = `${msg} · Point You!`;
      }
    } else {
      match.oppScore++;
      match.streak = 0;
      audio.play('miss', 0.45);
      if (match.oppScore >= 4 && match.oppScore - match.youScore >= 2) {
        match.oppGames++;
        match.youScore = 0;
        match.oppScore = 0;
        match.callout = `Game opponent! ${msg} (Games ${match.youGames}-${match.oppGames})`;
      } else {
        match.callout = `${msg} · Point Opponent.`;
      }
    }
    match.phase = 'point_pause';
    match.phaseT = 0;
    match.dur = 1.15;
    match.showRing = false;
  }

  function scoreVolleyballPoint(playerWon, msg, notify) {
    if (playerWon) {
      match.youScore++;
      match.streak++;
      audio.play('score', 0.55);
      if (match.youScore >= 7 && match.youScore - match.oppScore >= 2) {
        match.youGames++;
        match.callout = `SET WON! ${msg} (Sets ${match.youGames}-${match.oppGames})`;
        if (notify) notify(`🏐 Set won! (${match.youGames}-${match.oppGames})`);
        match.youScore = 0;
        match.oppScore = 0;
      } else {
        match.callout = `${msg} · Point Gold!`;
      }
    } else {
      match.oppScore++;
      match.streak = 0;
      audio.play('miss', 0.45);
      if (match.oppScore >= 7 && match.oppScore - match.youScore >= 2) {
        match.oppGames++;
        match.callout = `Opponent takes the set! (${match.youGames}-${match.oppGames})`;
        match.youScore = 0;
        match.oppScore = 0;
      } else {
        match.callout = `${msg} · Point Black.`;
      }
    }
    match.phase = 'point_pause';
    match.phaseT = 0;
    match.dur = 1.15;
    match.showRing = false;
  }

  function triggerAction(playerPos, playerYaw, notify) {
    if (!activeVenue || !match) return { acted: false };
    const v = activeVenue;
    const b = v.ball;
    const lookX = Math.sin(playerYaw);
    const lookZ = -Math.cos(playerYaw);
    audio.unlock();

    // ---- 1. TENNIS ACTION ----
    if (v.sport === 'tennis') {
      if (match.phase === 'serve_ready') {
        swingAnim = 1.0;
        audio.play('tennis', 0.65);
        const aimOff = T.MathUtils.clamp(lookX * 4.2, -3.6, 3.6);
        match.sx = playerPos.x + 0.25;
        match.sz = playerPos.z - 0.35;
        match.ex = T.MathUtils.clamp(v.cx + aimOff, v.cx - 3.9, v.cx + 3.9);
        match.ez = v.cz - 8.8;
        match.phase = 'to_opp';
        match.phaseT = 0;
        match.dur = 1.08;
        match.oppCanReturn = Math.abs(match.ex - v.state.iOppX) < 5.6;
        match.callout = 'Clean serve over the net!';
        match.showRing = false;
        return { acted: true, type: 'swing' };
      }
      if (match.phase === 'to_player') {
        const u = match.phaseT / Math.max(0.01, match.dur);
        const distBall = Math.hypot(playerPos.x - b.x, playerPos.z - b.z);
        const distLand = Math.hypot(playerPos.x - match.ex, playerPos.z - match.ez);
        if (u >= 0.38 && (distBall <= 4.3 || distLand <= 3.9)) {
          swingAnim = 1.0;
          audio.play('tennis', 0.68);
          const sweet = u >= 0.60 && u <= 0.92 && Math.min(distBall, distLand) <= 2.4;
          const aimOff = T.MathUtils.clamp(lookX * 5.2 + (sweet ? (lookX >= 0 ? 0.9 : -0.9) : 0), -4.1, 4.1);
          match.sx = b.x; match.sz = b.z;
          match.ex = T.MathUtils.clamp(v.cx + aimOff, v.cx - 4.1, v.cx + 4.1);
          match.ez = v.cz - (sweet ? 9.5 : 8.4);
          match.phase = 'to_opp';
          match.phaseT = 0;
          match.dur = sweet ? 0.84 : 1.08;
          // Sweet-spot cross-court winners beat the opponent cleanly!
          const oppDist = Math.abs(match.ex - v.state.iOppX);
          match.oppCanReturn = !(sweet && oppDist > 3.2) && oppDist < 6.0;
          match.callout = sweet ? 'CRUSHED WINNER! Watch the corner!' : 'Solid return over the net!';
          match.showRing = false;
          return { acted: true, type: 'swing' };
        }
        swingAnim = 0.7;
        match.callout = 'Move closer to the gold bounce ring & swing as it arrives!';
        return { acted: true, type: 'swing' };
      }
      return { acted: false };
    }

    // ---- 2. VOLLEYBALL ACTION ----
    if (v.sport === 'volleyball') {
      if (match.phase === 'serve_ready') {
        audio.play('volleyball', 0.65);
        match.sx = playerPos.x; match.sz = playerPos.z - 0.3;
        match.ex = T.MathUtils.clamp(v.cx + lookX * 3.0, v.cx - v.halfX + 0.8, v.cx + v.halfX - 0.8);
        match.ez = v.cz - 4.8;
        match.phase = 'to_opp';
        match.phaseT = 0;
        match.dur = 1.25;
        match.oppCanReturn = true;
        match.callout = 'Jump serve over the net!';
        match.showRing = false;
        return { acted: true, type: 'swing' };
      }
      if (match.phase === 'to_player_dig') {
        const u = match.phaseT / Math.max(0.01, match.dur);
        const dist = Math.min(Math.hypot(playerPos.x - b.x, playerPos.z - b.z), Math.hypot(playerPos.x - match.ex, playerPos.z - match.ez));
        if (u >= 0.42 && dist <= 4.1) {
          audio.play('volleyball', 0.62);
          match.sx = b.x; match.sz = b.z;
          match.ex = v.state.iSetterX;
          match.ez = v.state.iSetterZ;
          match.phase = 'to_setter';
          match.phaseT = 0;
          match.dur = 0.78;
          match.callout = 'Clean dig! Partner setting you up at the net!';
          match.showRing = false;
          return { acted: true, type: 'catch' };
        }
        match.callout = 'Step onto the gold sand ring as the ball drops!';
        return { acted: true, type: 'catch' };
      }
      if (match.phase === 'spike_window') {
        const u = match.phaseT / Math.max(0.01, match.dur);
        const dist = Math.hypot(playerPos.x - match.ex, playerPos.z - match.ez);
        if (u >= 0.32 && dist <= 4.3) {
          audio.play('volleyball', 0.72);
          const sweet = u >= 0.50 && u <= 0.90 && dist <= 2.6;
          match.sx = b.x; match.sz = b.z;
          match.ex = T.MathUtils.clamp(v.cx + lookX * 3.4, v.cx - v.halfX + 0.7, v.cx + v.halfX - 0.7);
          match.ez = v.cz - (sweet ? 5.6 : 4.2);
          match.phase = 'to_opp';
          match.phaseT = 0;
          match.dur = sweet ? 0.74 : 1.08;
          match.oppCanReturn = !(sweet && Math.abs(match.ex - v.state.iOppTargetX) > 2.2);
          match.callout = sweet ? 'MONSTER SPIKE!' : 'Tipped over the block!';
          match.showRing = false;
          return { acted: true, type: 'swing' };
        }
        match.callout = 'Approach the net ring & press X/Space to spike!';
        return { acted: true, type: 'swing' };
      }
      return { acted: false };
    }

    // ---- 3. IM SOCCER ACTION ----
    if (v.sport === 'soccer') {
      if (match.holder === 'player') {
        // Blistering top-corner strike in camera look direction!
        audio.play('kick', 0.78);
        match.holder = 'free';
        const goalX = v.cx + v.halfLen * v.ux;
        const goalZ = v.cz + v.halfLen * v.uz;
        const toGoalX = goalX - playerPos.x;
        const toGoalZ = goalZ - playerPos.z;
        const goalDist = Math.hypot(toGoalX, toGoalZ) || 1;
        const aimDot = (lookX * toGoalX + lookZ * toGoalZ) / goalDist;
        // Aim slightly toward a corner of the goal when shooting within 36m so shots bend past the diving keeper!
        let dirX = lookX, dirZ = lookZ;
        if (aimDot > 0.65 && goalDist < 36) {
          const cornerBias = (Math.sin(playerPos.x * 1.7 + playerPos.z) >= 0 ? 1 : -1) * 1.75;
          const tgx = goalX + cornerBias * v.vx - playerPos.x;
          const tgz = goalZ + cornerBias * v.vz - playerPos.z;
          const tgd = Math.hypot(tgx, tgz) || 1;
          dirX = T.MathUtils.lerp(lookX, tgx / tgd, 0.48);
          dirZ = T.MathUtils.lerp(lookZ, tgz / tgd, 0.48);
          const norm = Math.hypot(dirX, dirZ) || 1;
          dirX /= norm; dirZ /= norm;
          // Trigger dramatic goalkeeper lateral dive!
          v.state.iOppKeeperDive = cornerBias >= 0 ? 1.0 : -1.0;
        }
        const isShot = aimDot > 0.65 && goalDist < 36;
        const power = isShot ? 28.5 : 21.0;
        match.vx = dirX * power;
        match.vz = dirZ * power;
        match.vy = isShot ? 5.1 : 3.0;
        match.phaseT = 0;
        match.callout = isShot ? 'TOP-CORNER ROCKET ON GOAL!!' : 'Crisp through-ball!';
        return { acted: true, type: 'swing' };
      }
      // Off-ball: call for pass from teammate or lunge-tackle if close to ball!
      const distBall = Math.hypot(playerPos.x - b.x, playerPos.z - b.z);
      if (distBall < 4.0) {
        audio.play('kick', 0.55);
        match.holder = 'player';
        match.callout = 'Clean tackle! You have possession!';
        return { acted: true, type: 'catch' };
      }
      // Pass ball toward player from nearest spot
      audio.play('kick', 0.50);
      match.holder = 'free';
      const dx = playerPos.x - b.x, dz = playerPos.z - b.z;
      const d = Math.hypot(dx, dz) || 1;
      const spd = Math.min(18, Math.max(10, d * 1.1));
      match.vx = (dx / d) * spd;
      match.vz = (dz / d) * spd;
      match.vy = 2.6;
      match.callout = 'Called for the pass — ball incoming!';
      return { acted: true, type: 'catch' };
    }

    // ---- 4. IM FLAG FOOTBALL ACTION ----
    if (v.sport === 'football') {
      if (match.phase === 'qb_hold') {
        // Pick the Gold receiver closest to the player's camera aim ray!
        let bestSlot = 1, bestScore = -Infinity, bestPos = null;
        for (let i = 0; i < v.athletes.length; i++) {
          const a = v.athletes[i];
          if (a.team !== 0 || a.slot === 0) continue;
          const dx = a.livePos.x - playerPos.x;
          const dz = a.livePos.z - playerPos.z;
          const dist = Math.hypot(dx, dz) || 1;
          const dot = (dx * lookX + dz * lookZ) / dist;
          const sc = dot * 2.0 - dist * 0.015;
          if (sc > bestScore) { bestScore = sc; bestSlot = a.slot; bestPos = a.livePos; }
        }
        if (!bestPos) return { acted: false };
        audio.play('throw', 0.70);
        // Lead the receiver in stride downfield (-Z)
        match.sx = playerPos.x + 0.25;
        match.sz = playerPos.z - 0.35;
        match.ex = T.MathUtils.clamp(bestPos.x, v.cx - v.halfWid + 1.8, v.cx + v.halfWid - 1.8);
        match.ez = T.MathUtils.clamp(bestPos.z - 5.2, v.cz - v.halfLen + 2.5, v.cz + v.halfLen - 2.5);
        match.phase = 'pass_air';
        match.phaseT = 0;
        const flightDist = Math.hypot(match.ex - match.sx, match.ez - match.sz);
        match.dur = T.MathUtils.clamp(flightDist / 25.5, 0.45, 1.15);
        v.state.iPhase = 'pass_air';
        v.state.iTargetSlot = bestSlot;
        const routeName = v.routes[bestSlot]?.name || 'Receiver';
        match.callout = `DEEP SPIRAL BOMB to ${routeName}!!`;
        return { acted: true, type: 'swing' };
      }
      if (match.phase === 'player_carry') {
        // Real snappy juke evade burst!
        audio.play('throw', 0.55);
        match.jukeT = 0.55;
        const jukeSide = (Math.sin(playerPos.z * 2.1) >= 0 ? 1 : -1) * 1.4;
        playerPos.x = T.MathUtils.clamp(playerPos.x + jukeSide, v.cx - v.halfWid + 1.2, v.cx + v.halfWid - 1.2);
        playerPos.z = Math.max(v.cz - v.halfLen + 1.5, playerPos.z - 2.4);
        match.callout = 'ANKLE-BREAKER JUKE!! Sprint across the goal line for 6!';
        return { acted: true, type: 'swing' };
      }
      return { acted: false };
    }

    // ---- 5. PICKUP BASKETBALL ACTION ----
    if (v.sport === 'basketball') {
      if (match.holder === 'player') {
        audio.play('throw', 0.60);
        const hoopX = v.cx + v.rimOffset;
        const hoopZ = v.cz;
        const shotDist = Math.hypot(hoopX - playerPos.x, hoopZ - playerPos.z);
        const isThree = shotDist >= 6.4;
        // High-accuracy fun arcade odds (close shots almost automatic, 3s rewarding!)
        const makeChance = shotDist < 4.5 ? 0.90 : shotDist < 8.5 ? 0.76 : 0.56;
        match.shotWillScore = Math.random() < makeChance;
        match.shotPts = isThree ? 3 : 2;
        match.sx = playerPos.x; match.sz = playerPos.z;
        match.ex = hoopX + (match.shotWillScore ? 0 : (Math.random() > 0.5 ? 0.55 : -0.55));
        match.ez = hoopZ + (match.shotWillScore ? 0 : (Math.random() > 0.5 ? 0.45 : -0.45));
        match.phase = 'shot_air';
        match.phaseT = 0;
        match.dur = T.MathUtils.clamp(shotDist / 11.5, 0.58, 1.05);
        match.holder = 'free';
        match.callout = isThree ? 'FOR THREE...' : 'Pull-up jumper...';
        return { acted: true, type: 'swing' };
      }
      // Off-ball: call for pass back!
      audio.play('volleyball', 0.45);
      match.holder = 'player';
      match.phase = 'live';
      match.callout = 'Check ball! Drive or pull up with X!';
      return { acted: true, type: 'catch' };
    }

    return { acted: false };
  }

  function updateInteractive(dt, t, playerPos, playerYaw, notify) {
    if (!activeVenue || !match || !playerPos) return;
    const v = activeVenue;
    const b = v.ball;

    // Auto-leave if player walks far away from the court/field
    if (distToVenueRect(v, playerPos.x, playerPos.z) > 28) {
      leaveGame(notify, false);
      return;
    }

    swingAnim = Math.max(0, swingAnim - dt * 3.8);

    // Show player tennis racket in right hand when playing tennis
    if (v.sport === 'tennis') {
      playerRacket.visible = true;
      const forwardX = Math.sin(playerYaw), forwardZ = -Math.cos(playerYaw);
      const rightX = Math.cos(playerYaw), rightZ = Math.sin(playerYaw);
      const swingAng = Math.sin(swingAnim * Math.PI) * 1.45;
      playerRacket.position.set(
        playerPos.x + rightX * 0.34 + forwardX * (0.28 + swingAng * 0.22),
        playerPos.y + 0.92 + swingAng * 0.16,
        playerPos.z + rightZ * 0.34 + forwardZ * (0.28 + swingAng * 0.22)
      );
      playerRacket.rotation.set(0.45 + swingAng * 0.9, -playerYaw + Math.PI - swingAng * 0.85, -0.35);
    } else {
      playerRacket.visible = false;
    }

    // ---- 1. TENNIS UPDATE ----
    if (v.sport === 'tennis') {
      v.state.iOppSwing = Math.max(0, v.state.iOppSwing - dt * 4.0);
      if (match.phase === 'serve_ready') {
        b.x = playerPos.x + 0.3; b.z = playerPos.z - 0.35;
        b.y = playerPos.y + 0.95 + Math.abs(Math.sin(t * 4.5)) * 0.32;
        v.state.iOppX = T.MathUtils.lerp(v.state.iOppX, v.cx, dt * 3);
        v.state.iOppZ = v.cz - 9.2;
        match.actionLabel = 'Serve';
        match.canAct = true;
        match.showRing = false;
      } else if (match.phase === 'to_opp') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        const bh = u < 0.72
          ? T.MathUtils.lerp(1.1, 0.08, u / 0.72) + 4 * (u / 0.72) * (1 - u / 0.72) * 1.42
          : 0.08 + Math.sin(((u - 0.72) / 0.28) * Math.PI * 0.65) * 1.05;
        b.y = world.ground(b.x, b.z) + 0.30 + bh;
        // Opponent sprints toward ball landing x
        const oppSpeed = match.oppCanReturn ? 6.5 : 3.2;
        const dx = match.ex - v.state.iOppX;
        v.state.iOppX += T.MathUtils.clamp(dx, -oppSpeed * dt, oppSpeed * dt);
        match.actionLabel = 'Watch Ball';
        match.canAct = false;
        if (u >= 1) {
          if (!match.oppCanReturn) {
            scoreTennisPoint(true, 'CLEAN WINNER!', notify);
          } else {
            // Opponent hits it back over the net to player's half!
            v.state.iOppSwing = 1.3;
            audio.play('tennis', 0.48);
            match.sx = match.ex; match.sz = match.ez;
            // Pick a reachable, fun spot on South half
            const spread = (Math.random() - 0.5) * 6.4;
            match.ex = T.MathUtils.clamp(v.cx + spread, v.cx - 3.6, v.cx + 3.6);
            match.ez = v.cz + 6.4 + Math.random() * 3.0;
            match.phase = 'to_player';
            match.phaseT = 0;
            match.dur = 1.42;
            match.targetX = match.ex; match.targetZ = match.ez;
            match.showRing = true;
            match.callout = 'Incoming! Move to the gold ring & press X or Space!';
          }
        }
      } else if (match.phase === 'to_player') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        const bh = u < 0.70
          ? T.MathUtils.lerp(1.1, 0.08, u / 0.70) + 4 * (u / 0.70) * (1 - u / 0.70) * 1.55
          : 0.08 + Math.sin(((u - 0.70) / 0.30) * Math.PI * 0.78) * 1.12;
        b.y = world.ground(b.x, b.z) + 0.30 + bh;
        match.actionLabel = 'Swing Racket';
        match.canAct = true;
        if (u >= 1) {
          scoreTennisPoint(false, 'Ball bounced twice', notify);
        }
      } else if (match.phase === 'point_pause') {
        match.phaseT += dt;
        match.canAct = false;
        if (match.phaseT >= match.dur) {
          match.phase = 'serve_ready';
          match.callout = 'Next point! Press X or Space to serve.';
          match.actionLabel = 'Serve';
          match.canAct = true;
        }
      }
    }

    // ---- 2. VOLLEYBALL UPDATE ----
    else if (v.sport === 'volleyball') {
      v.state.iPartnerJump = Math.max(0, v.state.iPartnerJump - dt * 2.5);
      v.state.iOppJump = Math.max(0, v.state.iOppJump - dt * 2.5);
      if (match.phase === 'serve_ready') {
        b.x = playerPos.x + 0.28; b.z = playerPos.z - 0.35;
        b.y = playerPos.y + 1.18 + Math.sin(t * 4.0) * 0.08;
        match.actionLabel = 'Serve';
        match.canAct = true;
        match.showRing = false;
      } else if (match.phase === 'to_opp') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        b.y = world.ground(b.x, b.z) + 0.30 + T.MathUtils.lerp(2.4, 1.1, u) + 4 * u * (1 - u) * 1.9;
        v.state.iOppTargetX = T.MathUtils.lerp(v.state.iOppTargetX, match.ex, dt * (match.oppCanReturn ? 5.5 : 1.8));
        v.state.iOppTargetZ = T.MathUtils.lerp(v.state.iOppTargetZ, match.ez, dt * 4.0);
        match.actionLabel = 'Watch Rally';
        match.canAct = false;
        if (u >= 1) {
          if (!match.oppCanReturn) {
            scoreVolleyballPoint(true, 'UNRETURNABLE SPIKE!', notify);
          } else {
            v.state.iOppJump = 1.0;
            audio.play('volleyball', 0.50);
            match.sx = match.ex; match.sz = match.ez;
            match.ex = T.MathUtils.clamp(v.cx + (Math.random() - 0.5) * 4.6, v.cx - v.halfX + 0.9, v.cx + v.halfX - 0.9);
            match.ez = v.cz + 3.2 + Math.random() * 2.8;
            match.phase = 'to_player_dig';
            match.phaseT = 0;
            match.dur = 1.50;
            match.targetX = match.ex; match.targetZ = match.ez;
            match.showRing = true;
            match.callout = 'Ball coming over! Move to the gold ring & press X or Space to dig!';
          }
        }
      } else if (match.phase === 'to_player_dig') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        b.y = world.ground(b.x, b.z) + 0.30 + T.MathUtils.lerp(2.7, 0.25, u) + 4 * u * (1 - u) * 2.1;
        match.actionLabel = 'Bump / Dig';
        match.canAct = true;
        if (u >= 1) {
          scoreVolleyballPoint(false, 'Hit the sand', notify);
        }
      } else if (match.phase === 'to_setter') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        b.y = world.ground(b.x, b.z) + 0.30 + 1.2 + 4 * u * (1 - u) * 2.5;
        match.actionLabel = 'Approach Net';
        match.canAct = false;
        if (u >= 1) {
          v.state.iPartnerJump = 1.0;
          audio.play('volleyball', 0.45);
          match.sx = match.ex; match.sz = match.ez;
          match.ex = v.cx - 0.7;
          match.ez = v.cz + 1.85;
          match.phase = 'spike_window';
          match.phaseT = 0;
          match.dur = 1.32;
          match.targetX = match.ex; match.targetZ = match.ez;
          match.showRing = true;
          match.callout = 'HIGH SET AT THE NET! Move in & press X or Space to SPIKE!';
        }
      } else if (match.phase === 'spike_window') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        b.y = world.ground(b.x, b.z) + 0.30 + T.MathUtils.lerp(2.1, 0.4, u) + 4 * u * (1 - u) * 2.05;
        match.actionLabel = 'SPIKE!';
        match.canAct = true;
        if (u >= 1) {
          scoreVolleyballPoint(false, 'Missed the spike', notify);
        }
      } else if (match.phase === 'point_pause') {
        match.phaseT += dt;
        match.canAct = false;
        if (match.phaseT >= match.dur) {
          match.phase = 'serve_ready';
          match.callout = 'Your serve! Press X or Space to serve.';
          match.actionLabel = 'Serve';
          match.canAct = true;
        }
      }
    }

    // ---- 3. IM SOCCER UPDATE ----
    else if (v.sport === 'soccer') {
      const lookX = Math.sin(playerYaw), lookZ = -Math.cos(playerYaw);
      const GOAL_HALF_W = 3.35; // 6.8m 3D goal mouth minus ball radius
      const POST_OUTER_W = 3.58;
      const GOAL_HEIGHT = 2.45; // 2.38m crossbar clearance
      const NET_DEPTH = 1.45; // 1.85m 3D net depth

      const triggerSoccerGoal = (side, walkedIn) => {
        match.holder = 'free';
        match.goalSide = side;
        match.phase = 'goal_pause';
        match.phaseT = 0;
        match.dur = 1.6;
        if (side > 0) {
          match.youScore++;
          match.streak++;
          audio.play('score', 0.72);
          v.state.iCelebrate = 1.6;
          triggerScoreBurst(b.x, b.y, b.z);
          match.callout = walkedIn
            ? `GOOOAL!! Walked it into the net! Boilermakers lead ${match.youScore}-${match.oppScore}!`
            : `GOOOAL!! TOP BINS!! Boilermakers lead ${match.youScore}-${match.oppScore}!`;
          if (notify) notify(`⚽ GOAL! (${match.youScore}-${match.oppScore})`);
        } else {
          match.oppScore++;
          match.streak = 0;
          audio.play('miss', 0.55);
          match.callout = `Own goal! Black scores (${match.youScore}-${match.oppScore}) - attack the gold-ring goal!`;
          if (notify) notify(`⚽ Own goal (${match.youScore}-${match.oppScore})`);
        }
        if (walkedIn) {
          match.vx = side * v.ux * 5.2;
          match.vz = side * v.uz * 5.2;
          match.vy = 0;
        } else {
          match.vx *= 0.28;
          match.vz *= 0.28;
          match.vy = Math.min(match.vy, 1.0);
        }
      };

      if (match.phase === 'goal_pause') {
        match.phaseT += dt;
        match.canAct = false;
        match.showRing = false;
        // Let the ball roll and settle naturally inside the back of the net during celebration!
        b.x += match.vx * dt;
        b.z += match.vz * dt;
        match.vy -= 13.5 * dt;
        const gY = world.ground(b.x, b.z) + 0.44;
        b.y += match.vy * dt;
        if (b.y <= gY) {
          b.y = gY;
          match.vy = Math.abs(match.vy) > 1.0 ? -match.vy * 0.32 : 0;
        }
        const netDrag = Math.exp(-dt * 4.5);
        match.vx *= netDrag; match.vz *= netDrag;
        const side = match.goalSide || 1;
        const nBu = (b.x - v.cx) * v.ux + (b.z - v.cz) * v.uz;
        const nBv = (b.x - v.cx) * v.vx + (b.z - v.cz) * v.vz;
        const clampedNetU = side > 0
          ? T.MathUtils.clamp(nBu, v.halfLen + 0.22, v.halfLen + NET_DEPTH)
          : T.MathUtils.clamp(nBu, -v.halfLen - NET_DEPTH, -v.halfLen - 0.22);
        const clampedNetV = T.MathUtils.clamp(nBv, -GOAL_HALF_W + 0.24, GOAL_HALF_W - 0.24);
        b.x = v.cx + clampedNetU * v.ux + clampedNetV * v.vx;
        b.z = v.cz + clampedNetU * v.uz + clampedNetV * v.vz;

        if (match.phaseT >= match.dur) {
          match.phase = 'live';
          match.holder = 'free';
          v.state.iCelebrate = 0;
          v.state.iOppKeeperDive = 0;
          b.x = v.cx; b.z = v.cz; b.y = world.ground(v.cx, v.cz) + 0.48;
          match.vx = 0; match.vy = 0; match.vz = 0;
          match.callout = 'Kickoff at midfield! Run onto the ball to dribble!';
        }
      } else {
        if (match.holder === 'player') {
          b.x = playerPos.x + lookX * 1.05;
          b.z = playerPos.z + lookZ * 1.05;
          b.y = world.ground(b.x, b.z) + 0.48 + Math.abs(Math.sin(t * 9.5)) * 0.14;
          match.actionLabel = 'Shoot / Pass';
          match.canAct = true;
          // Show subtle gold ring on the opponent goal line as aim cue!
          match.targetX = v.cx + (v.halfLen - 0.15) * v.ux;
          match.targetZ = v.cz + (v.halfLen - 0.15) * v.uz;
          match.showRing = true;

          // Allow dribbling / walking the ball straight across either goal line!
          const dBu = (b.x - v.cx) * v.ux + (b.z - v.cz) * v.uz;
          const dBv = (b.x - v.cx) * v.vx + (b.z - v.cz) * v.vz;
          if (dBu >= v.halfLen - 0.08 && Math.abs(dBv) <= GOAL_HALF_W) {
            triggerSoccerGoal(1, true);
          } else if (dBu <= -(v.halfLen - 0.08) && Math.abs(dBv) <= GOAL_HALF_W) {
            triggerSoccerGoal(-1, true);
          }
        } else {
          // Record previous pitch coords for continuous goal-line & keeper crossing checks
          const prevBu = (b.x - v.cx) * v.ux + (b.z - v.cz) * v.uz;
          const prevBv = (b.x - v.cx) * v.vx + (b.z - v.cz) * v.vz;

          // Ball physics rolling & bouncing on grass
          b.x += match.vx * dt;
          b.z += match.vz * dt;
          match.vy -= 13.5 * dt;
          const gY = world.ground(b.x, b.z) + 0.44;
          b.y += match.vy * dt;
          if (b.y <= gY) {
            b.y = gY;
            match.vy = Math.abs(match.vy) > 1.2 ? -match.vy * 0.45 : 0;
            const drag = Math.exp(-dt * 2.1);
            match.vx *= drag; match.vz *= drag;
          }

          let bu = (b.x - v.cx) * v.ux + (b.z - v.cz) * v.uz;
          let bv = (b.x - v.cx) * v.vx + (b.z - v.cz) * v.vz;
          const ballH = b.y - world.ground(b.x, b.z);
          const speed = Math.hypot(match.vx, match.vz);

          // 1. Check opponent keeper diving save at keeper plane (u = halfLen - 2.1)
          const keeperU = v.halfLen - 2.1;
          let savedByKeeper = false;
          if (prevBu < keeperU && bu >= keeperU) {
            const frac = (keeperU - prevBu) / Math.max(1e-4, bu - prevBu);
            const crossV = prevBv + (bv - prevBv) * frac;
            if (Math.abs(crossV - v.state.iOppKeeperV) < 0.85 && speed < 17.5 && ballH < 1.85) {
              savedByKeeper = true;
              audio.play('kick', 0.55);
              const deflectV = (crossV >= v.state.iOppKeeperV ? 1 : -1) * 4.2;
              match.vx = -v.ux * 10.5 + v.vx * deflectV;
              match.vz = -v.uz * 10.5 + v.vz * deflectV;
              match.vy = 3.0;
              bu = keeperU - 0.25;
              bv = crossV;
              b.x = v.cx + bu * v.ux + bv * v.vx;
              b.z = v.cz + bu * v.uz + bv * v.vz;
              match.callout = 'Keeper makes a diving save! Rebound is live!';
            }
          }

          // 2. Continuous goal-line crossing check at BOTH ends (+halfLen = opponent goal, -halfLen = own goal)
          if (!savedByKeeper && bu >= v.halfLen) {
            const frac = bu > prevBu ? (v.halfLen - prevBu) / (bu - prevBu) : 1;
            const crossV = prevBv + (bv - prevBv) * T.MathUtils.clamp(frac, 0, 1);
            if (Math.abs(crossV) <= GOAL_HALF_W && ballH <= GOAL_HEIGHT) {
              triggerSoccerGoal(1, false);
            } else if (Math.abs(crossV) <= POST_OUTER_W && ballH <= GOAL_HEIGHT + 0.25) {
              // Off the goalpost or crossbar!
              audio.play('kick', 0.62);
              const vu = match.vx * v.ux + match.vz * v.uz;
              const vv = match.vx * v.vx + match.vz * v.vz;
              const newVu = -Math.abs(vu) * 0.62 - 2.0;
              const newVv = vv * 0.7 + (crossV >= 0 ? 1 : -1) * 3.2;
              match.vx = newVu * v.ux + newVv * v.vx;
              match.vz = newVu * v.uz + newVv * v.vz;
              match.vy = Math.max(match.vy, 2.2);
              bu = v.halfLen - 0.25;
              b.x = v.cx + bu * v.ux + bv * v.vx;
              b.z = v.cz + bu * v.uz + bv * v.vz;
              match.callout = 'CLANG! Off the post, rebound is live!';
            } else {
              // Wide or over the bar: reflect cleanly off endline
              const vu = match.vx * v.ux + match.vz * v.uz;
              const vv = match.vx * v.vx + match.vz * v.vz;
              const newVu = -Math.abs(vu) * 0.42;
              match.vx = newVu * v.ux + vv * 0.8 * v.vx;
              match.vz = newVu * v.uz + vv * 0.8 * v.vz;
              bu = v.halfLen - 0.35;
              b.x = v.cx + bu * v.ux + bv * v.vx;
              b.z = v.cz + bu * v.uz + bv * v.vz;
            }
          } else if (!savedByKeeper && bu <= -v.halfLen) {
            const frac = bu < prevBu ? (-v.halfLen - prevBu) / (bu - prevBu) : 1;
            const crossV = prevBv + (bv - prevBv) * T.MathUtils.clamp(frac, 0, 1);
            if (Math.abs(crossV) <= GOAL_HALF_W && ballH <= GOAL_HEIGHT) {
              triggerSoccerGoal(-1, false);
            } else {
              const vu = match.vx * v.ux + match.vz * v.uz;
              const vv = match.vx * v.vx + match.vz * v.vz;
              const newVu = Math.abs(vu) * 0.42;
              match.vx = newVu * v.ux + vv * 0.8 * v.vx;
              match.vz = newVu * v.uz + vv * 0.8 * v.vz;
              bu = -v.halfLen + 0.35;
              b.x = v.cx + bu * v.ux + bv * v.vx;
              b.z = v.cz + bu * v.uz + bv * v.vz;
            }
          }

          // 3. Sideline bounce (only when still live, reflecting lateral v component cleanly)
          if (match.phase === 'live') {
            const curBv = (b.x - v.cx) * v.vx + (b.z - v.cz) * v.vz;
            const maxV = v.halfWid - 0.4;
            if (Math.abs(curBv) > maxV) {
              const clampedV = T.MathUtils.clamp(curBv, -maxV, maxV);
              const curBu = (b.x - v.cx) * v.ux + (b.z - v.cz) * v.uz;
              const vu = match.vx * v.ux + match.vz * v.uz;
              const vv = match.vx * v.vx + match.vz * v.vz;
              match.vx = vu * 0.85 * v.ux - vv * 0.55 * v.vx;
              match.vz = vu * 0.85 * v.uz - vv * 0.55 * v.vz;
              b.x = v.cx + curBu * v.ux + clampedV * v.vx;
              b.z = v.cz + curBu * v.uz + clampedV * v.vz;
            }
            // Auto-pickup when player runs onto the loose ball!
            match.phaseT += dt;
            if (match.phaseT > 0.35 && Math.hypot(playerPos.x - b.x, playerPos.z - b.z) < 1.85) {
              match.holder = 'player';
              match.callout = 'You got the ball! Aim at the gold-ring goal & press X to shoot!';
            }
            match.actionLabel = 'Call for Pass';
            match.canAct = true;
            match.targetX = b.x; match.targetZ = b.z;
            match.showRing = true;
          }
        }
        // Update shared pitch coords for NPC teammates & goalkeepers
        const curBu = (b.x - v.cx) * v.ux + (b.z - v.cz) * v.uz;
        const curBv = (b.x - v.cx) * v.vx + (b.z - v.cz) * v.vz;
        v.state.iBu = curBu;
        v.state.iBv = curBv;
        if (Math.abs(v.state.iOppKeeperDive) > 0.01) {
          v.state.iOppKeeperV = T.MathUtils.clamp(v.state.iOppKeeperV + Math.sign(v.state.iOppKeeperDive) * dt * 4.8, -2.9, 2.9);
          v.state.iOppKeeperDive *= Math.exp(-dt * 2.2);
        } else {
          v.state.iOppKeeperV = T.MathUtils.lerp(v.state.iOppKeeperV, T.MathUtils.clamp(curBv * 0.45, -2.6, 2.6), dt * 2.8);
        }
        v.state.iMyKeeperV = T.MathUtils.lerp(v.state.iMyKeeperV, T.MathUtils.clamp(curBv * 0.35, -2.4, 2.4), dt * 2.4);
      }
    }

    // ---- 4. IM FLAG FOOTBALL UPDATE ----
    else if (v.sport === 'football') {
      v.state.iPlayerX = playerPos.x;
      v.state.iPlayerZ = playerPos.z;
      const goalLineZ = v.cz - 25.0; // North endzone goal line!

      if (match.phase === 'qb_hold') {
        v.state.iPlayClock += dt;
        b.x = playerPos.x + 0.25;
        b.z = playerPos.z - 0.30;
        b.y = playerPos.y + 1.38;
        b.yaw = -playerYaw; b.pitch = 0.1;
        // Highlight receiver closest to player's aim with the gold ring!
        const lookX = Math.sin(playerYaw), lookZ = -Math.cos(playerYaw);
        let bestPos = null, bestSc = -Infinity, bestSlot = 1;
        for (let i = 0; i < v.athletes.length; i++) {
          const a = v.athletes[i];
          if (a.team !== 0 || a.slot === 0) continue;
          const dx = a.livePos.x - playerPos.x, dz = a.livePos.z - playerPos.z;
          const d = Math.hypot(dx, dz) || 1;
          const sc = ((dx * lookX + dz * lookZ) / d) * 2.0 - d * 0.015;
          if (sc > bestSc) { bestSc = sc; bestPos = a.livePos; bestSlot = a.slot; }
        }
        v.state.iTargetSlot = bestSlot;
        if (bestPos) {
          match.targetX = bestPos.x; match.targetZ = bestPos.z;
          match.showRing = true;
        }
        match.actionLabel = 'Throw Pass';
        match.canAct = true;
        // QB scramble! If player runs past scrimmage line, switch to player_carry!
        if (playerPos.z < match.scrimZ - 1.5) {
          match.phase = 'player_carry';
          v.state.iPhase = 'player_carry';
          match.callout = 'QB SCRAMBLE!! Sprint past the North goal line for a Touchdown!';
        }
      } else if (match.phase === 'player_carry') {
        v.state.iPlayClock += dt;
        if (match.jukeT > 0) match.jukeT = Math.max(0, match.jukeT - dt);
        b.x = playerPos.x + 0.25; b.z = playerPos.z - 0.25;
        b.y = playerPos.y + 1.28;
        b.yaw = -playerYaw; b.pitch = 0;
        match.targetX = v.cx; match.targetZ = goalLineZ;
        match.showRing = true;
        match.actionLabel = 'Juke';
        match.canAct = true;
        if (playerPos.z <= goalLineZ) {
          match.youScore += 7;
          match.streak++;
          audio.play('score', 0.78);
          v.state.iCelebrate = 1.8;
          triggerScoreBurst(playerPos.x, playerPos.y + 1.1, goalLineZ);
          match.phase = 'td_pause';
          match.phaseT = 0;
          match.dur = 1.8;
          match.scrimZ = v.cz + 5;
          match.callout = `TOUCHDOWN BOILERMAKERS!! (+7 · Gold ${match.youScore}-${match.oppScore} Black)`;
          if (notify) notify(`🏈 TOUCHDOWN! (${match.youScore}-${match.oppScore})`);
        } else if (match.jukeT <= 0) {
          // Check if any Black defender pulls player's flag (evaded during active juke burst!)
          for (let i = 0; i < v.athletes.length; i++) {
            const a = v.athletes[i];
            if (a.team !== 1) continue;
            if (Math.hypot(a.livePos.x - playerPos.x, a.livePos.z - playerPos.z) < 1.38) {
              audio.play('miss', 0.45);
              const gained = Math.max(0, Math.round(match.scrimZ - playerPos.z));
              match.scrimZ = T.MathUtils.clamp(playerPos.z, goalLineZ + 6, v.cz + 14);
              match.down = match.down >= 4 ? 1 : match.down + 1;
              match.phase = 'td_pause';
              match.phaseT = 0;
              match.dur = 1.25;
              match.callout = `Flag pulled after +${gained} yds! Next play: Down ${match.down}`;
              break;
            }
          }
        }
      } else if (match.phase === 'pass_air') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        b.y = world.ground(b.x, b.z) + 1.65 + 4 * u * (1 - u) * 5.4;
        b.yaw = Math.atan2(match.ex - match.sx, match.ez - match.sz);
        b.pitch = (0.5 - u) * 0.95;
        match.targetX = match.ex; match.targetZ = match.ez;
        match.showRing = true;
        match.canAct = false;
        if (u >= 1) {
          // Caught in stride by Gold receiver -> sprint explosively for the painted endzone!
          audio.play('volleyball', 0.62);
          match.phase = 'run_after_catch';
          match.phaseT = 0;
          match.dur = 2.0;
          v.state.iPhase = 'run_after_catch';
          v.state.iCatchSlot = v.state.iTargetSlot;
          match.callout = 'CAUGHT IN STRIDE!! Sprinting for the endzone!';
        }
      } else if (match.phase === 'run_after_catch') {
        match.phaseT += dt;
        b.z -= 13.5 * dt;
        b.y = world.ground(b.x, b.z) + 1.42;
        b.yaw = Math.PI; b.pitch = 0;
        match.showRing = false;
        match.canAct = false;
        if (b.z <= goalLineZ) {
          match.youScore += 7;
          match.streak++;
          audio.play('score', 0.78);
          v.state.iCelebrate = 1.8;
          triggerScoreBurst(b.x, b.y, goalLineZ);
          match.phase = 'td_pause';
          match.phaseT = 0;
          match.dur = 1.8;
          match.scrimZ = v.cz + 5;
          match.down = 1;
          match.callout = `TOUCHDOWN PASS!! (+7 · Gold ${match.youScore}-${match.oppScore} Black)`;
          if (notify) notify(`🏈 TOUCHDOWN PASS! (${match.youScore}-${match.oppScore})`);
        } else if (match.phaseT >= match.dur) {
          audio.play('score', 0.42);
          match.scrimZ = T.MathUtils.clamp(b.z, goalLineZ + 6, v.cz + 14);
          match.down = 1;
          match.phase = 'td_pause';
          match.phaseT = 0;
          match.dur = 1.25;
          match.callout = 'FIRST DOWN! Huge gain - huddle up for next snap!';
        }
      } else if (match.phase === 'td_pause') {
        match.phaseT += dt;
        match.canAct = false;
        match.showRing = false;
        if (match.phaseT >= match.dur) {
          match.phase = 'qb_hold';
          v.state.iScrimZ = match.scrimZ;
          v.state.iPlayClock = 0;
          v.state.iPhase = 'qb_hold';
          v.state.iCelebrate = 0;
          match.callout = `Down ${match.down} · Aim at a Gold receiver & press X to throw!`;
          match.actionLabel = 'Throw Pass';
          match.canAct = true;
        }
      }
    }

    // ---- 5. PICKUP BASKETBALL UPDATE ----
    else if (v.sport === 'basketball') {
      v.state.iPlayerX = playerPos.x;
      v.state.iPlayerZ = playerPos.z;
      const hoopX = v.cx + v.rimOffset, hoopZ = v.cz;
      const rimY = world.ground(hoopX, hoopZ) + 0.30 + v.rimHeight;

      if (match.phase === 'live' && match.holder === 'player') {
        const lookX = Math.sin(playerYaw), lookZ = -Math.cos(playerYaw);
        b.x = playerPos.x + lookX * 0.62;
        b.z = playerPos.z + lookZ * 0.62;
        b.y = world.ground(b.x, b.z) + 0.44 + Math.abs(Math.sin(t * 7.6)) * 0.85;
        const dist = Math.hypot(hoopX - playerPos.x, hoopZ - playerPos.z);
        match.actionLabel = dist >= 6.4 ? 'Shoot 3PT' : 'Shoot Jumper';
        match.canAct = true;
        match.targetX = hoopX; match.targetZ = hoopZ;
        match.showRing = true;
      } else if (match.phase === 'shot_air') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        const startY = world.ground(match.sx, match.sz) + 2.25;
        b.x = T.MathUtils.lerp(match.sx, match.ex, u);
        b.z = T.MathUtils.lerp(match.sz, match.ez, u);
        const arcPeak = Math.max(startY, rimY) + 1.85;
        b.y = T.MathUtils.lerp(startY, rimY + 0.10, u) + 4 * u * (1 - u) * (arcPeak - (startY + rimY) * 0.5);
        match.canAct = false;
        if (u >= 1) {
          if (match.shotWillScore) {
            match.youScore += match.shotPts;
            match.streak++;
            audio.play('swish', 0.65);
            audio.play('score', 0.45);
            match.callout = match.shotPts === 3 ? `SPLASH!! +3 (Gold ${match.youScore}-${match.oppScore})` : `SWISH!! +2 (Gold ${match.youScore}-${match.oppScore})`;
            if (notify) notify(`🏀 ${match.shotPts === 3 ? '3-POINTER!' : 'BUCKET!'} (${match.youScore}-${match.oppScore})`);
          } else {
            match.oppScore += 2;
            match.streak = 0;
            audio.play('miss', 0.45);
            match.callout = `Off the iron! Black scores on the break (${match.youScore}-${match.oppScore}).`;
          }
          match.phase = 'rebound_pause';
          match.phaseT = 0;
          match.dur = 1.05;
        }
      } else if (match.phase === 'rebound_pause') {
        match.phaseT += dt;
        const u = Math.min(1, match.phaseT / match.dur);
        const gy = world.ground(match.ex, match.ez) + 0.44;
        b.y = u < 0.45 ? T.MathUtils.lerp(rimY, gy, u / 0.45) : gy + Math.sin(((u - 0.45) / 0.55) * Math.PI) * 0.9;
        match.canAct = false;
        if (u >= 1) {
          match.phase = 'live';
          match.holder = 'player';
          match.callout = 'Your rock! Drive or pull up with X!';
        }
      }
    }

    // Update target ring transform
    if (match.showRing) {
      targetRing.visible = true;
      const ry = world.ground(match.targetX, match.targetZ) + 0.34;
      targetRing.position.set(match.targetX, ry, match.targetZ);
      const pulse = 1.0 + Math.sin(t * 7.0) * 0.10;
      targetRing.scale.setScalar(pulse);
    } else {
      targetRing.visible = false;
    }

    // Update dynamic kinetic ball trail during soccer strikes, football spirals & jumpers
    const emitTrail =
      (v.sport === 'soccer' && match.holder === 'free' && Math.hypot(match.vx, match.vz) > 9.5) ||
      (v.sport === 'football' && match.phase === 'pass_air') ||
      (v.sport === 'basketball' && match.phase === 'shot_air');
    trailSampleAcc += dt;
    if (emitTrail && trailSampleAcc >= 0.015) {
      trailSampleAcc = 0;
      const tp = trailPts[trailHead];
      tp.x = b.x; tp.y = b.y; tp.z = b.z; tp.life = 1.0;
      trailHead = (trailHead + 1) % TRAIL_N;
    }
    let anyTrail = false;
    for (let i = 0; i < TRAIL_N; i++) {
      const tp = trailPts[i];
      if (tp.life > 0) {
        tp.life = Math.max(0, tp.life - dt * 2.6);
        if (tp.life > 0.02) {
          anyTrail = true;
          fxDummy.position.set(tp.x, tp.y, tp.z);
          fxDummy.rotation.set(0, 0, 0);
          fxDummy.scale.setScalar(0.22 + tp.life * 0.68);
          fxDummy.updateMatrix();
          trailInst.setMatrixAt(i, fxDummy.matrix);
          continue;
        }
      }
      fxDummy.position.set(0, -999, 0);
      fxDummy.scale.setScalar(0.001);
      fxDummy.updateMatrix();
      trailInst.setMatrixAt(i, fxDummy.matrix);
    }
    trailInst.visible = anyTrail;
    if (anyTrail) trailInst.instanceMatrix.needsUpdate = true;

    // Update Goal / Touchdown celebration confetti burst
    if (burstAge >= 0) {
      burstAge += dt;
      if (burstAge >= 1.65) {
        burstAge = -1;
        burstInst.visible = false;
      } else {
        const fade = Math.max(0.01, 1.0 - burstAge / 1.65);
        for (let i = 0; i < BURST_N; i++) {
          const p = burstParticles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vy -= 9.8 * dt;
          p.rx += dt * 7.5;
          p.ry += dt * 5.2;
          fxDummy.position.set(p.x, p.y, p.z);
          fxDummy.rotation.set(p.rx, p.ry, p.rx * 0.5);
          fxDummy.scale.setScalar(fade * 1.15);
          fxDummy.updateMatrix();
          burstInst.setMatrixAt(i, fxDummy.matrix);
        }
        burstInst.instanceMatrix.needsUpdate = true;
      }
    }
  }

  function status(playerPos) {
    if (activeVenue && match) {
      const v = activeVenue;
      let scoreA = String(match.youScore);
      let scoreB = String(match.oppScore);
      if (v.sport === 'tennis') {
        if (match.youScore >= 3 && match.oppScore >= 3) {
          if (match.youScore === match.oppScore) { scoreA = '40'; scoreB = '40'; }
          else if (match.youScore > match.oppScore) { scoreA = 'AD'; scoreB = '40'; }
          else { scoreA = '40'; scoreB = 'AD'; }
        } else {
          scoreA = TENNIS_POINTS[Math.min(3, match.youScore)];
          scoreB = TENNIS_POINTS[Math.min(3, match.oppScore)];
        }
      }
      return {
        near: true,
        active: true,
        venueId: v.id,
        sport: v.sport,
        icon: v.icon,
        label: v.label,
        scoreA,
        scoreB,
        setsA: match.youGames,
        setsB: match.oppGames,
        streak: match.streak,
        callout: match.callout,
        actionLabel: match.actionLabel,
        canAct: match.canAct,
        spaceActs: v.sport === 'tennis' || v.sport === 'volleyball',
      };
    }
    const near = findNearestVenue(playerPos);
    if (!near) return { near: false, active: false };
    return {
      near: true,
      active: false,
      venueId: near.id,
      sport: near.sport,
      icon: near.icon,
      label: near.label,
      callout: '',
      actionLabel: '',
      canAct: false,
      spaceActs: false,
    };
  }

  let activeCount = 0;

  function update(hour, t, camera, dt = 0.016, playerPos = null, playerYaw = 0, allowPlay = true, notify = null) {
    if (!allowPlay && activeVenue) leaveGame(null, true);
    if (activeVenue) updateInteractive(Math.min(0.05, dt), t, playerPos, playerYaw, notify);

    const activeHour = isSportsActivityHour(hour);
    const evening = world.evening?.value ?? 0;
    const nightLights = (activeHour || activeVenue) ? T.MathUtils.smoothstep(evening, 0.22, 0.72) : 0;
    floodUniform.value = nightLights;

    if (lampMat) lampMat.emissiveIntensity = 0.08 + nightLights * 2.45;
    ballMat.emissiveIntensity = nightLights * 0.42;
    if (poolMesh && poolMat) {
      poolMesh.visible = nightLights > 0.02;
      poolMat.opacity = nightLights * 0.58;
    }

    let totalVisible = 0;
    const nearJohnston = Math.hypot(camera.x - 485.2, camera.z - 761.2) < 155;
    const nearCorecIm = Math.hypot(camera.x + 1035, camera.z + 18) < 385;
    staticGroup.visible = nearJohnston || nearCorecIm;

    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      const dx = camera.x - c.cx, dz = camera.z - c.cz;
      const forced = activeVenue && activeVenue.clusterIndex === i;
      const show = forced || (activeHour && (dx * dx + dz * dz < c.radius * c.radius));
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

  function debugState() {
    return {
      venues: venues.map((v) => ({ id: v.id, sport: v.sport, label: v.label, cx: v.cx, cz: v.cz })),
      activeVenueId: activeVenue?.id || null,
      activeCount,
      match: match ? {
        youScore: match.youScore,
        oppScore: match.oppScore,
        phase: match.phase,
        callout: match.callout,
      } : null,
    };
  }

  function joinById(id, notify = null) {
    const v = venues.find((x) => x.id === id);
    return v ? joinVenue(v, notify) : null;
  }

  function dispose() {
    for (const c of clusters) c.dispose();
    athleteMat.dispose();
    ballMat.dispose();
    racketMat.dispose();
    staticMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    playerRacketGeo.dispose();
    playerRacketMat.dispose();
    trailGeo.dispose();
    trailMat.dispose();
    burstGeo.dispose();
    burstMat.dispose();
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

  return {
    update,
    nearby,
    status,
    toggleJoin,
    joinById,
    triggerAction,
    leaveGame,
    debugState,
    dispose,
    count: () => activeCount,
  };
}
