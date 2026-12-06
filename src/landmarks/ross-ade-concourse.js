import * as T from 'three';
import { drawGoldP } from './gold-p.js';

// Ross-Ade Stadium Walkable Concourse, Student Section, Rail Yard & Gameday Upgrades
// Bolts seamlessly onto the Tyler Trent Student Gate 2nd-floor concourse deck (y = 12.95m)
// and makes Ross-Ade's East/SE/South/North concourses, Student Section (Sections 108-116),
// South End Zone "Rail Yard" safe-standing deck, and Tiller Tunnel -> Rohrman Field fully walkable!

export const ROSS_ADE_CX = -391.05;
export const ROSS_ADE_CZ = -643.52;
export const ROSS_ADE_FIELD_Y = 5.0;
export const ROSS_ADE_SX = 0.2603;
export const ROSS_ADE_SZ = 0.9655;
export const ROSS_ADE_EX = 0.9655;
export const ROSS_ADE_EZ = -0.2603;
export const ROSS_ADE_YAW = Math.atan2(ROSS_ADE_SX, ROSS_ADE_SZ);

// Matches TYLER_TRENT_CONCOURSE_Y = 12.95m (rh = +7.95m above Rohrman Field, ~+5.3m above John R. Wooden Dr)
export const ROSS_ADE_CONCOURSE_Y = 12.95;
export const ROSS_ADE_CONCOURSE_RH = ROSS_ADE_CONCOURSE_Y - ROSS_ADE_FIELD_Y; // 7.95m
// Mid-bowl vomitory landing (matches existing East/West vomitory portals at e=49.0, rh=11.4m -> y=16.40m)
export const ROSS_ADE_VOM_OUT_RH = 11.35;
export const ROSS_ADE_VOM_OUT_Y = ROSS_ADE_FIELD_Y + ROSS_ADE_VOM_OUT_RH; // 16.35m
// Rail Yard top concourse level (Tier 5 is ry=8.20m -> y=13.20m, seamlessly level with 12.95m concourse!)
export const ROSS_ADE_RAILYARD_TOP_RH = 8.20;
export const ROSS_ADE_RAILYARD_TOP_Y = ROSS_ADE_FIELD_Y + ROSS_ADE_RAILYARD_TOP_RH; // 13.20m
// South End Zone Upper Scoreboard Overlook Deck (top of south brick podium rh=13.25m -> y=18.25m)
export const ROSS_ADE_SOUTH_UPPER_RH = 13.25;
export const ROSS_ADE_SOUTH_UPPER_Y = ROSS_ADE_FIELD_Y + ROSS_ADE_SOUTH_UPPER_RH; // 18.25m

const NORTH_CENTER_E = -0.7;
const S_CURVE = -48.5;
const S_SOUTH = 56.0;
const R_INNER = 32.5;
const R_OUTER = 74.5;
const TIERS = 11;
const STEP_W = 3.85;
const STEP_H = 1.82;

// 5 wide open walk-through East Student Section vomitory ramps linking East Concourse L2 (e=75, y=12.95)
// directly up into the mid-bowl Student Section vomitory portals (e=49.0, t=4, y=16.35m)!
export const EAST_VOMITORIES = [
  { s: 44.0, sec: '108', label: 'STUDENT SECTION' },
  { s: 25.0, sec: '110', label: 'STUDENT SECTION' },
  { s: 6.0,  sec: '112', label: 'STUDENT SECTION' },
  { s: -13.0, sec: '114', label: 'STUDENT SECTION' },
  { s: -32.0, sec: '116', label: 'BOILERMAKER STANDS' },
];

const P = {
  brick: '#944a3c',
  brickDeep: '#76382d',
  limestone: '#d7cdb8',
  stoneTrim: '#c5ba9f',
  concrete: '#b7b3ab',
  concreteDark: '#86837c',
  steel: '#32373e',
  steelLight: '#5a626d',
  black: '#1f2329',
  gold: '#cfb991',
  goldBright: '#e3c786',
  bronze: '#6b5336',
  glassWarm: '#e6c588',
  glassDark: '#26303b',
  roofSlate: '#3c4046',
};

export function toRossAdeES(x, z) {
  const dx = x - ROSS_ADE_CX;
  const dz = z - ROSS_ADE_CZ;
  return [dx * ROSS_ADE_EX + dz * ROSS_ADE_EZ, dx * ROSS_ADE_SX + dz * ROSS_ADE_SZ];
}

