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
  return [arm ? { ...arm, width: 0 } : { x: 0, z: 1, width: 0 }];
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

export function buildTraffic(scene, world) {
  const stats = { stops: 0, signals: 0 };
  if (!world.traffic.length) return { update() {}, ruleFor() {}, green() { return true; }, stats };
  const nodes = roadIndex(world.roads), junctions = [...nodes.values()].filter(n => n.arms.length >= 3);
  const rules = new Map();
  const poles = [], arms = [], stopFaces = [], stopBacks = [], bodies = [], lights = [], lampRows = [], haloRows = [];
  for (const control of world.traffic) {
    stats[countName[control.kind]]++;
    const { x, z } = control, signal = control.kind === 'traffic_signals';
    const list = approaches(control, nodes);
    let junction = [x, z], junctionNode = null, near = 19;
    if (signal) for (const n of junctions) {
      const d = Math.hypot(n.point[0] - x, n.point[1] - z);
      if (d < near) { near = d; junction = n.point; junctionNode = n; }
    }
    for (const approach of list) {
      const { x: dx, z: dz, width } = approach;
      const shared = list.length > 2 || control.all;
      const rx = dz, rz = -dx;
      let crossWidth = 0;
      if (signal && shared && junctionNode) {
        for (const arm of junctionNode.arms) {
          if (Math.abs(arm.x * dx + arm.z * dz) < 0.55) crossWidth = Math.max(crossWidth, arm.width || 0);
        }
      }
      const offset = width ? width / 2 + (signal && shared ? 1.15 : .65) : 0;
      const back = shared ? (signal ? Math.max(crossWidth * 0.5 + 3.4, 7.2) : 2.05) : .15;
      const anchorX = x + dx * back, anchorZ = z + dz * back;
      const poleX = anchorX + rx * offset, poleZ = anchorZ + rz * offset;
      const g = world.ground(poleX, poleZ);
      const yaw = Math.atan2(dx, dz);
      const axis = Math.abs(dx) >= Math.abs(dz) ? 0 : 1;
      const phase = (Math.round(junction[0] * .4 + junction[1] * .6) % 38 + 38) % 38;
      const key = positionKey(x, z);
      if (!rules.has(key)) rules.set(key, []);
      rules.get(key).push({ x: dx, z: dz, axis, phase, kind: control.kind });
      if (!signal) {
        poles.push([poleX, g + 1.15, poleZ, yaw, .052, 2.3, .052]);
        stopFaces.push([poleX + dx * .056, g + 2.23, poleZ + dz * .056, yaw]);
        stopBacks.push([poleX + dx * .044, g + 2.23, poleZ + dz * .044, yaw + Math.PI]);
        continue;
      }
      const headY = g + 4.91, headOffset = offset ? offset * .37 : 0;
      const hx = anchorX + rx * headOffset, hz = anchorZ + rz * headOffset;
      poles.push([poleX, g + 2.83, poleZ, yaw, .10, 5.66, .10]);
      if (offset) arms.push([(poleX + hx) / 2, headY + .48, (poleZ + hz) / 2, yaw, offset - headOffset, .084, .084]);
      bodies.push([hx, headY, hz, yaw]);
      lights.push({ axis, phase });
      for (let i = 0; i < 3; i++) {
        const ly = headY + .235 - i * .235;
        lampRows.push([hx + dx * .132, ly, hz + dz * .132, yaw]);
        haloRows.push([hx + dx * .146, ly, hz + dz * .146, yaw]);
      }
    }
  }
  const metal = new T.MeshLambertMaterial({ color: '#7a8280' });
  instantiate(scene, 'Traffic sign and signal poles', new T.CylinderGeometry(1, 1, 1, 7), metal, poles);
  instantiate(scene, 'Traffic signal arms', new T.BoxGeometry(1, 1, 1), metal, arms);
  instantiate(scene, 'Mapped stop signs', new T.PlaneGeometry(.86, .86),
    new T.MeshBasicMaterial({ map: stopTexture(), transparent: true, alphaTest: .25 }), stopFaces);
  instantiate(scene, 'Stop sign back plates', new T.CircleGeometry(.457, 8, Math.PI / 8), metal, stopBacks);
  instantiate(scene, 'Traffic signal housings', new T.BoxGeometry(.36, .84, .238),
    new T.MeshLambertMaterial({ color: '#222628' }), bodies);
  const bulbs = instantiate(scene, 'Traffic signal lamps', new T.CircleGeometry(.094, 12), new T.MeshBasicMaterial(), lampRows);
  const haloMaterial = new T.MeshBasicMaterial({
    map: haloTexture(),
    transparent: true,
    opacity: .68,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const halos = instantiate(scene, 'Traffic signal halos', new T.PlaneGeometry(.46, .46), haloMaterial, haloRows);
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
      const state = t < 15 ? 2 : t < 18 ? 1 : 0;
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
  function green(rule, seconds) { return (seconds + rule.phase + rule.axis * 19) % 38 < 15; }
  return { update, ruleFor, green, stats };
}
