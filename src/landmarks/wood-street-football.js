import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { person } from '../people.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';

// West Wood Apartments / S Chauncey Ave parking lot football hangout
// Center sits in the wide-open asphalt lot directly east of 210 W Wood St.
export const FOOTBALL_LOT_CENTER = [515.0, 694.5];
export const FOOTBALL_CLEAR_BOX = { minX: 502.0, maxX: 528.0, minZ: 681.5, maxZ: 707.5 };

export const woodStreetFootballLandmark = [
  'West Wood Football Lot',
  '210 W Wood Street (Marathon)',
  515.0,
  694.5,
  [515.0, 714.5, 0.05],
  'West Wood St. Parking Lot',
  [515.0, 709.0],
  [515.0, 694.5],
];

const CREW = [
  {
    name: 'Xavier',
    x: 506.4, z: 697.8,
    jacket: '#d4b782', skin: '#dcb494', style: 3,
    major: { name: 'Computer Engineering' },
    complaint: 'Nothing beats tossing a few spirals in the West Wood lot after lab.',
    reply: 'Jump in anytime — press F and call for the ball!',
    throwLines: ['Heads up!', 'Going long!', 'Right to you!'],
    catchLines: ['Laser!', 'Clean spiral!', 'Got it!'],
  },
  {
    name: 'Abhiram',
    x: 506.6, z: 690.6,
    jacket: '#2d435c', skin: '#5d3826', style: 0,
    major: { name: 'Computer Science' },
    complaint: 'If one more pass lands on top of a parked Honda Civic we are running laps.',
    reply: 'We got plenty of open asphalt out here — press F to hop in!',
    throwLines: ['Coming your way!', 'Hit the stride!', 'Catch this!'],
    catchLines: ['Money!', 'Nice ball!', 'Locked in!'],
  },
  {
    name: 'Hayyan',
    x: 511.2, z: 686.0,
    jacket: '#3d634a', skin: '#a4704f', style: 2,
    major: { name: 'Electrical Engineering' },
    complaint: 'The Westwood roof eaves are way closer than they look when you overthrow.',
    reply: 'Watch the lamppost and run a slant — press F to join!',
    throwLines: ['Wide open!', 'High arc!', 'Here it comes!'],
    catchLines: ['Smooth!', 'Butter!', 'Easy money!'],
  },
  {
    name: 'Samarth',
    x: 518.2, z: 685.8,
    jacket: '#7c3c47', skin: '#966243', style: 0,
    major: { name: 'Data Science' },
    complaint: 'Tracking completion percentage in this parking lot is a full-time job.',
    reply: 'Your catch streak starts now — press F to jump in!',
    throwLines: ['Right on the numbers!', 'Incoming!', 'Look alive!'],
    catchLines: ['Good ball!', 'On the money!', 'Clean!'],
  },
  {
    name: 'Rahul',
    x: 523.4, z: 689.8,
    jacket: '#4d738b', skin: '#926145', style: 1,
    major: { name: 'Mechanical Engineering' },
    complaint: 'Calculating the Magnus lift on a wet football beats studying thermo.',
    reply: 'Step into the circle and hit F — we will feed you!',
    throwLines: ['Spiral incoming!', 'Go get it!', 'Deep ball!'],
    catchLines: ['Textbook!', 'Nice touch!', 'Secured!'],
  },
  {
    name: 'Ashwin',
    x: 524.0, z: 696.4,
    jacket: '#363c44', skin: '#8e5c3e', style: 0,
    major: { name: 'Computer Engineering' },
    complaint: 'Wait till you see the new West Wood lot — best pickup turf on Chauncey Hill.',
    reply: 'Press F to join the circle and X to rifle it back!',
    throwLines: ['Heads up, coming to you!', 'Hit me back!', 'Right in the breadbasket!'],
    catchLines: ['Let’s go!', 'Dime!', 'Crispy spiral!'],
  },
  {
    name: 'Shiv',
    x: 520.6, z: 702.4,
    jacket: '#9b523c', skin: '#855539', style: 3,
    major: { name: 'Industrial Engineering' },
    complaint: 'Two-hand touch rules apply if anyone steps over the curb into Wood Street.',
    reply: 'Hop in with F — I am always open on the corner route.',
    throwLines: ['Corner route!', 'Here you go!', 'Catch!'],
    catchLines: ['Dime!', 'Hands!', 'Too easy!'],
  },
  {
    name: 'Kirby',
    x: 514.2, z: 704.0,
    jacket: '#cfc5b2', skin: '#e2be9f', style: 4,
    major: { name: 'Aeronautical Engineering' },
    complaint: 'Best golden-hour hangout spot across from Tommy Johnston Park, hands down.',
    reply: 'Press F and get ready — I am throwing it right at you!',
    throwLines: ['All yours!', 'Launch sequence!', 'Got you!'],
    catchLines: ['Butter!', 'Nice throw!', 'Locked!'],
  },
  {
    name: 'Enzo',
    x: 508.4, z: 702.6,
    jacket: '#52627a', skin: '#d6aa89', style: 2,
    major: { name: 'Mechanical Engineering' },
    complaint: 'Nobody in West Lafayette throws a tighter spiral across this asphalt than our crew.',
    reply: 'Hop in with F — I am cutting across the middle!',
    throwLines: ['Dot incoming!', 'Right to the chest!', 'Send it!'],
    catchLines: ['Snagged it!', 'Clean!', 'Easy catch!'],
  },
];

