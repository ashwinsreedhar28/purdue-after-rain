import * as T from 'three';
import { enhanceCharacterMaterial } from './character-lighting.js';

// Purdue Varsity Athletics Teams:
// 1. Purdue Basketball (Mackey Arena): 15 super-tall players (6'7" - 7'4" realistic tall proportions)
//    wearing Purdue Old Gold & Black warmup sweatsuits/tracksuits with gold chest/pant stripes,
//    team backpacks, and dribbling/palming basketballs walking around Mackey Arena & Boilermaker Statue Plaza.
// 2. Purdue Football (Kozuch Football Performance Complex / Mollenkopf / Bimel Outdoor Practice Fields):
//    - 14 broad-shouldered football players walking around the practice facility, John R. Wooden Dr,
//      Brees Academic Center, and the Mollenkopf north apron in Purdue practice gear/sweatsuits,
//      shoulder pads, and carrying or wearing iconic Old Gold Purdue football helmets.
//    - 12 players in full pads & Old Gold helmets running live passing & footwork drills on Bimel Fields #714 & #715.
//
// Performance:
// - Strictly GPU-instanced per venue cluster, distance-culled outside Mackey (250m) & Football Complex (310m).
// - Zero per-frame heap allocations; full dispose() cleanup.

export const isVarsityHour = (hour) => hour >= 6.0 && hour <= 23.75;

const SKIN_TONES = ['#5a3728', '#754b35', '#8f5f45', '#a67256', '#c59576', '#4a2c20', '#b37e60', '#d6ac8f'];
const HAIR_TONES = ['#1b1717', '#2c2019', '#4a3424', '#181517', '#684c30', '#251d1a'];

// Purdue Basketball warmup sweatsuit kits (top, pants, stripe, shoe)
const BBALL_KITS = [
  { top: '#1b1f25', pants: '#191d23', stripe: '#cfb991', shoe: '#f0f1ee' }, // Purdue Black tracksuit + Old Gold stripes
  { top: '#1b1f25', pants: '#191d23', stripe: '#cfb991', shoe: '#cfb991' }, // Purdue Black tracksuit + Gold high-tops
  { top: '#2e343d', pants: '#272c34', stripe: '#cfb991', shoe: '#f2f3f0' }, // Charcoal Heather sweatsuit + Old Gold stripe
  { top: '#c9b180', pants: '#1b1f25', stripe: '#1c2026', shoe: '#f0f1ee' }, // Old Gold warmup pullover + Black joggers
];

// Purdue Football walking gear kits (practice jersey/sweatsuit + pants + stripe + shoe)
const FBALL_WALK_KITS = [
  { top: '#1a1e24', pants: '#1a1e24', stripe: '#cfb991', shoe: '#e8e9e5' }, // Black Purdue Football hoodie/sweatsuit
  { top: '#cfb991', pants: '#1b1f25', stripe: '#1b1f25', shoe: '#22262c' }, // Old Gold practice top + Black sweats
  { top: '#2b3038', pants: '#23272e', stripe: '#cfb991', shoe: '#e8e9e5' }, // Charcoal Football sweatsuit + Gold stripe
  { top: '#eae9e4', pants: '#1b1f25', stripe: '#cfb991', shoe: '#22262c' }, // White defensive practice jersey + Black pants
];

// Purdue Football live drill kits (0 = Offense Black, 1 = Defense White, 2 = QB Non-Contact Gold/Crimson)
const FBALL_DRILL_KITS = [
  { top: '#181c22', pants: '#181c22', stripe: '#cfb991', shoe: '#f0f1ee' },
  { top: '#ecebe6', pants: '#1c2026', stripe: '#cfb991', shoe: '#23272e' },
  { top: '#b8322a', pants: '#1a1e24', stripe: '#cfb991', shoe: '#f0f1ee' },
];

