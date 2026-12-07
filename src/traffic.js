import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const street = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service', 'living_street', 'trunk', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link']);
const positionKey = (x, z) => x + ',' + z;
const countName = { stop: 'stops', traffic_signals: 'signals' };
const isCoreCampus = (x, z) => x >= -1380 && x <= 680 && z >= -550 && z <= 780;

const STREET_BLADES = [
  { label: 'MITCH DANIELS BLVD', re: /mitch daniels/i },
  { label: 'N GRANT ST', re: /grant street/i },
  { label: 'W STADIUM AVE', re: /stadium avenue/i },
  { label: 'NORTHWESTERN AVE', re: /northwestern/i },
  { label: '3RD ST', re: /3rd street/i },
  { label: 'N RUSSELL ST', re: /russell street/i },
  { label: 'N UNIVERSITY ST', re: /university street/i },
  { label: 'MARTIN JISCHKE DR', re: /jischke/i },
];

const RRFB_CROSSINGS = [
  { label: 'W Stadium Ave @ Cary Quad', x: -336, z: -312 },
  { label: 'W Stadium Ave @ Ford Dining', x: -496, z: -315 },
  { label: 'Mitch Daniels Blvd @ Lilly Hall', x: -328, z: 492 },
  { label: 'Mitch Daniels Blvd @ PMU', x: 216, z: 508 },
  { label: 'N Russell St @ Honors College', x: -453, z: 240 },
  { label: 'N Martin Jischke Dr @ 3rd St Mall', x: -697, z: 142 },
];

function matchStreetBlade(name) {
  if (!name) return -1;
  for (let i = 0; i < STREET_BLADES.length; i++) {
    if (STREET_BLADES[i].re.test(name)) return i;
  }
  return -1;
}

function roadIndex(roads) {
  const nodes = new Map();
  function connect(a, b, width, edge, name) {
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < .05) return;
    const key = positionKey(...a);
    let node = nodes.get(key);
    if (!node) { node = { point: a, arms: [] }; nodes.set(key, node); }
    node.arms.push({ x: dx / length, z: dz / length, width, edge, name: name || '' });
  }
  for (const [type, name, width, points] of roads) {
    if (!street.has(type)) continue;
    for (let i = 1; i < points.length; i++) {
      connect(points[i - 1], points[i], width, 'next', name);
      connect(points[i], points[i - 1], width, 'previous', name);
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
  if (!rows.length) return null;
  const instances = new T.InstancedMesh(geometry, material, rows.length);
  instances.name = name;
  const obj = new T.Object3D();
  const hasColors = rows.some(r => r[7] != null);
  const fallbackColor = hasColors ? new T.Color(0xffffff) : null;
  rows.forEach(([x, y, z, angle, sx = 1, sy = 1, sz = 1, color], i) => {
    obj.position.set(x, y, z); obj.rotation.y = angle; obj.scale.set(sx, sy, sz);
    obj.updateMatrix(); instances.setMatrixAt(i, obj.matrix);
    if (hasColors) instances.setColorAt(i, color || fallbackColor);
  });
  instances.instanceMatrix.needsUpdate = true;
  if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
  instances.computeBoundingSphere();
  scene.add(instances);
  return instances;
}

function signalHousingGeometry() {
  const parts = [new T.BoxGeometry(.38, .90, .25)];
  // Crisp dark visor hoods projecting over each of the 3 lens bays (+0 extra draw calls)
  for (let i = 0; i < 3; i++) {
    const ly = .25 - i * .25;
    const brow = new T.BoxGeometry(.25, .032, .17);
    brow.rotateX(.08);
    brow.translate(0, ly + .118, .203);
    parts.push(brow);
  }
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return merged;
}

function pedWalkTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const p = c.getContext('2d');
  p.fillStyle = '#0c0f13';
  p.fillRect(0, 0, 64, 64);
  p.fillStyle = '#ffffff';
  p.strokeStyle = '#ffffff';
  p.lineCap = 'round';
  p.lineJoin = 'round';
  // Head
  p.beginPath(); p.arc(34, 13, 5.2, 0, Math.PI * 2); p.fill();
  // Leaning torso
  p.lineWidth = 7.5;
  p.beginPath(); p.moveTo(33, 22); p.lineTo(30, 38); p.stroke();
  // Striding legs
  p.lineWidth = 5.5;
  p.beginPath(); p.moveTo(30, 37); p.lineTo(20, 56); p.stroke();
  p.beginPath(); p.moveTo(31, 37); p.lineTo(41, 46); p.lineTo(44, 56); p.stroke();
  // Swinging arms
  p.lineWidth = 4.6;
  p.beginPath(); p.moveTo(33, 25); p.lineTo(22, 34); p.stroke();
  p.beginPath(); p.moveTo(33, 25); p.lineTo(44, 33); p.stroke();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  return map;
}

function pedHandTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const p = c.getContext('2d');
  p.fillStyle = '#0c0f13';
  p.fillRect(0, 0, 64, 64);
  p.fillStyle = '#ffffff';
  p.strokeStyle = '#ffffff';
  p.lineCap = 'round';
  // Open raised palm
  p.beginPath();
  p.roundRect(21, 29, 23, 22, 6);
  p.fill();
  // Four upright fingers
  const fingers = [[23.5, 13, 23.5, 31], [29.5, 9.5, 29.5, 30], [35.5, 10.5, 35.5, 30], [41.5, 15, 41.5, 31]];
  p.lineWidth = 4.5;
  for (const [x1, y1, x2, y2] of fingers) {
    p.beginPath(); p.moveTo(x1, y1); p.lineTo(x2, y2); p.stroke();
  }
  // Thumb
  p.lineWidth = 4.8;
  p.beginPath(); p.moveTo(22, 42); p.lineTo(14, 31); p.stroke();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  return map;
}

function streetBladeTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const p = c.getContext('2d');
  p.fillStyle = '#15613b';
  p.fillRect(0, 0, 512, 256);
  const cellW = 256, cellH = 64;
  for (let i = 0; i < STREET_BLADES.length; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    const x0 = col * cellW, y0 = row * cellH;
    p.fillStyle = '#15613b';
    p.fillRect(x0, y0, cellW, cellH);
    p.strokeStyle = '#f2f7f3';
    p.lineWidth = 3;
    p.beginPath();
    p.roundRect(x0 + 4.5, y0 + 4.5, cellW - 9, cellH - 9, 5);
    p.stroke();
    p.fillStyle = '#ffffff';
    p.font = '700 22px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillText(STREET_BLADES[i].label, x0 + cellW * 0.5, y0 + cellH * 0.52, cellW - 22);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function rrfbSignTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const p = c.getContext('2d');
  p.clearRect(0, 0, 96, 96);
  // MUTCD W11-2 fluorescent yellow-green pedestrian crossing diamond
  function diamond(r) {
    p.beginPath();
    p.moveTo(48, 48 - r);
    p.lineTo(48 + r, 48);
    p.lineTo(48, 48 + r);
    p.lineTo(48 - r, 48);
    p.closePath();
  }
  diamond(45); p.fillStyle = '#d7e824'; p.fill();
  diamond(40); p.strokeStyle = '#16181a'; p.lineWidth = 3.2; p.stroke();
  // Walking pedestrian icon in bold black
  p.fillStyle = '#16181a';
  p.strokeStyle = '#16181a';
  p.lineCap = 'round';
  p.beginPath(); p.arc(50, 29, 4.4, 0, Math.PI * 2); p.fill();
  p.lineWidth = 6.2;
  p.beginPath(); p.moveTo(49, 36); p.lineTo(47, 50); p.stroke();
  p.lineWidth = 4.6;
  p.beginPath(); p.moveTo(47, 49); p.lineTo(39, 65); p.stroke();
  p.beginPath(); p.moveTo(48, 49); p.lineTo(56, 56); p.lineTo(58, 65); p.stroke();
  p.lineWidth = 3.8;
  p.beginPath(); p.moveTo(49, 39); p.lineTo(39, 46); p.stroke();
  p.beginPath(); p.moveTo(49, 39); p.lineTo(58, 45); p.stroke();
  // Subtle crosswalk dashes beneath feet
  p.lineWidth = 2.6;
  p.beginPath(); p.moveTo(35, 68); p.lineTo(61, 68); p.stroke();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  return map;
}