function makeNameBadge(name, highlighted = false) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);

  const rx = 20;
  ctx.fillStyle = highlighted ? 'rgba(42, 34, 20, 0.92)' : 'rgba(20, 24, 30, 0.80)';
  ctx.strokeStyle = highlighted ? '#e8c474' : 'rgba(218, 205, 178, 0.55)';
  ctx.lineWidth = highlighted ? 4 : 2.5;
  ctx.beginPath();
  ctx.roundRect(14, 10, 228, 44, rx);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = highlighted ? '#f7dfa4' : '#f2ede3';
  ctx.fillText(name, 128, 33);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function mergeGroupMeshes(group, mat, disposables) {
  const meshes = group.children.filter(c => c.isMesh);
  if (meshes.length <= 1) return;
  const parts = [];
  for (const mesh of meshes) {
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    mesh.updateMatrix();
    g.applyMatrix4(mesh.matrix);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('color')) {
      const col = mesh.material?.color || new T.Color(1, 1, 1);
      const count = g.getAttribute('position').count;
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        arr[i * 3] = col.r;
        arr[i * 3 + 1] = col.g;
        arr[i * 3 + 2] = col.b;
      }
      g.setAttribute('color', new T.BufferAttribute(arr, 3));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  for (const mesh of meshes) group.remove(mesh);
  const combined = new T.Mesh(merged, mat);
  group.add(combined);
  disposables.push(merged);
}

function compactPerson(avatar, mat, disposables) {
  // Collapse static child meshes inside torso (4 -> 1), and detach arm/leg meshes so they are
  // rendered in shared GPU InstancedMeshes driven by the original shoulder/hip pivot groups (-37 draw calls total!).
  const torso = avatar.model.children.find(c => c.isGroup && c.children.some(ch => ch.isGroup));
  const hips = avatar.model.children.filter(c => c.isGroup && c !== torso);
  const shoulders = torso ? torso.children.filter(c => c.isGroup) : [];
  if (torso) mergeGroupMeshes(torso, mat, disposables);
  const armSample = shoulders[0]?.children.find(c => c.isMesh);
  const legSample = hips[0]?.children.find(c => c.isMesh);
  for (const sh of shoulders) {
    for (const m of sh.children.filter(c => c.isMesh)) sh.remove(m);
  }
  for (const hp of hips) {
    for (const m of hp.children.filter(c => c.isMesh)) hp.remove(m);
  }
  return { hips, shoulders, armGeo: armSample?.geometry, legGeo: legSample?.geometry };
}

