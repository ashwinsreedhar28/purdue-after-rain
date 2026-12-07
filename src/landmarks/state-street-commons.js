import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// STATE STREET COMMONS — 320 W STATE ST / 100-120 ANDREW PLACE (OSM 116427224)
// ============================================================================
// Ground-truth March/May 2026 Google Street View + Maps 3D bespoke landmark:
//   - Uniform 4-story mottled red-brown brick mixed-use building (14.0m parapet)
//     with continuous tan/cream precast 1st-to-2nd floor belt course & coping
//   - West (Andrew Pl / Grant St side, 55.9m):
//       * 5 projecting tan precast/EIFS walk-out balcony stacks (floors 2-4)
//         with scrolled corbels, vertical beige metal picket railings, arched
//         4th-floor openings, flat parapet caps on Stacks #1, #2, #5, and
//         triangular pedimented gables rising above the parapet on Stacks #3 & #4
//       * Center bay (between gabled Stacks #3 & #4, above Fratello Properties):
//         red brick on floor 2 transitioning to light tan/beige EIFS on floors 3-4
//       * Full ground-floor retail & lobby sequence (South to North):
//           1. SW 1-story recessed brick-pier covered arcade + Mad Mushroom South sign
//           2. Mad Mushroom North sign + fenced patio w/ 3 red metal picnic tables
//           3. Fratello Properties center bay
//           4. Poke Hibachi storefront + neon OPEN
//           5. State Street Commons ("120") apartment lobby + brushed-metal frieze sign
//           6. Open 2-bay brick-pier tuck-under parking undercroft + parked cars
//   - South (W State St): SW covered arcade, Mad Mushroom signage & gooseneck lamps,
//     Mad Mushroom lower glass decal bays, blank east sign panel, single/triple/paired
//     upper windows, and SE recessed corridor
//   - East (Rear Alley): shallow U-court with light tan EIFS upper floors (2-4),
//     2nd-floor vertical wood-slat privacy fence + blue terrace umbrella, 1st-floor
//     service wall w/ stacked AC condensers & red dumpster, north tuck-under opening
//   - Roof: white flat membrane roof, NW raised tan EIFS stair bulkhead, 4 rooftop
//     HVAC clusters along centerline
//
// Budget: 3 draw calls total (1 merged finishMaterial + 1 merged glow + 1 packed
// 512x512 CanvasTexture sign atlas mesh), lazy-loaded & tier distance-culled.

export const STATE_STREET_COMMONS_ID = 116427224;
export const STATE_STREET_COMMONS_HEIGHT = 14.0;

const P = {
  brick: '#844437',
  brickDeep: '#6c352a',
  brickWarm: '#924d3e',
  precast: '#d8cebc',
  precastLight: '#e5dccb',
  precastShade: '#bcae98',
  stucco: '#ddd3c0',
  stuccoShade: '#c9beaa',
  roofWhite: '#d5d4cf',
  roofCap: '#bfb7a6',
  bronzeDark: '#23262b',
  bronzeMid: '#373b42',
  railingTan: '#c8bca6',
  windowTan: '#d8cfb9',
  glassWarmA: '#6c6050',
  glassWarmB: '#7a6850',
  glassCool: '#3c4d5a',
  glassDeep: '#222b33',
  glassLobby: '#766654',
  concrete: '#b7b2a8',
  concreteDark: '#8b867d',
  asphalt: '#3e4248',
  gravel: '#9a9488',
  patioRed: '#b82925',
  patioRedDark: '#8f1f1c',
  woodFence: '#9e7248',
  woodDark: '#6e4c2e',
  umbrellaBlue: '#28649c',
  dumpsterRed: '#9e2b26',
  hvacGray: '#9da3a8',
  hvacDark: '#5b6168',
  shrub: '#355933',
  glowWarm: '#ffd58c',
  glowSoft: '#ffdfa4',
  neonRed: '#ff4a3d',
  neonGold: '#ffdf78',
};

function makeBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex, finish = 0) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    if (!g.attributes.uv) {
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2));
    }
    tmpColor.set(hex);
    const colors = new Float32Array(count * 3);
    const finishes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
      finishes[i] = finish;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(finishes, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, hex, finish = 0, ry = 0, rx = 0, rz = 0) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function cyl(rt, rb, h, x, y, z, hex, finish = 0, segs = 8, ry = 0, rx = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function quad(w, h, x, y, z, hex, finish = 0, ry = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function frontShape(pts, depth, x, y, z, hex, finish = 0, ry = 0) {
    const shape = new T.Shape(pts.map(([u, v]) => new T.Vector2(u, v)));
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function build(material, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { add, box, cyl, quad, frontShape, build };
}

function makeGlowBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    tmpColor.set(hex);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, hex, ry = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex);
  }

  function quad(w, h, x, y, z, hex, ry = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex);
  }

  function build(name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mat = new T.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      emissive: '#ffffff',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.0,
    });
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return { mesh, geo: merged, mat };
  }

  return { box, quad, build };
}

// Local facade helper: wall origin at (ox, baseY, oz) facing outward normal (nx, nz),
// with u running left-to-right when viewing the wall from outside.
function makeWall(m, glow, ox, baseY, oz, nx, nz) {
  const len = Math.hypot(nx, nz) || 1;
  const fx = nx / len;
  const fz = nz / len;
  // Right-hand tangent when facing wall from outside: u+ = (fz, -fx)
  const tx = fz;
  const tz = -fx;
  const yaw = Math.atan2(fx, fz);

  function toW(u, out) {
    return [ox + u * tx + out * fx, oz + u * tz + out * fz];
  }

  return {
    yaw,
    toW,
    box(w, h, d, u, y, out, hex, finish = 0, extraYaw = 0, rx = 0, rz = 0) {
      const [wx, wz] = toW(u, out);
      m.box(w, h, d, wx, baseY + y, wz, hex, finish, yaw + extraYaw, rx, rz);
    },
    cyl(rt, rb, h, u, y, out, hex, finish = 0, segs = 8, extraYaw = 0, rx = 0, rz = 0) {
      const [wx, wz] = toW(u, out);
      m.cyl(rt, rb, h, wx, baseY + y, wz, hex, finish, segs, yaw + extraYaw, rx, rz);
    },
    quad(w, h, u, y, out, hex, finish = 0) {
      const [wx, wz] = toW(u, out);
      m.quad(w, h, wx, baseY + y, wz, hex, finish, yaw);
    },
    frontShape(pts, depth, u, y, out, hex, finish = 0) {
      const [wx, wz] = toW(u, out);
      m.frontShape(pts, depth, wx, baseY + y, wz, hex, finish, yaw);
    },
    glowBox(w, h, d, u, y, out, hex) {
      const [wx, wz] = toW(u, out);
      glow.box(w, h, d, wx, baseY + y, wz, hex, yaw);
    },
    glowQuad(w, h, u, y, out, hex) {
      const [wx, wz] = toW(u, out);
      glow.quad(w, h, wx, baseY + y, wz, hex, yaw);
    },
  };
}

