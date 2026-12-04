import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';
import { studentProfile } from '../majors.js';

// Krach Leadership Center / 3rd Street Mall outdoor games & corner grass piano
// - Cornhole courts & outdoor foosball tables along Krach south plaza (3rd St Mall, x: -662..-618, z: 129..136)
// - Outdoor painted Purdue upright piano + animated student pianist on SE grassy corner of 3rd St & N Martin Jischke Dr
export const thirdStreetPianoCenter = { x: -682.8, z: 147.8 };
export const thirdStreetPlazaCenter = { x: -650.0, z: 138.0 };

function coloredPart(source, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = source.index ? source.toNonIndexed() : source;
  if (g !== source) source.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  if (x || y || z) g.translate(x, y, z);
  const c = new T.Color(color);
  const data = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
  g.setAttribute('color', new T.BufferAttribute(data, 3));
  return g;
}

function mergeColored(parts) {
  const merged = mergeGeometries(parts);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

function addLocalHelper(m, originX, originZ, cx, cy, cz, yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);

  function part(geo, lx, ly, lz, color, finish = 0, rx = 0, ry = 0, rz = 0) {
    if (rx) geo.rotateX(rx);
    if (ry) geo.rotateY(ry);
    if (rz) geo.rotateZ(rz);
    if (yaw) geo.rotateY(yaw);
    const wx = cx - originX + lx * c + lz * s;
    const wz = cz - originZ - lx * s + lz * c;
    geo.translate(wx, cy + ly, wz);
    m.add(geo, color, finish);
  }

  function box(w, h, d, lx, ly, lz, color, finish = 0, rx = 0, ry = 0, rz = 0) {
    part(new T.BoxGeometry(w, h, d), lx, ly, lz, color, finish, rx, ry, rz);
  }

  function cyl(rT, rB, h, lx, ly, lz, color, finish = 0, rx = 0, ry = 0, rz = 0, segs = 10) {
    part(new T.CylinderGeometry(rT, rB, h, segs), lx, ly, lz, color, finish, rx, ry, rz);
  }

  return { part, box, cyl };
}

// Weatherproof outdoor Purdue foosball table (1.48m x 0.80m x 0.90m)
function addFoosballTable(m, ox, oz, cx, cy, cz, yaw) {
  const f = addLocalHelper(m, ox, oz, cx, cy, cz, yaw);
  const steel = '#2e343a';
  const cabinet = '#22262b';
  const trimSilver = '#cfd5db';
  const gold = '#d4a644';
  const pitch = '#347c44';
  const lineWhite = '#ece9e0';

  // 4 sturdy angled outdoor steel legs embedded slightly below plaza surface + lower crossbars
  for (const sx of [-0.58, 0.58]) {
    for (const sz of [-0.31, 0.31]) {
      f.box(0.085, 0.72, 0.085, sx, 0.32, sz, steel, 2);
      f.box(0.14, 0.04, 0.14, sx, -0.01, sz, '#1c2024', 2);
    }
    f.box(0.06, 0.06, 0.62, sx, 0.24, 0, steel, 2);
  }
  f.box(1.16, 0.05, 0.06, 0, 0.24, 0, steel, 2);

  // Cabinet base + outer sidewalls + Old Gold end goal trim + crisp brushed aluminum top rails
  f.box(1.48, 0.24, 0.82, 0, 0.72, 0, cabinet, 2);
  f.box(1.48, 0.14, 0.055, 0, 0.88, -0.382, cabinet, 2);
  f.box(1.48, 0.14, 0.055, 0, 0.88, 0.382, cabinet, 2);
  f.box(0.055, 0.14, 0.82, -0.712, 0.88, 0, gold, 4);
  f.box(0.055, 0.14, 0.82, 0.712, 0.88, 0, gold, 4);
  // Top metallic rails + recessed goal openings
  f.box(1.50, 0.025, 0.065, 0, 0.955, -0.382, trimSilver, 4);
  f.box(1.50, 0.025, 0.065, 0, 0.955, 0.382, trimSilver, 4);
  f.box(0.065, 0.025, 0.84, -0.712, 0.955, 0, trimSilver, 4);
  f.box(0.065, 0.025, 0.84, 0.712, 0.955, 0, trimSilver, 4);
  f.box(0.06, 0.10, 0.24, -0.68, 0.85, 0, '#121518', 2);
  f.box(0.06, 0.10, 0.24, 0.68, 0.85, 0, '#121518', 2);

  // Turf-green playing pitch & crisp white soccer markings
  f.box(1.36, 0.02, 0.71, 0, 0.835, 0, pitch, 0);
  f.box(0.02, 0.022, 0.70, 0, 0.838, 0, lineWhite, 0);
  f.box(0.22, 0.022, 0.38, -0.56, 0.838, 0, lineWhite, 0);
  f.box(0.18, 0.023, 0.34, -0.57, 0.839, 0, pitch, 0);
  f.box(0.22, 0.022, 0.38, 0.56, 0.838, 0, lineWhite, 0);
  f.box(0.18, 0.023, 0.34, 0.57, 0.839, 0, pitch, 0);

  // 8 chrome stainless steel rods + black grips + alternating Purdue Gold & Charcoal/White foosball figures
  const rodSpec = [
    { x: -0.58, team: 0, players: [0] },
    { x: -0.42, team: 0, players: [-0.16, 0.16] },
    { x: -0.25, team: 1, players: [-0.21, 0, 0.21] },
    { x: -0.09, team: 0, players: [-0.24, -0.08, 0.08, 0.24] },
    { x: 0.09, team: 1, players: [-0.24, -0.08, 0.08, 0.24] },
    { x: 0.25, team: 0, players: [-0.21, 0, 0.21] },
    { x: 0.42, team: 1, players: [-0.16, 0.16] },
    { x: 0.58, team: 1, players: [0] },
  ];
  for (let i = 0; i < rodSpec.length; i++) {
    const r = rodSpec[i];
    const handleSide = r.team === 0 ? 1 : -1;
    // Chrome rod spanning across cabinet + extending out handle side
    f.cyl(0.008, 0.008, 1.12, r.x, 0.905, handleSide * 0.12, '#dfe5ea', 4, Math.PI / 2, 0, 0, 6);
    // Ergonomic black rubber handle
    f.cyl(0.019, 0.019, 0.13, r.x, 0.905, handleSide * 0.62, '#1a1d21', 2, Math.PI / 2, 0, 0, 6);
    const col = r.team === 0 ? gold : '#e4e1d8';
    for (const pz of r.players) {
      f.box(0.028, 0.095, 0.036, r.x, 0.895, pz, col, 4);
    }
  }
  // White foosball in play near midfield
  f.part(new T.IcosahedronGeometry(0.022, 1), 0.04, 0.865, -0.05, '#f6f4ee', 4);
}

