import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Campus-wide outdoor stadiums, running track, athletic fields, diamonds, and courts:
// - Ross-Ade Rohrman Field (#713): Purdue turf, yardlines, Motion P, endzones, goalposts, benches, pylons
// - Purdue Football Bimel Outdoor Practice Fields (#714, #715): turf, goalposts, filming towers, netting posts
// - West Lafayette High School Gordon Straley Field & 400m 8-Lane Running Track (#1098):
//     full terracotta synthetic oval track, football/soccer turf, home/visitor bleachers, press box, lights, scoreboard
// - Hull "All-American" Marching Band Practice Field (#44): black permeable asphalt + white drill grid + 3 south director towers
// - CoRec / Black & Gold Softball Diamond (#39): clay infield, outfield turf, backstop, dugouts, foul poles
// - 8 Outdoor Tennis Courts (#51, #186-#190 CoRec; #1203-#1204 WLHS): blue/green acrylic hard courts + 3D nets
// - 4 CoRec Sand Volleyball Courts (#50, #191-#193) + Pickett Memorial Park 2 Lighted Sand Volleyball Courts (#43)
// - Pickett Memorial Park & Purdue Arboretum: meandering stone creek/swale, circular fitness & seating pods, welcome sign,
//     Dean Pickett memorial boulder, Purdue Arboretum red steel sculpture, picnic tables, benches, floodlights & Cattail Trailhead
// - 6 Outdoor Basketball Courts (#40, #41 CoRec/TREC; #645, #1125, #1257, #1266) + 1 Rec Pad (#1256): hoops & lines

export const sportsFieldLandmarks = [
  [
    'Pickett Memorial Park',
    'Pickett Memorial Park · Purdue Arboretum',
    -1345.0,
    -256.0,
    [-1346.0, -266.0, 0.08],
    'W. Stadium Ave. & McCormick Rd.',
    [-1346.0, -266.0],
    [-1358.0, -256.0],
  ],
  [
    'Rankin Track & Field',
    'Dave Rankin Track & Field Complex',
    -752.0,
    -202.5,
    [-772.0, -148.0, 0.06],
    '1205 W. Stadium Ave. (behind CoRec)',
    [-766.0, -162.0],
    [-752.0, -218.0],
  ],
  [
    'West Lafayette Track & Field',
    'Gordon Straley Field & Track',
    172.3,
    -667.5,
    [172.3, -634.5, 0.05],
    '1105 N. Grant St. (WLHS)',
    [172.3, -644.0],
    [172.3, -667.5],
  ],
  [
    'CoRec Outdoor Courts',
    'CoRec Outdoor Recreation Courts',
    -945.0,
    18.0,
    [-906.0, 18.0, 0.08],
    '355 N. Martin Jischke Dr.',
    [-922.0, 18.0],
    [-948.0, 18.0],
  ],
  [
    'Purdue IM Fields',
    'Purdue Intramural Fields (Soccer & Flag Football)',
    -1155.0,
    -8.0,
    [-1155.0, 38.0, 0.06],
    'W. Stadium Ave. & McCormick Rd.',
    [-1155.0, 32.0],
    [-1155.0, -8.0],
  ],
  [
    'Hull Marching Band Field',
    'Hull "All-American" Marching Band Complex',
    -945.1,
    79.7,
    [-894.0, 79.7, 0.08],
    '815 N. Russell St.',
    [-912.0, 79.7],
    [-945.1, 79.7],
  ],
];

// ---- Shared low-overhead geometry batcher (vertex-colored static props) ----
function makePropBatch() {
  const parts = [];
  function add(source, color) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, yaw = 0, pitch = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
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
  function build(name, castShadow = true) {
    if (!parts.length) return null;
    const geo = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.08 })
    );
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { add, box, cyl, build };
}

// ---- Terrain-conforming oriented quad builder (zero floating/clipping on sloped ground) ----
function drapedQuad(world, cx, cz, lenU, lenV, ux, uz, vx, vz, segsU, segsV, lift = 0.27) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let iv = 0; iv <= segsV; iv++) {
    const fv = iv / segsV;
    const vOff = (fv - 0.5) * lenV;
    for (let iu = 0; iu <= segsU; iu++) {
      const fu = iu / segsU;
      const uOff = (fu - 0.5) * lenU;
      const x = cx + uOff * ux + vOff * vx;
      const z = cz + uOff * uz + vOff * vz;
      const y = world.ground(x, z) + lift;
      positions.push(x, y, z);
      uvs.push(fu, 1 - fv);
    }
  }
  const stride = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeSurfaceMaterial(tex, opts = {}) {
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: opts.roughness ?? 0.9,
    metalness: 0,
    transparent: !!opts.transparent,
    alphaTest: opts.alphaTest ?? 0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    side: T.DoubleSide,
  });
}

function makeCanvasTexture(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- Reusable oriented rect parser from OSM 4-point (or near-rect) ring ----
function parseRectRing(ring) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  // Find longest edge to establish primary axis U
  let bestLen = 0, ux = 1, uz = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const d = Math.hypot(bx - ax, bz - az);
    if (d > bestLen) {
      bestLen = d;
      ux = (bx - ax) / d;
      uz = (bz - az) / d;
    }
  }
  const vx = -uz, vz = ux;
  let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
  for (const [x, z] of ring) {
    const du = (x - cx) * ux + (z - cz) * uz;
    const dv = (x - cx) * vx + (z - cz) * vz;
    if (du < uMin) uMin = du;
    if (du > uMax) uMax = du;
    if (dv < vMin) vMin = dv;
    if (dv > vMax) vMax = dv;
  }
  const rcx = cx + (uMin + uMax) * 0.5 * ux + (vMin + vMax) * 0.5 * vx;
  const rcz = cz + (uMin + uMax) * 0.5 * uz + (vMin + vMax) * 0.5 * vz;
  return {
    cx: rcx,
    cz: rcz,
    lenU: uMax - uMin,
    lenV: vMax - vMin,
    ux,
    uz,
    vx,
    vz,
    yawU: Math.atan2(ux, uz),
    yawV: Math.atan2(vx, vz),
  };
}

// ============================================================================
// PROCEDURAL HIGH-RES ATHLETIC SURFACE TEXTURES (SHARED ACROSS FIELDS/COURTS)
// ============================================================================

function createPurdueFootballTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    // Dark green turf surround apron
    ctx.fillStyle = '#2d572a';
    ctx.fillRect(0, 0, w, h);

    // Inner regulation 120yd x 53.3yd playing field
    const padX = 24, padY = 26;
    const fw = w - padX * 2, fh = h - padY * 2;
    const yd = fw / 120;

    // 5-yard alternating mowed natural grass stripes
    for (let y5 = 0; y5 < 24; y5++) {
      ctx.fillStyle = y5 % 2 === 0 ? '#3e7b37' : '#4a8b41';
      ctx.fillRect(padX + y5 * 5 * yd, padY, 5 * yd + 0.6, fh);
    }

    // Purdue Black & Old Gold End Zones (10 yards each end)
    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(padX, padY, 10 * yd, fh);
    ctx.fillRect(padX + 110 * yd, padY, 10 * yd, fh);

    // Endzone lettering ("PURDUE" on left, "BOILERMAKERS" on right)
    ctx.save();
    ctx.fillStyle = '#cfb991';
    ctx.strokeStyle = '#f3ebd8';
    ctx.lineWidth = 2.5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(padX + 5 * yd, h * 0.5);
    ctx.rotate(-Math.PI * 0.5);
    ctx.font = '900 44px Georgia, serif';
    ctx.fillText('PURDUE', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#cfb991';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(padX + 115 * yd, h * 0.5);
    ctx.rotate(Math.PI * 0.5);
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText('BOILERMAKERS', 0, 0);
    ctx.restore();

    // Crisp white perimeter sidelines & endlines
    ctx.strokeStyle = '#f5f7f3';
    ctx.lineWidth = 5;
    ctx.strokeRect(padX, padY, fw, fh);

    // 5-yard transverse lines
    ctx.lineWidth = 2.5;
    for (let yard = 10; yard <= 110; yard += 5) {
      const x = padX + yard * yd;
      ctx.beginPath();
      ctx.moveTo(x, padY);
      ctx.lineTo(x, padY + fh);
      ctx.stroke();
    }

    // NCAA Hash Marks along every yard (11..109)
    ctx.lineWidth = 1.6;
    const hTop = padY + fh * 0.36;
    const hBot = padY + fh * 0.64;
    for (let yard = 11; yard < 110; yard++) {
      if (yard % 5 === 0) continue;
      const x = padX + yard * yd;
      ctx.beginPath();
      ctx.moveTo(x, padY + 4);
      ctx.lineTo(x, padY + 12);
      ctx.moveTo(x, padY + fh - 12);
      ctx.lineTo(x, padY + fh - 4);
      ctx.moveTo(x, hTop - 5);
      ctx.lineTo(x, hTop + 5);
      ctx.moveTo(x, hBot - 5);
      ctx.lineTo(x, hBot + 5);
      ctx.stroke();
    }

    // Bold White Yard Numbers (10, 20, 30, 40, 50, 40, 30, 20, 10)
    ctx.fillStyle = '#f5f7f3';
    ctx.font = '800 22px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const nums = [10, 20, 30, 40, 50, 40, 30, 20, 10];
    nums.forEach((n, idx) => {
      const x = padX + (20 + idx * 10) * yd;
      ctx.fillText(String(n), x, padY + fh * 0.82);
      ctx.save();
      ctx.translate(x, padY + fh * 0.18);
      ctx.rotate(Math.PI);
      ctx.fillText(String(n), 0, 0);
      ctx.restore();
    });

    // Midfield Iconic Purdue Old Gold Motion "P"
    ctx.save();
    ctx.translate(padX + 60 * yd, h * 0.5);
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    ctx.font = '900 108px Georgia, serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#181a1f';
    ctx.strokeText('P', 0, 4);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f6f3ec';
    ctx.strokeText('P', 0, 4);
    ctx.fillStyle = '#cfb991';
    ctx.fillText('P', 0, 4);
    ctx.restore();

    // Subtle B1G marks on 25-yard lines
    ctx.fillStyle = 'rgba(207, 185, 145, 0.88)';
    ctx.font = '900 18px "Helvetica Neue", Arial, sans-serif';
    for (const yPos of [35, 85]) {
      ctx.fillText('B1G', padX + yPos * yd, padY + fh * 0.72);
    }
  });
}

function createHullBandFieldTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    // Light weathered gray concrete perimeter apron (matches west/north/south concrete border in satellite)
    ctx.fillStyle = '#9e9f9a';
    ctx.fillRect(0, 0, w, h);

    // Charcoal-black permeable asphalt pad (extends continuously across entire playing field + endzones)
    const apronL = 38, apronR = 14, apronT = 22, apronB = 22;
    const padW = w - apronL - apronR;
    const padH = h - apronT - apronB;
    ctx.fillStyle = '#2b2f35';
    ctx.fillRect(apronL, apronT, padW, padH);

    // Subtle porous-asphalt aggregate & seam texture so it reads rich up close rather than flat black
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(apronL, apronT + (i / 16) * padH, padW, padH / 16);
    }
    let seed = 1869;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 2400; i++) {
      const gx = apronL + rand() * padW;
      const gy = apronT + rand() * padH;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(215,218,222,0.055)' : 'rgba(12,14,17,0.10)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Regulation 100-yard lined marching grid inside the black asphalt pad (+ black endzone margins)
    const fieldL = apronL + 66;
    const fieldR = w - apronR - 66;
    const fieldT = apronT + 12;
    const fieldB = h - apronB - 12;
    const fw = fieldR - fieldL;
    const fh = fieldB - fieldT;
    const yd = fw / 100;

    // Crisp white sidelines & goal lines
    ctx.strokeStyle = 'rgba(244, 246, 242, 0.92)';
    ctx.lineWidth = 3.6;
    ctx.strokeRect(fieldL, fieldT, fw, fh);

    // Crisp white 5-yard transverse lines across all 100 yards
    ctx.lineWidth = 2.0;
    for (let yard = 5; yard < 100; yard += 5) {
      const x = fieldL + yard * yd;
      ctx.beginPath();
      ctx.moveTo(x, fieldT);
      ctx.lineTo(x, fieldB);
      ctx.stroke();
    }

    // NCAA college hash marks & sideline marching ticks on every yard (1..99)
    ctx.lineWidth = 1.4;
    const hTop = fieldT + fh * 0.36;
    const hBot = fieldT + fh * 0.64;
    for (let yard = 1; yard < 100; yard++) {
      if (yard % 5 === 0) continue;
      const x = fieldL + yard * yd;
      ctx.beginPath();
      ctx.moveTo(x, fieldT + 3);
      ctx.lineTo(x, fieldT + 10);
      ctx.moveTo(x, fieldB - 10);
      ctx.lineTo(x, fieldB - 3);
      ctx.moveTo(x, hTop - 5);
      ctx.lineTo(x, hTop + 5);
      ctx.moveTo(x, hBot - 5);
      ctx.lineTo(x, hBot + 5);
      ctx.stroke();
    }

    // Bold white yard numbers (10, 20, 30, 40, 50, 40, 30, 20, 10) on North & South sidelines
    ctx.fillStyle = '#f2f4f0';
    ctx.font = '800 21px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const nums = [10, 20, 30, 40, 50, 40, 30, 20, 10];
    nums.forEach((n, idx) => {
      const x = fieldL + (10 + idx * 10) * yd;
      // South sideline (bottom of canvas, reads right-side-up from 3rd St / director towers)
      ctx.fillText(String(n), x, fieldT + fh * 0.855);
      // North sideline (top of canvas, rotated 180 deg)
      ctx.save();
      ctx.translate(x, fieldT + fh * 0.145);
      ctx.rotate(Math.PI);
      ctx.fillText(String(n), 0, 0);
      ctx.restore();
    });

    // Iconic Midfield Purdue Old Gold Motion "P" with bold white outline on black asphalt
    ctx.save();
    ctx.translate(fieldL + 50 * yd, fieldT + fh * 0.5);
    ctx.transform(1, 0, -0.24, 1, 0, 0);
    ctx.font = '900 122px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#f3f4ef';
    ctx.strokeText('P', 0, 4);
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#24282e';
    ctx.strokeText('P', 0, 4);
    ctx.fillStyle = '#c9b386';
    ctx.fillText('P', 0, 4);
    ctx.restore();

    // Crisp white diagonal B1G logos on NW (upper-left 25-yd) & SE (lower-right 25-yd) quadrants
    ctx.fillStyle = 'rgba(244, 246, 242, 0.92)';
    ctx.font = '900 22px "Helvetica Neue", Arial, sans-serif';
    // SE 25-yard line (right-side-up)
    ctx.fillText('B1G', fieldL + 75 * yd, fieldT + fh * 0.74);
    // NW 25-yard line (rotated 180 deg)
    ctx.save();
    ctx.translate(fieldL + 25 * yd, fieldT + fh * 0.26);
    ctx.rotate(Math.PI);
    ctx.fillText('B1G', 0, 0);
    ctx.restore();
  });
}

function createTrackAndFieldTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    // Transparent outside oval so surrounding campus lawn blends naturally
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5, cy = h * 0.5;
    const straightHalf = 225; // straightaway half-length in px
    const rOuter = 238;       // outer track radius
    const trackW = 62;        // 8 lanes
    const rInner = rOuter - trackW; // 176 px inner infield radius

    const traceOval = (r) => {
      ctx.beginPath();
      ctx.moveTo(cx - straightHalf, cy - r);
      ctx.lineTo(cx + straightHalf, cy - r);
      ctx.arc(cx + straightHalf, cy, r, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(cx - straightHalf, cy + r);
      ctx.arc(cx - straightHalf, cy, r, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
    };

    // Concrete outer track apron border
    traceOval(rOuter + 10);
    ctx.fillStyle = '#9b9a92';
    ctx.fill();

    // Deep terracotta-red synthetic polyurethane 8-lane track
    traceOval(rOuter);
    ctx.fillStyle = '#9e4132';
    ctx.fill();

    // 8 crisp white lane dividers
    ctx.strokeStyle = 'rgba(248, 248, 245, 0.88)';
    for (let lane = 0; lane <= 8; lane++) {
      const r = rInner + (lane / 8) * trackW;
      ctx.lineWidth = lane === 0 || lane === 8 ? 3.0 : 1.5;
      traceOval(r);
      ctx.stroke();
    }

    // White finish line & staggered start dashes along straightaway
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + straightHalf - 28, cy + rInner);
    ctx.lineTo(cx + straightHalf - 28, cy + rOuter);
    ctx.stroke();

    // Exchange zone gold ticks on bottom straightaway
    ctx.strokeStyle = '#e7c65f';
    ctx.lineWidth = 2.5;
    for (const dx of [-120, 40]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + rInner + 2);
      ctx.lineTo(cx + dx, cy + rOuter - 2);
      ctx.stroke();
    }

    // Inner green oval infield + synthetic red D-zone high-jump/pole-vault aprons
    traceOval(rInner - 2);
    ctx.fillStyle = '#3d7637';
    ctx.fill();

    // Clip to inner oval and paint D-zones + regulation football/soccer turf field
    ctx.save();
    traceOval(rInner - 3);
    ctx.clip();

    // Terracotta D-zone semi-circular jumping aprons on left & right ends
    ctx.fillStyle = '#9a4031';
    ctx.fillRect(0, 0, cx - straightHalf - 16, h);
    ctx.fillRect(cx + straightHalf + 16, 0, w, h);

    // Football / soccer field rectangle centered in infield
    const fw = (straightHalf + 14) * 2;
    const fh = 236;
    const fx = cx - fw * 0.5, fy = cy - fh * 0.5;
    const yd = fw / 120;
    for (let y5 = 0; y5 < 24; y5++) {
      ctx.fillStyle = y5 % 2 === 0 ? '#40803a' : '#4b8e43';
      ctx.fillRect(fx + y5 * 5 * yd, fy, 5 * yd + 0.6, fh);
    }

    // West Lafayette Red Devils crimson endzones
    ctx.fillStyle = '#8b1e24';
    ctx.fillRect(fx, fy, 10 * yd, fh);
    ctx.fillRect(fx + 110 * yd, fy, 10 * yd, fh);

    ctx.fillStyle = '#f5f5f2';
    ctx.font = '900 22px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(fx + 5 * yd, cy);
    ctx.rotate(-Math.PI * 0.5);
    ctx.fillText('WEST LAFAYETTE', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(fx + 115 * yd, cy);
    ctx.rotate(Math.PI * 0.5);
    ctx.fillText('RED DEVILS', 0, 0);
    ctx.restore();

    // Crisp white football yard lines + subtle yellow soccer center circle
    ctx.strokeStyle = '#f6f7f4';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.lineWidth = 1.8;
    for (let yard = 10; yard <= 110; yard += 10) {
      const lx = fx + yard * yd;
      ctx.beginPath();
      ctx.moveTo(lx, fy);
      ctx.lineTo(lx, fy + fh);
      ctx.stroke();
    }
    // Center emblem ("WL")
    ctx.fillStyle = '#8b1e24';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Georgia, serif';
    ctx.fillText('WL', cx, cy + 2);
    ctx.restore();

    // Crisp white inner aluminum track curb
    ctx.strokeStyle = '#eef0ec';
    ctx.lineWidth = 3.5;
    traceOval(rInner - 1.5);
    ctx.stroke();
  });
}

function createRankinTrackTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5, cy = h * 0.5;
    const straightHalf = 258; // N-S straightaway half-length in px (maps to ~96m straight)
    const rOuter = 236;       // outer radius (maps to 42.5m)
    const trackW = 64;        // 9 NCAA competition lanes
    const rInner = rOuter - trackW; // 172 px inner radius (maps to 31.5m)

    const traceOval = (r) => {
      ctx.beginPath();
      ctx.moveTo(cx - straightHalf, cy - r);
      ctx.lineTo(cx + straightHalf, cy - r);
      ctx.arc(cx + straightHalf, cy, r, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.lineTo(cx - straightHalf, cy + r);
      ctx.arc(cx - straightHalf, cy, r, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
    };

    // Dark charcoal outer asphalt/concrete collar border
    traceOval(rOuter + 10);
    ctx.fillStyle = '#383d44';
    ctx.fill();

    // Beynon Sports NCAA competition crimson-terracotta 9-lane polyurethane track
    traceOval(rOuter);
    ctx.fillStyle = '#9c382c';
    ctx.fill();

    // 9 crisp white lane lines (10 strokes from inner to outer curb)
    ctx.strokeStyle = 'rgba(248, 248, 245, 0.9)';
    for (let lane = 0; lane <= 9; lane++) {
      const r = rInner + (lane / 9) * trackW;
      ctx.lineWidth = lane === 0 || lane === 9 ? 3.2 : 1.45;
      traceOval(r);
      ctx.stroke();
    }

    // West Homestretch Finish Line (bottom straightaway in UV space maps to West side)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx + 42, cy + rInner);
    ctx.lineTo(cx + 42, cy + rOuter);
    ctx.stroke();

    // Gold 4x100m relay exchange zone ticks & staggered start arcs
    ctx.strokeStyle = '#e6c15c';
    ctx.lineWidth = 2.4;
    for (const dx of [-160, -25, 130]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + rInner + 2);
      ctx.lineTo(cx + dx, cy + rOuter - 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    for (let lane = 0; lane < 9; lane++) {
      const r = rInner + ((lane + 0.5) / 9) * trackW;
      const sx = cx - 190 + lane * 11;
      ctx.beginPath();
      ctx.moveTo(sx, cy + r - 3);
      ctx.lineTo(sx, cy + r + 3);
      ctx.stroke();
    }

    // Inner lush mowed emerald grass infield
    traceOval(rInner - 2);
    ctx.fillStyle = '#3d7936';
    ctx.fill();

    ctx.save();
    traceOval(rInner - 3);
    ctx.clip();

    // Alternating mowed turf bands across infield
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3d7936' : '#47883f';
      ctx.fillRect(i * (w / 18), 0, w / 18 + 1, h);
    }

    // North & South Synthetic Terracotta D-Zone Aprons (High Jump, Pole Vault, Steeplechase)
    ctx.fillStyle = '#96372b';
    ctx.fillRect(0, 0, cx - straightHalf + 26, h);
    ctx.fillRect(cx + straightHalf - 26, 0, w, h);

    // Dual Pole-Vault & High-Jump white runway lanes on South D-Zone (right side in UV)
    ctx.strokeStyle = 'rgba(246, 246, 242, 0.85)';
    ctx.lineWidth = 2;
    for (const py of [cy - 62, cy + 62]) {
      ctx.strokeRect(cx + straightHalf - 115, py - 9, 130, 18);
    }

    // Steeplechase Water Jump Pit blue-tiled trough inside North D-Zone (left side in UV)
    ctx.fillStyle = '#2c6f9c';
    ctx.fillRect(cx - straightHalf - 112, cy - 22, 34, 34);
    ctx.strokeStyle = '#eef2f5';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - straightHalf - 112, cy - 22, 34, 34);

    // East & West Long-Jump / Triple-Jump runways & golden sand landing pits along infield edges
    for (const sideY of [cy - rInner + 20, cy + rInner - 20]) {
      ctx.fillStyle = '#96372b';
      ctx.fillRect(cx - 170, sideY - 8, 340, 16);
      ctx.fillStyle = '#d8be8f';
      ctx.fillRect(cx + 80, sideY - 9, 68, 18);
      ctx.strokeStyle = '#f2f3ef';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx + 80, sideY - 9, 68, 18);
    }

    // Discus / Hammer concrete throwing circle & crisp white 34.92-deg throwing sector lines
    const throwX = cx - 175, throwY = cy;
    ctx.strokeStyle = 'rgba(245, 246, 242, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(throwX, throwY);
    ctx.lineTo(throwX + 310, throwY - 102);
    ctx.moveTo(throwX, throwY);
    ctx.lineTo(throwX + 310, throwY + 102);
    ctx.stroke();
    ctx.fillStyle = '#c4bfb5';
    ctx.beginPath();
    ctx.arc(throwX, throwY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Center Infield Iconic Purdue Old Gold Motion "P" + "PURDUE TRACK & FIELD"
    ctx.save();
    ctx.translate(cx + 10, cy);
    ctx.rotate(-Math.PI * 0.5); // reads right-side-up from West Grandstand!
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    ctx.font = '900 120px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#181a1f';
    ctx.strokeText('P', 0, 0);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f6f3ec';
    ctx.strokeText('P', 0, 0);
    ctx.fillStyle = '#cfb991';
    ctx.fillText('P', 0, 0);
    ctx.restore();

    ctx.restore();

    // Crisp white inner aluminum track curb
    ctx.strokeStyle = '#f2f4f0';
    ctx.lineWidth = 3.5;
    traceOval(rInner - 1.5);
    ctx.stroke();
  });
}

function createSoftballDiamondTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Home plate sits near top-left (u=0.08, v=0.08), outfield fans to bottom-right
    const hx = 44, hy = 44;
    const outR = 452;

    // Fan-shaped outfield wedge with warning track border
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.arc(hx, hy, outR, 0, Math.PI * 0.5);
    ctx.closePath();
    ctx.clip();

    // Terracotta clay warning track outer ring
    ctx.fillStyle = '#a86f4c';
    ctx.fillRect(0, 0, w, h);

    // Mowed outfield emerald grass
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.arc(hx, hy, outR - 26, 0, Math.PI * 0.5);
    ctx.closePath();
    ctx.fillStyle = '#3f7d38';
    ctx.fill();

    // Subtle radial mowing stripes in outfield
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.arc(hx, hy, outR - 26, 0, Math.PI * 0.5);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgba(130, 195, 95, 0.14)';
    for (let i = 0; i < 16; i += 2) {
      ctx.fillRect(0, i * 32, w, 16);
    }
    ctx.restore();

    // Skinned infield terracotta clay arc
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.arc(hx, hy, 215, 0, Math.PI * 0.5);
    ctx.closePath();
    ctx.fillStyle = '#b97e56';
    ctx.fill();

    // Inner grass infield diamond square
    const bDist = 135;
    ctx.beginPath();
    ctx.moveTo(hx + 26, hy + 26);
    ctx.lineTo(hx + bDist - 12, hy + 26);
    ctx.lineTo(hx + bDist - 12, hy + bDist - 12);
    ctx.lineTo(hx + 26, hy + bDist - 12);
    ctx.closePath();
    ctx.fillStyle = '#47863f';
    ctx.fill();

    // Pitcher's circle & white rubber
    ctx.beginPath();
    ctx.arc(hx + bDist * 0.52, hy + bDist * 0.52, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#be8258';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx + bDist * 0.52 - 5, hy + bDist * 0.52 - 2, 10, 4);

    // Crisp white chalk foul lines
    ctx.strokeStyle = '#f6f7f4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + outR, hy);
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx, hy + outR);
    ctx.stroke();

    // White bases (1st, 2nd, 3rd) and Home Plate
    ctx.fillStyle = '#ffffff';
    for (const [bx, by] of [
      [hx + bDist, hy + 8],
      [hx + bDist, hy + bDist],
      [hx + 8, hy + bDist],
      [hx + 6, hy + 6],
    ]) {
      ctx.fillRect(bx - 6, by - 6, 12, 12);
    }
    ctx.restore();
  });
}

function createTennisCourtTexture() {
  return makeCanvasTexture(256, 512, (ctx, w, h) => {
    // Tournament forest-green outer apron
    ctx.fillStyle = '#2d6146';
    ctx.fillRect(0, 0, w, h);

    // US-Open / Purdue tournament blue inner court
    const px = 22, py = 30;
    const cw = w - px * 2, ch = h - py * 2;
    ctx.fillStyle = '#2c5b8a';
    ctx.fillRect(px, py, cw, ch);

    // Crisp white tennis court markings (doubles, singles, service boxes, center ticks)
    ctx.strokeStyle = '#f5f7f5';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(px, py, cw, ch); // doubles perimeter

    const alley = cw * 0.125;
    const servY1 = py + ch * 0.23;
    const servY2 = py + ch * 0.77;
    const midY = h * 0.5;
    const midX = w * 0.5;

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    // Singles sidelines
    ctx.moveTo(px + alley, py);
    ctx.lineTo(px + alley, py + ch);
    ctx.moveTo(px + cw - alley, py);
    ctx.lineTo(px + cw - alley, py + ch);
    // Service lines
    ctx.moveTo(px + alley, servY1);
    ctx.lineTo(px + cw - alley, servY1);
    ctx.moveTo(px + alley, servY2);
    ctx.lineTo(px + cw - alley, servY2);
    // Center service line
    ctx.moveTo(midX, servY1);
    ctx.lineTo(midX, servY2);
    // Center baseline ticks
    ctx.moveTo(midX, py);
    ctx.lineTo(midX, py + 8);
    ctx.moveTo(midX, py + ch - 8);
    ctx.lineTo(midX, py + ch);
    ctx.stroke();

    // Subtle net shadow at centerline
    ctx.fillStyle = 'rgba(15, 22, 28, 0.22)';
    ctx.fillRect(px - 6, midY - 3, cw + 12, 6);
  });
}

function createVolleyballSandTexture() {
  return makeCanvasTexture(256, 512, (ctx, w, h) => {
    // Warm sunlit beach sand base with subtle raked ripples
    ctx.fillStyle = '#d7be8f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(182, 152, 102, 0.18)';
    for (let y = 0; y < h; y += 14) {
      ctx.fillRect(0, y, w, 5);
    }
    // Timber perimeter frame
    ctx.strokeStyle = '#6c543c';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    // Crisp dark-navy boundary court tape
    ctx.strokeStyle = '#1e2c3d';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 36, w - 56, h - 72);
    // Center line shadow under net
    ctx.fillStyle = 'rgba(40, 34, 24, 0.20)';
    ctx.fillRect(24, h * 0.5 - 3, w - 48, 6);
  });
}

function createDoubleVolleyballSandTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    // Unified golden beach sand pit (2 side-by-side N-S sand volleyball courts)
    ctx.fillStyle = '#d9c090';
    ctx.fillRect(0, 0, w, h);
    // Subtle raked sand ripples
    ctx.fillStyle = 'rgba(182, 152, 102, 0.16)';
    for (let y = 0; y < h; y += 10) {
      ctx.fillRect(0, y, w, 4);
    }
    // Weathered timber perimeter curb border
    ctx.strokeStyle = '#6c543c';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    // Two side-by-side regulation court boundary tapes (West & East courts)
    ctx.strokeStyle = '#1e2c3d';
    ctx.lineWidth = 3.5;
    for (const cx of [w * 0.27, w * 0.73]) {
      const cw = w * 0.34;
      const ch = h * 0.74;
      const x0 = cx - cw * 0.5;
      const y0 = (h - ch) * 0.5;
      ctx.strokeRect(x0, y0, cw, ch);
      // Center net shadow line
      ctx.fillStyle = 'rgba(40, 34, 24, 0.22)';
      ctx.fillRect(x0 - 6, h * 0.5 - 2.5, cw + 12, 5);
    }
  });
}

function createBasketballCourtTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    // Charcoal-slate outdoor acrylic court surface
    ctx.fillStyle = '#3b434b';
    ctx.fillRect(0, 0, w, h);

    const px = 18, py = 18;
    const cw = w - px * 2, ch = h - py * 2;
    ctx.fillStyle = '#48525b';
    ctx.fillRect(px, py, cw, ch);

    // Purdue Old Gold painted keys & center jump circle
    const keyW = cw * 0.19, keyH = ch * 0.36;
    ctx.fillStyle = '#b99c68';
    ctx.fillRect(px, h * 0.5 - keyH * 0.5, keyW, keyH);
    ctx.fillRect(px + cw - keyW, h * 0.5 - keyH * 0.5, keyW, keyH);

    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, ch * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#b99c68';
    ctx.fill();

    // Crisp white court lines, 3-point arcs, free-throw circles, half-court
    ctx.strokeStyle = '#f5f6f4';
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, cw, ch);

    ctx.beginPath();
    ctx.moveTo(w * 0.5, py);
    ctx.lineTo(w * 0.5, py + ch);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, ch * 0.15, 0, Math.PI * 2);
    ctx.stroke();

    // Keys + Free-throw circles + 3-point arcs on both ends
    for (const dir of [1, -1]) {
      const baseX = dir > 0 ? px : px + cw;
      const ftX = baseX + dir * keyW;
      ctx.strokeRect(dir > 0 ? px : px + cw - keyW, h * 0.5 - keyH * 0.5, keyW, keyH);
      ctx.beginPath();
      ctx.arc(ftX, h * 0.5, keyH * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(
        baseX + dir * 18,
        h * 0.5,
        ch * 0.39,
        dir > 0 ? -Math.PI * 0.44 : Math.PI * 0.56,
        dir > 0 ? Math.PI * 0.44 : Math.PI * 1.44
      );
      ctx.stroke();
    }
  });
}

// ============================================================================
// 3D ATHLETIC EQUIPMENT BUILDERS (GOALPOSTS, BLEACHERS, HOOPS, NETS, TOWERS)
// ============================================================================

function addFootballGoalpost(props, world, x, z, dirX, dirZ) {
  const y = world.ground(x, z) + 0.22;
  const yaw = Math.atan2(dirX, dirZ);
  // Gooseneck offset base behind endline
  const bx = x - dirX * 1.6, bz = z - dirZ * 1.6;
  props.cyl(0.14, 0.17, 3.1, bx, y + 1.55, bz, '#e6c229', 6);
  // Dark protective base pad
  props.cyl(0.24, 0.24, 1.9, bx, y + 0.95, bz, '#22252b', 6);
  // Horizontal gooseneck reach bar forward to endline
  props.box(0.2, 0.2, 1.7, x - dirX * 0.8, y + 3.05, z - dirZ * 0.8, '#e6c229', yaw);
  // Regulation 5.64m crossbar
  props.box(5.68, 0.18, 0.18, x, y + 3.05, z, '#e6c229', yaw);
  // Twin 7.6m yellow uprights + red wind ribbons at tips
  const rx = dirZ, rz = -dirX;
  for (const s of [-2.82, 2.82]) {
    props.cyl(0.08, 0.10, 7.6, x + rx * s, y + 6.85, z + rz * s, '#f2cf32', 6);
    props.box(0.14, 0.55, 0.4, x + rx * s, y + 10.6, z + rz * s, '#d1382c', yaw);
  }
}

function addPylons(props, world, rect) {
  const { cx, cz, lenU, lenV, ux, uz, vx, vz } = rect;
  const endU = lenU * 0.5 * (50 / 60); // goal lines
  const fullU = lenU * 0.5;            // end lines
  const halfV = lenV * 0.5;
  for (const u of [-fullU, -endU, endU, fullU]) {
    for (const v of [-halfV, halfV]) {
      const px = cx + u * ux + v * vx;
      const pz = cz + u * uz + v * vz;
      props.box(0.16, 0.48, 0.16, px, world.ground(px, pz) + 0.48, pz, '#f26522');
    }
  }
}

function addTennisNet(props, netMeshParts, world, rect) {
  const { cx, cz, lenV, vx, vz, yawU } = rect;
  const halfW = lenV * 0.52;
  // Twin dark-green steel net posts
  for (const s of [-halfW, halfW]) {
    const px = cx + vx * s, pz = cz + vz * s;
    const py = world.ground(px, pz) + 0.22;
    props.cyl(0.06, 0.06, 1.12, px, py + 0.56, pz, '#233b2d', 6);
  }
  const cy = world.ground(cx, cz) + 0.22;
  // Crisp white top net tape + center strap
  props.box(lenV * 1.02, 0.09, 0.05, cx, cy + 0.99, cz, '#f5f7f5', yawU);
  props.box(0.06, 0.88, 0.05, cx, cy + 0.53, cz, '#eef0ec', yawU);
  // Translucent woven net mesh plane
  const ng = new T.PlaneGeometry(lenV * 1.0, 0.84).rotateY(yawU).translate(cx, cy + 0.53, cz).toNonIndexed();
  netMeshParts.push(ng);
}

function addVolleyballNet(props, netMeshParts, world, rect) {
  const { cx, cz, lenV, vx, vz, yawU } = rect;
  const halfW = lenV * 0.54;
  for (const s of [-halfW, halfW]) {
    const px = cx + vx * s, pz = cz + vz * s;
    const py = world.ground(px, pz) + 0.22;
    props.cyl(0.065, 0.065, 2.55, px, py + 1.27, pz, '#c8cfd4', 6);
  }
  const cy = world.ground(cx, cz) + 0.22;
  props.box(lenV * 1.04, 0.09, 0.05, cx, cy + 2.38, cz, '#f5f6f3', yawU);
  props.box(lenV * 1.04, 0.07, 0.05, cx, cy + 1.48, cz, '#f5f6f3', yawU);
  const ng = new T.PlaneGeometry(lenV * 1.02, 0.85).rotateY(yawU).translate(cx, cy + 1.92, cz).toNonIndexed();
  netMeshParts.push(ng);
  // Red-white boundary antennas
  for (const s of [-lenV * 0.44, lenV * 0.44]) {
    const ax = cx + vx * s, az = cz + vz * s;
    props.cyl(0.025, 0.025, 1.25, ax, cy + 2.55, az, '#d83b2e', 5);
  }
}