// Single packed 512x512 CanvasTexture atlas for all 7 State Street Commons storefronts/plaques (1 draw call)
// Atlas rows (8 equal strips of 64px height, UV v = [1 - (row+1)/8, 1 - row/8]):
//   Row 0: MAD MUSHROOM (PIZZA · CHEESESTIX · SANDWICHES · PASTA · SOUP · SALADS)
//   Row 1: MAD MUSHROOM (compact bold banner for North bay & State St arcade)
//   Row 2: FRATELLO PROPERTIES (PROPERTY MANAGEMENT)
//   Row 3: POKE HIBACHI (POKE BOWLS · HIBACHI)
//   Row 4: STATE STREET COMMONS (brushed-silver letters on brick tone)
//   Row 5: 120 (carved stone address plaque)
//   Row 6: Mad Mushroom State St lower glass decal ("HOME OF THE ORIGINAL CHEESESTIX · MADMUSHROOM.COM")
//   Row 7: Neon OPEN / 320 SLICE OF THE DAY window sign
function buildPackedSignAtlasMesh(placements) {
  if (typeof document === 'undefined' || !placements.length) return null;
  const W = 512;
  const H = 512;
  const ROW_H = 64;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Row 0: Mad Mushroom full white/cream storefront sign
  {
    const y0 = 0;
    ctx.fillStyle = '#f4efe2';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.strokeStyle = '#5a224d';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, y0 + 4, W - 8, ROW_H - 8);
    ctx.fillStyle = '#5f1f4e';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('MAD MUSHROOM', W * 0.5, y0 + 25, W - 24);
    ctx.fillStyle = '#9c2520';
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('PIZZA · CHEESESTIX · SANDWICHES · PASTA · SOUP · SALADS', W * 0.5, y0 + 48, W - 20);
  }

  // Row 1: Mad Mushroom bold marquee sign (North bay + State St)
  {
    const y0 = ROW_H * 1;
    ctx.fillStyle = '#f5f0e4';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.strokeStyle = '#602250';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, y0 + 4, W - 8, ROW_H - 8);
    ctx.fillStyle = '#5b1d4a';
    ctx.font = '900 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('MAD MUSHROOM', W * 0.5, y0 + 26, W - 26);
    ctx.fillStyle = '#b62d26';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.fillText('HOME OF THE ORIGINAL CHEESESTIX', W * 0.5, y0 + 50, W - 24);
  }

  // Row 2: Fratello Properties (cream/tan rectangular sign)
  {
    const y0 = ROW_H * 2;
    ctx.fillStyle = '#eee6d4';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.strokeStyle = '#6c5a44';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, y0 + 4, W - 8, ROW_H - 8);
    ctx.fillStyle = '#2d3b4e';
    ctx.font = '700 29px Georgia, "Times New Roman", serif';
    ctx.fillText('Fratello Properties', W * 0.5, y0 + 25, W - 26);
    ctx.fillStyle = '#6d573d';
    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    ctx.fillText('PROPERTY MANAGEMENT · WEST LAFAYETTE', W * 0.5, y0 + 49, W - 24);
  }

  // Row 3: Poke Hibachi (white rectangular sign w/ bowl motif)
  {
    const y0 = ROW_H * 3;
    ctx.fillStyle = '#f7f6f1';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.strokeStyle = '#1f3640';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, y0 + 4, W - 8, ROW_H - 8);
    // Stylized orange/teal poke bowl icon in center-left
    ctx.fillStyle = '#d9532b';
    ctx.beginPath();
    ctx.arc(W * 0.38, y0 + 29, 13, 0, Math.PI, false);
    ctx.fill();
    ctx.fillStyle = '#2a8f63';
    ctx.fillRect(W * 0.355, y0 + 20, 24, 6);
    ctx.fillStyle = '#1b2f38';
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.fillText('Poke     Hibachi', W * 0.50, y0 + 26, W - 26);
    ctx.fillStyle = '#b84224';
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('FRESH POKE BOWLS · HIBACHI GRILL', W * 0.5, y0 + 49, W - 24);
  }

  // Row 4: STATE STREET COMMONS (raised brushed-silver lettering on red-brown brick frieze)
  {
    const y0 = ROW_H * 4;
    ctx.fillStyle = '#7e3f33';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.fillStyle = '#6b3328';
    for (let by = y0 + 8; by < y0 + ROW_H; by += 14) {
      ctx.fillRect(0, by, W, 2);
    }
    ctx.fillStyle = 'rgba(20,10,8,0.55)';
    ctx.font = '700 29px Georgia, "Times New Roman", serif';
    ctx.fillText('STATE STREET COMMONS', W * 0.5 + 2, y0 + 34, W - 22);
    ctx.fillStyle = '#e2e5ea';
    ctx.fillText('STATE STREET COMMONS', W * 0.5, y0 + 32, W - 22);
  }

  // Row 5: Stone "120" address plaque
  {
    const y0 = ROW_H * 5;
    ctx.fillStyle = '#d8cebc';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.strokeStyle = '#9b8e7a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, y0 + 6, W - 16, ROW_H - 12);
    ctx.fillStyle = '#2c2621';
    ctx.font = '800 40px Georgia, "Times New Roman", serif';
    ctx.fillText('120', W * 0.5, y0 + 34, W - 30);
  }

  // Row 6: Mad Mushroom State St lower glass decal band
  {
    const y0 = ROW_H * 6;
    ctx.fillStyle = '#4c2041';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.fillStyle = '#ffdf78';
    ctx.fillRect(0, y0, W, 5);
    ctx.fillRect(0, y0 + ROW_H - 5, W, 5);
    ctx.fillStyle = '#fff3c4';
    ctx.font = '900 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('HOME OF THE ORIGINAL CHEESESTIX', W * 0.5, y0 + 24, W - 20);
    ctx.fillStyle = '#ffd562';
    ctx.font = '700 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('ORDER ONLINE · MADMUSHROOM.COM · PIZZA · SANDWICHES', W * 0.5, y0 + 47, W - 20);
  }

  // Row 7: Glowing OPEN / 320 SLICE OF THE DAY accent window badge
  {
    const y0 = ROW_H * 7;
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(0, y0, W, ROW_H);
    ctx.strokeStyle = '#ff4a3d';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, y0 + 6, W - 12, ROW_H - 12);
    ctx.fillStyle = '#ff5c4d';
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.fillText('OPEN  ·  320 W STATE', W * 0.5, y0 + 26, W - 24);
    ctx.fillStyle = '#ffe17a';
    ctx.font = '800 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('SLICE OF THE DAY · LATE NIGHT', W * 0.5, y0 + 49, W - 24);
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  const geos = [];
  for (const p of placements) {
    const g = new T.PlaneGeometry(p.w, p.h);
    const uv = g.attributes.uv;
    const vTop = 1 - p.row / 8;
    const vBot = 1 - (p.row + 1) / 8;
    const pad = 0.004;
    for (let i = 0; i < uv.count; i++) {
      const v = uv.getY(i) > 0.5 ? vTop - pad : vBot + pad;
      uv.setY(i, v);
    }
    if (p.yaw) g.rotateY(p.yaw);
    g.translate(p.x, p.y, p.z);
    geos.push(g);
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();

  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: '#fff4dc',
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.04,
  });
  const mesh = new T.Mesh(merged, mat);
  mesh.name = 'State Street Commons Signage Atlas';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo: merged, mat, tex };
}

// Helper: 3 black gooseneck sign lamps mounted above a storefront sign band
function addGooseneckLamps(wall, uCenter, yMount, count, span, out = 0.16) {
  for (let i = 0; i < count; i++) {
    const u = count === 1 ? uCenter : uCenter + ((i / (count - 1)) - 0.5) * span;
    // Wall rosette plate + horizontal pipe arm + curved elbow + conical black shade
    wall.box(0.10, 0.10, 0.05, u, yMount, out, P.bronzeDark, 2);
    wall.box(0.04, 0.04, 0.44, u, yMount + 0.05, out + 0.22, P.bronzeDark, 2);
    wall.cyl(0.05, 0.13, 0.13, u, yMount - 0.02, out + 0.42, P.bronzeDark, 2, 7);
    wall.glowBox(0.11, 0.045, 0.11, u, yMount - 0.09, out + 0.42, P.glowWarm);
  }
}

// Helper: recessed apartment window with tan/cream sill, dark sash & mullions
function addUpperWindow(wall, u, yCenter, w, h, warm, out = 0.06, isTriple = false) {
  wall.quad(w + 0.12, h + 0.12, u, yCenter, out, P.windowTan, 3);
  wall.quad(w, h, u, yCenter, out + 0.018, warm ? P.glassWarmA : P.glassCool, warm ? 5 : 6);
  // Horizontal meeting rail
  wall.quad(w, 0.06, u, yCenter + 0.04, out + 0.032, P.windowTan, 3);
  if (isTriple) {
    for (const s of [-0.33, 0.33]) {
      wall.quad(0.06, h, u + w * s, yCenter, out + 0.032, P.windowTan, 3);
    }
  } else if (w > 1.55) {
    wall.quad(0.06, h, u, yCenter, out + 0.032, P.windowTan, 3);
  }
  // Projecting tan/cream rectangular stone sill
  wall.box(w + 0.24, 0.11, 0.16, u, yCenter - h * 0.5 - 0.07, out + 0.06, P.precastLight, 3);
  wall.box(w + 0.20, 0.10, 0.10, u, yCenter + h * 0.5 + 0.06, out + 0.03, P.precastShade, 3);
}