export function fromRossAdeES(e, s) {
  return [
    ROSS_ADE_CX + e * ROSS_ADE_EX + s * ROSS_ADE_SX,
    ROSS_ADE_CZ + e * ROSS_ADE_EZ + s * ROSS_ADE_SZ,
  ];
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Compute exact walkable floor elevation inside Ross-Ade Stadium concourses, vomitories, stands, Rail Yard & Tiller Tunnel.
// Returns world Y if the point is on a walkable elevated stadium surface, or null if outside.
export function rossAdeSurfaceY(x, z) {
  // Fast world-space AABB reject around Ross-Ade complex
  if (x < -515 || x > -265 || z < -780 || z > -530) return null;
  const [e, s] = toRossAdeES(x, z);

  // 1) East 2nd-Floor Concourse Promenade (bolts flush to Tyler Trent Gate L2 deck at e=78..88, s=52.5..62.6, y=12.95m)
  if (e >= 74.0 && e <= 80.6 && s >= -49.0 && s <= 62.8) {
    return ROSS_ADE_CONCOURSE_Y;
  }

  // 2) SE Corner Concourse Promenade (level walk west from Tyler Trent L2 deck straight into the South End Zone / Rail Yard,
  //    routed cleanly north of the 160-ft America250 Flagpole mound at e=53.0, s=72.5!)
  if (e >= 33.0 && e <= 81.0 && s >= 57.5 && s <= 65.8) {
    const t = clamp((38.0 - e) / 5.0, 0, 1);
    return ROSS_ADE_CONCOURSE_Y + (ROSS_ADE_RAILYARD_TOP_Y - ROSS_ADE_CONCOURSE_Y) * t;
  }
  // West SE Concourse Apron linking SE Promenade (s=65.8) south into Rail Yard East Stairs & Upper Overlook Stairs (west of flagpole!)
  if (e >= 33.0 && e <= 44.5 && s > 65.8 && s <= 73.2) {
    const t = clamp((38.0 - e) / 5.0, 0, 1);
    return ROSS_ADE_CONCOURSE_Y + (ROSS_ADE_RAILYARD_TOP_Y - ROSS_ADE_CONCOURSE_Y) * t;
  }

  // 3) South End Zone Upper Scoreboard Overlook Stairs (e = 34.5..44.5, s = 73.2..77.2 -> completely west of America250 Flagpole!)
  if (e >= 34.5 && e <= 44.5 && s >= 73.2 && s <= 77.2) {
    const t = clamp((44.5 - e) / (44.5 - 34.5), 0, 1);
    return ROSS_ADE_CONCOURSE_Y + (ROSS_ADE_SOUTH_UPPER_Y - ROSS_ADE_CONCOURSE_Y) * t;
  }

  // 4) South End Zone Upper Scoreboard Overlook Concourse (right beneath the Monster 150-ft HDR Scoreboard!)
  if (e >= -37.8 && e <= 34.8 && s >= 75.0 && s <= 78.2) {
    return ROSS_ADE_SOUTH_UPPER_Y;
  }

  // 5) Twin Flanking South Grand Stairs climbing from Front Row (s=60.6, y=7.40m) up to Upper Scoreboard Overlook (s=75.0, y=18.25m)!
  if (s >= 60.6 && s <= 75.0 && ((e >= 30.2 && e <= 34.0) || (e >= -35.8 && e <= -32.2))) {
    const t = clamp((s - 60.6) / (75.0 - 60.6), 0, 1);
    return 7.40 + (ROSS_ADE_SOUTH_UPPER_Y - 7.40) * t;
  }

  // 6) Full 9-Tier South End Zone Safe-Standing Student Section ("THE RAIL YARD", s = 60.6..75.0, ry = 2.40..12.80m -> y = 7.40..17.80m!)
  if (s >= 60.6 && s <= 75.0 && e >= -33.5 && e <= 30.5) {
    const rFloat = clamp((s - 60.6) / 1.60, 0, 8.99);
    const r = Math.min(8, Math.floor(rFloat));
    // Leave lower Tiers 0-2 notched around Tiller Tunnel (e > 20.2) so players walk smoothly into Tiller Tunnel below!
    if (r >= 3 || e <= 20.4) {
      return ROSS_ADE_FIELD_Y + 2.40 + r * 1.30;
    }
  }

  // 7) Walkable Tiller Tunnel & SE Field Ramp (e = 22.6..28.4, s = 51.5..61.8 -> descends from Rail Yard y=7.40m straight onto Rohrman Field y=5.00m!)
  if (e >= 22.6 && e <= 28.4 && s >= 51.5 && s <= 61.8) {
    const t = clamp((s - 52.5) / (61.2 - 52.5), 0, 1);
    return ROSS_ADE_FIELD_Y + t * 2.4;
  }

  // 8) SW Corner Concourse Promenade (mirrors SE: links Rail Yard / South Concourse west to West Bowl access at 12.95m)
  if (e >= -75.5 && e <= -34.2 && s >= 57.0 && s <= 73.0) {
    const t = clamp((-34.2 - e) / 5.0, 0, 1);
    return ROSS_ADE_RAILYARD_TOP_Y + (ROSS_ADE_CONCOURSE_Y - ROSS_ADE_RAILYARD_TOP_Y) * t;
  }

  // 9) Open Walk-Through East Student Section Vomitory Ramps (e = 48.5..75.0 -> gentle 7.4-deg ramp from Concourse L2 12.95m up to Mid-Bowl Portal 16.35m!)
  //    Only activate when walking inside the vomitory corridor (at/below vomitory ceiling) so players walking along the upper stands above pass cleanly!
  for (const vom of EAST_VOMITORIES) {
    if (Math.abs(s - vom.s) <= 2.65 && e >= 48.5 && e <= 75.5) {
      const t = clamp((75.0 - e) / (75.0 - 49.0), 0, 1);
      return ROSS_ADE_CONCOURSE_Y + (ROSS_ADE_VOM_OUT_Y - ROSS_ADE_CONCOURSE_Y) * t;
    }
  }

  // 10) Walkable East Sideline Student Section Bowl Stands (e = 32.6..74.95, s = -48.5..56.0)
  if (e >= 32.6 && e <= 74.95 && s >= S_CURVE && s <= S_SOUTH) {
    const tIdx = clamp(Math.floor((e - 32.6) / STEP_W), 0, TIERS - 1);
    return ROSS_ADE_FIELD_Y + 2.2 + (tIdx + 1) * STEP_H + 0.14;
  }

  // 11) Walkable West Sideline Bowl Stands (e = -76.5..-34.2, s = -48.5..56.0)
  if (e >= -76.5 && e <= -34.2 && s >= S_CURVE && s <= S_SOUTH) {
    const tIdx = clamp(Math.floor((-34.2 - e) / STEP_W), 0, TIERS - 1);
    return ROSS_ADE_FIELD_Y + 2.2 + (tIdx + 1) * STEP_H + 0.14;
  }

  // 12) Walkable North Horseshoe Curved Bowl + North Concourse Promenade (s < -48.5)
  if (s < S_CURVE) {
    const r = Math.hypot(e - NORTH_CENTER_E, s - S_CURVE);
    if (r >= R_INNER && r <= R_OUTER) {
      const dr = (R_OUTER - R_INNER) / TIERS;
      const tIdx = clamp(Math.floor((r - R_INNER) / dr), 0, TIERS - 1);
      return ROSS_ADE_FIELD_Y + 2.2 + (tIdx + 1) * STEP_H + 0.14;
    }
    if (r > R_OUTER && r <= R_OUTER + 6.5) {
      return ROSS_ADE_CONCOURSE_Y;
    }
  }

  return null;
}

// Hook for world.ground(x, z): returns exact walkable elevation on Ross-Ade's concourses, vomitories, stands, Rail Yard & Tiller Tunnel
export function rossAdeGroundY(x, z, rawY) {
  const sy = rossAdeSurfaceY(x, z);
  if (sy === null) return rawY;
  // Return exact stadium floor directly for Tiller Tunnel, Rail Yard & inner bowl stands
  const [e, s] = toRossAdeES(x, z);
  if (e >= 22.6 && e <= 28.4 && s >= 51.5 && s <= 61.8) return sy;
  if (e >= -35.8 && e <= 34.0 && s >= 60.5 && s <= 75.2) return sy;
  if (s >= S_CURVE && s <= S_SOUTH && ((e >= 32.6 && e <= 74.95) || (e >= -76.5 && e <= -34.2))) return sy;
  if (s < S_CURVE) {
    const r = Math.hypot(e - NORTH_CENTER_E, s - S_CURVE);
    if (r >= R_INNER && r <= R_OUTER) return sy;
  }
  return Math.max(rawY, sy);
}

// Exempt Ross-Ade bowl (8706157) & South End Zone (1122575972) colliders ONLY when the player is
// on a walkable stadium concourse, vomitory, Rail Yard, bowl seating tier, or Tiller Tunnel!
// Ground-level street exterior walls remain solid so players enter via Tyler Trent Gate stairs or Tiller Tunnel.
export function isRossAdeWalkableExempt(buildingId, x, z, y) {
  if (buildingId !== 8706157 && buildingId !== 1122575972) return false;
  const sy = rossAdeSurfaceY(x, z);
  if (sy === null) return false;
  return y >= sy - 1.85;
}

// Suppress raw OSM footways inside the elevated SE/East concourse bridge so zero flat strips Z-fight
export function isRossAdeConcourseWay(type, points) {
  if (!points || points.length < 2) return false;
  if (type !== 'footway' && type !== 'path' && type !== 'steps' && type !== 'pedestrian') return false;
  let inside = 0;
  for (const [x, z] of points) {
    const [e, s] = toRossAdeES(x, z);
    if (e >= 33.0 && e <= 81.5 && s >= 53.0 && s <= 77.0) inside++;
  }
  return inside * 2 >= points.length;
}

function makeCanvasSign(drawFn, texW, texH, meshW, meshH, opts = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = texW;
  canvas.height = texH;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, texW, texH);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: opts.emissive ? tex : null,
    emissive: new T.Color(opts.emissive ? '#ffffff' : '#000000'),
    emissiveIntensity: opts.emissiveIntensity ?? 0.25,
    roughness: 0.42,
    metalness: 0.08,
    side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(meshW, meshH), mat);
  mesh.name = opts.name || 'Ross-Ade Sign';
  mesh.matrixAutoUpdate = false;
  return { mesh, mat };
}

function placeSign(group, glowMaterials, sign, pt, e, s, rh, extraYaw = 0, day = 0.14, night = 0.78) {
  if (!sign) return;
  const [wx, wy, wz] = pt(e, s, rh);
  sign.mesh.position.set(wx, wy, wz);
  sign.mesh.rotation.y = ROSS_ADE_YAW + extraYaw;
  sign.mesh.updateMatrix();
  group.add(sign.mesh);
  glowMaterials.push({ mat: sign.mat, day, night });
}

