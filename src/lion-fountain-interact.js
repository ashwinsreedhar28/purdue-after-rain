import * as T from 'three';
import { monuments } from './landmarks/monuments.js';

// Interactive "Drink Water for Good Luck" controller for Purdue's Lion Head Fountain (Class of 1903)
// Located SE of Stanley Coulter Hall / Centennial Mall at (-10.75, 274.40).
// Features: solid pedestal collision, 4 cardinal lion head tracking (N/E/S/W), sip animation,
// procedural AudioBuffer water-sip + luck chime (zero createOscillator), and golden luck sparkles.

const STORAGE_KEY = 'purdue-lion-luck-v1';
const LIONS = [
  { id: 'south', label: 'South Lion', dx: 0, dz: 1 },
  { id: 'east', label: 'East Lion', dx: 1, dz: 0 },
  { id: 'north', label: 'North Lion', dx: 0, dz: -1 },
  { id: 'west', label: 'West Lion', dx: -1, dz: 0 },
];

function createSipAudio() {
  let ctx = null;
  let sipBuf = null;

  function ensure() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!sipBuf) {
      // 1.35s soft water trickle + warm Old-Gold ascending triad chime (pure AudioBuffer, no OscillatorNode)
      const sr = ctx.sampleRate || 44100;
      const len = Math.floor(sr * 1.35);
      sipBuf = ctx.createBuffer(1, len, sr);
      const data = sipBuf.getChannelData(0);
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      let lpf = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        // Soft babbling water trickle in first 0.72s
        const waterEnv = t < 0.72 ? Math.sin((t / 0.72) * Math.PI) * 0.14 : 0;
        const white = Math.random() * 2 - 1;
        lpf += (white - lpf) * (0.06 + 0.04 * Math.sin(t * 28));
        let sample = lpf * waterEnv;
        // Gentle bell shimmer notes starting at 0.35s
        for (let n = 0; n < notes.length; n++) {
          const nt = t - (0.32 + n * 0.12);
          if (nt > 0) {
            const env = Math.exp(-nt * 5.2) * Math.min(1, nt * 55) * 0.095;
            sample += Math.sin(2 * Math.PI * notes[n] * nt) * env;
          }
        }
        data[i] = Math.max(-0.85, Math.min(0.85, sample));
      }
    }
    return ctx;
  }

  return {
    unlock() {
      try { ensure(); } catch {}
    },
    play() {
      try {
        const c = ensure();
        if (!c || !sipBuf) return;
        const src = c.createBufferSource();
        src.buffer = sipBuf;
        const gain = c.createGain();
        gain.gain.value = 0.62;
        src.connect(gain);
        gain.connect(c.destination);
        src.start();
      } catch {}
    },
  };
}

