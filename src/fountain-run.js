import * as T from 'three';

// Purdue Fountain Run — makes every campus fountain runnable/wadeable with real-time
// wake ripples, dynamic splash bursts, smooth stone/pylon sliding collision, spatial
// water/splash WebAudio (zero createOscillator calls), and the classic Purdue Fountain Run
// timed minigame (Engineering Fountain -> Sinninger Pond -> John Purdue Fountain -> Loeb Fountain,
// plus McGinley Fibonacci Fountain as a bonus Discovery Park splash).

const BEST_STORAGE_KEY = 'purdue-fountain-run-best';

// Exact Engineering Fountain curved pylon profile (matches src/landmarks/mall.js `wing`)
const ENG_PYLON_PROFILE = [
  [1.48, 11.56],
  [1.85, 11.56],
  [1.92, 9.24],
  [2.10, 7.70],
  [2.38, 6.15],
  [2.82, 4.68],
  [3.36, 3.42],
  [4.05, 2.43],
  [4.80, 1.72],
  [5.58, 1.18],
  [6.45, 0.90],
  [7.40, 0.73],
  [8.18, 0.68],
];

const ENG_PYLON_ANGLES = [
  Math.PI * 0.25,
  Math.PI * 0.75,
  Math.PI * 1.25,
  Math.PI * 1.75,
].map(a => ({ a, c: Math.cos(a), s: Math.sin(a) }));

// Sinninger Pond truncated equilateral triangle constants (matches src/landmarks/sinninger-pond.js)
const SINNINGER_CORNERS = [-1.02, -1.02 + (Math.PI * 2) / 3, -1.02 + (Math.PI * 4) / 3].map(a => ({
  a,
  ux: Math.cos(a),
  uz: Math.sin(a),
  // Outward normal to the flat edge between corner k and corner (k+1)
  mx: Math.cos(a + Math.PI / 3),
  mz: Math.sin(a + Math.PI / 3),
  // Stepped corner spillway pier center
  px: Math.cos(a) * 3.62,
  pz: Math.sin(a) * 3.62,
}));
const SINNINGER_R_CORNER = 3.00;
const SINNINGER_R_SIDE = 2.1755; // R_IN * cos(60deg) + W_IN * sin(60deg)

function engPylonHeight(u) {
  if (u <= ENG_PYLON_PROFILE[0][0]) return ENG_PYLON_PROFILE[0][1];
  const last = ENG_PYLON_PROFILE[ENG_PYLON_PROFILE.length - 1];
  if (u >= last[0]) return last[1];
  for (let i = 0; i < ENG_PYLON_PROFILE.length - 1; i++) {
    const [u0, h0] = ENG_PYLON_PROFILE[i];
    const [u1, h1] = ENG_PYLON_PROFILE[i + 1];
    if (u >= u0 && u <= u1) {
      const t = (u - u0) / (u1 - u0 || 1);
      return h0 + (h1 - h0) * t;
    }
  }
  return 0.68;
}

function sinningerSignedDist(dx, dz) {
  let maxD = -Infinity;
  for (let k = 0; k < 3; k++) {
    const c = SINNINGER_CORNERS[k];
    const dCorner = dx * c.ux + dz * c.uz - SINNINGER_R_CORNER;
    const dSide = dx * c.mx + dz * c.mz - SINNINGER_R_SIDE;
    if (dCorner > maxD) maxD = dCorner;
    if (dSide > maxD) maxD = dSide;
  }
  return maxD;
}

