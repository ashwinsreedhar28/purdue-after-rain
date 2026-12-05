import * as T from 'three';

const street = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service', 'living_street', 'trunk', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link']);
const positionKey = (x, z) => x + ',' + z;
const countName = { stop: 'stops', traffic_signals: 'signals' };

function roadIndex(roads) {
  const nodes = new Map();
  function connect(a, b, width, edge) {
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < .05) return;
    const key = positionKey(...a);
    let node = nodes.get(key);
    if (!node) { node = { point: a, arms: [] }; nodes.set(key, node); }
    node.arms.push({ x: dx / length, z: dz / length, width, edge });
  }
  for (const [type, , width, points] of roads) {
    if (!street.has(type)) continue;
    for (let i = 1; i < points.length; i++) {
      connect(points[i - 1], points[i], width, 'next');
      connect(points[i], points[i - 1], width, 'previous');
    }
  }
  return nodes;
}

function approaches(control, nodes) {
  const direct = nodes.get(positionKey(control.x, control.z));
  if (direct) {
    const direction = control.direction;
    const required = direction === 'forward' ? 'previous' : direction === 'backward' ? 'next' : null;
    const requested = required ? direct.arms.filter(arm => arm.edge === required) : direct.arms;
    const selected = [];
    for (const arm of requested.length ? requested : direct.arms) {
      if (!selected.some(p => p.x * arm.x + p.z * arm.z > .94)) selected.push(arm);
    }
    if (control.kind === 'stop' && !control.all) return selected.slice(0, 1);
    return selected;
  }
  // Standalone mapped signs do not always sit on the roadway centerline.
  let nearby = null, distance = 28;
  for (const n of nodes.values()) {
    const d = Math.hypot(n.point[0] - control.x, n.point[1] - control.z);
    if (d < distance) { nearby = n; distance = d; }
  }
  const arm = nearby?.arms[0];
  return [arm ? { ...arm, width: arm.width || 6.4 } : { x: 0, z: 1, width: 6.4 }];
}

function stopTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 192;
  const p = c.getContext('2d');
  function shape(radius) {
    p.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) * Math.PI / 4;
      const x = 96 + Math.cos(a) * radius, y = 96 + Math.sin(a) * radius;
      i ? p.lineTo(x, y) : p.moveTo(x, y);
    }
    p.closePath();
  }
  shape(102); p.fillStyle = '#f4eee9'; p.fill();
  shape(94); p.fillStyle = '#bd292d'; p.fill();
  p.font = '800 60px Arial, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = '#fff9f2';
  p.fillText('STOP', 96, 97, 159);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

function haloTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const p = c.getContext('2d');
  const g = p.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(.36, 'rgba(255,255,255,0.52)');
  g.addColorStop(.72, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  p.fillStyle = g;
  p.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function instantiate(scene, name, geometry, material, rows) {
  const instances = new T.InstancedMesh(geometry, material, rows.length);
  instances.name = name;
  const obj = new T.Object3D();
  rows.forEach(([x, y, z, angle, sx = 1, sy = 1, sz = 1], i) => {
    obj.position.set(x, y, z); obj.rotation.y = angle; obj.scale.set(sx, sy, sz);
    obj.updateMatrix(); instances.setMatrixAt(i, obj.matrix);
  });
  scene.add(instances);
  return instances;
}

function backplateTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const p = c.getContext('2d');
  // Authentic Indiana / West Lafayette black signal backplate with high-visibility yellow retroreflective border
  p.fillStyle = '#e2be34';
  p.fillRect(0, 0, 128, 256);
  p.fillStyle = '#1b1f23';
  p.fillRect(10, 10, 108, 236);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function buildStreetGrid(roads) {
  const grid = new Map();
  for (const [type, , width, points] of roads) {
    if (!street.has(type)) continue;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
      if (l2 < 1e-4) continue;
      const seg = { ax: a[0], az: a[1], dx, dz, l2, hw: (width || 0) * 0.5 };
      const minX = Math.floor((Math.min(a[0], b[0]) - width) / 32);
      const maxX = Math.floor((Math.max(a[0], b[0]) + width) / 32);
      const minZ = Math.floor((Math.min(a[1], b[1]) - width) / 32);
      const maxZ = Math.floor((Math.max(a[1], b[1]) + width) / 32);
      for (let cx = minX; cx <= maxX; cx++) {
        for (let cz = minZ; cz <= maxZ; cz++) {
          const key = cx + ',' + cz;
          let bucket = grid.get(key);
          if (!bucket) { bucket = []; grid.set(key, bucket); }
          bucket.push(seg);
        }
      }
    }
  }
  return function roadClearance(px, pz) {
    const cx = Math.floor(px / 32), cz = Math.floor(pz / 32);
    let best = Infinity;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = grid.get((cx + dx) + ',' + (cz + dz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          const t = Math.max(0, Math.min(1, ((px - s.ax) * s.dx + (pz - s.az) * s.dz) / s.l2));
          const clear = Math.hypot(px - (s.ax + s.dx * t), pz - (s.az + s.dz * t)) - s.hw;
          if (clear < best) best = clear;
        }
      }
    }
    return best;
  };
}