// Regulation angled Purdue Black & Old Gold wooden cornhole board + scattered bean bags
function addCornholeBoard(m, ox, oz, cx, cy, cz, yaw, seed = 0) {
  const f = addLocalHelper(m, ox, oz, cx, cy, cz, yaw);
  // Board faces +Z (front low edge at z = +0.61, high back edge at z = -0.61)
  const pitch = 0.205; // ~11.7 deg authentic regulation slope
  const wood = '#caa876';
  const woodDark = '#8e6d45';
  const black = '#22262b';
  const gold = '#d4a644';

  // Fold-out rear wooden legs & low front skirt grounded solidly on plaza
  f.box(0.055, 0.33, 0.075, -0.255, 0.15, -0.52, woodDark, 0, -0.10, 0, 0);
  f.box(0.055, 0.33, 0.075, 0.255, 0.15, -0.52, woodDark, 0, -0.10, 0, 0);
  f.box(0.60, 0.095, 0.05, 0, 0.038, 0.57, woodDark, 0);

  // Angled side frame & birch plywood deck (center y = 0.215)
  f.box(0.62, 0.06, 1.24, 0, 0.205, 0, woodDark, 0, pitch, 0, 0);
  f.box(0.61, 0.024, 1.22, 0, 0.238, 0, wood, 0, pitch, 0, 0);
  // Crisp Purdue Black & Old Gold painted frame border stripes on the deck
  for (const sx of [-0.265, 0.265]) {
    f.box(0.072, 0.026, 1.20, sx, 0.241, 0, black, 2, pitch, 0, 0);
  }
  f.box(0.59, 0.026, 0.09, 0, 0.241 + 0.54 * Math.sin(pitch), -0.54 * Math.cos(pitch), gold, 4, pitch, 0, 0);
  f.box(0.59, 0.026, 0.09, 0, 0.241 - 0.54 * Math.sin(pitch), 0.54 * Math.cos(pitch), gold, 4, pitch, 0, 0);
  // Subtle Purdue gold center chevron accent
  f.box(0.24, 0.026, 0.055, 0, 0.241 - 0.12 * Math.sin(pitch), 0.12 * Math.cos(pitch), gold, 4, pitch, 0, 0);

  // Dark recessed 15 cm target hole near the high back end (zLocal = -0.35)
  const holeZ = -0.35;
  f.cyl(0.088, 0.088, 0.032, 0, 0.244 - holeZ * Math.sin(pitch), holeZ * Math.cos(pitch), '#101215', 2, pitch, 0, 0, 12);

  // Scattered bean bags (Purdue Old Gold & Boiler Black / Crimson) on deck and plaza beside board
  const bagCols = [gold, '#23272c', gold, '#9c3636'];
  const onDeckZ = seed % 2 === 0 ? 0.18 : -0.06;
  const onDeckX = seed % 2 === 0 ? -0.10 : 0.12;
  f.box(0.145, 0.032, 0.145, onDeckX, 0.266 - onDeckZ * Math.sin(pitch), onDeckZ * Math.cos(pitch), bagCols[seed % 4], 0, pitch, 0.35, 0);
  if (seed % 2 === 0) {
    const z2 = -0.22;
    f.box(0.145, 0.032, 0.145, 0.13, 0.266 - z2 * Math.sin(pitch), z2 * Math.cos(pitch), bagCols[(seed + 1) % 4], 0, pitch, -0.42, 0);
  }
  // 2 bags resting on the plaza right beside the board
  f.box(0.145, 0.032, 0.145, 0.48, 0.016, 0.26, bagCols[(seed + 2) % 4], 0, 0, 0.55, 0);
  f.box(0.145, 0.032, 0.145, -0.46, 0.016, -0.18, bagCols[(seed + 3) % 4], 0, 0, -0.30, 0);
}