export function createLionFountainInteract(scene, world) {
  const CX = monuments.lionFountain.x;
  const CZ = monuments.lionFountain.z;
  const PEDESTAL_R = 1.46; // Solid collision radius covering steps & catch basins
  const INTERACT_R = 4.35; // Proximity range for showing "Drink for Good Luck"
  const STAND_R = 1.62;    // Clean drinking stance right in front of the nearest lion catch basin

  const audio = createSipAudio();
  const sippedLions = new Set();
  let totalDrinks = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(saved?.lions)) saved.lions.forEach(id => sippedLions.add(id));
    if (typeof saved?.drinks === 'number') totalDrinks = saved.drinks;
  } catch {}

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        lions: [...sippedLions],
        drinks: totalDrinks,
      }));
    } catch {}
  }

  // Lightweight reusable golden luck sparkle burst (hidden when inactive -> 0 draw calls!)
  const SPARK_COUNT = 36;
  const sparkPos = new Float32Array(SPARK_COUNT * 3);
  const sparkVel = new Float32Array(SPARK_COUNT * 3);
  const sparkLife = new Float32Array(SPARK_COUNT);
  const sparkGeo = new T.BufferGeometry();
  sparkGeo.setAttribute('position', new T.BufferAttribute(sparkPos, 3));
  const sparkMat = new T.PointsMaterial({
    color: '#ffe07d',
    size: 0.14,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const sparks = new T.Points(sparkGeo, sparkMat);
  sparks.visible = false;
  sparks.frustumCulled = false;
  scene.add(sparks);

  let sparkTimer = 0;
  let drinking = false;
  let drinkTimer = 0;
  let drinkLion = null;
  let drinkStandX = CX;
  let drinkStandZ = CZ + STAND_R;
  let drinkFaceYaw = Math.PI;
  let luckBannerTimer = 0;
  let lastNotice = '';

  function spawnSparkles(x, y, z, big = false) {
    const attr = sparkGeo.attributes.position;
    for (let i = 0; i < SPARK_COUNT; i++) {
      const a = (i / SPARK_COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const r = 0.25 + Math.random() * (big ? 0.95 : 0.55);
      const sx = x + Math.cos(a) * r;
      const sy = y + 0.65 + Math.random() * 0.85;
      const sz = z + Math.sin(a) * r;
      attr.setXYZ(i, sx, sy, sz);
      sparkVel[i * 3] = Math.cos(a) * (big ? 0.85 : 0.48);
      sparkVel[i * 3 + 1] = 0.85 + Math.random() * (big ? 1.45 : 0.95);
      sparkVel[i * 3 + 2] = Math.sin(a) * (big ? 0.85 : 0.48);
      sparkLife[i] = 1.4 + Math.random() * 1.1;
    }
    attr.needsUpdate = true;
    sparkTimer = 2.6;
    sparks.visible = true;
  }

  function nearestLion(pos) {
    const dx = pos.x - CX;
    const dz = pos.z - CZ;
    const dist = Math.hypot(dx, dz);
    if (dist > INTERACT_R) return null;
    // Choose whichever cardinal lion head (N/E/S/W) the player is closest to
    let best = LIONS[0];
    let bestDot = -Infinity;
    const nx = dist > 0.001 ? dx / dist : 0;
    const nz = dist > 0.001 ? dz / dist : 1;
    for (const lion of LIONS) {
      const dot = nx * lion.dx + nz * lion.dz;
      if (dot > bestDot) {
        bestDot = dot;
        best = lion;
      }
    }
    return { ...best, dist };
  }

  function resolveCollision(pos, vel) {
    const dx = pos.x - CX;
    const dz = pos.z - CZ;
    const d2 = dx * dx + dz * dz;
    if (d2 >= PEDESTAL_R * PEDESTAL_R) return false;
    const baseY = world.ground(CX, CZ) + 0.285;
    if (pos.y > baseY + 3.55) return false;
    const d = Math.sqrt(d2);
    const nx = d > 0.0001 ? dx / d : 0;
    const nz = d > 0.0001 ? dz / d : 1;
    pos.x = CX + nx * PEDESTAL_R;
    pos.z = CZ + nz * PEDESTAL_R;
    if (vel) {
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) {
        vel.x -= nx * vn;
        vel.z -= nz * vn;
      }
    }
    return true;
  }

  function startDrink(pos, vel, { soundEnabled = true, worldNotice = null } = {}) {
    const lion = nearestLion(pos);
    if (!lion) return null;
    drinking = true;
    drinkTimer = 1.65;
    drinkLion = lion;
    drinkStandX = CX + lion.dx * STAND_R;
    drinkStandZ = CZ + lion.dz * STAND_R;
    drinkFaceYaw = Math.atan2(-lion.dx, -lion.dz);
    pos.x = drinkStandX;
    pos.z = drinkStandZ;
    pos.y = world.ground(drinkStandX, drinkStandZ) + 0.30;
    if (vel) vel.set(0, 0, 0);

    const wasNew = !sippedLions.has(lion.id);
    sippedLions.add(lion.id);
    totalDrinks++;
    save();
    luckBannerTimer = 45;

    if (soundEnabled) audio.play();
    const allFour = sippedLions.size >= 4;
    spawnSparkles(
      CX + lion.dx * 1.12,
      world.ground(CX, CZ) + 0.30,
      CZ + lion.dz * 1.12,
      allFour && wasNew,
    );

    if (allFour && wasNew) {
      lastNotice = '✨ Drank from all 4 Lion Heads! Boilermaker Exam Luck unlocked · Straight A’s ahead!';
    } else if (wasNew) {
      lastNotice = `🦁 Drank from the ${lion.label} Head! Good luck on your next exam! (${sippedLions.size}/4 lions)`;
    } else if (allFour) {
      lastNotice = `🦁 Sipped from the ${lion.label} Head! Extra Boilermaker good luck! (4/4 lions)`;
    } else {
      lastNotice = `🦁 Refreshed at the ${lion.label} Head! Try all 4 lions for straight A’s! (${sippedLions.size}/4)`;
    }
    worldNotice?.(lastNotice);

    return {
      lion: lion.id,
      label: lion.label,
      faceYaw: drinkFaceYaw,
      count: sippedLions.size,
      totalDrinks,
    };
  }

  function reset() {
    drinking = false;
    drinkTimer = 0;
    drinkLion = null;
  }

  function updateEffects(dt) {
    if (luckBannerTimer > 0) luckBannerTimer = Math.max(0, luckBannerTimer - dt);

    if (sparkTimer > 0) {
      sparkTimer = Math.max(0, sparkTimer - dt);
      const attr = sparkGeo.attributes.position;
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparkLife[i] -= dt;
        const x = attr.getX(i) + sparkVel[i * 3] * dt;
        const y = attr.getY(i) + sparkVel[i * 3 + 1] * dt;
        const z = attr.getZ(i) + sparkVel[i * 3 + 2] * dt;
        sparkVel[i * 3 + 1] *= Math.max(0, 1 - dt * 1.4);
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
      sparkMat.opacity = Math.min(0.95, sparkTimer * 0.72);
      if (sparkTimer <= 0) sparks.visible = false;
    }
  }

  function updateDrink(dt, pos, vel, avatar, movePressed = false) {
    if (!drinking) return false;
    // Allow player to walk away immediately after the first 0.15s sip
    if (movePressed && drinkTimer < 1.50) {
      reset();
      return false;
    }
    drinkTimer -= dt;
    pos.x = drinkStandX;
    pos.z = drinkStandZ;
    pos.y = world.ground(drinkStandX, drinkStandZ) + 0.30;
    if (vel) vel.set(0, 0, 0);
    if (avatar?.model) {
      avatar.model.rotation.y = drinkFaceYaw;
      // Gentle lean-forward crouch pose toward the lion's arching drinking stream
      const phase = 1 - Math.max(0, drinkTimer) / 1.65;
      const lean = Math.sin(Math.min(1, phase) * Math.PI) * 0.58;
      avatar.pose?.(0, false, false, lean, 0, 0);
    }
    if (drinkTimer <= 0) {
      reset();
      return false;
    }
    return true;
  }

  function uiState(pos) {
    const lion = nearestLion(pos);
    if (!lion) return { visible: false, label: '' };
    if (drinking) return { visible: true, label: `🦁 Drinking from ${lion.label}… `, active: true };
    if (sippedLions.size >= 4) {
      return { visible: true, label: `🦁 Sip ${lion.label} for Extra Luck `, active: false };
    }
    if (sippedLions.size > 0 && !sippedLions.has(lion.id)) {
      return { visible: true, label: `🦁 Drink from ${lion.label} (${sippedLions.size}/4) `, active: false };
    }
    return { visible: true, label: '🦁 Drink Water for Good Luck ', active: false };
  }

  function statusText() {
    if (drinking && drinkLion) return `🦁 Drinking from ${drinkLion.label} Head…`;
    if (luckBannerTimer > 0) {
      return sippedLions.size >= 4
        ? '✨ Lion Head Luck · 4/4 Lions (Straight A’s)'
        : `🦁 Exam Good Luck · ${sippedLions.size}/4 Lion Heads`;
    }
    return '';
  }

  return {
    center: { x: CX, z: CZ },
    active: () => drinking,
    near: pos => Boolean(nearestLion(pos)),
    resolveCollision,
    startDrink,
    reset,
    updateEffects,
    updateDrink,
    uiState,
    statusText,
    unlockAudio: () => audio.unlock(),
    debugState: () => ({
      x: CX,
      z: CZ,
      drinking,
      lions: [...sippedLions],
      count: sippedLions.size,
      totalDrinks,
      blessed: luckBannerTimer > 0,
      lastNotice,
    }),
  };
}