// Helper: Projecting tan precast/EIFS walk-out balcony stack (floors 2-4)
// Matches March 2026 Street View on Andrew Pl: scrolled corbels, vertical tan metal
// picket railings, recessed patio sliding glass doors, arched 4th-floor top opening,
// and flat parapet cap (Stacks #1, #2, #5) or triangular pedimented gable (Stacks #3, #4).
function addBalconyStack(wall, uCenter, hasGable, seed) {
  const bw = 3.65;
  const proj = 1.12;
  const sideW = 0.36;
  const openW = bw - sideW * 2;
  const fYs = [4.38, 7.45, 10.52];
  const fH = 3.07;

  // Scrolled / stepped tan precast corbel brackets supporting stack above 1st-floor piers
  for (const side of [-1, 1]) {
    const su = uCenter + side * (bw * 0.5 - sideW * 0.5);
    wall.box(0.38, 0.42, proj * 0.88, su, 4.18, proj * 0.44, P.precast, 3);
    wall.box(0.34, 0.34, proj * 0.58, su, 3.82, proj * 0.29, P.precastShade, 3);
    wall.box(0.30, 0.24, proj * 0.32, su, 3.55, proj * 0.16, P.precastShade, 3);
  }
  // Underside precast soffit slab of floor 2 balcony
  wall.box(bw + 0.12, 0.22, proj + 0.08, uCenter, 4.38, proj * 0.5, P.precastLight, 3);

  // Outer left & right tan precast/EIFS vertical framing piers rising floors 2-4
  for (const side of [-1, 1]) {
    const su = uCenter + side * (bw * 0.5 - sideW * 0.5);
    wall.box(sideW, 9.65, proj + 0.06, su, 4.38 + 9.65 * 0.5, proj * 0.5, P.precast, 3);
    // Front decorative trim molding strips on pier face
    wall.box(sideW + 0.06, 0.14, 0.08, su, 7.45, proj + 0.04, P.precastLight, 3);
    wall.box(sideW + 0.06, 0.14, 0.08, su, 10.52, proj + 0.04, P.precastLight, 3);
    wall.box(sideW + 0.08, 0.20, 0.10, su, 13.78, proj + 0.05, P.precastLight, 3);
  }

  for (let fl = 0; fl < 3; fl++) {
    const fy = fYs[fl];
    // Horizontal floor slab + crisp front fascia
    if (fl > 0) {
      wall.box(bw + 0.08, 0.22, proj + 0.06, uCenter, fy, proj * 0.5, P.precastLight, 3);
    }
    // Recessed dark walk-out balcony back wall & sliding glass patio doors
    wall.quad(openW + 0.10, fH - 0.22, uCenter, fy + fH * 0.5, 0.05, P.bronzeDark, 0);
    const warm = (seed + fl) % 2 === 0;
    wall.quad(openW * 0.78, fH - 0.58, uCenter, fy + 1.48, 0.09, warm ? P.glassWarmB : P.glassCool, warm ? 5 : 6);
    wall.quad(0.08, fH - 0.54, uCenter, fy + 1.48, 0.11, P.bronzeDark, 0);
    wall.quad(openW * 0.80, 0.08, uCenter, fy + 2.52, 0.11, P.bronzeDark, 0);

    // Vertical beige/tan metal picket railings (true walk-out balcony railing)
    const railY = fy + 0.11;
    const railH = 1.04;
    const railZ = proj - 0.06;
    wall.box(openW + 0.04, 0.055, 0.065, uCenter, railY + railH, railZ, P.railingTan, 2);
    wall.box(openW + 0.04, 0.045, 0.055, uCenter, railY + 0.12, railZ, P.railingTan, 2);
    const pickets = 9;
    for (let pk = 0; pk < pickets; pk++) {
      const pu = uCenter + ((pk / (pickets - 1)) - 0.5) * (openW - 0.26);
      wall.box(0.032, railH - 0.12, 0.032, pu, railY + 0.12 + (railH - 0.12) * 0.5, railZ, P.railingTan, 2);
    }
  }

  // Arched top opening at Floor 4 (semicircular tan precast spandrel arch)
  const archSpringY = 12.68;
  const archR = openW * 0.5;
  const archTopY = 14.08;
  const leftSpandrel = [
    [-archR - 0.02, 0],
    [-archR - 0.02, archTopY - archSpringY],
    [0.02, archTopY - archSpringY],
  ];
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI * 0.5 + (k / 6) * (Math.PI * 0.5);
    leftSpandrel.push([Math.cos(a) * archR, Math.sin(a) * (archR * 0.62)]);
  }
  wall.frontShape(leftSpandrel, 0.28, uCenter, archSpringY, proj - 0.22, P.precast, 3);

  const rightSpandrel = [
    [archR + 0.02, 0],
    [archR + 0.02, archTopY - archSpringY],
    [-0.02, archTopY - archSpringY],
  ];
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI * 0.5 - (k / 6) * (Math.PI * 0.5);
    rightSpandrel.push([Math.cos(a) * archR, Math.sin(a) * (archR * 0.62)]);
  }
  wall.frontShape(rightSpandrel, 0.28, uCenter, archSpringY, proj - 0.22, P.precast, 3);

  // Top crown cap: Triangular pedimented gable on Stacks #3 & #4, flat parapet cap on #1, #2, #5
  wall.box(bw + 0.26, 0.24, proj + 0.20, uCenter, 14.12, proj * 0.52, P.precastLight, 3);
  if (hasGable) {
    const gHalf = bw * 0.5 + 0.12;
    const gH = 1.92;
    // Recessed tan pediment tympanum
    wall.frontShape(
      [[-gHalf + 0.14, 0], [gHalf - 0.14, 0], [0, gH - 0.16]],
      proj + 0.04,
      uCenter,
      14.22,
      0.02,
      P.precast,
      3
    );
    // Crisp projecting triangular gable raking cornices
    const slopeLen = Math.hypot(gHalf + 0.18, gH + 0.10);
    const slopeAng = Math.atan2(gH + 0.04, gHalf + 0.14);
    for (const side of [-1, 1]) {
      wall.box(
        slopeLen,
        0.22,
        proj + 0.28,
        uCenter + side * (gHalf * 0.5),
        14.24 + gH * 0.5,
        proj * 0.54,
        P.precastLight,
        3,
        0,
        0,
        -side * slopeAng
      );
    }
    // Small decorative recessed circular oculus medallion inside pediment tympanum
    wall.cyl(0.32, 0.32, 0.08, uCenter, 14.88, proj + 0.08, P.precastShade, 3, 10, 0, Math.PI * 0.5, 0);
  } else {
    // Stepped flat parapet cap rising modestly above main roof parapet
    wall.box(bw + 0.08, 0.52, proj + 0.08, uCenter, 14.48, proj * 0.5, P.precast, 3);
    wall.box(bw + 0.24, 0.14, proj + 0.22, uCenter, 14.78, proj * 0.52, P.precastLight, 3);
  }
}