// Purdue Old Gold outdoor café table + 4 slatted metal bistro chairs (verified on Esri aerial along 3rd St Mall)
function addCafeSeatingCluster(m, ox, oz, cx, cy, cz, yaw, chairCount = 4) {
  const f = addLocalHelper(m, ox, oz, cx, cy, cz, yaw);
  const steel = '#2a2f34';
  const tableTop = '#363b40';
  const gold = '#cfb062';
  const goldDeep = '#b39042';

  // Round powder-coated steel café table (r = 0.48m, h = 0.74m) with Old Gold rim accent
  f.cyl(0.24, 0.28, 0.035, 0, 0.018, 0, steel, 2, 0, 0, 0, 10);
  f.cyl(0.042, 0.048, 0.71, 0, 0.37, 0, steel, 2, 0, 0, 0, 8);
  f.cyl(0.49, 0.49, 0.036, 0, 0.735, 0, tableTop, 4, 0, 0, 0, 12);
  f.cyl(0.505, 0.505, 0.018, 0, 0.728, 0, gold, 4, 0, 0, 0, 12);

  // 4 Purdue Old Gold metal bistro chairs arranged naturally around the table
  for (let i = 0; i < chairCount; i++) {
    const a = (i / chairCount) * Math.PI * 2 + 0.38;
    const dist = 0.80;
    const lx = Math.cos(a) * dist;
    const lz = Math.sin(a) * dist;
    const chairYaw = Math.atan2(-lx, -lz); // face inward toward table center
    const c = addLocalHelper(
      m, ox, oz,
      cx + lx * Math.cos(yaw) + lz * Math.sin(yaw),
      cy,
      cz - lx * Math.sin(yaw) + lz * Math.cos(yaw),
      yaw + chairYaw
    );
    // 4 slender dark-steel legs
    for (const sx of [-0.17, 0.17]) {
      for (const sz of [-0.16, 0.16]) {
        c.box(0.028, 0.44, 0.028, sx, 0.22, sz, steel, 2);
      }
    }
    // Slatted Purdue Old Gold seat & slightly reclined backrest
    c.box(0.40, 0.035, 0.38, 0, 0.445, 0, gold, 4);
    c.box(0.032, 0.38, 0.032, -0.175, 0.63, -0.17, steel, 2, -0.12);
    c.box(0.032, 0.38, 0.032, 0.175, 0.63, -0.17, steel, 2, -0.12);
    c.box(0.39, 0.16, 0.032, 0, 0.72, -0.185, gold, 4, -0.12);
    c.box(0.39, 0.08, 0.028, 0, 0.56, -0.17, goldDeep, 4, -0.12);
  }
}

// Low dark-concrete 3rd Street Greenway square planter pot with rounded evergreen shrub
function addPlazaPlanter(m, ox, oz, cx, cy, cz) {
  const f = addLocalHelper(m, ox, oz, cx, cy, cz, 0);
  f.box(0.68, 0.56, 0.68, 0, 0.28, 0, '#4a4d50', 4);
  f.box(0.74, 0.06, 0.74, 0, 0.56, 0, '#787772', 3);
  f.part(new T.DodecahedronGeometry(0.36, 1), 0, 0.76, 0, '#36582c', 0);
  f.part(new T.DodecahedronGeometry(0.24, 1), 0.14, 0.96, -0.06, '#466c38', 0);
}