// Build all architectural & gameday upgrades inside Ross-Ade Stadium!
// Called from buildRossAde() using its shared batch `m`, `pt`, `worldXZ`, `lbox`, and `addGlowBox`.
export function buildRossAdeUpgrades(group, world, material, glowMaterials, ctx) {
  const { pt, worldXZ, lbox, m, addGlowBox } = ctx;
  const cRh = ROSS_ADE_CONCOURSE_RH;      // 7.95m above fieldY -> world Y = 12.95m (matches TYLER_TRENT_CONCOURSE_Y!)
  const ryRh = ROSS_ADE_RAILYARD_TOP_RH;  // 8.20m above fieldY -> world Y = 13.20m (Rail Yard Tier 5!)
  const suRh = ROSS_ADE_SOUTH_UPPER_RH;   // 13.25m above fieldY -> world Y = 18.25m (Under Jumbotron!)
  const vomOutRh = ROSS_ADE_VOM_OUT_RH;   // 11.35m above fieldY -> world Y = 16.35m (Mid-bowl portals!)

  // =========================================================================
  // 1. EAST 2ND-FLOOR CONCOURSE PROMENADE (y = 12.95m, bolted to Tyler Trent L2!)
  // =========================================================================
  const eastDeckLen = 112.0; // s: -49.0 .. +63.0
  const eastDeckMid = 7.0;
  lbox(6.8, 0.62, eastDeckLen, 77.6, eastDeckMid, cRh - 0.31, P.concrete, 4);
  // Crisp Purdue Old Gold & charcoal concourse edge fascia along east outer rim
  lbox(0.28, 0.56, eastDeckLen, 81.0, eastDeckMid, cRh - 0.30, P.black, 0);
  lbox(0.34, 0.16, eastDeckLen, 81.02, eastDeckMid, cRh - 0.04, P.gold, 3);
  // Brushed-steel concourse overlook guardrails along open east breezeway gaps between pavilions
  // (keep s=52.3..62.6 wide OPEN so Tyler Trent Gate's west 2nd-floor portal flows straight onto the concourse!)
  for (const [s0, s1] of [[-20.5, -12.7], [6.7, 14.4]]) {
    const sl = s1 - s0;
    const sm = (s0 + s1) * 0.5;
    lbox(0.32, 0.24, sl, 80.75, sm, cRh + 0.12, P.limestone, 3);
    lbox(0.08, 0.08, sl, 80.75, sm, cRh + 1.15, P.steel, 0);
    lbox(0.05, 0.05, sl, 80.75, sm, cRh + 0.72, P.steelLight, 0);
    lbox(0.05, 0.05, sl, 80.75, sm, cRh + 0.42, P.steelLight, 0);
    const posts = Math.max(2, Math.round(sl / 2.6));
    for (let i = 0; i <= posts; i++) {
      const sp = s0 + (i / posts) * sl;
      lbox(0.08, 1.16, 0.08, 80.75, sp, cRh + 0.58, P.steel, 0);
    }
  }
  // Structural brick & limestone columns supporting the 2nd-floor East Concourse deck cleanly below the slab (never poking through!)
  for (let s = -46; s <= 62; s += 9.0) {
    const colTop = cRh - 0.56;
    const colBot = 0.8;
    const colH = colTop - colBot;
    lbox(1.05, colH, 1.05, 80.2, s, colBot + colH * 0.5, P.brickDeep, 1);
    lbox(1.28, 0.30, 1.28, 80.2, s, colTop - 0.15, P.limestone, 3);
    // Warm overhead concourse lamp post along open outer east rim (skip where pavilions sit directly at e=80.1!)
    if ((s > -20.0 && s < -13.0) || (s > 7.0 && s < 14.0) || s > 53.0) {
      lbox(0.16, 3.6, 0.16, 80.55, s, cRh + 1.8, P.black, 0);
      lbox(0.75, 0.14, 0.28, 80.05, s, cRh + 3.55, P.steel, 0);
      addGlowBox(0.55, 0.10, 0.22, 80.00, s, cRh + 3.46);
    }
  }

  // =========================================================================
  // 2. SE CORNER LEVEL CONCOURSE PROMENADE -> SOUTH RAIL YARD & OVERLOOK STAIRS
  // =========================================================================
  // Wide 8.3m-wide level 2nd-floor concourse bridge running straight WEST from Tyler Trent L2 landing
  // (e=81 -> 33, s=57.5..65.8), cleanly NORTH of the 160-ft America250 Flagpole mound (e=53.0, s=72.5)!
  lbox(48.0, 0.64, 8.4, 57.0, 61.7, cRh - 0.32, P.concrete, 4);
  lbox(48.2, 0.52, 0.32, 57.0, 65.9, cRh - 0.28, P.black, 0);
  lbox(48.2, 0.16, 0.36, 57.0, 65.92, cRh - 0.02, P.gold, 3);
  // West SE Concourse Apron (e=33..44.5, s=65.8..73.2) west of the flagpole connecting to Rail Yard & Scoreboard Overlook stairs
  lbox(11.6, 0.64, 7.6, 38.8, 69.5, cRh - 0.32, P.concrete, 4);
  lbox(0.32, 0.52, 7.6, 44.6, 69.5, cRh - 0.28, P.black, 0);
  lbox(0.36, 0.16, 7.6, 44.62, 69.5, cRh - 0.02, P.gold, 3);
  lbox(0.26, 0.26, 7.5, 44.45, 69.5, cRh + 0.13, P.limestone, 3);
  lbox(0.09, 0.09, 7.5, 44.45, 69.5, cRh + 1.16, P.steel, 0);
  // South overlook limestone curb & brushed-steel guardrail overlooking the 160-ft America250 Flagpole & Mackey Plaza!
  lbox(36.2, 0.26, 0.36, 62.6, 65.75, cRh + 0.13, P.limestone, 3);
  lbox(36.2, 0.09, 0.09, 62.6, 65.75, cRh + 1.16, P.steel, 0);
  lbox(36.2, 0.05, 0.05, 62.6, 65.75, cRh + 0.72, P.steelLight, 0);
  for (let pe = 44.8; pe <= 80.5; pe += 3.2) {
    lbox(0.09, 1.16, 0.09, pe, 65.75, cRh + 0.58, P.steel, 0);
  }
  // Brick & Indiana-limestone arcade piers supporting the SE Concourse Promenade cleanly below the slab (zero floor poke-through!)
  for (const pe of [36.5, 45.5, 55.5, 65.5, 75.5]) {
    for (const ps of [58.3, 65.1]) {
      const colTop = cRh - 0.58;
      const colBot = 0.6;
      const colH = colTop - colBot;
      lbox(1.20, colH, 1.20, pe, ps, colBot + colH * 0.5, P.brickDeep, 1);
      lbox(1.46, 0.32, 1.46, pe, ps, colTop - 0.16, P.limestone, 3);
    }
  }

  // Grand Staircase climbing from West SE Apron (e=44.5, s=71.2..75.2, flush with concrete deck!) up to South Upper Scoreboard Overlook (e=34.5, y=18.25m)!
  const upSteps = 20;
  const upE0 = 44.5, upE1 = 34.5;
  const upStepW = (upE0 - upE1) / upSteps;
  // Concrete support landing tying foot of stair cleanly into the West SE Apron at e=44.5..46.8, s=72.0..77.2
  lbox(12.4, 0.64, 4.4, 40.6, 75.0, cRh - 0.32, P.concrete, 4);
  for (let i = 0; i < upSteps; i++) {
    const frac = (i + 0.5) / upSteps;
    const ec = upE0 - (i + 0.5) * upStepW;
    const topRh = cRh + (suRh - cRh) * frac;
    const stepH = Math.max(0.75, topRh - (cRh - 0.64));
    lbox(upStepW + 0.14, stepH, 4.0, ec, 75.2, topRh - stepH * 0.5, P.concrete, 4);
    lbox(0.07, 0.04, 3.9, ec - upStepW * 0.46, 75.2, topRh + 0.01, i % 2 === 0 ? P.gold : P.steel, i % 2 === 0 ? 3 : 0);
  }
  const upLen = Math.hypot(upE0 - upE1, suRh - cRh);
  const upTilt = Math.atan2(suRh - cRh, upE0 - upE1);
  for (const sSide of [73.3, 77.1]) {
    const gR = new T.BoxGeometry(upLen, 0.08, 0.08);
    gR.rotateZ(-upTilt);
    gR.rotateY(ROSS_ADE_YAW);
    const [rx, ry, rz] = pt((upE0 + upE1) * 0.5, sSide, (cRh + suRh) * 0.5 + 1.05);
    gR.translate(rx, ry, rz);
    m.add(gR, P.steel, 0);
  }

  // SW Corner Concourse Promenade (mirrors SE at 12.95m connecting Rail Yard west to West Bowl)
  lbox(41.5, 0.64, 15.8, -55.0, 65.0, cRh - 0.32, P.concrete, 4);
  lbox(41.5, 0.26, 0.34, -55.0, 72.8, cRh + 0.13, P.limestone, 3);
  lbox(41.5, 0.09, 0.09, -55.0, 72.8, cRh + 1.16, P.steel, 0);
  for (const pe of [-40.0, -52.0, -64.0, -74.0]) {
    const colTop = cRh - 0.58;
    const colBot = 0.6;
    const colH = colTop - colBot;
    lbox(1.25, colH, 1.25, pe, 72.0, colBot + colH * 0.5, P.brickDeep, 1);
  }

  // =========================================================================
  // 3. BOILERMAKER CONCESSIONS, TEAM STORE & WAYFINDING ON SE & EAST LEVEL 2
  // =========================================================================
  // Featured SE Concourse Promenade concessions tucked cleanly against Ross-Ade's south brick end-cap wall (s=58.2, facing the wide 8.3m promenade!)
  const seConcessions = [
    { e: 63.0, title: 'BOILER GRILL', sub: 'BURGERS · BRATS · TENDERLOINS · COLD DRINKS', accent: '#e3c786' },
    { e: 49.0, title: 'GOLD & BLACK TEAM STORE', sub: 'JERSEYS · HOODIES · T2 GEAR · GAME PROGRAMS', accent: '#cfb991' },
  ];
  for (const sc of seConcessions) {
    const sWall = 58.45;
    lbox(8.4, 3.35, 0.42, sc.e, sWall, cRh + 1.67, P.brickDeep, 1);
    lbox(7.2, 1.45, 0.24, sc.e, sWall + 0.22, cRh + 1.88, P.glassWarm, 5);
    lbox(7.6, 0.14, 0.68, sc.e, sWall + 0.42, cRh + 1.08, P.steelLight, 0);
    lbox(7.4, 1.04, 0.52, sc.e, sWall + 0.34, cRh + 0.52, P.black, 0);
    lbox(7.5, 0.12, 0.56, sc.e, sWall + 0.36, cRh + 0.90, P.gold, 3);
    lbox(8.8, 0.14, 1.25, sc.e, sWall + 0.68, cRh + 2.88, P.black, 0);
    addGlowBox(7.0, 0.06, 0.32, sc.e, sWall + 0.58, cRh + 2.78);
    const sign = makeCanvasSign(
      (c2, w, h) => {
        c2.fillStyle = '#15181e';
        c2.fillRect(0, 0, w, h);
        c2.fillStyle = sc.accent;
        c2.fillRect(0, 0, w, 10);
        c2.fillRect(0, h - 10, w, 10);
        c2.fillStyle = sc.accent;
        c2.textAlign = 'center';
        c2.textBaseline = 'middle';
        c2.font = '900 44px "Helvetica Neue", Arial, sans-serif';
        c2.fillText(sc.title, w / 2, h * 0.40, w - 36);
        c2.fillStyle = '#f3efe6';
        c2.font = '700 21px "Helvetica Neue", Arial, sans-serif';
        c2.fillText(sc.sub, w / 2, h * 0.76, w - 36);
      },
      768,
      144,
      8.0,
      1.15,
      { emissive: true, emissiveIntensity: 0.36, name: `SE Concession ${sc.title}` }
    );
    placeSign(group, glowMaterials, sign, pt, sc.e, sWall + 1.32, cRh + 3.22, 0, 0.24, 0.92);
  }

  // Slim flush-mounted East Concourse Level 2 concessions against the East Pavilion facades (leaving a full wide promenade!)
  const concessionSpecs = [
    { s: 33.0, title: 'PURDUE CREAMERY', sub: 'BOILERMAKER TRACKS · SHAKES · HOT COCOA', accent: '#f3d9a4' },
    { s: -4.0, title: 'HAMMER DOWN CONCESSIONS', sub: 'PRETZELS · NACHOS · POPCORN · PEPSI', accent: '#e3c786' },
    { s: -28.0, title: 'ROSS-ADE PROVISIONS', sub: 'HOT DOGS · WINGS · BOILERMAKER BREW', accent: '#cfb991' },
  ];
  for (const cs of concessionSpecs) {
    const eFront = 80.55;
    lbox(0.28, 1.45, 7.6, eFront - 0.16, cs.s, cRh + 1.88, P.glassWarm, 5);
    lbox(0.62, 0.14, 8.0, eFront - 0.32, cs.s, cRh + 1.08, P.steelLight, 0);
    lbox(0.48, 1.04, 7.8, eFront - 0.25, cs.s, cRh + 0.52, P.black, 0);
    lbox(0.52, 0.12, 7.8, eFront - 0.27, cs.s, cRh + 0.90, P.gold, 3);
    lbox(1.10, 0.14, 8.6, eFront - 0.56, cs.s, cRh + 2.88, P.black, 0);
    addGlowBox(0.30, 0.06, 7.2, eFront - 0.45, cs.s, cRh + 2.78);

    const menuSign = makeCanvasSign(
      (c2, w, h) => {
        c2.fillStyle = '#15181e';
        c2.fillRect(0, 0, w, h);
        c2.fillStyle = cs.accent;
        c2.fillRect(0, 0, w, 10);
        c2.fillRect(0, h - 10, w, 10);
        c2.fillStyle = cs.accent;
        c2.textAlign = 'center';
        c2.textBaseline = 'middle';
        c2.font = '900 44px "Helvetica Neue", Arial, sans-serif';
        c2.fillText(cs.title, w / 2, h * 0.40, w - 36);
        c2.fillStyle = '#f3efe6';
        c2.font = '700 21px "Helvetica Neue", Arial, sans-serif';
        c2.fillText(cs.sub, w / 2, h * 0.76, w - 36);
      },
      768,
      144,
      8.0,
      1.15,
      { emissive: true, emissiveIntensity: 0.36, name: `Concession ${cs.title}` }
    );
    placeSign(group, glowMaterials, menuSign, pt, eFront - 1.12, cs.s, cRh + 3.22, -Math.PI * 0.5, 0.24, 0.92);
  }

  // =========================================================================
  // 4. OPEN WALK-THROUGH EAST STUDENT SECTION VOMITORY RAMPS (SEC 108-116)
  // =========================================================================
  // Gentle 7.4-deg concrete vomitory tunnels climbing from East Concourse L2 (e=75, rh=7.95m)
  // right under the upper deck out into the mid-bowl Student Section portals (e=49.0, rh=11.35m)!
  for (const vom of EAST_VOMITORIES) {
    const vE0 = 75.0, vE1 = 49.0;
    const vRun = vE0 - vE1;
    const vRise = vomOutRh - cRh;
    const vLen = Math.hypot(vRun, vRise);
    const vTilt = Math.atan2(vRise, vRun);

    // Concrete vomitory ramp floor & dark acoustic ceiling slab (3.3m walkable headroom)
    const gFloor = new T.BoxGeometry(vLen, 0.48, 5.4);
    gFloor.rotateZ(-vTilt);
    gFloor.rotateY(ROSS_ADE_YAW);
    const [fx, fy, fz] = pt((vE0 + vE1) * 0.5, vom.s, (cRh + vomOutRh) * 0.5 - 0.24);
    gFloor.translate(fx, fy, fz);
    m.add(gFloor, P.concrete, 4);

    // Side concrete tunnel walls with Purdue Old Gold handrail stripe along the vomitory ramp
    for (const sideS of [-2.85, 2.85]) {
      const gWall = new T.BoxGeometry(vLen, 3.3, 0.42);
      gWall.rotateZ(-vTilt);
      gWall.rotateY(ROSS_ADE_YAW);
      const [wx2, wy2, wz2] = pt((vE0 + vE1) * 0.5, vom.s + sideS, (cRh + vomOutRh) * 0.5 + 1.55);
      gWall.translate(wx2, wy2, wz2);
      m.add(gWall, P.concrete, 4);

      const gStripe = new T.BoxGeometry(vLen, 0.16, 0.48);
      gStripe.rotateZ(-vTilt);
      gStripe.rotateY(ROSS_ADE_YAW);
      const [sx2, sy2, sz2] = pt((vE0 + vE1) * 0.5, vom.s + sideS, (cRh + vomOutRh) * 0.5 + 1.05);
      gStripe.translate(sx2, sy2, sz2);
      m.add(gStripe, P.gold, 3);
    }

    // Warm overhead vomitory tunnel soffit lights guiding fans out toward Rohrman Field
    for (const frac of [0.18, 0.50, 0.82]) {
      const le = vE0 - frac * vRun;
      const lrh = cRh + frac * vRise + 3.05;
      addGlowBox(0.55, 0.08, 3.8, le, vom.s, lrh);
    }

    // Monumental East Concourse Portal Frame (e = 75.8, seated cleanly below the 11.4m limestone belt course!)
    lbox(0.55, 3.35, 0.68, 75.8, vom.s - 2.85, cRh + 1.67, P.brickDeep, 1);
    lbox(0.55, 3.35, 0.68, 75.8, vom.s + 2.85, cRh + 1.67, P.brickDeep, 1);
    lbox(0.72, 0.86, 6.45, 75.8, vom.s, cRh + 2.95, P.black, 0);
    lbox(0.78, 0.12, 6.55, 75.8, vom.s, cRh + 2.50, P.gold, 3);

    // Illuminated Section Entry Header proud of the East Concourse lintel (100% unclipped below limestone cornice!)
    const secSign = makeCanvasSign(
      (c2, w, h) => {
        c2.fillStyle = '#15181d';
        c2.fillRect(0, 0, w, h);
        c2.fillStyle = '#cfb991';
        c2.fillRect(0, 0, w, 10);
        c2.fillRect(0, h - 10, w, 10);
        c2.fillStyle = '#e5cc96';
        c2.textAlign = 'center';
        c2.textBaseline = 'middle';
        c2.font = '900 54px "Helvetica Neue", Arial, sans-serif';
        c2.fillText(`SECTION ${vom.sec}`, w / 2, h * 0.42);
        c2.fillStyle = '#f2ede3';
        c2.font = '800 24px "Helvetica Neue", Arial, sans-serif';
        c2.fillText(`${vom.label}  ·  TO SEATING BOWL`, w / 2, h * 0.78);
      },
      512,
      144,
      5.2,
      0.86,
      { emissive: true, emissiveIntensity: 0.34, name: `Section ${vom.sec} Portal Sign` }
    );
    placeSign(group, glowMaterials, secSign, pt, 76.22, vom.s, cRh + 2.96, Math.PI * 0.5, 0.22, 0.90);

    // Bowl-facing Section Number Plaque above the mid-bowl portal exit (e = 48.6, rh = 14.35m)
    lbox(0.55, 0.36, 5.6, 48.8, vom.s, vomOutRh + 2.85, P.limestone, 3);
    const bowlPlaque = makeCanvasSign(
      (c2, w, h) => {
        c2.fillStyle = '#191d23';
        c2.fillRect(0, 0, w, h);
        c2.strokeStyle = '#cfb991';
        c2.lineWidth = 10;
        c2.strokeRect(8, 8, w - 16, h - 16);
        c2.fillStyle = '#e5cc96';
        c2.textAlign = 'center';
        c2.textBaseline = 'middle';
        c2.font = '900 72px "Helvetica Neue", Arial, sans-serif';
        c2.fillText(vom.sec, w / 2, h * 0.52);
      },
      256,
      128,
      2.6,
      1.15,
      { emissive: true, emissiveIntensity: 0.28, name: `Bowl Section ${vom.sec}` }
    );
    placeSign(group, glowMaterials, bowlPlaque, pt, 48.45, vom.s, vomOutRh + 3.55, -Math.PI * 0.5, 0.16, 0.80);
  }

  // =========================================================================
  // 5. NORTH HORSESHOE ELEVATED CONCOURSE WALKWAY & AAMB BAND BANNER
  // =========================================================================
  const northSegs = 12;
  const rConcourse = R_OUTER + 3.4;
  for (let seg = 0; seg < northSegs; seg++) {
    const a0 = Math.PI + (seg / northSegs) * Math.PI;
    const a1 = Math.PI + ((seg + 1) / northSegs) * Math.PI;
    const am = (a0 + a1) * 0.5;
    const segYaw = -(am - Math.PI * 1.5);
    const chord = 2 * rConcourse * Math.sin(Math.PI / (2 * northSegs)) + 0.9;
    const ce = NORTH_CENTER_E + Math.cos(am) * rConcourse;
    const cs = S_CURVE + Math.sin(am) * rConcourse;
    lbox(chord, 0.58, 6.2, ce, cs, cRh - 0.29, P.concrete, 4, segYaw);
    const rRail = R_OUTER + 6.2;
    const re = NORTH_CENTER_E + Math.cos(am) * rRail;
    const rs = S_CURVE + Math.sin(am) * rRail;
    lbox(chord, 0.24, 0.28, re, rs, cRh + 0.12, P.limestone, 3, segYaw);
    lbox(chord, 0.08, 0.08, re, rs, cRh + 1.14, P.steel, 0, segYaw);
  }

  // All-American Marching Band ("AAMB") North End Zone Gold Banner facing Rohrman Field
  const aambSign = makeCanvasSign(
    (c2, w, h) => {
      c2.fillStyle = '#15181e';
      c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#cfb991';
      c2.fillRect(0, 0, w, 12);
      c2.fillRect(0, h - 12, w, 12);
      c2.fillStyle = '#e5cc96';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '900 42px Georgia, serif';
      c2.fillText('PURDUE ALL-AMERICAN MARCHING BAND', w / 2, h * 0.44, w - 40);
      c2.fillStyle = '#f2ead8';
      c2.font = '700 22px "Helvetica Neue", Arial, sans-serif';
      c2.fillText("HOME OF THE WORLD'S LARGEST DRUM  ·  HAIL PURDUE!", w / 2, h * 0.78, w - 40);
    },
    1024,
    144,
    24.0,
    2.1,
    { emissive: true, emissiveIntensity: 0.26, name: 'All-American Marching Band Banner' }
  );
  placeSign(group, glowMaterials, aambSign, pt, -0.7, -80.4, 2.85, 0, 0.16, 0.82);

  // =========================================================================
  // 6. SOUTH END ZONE 9-TIER STUDENT SECTION UNDER JUMBOTRON & WALKABLE TILLER TUNNEL
  // =========================================================================
  // South Upper Scoreboard Overlook Guardrail (at s = 75.15, suRh = 13.25m, right above Tier 8 & under Jumbotron)
  lbox(68.0, 0.22, 0.28, -1.5, 75.15, suRh + 0.11, P.limestone, 3);
  lbox(68.0, 0.08, 0.08, -1.5, 75.15, suRh + 1.12, P.steel, 0);

  // Twin Flanking Grand Concrete Stairs linking South Student Bowl edge (s=60.6 -> 75.0) to Upper Scoreboard Overlook (13.25m)
  for (const eStair of [-34.0, 32.1]) {
    const rySteps = 26;
    const sTop = 75.0, sBot = 60.6;
    const stepD = (sTop - sBot) / rySteps;
    for (let i = 0; i < rySteps; i++) {
      const frac = (i + 0.5) / rySteps;
      const sc = sTop - (i + 0.5) * stepD;
      const yRh = suRh * (1 - frac) + 2.4 * frac;
      lbox(3.6, 0.78, stepD + 0.12, eStair, sc, yRh - 0.39, P.concrete, 4);
      lbox(3.5, 0.04, 0.07, eStair, sc - stepD * 0.45, yRh + 0.01, i % 2 === 0 ? P.gold : P.steel, i % 2 === 0 ? 3 : 0);
    }
    const rLen = Math.hypot(sTop - sBot, suRh - 2.4);
    const rPitch = Math.atan2(suRh - 2.4, sTop - sBot);
    for (const du of [-1.65, 1.65]) {
      const gR = new T.BoxGeometry(0.08, 0.08, rLen);
      gR.rotateX(-rPitch);
      gR.rotateY(ROSS_ADE_YAW);
      const [rx, ry, rz] = pt(eStair + du, (sTop + sBot) * 0.5, (suRh + 2.4) * 0.5 + 1.02);
      gR.translate(rx, ry, rz);
      m.add(gR, P.steel, 0);
    }
  }

  // Illuminated "THE RAIL YARD · PURDUE STUDENT SECTION" Front Fascia Banner centered west of Tiller Tunnel
  const railYardSign = makeCanvasSign(
    (c2, w, h) => {
      c2.fillStyle = '#14171c';
      c2.fillRect(0, 0, w, h);
      for (let x = 0; x < 72; x += 24) {
        for (let y = 0; y < h; y += 24) {
          const on = ((x / 24 + y / 24) | 0) % 2 === 0;
          c2.fillStyle = on ? '#cfb991' : '#1b1e24';
          c2.fillRect(x, y, 24, 24);
          c2.fillRect(w - 72 + x, y, 24, 24);
        }
      }
      c2.fillStyle = '#cfb991';
      c2.fillRect(72, 0, w - 144, 10);
      c2.fillRect(72, h - 10, w - 144, 10);
      c2.fillStyle = '#e6ce96';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '900 54px Georgia, serif';
      c2.fillText('THE RAIL YARD', w / 2, h * 0.42);
      c2.fillStyle = '#f3eee4';
      c2.font = '800 24px "Helvetica Neue", Arial, sans-serif';
      c2.fillText('PURDUE STUDENT SECTION  ·  BOILER UP!  ·  HAMMER DOWN!', w / 2, h * 0.78);
    },
    1024,
    160,
    40.0,
    2.4,
    { emissive: true, emissiveIntensity: 0.34, name: 'The Rail Yard Student Section Banner' }
  );
  placeSign(group, glowMaterials, railYardSign, pt, -6.65, 60.52, 1.30, Math.PI, 0.24, 0.94);

  // Glowing Upper South Student Section LED Ribbon directly below the Monster 150-ft Scoreboard!
  const southLedRibbon = makeCanvasSign(
    (c2, w, h) => {
      c2.fillStyle = '#14171d';
      c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#cfb991';
      c2.fillRect(0, 0, w, 10);
      c2.fillRect(0, h - 10, w, 10);
      c2.fillStyle = '#f0cf82';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '900 44px "Helvetica Neue", Arial, sans-serif';
      c2.fillText('BOILER UP!   ·   PURDUE STUDENT SECTION   ·   HAIL PURDUE!   ·   HAMMER DOWN!', w / 2, h * 0.52, w - 36);
    },
    1024,
    96,
    52.0,
    1.15,
    { emissive: true, emissiveIntensity: 0.42, name: 'South End Zone Upper LED Ribbon' }
  );
  placeSign(group, glowMaterials, southLedRibbon, pt, -1.5, 75.75, suRh + 1.38, Math.PI, 0.28, 0.96);

  // Walkable Tiller Tunnel Upgrade (e = 25.5, s = 52.5..61.5 -> concrete ramp descending cleanly onto Rohrman Field!)
  const ttLen = Math.hypot(9.0, 2.4);
  const ttPitch = Math.atan2(2.4, 9.0);
  const gRamp = new T.BoxGeometry(5.6, 0.42, ttLen);
  gRamp.rotateX(-ttPitch);
  gRamp.rotateY(ROSS_ADE_YAW);
  const [tx, ty, tz] = pt(25.5, 57.0, 1.0);
  gRamp.translate(tx, ty, tz);
  m.add(gRamp, P.concrete, 4);
  addGlowBox(2.2, 0.12, 0.8, 25.5, 59.8, 4.95);
  addGlowBox(2.2, 0.12, 0.8, 25.5, 58.6, 4.85);
  for (const de of [-2.85, 2.85]) {
    lbox(0.28, 0.35, 8.8, 25.5 + de, 57.0, 1.35, P.gold, 3);
  }
  const tillerSign = makeCanvasSign(
    (c2, w, h) => {
      c2.fillStyle = '#14171c';
      c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#cfb991';
      c2.fillRect(0, 0, w, 12);
      c2.fillRect(0, h - 12, w, 12);
      drawGoldP(c2, 74, h * 0.5, 62);
      drawGoldP(c2, w - 74, h * 0.5, 62);
      c2.fillStyle = '#e6ce96';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '900 42px Georgia, serif';
      c2.fillText('TILLER TUNNEL', w / 2, h * 0.40);
      c2.fillStyle = '#f2ead8';
      c2.font = '800 22px "Helvetica Neue", Arial, sans-serif';
      c2.fillText('BOILER UP!   ·   HAMMER DOWN!', w / 2, h * 0.76);
    },
    768,
    144,
    9.4,
    1.55,
    { emissive: true, emissiveIntensity: 0.34, name: 'Tiller Tunnel Header Sign' }
  );
  placeSign(group, glowMaterials, tillerSign, pt, 25.5, 57.82, 5.20, Math.PI, 0.24, 0.92);

  // =========================================================================
  // 7. SE WAYFINDING OVERHEAD GANTRY SPANNING THE SE CONCOURSE PROMENADE
  // =========================================================================
  // Mounted cleanly on twin steel gantry posts at e=70.5 spanning s=58.2..65.4 (zero overlap with stadium wall or Tyler Trent portal!)
  lbox(0.24, 4.6, 0.24, 70.5, 58.2, cRh + 2.3, P.black, 0);
  lbox(0.24, 4.6, 0.24, 70.5, 65.4, cRh + 2.3, P.black, 0);
  lbox(0.32, 1.42, 7.6, 70.5, 61.8, cRh + 4.10, P.black, 0);
  lbox(0.38, 0.14, 7.7, 70.5, 61.8, cRh + 4.82, P.gold, 3);
  lbox(0.38, 0.14, 7.7, 70.5, 61.8, cRh + 3.38, P.gold, 3);
  const wayfinderSign = makeCanvasSign(
    (c2, w, h) => {
      c2.fillStyle = '#15181e';
      c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#cfb991';
      c2.fillRect(0, 0, w, 12);
      c2.fillRect(0, h - 12, w, 12);
      c2.fillStyle = '#e5cc96';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '900 44px "Helvetica Neue", Arial, sans-serif';
      c2.fillText('ROSS-ADE CONCOURSE · LEVEL 2', w / 2, h * 0.35);
      c2.fillStyle = '#f4efe6';
      c2.font = '800 24px "Helvetica Neue", Arial, sans-serif';
      c2.fillText('← THE RAIL YARD & TILLER TUNNEL   |   SECTIONS 108–116 & CONCESSIONS →', w / 2, h * 0.74, w - 36);
    },
    1024,
    160,
    7.2,
    1.28,
    { emissive: true, emissiveIntensity: 0.34, name: 'Ross-Ade Concourse Level 2 Wayfinder' }
  );
  placeSign(group, glowMaterials, wayfinderSign, pt, 70.72, 61.8, cRh + 4.10, Math.PI * 0.5, 0.24, 0.90);

  // =========================================================================
  // 7b. ROHRMAN FIELD BIG TEN GAMEDAY SIDELINES (TEAM BENCHES, TENTS, GATORADE, CHAINS & PLAY CLOCKS)
  // =========================================================================
  const fieldRh = 0.28; // Flush with Rohrman Field sideline apron surface
  const benchSilver = '#cdd3da';
  const gatoradeOrange = '#eb5e1a';
  const woodBench = '#8d6240';

  // Helper: realistic heated aluminum football sideline bench with A-frame steel legs (+ padded Purdue backrest on Home side)
  const addTeamBench = (eB, sCenter, len, isHome) => {
    const faceSign = isHome ? 1 : -1; // Home (-e) faces +e; Visitor (+e) faces -e
    // Raised brushed-aluminum seat plank
    lbox(0.54, 0.08, len, eB, sCenter, fieldRh + 0.48, benchSilver, 0);
    // Steel A-frame support legs & horizontal cross-braces
    const legCount = 4;
    for (let li = 0; li < legCount; li++) {
      const sl = sCenter - len * 0.42 + (li / (legCount - 1)) * (len * 0.84);
      lbox(0.46, 0.46, 0.08, eB, sl, fieldRh + 0.23, P.steel, 0);
      lbox(0.62, 0.06, 0.14, eB, sl, fieldRh + 0.03, P.black, 0);
    }
    // Under-seat heated blower duct box
    lbox(0.28, 0.18, len * 0.82, eB - faceSign * 0.06, sCenter, fieldRh + 0.30, P.black, 0);
    // Padded backrest & rear helmet/gear rack on Purdue Home sideline (and sleek dark rail on Visitor side)
    if (isHome) {
      lbox(0.10, 0.42, len - 0.15, eB - faceSign * 0.26, sCenter, fieldRh + 0.74, P.black, 0);
      lbox(0.13, 0.09, len - 0.10, eB - faceSign * 0.26, sCenter, fieldRh + 0.97, P.gold, 3);
      lbox(0.32, 0.05, len - 0.30, eB - faceSign * 0.48, sCenter, fieldRh + 0.56, P.steelLight, 0);
    } else {
      lbox(0.08, 0.34, len - 0.20, eB - faceSign * 0.26, sCenter, fieldRh + 0.70, P.steel, 0);
    }
  };

  // Helper: sideline hydration / Gatorade folding table with orange & gold 10-gallon coolers
  const addHydrationTable = (eT, sT, isHome) => {
    const faceSign = isHome ? 1 : -1;
    // Draped folding table
    lbox(0.86, 0.78, 2.65, eT, sT, fieldRh + 0.39, P.black, 0);
    lbox(0.90, 0.08, 2.72, eT, sT, fieldRh + 0.80, isHome ? P.gold : benchSilver, isHome ? 3 : 0);
    // Two 10-gallon cylindrical Gatorade coolers + lids + cup sleeve stack
    for (const ds of [-0.72, 0.18]) {
      const [cx2, cy2, cz2] = pt(eT, sT + ds, fieldRh + 1.12);
      m.cyl(0.24, 0.24, 0.56, cx2, cy2, cz2, gatoradeOrange, 0, 10);
      m.cyl(0.26, 0.26, 0.08, cx2, cy2 + 0.31, cz2, '#f2f2ee', 0, 10);
      lbox(0.10, 0.06, 0.06, eT + faceSign * 0.24, sT + ds, fieldRh + 0.94, '#f2f2ee', 0);
    }
    // White cup dispenser tower & sideline towel bin
    const [kx, ky, kz] = pt(eT, sT + 0.92, fieldRh + 1.02);
    m.cyl(0.09, 0.09, 0.36, kx, ky, kz, '#f4f4f0', 0, 8);
  };

  // Helper: authentic open-frame 4-post pop-up sideline medical & coach tent (walkable underneath!)
  const addSidelineTent = (eC, sC, isHome) => {
    const w = 3.5, d = 3.8, h = 2.65;
    for (const de of [-w * 0.46, w * 0.46]) {
      for (const ds of [-d * 0.46, d * 0.46]) {
        lbox(0.09, h, 0.09, eC + de, sC + ds, fieldRh + h * 0.5, '#e8eaee', 0);
      }
    }
    // Canopy fascia valance + pitched roof crown
    lbox(w + 0.16, 0.38, d + 0.16, eC, sC, fieldRh + h + 0.08, P.black, 0);
    lbox(w + 0.22, 0.10, d + 0.22, eC, sC, fieldRh + h - 0.12, isHome ? P.gold : '#d8dde3', isHome ? 3 : 0);
    lbox(w * 0.62, 0.36, d * 0.62, eC, sC, fieldRh + h + 0.42, P.black, 0);
    // Folding exam table & bench inside tent
    lbox(0.85, 0.72, 2.1, eC, sC, fieldRh + 0.36, '#e6e8ec', 0);
  };

  // West Purdue Home Sideline (e = -28.6) & East Visitor Sideline (e = +27.4)
  for (const isHome of [true, false]) {
    const eBench = isHome ? -28.6 : 27.4;
    const eTent = isHome ? -29.8 : 28.6;
    const faceSign = isHome ? 1 : -1;
    for (const sB of [-24.0, -10.0, 10.0, 24.0]) {
      addTeamBench(eBench, sB, 9.2, isHome);
    }
    for (const sH of [-17.0, 17.0]) {
      addHydrationTable(eBench - faceSign * 0.55, sH, isHome);
    }
    addSidelineTent(eTent, 33.5, isHome);
    // Midfield Broadcast TV Camera Cart & Coach Headset Box (s = 0)
    lbox(1.15, 0.92, 2.2, eTent, 0.0, fieldRh + 0.46, P.black, 0);
    lbox(1.22, 0.10, 2.28, eTent, 0.0, fieldRh + 0.94, isHome ? P.gold : P.steelLight, isHome ? 3 : 0);
    lbox(0.45, 0.32, 0.65, eTent + faceSign * 0.2, 0.0, fieldRh + 1.52, P.steel, 0);
    lbox(0.08, 0.58, 0.08, eTent + faceSign * 0.2, 0.0, fieldRh + 1.22, P.black, 0);
  }

  // Official Sideline Yard-Line Padded Distance Markers (G, 10..50..10, G) along BOTH sidelines
  for (const eMark of [-25.6, 24.8]) {
    for (let sY = -45.5; sY <= 45.6; sY += 9.1) {
      lbox(0.34, 0.46, 0.48, eMark, sY, fieldRh + 0.23, P.black, 0);
      lbox(0.38, 0.10, 0.50, eMark, sY, fieldRh + 0.47, P.gold, 3);
    }
  }
  // Fluorescent Orange Down Box ("1") & Twin 10-Yard Chain Crew Target Poles (East sideline, 30-to-40 yd line)
  for (const [sPole, isDownBox] of [[-14.2, true], [-14.2, false], [-5.1, false]]) {
    const ePole = isDownBox ? 25.4 : 25.7;
    const [px2, py2, pz2] = pt(ePole, sPole, fieldRh + 1.25);
    m.cyl(0.035, 0.035, 2.5, px2, py2, pz2, '#f2f2ee', 0, 6);
    if (isDownBox) {
      lbox(0.14, 0.56, 0.46, ePole, sPole, fieldRh + 2.38, P.black, 0);
      lbox(0.17, 0.42, 0.34, ePole, sPole, fieldRh + 2.38, gatoradeOrange, 0);
    } else {
      const [ox, oy, oz] = pt(ePole, sPole, fieldRh + 2.38);
      m.cyl(0.24, 0.24, 0.10, ox, oy, oz, gatoradeOrange, 0, 10);
    }
  }

  // Padded Purdue Black & Gold Protective Wraps around both NCAA Goalpost Bases (North s=-54.8, South s=+54.8)
  for (const sGoal of [-54.8, 54.8]) {
    const [gx2, gy2, gz2] = pt(-0.7, sGoal, fieldRh + 1.15);
    m.cyl(0.32, 0.34, 2.3, gx2, gy2, gz2, P.black, 0, 10);
    m.cyl(0.35, 0.35, 0.34, gx2, gy2 + 0.65, gz2, P.gold, 3, 10);
    m.cyl(0.35, 0.35, 0.34, gx2, gy2 - 0.65, gz2, P.gold, 3, 10);
  }

  // Twin Glowing Digital End-Zone Play Clocks ("25") at North & South End Zones
  const makePlayClock = (name) => makeCanvasSign(
    (c2, w, h) => {
      c2.fillStyle = '#0c0e12';
      c2.fillRect(0, 0, w, h);
      c2.strokeStyle = '#cfb991';
      c2.lineWidth = 10;
      c2.strokeRect(6, 6, w - 12, h - 12);
      c2.fillStyle = '#ffb238';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '900 118px monospace';
      c2.fillText('25', w / 2, h * 0.54);
    },
    192,
    160,
    1.85,
    1.50,
    { emissive: true, emissiveIntensity: 0.62, name }
  );
  // North Play Clock mounted on steel pedestal behind North endzone wall (s = -78.2, facing south)
  lbox(0.26, 2.2, 0.26, -0.7, -79.4, 2.4, P.black, 0);
  lbox(2.1, 1.72, 0.42, -0.7, -79.4, 4.35, P.black, 0);
  placeSign(group, glowMaterials, makePlayClock('North End Zone Play Clock'), pt, -0.7, -79.16, 4.35, 0, 0.48, 1.0);
  // South Play Clock mounted proudly above front field wall east of Rail Yard center (e = 13.8, s = 60.4, facing north)
  lbox(2.1, 1.72, 0.42, 13.8, 60.45, 3.25, P.black, 0);
  placeSign(group, glowMaterials, makePlayClock('South End Zone Play Clock'), pt, 13.8, 60.20, 3.25, Math.PI, 0.48, 1.0);

  // Field Retaining Wall Spirit Dasher Boards along West & East Lower Field Walls (s = -34, 0, +34)
  const makeDasherSign = (line1, line2, name) => makeCanvasSign(
    (c2, w, h) => {
      c2.fillStyle = '#14171d';
      c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#cfb991';
      c2.fillRect(0, 0, w, 12);
      c2.fillRect(0, h - 12, w, 12);
      c2.fillStyle = '#e5cc96';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.font = '900 54px Georgia, serif';
      c2.fillText(line1, w / 2, h * 0.42, w - 40);
      c2.fillStyle = '#f3eee4';
      c2.font = '800 24px "Helvetica Neue", Arial, sans-serif';
      c2.fillText(line2, w / 2, h * 0.78, w - 40);
    },
    768,
    128,
    18.0,
    1.65,
    { emissive: true, emissiveIntensity: 0.24, name }
  );
  const dasherConfigs = [
    [-32.58, -32.0, Math.PI * 0.5, 'BOILER UP!', 'PURDUE BOILERMAKER FOOTBALL', 'West Dasher N'],
    [-32.58,   0.0, Math.PI * 0.5, 'ROSS-ADE STADIUM', 'ESTABLISHED 1924  ·  HOME OF THE BOILERMAKERS', 'West Dasher Mid'],
    [-32.58,  32.0, Math.PI * 0.5, 'HAMMER DOWN!', 'PURDUE ATHLETICS  ·  BIG TEN', 'West Dasher S'],
    [ 31.18, -32.0, -Math.PI * 0.5, 'HAIL PURDUE!', 'PURDUE STUDENT SECTION  ·  BOILER UP!', 'East Dasher N'],
    [ 31.18,   0.0, -Math.PI * 0.5, 'ROSS-ADE STADIUM', 'ESTABLISHED 1924  ·  ROHRMAN FIELD', 'East Dasher Mid'],
    [ 31.18,  32.0, -Math.PI * 0.5, 'BOILER UP!', 'HAMMER DOWN!  ·  PURDUE FOOTBALL', 'East Dasher S'],
  ];
  for (const [de, ds, dyaw, t1, t2, nm] of dasherConfigs) {
    placeSign(group, glowMaterials, makeDasherSign(t1, t2, nm), pt, de, ds, 1.15, dyaw, 0.16, 0.78);
  }

  // =========================================================================
  // 7c. 2ND-FLOOR CONCOURSE BENCHES, PICNIC TABLES, HIGH-TOP PUB TABLES & BINS
  // =========================================================================
  // 6 Slatted Wood & Black-Steel Concourse Spectator Benches along East 2nd-Floor Concourse (facing walkway)
  for (const sb of [-40.0, -22.5, -3.5, 15.5, 34.5, 51.0]) {
    lbox(0.58, 0.08, 2.4, 79.55, sb, cRh + 0.46, woodBench, 0);
    lbox(0.09, 0.42, 2.4, 79.82, sb, cRh + 0.74, woodBench, 0);
    for (const ds of [-0.95, 0.95]) {
      lbox(0.56, 0.46, 0.08, 79.55, sb + ds, cRh + 0.23, P.black, 0);
      lbox(0.08, 0.52, 0.08, 79.82, sb + ds, cRh + 0.70, P.black, 0);
    }
  }
  // 4 Purdue Black & Gold Concourse Trash/Recycling Bins near concessions & vomitories
  for (const sb of [-34.0, -7.0, 20.0, 48.0]) {
    lbox(0.56, 0.92, 0.56, 79.65, sb, cRh + 0.46, P.black, 0);
    lbox(0.60, 0.10, 0.60, 79.65, sb, cRh + 0.95, P.gold, 3);
  }
  // 5 High-Top Stadium Pub Tables along the SE Concourse Overlook (overlooking 160-ft Flagpole & Mackey Plaza!)
  for (let pe = 48.0; pe <= 68.0; pe += 5.0) {
    const [tx2, ty2, tz2] = pt(pe, 64.5, cRh);
    m.cyl(0.32, 0.36, 0.06, tx2, ty2 + 0.03, tz2, P.black, 0, 10);
    m.cyl(0.06, 0.06, 1.04, tx2, ty2 + 0.55, tz2, P.steel, 0, 8);
    m.cyl(0.52, 0.52, 0.07, tx2, ty2 + 1.08, tz2, P.black, 0, 12);
    m.cyl(0.55, 0.55, 0.04, tx2, ty2 + 1.08, tz2, P.gold, 3, 12);
  }
  // 4 Heavy-Duty Concourse Picnic Tables along the wide-open SE & SW Concourse Overlooks (open sky, zero scoreboard overhang!)
  for (const [pe, ps] of [[42.0, 62.0], [50.0, 60.4], [60.0, 60.4], [-44.0, 62.0]]) {
    const py = cRh;
    lbox(2.2, 0.08, 0.88, pe, ps, py + 0.76, woodBench, 0);
    lbox(2.2, 0.07, 0.34, pe, ps - 0.67, py + 0.46, woodBench, 0);
    lbox(2.2, 0.07, 0.34, pe, ps + 0.67, py + 0.46, woodBench, 0);
    for (const de of [-0.82, 0.82]) {
      lbox(0.08, 0.76, 1.56, pe + de, ps, py + 0.38, P.black, 0);
    }
  }

  // =========================================================================
  // 7d. GPU-INSTANCED STADIUM BLEACHER BENCH SUPPORT PEDESTALS (1 DRAW CALL!)
  // =========================================================================
  const legTransforms = [];
  for (const sideSign of [-1, 1]) {
    for (let t = 0; t < TIERS; t++) {
      if (t === 4) continue;
      const eCenter = sideSign < 0 ? -34.2 - (t + 0.5) * STEP_W : 32.6 + (t + 0.5) * STEP_W;
      const yTop = 2.2 + (t + 1) * STEP_H;
      for (let sub = 0; sub < 3; sub++) {
        const eRow = eCenter + sideSign * (sub - 1) * 1.18;
        const rowFloor = yTop + (sub - 1) * 0.46;
        for (let sL = -46.0; sL <= 53.0; sL += 5.5) {
          if (sideSign > 0 && (t === 5 || t === 6) && EAST_VOMITORIES.some((v) => Math.abs(sL - v.s) < 3.0)) continue;
          legTransforms.push(pt(eRow, sL, rowFloor + 0.21));
        }
      }
    }
  }
  if (legTransforms.length > 0) {
    const legGeo = new T.BoxGeometry(0.32, 0.40, 0.08);
    const legMat = new T.MeshStandardMaterial({ color: '#2b3038', roughness: 0.65, metalness: 0.35 });
    const legInst = new T.InstancedMesh(legGeo, legMat, legTransforms.length);
    legInst.name = 'Ross-Ade Bleacher Bench Pedestals';
    legInst.matrixAutoUpdate = false;
    const ld = new T.Object3D();
    ld.rotation.set(0, ROSS_ADE_YAW, 0);
    for (let i = 0; i < legTransforms.length; i++) {
      const [lx, ly, lz] = legTransforms[i];
      ld.position.set(lx, ly, lz);
      ld.updateMatrix();
      legInst.setMatrixAt(i, ld.matrix);
    }
    legInst.instanceMatrix.needsUpdate = true;
    legInst.updateMatrix();
    group.add(legInst);
  }

  // =========================================================================
  // 8. GPU-INSTANCED BOILERMAKER STADIUM CROWD (3 DRAW CALLS TOTAL!)
  // =========================================================================
  const fanSpots = [];
  let seed = 1869;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // East Student Section stands (s: -18 .. +52, tiers t: 0..9 — energetic Gold & Black section striping on multi-row bleachers!)
  for (let t = 0; t <= 9; t++) {
    if (t === 4) continue;
    const eCenter = 32.6 + (t + 0.5) * STEP_W;
    const yTop = 2.2 + (t + 1) * STEP_H;
    for (const sub of [0, 2]) {
      const eSeat = eCenter + (sub - 1) * 1.18;
      const yRh = yTop + (sub - 1) * 0.46 + 0.20;
      for (let s = -16; s <= 52; s += 2.35) {
        if (EAST_VOMITORIES.some((v) => Math.abs(s - v.s) < 2.8)) continue;
        if (rand() > 0.48) continue;
        const stripeGold = Math.floor((s + 24) / 14) % 2 === 0;
        fanSpots.push({
          e: eSeat + (rand() - 0.5) * 0.22,
          s: s + (rand() - 0.5) * 0.45,
          rh: yRh,
          yaw: ROSS_ADE_YAW - Math.PI * 0.5 + (rand() - 0.5) * 0.28,
          gold: stripeGold ? rand() < 0.84 : rand() < 0.22,
        });
      }
    }
  }
  // West Home Chairback stands (tasteful gameday Boilermaker crowd along lower-to-mid home sideline!)
  for (let t = 0; t <= 6; t++) {
    if (t === 4) continue;
    const eCenter = -34.2 - (t + 0.5) * STEP_W;
    const yTop = 2.2 + (t + 1) * STEP_H;
    const eSeat = eCenter;
    const yRh = yTop + 0.20;
    for (let s = -38; s <= 44; s += 3.2) {
      if (rand() > 0.36) continue;
      fanSpots.push({
        e: eSeat + (rand() - 0.5) * 0.28,
        s: s + (rand() - 0.5) * 0.55,
        rh: yRh,
        yaw: ROSS_ADE_YAW + Math.PI * 0.5 + (rand() - 0.5) * 0.28,
        gold: rand() < 0.58,
      });
    }
  }
  // North End Zone All-American Marching Band & Alumni bleachers
  for (let seg = 3; seg <= 8; seg++) {
    const am = Math.PI + ((seg + 0.5) / 12) * Math.PI;
    for (let t = 0; t <= 3; t++) {
      const rMid = R_INNER + (t + 0.5) * ((R_OUTER - R_INNER) / TIERS);
      const yRh = 2.2 + (t + 1) * STEP_H + 0.22;
      for (let k = -2; k <= 2; k++) {
        if (rand() > 0.55) continue;
        const a = am + k * 0.045;
        fanSpots.push({
          e: NORTH_CENTER_E + Math.cos(a) * rMid,
          s: S_CURVE + Math.sin(a) * rMid,
          rh: yRh,
          yaw: ROSS_ADE_YAW - (a - Math.PI * 1.5),
          gold: rand() < 0.72,
        });
      }
    }
  }
  // Full 9-Tier South End Zone Safe-Standing Student Section under the Monster Jumbotron!
  // Packed wall of Gold & Black Boilermaker students in bold checkered blocks across all 9 steep tiers,
  // leaving the 3 vertical stair aisles (e = -20.5, -1.5, +17.5) cleanly walkable!
  for (let r = 0; r < 9; r++) {
    const ry = 2.40 + r * 1.30;
    const rs = 61.40 + r * 1.60;
    const eMin = -32.2;
    const eMax = r >= 3 ? 29.2 : 19.2;
    for (let pe = eMin; pe <= eMax; pe += 1.18) {
      if (Math.abs(pe - (-20.5)) < 1.35 || Math.abs(pe - (-1.5)) < 1.35 || Math.abs(pe - 17.5) < 1.35) continue;
      if (rand() > 0.82) continue;
      const blockGold = (Math.floor((pe + 34) / 9.5) + Math.floor(r / 3)) % 2 === 0;
      fanSpots.push({
        e: pe + (rand() - 0.5) * 0.26,
        s: rs + 0.05 + (rand() - 0.5) * 0.24,
        rh: ry,
        yaw: ROSS_ADE_YAW + Math.PI + (rand() - 0.5) * 0.28,
        gold: blockGold ? rand() < 0.88 : rand() < 0.16,
      });
    }
  }

  if (fanSpots.length > 0) {
    // 3-part low-poly instanced Boilermaker fans: fuller athletic proportions so the student wall pops! (3 draw calls total)
    const legsGeo = new T.BoxGeometry(0.34, 0.72, 0.22);
    const torsoGeo = new T.BoxGeometry(0.46, 0.62, 0.26);
    const headGeo = new T.BoxGeometry(0.24, 0.26, 0.24);
    const fanMat = new T.MeshStandardMaterial({ roughness: 0.76, metalness: 0.04 });
    const legsInst = new T.InstancedMesh(legsGeo, fanMat, fanSpots.length);
    const torsoInst = new T.InstancedMesh(torsoGeo, fanMat, fanSpots.length);
    const headInst = new T.InstancedMesh(headGeo, fanMat, fanSpots.length);
    legsInst.name = 'Ross-Ade Student Section Legs';
    torsoInst.name = 'Ross-Ade Student Section Fans';
    headInst.name = 'Ross-Ade Student Section Heads';
    legsInst.matrixAutoUpdate = false;
    torsoInst.matrixAutoUpdate = false;
    headInst.matrixAutoUpdate = false;

    const dummy = new T.Object3D();
    const col = new T.Color();
    const goldPalette = ['#d9be82', '#e8cc84', '#cfb991', '#f3e5ba'];
    const blackPalette = ['#181c22', '#232830', '#12151a', '#313742'];
    const pantsPalette = ['#232a36', '#1c2026', '#2e3848', '#33302b'];
    const skinPalette = ['#e5bc98', '#c89772', '#a06e4d', '#6f4830', '#f0cfb2'];

    for (let i = 0; i < fanSpots.length; i++) {
      const f = fanSpots[i];
      const scaleH = 0.94 + rand() * 0.18;
      const [lx, ly, lz] = pt(f.e, f.s, f.rh + 0.36 * scaleH);
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, f.yaw, 0);
      dummy.scale.set(1, scaleH, 1);
      dummy.updateMatrix();
      legsInst.setMatrixAt(i, dummy.matrix);
      col.set(pantsPalette[Math.floor(rand() * pantsPalette.length)]);
      legsInst.setColorAt(i, col);

      const [wx, wy, wz] = pt(f.e, f.s, f.rh + 1.02 * scaleH);
      dummy.position.set(wx, wy, wz);
      dummy.updateMatrix();
      torsoInst.setMatrixAt(i, dummy.matrix);
      const shirtPool = f.gold ? goldPalette : blackPalette;
      col.set(shirtPool[Math.floor(rand() * shirtPool.length)]);
      torsoInst.setColorAt(i, col);

      const [hx, hy, hz] = pt(f.e, f.s, f.rh + 1.48 * scaleH);
      dummy.position.set(hx, hy, hz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      headInst.setMatrixAt(i, dummy.matrix);
      col.set(skinPalette[Math.floor(rand() * skinPalette.length)]);
      headInst.setColorAt(i, col);
    }
    legsInst.instanceMatrix.needsUpdate = true;
    torsoInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    if (legsInst.instanceColor) legsInst.instanceColor.needsUpdate = true;
    if (torsoInst.instanceColor) torsoInst.instanceColor.needsUpdate = true;
    if (headInst.instanceColor) headInst.instanceColor.needsUpdate = true;
    legsInst.updateMatrix();
    torsoInst.updateMatrix();
    headInst.updateMatrix();
    group.add(legsInst);
    group.add(torsoInst);
    group.add(headInst);
  }
}