// Helper: Ground-floor dark-bronze glass storefront bay (windows + optional entry door)
function addStorefrontBay(wall, uCenter, bayW, gyLocal, opts = {}) {
  const { hasDoor = false, doorSide = -1, panes = 3, warmGlow = true, posterAccent = false } = opts;
  const baseH = 0.52;
  const glassTop = 3.22;
  const glassH = glassTop - baseH;
  const yMid = gyLocal + baseH + glassH * 0.5;

  // Low dark-brick / bronze bulkhead sill grounded cleanly into sidewalk
  wall.box(bayW + 0.08, baseH + 0.55, 0.20, uCenter, gyLocal + baseH * 0.5 - 0.25, 0.08, P.brickDeep, 1);
  wall.box(bayW + 0.12, 0.10, 0.24, uCenter, gyLocal + baseH, 0.10, P.precastShade, 3);

  // Dark bronze-black aluminum storefront frame surround + warm interior backdrop
  wall.box(bayW + 0.06, glassH + 0.12, 0.14, uCenter, yMid, 0.04, P.bronzeDark, 0);
  wall.quad(bayW - 0.12, glassH - 0.08, uCenter, yMid, 0.115, warmGlow ? P.glassWarmB : P.glassWarmA, 5);
  wall.glowQuad(bayW - 0.32, 0.16, uCenter, gyLocal + glassTop - 0.22, 0.125, P.glowSoft);

  // Horizontal transom bar
  wall.box(bayW, 0.08, 0.12, uCenter, gyLocal + 2.52, 0.10, P.bronzeDark, 0);

  // Vertical mullions & optional dark-framed glass entry door
  for (let i = 1; i < panes; i++) {
    const mu = uCenter - bayW * 0.5 + (i / panes) * bayW;
    wall.box(0.07, glassH, 0.12, mu, yMid, 0.11, P.bronzeDark, 0);
  }
  if (hasDoor) {
    const du = uCenter + doorSide * (bayW * 0.5 - 0.68);
    wall.box(1.12, 2.38, 0.12, du, gyLocal + 1.19, 0.09, P.bronzeDark, 0);
    wall.quad(0.94, 2.02, du, gyLocal + 1.24, 0.155, P.glassLobby, 5);
    wall.box(0.96, 0.22, 0.06, du, gyLocal + 0.13, 0.15, P.bronzeMid, 2);
    wall.box(0.05, 0.38, 0.07, du - doorSide * 0.32, gyLocal + 1.08, 0.18, P.precastLight, 2);
  }
  if (posterAccent) {
    // Framed Poke Hibachi menu/food posters visible in lower display window
    for (let k = 0; k < 2; k++) {
      const pu = uCenter + (k === 0 ? 0.46 : 1.12);
      wall.quad(0.50, 0.70, pu, gyLocal + 1.44, 0.128, '#e8e2d4', 0);
      wall.quad(0.42, 0.62, pu, gyLocal + 1.44, 0.133, k === 0 ? '#c99438' : '#a83c2a', 0);
    }
  }
}

// Helper: Red metal outdoor picnic table w/ attached benches (Mad Mushroom Andrew Pl patio)
function addRedPicnicTable(m, x, y, z, yaw = 0) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const b = (w, h, d, lx, ly, lz, hex, fin = 2) => {
    m.box(w, h, d, x + lx * c + lz * s, y + ly, z - lx * s + lz * c, hex, fin, yaw);
  };
  // Red perforated-metal tabletop
  b(1.52, 0.06, 0.74, 0, 0.76, 0, P.patioRed, 2);
  // Twin attached red benches
  for (const side of [-1, 1]) {
    b(1.52, 0.055, 0.28, 0, 0.44, side * 0.62, P.patioRed, 2);
    b(0.06, 0.06, 1.38, side * 0.56, 0.38, 0, P.bronzeDark, 2);
    b(0.06, 0.74, 0.06, side * 0.56, 0.37, 0.26, P.bronzeDark, 2);
    b(0.06, 0.74, 0.06, side * 0.56, 0.37, -0.26, P.bronzeDark, 2);
  }
}

// Helper: Simple parked compact sedan tucked inside north brick-pier parking undercroft
function addParkedUndercroftCar(m, x, y, z, yaw, bodyHex) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const b = (w, h, d, lx, ly, lz, hex, fin = 2) => {
    m.box(w, h, d, x + lx * c + lz * s, y + ly, z - lx * s + lz * c, hex, fin, yaw);
  };
  b(1.76, 0.54, 4.10, 0, 0.56, 0, bodyHex, 2);
  b(1.52, 0.50, 2.05, 0, 1.04, -0.15, P.glassDeep, 6);
  b(1.48, 0.08, 1.85, 0, 1.30, -0.15, bodyHex, 2);
  for (const sx of [-0.82, 0.82]) {
    for (const sz of [-1.25, 1.25]) {
      m.cyl(0.28, 0.28, 0.22, x + sx * c + sz * s, y + 0.28, z - sx * s + sz * c, '#1b1e22', 0, 8, yaw, 0, Math.PI * 0.5);
    }
  }
}