function formatRunTime(sec) {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

function readBestTime() {
  try {
    const raw = localStorage.getItem(BEST_STORAGE_KEY);
    const val = raw ? Number(raw) : NaN;
    return Number.isFinite(val) && val > 1 ? val : null;
  } catch {
    return null;
  }
}

function writeBestTime(sec) {
  try {
    localStorage.setItem(BEST_STORAGE_KEY, sec.toFixed(2));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function makeSplashTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,0.98)');
  g.addColorStop(0.45, 'rgba(218,244,252,0.72)');
  g.addColorStop(1, 'rgba(180,226,242,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function createFountainAudio() {
  let ctx = null;
  let noiseBuf = null;
  let loopSrc = null;
  let loopFilter = null;
  let loopGain = null;
  let unlocked = false;
  let lastSplashAt = 0;

  function ensureBuilt() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
    } catch {
      return false;
    }
    // Pre-bake 2.4s seamless pink-ish water noise buffer (ZERO createOscillator calls!)
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 2.4);
    noiseBuf = ctx.createBuffer(1, len, sr);
    const ch = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, seed = 13379;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      return ((seed >>> 0) / 4294967296) * 2 - 1;
    };
    for (let i = 0; i < len; i++) {
      const w = rand();
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.45));
    }
    // Crossfade ends so the loop is completely click-free
    const fade = Math.min(2048, Math.floor(len * 0.05));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      ch[i] = ch[i] * t + ch[len - fade + i] * (1 - t);
    }

    loopFilter = ctx.createBiquadFilter();
    loopFilter.type = 'lowpass';
    loopFilter.frequency.value = 650;
    loopFilter.Q.value = 0.7;

    loopGain = ctx.createGain();
    loopGain.gain.value = 0;

    loopSrc = ctx.createBufferSource();
    loopSrc.buffer = noiseBuf;
    loopSrc.loop = true;
    loopSrc.connect(loopFilter);
    loopFilter.connect(loopGain);
    loopGain.connect(ctx.destination);
    loopSrc.start();
    return true;
  }

  function unlock() {
    unlocked = true;
    if (!ensureBuilt()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function silence() {
    if (!ctx || !loopGain) return;
    const now = ctx.currentTime;
    loopGain.gain.setTargetAtTime(0, now, 0.08);
  }

  function setAmbience(level, bright, enabled) {
    if (!unlocked || !enabled || !ctx || !loopGain || ctx.state !== 'running') {
      if (loopGain && ctx) loopGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      return;
    }
    const now = ctx.currentTime;
    const targetGain = Math.max(0, Math.min(0.20, level));
    const targetFreq = 480 + Math.max(0, Math.min(1, bright)) * 2300;
    loopGain.gain.setTargetAtTime(targetGain, now, 0.10);
    loopFilter.frequency.setTargetAtTime(targetFreq, now, 0.10);
  }

  function playSplash(strength = 0.7, enabled = true) {
    if (!unlocked || !enabled || !ctx || !noiseBuf || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - lastSplashAt < 0.14) return;
    lastSplashAt = now;
    try {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const offset = (now * 0.73) % 1.6;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1050 + strength * 750, now);
      filt.frequency.exponentialRampToValueAtTime(520, now + 0.22);
      filt.Q.value = 1.1;
      const g = ctx.createGain();
      const peak = Math.min(0.24, 0.07 + strength * 0.15);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      src.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      src.start(now, offset, 0.26);
    } catch {
      // Ignore transient WebAudio errors
    }
  }

  return { unlock, silence, setAmbience, playSplash };
}