// Terrain-draped flat pavement mural decal (subdivided to follow street grade cleanly with zero Z-fighting)
function makeGroundMural(world, cx, cz, width, depth, yaw, canvasW, canvasH, drawFn, name) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvasW, canvasH);
  drawFn(ctx, canvasW, canvasH);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  const segX = Math.max(2, Math.ceil(width / 3.5));
  const segZ = Math.max(2, Math.ceil(depth / 3.5));
  const geo = new T.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  if (yaw) geo.rotateY(yaw);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wz = cz + pos.getZ(i);
    pos.setXYZ(i, wx, world.ground(wx, wz) + 0.306, wz);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const mat = new T.MeshStandardMaterial({
    map,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.82,
    metalness: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// Satellite- & Purdue.edu-verified 3rd Street Pedestrian Corridor pavement murals:
// 1. East Gateway between Lawson CS & University St Parking Garage ("PURDUE UNIVERSITY" + iconic campus badges)
// 2. Mid-block 3rd St branding banner ("EVERY GIANT LEAP STARTS WITH ONE SMALL STEP")
// 3. Large Purdue Motion "P" street mural at 3rd St Mall & Waldron St (immediately west of University St Parking Garage)
// 4. West Gateway "PURDUE UNIVERSITY" stencil at 3rd St Mall & Martin Jischke Dr (beside the piano corner)
function buildThirdStreetMurals(scene, world) {
  const eastGroup = new T.Group();
  eastGroup.name = '3rd Street Lawson-Garage Pavement Murals';
  scene.add(eastGroup);

  const westGroup = new T.Group();
  westGroup.name = '3rd Street Krach Gateway Stencil';
  scene.add(westGroup);

  // 1. East Gateway Mural at 3rd St & N University St (-253.8, 149.6) — directly between Lawson CS & Parking Garage!
  const eastGateway = makeGroundMural(
    world, -253.8, 149.6, 9.2, 13.4, 0.02, 512, 640,
    (ctx, w, h) => {
      ctx.fillStyle = 'rgba(26, 28, 32, 0.42)';
      ctx.fillRect(10, 14, w - 20, h - 28);
      ctx.fillStyle = 'rgba(207, 176, 98, 0.88)';
      ctx.fillRect(14, 18, 12, h - 36);
      ctx.fillRect(w - 26, 18, 12, h - 36);

      // Left column: bold vertical "PURDUE UNIVERSITY" street typography (matches Esri ortho!)
      ctx.save();
      ctx.translate(142, h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(235, 229, 214, 0.90)';
      ctx.font = '900 108px Georgia, serif';
      ctx.fillText('PURDUE', 0, -28);
      ctx.fillStyle = 'rgba(207, 176, 98, 0.92)';
      ctx.font = '800 50px system-ui, sans-serif';
      ctx.fillText('U N I V E R S I T Y', 0, 56);
      ctx.restore();

      // Right column: 3 iconic Purdue 3rd St emblem tiles (Bell Tower, Boilermaker Special, Bass Drum)
      const tileX = 258, tileW = 216, tileH = 172;
      const drawTile = (y0, drawIcon, caption) => {
        ctx.fillStyle = 'rgba(24, 26, 30, 0.72)';
        ctx.strokeStyle = 'rgba(207, 176, 98, 0.88)';
        ctx.lineWidth = 6;
        ctx.fillRect(tileX, y0, tileW, tileH);
        ctx.strokeRect(tileX, y0, tileW, tileH);
        drawIcon(tileX + tileW * 0.5, y0 + tileH * 0.44);
        ctx.fillStyle = 'rgba(238, 232, 218, 0.88)';
        ctx.font = '800 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(caption, tileX + tileW * 0.5, y0 + tileH - 18);
      };

      // Tile 1: Purdue Bell Tower silhouette
      drawTile(34, (cx, cy) => {
        ctx.fillStyle = '#cfb062';
        ctx.fillRect(cx - 18, cy - 42, 36, 84);
        ctx.fillStyle = '#ece6d8';
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy - 42);
        ctx.lineTo(cx, cy - 64);
        ctx.lineTo(cx + 26, cy - 42);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1c1e22';
        ctx.fillRect(cx - 7, cy - 26, 14, 24);
        ctx.fillRect(cx - 5, cy + 8, 10, 22);
      }, 'BELL TOWER');

      // Tile 2: Boilermaker Special locomotive silhouette
      drawTile(234, (cx, cy) => {
        ctx.fillStyle = '#cfb062';
        ctx.fillRect(cx - 54, cy - 12, 96, 32);
        ctx.fillRect(cx + 12, cy - 36, 34, 28);
        ctx.fillStyle = '#ece6d8';
        ctx.fillRect(cx - 44, cy - 34, 14, 22);
        ctx.beginPath();
        ctx.moveTo(cx - 54, cy + 20);
        ctx.lineTo(cx - 72, cy + 26);
        ctx.lineTo(cx - 54, cy + 4);
        ctx.closePath();
        ctx.fill();
        for (const wx of [-36, -6, 24]) {
          ctx.beginPath();
          ctx.arc(cx + wx, cy + 24, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 'BOILERMAKER SPECIAL');

      // Tile 3: World's Largest Bass Drum & Giant Leaps badge
      drawTile(434, (cx, cy) => {
        ctx.strokeStyle = '#ece6d8';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#cfb062';
        ctx.beginPath();
        ctx.arc(cx, cy, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1c1e22';
        ctx.font = '900 40px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', cx, cy + 2);
      }, 'GIANT LEAPS');
    },
    '3rd Street East Gateway Mural'
  );
  if (eastGateway) eastGroup.add(eastGateway);

  // 2. Mid-block 3rd Street Pavement Graphic between Lawson CS & University St Parking Garage (-295, 147.6)
  const midBanner = makeGroundMural(
    world, -295.0, 147.6, 19.5, 4.4, 0.025, 1024, 256,
    (ctx, w, h) => {
      ctx.fillStyle = 'rgba(24, 26, 30, 0.56)';
      ctx.fillRect(12, 16, w - 24, h - 32);
      ctx.fillStyle = 'rgba(207, 176, 98, 0.90)';
      ctx.fillRect(12, 16, w - 24, 12);
      ctx.fillRect(12, h - 28, w - 24, 12);
      for (const sx of [36, 62, w - 76, w - 50]) {
        ctx.beginPath();
        ctx.moveTo(sx, 40);
        ctx.lineTo(sx + 16, 40);
        ctx.lineTo(sx + 2, h - 40);
        ctx.lineTo(sx - 14, h - 40);
        ctx.closePath();
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 235, 224, 0.92)';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.fillText('EVERY GIANT LEAP STARTS', w * 0.5, h * 0.37);
      ctx.fillStyle = 'rgba(207, 176, 98, 0.94)';
      ctx.font = '800 38px Georgia, serif';
      ctx.fillText('WITH ONE SMALL STEP', w * 0.5, h * 0.68);
    },
    '3rd Street Giant Leap Pavement Graphic'
  );
  if (midBanner) eastGroup.add(midBanner);

  // 3. Giant Painted Purdue Motion "P" Intersection Street Mural at 3rd St Mall & Waldron St (-349.8, 148.0)
  // Directly verified pixel-for-pixel on Esri aerial immediately west of University Street Parking Garage!
  const waldronP = makeGroundMural(
    world, -349.8, 148.0, 12.2, 9.2, 0.02, 512, 384,
    (ctx, w, h) => {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.52);
      ctx.transform(1, 0, -0.26, 1, 0, 0);
      ctx.font = '900 300px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'miter';
      ctx.lineWidth = 34;
      ctx.strokeStyle = 'rgba(235, 230, 218, 0.92)';
      ctx.strokeText('P', 0, 8);
      ctx.lineWidth = 14;
      ctx.strokeStyle = 'rgba(24, 26, 30, 0.92)';
      ctx.strokeText('P', 0, 8);
      ctx.fillStyle = 'rgba(196, 163, 88, 0.92)';
      ctx.fillText('P', 0, 8);
      ctx.restore();
    },
    '3rd Street & Waldron Motion P Street Mural'
  );
  if (waldronP) eastGroup.add(waldronP);

  // 4. West Gateway "PURDUE UNIVERSITY" Stencil at 3rd St & Martin Jischke Dr (-679.2, 140.4)
  // Directly visible on Esri aerial right beside the outdoor piano & cornhole plaza!
  const westGateway = makeGroundMural(
    world, -679.2, 140.4, 3.6, 8.2, 0.02, 256, 512,
    (ctx, w, h) => {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(232, 226, 212, 0.85)';
      ctx.font = '900 84px Georgia, serif';
      ctx.fillText('PURDUE', 0, -24);
      ctx.fillStyle = 'rgba(207, 176, 98, 0.88)';
      ctx.font = '800 38px system-ui, sans-serif';
      ctx.fillText('U N I V E R S I T Y', 0, 42);
      ctx.restore();
    },
    '3rd Street West Gateway Stencil'
  );
  if (westGateway) westGroup.add(westGateway);

  return {
    update(camera) {
      eastGroup.visible = Math.hypot(camera.x + 300, camera.z - 148) < 250;
      westGroup.visible = Math.hypot(camera.x + 679, camera.z - 140) < 240;
    },
  };
}

// Outdoor painted Purdue upright piano + wooden bench on the SE grass corner of 3rd St & N Martin Jischke Dr
function addOutdoorPiano(m, ox, oz, cx, cy, cz, yaw) {
  const f = addLocalHelper(m, ox, oz, cx, cy, cz, yaw);
  // Keyboard & seated pianist face local +Z
  const woodBody = '#2b221e';
  const woodTrim = '#46342a';
  const muralGold = '#d4a644';
  const muralTeal = '#477b8e';
  const muralCream = '#e6dec8';
  const brass = '#d8b052';

  // Weatherproof dark cedar ground skid pad resting cleanly on the grass (embeds 6cm so zero floating)
  f.box(1.66, 0.10, 1.54, 0, -0.01, 0.24, '#3a2d24', 0);

  // Upright piano main vertical body (back at z = -0.30..0.06, height 1.24m)
  f.box(1.48, 1.22, 0.38, 0, 0.65, -0.11, woodBody, 4);
  // Top lid overhang & subtle upper cornice molding
  f.box(1.54, 0.055, 0.44, 0, 1.27, -0.10, woodTrim, 4);
  // Painted Purdue "Play Me, I'm Yours" artistic mural panels on the front upper cabinet & sides
  f.box(1.32, 0.36, 0.025, 0, 1.02, 0.085, muralTeal, 0);
  f.box(0.46, 0.26, 0.03, -0.36, 1.02, 0.09, muralGold, 4);
  f.box(0.40, 0.20, 0.03, 0.34, 1.00, 0.09, muralCream, 0);
  for (const sx of [-0.748, 0.748]) {
    f.box(0.02, 0.86, 0.30, sx, 0.72, -0.11, muralGold, 4);
    f.box(0.024, 0.44, 0.22, sx, 0.82, -0.11, muralTeal, 0);
  }
  // Rear soundboard decorative painted panel (visible from behind/south too!)
  f.box(1.34, 0.96, 0.025, 0, 0.68, -0.305, muralTeal, 0);
  f.box(1.10, 0.32, 0.03, 0, 0.86, -0.31, muralGold, 4);

  // Projecting keybed shelf, sculpted cheek blocks & front console support legs
  f.box(1.48, 0.09, 0.34, 0, 0.71, 0.19, woodBody, 4);
  for (const sx of [-0.69, 0.69]) {
    f.box(0.09, 0.16, 0.30, sx, 0.79, 0.19, woodTrim, 4);
    f.box(0.08, 0.66, 0.08, sx, 0.35, 0.30, woodTrim, 4);
  }

  // Crisp full keyboard: white ivory key bed + 22 raised ebony black keys
  f.box(1.26, 0.032, 0.18, 0, 0.768, 0.24, '#f4f1e8', 0);
  const blackPattern = [1, 1, 0, 1, 1, 1, 0]; // standard C-D-E-F-G-A-B octave pattern
  const numKeys = 32;
  const keyStep = 1.20 / numKeys;
  for (let k = 0; k < numKeys; k++) {
    if (blackPattern[k % 7]) {
      const kx = -0.58 + k * keyStep;
      f.box(0.020, 0.022, 0.105, kx, 0.792, 0.195, '#16181c', 2);
    }
  }

  // Hinged music desk + open sheet music pages + warm glowing clip-on music-stand lamp!
  f.box(0.68, 0.22, 0.025, 0, 0.93, 0.125, woodTrim, 4, -0.22, 0, 0);
  f.box(0.46, 0.24, 0.016, 0, 0.95, 0.145, '#f8f4e8', 0, -0.22, 0, 0);
  // Subtle dark music staff lines on the open pages
  for (const sy of [0.90, 0.95, 1.00]) {
    f.box(0.38, 0.012, 0.020, 0, sy, 0.152, '#3d3a35', 0, -0.22, 0, 0);
  }
  // Brass clip-on banker/piano lamp glowing warmly at night over sheet music & keys!
  f.cyl(0.012, 0.012, 0.16, 0, 1.12, 0.14, brass, 4, 0.35, 0, 0, 6);
  f.box(0.30, 0.055, 0.08, 0, 1.18, 0.19, brass, 4);
  f.box(0.26, 0.028, 0.055, 0, 1.152, 0.19, '#fae0a2', 5);
  // Subtle warm down-wash strip on keybed fallboard so keyboard pops warmly in night rain/snow
  f.box(0.62, 0.022, 0.024, 0, 0.84, 0.10, '#f5d28c', 5);

  // 3 gleaming brass foot pedals at the base center
  for (const px of [-0.11, 0, 0.11]) {
    f.box(0.036, 0.024, 0.12, px, 0.10, 0.14, brass, 4, 0.18, 0, 0);
  }

  // Matching wooden piano bench positioned cleanly in front of keyboard (z = +0.66)
  f.box(0.78, 0.065, 0.36, 0, 0.48, 0.66, woodTrim, 4);
  f.box(0.74, 0.035, 0.32, 0, 0.52, 0.66, '#231d1b', 0); // padded leather bench cushion
  for (const sx of [-0.33, 0.33]) {
    for (const sz of [-0.13, 0.13]) {
      f.box(0.052, 0.48, 0.052, sx, 0.24, 0.66 + sz, woodBody, 4);
    }
  }
}

// Stylized animated Purdue student seated on the piano bench actively playing the keys!
function buildPianist(scene, world, px, py, pz, yaw) {
  const root = new T.Group();
  root.name = '3rd Street outdoor pianist';
  // Positioned centered on the wooden bench (local z = +0.66 in piano frame), facing piano (-Z -> rotateY(yaw + Math.PI))
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const bx = px + 0.66 * s;
  const bz = pz + 0.66 * c;
  root.position.set(bx, py, bz);
  root.rotation.y = yaw + Math.PI; // student local +Z now points directly toward piano keyboard!
  scene.add(root);

  const charMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const jacket = '#b88b3e'; // cozy Purdue Old Gold knit sweater/jacket
  const shirt = '#262b31';
  const pants = '#2a3542';
  const shoe = '#24292e';
  const sole = '#eae5da';
  const skin = '#b68366';
  const hair = '#2c2019';

  // Seated pelvis & thighs grounded cleanly on top of bench cushion (y = 0.535)
  const lowerGeo = mergeColored([
    coloredPart(new T.BoxGeometry(0.36, 0.16, 0.30), pants, 0, 0.60, 0.02),
    // Left thigh & bent lower leg + sneaker resting on cedar skid near pedals
    coloredPart(new T.CapsuleGeometry(0.072, 0.32, 2, 6), pants, -0.11, 0.60, 0.22, Math.PI * 0.48),
    coloredPart(new T.CapsuleGeometry(0.064, 0.40, 2, 6), pants, -0.11, 0.34, 0.36, 0.08),
    coloredPart(new T.BoxGeometry(0.13, 0.068, 0.24), shoe, -0.11, 0.095, 0.42),
    coloredPart(new T.BoxGeometry(0.136, 0.025, 0.25), sole, -0.11, 0.056, 0.42),
    // Right thigh & lower leg extending slightly forward toward sustain pedal
    coloredPart(new T.CapsuleGeometry(0.072, 0.34, 2, 6), pants, 0.11, 0.60, 0.23, Math.PI * 0.47),
    coloredPart(new T.CapsuleGeometry(0.064, 0.40, 2, 6), pants, 0.11, 0.34, 0.38, -0.06),
  ]);
  const lowerMesh = new T.Mesh(lowerGeo, charMat);
  root.add(lowerMesh);

  // Articulated right foot tapping/pressing the brass sustain pedal
  const pedalFootPivot = new T.Group();
  pedalFootPivot.position.set(0.11, 0.11, 0.39);
  const footGeo = mergeColored([
    coloredPart(new T.BoxGeometry(0.13, 0.068, 0.24), shoe, 0, -0.015, 0.05),
    coloredPart(new T.BoxGeometry(0.136, 0.025, 0.25), sole, 0, -0.052, 0.05),
  ]);
  pedalFootPivot.add(new T.Mesh(footGeo, charMat));
  root.add(pedalFootPivot);

  // Articulated upper torso swaying gently with the music
  const torsoPivot = new T.Group();
  torsoPivot.position.set(0, 0.66, 0.02);
  root.add(torsoPivot);

  const torsoGeo = mergeColored([
    coloredPart(new T.CapsuleGeometry(0.175, 0.29, 3, 8), jacket, 0, 0.23, 0),
    coloredPart(new T.TorusGeometry(0.115, 0.036, 6, 12), shirt, 0, 0.46, 0.01, Math.PI / 2),
    // Cozy backpack resting neatly on the ground? No, keep clean silhouette for pianist!
  ]);
  torsoPivot.add(new T.Mesh(torsoGeo, charMat));

  // Expressive animated head nodding gently while reading sheet music & watching hands
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.49, 0.02);
  torsoPivot.add(headPivot);

  const headGeo = mergeColored([
    coloredPart(new T.IcosahedronGeometry(0.132, 2), skin, 0, 0.13, 0.01),
    coloredPart(new T.IcosahedronGeometry(0.136, 1), hair, 0, 0.17, -0.02),
    coloredPart(new T.BoxGeometry(0.03, 0.018, 0.015), '#1d1916', -0.044, 0.14, 0.125),
    coloredPart(new T.BoxGeometry(0.03, 0.018, 0.015), '#1d1916', 0.044, 0.14, 0.125),
  ]);
  headPivot.add(new T.Mesh(headGeo, charMat));

  // Left & Right articulated arms + forearms + hands hovering over the ivory/ebony keyboard!
  function makeArm(side) {
    const shoulder = new T.Group();
    shoulder.position.set(side * 0.22, 0.40, 0.03);
    torsoPivot.add(shoulder);

    const upperGeo = coloredPart(new T.CapsuleGeometry(0.052, 0.24, 2, 6), jacket, 0, -0.14, 0);
    shoulder.add(new T.Mesh(upperGeo, charMat));

    const elbow = new T.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    const foreGeo = mergeColored([
      coloredPart(new T.CapsuleGeometry(0.045, 0.22, 2, 6), jacket, 0, 0, 0.13, Math.PI / 2),
      coloredPart(new T.BoxGeometry(0.082, 0.036, 0.11), skin, 0, -0.01, 0.28),
    ]);
    elbow.add(new T.Mesh(foreGeo, charMat));
    return { shoulder, elbow };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const profile = studentProfile(219);

  function update(t, visible) {
    root.visible = visible;
    if (!visible) return;
    // Expressive, natural piano phrasing (sway, melodic right hand, chordal left hand, sustain pedal)
    const sway = Math.sin(t * 1.35) * 0.085;
    const lean = 0.14 + Math.sin(t * 0.92 + 0.4) * 0.055;
    torsoPivot.rotation.set(lean, sway * 0.6, -sway * 0.9);
    headPivot.rotation.set(0.24 + Math.sin(t * 2.1) * 0.06, Math.sin(t * 0.85) * 0.14, sway * 0.5);

    // Left hand (bass accompaniment): gentle octave reach & steady rhythm
    const lhSweep = Math.sin(t * 1.7 + 0.3) * 0.18;
    const lhTap = Math.sin(t * 5.2) * 0.07 + Math.sin(t * 2.6) * 0.05;
    leftArm.shoulder.rotation.set(-0.44 + lhTap * 0.3, -0.12 + lhSweep, 0.10 - lhSweep * 0.2);
    leftArm.elbow.rotation.set(-0.08 + lhTap, 0.18 + lhSweep * 0.5, 0);

    // Right hand (melody/arpeggios): lively finger/wrist runs across upper registers
    const rhSweep = Math.sin(t * 2.35 + 1.1) * 0.24 + Math.cos(t * 1.1) * 0.08;
    const rhTap = Math.sin(t * 8.4) * 0.09 + Math.sin(t * 4.2 + 0.7) * 0.06;
    rightArm.shoulder.rotation.set(-0.46 + rhTap * 0.35, 0.10 + rhSweep, -0.10 - rhSweep * 0.2);
    rightArm.elbow.rotation.set(-0.10 + rhTap, -0.16 + rhSweep * 0.55, 0);

    // Subtle right-foot sustain pedal press
    pedalFootPivot.rotation.x = 0.08 + Math.max(0, Math.sin(t * 1.35 - 0.5)) * 0.16;
  }

  function nearby(player, range) {
    if (!root.visible) return null;
    const d2 = player.distanceToSquared(root.position);
    return d2 < range ? { profile, position: root.position } : null;
  }

  return { root, update, nearby };
}

export function buildThirdStreetPlaza(scene, world, finishMaterial) {
  const ox = thirdStreetPlazaCenter.x;
  const oz = thirdStreetPlazaCenter.z;
  const baseY = world.ground(ox, oz);
  const anchor = { x: ox, y: baseY, z: oz, ring: [] };
  const m = landmarkBuilder(scene, anchor, finishMaterial);

  const plazaY = (x, z) => world.ground(x, z) - baseY + 0.286;
  const grassY = (x, z) => world.ground(x, z) - baseY + 0.255;

  // 1. Two outdoor Purdue weatherproof foosball tables + alternating Old Gold café chair clusters on the SOUTH
  // side of the 3rd St bike path in the wide open concrete game bay (verified directly on Esri aerial)
  addFoosballTable(m, ox, oz, -669.8, plazaY(-669.8, 146.4), 146.4, 0.02);
  addCafeSeatingCluster(m, ox, oz, -669.8, plazaY(-669.8, 149.4), 149.4, 0.3, 4);
  addFoosballTable(m, ox, oz, -669.8, plazaY(-669.8, 152.6), 152.6, -0.02);
  addCafeSeatingCluster(m, ox, oz, -669.8, plazaY(-669.8, 155.6), 155.6, 0.8, 4);
  // Square greenway planters framing the concrete game bay edges
  for (const [plx, plz] of [[-672.2, 147.8], [-667.4, 147.8], [-672.2, 154.0], [-667.4, 154.0]]) {
    addPlazaPlanter(m, ox, oz, plx, plazaY(plx, plz), plz);
  }

  // 2. Two regulation outdoor Purdue cornhole courts (4 boards + scattered bean bags) + 4 Old Gold café chair
  // clusters along the SOUTH promenade right beside the foosball bay & piano corner (verified on Esri aerial)
  // Court 1 (closest to the piano guy at -682.8, 147.8)
  addCornholeBoard(m, ox, oz, -668.7, plazaY(-668.7, 142.8), 142.8, -Math.PI / 2, 0);
  addCornholeBoard(m, ox, oz, -677.2, plazaY(-677.2, 142.8), 142.8, Math.PI / 2, 1);
  // Court 2 (continuing east along the south promenade, clear of Krach & trees)
  addCornholeBoard(m, ox, oz, -653.7, plazaY(-653.7, 143.2), 143.2, -Math.PI / 2, 2);
  addCornholeBoard(m, ox, oz, -662.2, plazaY(-662.2, 143.2), 143.2, Math.PI / 2, 3);
  // 4 Old Gold café table + 4-chair seating clusters flanking the cornhole & promenade zone
  addCafeSeatingCluster(m, ox, oz, -665.2, plazaY(-665.2, 143.4), 143.4, 0.15, 4);
  addCafeSeatingCluster(m, ox, oz, -648.6, plazaY(-648.6, 143.2), 143.2, 0.55, 4);
  addCafeSeatingCluster(m, ox, oz, -643.0, plazaY(-643.0, 143.2), 143.2, 0.20, 4);
  addCafeSeatingCluster(m, ox, oz, -636.6, plazaY(-636.6, 143.4), 143.4, 0.70, 4);

  // 3. Outdoor painted Purdue upright piano + bench on the SE grass corner of 3rd St & N Martin Jischke Dr
  const px = thirdStreetPianoCenter.x;
  const pz = thirdStreetPianoCenter.z;
  const py = grassY(px, pz);
  // Keyboard & pianist face NNW (~-2.75 rad -> local +Z points NNW toward 3rd St & Jischke crosswalk!)
  // Check: local +Z rotated by yaw -> (sin(yaw), 0, cos(yaw)).
  // We want local +Z pointing NNW (-0.32, 0, -0.95) so passersby on 3rd St & Jischke see the keyboard & pianist!
  const pianoYaw = Math.atan2(-0.34, -0.94);
  addOutdoorPiano(m, ox, oz, px, py, pz, pianoYaw);

  const staticModel = m.finish('3rd Street Krach plaza games & outdoor piano');
  staticModel.matrixAutoUpdate = false;
  staticModel.updateMatrix();
  for (const child of staticModel.children) {
    child.matrixAutoUpdate = false;
    child.updateMatrix();
  }

  // 4. Verified 3rd Street pavement murals (Lawson/Parking Garage East Gateway + Giant Leap banner + Waldron Motion P + West Gateway)
  const murals = buildThirdStreetMurals(scene, world);

  // 5. Animated Purdue student seated at the outdoor corner piano playing it!
  const pianist = buildPianist(scene, world, px, baseY + py, pz, pianoYaw);

  return {
    update(t, camera) {
      const dist = Math.hypot(camera.x - px, camera.z - pz);
      staticModel.visible = dist < 260;
      pianist.update(t, dist < 125);
      murals.update(camera);
    },
    nearby: pianist.nearby,
  };
}