const BBALL_PROFILES = [
  { name: 'Marcus (#34 · 7\'3" C)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'Ducking through every doorway on campus gets old fast, but Mackey makes it worth it.', reply: 'Heading into Mackey for film and shootaround. See you in the Paint Crew Saturday!' },
  { name: 'Trey (#4 · 6\'9" F)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'Everyone asks how tall I am before they even ask what class I am walking to.', reply: 'Post work and free throws inside Mackey, then grabbing food on State Street.' },
  { name: 'Caleb (#3 · 6\'4" G)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'Walking next to our 7-footers makes me look like a normal student until we hit the court.', reply: 'Ball-screen film starts in ten minutes. Boiler Up!' },
  { name: 'Daniel (#12 · 7\'4" C)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'The standard Purdue team sweatsuit is practically custom-hemmed for our frontcourt.', reply: 'Just finished lifting at Mackey. Catch you at the next home game!' },
  { name: 'Cam (#2 · 6\'7" G)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'Trying to keep a dribble going down the Mackey plaza without losing it to the wind.', reply: 'Getting extra corner threes up before team practice starts.' },
  { name: 'Myles (#23 · 6\'8" F)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'Walked out of Brees straight into two classes and now back to Mackey for evening run.', reply: 'Nothing beats the noise when Mackey is packed. Boiler Up!' },
  { name: 'Jalen (#0 · 6\'6" G)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'Fresh Old Gold and Black warmups are undefeated in West Lafayette fall weather.', reply: 'Heading over to the south doors at Mackey to meet the squad.' },
  { name: 'Will (#44 · 7\'1" C)', major: { id: 'mbb', name: 'Purdue Basketball' }, complaint: 'Yes, the weather really is different up here by the Mackey roof.', reply: 'Grabbing a quick stretch outside the Boilermaker Statue before shootaround.' },
  { name: 'Maya (#10 · 6\'2" F)', major: { id: 'wbb', name: 'Purdue Women\'s Basketball' }, complaint: 'Back-to-back conditioning and film at Mackey, then study table at Brees.', reply: 'We have got a huge Big Ten stretch coming up in Mackey. Come pack the stands!' },
  { name: 'Sophie (#15 · 6\'4" C)', major: { id: 'wbb', name: 'Purdue Women\'s Basketball' }, complaint: 'Team sweatsuit all day every day when it is practice week.', reply: 'Just wrapped up shooting drills on Keady Court. Boiler Up!' },
];

const FBALL_PROFILES = [
  { name: 'Devon (#54 · 6\'4" LB)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Six AM lift at Kozuch, walk-through in Mollenkopf, and now full pads on Bimel Turf.', reply: 'Defense is flying around today. See you under the lights at Ross-Ade!' },
  { name: 'Jaxon (#77 · 6\'6" OT)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Carrying shoulder pads and a helmet back across Wooden Drive builds extra grip strength.', reply: 'Heading into Kozuch for recovery shakes and O-line film.' },
  { name: 'Malik (#1 · 6\'2" WR)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Ran twenty post routes on Bimel Field and coach still wants one more crisp rep.', reply: 'Offense is clicking right now. Boiler Up!' },
  { name: 'Carter (#15 · 6\'3" QB)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Red non-contact jersey means the D-line still talks trash from two yards away.', reply: 'Dialing in timing with the receivers on the outdoor practice turf before sunset.' },
  { name: 'Andre (#92 · 6\'5" DE)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Between Bimel practice fields, Mollenkopf, and Brees, I basically live on John R. Wooden Drive.', reply: 'Pass-rush drills felt sharp today. Ross-Ade is going to be loud Saturday!' },
  { name: 'Isaiah (#24 · 6\'1" RB)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Ice bath at Kozuch is the only thing keeping my legs fresh after Tuesday pads.', reply: 'Grabbing playbook notes at Brees before afternoon walk-through.' },
  { name: 'Kobe (#8 · 6\'1" CB)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Gold helmet looks clean until you spend two hours contesting deep balls on Bimel Turf.', reply: 'Lockdown reps all afternoon. Boiler Up!' },
  { name: 'Tanner (#88 · 6\'5" TE)', major: { id: 'fb', name: 'Purdue Football' }, complaint: 'Team practice sweatsuit straight from treatment room to evening meeting.', reply: 'Tight end room is putting in extra red-zone work this week.' },
];

function createVarsityMaterial(nightUniform) {
  const mat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: '#ffffff' }));
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'varsity-athlete-lit-v1';
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uVarsityGlow = nightUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVarNorm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVarNorm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uVarsityGlow;\nvarying vec3 vVarNorm;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uVarsityGlow > 0.01) {
          float upCatch = 0.55 + 0.45 * clamp(vVarNorm.y * 0.5 + 0.5, 0.0, 1.0);
          totalEmissiveRadiance += (diffuseColor.rgb * 0.80 + vec3(0.03)) * vec3(1.0, 0.96, 0.88) * upCatch * uVarsityGlow * 0.62;
        }
      `);
  };
  return mat;
}

// Precompute polyline distances so walkers glide smoothly back-and-forth without allocations
function makeRoute(pts) {
  const segLens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(l);
    total += l;
  }
  return { pts, segLens, total: Math.max(total, 0.01) };
}

function evalPingPong(route, distRaw, lateralOffset, out) {
  const span = route.total;
  const period = span * 2;
  let d = ((distRaw % period) + period) % period;
  const rev = d > span;
  if (rev) d = period - d;

  let acc = 0;
  let seg = 0;
  for (let i = 0; i < route.segLens.length; i++) {
    if (d <= acc + route.segLens[i] || i === route.segLens.length - 1) {
      seg = i;
      break;
    }
    acc += route.segLens[i];
  }
  const len = route.segLens[seg] || 1;
  const u = Math.max(0, Math.min(1, (d - acc) / len));
  const [ax, az] = route.pts[seg];
  const [bx, bz] = route.pts[seg + 1];
  const dx = (bx - ax) / len;
  const dz = (bz - az) / len;
  const fx = rev ? -dx : dx;
  const fz = rev ? -dz : dz;
  // Right-hand lateral offset perpendicular to travel direction
  const rx = -fz;
  const rz = fx;
  out.x = ax + (bx - ax) * u + rx * lateralOffset;
  out.z = az + (bz - az) * u + rz * lateralOffset;
  out.yaw = Math.atan2(fx, fz);
}

// ============================================================================
// GPU-INSTANCED VARSITY CLUSTER (Supports Sweatsuit Stripes, Pads, Helmets, Packs, Balls)
// ============================================================================
function createVarsityCluster(scene, world, config, athleteMat, ballMat) {
  const group = new T.Group();
  group.name = config.name;
  scene.add(group);

  const athletes = config.athletes;
  const balls = config.balls;
  const count = athletes.length;

  const shapes = {
    body: new T.CapsuleGeometry(0.182, 0.30, 3, 8),
    chestStripe: new T.CylinderGeometry(0.191, 0.191, 0.092, 10),
    collar: new T.CylinderGeometry(0.112, 0.145, 0.082, 8),
    head: new T.SphereGeometry(0.132, 10, 8),
    hair: new T.IcosahedronGeometry(1, 1),
    leg: new T.CapsuleGeometry(0.076, 0.72, 2, 6),
    legStripe: new T.BoxGeometry(0.024, 0.68, 0.048),
    foot: new T.BoxGeometry(0.132, 0.092, 0.245),
    sleeve: new T.CapsuleGeometry(0.062, 0.33, 2, 6),
    hand: new T.SphereGeometry(0.056, 7, 5),
    pack: new T.BoxGeometry(0.27, 0.35, 0.13),
    pads: new T.CapsuleGeometry(0.108, 0.34, 3, 8).rotateZ(Math.PI / 2),
    helmet: new T.SphereGeometry(0.162, 10, 8),
    helmetStripe: new T.BoxGeometry(0.042, 0.18, 0.31),
    facemask: new T.BoxGeometry(0.165, 0.105, 0.085),
  };

  const paired = new Set(['leg', 'legStripe', 'foot', 'sleeve', 'hand']);
  const boundSphere = new T.Sphere(
    new T.Vector3(config.cx, world.ground(config.cx, config.cz) + 3.0, config.cz),
    config.radius * 0.85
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

  // Deterministic team colorization
  const tint = new T.Color();
  for (let i = 0; i < count; i++) {
    const a = athletes[i];
    const skin = SKIN_TONES[a.seed % SKIN_TONES.length];
    const hair = HAIR_TONES[(a.seed * 3) % HAIR_TONES.length];
    const kit = a.kit;

    for (const [key, mesh] of Object.entries(meshes)) {
      let col = kit.top;
      if (key === 'head' || key === 'hand') col = skin;
      else if (key === 'hair') col = hair;
      else if (key === 'leg') col = kit.pants;
      else if (key === 'legStripe' || key === 'chestStripe' || key === 'collar') col = kit.stripe;
      else if (key === 'foot') col = kit.shoe;
      else if (key === 'sleeve') col = a.shortSleeve ? skin : kit.top;
      else if (key === 'pack') col = a.seed % 3 === 0 ? '#2b3038' : '#191c22';
      else if (key === 'pads') col = kit.top;
      else if (key === 'helmet') col = '#cfb991'; // Iconic Purdue Old Gold football helmet
      else if (key === 'helmetStripe' || key === 'facemask') col = '#1b1e24'; // Purdue Black center stripe & facemask

      const mult = paired.has(key) ? 2 : 1;
      for (let j = 0; j < mult; j++) mesh.setColorAt(i * mult + j, tint.set(col));
    }
  }
  for (const mesh of Object.values(meshes)) {
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // Animated basketballs / footballs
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

  const dummy = new T.Object3D();
  const pose = { x: 0, y: 0, z: 0, yaw: 0, jump: 0, runPhase: 0, stride: 0, armL: 0, armR: 0, raiseL: 0, raiseR: 0, lean: 0 };

  function hidePart(key, idx) {
    dummy.position.set(config.cx, -120, config.cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    meshes[key].setMatrixAt(idx, dummy.matrix);
  }

  function putPart(key, idx, px, py, pz, h, lx, ly, lz, yaw, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const cy = Math.cos(yaw), sn = Math.sin(yaw);
    dummy.position.set(px + h * (lx * cy + lz * sn), py + h * ly, pz + h * (-lx * sn + lz * cy));
    dummy.rotation.set(rx, yaw, rz);
    dummy.scale.set(h * sx, h * sy, h * sz);
    dummy.updateMatrix();
    meshes[key].setMatrixAt(idx, dummy.matrix);
  }

  function update(t) {
    for (let i = 0; i < config.drills.length; i++) {
      config.drills[i].update(t, world);
    }

    for (let i = 0; i < count; i++) {
      const a = athletes[i];
      a.evalPose(t, pose, world);
      const px = pose.x, py = pose.y + pose.jump, pz = pose.z;
      const yaw = pose.yaw;
      const h = a.h;
      const wS = a.wScale ?? 1.0;
      const headS = a.headScale ?? 1.0; // Keeping head nearer adult size makes 7'2" players look genuinely towering!
      const legY = a.legScale ?? 1.0;
      a.livePos.set(px, py, pz);

      const stride = pose.stride;
      const rp = pose.runPhase;
      const bob = Math.abs(Math.sin(rp)) * 0.048 * stride;
      const torsoY = 1.13 + (legY - 1.0) * 0.36 + bob;
      const headY = torsoY + 0.44;

      // Torso + sleek 360-degree wrapped Purdue Old Gold chest stripe & warmup collar
      const torsoZ = 0.96 * Math.min(wS, 1.12);
      putPart('body', i, px, py, pz, h, 0, torsoY, 0, yaw, pose.lean, 0, wS, 1.02, torsoZ);
      putPart('chestStripe', i, px, py, pz, h, 0, torsoY + 0.07, 0, yaw, pose.lean, 0, wS, 1.0, torsoZ);
      putPart('collar', i, px, py, pz, h, 0, torsoY + 0.28, 0, yaw, pose.lean * 0.5, 0, wS * 0.90, 1.0, 0.90);

      // Contoured athletic football shoulder pads
      if (a.hasPads) {
        putPart('pads', i, px, py, pz, h, 0, torsoY + 0.185, 0, yaw, pose.lean, 0, wS * 0.98, 1.0, 1.08);
      } else {
        hidePart('pads', i);
      }

      // Head + Hair OR Worn Purdue Old Gold Football Helmet
      putPart('head', i, px, py, pz, h, 0, headY, 0.016, yaw, pose.lean * 0.4, 0, headS, headS, headS);
      if (a.helmetMode === 'worn') {
        hidePart('hair', i);
        putPart('helmet', i, px, py, pz, h, 0, headY + 0.03 * headS, 0.0, yaw, pose.lean * 0.4, 0, headS * 1.06, headS * 1.04, headS * 1.10);
        putPart('helmetStripe', i, px, py, pz, h, 0, headY + 0.085 * headS, 0.0, yaw, pose.lean * 0.4, 0, headS, headS, headS);
        putPart('facemask', i, px, py, pz, h, 0, headY - 0.025 * headS, 0.145 * headS, yaw, pose.lean * 0.4, 0, headS, headS, headS);
      } else {
        putPart('hair', i, px, py, pz, h, 0, headY + 0.08 * headS, -0.018 * headS, yaw, 0, 0, 0.128 * headS, (0.078 + (a.seed % 3) * 0.015) * headS, 0.125 * headS);
        if (a.helmetMode === 'carry') {
          // Iconic Purdue Old Gold helmet tucked cleanly under right arm!
          const hx = 0.29 * wS;
          const hy = torsoY - 0.10;
          const hz = 0.09;
          putPart('helmet', i, px, py, pz, h, hx, hy, hz, yaw, 0.25, 0.22, headS * 0.98, headS * 0.98, headS * 1.02);
          putPart('helmetStripe', i, px, py, pz, h, hx, hy + 0.05 * headS, hz, yaw, 0.25, 0.22, headS * 0.92, headS * 0.92, headS * 0.95);
          putPart('facemask', i, px, py, pz, h, hx, hy - 0.02, hz + 0.13 * headS, yaw, 0.25, 0.22, headS * 0.92, headS * 0.92, headS * 0.92);
        } else {
          hidePart('helmet', i);
          hidePart('helmetStripe', i);
          hidePart('facemask', i);
        }
      }

      // Team backpack on walkers
      if (a.hasPack) {
        putPart('pack', i, px, py, pz, h, 0, torsoY + 0.02, -0.195 * Math.min(wS, 1.15), yaw, pose.lean, 0, 0.95, 1.0, 1.0);
      } else {
        hidePart('pack', i);
      }

      // Legs, Tracksuit Outer Stripes, Sneakers, Arms & Hands
      for (let j = 0; j < 2; j++) {
        const sgn = j === 0 ? -1 : 1;
        const lp = rp + j * Math.PI;
        const step = Math.sin(lp) * 0.26 * stride;
        const lift = Math.max(0, Math.cos(lp)) * 0.14 * stride + (pose.jump > 0.05 ? 0.05 : 0);
        const legSpread = 0.104 * (0.95 + (wS - 1) * 0.22);
        putPart('leg', i * 2 + j, px, py, pz, h, legSpread * sgn, 0.49 * legY + lift * 0.42, step * 0.52, yaw, -step * 1.08, 0, 0.98 + (wS - 1) * 0.35, legY, 0.98 + (wS - 1) * 0.30);

        if (a.hasLegStripe) {
          putPart('legStripe', i * 2 + j, px, py, pz, h, (legSpread + 0.074) * sgn, 0.49 * legY + lift * 0.42, step * 0.52, yaw, -step * 1.08, 0, 1.0, legY * 0.96, 1.0);
        } else {
          hidePart('legStripe', i * 2 + j);
        }

        putPart('foot', i * 2 + j, px, py, pz, h, legSpread * sgn, 0.068 + lift, step * 1.04, yaw, -step * 0.42, 0, 1.0, 1.0, a.sport === 'basketball' ? 1.18 : 1.04);

        const armRaise = j === 0 ? pose.raiseL : pose.raiseR;
        const carryHold = (j === 1 && a.helmetMode === 'carry') ? 0.35 : 0;
        const armSwing = (j === 0 ? pose.armL : pose.armR) - step * (carryHold ? 0.25 : 0.95);
        const armX = (a.hasPads ? 0.305 : 0.262) * wS * sgn;
        const armY = torsoY - 0.01 + armRaise * 0.22;
        const armZ = armSwing * 0.22 + armRaise * 0.18 + carryHold * 0.12;
        putPart('sleeve', i * 2 + j, px, py, pz, h, armX, armY, armZ, yaw, -armSwing * 0.85 - armRaise * 1.45 - carryHold * 0.65, sgn * (a.hasPads ? 0.16 : 0.09), 0.96 + (wS - 1) * 0.28, 1.04, 0.96 + (wS - 1) * 0.28);
        putPart('hand', i * 2 + j, px, py, pz, h, armX * 1.03, armY - 0.21 + armRaise * 0.36, armZ + armSwing * 0.10 + armRaise * 0.14 + carryHold * 0.10, yaw, 0, 0, headS, headS, headS);
      }

      // Attach carried/dribbled basketball right to player's right hand!
      if (a.dribbleBall) {
        const cy = Math.cos(yaw), sn = Math.sin(yaw);
        const bx = px + h * (0.34 * wS * cy + 0.28 * sn);
        const bz = pz + h * (-0.34 * wS * sn + 0.28 * cy);
        const gY = world.ground(bx, bz);
        if (a.dribbleMode === 'bounce') {
          const bounce = Math.abs(Math.sin(t * 4.4 + a.seed));
          a.dribbleBall.x = bx;
          a.dribbleBall.z = bz;
          a.dribbleBall.y = gY + 0.145 + bounce * (h * 0.72);
        } else {
          // Towering center palming/tucking a basketball on his hip while chatting!
          a.dribbleBall.x = px + h * (0.30 * wS * cy + 0.14 * sn);
          a.dribbleBall.z = pz + h * (-0.30 * wS * sn + 0.14 * cy);
          a.dribbleBall.y = py + h * (torsoY - 0.10);
        }
      }
    }

    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.rx ?? 0, b.ry ?? 0, b.rz ?? 0);
      dummy.scale.set(b.sx ?? b.radius, b.sy ?? b.radius, b.sz ?? b.radius);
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
  }

  return { group, cx: config.cx, cz: config.cz, radius: config.radius, count, update, nearby, dispose };
}

// ============================================================================
// BUILDER: PURDUE BASKETBALL PLAYERS AROUND MACKEY ARENA
// ============================================================================
function buildMackeyBasketballConfig() {
  const cfg = {
    name: 'Purdue Varsity Basketball Team (Mackey Arena)',
    cx: -197,
    cz: -505,
    radius: 250,
    athletes: [],
    balls: [],
    drills: [],
  };

  // All walkways verified >= 4.2m clear of Mackey Arena, Annex, Brees, and Lambert Fieldhouse
  const rSouthPlaza = makeRoute([[-134, -456], [-152, -456], [-185, -457], [-212, -458], [-234, -468], [-253, -492], [-263, -522]]);
  const rEastNorthwestern = makeRoute([[-128, -452], [-128, -485], [-129, -525], [-131, -562], [-132, -605]]);
  const rWestWooden = makeRoute([[-255, -465], [-264, -496], [-274, -530], [-278, -565], [-276, -600], [-278, -626]]);
  const rSouthLambert = makeRoute([[-146, -450], [-185, -450], [-228, -450], [-250, -462], [-253, -430]]);

  // 11 super-tall players walking around Mackey Arena in pairs & solo in Purdue sweatsuits
  const walkers = [
    // Iconic pair strolling across Mackey South Plaza (7'4" center + 6'11" forward!)
    { route: rSouthPlaza, phase: 22, speed: 1.32, lat: -0.58, h: 1.44, wScale: 0.98, kit: 0, pack: true, dribble: 'bounce' },
    { route: rSouthPlaza, phase: 21.4, speed: 1.32, lat: 0.58, h: 1.34, wScale: 0.96, kit: 2, pack: true, dribble: null },
    // Pair walking opposite direction on Mackey South Plaza
    { route: rSouthPlaza, phase: 118, speed: 1.24, lat: -0.55, h: 1.38, wScale: 0.98, kit: 3, pack: false, dribble: null },
    { route: rSouthPlaza, phase: 117.2, speed: 1.24, lat: 0.55, h: 1.26, wScale: 0.95, kit: 1, pack: true, dribble: null },
    // Tall duo heading down Northwestern Ave along East Mackey
    { route: rEastNorthwestern, phase: 18, speed: 1.30, lat: -0.52, h: 1.42, wScale: 0.98, kit: 0, pack: true, dribble: null },
    { route: rEastNorthwestern, phase: 17.3, speed: 1.30, lat: 0.52, h: 1.30, wScale: 0.96, kit: 2, pack: false, dribble: null },
    // Solo 7'0" forward dribbling along West Mackey / John R. Wooden Dr
    { route: rWestWooden, phase: 32, speed: 1.35, lat: 0.0, h: 1.36, wScale: 0.97, kit: 1, pack: true, dribble: 'bounce' },
    // Pair walking from Brees Academic Center back to Mackey west doors
    { route: rWestWooden, phase: 125, speed: 1.26, lat: -0.52, h: 1.45, wScale: 0.99, kit: 0, pack: true, dribble: null },
    { route: rWestWooden, phase: 124.4, speed: 1.26, lat: 0.52, h: 1.28, wScale: 0.96, kit: 3, pack: false, dribble: null },
    // Pair strolling past Lambert & South Mackey Plaza
    { route: rSouthLambert, phase: 45, speed: 1.22, lat: -0.52, h: 1.32, wScale: 0.96, kit: 2, pack: true, dribble: null },
    { route: rSouthLambert, phase: 44.3, speed: 1.22, lat: 0.52, h: 1.24, wScale: 0.95, kit: 0, pack: false, dribble: null },
  ];

  const scratch = { x: 0, z: 0, yaw: 0 };
  walkers.forEach((w, idx) => {
    let dribbleBall = null;
    if (w.dribble) {
      dribbleBall = { x: -197, y: 1, z: -457, radius: 0.138, color: '#df6520' };
      cfg.balls.push(dribbleBall);
    }
    cfg.athletes.push({
      sport: 'basketball',
      seed: 100 + idx * 7,
      h: w.h,
      wScale: w.wScale,
      headScale: 0.78, // Authentic towering 7-footer adult basketball head-to-body ratio!
      legScale: 1.12,
      kit: BBALL_KITS[w.kit],
      shortSleeve: false, // Full warmup sweatsuit jacket + joggers!
      hasLegStripe: true,
      hasPads: false,
      helmetMode: 'none',
      hasPack: w.pack,
      dribbleBall,
      dribbleMode: w.dribble,
      profile: BBALL_PROFILES[idx % BBALL_PROFILES.length],
      livePos: new T.Vector3(-197, 0, -457),
      evalPose(t, pose, world) {
        evalPingPong(w.route, w.phase + t * w.speed, w.lat, scratch);
        pose.x = scratch.x;
        pose.z = scratch.z;
        pose.y = world.ground(pose.x, pose.z);
        pose.yaw = scratch.yaw;
        pose.jump = 0;
        pose.stride = 0.72;
        pose.runPhase = t * 5.0 + idx * 1.4;
        pose.lean = 0.02;
        pose.armL = 0;
        pose.armR = w.dribble === 'bounce' ? 0.42 + 0.16 * Math.sin(t * 8.8 + idx) : 0;
        pose.raiseL = 0;
        pose.raiseR = w.dribble === 'bounce' ? 0.14 : 0;
      },
    });
  });

  // 4 super-tall players chatting right outside Mackey Arena's Main South Entrance & Boilermaker Statue Plaza
  const chats = [
    // Main Mackey South Plaza duo (immediately visible when visiting Mackey!)
    { x: -186.5, z: -456.8, yaw: 1.45, h: 1.46, kit: 0, pack: true, dribble: 'hip' },  // 7'4" Center holding basketball!
    { x: -184.6, z: -456.5, yaw: -1.65, h: 1.34, kit: 3, pack: false, dribble: null }, // 6'10" Forward
    // Boilermaker Statue Plaza duo (SW corner of Mackey)
    { x: -249.2, z: -468.5, yaw: 1.15, h: 1.42, kit: 1, pack: true, dribble: null },   // 7'2" Center
    { x: -247.4, z: -467.8, yaw: -1.95, h: 1.29, kit: 2, pack: true, dribble: null },  // 6'8" Wing
  ];

  chats.forEach((c, idx) => {
    let dribbleBall = null;
    if (c.dribble) {
      dribbleBall = { x: c.x, y: 1, z: c.z, radius: 0.145, color: '#df6520' };
      cfg.balls.push(dribbleBall);
    }
    cfg.athletes.push({
      sport: 'basketball',
      seed: 200 + idx * 11,
      h: c.h,
      wScale: 0.98,
      headScale: 0.78,
      legScale: 1.12,
      kit: BBALL_KITS[c.kit],
      shortSleeve: false,
      hasLegStripe: true,
      hasPads: false,
      helmetMode: 'none',
      hasPack: c.pack,
      dribbleBall,
      dribbleMode: c.dribble,
      profile: BBALL_PROFILES[(idx + 3) % BBALL_PROFILES.length],
      livePos: new T.Vector3(c.x, 0, c.z),
      evalPose(t, pose, world) {
        pose.x = c.x;
        pose.z = c.z;
        pose.y = world.ground(c.x, c.z);
        pose.yaw = c.yaw + Math.sin(t * 0.65 + idx * 2.1) * 0.14;
        pose.jump = 0;
        pose.stride = 0;
        pose.runPhase = 0;
        pose.lean = 0;
        pose.armL = Math.sin(t * 1.4 + idx) * 0.18;
        pose.armR = c.dribble ? 0.28 : Math.cos(t * 1.2 + idx) * 0.18;
        pose.raiseL = Math.max(0, Math.sin(t * 1.1 + idx * 1.7)) * 0.12;
        pose.raiseR = c.dribble ? 0.08 : 0;
      },
    });
  });

  return cfg;
}

// ============================================================================
// BUILDER: PURDUE FOOTBALL PLAYERS AROUND KOZUCH / MOLLENKOPF & BIMEL FIELDS
// ============================================================================
function buildFootballComplexConfig() {
  const cfg = {
    name: 'Purdue Varsity Football Team (Kozuch, Mollenkopf & Bimel Turf)',
    cx: -275,
    cz: -820,
    radius: 315,
    athletes: [],
    balls: [],
    drills: [],
  };

  // All walkways verified >= 7.5m clear of Football Complex, Brees & Ross-Ade
  const rWoodenMain = makeRoute([[-276, -618], [-283, -655], [-294, -700], [-302, -726], [-324, -768], [-348, -812], [-357, -862]]);
  const rSouthBrees = makeRoute([[-283, -655], [-255, -655], [-235, -660], [-228, -668]]);
  const rNorthApron = makeRoute([[-153, -885], [-186, -893], [-220, -892], [-265, -886], [-312, -882], [-358, -875]]);
  const rEastWalk = makeRoute([[-140, -680], [-141, -745], [-143, -808], [-147, -852], [-153, -885]]);

  // 11 broad-shouldered football players walking around Kozuch / Mollenkopf / Brees / Bimel apron
  const walkers = [
    // Trio walking along John R. Wooden Dr right past the Kozuch Football Complex entrance (-294, -692)
    { route: rWoodenMain, phase: 72, speed: 1.25, lat: -0.65, h: 1.14, wScale: 1.18, kit: 0, pads: true, helmet: 'carry', pack: false },
    { route: rWoodenMain, phase: 71.2, speed: 1.25, lat: 0.65, h: 1.11, wScale: 1.14, kit: 1, pads: true, helmet: 'carry', pack: false },
    { route: rWoodenMain, phase: 195, speed: 1.20, lat: 0.0, h: 1.15, wScale: 1.20, kit: 2, pads: false, helmet: 'none', pack: true },
    // Pair walking further north on Wooden Dr between Mollenkopf & Bimel
    { route: rWoodenMain, phase: 155, speed: 1.28, lat: -0.58, h: 1.10, wScale: 1.12, kit: 3, pads: true, helmet: 'worn', pack: false },
    { route: rWoodenMain, phase: 154.3, speed: 1.28, lat: 0.58, h: 1.13, wScale: 1.16, kit: 0, pads: true, helmet: 'carry', pack: false },
    // Pair walking between Brees Athletic Academic Center & Football Complex
    { route: rSouthBrees, phase: 14, speed: 1.22, lat: -0.55, h: 1.11, wScale: 1.14, kit: 0, pads: false, helmet: 'none', pack: true },
    { route: rSouthBrees, phase: 13.4, speed: 1.22, lat: 0.55, h: 1.14, wScale: 1.18, kit: 2, pads: false, helmet: 'none', pack: true },
    // Players jogging/walking along the North Apron directly between Mollenkopf Indoor Facility & Bimel Turf!
    { route: rNorthApron, phase: 42, speed: 1.42, lat: -0.60, h: 1.13, wScale: 1.16, kit: 0, pads: true, helmet: 'worn', pack: false },
    { route: rNorthApron, phase: 41.3, speed: 1.42, lat: 0.60, h: 1.11, wScale: 1.14, kit: 3, pads: true, helmet: 'carry', pack: false },
    { route: rNorthApron, phase: 132, speed: 1.36, lat: 0.0, h: 1.15, wScale: 1.20, kit: 1, pads: true, helmet: 'carry', pack: false },
    // Walkers along East Football Complex sidewalk
    { route: rEastWalk, phase: 55, speed: 1.22, lat: 0.0, h: 1.12, wScale: 1.16, kit: 2, pads: false, helmet: 'none', pack: true },
  ];

  const scratch = { x: 0, z: 0, yaw: 0 };
  walkers.forEach((w, idx) => {
    cfg.athletes.push({
      sport: 'football',
      seed: 300 + idx * 9,
      h: w.h,
      wScale: w.wScale,
      headScale: 0.94,
      legScale: 1.0,
      kit: FBALL_WALK_KITS[w.kit],
      shortSleeve: w.pads,
      hasLegStripe: !w.pads,
      hasPads: w.pads,
      helmetMode: w.helmet,
      hasPack: w.pack,
      profile: FBALL_PROFILES[idx % FBALL_PROFILES.length],
      livePos: new T.Vector3(-294, 0, -700),
      evalPose(t, pose, world) {
        evalPingPong(w.route, w.phase + t * w.speed, w.lat, scratch);
        pose.x = scratch.x;
        pose.z = scratch.z;
        pose.y = world.ground(pose.x, pose.z);
        pose.yaw = scratch.yaw;
        pose.jump = 0;
        pose.stride = w.speed > 1.35 ? 0.84 : 0.70;
        pose.runPhase = t * (w.speed > 1.35 ? 6.0 : 4.8) + idx * 1.3;
        pose.lean = 0.03;
        pose.armL = 0;
        pose.armR = 0;
        pose.raiseL = 0;
        pose.raiseR = 0;
      },
    });
  });

  // 3-player huddle standing right outside the main Purdue Football Complex entrance (-290, -692)
  const entranceGroup = [
    { x: -290.8, z: -692.2, yaw: 1.2, h: 1.15, wScale: 1.18, kit: 0, pads: true, helmet: 'carry', pack: false },
    { x: -288.9, z: -691.5, yaw: -2.0, h: 1.12, wScale: 1.14, kit: 1, pads: false, helmet: 'none', pack: true },
    { x: -289.8, z: -693.6, yaw: 0.1, h: 1.14, wScale: 1.16, kit: 3, pads: true, helmet: 'carry', pack: false },
  ];
  entranceGroup.forEach((g, idx) => {
    cfg.athletes.push({
      sport: 'football',
      seed: 400 + idx * 13,
      h: g.h,
      wScale: g.wScale,
      headScale: 0.94,
      legScale: 1.0,
      kit: FBALL_WALK_KITS[g.kit],
      shortSleeve: g.pads,
      hasLegStripe: !g.pads,
      hasPads: g.pads,
      helmetMode: g.helmet,
      hasPack: g.pack,
      profile: FBALL_PROFILES[(idx + 2) % FBALL_PROFILES.length],
      livePos: new T.Vector3(g.x, 0, g.z),
      evalPose(t, pose, world) {
        pose.x = g.x;
        pose.z = g.z;
        pose.y = world.ground(g.x, g.z);
        pose.yaw = g.yaw + Math.sin(t * 0.7 + idx * 1.9) * 0.15;
        pose.jump = 0;
        pose.stride = 0;
        pose.runPhase = 0;
        pose.lean = 0;
        pose.armL = Math.sin(t * 1.5 + idx) * 0.16;
        pose.armR = Math.cos(t * 1.3 + idx) * 0.14;
        pose.raiseL = 0;
        pose.raiseR = 0;
      },
    });
  });

  // ---- LIVE PRACTICE DRILLS ON BIMEL OUTDOOR PRACTICE FIELDS (#714 & #715) ----
  // Field axis aligned cleanly with Bimel turf (ux = 0.228, uz = 0.974; vx = -0.974, vz = 0.228)
  const ux = 0.228, uz = 0.974;
  const vx = -0.974, vz = 0.228;

  function addPassingDrill(cx, cz, seedBase) {
    const ball = { x: cx, y: 1.5, z: cz, radius: 0.16, sx: 0.125, sy: 0.125, sz: 0.225, rx: 0, ry: 0, rz: 0, color: '#6b3b1e' };
    cfg.balls.push(ball);
    const st = { u: 0, targetIdx: 0, throwing: false, inFlight: false, rx: cx, rz: cz };

    const qbX = cx - ux * 12, qbZ = cz - uz * 12;
    const wrOffsets = [-11.5, 11.5]; // Left & right wideouts

    cfg.drills.push({
      update(t, world) {
        const period = 5.4;
        const playNum = Math.floor((t + seedBase * 1.7) / period);
        const u = ((t + seedBase * 1.7) % period) / period;
        st.u = u;
        st.targetIdx = playNum % 2;
        const lat = wrOffsets[st.targetIdx];
        const catchDist = 14.0;
        const tx = cx + ux * catchDist + vx * (lat * 0.55);
        const tz = cz + uz * catchDist + vz * (lat * 0.55);
        st.rx = tx;
        st.rz = tz;

        const qbY = world.ground(qbX, qbZ) + 1.65;
        const wrY = world.ground(tx, tz) + 1.55;

        if (u < 0.34) {
          // QB dropback holding ball
          const drop = (u / 0.34) * 3.8;
          const bx = qbX - ux * drop + vx * 0.25;
          const bz = qbZ - uz * drop + vz * 0.25;
          ball.x = bx;
          ball.z = bz;
          ball.y = world.ground(bx, bz) + 1.48;
          ball.ry = Math.atan2(tx - bx, tz - bz);
          ball.rx = 0;
        } else if (u < 0.68) {
          // Crisp spiral arc in flight!
          const f = (u - 0.34) / 0.34;
          const sx = qbX - ux * 3.8;
          const sz = qbZ - uz * 3.8;
          ball.x = T.MathUtils.lerp(sx, tx, f);
          ball.z = T.MathUtils.lerp(sz, tz, f);
          ball.y = T.MathUtils.lerp(qbY, wrY, f) + Math.sin(f * Math.PI) * 5.2;
          ball.ry = Math.atan2(tx - sx, tz - sz);
          ball.rx = (0.5 - f) * 0.85;
          ball.rz = t * 14.0;
        } else {
          // Receiver catches & jogs back to huddle
          const f = (u - 0.68) / 0.32;
          const bx = T.MathUtils.lerp(tx, qbX, f * 0.45);
          const bz = T.MathUtils.lerp(tz, qbZ, f * 0.45);
          ball.x = bx;
          ball.z = bz;
          ball.y = world.ground(bx, bz) + 1.28;
          ball.ry = Math.atan2(qbX - tx, qbZ - tz);
          ball.rx = 0;
        }
      },
    });

    // QB (Crimson non-contact jersey + Old Gold Helmet + Shoulder Pads)
    cfg.athletes.push({
      sport: 'football',
      seed: 500 + seedBase * 17,
      h: 1.13,
      wScale: 1.22,
      headScale: 0.94,
      legScale: 1.0,
      kit: FBALL_DRILL_KITS[2],
      shortSleeve: true,
      hasLegStripe: false,
      hasPads: true,
      helmetMode: 'worn',
      hasPack: false,
      profile: FBALL_PROFILES[3],
      livePos: new T.Vector3(qbX, 0, qbZ),
      evalPose(t, pose, world) {
        const u = st.u;
        const drop = u < 0.34 ? (u / 0.34) * 3.8 : u < 0.72 ? 3.8 : 3.8 * (1 - (u - 0.72) / 0.28);
        pose.x = qbX - ux * drop;
        pose.z = qbZ - uz * drop;
        pose.y = world.ground(pose.x, pose.z);
        pose.yaw = Math.atan2(st.rx - pose.x, st.rz - pose.z);
        pose.jump = 0;
        pose.stride = (u < 0.34 || u > 0.72) ? 0.85 : 0.08;
        pose.runPhase = t * 8.2;
        pose.lean = u > 0.28 && u < 0.44 ? 0.14 : 0.04;
        pose.armL = 0;
        pose.armR = u > 0.26 && u < 0.44 ? 0.8 : 0;
        pose.raiseL = 0.22;
        pose.raiseR = u > 0.24 && u < 0.42 ? 0.92 : 0.28;
      },
    });

    // 2 Wide Receivers + 2 Defensive Backs running crisp post/out routes
    for (let w = 0; w < 2; w++) {
      const lat = wrOffsets[w];
      // WR (Black Offense jersey + pads + Old Gold helmet)
      cfg.athletes.push({
        sport: 'football',
        seed: 520 + seedBase * 19 + w * 7,
        h: 1.11,
        wScale: 1.18,
        headScale: 0.94,
        legScale: 1.0,
        kit: FBALL_DRILL_KITS[0],
        shortSleeve: true,
        hasLegStripe: false,
        hasPads: true,
        helmetMode: 'worn',
        hasPack: false,
        profile: FBALL_PROFILES[2],
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          const u = st.u;
          const startX = cx - ux * 8 + vx * lat;
          const startZ = cz - uz * 8 + vz * lat;
          const breakX = cx + ux * 6 + vx * lat;
          const breakZ = cz + uz * 6 + vz * lat;
          const endX = cx + ux * 14 + vx * (lat * 0.55);
          const endZ = cz + uz * 14 + vz * (lat * 0.55);
          let px, pz, tx, tz, stride = 0.95;
          if (u < 0.34) {
            const f = u / 0.34;
            px = T.MathUtils.lerp(startX, breakX, f);
            pz = T.MathUtils.lerp(startZ, breakZ, f);
            tx = breakX; tz = breakZ;
          } else if (u < 0.68) {
            const f = (u - 0.34) / 0.34;
            px = T.MathUtils.lerp(breakX, endX, f);
            pz = T.MathUtils.lerp(breakZ, endZ, f);
            tx = endX; tz = endZ;
          } else {
            const f = (u - 0.68) / 0.32;
            px = T.MathUtils.lerp(endX, startX, f);
            pz = T.MathUtils.lerp(endZ, startZ, f);
            tx = startX; tz = startZ;
            stride = 0.65;
          }
          pose.x = px;
          pose.z = pz;
          pose.y = world.ground(px, pz);
          pose.yaw = Math.atan2(tx - px, tz - pz);
          const catching = st.targetIdx === w && u > 0.61 && u < 0.74;
          pose.jump = catching ? Math.sin(((u - 0.61) / 0.13) * Math.PI) * 0.36 : 0;
          pose.stride = stride;
          pose.runPhase = t * (stride > 0.8 ? 10.5 : 6.2) + w * 2.1;
          pose.lean = stride > 0.8 ? 0.14 : 0.04;
          pose.armL = 0;
          pose.armR = 0;
          pose.raiseL = catching ? 0.88 : 0;
          pose.raiseR = catching ? 0.88 : 0;
        },
      });

      // DB (White Defense jersey + pads + Old Gold helmet) shadowing WR
      cfg.athletes.push({
        sport: 'football',
        seed: 560 + seedBase * 23 + w * 11,
        h: 1.09,
        wScale: 1.18,
        headScale: 0.94,
        legScale: 1.0,
        kit: FBALL_DRILL_KITS[1],
        shortSleeve: true,
        hasLegStripe: false,
        hasPads: true,
        helmetMode: 'worn',
        hasPack: false,
        profile: FBALL_PROFILES[6],
        livePos: new T.Vector3(cx, 0, cz),
        evalPose(t, pose, world) {
          const u = st.u;
          const startX = cx - ux * 2 + vx * (lat * 0.92);
          const startZ = cz - uz * 2 + vz * (lat * 0.92);
          const endX = cx + ux * 15.6 + vx * (lat * 0.66);
          const endZ = cz + uz * 15.6 + vz * (lat * 0.66);
          let px, pz, stride = 0.9;
          if (u < 0.68) {
            const f = u / 0.68;
            px = T.MathUtils.lerp(startX, endX, f);
            pz = T.MathUtils.lerp(startZ, endZ, f);
          } else {
            const f = (u - 0.68) / 0.32;
            px = T.MathUtils.lerp(endX, startX, f);
            pz = T.MathUtils.lerp(endZ, startZ, f);
            stride = 0.6;
          }
          pose.x = px;
          pose.z = pz;
          pose.y = world.ground(px, pz);
          pose.yaw = u < 0.36 ? Math.atan2(qbX - px, qbZ - pz) : Math.atan2(endX - px, endZ - pz);
          pose.jump = 0;
          pose.stride = stride;
          pose.runPhase = t * 9.8 + w * 1.7;
          pose.lean = 0.12;
          pose.armL = 0;
          pose.armR = 0;
          pose.raiseL = u > 0.58 && u < 0.72 && st.targetIdx === w ? 0.78 : 0.15;
          pose.raiseR = 0.15;
        },
      });
    }
  }

  // Field #714 (West Bimel Practice Field, center -321.2, -933.4): Passing skeleton (5 players)
  addPassingDrill(-321.2, -933.4, 1);
  // Field #715 (East Bimel Practice Field, center -267.0, -945.2): Passing skeleton (5 players)
  addPassingDrill(-267.0, -945.2, 2);

  // 2 Linemen doing choppy-feet stance / agility drills near the north end of Bimel Field #714
  for (let l = 0; l < 2; l++) {
    const lx = -310.0 + vx * (l === 0 ? -5.0 : 5.0);
    const lz = -906.0 + vz * (l === 0 ? -5.0 : 5.0);
    cfg.athletes.push({
      sport: 'football',
      seed: 610 + l * 17,
      h: 1.16,
      wScale: 1.22, // Broad 6'6" Purdue Offensive/Defensive Linemen!
      headScale: 0.92,
      legScale: 1.0,
      kit: FBALL_DRILL_KITS[l],
      shortSleeve: true,
      hasLegStripe: false,
      hasPads: true,
      helmetMode: 'worn',
      hasPack: false,
      profile: FBALL_PROFILES[l === 0 ? 1 : 4],
      livePos: new T.Vector3(lx, 0, lz),
      evalPose(t, pose, world) {
        const wave = Math.sin(t * 2.2 + l * 1.4);
        pose.x = lx + vx * wave * 2.2;
        pose.z = lz + vz * wave * 2.2;
        pose.y = world.ground(pose.x, pose.z);
        pose.yaw = Math.atan2(ux, uz);
        pose.jump = 0;
        pose.stride = 0.65;
        pose.runPhase = t * 13.5 + l;
        pose.lean = 0.24; // Low athletic lineman stance!
        pose.armL = 0.35;
        pose.armR = 0.35;
        pose.raiseL = 0.32;
        pose.raiseR = 0.32;
      },
    });
  }

  return cfg;
}

// ============================================================================
// MAIN ENTRY POINT (Wired in src/neighborhood.js)
// ============================================================================
export function createVarsityTeams(scene, world) {
  const nightUniform = { value: 0 };
  const athleteMat = createVarsityMaterial(nightUniform);
  const ballMat = new T.MeshLambertMaterial({ color: '#ffffff' });

  const bballCluster = createVarsityCluster(scene, world, buildMackeyBasketballConfig(), athleteMat, ballMat);
  const fballCluster = createVarsityCluster(scene, world, buildFootballComplexConfig(), athleteMat, ballMat);
  const clusters = [bballCluster, fballCluster];

  function update(hour, t, camera) {
    const active = isVarsityHour(hour);
    const evening = world.evening?.value ?? 0;
    nightUniform.value = active ? T.MathUtils.smoothstep(evening, 0.22, 0.72) : 0;

    let totalVisible = 0;
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      const dx = camera.x - c.cx, dz = camera.z - c.cz;
      const show = active && (dx * dx + dz * dz < c.radius * c.radius);
      c.group.visible = show;
      if (show) {
        c.update(t);
        totalVisible += c.count;
      }
    }
    return totalVisible;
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
  }

  return {
    update,
    nearby,
    dispose,
    count: bballCluster.count + fballCluster.count,
  };
}