function addBasketballHoops(props, world, rect) {
  const { cx, cz, lenU, ux, uz, yawU } = rect;
  const endOff = lenU * 0.48;
  for (const dir of [-1, 1]) {
    const px = cx + ux * endOff * dir;
    const pz = cz + uz * endOff * dir;
    const py = world.ground(px, pz) + 0.22;
    const faceYaw = Math.atan2(-ux * dir, -uz * dir);
    // Galvanized steel stanchion pole
    props.cyl(0.09, 0.11, 3.35, px, py + 1.67, pz, '#636c74', 6);
    // Horizontal gooseneck arm reaching over court
    const armX = px - ux * dir * 0.55, armZ = pz - uz * dir * 0.55;
    props.box(0.14, 0.14, 1.15, armX, py + 3.25, armZ, '#636c74', faceYaw);
    // Acrylic backboard + shooter's box
    const bbX = px - ux * dir * 1.12, bbZ = pz - uz * dir * 1.12;
    props.box(1.82, 1.08, 0.07, bbX, py + 3.42, bbZ, '#eef2f5', faceYaw);
    props.box(0.62, 0.46, 0.09, bbX, py + 3.22, bbZ, '#c8422c', faceYaw);
    // Bright orange rim + crisp white net cylinder
    const rimX = bbX - ux * dir * 0.34, rimZ = bbZ - uz * dir * 0.34;
    props.cyl(0.24, 0.24, 0.06, rimX, py + 3.05, rimZ, '#eb5b25', 8);
    props.cyl(0.22, 0.13, 0.42, rimX, py + 2.82, rimZ, '#f0f2ee', 7);
  }
}

function addBleachers(props, world, x, z, width, tiers, faceDirZ, hasPressBox = false) {
  const y0 = world.ground(x, z) + 0.22;
  const yaw = faceDirZ > 0 ? 0 : Math.PI;
  // Support steel bents beneath bleachers
  const depth = tiers * 0.85;
  const maxH = tiers * 0.58 + 0.6;
  for (let t = 0; t < tiers; t++) {
    const ty = y0 + 0.55 + t * 0.58;
    const tz = z - faceDirZ * (t * 0.85);
    // Aluminum seat plank + foot deck
    props.box(width, 0.12, 0.46, x, ty, tz, '#cfd5da', yaw);
    props.box(width, 0.10, 0.42, x, ty - 0.32, tz + faceDirZ * 0.32, '#8b9298', yaw);
  }
  // Slim open steel support columns under rear & mid bleachers (no heavy dark solid walls)
  for (let dx = -width * 0.46; dx <= width * 0.46 + 0.1; dx += width / 6) {
    props.cyl(0.08, 0.08, maxH * 0.82, x + dx, y0 + maxH * 0.41, z - faceDirZ * (depth - 0.35), '#505860', 5);
    props.cyl(0.07, 0.07, maxH * 0.45, x + dx, y0 + maxH * 0.22, z - faceDirZ * (depth * 0.48), '#505860', 5);
  }
  // Open rear safety guardrail (top & mid horizontal bars)
  props.box(width + 0.2, 0.09, 0.08, x, y0 + maxH + 0.82, z - faceDirZ * (depth - 0.1), '#5c646c', yaw);
  props.box(width + 0.2, 0.07, 0.06, x, y0 + maxH + 0.36, z - faceDirZ * (depth - 0.1), '#5c646c', yaw);

  // Optional Home Press Box centered atop rear of bleachers
  if (hasPressBox) {
    const pbZ = z - faceDirZ * (depth + 1.2);
    const pbY = y0 + maxH + 1.7;
    props.box(14.0, 3.2, 3.6, x, pbY, pbZ, '#7c2b2c', yaw); // WLHS crimson siding
    props.box(14.8, 0.4, 4.4, x, pbY + 1.75, pbZ, '#3c4248', yaw); // cantilevered roof
    // Glazed broadcast windows facing the field
    props.box(12.2, 1.45, 0.18, x, pbY + 0.25, pbZ + faceDirZ * 1.82, '#5a788c', yaw);
    // Twin support legs down to ground
    for (const sx of [-5.8, 5.8]) {
      props.box(0.55, maxH + 0.6, 0.55, x + sx, y0 + (maxH + 0.6) * 0.5, pbZ, '#4a525a', yaw);
    }
  }
}