export function buildStateStreetCommons(scene, world, material) {
  if (!scene || !world?.buildings?.length) {
    return { update() {}, dispose() {} };
  }
  const b = world.buildings.find((item) => item.id === STATE_STREET_COMMONS_ID);
  if (!b) return { update() {}, dispose() {} };

  const group = new T.Group();
  group.name = 'State Street Commons (Mad Mushroom & Andrew Pl)';

  const m = makeBatch();
  const glow = makeGlowBatch();
  const signPlacements = [];

  const gAt = (x, z) => (world.ground ? world.ground(x, z) + 0.26 : b.y);

  // Footprint extents from real OSM polygon 116427224:
  // West (Andrew Pl): x = 402.1..402.3, z = 443.3..499.2 (55.9 m)
  // South (W State St): x = 403.1..421.0, z = 500.7 (17.9 m)
  // East (Alley): x = 420.2..421.0, z = 443.3..500.7 (57.4 m)
  // North (Lot): x = 402.1..420.2, z = 443.3 (18.1 m)
  const xW = 402.25;
  const xE = 420.55;
  const zN = 443.35;
  const zS = 500.65;
  const cx = (xW + xE) * 0.5; // 411.40
  const cz = (zN + zS) * 0.5; // 472.00
  const bw = xE - xW;         // 18.30
  const bd = zS - zN;         // 57.30

  // Reference base elevation (west mid) + deep foundation skirt so zero floating on slope
  const baseY = gAt(xW - 0.5, cz);
  const skirtBot = -2.2;
  const roofY = 13.75;
  const parapetTop = 14.22;

  // ==========================================================================
  // 1. PRIMARY 4-STORY MASSING (WITH SW CORNER ARCADE, NORTH PARKING UNDERCROFT
  //    & EAST SHALLOW U-COURT RECESS)
  // ==========================================================================

  // A) Floors 2-4 main upper volume (y = 4.18 .. 13.75):
  //    Full south wing (z = 491.5..500.65), full north wing (z = 443.35..454.5),
  //    and west bar (x = 402.25..416.2, z = 454.5..491.5) creating the shallow east U-court!
  const upperH = roofY - 4.18;
  const upperMidY = baseY + 4.18 + upperH * 0.5;
  // South wing upper (full width)
  m.box(bw, upperH, 9.20, cx, upperMidY, zS - 4.60, P.brick, 1);
  // North wing upper (full width)
  m.box(bw, upperH, 11.20, cx, upperMidY, zN + 5.60, P.brick, 1);
  // West central spine upper (x = 402.25..416.25, recessed 4.3m on east side for shallow U-court!)
  const spineW = 14.0;
  m.box(spineW, upperH, bd - 20.30, xW + spineW * 0.5, upperMidY, cz + 1.0, P.brick, 1);
  // East U-court light tan/beige stucco/EIFS upper cladding on the recessed east court face (floors 2-4)
  m.box(0.24, upperH - 0.15, bd - 20.40, xW + spineW + 0.04, upperMidY, cz + 1.0, P.stucco, 3);
  // Flanking north & south inner return walls of east U-court in matching light tan stucco
  m.box(4.35, upperH - 0.15, 0.22, xE - 2.18, upperMidY, zS - 9.22, P.stucco, 3);
  m.box(4.35, upperH - 0.15, 0.22, xE - 2.18, upperMidY, zN + 11.22, P.stucco, 3);

  // B) 1st-Floor Ground Level Core (y = skirtBot .. 4.18):
  //    - Recessed at SW corner (x = 402.25..405.8, z = 494.6..500.65) for covered brick-pier arcade!
  //    - Open at North end (z = 443.35..451.4) for 2-bay brick-pier tuck-under parking undercroft!
  //    - Full depth across center & east (so east U-court has 1st-floor service terrace deck!)
  const f1H = 4.18 - skirtBot;
  const f1MidY = baseY + (4.18 + skirtBot) * 0.5;
  // Main 1st-floor solid block (z = 451.4..494.6, full width)
  m.box(bw, f1H, 43.20, cx, f1MidY, 473.0, P.brick, 1);
  // South 1st-floor eastern section (x = 405.6..420.55, z = 494.6..500.65 — behind SW arcade)
  const seW = xE - 405.6;
  m.box(seW, f1H, 6.08, 405.6 + seW * 0.5, f1MidY, 497.62, P.brick, 1);

  // Continuous tan/cream precast horizontal belt course separating floor 1 from floor 2
  m.box(bw + 0.28, 0.34, bd + 0.28, cx, baseY + 4.22, cz, P.precastLight, 3);
  // Roof brick parapet walls + tan/limestone coping + white flat membrane roof
  m.box(bw - 0.5, 0.18, bd - 0.5, cx, baseY + roofY + 0.05, cz, P.roofWhite, 4);
  // West, South, North, East parapet bands
  m.box(0.42, 0.56, bd, xW + 0.21, baseY + roofY + 0.28, cz, P.brickDeep, 1);
  m.box(bw, 0.56, 0.42, cx, baseY + roofY + 0.28, zS - 0.21, P.brickDeep, 1);
  m.box(bw, 0.56, 0.42, cx, baseY + roofY + 0.28, zN + 0.21, P.brickDeep, 1);
  m.box(0.42, 0.56, 9.20, xE - 0.21, baseY + roofY + 0.28, zS - 4.60, P.brickDeep, 1);
  m.box(0.42, 0.56, 11.20, xE - 0.21, baseY + roofY + 0.28, zN + 5.60, P.brickDeep, 1);
  m.box(0.38, 0.54, bd - 20.4, xW + spineW - 0.19, baseY + roofY + 0.27, cz + 1.0, P.stuccoShade, 3);
  // Tan/limestone parapet coping cap
  m.box(0.56, 0.14, bd + 0.18, xW + 0.21, baseY + parapetTop, cz, P.precastLight, 3);
  m.box(bw + 0.18, 0.14, 0.56, cx, baseY + parapetTop, zS - 0.21, P.precastLight, 3);
  m.box(bw + 0.18, 0.14, 0.56, cx, baseY + parapetTop, zN + 0.21, P.precastLight, 3);
  m.box(0.54, 0.14, 9.3, xE - 0.21, baseY + parapetTop, zS - 4.60, P.precastLight, 3);
  m.box(0.54, 0.14, 11.3, xE - 0.21, baseY + parapetTop, zN + 5.60, P.precastLight, 3);

  // ==========================================================================
  // 2. SW CORNER 1-STORY RECESSED COVERED BRICK-PIER ARCADE (STATE & ANDREW PL)
  // ==========================================================================
  {
    const arcY = gAt(xW - 0.4, zS + 0.4);
    const arcH = baseY + 4.10 - arcY;
    // Concrete arcade walkway deck flush with both sidewalks
    m.box(3.85, 0.55, 6.45, xW + 1.85, arcY - 0.26, zS - 3.15, P.concrete, 4);
    // Light stucco ceiling soffit inside arcade + 3 warm recessed ceiling downlights
    m.box(3.55, 0.10, 6.05, xW + 1.78, baseY + 3.96, zS - 3.05, P.precastLight, 4);
    for (const [lx, lz] of [[xW + 1.4, zS - 1.5], [xW + 1.4, zS - 4.2], [xW + 2.8, zS - 1.5]]) {
      glow.box(0.36, 0.04, 0.36, lx, baseY + 3.89, lz, P.glowWarm);
    }
    // Square red-brown brick arcade structural corner piers with limestone bases
    for (const [px, pz] of [[xW + 0.38, zS - 0.38], [xW + 0.38, zS - 4.85], [xW + 3.45, zS - 0.38]]) {
      m.box(0.74, arcH + 0.35, 0.74, px, arcY + arcH * 0.5 - 0.15, pz, P.brickDeep, 1);
      m.box(0.84, 0.36, 0.84, px, arcY + 0.16, pz, P.precastShade, 3);
    }
    // Recessed Mad Mushroom double glass entry doors ("320") inside the covered corner arcade
    const doorWall = makeWall(m, glow, xW + 3.35, baseY, zS - 2.60, -1, 0);
    const gyD = arcY - baseY;
    doorWall.box(2.85, 3.45, 0.18, 0, gyD + 1.72, 0.02, P.bronzeDark, 0);
    doorWall.quad(2.55, 2.95, 0, gyD + 1.56, 0.12, P.glassWarmB, 5);
    doorWall.box(0.08, 2.50, 0.10, 0, gyD + 1.25, 0.14, P.bronzeDark, 0);
    doorWall.box(2.70, 0.10, 0.12, 0, gyD + 2.50, 0.14, P.bronzeDark, 0);
    // Warm neon OPEN / 320 SLICE OF THE DAY badge in arcade glass
    signPlacements.push({
      x: xW + 3.20,
      y: arcY + 1.98,
      z: zS - 1.94,
      w: 0.88,
      h: 0.38,
      yaw: -Math.PI * 0.5,
      row: 7,
    });
    // South-facing glass window inside arcade
    const sDoorWall = makeWall(m, glow, xW + 1.85, baseY, zS - 5.95, 0, 1);
    sDoorWall.box(2.75, 3.35, 0.16, 0, gyD + 1.68, 0.02, P.bronzeDark, 0);
    sDoorWall.quad(2.48, 2.85, 0, gyD + 1.54, 0.11, P.glassWarmA, 5);
    sDoorWall.glowQuad(2.20, 0.18, 0, gyD + 2.82, 0.12, P.glowSoft);
  }

  // ==========================================================================
  // 3. NORTH END 1-STORY OPEN 2-BAY BRICK-PIER TUCK-UNDER PARKING UNDERCROFT
  // ==========================================================================
  {
    const parkY = gAt(xW - 0.5, zN + 3.5);
    const undH = baseY + 4.10 - parkY;
    // Paved dark asphalt garage floor & recessed shadow interior
    m.box(bw - 0.6, 0.45, 8.20, cx, parkY - 0.20, zN + 4.05, P.asphalt, 4);
    m.box(bw - 1.2, 0.12, 8.00, cx, baseY + 3.98, zN + 4.05, P.concreteDark, 4);
    // Recessed concrete shear core / rear interior wall of garage
    m.box(bw - 2.4, undH, 0.35, cx, parkY + undH * 0.5, zN + 7.85, P.concreteDark, 4);
    // Interior garage ceiling fluorescent glow strips
    for (const gx of [xW + 4.8, xW + 12.6]) {
      glow.box(2.4, 0.06, 0.22, gx, baseY + 3.88, zN + 4.2, P.glowSoft);
    }
    // Sturdy red-brown brick piers supporting floors 2-4 over the 2-bay parking openings
    const pierPts = [
      [xW + 0.48, zN + 0.48],
      [xW + 0.48, zN + 4.25],
      [xW + 0.48, zN + 7.75],
      [cx, zN + 0.48],
      [xE - 0.48, zN + 0.48],
      [xE - 0.48, zN + 4.25],
      [xE - 0.48, zN + 7.75],
    ];
    for (const [px, pz] of pierPts) {
      m.box(0.92, undH + 0.35, 0.92, px, parkY + undH * 0.5 - 0.15, pz, P.brickDeep, 1);
      m.box(1.02, 0.38, 1.02, px, parkY + 0.18, pz, P.concrete, 4);
    }
    // 2 compact student cars parked cleanly inside the open tuck-under garage bays
    addParkedUndercroftCar(m, xW + 5.2, parkY + 0.02, zN + 3.9, Math.PI * 0.5, '#3b4a5e');
    addParkedUndercroftCar(m, xW + 13.0, parkY + 0.02, zN + 4.0, Math.PI * 0.5, '#7c3430');
    // Small landscaped gravel island + 2 low concrete bollards outside north end pier (clear of lobby doors)
    const islZ = zN + 7.9;
    const islY = gAt(xW - 1.0, islZ);
    m.box(1.55, 0.22, 1.95, xW - 0.90, islY - 0.05, islZ, P.gravel, 4);
    m.box(1.65, 0.14, 2.05, xW - 0.90, islY - 0.08, islZ, P.concrete, 4);
    for (const bz of [islZ - 0.68, islZ + 0.68]) {
      m.cyl(0.11, 0.12, 0.72, xW - 1.38, islY + 0.36, bz, P.concrete, 4, 8);
    }
    m.cyl(0.26, 0.38, 0.54, xW - 0.88, islY + 0.30, islZ, P.shrub, 0, 7);
  }

  // ==========================================================================
  // 4. WEST FACADE (ANDREW PLACE / GRANT STREET SIDE — 55.9m HERO ELEVATION!)
  // ==========================================================================
  // Wall origin at (xW, baseY, cz) facing West (-1, 0):
  // Tangent tx = 0, tz = 1 -> u = z - cz! (u < 0 is North toward zN; u > 0 is South toward zS)
  {
    const west = makeWall(m, glow, xW, baseY, cz, -1, 0);
    const uOf = (z) => z - cz;

    // 4A. Center Bay Accent Cladding (between gabled Stacks #3 z=469.6 & #4 z=480.2):
    //     Floor 2 stays red brick; Floors 3-4 transition to light tan/beige EIFS/stucco
    //     framed by horizontal precast bands!
    const uCenterBay = uOf(474.9);
    const centerW = 6.95;
    west.box(centerW, 6.28, 0.16, uCenterBay, 7.45 + 6.28 * 0.5, 0.04, P.stucco, 3);
    west.box(centerW + 0.18, 0.24, 0.24, uCenterBay, 7.48, 0.08, P.precastLight, 3);
    west.box(centerW + 0.18, 0.22, 0.24, uCenterBay, 10.52, 0.08, P.precastLight, 3);
    west.box(centerW + 0.18, 0.26, 0.26, uCenterBay, 13.78, 0.09, P.precastLight, 3);

    // 4B. 5 Projecting Tan Precast/EIFS Balcony Stacks (Stacks #3 & #4 get pedimented gables!)
    const balconySpecs = [
      { z: 449.4, gable: false, seed: 1 }, // Stack #1 (North, flat parapet)
      { z: 459.4, gable: false, seed: 2 }, // Stack #2 (flat parapet)
      { z: 469.6, gable: true,  seed: 3 }, // Stack #3 (NORTH triangular pedimented gable!)
      { z: 480.2, gable: true,  seed: 4 }, // Stack #4 (SOUTH triangular pedimented gable!)
      { z: 490.2, gable: false, seed: 5 }, // Stack #5 (South, flat parapet)
    ];
    for (const s of balconySpecs) {
      addBalconyStack(west, uOf(s.z), s.gable, s.seed);
    }

    // 4C. Upper-Floor Windows (Floors 2-4) flanking the 5 balcony stacks
    //     (Solid blank NW corner z=443.4..445.6 & solid blank SW corner z=497.5..500.6 match Street View!)
    const windowCols = [
      446.6,
      453.1, 455.7, // above State Street Commons Lobby
      463.2, 465.8, // above Poke Hibachi
      473.5, 476.3, // above Fratello Properties (brick floor 2, tan EIFS floors 3-4)
      483.8, 486.6, // above Mad Mushroom North patio bay
      494.6,        // 1 column just south of Balcony Stack #5 (solid brick south of 496.5!)
    ];
    const upperYs = [5.95, 9.00, 12.08];
    for (let ci = 0; ci < windowCols.length; ci++) {
      const wz = windowCols[ci];
      const u = uOf(wz);
      const isCenterStucco = wz > 472 && wz < 478;
      for (let fl = 0; fl < 3; fl++) {
        const warm = (ci * 5 + fl * 3) % 5 < 2;
        addUpperWindow(west, u, upperYs[fl], 1.28, 1.82, warm, isCenterStucco && fl >= 1 ? 0.13 : 0.06);
      }
    }

    // 4D. Complete Ground-Floor Storefront Sequence Along West (Andrew Pl) Side (South -> North)
    const gyAtZ = (z) => gAt(xW - 0.8, z) - baseY;

    // (1) Mad Mushroom South Sign Bay (z = 492.4..495.6, immediately north of SW covered arcade)
    {
      const zBay = 493.8;
      const gy = gyAtZ(zBay);
      addStorefrontBay(west, uOf(zBay), 3.10, gy, { hasDoor: false, panes: 2, warmGlow: true });
      // White/cream MAD MUSHROOM full-menu sign on brick frieze + 3 black gooseneck lamps
      signPlacements.push({
        x: xW - 0.18,
        y: baseY + 3.68,
        z: zBay,
        w: 3.15,
        h: 0.64,
        yaw: -Math.PI * 0.5,
        row: 0,
      });
      west.box(3.26, 0.72, 0.14, uOf(zBay), 3.68, 0.08, P.bronzeDark, 2);
      addGooseneckLamps(west, uOf(zBay), 4.08, 3, 2.25);
    }

    // (2) Under Balcony Stack #5 (z = 488.4..492.0): multi-pane windows & patio door
    addStorefrontBay(west, uOf(490.2), 3.30, gyAtZ(490.2), { hasDoor: true, doorSide: 1, panes: 3, warmGlow: true });

    // (3) Mad Mushroom North Sign Bay & Fenced Outdoor Patio (z = 482.2..488.2)
    {
      const zBay = 485.2;
      const gy = gyAtZ(zBay);
      addStorefrontBay(west, uOf(zBay), 5.65, gy, { hasDoor: false, panes: 4, warmGlow: true });
      // Second MAD MUSHROOM rectangular sign + 3 black gooseneck lamps
      signPlacements.push({
        x: xW - 0.18,
        y: baseY + 3.68,
        z: zBay,
        w: 4.10,
        h: 0.68,
        yaw: -Math.PI * 0.5,
        row: 1,
      });
      west.box(4.22, 0.76, 0.14, uOf(zBay), 3.68, 0.08, P.bronzeDark, 2);
      addGooseneckLamps(west, uOf(zBay), 4.08, 3, 3.00);

      // Fenced Mad Mushroom Outdoor Patio on flush concrete pad (z = 482.2..491.4, x = 400.1..402.25)
      const patZ0 = 482.2;
      const patZ1 = 491.4;
      const patCZ = (patZ0 + patZ1) * 0.5;
      const patLen = patZ1 - patZ0;
      const patD = 2.12;
      const patY = gAt(xW - 1.1, patCZ);
      m.box(patD, 0.36, patLen, xW - patD * 0.5, patY - 0.15, patCZ, P.concrete, 4);

      // Black metal picket perimeter fence around patio (open entry gap at south end z=490.4..491.4)
      const fH = 0.96;
      const fX = xW - patD + 0.06;
      // West front rail (z = 482.2..490.3)
      m.box(0.05, 0.05, patLen - 1.1, fX, patY + fH, patCZ - 0.55, P.bronzeDark, 2);
      m.box(0.04, 0.04, patLen - 1.1, fX, patY + 0.14, patCZ - 0.55, P.bronzeDark, 2);
      for (let fz = patZ0; fz <= patZ1 - 1.05; fz += 0.42) {
        const isPost = Math.abs((fz - patZ0) % 2.1) < 0.22;
        m.box(isPost ? 0.06 : 0.028, fH, isPost ? 0.06 : 0.028, fX, patY + fH * 0.5, fz, P.bronzeDark, 2);
      }
      // North end return fence
      m.box(patD, 0.05, 0.05, xW - patD * 0.5, patY + fH, patZ0 + 0.04, P.bronzeDark, 2);
      m.box(patD, 0.04, 0.04, xW - patD * 0.5, patY + 0.14, patZ0 + 0.04, P.bronzeDark, 2);
      for (let fx = fX; fx <= xW - 0.25; fx += 0.42) {
        m.box(0.028, fH, 0.028, fx, patY + fH * 0.5, patZ0 + 0.04, P.bronzeDark, 2);
      }

      // 3 Red Metal Picnic Tables with attached benches + wood-slat patio trash bin
      for (const tz of [483.8, 486.4, 489.0]) {
        const ty = gAt(xW - 1.08, tz);
        addRedPicnicTable(m, xW - 1.08, ty + 0.02, tz, Math.PI * 0.5);
      }
      // Wood-slat patio trash receptacle at south corner
      m.box(0.50, 0.86, 0.50, xW - 0.55, gAt(xW - 0.55, 491.0) + 0.43, 491.0, P.woodDark, 0);
      m.box(0.54, 0.08, 0.54, xW - 0.55, gAt(xW - 0.55, 491.0) + 0.88, 491.0, P.bronzeDark, 2);
    }

    // (4) Under Balcony Stack #4 (z = 478.4..482.0): 3-pane storefront window + small river-rock bed
    {
      addStorefrontBay(west, uOf(480.2), 3.25, gyAtZ(480.2), { hasDoor: false, panes: 3, warmGlow: true });
      const bedY = gAt(xW - 0.65, 480.4);
      m.box(1.15, 0.16, 2.85, xW - 0.62, bedY - 0.02, 480.4, P.gravel, 4);
      m.cyl(0.24, 0.34, 0.44, xW - 0.62, bedY + 0.24, 480.4, P.shrub, 0, 7);
    }

    // (5) Fratello Properties Center Bay (z = 471.6..478.2 — between Mad Mushroom & Poke Hibachi!)
    {
      const zBay = 474.9;
      const gy = gyAtZ(zBay);
      addStorefrontBay(west, uOf(zBay), 6.20, gy, { hasDoor: true, doorSide: 1, panes: 4, warmGlow: true });
      signPlacements.push({
        x: xW - 0.18,
        y: baseY + 3.68,
        z: zBay,
        w: 4.45,
        h: 0.66,
        yaw: -Math.PI * 0.5,
        row: 2,
      });
      west.box(4.56, 0.74, 0.14, uOf(zBay), 3.68, 0.08, P.precastShade, 3);
      addGooseneckLamps(west, uOf(zBay), 4.08, 3, 3.20);
    }

    // (6) Under Balcony Stack #3 (z = 467.8..471.4): Poke Hibachi south dining 3-pane window
    addStorefrontBay(west, uOf(469.6), 3.25, gyAtZ(469.6), { hasDoor: false, panes: 3, warmGlow: true, posterAccent: true });

    // (7) Poke Hibachi Main Storefront Bay (z = 461.4..467.6)
    {
      const zBay = 464.5;
      const gy = gyAtZ(zBay);
      addStorefrontBay(west, uOf(zBay), 5.85, gy, { hasDoor: true, doorSide: -1, panes: 4, warmGlow: true, posterAccent: true });
      signPlacements.push({
        x: xW - 0.18,
        y: baseY + 3.68,
        z: zBay,
        w: 4.35,
        h: 0.68,
        yaw: -Math.PI * 0.5,
        row: 3,
      });
      west.box(4.46, 0.76, 0.14, uOf(zBay), 3.68, 0.08, P.bronzeDark, 2);
      addGooseneckLamps(west, uOf(zBay), 4.08, 3, 3.10);
      // Glowing red neon OPEN sign inside Poke Hibachi window
      west.glowQuad(0.54, 0.24, uOf(zBay) + 0.95, gy + 1.92, 0.145, P.neonRed);
    }

    // (8) Under Balcony Stack #2 (z = 457.6..461.2): Poke Hibachi north dining 3-pane window
    addStorefrontBay(west, uOf(459.4), 3.25, gyAtZ(459.4), { hasDoor: false, panes: 3, warmGlow: true });

    // (9) State Street Commons ("120") Apartment Lobby (z = 451.8..457.4)
    {
      const zBay = 454.6;
      const gy = gyAtZ(zBay);
      // Wide storefront window (south half) + double glass apartment lobby doors (north half)
      addStorefrontBay(west, uOf(456.0), 2.55, gy, { hasDoor: false, panes: 2, warmGlow: true });
      // Double dark-framed apartment lobby doors at z = 453.5
      const du = uOf(453.5);
      west.box(2.38, 3.22, 0.18, du, gy + 1.61, 0.06, P.bronzeDark, 0);
      for (const leaf of [-0.52, 0.52]) {
        west.quad(0.96, 2.22, du + leaf, gy + 1.24, 0.16, P.glassLobby, 5);
        west.box(0.05, 0.42, 0.07, du + leaf * 0.24, gy + 1.12, 0.19, P.precastLight, 2);
      }
      west.quad(2.22, 0.62, du, gy + 2.78, 0.155, P.glassWarmA, 5);
      west.glowQuad(2.05, 0.14, du, gy + 2.98, 0.165, P.glowSoft);
      // Raised silver "STATE STREET COMMONS" lettering directly on red-brick frieze + 3 gooseneck lamps
      signPlacements.push({
        x: xW - 0.11,
        y: baseY + 3.68,
        z: zBay,
        w: 4.55,
        h: 0.56,
        yaw: -Math.PI * 0.5,
        row: 4,
      });
      addGooseneckLamps(west, uOf(zBay), 4.08, 3, 3.30);
      // Carved stone "120" address plaque on brick pier immediately north of lobby doors
      signPlacements.push({
        x: xW - 0.14,
        y: baseY + gy + 2.08,
        z: 451.85,
        w: 0.66,
        h: 0.42,
        yaw: -Math.PI * 0.5,
        row: 5,
      });
    }
  }

  // ==========================================================================
  // 5. SOUTH FACADE (W STATE ST / MITCH DANIELS BLVD — 17.9m)
  // ==========================================================================
  {
    const south = makeWall(m, glow, cx, baseY, zS, 0, 1);
    const uOf = (x) => x - cx;
    const gyS = gAt(cx, zS + 0.8) - baseY;

    // SW Corner Mad Mushroom Sign mounted on brick sign band above the covered corner arcade + 3 gooseneck lamps
    signPlacements.push({
      x: xW + 2.65,
      y: baseY + 3.66,
      z: zS + 0.18,
      w: 3.85,
      h: 0.68,
      yaw: 0,
      row: 1,
    });
    south.box(3.96, 0.76, 0.14, uOf(xW + 2.65), 3.66, 0.08, P.bronzeDark, 2);
    addGooseneckLamps(south, uOf(xW + 2.65), 4.08, 3, 2.75);

    // Middle & Eastern Ground-Floor Mad Mushroom Storefront Window Bays (x = 406.5..419.0)
    for (const [bx, bwBay] of [[409.4, 5.20], [415.8, 5.20]]) {
      addStorefrontBay(south, uOf(bx), bwBay, gyS, { hasDoor: false, panes: 3, warmGlow: true });
      // Lower glass Mad Mushroom decal strip across both bays
      signPlacements.push({
        x: bx,
        y: baseY + gyS + 1.05,
        z: zS + 0.15,
        w: bwBay - 0.36,
        h: 0.68,
        yaw: 0,
        row: 6,
      });
    }
    // Blank grey/tan vacant rectangular sign frame above eastern bay + 2 black gooseneck lamps
    south.box(3.85, 0.74, 0.14, uOf(415.8), 3.66, 0.08, P.bronzeMid, 2);
    south.quad(3.68, 0.60, uOf(415.8), 3.66, 0.16, '#c8c3b8', 3);
    addGooseneckLamps(south, uOf(415.8), 4.08, 2, 2.15);

    // Narrow recessed SE service doorway at far east corner (x = 419.6)
    south.box(1.35, 2.55, 0.16, uOf(419.6), gyS + 1.28, 0.04, P.bronzeDark, 0);
    south.quad(1.12, 2.30, uOf(419.6), gyS + 1.24, 0.13, P.glassDeep, 6);

    // Upper Floors (2-4): Solid blank red-brick SW corner bay (x=402.25..406.2),
    // followed eastward by single (408.2), triple (412.8), and paired (417.6) window columns!
    const southCols = [
      { x: 408.2, w: 1.28, triple: false },
      { x: 412.8, w: 3.15, triple: true },
      { x: 417.6, w: 2.25, triple: false },
    ];
    for (let ci = 0; ci < southCols.length; ci++) {
      const col = southCols[ci];
      for (let fl = 0; fl < 3; fl++) {
        const yC = [5.95, 9.00, 12.08][fl];
        addUpperWindow(south, uOf(col.x), yC, col.w, 1.82, (ci + fl) % 2 === 0, 0.06, col.triple);
      }
    }
  }

  // ==========================================================================
  // 6. NORTH ELEVATION (SOLID BLANK NW CORNER + EAST TAN PRECAST PROJECTION)
  // ==========================================================================
  {
    const north = makeWall(m, glow, cx, baseY, zN, 0, -1);
    const uOf = (x) => -(x - cx);
    // Single tan precast vertical projection on east half of north wall (floors 2-4)
    north.box(3.40, 9.85, 0.65, uOf(415.8), 9.15, 0.32, P.precast, 3);
    for (let fl = 0; fl < 3; fl++) {
      const yC = [5.95, 9.00, 12.08][fl];
      addUpperWindow(north, uOf(415.8), yC, 1.85, 1.80, fl % 2 === 0, 0.66);
      addUpperWindow(north, uOf(411.2), yC, 1.28, 1.80, fl === 1, 0.06);
    }
  }

  // ==========================================================================
  // 7. EAST REAR ALLEY & SHALLOW U-COURT (STUCCO UPPER, WOOD-SLAT 2ND-FLOOR
  //    TERRACE FENCE + BLUE UMBRELLA, AC CONDENSERS & RED DUMPSTER)
  // ==========================================================================
  {
    // East recessed court upper stucco wall windows (at x = xW + spineW = 416.25, facing +X)
    const eastCourt = makeWall(m, glow, xW + spineW + 0.16, baseY, cz, 1, 0);
    const uCourt = (z) => -(z - cz);
    for (const wz of [458.2, 463.8, 469.6, 475.4, 481.2, 487.0]) {
      for (let fl = 0; fl < 3; fl++) {
        addUpperWindow(eastCourt, uCourt(wz), [5.95, 9.00, 12.08][fl], 1.55, 1.72, (Math.round(wz) + fl) % 3 === 0, 0.04);
      }
    }

    // 2nd-floor vertical wood-slat privacy fence along outer edge of 1st-floor east terrace (x = 420.35, z = 454.8..491.2)
    m.box(0.16, 1.58, 36.2, xE - 0.18, baseY + 4.38 + 0.79, cz + 1.0, P.woodFence, 0);
    m.box(0.22, 0.10, 36.3, xE - 0.18, baseY + 4.38 + 1.58, cz + 1.0, P.woodDark, 0);
    // Blue patio umbrella visible above the 2nd-floor terrace wood fence
    const umbX = xE - 1.9;
    const umbZ = 472.0;
    m.cyl(0.04, 0.04, 2.35, umbX, baseY + 5.55, umbZ, P.bronzeDark, 2, 6);
    m.cyl(0.12, 1.45, 0.46, umbX, baseY + 6.72, umbZ, P.umbrellaBlue, 0, 8);

    // 1st-floor rear alley service wall details (stacked AC condensers on wall brackets + red commercial dumpster)
    const alleyY = gAt(xE + 0.8, 474.0);
    for (let k = 0; k < 4; k++) {
      const az = 462.0 + k * 2.4;
      m.box(0.62, 0.68, 0.82, xE + 0.34, alleyY + 1.15, az, P.hvacGray, 2);
      m.box(0.62, 0.68, 0.82, xE + 0.34, alleyY + 2.15, az, P.hvacGray, 2);
    }
    // Red commercial rear dumpster tucked neatly along the service wall (sampled at its exact z)
    const dumpY = gAt(xE + 0.8, 482.5) - 0.14;
    m.box(1.38, 1.32, 2.05, xE + 0.78, dumpY + 0.66, 482.5, P.dumpsterRed, 2);
    m.box(1.44, 0.12, 2.10, xE + 0.78, dumpY + 1.36, 482.5, P.bronzeDark, 2);
  }

  // ==========================================================================
  // 8. ROOFTOP BULKHEAD (NW TAN EIFS PENTHOUSE) & 4 PACKAGED HVAC CLUSTERS
  // ==========================================================================
  {
    // Raised rectangular tan/beige EIFS stair bulkhead at NW corner
    m.box(5.40, 2.65, 6.20, xW + 3.60, baseY + roofY + 1.32, zN + 4.40, P.stucco, 3);
    m.box(5.60, 0.16, 6.40, xW + 3.60, baseY + roofY + 2.68, zN + 4.40, P.precastLight, 3);

    // 4 clusters of grey packaged HVAC units arranged cleanly down the roof centerline
    for (const hz of [454.5, 466.5, 478.5, 490.5]) {
      for (const dz of [-1.8, 0, 1.8]) {
        m.box(2.15, 0.96, 1.32, cx - 1.2, baseY + roofY + 0.52, hz + dz, P.hvacGray, 2);
        m.box(1.95, 0.08, 1.12, cx - 1.2, baseY + roofY + 1.02, hz + dz, P.hvacDark, 2);
      }
    }
    // Exhaust stacks near south end
    for (const ez of [494.8, 496.6]) {
      m.cyl(0.24, 0.28, 1.10, cx + 1.5, baseY + roofY + 0.58, ez, P.hvacDark, 2, 8);
    }
  }

  // ==========================================================================
  // 9. FINALIZE 3 MERGED MESHES + DISTANCE CULLING & EVENING UPDATE
  // ==========================================================================
  const disposables = [];
  const mainMesh = m.build(material, 'State Street Commons Structure');
  if (mainMesh) {
    group.add(mainMesh);
    disposables.push(mainMesh.geometry);
  }

  const glowBuilt = glow.build('State Street Commons Glow');
  if (glowBuilt) {
    group.add(glowBuilt.mesh);
    disposables.push(glowBuilt.geo, glowBuilt.mat);
  }

  const signBuilt = buildPackedSignAtlasMesh(signPlacements);
  if (signBuilt) {
    group.add(signBuilt.mesh);
    disposables.push(signBuilt.geo, signBuilt.mat, signBuilt.tex);
  }

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);

  let lastEvening = -1;

  function update(cameraOrEvening, tier = 1, evening) {
    if (cameraOrEvening && typeof cameraOrEvening === 'object' && cameraOrEvening.position) {
      // Distance culling: center (411, 472) is ~240m from 210 W Wood St (485, 700), occluded by Chauncey towers
      const maxDist = tier === 0 ? 180 : tier === 1 ? 215 : 420;
      const dx = cameraOrEvening.position.x - cx;
      const dz = cameraOrEvening.position.z - cz;
      group.visible = dx * dx + dz * dz < maxDist * maxDist;
    }
    const ev =
      typeof evening === 'number'
        ? evening
        : typeof cameraOrEvening === 'number'
          ? cameraOrEvening
          : (world.evening?.value ?? 0.5);
    if (Math.abs(ev - lastEvening) < 0.012) return;
    lastEvening = ev;
    const dusk = T.MathUtils.smoothstep(ev, 0.18, 0.72);
    if (glowBuilt) {
      glowBuilt.mat.emissiveIntensity = 0.28 + dusk * 1.45;
    }
    if (signBuilt) {
      signBuilt.mat.emissiveIntensity = 0.14 + dusk * 0.72;
    }
  }

  update(world.evening?.value ?? 0.5);

  function dispose() {
    scene.remove(group);
    for (const d of disposables) d?.dispose?.();
    disposables.length = 0;
  }

  return { update, dispose };
}