function buildStreetBladeGeometry(blades) {
  if (!blades.length) return null;
  const quadCount = blades.length * 2;
  const pos = new Float32Array(quadCount * 4 * 3);
  const norm = new Float32Array(quadCount * 4 * 3);
  const uv = new Float32Array(quadCount * 4 * 2);
  const idx = new Uint16Array(quadCount * 6);
  let vp = 0, vn = 0, vu = 0, vi = 0, baseVert = 0;

  function emitQuad(cx, cy, cz, nx, nz, halfW, halfH, u0, u1, v0, v1) {
    // Screen-right for viewer facing outward normal (nx, 0, nz): (nz, 0, -nx)
    const rx = nz, rz = -nx;
    const x0 = cx - rx * halfW, z0 = cz - rz * halfW;
    const x1 = cx + rx * halfW, z1 = cz + rz * halfW;
    const y0 = cy - halfH, y1 = cy + halfH;
    // BL, BR, TR, TL (CCW outward winding)
    pos[vp++] = x0; pos[vp++] = y0; pos[vp++] = z0;
    pos[vp++] = x1; pos[vp++] = y0; pos[vp++] = z1;
    pos[vp++] = x1; pos[vp++] = y1; pos[vp++] = z1;
    pos[vp++] = x0; pos[vp++] = y1; pos[vp++] = z0;
    for (let k = 0; k < 4; k++) {
      norm[vn++] = nx; norm[vn++] = 0; norm[vn++] = nz;
    }
    uv[vu++] = u0; uv[vu++] = v0;
    uv[vu++] = u1; uv[vu++] = v0;
    uv[vu++] = u1; uv[vu++] = v1;
    uv[vu++] = u0; uv[vu++] = v1;
    idx[vi++] = baseVert; idx[vi++] = baseVert + 1; idx[vi++] = baseVert + 2;
    idx[vi++] = baseVert; idx[vi++] = baseVert + 2; idx[vi++] = baseVert + 3;
    baseVert += 4;
  }

  for (const b of blades) {
    const col = b.bladeIdx % 2, row = Math.floor(b.bladeIdx / 2);
    const u0 = col * 0.5 + 0.004, u1 = (col + 1) * 0.5 - 0.004;
    const v1 = 1 - row * 0.25 - 0.008, v0 = 1 - (row + 1) * 0.25 + 0.008;
    const halfW = b.width * 0.5, halfH = b.height * 0.5;
    // Front face & back face slightly offset from mast arm tube
    emitQuad(b.x + b.nx * .072, b.y, b.z + b.nz * .072, b.nx, b.nz, halfW, halfH, u0, u1, v0, v1);
    emitQuad(b.x - b.nx * .072, b.y, b.z - b.nz * .072, -b.nx, -b.nz, halfW, halfH, u0, u1, v0, v1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(norm, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}

function findNearestStreet(roads, tx, tz, maxDist = 35) {
  let best = null, bestD = maxDist;
  for (const [type, name, width, pts] of roads) {
    if (!street.has(type)) continue;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
      if (l2 < 1e-4) continue;
      const u = Math.max(0, Math.min(1, ((tx - a[0]) * dx + (tz - a[1]) * dz) / l2));
      const cx = a[0] + dx * u, cz = a[1] + dz * u;
      const d = Math.hypot(tx - cx, tz - cz);
      if (d < bestD) {
        const len = Math.sqrt(l2);
        bestD = d;
        best = { cx, cz, tx: dx / len, tz: dz / len, width: width || 8, name: name || '' };
      }
    }
  }
  return best;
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
  const pedWalkRows = [], pedHandRows = [], pedSignals = [], placedPedHeads = [];
  const streetBlades = [], rrfbSignRows = [], rrfbLedRows = [], rrfbLeds = [];

  const CAMPUS_POLE_COLOR = new T.Color('#1e2228'); // matte-black powder-coated campus poles & mast arms
  const CAMPUS_BASE_COLOR = new T.Color('#16191e');
  const OFF_CAMPUS_POLE_COLOR = new T.Color('#8e949b'); // galvanized steel off-campus
  const OFF_CAMPUS_BASE_COLOR = new T.Color('#6c727a');
  const STOP_POLE_COLOR = new T.Color('#8e949b');
  const PED_BOX_COLOR = new T.Color('#1a1e23');
  const PUSH_PLATE_COLOR = new T.Color('#e8c32e');
  const PUSH_BTN_COLOR = new T.Color('#cfd5dc');

  // Collect 3rd Street Mall pedestrian corridor points so mid-block 3rd St Mall crossings resolve the "3RD ST" blade
  const thirdStMallPts = [];
  for (const [type, name, , pts] of world.roads) {
    if (type === 'pedestrian' && /3rd street/i.test(name || '')) {
      for (const pt of pts) thirdStMallPts.push(pt);
    }
  }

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
    const clusterArms = [];
    for (const idx of members) {
      const c = world.traffic[idx];
      sx += c.x; sz += c.z;
      for (const a of approaches(c, nodes)) allArms.push(a);
      const rawNode = nodes.get(positionKey(c.x, c.z));
      if (rawNode) for (const a of rawNode.arms) clusterArms.push(a);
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
    const cluster = { members, cx, cz, phase, refX, refZ, arms: clusterArms };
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
        poles.push([poleX, g + 1.15, poleZ, yaw, .052, 2.3, .052, STOP_POLE_COLOR]);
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
      const inCampus = isCoreCampus(poleX, poleZ);
      const poleColor = inCampus ? CAMPUS_POLE_COLOR : OFF_CAMPUS_POLE_COLOR;
      const baseColor = inCampus ? CAMPUS_BASE_COLOR : OFF_CAMPUS_BASE_COLOR;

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
        poles.push([poleX, g + poleH * 0.5, poleZ, yaw, .115, poleH, .115, poleColor]);
        bases.push([poleX, g + 0.16, poleZ, yaw, .24, 0.32, .24, baseColor]);
      }

      // Synced pedestrian Walk / Don't-Walk signal box + waist-height yellow/silver push-button plate
      if (!placedPedHeads.some(p => Math.hypot(p.x - poleX, p.z - poleZ) < 0.8 && p.dx * dx + p.dz * dz > 0.72)) {
        placedPedHeads.push({ x: poleX, z: poleZ, dx, dz });
        // Ped signal mounting bracket, black rectangular box, and top visor (merged into static instanced box mesh = +0 draw calls)
        arms.push([poleX + dx * .14, g + 2.78, poleZ + dz * .14, yaw, .09, .08, .12, poleColor]);
        arms.push([poleX + dx * .25, g + 2.78, poleZ + dz * .25, yaw, .36, .34, .20, PED_BOX_COLOR]);
        arms.push([poleX + dx * .38, g + 2.94, poleZ + dz * .38, yaw, .36, .026, .12, PED_BOX_COLOR]);
        // Side-by-side glowing Don't-Walk hand (left) and White Walk person (right) quads
        pedHandRows.push([poleX + dx * .358 - rx * .082, g + 2.77, poleZ + dz * .358 - rz * .082, yaw]);
        pedWalkRows.push([poleX + dx * .358 + rx * .082, g + 2.77, poleZ + dz * .358 + rz * .082, yaw]);
        pedSignals.push({ axis, phase });
        // Waist-height (y ≈ 1.15m) yellow R10-3 sign plate + silver aluminum push-button housing (+0 draw calls)
        arms.push([poleX + dx * .128, g + 1.26, poleZ + dz * .128, yaw, .125, .18, .022, PUSH_PLATE_COLOR]);
        arms.push([poleX + dx * .138, g + 1.08, poleZ + dz * .138, yaw, .082, .12, .048, PUSH_BTN_COLOR]);
      }

      if (clampedLen > 0.35) {
        const u = clampedLen / armLen;
        const endX = poleX + armDx * u;
        const endZ = poleZ + armDz * u;
        // BoxGeometry(armSpan, 0.13, 0.13) aligns along local +X -> rotateY(angle) maps +X to (cos, -sin)
        const armAngle = Math.atan2(-armDz, armDx);
        arms.push([(poleX + endX) * 0.5, armY, (poleZ + endZ) * 0.5, armAngle, clampedLen, .13, .13, poleColor]);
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
        // Retroreflective green street-name blade on major Purdue campus mast arms (displaying the cross-street name)
        if (inCampus && clampedLen >= 2.6) {
          let bladeIdx = -1;
          const candArms = cluster?.arms?.length ? cluster.arms : (junctionNode?.arms || []);
          for (const arm of candArms) {
            if (Math.abs(arm.x * dx + arm.z * dz) < 0.58) {
              const m = matchStreetBlade(arm.name);
              if (m >= 0) { bladeIdx = m; break; }
            }
          }
          if (bladeIdx < 0 && thirdStMallPts.length) {
            for (const pt of thirdStMallPts) {
              if (Math.hypot(pt[0] - x, pt[1] - z) < 18 && Math.abs(dx) < 0.55) {
                bladeIdx = 4; // 3RD ST (e.g. 3rd St Mall @ N Russell St)
                break;
              }
            }
          }
          if (bladeIdx >= 0) {
            const minD = 0.32;
            const maxD = headFracs[0] * clampedLen - 0.34;
            const avail = maxD - minD;
            if (avail >= 1.05) {
              const bladeW = Math.min(1.68, avail - 0.08);
              const centerD = (minD + maxD) * 0.5;
              const bx = poleX + armDx * u * (centerD / clampedLen);
              const bz = poleZ + armDz * u * (centerD / clampedLen);
              const ux = armDx / armLen, uz = armDz / armLen;
              let nx = -uz, nz = ux;
              if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; }
              streetBlades.push({ x: bx, y: armY, z: bz, nx, nz, width: bladeW, height: 0.42, bladeIdx });
            }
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

  // Flashing yellow RRFB mid-block pedestrian crosswalk beacons at 6 key Purdue campus crossings
  const rrfbHaloStart = haloRows.length;
  for (let rIdx = 0; rIdx < RRFB_CROSSINGS.length; rIdx++) {
    const crossing = RRFB_CROSSINGS[rIdx];
    const seg = findNearestStreet(world.roads, crossing.x, crossing.z, 35);
    if (!seg) continue;
    const { cx, cz, tx, tz, width: roadW } = seg;
    const px = tz, pz = -tx;
    const yawF = Math.atan2(tx, tz);
    const yawB = Math.atan2(-tx, -tz);
    for (const side of [-1, 1]) {
      let postX = null, postZ = null;
      const baseOff = roadW * 0.5 + 1.0;
      searchRrfb:
      for (const shift of [0, 2.5, -2.5, 5.0, -5.0]) {
        for (const extra of [0, 0.45, 0.95, 1.55, 2.25, 3.1]) {
          const qx = cx + tx * shift + px * side * (baseOff + extra);
          const qz = cz + tz * shift + pz * side * (baseOff + extra);
          const clear = roadClearance(qx, qz);
          const gCand = world.ground(qx, qz);
          const hitB = world.buildingAt ? Boolean(world.buildingAt(qx, qz, gCand + 1.5)) : false;
          const nearExisting = placedSignalPoles.some(p => Math.hypot(p.x - qx, p.z - qz) < 3.0)
            || placedStopPoles.some(p => Math.hypot(p.x - qx, p.z - qz) < 2.4);
          if (clear >= 0.80 && !hitB && !nearExisting) {
            postX = qx; postZ = qz;
            break searchRrfb;
          }
        }
      }
      if (postX === null) continue;
      const g = world.ground(postX, postZ);
      // Black campus RRFB post, collar base, black lightbar housing, and waist-height push-button (+0 draw calls)
      poles.push([postX, g + 1.58, postZ, yawF, .056, 3.16, .056, CAMPUS_POLE_COLOR]);
      bases.push([postX, g + 0.08, postZ, yawF, .125, 0.16, .125, CAMPUS_BASE_COLOR]);
      arms.push([postX, g + 2.16, postZ, yawF, .56, .12, .07, PED_BOX_COLOR]);
      const yawSide = Math.atan2(px * side, pz * side);
      arms.push([postX + px * side * .072, g + 1.24, postZ + pz * side * .072, yawSide, .125, .18, .022, PUSH_PLATE_COLOR]);
      arms.push([postX + px * side * .080, g + 1.07, postZ + pz * side * .080, yawSide, .080, .12, .046, PUSH_BTN_COLOR]);
      // Back-to-back fluorescent yellow-green W11-2 diamond pedestrian crossing signs + twin alternating amber LED bars
      for (const dir of [1, -1]) {
        const faceYaw = dir > 0 ? yawF : yawB;
        rrfbSignRows.push([postX + tx * dir * .062, g + 2.74, postZ + tz * dir * .062, faceYaw]);
        for (const lr of [-1, 1]) {
          const lx = postX + tx * dir * .044 + px * lr * .145;
          const lz = postZ + tz * dir * .044 + pz * lr * .145;
          rrfbLedRows.push([lx, g + 2.16, lz, faceYaw]);
          haloRows.push([lx + tx * dir * .014, g + 2.16, lz + tz * dir * .014, faceYaw, .72, .48, 1]);
          rrfbLeds.push({ crossingIdx: rIdx, sideBit: lr < 0 ? 0 : 1 });
        }
      }
    }
  }

  const instancedMetal = new T.MeshLambertMaterial({ color: '#ffffff' });
  const stopBackMetal = new T.MeshLambertMaterial({ color: '#8e949b' });
  const darkMetal = new T.MeshLambertMaterial({ color: '#2b3035' });
  instantiate(scene, 'Traffic sign and signal poles', new T.CylinderGeometry(1, 1, 1, 7), instancedMetal, poles);
  instantiate(scene, 'Traffic signal bases', new T.CylinderGeometry(1, 1.15, 1, 8), instancedMetal, bases);
  instantiate(scene, 'Traffic signal arms', new T.BoxGeometry(1, 1, 1), instancedMetal, arms);
  instantiate(scene, 'Mapped stop signs', new T.PlaneGeometry(.86, .86),
    new T.MeshBasicMaterial({ map: stopTexture(), transparent: true, alphaTest: .25 }), stopFaces);
  instantiate(scene, 'Stop sign back plates', new T.CircleGeometry(.457, 8, Math.PI / 8), stopBackMetal, stopBacks);
  instantiate(scene, 'Traffic signal housings', signalHousingGeometry(),
    new T.MeshLambertMaterial({ color: '#1b1f24' }), bodies);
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
  const pedWalks = instantiate(scene, 'Pedestrian signal walk icons', new T.PlaneGeometry(.145, .23),
    new T.MeshBasicMaterial({ map: pedWalkTexture() }), pedWalkRows);
  const pedHands = instantiate(scene, 'Pedestrian signal hand icons', new T.PlaneGeometry(.145, .23),
    new T.MeshBasicMaterial({ map: pedHandTexture() }), pedHandRows);
  const bladeGeo = buildStreetBladeGeometry(streetBlades);
  if (bladeGeo) {
    const bladeMap = streetBladeTexture();
    const bladeMesh = new T.Mesh(bladeGeo, new T.MeshLambertMaterial({
      map: bladeMap,
      emissiveMap: bladeMap,
      emissive: '#385846',
    }));
    bladeMesh.name = 'Purdue mast-arm street-name blades';
    scene.add(bladeMesh);
  }
  instantiate(scene, 'RRFB pedestrian crossing signs', new T.PlaneGeometry(.84, .84),
    new T.MeshBasicMaterial({ map: rrfbSignTexture(), transparent: true, alphaTest: .25 }), rrfbSignRows);
  const rrfbLedMesh = instantiate(scene, 'RRFB flashing amber LED bars', new T.PlaneGeometry(.18, .085),
    new T.MeshBasicMaterial(), rrfbLedRows);

  const lit = ['#ff564a', '#ffd048', '#56ff9b'].map(s => new T.Color(s));
  const haloLit = ['#ff4238', '#ffb830', '#3cf088'].map(s => new T.Color(s));
  const unlit = ['#3a1816', '#3d2e17', '#172e21'].map(s => new T.Color(s));
  const haloOff = new T.Color('#000000');
  const walkOnColor = new T.Color('#f2f7ff');
  const walkOffColor = new T.Color('#161a20');
  const handOnColor = new T.Color('#ff5a1f');
  const handOffColor = new T.Color('#22110c');
  const rrfbOnColor = new T.Color('#ffbe26');
  const rrfbOffColor = new T.Color('#3a2709');
  const rrfbHaloOn = new T.Color('#ffaa1c');

  let nextSignal = 0;
  let nextRrfb = 0;
  function update(seconds, evening = .5) {
    haloMaterial.opacity = .36 + T.MathUtils.clamp(evening, 0, 1) * .54;
    if (seconds < nextSignal - 1) { nextSignal = 0; nextRrfb = 0; }
    let halosDirty = false;
    if (seconds >= nextSignal) {
      nextSignal = seconds + .34;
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
      if (bulbs?.instanceColor) bulbs.instanceColor.needsUpdate = true;
      halosDirty = true;

      if (pedWalks && pedHands) {
        const blink = (Math.floor(seconds * 2.4) & 1) === 0;
        for (let i = 0; i < pedSignals.length; i++) {
          const { axis, phase } = pedSignals[i];
          const t = (seconds + phase + axis * 19) % 38;
          const walkOn = t < 9.5;
          const handOn = t >= 14.0 || (t >= 9.5 && blink);
          pedWalks.setColorAt(i, walkOn ? walkOnColor : walkOffColor);
          pedHands.setColorAt(i, handOn ? handOnColor : handOffColor);
        }
        if (pedWalks.instanceColor) pedWalks.instanceColor.needsUpdate = true;
        if (pedHands.instanceColor) pedHands.instanceColor.needsUpdate = true;
      }
    }

    if (rrfbLedMesh && seconds >= nextRrfb) {
      nextRrfb = seconds + .14;
      for (let i = 0; i < rrfbLeds.length; i++) {
        const { crossingIdx, sideBit } = rrfbLeds[i];
        const step = Math.floor((seconds + crossingIdx * 1.37) * 5.2) % 6;
        // Authentic MUTCD alternating wig-wag + simultaneous pulse (WW+S)
        const on = step === 4 || (step < 4 && (step & 1) === sideBit);
        rrfbLedMesh.setColorAt(i, on ? rrfbOnColor : rrfbOffColor);
        if (halos) halos.setColorAt(rrfbHaloStart + i, on ? rrfbHaloOn : haloOff);
      }
      if (rrfbLedMesh.instanceColor) rrfbLedMesh.instanceColor.needsUpdate = true;
      halosDirty = true;
    }

    if (halosDirty && halos?.instanceColor) halos.instanceColor.needsUpdate = true;
  }
  update(0);
  function ruleFor(x, z, dx, dz) {
    return rules.get(positionKey(x, z))?.find(rule => rule.x * dx + rule.z * dz < -.66);
  }
  function green(rule, seconds) { return (seconds + rule.phase + rule.axis * 19) % 38 < 14; }
  return { update, ruleFor, green, stats };
}