export function createFountainRun(scene, world) {
  // Shared shader uniform consumed by Engineering Fountain, Loeb, John Purdue & Sinninger Pond
  const runnerUniform = (world.fountainRunner ??= { value: new T.Vector4(0, 0, 0, 0) });

  const engBase = world.ground(0.75, -4.7) + 0.28;
  const sinBase = world.ground(-31.15, 168.85) + 0.24;
  const johnBase = world.ground(-76.3, 367.5) + 0.30;
  const loebBase = world.ground(-173.0, 397.1) + 0.30;
  const mcgX = -785.4, mcgZ = 572.4, mcgYaw = 0.085;
  const mcgBase = world.ground(mcgX, mcgZ) + 0.295;
  const mcgCos = Math.cos(mcgYaw), mcgSin = Math.sin(mcgYaw);

  const fountains = [
    {
      id: 'engineering',
      name: 'Engineering Fountain',
      shortName: 'Engineering Fountain',
      official: true,
      x: 0.75,
      z: -4.7,
      baseY: engBase,
      waterY: engBase + 0.498,
      wadeY: engBase + 0.415,
      rimY: engBase + 0.52,
      innerR: 8.88,
      outerR: 9.48,
      rampR: 9.88,
      sprayR: 4.9,
      audioRange: 28,
      guidePlace: { name: 'Engineering Fountain', x: 0.75, z: -4.7, approach: [0.75, 5.2] },
    },
    {
      id: 'sinninger',
      name: 'Sinninger Pond',
      shortName: 'Sinninger Pond',
      official: true,
      x: -31.15,
      z: 168.85,
      baseY: sinBase,
      waterY: sinBase + 0.252,
      wadeY: sinBase + 0.16,
      rimY: sinBase + 0.318,
      outerR: 4.3,
      sprayR: 3.15,
      audioRange: 18,
      guidePlace: { name: 'Sinninger Pond', x: -31.15, z: 168.85, approach: [-24.2, 171.8] },
    },
    {
      id: 'john-purdue',
      name: 'John Purdue Memorial Fountain',
      shortName: 'John Purdue Fountain',
      official: true,
      x: -76.3,
      z: 367.5,
      baseY: johnBase,
      waterY: johnBase + 0.47,
      wadeY: johnBase + 0.37,
      rimY: johnBase + 0.60,
      innerR: 2.28,
      outerR: 2.84,
      rampR: 3.24,
      sprayR: 2.24,
      audioRange: 14,
      guidePlace: { name: 'John Purdue Memorial Fountain', x: -76.3, z: 367.5, approach: [-76.3, 371.4] },
    },
    {
      id: 'loeb',
      name: 'Loeb Fountain',
      shortName: 'Loeb Fountain',
      official: true,
      x: -173.0,
      z: 397.1,
      baseY: loebBase,
      waterY: loebBase + 0.42,
      wadeY: loebBase + 0.32,
      rimY: loebBase + 0.54,
      innerR: 6.02,
      outerR: 6.74,
      rampR: 7.14,
      sprayR: 5.7,
      audioRange: 22,
      guidePlace: { name: 'Loeb Fountain', x: -173.0, z: 397.1, approach: [-173.0, 405.5] },
    },
    {
      id: 'mcginley',
      name: 'McGinley Fibonacci Fountain',
      shortName: 'McGinley Fountain',
      official: false,
      x: mcgX,
      z: mcgZ,
      baseY: mcgBase,
      waterY: mcgBase + 0.62,
      wadeY: mcgBase + 0.535,
      rimY: mcgBase + 0.50,
      outerR: 7.2,
      audioRange: 18,
      guidePlace: { name: 'McGinley Plaza & Fountain', x: mcgX, z: mcgZ, approach: [mcgX, mcgZ + 3.2] },
    },
  ];

  const officialStops = fountains.filter(f => f.official);
  const officialOrderForward = ['engineering', 'sinninger', 'john-purdue', 'loeb'];
  const officialOrderReverse = ['loeb', 'john-purdue', 'sinninger', 'engineering'];
  const fountainById = new Map(fountains.map(f => [f.id, f]));

  // --- Walkable Basin Floor & Smooth Rim Step-Up ---
  function sampleFountain(x, z) {
    // 1. Engineering Fountain
    {
      const f = fountains[0];
      const dx = x - f.x, dz = z - f.z;
      const r2 = dx * dx + dz * dz;
      if (r2 <= f.rampR * f.rampR) {
        const r = Math.sqrt(r2);
        let floor;
        let inWater = false;
        let inSpray = false;
        if (r <= f.innerR) {
          floor = f.wadeY;
          inWater = true;
          inSpray = r <= f.sprayR;
        } else if (r <= f.outerR) {
          floor = f.rimY;
        } else {
          const t = (r - f.outerR) / (f.rampR - f.outerR);
          const plazaY = world.ground(x, z) + 0.30;
          floor = f.rimY + (plazaY - f.rimY) * t;
        }
        return { fountain: f, floor, inWater, inSpray, dist: r };
      }
    }
    // 2. Sinninger Pond (exact truncated triangle signed distance)
    {
      const f = fountains[1];
      const dx = x - f.x, dz = z - f.z;
      if (dx * dx + dz * dz <= 4.6 * 4.6) {
        const sd = sinningerSignedDist(dx, dz);
        if (sd <= 0.78) {
          let floor;
          let inWater = false;
          if (sd <= 0) {
            floor = f.wadeY;
            inWater = true;
          } else if (sd <= 0.36) {
            floor = f.rimY;
          } else {
            const t = (sd - 0.36) / 0.42;
            const plazaY = world.ground(x, z) + 0.30;
            floor = f.rimY + (plazaY - f.rimY) * t;
          }
          return { fountain: f, floor, inWater, inSpray: inWater, dist: Math.hypot(dx, dz) };
        }
      }
    }
    // 3. John Purdue Memorial Fountain & 4. Loeb Fountain (circular basins)
    for (let idx = 2; idx <= 3; idx++) {
      const f = fountains[idx];
      const dx = x - f.x, dz = z - f.z;
      const r2 = dx * dx + dz * dz;
      if (r2 <= f.rampR * f.rampR) {
        const r = Math.sqrt(r2);
        let floor;
        let inWater = false;
        let inSpray = false;
        if (r <= f.innerR) {
          floor = f.wadeY;
          inWater = true;
          inSpray = r <= f.sprayR;
        } else if (r <= f.outerR) {
          floor = f.rimY;
        } else {
          const t = (r - f.outerR) / (f.rampR - f.outerR);
          const plazaY = world.ground(x, z) + 0.30;
          floor = f.rimY + (plazaY - f.rimY) * t;
        }
        return { fountain: f, floor, inWater, inSpray, dist: r };
      }
    }
    // 5. McGinley Fibonacci Fountain (rotated rectangular basin)
    {
      const f = fountains[4];
      const dx = x - f.x, dz = z - f.z;
      if (dx * dx + dz * dz <= 7.4 * 7.4) {
        const u = dx * mcgCos - dz * mcgSin;
        const v = dx * mcgSin + dz * mcgCos;
        const au = Math.abs(u), av = Math.abs(v);
        if (au <= 6.62 && av <= 1.98) {
          let floor;
          let inWater = false;
          if (au <= 5.65 && av <= 1.15) {
            floor = f.wadeY;
            inWater = true;
          } else if (au <= 6.22 && av <= 1.58) {
            floor = f.rimY;
          } else {
            const du = Math.max(0, au - 6.22);
            const dv = Math.max(0, av - 1.58);
            const t = Math.min(1, Math.hypot(du, dv) / 0.40);
            const plazaY = world.ground(x, z) + 0.30;
            floor = f.rimY + (plazaY - f.rimY) * t;
          }
          return { fountain: f, floor, inWater, inSpray: inWater, dist: Math.hypot(dx, dz) };
        }
      }
    }
    return null;
  }

  function floorAt(x, z) {
    const hit = sampleFountain(x, z);
    return hit ? hit.floor : -Infinity;
  }

  // Push smoothly out of a circular center column, gliding tangentially around head-on hits
  function slideCircle(pos, vel, cx, cz, minR) {
    const dx = pos.x - cx, dz = pos.z - cz;
    const r2 = dx * dx + dz * dz;
    if (r2 >= minR * minR) return false;
    const r = Math.sqrt(r2);
    const nx = r > 0.001 ? dx / r : 1;
    const nz = r > 0.001 ? dz / r : 0;
    pos.x = cx + nx * minR;
    pos.z = cz + nz * minR;
    if (vel) {
      const spd = Math.hypot(vel.x, vel.z);
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) {
        vel.x -= vn * nx;
        vel.z -= vn * nz;
        // If hitting nearly head-on, deflect gently around the column so running straight through stays fluid
        const tx = -nz, tz = nx;
        const vt = vel.x * tx + vel.z * tz;
        if (spd > 0.5 && Math.abs(vt) < spd * 0.45) {
          const side = vt < -0.02 ? -1 : 1;
          const glide = spd * 0.78 * side;
          vel.x = tx * glide;
          vel.z = tz * glide;
          pos.x += tx * side * 0.06;
          pos.z += tz * side * 0.06;
        }
      }
    }
    return true;
  }

  // --- Smooth Sliding Collision Against Solid Fountain Stonework / Columns / Glass ---
  // Mutates pos.x / pos.z smoothly so players glide around pylons & center jets instead of snagging.
  function resolveCollision(pos, vel) {
    let collided = false;
    // 1. Engineering Fountain: center stainless-steel cylinder + 4 diagonal curved concrete pylons
    {
      const f = fountains[0];
      let dx = pos.x - f.x, dz = pos.z - f.z;
      const r2 = dx * dx + dz * dz;
      if (r2 < 8.8 * 8.8) {
        // Center mirrored stainless-steel jet column (r = 0.45 + player pad 0.13 = 0.58)
        if (pos.y < f.baseY + 2.75 && slideCircle(pos, vel, f.x, f.z, 0.58)) {
          dx = pos.x - f.x;
          dz = pos.z - f.z;
          collided = true;
        }
        // 4 diagonal curved concrete wings (open cardinal N/S/E/W corridors + inner waterfall ring!)
        const halfV = 0.46; // pylon half-thickness 0.28 + player radius 0.18
        const vCenter = 0.03;
        for (let i = 0; i < 4; i++) {
          const { c, s } = ENG_PYLON_ANGLES[i];
          const u = dx * c - dz * s;
          const v = dx * s + dz * c;
          if (u > 1.44 && u < 7.95 && Math.abs(v - vCenter) < halfV) {
            const pylonTop = f.baseY + engPylonHeight(u);
            if (pos.y < pylonTop - 0.18) {
              const dv = v - vCenter;
              const penV = halfV - Math.abs(dv);
              const penUIn = u - 1.44;
              const penUOut = 7.95 - u;
              let nu = u, nv = v, nx = 0, nz = 0;
              if (penV <= penUIn && penV <= penUOut) {
                const signV = dv >= 0 ? 1 : -1;
                nv = vCenter + signV * halfV;
                nx = signV * s;
                nz = signV * c;
              } else if (penUIn <= penUOut) {
                nu = 1.44;
                nx = -c;
                nz = s;
              } else {
                nu = 7.95;
                nx = c;
                nz = -s;
              }
              pos.x = f.x + nu * c + nv * s;
              pos.z = f.z - nu * s + nv * c;
              dx = pos.x - f.x;
              dz = pos.z - f.z;
              if (vel) {
                const vn = vel.x * nx + vel.z * nz;
                if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
              }
              collided = true;
            }
          }
        }
      }
    }
    // 2. Sinninger Pond: 3 stepped corner spillway piers (all 3 straight pool sides remain open!)
    {
      const f = fountains[1];
      const dx = pos.x - f.x, dz = pos.z - f.z;
      if (dx * dx + dz * dz < 5.5 * 5.5 && pos.y < f.baseY + 1.48) {
        for (let k = 0; k < 3; k++) {
          const c = SINNINGER_CORNERS[k];
          if (slideCircle(pos, vel, f.x + c.px, f.z + c.pz, 1.05)) collided = true;
        }
      }
    }
    // 3. John Purdue Memorial Fountain: central tiered stone pedestal
    {
      const f = fountains[2];
      if (pos.y < f.baseY + 2.02 && slideCircle(pos, vel, f.x, f.z, 0.72)) collided = true;
    }
    // 4. Loeb Fountain: central jet manifold
    {
      const f = fountains[3];
      if (pos.y < f.baseY + 0.90 && slideCircle(pos, vel, f.x, f.z, 0.78)) collided = true;
    }
    // 5. McGinley Fibonacci Fountain: central etched glass wall (wade cleanly on both sides!)
    {
      const f = fountains[4];
      const dx = pos.x - f.x, dz = pos.z - f.z;
      if (dx * dx + dz * dz < 6.4 * 6.4 && pos.y < f.baseY + 3.02) {
        const u = dx * mcgCos - dz * mcgSin;
        const v = dx * mcgSin + dz * mcgCos;
        if (Math.abs(u) < 5.42 && Math.abs(v) < 0.36) {
          const signV = v >= 0 ? 1 : -1;
          const nv = signV * 0.36;
          pos.x = f.x + u * mcgCos + nv * mcgSin;
          pos.z = f.z - u * mcgSin + nv * mcgCos;
          if (vel) {
            const nx = signV * mcgSin, nz = signV * mcgCos;
            const vn = vel.x * nx + vel.z * nz;
            if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
          }
          collided = true;
        }
      }
    }
    return collided;
  }

  // --- Dynamic Splash Droplet Burst Pool (0 draw calls when dry!) ---
  const MAX_DROPS = 160;
  const dropPos = new Float32Array(MAX_DROPS * 3);
  const dropCol = new Float32Array(MAX_DROPS * 3);
  const dropVel = new Float32Array(MAX_DROPS * 3);
  const dropLife = new Float32Array(MAX_DROPS);
  const dropMaxLife = new Float32Array(MAX_DROPS);
  let dropCursor = 0;
  let activeDrops = 0;

  const splashGeo = new T.BufferGeometry();
  splashGeo.setAttribute('position', new T.BufferAttribute(dropPos, 3).setUsage(T.DynamicDrawUsage));
  splashGeo.setAttribute('color', new T.BufferAttribute(dropCol, 3));
  const splashTex = makeSplashTexture();
  const splashMat = new T.PointsMaterial({
    map: splashTex,
    size: 0.24,
    vertexColors: true,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
  });
  const splashMesh = new T.Points(splashGeo, splashMat);
  splashMesh.name = 'Fountain Run Splash';
  splashMesh.visible = false;
  splashMesh.frustumCulled = false;
  splashMesh.raycast = () => {};
  scene.add(splashMesh);

  let rng = 202607;
  const nextRand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0;
    return (rng >>> 0) / 4294967296;
  };

  function emitSplash(x, y, z, count, speedScale = 1, upward = 2.6, carryVx = 0, carryVz = 0) {
    for (let i = 0; i < count; i++) {
      const idx = dropCursor;
      dropCursor = (dropCursor + 1) % MAX_DROPS;
      const ang = nextRand() * Math.PI * 2;
      const rad = 0.08 + nextRand() * 0.32;
      const spd = (0.7 + nextRand() * 2.1) * speedScale;
      dropPos[idx * 3] = x + Math.cos(ang) * rad;
      dropPos[idx * 3 + 1] = y + 0.06 + nextRand() * 0.22;
      dropPos[idx * 3 + 2] = z + Math.sin(ang) * rad;
      dropVel[idx * 3] = Math.cos(ang) * spd + carryVx * 0.28;
      dropVel[idx * 3 + 1] = upward * (0.55 + nextRand() * 0.75);
      dropVel[idx * 3 + 2] = Math.sin(ang) * spd + carryVz * 0.28;
      const life = 0.34 + nextRand() * 0.42;
      dropLife[idx] = life;
      dropMaxLife[idx] = life;
      const tint = 0.80 + nextRand() * 0.20;
      dropCol[idx * 3] = tint * 0.88;
      dropCol[idx * 3 + 1] = tint * 0.96;
      dropCol[idx * 3 + 2] = tint;
    }
    splashGeo.attributes.color.needsUpdate = true;
  }

  function updateParticles(dt) {
    let alive = 0;
    for (let i = 0; i < MAX_DROPS; i++) {
      if (dropLife[i] <= 0) {
        dropPos[i * 3 + 1] = -9999;
        continue;
      }
      dropLife[i] -= dt;
      if (dropLife[i] <= 0) {
        dropLife[i] = 0;
        dropPos[i * 3 + 1] = -9999;
        continue;
      }
      alive++;
      dropVel[i * 3 + 1] -= 11.8 * dt;
      dropPos[i * 3] += dropVel[i * 3] * dt;
      dropPos[i * 3 + 1] += dropVel[i * 3 + 1] * dt;
      dropPos[i * 3 + 2] += dropVel[i * 3 + 2] * dt;
    }
    activeDrops = alive;
    splashMesh.visible = alive > 0;
    if (alive > 0) splashGeo.attributes.position.needsUpdate = true;
  }

  // --- Spatial Audio ---
  const audio = createFountainAudio();

  // --- Purdue Fountain Run Minigame State ---
  let runActive = false;
  let runElapsed = 0;
  let runReverse = false;
  let visited = new Set();
  let bestTime = readBestTime();
  let completions = 0;
  let lastCompletionTime = null;
  let lastCompletionAt = -99;
  let suppressStartId = null;
  let guideOwnedByRun = false;
  let currentFountainId = null;
  let wasInWater = false;
  let stepAccum = 0;
  let plumeAccum = 0;
  let runnerIntensity = 0;
  let lastCasualNoticeAt = -99;
  let lastCasualId = null;
  let totalFountainsSplashed = new Set();

  function nextTargetFountain() {
    const order = runReverse ? officialOrderReverse : officialOrderForward;
    for (const id of order) {
      if (!visited.has(id)) return fountainById.get(id);
    }
    return null;
  }

  function pointGuideToNext(pos, guide) {
    if (!guide) return;
    const next = nextTargetFountain();
    if (!next) {
      if (guideOwnedByRun) {
        guide.clear();
        guideOwnedByRun = false;
      }
      return;
    }
    guide.start(pos, next.guidePlace);
    guideOwnedByRun = true;
  }

  function cancelRun(reason, worldNotice, guide) {
    if (!runActive) return;
    runActive = false;
    runElapsed = 0;
    visited.clear();
    if (guide && guideOwnedByRun) {
      guide.clear();
      guideOwnedByRun = false;
    }
    if (reason && worldNotice) worldNotice(reason);
  }

  function handleStopHit(fountain, pos, runtime, worldNotice, guide) {
    totalFountainsSplashed.add(fountain.id);

    // Bonus Discovery Park fountain (always fun to splash, doesn't disrupt official 4-stop run)
    if (!fountain.official) {
      if (lastCasualId !== fountain.id || runtime - lastCasualNoticeAt > 12) {
        lastCasualId = fountain.id;
        lastCasualNoticeAt = runtime;
        emitSplash(pos.x, fountain.waterY, pos.z, 26, 1.15, 3.2);
        worldNotice?.(`Splashed through ${fountain.name}!`);
      }
      return;
    }

    // Start a fresh Purdue Fountain Run when entering Engineering Fountain (standard) or Loeb (reverse)
    if (!runActive) {
      if ((fountain.id === 'engineering' || fountain.id === 'loeb') && suppressStartId !== fountain.id) {
        runActive = true;
        runElapsed = 0;
        runReverse = fountain.id === 'loeb';
        visited = new Set([fountain.id]);
        emitSplash(pos.x, fountain.waterY, pos.z, 34, 1.35, 3.8);
        const next = nextTargetFountain();
        pointGuideToNext(pos, guide);
        worldNotice?.(`Fountain Run started! (1/4 ${fountain.shortName}) · Next: ${next.shortName}`);
      } else if (suppressStartId !== fountain.id && (lastCasualId !== fountain.id || runtime - lastCasualNoticeAt > 12)) {
        lastCasualId = fountain.id;
        lastCasualNoticeAt = runtime;
        emitSplash(pos.x, fountain.waterY, pos.z, 22, 1.1, 2.9);
        worldNotice?.(`Splashed through ${fountain.shortName}! Run through Engineering Fountain to start the Fountain Run.`);
      }
      return;
    }

    // Active Fountain Run — check off any unvisited official fountain
    if (!visited.has(fountain.id)) {
      visited.add(fountain.id);
      const count = visited.size;
      if (count >= officialStops.length) {
        const finalTime = runElapsed;
        const isBest = bestTime === null || finalTime < bestTime;
        if (isBest) {
          bestTime = finalTime;
          writeBestTime(finalTime);
        }
        completions++;
        lastCompletionTime = finalTime;
        lastCompletionAt = runtime;
        suppressStartId = fountain.id;
        runActive = false;
        if (guide && guideOwnedByRun) {
          guide.clear();
          guideOwnedByRun = false;
        }
        // Celebratory fountain burst!
        emitSplash(pos.x, fountain.waterY, pos.z, 54, 1.55, 4.6);
        const bestLabel = isBest
          ? 'New personal best!'
          : `Best ${formatRunTime(bestTime)}`;
        worldNotice?.(`Purdue Fountain Run complete in ${formatRunTime(finalTime)}! ${bestLabel} Boiler Up!`);
      } else {
        emitSplash(pos.x, fountain.waterY, pos.z, 32, 1.3, 3.6);
        const next = nextTargetFountain();
        pointGuideToNext(pos, guide);
        worldNotice?.(`Fountain Run ${count}/4 · ${fountain.shortName} (${formatRunTime(runElapsed)}) · Next: ${next.shortName}`);
      }
    }
  }

  function update(dt, runtime, pos, vel, grounded, opts = {}) {
    const {
      playing = false,
      indoors = false,
      bus = false,
      storyActive = false,
      soundEnabled = true,
      worldNotice = null,
      guide = null,
    } = opts;

    if (runActive) {
      if (bus || indoors || storyActive) {
        cancelRun(
          bus ? 'Fountain Run canceled — complete the run without buses.' : null,
          worldNotice,
          guide,
        );
      } else {
        runElapsed += dt;
      }
    }

    const hit = indoors ? null : sampleFountain(pos.x, pos.z);
    const inWater = Boolean(hit && hit.inWater && pos.y <= hit.fountain.waterY + 0.55);
    const pace = vel ? Math.hypot(vel.x, vel.z) : 0;

    // Update shared GLSL wake-ripple uniform across all campus fountain water shaders
    const targetIntensity = inWater ? Math.min(1, 0.32 + pace * 0.14) : 0;
    runnerIntensity += (targetIntensity - runnerIntensity) * Math.min(1, dt * (inWater ? 11 : 4.5));
    if (inWater) {
      runnerUniform.value.set(pos.x, pos.z, pace, runnerIntensity);
    } else if (runnerIntensity > 0.008) {
      runnerUniform.value.w = runnerIntensity;
    } else {
      runnerIntensity = 0;
      runnerUniform.value.set(0, 0, 0, 0);
    }

    // Water entry splash, wading footstep splashes & Engineering Fountain waterfall mist
    if (inWater && !bus) {
      const f = hit.fountain;
      const waterY = f.waterY;
      if (!wasInWater) {
        emitSplash(pos.x, waterY, pos.z, 22, 1.05, 2.8, vel?.x || 0, vel?.z || 0);
        audio.playSplash(0.85, soundEnabled);
      }
      if (grounded && pace > 0.65) {
        stepAccum += pace * dt;
        const stride = pace > 7 ? 1.55 : 1.25;
        if (stepAccum >= stride) {
          stepAccum = 0;
          const cnt = pace > 7 ? 14 : 8;
          emitSplash(pos.x, waterY, pos.z, cnt, 0.72 + Math.min(0.65, pace * 0.06), 2.1 + pace * 0.12, vel?.x || 0, vel?.z || 0);
          audio.playSplash(Math.min(1, 0.35 + pace * 0.07), soundEnabled);
        }
      }
      // Extra drenching waterfall spray when running right through Engineering Fountain's central 38-ft plume
      if (f.id === 'engineering' && hit.dist < 2.65) {
        plumeAccum += dt;
        if (plumeAccum >= 0.055) {
          plumeAccum = 0;
          emitSplash(pos.x, pos.y + 1.15, pos.z, 9, 0.95, 1.8, vel?.x || 0, vel?.z || 0);
        }
      }
      if (playing && !storyActive && (hit.inSpray || inWater)) {
        handleStopHit(f, pos, runtime, worldNotice, guide);
      }
    } else {
      stepAccum = 0;
      plumeAccum = 0;
    }

    wasInWater = inWater;
    currentFountainId = inWater ? hit.fountain.id : null;
    if (suppressStartId && (!inWater || currentFountainId !== suppressStartId)) {
      suppressStartId = null;
    }

    // Spatial ambient fountain water rush sound (nearest fountain within audioRange)
    if (!indoors && soundEnabled) {
      let bestLevel = 0;
      let bestBright = 0;
      for (let i = 0; i < fountains.length; i++) {
        const f = fountains[i];
        const d = Math.hypot(pos.x - f.x, pos.z - f.z);
        if (d < f.audioRange) {
          const t = 1 - d / f.audioRange;
          let lvl = t * t * (f.id === 'engineering' ? 0.13 : 0.085);
          let br = t * 0.55;
          if (f.id === 'engineering' && d < 3.0) {
            const core = 1 - d / 3.0;
            lvl += core * 0.08;
            br = Math.min(1, br + core * 0.5);
          }
          if (lvl > bestLevel) {
            bestLevel = lvl;
            bestBright = br;
          }
        }
      }
      audio.setAmbience(bestLevel, bestBright, true);
    } else {
      audio.setAmbience(0, 0, false);
    }

    updateParticles(dt);
  }

  function statusText() {
    if (runActive) {
      const next = nextTargetFountain();
      return `Fountain Run · ${visited.size}/${officialStops.length} · ${formatRunTime(runElapsed)}${next ? ` · Next: ${next.shortName}` : ''}`;
    }
    if (currentFountainId) {
      const f = fountainById.get(currentFountainId);
      return f ? `Wading · ${f.shortName}` : '';
    }
    return '';
  }

  function inWaterAt(x, z) {
    const hit = sampleFountain(x, z);
    return Boolean(hit && hit.inWater);
  }

  function onFastTravel(worldNotice, guide) {
    cancelRun('Fountain Run canceled — complete the run on foot.', worldNotice, guide);
  }

  function clearGuideOwnership() {
    guideOwnedByRun = false;
  }

  function debugState() {
    return {
      active: runActive,
      elapsed: Number(runElapsed.toFixed(2)),
      visited: [...visited],
      remaining: (runReverse ? officialOrderReverse : officialOrderForward).filter(id => !visited.has(id)),
      next: nextTargetFountain()?.id || null,
      bestTime,
      completions,
      lastCompletionTime,
      currentFountain: currentFountainId,
      splashed: [...totalFountainsSplashed],
      activeDrops,
      splashVisible: splashMesh.visible,
      fountains: fountains.map(f => ({ id: f.id, name: f.name, x: f.x, z: f.z, official: f.official })),
    };
  }

  function triggerBigSplash(x, waterY, z, soundEnabled = true) {
    emitSplash(x, waterY, z, 64, 1.85, 5.2);
    emitSplash(x, waterY, z, 32, 2.4, 3.1);
    runnerIntensity = Math.max(runnerIntensity, 1.65);
    runnerUniform.value.set(x, z, 8.5, runnerIntensity);
    audio.playSplash(1.0, soundEnabled);
  }

  function triggerSwimRipple(x, waterY, z, moving = false) {
    emitSplash(x, waterY, z, moving ? 10 : 5, moving ? 0.95 : 0.6, moving ? 1.8 : 1.15);
    runnerIntensity = Math.max(runnerIntensity, moving ? 0.85 : 0.45);
    runnerUniform.value.set(x, z, moving ? 3.2 : 1.0, runnerIntensity);
  }

  return {
    fountains,
    floorAt,
    resolveCollision,
    inWaterAt,
    update,
    statusText,
    onFastTravel,
    clearGuideOwnership,
    triggerBigSplash,
    triggerSwimRipple,
    unlockAudio: audio.unlock,
    silenceAudio: audio.silence,
    debugState,
  };
}