// ============================================================================
// MAIN BUILDER
// ============================================================================
export function buildSportsFields(scene, world) {
  const areas = world.areas || [];
  const pitches = [];
  for (let i = 0; i < areas.length; i++) {
    if (areas[i][0] === 'pitch') pitches.push({ idx: i, ring: areas[i][1] });
  }

  // Shared procedural CanvasTextures (6 lightweight textures total!)
  const purdueFootballTex = createPurdueFootballTexture();
  const bandFieldTex = createHullBandFieldTexture();
  const trackTex = createTrackAndFieldTexture();
  const rankinTex = createRankinTrackTexture();
  const softballTex = createSoftballDiamondTexture();
  const tennisTex = createTennisCourtTexture();
  const sandTex = createVolleyballSandTexture();
  const doubleSandTex = createDoubleVolleyballSandTexture();
  const bballTex = createBasketballCourtTexture();

  const footballMat = purdueFootballTex ? makeSurfaceMaterial(purdueFootballTex, { roughness: 0.92 }) : null;
  const rohrmanFieldMat = purdueFootballTex
    ? new T.MeshStandardMaterial({
        map: purdueFootballTex,
        emissiveMap: purdueFootballTex,
        emissive: new T.Color('#eef5ff'),
        emissiveIntensity: 0,
        roughness: 0.90,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        side: T.DoubleSide,
      })
    : null;
  const bandMat = bandFieldTex ? makeSurfaceMaterial(bandFieldTex, { roughness: 0.88 }) : null;
  const trackMat = trackTex ? makeSurfaceMaterial(trackTex, { roughness: 0.85, transparent: true, alphaTest: 0.15 }) : null;
  const rankinMat = rankinTex ? makeSurfaceMaterial(rankinTex, { roughness: 0.84, transparent: true, alphaTest: 0.15 }) : null;
  const softballMat = softballTex ? makeSurfaceMaterial(softballTex, { roughness: 0.92, transparent: true, alphaTest: 0.15 }) : null;
  const tennisMat = tennisTex ? makeSurfaceMaterial(tennisTex, { roughness: 0.78 }) : null;
  const sandMat = sandTex ? makeSurfaceMaterial(sandTex, { roughness: 0.96 }) : null;
  const doubleSandMat = doubleSandTex ? makeSurfaceMaterial(doubleSandTex, { roughness: 0.96 }) : null;
  const bballMat = bballTex ? makeSurfaceMaterial(bballTex, { roughness: 0.82 }) : null;

  // Organize into 6 spatially-culled clusters so Engineering Fountain / State St pay ZERO cost!
  const clusters = {
    rossAde: { group: new T.Group(), props: makePropBatch(), nets: [], x: -345, z: -760, radius: 740 },
    wlhsTrack: { group: new T.Group(), props: makePropBatch(), nets: [], x: 172, z: -668, radius: 540 },
    rankinTrack: { group: new T.Group(), props: makePropBatch(), nets: [], x: -752, z: -202, radius: 500 },
    corecWest: { group: new T.Group(), props: makePropBatch(), nets: [], x: -960, z: -20, radius: 600 },
    pickettPark: { group: new T.Group(), props: makePropBatch(), nets: [], x: -1335, z: -255, radius: 420 },
    campusMisc: { group: new T.Group(), props: makePropBatch(), nets: [], x: 750, z: -250, radius: 980 },
  };
  clusters.rossAde.group.name = 'Athletics Fields (Ross-Ade & Bimel)';
  clusters.wlhsTrack.group.name = 'West Lafayette Track & Field';
  clusters.rankinTrack.group.name = 'Dave Rankin Track & Field Complex';
  clusters.corecWest.group.name = 'CoRec & Hull Outdoor Courts';
  clusters.pickettPark.group.name = 'Pickett Memorial Park & Sand Volleyball';
  clusters.campusMisc.group.name = 'Campus Neighborhood Courts';

  const glowParts = [];
  const rankinGlowParts = [];
  const pickettGlowParts = [];
  const rankinGlowMats = [];
  function addGlow(w, h, d, x, y, z, yaw = 0, target = glowParts) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    const ni = g.toNonIndexed();
    g.dispose();
    target.push(ni);
  }

  // ---- DAVE RANKIN TRACK & FIELD COMPLEX (1205 W. Stadium Ave., directly behind CoRec) ----
  // Exact 400m 9-lane NCAA oval centered at (-752.0, -202.5), aligned N-S (86m E-W x 183m N-S),
  // framing the real OSM steeplechase water pit (#755 at -751, -278.3) and west grandstand steps.
  {
    const rCx = -752.0, rCz = -202.5;
    const rY = world.ground(rCx, rCz) + 0.22;
    const rp = clusters.rankinTrack.props;

    if (rankinMat) {
      // U runs North -> South (0, +1), V runs East -> West (-1, 0) so bottom of UV maps to West homestretch
      const rankinMesh = new T.Mesh(
        drapedQuad(world, rCx, rCz, 184.0, 88.0, 0, 1, -1, 0, 8, 4, 0.27),
        rankinMat
      );
      rankinMesh.name = 'Dave Rankin 400m Track Surface';
      rankinMesh.receiveShadow = true;
      rankinMesh.matrixAutoUpdate = false;
      rankinMesh.updateMatrix();
      clusters.rankinTrack.group.add(rankinMesh);
    }

    // West Main Grandstand (66m N-S along x=-799..-807 facing East +X over homestretch & finish line)
    const gsX = -798.2, gsZ = -194.0, gsLen = 66.0, gsTiers = 8;
    const gsDepth = gsTiers * 0.88;
    const gsMaxH = gsTiers * 0.6 + 0.65;
    for (let t = 0; t < gsTiers; t++) {
      const ty = rY + 0.58 + t * 0.6;
      const tx = gsX - t * 0.88;
      rp.box(0.46, 0.12, gsLen, tx, ty, gsZ, t % 2 === 0 ? '#d2d7dc' : '#cfb991');
      rp.box(0.42, 0.1, gsLen, tx + 0.34, ty - 0.32, gsZ, '#8a9198');
    }
    // Purdue Black & Old Gold front wall skirt along homestretch
    rp.box(0.35, 1.05, gsLen + 0.4, gsX + 0.65, rY + 0.52, gsZ, '#23262b');
    rp.box(0.4, 0.18, gsLen + 0.6, gsX + 0.65, rY + 1.12, gsZ, '#cfb991');
    // Slim open steel bents & rear guardrails
    for (let dz = -gsLen * 0.46; dz <= gsLen * 0.46 + 0.1; dz += gsLen / 8) {
      rp.cyl(0.09, 0.09, gsMaxH * 0.84, gsX - gsDepth + 0.3, rY + gsMaxH * 0.42, gsZ + dz, '#495058', 5);
      rp.cyl(0.08, 0.08, gsMaxH * 0.46, gsX - gsDepth * 0.48, rY + gsMaxH * 0.23, gsZ + dz, '#495058', 5);
    }
    rp.box(0.08, 0.09, gsLen + 0.2, gsX - gsDepth, rY + gsMaxH + 0.85, gsZ, '#586068');
    rp.box(0.06, 0.07, gsLen + 0.2, gsX - gsDepth, rY + gsMaxH + 0.38, gsZ, '#586068');

    // Elevated Boilermaker Press Box & Rooftop Viewing Deck centered atop West Grandstand
    const pbX = gsX - gsDepth - 1.5, pbY = rY + gsMaxH + 1.85;
    rp.box(4.2, 3.5, 19.5, pbX, pbY, gsZ, '#7e473b'); // Purdue brick press-box shell
    rp.box(4.8, 0.42, 20.4, pbX, pbY + 1.9, gsZ, '#252930'); // dark roof slab
    rp.box(4.9, 0.22, 20.6, pbX, pbY + 2.22, gsZ, '#cfb991'); // Old Gold fascia
    rp.box(0.2, 1.65, 16.5, pbX + 2.12, pbY + 0.25, gsZ, '#5a788c'); // panoramic timing windows
    // Rooftop camera/officials viewing deck railing
    rp.box(0.08, 0.95, 18.0, pbX + 2.1, pbY + 2.75, gsZ, '#586068');
    for (const dz of [-8.2, 0, 8.2]) {
      rp.box(0.6, gsMaxH + 0.6, 0.6, pbX, rY + (gsMaxH + 0.6) * 0.5, gsZ + dz, '#454c54');
    }

    // North-End Electronic Purdue Track & Field Scoreboard (-752, -298, facing South into stadium)
    const sbX = rCx, sbZ = -298.5;
    const sbY = world.ground(sbX, sbZ) + 0.22;
    rp.cyl(0.22, 0.28, 8.2, sbX - 5.2, sbY + 4.1, sbZ, '#2c323a', 6);
    rp.cyl(0.22, 0.28, 8.2, sbX + 5.2, sbY + 4.1, sbZ, '#2c323a', 6);
    rp.box(15.6, 5.4, 0.9, sbX, sbY + 7.2, sbZ, '#1d2026');
    rp.box(16.2, 0.5, 1.0, sbX, sbY + 10.1, sbZ, '#cfb991');
    const rankinBoardTex = makeCanvasTexture(512, 192, (ctx, w, h) => {
      ctx.fillStyle = '#14171d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cfb991';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = '#181a1f';
      ctx.font = '900 20px "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DAVE RANKIN TRACK & FIELD', w / 2, 17);
      ctx.fillStyle = '#cfb991';
      ctx.font = '800 22px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('PURDUE BOILERMAKERS', w / 2, 62);
      ctx.fillStyle = '#f2c96d';
      ctx.font = '900 46px monospace';
      ctx.fillText('400M  ·  45.12', w / 2, 122);
      ctx.fillStyle = '#c8d0d8';
      ctx.font = '700 18px monospace';
      ctx.fillText('LANE 4  PURDUE   ·   WIND +0.4', w / 2, 168);
    });
    if (rankinBoardTex) {
      const sbMat = new T.MeshStandardMaterial({
        map: rankinBoardTex,
        emissiveMap: rankinBoardTex,
        emissive: new T.Color('#ffffff'),
        emissiveIntensity: 0.35,
        roughness: 0.45,
      });
      const sbFace = new T.Mesh(new T.PlaneGeometry(14.6, 4.7), sbMat);
      sbFace.position.set(sbX, sbY + 7.2, sbZ + 0.52);
      sbFace.name = 'Rankin Track Scoreboard Face';
      clusters.rankinTrack.group.add(sbFace);
      rankinGlowMats.push({ mat: sbMat, day: 0.32, night: 1.05 });
    }

    // 4 Towering Stadium Floodlight Masts around Rankin Track corners
    for (const [lx, lz, yaw] of [
      [rCx - 48, rCz - 64, 0.72],
      [rCx + 48, rCz - 64, -0.72],
      [rCx - 48, rCz + 64, Math.PI - 0.72],
      [rCx + 48, rCz + 64, Math.PI + 0.72],
    ]) {
      const ly = world.ground(lx, lz) + 0.22;
      rp.cyl(0.24, 0.42, 24.5, lx, ly + 12.25, lz, '#666e76', 6);
      rp.box(6.4, 2.2, 0.55, lx, ly + 24.5, lz, '#292f36', yaw);
      addGlow(5.8, 1.65, 0.28, lx + Math.sin(yaw) * 0.35, ly + 24.5, lz + Math.cos(yaw) * 0.35, yaw, rankinGlowParts);
    }

    // Steeplechase Barrier Timber Hurdle right at the south rim of the real OSM water pit (#755)
    const stY = world.ground(-751.0, -276.0) + 0.26;
    rp.box(3.8, 0.18, 0.16, -751.0, stY + 0.88, -276.0, '#f4f6f4');
    rp.box(3.8, 0.08, 0.18, -751.0, stY + 0.88, -276.0, '#1e2228');
    for (const sx of [-1.6, 1.6]) {
      rp.box(0.12, 0.92, 0.72, -751.0 + sx, stY + 0.46, -276.0, '#d8dde2');
    }

    // South D-Zone High-Jump Pit (Purdue Black & Old Gold landing mat + uprights + crossbar)
    const hjX = rCx, hjZ = -132.0;
    rp.box(6.2, 0.75, 4.2, hjX, rY + 0.38, hjZ, '#24272d');
    rp.box(6.3, 0.14, 4.3, hjX, rY + 0.80, hjZ, '#cfb991');
    for (const sx of [-2.4, 2.4]) {
      rp.cyl(0.04, 0.05, 2.5, hjX + sx, rY + 1.25, hjZ - 2.35, '#dce2e8', 5);
    }
    rp.box(4.9, 0.05, 0.05, hjX, rY + 2.05, hjZ - 2.35, '#e84133');

    // Pole-Vault Landing Pit & Standards beside High Jump
    const pvX = rCx + 15.0, pvZ = -136.0;
    rp.box(6.5, 0.9, 5.2, pvX, rY + 0.45, pvZ, '#24272d');
    rp.box(6.6, 0.16, 5.3, pvX, rY + 0.96, pvZ, '#cfb991');
    for (const sx of [-2.5, 2.5]) {
      rp.cyl(0.045, 0.06, 5.4, pvX + sx, rY + 2.7, pvZ - 2.8, '#dce2e8', 5);
    }
    rp.box(5.1, 0.05, 0.05, pvX, rY + 4.9, pvZ - 2.8, '#f0c82e');

    // North-Central Infield Hammer / Discus Throwing Cage (curved dark-steel stanchions)
    const cgX = rCx, cgZ = -236.0;
    for (let i = 0; i < 7; i++) {
      const ang = Math.PI * 0.78 + (i / 6) * Math.PI * 1.44;
      const px = cgX + Math.sin(ang) * 4.4;
      const pz = cgZ + Math.cos(ang) * 4.4;
      rp.cyl(0.07, 0.08, 6.8, px, rY + 3.4, pz, '#343b42', 5);
    }

    // 7 Competition Track Hurdles lined along West homestretch lanes (x = -792..-784)
    for (let h = 0; h < 7; h++) {
      const hz = -168.0 - h * 9.5;
      for (const hx of [-790.2, -787.4, -784.6]) {
        rp.box(1.18, 0.14, 0.08, hx, rY + 0.96, hz, '#f4f6f4');
        rp.box(0.56, 0.14, 0.09, hx, rY + 0.96, hz, '#22262c');
        rp.box(0.06, 0.92, 0.5, hx - 0.56, rY + 0.46, hz, '#cfd5da');
        rp.box(0.06, 0.92, 0.5, hx + 0.56, rY + 0.46, hz, '#cfd5da');
      }
    }

    // South CoRec-Facing Entrance Archway ("RANKIN TRACK & FIELD") & perimeter dark fence posts
    const gateZ = -107.0;
    rp.box(1.1, 4.4, 1.1, rCx - 5.2, rY + 2.2, gateZ, '#82473a');
    rp.box(1.1, 4.4, 1.1, rCx + 5.2, rY + 2.2, gateZ, '#82473a');
    rp.box(11.8, 0.85, 0.8, rCx, rY + 4.35, gateZ, '#23262b');
    rp.box(12.0, 0.22, 0.9, rCx, rY + 4.86, gateZ, '#cfb991');
    for (let fx = -792; fx <= -712; fx += 8) {
      if (Math.abs(fx - rCx) < 6) continue;
      rp.cyl(0.045, 0.05, 1.85, fx, rY + 0.92, gateZ, '#2a3036', 5);
    }
    rp.box(34.0, 0.06, 0.06, rCx - 23.0, rY + 1.75, gateZ, '#2a3036');
    rp.box(34.0, 0.06, 0.06, rCx + 23.0, rY + 1.75, gateZ, '#2a3036');
  }

  for (const { idx, ring } of pitches) {
    if (ring.length < 4) continue;
    const rect = parseRectRing(ring);
    const { cx, cz, lenU, lenV, ux, uz, vx, vz, yawU } = rect;

    // 1. ROSS-ADE ROHRMAN FIELD (#713)
    if (idx === 713) {
      if (rohrmanFieldMat) {
        const mesh = new T.Mesh(drapedQuad(world, cx, cz, lenU + 4, lenV + 4, ux, uz, vx, vz, 12, 6, 0.28), rohrmanFieldMat);
        mesh.name = 'Rohrman Field Turf';
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        clusters.rossAde.group.add(mesh);
        rankinGlowMats.push({ mat: rohrmanFieldMat, day: 0.0, night: 0.68 });
      }
      // Regulation NCAA yellow goalposts at North & South end lines
      for (const dir of [-1, 1]) {
        const gx = cx + ux * (lenU * 0.5) * dir;
        const gz = cz + uz * (lenU * 0.5) * dir;
        addFootballGoalpost(clusters.rossAde.props, world, gx, gz, -ux * dir, -uz * dir);
      }
      addPylons(clusters.rossAde.props, world, rect);
      // Team sideline bench areas & heated tents on East & West aprons
      for (const side of [-1, 1]) {
        const sx = cx + vx * (lenV * 0.5 + 3.8) * side;
        const sz = cz + vz * (lenV * 0.5 + 3.8) * side;
        const sy = world.ground(sx, sz) + 0.25;
        clusters.rossAde.props.box(0.65, 0.52, 24.0, sx, sy + 0.26, sz, '#c8cfd6', yawU);
        // Purdue Old Gold & Black medical/coach canopy tent
        clusters.rossAde.props.box(3.0, 2.5, 4.2, sx + vx * side * 2.2, sy + 1.3, sz + vz * side * 2.2, '#23262b', yawU);
        clusters.rossAde.props.box(3.2, 0.35, 4.4, sx + vx * side * 2.2, sy + 2.65, sz + vz * side * 2.2, '#cfb991', yawU);
      }
      continue;
    }

    // 2. PURDUE FOOTBALL BIMEL OUTDOOR PRACTICE FIELDS (#714, #715)
    if (idx === 714 || idx === 715) {
      if (footballMat) {
        const mesh = new T.Mesh(drapedQuad(world, cx, cz, lenU + 2, lenV + 2, ux, uz, vx, vz, 12, 6, 0.28), footballMat);
        mesh.name = `Bimel Practice Field ${idx}`;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        clusters.rossAde.group.add(mesh);
      }
      for (const dir of [-1, 1]) {
        const gx = cx + ux * (lenU * 0.5) * dir;
        const gz = cz + uz * (lenU * 0.5) * dir;
        addFootballGoalpost(clusters.rossAde.props, world, gx, gz, -ux * dir, -uz * dir);
        // Tall black endzone ball-stop netting stanchions
        for (const nv of [-14, 0, 14]) {
          const nx = gx + ux * dir * 3.5 + vx * nv;
          const nz = gz + uz * dir * 3.5 + vz * nv;
          const ny = world.ground(nx, nz) + 0.22;
          clusters.rossAde.props.cyl(0.11, 0.14, 10.5, nx, ny + 5.25, nz, '#252930', 6);
        }
      }
      addPylons(clusters.rossAde.props, world, rect);
      // Coach camera/filming tower between the two practice fields (once)
      if (idx === 714) {
        const tx = -293.8, tz = -939.5;
        const ty = world.ground(tx, tz) + 0.22;
        for (const [ox, oz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
          clusters.rossAde.props.cyl(0.08, 0.1, 11.0, tx + ox, ty + 5.5, tz + oz, '#596169', 5);
        }
        clusters.rossAde.props.box(3.2, 0.25, 3.2, tx, ty + 11.0, tz, '#383f47');
        clusters.rossAde.props.box(3.4, 1.0, 0.12, tx, ty + 11.55, tz + 1.55, '#cfb991');
        clusters.rossAde.props.box(3.4, 1.0, 0.12, tx, ty + 11.55, tz - 1.55, '#cfb991');
      }
      continue;
    }

    // 3. WEST LAFAYETTE JR/SR HIGH SCHOOL — GORDON STRALEY FIELD & 400M TRACK (#1098)
    if (idx === 1098) {
      if (trackMat) {
        // Full 400m 8-lane terracotta oval surrounding the 110m x 48.5m football field
        const trackMesh = new T.Mesh(
          drapedQuad(world, cx, cz, 178.0, 84.0, ux, uz, vx, vz, 6, 4, 0.27),
          trackMat
        );
        trackMesh.name = 'West Lafayette 400m Running Track';
        trackMesh.receiveShadow = true;
        trackMesh.matrixAutoUpdate = false;
        trackMesh.updateMatrix();
        clusters.wlhsTrack.group.add(trackMesh);
      }
      // Football goalposts on both ends
      for (const dir of [-1, 1]) {
        const gx = cx + ux * (lenU * 0.455) * dir;
        const gz = cz + uz * (lenU * 0.455) * dir;
        addFootballGoalpost(clusters.wlhsTrack.props, world, gx, gz, -ux * dir, -uz * dir);
      }
      // Home Bleachers + Press Box along North straightaway (facing South +Z), Visitor Bleachers South
      addBleachers(clusters.wlhsTrack.props, world, cx, cz - 46.5, 58.0, 7, 1, true);
      addBleachers(clusters.wlhsTrack.props, world, cx, cz + 46.0, 42.0, 5, -1, false);

      // 4 Tall Stadium Floodlight Poles around the track perimeter
      for (const [lx, lz, yaw] of [
        [cx - 56, cz - 46, 0.3],
        [cx + 56, cz - 46, -0.3],
        [cx - 56, cz + 46, Math.PI - 0.3],
        [cx + 56, cz + 46, Math.PI + 0.3],
      ]) {
        const ly = world.ground(lx, lz) + 0.22;
        clusters.wlhsTrack.props.cyl(0.22, 0.38, 22.0, lx, ly + 11.0, lz, '#707880', 6);
        clusters.wlhsTrack.props.box(5.8, 1.9, 0.5, lx, ly + 22.0, lz, '#2f353b', yaw);
        addGlow(5.2, 1.4, 0.25, lx, ly + 22.0, lz + (lz < cz ? 0.3 : -0.3), yaw);
      }

      // East-end High School Scoreboard ("WLHS RED DEVILS")
      const sbX = cx + 92.5, sbZ = cz;
      const sbY = world.ground(sbX, sbZ) + 0.22;
      clusters.wlhsTrack.props.cyl(0.18, 0.22, 7.2, sbX, sbY + 3.6, sbZ - 3.6, '#394048', 6);
      clusters.wlhsTrack.props.cyl(0.18, 0.22, 7.2, sbX, sbY + 3.6, sbZ + 3.6, '#394048', 6);
      clusters.wlhsTrack.props.box(0.6, 4.2, 11.5, sbX, sbY + 6.4, sbZ, '#7c1c22');
      clusters.wlhsTrack.props.box(0.7, 3.2, 10.2, sbX - 0.1, sbY + 6.2, sbZ, '#181c22');

      // Row of 5 red-and-white track hurdles on the South straightaway
      for (let h = 0; h < 5; h++) {
        const hx = cx - 28 + h * 10.0, hz = cz + 35.5;
        const hy = world.ground(hx, hz) + 0.27;
        clusters.wlhsTrack.props.box(0.1, 0.92, 1.15, hx, hy + 0.46, hz, '#e8ebec');
        clusters.wlhsTrack.props.box(0.12, 0.14, 1.18, hx, hy + 0.88, hz, '#b8252a');
      }
      continue;
    }

    // 4. HULL "ALL-AMERICAN" MARCHING BAND PRACTICE FIELD (#44)
    if (idx === 44) {
      if (bandMat) {
        const mesh = new T.Mesh(drapedQuad(world, cx, cz, lenU, lenV, ux, uz, vx, vz, 10, 5, 0.28), bandMat);
        mesh.name = 'Hull Marching Band Practice Field';
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        clusters.corecWest.group.add(mesh);
      }
      // Three steel Band Director observation towers along the South sideline (25-yd, 50-yd main, 25-yd)
      const southZ = cz + lenV * 0.5 + 3.0;
      const hullTowers = [
        { dx: -23.0, h: 8.6, deck: 7.0, w: 3.1, main: false },
        { dx: 0.0, h: 11.4, deck: 9.2, w: 4.2, main: true },
        { dx: 23.0, h: 8.6, deck: 7.0, w: 3.1, main: false },
      ];
      for (const tw of hullTowers) {
        const tx = cx + tw.dx;
        const tz = southZ;
        const ty = world.ground(tx, tz) + 0.22;
        const half = tw.w * 0.38;
        // Concrete pad + 4 steel corner legs
        clusters.corecWest.props.box(tw.w + 0.9, 0.22, tw.w + 0.9, tx, ty + 0.11, tz, '#a6a8a3');
        for (const [ox, oz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
          clusters.corecWest.props.cyl(0.09, 0.11, tw.h, tx + ox, ty + tw.h * 0.5, tz + oz, '#4e565e', 6);
        }
        // Mid landing + conductor platform + Purdue Old Gold rail facing field (-Z)
        clusters.corecWest.props.box(tw.w * 0.9, 0.2, tw.w * 0.9, tx, ty + tw.deck * 0.55, tz, '#626a72');
        clusters.corecWest.props.box(tw.w, 0.26, tw.w, tx, ty + tw.deck, tz, '#32383e');
        clusters.corecWest.props.box(tw.w + 0.1, 1.0, 0.14, tx, ty + tw.deck + 0.62, tz - tw.w * 0.5, '#cfb991');
        clusters.corecWest.props.box(tw.w + 0.1, 1.0, 0.14, tx, ty + tw.deck + 0.62, tz + tw.w * 0.5, '#cfb991');
        if (tw.main) {
          clusters.corecWest.props.box(tw.w + 0.6, 0.28, tw.w + 0.6, tx, ty + tw.h + 0.14, tz, '#252930');
          // Twin PA speaker horns aimed North (-Z) across the black asphalt rehearsal field
          for (const ox of [-1.3, 1.3]) {
            clusters.corecWest.props.box(0.55, 0.42, 0.6, tx + ox, ty + tw.h - 0.3, tz - tw.w * 0.54, '#d8dde2');
          }
        }
      }
      continue;
    }

    // 5. COREC / BLACK & GOLD INTRAMURAL SOFTBALL / BASEBALL DIAMOND (#39)
    if (idx === 39) {
      // Exact bounding square from NW home plate (-1137, -211) fanning SE to (-1069, -145)
      const dCx = -1103.5, dCz = -178.0;
      if (softballMat) {
        const mesh = new T.Mesh(drapedQuad(world, dCx, dCz, 68.5, 68.5, 1, 0, 0, 1, 8, 8, 0.28), softballMat);
        mesh.name = 'CoRec Softball Diamond';
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        clusters.corecWest.group.add(mesh);
      }
      // 3D Chain-link backstop behind home plate (-1133, -207)
      const hx = -1134.8, hz = -208.8;
      const hy = world.ground(hx, hz) + 0.22;
      for (const [ox, oz, ang] of [
        [-2.2, 1.6, 0.78],
        [0, -1.8, 0.78],
        [2.8, -2.6, 0.1],
      ]) {
        clusters.corecWest.props.cyl(0.08, 0.09, 5.4, hx + ox, hy + 2.7, hz + oz, '#485058', 5);
        clusters.corecWest.props.box(4.8, 4.6, 0.08, hx + ox, hy + 2.5, hz + oz, '#3a4248', ang);
      }
      // Covered 1st-base & 3rd-base Team Dugouts
      for (const [dx, dz, yaw] of [
        [-1114.0, -212.8, 0],
        [-1139.2, -188.0, Math.PI * 0.5],
      ]) {
        const dy = world.ground(dx, dz) + 0.22;
        clusters.corecWest.props.box(9.2, 2.3, 2.4, dx, dy + 1.15, dz, '#68594b', yaw);
        clusters.corecWest.props.box(9.8, 0.24, 3.0, dx, dy + 2.42, dz, '#40484e', yaw);
      }
      // Bright yellow outfield foul poles at East & South fence corners
      for (const [fx, fz] of [
        [-1071.5, -209.5],
        [-1136.0, -146.5],
      ]) {
        const fy = world.ground(fx, fz) + 0.22;
        clusters.corecWest.props.cyl(0.09, 0.11, 7.2, fx, fy + 3.6, fz, '#f0c82e', 6);
      }
      continue;
    }

    // 6. EIGHT OUTDOOR TENNIS COURTS (#51, #186-#190 CoRec; #1203-#1204 WLHS NE)
    if ([51, 186, 187, 188, 189, 190, 1203, 1204].includes(idx)) {
      const target = idx >= 1200 ? clusters.campusMisc : clusters.corecWest;
      if (tennisMat) {
        // Tennis court texture is vertical (256x512 -> long axis along V), so pass lenV along U, lenU along V
        const mesh = new T.Mesh(
          drapedQuad(world, cx, cz, lenV + 0.8, lenU + 0.8, vx, vz, ux, uz, 2, 3, 0.27),
          tennisMat
        );
        mesh.name = `Tennis Court ${idx}`;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        target.group.add(mesh);
      }
      addTennisNet(target.props, target.nets, world, rect);
      continue;
    }

    // 7. FOUR COREC SAND VOLLEYBALL COURTS (#50, #191, #192, #193)
    if ([50, 191, 192, 193].includes(idx)) {
      if (sandMat) {
        const mesh = new T.Mesh(
          drapedQuad(world, cx, cz, lenV + 0.6, lenU + 0.6, vx, vz, ux, uz, 2, 2, 0.27),
          sandMat
        );
        mesh.name = `Sand Volleyball Court ${idx}`;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        clusters.corecWest.group.add(mesh);
      }
      addVolleyballNet(clusters.corecWest.props, clusters.corecWest.nets, world, rect);
      continue;
    }

    // 8. SIX OUTDOOR BASKETBALL COURTS (#40, #41 CoRec/TREC; #645, #1125, #1257, #1266)
    if ([40, 41, 645, 1125, 1257, 1266].includes(idx)) {
      const target = idx <= 41 ? clusters.corecWest : clusters.campusMisc;
      if (bballMat) {
        const mesh = new T.Mesh(
          drapedQuad(world, cx, cz, lenU, lenV, ux, uz, vx, vz, 3, 2, 0.27),
          bballMat
        );
        mesh.name = `Basketball Court ${idx}`;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        target.group.add(mesh);
      }
      addBasketballHoops(target.props, world, rect);
      continue;
    }

    // 9. PICKETT MEMORIAL PARK LIGHTED SAND VOLLEYBALL COURTS (#43: 2 side-by-side N-S beach courts)
    if (idx === 43) {
      const pk = clusters.pickettPark;
      if (doubleSandMat) {
        const mesh = new T.Mesh(
          drapedQuad(world, cx, cz, lenU + 0.6, lenV + 0.6, ux, uz, vx, vz, 3, 2, 0.27),
          doubleSandMat
        );
        mesh.name = 'Pickett Park Sand Volleyball Courts';
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        pk.group.add(mesh);
      }
      // Raised weathered timber perimeter curb around the 30.1m x 23.9m sand pit
      const hw = lenU * 0.5 + 0.22;
      const hd = lenV * 0.5 + 0.22;
      const cy = world.ground(cx, cz) + 0.24;
      for (const s of [-hd, hd]) {
        pk.props.box(lenU + 0.6, 0.18, 0.22, cx + vx * s, cy + 0.09, cz + vz * s, '#6c543c', Math.atan2(vx, vz));
      }
      for (const s of [-hw, hw]) {
        pk.props.box(0.22, 0.18, lenV + 0.6, cx + ux * s, cy + 0.09, cz + uz * s, '#6c543c', Math.atan2(vx, vz));
      }
      // Two side-by-side regulation N-S volleyball nets (matching the 4 net posts visible on satellite)
      const netSpan = 9.4;
      const netYaw = Math.atan2(vx, vz); // plane width runs along U (E-W), facing N-S
      for (const sideOff of [-lenU * 0.23, lenU * 0.23]) {
        const ncx = cx + ux * sideOff;
        const ncz = cz + uz * sideOff;
        const halfW = netSpan * 0.52;
        for (const s of [-halfW, halfW]) {
          const px = ncx + ux * s;
          const pz = ncz + uz * s;
          const py = world.ground(px, pz) + 0.22;
          pk.props.cyl(0.065, 0.065, 2.55, px, py + 1.27, pz, '#c8cfd4', 6);
        }
        const ncy = world.ground(ncx, ncz) + 0.22;
        pk.props.box(netSpan * 1.04, 0.09, 0.05, ncx, ncy + 2.38, ncz, '#f5f6f3', netYaw);
        pk.props.box(netSpan * 1.04, 0.07, 0.05, ncx, ncy + 1.48, ncz, '#f5f6f3', netYaw);
        const ng = new T.PlaneGeometry(netSpan * 1.02, 0.85).rotateY(netYaw).translate(ncx, ncy + 1.92, ncz).toNonIndexed();
        pk.nets.push(ng);
        for (const s of [-netSpan * 0.44, netSpan * 0.44]) {
          pk.props.cyl(0.025, 0.025, 1.25, ncx + ux * s, ncy + 2.55, ncz + uz * s, '#d83b2e', 5);
        }
      }
      continue;
    }

    // 10. MULTI-SPORT RECREATION PAD (#1256 East)
    if (idx === 1256) {
      if (bballMat) {
        const mesh = new T.Mesh(
          drapedQuad(world, cx, cz, lenU, lenV, ux, uz, vx, vz, 3, 3, 0.27),
          bballMat
        );
        mesh.name = `Rec Multi-Sport Pad ${idx}`;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        clusters.campusMisc.group.add(mesh);
      }
      addBasketballHoops(clusters.campusMisc.props, world, rect);
    }
  }

  // ---- PICKETT MEMORIAL PARK & PURDUE ARBORETUM (W. Stadium Ave. & McCormick Rd.) ----
  // Satellite-verified park architecture inside west map edge (x >= -1371.5):
  // meandering stone drainage creek/swale, circular outdoor fitness & creekside seating pods,
  // Pickett Memorial Park welcome sign, Dean Pickett 1971 memorial boulder, Purdue Arboretum red steel
  // sculpture, picnic tables & benches, Cattail Trailhead post, and athletic floodlight masts.
  {
    const pk = clusters.pickettPark;
    const pp = pk.props;

    // Terrain-conforming flat polygon helpers merged into pk.props (0 extra draw calls)
    const addDrapedDisc = (cx, cz, radius, segs, color, lift = 0.25) => {
      const positions = [];
      const cy = world.ground(cx, cz) + lift;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const x0 = cx + Math.cos(a0) * radius, z0 = cz + Math.sin(a0) * radius;
        const x1 = cx + Math.cos(a1) * radius, z1 = cz + Math.sin(a1) * radius;
        positions.push(
          cx, cy, cz,
          x1, world.ground(x1, z1) + lift, z1,
          x0, world.ground(x0, z0) + lift, z0
        );
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.computeVertexNormals();
      pp.add(g, color);
    };

    const addDrapedRibbon = (pts, halfWidth, color, lift = 0.26) => {
      const positions = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len, nz = dx / len;
        const hw = typeof halfWidth === 'function' ? halfWidth(i, pts.length) : halfWidth;
        const p0x = ax - nx * hw, p0z = az - nz * hw;
        const p1x = ax + nx * hw, p1z = az + nz * hw;
        const p2x = bx - nx * hw, p2z = bz - nz * hw;
        const p3x = bx + nx * hw, p3z = bz + nz * hw;
        const y0 = world.ground(p0x, p0z) + lift;
        const y1 = world.ground(p1x, p1z) + lift;
        const y2 = world.ground(p2x, p2z) + lift;
        const y3 = world.ground(p3x, p3z) + lift;
        // Counter-clockwise when viewed from +Y so normals point straight UP
        positions.push(
          p0x, y0, p0z, p1x, y1, p1z, p2x, y2, p2z,
          p1x, y1, p1z, p3x, y3, p3z, p2x, y2, p2z
        );
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.computeVertexNormals();
      pp.add(g, color);
    };

    const addBoulder = (x, z, sx, sy, sz, color = '#7d7a73', yaw = 0) => {
      const g = new T.DodecahedronGeometry(0.55, 0);
      g.scale(sx, sy, sz);
      if (yaw) g.rotateY(yaw);
      g.translate(x, world.ground(x, z) + 0.22 + sy * 0.34, z);
      pp.add(g, color);
    };

    // 1. Meandering stone-lined drainage creek / swale + feeder branch from service-drive culvert
    const mainCreek = [
      [-1287.5, -308.5], [-1296.0, -303.0], [-1304.0, -295.5], [-1311.5, -288.0],
      [-1319.0, -280.0], [-1325.0, -271.5], [-1333.5, -267.0], [-1339.5, -258.0],
      [-1347.5, -252.0], [-1355.5, -245.0], [-1363.0, -236.0], [-1371.0, -225.0],
    ];
    const lotFeeder = [
      [-1331.5, -283.5], [-1329.5, -278.5], [-1327.0, -273.5], [-1325.0, -271.5],
    ];
    // Wide rocky riprap bank bed + narrow clear dark stream channel down the center
    addDrapedRibbon(mainCreek, 2.2, '#757065', 0.256);
    addDrapedRibbon(mainCreek, 1.0, '#2e4954', 0.270);
    addDrapedRibbon(lotFeeder, 1.45, '#757065', 0.256);
    addDrapedRibbon(lotFeeder, 0.62, '#2e4954', 0.270);

    // Concrete culvert headwalls at W Stadium Ave (-1287.5, -308.5) & service drive (-1331.5, -283.5)
    for (const [cx, cz, yaw] of [
      [-1287.5, -308.5, -0.55],
      [-1331.5, -283.5, 0.35],
    ]) {
      const cy = world.ground(cx, cz) + 0.22;
      pp.box(3.0, 1.05, 0.55, cx, cy + 0.45, cz, '#a8a59c', yaw);
      pp.box(3.2, 0.16, 0.68, cx, cy + 1.02, cz, '#bdb9b0', yaw);
      pp.cyl(0.36, 0.36, 0.62, cx, cy + 0.36, cz, '#1c2024', 8, Math.PI * 0.5, yaw);
    }

    // Scattered natural faceted granite creekside boulders along the swale
    for (const [bx, bz, sx, sy, sz, yaw] of [
      [-1305.5, -293.0, 1.05, 0.58, 0.85, 0.4],
      [-1317.5, -281.8, 1.15, 0.64, 0.92, 1.1],
      [-1326.5, -269.5, 0.95, 0.52, 0.82, 2.2],
      [-1336.0, -263.0, 1.25, 0.68, 0.98, 0.8],
      [-1344.0, -254.5, 1.05, 0.58, 0.88, 1.7],
      [-1351.8, -248.5, 1.18, 0.64, 0.96, 0.3],
      [-1359.5, -239.5, 1.00, 0.55, 0.85, 2.5],
      [-1367.5, -230.0, 1.12, 0.60, 0.92, 1.3],
      [-1331.0, -279.0, 0.85, 0.48, 0.72, 0.9],
      [-1342.0, -257.5, 0.78, 0.44, 0.68, 2.0],
    ]) {
      addBoulder(bx, bz, sx, sy, sz, '#7d7a73', yaw);
    }

    // 2. Circular Concrete Outdoor Fitness Pod (-1364.5, -262.0) & Creekside Seating Pod (-1366.0, -249.0)
    // Connecting concrete walkway from parking lot south edge -> fitness pod -> seating pod
    const podWalk = [
      [-1364.5, -272.5], [-1364.5, -267.0], [-1364.5, -262.0], [-1365.2, -255.5], [-1366.0, -249.0],
    ];
    addDrapedRibbon(podWalk, 1.15, '#c5c1b8', 0.258);
    // Spur walk east to welcome sign & memorial boulder
    addDrapedRibbon([[-1364.5, -267.0], [-1358.5, -268.0], [-1350.0, -269.8]], 0.95, '#c5c1b8', 0.258);

    // Outdoor Fitness / Calisthenics Circular Pad (r = 5.2m)
    addDrapedDisc(-1364.5, -262.0, 5.45, 20, '#9f9b92', 0.252);
    addDrapedDisc(-1364.5, -262.0, 5.15, 20, '#cbc7be', 0.264);

    // 4 Authentic Dark-Steel Outdoor Fitness / Calisthenics Stations on the pad
    {
      const fy = world.ground(-1364.5, -262.0) + 0.26;
      // (a) Pull-up / calisthenics rig (NW quadrant)
      const rx = -1366.3, rz = -263.8;
      pp.cyl(0.06, 0.06, 2.45, rx - 0.9, fy + 1.22, rz, '#2c333a', 6);
      pp.cyl(0.06, 0.06, 2.15, rx + 0.9, fy + 1.07, rz, '#2c333a', 6);
      pp.cyl(0.06, 0.06, 2.45, rx, fy + 1.22, rz + 1.1, '#2c333a', 6);
      pp.box(1.9, 0.055, 0.055, rx, fy + 2.25, rz, '#cfb991');
      pp.box(1.2, 0.055, 0.055, rx - 0.45, fy + 2.38, rz + 0.55, '#cfb991', 0.85);
      // (b) Parallel dip bars (NE quadrant)
      const dx = -1362.5, dz = -263.2;
      for (const s of [-0.32, 0.32]) {
        pp.cyl(0.045, 0.045, 1.32, dx - 0.75, fy + 0.66, dz + s, '#2c333a', 6);
        pp.cyl(0.045, 0.045, 1.32, dx + 0.75, fy + 0.66, dz + s, '#2c333a', 6);
        pp.box(1.6, 0.05, 0.05, dx, fy + 1.32, dz + s, '#cfb991');
      }
      // (c) Inclined core / sit-up bench (SW quadrant)
      const bx = -1366.2, bz = -260.0;
      pp.cyl(0.05, 0.05, 0.78, bx - 0.55, fy + 0.39, bz, '#2c333a', 6);
      pp.cyl(0.05, 0.05, 0.46, bx + 0.55, fy + 0.23, bz, '#2c333a', 6);
      pp.box(1.5, 0.09, 0.46, bx, fy + 0.58, bz, '#464e56', 0.35, -0.22);
      // (d) Vertical fitness instruction / step station (SE quadrant)
      const sx = -1362.4, sz = -260.2;
      pp.cyl(0.06, 0.06, 1.85, sx, fy + 0.92, sz, '#2c333a', 6);
      pp.box(0.55, 0.42, 0.06, sx, fy + 1.62, sz, '#22262b', -0.45);
      pp.box(0.48, 0.34, 0.07, sx, fy + 1.62, sz, '#cfb991', -0.45);
    }

    // Creekside Circular Seating / Gathering Pod (r = 3.8m)
    addDrapedDisc(-1366.0, -249.0, 4.0, 18, '#9f9b92', 0.252);
    addDrapedDisc(-1366.0, -249.0, 3.75, 18, '#cbc7be', 0.264);

    // Helper: slatted cedar & black-steel park bench
    const addBench = (x, z, yaw) => {
      const y = world.ground(x, z) + 0.24;
      const sx = Math.sin(yaw), cz = Math.cos(yaw);
      // Seat slats & backrest
      pp.box(1.85, 0.07, 0.48, x, y + 0.46, z, '#8c623d', yaw);
      pp.box(1.85, 0.36, 0.06, x - sx * 0.22, y + 0.78, z - cz * 0.22, '#8c623d', yaw, -0.18);
      // Twin cast-iron legs
      const rx = cz, rz = -sx;
      for (const s of [-0.72, 0.72]) {
        pp.box(0.09, 0.46, 0.46, x + rx * s, y + 0.23, z + rz * s, '#25292e', yaw);
      }
    };

    // Helper: wooden picnic table with twin benches
    const addPicnicTable = (x, z, yaw) => {
      const y = world.ground(x, z) + 0.22;
      const sx = Math.sin(yaw), cz = Math.cos(yaw);
      // Tabletop
      pp.box(2.1, 0.08, 0.82, x, y + 0.76, z, '#946b45', yaw);
      // Twin side benches
      for (const side of [-0.74, 0.74]) {
        pp.box(2.1, 0.07, 0.32, x + sx * side, y + 0.45, z + cz * side, '#8b633f', yaw);
      }
      // Galvanized steel A-frame supports
      const rx = cz, rz = -sx;
      for (const s of [-0.75, 0.75]) {
        pp.box(0.07, 0.74, 1.52, x + rx * s, y + 0.37, z + rz * s, '#565e66', yaw);
      }
    };

    // Helper: park trash/recycling receptacle
    const addTrashBin = (x, z) => {
      const y = world.ground(x, z) + 0.24;
      pp.cyl(0.32, 0.30, 0.92, x, y + 0.46, z, '#293e32', 8);
      pp.cyl(0.34, 0.34, 0.09, x, y + 0.94, z, '#1e2428', 8);
    };

    // Furnish creekside seating pod (2 benches, 2 limestone seating boulders, trash bin)
    addBench(-1367.8, -250.3, 0.95);
    addBench(-1364.2, -247.5, -2.15);
    addTrashBin(-1363.2, -250.5);
    addBoulder(-1367.5, -247.2, 1.05, 0.56, 0.85, '#c2bcb0', 0.6);
    addBoulder(-1365.4, -251.5, 0.95, 0.52, 0.78, '#bdb7aa', 1.9);

    // Bench & trash bin beside the fitness pod
    addBench(-1359.0, -264.0, -1.35);
    addTrashBin(-1359.6, -262.3);

    // 3. Pickett Memorial Park Welcome Sign at parking-lot entrance (-1349.5, -269.8)
    {
      const sx = -1349.5, sz = -269.8, sy = world.ground(sx, sz) + 0.22;
      const yaw = -0.35; // faces SSW toward park visitors & lawn
      // Purdue brick & Indiana limestone monument plinth
      pp.box(2.75, 0.48, 0.66, sx, sy + 0.24, sz, '#864336', yaw);
      pp.box(2.88, 0.14, 0.76, sx, sy + 0.55, sz, '#cfc8ba', yaw);
      // Twin dark-bronze timber sign posts & sloped capstone header
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      for (const off of [-1.12, 1.12]) {
        pp.box(0.18, 1.72, 0.18, sx + rx * off, sy + 1.38, sz + rz * off, '#282c32', yaw);
      }
      pp.box(2.58, 0.14, 0.34, sx, sy + 2.26, sz, '#22262b', yaw);
      pp.box(2.64, 0.06, 0.38, sx, sy + 2.34, sz, '#cfb991', yaw);
      // Dark sign backing box
      pp.box(2.12, 1.04, 0.12, sx, sy + 1.56, sz, '#1c1f24', yaw);

      const signTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#181b20';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#cfb991';
        ctx.lineWidth = 4;
        ctx.strokeRect(7, 7, w - 14, h - 14);
        ctx.fillStyle = '#cfb991';
        ctx.font = '800 13px "Helvetica Neue", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PURDUE ARBORETUM', w / 2, 30);
        ctx.fillStyle = '#f5f2eb';
        ctx.font = '900 22px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('PICKETT', w / 2, 62);
        ctx.fillText('MEMORIAL PARK', w / 2, 88);
        ctx.fillStyle = '#b9a37b';
        ctx.font = '600 11px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('EST. 1971  ·  CATTAIL TRAIL', w / 2, 110);
      });
      if (signTex) {
        const signMat = new T.MeshStandardMaterial({
          map: signTex,
          emissiveMap: signTex,
          emissive: new T.Color('#fff5e0'),
          emissiveIntensity: 0.12,
          roughness: 0.55,
        });
        const nx = Math.sin(yaw), nz = Math.cos(yaw);
        for (const dir of [1, -1]) {
          const face = new T.Mesh(new T.PlaneGeometry(2.02, 0.96), signMat);
          face.position.set(sx + nx * 0.075 * dir, sy + 1.56, sz + nz * 0.075 * dir);
          face.rotation.y = dir > 0 ? yaw : yaw + Math.PI;
          face.name = 'Pickett Memorial Park Sign Face';
          face.matrixAutoUpdate = false;
          face.updateMatrix();
          pk.group.add(face);
        }
        rankinGlowMats.push({ mat: signMat, day: 0.1, night: 0.55 });
      }
    }

    // 4. Dean Pickett (1971) Memorial Glacial Boulder & Bronze Plaque (-1358.5, -268.0)
    {
      const mx = -1358.5, mz = -268.0, my = world.ground(mx, mz) + 0.22;
      addDrapedDisc(mx, mz, 1.45, 12, '#9c9689', 0.255);
      addBoulder(mx, mz, 1.48, 1.18, 1.16, '#7c7870', 0.42);
      // Angled brushed-bronze memorial plaque mounted on the glacial boulder face
      pp.box(0.56, 0.36, 0.06, mx + 0.20, my + 0.72, mz + 0.50, '#6e522d', 0.38, -0.38);
      pp.box(0.48, 0.28, 0.07, mx + 0.21, my + 0.72, mz + 0.51, '#c7a467', 0.38, -0.38);
    }

    // 5. Purdue Arboretum Red Folded-Steel Outdoor Sculpture (Kaikoo VI-inspired) (-1356.0, -258.5)
    {
      const ax = -1356.0, az = -258.5, ay = world.ground(ax, az) + 0.22;
      // Two-tier limestone & concrete sculpture plinth
      pp.box(2.5, 0.28, 2.5, ax, ay + 0.14, az, '#b7b2a6', 0.32);
      pp.box(1.85, 0.26, 1.85, ax, ay + 0.40, az, '#cac5ba', 0.32);
      // Interlocking bold vermilion-crimson folded steel plates rising ~3.8m
      pp.box(0.22, 3.35, 1.32, ax - 0.28, ay + 2.05, az - 0.10, '#c83526', 0.42, 0.16);
      pp.box(1.48, 2.45, 0.22, ax + 0.25, ay + 1.68, az + 0.18, '#b32a1d', -0.58, -0.18);
      pp.box(1.75, 0.24, 1.05, ax + 0.05, ay + 2.82, az - 0.04, '#d94230', 0.82, 0.24);
      pp.box(0.22, 1.95, 0.92, ax + 0.38, ay + 3.10, az - 0.26, '#c23123', 1.15, -0.22);
    }

    // 6. Picnic Tables, Overlook Benches & Cattail Trailhead Marker Post
    addPicnicTable(-1326.0, -246.5, 0.06);
    addPicnicTable(-1315.5, -246.5, -0.04);
    addPicnicTable(-1348.5, -234.5, 0.65);
    addBench(-1320.8, -246.8, 0.0);
    addBench(-1338.5, -225.5, 1.57);
    addTrashBin(-1336.5, -245.5);

    // Cattail Trailhead cedar sign post near the service-drive crosswalk (-1315.5, -303.5)
    {
      const tx = -1315.5, tz = -303.5, ty = world.ground(tx, tz) + 0.22;
      pp.box(0.22, 2.05, 0.22, tx, ty + 1.02, tz, '#6d5036', 0.2);
      pp.box(0.76, 0.36, 0.09, tx, ty + 1.72, tz, '#254231', 0.2);
      pp.box(0.66, 0.10, 0.10, tx, ty + 1.72, tz, '#cfb991', 0.2);
    }

    // 7. Warm Park Path Lamp Posts (illuminate welcome sign, sculpture & fitness pod at dusk)
    for (const [lx, lz] of [
      [-1361.5, -270.0],
      [-1360.5, -255.0],
      [-1347.5, -267.5],
      [-1345.0, -246.5],
    ]) {
      const ly = world.ground(lx, lz) + 0.22;
      pp.cyl(0.06, 0.09, 3.45, lx, ly + 1.72, lz, '#262b30', 6);
      pp.cyl(0.24, 0.12, 0.18, lx, ly + 3.55, lz, '#262b30', 6);
      addGlow(0.24, 0.34, 0.24, lx, ly + 3.32, lz, 0, pickettGlowParts);
    }

    // 8. Athletic Floodlight Masts: 2 flanking the Sand Volleyball Courts + 2 on Intramural Gold Fields
    for (const [lx, lz, yaw, h] of [
      [-1337.5, -231.5, Math.PI * 0.5, 14.5],  // Sand Volleyball West mast (aimed East)
      [-1303.5, -231.5, -Math.PI * 0.5, 14.5], // Sand Volleyball East mast (aimed West)
      [-1308.0, -172.0, -0.3, 21.0],           // Intramural Field South lane mast
      [-1244.0, -216.0, -Math.PI * 0.5, 21.0], // Intramural Gold Field East mast
    ]) {
      const ly = world.ground(lx, lz) + 0.22;
      pp.cyl(0.16, 0.28, h, lx, ly + h * 0.5, lz, '#666e76', 6);
      pp.box(3.4, 0.95, 0.42, lx, ly + h, lz, '#292f36', yaw);
      addGlow(3.1, 0.68, 0.22, lx + Math.sin(yaw) * 0.24, ly + h, lz + Math.cos(yaw) * 0.24, yaw, pickettGlowParts);
    }
  }

  // CoRec tennis court bank dark-green perimeter windbreak fence accents along the south bank
  for (const fx of [-984, -969, -953, -936, -921]) {
    const fy = world.ground(fx, 42.2) + 0.22;
    clusters.corecWest.props.cyl(0.06, 0.06, 3.2, fx, fy + 1.6, 42.2, '#2d3f35', 5);
  }
  clusters.corecWest.props.box(63.0, 2.2, 0.08, -952.5, world.ground(-952.5, 42.2) + 1.45, 42.2, '#244735');

  // Shared translucent court net mesh texture (crisp woven square net look)
  const netTex = makeCanvasTexture(64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(28, 34, 40, 0.82)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  });
  if (netTex) {
    netTex.wrapS = netTex.wrapT = T.RepeatWrapping;
    netTex.repeat.set(16, 2);
  }
  const netMat = new T.MeshLambertMaterial({
    map: netTex || null,
    color: netTex ? '#ffffff' : '#2a3036',
    transparent: true,
    opacity: netTex ? 0.92 : 0.45,
    side: T.DoubleSide,
    depthWrite: false,
  });

  // Finalize merged 3D equipment meshes per cluster & attach to scene
  const clusterList = Object.values(clusters);
  for (const c of clusterList) {
    const propMesh = c.props.build(c.group.name + ' Props', true);
    if (propMesh) {
      // Illuminate Ross-Ade field goalposts, pylons & team benches under the 5700K stadium LED floodlights at night
      if (c === clusters.rossAde && world.evening) {
        const pMat = propMesh.material;
        pMat.customProgramCacheKey = () => 'ross-ade-field-props-lit-v1';
        pMat.onBeforeCompile = (shader) => {
          shader.uniforms.uStadEvening = world.evening;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vStadPropPos, vStadPropNorm;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStadPropPos = (modelMatrix * vec4(position, 1.0)).xyz;\nvStadPropNorm = normalize(mat3(modelMatrix) * normal);');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uStadEvening;\nvarying vec3 vStadPropPos, vStadPropNorm;')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              float sNight = smoothstep(0.18, 0.72, uStadEvening);
              if (sNight > 0.005 && vStadPropPos.z > -755.0 && vStadPropPos.x < -310.0) {
                vec3 sn = normalize(vStadPropNorm);
                float topCatch = 0.45 + 0.55 * clamp(sn.y * 0.55 + 0.45, 0.0, 1.0);
                totalEmissiveRadiance += (diffuseColor.rgb * 0.88 + vec3(0.025)) * vec3(0.94, 0.97, 1.00) * topCatch * sNight * 0.78;
              }
            `);
        };
      }
      c.group.add(propMesh);
    }
    if (c.nets.length) {
      const ng = mergeGeometries(c.nets);
      for (const p of c.nets) p.dispose();
      const nm = new T.Mesh(ng, netMat);
      nm.name = c.group.name + ' Nets';
      nm.matrixAutoUpdate = false;
      nm.updateMatrix();
      c.group.add(nm);
    }
    scene.add(c.group);
  }

  // Emissive stadium floodlight heads for West Lafayette Track & Dave Rankin Track
  let trackGlowMat = null;
  if (glowParts.length) {
    const glowGeo = mergeGeometries(glowParts);
    for (const g of glowParts) g.dispose();
    trackGlowMat = new T.MeshStandardMaterial({
      color: '#dce4ee',
      emissive: new T.Color('#fff5de'),
      emissiveIntensity: 0.1,
      roughness: 0.3,
    });
    const lamps = new T.Mesh(glowGeo, trackGlowMat);
    lamps.name = 'WLHS Track Floodlights';
    lamps.matrixAutoUpdate = false;
    lamps.updateMatrix();
    clusters.wlhsTrack.group.add(lamps);
    rankinGlowMats.push({ mat: trackGlowMat, day: 0.1, night: 2.05 });
  }
  if (rankinGlowParts.length) {
    const rGlowGeo = mergeGeometries(rankinGlowParts);
    for (const g of rankinGlowParts) g.dispose();
    const rLampMat = new T.MeshStandardMaterial({
      color: '#dce4ee',
      emissive: new T.Color('#fff6e4'),
      emissiveIntensity: 0.12,
      roughness: 0.3,
    });
    const rLamps = new T.Mesh(rGlowGeo, rLampMat);
    rLamps.name = 'Rankin Track Floodlights';
    rLamps.matrixAutoUpdate = false;
    rLamps.updateMatrix();
    clusters.rankinTrack.group.add(rLamps);
    rankinGlowMats.push({ mat: rLampMat, day: 0.12, night: 2.2 });
  }
  if (pickettGlowParts.length) {
    const pGlowGeo = mergeGeometries(pickettGlowParts);
    for (const g of pickettGlowParts) g.dispose();
    const pLampMat = new T.MeshStandardMaterial({
      color: '#e8e4da',
      emissive: new T.Color('#ffe8be'),
      emissiveIntensity: 0.14,
      roughness: 0.3,
    });
    const pLamps = new T.Mesh(pGlowGeo, pLampMat);
    pLamps.name = 'Pickett Park Floodlights & Path Lamps';
    pLamps.matrixAutoUpdate = false;
    pLamps.updateMatrix();
    clusters.pickettPark.group.add(pLamps);
    rankinGlowMats.push({ mat: pLampMat, day: 0.14, night: 2.15 });
  }

  let lastX = Infinity, lastZ = Infinity, lastTier = -1, lastEvening = -1;

  return function updateSportsFields(camera, tier = 1) {
    const evening = world.evening?.value ?? 0;
    if (rankinGlowMats.length && Math.abs(evening - lastEvening) > 0.02) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.2, 0.72);
      for (const item of rankinGlowMats) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
    }
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 16) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.28;
    for (const c of clusterList) {
      const r = c.radius * scale;
      const dx = c.x - x, dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
