import * as T from 'three';
import { SINNINGER_CENTER } from './landmarks/sinninger-pond.js';

// Interactive sitting & swan-diving at Sinninger Pond (Reflection Park, -31.15, 168.85).
// Zero extra meshes / zero extra draw calls — reuses fountainRun's splash pool, wake-ripple
// uniform, and pre-baked WebAudio splash SFX.

const CX = SINNINGER_CENTER.x;
const CZ = SINNINGER_CENTER.z;
const PLAZA_Y = 0.056;
const WATER_Y = 0.252;
const COPING_TOP_Y = 0.318;
const PLAZA_RADIUS = 7.72;
const WALL_R = PLAZA_RADIUS + 0.44; // 8.16m curved split-face limestone seat walls
const WALL_ARCS = [
  [-0.46, 1.24], // East arc
  [1.94, 2.74],  // SW arc
  [3.46, 5.06],  // NW/North arc
];
const CORNER_ANGLES = [-1.02, -1.02 + (Math.PI * 2) / 3, -1.02 + (Math.PI * 4) / 3];
const SIDE_R = 2.1755; // Distance from center to straight inner water edge
const LEDGE_R = SIDE_R + 0.14; // Smooth poolside inner coping lip right in front of the iris planters
const LEDGE_HALF_SPAN = 1.18;  // Clear of the 3 corner spillway piers

// SW black cast-iron park bench (matches sinninger-pond.js line 626)
const BENCH_LOCAL_X = -6.15;
const BENCH_LOCAL_Z = 6.25;

function normalizeAngle(a) {
  let r = a % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r;
}

function angleInArc(angle, a0, a1) {
  const span = a1 - a0;
  const diff = normalizeAngle(angle - a0);
  if (diff <= span) return a0 + diff;
  // Return nearest endpoint if just slightly outside
  const distToEnd = Math.abs(diff - span);
  const distToStart = Math.PI * 2 - diff;
  return distToEnd < distToStart ? a1 : a0;
}

