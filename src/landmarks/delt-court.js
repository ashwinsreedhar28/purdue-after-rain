// Staged Delta Tau Delta (400 Northwestern Ave, building 860901808)
// Partially fenced (3-sided) purple-and-gold basketball court & ΔΤΔ wooden bleacher deck.
// Calibrated against March 2026 Google Street View (Northwestern Ave, Grant St, Pearl St)
// and Tippecanoe County Spring 2025 ~2-7cm leaf-off orthoimagery.
//
// Integration points (apply once main grants exclusive repo/git lock):
//   1. src/landmarks/chapters.js: import/embed buildDeltCourt(scene, world, material, building)
//      and return updateChapters(camera, tier) from buildChapters().
//   2. src/main.js: capture `const updateChapters = buildChapters(scene, world, finishMaterial);`
//      and call `updateChapters(camera, tier);` in the frame culling block.
//   3. src/world.js: 1-line tryPlantTree exclusion `if(x>303&&x<319.4&&z>31.8&&z<46.2)return false;`
//   4. src/vegetation.js: 1-line onPlazaOrHardscape exclusion `if(x>304&&x<319.4&&z>32.5&&z<45.5)return true;`

import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

// Exact world.json.gz coordinates aligned to Delt west brick wall (x=319.4),
// north Pearl St sidewalk south edge (z=32.45), and NW brick wing step-in (z=42.5).
export const DELT_COURT = {
  west: 306.9,
  east: 315.8,
  north: 33.4,
  south: 44.8,
  cx: 311.35,
  cz: 39.1,
};