function buildFootballMesh() {
  const group = new T.Group();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04 });
  const parts = [];
  const pushPart = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const col = new T.Color(hex);
    const count = g.getAttribute('position').count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    if (g !== geo) geo.dispose();
    parts.push(g);
  };

  // Stylized prolate spheroid aligned along local +Z so lookAt() points nose along velocity!
  const bodyGeo = new T.SphereGeometry(0.115, 14, 10);
  bodyGeo.scale(0.86, 0.86, 1.52);
  pushPart(bodyGeo, '#6f3a1e');

  // Two crisp white college football end-stripes
  for (const sz of [-0.095, 0.095]) {
    pushPart(new T.TorusGeometry(0.082, 0.011, 6, 16).translate(0, 0, sz), '#f3eee4');
  }

  // White lace spine + 4 cross-stitches along the top (+Y)
  pushPart(new T.BoxGeometry(0.014, 0.012, 0.11).translate(0, 0.098, 0), '#f3eee4');
  for (let i = 0; i < 4; i++) {
    pushPart(new T.BoxGeometry(0.044, 0.012, 0.011).translate(0, 0.098, -0.036 + i * 0.024), '#f3eee4');
  }

  const mergedGeo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  group.add(new T.Mesh(mergedGeo, mat));

  group.name = 'West Wood parking lot football';
  return {
    group,
    dispose() {
      mergedGeo.dispose();
      mat.dispose();
    },
  };
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function buildWoodStreetFootball(scene, world) {
  const root = new T.Group();
  root.name = 'West Wood Football Crew';
  scene.add(root);

  const lotX = FOOTBALL_LOT_CENTER[0];
  const lotZ = FOOTBALL_LOT_CENTER[1];
  const football = buildFootballMesh();
  root.add(football.group);

  const crewMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const limbMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: '#ffffff' }));
  const crewGeos = [];
  let sharedArmGeo = null;
  let sharedLegGeo = null;
  const handGeo = new T.IcosahedronGeometry(0.049, 1).translate(0, -0.47, 0.01);

  const members = CREW.map((spec, idx) => {
    const avatar = person(spec.jacket, spec.skin, spec.style);
    const rig = compactPerson(avatar, crewMat, crewGeos);
    if (!sharedArmGeo && rig.armGeo) sharedArmGeo = rig.armGeo;
    if (!sharedLegGeo && rig.legGeo) sharedLegGeo = rig.legGeo;
    const gy = world.ground(spec.x, spec.z) + 0.22;
    const baseYaw = Math.atan2(lotX - spec.x, lotZ - spec.z);
    avatar.model.position.set(spec.x, gy, spec.z);
    avatar.model.rotation.y = baseYaw;
    root.add(avatar.model);

    const texNormal = makeNameBadge(spec.name, false);
    const texActive = makeNameBadge(spec.name, true);
    const badgeMat = new T.SpriteMaterial({
      map: texNormal,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });
    const badge = new T.Sprite(badgeMat);
    badge.scale.set(1.55, 0.39, 1);
    badge.position.set(0, 2.22, 0);
    avatar.model.add(badge);

    return {
      idx,
      spec,
      avatar,
      shoulders: rig.shoulders,
      hips: rig.hips,
      badge,
      badgeMat,
      texNormal,
      texActive,
      highlighted: false,
      homeX: spec.x,
      homeZ: spec.z,
      position: avatar.model.position,
      yaw: baseYaw,
      walkDist: 0,
      throwTimer: 0,
      catchTimer: 0,
      wavePhase: idx * 0.93,
      profile: {
        name: spec.name,
        major: spec.major,
        complaint: spec.complaint,
        reply: spec.reply,
      },
    };
  });

  // Shared GPU-instanced arms, hands, and legs for all crew members (3 draw calls total!)
  const lotBound = new T.Sphere(new T.Vector3(lotX, world.ground(lotX, lotZ) + 1.5, lotZ), 22);
  const armInst = new T.InstancedMesh(sharedArmGeo, limbMat, members.length * 2);
  const handInst = new T.InstancedMesh(handGeo, limbMat, members.length * 2);
  const legInst = new T.InstancedMesh(sharedLegGeo, crewMat, members.length * 2);
  const tmpCol = new T.Color();
  for (let i = 0; i < members.length; i++) {
    for (let s = 0; s < 2; s++) {
      armInst.setColorAt(i * 2 + s, tmpCol.set(members[i].spec.jacket));
      handInst.setColorAt(i * 2 + s, tmpCol.set(members[i].spec.skin));
    }
  }
  armInst.instanceColor.needsUpdate = true;
  handInst.instanceColor.needsUpdate = true;
  for (const inst of [armInst, handInst, legInst]) {
    inst.boundingSphere = lotBound.clone();
    inst.frustumCulled = true;
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(inst);
  }

  // Ball state machine:
  // mode = 'held' (holder is member index 0..7 or -1 for player) | 'flight'
  let mode = 'held';
  let holder = 5; // Ashwin starts with the ball
  let holdTimer = 1.25;
  let lastThrower = -1;
  let throwCount = 0;

  let flightFrom = new T.Vector3();
  let flightTo = new T.Vector3();
  let flightT = 0;
  let flightDur = 1.0;
  let flightArc = 2.6;
  let flightTarget = 0; // 0..7 or -1 (player)
  let flightSpin = 0;

  // Interactive player state
  let joined = false;
  let streak = 0;
  let playerHoldTime = 0;
  let aimTargetIdx = -1;
  let lineSeed = 0;

  // Scratch vectors (zero per-frame allocations)
  const _ballPos = new T.Vector3();
  const _ballNext = new T.Vector3();
  const _fwd = new T.Vector3();
  const _toMember = new T.Vector3();
  const _up = new T.Vector3(0, 1, 0);

  function pickLine(list) {
    lineSeed = (lineSeed + 1) % 997;
    return list[lineSeed % list.length];
  }

  function handWorldPos(member, out) {
    const sy = Math.sin(member.yaw), cy = Math.cos(member.yaw);
    // Right hand slightly forward & right of body
    return out.set(
      member.position.x + sy * 0.34 - cy * 0.24,
      member.position.y + 1.38,
      member.position.z + cy * 0.34 + sy * 0.24
    );
  }

  function playerHandPos(playerPos, playerYaw, out) {
    // Player forward in main.js is (sin(yaw), -cos(yaw)); right is (cos(yaw), sin(yaw))
    const fx = Math.sin(playerYaw), fz = -Math.cos(playerYaw);
    const rx = Math.cos(playerYaw), rz = Math.sin(playerYaw);
    return out.set(
      playerPos.x + fx * 0.36 + rx * 0.24,
      playerPos.y + 1.38,
      playerPos.z + fz * 0.36 + rz * 0.24
    );
  }

  function launchPass(fromVec, toVec, targetIdx, fromIdx) {
    flightFrom.copy(fromVec);
    flightTo.copy(toVec);
    const dist = Math.max(3.5, Math.hypot(toVec.x - fromVec.x, toVec.z - fromVec.z));
    flightDur = T.MathUtils.clamp(dist / 13.5, 0.58, 1.55);
    flightArc = T.MathUtils.clamp(1.15 + dist * 0.145, 1.4, 4.4);
    flightT = 0;
    flightTarget = targetIdx;
    lastThrower = fromIdx;
    mode = 'flight';
    holder = -2;
    if (fromIdx >= 0) {
      members[fromIdx].throwTimer = 0.55;
    }
  }

  function chooseNextNpcTarget(fromIdx, playerPos, canPassToPlayer) {
    // When the player has joined and is inside the lot, include them frequently!
    if (canPassToPlayer && lastThrower !== -1 && (throwCount % 2 === 0 || Math.hypot(playerPos.x - lotX, playerPos.z - lotZ) < 16)) {
      return -1;
    }
    // Prefer a teammate across the circle (not immediate neighbor) for satisfying long spirals
    const step = 2 + ((throwCount * 3 + fromIdx) % 5);
    return (fromIdx + step) % members.length;
  }

  function bestAimTarget(playerPos, playerYaw) {
    const fx = Math.sin(playerYaw), fz = -Math.cos(playerYaw);
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      const dx = m.position.x - playerPos.x;
      const dz = m.position.z - playerPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const dot = (dx * fx + dz * fz) / dist;
      // Blend camera aim alignment heavily with comfortable throwing distance
      const score = dot * 2.4 - Math.abs(dist - 12) * 0.04;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function nearLot(playerPos, radius = 24) {
    const dx = playerPos.x - lotX;
    const dz = playerPos.z - lotZ;
    return dx * dx + dz * dz <= radius * radius;
  }

  function toggleJoin(playerPos, notice) {
    if (!joined) {
      if (!nearLot(playerPos, 26)) return false;
      joined = true;
      streak = 0;
      // Prompt current holder to look toward the player and toss soon
      if (mode === 'held' && holder >= 0) {
        holdTimer = Math.min(holdTimer, 0.75);
      }
      notice?.('Joined West Wood football catch with Xavier, Abhiram, Hayyan, Samarth, Rahul, Ashwin, Shiv & Kirby!');
      return true;
    }
    leave(playerPos, notice, 'Left the West Wood football catch.');
    return true;
  }

  function leave(playerPos, notice, msg = null) {
    if (!joined) return;
    joined = false;
    streak = 0;
    aimTargetIdx = -1;
    // If player was holding or about to catch the football, hand/redirect it smoothly to a friend
    if (mode === 'held' && holder === -1) {
      const target = bestAimTarget(playerPos, 0);
      const from = playerPos.clone().add(new T.Vector3(0, 1.38, 0));
      const to = members[target].position.clone().add(new T.Vector3(0, 1.38, 0));
      launchPass(from, to, target, -1);
    } else if (mode === 'flight' && flightTarget === -1) {
      flightTarget = 5;
      flightTo.copy(members[5].position).setY(members[5].position.y + 1.38);
    }
    if (msg) notice?.(msg);
  }

  function throwFromPlayer(playerPos, playerYaw, notice) {
    if (!joined || mode !== 'held' || holder !== -1) return false;
    const targetIdx = aimTargetIdx >= 0 ? aimTargetIdx : bestAimTarget(playerPos, playerYaw);
    const target = members[targetIdx];
    const from = playerHandPos(playerPos, playerYaw, new T.Vector3());
    const to = target.position.clone().setY(target.position.y + 1.42);
    launchPass(from, to, targetIdx, -1);
    throwCount++;
    notice?.(`You fired a spiral to ${target.spec.name}!`);
    return true;
  }

  function setBadgeHighlight(m, want) {
    if (m.highlighted === want) return;
    m.highlighted = want;
    m.badgeMat.map = want ? m.texActive : m.texNormal;
    m.badgeMat.needsUpdate = true;
  }

  function update(dt, runtime, cameraPos, playerPos, playerYaw, active, notice) {
    const camDx = cameraPos.x - lotX;
    const camDz = cameraPos.z - lotZ;
    const camDistSq = camDx * camDx + camDz * camDz;
    // Distance cull whole group cleanly beyond 135m
    const visible = camDistSq < 135 * 135;
    root.visible = visible;
    if (!visible) {
      if (joined) leave(playerPos, null);
      return;
    }

    const playerDistSq = (playerPos.x - lotX) ** 2 + (playerPos.z - lotZ) ** 2;
    // Auto-leave if player leaves the lot area or enters a vehicle/menu
    if (joined && (!active || playerDistSq > 36 * 36)) {
      leave(playerPos, active ? notice : null, active ? 'Stepped out of the West Wood football circle.' : null);
    }

    const canPassToPlayer = joined && active && playerDistSq < 25 * 25;

    // Track current aim target when player is holding the ball
    if (joined && mode === 'held' && holder === -1) {
      aimTargetIdx = bestAimTarget(playerPos, playerYaw);
      playerHoldTime += dt;
    } else {
      aimTargetIdx = -1;
      playerHoldTime = 0;
    }

    // Update football state machine
    if (mode === 'held') {
      if (holder >= 0) {
        const h = members[holder];
        handWorldPos(h, _ballPos);
        football.group.position.copy(_ballPos);
        football.group.rotation.set(0.35, h.yaw, 0.25);

        holdTimer -= dt;
        if (holdTimer <= 0) {
          const nextTarget = chooseNextNpcTarget(holder, playerPos, canPassToPlayer);
          const toVec = nextTarget === -1
            ? new T.Vector3(playerPos.x, playerPos.y + 1.38, playerPos.z)
            : new T.Vector3(members[nextTarget].position.x, members[nextTarget].position.y + 1.42, members[nextTarget].position.z);
          launchPass(_ballPos, toVec, nextTarget, holder);
          throwCount++;
          if (nextTarget === -1) {
            notice?.(`${h.spec.name}: "${pickLine(h.spec.throwLines)}"`);
          }
        }
      } else if (holder === -1) {
        playerHandPos(playerPos, playerYaw, _ballPos);
        football.group.position.copy(_ballPos);
        football.group.rotation.set(0.25, Math.PI - playerYaw, 0.2);
      }
    } else if (mode === 'flight') {
      flightT += dt / flightDur;
      // Gently home onto player if they are running a route while ball is in the air!
      if (flightTarget === -1 && joined && active) {
        flightTo.x = T.MathUtils.lerp(flightTo.x, playerPos.x, Math.min(1, dt * 4.5));
        flightTo.z = T.MathUtils.lerp(flightTo.z, playerPos.z, Math.min(1, dt * 4.5));
        flightTo.y = playerPos.y + 1.38;
      }

      const u = Math.min(1, flightT);
      const uNext = Math.min(1, u + 0.03);
      const arc = 4 * flightArc * u * (1 - u);
      const arcNext = 4 * flightArc * uNext * (1 - uNext);

      _ballPos.lerpVectors(flightFrom, flightTo, u);
      _ballPos.y += arc;
      _ballNext.lerpVectors(flightFrom, flightTo, uNext);
      _ballNext.y += arcNext;

      football.group.position.copy(_ballPos);
      if (_ballNext.distanceToSquared(_ballPos) > 1e-6) {
        football.group.lookAt(_ballNext);
        flightSpin += dt * 19.0;
        football.group.rotateZ(flightSpin);
      }

      if (flightT >= 1) {
        mode = 'held';
        holder = flightTarget;
        if (holder === -1) {
          streak++;
          const fromName = lastThrower >= 0 ? members[lastThrower].spec.name : 'the crew';
          notice?.(`Caught ${fromName}'s pass! Aim at a friend & press X to throw (Streak ${streak})`);
        } else {
          const catcher = members[holder];
          catcher.catchTimer = 0.65;
          holdTimer = 1.15 + ((throwCount * 37) % 10) * 0.11;
          if (lastThrower === -1 && joined) {
            streak++;
            notice?.(`${catcher.spec.name}: "${pickLine(catcher.spec.catchLines)}" (Streak ${streak})`);
          }
        }
      }
    }

    // Animate all crew members & floating name badges
    const showBadges = camDistSq < 34 * 34;
    const badgeOpacity = showBadges ? T.MathUtils.clamp(1 - (Math.sqrt(camDistSq) - 24) / 10, 0, 1) : 0;

    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (m.throwTimer > 0) m.throwTimer = Math.max(0, m.throwTimer - dt);
      if (m.catchTimer > 0) m.catchTimer = Math.max(0, m.catchTimer - dt);

      // Subtle lively athletic footwork around each person's spot in the parking lot
      const swayX = Math.sin(runtime * 0.95 + m.wavePhase) * 0.52;
      const swayZ = Math.cos(runtime * 0.78 + m.wavePhase * 1.3) * 0.45;
      const tx = m.homeX + swayX;
      const tz = m.homeZ + swayZ;
      const moveStep = Math.hypot(tx - m.position.x, tz - m.position.z);
      m.position.x = tx;
      m.position.z = tz;
      m.position.y = world.ground(tx, tz) + 0.22;
      m.walkDist += moveStep;

      // Turn smoothly toward the football (or toward the player when they're holding it!)
      let lookX = _ballPos.x;
      let lookZ = _ballPos.z;
      if (mode === 'held' && holder === i) {
        if (canPassToPlayer && holdTimer < 0.75) {
          lookX = playerPos.x;
          lookZ = playerPos.z;
        } else {
          lookX = lotX;
          lookZ = lotZ;
        }
      }
      const targetYaw = Math.atan2(lookX - m.position.x, lookZ - m.position.z);
      m.yaw += angleDiff(m.yaw, targetYaw) * Math.min(1, dt * 6.5);
      m.avatar.model.rotation.y = m.yaw;

      // Base idle / step pose
      m.avatar.pose(m.walkDist, moveStep > 0.004, false, 0, 0, runtime + m.wavePhase);

      // Expressive football gestures!
      const isThrowing = m.throwTimer > 0;
      const isIncoming = mode === 'flight' && flightTarget === i;
      const isHolding = mode === 'held' && holder === i;
      const isTarget = aimTargetIdx === i;

      if (isThrowing) {
        // Overhead quarterback follow-through
        const p = 1 - m.throwTimer / 0.55;
        const swing = p < 0.35 ? T.MathUtils.lerp(-2.55, -0.45, p / 0.35) : T.MathUtils.lerp(-0.45, 0.15, (p - 0.35) / 0.65);
        m.avatar.gesture(-0.45, swing, -0.18, 0.24);
      } else if (isIncoming) {
        // Both hands raised ready to catch the spiral!
        const lift = -1.55 - Math.sin(runtime * 9 + i) * 0.12;
        m.avatar.gesture(lift, lift, -0.26, 0.26);
      } else if (m.catchTimer > 0) {
        // Celebratory catch tuck / fist pump
        m.avatar.gesture(-0.85, -1.15, -0.18, 0.22);
      } else if (isHolding) {
        // Quarterback wind-up when about to pass
        const wind = holdTimer < 0.45 ? T.MathUtils.lerp(-1.05, -2.55, 1 - holdTimer / 0.45) : -1.05;
        m.avatar.gesture(-0.55, wind, -0.14, 0.22);
      } else if (isTarget) {
        // Waving "I'm open!" when the player aims at them!
        const wave = -2.25 + Math.sin(runtime * 11 + i) * 0.28;
        m.avatar.gesture(-0.25, wave, -0.10, 0.34);
      }

      // Update floating name badge visibility & gold highlight
      m.badge.visible = showBadges;
      if (showBadges) {
        m.badgeMat.opacity = badgeOpacity;
        setBadgeHighlight(m, isHolding || isTarget || isIncoming);
      }

      // Sync shared GPU-instanced arm/hand/leg transforms from animated shoulder/hip pivots
      m.avatar.model.updateMatrixWorld(true);
      for (let s = 0; s < 2; s++) {
        if (m.shoulders[s]) {
          armInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
          handInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
        }
        if (m.hips[s]) {
          legInst.setMatrixAt(i * 2 + s, m.hips[s].matrixWorld);
        }
      }
    }
    armInst.instanceMatrix.needsUpdate = true;
    handInst.instanceMatrix.needsUpdate = true;
    legInst.instanceMatrix.needsUpdate = true;
  }

  function nearby(playerPos, rangeSq = 4.5 * 4.5) {
    let best = null;
    let bestD = rangeSq;
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      const dx = playerPos.x - m.position.x;
      const dz = playerPos.z - m.position.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  function status(playerPos) {
    const isNear = nearLot(playerPos, 24);
    const hasBall = joined && mode === 'held' && holder === -1;
    const targetName = hasBall && aimTargetIdx >= 0 ? members[aimTargetIdx].spec.name : null;
    return {
      near: isNear,
      joined,
      hasBall,
      targetName,
      streak,
    };
  }

  function dispose() {
    football.dispose();
    crewMat.dispose();
    limbMat.dispose();
    handGeo.dispose();
    for (const g of crewGeos) g.dispose();
    for (const m of members) {
      m.avatar.dispose();
      m.texNormal?.dispose();
      m.texActive?.dispose();
      m.badgeMat.dispose();
    }
    scene.remove(root);
  }

  return { update, toggleJoin, leave, throwFromPlayer, nearby, status, dispose };
}