export function buildTraffic(scene, world) {
  const stats = { stops: 0, signals: 0 };
  if (!world.traffic.length) return { update() {}, ruleFor() {}, green() { return true; }, stats };
  const nodes = roadIndex(world.roads), junctions = [...nodes.values()].filter(n => n.arms.length >= 3);
  const roadClearance = buildStreetGrid(world.roads);
  const rules = new Map();
  const poles = [], bases = [], arms = [], stopFaces = [], stopBacks = [], bodies = [], backplates = [], lights = [], lampRows = [], haloRows = [];

  // 1. Pre-cluster nearby traffic_signals controls (<= 36m apart, e.g. divided highways like
  //    Northwestern & Stadium, River Rd & State St, Northwestern & Fowler, University & 3rd)
  //    so all carriageways of the same intersection share ONE synchronized phase and primary axis!
  const signalIndices = [];
  for (let i = 0; i < world.traffic.length; i++) {
    if (world.traffic[i].kind === 'traffic_signals') signalIndices.push(i);
  }
  const clusterOf = new Map();
  const visited = new Set();
  for (const startIdx of signalIndices) {
    if (visited.has(startIdx)) continue;
    const queue = [startIdx];
    const members = [];
    visited.add(startIdx);
    while (queue.length) {
      const idx = queue.pop();
      members.push(idx);
      const a = world.traffic[idx];
      for (const otherIdx of signalIndices) {
        if (visited.has(otherIdx)) continue;
        const b = world.traffic[otherIdx];
        if (Math.hypot(a.x - b.x, a.z - b.z) <= 36) {
          visited.add(otherIdx);
          queue.push(otherIdx);
        }
      }
    }
    let sx = 0, sz = 0;
    const allArms = [];
    for (const idx of members) {
      const c = world.traffic[idx];
      sx += c.x; sz += c.z;
      for (const a of approaches(c, nodes)) allArms.push(a);
    }
    const cx = sx / members.length, cz = sz / members.length;
    const phase = (Math.round(cx * .4 + cz * .6) % 38 + 38) % 38;
    // Choose the true through-street centerline (widest opposing pair) so curved/diagonal arterials
    // like Northwestern Ave and North River Rd NEVER split opposite directions across axis 0 vs 1!
    let refX = 1, refZ = 0, bestPairScore = -1;
    for (let i = 0; i < allArms.length; i++) {
      for (let j = i + 1; j < allArms.length; j++) {
        const dot = allArms[i].x * allArms[j].x + allArms[i].z * allArms[j].z;
        if (dot > -0.65) continue;
        const score = Math.pow(-dot, 12) * (1 + 0.04 * ((allArms[i].width || 6) + (allArms[j].width || 6)));
        if (score > bestPairScore) {
          bestPairScore = score;
          const ax = allArms[i].x - allArms[j].x, az = allArms[i].z - allArms[j].z;
          const al = Math.hypot(ax, az) || 1;
          refX = ax / al; refZ = az / al;
        }
      }
    }
    if (bestPairScore < 0 && allArms.length) {
      let maxW = -1;
      for (const a of allArms) {
        if ((a.width || 0) > maxW) { maxW = a.width || 0; refX = a.x; refZ = a.z; }
      }
    }
    const cluster = { members, cx, cz, phase, refX, refZ };
    for (const idx of members) clusterOf.set(idx, cluster);
  }

  // Track placed visual poles so overlapping/clustered poles share a single corner pole or stay well separated
  const placedSignalPoles = [];
  const placedStopPoles = [];

  for (let ci = 0; ci < world.traffic.length; ci++) {
    const control = world.traffic[ci];
    stats[countName[control.kind]]++;
    const { x, z } = control, signal = control.kind === 'traffic_signals';
    const list = approaches(control, nodes);
    const cluster = signal ? clusterOf.get(ci) : null;

    // Resolve nearest junction node for BOTH signals AND stop signs so stop signs get true crossWidth!
    let junction = [x, z], junctionNode = null, near = 19;
    for (const n of junctions) {
      const d = Math.hypot(n.point[0] - x, n.point[1] - z);
      if (d < near) { near = d; junction = n.point; junctionNode = n; }
    }

    for (const approach of list) {
      const { x: dx, z: dz, width } = approach;
      const shared = list.length > 2 || control.all;
      const rx = dz, rz = -dx;
      let crossWidth = 0, oppWidth = width || 0;
      if (junctionNode) {
        for (const arm of junctionNode.arms) {
          const dot = arm.x * dx + arm.z * dz;
          if (Math.abs(dot) < 0.55) crossWidth = Math.max(crossWidth, arm.width || 0);
          else if (dot < -0.7) oppWidth = Math.max(oppWidth, arm.width || 0);
        }
      }
      const laneW = Math.max(width || 0, oppWidth || 0);
      let offset = laneW ? laneW / 2 + (signal ? 1.25 : .95) : 3.9;
      let back;
      if (!signal) {
        back = shared ? Math.max(crossWidth * 0.5 + 2.2, 4.0) : 1.2;
      } else if (shared) {
        // Authentic US MUTCD far-right corner placement across the intersection
        back = -Math.max(crossWidth * 0.5 + 3.6, 7.2);
      } else if (list.length === 2 && near >= 16) {
        // Mid-block pedestrian/bike crossing signal (e.g. 3rd St Mall & Russell St):
        // place on the far side of the crosswalk, clear of zebra stripes & curb cuts!
        back = -4.5;
      } else {
        // 1-arm OSM stop-line signal mapped ahead of an intersection
        back = .55;
      }

      // Synchronized cluster phase & consistent diagonal-safe axis (exact 45° split from main arterial)
      const axis = cluster
        ? (Math.abs(dx * cluster.refX + dz * cluster.refZ) >= Math.SQRT1_2 ? 0 : 1)
        : (Math.abs(dx) >= Math.abs(dz) ? 0 : 1);
      const phase = cluster ? cluster.phase : ((Math.round(junction[0] * .4 + junction[1] * .6) % 38 + 38) % 38);
      const stopBack = !signal
        ? (shared ? Math.max(crossWidth * 0.5 + 3.4, 5.2) : 3.2)
        : shared
          ? Math.max(crossWidth * 0.5 + 4.8, 8.2)
          : (list.length === 2 && near >= 16 ? 5.4 : 2.8);
      const key = positionKey(x, z);
      if (!rules.has(key)) rules.set(key, []);
      rules.get(key).push({ x: dx, z: dz, axis, phase, kind: control.kind, stopBack });

      // Skip redundant visual signal heads on short interior median links between divided-road nodes in the same cluster
      if (signal && cluster && cluster.members.length > 1) {
        let isInteriorLink = false;
        for (const otherIdx of cluster.members) {
          if (otherIdx === ci) continue;
          const oc = world.traffic[otherIdx];
          const ox = oc.x - x, oz = oc.z - z;
          const od = Math.hypot(ox, oz);
          // If approach comes directly from another signal node < 22m away along the exact same direction,
          // it's the short median bridge between divided carriageways (don't clutter the median with extra poles!)
          if (od > 2 && od < 22 && (ox * dx + oz * dz) / od > 0.86) {
            isInteriorLink = true;
            break;
          }
        }
        if (isInteriorLink) continue;
      }

      // Resolve pole position cleanly off ALL asphalt roadways & out of buildings (for BOTH signals AND stop signs!)
      const signBack = back < 0 ? -1 : 1;
      const backCandidates = signal
        ? [
            back,
            back + signBack * 1.8,
            back + signBack * 3.6,
            back + signBack * 5.4,
            back + signBack * 7.2,
            back - signBack * 1.6,
            -back,
            -back - signBack * 2.0,
            -back - signBack * 4.0,
          ]
        : [
            back,
            back + 1.4,
            back + 2.8,
            back + 4.4,
            back + 6.0,
            Math.max(0.4, back - 1.2),
            -back,
          ];
      const offSteps = signal
        ? [0, 0.85, 1.7, 2.55, 3.5, 4.6, 5.8, 7.2]
        : [0, 0.7, 1.5, 2.4, 3.4, 4.6];
      const minClear = signal ? 0.65 : 0.45;
      let bestBack = back, bestOffset = offset, bestScore = -Infinity;
      let resolved = false;
      resolvePole:
      for (const candBack of backCandidates) {
        for (const dof of offSteps) {
          const candOff = offset + dof;
          const px = x + dx * candBack + rx * candOff;
          const pz = z + dz * candBack + rz * candOff;
          const clear = roadClearance(px, pz);
          const gCand = world.ground(px, pz);
          const hitB = world.buildingAt ? Boolean(world.buildingAt(px, pz, gCand + 1.5)) : false;
          if (clear >= minClear && !hitB) {
            bestBack = candBack; bestOffset = candOff;
            resolved = true;
            break resolvePole;
          }
          const score = (hitB ? -80 : 0) + clear - dof * 0.08 - (candBack * back < 0 ? 0.35 : 0);
          if (score > bestScore) { bestScore = score; bestBack = candBack; bestOffset = candOff; }
        }
      }
      // Radial curb fallback if tight divided/island corner still landed near asphalt
      let poleX = x + dx * bestBack + rx * bestOffset;
      let poleZ = z + dz * bestBack + rz * bestOffset;
      if (!resolved && roadClearance(poleX, poleZ) < minClear) {
        let bestRadScore = -Infinity;
        for (const rad of [2.5, 4.5, 7.0, 10.0, 13.5, 17.0]) {
          for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            const px = poleX + Math.cos(ang) * rad;
            const pz = poleZ + Math.sin(ang) * rad;
            const clear = roadClearance(px, pz);
            const gCand = world.ground(px, pz);
            const hitB = world.buildingAt ? Boolean(world.buildingAt(px, pz, gCand + 1.5)) : false;
            const sc = (hitB ? -80 : 0) + Math.min(clear, 1.8) - rad * 0.14;
            if (sc > bestRadScore && clear >= minClear && !hitB) {
              bestRadScore = sc;
              poleX = px; poleZ = pz;
              resolved = true;
            }
          }
          if (resolved) break;
        }
      }

      const anchorX = x + dx * bestBack, anchorZ = z + dz * bestBack;
      const yaw = Math.atan2(dx, dz);

      if (!signal) {
        // Deduplicate stop signs placed within 2.6m of an existing stop sign
        if (placedStopPoles.some(p => Math.hypot(p.x - poleX, p.z - poleZ) < 2.6)) continue;
        placedStopPoles.push({ x: poleX, z: poleZ });
        const g = world.ground(poleX, poleZ);
        poles.push([poleX, g + 1.15, poleZ, yaw, .052, 2.3, .052]);
        stopFaces.push([poleX + dx * .056, g + 2.23, poleZ + dz * .056, yaw]);
        stopBacks.push([poleX + dx * .044, g + 2.23, poleZ + dz * .044, yaw + Math.PI]);
        continue;
      }

      // Check for an existing nearby signal pole (< 3.8m):
      // - If facing the same direction (dot > 0.85), skip redundant duplicate signal assembly completely!
      // - If perpendicular/different direction on the same corner, SHARE the existing corner vertical pole
      //   (just like real West Lafayette dual mast-arm corner poles — zero overlapping duplicate poles!)
      let sharedPole = null;
      let isDuplicateDir = false;
      for (const p of placedSignalPoles) {
        const d = Math.hypot(p.x - poleX, p.z - poleZ);
        if (d < 3.8) {
          if (p.dx * dx + p.dz * dz > 0.82) { isDuplicateDir = true; break; }
          if (!sharedPole) sharedPole = p;
        }
      }
      if (isDuplicateDir) continue;
      if (sharedPole) {
        poleX = sharedPole.x;
        poleZ = sharedPole.z;
      } else {
        placedSignalPoles.push({ x: poleX, z: poleZ, dx, dz });
      }

      const g = world.ground(poleX, poleZ);

      // Purdue / West Lafayette mast-arm traffic signal assembly (clean height, zero gap, dual heads on wide streets)
      const poleH = 6.20;
      const armY = g + 5.76;
      const headY = g + 5.26; // housing height 0.90 -> top at 5.71, meeting mast arm cleanly
      const dual = (width || laneW) >= 7.5 && bestOffset > 3.2;
      const headOffsets = dual
        ? [Math.max(0.55, (width || laneW) * 0.14), Math.min(bestOffset - 1.35, (width || laneW) * 0.42)]
        : [bestOffset ? Math.max(0.45, bestOffset * 0.34) : 0];
      const tipOffset = Math.min(...headOffsets) - 0.35;
      const tipX = anchorX + rx * tipOffset;
      const tipZ = anchorZ + rz * tipOffset;
      const armDx = tipX - poleX;
      const armDz = tipZ - poleZ;
      const armLen = Math.hypot(armDx, armDz);
      // Cap absurdly long mast arms if radial fallback had to step far from a wide split interchange
      const maxArm = 13.5;
      const clampedLen = Math.min(armLen, maxArm);

      if (!sharedPole) {
        poles.push([poleX, g + poleH * 0.5, poleZ, yaw, .115, poleH, .115]);
        bases.push([poleX, g + 0.16, poleZ, yaw, .24, 0.32, .24]);
      }
      if (clampedLen > 0.35) {
        const u = clampedLen / armLen;
        const endX = poleX + armDx * u;
        const endZ = poleZ + armDz * u;
        // BoxGeometry(armSpan, 0.13, 0.13) aligns along local +X -> rotateY(angle) maps +X to (cos, -sin)
        const armAngle = Math.atan2(-armDz, armDx);
        arms.push([(poleX + endX) * 0.5, armY, (poleZ + endZ) * 0.5, armAngle, clampedLen, .13, .13]);
        // Mount signal heads directly along the actual mast arm so zero heads ever float off the arm!
        const headFracs = dual && clampedLen >= 4.2 ? [0.56, 0.90] : [0.86];
        for (const f of headFracs) {
          const hx = poleX + armDx * u * f;
          const hz = poleZ + armDz * u * f;
          bodies.push([hx, headY, hz, yaw]);
          backplates.push([hx - dx * .09, headY, hz - dz * .09, yaw]);
          lights.push({ axis, phase });
          for (let i = 0; i < 3; i++) {
            const ly = headY + .25 - i * .25;
            lampRows.push([hx + dx * .136, ly, hz + dz * .136, yaw]);
            haloRows.push([hx + dx * .152, ly, hz + dz * .152, yaw]);
          }
        }
      } else {
        // Post-mounted compact signal head directly on pole
        const hx = poleX + dx * 0.22, hz = poleZ + dz * 0.22;
        bodies.push([hx, headY, hz, yaw]);
        backplates.push([hx - dx * .09, headY, hz - dz * .09, yaw]);
        lights.push({ axis, phase });
        for (let i = 0; i < 3; i++) {
          const ly = headY + .25 - i * .25;
          lampRows.push([hx + dx * .136, ly, hz + dz * .136, yaw]);
          haloRows.push([hx + dx * .152, ly, hz + dz * .152, yaw]);
        }
      }
    }
  }
  const metal = new T.MeshLambertMaterial({ color: '#545c62' });
  const darkMetal = new T.MeshLambertMaterial({ color: '#2b3035' });
  instantiate(scene, 'Traffic sign and signal poles', new T.CylinderGeometry(1, 1, 1, 7), metal, poles);
  instantiate(scene, 'Traffic signal bases', new T.CylinderGeometry(1, 1.15, 1, 8), darkMetal, bases);
  instantiate(scene, 'Traffic signal arms', new T.BoxGeometry(1, 1, 1), metal, arms);
  instantiate(scene, 'Mapped stop signs', new T.PlaneGeometry(.86, .86),
    new T.MeshBasicMaterial({ map: stopTexture(), transparent: true, alphaTest: .25 }), stopFaces);
  instantiate(scene, 'Stop sign back plates', new T.CircleGeometry(.457, 8, Math.PI / 8), metal, stopBacks);
  instantiate(scene, 'Traffic signal housings', new T.BoxGeometry(.38, .90, .25),
    new T.MeshLambertMaterial({ color: '#1e2226' }), bodies);
  instantiate(scene, 'Traffic signal backplates', new T.PlaneGeometry(.54, 1.06),
    new T.MeshBasicMaterial({ map: backplateTexture() }), backplates);
  const backplateRears = backplates.map(([bx, by, bz, yaw]) => [bx - Math.sin(yaw) * .014, by, bz - Math.cos(yaw) * .014, yaw + Math.PI]);
  instantiate(scene, 'Traffic signal backplate backs', new T.PlaneGeometry(.54, 1.06),
    darkMetal, backplateRears);
  const bulbs = instantiate(scene, 'Traffic signal lamps', new T.CircleGeometry(.102, 12), new T.MeshBasicMaterial(), lampRows);
  const haloMaterial = new T.MeshBasicMaterial({
    map: haloTexture(),
    transparent: true,
    opacity: .68,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const halos = instantiate(scene, 'Traffic signal halos', new T.PlaneGeometry(.48, .48), haloMaterial, haloRows);
  const lit = ['#ff564a', '#ffd048', '#56ff9b'].map(s => new T.Color(s));
  const haloLit = ['#ff4238', '#ffb830', '#3cf088'].map(s => new T.Color(s));
  const unlit = ['#3a1816', '#3d2e17', '#172e21'].map(s => new T.Color(s));
  const haloOff = new T.Color('#000000');

  let next = 0;
  function update(seconds, evening = .5) {
    haloMaterial.opacity = .36 + T.MathUtils.clamp(evening, 0, 1) * .54;
    if (seconds < next) return;
    next = seconds + .38;
    for (let i = 0; i < lights.length; i++) {
      const { axis, phase } = lights[i];
      const t = (seconds + phase + axis * 19) % 38;
      const state = t < 14 ? 2 : t < 16.5 ? 1 : 0;
      const base = i * 3;
      for (let j = 0; j < 3; j++) {
        const on = j === state;
        bulbs.setColorAt(base + j, on ? lit[j] : unlit[j]);
        halos.setColorAt(base + j, on ? haloLit[j] : haloOff);
      }
    }
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    if (halos.instanceColor) halos.instanceColor.needsUpdate = true;
  }
  update(0);
  function ruleFor(x, z, dx, dz) {
    return rules.get(positionKey(x, z))?.find(rule => rule.x * dx + rule.z * dz < -.66);
  }
  function green(rule, seconds) { return (seconds + rule.phase + rule.axis * 19) % 38 < 14; }
  return { update, ruleFor, green, stats };
}