export function createPondInteract(world, fountainRun) {
  const baseY = world.ground(CX, CZ) + 0.24;
  const waterWorldY = baseY + WATER_Y;
  const plazaWorldY = baseY + PLAZA_Y;
  const seatWallTopY = baseY + PLAZA_Y + 0.462;
  const benchTopY = baseY + PLAZA_Y + 0.455;
  const copingTopY = baseY + COPING_TOP_Y + 0.015;

  // Mode: 'none' | 'sitting' | 'diving' | 'swimming'
  let mode = 'none';
  let activeSeat = null;
  let sitTime = 0;
  let diveTime = 0;
  let diveDuration = 0.68;
  let diveStart = new T.Vector3();
  let diveTarget = new T.Vector3();
  let divePeakY = 0;
  let diveYaw = 0;
  let swimTime = 0;
  let splashAccum = 0;
  let diveCount = 0;

  function findNearestSeat(pos) {
    const dx = pos.x - CX;
    const dz = pos.z - CZ;
    const r = Math.hypot(dx, dz);
    if (r > 12.2) return null;

    let best = null;
    const consider = (cand) => {
      const d = Math.hypot(pos.x - cand.x, pos.z - cand.z);
      if (d <= cand.maxDist && (!best || d < best.dist)) {
        best = { ...cand, dist: d };
      }
    };

    // 1. SW black cast-iron Reflection Park bench (2 seating spots)
    const benchX = CX + BENCH_LOCAL_X;
    const benchZ = CZ + BENCH_LOCAL_Z;
    const benchFacing = Math.atan2(CX - benchX, CZ - benchZ);
    const btx = Math.cos(benchFacing), btz = -Math.sin(benchFacing);
    for (const offset of [-0.45, 0.45]) {
      consider({
        kind: 'bench',
        label: 'Park Bench',
        x: benchX + btx * offset,
        y: benchTopY,
        z: benchZ + btz * offset,
        yaw: benchFacing,
        standX: benchX + btx * offset + Math.sin(benchFacing) * 0.72,
        standZ: benchZ + btz * offset + Math.cos(benchFacing) * 0.72,
        dangle: false,
        maxDist: 2.35,
      });
    }

    // 2. Three curved split-face Indiana-limestone perimeter seat walls
    const ang = Math.atan2(dz, dx);
    for (let i = 0; i < WALL_ARCS.length; i++) {
      const [a0, a1] = WALL_ARCS[i];
      const clamped = angleInArc(ang, a0 + 0.08, a1 - 0.08);
      const sx = CX + Math.cos(clamped) * WALL_R;
      const sz = CZ + Math.sin(clamped) * WALL_R;
      const faceYaw = Math.atan2(CX - sx, CZ - sz);
      consider({
        kind: 'wall',
        label: 'Limestone Seat Wall',
        x: sx,
        y: seatWallTopY,
        z: sz,
        yaw: faceYaw,
        standX: CX + Math.cos(clamped) * (WALL_R - 0.92),
        standZ: CZ + Math.sin(clamped) * (WALL_R - 0.92),
        dangle: true,
        maxDist: 2.45,
      });
    }

    // 3. Three smooth poolside coping ledges right at the water's edge
    for (let k = 0; k < 3; k++) {
      const midA = CORNER_ANGLES[k] + Math.PI / 3;
      const nx = Math.cos(midA), nz = Math.sin(midA);
      const tx = -nz, tz = nx;
      const proj = T.MathUtils.clamp(dx * tx + dz * tz, -LEDGE_HALF_SPAN, LEDGE_HALF_SPAN);
      const sx = CX + nx * LEDGE_R + tx * proj;
      const sz = CZ + nz * LEDGE_R + tz * proj;
      const faceYaw = Math.atan2(-nx, -nz); // Facing straight over the dark mirror water
      consider({
        kind: 'ledge',
        label: 'Pond Edge',
        x: sx,
        y: copingTopY,
        z: sz,
        yaw: faceYaw,
        standX: CX + nx * (LEDGE_R + 1.95) + tx * proj,
        standZ: CZ + nz * (LEDGE_R + 1.95) + tz * proj,
        dangle: true,
        maxDist: 2.35,
      });
    }

    return best;
  }

  function canDiveFrom(pos) {
    if (mode === 'diving' || mode === 'swimming') return false;
    const d = Math.hypot(pos.x - CX, pos.z - CZ);
    // Available anywhere inside Reflection Park courtyard / seat walls / pond rim
    return d <= 10.6;
  }

  function startSit(pos, velocity) {
    const seat = findNearestSeat(pos);
    if (!seat) return null;
    mode = 'sitting';
    activeSeat = seat;
    sitTime = 0;
    velocity.set(0, 0, 0);
    // Place avatar pelvis cleanly flush on the stone/bench top (sit() puts hip at local y=0.50)
    pos.set(seat.x, seat.y - 0.48, seat.z);
    return seat;
  }

  function standUp(pos, velocity) {
    if (mode === 'none') return false;
    const prevMode = mode;
    const seat = activeSeat;
    mode = 'none';
    activeSeat = null;
    sitTime = 0;
    swimTime = 0;
    if (prevMode === 'sitting' && seat) {
      pos.set(seat.standX, Math.max(plazaWorldY, world.ground(seat.standX, seat.standZ) + 0.30), seat.standZ);
      velocity.set(0, 0, 0);
    } else if (prevMode === 'swimming' || prevMode === 'diving') {
      // Hop cleanly onto the nearest straight poolside edge clear of corner piers
      const dx = pos.x - CX, dz = pos.z - CZ;
      let bestK = 0, bestDot = -Infinity;
      for (let k = 0; k < 3; k++) {
        const midA = CORNER_ANGLES[k] + Math.PI / 3;
        const dot = dx * Math.cos(midA) + dz * Math.sin(midA);
        if (dot > bestDot) { bestDot = dot; bestK = k; }
      }
      const midA = CORNER_ANGLES[bestK] + Math.PI / 3;
      const ex = CX + Math.cos(midA) * (LEDGE_R + 2.05);
      const ez = CZ + Math.sin(midA) * (LEDGE_R + 2.05);
      pos.set(ex, Math.max(plazaWorldY + 0.02, world.ground(ex, ez) + 0.30), ez);
      velocity.set(0, 2.8, 0);
    }
    return true;
  }

  function startDive(pos, velocity, worldNotice) {
    if (!canDiveFrom(pos)) return false;
    const dx = pos.x - CX;
    const dz = pos.z - CZ;
    const dist = Math.hypot(dx, dz);
    // Choose a clean deep-center landing point slightly offset toward launch side
    const targetOffset = dist > 1.2 ? 0.55 : 0.0;
    const ux = dist > 0.01 ? dx / dist : 0;
    const uz = dist > 0.01 ? dz / dist : 1;

    diveStart.copy(pos);
    if (mode === 'sitting' && activeSeat) {
      diveStart.y = activeSeat.y;
    }
    diveTarget.set(CX + ux * targetOffset, waterWorldY - 0.54, CZ + uz * targetOffset);
    diveDuration = T.MathUtils.clamp(0.56 + dist * 0.045, 0.58, 0.92);
    divePeakY = Math.max(diveStart.y, waterWorldY) + T.MathUtils.clamp(1.25 + dist * 0.14, 1.35, 2.35);
    diveYaw = Math.atan2(diveTarget.x - diveStart.x, diveTarget.z - diveStart.z);
    diveTime = 0;
    swimTime = 0;
    splashAccum = 0;
    activeSeat = null;
    mode = 'diving';
    velocity.set(0, 0, 0);
    diveCount++;
    worldNotice?.('Swan dive into Sinninger Pond!');
    return true;
  }

  function reset() {
    mode = 'none';
    activeSeat = null;
    sitTime = 0;
    diveTime = 0;
    swimTime = 0;
    splashAccum = 0;
  }

  // Called inside physics() when pondInteract.active() is true.
  function updateActive(dt, pos, velocity, avatar, opts = {}) {
    const {
      forward = 0,
      strafe = 0,
      look = null,
      wantJump = false,
      action = 0,
      actionElapsed = 0,
      soundEnabled = true,
      worldNotice = null,
    } = opts;

    if (mode === 'sitting' && activeSeat) {
      // Pressing WASD or Space stands up immediately and hands control back to normal physics
      if (wantJump || Math.abs(forward) > 0.15 || Math.abs(strafe) > 0.15) {
        standUp(pos, velocity);
        return false;
      }
      sitTime += dt;
      pos.set(activeSeat.x, activeSeat.y - 0.48, activeSeat.z);
      velocity.set(0, 0, 0);
      avatar.model.rotation.y = activeSeat.yaw;
      avatar.sit?.(sitTime, activeSeat.dangle, action, actionElapsed);
      return true;
    }

    if (mode === 'diving') {
      diveTime += dt;
      const t = Math.min(1, diveTime / diveDuration);
      const sx = T.MathUtils.lerp(diveStart.x, diveTarget.x, t);
      const sz = T.MathUtils.lerp(diveStart.z, diveTarget.z, t);
      // Quadratic Bezier arc through divePeakY
      const inv = 1 - t;
      const sy = inv * inv * diveStart.y + 2 * inv * t * divePeakY + t * t * diveTarget.y;
      pos.set(sx, sy, sz);
      velocity.set(0, 0, 0);
      avatar.model.rotation.y = diveYaw;
      avatar.dive?.('arc', t);

      if (t >= 1) {
        mode = 'swimming';
        swimTime = 0;
        splashAccum = 0;
        fountainRun.triggerBigSplash?.(diveTarget.x, waterWorldY, diveTarget.z, soundEnabled);
        worldNotice?.('Splash! Swimming in Sinninger Pond · Space or E to climb out');
      }
      return true;
    }

    if (mode === 'swimming') {
      if (wantJump) {
        standUp(pos, velocity);
        return false;
      }
      swimTime += dt;
      // Allow gentle swimming around inside the triangular reflecting pool
      const moveMag = Math.hypot(forward, strafe);
      if (look && moveMag > 0.12) {
        const limit = Math.max(1, moveMag);
        const mx = (look.x * forward - look.z * strafe) / limit;
        const mz = (look.z * forward + look.x * strafe) / limit;
        const swimSpeed = 1.85;
        let nx = pos.x + mx * swimSpeed * dt;
        let nz = pos.z + mz * swimSpeed * dt;
        // Clamp softly inside the inner mirror basin (keep clear of corner spillway piers)
        const rdx = nx - CX, rdz = nz - CZ;
        const r = Math.hypot(rdx, rdz);
        if (r > 1.72) {
          nx = CX + (rdx / r) * 1.72;
          nz = CZ + (rdz / r) * 1.72;
        }
        pos.x = nx;
        pos.z = nz;
        velocity.set(mx * swimSpeed, 0, mz * swimSpeed);
        avatar.model.rotation.y = Math.atan2(mx, mz);
      } else {
        velocity.set(0, 0, 0);
      }

      pos.y = waterWorldY - 0.56 + Math.sin(swimTime * 3.6) * 0.045;
      avatar.dive?.('swim', swimTime);

      // Gentle ongoing water ripple / splash droplets while paddling
      splashAccum += dt;
      if (splashAccum >= (moveMag > 0.12 ? 0.24 : 0.65)) {
        splashAccum = 0;
        fountainRun.triggerSwimRipple?.(pos.x, waterWorldY, pos.z, moveMag > 0.12);
      }
      return true;
    }

    return false;
  }

  function statusText() {
    if (mode === 'sitting') return `Sitting at Sinninger Pond (${activeSeat?.label || 'Reflection Park'}) · WASD/Space to stand`;
    if (mode === 'diving') return 'Diving into Sinninger Pond!';
    if (mode === 'swimming') return 'Swimming in Sinninger Pond · WASD to paddle · Space/E to climb out';
    return '';
  }

  function uiState(pos) {
    if (mode === 'sitting') {
      return { sitLabel: 'Stand up ', sitVisible: true, diveVisible: true, diveLabel: 'Dive into Pond ' };
    }
    if (mode === 'swimming') {
      return { sitLabel: 'Climb out of Pond ', sitVisible: true, diveVisible: false, diveLabel: '' };
    }
    if (mode === 'diving') {
      return { sitLabel: '', sitVisible: false, diveVisible: false, diveLabel: '' };
    }
    const seat = findNearestSeat(pos);
    const dive = canDiveFrom(pos);
    return {
      sitLabel: seat ? `Sit at ${seat.label} ` : '',
      sitVisible: Boolean(seat),
      diveVisible: dive,
      diveLabel: dive ? 'Dive into Pond ' : '',
    };
  }

  function debugState() {
    return {
      mode,
      seat: activeSeat ? { kind: activeSeat.kind, label: activeSeat.label, x: activeSeat.x, y: activeSeat.y, z: activeSeat.z } : null,
      sitTime: Number(sitTime.toFixed(2)),
      swimTime: Number(swimTime.toFixed(2)),
      diveCount,
    };
  }

  return {
    active: () => mode !== 'none',
    mode: () => mode,
    findNearestSeat,
    canDiveFrom,
    startSit,
    standUp,
    startDive,
    updateActive,
    statusText,
    uiState,
    reset,
    debugState,
  };
}