function makeDeltCourtTexture() {
  const w = 512, h = 640;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Rich sunlit Delta Tau Delta royal purple sport-coat base
  ctx.fillStyle = '#5c4d90';
  ctx.fillRect(0, 0, w, h);

  // Subtle sport-court acrylic grit & mottled weathering (deterministic LCG)
  let s = 4001907;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 4200; i++) {
    const px = rnd() * w, py = rnd() * h;
    const sz = 1 + rnd() * 2.5;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(25,18,52,0.045)';
    ctx.fillRect(px, py, sz, sz);
  }
  // Faint asphalt seam lines
  ctx.strokeStyle = 'rgba(34,26,64,0.16)';
  ctx.lineWidth = 1.5;
  for (let y = 128; y < h; y += 160) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // UV mapping: u=0 is west (x=306.9), u=1 is east (x=315.8)
  // v=0 is north (z=33.4), v=1 is south (z=44.8)
  const padX = 16, padY = 16;
  const bx0 = padX, bx1 = w - padX;
  const by0 = padY, by1 = h - padY;
  const midY = h * 0.5;

  // Gold painted key extending west from east baseline (bx1)
  const keyLen = 285; // ~5.0m
  const keyHalfH = 88; // ~3.1m wide
  const keyX0 = bx1 - keyLen;
  ctx.fillStyle = '#e7bb4c';
  ctx.fillRect(keyX0, midY - keyHalfH, keyLen, keyHalfH * 2);

  // Subtle wear inside paint
  const paintGrad = ctx.createRadialGradient(bx1 - 95, midY, 12, bx1 - 95, midY, 150);
  paintGrad.addColorStop(0, 'rgba(255,244,200,0.14)');
  paintGrad.addColorStop(1, 'rgba(180,128,28,0.08)');
  ctx.fillStyle = paintGrad;
  ctx.fillRect(keyX0, midY - keyHalfH, keyLen, keyHalfH * 2);

  // Center-of-key Delta Tau Delta circular crest/emblem (visible in satellite & Street View)
  const crestX = keyX0 + keyLen * 0.52;
  const crestY = midY;
  ctx.save();
  ctx.beginPath();
  ctx.arc(crestX, crestY, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#4e3c82';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#f5f0df';
  ctx.stroke();

  // Inner gold shield + Delt Greek monogram ΔΤΔ
  ctx.beginPath();
  ctx.moveTo(crestX, crestY - 30);
  ctx.lineTo(crestX + 24, crestY - 18);
  ctx.lineTo(crestX + 20, crestY + 12);
  ctx.lineTo(crestX, crestY + 30);
  ctx.lineTo(crestX - 20, crestY + 12);
  ctx.lineTo(crestX - 24, crestY - 18);
  ctx.closePath();
  ctx.fillStyle = '#e7bb4c';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.fillStyle = '#3f2e70';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ΔΤΔ', crestX, crestY - 1);
  ctx.restore();

  // Crisp off-white/pale-cream court markings
  ctx.strokeStyle = '#f4efe2';
  ctx.lineWidth = 5;

  // Outer court boundary rectangle
  ctx.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);

  // Key outline
  ctx.strokeRect(keyX0, midY - keyHalfH, keyLen, keyHalfH * 2);

  // Lane hash ticks along north & south key lines
  for (const offset of [68, 128, 180, 232]) {
    const tx = bx1 - offset;
    ctx.beginPath();
    ctx.moveTo(tx, midY - keyHalfH); ctx.lineTo(tx, midY - keyHalfH - 12);
    ctx.moveTo(tx, midY + keyHalfH); ctx.lineTo(tx, midY + keyHalfH + 12);
    ctx.stroke();
  }

  // Free-throw circle (solid western half, dashed eastern half inside paint)
  ctx.beginPath();
  ctx.arc(keyX0, midY, keyHalfH, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(keyX0, midY, keyHalfH, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  ctx.restore();

  // 3-point arc opening westward from hoop center + straight corner wings
  const hoopX = bx1 - 66;
  const arcR = 290;
  const wingHalfY = 266;
  const dx = Math.sqrt(Math.max(1, arcR * arcR - wingHalfY * wingHalfY));
  const ang = Math.asin(wingHalfY / arcR);
  ctx.beginPath();
  ctx.moveTo(bx1, midY - wingHalfY);
  ctx.lineTo(hoopX - dx, midY - wingHalfY);
  ctx.arc(hoopX, midY, arcR, Math.PI + ang, Math.PI - ang, true);
  ctx.lineTo(bx1, midY + wingHalfY);
  ctx.stroke();

  // Restricted-area mini arc under basket
  ctx.beginPath();
  ctx.arc(hoopX, midY, 44, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeChainLinkTexture() {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, s, s);
  ctx.strokeStyle = '#181b1f';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'square';
  const step = 16;
  for (let i = -s; i <= s * 2; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + s, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, s); ctx.lineTo(i + s, 0); ctx.stroke();
  }
  // Subtle metallic highlight on black vinyl wire twists
  ctx.strokeStyle = 'rgba(130,142,155,0.22)';
  ctx.lineWidth = 1.2;
  for (let i = -s; i <= s * 2; i += step) {
    ctx.beginPath(); ctx.moveTo(i + 1, 0); ctx.lineTo(i + s + 1, s); ctx.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeBackboardTexture() {
  const w = 256, h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  // Subtle tinted tempered glass sheen
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgba(218,232,244,0.34)');
  g.addColorStop(0.5, 'rgba(195,212,226,0.22)');
  g.addColorStop(1, 'rgba(225,238,248,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Dark outer steel frame + crisp white NCAA border & shooter's square
  ctx.strokeStyle = '#202428';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.strokeStyle = '#f6f7f9';
  ctx.lineWidth = 6;
  ctx.strokeRect(11, 11, w - 22, h - 22);
  ctx.lineWidth = 5;
  ctx.strokeRect(w * 0.5 - 38, h - 78, 76, 56);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeDeckLatticeTexture() {
  const w = 512, h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Dark shadow backing behind diagonal wood lattice
  ctx.fillStyle = '#332418';
  ctx.fillRect(0, 0, w, h);

  // Warm cedar diagonal criss-cross lattice slats
  const step = 20;
  ctx.strokeStyle = '#9c6e46';
  ctx.lineWidth = 5.5;
  for (let i = -h; i < w + h; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
  }
  // Light wood highlight on diagonal slats
  ctx.strokeStyle = '#b48256';
  ctx.lineWidth = 1.6;
  for (let i = -h; i < w + h; i += step) {
    ctx.beginPath(); ctx.moveTo(i - 1, 0); ctx.lineTo(i + h - 1, h); ctx.stroke();
  }
  // Top & bottom cedar trim rails + vertical framing battens
  ctx.fillStyle = '#8b5e38';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);
  for (const bx of [0, 126, 254, 382, w - 8]) ctx.fillRect(bx, 0, 8, h);

  // Iconic painted purple & white Δ Τ Δ letters centered on west lattice (facing Grant/Northwestern)
  ctx.font = 'bold 74px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#e7bb4c';
  ctx.fillStyle = '#4c3882';
  for (const [ch, x] of [['Δ', 176], ['Τ', 256], ['Δ', 336]]) {
    ctx.strokeText(ch, x, h * 0.53);
    ctx.fillText(ch, x, h * 0.53);
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildDeltCourt(scene, world, material) {
  const { west, east, north, south, cx, cz } = DELT_COURT;
  const group = new T.Group();
  group.name = 'Delta Tau Delta Basketball Court';

  const gY = (x, z) => world.ground(x, z) + 0.305;
  const builder = landmarkBuilder(group, { x: cx, y: 0, z: cz }, material);
  const bx = x => x - cx;
  const bz = z => z - cz;

  // 1) Terrain-conforming purple & gold painted basketball court (6x8 grid = 96 tris, 1 draw call)
  const segX = 6, segZ = 8;
  const courtGeo = new T.PlaneGeometry(east - west, south - north, segX, segZ);
  courtGeo.rotateX(-Math.PI / 2);
  const pos = courtGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wz = cz + pos.getZ(i);
    pos.setY(i, gY(wx, wz) + 0.014);
  }
  courtGeo.computeVertexNormals();
  const courtMat = new T.MeshStandardMaterial({
    map: makeDeltCourtTexture(),
    roughness: 0.78,
    metalness: 0.02,
  });
  const courtMesh = new T.Mesh(courtGeo, courtMat);
  courtMesh.position.set(cx, 0, cz);
  courtMesh.receiveShadow = true;
  courtMesh.name = 'Delt Court Surface';
  group.add(courtMesh);

  // Subtle dark-asphalt perimeter curb skirt around court slab
  const curbCol = '#47494e';
  const cw = east - west, cl = south - north;
  builder.box(cw + 0.24, 0.22, 0.16, 0, gY(cx, north) - 0.09, bz(north - 0.04), curbCol, 4);
  builder.box(cw + 0.24, 0.22, 0.16, 0, gY(cx, south) - 0.09, bz(south + 0.04), curbCol, 4);
  builder.box(0.16, 0.22, cl + 0.24, bx(west - 0.04), gY(west, cz) - 0.09, 0, curbCol, 4);
  builder.box(0.16, 0.22, cl + 0.24, bx(east + 0.04), gY(east, cz) - 0.09, 0, curbCol, 4);

  // Concrete east walkway between east fence and Delt brick wall + trimmed evergreen hedges
  const walkX = 317.25;
  const walkY = gY(walkX, cz);
  builder.box(2.15, 0.18, cl + 1.4, bx(walkX), walkY - 0.09, 0, '#9d9a91', 4);
  // Evergreen foundation shrubs along Delt's west brick wall (x=318.85)
  for (let i = 0; i < 6; i++) {
    const sz = north + 1.0 + i * 1.85;
    const sy = gY(318.8, sz);
    builder.box(0.95, 0.85, 1.45, bx(318.82), sy + 0.42, bz(sz), '#325031', 0);
    builder.box(0.84, 0.20, 1.32, bx(318.82), sy + 0.88, bz(sz), '#3f633c', 0);
  }
  // 3 small round boxwood shrubs outside southeast low fence (visible in Street View)
  for (const sx of [312.3, 313.8, 315.3]) {
    const sy = gY(sx, south + 0.65);
    builder.box(0.68, 0.56, 0.68, bx(sx), sy + 0.28, bz(south + 0.65), '#365434', 0);
    builder.box(0.56, 0.16, 0.56, bx(sx), sy + 0.60, bz(south + 0.65), '#446840', 0);
  }

  // 2) 3-SIDED BLACK VINYL-COATED CHAIN-LINK FENCE
  //    - East baseline (x=315.95): full-length tall backstop (~3.05m / 10ft, 4 bays)
  //    - North sideline (z=33.3): eastern ~55% low (~1.35m / 4.5ft, 2 bays, x=310.6..315.95)
  //    - South sideline (z=44.9): eastern ~55% low (~1.35m / 4.5ft, 2 bays, x=310.6..315.95)
  //    - West sideline: NO chain-link fence (open corners + wooden ΔΤΔ bleacher deck)
  const blackSteel = '#1d2126';
  const fEast = east + 0.16;     // 315.96
  const fNorth = north - 0.12;   // 33.28
  const fSouth = south + 0.12;   // 44.92
  const fSideWest = 310.6;       // terminates right at north/south mid-sideline light poles
  const tallH = 3.05;
  const lowH = 1.35;

  const fencePositions = [];
  const fenceUVs = [];
  function addFenceSpan(ax, az, bx2, bz2, h) {
    const len = Math.hypot(bx2 - ax, bz2 - az);
    const ya = gY(ax, az), yb = gY(bx2, bz2);
    const repU = len * 0.85, repV = h * 0.85;
    // Two triangles forming one vertical quad
    fencePositions.push(
      ax, ya, az,  bx2, yb, bz2,  bx2, yb + h, bz2,
      ax, ya, az,  bx2, yb + h, bz2,  ax, ya + h, az
    );
    fenceUVs.push(
      0, 0,  repU, 0,  repU, repV,
      0, 0,  repU, repV,  0, repV
    );
  }

  // East tall backstop (4 bays, 5 vertical posts + top & mid rail)
  addFenceSpan(fEast, fNorth, fEast, fSouth, tallH);
  for (let i = 0; i <= 4; i++) {
    const pz = T.MathUtils.lerp(fNorth, fSouth, i / 4);
    const py = gY(fEast, pz);
    builder.box(0.075, tallH + 0.16, 0.075, bx(fEast), py + tallH * 0.5 - 0.04, bz(pz), blackSteel, 0);
  }
  const eastMidY = gY(fEast, cz);
  builder.box(0.055, 0.055, fSouth - fNorth + 0.06, bx(fEast), eastMidY + tallH, 0, blackSteel, 0);
  builder.box(0.042, 0.042, fSouth - fNorth + 0.06, bx(fEast), eastMidY + lowH, 0, blackSteel, 0);

  // North & South partial low fences (eastern half only, 2 bays each = 3 posts + top rail)
  for (const fz of [fNorth, fSouth]) {
    addFenceSpan(fSideWest, fz, fEast, fz, lowH);
    for (let i = 0; i < 2; i++) {
      const px = T.MathUtils.lerp(fSideWest, fEast, i / 2);
      const py = gY(px, fz);
      builder.box(0.068, lowH + 0.16, 0.068, bx(px), py + lowH * 0.5 - 0.04, bz(fz), blackSteel, 0);
    }
    const midX = (fSideWest + fEast) * 0.5;
    const midY = gY(midX, fz);
    builder.box(fEast - fSideWest + 0.05, 0.05, 0.05, bx(midX), midY + lowH, bz(fz), blackSteel, 0);
  }

  const chainGeo = new T.BufferGeometry();
  chainGeo.setAttribute('position', new T.Float32BufferAttribute(fencePositions, 3));
  chainGeo.setAttribute('uv', new T.Float32BufferAttribute(fenceUVs, 2));
  chainGeo.computeVertexNormals();
  const chainMat = new T.MeshStandardMaterial({
    map: makeChainLinkTexture(),
    transparent: false,
    alphaTest: 0.34,
    side: T.DoubleSide,
    roughness: 0.68,
    metalness: 0.28,
  });
  const chainMesh = new T.Mesh(chainGeo, chainMat);
  chainMesh.name = 'Delt Court 3-Sided Fence';
  group.add(chainMesh);

  // 3) BASKETBALL HOOP ON EAST BASELINE (facing West toward Grant St)
  const poleX = east - 0.05; // 315.75
  const hoopBase = gY(poleX, cz);
  // Heavy-duty black square stanchion pole + gusseted extension arm
  builder.box(0.17, 3.35, 0.17, bx(poleX), hoopBase + 1.675, 0, blackSteel, 0);
  builder.box(0.30, 0.16, 0.30, bx(poleX), hoopBase + 0.08, 0, '#363a40', 4);
  builder.box(0.86, 0.13, 0.13, bx(poleX - 0.43), hoopBase + 3.24, 0, blackSteel, 0);
  // Diagonal brace strut
  const brace = new T.BoxGeometry(0.74, 0.08, 0.09).rotateZ(-0.54)
    .translate(bx(poleX - 0.36), hoopBase + 2.94, 0);
  builder.add(brace, blackSteel, 0);
  // H-frame steel backboard mount bracket
  const boardX = poleX - 0.88; // 314.87
  builder.box(0.06, 0.62, 0.88, bx(boardX + 0.045), hoopBase + 3.36, 0, blackSteel, 0);

  // Clear tempered-glass backboard with white NCAA border & shooter's square
  const boardMat = new T.MeshStandardMaterial({
    map: makeBackboardTexture(),
    transparent: true,
    opacity: 0.92,
    roughness: 0.15,
    metalness: 0.1,
    side: T.DoubleSide,
  });
  const boardMesh = new T.Mesh(new T.BoxGeometry(0.05, 1.07, 1.83), boardMat);
  boardMesh.position.set(boardX, hoopBase + 3.43, cz);
  boardMesh.name = 'Delt Hoop Backboard';
  group.add(boardMesh);

  // Orange breakaway rim + white woven nylon net
  const rimX = boardX - 0.36;
  const rimY = hoopBase + 3.05;
  builder.box(0.14, 0.09, 0.14, bx(boardX - 0.08), rimY, 0, '#d94d1e', 0);
  builder.add(
    new T.TorusGeometry(0.23, 0.018, 6, 16).rotateX(Math.PI / 2).translate(bx(rimX), rimY, 0),
    '#e35220', 0
  );
  const up = new T.Vector3(0, 1, 0);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    for (const sgn of [-1, 1]) {
      const p0 = new T.Vector3(bx(rimX) + Math.cos(a) * 0.22, rimY - 0.02, Math.sin(a) * 0.22);
      const p1 = new T.Vector3(bx(rimX) + Math.cos(a + sgn * 0.36) * 0.135, rimY - 0.36, Math.sin(a + sgn * 0.36) * 0.135);
      const dir = p1.clone().sub(p0);
      const q = new T.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
      builder.add(
        new T.CylinderGeometry(0.0055, 0.0055, dir.length(), 4).applyQuaternion(q)
          .translate(...p0.lerp(p1, 0.5).toArray()),
        '#e8e4d8', 0
      );
    }
  }
  builder.add(
    new T.TorusGeometry(0.145, 0.006, 4, 12).rotateX(Math.PI / 2).translate(bx(rimX), rimY - 0.30, 0),
    '#e4e0d4', 0
  );

  // 4) CUSTOM WOODEN LOUNGE BLEACHER / DECK ON WEST EDGE (with west ΔΤΔ diagonal lattice)
  const deckW = 2.02;
  const deckL = 8.8;
  const deckX = west - 0.06 - deckW * 0.5; // 305.83 (spans 304.82..306.84)
  const deckBase = gY(deckX, cz);
  const cedar = '#9b6b42';
  const cedarLight = '#b37e50';
  const cedarDark = '#6e492b';

  // Raised cedar deck floor + skirting foundation
  builder.box(deckW, 0.14, deckL, bx(deckX), deckBase + 0.18, 0, cedarLight, 0);
  builder.box(deckW - 0.08, 0.28, deckL - 0.08, bx(deckX), deckBase - 0.02, 0, cedarDark, 0);

  // Horizontal-slat wooden end guardrails at north & south ends of deck
  for (const sgn of [-1, 1]) {
    const ez = sgn * (deckL * 0.5 - 0.05);
    builder.box(0.09, 1.06, 0.09, bx(deckX - deckW * 0.5 + 0.06), deckBase + 0.72, ez, cedarDark, 0);
    builder.box(0.09, 1.06, 0.09, bx(deckX + deckW * 0.5 - 0.06), deckBase + 0.72, ez, cedarDark, 0);
    for (const ry of [0.42, 0.62, 0.82, 1.02, 1.22]) {
      builder.box(deckW - 0.06, 0.11, 0.045, bx(deckX), deckBase + ry, ez, cedar, 0);
    }
  }

  // Ergonomic slanted lounge bench seat + angled backrest facing East onto the court
  const benchLen = deckL - 0.24;
  // Horizontal bench seat planks
  builder.box(0.56, 0.07, benchLen, bx(deckX + 0.08), deckBase + 0.62, 0, cedarLight, 0);
  // Slanted upper backrest leaning west toward the lattice top cap
  const backrest = new T.BoxGeometry(0.08, 0.78, benchLen).rotateZ(0.38)
    .translate(bx(deckX - 0.36), deckBase + 0.94, 0);
  builder.add(backrest, cedar, 0);
  // Flat cedar top rail/drink ledge running along the top of the west wall (visible in Street View)
  builder.box(0.34, 0.07, deckL + 0.06, bx(deckX - deckW * 0.5 + 0.17), deckBase + 1.28, 0, cedarLight, 0);
  // Structural vertical & diagonal timber ribs along the bench
  for (let i = 0; i <= 5; i++) {
    const rz = T.MathUtils.lerp(-deckL * 0.5 + 0.35, deckL * 0.5 - 0.35, i / 5);
    builder.box(0.08, 0.44, 0.08, bx(deckX + 0.26), deckBase + 0.42, rz, cedarDark, 0);
    builder.box(0.09, 1.12, 0.09, bx(deckX - deckW * 0.5 + 0.06), deckBase + 0.70, rz, cedarDark, 0);
  }

  // West exterior diagonal wood lattice panel with Δ Τ Δ letters facing Northwestern Ave / Grant St
  const latticeMat = new T.MeshStandardMaterial({
    map: makeDeckLatticeTexture(),
    roughness: 0.82,
    metalness: 0.0,
    side: T.DoubleSide,
  });
  const latticeMesh = new T.Mesh(new T.PlaneGeometry(deckL, 1.16), latticeMat);
  latticeMesh.rotation.y = -Math.PI / 2;
  latticeMesh.position.set(deckX - deckW * 0.5 - 0.015, deckBase + 0.70, cz);
  latticeMesh.name = 'Delt Deck Lattice';
  group.add(latticeMesh);

  // 5) TWO TALL BLACK DUAL-HEAD LED FLOODLIGHT POLES (at north & south mid-sidelines)
  for (const [lx, lz, sgn] of [[fSideWest, fNorth - 0.28, 1], [fSideWest, fSouth + 0.28, -1]]) {
    const ly = gY(lx, lz);
    const poleH = 5.95;
    builder.box(0.13, poleH, 0.13, bx(lx), ly + poleH * 0.5, bz(lz), blackSteel, 0);
    builder.box(0.28, 0.24, 0.28, bx(lx), ly + 0.12, bz(lz), '#7d7a74', 4);
    // Horizontal top twin-head crossbar
    builder.box(0.86, 0.08, 0.09, bx(lx), ly + poleH, bz(lz), blackSteel, 0);
    // Dual shoebox LED fixtures aimed inward onto court (lens uses finish=5 for dusk/night glow)
    for (const dx of [-0.34, 0.34]) {
      builder.box(0.26, 0.08, 0.36, bx(lx + dx), ly + poleH + 0.05, bz(lz + sgn * 0.10), blackSteel, 0);
      builder.box(0.21, 0.03, 0.26, bx(lx + dx), ly + poleH + 0.005, bz(lz + sgn * 0.10), '#f6dd9c', 5);
    }
  }

  builder.finish('Delta Tau Delta Basketball Court Architecture');
  scene.add(group);

  // Distance culling: +0 tris & +0 draw calls at Engineering Fountain (342m) & Bell Tower (327m) on Low/Medium!
  return function updateDeltCourt(camera, tier = 1) {
    const maxDist = tier === 2 ? 420 : tier === 1 ? 285 : 210;
    const dx = camera.position.x - cx;
    const dz = camera.position.z - cz;
    group.visible = dx * dx + dz * dz < maxDist * maxDist;
  };
}
